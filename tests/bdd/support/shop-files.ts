import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/** A throwaway copy of the project, for trying good and bad shop Excel files. */
export class ShopFiles {
  readonly root = fs.mkdtempSync(path.join(os.tmpdir(), 'zippick-'));
  shop: Record<string, unknown> = {
    'Shop name': 'Test Shop', 'Most orders in 15 minutes': 5, 'Orders arrive on (ZipPick or WhatsApp)': 'ZipPick',
    'WhatsApp number': null, 'Opens at': '5:00 PM', 'Closes at': '10:00 PM', 'Notice needed in minutes': 20, 'Status (Test or Live)': 'Test',
  };
  menu: unknown[][] = [['Item', 'Telugu name', 'Price', 'Minutes', 'Stock', 'Available', 'Section'], ['Egg Bajji', '', 50, 5, null, 'Yes', 'Bajji']];
  sheets = ['Shop', 'Menu'];
  result = { ok: false, message: '' };

  constructor() {
    for (const f of ['scripts', 'assets', 'config', '404.html']) fs.cpSync(f, path.join(this.root, f), { recursive: true });
    fs.mkdirSync(path.join(this.root, 'shops'));
  }
  save(name = 'test1') {
    execFileSync('python3', ['tests/bdd/support/make_shop.py'], { input: JSON.stringify({ path: path.join(this.root, 'shops', name + '.xlsx'), shop: this.shop, menu: this.menu, sheets: this.sheets }) });
  }
  build() {
    const r = spawnSync('python3', [path.join(this.root, 'scripts/build_shops.py')], { encoding: 'utf8' });
    this.result = { ok: r.status === 0, message: r.stdout + r.stderr };
  }
  exists = (file: string) => fs.existsSync(path.join(this.root, '_site', file));
  read = (file: string) => fs.readFileSync(path.join(this.root, '_site', file), 'utf8');
  /** The settings that the finished page will use. */
  page = (code = 'test1') => JSON.parse(this.read(`${code}/index.html`).match(/window\.SHOP=(\{.*?\})(?:;window\.\w+=.*)?<\/script>/)![1]);
  close() { fs.rmSync(this.root, { recursive: true, force: true }); }
}
