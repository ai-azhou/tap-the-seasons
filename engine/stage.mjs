// 一间小摄影棚：本机服务 + 无头浏览器，能装上任意一份配置，拍任意角度。
import fs from 'node:fs';
import path from 'node:path';
import {launch} from './tools/chrome.mjs';
import {serve} from './tools/server.mjs';
import {at, ROOT, payload, html, runtime} from './page.mjs';

export const CACHE = at('.cache');
export const rel = f => path.relative(ROOT, f).split(path.sep).join('/');
export class Stage {
  static async start({page = true, routes = {}} = {}) {
    const s = new Stage(); s.configs = {}; s.script = runtime(); s.saveDir = at('assets/mine');
    s.server = await serve(ROOT, {
      '/stage/': ({path: key}) => { const c = s.configs[key]; return {type: 'text/html; charset=utf-8', body: c ? html(c, {script: s.script}) : 'none', code: c ? 200 : 404} },
      '/out/': ({path: f, body}) => { const p = path.resolve(ROOT, f); if (path.relative(ROOT, p).startsWith('..')) throw new Error('只能写在工程里'); fs.mkdirSync(path.dirname(p), {recursive: true}); fs.writeFileSync(p, body); return {ok: true} },
      '/save/': ({path: f, body}) => { if (/[\\/]/.test(f)) throw new Error('名字不对'); fs.mkdirSync(s.saveDir, {recursive: true}); fs.writeFileSync(path.join(s.saveDir, f), body); return {ok: true} },
      // 大文件分块收：页面一块一块传，这边接着往后写，写完就放手
      '/append/': ({path: f, query, body}) => { const p = path.resolve(ROOT, f), from = +query.get('at') || 0; if (path.relative(ROOT, p).startsWith('..')) throw new Error('只能写在工程里'); fs.mkdirSync(path.dirname(p), {recursive: true}); const size = from && fs.existsSync(p) ? fs.statSync(p).size : 0; if (from !== size) throw new Error(`接不上：要从 ${from} 写，文件现在到 ${size}`); from ? fs.appendFileSync(p, body) : fs.writeFileSync(p, body); return {size: from + body.length} },
      ...routes});
    s.url = s.server.url;
    try { s.browser = await launch({cache: CACHE}); if (page) s.page = await s.browser.page({size: [1280, 720]}) } catch (e) { await s.close(); throw e }
    return s;
  }
  async work() { if (!this.desk) { this.desk = await this.browser.page({size: [400, 300]}); await this.desk.goto(this.url + '/engine/pages/work.html'); await this.desk.until('window.WORK', 20000, '图片工具') } return this.desk }
  // 装上一份配置
  async load(config, {size, season = 0, ignoreMine = false, key = 'a', quality, query = '', scale} = {}) {
    const p = payload(config, {ignoreMine, link: f => '/' + rel(f).split('/').map(encodeURIComponent).join('/')}); this.configs[key] = p.kit; this.assets = p.assets; this.plates = p.plates;
    await this.page.send('Page.bringToFront'); if (size) await this.page.size(...size); const before = this.page.errors.length;
    await this.page.goto(`${this.url}/stage/${key}?capture=1&season=${season}${quality ? '&quality=' + quality : ''}${query}`);
    try { await this.page.until('window.renderReady!==undefined||window.KIT_FAIL', 90000, '场景') } catch (e) { if (/浏览器|管道/.test(e.message)) throw e; throw new Error(e.message + '\n下一步：把 config.json 里刚改的地方改回去再试；还不行就关掉占显卡的程序再跑一次。') }
    const fail = await this.page.eval('window.KIT_FAIL||""'); if (fail) throw new Error('场景没能搭起来：' + fail.split('\n')[0]);
    if (this.page.errors.length > before) this.glErrors = this.page.errors.slice(before); return p;
  }
  async size(w, h) { await this.page.size(w, h) }
  // 拍一张：t 秒时的样子，yaw、pitch 是在默认机位上再转多少（弧度）
  async shoot(file, {t = .1, yaw = 0, pitch = 0, zoom = 1, focus = null, q = .92} = {}) {
    const out = rel(path.isAbsolute(file) ? file : at(file));
    await this.page.eval(async (t, yaw, pitch, zoom, focus, q, out) => { KITAPI.orbit(yaw, pitch, zoom); KITAPI.focus(focus); KITAPI.draw(t); const c = document.querySelector('canvas'), b = await new Promise(r => c.toBlob(r, out.endsWith('.png') ? 'image/png' : 'image/jpeg', q)); const r = await fetch('/out/' + encodeURIComponent(out), {method: 'POST', body: b}); if (!r.ok) throw new Error(await r.text()) }, t, yaw, pitch, zoom, focus, q, out);
    return out;
  }
  api(fn, ...a) { return this.page.eval(fn, ...a) }
  async board(spec) { const d = await this.work(); return d.eval(s => WORK.board(s), {...spec, rows: spec.rows.map(r => r.map(c => ({...c, src: '/' + c.src + '?' + Date.now()})))}) }
  async close() { await this.browser?.close(); await this.server?.close() }
}
