// 读配置、补默认值、查错。查出来的每一条都写清：哪一行、哪个字段、什么毛病、怎么改。
import fs from 'node:fs';
import {GROUPS, PART_OPTIONS, TREE_OPTIONS, PARTS, OWN, VERBS, SOUNDS} from './options.mjs';

const flat = GROUPS.flatMap(([, l]) => l);
export const DEFAULT_VIEW = {boat: {yaw: [-1.188, -.337], pitch: [.566, .366]}, island: {yaw: [-.62, -.42], pitch: [.56, .40]}, yard: {yaw: [-.66, -.52], pitch: [.60, .46]}};
export const BASE_SIZE = {boat: [16.2, 6.2], island: [11.6, 9.4], yard: [11, 10]};

// —— 宽容的 JSON：全角标点、少逗号、多逗号、注释都认得，顺手记下在第几行 ——
export function parse(text) {
  let i = 0, line = 1;
  const fixes = [], lines = {}, dup = [];
  const at = () => line;
  const full = {'，': ',', '：': ':', '“': '"', '”': '"', '｛': '{', '｝': '}', '［': '[', '］': ']', '＂': '"'};
  const fail = (msg, l = line) => { const e = new Error(msg); e.line = l; throw e };
  const raw = k => text[k ?? i];
  const ch = () => full[raw()] ?? raw();
  const note = (l, m) => fixes.push({line: l, text: m});
  function skip() {
    for (;;) {
      const c = raw();
      if (c === '\n') line++, i++;
      else if (c === ' ' || c === '\t' || c === '\r' || c === '﻿' || c === '　' || c === ' ') i++;
      else if (c === '/' && raw(i + 1) === '/') { while (i < text.length && raw() !== '\n') i++ }
      else if (c === '/' && raw(i + 1) === '*') { const l = line; i += 2; while (i < text.length && !(raw() === '*' && raw(i + 1) === '/')) { if (raw() === '\n') line++; i++ } if (i >= text.length) fail('这一行开了个 /* 注释，没有收尾的 */', l); i += 2 }
      else return;
    }
  }
  function string() {
    const l = line, q = ch(), curly = raw() !== q; if (curly || q === "'") note(l, '引号用了全角或单引号，已按英文双引号读');
    i++; let s = '';
    for (;;) {
      const c = raw();
      if (c === undefined || c === '\n') fail('这一行的引号没有成对。补上右边的英文双引号 "', l);
      if (c === q || (q === '"' && (c === '”' || c === '“') && curly)) { i++; return s }
      if (c === '\\') { const d = raw(i + 1); i += 2; s += ({n: '\n', t: '\t', r: '\r', b: '\b', f: '\f'})[d] ?? (d === 'u' ? String.fromCharCode(parseInt(text.slice(i, i += 4), 16)) : d) }
      else { s += c; i++ }
    }
  }
  const sep = (close, l) => {
    skip(); let c = ch();
    if (c === ',') { if (raw() !== ',') note(line, '逗号是全角的，已按英文逗号读'); i++; skip(); if (ch() === close) { note(line, '最后一项后面多了一个逗号，已忽略'); i++; return false } return true }
    if (c === close) { i++; return false }
    if (c === undefined) fail(`到文件末尾也没等到收尾的 ${close}，从第 ${l} 行开始的那一段少了它。`);
    if (c === '"' || c === "'" || c === '{' || c === '[' || /[-\d\w一-鿿]/.test(c)) { note(lastLine, '这一行末尾少一个逗号，已当作有逗号来读'); return true }
    fail(`这里应该是逗号或 ${close}，却看到了「${raw()}」。`)
  };
  let lastLine = 1;
  function value(path) {
    skip(); const c = ch(), l = line; lines[path] ??= l; let v;
    if (c === '{') {
      i++; v = {}; skip(); if (ch() === '}') { i++; lastLine = line; return v }
      for (;;) {
        skip(); const kl = line, k = ch(); let key;
        if (k === '"' || k === "'") key = string(); else { const m = /^[\w一-鿿-]+/.exec(text.slice(i)); if (!m) fail(`这里应该是字段名，要写成 "名字": 值，却看到了「${raw() ?? '文件结尾'}」。`); key = m[0]; i += key.length; note(kl, `字段名 ${key} 没加引号，已当作 "${key}" 读`) }
        skip(); if (ch() !== ':') fail(`"${key}" 后面少一个冒号。`, kl); if (raw() !== ':') note(kl, '冒号是全角的，已按英文冒号读'); i++;
        const p = path ? path + '.' + key : key; if (key in v) dup.push({line: kl, path: p}); lines[p] = kl; v[key] = value(p); if (!sep('}', l)) break;
      }
    } else if (c === '[') {
      i++; v = []; skip(); if (ch() === ']') { i++; lastLine = line; return v }
      for (;;) { v.push(value(path + '.' + v.length)); if (!sep(']', l)) break }
    } else if (c === '"' || c === "'") v = string();
    else {
      const m = /^[^\s,，}\]｝］:：]+/.exec(text.slice(i)), w = m?.[0];
      if (!w) fail(`这里应该是一个值，却看到了「${raw() ?? '文件结尾'}」。`);
      i += w.length;
      if (w === 'true' || w === 'false') v = w === 'true'; else if (w === 'null') v = 'auto'; else if (/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(w)) v = +w;
      else { v = w; note(l, `文字 ${w} 没加引号，已当作 "${w}" 读`) }
    }
    lastLine = line; return v;
  }
  const v = value(''); skip(); if (i < text.length) fail('后面多出了一段东西：「' + text.slice(i, i + 20).replace(/\n/g, ' ') + '」。删掉它。');
  if (typeof v !== 'object' || Array.isArray(v)) fail('整个文件要用 { } 包起来。', 1);
  return {value: v, lines, fixes, dup, at};
}

