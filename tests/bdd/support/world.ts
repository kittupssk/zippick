import { expect, type Browser, type BrowserContext, type BrowserContextOptions, type Locator, type Page, type TestInfo } from '@playwright/test';

const BASE = 'http://127.0.0.1:8123';
const IST = 330 * 60_000;
export const DAY = 86_400_000;
export const indiaDay = (ms: number) => new Date(ms + IST).toISOString().slice(0, 10);

/** Changes made to the shop's own settings before the page reads them. Minutes are counted from midnight. */
type ShopSettings = { open?: number; close?: number; notice?: number; cap?: number; live?: boolean };

/**
 * One scenario's shop, with its customer and staff phones.
 * Every scenario gets its own shop code, so scenarios can run at the same time without seeing each other's orders.
 * Practice mode: one browser and a pretend clock (10 March 2027, 6:00 PM). Live mode: separate phones, the emulator and the real clock.
 */
export class World {
  readonly code: string;
  now = Date.parse('2027-03-10T18:00:00+05:30');
  shop: ShopSettings = {};
  timezone = 'Asia/Kolkata';
  dark = false;
  owner = 'owner@example.com';
  registered = ''; // the vendor's email, when the scenario uses a shop that registered itself
  pageErrors: string[] = [];
  notes: Record<string, any> = {};
  private phones = new Map<string, { context: BrowserContext; page: Page }>();
  private shared?: BrowserContext;

  constructor(private browser: Browser, private options: BrowserContextOptions, readonly live: boolean, info: TestInfo) {
    this.code = 't' + Buffer.from(info.testId + info.retry + info.repeatEachIndex).toString('hex').slice(-18);
    if (live) this.shop = { open: 0, close: 1440, notice: 16 }; // the emulator uses the real clock, so the shop never closes
  }

  private async newContext(timezoneId: string) {
    const context = await this.browser.newContext({ ...this.options, locale: 'en-IN', timezoneId, colorScheme: this.dark ? 'dark' : 'light' });
    if (process.env.SITE_URL) return context; // the published site is tested exactly as it is
    await context.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await context.addInitScript(({ code, shop }) => {
      let value: any;
      Object.defineProperty(window, 'SHOP', {
        get: () => value,
        set: s => {
          const { cap, live, ...times } = shop;
          if (s.wa) Object.assign(s.wa, times);
          if (cap !== undefined) s.cap = cap;
          if (live !== undefined) s.live = live;
          value = { ...s, code };
        },
      });
    }, { code: this.code, shop: this.shop });
    if (!this.live) await context.clock.install({ time: this.now });
    return context;
  }

  /** Opens an address on a phone, or returns that phone's page if it is already open. */
  async phone(name: string, path: string): Promise<Page> {
    const known = this.phones.get(name);
    if (known && !known.page.isClosed()) return known.page;
    const context = this.live ? known?.context ?? (await this.newContext(name === 'staff' ? 'Asia/Kolkata' : this.timezone)) : (this.shared ??= await this.newContext(this.timezone));
    const page = await context.newPage();
    page.on('pageerror', e => this.pageErrors.push(`${name}: ${e.message}`));
    this.phones.set(name, { context, page });
    if (!process.env.SITE_URL) await page.goto(`${BASE}/${this.live ? 'live' : 'practice'}/${path}`);
    return page;
  }

  customer = (name = 'customer') => this.phone(name, this.registered ? `${this.code}/` : 'bcd/');

  async staff(): Promise<Page> {
    const isNew = !this.phones.get('staff') || this.phones.get('staff')!.page.isClosed();
    const page = await this.phone('staff', this.registered ? `staff/?shop=${this.code}` : 'bcd/staff/');
    if (this.live && isNew && !this.notes.staffKnown) {
      if (!this.registered) await this.addStaff(this.owner);
      await this.signIn(page, this.registered || this.owner);
      this.notes.staffKnown = true;
    }
    return page;
  }

  async signIn(page: Page, email: string) {
    await page.waitForFunction(() => (window as any).ZP?.store?.testSignIn);
    await page.evaluate(e => (window as any).ZP.store.testSignIn(e), email);
  }

  async openShop() {
    const staff = await this.staff();
    await button(staff, 'Start taking orders').click();
    await expect(staff.getByRole('heading', { name: 'Taking orders' })).toBeVisible();
  }

  /** A customer places a whole order, from typing it to seeing the token. */
  async order(text: string, who: { name?: string; phone?: string; time?: string; on?: string } = {}) {
    const page = await this.customer(who.on);
    await this.fillOrder(text, who);
    const before = await page.locator('.tick').count();
    await button(page, 'Place order').click();
    await expect(page.locator('.tick')).toHaveCount(before + 1);
  }

