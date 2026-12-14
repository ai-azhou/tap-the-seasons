// 打包和全面检查。检查的是打包出来的那个文件：断网、从文件夹里直接打开，和用户双击一模一样。
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {at, payload, html, sha, artSay} from './page.mjs';
import {Stage} from './stage.mjs';
import {Stop, log, todo, item, note, warn, pass} from './say.mjs';
import {readConfig, engineChanges} from './project.mjs';
import {problems as layoutProblems, hiddenOnes} from './layout.mjs';
import {partsSheet, speed, layoutSheet} from './preview.mjs';

const LIMIT = 45 * 1024 * 1024;
const stampOf = kit => sha(JSON.stringify([kit.config, kit.mine, Object.entries(kit.images).map(([k, v]) => [k, v.length]), Object.entries(kit.models).map(([k, v]) => [k, v.length]), kit.plates]));
export async function makePage(stage, config) {
  // 先拍每一季横竖各一张当开场图：双击以后立刻看得到画面，场景在后面悄悄搭好
  const n = config.seasons.length, covers = {}; await stage.load(config, {size: [1080, 1920]});
  for (const [k, size] of [['p', [810, 1440]], ['h', [1440, 810]]]) { await stage.size(...size); for (let i = 0; i < n; i++) { await stage.api(i => KITAPI.season(i), i); covers[k + i] = await stage.api(async () => { KITAPI.draw(0); const c = document.querySelector('canvas'), b = await new Promise(r => c.toBlob(r, 'image/webp', .84)), a = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return 'data:image/webp;base64,' + btoa(s) }) } }
  const {kit, assets, plates} = payload(config), page = html(kit, {opening: ['p', 'h'].flatMap(k => Array.from({length: n}, (_, i) => covers[k + i])), script: stage.script}); return {page: page.replace('<html ', `<html data-stamp="${stampOf(kit)}" `), assets, plates};
}
export async function build(stage0 = null) {
  if (!stage0) todo('打包成一个网页'); const r = readConfig({quiet: !!stage0}), stage = stage0 || await Stage.start();
  try {
    const {page, assets, plates} = await makePage(stage, r.config), size = Buffer.byteLength(page); for (const m of assets.missing) warn('缺图，先没有它：' + m.text); if (stage.glErrors?.length) throw new Stop({what: '场景有报错：' + stage.glErrors[0].slice(0, 300), next: '把刚改的参数改回去；还报错就跑 node kit.mjs doctor'});
    if (size > LIMIT) throw new Stop({what: `网页有 ${(size / 1048576).toFixed(1)} MB，超过 45 MB`, next: '多半是自己的模型或图放多了。用 node kit.mjs unset parts.<名字> 去掉一两件，或把 glb 的贴图导成 2048 以内再收一次'});
    fs.mkdirSync(at('dist'), {recursive: true}); fs.writeFileSync(at('dist/index.html'), page); if (!stage0) { item(`小楼：${plates.why.house}；茶席：${plates.why.tea}`); pass(`dist/index.html，${(size / 1048576).toFixed(1)} MB。断网双击就能打开。接着跑 node kit.mjs check`) } return {size, assets, plates};
  } finally { if (!stage0) await stage.close() }
}
export async function check(args) {
  const quick = args.includes('quick'); todo(quick ? '快速检查：配置、素材、摆放' : '全面检查：配置、素材、摆放、网页里每样东西真点一遍'); const bad = [], soft = [], r = readConfig(), C = r.config; item('配置能读，字段都对');
  const ch = engineChanges(); if (ch?.length) bad.push({what: `不该动的文件被动过：${ch.slice(0, 5).map(c => c.join(' ')).join('；')}`, next: '把 engine/、kit.mjs、assets/default/、examples/ 还原（从原始压缩包里复制覆盖）。这几样谁都不用改'});
  const stage = await Stage.start();
  try {
    const b = await build(stage); for (const m of b.assets.missing) bad.push({what: '缺图：' + m.text, next: m.part ? `没有图之前，可以先把它拿掉：node kit.mjs unset parts.${m.part}` : '从原始压缩包里把 assets/default/ 和 examples/ 拿回来'}); const things = Object.values(C.parts).filter(p => ['figure', 'glb'].includes(p.type)).length, own = artSay(b.assets); item(`素材：${own.length ? own.join('；') + '；其余用自带的' : '全部用自带的'}${things ? `；自己的东西 ${things} 件` : ''}`); item(`重画投回：小楼 ${b.plates.why.house}；茶席 ${b.plates.why.tea}`);
    // —— 摆放 ——
    const masks = {}; await stage.load(C, {size: [1440, 900]}); const grab = () => stage.api(() => ({parts: KITAPI.parts(), info: KITAPI.info()})); let {parts, info} = await grab();
    for (const [k, s] of [['横屏', [1440, 900]], ['竖屏', [900, 1600]]]) { await stage.size(...s); masks[k] = await stage.api(() => { KITAPI.draw(.1); return KITAPI.mask() }) }
    const L = [...layoutProblems(parts, info, C), ...hiddenOnes(masks['横屏'], parts, '横屏'), ...hiddenOnes(masks['竖屏'], parts, '竖屏')]; for (const p of L) (p.level === 'bad' ? bad : soft).push(p); if (!L.length) item('摆放：没有重叠、出界、被挡住'); if (info.lampDropped) soft.push({what: `灯太多，有 ${info.lampDropped} 盏不发光（最多 32 盏）`, next: '减少灯笼 count 或落地灯'}); if (info.triangles > 3.2e6) soft.push({what: `场景有 ${(info.triangles / 1e4).toFixed(0)} 万个面，旧电脑会卡`, next: 'node kit.mjs set finish.quality medium，或把树的 density 调小'});
    await layoutSheet(stage, C, L.map(p => p.id)); if (quick) return finish(bad, soft, 'out/preview-layout.jpg');
    // —— 打包好的网页：断网、直接从文件打开 ——
    const url = pathToFileURL(at('dist/index.html')).href, rows = [], N = C.seasons.length, names = C.seasons.map(s => s.name), p = await stage.browser.page({size: [1600, 900], offline: true}); const keep = stage.page; stage.page = p; await p.send('Page.bringToFront');
    await p.goto(url + '?capture=1'); await p.until('window.renderReady!==undefined||window.KIT_FAIL', 90000, '网页'); const fail = await p.eval('window.KIT_FAIL||""'); if (fail) throw new Stop({what: '打包好的网页打不开：' + fail.split('\n')[0], next: '跑 node kit.mjs doctor'});
    const shot = async (f, o = {}) => { const d = await p.eval((t, yaw, focus) => { KITAPI.orbit(yaw, 0, 1); KITAPI.focus(focus); KITAPI.draw(t); return KITAPI.snap('image/jpeg', .9).split(',')[1] }, o.t ?? .1, o.yaw || 0, o.focus || null); fs.mkdirSync(at('.cache/check'), {recursive: true}); fs.writeFileSync(at('.cache/check', f + '.jpg'), Buffer.from(d, 'base64')); return '.cache/check/' + f + '.jpg' };
    const land = [], port = []; for (let i = 0; i < N; i++) { await p.eval(i => KITAPI.season(i), i); land.push({src: await shot('h' + i), label: names[i] + '　横屏'}) } await p.size(810, 1440); for (let i = 0; i < N; i++) { await p.eval(i => KITAPI.season(i), i); port.push({src: await shot('p' + i), label: names[i] + '　竖屏'}) } rows.push(land); await p.size(1200, 900); await p.eval(() => KITAPI.season(0)); const ring = []; for (let i = 0; i < 12; i++) ring.push({src: await shot('r' + i, {yaw: i * Math.PI / 6}), label: i * 30 + '°'}); rows.push([...port, ...ring.slice(0, 2)], ring.slice(2, 7), ring.slice(7)); item('四季横竖、转一圈 12 个方向：拍好了');
    // 真用鼠标点
    await p.size(1440, 900); await p.eval(() => { KITAPI.season(0); KITAPI.draw(.1) }); const todoList = parts.filter(q => q.verb !== 'none'), dead = []; let tt = 1;
    for (const q of todoList) { await p.eval((t) => { KITAPI.season(0); KITAPI.draw(t) }, tt); const spots = (await p.eval(id => KITAPI.hits()[id] || [], q.id)).filter(h => h[4] === q.id && h[0] > 4 && h[1] > 4 && h[0] < 1436 && h[1] < 896); if (!spots.length) { dead.push(q.id); bad.push({what: `${q.id} 在默认机位下点不到（被别的东西盖住，或在画面外）`, next: `挪到看得见的地方：node kit.mjs place ${q.id} auto；或者不要它的反应：node kit.mjs set parts.${q.id}.click none`}); continue } const [x, y] = spots[0]; await p.click(x, y); const st = await p.eval(() => KITAPI.state()); if (st.hits[q.id] !== tt) { dead.push(q.id); bad.push({what: `点了 ${q.id}，它没反应`, next: `换一个动作：node kit.mjs set parts.${q.id}.click shake`}) } tt += 1 } item(`点按：${todoList.length - dead.length}/${todoList.length} 样有反应${dead.length ? '，没反应的：' + dead.join('、') : ''}`);
    const sp = todoList.find(q => q.verb === 'season'); if (sp && N > 1) { const film = []; await p.eval(id => { KITAPI.season(0); KITAPI.draw(.1); KITAPI.activate(id) }, sp.id); const steps = 16; for (let i = 1; i <= steps; i++) film.push({src: await shot('c' + i, {t: .1 + C.time.change * i / steps}), label: `换季 ${(C.time.change * i / steps).toFixed(2)} 秒`}); await p.eval(t => KITAPI.draw(t), .2 + C.time.change); const st = await p.eval(() => KITAPI.state()); if (st.season !== 1) bad.push({what: '点了树，季节没有换过去', next: 'node kit.mjs set parts.<树>.click season'}); else item(`换季：${names[0]} → ${names[1]}，${C.time.change} 秒，停对了`); rows.push(film.slice(0, 8), film.slice(8)) }
    const d = await stage.work(); for (const q of [...land, ...port]) { const h = await d.eval(s => WORK.health(s), '/' + q.src + '?' + Date.now()); if (h.hot > .12) soft.push({what: `${q.label} 太亮了，有 ${(h.hot * 100).toFixed(0)}% 是死白`, next: '把 finish.exposure 或 light.lamp 调小'}); if (h.mean < 9) soft.push({what: `${q.label} 几乎全黑`, next: '把 light.ambient 或 finish.exposure 调大'}); if (h.spread < 6) soft.push({what: `${q.label} 几乎是一片平的`, next: '跑 node kit.mjs preview look 看一眼'}) }
    if (p.errors.length) bad.push({what: '网页控制台有报错：' + p.errors[0].slice(0, 240), next: '跑 node kit.mjs doctor，看引擎有没有被改过'}); else item('控制台没有报错');
    stage.page = keep; await partsSheet(stage, C, '.cache/check/parts.jpg'); stage.page = p; const sRes = await speed(stage, C, {file: url + '?auto=1', size: [1080, 1920]}); item(`网页 ${(b.size / 1048576).toFixed(1)} MB，准备好要 ${(sRes.ready / 1000).toFixed(1)} 秒，竖屏 1080×1920 每秒 ${sRes.fps.toFixed(0)} 帧`); if (sRes.fps < 32) soft.push({what: `有点卡，每秒只有 ${sRes.fps.toFixed(0)} 帧`, next: 'node kit.mjs set finish.quality medium，还卡就 low。别的程序正占着显卡时也会偏低'});
    await stage.board({rows, title: `${C.title}　总览`, out: 'out/check.jpg', width: 2400, quality: .88}); fs.copyFileSync(at('.cache/check/parts.jpg'), at('out/check-parts.jpg')); finish(bad, soft, 'out/check.jpg（四季、转一圈、换季过程）和 out/check-parts.jpg（每样东西点之前点之后）');
  } finally { await stage.close() }
}
function finish(bad, soft, see) { const seen = new Set(), uniq = l => l.filter(p => !seen.has(p.what) && seen.add(p.what)); bad = uniq(bad); soft = uniq(soft); for (const p of soft) { warn(p.what); if (p.next) log('  可以：' + p.next) } if (bad.length) { log(`  图在 ${see}`); throw new Stop(bad) } pass(`检查都过了${soft.length ? `（${soft.length} 处提醒，不改也能用）` : ''}。看 ${see}`) }
