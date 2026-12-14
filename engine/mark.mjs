// 用鼠标摆东西的小网页（mark），和会自动刷新的预览（dev）。关掉网页，命令自己会停。
import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {at, payload, html, runtime} from './page.mjs';
import {rel} from './stage.mjs';
import {serve} from './tools/server.mjs';
import {Stop, log, todo, pass, note} from './say.mjs';
import {CONFIG, readConfig, save, assign} from './project.mjs';
import {check as checkConfig} from './config.mjs';

const json = v => ({type: 'application/json; charset=utf-8', body: JSON.stringify(v)});
export async function mark(args, live = false) {
  todo(live ? '开一个会自动刷新的预览网页' : '开一个用鼠标摆东西的网页'); readConfig(); let seen = 0; const t0 = Date.now(), script = runtime();
  const state = () => { try { const r = readConfig({quiet: true}); return {ok: true, r} } catch (e) { return {ok: false, why: e instanceof Stop ? e.list.map(p => p.what + (p.next ? ' → ' + p.next : '')).join('\n') : String(e.message)} } };
  const routes = {
    '/stage/': () => { const s = state(); if (!s.ok) return {type: 'text/html; charset=utf-8', body: '<body style="background:#151a20;color:#ffb39c;font:16px/1.8 sans-serif;padding:40px;white-space:pre-wrap">' + s.why.replace(/</g, '&lt;')}; const {kit} = payload(s.r.config, {link: f => '/' + rel(f).split('/').map(encodeURIComponent).join('/') + '?' + Math.round(fs.statSync(f).mtimeMs)}); return {type: 'text/html; charset=utf-8', body: html(kit, {script})} },
    '/api/stamp': () => { seen = Date.now(); const m = f => { try { return Math.round(fs.statSync(f).mtimeMs) } catch { return 0 } }; return json([m(CONFIG), m(at('assets/mine/meta.json'))].join('-')) },
    '/api/config': () => { const s = state(); return json(s.ok ? {ok: true, parts: Object.fromEntries(Object.entries(s.r.config.parts).filter(([, p]) => p.at || ['bell', 'swing'].includes(p.type)).map(([k, p]) => [k, {type: p.type, at: p.at, yaw: p.yaw || 0}]))} : s) },
    '/api/place': ({body}) => { const {id, at: p, yaw} = JSON.parse(body); const r = readConfig({quiet: true}), raw = structuredClone(r.raw); try { if (p) assign(raw, `parts.${id}.at`, p.map(v => +v.toFixed(2)), r.config); if (yaw !== undefined) assign(raw, `parts.${id}.yaw`, yaw, r.config); const c = checkConfig(raw); if (c.problems.length) return json({ok: false, why: c.problems[0].text}); save(raw); return json({ok: true}) } catch (e) { return json({ok: false, why: e instanceof Stop ? e.list[0].what : String(e.message)}) } },
  };
  const s = await serve(at('.'), routes), url = `${s.url}/engine/pages/${live ? 'live' : 'mark'}.html`; log('  网页地址：' + url); if (!args.includes('no-open') && !process.env.KIT_NO_OPEN) { const [c, a] = process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]]; spawn(c, a, {stdio: 'ignore', detached: true}).on('error', () => note('没能自动打开，把上面的地址复制到浏览器里')).unref() } log(live ? '  改 config.json 以后它会自己刷新。关掉网页，这条命令过一会儿自己停；也可以按 Ctrl+C' : '  先点左边的名字，再在俯视图上点它该在的地方，会直接写进 config.json。关掉网页，这条命令过一会儿自己停；也可以按 Ctrl+C');
  const limit = +(args.find(a => /^idle=/.test(a)) || 'idle=25').slice(5) * 1000; await new Promise(ok => { const t = setInterval(() => { if (seen ? Date.now() - seen > limit : Date.now() - t0 > 600000) { clearInterval(t); ok() } }, 1000) }); await s.close(); pass(seen ? '网页关了，摆放已经存好' : '十分钟没人打开，先停了');
}
