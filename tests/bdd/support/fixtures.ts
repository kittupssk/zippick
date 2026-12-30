import type { Page } from "@playwright/test";
import { test as base, createBdd } from 'playwright-bdd';
import { World } from './world.ts';
import { Rules } from './rules.ts';
import { ShopFiles } from './shop-files.ts';

export const test = base.extend<{ world: World; rules: Rules; files: ShopFiles }>({
  world: async ({ browser, contextOptions, viewport, userAgent, isMobile, hasTouch, deviceScaleFactor, $tags, $testInfo }, use) => {
    const world = new World(browser, { ...contextOptions, viewport, userAgent, isMobile, hasTouch, deviceScaleFactor }, $tags.includes('@live') && $testInfo.project.name === 'live', $testInfo);
    await use(world);
    await world.close();
  },
  rules: async ({ $testInfo }, use) => {
    const rules = new Rules($testInfo);
    await use(rules);
    await rules.close();
  },
  files: async ({}, use) => {
    const files = new ShopFiles();
    await use(files);
    files.close();
  },
});
export const { Given, When, Then } = createBdd(test);
export type { Page };
