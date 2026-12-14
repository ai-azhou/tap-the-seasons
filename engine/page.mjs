// 把引擎、配置、图片装成一个网页。检查时图片走本地地址，成品里全部内联。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve} from './presets.mjs';
import {PARTS, ARTS} from './options.mjs';
import {DEFAULT_VIEW} from './config.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const at = (...p) => path.join(ROOT, ...p);
export const readJSON = (f, d = {}) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')) } catch { return d } };
export const SLOTS = ['bark', 'deck', 'roof', 'ground', 'hull', 'snow', 'wall_front', 'wall_gable', 'wall_back', 'bark_n', 'roof_n', 'ground_n', 'wall_front_n', 'wall_gable_n', 'wall_back_n', 'blossom', 'twig_spring', 'twig_summer', 'twig_autumn', 'twig_winter', 'fallen', 'lily', 'plants', 'stones', 'railing', 'fur', 'teaset', 'lantern', 'blossom_n', 'flow', 'moon'];
const NORMAL = {bark: 1, roof: 1, ground: 1, wall_front: 1, wall_gable: 1, wall_back: 1, blossom: 1};

// 用了哪些图：用户的优先，没有就用自带的。返回清单，也说明哪些是替代
// 图分三层，上面的盖住下面的：你自己的 assets/mine/ → 现成的一套 examples/<look.art>/assets/ → 自带的 assets/default/
export const artDir = config => config.look?.art && config.look.art !== 'auto' ? `examples/${config.look.art}/assets` : null;
export function pickAssets(config, {ignoreMine = false} = {}) {
  const images = {}, models = {}, mine = {}, from = {}, missing = [], art = artDir(config);
  const layers = [...(ignoreMine ? [] : [['你的', 'assets/mine']]), ...(art ? [[`${config.look.art} 那套`, art]] : []), ['自带的', 'assets/default']].map(([say, dir]) => ({say, dir, std: dir === 'assets/default', meta: readJSON(at(dir, 'meta.json'))})), meta = {...layers.at(-1).meta};
  const extra = ARTS.map(a => ({say: `${a} 那套`, dir: `examples/${a}/assets`})).filter(L => L.dir !== art && fs.existsSync(at(L.dir, 'meta.json'))).map(L => ({...L, meta: readJSON(at(L.dir, 'meta.json'))}));
  const has = (L, k, e = '.webp') => fs.existsSync(at(L.dir, k + e)), top = k => layers.find(L => has(L, k));
  if (art && !fs.existsSync(at(art, 'meta.json'))) missing.push({text: `${art}/ 不见了，${config.look.art} 那套图用不了，先用自带的。从原始压缩包里把 examples/ 拿回来，或者跑 node kit.mjs unset look.art`});
  for (const s of SLOTS) {
    // 换了图却没有自己的凹凸：宁可平，也不用别人的凹凸
    const bump = s.endsWith('_n') ? top(s.slice(0, -2)) : null, L = bump && !bump.std ? (has(bump, s) ? bump : null) : top(s); if (bump && !bump.std && !L) continue;
    if (!L) { missing.push({slot: s, text: `自带的 assets/default/${s}.webp 不见了。重新下载一份工程把它放回去`}); continue }
    images[s] = at(L.dir, s + '.webp'); from[s] = L.say; if (L.std) continue;
    if (has(L, s + '_a')) images[s + '_a'] = at(L.dir, s + '_a.webp'); mine[s] = true; if (L.meta[s]) meta[s] = L.meta[s];
  }
  for (const [id, p] of Object.entries(config.parts)) {
    const key = p.type === 'figure' ? 'figure_' + p.image : p.type === 'glb' ? 'glb_' + p.model : null; if (!key) continue;
    // 现成那几套里的小东西（例如橘猫），不管现在用的是哪套图都能放
    const L = [...layers, ...extra].find(L => has(L, key) && (p.type === 'figure' || has(L, key, '.bin')));
    if (!L) { missing.push({part: id, key, text: p.type === 'figure' ? `零件 ${id} 要用转身图「${p.image}」，还没有。把八个方向的转身图放进 inbox/，文件名写 figure_${p.image}.png，再跑 node kit.mjs intake` : `零件 ${id} 要用模型「${p.model}」，还没有。把 .glb 放进 inbox/，文件名写 glb_${p.model}.glb，再跑 node kit.mjs intake`}); continue }
    images[key] = at(L.dir, key + '.webp'); from[key] = L.say; if (has(L, key + '_a')) images[key + '_a'] = at(L.dir, key + '_a.webp'); meta[key] = L.meta[key]; if (p.type === 'glb') models[key] = at(L.dir, key + '.bin');
  }
  return {images, models, mine, from, missing, meta};
}
// 一句话说清用的是谁的图
export const artSay = A => { const by = {}; for (const k of Object.keys(A.mine)) if (!k.endsWith('_n')) (by[A.from[k]] ??= []).push(k); return Object.entries(by).map(([who, l]) => `${who} ${l.join('、')}`) };
// 换过墙面图、又没说要不要用，就用上
export function withWalls(config, A) { if (!A.mine.wall_front) return config; const c = structuredClone(config); for (const p of Object.values(c.parts)) if (p.type === 'house' && !p.walls) p.walls = 'picture'; return c }
export const sha = b => crypto.createHash('sha256').update(b).digest('hex').slice(0, 16);
const fileSig = f => { const s = fs.statSync(f); return s.size + ':' + Math.round(s.mtimeMs) };

