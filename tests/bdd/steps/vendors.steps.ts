import { expect } from '@playwright/test';
import { Given, When, Then } from '../support/fixtures.ts';
import { button, sees, type World } from '../support/world.ts';

const mail = (w: World) => `v${w.code}@example.com`;
const shop = (w: World) => `Shop ${w.code.slice(-8)}`;
const licence = (w: World) => String(BigInt('0x' + w.code.slice(-11)) % 10n ** 14n).padStart(14, '1');
const vendor = (w: World) => w.phone('vendor', 'join/');
const signIn = async (page: any, email: string) => {
  await page.waitForFunction(() => (window as any).ZP?.db?.testSignIn);
  await page.evaluate((e: string) => (window as any).ZP.db.testSignIn(e), email);
};
async function admin(w: World) {
  const isNew = !w.notes.admin;
  const page = await w.phone('admin', 'admin/');
  if (isNew) { w.notes.admin = true; await w.writeDoc('admins/admin@example.com', { ok: true }); await signIn(page, 'admin@example.com'); await sees(page, 'To check'); }
  return page;
}
const card = async (w: World, tab: string) => {
  const page = await admin(w);
  await page.getByRole('button', { name: new RegExp(`^${tab} \\(`) }).click();
  return page.locator('article').filter({ hasText: shop(w) });
};
async function fill(w: World) {
  const page = await vendor(w);
  await signIn(page, mail(w));
  const values: Record<string, string> = { name: shop(w), code: w.code, area: 'Chanda Nagar, Hyderabad', fssai: licence(w), person: 'Lakshmi', phone: '9876501234' };
  for (const [id, v] of Object.entries(values)) await page.locator(`#${id}`).fill(v);
  await button(page, 'Paste a list').click();
  await page.locator('#paste').fill('Mirchi Bajji 50\nEgg Bajji - 50');
  await button(page, 'Add these items').click();
  await expect(page.locator('#mlist > div')).toHaveCount(2);
  return page;
}
async function apply(w: World) { await button(await fill(w), 'Send for approval').click(); await sees(await vendor(w), 'Application sent'); }
const tick = async (w: World) => (await card(w, 'To check')).getByRole('checkbox').check();
async function approve(w: World) {
  await tick(w);
  await button(await card(w, 'To check'), 'Approve').click();
  await expect(await card(w, 'Approved')).toBeVisible();
  w.registered = mail(w);
}
Given('a vendor is filling in the application', async ({ world }) => { await fill(world); });
Given('a vendor has applied', ({ world }) => apply(world));
Given("a vendor's shop is approved", async ({ world }) => { await apply(world); await approve(world); await sees(await vendor(world), 'is approved'); });
Given("another vendor's shop already uses the short name", ({ world }) => world.writeDoc(`shopPages/${world.code}`, { name: 'Other', owner: 'other', on: true }));
When('the admin approves the shop', ({ world }) => approve(world));
When('the vendor opens the new shop for orders', ({ world }) => world.openShop());
Then('the vendor sees {string}', async ({ world }, t: string) => sees(await vendor(world), t));
When('the vendor presses {string}', async ({ world }, t: string) => button(await vendor(world), t).click());
When('the vendor fills in {string} with {string}', async ({ world }, id: string, v: string) => (await vendor(world)).locator(`#${id}`).fill(v));
When('the vendor chooses {string} for {string} and {string} for {string}', async ({ world }, a: string, x: string, b: string, y: string) => {
  await (await vendor(world)).locator(`#${x}`).selectOption({ label: a });
  await (await vendor(world)).locator(`#${y}`).selectOption({ label: b });
});
When('the vendor refreshes the page', async ({ world }) => { await (await vendor(world)).reload(); });
Then("the vendor's {string} box holds {string}", async ({ world }, id: string, v: string) => expect((await vendor(world)).locator(`#${id}`)).toHaveValue(v));
Then('nothing was sent', async ({ world }) => expect(await world.readDoc('vendors', mail(world))).toBeUndefined());
Then('the application is deleted', async ({ world }) => expect.poll(() => world.readDoc('vendors', mail(world))).toBeUndefined());
When('the vendor removes every item', async ({ world }) => { const p = await vendor(world); while (await p.locator('#mlist > div').count()) await p.locator('#mlist button').first().click(); });
When('the vendor pastes the menu {string}', async ({ world }, t: string) => { const p = await vendor(world); await p.locator('#paste').fill(t.replaceAll(', ', '\n')); await button(p, 'Add these items').click(); });
When('the vendor ticks {string} on the ready menu', async ({ world }, t: string) => { const p = await vendor(world); await button(p, 'Tick items').click(); await p.getByLabel(t, { exact: true }).check(); await button(p, 'Add ticked items').click(); });
Then("the vendor's menu has {int} items", async ({ world }, n: number) => expect((await vendor(world)).locator('#mlist > div')).toHaveCount(n));

