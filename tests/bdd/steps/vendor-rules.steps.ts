import { Given, When } from '../support/fixtures.ts';
import { collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, updateDoc, type Rules } from '../support/rules.ts';

const code = (r: Rules) => r.path.split('/')[1];
const application = (r: Rules, who: string) => ({ uid: r.uid(who), email: r.email(who), person: 'Lakshmi', phone: '9876543210', name: 'Test Shop', code: code(r), area: 'Hyderabad', fssai: '12345678901234', veg: false, menu: '[{"n":"Tea","p":15}]', open: 1020, close: 1320, notice: 20, cap: 3, st: 'pending', note: '', at: serverTimestamp() });
const page = (r: Rules) => ({ name: 'Test Shop', area: 'Hyderabad', fssai: '12345678901234', veg: false, menu: '[{"n":"Tea","p":15}]', open: 1020, close: 1320, notice: 20, cap: 3, owner: r.uid('vendor A'), on: true, live: false });
const mine = (r: Rules, who: string) => doc(r.as(who), 'vendors', r.uid('vendor A'));
const shopPage = (r: Rules, who: string) => doc(r.as(who), 'shopPages', code(r));

Given('the database is ready for vendors', ({ rules }) => rules.setUp());
Given('{string} has an application waiting', ({ rules }, who: string) => setDoc(doc(rules.as(who), 'vendors', rules.uid(who)), application(rules, who)));
Given("vendor A's shop is approved", async ({ rules }) => {
  await setDoc(mine(rules, 'vendor A'), application(rules, 'vendor A'));
  await updateDoc(mine(rules, 'the admin'), { st: 'approved', note: '' });
  await setDoc(shopPage(rules, 'the admin'), page(rules));
});
Given('the admin has switched the shop off', ({ rules }) => updateDoc(shopPage(rules, 'the admin'), { on: false }));
When('{string} applies', ({ rules }, who: string) => rules.attempt(setDoc(doc(rules.as(who), 'vendors', rules.uid(who)), application(rules, who))));
When(/^"([^"]*)" applies with "([^"]*)" as (.+)$/, ({ rules }, who: string, field: string, value: string) => rules.attempt(setDoc(doc(rules.as(who), 'vendors', rules.uid(who)), { ...application(rules, who), [field]: JSON.parse(value) })));

const actions: Record<string, (r: Rules, who: string) => Promise<unknown>> = {
  "reads vendor A's application": (r, w) => getDoc(mine(r, w)),
  'lists every application': (r, w) => getDocs(collection(r.as(w), 'vendors')),
  'approves vendor A': (r, w) => updateDoc(mine(r, w), { st: 'approved', note: '' }),
  "changes vendor A's phone number": (r, w) => updateDoc(mine(r, w), { phone: '9999999999' }),
  'creates a shop page': (r, w) => setDoc(shopPage(r, w), page(r)),
  'makes vendor A an admin': (r, w) => setDoc(doc(r.as(w), 'admins', r.email('vendor A')), { ok: true }),
  'adds vendor A as staff': (r, w) => setDoc(doc(r.as(w), r.path, 'staff', r.email('vendor A')), { ok: true }),
  'withdraws the application': (r, w) => deleteDoc(mine(r, w)),
  'reads the shop page': (r, w) => getDoc(shopPage(r, w)),
  'changes the menu': (r, w) => updateDoc(shopPage(r, w), { menu: '[{"n":"Tea","p":20}]' }),
  "changes the shop's name": (r, w) => updateDoc(shopPage(r, w), { name: 'Another Shop' }),
  "changes the shop's licence number": (r, w) => updateDoc(shopPage(r, w), { fssai: '99999999999999' }),
  'makes the shop live': (r, w) => updateDoc(shopPage(r, w), { live: true }),
  'switches the shop on': (r, w) => updateDoc(shopPage(r, w), { on: true }),
  'sends the application again': (r, w) => setDoc(mine(r, w), application(r, w)),
  'lists every shop page': (r, w) => getDocs(collection(r.as(w), 'shopPages')),
};
for (const [name, run] of Object.entries(actions)) When(`{string} ${name}`, ({ rules }, who: string) => rules.attempt(run(rules, who)));
