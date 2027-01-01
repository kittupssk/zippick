import fs from 'node:fs';
import type { TestInfo } from '@playwright/test';
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where, writeBatch, type Firestore } from 'firebase/firestore';
import { DAY, indiaDay } from './world.ts';

let shared: Promise<RulesTestEnvironment> | undefined;
const environment = () => shared ??= initializeTestEnvironment({ projectId: 'demo-zippick', firestore: { rules: fs.readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });

const PEOPLE: Record<string, [string, { email?: string; email_verified?: boolean }?]> = {
  'customer A': ['a'], 'customer B': ['b'],
  'the owner': ['o', { email: 'Owner@example.com', email_verified: true }],
  'staff of another shop': ['r', { email: 'rival@example.com', email_verified: true }],
  'the admin': ['admin', { email: 'admin@example.com', email_verified: true }],
  'someone with an unverified email': ['f', { email: 'owner@example.com', email_verified: false }],
};

/** Talks to Firestore directly, the way an attacker would, without the ZipPick pages. */
export class Rules {
  readonly path: string;
  day = indiaDay(Date.now() + DAY); // tomorrow, so that every pickup time is still ahead
  outcome = '';
  private env!: RulesTestEnvironment;

  constructor(info: TestInfo) { this.path = 'shops/r' + Buffer.from(info.testId + info.retry).toString('hex').slice(-18); }

  async setUp() {
    this.env = await environment();
    await this.admin(async d => { await setDoc(doc(d, this.path, 'staff', 'owner@example.com'), { ok: true }); await setDoc(doc(d, 'shops/other/staff/rival@example.com'), { ok: true }); await setDoc(doc(d, 'admins/admin@example.com'), { ok: true }); });
  }
  async close() { shared = undefined; await this.env?.cleanup(); }

  admin = (run: (d: Firestore) => Promise<unknown>) => this.env.withSecurityRulesDisabled(c => run(c.firestore() as unknown as Firestore) as Promise<void>);
  as(who: string): Firestore {
    if (who === 'a visitor who is not signed in') return this.env.unauthenticatedContext().firestore() as unknown as Firestore;
    const person = this.person(who);
    if (!person) throw new Error(`Unknown person: ${who}`);
    return this.env.authenticatedContext(...person as [string]).firestore() as unknown as Firestore;
  }
  uid = (who: string) => this.person(who)?.[0] ?? 'nobody';
  email = (who: string) => (this.person(who)?.[1]?.email ?? 'nobody@example.com').toLowerCase();
  /** Vendors get their own id in each scenario, because applications are kept by id. */
  private person(who: string): (typeof PEOPLE)[string] | undefined {
    const id = who.replace('vendor ', 'v') + this.path.slice(-18);
    return who.startsWith('vendor ') ? [id, { email: `${id}@example.com`.toLowerCase(), email_verified: true }] : PEOPLE[who];
  }

  /** Remembers whether the rules allowed an action. Any other kind of error is a broken test, so it is thrown. */
  async attempt(action: Promise<unknown>) {
    try { await action; this.outcome = 'allowed'; } catch (e: any) {
      if (e.code !== 'permission-denied') throw e;
      this.outcome = 'refused';
    }
  }

  shopDoc = (d: Firestore) => doc(d, this.path);
  dayDoc = (d: Firestore, day = this.day) => doc(d, this.path, 'days', day);
  orderDoc = (d: Firestore, no: number, day = this.day) => doc(d, this.path, 'orders', `${day}-${no}`);
  open = (more = {}) => this.admin(d => setDoc(this.shopDoc(d), { day: this.day, paused: false, cap: 2, from: 1020, to: 1320, out: [], prices: {}, seen: serverTimestamp(), ...more }));

  /** A correct order, except for the changes a scenario asks for. */
  async place(who: string, change: Record<string, unknown> = {}, counter: Record<string, unknown> = {}, parts = ['order', 'counter']) {
    const day = String(change.day ?? this.day);
    let before: any = { n: 0, s: {} };
    await this.admin(async d => { before = (await getDoc(this.dayDoc(d, day))).data() ?? before; });
    const no = before.n + 1, slot = String(change.slot ?? 1140), d = this.as(who), batch = writeBatch(d);
    const order: Record<string, unknown> = { name: 'Asha', phone: '9876543210', l: '[{"n":"Egg Bajji","q":1,"p":50}]', total: 50, day, slot: 1140, key: `k${no}`, uid: this.uid(who), no, st: 'new', here: false, made: serverTimestamp(), ...change };
    for (const k in order) if (order[k] === undefined) delete order[k];
    if (parts.includes('order')) batch.set(this.orderDoc(d, no, day), order);
    if (parts.includes('counter')) batch.set(this.dayDoc(d, day), { n: no, s: { ...before.s, [slot]: (before.s[slot] ?? 0) + 1 }, last: `${day}-${no}`, ...counter });
    await batch.commit();
  }

  async cancel(who: string, no: number, freeTheTime = true) {
    const d = this.as(who), batch = writeBatch(d);
    let y: any, o: any;
    await this.admin(async a => { y = (await getDoc(this.dayDoc(a))).data(); o = (await getDoc(this.orderDoc(a, no))).data(); });
    batch.update(this.orderDoc(d, no), { st: 'cancelled' });
    if (freeTheTime) batch.set(this.dayDoc(d), { n: y.n, s: { ...y.s, [o.slot]: y.s[o.slot] - 1 }, last: `${this.day}-${no}` });
    await batch.commit();
  }
}
export { collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where };
