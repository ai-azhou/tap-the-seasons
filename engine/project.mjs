// 读写 config.json，以及引擎有没有被动过。
import fs from 'node:fs';
import path from 'node:path';
import {at, ROOT, sha, readJSON} from './page.mjs';
import {load, parse, check, format, checkValue, nearest} from './config.mjs';
import {ALL, PARTS, OWN, PART_OPTIONS, TREE_OPTIONS, GROUPS} from './options.mjs';
import {Stop, note, warn} from './say.mjs';

export const CONFIG = at('config.json');
export function readConfig({quiet = false, file = CONFIG} = {}) {
  if (!fs.existsSync(file)) throw new Stop({what: '没有 config.json', next: '跑 node kit.mjs use flower-boat，拿一份能用的配置'});
  let r; try { r = load(file) } catch (e) { if (!e.line) throw e; throw new Stop({what: `config.json 第 ${e.line} 行读不下去：${e.message}`, next: `打开 config.json 改第 ${e.line} 行；改不明白就跑 node kit.mjs undo，回到上一份能用的配置`}) }
  if (r.fixes.length && file === CONFIG) {
    for (const f of r.fixes) note(`config.json 第 ${f.line} 行：${f.text}`);
    if (!r.problems.length) { backup(); fs.writeFileSync(CONFIG, format(r.raw) + '\n'); note('上面这些写法已经替你改好、存回 config.json') }
  }
  if (r.problems.length) throw new Stop(r.problems.map(p => ({what: `config.json${p.line ? ` 第 ${p.line} 行` : ''}，${p.path}：${p.text}`, next: '改好后再跑一次同样的命令'})));
  if (file === CONFIG) backup(); // 能读通的每一版都留一份，手改坏了 undo 就能回来
  if (!quiet) for (const n of r.notes) warn(n.text);
  return r;
}
export function backup() { if (!fs.existsSync(CONFIG)) return; const d = at('.cache/history'); fs.mkdirSync(d, {recursive: true}); const list = fs.readdirSync(d).sort(), cur = fs.readFileSync(CONFIG, 'utf8'); if (list.length && fs.readFileSync(path.join(d, list.at(-1)), 'utf8') === cur) return; fs.writeFileSync(path.join(d, String(Date.now()) + '.json'), cur); for (const f of list.slice(0, -60)) fs.unlinkSync(path.join(d, f)) }
// 「路径=值」里的值：数字、true、[1,2]、1,2 都认
export function parseValue(s) { const t = s.trim(); if (/^-?[\d.]+\s*,\s*-?[\d.]+(\s*,\s*-?[\d.]+)*$/.test(t)) return t.split(',').map(Number); if (/^[[{"]/.test(t)) try { return parse('{"v":' + t + '}').value.v } catch {} if (t === 'true' || t === 'false') return t === 'true'; if (t !== '' && !isNaN(+t)) return +t; return t }
// 「字段=值」和「字段 值 字段 值」两种写法都认，混着写也行；值里有空格不加引号也行。rest 是认不出来的
const FIELD = /^(title|(?:seasons?|parts|prompts|look|time|light|sky|water|drift|colors|camera|sound|finish|base|video)\.[^\s=]+)(?:=([\s\S]*))?$/;
export const cut = v => { const s = typeof v === 'string' ? v : JSON.stringify(v); return s.length > 36 ? s.slice(0, 36) + '…' : s };
export function pairsOf(args) {
  const pairs = [], rest = []; let open = null;
  const shut = () => { if (!open) return; if (!open.v.length) throw new Stop({what: `「${open.k}」后面没写值`, next: `写成 ${open.k}=值，例如 node kit.mjs set light.lamp=1.4 time.change=6`}); pairs.push([open.k, parseValue(open.v.join(' '))]); open = null };
  // 一段文字可以带空格；别的字段只收一个值，除非它明显还没写完，例如 [1.2, -0.5] 被空格拆开了
  const more = () => { if (!open) return false; if (!open.v.length || /^(title$|prompts\.|seasons?\.[^.]+\.name$)/.test(open.k)) return true; const t = open.v.join(' '); return /,$/.test(t) || (t.match(/[[{]/g) || []).length > (t.match(/[\]}]/g) || []).length || /\.at$/.test(open.k) && /^-?[\d.]+$/.test(t) };
  // 整串加了一对引号传进来的，先拆开
  args = args.flatMap(a => /\s/.test(a) && a.trim().split(/\s+/).some(t => FIELD.test(t)) ? a.trim().split(/\s+/) : [a]);
  for (const a of args) {
    const m = FIELD.exec(a); if (m) { shut(); open = {k: m[1], v: m[2] === undefined ? [] : [m[2] || 'auto']} }
    else if (more()) open.v.push(a); else if (/^[\w.\u4e00-\u9fff]+=/.test(a)) { shut(); const i = a.indexOf('='); pairs.push([a.slice(0, i), parseValue(a.slice(i + 1))]) } else { shut(); rest.push(a) }
  }
  shut(); return {pairs, rest};
}
// 名字没写全（lamp）或写错（lihgt.lamp）时，猜猜是哪一项。返回 [能直接照抄的那一个, 全部候选]
export function guess(q) {
  const all = [...ALL, ...TREE_OPTIONS].map(o => o.path.replace('<树>', 'tree')), same = all.filter(p => p.split('.').at(-1) === q), near = same.length ? same : [nearest(q, all)].filter(Boolean);
  return [near.find(p => !p.includes('*')), near];
}
// 把一项写进配置对象。seasons.秋.sky、seasons.3.sky 都行
export function assign(raw, key, value, config) {
  const P = key.split('.'); if (P[0] === 'season') P[0] = 'seasons';
  if (P[0] === 'seasons') { const L = config.seasons, k = L.findIndex(s => s.name === P[1] || s.like === P[1]), i = k >= 0 ? k : +P[1] - 1; if (!(i >= 0 && i < L.length)) throw new Stop({what: `没有「${P[1]}」这一季`, next: `写成 seasons.<季>.${P[2] || 'sky'}，季可以是 ${L.map(s => s.name).join('、')}，或 1–${L.length}`}); raw.seasons ??= L.map(({name, like}) => ({name, like})); P[1] = i }
  if (P[0] === 'parts' && !raw.parts?.[P[1]]) { const g = nearest(P[1] || '', Object.keys(raw.parts || {})); throw new Stop({what: `没有叫「${P[1]}」的零件`, next: `现有：${Object.keys(raw.parts || {}).join('、')}${g ? `。是不是想写 parts.${g}.${P[2] || 'at'}` : ''}`}) }
  if (P.length < 2 && !['title'].includes(P[0])) throw new Stop({what: `「${key}」不完整`, next: (g => g.length ? `要写全，是不是想写 ${g.slice(0, 3).join(' 或 ')}？` : '要写完整路径，例如 light.lamp。')(guess(P[0])[1]) + '跑 node kit.mjs options 看全部'});
  const generic = P.map((x, i) => i === 1 && ['seasons', 'parts'].includes(P[0]) ? '*' : x).join('.'), type = P[0] === 'parts' && raw.parts[P[1]].type;
  const o = ALL.find(o => o.path === generic) || (type && PARTS[type]?.own.includes(P[2]) ? {...OWN[P[2]], def: null} : null) || (['title'].includes(P[0]) || P[0] === 'prompts' ? {type: 'text'} : null) || (generic === 'parts.*.foot' ? OWN.foot : null);
  if (!o) { const all = ALL.map(o => o.path), tail = P.at(-1), same = all.filter(p => p.split('.').at(-1) === tail), g = same[0] || nearest(generic, all); throw new Stop({what: `没有「${key}」这个参数`, next: (g ? `是不是想写 ${g}？` : '') + '跑 node kit.mjs options <关键词> 查找'}) }
  if (value === undefined) { let q = raw; for (const k of P.slice(0, -1)) q = q?.[k]; if (q) delete q[P.at(-1)]; return o }
  const [v, why] = checkValue(o, value); if (why) throw new Stop({what: `${key}：${why}`, next: `例如 node kit.mjs set ${key} ${o.type === 'number' ? Math.min(o.max, Math.max(o.min, typeof value === 'number' ? value : typeof o.def === 'number' ? o.def : o.min)) : o.values ? o.values[0] : o.type === 'color' ? '"#3a6ea5"' : '…'}`});
  let q = raw; for (const k of P.slice(0, -1)) q = q[k] ??= {}; q[P.at(-1)] = v; return o;
}
export function withChanges(r, pairs) { const raw = structuredClone(r.raw); for (const [k, v] of pairs) assign(raw, k, v, r.config); const c = check(raw); if (c.problems.length) throw new Stop(c.problems.map(p => ({what: `${p.path}：${p.text}`, next: '换一个值再试'}))); return {raw, config: c.config} }
export function save(raw) { backup(); fs.writeFileSync(CONFIG, format(raw) + '\n') }

// —— 引擎有没有被改过 ——
const walk = d => !fs.existsSync(d) ? [] : fs.readdirSync(d, {withFileTypes: true}).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
export function fingerprints() { const list = [at('kit.mjs'), ...walk(at('engine')), ...walk(at('assets/default')), ...walk(at('examples'))].filter(f => !/\.DS_Store$|checksums\.json$/.test(f)); return Object.fromEntries(list.map(f => [path.relative(ROOT, f).split(path.sep).join('/'), sha(/\.(mjs|js|json|html|txt)$/.test(f) ? Buffer.from(fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')) : fs.readFileSync(f))])) }
export function engineChanges() { const want = readJSON(at('engine/checksums.json'), null); if (!want) return null; const now = fingerprints(); return [...Object.keys(want).filter(f => !now[f]).map(f => [f, '不见了']), ...Object.keys(now).filter(f => want[f] && want[f] !== now[f]).map(f => [f, '被改过']), ...Object.keys(now).filter(f => !want[f] && !f.startsWith('examples/')).map(f => [f, '多出来的'])] }
export {GROUPS, PART_OPTIONS};
