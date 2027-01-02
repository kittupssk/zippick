import { expect } from '@playwright/test';
import { Given, When, Then } from '../support/fixtures.ts';

const IDLE = Number(process.env.IDLE_MINUTES || 5);

Given('the Android phone has the shop open for orders', ({ android }) => android.openShop());
When('the phone is locked', ({ android }) => android.lock());
When('the phone is left in deep sleep', ({ android }) => android.deepSleep(IDLE));
When('battery saver is turned on', ({ android }) => android.batterySaver());
When('the staff go to another app', ({ android }) => android.otherApp());
When('the staff answer a phone call and hang up', ({ android }) => android.phoneCall());
When('the browser is closed completely', ({ android }) => android.close());
Then('the shop stayed open to customers all the time', ({ world }) => expect(world.notes.longestGap, 'longest time without a sign of life, in seconds').toBeLessThan(240));
Then('the phone rings within {int} seconds', ({ android }, seconds: number) => android.rings(seconds));
Then('within {int} minutes the customer sees {string}', async ({ world }, minutes: number, words: string) =>
  expect((await world.customer()).getByText(words).first()).toBeVisible({ timeout: minutes * 60_000 }));
