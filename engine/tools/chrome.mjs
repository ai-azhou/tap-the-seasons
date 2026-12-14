// 找到本机的 Chrome 或 Edge，用管道直接指挥它。不装任何东西，不开窗口。
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const env = process.env;
export function findChrome() {
  if (env.KIT_CHROME) {
    if (fs.existsSync(env.KIT_CHROME)) return env.KIT_CHROME;
    throw new Error('环境变量 KIT_CHROME 指向的文件不存在：' + env.KIT_CHROME + '\n下一步：把它改成 Chrome 或 Edge 程序的完整位置，或者去掉这个变量。');
  }
  const list = [];
  if (process.platform === 'darwin') {
    for (const root of ['/Applications', path.join(os.homedir(), 'Applications')]) for (const n of ['Google Chrome', 'Microsoft Edge', 'Google Chrome Beta', 'Chromium', 'Google Chrome Canary', 'Brave Browser'])
      list.push(`${root}/${n}.app/Contents/MacOS/${n}`);
  } else if (process.platform === 'win32') {
    for (const root of [env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA, env.PROGRAMW6432]) if (root)
      for (const p of ['Google\\Chrome\\Application\\chrome.exe', 'Microsoft\\Edge\\Application\\msedge.exe', 'Chromium\\Application\\chrome.exe', 'Google\\Chrome Beta\\Application\\chrome.exe']) list.push(path.join(root, p));
  } else {
    for (const dir of (env.PATH || '').split(':')) for (const n of ['google-chrome', 'google-chrome-stable', 'microsoft-edge', 'microsoft-edge-stable', 'chromium', 'chromium-browser']) list.push(path.join(dir, n));
  }
  const hit = list.find(f => fs.existsSync(f));
  if (!hit) throw new Error('这台电脑上没找到 Chrome 或 Edge。\n下一步：装一个 Google Chrome（https://www.google.com/chrome/），装在默认位置就行；装在别处的话，把程序的完整位置写进环境变量 KIT_CHROME。');
  return hit;
}

// 浏览器的临时资料放在工程自己的 .cache 里反复用，同时开几个就排几个号。
function takeProfile(cache) {
  fs.mkdirSync(cache, {recursive: true});
  for (let i = 0; i < 12; i++) {
    const lock = path.join(cache, 'browser-' + i + '.pid');
    try {
      const pid = +fs.readFileSync(lock, 'utf8');
      try { process.kill(pid, 0); continue } catch (e) { if (e.code === 'EPERM') continue }
    } catch {}
    fs.writeFileSync(lock, String(process.pid));
    return {dir: path.join(cache, 'browser-' + i), lock};
  }
  throw new Error('同时开着的检查太多了。等别的命令跑完再试。');
}

const open = new Set();
process.on('exit', () => { for (const b of open) b.stop() });
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { for (const b of open) b.stop(); process.exit(130) });

