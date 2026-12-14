// 快速看效果：只拍和这个参数有关的那一块，改之前、改之后并排。
import fs from 'node:fs';
import {at} from './page.mjs';
import {Stage, CACHE} from './stage.mjs';
import {Stop, todo, pass, item, log, note, warn} from './say.mjs';
import {readConfig, withChanges} from './project.mjs';

const L = [1440, 900], P = [900, 1440];
// 每个镜头位：拍哪儿、拍几张
export const VIEWS = {
  look: {say: '整体气氛，横屏一张', size: L, shots: () => [{label: '横屏'}]},
  seasons: {say: '每一季一张', size: L, shots: c => c.config.seasons.map((s, i) => ({label: s.name, season: i}))},
  change: {say: '换一季的过程，8 张', size: L, shots: c => Array.from({length: 8}, (_, i) => ({label: ((i + 1) / 8 * c.config.time.change).toFixed(1) + ' 秒', run: 'season', t: (i + 1) / 8 * c.config.time.change}))},
  tree: {say: '树冠近景，春和有叶子的那一季', size: L, shots: c => { const p = c.find('tree'), k = p?.size || 1; if (!p) return [{label: '没有树'}]; const at = p.form === 'leaning' ? [p.at[0] - .9 * k, 4.3 * k, p.at[2]] : [p.at[0], 3.9 * k, p.at[2]], i = c.config.seasons.findIndex(s => ['summer', 'autumn'].includes(s.like)), a = c.config.seasons.findIndex(s => s.like === 'spring'); return [...new Set([Math.max(0, a), Math.max(0, i)])].map(s => ({label: c.config.seasons[s].name, season: s, focus: [...at, (p.form === 'leaning' ? 5.6 : 5.2) * k]})) }},
  lamps: {say: '灯附近', size: L, shots: c => { const p = c.find('lanterns') && c.find('house') || c.find('house') || c.find('lamps') || c.find('tree'); return [{label: '灯附近', focus: p ? [p.at[0] - .4, (p.tall || 2) * .45, p.at[2], 5.2] : null}] }},
  water: {say: '水面、倒影和光带', size: L, shots: () => [{label: '水面', pitch: .22, yaw: .3, zoom: .9}, {label: '正侧面', yaw: .35, pitch: -.12}]},
  ground: {say: '地面近景', size: L, shots: c => [{label: '地面', focus: [...c.mid(), 5], pitch: .2}, ...(c.snow() >= 0 ? [{label: c.config.seasons[c.snow()].name, season: c.snow(), focus: [...c.mid(), 5], pitch: .2}] : [])]},
  sky: {say: '天空', size: L, shots: () => [{label: '天空', zoom: 1.45}]},
  house: {say: '小楼近景', size: L, shots: c => { const p = c.find('house') || c.find('glb') || c.find('tree'); return [{label: '近景', focus: p ? [p.at[0], (p.tall || 2) * .47 * (p.size || 1), p.at[2], 4.9 * (p.size || 1)] : null}] }},
  drift: {say: '飘落物近景，隔一会儿一张', size: L, shots: c => c.config.seasons.slice(0, 2).flatMap((s, i) => [2, 5].map(t => ({label: `${s.name} 第 ${t} 秒`, season: i, t, focus: [1.2, 2.6, 1.2, 4.6]})))},
  motion: {say: '起伏和呼吸，隔 1.3 秒一张', size: L, shots: () => [0, 1.3, 2.6, 3.9].map(t => ({label: t + ' 秒', t: t + .1}))},
  view: {say: '默认机位，竖屏和横屏', shots: () => [{label: '竖屏', size: P}, {label: '横屏', size: L}]},
  turn: {say: '转一圈，8 个方向', size: L, shots: () => Array.from({length: 8}, (_, i) => ({label: i * 45 + '°', yaw: i * Math.PI / 4}))},
  mine: {say: '你自己的东西，近景转一圈 8 个方向', size: [1200, 900], shots: c => { const own = c.parts.filter(p => ['figure', 'glb'].includes(p.type)), p = own.at(-1); if (!p) return [{label: '场景里还没有自己的东西'}]; return Array.from({length: 8}, (_, i) => ({label: `${p.id}　${i * 45}°`, yaw: i * Math.PI / 4, focus: [p.at[0], p.tall * p.size * .46, p.at[2], Math.max(1.2, p.tall * p.size * 2)]})) }},
  timeline: {say: '自动演示的时间表和 8 张抽帧', size: L, shots: c => Array.from({length: 8}, (_, i) => ({label: (i / 8 * c.len).toFixed(1) + ' 秒', tour: i / 8 * c.len}))},
  parts: {say: '每样能点的东西，点之前和点之后', size: L, shots: null},
  layout: {say: '俯视摆放图，加默认机位', size: L, shots: null},
  finish: {say: '画面质感，一块 100% 大小的局部', size: [1920, 1200], shots: c => [{label: '局部原大', crop: [.36, .34, .34, .34]}, {label: '整张'}]},
  sound: {say: '把声音存成 wav 并画出波形', shots: null}, speed: {say: '跑一下看每秒几帧', shots: null},
};
export const context = (config, api) => ({config, parts: api.parts, len: api.len, find: t => { const p = api.parts.find(p => p.type === t); return p && {...p, form: config.parts[p.id]?.form || 'leaning'} }, mid: () => { const p = api.parts.find(p => ['tea', 'pond', 'figure', 'glb'].includes(p.type)) || api.parts[0]; return p ? [p.at[0], .2, p.at[2]] : [0, .2, 0] }, snow: () => config.seasons.findIndex(s => s.like === 'winter')});
async function grab(stage) { return stage.api(() => ({parts: KITAPI.parts(), info: KITAPI.info(), len: KITAPI.lens()})) }
// 照镜头单拍完一份配置，返回图的路径
export async function shootView(stage, config, view, tag, opts = {}) {
  const V = VIEWS[view], out = []; await stage.load(config, {size: V.size || L, season: 0, ...opts}); const c = context(config, await grab(stage)), list = V.shots ? V.shots(c) : [{label: ''}]; let cur = 0, size = V.size || L;
  for (const [i, s] of list.entries()) {
    if (s.size && s.size !== size) { size = s.size; await stage.size(...size) }
    if (s.tour !== undefined) { await stage.api(t => { KITAPI.tour(true); KITAPI.seek(t) }, s.tour); out.push({src: await stage.shoot(`.cache/preview/${tag}-${i}.jpg`, {t: s.tour}), label: s.label}); continue }
    if ((s.season ?? 0) !== cur || s.run) { cur = s.season ?? 0; await stage.api(n => KITAPI.season(n), cur) }
    if (s.run) { const id = c.parts.find(p => p.verb === s.run)?.id; if (!id) { out.push({src: await stage.shoot(`.cache/preview/${tag}-${i}.jpg`, {}), label: '没有能换季的东西'}); continue } await stage.api(id => { KITAPI.draw(0); KITAPI.activate(id) }, id) }
    out.push({src: await stage.shoot(`.cache/preview/${tag}-${i}.jpg`, s), label: s.label, crop: s.crop})
  }
  return out;
}
export async function preview(view, pairs) {
  const now = readConfig(), last = at('.cache/last-preview.json'); if (!VIEWS[view]) throw new Stop({what: `没有「${view}」这个预览`, next: '能用的：' + Object.keys(VIEWS).map(k => `${k}（${VIEWS[k].say}）`).join('、')});
  const after = pairs.length ? withChanges(now, pairs) : now; let before = null, why = '';
  if (pairs.length) { before = now.config; why = '左边是现在的配置，右边是加上这些改动：' + pairs.map(([k, v]) => k + '=' + JSON.stringify(v)).join('，') }
  else if (fs.existsSync(last)) { try { const p = JSON.parse(fs.readFileSync(last, 'utf8')); if (JSON.stringify(p) !== JSON.stringify(now.config)) { before = p; why = '左边是上次预览时的样子，右边是现在' } } catch {} }
  todo(`预览 ${view}：${VIEWS[view].say}`); const out = `out/preview-${view}.jpg`, stage = await Stage.start();
  try {
    if (view === 'speed') { const r = await speed(stage, after.config); item(`每秒 ${r.fps.toFixed(0)} 帧（竖屏 1080×1920，画质 ${after.config.finish.quality}）`); if (r.fps < 40) note('想更流畅：node kit.mjs set finish.quality medium'); pass('测完了'); return }
    if (view === 'sound') return await soundSheet(stage, after.config);
    if (view === 'layout') { const r = await layoutSheet(stage, after.config); pass(`看 ${r}`); return }
    if (view === 'parts') { await partsSheet(stage, after.config); pass('看 out/preview-parts.jpg'); return }
    const A = before ? await shootView(stage, before, view, 'a').catch(() => null) : null, B = await shootView(stage, after.config, view, 'b'); if (stage.glErrors?.length) throw new Stop({what: '页面有报错：' + stage.glErrors[0].slice(0, 300), next: '把刚改的参数改回去；还报错就跑 node kit.mjs doctor'});
    const rows = A ? A.length <= 2 ? A.map((a, i) => [{...a, label: '改之前　' + a.label}, {...B[i], label: '改之后　' + B[i].label}]) : half(A, '改之前').concat(half(B, '改之后')) : half(B, '');
    await stage.board({rows, title: `预览 ${view}`, out, notes: why ? [why] : [], width: rows.length > 2 ? 2000 : 1800});
    if (A) { const d = await stage.work(); let m = 0; for (let i = 0; i < Math.min(A.length, B.length); i++) m = Math.max(m, (await d.eval((a, b) => WORK.compare(a, b), '/' + A[i].src, '/' + B[i].src)).peak); if (m < 4) note('左右几乎一样。这个改动在这个角度看不出来，换一个预览看看，或者把数改大一点') }
    if (!pairs.length) { fs.mkdirSync(CACHE, {recursive: true}); fs.writeFileSync(last, JSON.stringify(now.config)) }
    for (const m of stage.assets.missing) warn('缺图，先没有它：' + m.text);
    if (view === 'timeline') await printShow(stage, after.config);
    pass(`看 ${out}${why ? '。' + why : ''}`); if (pairs.length) log('  满意就写进配置：node kit.mjs set ' + pairs.map(([k, v]) => `${k} ${typeof v === 'string' ? JSON.stringify(v) : Array.isArray(v) ? v.join(',') : v}`).join(' '));
  } finally { await stage.close() }
}
const half = (a, pre) => { const n = a.length > 4 ? Math.ceil(a.length / 2) : a.length, q = a.map(x => ({...x, label: (pre ? pre + '　' : '') + x.label})); return q.length > n ? [q.slice(0, n), q.slice(n)] : [q] };
export async function printShow(stage) { const s = await stage.api(() => ({...KITAPI.show()})); item(`整条 ${s.len.toFixed(1)} 秒`); for (const [t, id] of s.list) item(`${t.toFixed(1)} 秒　点 ${id}`); if (s.turn?.length) item(`${s.turn[0].toFixed(1)}–${s.turn[1].toFixed(1)} 秒　转一整圈`) }
export async function speed(stage, config, {file = null, size = [1080, 1920], seconds = 4} = {}) {
  const p = stage.page; await p.send('Page.bringToFront'); await p.size(...size); if (file) await p.goto(file); else { await stage.load(config, {size}); await p.goto(p.url || `${stage.url}/stage/a?auto=1`) }
  await p.send('Page.bringToFront'); await p.until('window.renderReady!==undefined||window.KIT_FAIL', 60000, '网页'); return p.eval(s => new Promise(ok => { const a = []; let last = 0, t0 = 0; const f = now => { t0 ||= now; if (last) a.push(now - last); last = now; now - t0 < s * 1000 + 700 ? requestAnimationFrame(f) : ok({ready: window.renderReady, fps: 1000 * (a.length - 20) / a.slice(20).reduce((x, y) => x + y, 0), worst: Math.max(...a.slice(20))}) }; requestAnimationFrame(f) }), seconds);
}
export async function partsSheet(stage, config, out = 'out/preview-parts.jpg') {
  await stage.load(config, {size: L}); const list = (await stage.api(() => KITAPI.parts())).filter(p => p.verb !== 'none' && p.targets), rows = []; let row = [];
  const when = {season: .48 * config.time.change, hop: .38, shake: .1, sway: .34, spin: .55, steam: 1.15, swing: .37, ripple: .83, blink: 1.2, chain: .85, flare: .14, nod: .25, ring: .145};
  for (const p of list) { await stage.api(() => KITAPI.season(0)); const f0 = p.feet[0]; if (!config.parts[p.id]?.at && f0?.at && p.type !== 'bell') p.at = [f0.at[0], 0, f0.at[1]]; const tempo = config.parts[p.id]?.tempo || 1, wide = p.type === 'tree' || p.type === 'lanterns', focus = wide ? null : [p.at[0], (p.tall || 1) * (p.size || 1) * .45, p.at[2], Math.max(1.6, (p.tall || 1) * (p.size || 1) * 1.75)]; if (p.type === 'bell' && !config.parts[p.id].at) focus[1] = .1; const a = await stage.shoot(`.cache/preview/p-${p.id}-0.jpg`, {focus, t: .1}); await stage.api(id => KITAPI.activate(id), p.id); const b = await stage.shoot(`.cache/preview/p-${p.id}-1.jpg`, {focus, t: .1 + (when[p.verb] || .4) / (p.verb === 'season' ? 1 : tempo)}); row.push({src: a, label: `${p.id}（${p.verb}）点之前`}, {src: b, label: '点之后'}); if (row.length === 4) { rows.push(row); row = [] } }
  if (row.length) rows.push(row); await stage.board({rows, title: '每样能点的东西', out, width: 2000}); return list;
}
export async function layoutSheet(stage, config, bad = []) { await stage.load(config, {size: L}); const a = await stage.shoot('.cache/preview/layout-view.jpg'), {parts, info, yaw} = await stage.api(() => ({parts: KITAPI.parts(), info: KITAPI.info(), yaw: KITAPI.state().yaw})), d = await stage.work(); await d.eval(s => WORK.mapSheet(s), {info, parts, yaw, bad, out: '.cache/preview/map.jpg', size: 1000}); await stage.board({rows: [[{src: '.cache/preview/map.jpg', label: '从正上方看（右是 + ，近处是 +）'}, {src: a, label: '默认机位'}]], title: '摆放', out: 'out/preview-layout.jpg', width: 2000}); return 'out/preview-layout.jpg' }
async function soundSheet(stage, config) {
  await stage.load(config, {size: [640, 400]}); const parts = (await stage.api(() => KITAPI.parts())).filter(p => p.sound !== 'none' && p.verb !== 'none'), gap = 3.2, cues = parts.map((p, i) => [1 + i * gap, p.sound, 0]), len = 2 + parts.length * gap;
  const peak = await stage.api(async (cues, len) => { const pcm = await KITAPI.mixdown(cues, len), n = pcm.length, w = new DataView(new ArrayBuffer(44 + n * 2)), s = (o, t) => [...t].forEach((c, i) => w.setUint8(o + i, c.charCodeAt(0))); s(0, 'RIFF'); w.setUint32(4, 36 + n * 2, true); s(8, 'WAVEfmt '); w.setUint32(16, 16, true); w.setUint16(20, 1, true); w.setUint16(22, 2, true); w.setUint32(24, 48000, true); w.setUint32(28, 192000, true); w.setUint16(32, 4, true); w.setUint16(34, 16, true); s(36, 'data'); w.setUint32(40, n * 2, true); let m = 0; for (let i = 0; i < n; i++) { m = Math.max(m, Math.abs(pcm[i])); w.setInt16(44 + i * 2, pcm[i] * 32000, true) } const r = await fetch('/out/' + encodeURIComponent('out/preview-sound.wav'), {method: 'POST', body: w.buffer}); if (!r.ok) throw new Error(await r.text()); return m }, cues, len);
  parts.forEach((p, i) => item(`${(1 + i * gap).toFixed(1)} 秒　${p.id}：${p.sound}`)); if (peak < .002) note('现在是静音的（sound.on 是 false，或音量是 0）'); if (peak >= .97) note('声音顶到头了，可能有点破。把 sound.volume 调小'); pass(`听 out/preview-sound.wav（最大音量 ${(peak * 100).toFixed(0)}%）`);
}
