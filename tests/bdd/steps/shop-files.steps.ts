import fs from 'node:fs';
import path from 'node:path';
import { expect } from '@playwright/test';
import { Given, When, Then } from '../support/fixtures.ts';
import { button, sees } from '../support/world.ts';

const cell = (v: string) => v === '' ? null : /^-?\d+$/.test(v) ? +v : v;
Given('a correct shop file', ({ files }) => files.save());
Given('a correct shop file called {string}', ({ files }, name: string) => files.save(name));
Given('a shop file where {string} is {string}', ({ files }, label: string, value: string) => { files.shop[label] = cell(value); files.save(); });
Given('a shop file with the menu row {string} at {string}', ({ files }, item: string, price: string) => { files.menu.push([item || null, '', cell(price)]); files.save(); });
Given('a shop file without a {string} sheet', ({ files }, sheet: string) => { files.sheets = files.sheets.filter(s => s !== sheet); files.save(); });
Given('a second shop file with a wrong price', ({ files }) => { files.menu.push(['Tea', '', 'ten']); files.save('test2'); });
When('the file is removed', ({ files }) => { fs.rmSync(path.join(files.root, 'shops/test1.xlsx')); });
When('the site is built', ({ files }) => files.build());
Then('the build works', ({ files }) => expect(files.result.ok, files.result.message).toBe(true));
Then('the build stops and says {string}', ({ files }, message: string) => { expect(files.result.ok).toBe(false); expect(files.result.message).toContain(message); });
Then('the site has the pages {string} and {string}', ({ files }, a: string, b: string) => { expect([files.exists(a), files.exists(b)]).toEqual([true, true]); });
Then('the site no longer has {string}', ({ files }, f: string) => { expect(files.result.ok, files.result.message).toBe(true); expect(files.exists(f)).toBe(false); });
Then('the shop opens at minute {int}', ({ files }, n: number) => { expect(files.result.ok, files.result.message).toBe(true); expect(files.page().wa.open).toBe(n); });
Then('the page holds the shop name only as text', ({ files }) => {
  expect(files.result.ok, files.result.message).toBe(true);
  for (const f of ['test1/index.html', 'test1/staff/index.html']) expect(files.read(f)).not.toContain('<script>hacked');
  expect(files.page().name).toContain('</script>');
});

// ---- the set-up screen ----
const owner = (world: any) => world.phone('owner', '');
Given('the owner is on the set-up screen', async ({ world }) => button(await owner(world), 'Set up a shop').click());
When('the owner types the shop name {string}', async ({ world }, name: string) => (await owner(world)).locator('#sname').fill(name));
Then("the shop's address ends with {string}", async ({ world }, end: string) => expect((await owner(world)).locator('#addr')).toHaveText(new RegExp(`/${end}$`)));
const paste = async (world: any, menu: string) => {
  const page = await owner(world);
  await button(page, 'Paste a list').click();
  await page.locator('#paste').fill(menu);
  await button(page, 'Check the menu').click();
};
When('the owner pastes this menu:', ({ world }, menu: string) => paste(world, menu));
Given('the owner has pasted a menu for {string}', async ({ world }, name: string) => { await (await owner(world)).locator('#sname').fill(name); await paste(world, 'Idli 40\nTea 15'); });
Then(/^(\d+) items? (?:is|are) ready$/, async ({ world }, n: string) => sees(await owner(world), `${n} items ready`));
Then('the owner sees {string}', async ({ world }, words: string) => sees(await owner(world), words));
When('the owner asks for the short name {string} and downloads the file', async ({ world }, code: string) => {
  const page = await owner(world);
  await page.locator('#scode').fill(code);
  await button(page, 'Download the shop file').click();
});
When('the owner downloads the shop file', async ({ world, files }) => {
  const page = await owner(world);
  const [download] = await Promise.all([page.waitForEvent('download'), button(page, 'Download the shop file').click()]);
  world.notes.file = download.suggestedFilename();
  await download.saveAs(path.join(files.root, 'shops', world.notes.file));
});
Then('the file is called {string}', ({ world }, name: string) => expect(world.notes.file).toBe(name));
Then('the page builder accepts it', ({ files }) => {
  files.build();
  expect(files.result.ok, files.result.message).toBe(true);
  expect(files.page('ts')).toMatchObject({ name: 'Test Shop', wa: { direct: true, open: 1020, close: 1320 }, menu: [{ n: 'Idli', p: 40 }, { n: 'Tea', p: 15 }] });
});
When('a customer opens the address {string}', async ({ world }, address: string) => { const p = await world.phone('visitor', ''); await p.goto(new URL(address, p.url()).href); });
Then('the page address ends with {string}', async ({ world }, end: string) => expect(await world.phone('visitor', '')).toHaveURL(new RegExp(`${end}$`)));
