import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';
import { Given, When, Then } from '../support/fixtures.ts';
import { button, sees } from '../support/world.ts';

// ---- the staff page comes and goes ----
When('the staff page is closed', async ({ world }) => { await (await world.staff()).close(); });
When('the staff open their page again', async ({ world }) => { await world.staff(); });
When('the owner signs in again', async ({ world }) => {
  await sees(await world.staff(), 'Staff sign-in');
  await world.signIn(await world.staff(), world.owner);
});

// ---- sound ----
const sound = async (world: any, which: 'quiet' | 'ring', playing: boolean) => {
  const page = await world.staff();
  await expect.poll(() => page.evaluate((w: string) => { const s = (window as any).ZP.snd[w]; return !!s && !s.paused; }, which)).toBe(playing);
};
Then('the quiet sound is playing', ({ world }) => sound(world, 'quiet', true));
Then('the quiet sound is not playing', ({ world }) => sound(world, 'quiet', false));
Then('the phone is ringing', ({ world }) => sound(world, 'ring', true));
Then('the phone is not ringing', ({ world }) => sound(world, 'ring', false));
Then('the staff page title starts with {string}', async ({ world }, start: string) => {
  await sees(await world.staff(), 'New orders');
  if (!world.live) await world.pass(1);
  await expect.poll(async () => (await world.staff()).title()).toContain(start);
});

// ---- internet ----
When('the customer loses the internet', ({ world }) => world.offline('customer', true));
When("the customer's internet is back", ({ world }) => world.offline('customer', false));
When('the staff lose the internet', ({ world }) => world.offline('staff', true));
When("the staff's internet is back", ({ world }) => world.offline('staff', false));

// ---- many people at once ----
When(/^(\d+) customers place an order( for the same time)? at the same moment$/, async ({ world }, n: string) => {
  const names = Array.from({ length: +n }, (_, i) => `customer ${i + 1}`);
  await Promise.all(names.map((on, i) => world.fillOrder('1 egg bajji', { on, name: `Person ${i + 1}`, phone: `987654321${i}` })));
  const pages = await Promise.all(names.map(on => world.customer(on)));
  await Promise.all(pages.map(p => button(p, 'Place order').click()));
  world.notes.crowd = pages;
});
Then('every token is different', async ({ world }) => {
  const heads = await (await world.staff()).locator('.ord h3').allInnerTexts();
  const tokens = heads.map(h => h.match(/Token (\d+)/)![1]);
  expect(new Set(tokens).size).toBe(tokens.length);
});
Then('one customer is told {string}', async ({ world }, words: string) => {
  await expect.poll(async () => (await Promise.all(world.notes.crowd.map((p: any) => p.locator('#toast').innerText()))).filter(t => t.includes(words)).length).toBe(1);
});
Given('a second staff phone is signed in', async ({ world }) => {
  const page = await world.phone('second staff', 'bcd/staff/');
  await world.signIn(page, world.owner);
  await sees(page, 'Taking orders');
});
Then('the second staff phone shows token {int} as accepted', async ({ world }, token: number) => {
  const card = (await world.phone('second staff', 'bcd/staff/')).locator('.ord').filter({ hasText: `Token ${token} ·` });
  await expect(button(card, 'Ready')).toBeVisible();
});

// ---- loading ----
Then('the staff page never showed {string}', async ({ world }, words: string) => {
  const page = await world.staff();
  await sees(page, 'Taking orders');
  const shown = await page.evaluate(() => (window as any).everShown);
  expect(shown).toContain('Opening the staff screen');
  expect(shown).not.toContain(words);
});
Given("the shop's data never arrives", ({ world }) => { world.notes.block = 'silent'; });
Given('the ordering code cannot be downloaded', ({ world }) => { world.notes.block = 'missing'; });
When('a customer opens the shop', async ({ world }) => {
  const page = await world.phone('visitor', '');
  await page.route(/assets\/practice\.js/, r => world.notes.block === 'missing' ? r.abort()
    : r.fulfill({ contentType: 'text/javascript', body: 'window.ZPStore=()=>({watchShop(){},watchOrder(){}})' }));
  await page.goto(new URL('bcd/', page.url()).href);
});
Then('the visitor sees {string}', async ({ world }, words: string) => sees(await world.phone('visitor', ''), words));
Then('after a while the visitor sees {string}', async ({ world }, words: string) => {
  const line = (await world.phone('visitor', '')).getByText(words);
  await expect.poll(() => line.evaluate(x => getComputedStyle(x).opacity), { timeout: 15_000 }).toBe('1');
});