export async function launch({cache, size = [1280, 720], log} = {}) {
  const exe = findChrome(), profile = takeProfile(cache);
  const args = ['--headless=new', '--remote-debugging-pipe', '--user-data-dir=' + profile.dir, '--no-first-run', '--no-default-browser-check', '--mute-audio', '--hide-scrollbars',
    '--disable-background-networking', '--disable-component-update', '--disable-sync', '--disable-extensions', '--disable-default-apps', '--disable-search-engine-choice-screen', '--disable-features=OptimizationGuideModelDownloading,OptimizationHintsFetching,OptimizationTargetPrediction,OptimizationHints,Translate,MediaRouter,DialMediaRouteProvider', '--no-pings', '--disable-breakpad', '--disable-crash-reporter', '--disk-cache-size=1',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--force-device-scale-factor=1', '--force-color-profile=srgb',
    '--force-gpu-mem-available-mb=8192', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--allow-pre-commit-input', '--js-flags=--max-old-space-size=8192',
    '--window-size=' + size.join(','), 'about:blank'];
  if (process.platform === 'darwin') args.unshift('--use-angle=metal');
  const child = spawn(exe, args, {stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'], windowsHide: true});
  const out = child.stdio[3], inp = child.stdio[4];
  let id = 0, rest = [], dead = null, lose; const lost = new Promise((_, no) => lose = no); lost.catch(() => {});
  const wait = new Map(), listeners = new Set();
  const fail = why => { if (dead) return; dead = new Error(why); for (const {no} of wait.values()) no(dead); wait.clear(); lose(dead) };
  child.on('error', e => fail('浏览器打不开：' + e.message));
  child.on('exit', () => fail('浏览器自己退出了'));
  out.on('error', () => {}); inp.on('error', () => {});
  inp.on('data', buf => {
    let a = 0;
    for (;;) {
      const z = buf.indexOf(0, a);
      if (z < 0) { if (a < buf.length) rest.push(buf.subarray(a)); break }
      rest.push(buf.subarray(a, z)); a = z + 1;
      let msg; try { msg = JSON.parse(Buffer.concat(rest).toString('utf8')) } catch (e) { rest = []; fail('浏览器传回来的东西太大，接不住（' + (e.code || e.message) + '）'); return } rest = [];
      if (msg.id) { const w = wait.get(msg.id); wait.delete(msg.id); if (w) msg.error ? w.no(new Error(msg.error.message + ' (' + w.method + ')')) : w.ok(msg.result) }
      else for (const f of listeners) f(msg);
    }
  });
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => {
    if (dead) return no(dead);
    const n = ++id; wait.set(n, {ok, no, method});
    out.write(JSON.stringify({id: n, method, params, sessionId}) + '\0');
  });
  const browser = {
    pid: child.pid, exe, send, lost,
    stop() { open.delete(browser); try { child.kill('SIGKILL') } catch {} try { fs.unlinkSync(profile.lock) } catch {} },
    async close() {
      const gone = new Promise(r => child.exitCode !== null || child.signalCode ? r() : child.once('exit', r));
      send('Browser.close').catch(() => {});
      let timer; await Promise.race([gone, new Promise(r => timer = setTimeout(r, 6000))]); clearTimeout(timer);
      browser.stop();
    },
    async page(opts = {}) {
      const {targetId} = await send('Target.createTarget', {url: 'about:blank'});
      const {sessionId} = await send('Target.attachToTarget', {targetId, flatten: true});
      const p = new Page(browser, sessionId, targetId, opts);
      listeners.add(m => { if (m.sessionId === sessionId) p.event(m) });
      await Promise.all([p.send('Page.enable'), p.send('Runtime.enable'), p.send('Log.enable')]);
      // 只有断网检查才开 Network。平时开着它，页面上传的东西会原样抄一份塞进这条管道，几十兆就撑爆
      if (opts.offline) await p.send('Network.enable', {maxPostDataSize: 0}), await p.send('Network.emulateNetworkConditions', {offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1});
      if (opts.size) await p.size(...opts.size);
      return p;
    }
  };
  open.add(browser);
  const v = await Promise.race([send('Browser.getVersion'), new Promise((_, no) => setTimeout(() => no(new Error('浏览器 30 秒没有回应。关掉多余的程序再试一次。')), 30000).unref())]);
  browser.version = v.product;
  return browser;
}

class Page {
  constructor(browser, session, target, opts) { Object.assign(this, {browser, session, target, opts, errors: [], logs: [], waits: new Map()}) }
  send(m, p) { return this.browser.send(m, p, this.session) }
  event(m) {
    const p = m.params;
    if (m.method === 'Runtime.exceptionThrown') this.errors.push((p.exceptionDetails.exception?.description || p.exceptionDetails.text || '').slice(0, 1800));
    if (m.method === 'Runtime.consoleAPICalled') {
      const text = p.args.map(a => a.value ?? a.description ?? '').join(' ');
      if (p.type === 'error' || p.type === 'warning') this.errors.push(p.type + '：' + text.slice(0, 1800)); else { this.logs.push(text); this.opts.onLog?.(text) }
    }
    if (m.method === 'Log.entryAdded' && p.entry.level === 'error') this.errors.push(p.entry.text + ' ' + (p.entry.url || ''));
    for (const [f, ok] of this.waits) if (f === m.method) { this.waits.delete(f); ok(p) }
  }
  next(method) { return new Promise(ok => this.waits.set(method, ok)) }
  size(width, height, touch = false) {
    this.box = [width, height];
    return Promise.all([this.send('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 1, mobile: touch}), touch ? this.send('Emulation.setTouchEmulationEnabled', {enabled: true}) : 0]);
  }
  async goto(url) {
    const done = this.next('Page.loadEventFired'), r = await this.send('Page.navigate', {url});
    if (r.errorText) throw new Error('打不开 ' + url + '：' + r.errorText);
    // 等页面加载的时候浏览器没了，也要马上知道，不能一直等下去
    let timer; try { await Promise.race([done, this.browser.lost, new Promise((_, no) => timer = setTimeout(() => no(new Error('页面 120 秒还没打开。关掉多余的程序再试一次。')), 120000))]) } finally { clearTimeout(timer) }
  }
  async eval(fn, ...args) {
    const expression = typeof fn === 'string' ? fn : `(${fn})(...${JSON.stringify(args)})`;
    const r = await this.send('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true, userGesture: true});
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  }
  async until(expr, ms = 60000, what = '页面') {
    const t = Date.now();
    for (;;) {
      if (await this.eval(`!!(${expr})`)) return;
      if (this.errors.length && await this.eval('!!window.KIT_FAIL')) throw new Error(await this.eval('String(window.KIT_FAIL)'));
      if (Date.now() - t > ms) throw new Error(what + '等了 ' + Math.round(ms / 1000) + ' 秒还没准备好。' + (this.errors[0] ? '\n页面报错：' + this.errors[0] : ''));
      await new Promise(r => setTimeout(r, 60));
    }
  }
  async click(x, y) {
    for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await this.send('Input.dispatchMouseEvent', {type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: type === 'mouseMoved' ? 0 : 1});
  }
  async drag(x, y, X, Y, n = 8) {
    await this.send('Input.dispatchMouseEvent', {type: 'mouseMoved', x, y});
    await this.send('Input.dispatchMouseEvent', {type: 'mousePressed', x, y, button: 'left', clickCount: 1});
    for (let i = 1; i <= n; i++) await this.send('Input.dispatchMouseEvent', {type: 'mouseMoved', x: x + (X - x) * i / n, y: y + (Y - y) * i / n, button: 'left', buttons: 1});
    await this.send('Input.dispatchMouseEvent', {type: 'mouseReleased', x: X, y: Y, button: 'left', clickCount: 1});
  }
  async tap(x, y) {
    await this.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x, y, id: 1}]});
    await this.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
  }
  async shot(opts = {}) { return Buffer.from((await this.send('Page.captureScreenshot', {format: 'png', ...opts})).data, 'base64') }
  close() { return this.browser.send('Target.closeTarget', {targetId: this.target}) }
}