// 重画投影还能不能用：造型或材质变了就不能再贴，免得贴歪
export function platesFor(config, A) {
  const D = readJSON(at('assets/default/plates.json')), M = readJSON(at('assets/mine/plates.json')), out = {list: ['', '', '', '', '', ''], axes: [], why: {}};
  const groups = {house: {slots: ['hull', 'roof', 'deck', 'wall_front', 'wall_gable', 'wall_back', 'railing'], part: Object.values(config.parts).find(p => p.type === 'house'), from: 0, n: 4}, tea: {slots: ['deck', 'hull', 'teaset'], part: Object.values(config.parts).find(p => p.type === 'tea'), from: 4, n: 2}};
  for (const [g, {slots, part, from, n}] of Object.entries(groups)) {
    if (!part) { out.why[g] = '场景里没有'; continue }
    const sig = plateSig(g, config, A);
    const own = M[g]?.sig === sig && M[g].files.every(f => fs.existsSync(at('assets/mine', f + '.webp'))) ? M[g] : null;
    const std = !own && D[g] && !slots.some(s => A.mine[s]) && (g !== 'house' || (part.floors || 2) === 2 && part.walls !== 'picture') ? D[g] : null;
    const use = own || std; if (!use) { out.why[g] = M[g] ? '重画过，但后来造型或材质又改了，对不上，先不贴' : '材质换过，自带的重画贴不上'; continue }
    out[g] = true; out.why[g] = own ? '用你重画的' : '用自带的';
    for (let i = 0; i < n; i++) { const f = use.files[i]; out.list[from + i] = f; out.axes[from + i] = use.axes[i]; for (const k of [f, f + '_z']) A.images[k] = at(own ? 'assets/mine' : 'assets/default', k + '.webp') }
  }
  return out;
}
export function plateSig(g, config, A) {
  const part = Object.values(config.parts).find(p => p.type === (g === 'house' ? 'house' : 'tea')) || {};
  const slots = g === 'house' ? ['hull', 'roof', 'deck', 'wall_front', 'wall_gable', 'wall_back', 'railing'] : ['deck', 'hull', 'teaset', 'stones'];
  const around = g === 'tea' ? [config.base, part.at, part.yaw || 0, part.size || 1, ...Object.values(config.parts).filter(p => p.type === 'rabbit').map(p => [p.at, p.yaw, p.size])] : [];
  return sha(JSON.stringify([g, part.floors || 2, part.walls || 'built', around, slots.map(s => A.mine[s] ? fileSig(A.images[s]) : 0)]));
}

const runtimeFiles = () => fs.readdirSync(at('engine/runtime')).filter(f => f.endsWith('.js')).sort();
export function runtime() {
  const three = fs.readFileSync(at('engine/vendor/three.min.js'), 'utf8').replace(/export\s*\{([^}]+)\};?\s*$/, (_, names) => 'return {' + names.split(',').map(s => s.trim().split(' as ').reverse().join(':')).join(',') + '}})();');
  return {three, app: runtimeFiles().map(f => fs.readFileSync(at('engine/runtime', f), 'utf8')).join('\n')};
}
export function payload(config, {ignoreMine = false, link} = {}) {
  const A = pickAssets(config, {ignoreMine}); config = withWalls(config, A); const plates = platesFor(config, A), solved = resolve(config);
  const put = link || (f => 'data:image/webp;base64,' + fs.readFileSync(f).toString('base64'));
  const kit = {config: solved, meta: A.meta, mine: A.mine, plates: plates.house || plates.tea ? {list: plates.list, axes: plates.axes, house: !!plates.house, tea: !!plates.tea} : null,
    view: DEFAULT_VIEW[config.base.shape], verbs: Object.fromEntries(Object.entries(PARTS).map(([k, p]) => [k, {click: p.click, sound: p.sound}])),
    images: Object.fromEntries(Object.entries(A.images).map(([k, f]) => [k, put(f)])), models: Object.fromEntries(Object.entries(A.models).map(([k, f]) => [k, fs.readFileSync(f).toString('base64')]))};
  return {kit, assets: A, plates};
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
export function html(kit, {opening = null, script = null} = {}) {
  const R = script || runtime(), bg = '#' + kit.config.seasons[0].skyV.map(v => Math.round(Math.min(1, v + .02) * 255).toString(16).padStart(2, '0')).join('');
  const cover = opening ? `<img id="opening" decoding="sync" alt=""><script>(()=>{const c=${JSON.stringify(opening)},n=Math.min(c.length/2-1,Math.max(0,parseInt(new URLSearchParams(location.search).get('season')??${kit.config.time.startIndex})||0));document.getElementById('opening').src=c[n+(innerWidth>innerHeight?c.length/2:0)]})();</script>` : '';
  return `<!doctype html><html lang="zh-Hans"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no"><title>${esc(kit.config.title)}</title><link rel="icon" href="data:,">
<style>*{margin:0}body{background:${bg};overflow:hidden;touch-action:none}canvas{display:block;width:100vw;height:100dvh;cursor:grab}#opening{position:fixed;inset:0;z-index:2;background:${bg};width:100vw;height:100dvh;pointer-events:none;object-fit:contain}</style>
${cover}<canvas aria-label="${esc(kit.config.title)}"></canvas>
<script>"use strict";const T=(()=>{${R.three}
(async()=>{const KIT=${JSON.stringify(kit).replace(/<\//g, '<\\/')};
${R.app}
})().catch(e=>{window.KIT_FAIL=String(e&&e.stack||e);console.error(window.KIT_FAIL)});</script></html>`;
}