// ---- admin ----
Then('the admin cannot approve the shop yet', async ({ world }) => expect(button(await card(world, 'To check'), 'Approve')).toBeDisabled());
Then('the admin can approve the shop', async ({ world }) => expect(button(await card(world, 'To check'), 'Approve')).toBeEnabled());
When('the admin ticks that the FSSAI number was checked', ({ world }) => tick(world));
When('the admin asks for the change {string}', async ({ world }, t: string) => {
  const c = await card(world, 'To check');
  await button(c, 'Ask for changes').click();
  await c.getByRole('textbox').fill(t);
  await button(c, 'Send back').click();
});
Then('the admin sees {string} on the application', async ({ world }, t: string) => expect(await card(world, 'To check')).toContainText(t));
Then('the approval is refused because the application changed', ({ world }) => expect(world.notes.approval).toBe('changed'));
When('the application changes just before the admin approves it', async ({ world }) => {
  const page = await admin(world), vp = await vendor(world);
  const old = await page.evaluateHandle((code: string) => new Promise(r => { const un = (window as any).ZP.db.watchVendors((l: any[]) => { const v = l.find(x => x.code === code); if (v) { r(v); setTimeout(() => un()); } }); }), world.code);
  await button(vp, 'Change my application').click();
  await vp.locator('#area').fill('Somewhere else');
  await button(vp, 'Send again').click();
  await sees(vp, 'Application sent');
  world.notes.approval = await page.evaluate(async v => { try { await (window as any).ZP.db.approve(v); return 'approved'; } catch (e: any) { return e.code; } }, old);
});
When('the admin switches the shop off', async ({ world }) => {
  await button(await card(world, 'Approved'), 'Switch off').click();
  await expect((await admin(world)).locator('#toast')).toContainText('again to confirm');
  await button(await card(world, 'Approved'), 'Switch off').click();
  await expect(await card(world, 'Approved')).toContainText('Switched off');
});
When('the admin switches the shop on', async ({ world }) => button(await card(world, 'Approved'), 'Switch on').click());
When('the admin makes the shop live', async ({ world }) => { await button(await card(world, 'Approved'), 'Make it live').click(); await expect(button(await card(world, 'Approved'), 'Back to test')).toBeVisible(); });
When("the vendor's account opens the admin page", async ({ world }) => signIn(await world.phone('nosy', 'admin/'), mail(world)));
Then('the admin page says {string}', async ({ world }, t: string) => sees(await world.phone('nosy', 'admin/'), t));

// ---- the shop's own address ----
const visit = async (w: World) => { const p = await w.phone('visitor', `${w.code}/`); await p.reload(); return p; };
Then("the shop's address shows {string}", async ({ world }, t: string) => sees(await visit(world), t));
Then("the shop's address does not show {string}", async ({ world }, t: string) => { const p = await visit(world); await sees(p, 'Powered by ZipPick'); await expect(p.getByText(t)).toHaveCount(0); });
Then("the shop's address shows the first price as {int}", async ({ world }, n: number) => { const p = await visit(world); await sees(p, 'Powered by ZipPick'); expect(await p.evaluate(() => (window as any).SHOP.menu[0].p)).toBe(n); });
Then("the shop's staff cannot open orders any more", async ({ world }) => {
  const p = await world.staff();
  await p.reload();
  await sees(p, "We can't find that shop");
  expect(await world.readPath(`shops/${world.code}/staff/${mail(world)}`)).toBe(404);
});
When('the staff open the plain staff address', async ({ world }) => { const p = await world.staff(); await p.goto(p.url().split('?')[0]); });

// ---- harmful text and privacy ----
Given('a shop page whose name, menu and hours hold harmful text', ({ world }) => {
  const bad = '<img src=x onerror=hacked=1>';
  return world.writeDoc(`shopPages/${world.code}`, { on: true, live: false, owner: 'x', name: bad, area: bad, fssai: bad, veg: false, open: 1020, close: 1320, notice: 20, cap: 5, menu: JSON.stringify([{ n: bad, p: 50, m: bad, te: bad }, { n: 'Free', p: bad }, null, 'x', { n: 'Tea', p: 15 }]) });
});
When('a customer opens that shop and its menu', async ({ world }) => {
  world.registered = 'x@example.com';
  await world.writeDoc(`shops/${world.code}/staff/x@example.com`, { ok: true });
  await world.openShop();
  const p = await world.customer();
  await button(p, 'See menu').click();
  await expect(p.locator('.item')).toHaveCount(2);
});
Then('the harmful text is only shown as text', async ({ world }) => {
  for (const p of [await world.customer(), await world.staff()]) {
    expect(await p.evaluate(() => (window as any).hacked)).toBeUndefined();
    await expect(p.locator('body img')).toHaveCount(0);
    await expect(p.locator('#shop')).toHaveText('<img src=x onerror=hacked=1>');
  }
});
Then("the public shop page does not hold the vendor's name, number or email", async ({ world }) => {
  const r = await fetch(`http://127.0.0.1:8080/v1/projects/demo-zippick/databases/(default)/documents/shopPages/${world.code}`);
  expect(r.status).toBe(200);
  const all = await r.text();
  for (const secret of ['Lakshmi', '9876501234', '@example.com']) expect(all).not.toContain(secret);
});

// ---- layout ----
When('the {} page is opened on a small phone', async ({ world }, name: string) => {
  const page = name === 'admin' ? await admin(world) : await vendor(world);
  await page.setViewportSize({ width: 320, height: 700 });
  if (name === 'vendor form') await button(page, 'Change my application').click();
  if (name === 'admin') await (await card(world, 'To check')).getByText(/^Menu \(/).click();
  world.notes.looking = page;
});
Then('nothing sticks out of that page', async ({ world }) => expect(await world.notes.looking.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0));
