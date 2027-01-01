import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { expect } from '@playwright/test';
import { Given, When, Then } from '../support/fixtures.ts';
import { sees } from '../support/world.ts';

// ---- who may see the staff screen ----
Given('a stranger opens the staff page', async ({ world }) => { world.notes.staffKnown = true; await world.staff(); });
When('the stranger signs in as {string}', async ({ world }, email: string) => world.signIn(await world.staff(), email));
Given("the owner's account is removed from the staff list", async ({ world }) => {
  const r = await fetch(`http://127.0.0.1:8080/v1/projects/demo-zippick/databases/(default)/documents/shops/${world.code}/staff/${world.owner}`, { method: 'DELETE', headers: { authorization: 'Bearer owner' } });
  expect(r.ok).toBe(true);
});
When('another customer asks for token {int} by its number', async ({ world }, token: number) => {
  const page = await world.customer('another customer');
  await sees(page, 'Welcome!');
  world.notes.answer = await page.evaluate(no => new Promise(done => { const zp = (window as any).ZP; zp.store.watchOrder(`${zp.shop.day}-${no}`, done); }), token);
});
Then('nothing is returned', ({ world }) => expect(world.notes.answer).toBeNull());

// ---- harmful input ----
Then('no harmful code ran on any page', async ({ world }) => {
  for (const page of [await world.customer(), await world.staff()]) {
    await page.mouse.move(100, 300);
    expect(await page.evaluate(() => (window as any).hacked)).toBeUndefined();
    await expect(page.locator('main img, main script, main [onload], main [onmouseover]')).toHaveCount(0);
  }
});
async function attack(world: any, l: string, total: number) {
  const page = await world.customer();
  await sees(page, 'Welcome!');
  await world.store(page, (store: any, o: any) => {
    const s = (window as any).ZP.shop;
    return store.place({ ...o, day: s.day, slot: s.to - 15 });
  }, { name: 'Attacker', phone: '9876500000', l, total, key: 'attack' });
}
When('an attacker sends an order with the item {string}', ({ world }, n: string) => attack(world, JSON.stringify([{ n, q: 1, p: 10 }]), 10));
When('an attacker sends an order for {int} {string} with a total of ₹{int}', ({ world }, q: number, n: string, total: number) => attack(world, JSON.stringify([{ n, q, p: 50 }]), total));
When('an attacker sends an order whose item list is {string}', ({ world }, l: string) => attack(world, l, 50));
Given("the customer's saved data is damaged", async ({ world }) => {
  const page = await world.customer();
  await sees(page, 'Welcome!');
  await page.evaluate(key => { localStorage.setItem(key, '{"cart":{"1"'); }, `zippick-${world.code}`);
});

// ---- privacy ----
When('the customer orders {string} and every web request is recorded', async ({ world }, items: string) => {
  const page = await world.customer();
  const urls: string[] = world.notes.urls = [];
  page.context().on('request', r => urls.push(decodeURIComponent(r.url())));
  await page.reload();
  await world.order(items);
  await (await world.staff()).reload();
  urls.push(page.url());
});
Then('no web address holds {string} or {string}', ({ world }, a: string, b: string) => {
  expect(world.notes.urls.length).toBeGreaterThan(2);
  expect(world.notes.urls.filter((u: string) => u.includes(a) || u.includes(b))).toEqual([]);
});
Then('the public shop data does not hold {string} or {string}', async ({ world }, a: string, b: string) => {
  const page = await world.customer('another customer');
  await sees(page, 'Welcome!');
  await expect.poll(() => page.evaluate(() => (window as any).ZP.day?.n)).toBe(1);
  const all = await page.evaluate(() => JSON.stringify([(window as any).ZP.shop, (window as any).ZP.day]));
  expect(all).not.toContain(a);
  expect(all).not.toContain(b);
});
Then('the customer page has no link to the staff page', async ({ world }) => expect((await world.customer()).locator('a[href*=staff]')).toHaveCount(0));

// ---- what is published ----
const list = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap(f => f.isDirectory() ? list(path.join(dir, f.name)) : [path.join(dir, f.name)]);
When('the real site is built', ({}) => { expect(fs.existsSync('_site/index.html'), 'run python3 scripts/build_shops.py first').toBe(true); });
Then('the site holds no Excel files, tests, access rules or source code', ({}) => {
  const odd = list('_site').filter(f => !/^_site\/(404\.html|index\.html|staff\/manifest\.webmanifest|assets\/[\w.-]+\.(js|css|png)|[a-z0-9]{2,20}\/(index\.html|staff\/(index\.html|manifest\.webmanifest)))$/.test(f));
  expect(odd).toEqual([]);
});
Then('every shop page says {string}', ({}, words: string) => {
  const pages = list('_site').filter(f => f.endsWith('index.html'));
  expect(pages.length).toBeGreaterThan(2);
  for (const f of pages) expect(fs.readFileSync(f, 'utf8'), f).toContain(`<meta name="robots" content="${words}">`);
});
Then('no file in the project holds a private key, service account or access token', ({}) => {
  const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], { encoding: 'utf8' }).split('\0').filter(f => f && fs.existsSync(f));
  expect(files.length).toBeGreaterThan(10);
  const secret = /-----BEGIN [A-Z ]*PRIVATE KEY-----|"private_key"\s*:\s*"|"type"\s*:\s*"service_account"|\bgh[pousr]_[A-Za-z0-9]{36}|\bgithub_pat_\w{40}|\bya29\.[\w-]{30}|\bAKIA[0-9A-Z]{16}\b|\brzp_(live|test)_\w{14}/;
  expect(files.filter(f => secret.test(fs.readFileSync(f, 'latin1')))).toEqual([]);
});
Then('the Firebase settings hold only the public web fields', ({}) => {
  const known = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'];
  expect(Object.keys(JSON.parse(fs.readFileSync('config/firebase-web.json', 'utf8'))).filter(k => !known.includes(k))).toEqual([]);
});