// ---- layout and accessibility ----
const screen = (world: any, who: string) => who === 'staff' ? world.staff() : world.customer();
When(/^the (customer|staff) screen is (\d+) pixels wide$/, async ({ world }, who: string, width: string) => {
  await (await screen(world, who)).setViewportSize({ width: +width, height: 800 });
});
Then(/^nothing sticks out of the (customer|staff) page$/, async ({ world }, who: string) => {
  const page = await screen(world, who);
  for (const tab of who === 'staff' ? ['Menu', 'Summary'] : ['See menu']) {
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await button(page, tab).click();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
Given('the phones use dark mode', ({ world }) => { world.dark = true; });
Then(/^the (customer|staff) page is (light|dark)$/, async ({ world }, who: string, mode: string) => {
  await expect((await screen(world, who)).locator('body')).toHaveCSS('background-color', mode === 'dark' ? 'rgb(15, 36, 36)' : 'rgb(219, 241, 238)');
});
When('someone looks at the {}', async ({ world }, name: string) => {
  const page = await screen(world, name.split(' ')[0]);
  if (name === 'customer menu') await button(page, 'See menu').click();
  if (name === 'customer details form') await world.fillOrder('1 mirchi bajji');
  if (name === 'staff menu') await button(page, 'Menu').click();
  if (name === 'staff summary') await button(page, 'Summary').click();
  world.notes.looking = page;
});
Then('there are no serious accessibility problems', async ({ world }) => {
  const { violations } = await new AxeBuilder({ page: world.notes.looking }).analyze();
  expect(violations.filter(v => ['serious', 'critical'].includes(v.impact!)).map(v => `${v.id}: ${v.nodes.map(n => n.html).slice(0, 3).join(' | ')}`)).toEqual([]);
});
Then('the staff page can be installed as {string}', async ({ world }, name: string) => {
  const page = await world.staff();
  const cdp = await page.context().newCDPSession(page);
  const { data, errors } = await cdp.send('Page.getAppManifest');
  expect(errors).toEqual([]);
  expect(JSON.parse(data!)).toMatchObject({ name, start_url: './', scope: './', display: 'standalone' });
});
Then('the customer page cannot be installed', async ({ world }) => expect((await world.customer()).locator('link[rel=manifest]')).toHaveCount(0));

const iconSize = (page: any, src: string) => page.evaluate((u: string) => new Promise(done => { const i = new Image(); i.onload = () => done(`${i.naturalWidth}x${i.naturalHeight}`); i.onerror = () => done('missing'); i.src = u; }), src);
Then("the page's icon can be downloaded", async ({ world }) => {
  const page = await world.phone('visitor', '');
  for (const rel of ['icon', 'apple-touch-icon']) expect(await iconSize(page, await page.locator(`link[rel="${rel}"]`).evaluate((l: HTMLLinkElement) => l.href))).toBe('192x192');
});
Then("every icon in the staff app's install file can be downloaded at its stated size", async ({ world }) => {
  const page = await world.phone('visitor', '');
  const file = await page.locator('link[rel=manifest]').evaluate((l: HTMLLinkElement) => l.href);
  const { icons } = await page.evaluate((u: string) => fetch(u).then(r => r.json()), file);
  expect(icons.map((i: any) => i.purpose)).toContain('maskable');
  for (const i of icons) expect(await iconSize(page, new URL(i.src, file).href)).toBe(i.sizes);
});

// ---- 30 days ----
Given('there is a finished order from {int} days ago', ({ world }, daysAgo: number) => world.oldOrder({ daysAgo, no: 1, st: 'done', total: 100, acceptedAfter: 2 }));
const saved = async (world: any) => world.store(await world.staff(), async (s: any) => ({ days: await s.summaries('2000-01-01'), orders: await s.ordersBetween('2000-01-01', '2999-01-01') }));
const dayAgo = (world: any, n: number) => new Date((world.live ? Date.now() : world.now) + 330 * 60_000 - n * 86_400_000).toISOString().slice(0, 10);
Then('the order from {int} days ago is deleted but its day is still in the summary', async ({ world }, n: number) => {
  await expect(async () => {
    const { days, orders } = await saved(world);
    expect(days.find((d: any) => d.day === dayAgo(world, n))).toMatchObject({ collected: 1, sales: 100 });
    expect(orders.map((o: any) => o.day)).not.toContain(dayAgo(world, n));
  }).toPass({ timeout: 10_000 });
});
Then('the order from {int} days ago is kept', async ({ world }, n: number) => expect((await saved(world)).orders.map((o: any) => o.day)).toContain(dayAgo(world, n)));
Then('the saved summaries do not hold {string} or {string}', async ({ world }, a: string, b: string) => {
  await expect.poll(async () => (await saved(world)).days.length).toBeGreaterThan(0);
  const all = JSON.stringify((await saved(world)).days);
  expect(all).not.toContain(a);
  expect(all).not.toContain(b);
});

// ---- the published site ----
const site = () => process.env.SITE_URL!.replace(/\/?$/, '/');
When('a visitor opens {string} on the published site', async ({ world }, path: string) => {
  await (await world.phone('visitor', '')).goto(`${site()}${path}?check=${Date.now()}`); // the extra part skips old copies
});
Then('the page connects to the shop', async ({ world }) => expect((await world.phone('visitor', '')).locator('main')).toContainText(/Welcome|not taking orders|paused new orders|not connected right now|time is full/, { timeout: 30_000 }));
Then('the page is the version that was just built', async ({ world }) => {
  const page = await world.phone('visitor', '');
  if (process.env.SITE_VERSION) expect(await page.content()).toContain(`app.js?v=${process.env.SITE_VERSION}`);
});
Then('the published site does not serve {string}', async ({ request }, path: string) => expect((await request.get(site() + path)).status()).toBe(404));