// —— 写错名字时猜一个最像的 ——
export function nearest(word, list) {
  const d = (a, b) => { const m = Array.from({length: a.length + 1}, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) m[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] !== b[j - 1])); return m[a.length][b.length] };
  const w = String(word).toLowerCase(), s = list.map(x => [x, d(w, x.toLowerCase()) - (x.toLowerCase().includes(w) || w.includes(x.toLowerCase()) ? 2 : 0)]).sort((a, b) => a[1] - b[1])[0];
  return s && s[1] <= Math.max(2, w.length * .5) ? s[0] : null;
}
const hexOK = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const toHex = v => typeof v === 'string' && /^#?[0-9a-f]{3}$/i.test(v) ? '#' + v.replace('#', '').replace(/./g, x => x + x) : typeof v === 'string' && /^[0-9a-f]{6}$/i.test(v) ? '#' + v : v;

// 报错时只引用开头一小截，免得把一大串原样倒回去
const brief = v => { const s = typeof v === 'string' ? v : JSON.stringify(v) ?? String(v); return s.length > 36 ? s.slice(0, 36) + '…' : s };
// 单个值对不对。返回 [改好的值, 毛病]
export function checkValue(o, v) {
  const range = o.type === 'number' ? `${o.min}–${o.max}${o.unit || ''}` : '';
  if (v === 'auto' && (o.def === 'auto' || o.type === 'color')) return ['auto'];
  if (o.type === 'number') {
    if (typeof v === 'string' && v.trim() !== '' && !isNaN(+v)) v = +v;
    if (typeof v !== 'number' || !isFinite(v)) return [v, `要写一个数，现在是 ${brief(v)}。合法范围 ${range}，默认 ${o.def ?? '看情况'}`];
    if (v < o.min || v > o.max) return [v, `${v} 超出范围了。合法范围 ${range}，离得最近的是 ${v < o.min ? o.min : o.max}`];
    if (o.whole && v % 1) return [v, `要写整数，${range}`];
    return [v];
  }
  if (o.type === 'color') { v = toHex(v); return hexOK(v) ? [v.toLowerCase()] : [v, `要写成 "#rrggbb" 这样的颜色，例如 "#3a6ea5"；不想改就写 "auto"。现在是 ${brief(v)}`] }
  if (o.type === 'bool') { if (v === 'true' || v === 'false') v = v === 'true'; return typeof v === 'boolean' ? [v] : [v, `只能写 true 或 false，不加引号。现在是 ${brief(v)}`] }
  if (o.type === 'enum') { if (o.values.includes(v)) return [v]; const g = nearest(v, o.values); return [v, `没有「${brief(v)}」这个选项。能用的：${o.values.join('、')}${g ? `。是不是想写 "${g}"` : ''}`] }
  if (o.type === 'pair') return Array.isArray(v) && v.length === 2 && v.every(x => typeof x === 'number') ? [v] : [v, `要写两个数 [左右, 前后]，例如 [1.2, -0.5]。现在是 ${brief(v)}。拿不准放哪儿就跑 node kit.mjs place <零件名> auto`];
  if (o.type === 'spots') return Array.isArray(v) && v.length && v.every(s => Array.isArray(s) && typeof s[0] === 'number' && typeof s[1] === 'number' && s.slice(2).every((x, i) => typeof x === 'number' || x === 'flower' || x === 'soft')) ? [v] : [v, '要写一串位置，例如 [[-2, 1.5, 0.5], [3, -1, 0.4, "flower"]]'];
  if (o.type === 'path') return Array.isArray(v) && v.length > 1 && v.every(s => Array.isArray(s) && s.length === 2 && s.every(x => typeof x === 'number')) ? [v] : [v, '至少写两个点，例如 [[-2, 1], [0, 1.5], [2, 0.5]]'];
  if (o.type === 'anchor') return typeof v === 'string' || Array.isArray(v) && v.length === 3 && v.every(x => typeof x === 'number') ? [v] : [v, '要写零件的名字，例如 "tree"，或三个数 [左右, 高, 前后]'];
  if (o.type === 'verb') return VERBS[v] ? [v] : [v, `没有「${brief(v)}」这个动作${nearest(v, Object.keys(VERBS)) ? `，是不是想写 "${nearest(v, Object.keys(VERBS))}"` : ''}。全部动作：${Object.keys(VERBS).join('、')}`];
  if (o.type === 'sound') return v in SOUNDS ? [v] : [v, `没有「${brief(v)}」这个声音${nearest(v, Object.keys(SOUNDS)) ? `，是不是想写 "${nearest(v, Object.keys(SOUNDS))}"` : ''}。全部声音：${Object.keys(SOUNDS).filter(k => SOUNDS[k]).join('、')}`];
  return typeof v === 'string' || typeof v === 'number' ? [String(v)] : [v, '要写一段文字'];
}