  async fillOrder(text: string, { name = 'Asha', phone = '9876543210', time, on }: { name?: string; phone?: string; time?: string; on?: string } = {}) {
    const page = await this.customer(on);
    await page.locator('#msg').fill(text);
    await page.locator('#msg').press('Enter');
    await button(page, "Yes, that's right").click();
    await this.pickTime(page, time);
    await page.locator('#cname').fill(name);
    await page.locator('#cphone').fill(phone);
  }

  async pickTime(page: Page, time?: string) {
    const free = page.locator('.slots button:not([disabled])');
    if (time && !(await free.filter({ hasText: time }).count())) await button(page, 'Later times').click();
    await (time ? free.filter({ hasText: time }) : free).first().click();
  }

  card = async (token: number): Promise<Locator> => (await this.staff()).locator('.ord').filter({ hasText: `Token ${token} ·` });

  /** Moves the clock on. In live mode only the customers' phones move: the emulator keeps the real time. */
  async pass(minutes: number) {
    this.now += minutes * 60_000;
    if (!this.live) return this.shared!.clock.fastForward(minutes * 60_000);
    await this.customer();
    for (const [name, p] of this.phones) if (name !== 'staff') await p.context.clock.setSystemTime(Date.now() + minutes * 60_000);
  }

  async offline(name: string, off: boolean) {
    await this.phones.get(name)!.context.setOffline(off);
  }

  /** Runs in the page with ZipPick's own storage, to do what an honest screen would not. */
  async store<T>(page: Page, run: (store: any, arg: any) => T, arg?: unknown): Promise<Awaited<T>> {
    await page.waitForFunction(() => (window as any).ZP?.store);
    return page.evaluate(`(${run})(window.ZP.store, ${JSON.stringify(arg ?? null)})`) as any;
  }

  // ---- straight into the emulator, past the access rules ----
  async addStaff(email: string) { await this.write(`staff/${email}`, {}); }

  write(path: string, data: Record<string, unknown>) { return this.writeDoc(`shops/${this.code}/${path}`, data); }
  private docs = 'http://127.0.0.1:8080/v1/projects/demo-zippick/databases/(default)/documents/';
  private key = { authorization: 'Bearer owner' };

  /** One person's record in a collection, found by email. */
  async readDoc(collection: string, email: string) {
    const all = await (await fetch(`${this.docs}${collection}?pageSize=1000`, { headers: this.key })).json();
    return (all.documents ?? []).find((d: any) => d.fields.email?.stringValue === email);
  }
  readPath = async (path: string) => (await fetch(this.docs + path, { headers: this.key })).status;

  async writeDoc(path: string, data: Record<string, unknown>) {
    const parts = path.split('/'), id = parts.pop();
    const value = (v: any): any => typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { integerValue: v }
      : v instanceof Date ? { timestampValue: v.toISOString() } : { mapValue: { fields: fields(v) } };
    const fields = (o: object) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, value(v)]));
    const res = await fetch(`${this.docs}${[...parts, id].join('/')}`, { method: 'PATCH', headers: { 'content-type': 'application/json', ...this.key }, body: JSON.stringify({ fields: fields(data) }) });
    if (!res.ok) throw new Error(await res.text());
  }

  /** Adds an order from an earlier day, already finished. */
  async oldOrder(o: { daysAgo: number; no: number; st: string; total: number; acceptedAfter: number }) {
    const base = this.live ? Date.now() : this.now, day = indiaDay(base - o.daysAgo * DAY), made = Date.parse(`${day}T12:00:00Z`);
    const order = { name: 'Old Customer', phone: '9000000001', l: JSON.stringify([{ n: 'Egg Bajji', q: 2, p: 50 }]), total: o.total, day, slot: 1140, key: `old${day}${o.no}`, uid: 'someone', no: o.no, st: o.st, here: false };
    await (await this.staff()).waitForFunction(() => (window as any).ZP.sums); // the page has finished its own summing up
    if (this.live) return this.write(`orders/${day}-${o.no}`, { ...order, made: new Date(made), t: { ok: new Date(made + o.acceptedAfter * 60_000), [o.st]: new Date(made + 3_600_000) } });
    const page = await this.staff();
    await page.evaluate(({ key, order, id }) => {
      const d = JSON.parse(localStorage.getItem(key) || '{"shop":null,"days":{},"orders":{}}');
      d.orders[id] = order;
      localStorage.setItem(key, JSON.stringify(d));
    }, { key: `zippick-practice-${this.code}`, id: `${day}-${o.no}`, order: { ...order, id: `${day}-${o.no}`, made, t: { ok: made + o.acceptedAfter * 60_000, [o.st]: made + 3_600_000 } } });
  }

  async close() {
    for (const { context } of this.phones.values()) await context.close();
    expect(this.pageErrors, 'errors inside the pages').toEqual([]);
  }
}

export const button = (page: Page | Locator, name: string) => page.getByRole('button', { name, exact: true }).first();
export const sees = (page: Page | Locator, text: string) => expect(page.getByText(text).first()).toBeVisible();
