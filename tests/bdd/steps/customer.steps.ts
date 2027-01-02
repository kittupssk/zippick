import { expect } from '@playwright/test';
import { Given, When, Then } from '../support/fixtures.ts';
import { button, sees } from '../support/world.ts';

const text = (t: string) => t.replace(/\{(\d+) spaces\}/, (_, n) => ' '.repeat(+n));

Given('the customer has ordered {string}', ({ world }, items: string) => world.order(items));
Given('the customer has ordered {string} for the first time', ({ world }, items: string) => world.order(items));
Given('the customer has ordered {string} for {string}', ({ world }, items: string, time: string) => world.order(items, { time }));
Given('the customer has ordered {string} as {string} with the number {string}', ({ world }, items: string, name: string, phone: string) => world.order(items, { name, phone }));
When('the customer orders {string}', ({ world }, items: string) => world.order(items));

When('the customer types {string}', async ({ world }, words: string) => {
  const page = await world.customer();
  await page.locator('#msg').fill(words);
  await page.locator('#msg').press('Enter');
});
Given('the customer has typed {string}', async ({ world }, words: string) => {
  const page = await world.customer();
  await page.locator('#msg').fill(words);
  await page.locator('#msg').press('Enter');
  await sees(page, 'Is this right?');
});
When('the customer fills in an order', ({ world }) => world.fillOrder('1 egg bajji'));
When('the customer fills in an order with the mobile number {string}', ({ world }, phone: string) => world.fillOrder('1 egg bajji', { phone }));
When('the customer fills in an order with the name {string}', ({ world }, name: string) => world.fillOrder('1 egg bajji', { name: text(name) }));
When('the customer fills in an order with a name of {int} letters', async ({ world }, n: number) => {
  await world.fillOrder('1 egg bajji', { name: '' });
  await (await world.customer()).locator('#cname').pressSequentially('a'.repeat(n));
});
async function choose(world: any, items: string) {
  const page = await world.customer();
  await page.locator('#msg').fill(items);
  await page.locator('#msg').press('Enter');
  await button(page, "Yes, that's right").click();
  return page;
}
When('the customer chooses {string}', async ({ world }, items: string) => { await choose(world, items); });
When('the customer chooses {string} and a time', async ({ world }, items: string) => world.pickTime(await choose(world, items)));
When('the customer presses {string}', async ({ world }, name: string) => button(await world.customer(), name).click());
When('the customer taps {string} twice quickly', async ({ world }, name: string) => {
  await button(await world.customer(), name).evaluate((b: HTMLButtonElement) => { b.click(); b.click(); });
});
When('the customer refreshes the page', async ({ world }) => { await (await world.customer()).reload(); });
When('the customer cancels the order', async ({ world }) => {
  const page = await world.customer();
  await button(page, 'Cancel order').click();
  await sees(page, 'Press Cancel order again to confirm.');
  await button(page, 'Cancel order').click();
  await expect(page.getByText('Cancelled').first()).toBeVisible();
});
When('the customer closes the finished order', async ({ world }) => button(await world.customer(), 'OK').click());

Then('the customer sees {string}', async ({ world }, words: string) => sees(await world.customer(), words));
Then('the customer does not see {string}', async ({ world }, words: string) => expect((await world.customer()).getByText(words)).toHaveCount(0));
Then('the customer has no {string} button', async ({ world }, name: string) => expect((await world.customer()).getByRole('button', { name })).toHaveCount(0));
Then('the order to check is {string} for ₹{word}', async ({ world }, order: string, total: string) => {
  const card = (await world.customer()).locator('.b.card').filter({ hasText: 'Is this right?' });
  await expect(card.locator('.tot')).toHaveText(`Total₹${total}`);
  const lines = await card.locator('.rev').evaluateAll(rows => rows.map(r => `${r.querySelector('.qty b')!.textContent} ${r.querySelector('span')!.firstChild!.textContent}`));
  expect(lines.sort()).toEqual(order.split(', ').sort());
});
Then('the name box holds {string} and the number box holds {string}', async ({ world }, name: string, phone: string) => {
  const page = await world.customer();
  await expect(page.locator('#cname')).toHaveValue(name);
  await expect(page.locator('#cphone')).toHaveValue(phone);
});

// ---- pickup times ----
const times = async (world: any) => (await world.customer()).locator('.slots button');
Then('the first time offered is {string}', async ({ world }, t: string) => expect((await times(world)).first()).toHaveText(t));
Then('the last time offered is {string}', async ({ world }, t: string) => {
  await button(await world.customer(), 'Later times').click();
  await expect((await times(world)).last()).toHaveText(t);
});
Then('the first time is marked {string}', async ({ world }, mark: string) => {
  await expect((await times(world)).first()).toContainText(mark);
  await expect((await times(world)).first()).toBeDisabled();
});
Then('no time is marked {string}', async ({ world }, mark: string) => {
  await expect((await times(world)).first()).toBeVisible();
  await expect((await times(world)).filter({ hasText: mark })).toHaveCount(0);
});

// ---- menu ----
async function menuRow(world: any, name: string) {
  const page = await world.customer();
  if (!(await page.locator('.item').count())) await button(page, 'See menu').click();
  return page.locator('.item').filter({ has: page.getByText(name, { exact: true }) });
}
Then("the customer's menu shows {string} as sold out", async ({ world }, name: string) => {
  const row = await menuRow(world, name);
  await expect(row).toContainText('sold out');
  await expect(row.getByRole('button')).toHaveCount(0);
});
Then("the customer's menu shows {string} at {string}", async ({ world }, name: string, price: string) => expect(await menuRow(world, name)).toContainText(`${price},`));
Then('the customer can add {string}', async ({ world }, name: string) => expect((await menuRow(world, name)).getByRole('button')).toBeVisible());

Then('a late cancel by the customer is refused', async ({ world }) => {
  const code = await world.store(await world.customer(), async store => {
    const id = (window as any).ZP.shop.day + '-1';
    try { await store.cancel(id); return 'cancelled'; } catch (e: any) { return e.code; }
  });
  expect(code).toBe('late');
});

Then('the customer sees token {int} above token {int}', async ({ world }, newer: number, older: number) => {
  const page = await world.customer();
  await expect(page.locator('.tick .code')).toHaveText([String(newer), String(older)]);
  await page.reload();
  await expect(page.locator('.tick .code')).toHaveText([String(newer), String(older)]);
});