// 自动演示一遍有多长，和网页里排时间表用的是同一个算法
export const showChanges = c => c.seasons.length > 1 && Object.values(c.parts).some(p => (p.click || PARTS[p.type]?.click) === 'season') ? c.seasons.length : 0;
export const showLength = c => { const n = showChanges(c); return 1.1 + (n + 1) * c.time.stay + c.time.turn + n * c.time.change };
const NOTE = k => /^(_|note$|说明|备注)/.test(k);
// 把 config.json 变成完整配置；problems 里是毛病（必须改），notes 里是自动处理掉的
export function check(value, lines = {}, have = null) {
  const problems = [], notes = [], bad = (path, text) => problems.push({path, line: lineOf(path), text}), tell = (path, text) => notes.push({path, line: lineOf(path), text});
  function lineOf(p) { while (p && !lines[p]) p = p.slice(0, Math.max(0, p.lastIndexOf('.'))); return lines[p] }
  const out = {title: '四季小天地', prompts: {}};
  const top = new Set(['title', 'prompts', 'seasons', 'parts', ...flat.map(o => o.path.split('.')[0])]);
  for (const k of Object.keys(value)) if (!top.has(k) && !NOTE(k)) { const g = nearest(k, [...top]); bad(k, `没有「${k}」这一组${g ? `，是不是想写 "${g}"` : ''}。能写的：${[...top].join('、')}`) }
  for (const k of ['title']) if (value[k] !== undefined) typeof value[k] === 'string' ? out[k] = value[k] : bad(k, '要写一段文字');
  if (value.prompts !== undefined) { if (typeof value.prompts === 'object' && !Array.isArray(value.prompts)) { for (const [k, v] of Object.entries(value.prompts)) if (!NOTE(k)) { if (!['place', 'tree', 'blossom', 'autumn', 'building', 'style'].includes(k)) bad('prompts.' + k, `没有这一项。能写的：place、tree、blossom、autumn、building、style`); else if (/<[^>]*>/.test(String(v))) bad('prompts.' + k, '尖括号里的要换成你自己的描述，用英文写'); else out.prompts[k] = String(v) } } else bad('prompts', '要用 { } 包起来') }
  const groups = {};
  for (const o of flat) { const [g, k] = o.path.split('.'); if (g !== 'seasons') (groups[g] ??= {})[k] = o }
  for (const [g, fields] of Object.entries(groups)) {
    out[g] = {}; const src = value[g];
    if (src !== undefined && (typeof src !== 'object' || Array.isArray(src))) { bad(g, `「${g}」要用 { } 包起来，例如 "${g}": { "${Object.keys(fields)[0]}": ${JSON.stringify(Object.values(fields)[0].def)} }`); continue }
    for (const k of Object.keys(src || {})) if (!fields[k] && !NOTE(k) && !(g === 'base' && k === 'stepsAt')) {
      const elsewhere = flat.find(o => o.path.split('.')[1] === k && !o.path.includes('*')), near = nearest(k, Object.keys(fields));
      bad(g + '.' + k, `${g} 里没有「${k}」${elsewhere ? `，它应该写在 ${elsewhere.path}` : near ? `，是不是想写 "${near}"` : ''}。${g} 里能写的：${Object.keys(fields).join('、')}`)
    }
    for (const [k, o] of Object.entries(fields)) { if (src?.[k] === undefined) { out[g][k] = o.def; continue } if (o.type === 'season') { out[g][k] = String(src[k]); continue } const [v, why] = checkValue(o, src[k]); if (why) bad(o.path, why); out[g][k] = why ? o.def : v }
  }
  const sz = BASE_SIZE[out.base.shape]; for (const [k, i] of [['length', 0], ['width', 1]]) if (out.base[k] === 'auto') out.base[k] = sz[i];
  if (value.base?.stepsAt !== undefined) out.base.stepsAt = +value.base.stepsAt || 0;
  // 季节
  const SF = Object.fromEntries(flat.filter(o => o.path.startsWith('seasons.')).map(o => [o.path.split('.')[2], o])), list = value.seasons ?? [{like: 'spring'}, {like: 'summer'}, {like: 'autumn'}, {like: 'winter'}];
  out.seasons = [];
  if (!Array.isArray(list)) bad('seasons', '要写成一串 [ {…}, {…} ]，一季一个');
  else {
    if (list.length < 1 || list.length > 4) bad('seasons', `季节要有 1 到 4 个，现在有 ${list.length} 个`);
    list.slice(0, 4).forEach((s, i) => {
      const r = {}; if (typeof s !== 'object' || Array.isArray(s)) { bad('seasons.' + i, '每一季要用 { } 包起来，例如 {"name": "春", "like": "spring"}'); s = {} }
      for (const k of Object.keys(s)) if (!SF[k] && !NOTE(k)) { const g = nearest(k, Object.keys(SF)); bad(`seasons.${i}.${k}`, `季节里没有「${k}」${g ? `，是不是想写 "${g}"` : ''}。能写的：${Object.keys(SF).join('、')}`) }
      for (const [k, o] of Object.entries(SF)) { if (s[k] === undefined) { r[k] = k === 'like' ? ['spring', 'summer', 'autumn', 'winter'][i] : o.def; continue } const [v, why] = checkValue(o, s[k]); if (why) bad(`seasons.${i}.${k}`, why); r[k] = why ? o.def : v }
      r.name ||= {spring: '春', summer: '夏', autumn: '秋', winter: '冬'}[r.like]; out.seasons.push(r)
    });
    const names = out.seasons.map(s => s.name); if (value.time?.start !== undefined && !names.includes(out.time.start) && !(+out.time.start >= 1 && +out.time.start <= names.length)) bad('time.start', `没有叫「${out.time.start}」的季节。能写：${names.join('、')}，或 1–${names.length}`)
  }
  // 零件
  out.parts = {}; const P = value.parts;
  if (P === undefined || typeof P !== 'object' || Array.isArray(P)) bad('parts', '要写成 { "名字": {"type": "零件种类", "at": [左右, 前后]}, … }');
  else for (const [id, p] of Object.entries(P)) {
    const path = 'parts.' + id; if (NOTE(id)) continue;
    if (typeof p !== 'object' || Array.isArray(p)) { bad(path, '要用 { } 包起来，例如 {"type": "rabbit", "at": [0, 1]}'); continue }
    const T = PARTS[p.type]; if (!T) { const g = p.type && nearest(p.type, Object.keys(PARTS)); bad(path + '.type', p.type === undefined ? `少写了 type（零件种类）。能写的：${Object.keys(PARTS).join('、')}` : `没有「${brief(p.type)}」这种零件${g ? `，是不是想写 "${g}"` : ''}。能写的：${Object.keys(PARTS).join('、')}`); continue }
    const r = {type: p.type}, common = Object.fromEntries(PART_OPTIONS.map(o => [o.path.split('.')[2], o]));
    const placed = T.need.includes('at') || ['bell', 'swing'].includes(p.type);
    for (const [k, v0] of Object.entries(p)) {
      if (k === 'type' || NOTE(k)) continue;
      const o = T.own.includes(k) ? {...OWN[k], def: null} : common[k] || (k === 'foot' ? OWN.foot : null);
      if (!o) { const can = [...T.own, ...Object.keys(common)], g = nearest(k, can); bad(path + '.' + k, `${p.type} 没有「${k}」${g ? `，是不是想写 "${g}"` : ''}。能写的：${can.join('、')}`); continue }
      if (['at', 'yaw', 'size', 'lift'].includes(k) && !placed) { bad(path + '.' + k, `${p.type}（${T.say}）不用这一项，删掉它`); continue }
      const [v, why] = checkValue(o, v0); if (why) { bad(path + '.' + k, why); continue }
      if (k === 'click' && !T.verbs.includes(v)) { bad(path + '.click', `${p.type} 做不了「${v}」（${VERBS[v]}）。它能用的动作：${T.verbs.map(x => `${x}（${VERBS[x]}）`).join('、')}`); continue }
      r[k] = v
    }
    for (const k of T.need) if (p[k] === undefined) bad(path, `${p.type} 少写了 ${k}${k === 'at' ? `（放在哪，例如 [1.2, -0.5]）。拿不准就跑 node kit.mjs place ${id} auto` : k === 'image' || k === 'model' ? '（用哪份素材，写 assets/mine/ 里的名字）' : ''}`);
    if (p.type === 'steps' && !p.path && !p.spots) bad(path, 'steps 要写 path（路线）或 spots（一块块的位置），二选一');
    if (p.type === 'lanterns') for (const k of ['from', 'to']) { const v = p[k] ?? (k === 'from' ? 'tree' : 'house'); if (typeof v === 'string' && !P[v]) bad(path + '.' + k, `灯笼串要拉到「${v}」，但没有叫这个名字的零件。现有：${Object.keys(P).filter(q => !NOTE(q)).join('、')}；也可以写一个位置 [左右, 高, 前后]，会自动立一根杆子`) }
    out.parts[id] = r;
  }
  // 互相打架的
  if (out.video && out.time) {
    const T = out.time, k = out.video.laps, one = showLength(out), n = showChanges(out), most = 240;
    if (one * k > most) {
      const max = t => Math.floor(t * 10) / 10, stay = max((most / k - 1.1 - T.turn - n * T.change) / (n + 1)), turn = Math.floor(most / k - 1.1 - (n + 1) * T.stay - n * T.change), laps = Math.floor(most / one);
      bad('time', `照现在的时间，导出的视频会有 ${Math.round(one * k)} 秒，最长只能 ${most} 秒。` + (k > 1 && laps >= 1 ? `把 video.laps 改成 ${laps} 就行` : stay >= .5 ? `把 time.stay 调到 ${stay} 或更小` : turn >= 5 ? `把 time.turn 调到 ${turn} 或更小` : `把 time.change 调到 4，time.stay 调到 2.4，time.turn 调到 12`))
    }
  }
  if (Object.values(out.parts).filter(p => p.type === 'tree').length > 2) bad('parts', '树最多放 2 棵，再多会很卡');
  if (out.seasons.length > 1 && !Object.entries(out.parts).some(([, p]) => (p.click || PARTS[p.type].click) === 'season')) tell('parts', '没有哪样东西负责换季（没有树，也没有 "click": "season"），所以点了不会换季。给一件东西加上 "click": "season" 就行');
  return {config: out, problems, notes};
}
export function load(file) {
  const text = fs.readFileSync(file, 'utf8'), p = parse(text), r = check(p.value, p.lines);
  for (const d of p.dup) r.problems.push({path: d.path, line: d.line, text: `「${d.path}」写了两遍，后面的会盖掉前面的。删掉其中一个`});
  return {...r, raw: p.value, fixes: p.fixes, lines: p.lines, text};
}
// 存回去：短的写一行，长的分行，人好读
export function format(v, pad = '') {
  if (Array.isArray(v)) { const one = JSON.stringify(v).replace(/,/g, ', '); if (one.length < 100) return one; return '[\n' + v.map(x => pad + '  ' + format(x, pad + '  ')).join(',\n') + '\n' + pad + ']' }
  if (v && typeof v === 'object') { const one = '{' + Object.entries(v).map(([k, x]) => JSON.stringify(k) + ': ' + format(x)).join(', ') + '}'; if (pad && one.length < 150 && !one.includes('\n')) return one; return '{\n' + Object.entries(v).map(([k, x]) => pad + '  ' + JSON.stringify(k) + ': ' + format(x, pad + '  ')).join(',\n') + '\n' + pad + '}' }
  return JSON.stringify(v);
}
