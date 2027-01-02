import { execFileSync } from 'node:child_process';
import { expect } from '@playwright/test';
import type { World } from './world.ts';

const CHROME = 'com.android.chrome';
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const adb = (...args: string[]) => execFileSync('adb', args, { encoding: 'utf8', timeout: 60_000 }).trim();
const shell = (command: string) => adb('shell', command);

/** A real Android (emulator or a phone on a cable) showing the staff page in its own Chrome. */
export class AndroidPhone {
  readonly report: string[] = [];
  private silentAt = 0;
  constructor(private world: World) {}

  private note(text: string) { const t = `${new Date().toISOString().slice(11, 19)}  ${text}`; this.report.push(t); console.log('   ', t); }

  /**
   * Runs code in the staff page, then lets go of it. Playwright's own Android support stays attached for the whole
   * test, and a page that is being watched may be treated differently, so this connects only for a moment.
   */
  private async inPage<T>(code: string): Promise<T> {
    adb('forward', 'tcp:9222', 'localabstract:chrome_devtools_remote');
    const tabs: any[] = await (await fetch('http://127.0.0.1:9222/json')).json();
    const tab = tabs.find(t => t.type === 'page' && t.url.includes(this.world.code));
    if (!tab) throw new Error('The staff page is not open. Open pages: ' + tabs.map(t => t.url).join(', '));
    const socket = new WebSocket(tab.webSocketDebuggerUrl);
    try {
      await new Promise((ok, bad) => { socket.onopen = ok; socket.onerror = bad; });
      return await new Promise<T>((ok, bad) => {
        setTimeout(() => bad(new Error('The staff page did not answer')), 20_000);
        socket.onmessage = m => {
          const { result } = JSON.parse(String(m.data));
          if (result?.exceptionDetails) bad(new Error(result.exceptionDetails.exception?.description ?? 'Error in the staff page'));
          else ok(result?.result?.value);
        };
        socket.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: code, awaitPromise: true, returnByValue: true, userGesture: true } }));
      });
    } finally { socket.close(); }
  }

  private press = (name: string) => this.inPage(`[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==${JSON.stringify(name)}).click()`);
  private log = async (): Promise<{ what: string; at: number }[]> => (await fetch(`http://127.0.0.1:8123/log/${this.world.code}`)).json();

  async openShop() {
    const { world } = this;
    await expect.poll(() => { try { adb('root'); adb('wait-for-device'); return shell('id -u'); } catch { return 'not yet'; } }, { timeout: 60_000, intervals: [3000] }).toBe('0');
    shell('dumpsys deviceidle unforce; dumpsys battery reset; settings put global low_power 0; input keyevent KEYCODE_WAKEUP; wm dismiss-keyguard');
    shell(`pm clear ${CHROME}`);
    shell(`echo "chrome --disable-fre --no-first-run --no-default-browser-check" > /data/local/tmp/chrome-command-line; chmod 644 /data/local/tmp/chrome-command-line`);
    await world.addStaff(world.owner);
    // 10.0.2.2 is the emulator's name for this computer. It goes through the phone's real network connection.
    shell(`am start -W -a android.intent.action.VIEW -d http://10.0.2.2:8123/android/bcd/staff/?c=${world.code} -p ${CHROME}`);
    await expect.poll(() => this.inPage('!!window.ZP?.store?.testSignIn').catch(() => false), { timeout: 90_000, intervals: [2000] }).toBe(true);
    await this.inPage(`ZP.store.testSignIn(${JSON.stringify(world.owner)}).then(()=>1)`);
    await expect.poll(() => this.inPage(`[...document.querySelectorAll('button')].some(b=>b.textContent.trim()=='Start taking orders')`), { timeout: 30_000 }).toBe(true);
    await this.press('Start taking orders');
    await expect.poll(() => this.inPage('!!ZP.snd.quiet&&!ZP.snd.quiet.paused&&ZP.snd.quiet.currentTime>0'), { timeout: 30_000, message: 'the quiet sound is playing' }).toBe(true);
    // The page itself reports when the ring starts and that it keeps moving, so nobody has to look at the phone.
    await this.inPage(`{let last=0;const say=w=>fetch('/log/${world.code}?what='+encodeURIComponent(w),{method:'POST'}).catch(()=>{});
      ZP.snd.ring.addEventListener('playing',()=>say('ring started'));
      ZP.snd.ring.addEventListener('timeupdate',()=>{if(Date.now()-last>900){last=Date.now();say('ringing at '+ZP.snd.ring.currentTime.toFixed(1)+' s')}})}`);
    const version = shell(`dumpsys package ${CHROME} | grep -m1 versionName`).replace(/.*=/, '');
    this.note(`Android ${shell('getprop ro.build.version.release')}, ${shell('getprop ro.product.model')}, screen ${shell('wm size').replace(/.*: /s, '')}, Chrome ${version}. Shop is open.`);
  }

  async lock() {
    shell('dumpsys battery unplug; input keyevent KEYCODE_SLEEP');
    await wait(3000);
    expect(shell('dumpsys power | grep -m1 mWakefulness='), 'the screen is off').not.toContain('Awake');
    await this.silent();
    this.note('Screen off and locked, charger unplugged');
  }

  async deepSleep(minutes: number) {
    this.note('Deep sleep: ' + shell('dumpsys deviceidle force-idle deep').replace(/\s+/g, ' '));
    let longest = 0;
    const end = Date.now() + minutes * 60_000;
    while (Date.now() < end) {
      await wait(15_000);
      longest = Math.max(longest, await this.sinceSeen());
      if (longest > 240) break;
    }
    this.world.notes.longestGap = longest;
    await this.silent();
    this.note(`After ${minutes} min: deep sleep is ${shell('dumpsys deviceidle get deep')}. Longest time without a sign of life from the staff page: ${longest} s`);
  }

  private async silent() { expect(await this.log(), 'no ring before an order').toEqual([]); this.silentAt = Date.now(); }

  /** For comparison only: the same page without the sound that is meant to keep it awake. */
  async withoutQuietSound() { await this.inPage('ZP.snd.need=()=>false;ZP.snd.sync();1'); this.note('The quiet sound was taken away'); }

  private async sinceSeen() {
    const res = await fetch(`http://127.0.0.1:8080/v1/projects/demo-zippick/databases/(default)/documents/shops/${this.world.code}`, { headers: { authorization: 'Bearer owner' } });
    const seen = (await res.json()).fields?.seen;
    return Math.round((Date.now() - Date.parse(seen?.timestampValue)) / 1000);
  }

  batterySaver() { shell('dumpsys battery unplug; settings put global low_power 1'); this.note('Battery saver: ' + shell('settings get global low_power')); }
  otherApp() { shell('am start -a android.settings.SETTINGS'); this.note('The Settings app is in front'); }
  close() { shell(`am force-stop ${CHROME}`); this.note('Chrome was closed completely'); }

  async phoneCall() {
    adb('emu', 'gsm', 'call', '5551234'); await wait(6000);
    shell('input keyevent KEYCODE_CALL'); await wait(8000);
    const state = shell('dumpsys telephony.registry | grep -m1 mCallState');
    adb('emu', 'gsm', 'cancel', '5551234'); await wait(5000);
    this.note(`Phone call answered (${state}) and ended (${shell('dumpsys telephony.registry | grep -m1 mCallState')})`);
    expect(state, 'the call was answered').toContain('mCallState=2');
  }

  async rings(seconds: number) {
    await expect.poll(async () => (await this.log()).filter(l => l.what.startsWith('ringing')).length, { timeout: seconds * 1000, message: 'the phone rings' }).toBeGreaterThan(2);
    const first = (await this.log())[0];
    expect(first.at, 'it was silent until the customer ordered').toBeGreaterThan(this.silentAt);
    this.note(`RANG at ${new Date(first.at).toISOString().slice(11, 19)}. Screen: ${shell('dumpsys power | grep -m1 mWakefulness=')}`);
  }

  /**
   * With battery saver on, Android 11 with its old Chrome (83) stops the page after a few minutes. Newer ones do not.
   * So there the shop must be closed to customers instead, and everywhere else the phone must ring.
   */
  stoppedOnOldAndroid() { return this.world.notes.longestGap >= 240 && Number(shell('getprop ro.build.version.sdk')) <= 30; }

  /** What Android itself says about the sound, for the report. */
  evidence() {
    try {
      const uid = shell(`dumpsys package ${CHROME} | grep -m1 -E 'userId=|appId='`).replace(/.*=/, '');
      this.note('Android sound players for Chrome: ' + (shell(`dumpsys audio | grep 'u/pid:${uid}' | grep -i state | tail -3`) || 'none').replace(/\s+/g, ' '));
      this.note('Chrome process: ' + shell(`dumpsys activity processes | grep -m3 -E 'Proc.*${CHROME}'`).replace(/\s+/g, ' '));
    } catch { this.note('No sound report from Android'); }
  }
}
