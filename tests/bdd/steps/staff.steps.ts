import { expect } from '@playwright/test';
import type { DataTable } from 'playwright-bdd';
import { Given, When, Then } from '../support/fixtures.ts';
import { button, sees } from '../support/world.ts';

Given('the shop is taking orders', ({ world }) => world.openShop());
Given('the staff page is open but the shop is not', async ({ world }) => { await world.staff(); });
Given('each time holds {int} order(s)', ({ world }, cap: number) => { world.shop.cap = cap; });
Given('the shop is live and not a test page', ({ world }) => { world.shop.live = true; });
const minutes = (t: string) => { const [, h, m, ap] = t.match(/(\d+):(\d+) ([AP])M/)!; return ((+h % 12) + (ap === 'P' ? 12 : 0)) * 60 + +m; };
Given('the shop is open from {string} to {string}', ({ world }, from: string, to: string) => { Object.assign(world.shop, { open: minutes(from), close: minutes(to) }); });
Given('the time in India is {string}', ({ world }, t: string) => { world.now = Date.parse('2027-03-10T00:00:00+05:30') + minutes(t) * 60_000; });
Given("the customer's phone is set to {string}", ({ world }, zone: string) => { world.timezone = zone; });
When(/^(\d+) minutes? pass(?:es)?$/, ({ world }, n: string) => world.pass(+n));

When('the staff press {string} on token {int}', async ({ world }, name: string, token: number) => button(await world.card(token), name).click());
When('the staff press {string}', async ({ world }, name: string) => button(await world.staff(), name).click());
When('the staff open {string}', async ({ world }, tab: string) => button(await world.staff(), tab).click());
When('the staff refresh the page', async ({ world }) => {
  const page = await world.staff();
  await page.addInitScript(() => {
    (window as any).everShown = '';
    new MutationObserver(() => { (window as any).everShown += document.getElementById('main')?.innerText + '|'; }).observe(document, { childList: true, subtree: true });
  });
  await page.reload();
});
Given('the staff have finished token {int}', async ({ world }, token: number) => {
  await button(await world.card(token), 'Accept').click();
  await button(await world.card(token), 'Collected').click();
  await expect(await world.card(token)).toHaveCount(0);
});

Then('the staff see {string}', async ({ world }, words: string) => sees(await world.staff(), words));
Then('the staff do not see {string}', async ({ world }, words: string) => expect((await world.staff()).locator('main').getByText(words)).toHaveCount(0));
Then('the staff see token {int}', async ({ world }, token: number) => expect(await world.card(token)).toBeVisible());
Then('the staff see {string} on token {int}', async ({ world }, words: string, token: number) => expect(await world.card(token)).toContainText(words));
Then('the staff see token {int} with {string} and a total of ₹{int}', async ({ world }, token: number, item: string, total: number) => {
  await expect((await world.card(token)).getByRole('listitem')).toHaveText([item]);
  await expect(await world.card(token)).toContainText(`₹${total} to collect`);
});
Then('the staff see token {int} with {string}, {string} and a total of ₹{int}', async ({ world }, token: number, a: string, b: string, total: number) => {
  const items = await (await world.card(token)).getByRole('listitem').allInnerTexts();
  expect(items.sort()).toEqual([a, b].sort());
  await expect(await world.card(token)).toContainText(`₹${total} to collect`);
});
Then('the staff have {int} order(s)', async ({ world }, n: number) => {
  const page = await world.staff();
  await page.waitForTimeout(world.live ? 1500 : 300); // long enough for an unwanted extra order to show up
  await expect(page.locator('.ord')).toHaveCount(n);
});
Then('the name on token {int} has {int} letters', async ({ world }, token: number, n: number) => {
  expect((await (await world.card(token)).getByRole('heading').innerText()).split(' · ')[1]).toHaveLength(n);
});
Then('the staff see the tokens in the order {string}', async ({ world }, order: string) => {
  await expect(async () => {
    const heads = await (await world.staff()).locator('.ord h3').allInnerTexts();
    expect(heads.map(h => h.match(/\d+/)![0]).join(', ')).toBe(order);
  }).toPass({ timeout: 8000 });
});
Then('the cooking list shows {string}', async ({ world }, words: string) => expect((await world.staff()).locator('.cook')).toHaveText(words));
Then('token {int} has a {string} button', async ({ world }, token: number, name: string) => {
  // the staff screen redraws itself twice a minute, so move on to the next redraw
  if (!world.live) await world.pass(1);
  await expect(button(await world.card(token), name)).toBeVisible();
});
Then('token {int} has no {string} button', async ({ world }, token: number, name: string) => {
  await expect(await world.card(token)).toBeVisible();
  await expect((await world.card(token)).getByRole('button', { name, exact: true })).toHaveCount(0);
});
Then('token {int} has no links', async ({ world }, token: number) => {
  await expect(await world.card(token)).toBeVisible();
  await expect((await world.card(token)).getByRole('link')).toHaveCount(0);
});

// ---- menu ----
async function menuLine(world: any, name: string) {
  const page = await world.staff();
  await button(page, 'Menu').click();
  return page.locator('.lvi').filter({ has: page.getByText(name, { exact: true }) });
}
const soldOut = async (world: any, name: string, press: string, then: string) => {
  const line = await menuLine(world, name);
  await button(line, press).click();
  await expect(button(line, then)).toBeVisible();
};
When('the staff mark {string} as sold out', ({ world }, name: string) => soldOut(world, name, 'Sold out', 'Bring back'));
Given('the staff have marked {string} as sold out', ({ world }, name: string) => soldOut(world, name, 'Sold out', 'Bring back'));
When('the staff bring back {string}', ({ world }, name: string) => soldOut(world, name, 'Bring back', 'Sold out'));
When('the staff change the price of {string} to {string}', async ({ world }, name: string, price: string) => {
  const box = (await menuLine(world, name)).getByRole('textbox');
  await box.fill(price);
  await box.press('Tab');
  const page = await world.staff();
  await expect(page.locator('#toast')).toContainText(/Price changed|not valid/);
  await button(page, 'Orders').or(page.getByRole('button', { name: /^Orders \(/ })).first().click();
});
When('the staff start a new day', async ({ world }) => {
  const page = await world.staff();
  await sees(page, 'Not open yet');
  await button(page, 'Start taking orders').click();
});

// ---- summary ----
Given('yesterday had these orders:', async ({ world }, table: DataTable) => {
  for (const r of table.hashes()) await world.oldOrder({ daysAgo: 1, no: +r.no, st: r.status, total: +r.total, acceptedAfter: +r['accepted after'] });
});
Then('the summary shows ₹{int} sales, {int} collected, {int} not collected and {int} orders', async ({ world }, sales: number, got: number, missed: number, all: number) => {
  await expect((await world.staff()).locator('.nums.four > div')).toHaveText([`₹${sales}sales`, `${got}collected`, `${missed}not collected`, `${all}orders in all`]);
});
Then('the summary shows {string} to accept', async ({ world }, t: string) => expect((await world.staff()).locator('.facts div').filter({ hasText: 'Time you take to accept' }).locator('dd')).toHaveText(t));
Then('the most ordered item is {string} with {int}', async ({ world }, name: string, q: number) => expect((await world.staff()).locator('.top li').first()).toHaveText(`${name}${q}`));
