import { expect } from '@playwright/test';
import { Given, When, Then } from '../support/fixtures.ts';
import { collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where, type Rules } from '../support/rules.ts';
import { DAY, indiaDay } from '../support/world.ts';

const YESTERDAY = indiaDay(Date.now() - DAY);
Given('the database has an open shop', async ({ rules }) => { await rules.setUp(); await rules.open(); });
Given('the shop is paused', ({ rules }) => rules.open({ paused: true }));
Given('the shop was last seen {int} minutes ago', ({ rules }, n: number) => rules.open({ seen: new Date(Date.now() - n * 60_000) }));
Given('the shop was opened for yesterday only', ({ rules }) => rules.open({ day: YESTERDAY }));
Given('the shop is open for yesterday', ({ rules }) => rules.open({ day: YESTERDAY }));
Given('the shop has never opened', ({ rules }) => rules.admin(d => deleteDoc(rules.shopDoc(d))));
Then('it is allowed', ({ rules }) => expect(rules.outcome).toBe('allowed'));
Then('it is refused', ({ rules }) => expect(rules.outcome).toBe('refused'));

// ---- placing ----
Given('{string} has placed an order', ({ rules }, who: string) => rules.place(who));
When('{string} places a correct order', ({ rules }, who: string) => rules.attempt(rules.place(who)));
When(/^"([^"]*)" places an order where "([^"]*)" is (.+)$/, ({ rules }, who: string, field: string, value: string) => rules.attempt(rules.place(who, { [field]: JSON.parse(value) })));
When('{string} places an order without {string}', ({ rules }, who: string, field: string) => rules.attempt(rules.place(who, { [field]: undefined })));
When('{string} places an order with an item list of {int} letters', ({ rules }, who: string, n: number) => rules.attempt(rules.place(who, { l: 'x'.repeat(n) })));
When('{string} places an order for yesterday', ({ rules }, who: string) => rules.attempt(rules.place(who, { day: YESTERDAY })));
When(/^"([^"]*)" tries to cheat the counter by (.+)$/, async ({ rules }, who: string, trick: string) => {
  const cheat: Record<string, () => Promise<void>> = {
    'placing an order without counting it': () => rules.place(who, {}, {}, ['order']),
    'counting an order that does not exist': () => rules.place(who, {}, {}, ['counter']),
    'counting a different time': () => rules.place(who, {}, { s: { 1155: 1 } }),
    'leaving the time uncounted': () => rules.place(who, {}, { s: {} }),
    'adding two at once': () => rules.place(who, {}, { s: { 1140: 2 } }),
    'setting the counter back to zero': async () => { await rules.place(who); await setDoc(rules.dayDoc(rules.as(who)), { n: 0, s: {}, last: `${rules.day}-1` }); },
    'adding an extra field to the counter': () => rules.place(who, {}, { note: 'hello' }),
  };
  await rules.attempt(cheat[trick]());
});

// ---- reading ----
const orders = (r: Rules, who: string) => collection(r.as(who), r.path, 'orders');
When('{string} reads order {int}', ({ rules }, who: string, no: number) => rules.attempt(getDoc(rules.orderDoc(rules.as(who), no))));
When('{string} lists all orders', ({ rules }, who: string) => rules.attempt(getDocs(orders(rules, who))));
When('{string} lists their own orders', ({ rules }, who: string) => rules.attempt(getDocs(query(orders(rules, who), where('uid', '==', rules.uid(who))))));
When('{string} searches for the phone number {string}', ({ rules }, who: string, phone: string) => rules.attempt(getDocs(query(orders(rules, who), where('phone', '==', phone)))));
When('{string} lists the staff', ({ rules }, who: string) => rules.attempt(getDocs(collection(rules.as(who), rules.path, 'staff'))));

// ---- changing ----
When(/^"([^"]*)" changes "([^"]*)" of order (\d+) to (.+)$/, ({ rules }, who: string, field: string, no: string, value: string) => rules.attempt(updateDoc(rules.orderDoc(rules.as(who), +no), { [field]: JSON.parse(value) })));
When(/^"([^"]*)" (accepts with the real time|accepts with a made-up time|accepts and fills in the collected time|fills in the accepted time) on order (\d+)$/, ({ rules }, who: string, action: string, no: string) => rules.attempt(updateDoc(rules.orderDoc(rules.as(who), +no), ({
  'accepts with the real time': { st: 'ok', 't.ok': serverTimestamp() },
  'accepts with a made-up time': { st: 'ok', 't.ok': new Date(0) },
  'accepts and fills in the collected time': { st: 'ok', 't.ok': serverTimestamp(), 't.done': serverTimestamp() },
  'fills in the accepted time': { 't.ok': serverTimestamp() },
} as Record<string, object>)[action])));
When('{string} cancels order {int}', ({ rules }, who: string, no: number) => rules.attempt(rules.cancel(who, no)));
When('{string} cancels order {int} without freeing the time', ({ rules }, who: string, no: number) => rules.attempt(rules.cancel(who, no, false)));
Given('{string} has cancelled order {int}', ({ rules }, who: string, no: number) => rules.cancel(who, no));
Given('the owner has marked order {int} as ready', ({ rules }, no: number) => updateDoc(rules.orderDoc(rules.as('the owner'), no), { st: 'ready' }));
When('{string} deletes order {int}', ({ rules }, who: string, no: number) => rules.attempt(deleteDoc(rules.orderDoc(rules.as(who), no))));
When('{string} pauses the shop', ({ rules }, who: string) => rules.attempt(updateDoc(rules.shopDoc(rules.as(who)), { paused: true })));
When('{string} adds a staff member', ({ rules }, who: string) => rules.attempt(setDoc(doc(rules.as(who), rules.path, 'staff', 'new@example.com'), { ok: true })));
When(/^"([^"]*)" (saves|reads|adds phone numbers to) a daily summary$/, ({ rules }, who: string, action: string) => {
  const ref = doc(rules.as(who), rules.path, 'summary', rules.day);
  const s = { day: rules.day, orders: 1, collected: 1, missed: 0, cancelled: 0, declined: 0, open: 0, sales: 50, busy: null, items: [], accept: { n: 0, secs: 0 } };
  return rules.attempt(action === 'reads' ? getDoc(ref) : setDoc(ref, action === 'saves' ? s : { ...s, phones: ['9876543210'] }));
});
When('{string} writes somewhere else in the database', ({ rules }, who: string) => rules.attempt(setDoc(doc(rules.as(who), 'other/one'), { a: 1 })));
