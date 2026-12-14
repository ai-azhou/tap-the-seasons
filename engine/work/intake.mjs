// 收图：抠底、去影、重切格子、摆正、算凹凸、存成引擎要的样子。返回给命令行看的报告。
import {decode, background, cutout, dropShadow, objects, lift, blank, toCanvas, fromCanvas, scaleCanvas, canvas, resize, encode, put, savePair, average, hex, normalMap, lum, boxBlur, clamp, smooth, alphaOf} from './img.mjs';
import {SLOTS_INFO, FIGURE} from '../slots.mjs';

const bad = (what, next) => ({ok: false, problems: [{what, next}]});
async function cleanCut(m, name, info) {
  const bg = background(m), again = `用提示词 ${name} 重出一次（node kit.mjs prompts ${name} 会打印它）`;
  if (bg.kind === 'empty') return {fail: bad('整张图是全透明的，什么都没有', `多半是下载或导出时出了错。重新存一次原图；还不行就${again}`)};
  if (bg.kind === 'checker') return {fail: bad('背景是画出来的棋盘格，不是真的透明', `${again}，并在最后加一句：use a flat pure ${info.key === 'magenta' ? 'magenta #FF00FF' : info.key === 'blue' ? 'blue #0000FF' : 'green #00FF00'} background。不要手工去抠棋盘格`)};
  if (bg.kind === 'photo') return {fail: bad('没有透明背景，底色也不干净，抠不出来', `${again}，要求纯绿底；或者用任何抠图工具把背景去掉、存成透明 PNG 再放进 inbox/`)};
  const c = cutout(m, bg), notes = c.notes;
  if (c.faint) notes.push('主体的颜色和底色太接近，边缘可能缺一块。看一眼总览图，缺了就换成纯绿底重出');
  if (dropShadow(m) > .012) notes.push('物体底下的灰影子已去掉');
  return {m, notes};
}
// 贴一个物体进格子：box 是它在新图里该占的范围
function paste(x, piece, cell, i, n, {scale, ax, ay, px, py, rot = 0}) {
  const [cx, cy] = [i % n * cell, Math.floor(i / n) * cell];
  x.save(); x.beginPath(); x.rect(cx + 2, cy + 2, cell - 4, cell - 4); x.clip();
  x.translate(cx + px * cell, cy + py * cell); x.rotate(rot); x.scale(scale, scale);
  // 缩小很多时先降到接近的大小，免得起锯齿
  let c = toCanvas(piece), k = 1; while (scale * k < .5) { c = scaleCanvas(c, Math.max(1, c.width >> 1), Math.max(1, c.height >> 1)); k *= 2 }
  x.scale(k, k); x.imageSmoothingQuality = 'high'; x.drawImage(c, -ax / k, -ay / k); x.restore();
}
// 枝条的根在哪：离重心最远、又细的那一头
function twigBase(p) {
  const s = resize(p, Math.max(8, Math.round(p.w * 96 / Math.max(p.w, p.h))), Math.max(8, Math.round(p.h * 96 / Math.max(p.w, p.h)))), pts = []; let sx = 0, sy = 0;
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (s.d[(y * s.w + x) * 4 + 3] > 110) { pts.push([x, y]); sx += x; sy += y }
  const cx = sx / pts.length, cy = sy / pts.length, reach = Math.max(...pts.map(([x, y]) => Math.hypot(x - cx, y - cy))); let best = null, score = -1e9;
  for (const [x, y] of pts) { const d = Math.hypot(x - cx, y - cy) / reach; if (d < .6) continue; let near = 0; for (const [a, b] of pts) if (Math.hypot(a - x, b - y) < 9) near++; const low = (y - cy) / reach, left = (cx - x) / reach, v = d * .9 - near / 90 + low * .55 + left * .35; if (v > score) { score = v; best = [x, y] } }
  return {base: [best[0] / s.w * p.w, best[1] / s.h * p.h], mid: [cx / s.w * p.w, cy / s.h * p.h]};
}
export async function intake(url, name) {
  const info = name.startsWith('figure_') ? FIGURE : SLOTS_INFO[name]; let m;
  try { m = await decode(url) } catch (e) { return bad(/读不出来/.test(e.message) ? '这个文件不是能读的图片（可能损坏了，或者是 HEIC、PSD 这类格式）' : e.message, '把图另存为 PNG 或 JPG 再放进 inbox/') }
  const notes = [], facts = {size: m.W + '×' + m.H, type: m.type.slice(6)};
  if (Math.min(m.W, m.H) < 512) return bad(`图太小了，只有 ${m.W}×${m.H}`, `要至少 1024 像素宽，最好 ${info.ask}。${name.startsWith('figure') || info.kind !== 'tile' ? '重出一张大的，不要拿小图放大' : '重出一张大的'}`);
  if (Math.min(m.W, m.H) < 1500) notes.push(`图只有 ${m.W}×${m.H}，能用，但凑近看会糊。最好 ${info.ask}`);
  if (info.kind === 'tile') return tile(m, name, info, notes, facts);
  const c = await cleanCut(m, name, info); if (c.fail) return {...c.fail, facts}; notes.push(...c.notes);
  return info.kind === 'wall' ? wall(m, name, info, notes, facts) : info.kind === 'figure' ? figure(m, name, notes, facts) : sheet(m, name, info, notes, facts);
}
async function sheet(m, name, info, notes, facts) {
  const [C, R] = info.grid, want = C * R, {B, items} = objects(m, want), redo = `重出一次，强调 strict ${C} by ${R} grid, nothing touches or overlaps（node kit.mjs prompts ${name} 会打印整段提示词）`;
  facts.found = items.length;
  // 粘在一起的：一块的宽或高明显超过一格
  const cw = B.w / C, ch = B.h / R, stuck = items.filter(o => (o.x1 - o.x0 > cw * 1.42 || o.y1 - o.y0 > ch * 1.42) && items.length < want);
  let list = items;
  if (stuck.length) {
    // 沿格子线切开：只有切口很细才敢切
    const cut = []; let wide = 0;
    for (const o of stuck) for (let r = Math.floor(o.y0 / ch); r <= Math.min(R - 1, Math.floor(o.y1 / ch)); r++) for (let c = Math.floor(o.x0 / cw); c <= Math.min(C - 1, Math.floor(o.x1 / cw)); c++) {
      const q = {x0: Math.max(o.x0, c * cw + 1), x1: Math.min(o.x1, (c + 1) * cw - 1), y0: Math.max(o.y0, r * ch + 1), y1: Math.min(o.y1, (r + 1) * ch - 1), ids: o.ids, n: 0, sx: 0, sy: 0, cut: true}; let edge = 0;
      for (let y = Math.ceil(q.y0); y <= q.y1; y++) for (let x = Math.ceil(q.x0); x <= q.x1; x++) if (o.ids.has(B.id[y * B.w + x])) { q.n++; q.sx += x; q.sy += y; if (x - q.x0 < 2 && q.x0 > o.x0 + 2 || q.x1 - x < 2 && q.x1 < o.x1 - 2 || y - q.y0 < 2 && q.y0 > o.y0 + 2 || q.y1 - y < 2 && q.y1 < o.y1 - 2) edge++ }
      if (q.n < cw * ch * .03) continue; if (edge > (cw + ch) * .3) wide++; q.x = q.sx / q.n; q.y = q.sy / q.n; q.cx = (q.x0 + q.x1) / 2; q.cy = (q.y0 + q.y1) / 2; cut.push(q)
    }
    if (wide > 1) return {...bad(`格子之间粘在一起了（${stuck.length} 处），切开会切到东西`, redo), facts};
    list = items.filter(o => !stuck.includes(o)).concat(cut); notes.push(`有 ${stuck.length} 处挨在一起，已沿格子线切开`);
  }
  if (list.length < Math.max(3, want * .34)) return {...bad(`要 ${want} 个，只找到 ${list.length} 个`, redo), facts};
  const key = o => Math.min(R - 1, Math.floor(o.cy / ch)) * C + Math.min(C - 1, Math.floor(o.cx / cw)), slots = Array(want).fill(null), spare = [];
  // 正好一格一个就按原位；数量不对或排得歪，就按从上到下、从左到右重排
  for (const o of [...list].sort((a, b) => b.n - a.n)) { const k = key(o); slots[k] ? spare.push(o) : slots[k] = o }
  const holes = slots.map((s, i) => s ? -1 : i).filter(i => i >= 0);
  if (holes.length || spare.length) {
    const fixed = ['fallen', 'stones', 'lily', 'plants'].includes(name); // 这几张每格画什么是定好的，只能在同一组里借
    const half = i => fixed ? name === 'lily' ? Math.floor(i / 3) : name === 'plants' ? 0 : i < want / 2 ? 0 : 1 : 0;
    for (const i of holes) { const near = spare.find(o => half(key(o)) === half(i)) ; if (near) { slots[i] = near; spare.splice(spare.indexOf(near), 1) } }
    const still = slots.map((s, i) => s ? -1 : i).filter(i => i >= 0);
    for (const i of still) { const pool = slots.map((s, j) => s && half(j) === half(i) ? {s, j} : null).filter(Boolean); if (!pool.length) return {...bad(`第 ${Math.floor(i / C) + 1} 行该画的东西一个也没找到`, redo), facts}; slots[i] = {...pool[i % pool.length].s, mirror: name !== 'lily' && !name.startsWith('twig')} }
    if (still.length) notes.push(`少画了 ${still.length} 个，先用同一张里的别的顶上（${still.map(i => `第 ${Math.floor(i / C) + 1} 行第 ${i % C + 1} 个`).join('、')}）。想要更丰富就重出一次`);
    if (spare.length) notes.push(`多出来 ${spare.length} 个，没用上`);
  }
  const S = info.size, cell = S / C, [out, x] = canvas(S, S), pieces = slots.map(o => lift(m, B, o)), dims = pieces.map(p => Math.max(p.w, p.h)).sort((a, b) => a - b), med = dims[dims.length >> 1]; let turned = 0, moved = 0;
  pieces.forEach((p, i) => {
    const o = slots[i]; if (o.mirror) { const [c2, y] = canvas(p.w, p.h); y.translate(p.w, 0); y.scale(-1, 1); y.drawImage(toCanvas(p), 0, 0); p = fromCanvas(c2) }
    const biggest = Math.max(p.w, p.h), rel = clamp(biggest / med, .72, 1.18), fill = {center: .8, twig: .84, ground: .78, lily: .8}[info.anchor];
    const gx = o.cx / cw - Math.floor(o.cx / cw) - .5, gy = o.cy / ch - Math.floor(o.cy / ch) - .5; if (Math.hypot(gx, gy) > .12) moved++;
    if (info.anchor === 'twig') {
      const {base: b, mid} = twigBase(p), ang = Math.atan2(b[1] - mid[1], mid[0] - b[0]), off = ang - Math.PI / 4; // 枝该往右上 45° 长
      const rot = Math.abs(off) > .28 ? off : 0; if (rot) turned++; let L = 0, under = 1; const cr = Math.cos(rot), sr = Math.sin(rot);
      for (const [X, Y] of [[0, 0], [p.w, 0], [0, p.h], [p.w, p.h]]) { const u = (X - b[0]) * cr - (Y - b[1]) * sr, v = (X - b[0]) * sr + (Y - b[1]) * cr; L = Math.max(L, u, -v); under = Math.max(under, v * .8, -u * .8) }
      paste(x, p, cell, i, C, {scale: Math.min(cell * fill / L * .94, cell * .115 / under), ax: b[0], ay: b[1], px: .12, py: .88, rot})
    } else if (info.anchor === 'ground') paste(x, p, cell, i, C, {scale: Math.min(cell * fill * rel / biggest, cell * .74 / p.h), ax: p.w / 2, ay: p.h, px: .5, py: .865});
    else if (info.anchor === 'lily') paste(x, p, cell, i, C, {scale: cell * (i < 3 ? [.78, .64, .52][i] : .78) / biggest, ax: p.w / 2, ay: p.h / 2, px: .5, py: .5});
    else paste(x, p, cell, i, C, {scale: cell * fill * rel / biggest, ax: p.w / 2, ay: p.h / 2, px: .5, py: .5});
  });
  if (moved) notes.push(`${moved} 个没画在格子正中，已挪正`); if (turned) notes.push(`${turned} 枝长的方向不对，已转成从左下往右上`);
  const done = fromCanvas(out), meta = {avg: average(done)};
  if (['twig_summer', 'twig_autumn', 'blossom', 'twig_spring'].includes(name)) { let on = 0; for (let i = 3; i < done.d.length; i += 16) if (done.d[i] > 128) on++; const full = on / (done.d.length / 16); facts.cover = +full.toFixed(3); if (full < .145) notes.push(`画得太稀了（实心的地方只占 ${(full * 100).toFixed(0)}%，一般要 18% 以上），树会显得秃。可以先把枝叶放大：node kit.mjs set parts.tree.leafSize 1.4；想更好就重出，强调 dense, many leaves on each twig`) }
  if (name === 'blossom') {
    // 花瓣亮处、花瓣根部、花心各取一个颜色，给立体花瓣用
    const one = resize(lift(m, B, slots[0]), 128, 128), ring = (a, b) => { const px = []; for (let y = 0; y < 128; y++) for (let X = 0; X < 128; X++) { const q = Math.hypot(X - 64, y - 64) / 64, j = (y * 128 + X) * 4; if (q >= a && q < b && one.d[j + 3] > 200) px.push([one.d[j], one.d[j + 1], one.d[j + 2]]) } px.sort((p, q) => p[0] + p[1] + p[2] - q[0] - q[1] - q[2]); const t = px.slice(px.length * .35 | 0, Math.max(1, px.length * .8 | 0)); return t.reduce((s, p) => s.map((v, i) => v + p[i] / t.length / 255), [0, 0, 0]) };
    meta.petal = hex(ring(.45, .9)); meta.deep = hex(ring(.18, .4).map((v, i) => v * .86)); meta.heart = hex(ring(0, .14));
  }
  await savePair(name, done); if (info.normal) await put(name + '_n.webp', await encode(normalMap(done, S, .8), .9));
  return {ok: true, notes, facts, meta};
}
async function tile(m, name, info, notes, facts) {
  let clear = 0; for (let i = 3; i < m.d.length; i += 4) if (m.d[i] < 250) clear++;
  if (clear > m.w * m.h * .02) return {...bad('材质图里有透明的地方', `材质要铺满整张方图，不要抠图。用提示词 ${name} 重出一次`), facts};
  const side = Math.min(m.w, m.h); if (Math.abs(m.w - m.h) > side * .03) notes.push('不是方图，已取正中一块方的');
  const [c, x] = canvas(side, side); x.putImageData(new ImageData(m.d, m.w, m.h), -((m.w - side) >> 1), -((m.h - side) >> 1)); const S = info.size; let t = fromCanvas(scaleCanvas(c, S, S));
  // 大片的明暗不匀抹平（拍照时一边亮一边暗）
  const L = lum(t), W = boxBlur(L, S, S, Math.round(S / 5), 2); let lo = 1, hi = 0, mean = 0; for (let i = 0; i < W.length; i += 97) { lo = Math.min(lo, W[i]); hi = Math.max(hi, W[i]) } for (let i = 0; i < L.length; i += 7) mean += L[i] * 7 / L.length;
  if (hi - lo > .07) { for (let i = 0; i < L.length; i++) { const k = clamp(mean / Math.max(.04, W[i]), .55, 1.8); for (let q = 0; q < 3; q++) t.d[i * 4 + q] = t.d[i * 4 + q] * (1 + (k - 1) * .85) } if (hi - lo > .14) notes.push('图的明暗一边重一边轻，已抹匀') }
  const meta = {}, lines = (axis) => { // 数一数横着（或竖着）有几道缝
    const p = new Float32Array(S), l = lum(t); for (let y = 0; y < S; y++) for (let X = 0; X < S; X++) p[y] += (axis ? l[X * S + y] : l[y * S + X]) / S;
    const w = new Float32Array(S); for (let i = 0; i < S; i++) { let s = 0; const r = Math.round(S / 14); for (let j = -r; j <= r; j++) s += p[(i + j + S) % S]; w[i] = p[i] - s / (2 * r + 1) }
    let e = 0; for (const v of w) e += v * v; const at = P => { let s = 0; for (let i = 0; i < S; i++) { const j = i + P, f = j - Math.floor(j); s += w[i] * (w[Math.floor(j) % S] * (1 - f) + w[(Math.floor(j) + 1) % S] * f) } return s / e }; let best = 0, n = 0; for (let k = 3; k <= 24; k++) { const v = at(S / k); if (v > best + .06) { best = v; n = k } } return {n, best, p, force: best * e / S}
  };
  if (info.rows && !info.cols) { const a = lines(0), b = lines(1); if (b.best > .3 && b.force > a.force * 1.5) { const [c2, x2] = canvas(S, S); x2.translate(S, 0); x2.rotate(Math.PI / 2); x2.drawImage(toCanvas(t), 0, 0); t = fromCanvas(c2); notes.push('木板是竖着画的，已转成横的') } }
  for (const [k, axis] of [['rows', 0], ['cols', 1]]) if (info[k]) {
    const q = lines(axis); if (q.best > .3) {
      meta[k] = q.n; let dark = 0, v = 9; const P = S / q.n; for (let o = 0; o < P; o++) { let s = 0; for (let i = 0; i < q.n; i++) s += q.p[Math.round(o + i * P) % S]; if (s < v) { v = s; dark = o } }
      if (dark > P * .06 && dark < P * .94) { const [c2, x2] = canvas(S, S), src = toCanvas(t); for (const d of [0, 1]) axis ? x2.drawImage(src, -dark + d * S, 0) : x2.drawImage(src, 0, -dark + d * S); t = fromCanvas(c2) }
      notes.push(`${k === 'rows' ? '横着' : '竖着'}数出 ${q.n} 道，造型按这个数对缝`)
    } else { meta[k] = {deck: {rows: 12}, hull: {rows: 6}, roof: {rows: 8, cols: 10}}[name][k]; notes.push(`没看出整齐的${k === 'rows' ? '横' : '竖'}缝，当普通材质铺`) }
  }
  // 斜着拍的：左半边和右半边的横缝不在一个高度
  if (info.rows && !notes.some(n => n.startsWith('没看出'))) { const tilt = skew(t); if (tilt > .02) notes.push(`木板或瓦看着是斜的（左右差 ${(tilt * 100).toFixed(1)}%），像是带透视拍的。能用；想更整齐就重出，强调 exactly straight on, no perspective`) }
  // 接缝：左边和右边、上边和下边对不上就交叉淡化
  const seam = ax => { let a = 0, b = 0; for (let i = 0; i < S; i += 3) for (let q = 0; q < 3; q++) { const g = (u, v) => t.d[((ax ? u : v) * S + (ax ? v : u)) * 4 + q]; a += Math.abs(g(0, i) - g(S - 1, i)); b += Math.abs(g(S >> 1, i) - g((S >> 1) + 1, i)) + Math.abs(g(S >> 2, i) - g((S >> 2) + 1, i)) } return a / Math.max(1, b / 2) };
  const sx = seam(0), sy = seam(1); facts.seam = [+sx.toFixed(2), +sy.toFixed(2)]; let fixed = [];
  for (const [ax, v, skip] of [[0, sx, info.cols && meta.cols], [1, sy, info.rows && meta.rows]]) if (v > 1.8) { blendSeam(t, ax, skip ? Math.round(S / 90) : Math.round(S * .11)); fixed.push(ax ? '上下' : '左右') }
  if (fixed.length) notes.push(`${fixed.join('、')}接不上，已做成无缝`);
  meta.avg = average(t); await put(name + '.webp', await encode(t, .93)); if (info.normal) await put(name + '_n.webp', await encode(normalMap(t, 1024, 1.1), .88));
  return {ok: true, notes, facts, meta};
}
function skew(t) { const S = t.w, l = lum(t), prof = (a, b) => { const p = new Float32Array(S); for (let y = 0; y < S; y++) { for (let x = a; x < b; x++) p[y] += l[y * S + x]; p[y] /= b - a } const s = boxBlur(p, S, 1, 20, 1); return p.map((v, i) => v - s[i]) }, A = prof(0, S >> 3), B = prof(S - (S >> 3), S); let best = -1e9, at = 0; for (let d = -S / 14 | 0; d < S / 14; d++) { let s = 0; for (let y = 0; y < S; y++) s += A[y] * B[(y + d + S) % S]; if (s > best) { best = s; at = d } } return Math.abs(at) / S }
function blendSeam(t, ax, n) {
  // 把一头多出来的一条，叠到另一头上慢慢过渡
  const S = t.w, o = t.d.slice(), g = (u, v) => ((ax ? u : v) * S + (ax ? v : u)) * 4;
  for (let u = 0; u < n; u++) { const k = smooth(0, 1, (u + .5) / n); for (let v = 0; v < S; v++) { const wob = clamp(k + .16 * Math.sin(v * .071) * Math.sin(Math.PI * k), 0, 1), a = g(u, v), b = g(S - n + u, v); for (let q = 0; q < 3; q++) t.d[a + q] = o[a + q] * wob + o[b + q] * (1 - wob) } }
  // 去掉另一头那一条，把其余的拉回原来大小
  const c = toCanvas(t), [c2, x] = canvas(S, S); x.imageSmoothingQuality = 'high'; ax ? x.drawImage(c, 0, 0, S, S - n, 0, 0, S, S) : x.drawImage(c, 0, 0, S - n, S, 0, 0, S, S); t.d.set(x.getImageData(0, 0, S, S).data);
}
async function wall(m, name, info, notes, facts) {
  let x0 = m.w, y0 = m.h, x1 = 0, y1 = 0; for (let y = 0; y < m.h; y += 2) for (let x = 0; x < m.w; x += 2) if (m.d[(y * m.w + x) * 4 + 3] > 120) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  const w = x1 - x0, h = y1 - y0; if (w < m.w * .25 || h < m.h * .2) return {...bad('墙在图里太小了', '重出一次，让墙占满画面'), facts};
  // 左右两边竖不竖：歪了多半是带透视
  const side = (from, dir) => { const p = []; for (let y = y0 + h * .2; y < y1 - h * .1; y += 4) { let x = from; while (x > x0 - 2 && x < x1 + 2 && m.d[(Math.round(y) * m.w + Math.round(x)) * 4 + 3] < 120) x += dir; p.push(x) } const a = p.slice(0, p.length >> 2), b = p.slice(-(p.length >> 2)), s = q => q.reduce((u, v) => u + v, 0) / q.length; return Math.abs(s(a) - s(b)) / w };
  if (Math.max(side(x0, 1), side(x1, -1)) > .09) notes.push('墙的两边不是竖直的，像是带透视画的。能用；想更正就重出，强调 exactly straight on, no perspective');
  const S = info.size, [c, x] = canvas(S, S); x.fillStyle = '#3a2a20'; x.fillRect(0, 0, S, S); x.imageSmoothingQuality = 'high'; const piece = blank(w, h), src = toCanvas(m); const [p, y] = canvas(w, h); y.drawImage(src, -x0, -y0); x.drawImage(scaleCanvas(p, S, S), 0, 0);
  const done = fromCanvas(c), edge = []; // 每一竖条的墙从哪儿到哪儿
  for (let i = 0; i <= 40; i++) { const X = Math.min(x1 - 2, Math.max(x0 + 2, Math.round(x0 + w * (.006 + .988 * i / 40)))), on = y => m.d[(y * m.w + X) * 4 + 3] > 120; let a = y0, b = y1; while (a < b && !on(a)) a++; while (b > a && !on(b)) b--; edge.push(b - a < h * .04 ? null : [+((a - y0) / h + .004).toFixed(4), +((b - y0) / h - .004).toFixed(4)]) }
  for (let i = 0; i <= 40; i++) if (!edge[i]) edge[i] = edge.slice(i).find(Boolean) || [...edge.slice(0, i)].reverse().find(Boolean) || [0, 1];
  await put(name + '.webp', await encode(done, .93)); await put(name + '_n.webp', await encode(normalMap(done, 1024, .9), .88));
  return {ok: true, notes, facts, meta: {avg: average(done), edge, aspect: +(w / h).toFixed(3)}};
}
// —— 八个方向的转身图 ——
async function figure(m, name, notes, facts) {
  const {B, items} = objects(m, 8), redo = `重出一次转身图，强调 8 views in a strict grid of 4 columns and 2 rows（node kit.mjs prompts ${name}）`; facts.found = items.length;
  if (items.length !== 8) return {...bad(`转身图要正好 8 个，找到 ${items.length} 个${items.length < 8 ? '（可能有两个粘在一起，或者少画了）' : ''}`, redo), facts};
  const rows = [...items].sort((a, b) => a.cy - b.cy), top = rows.slice(0, 4).sort((a, b) => a.cx - b.cx), low = rows.slice(4).sort((a, b) => a.cx - b.cx);
  if (Math.max(...top.map(o => o.cy)) > Math.min(...low.map(o => o.cy)) - B.h * .12) return {...bad('8 个没有排成上 4 下 4 两行', redo), facts};
  const list = [...top, ...low], P = list.map(o => lift(m, B, o)), hs = P.map(p => p.h), H = Math.max(...hs), med = [...hs].sort((a, b) => a - b)[4];
  if (H / Math.min(...hs) > 1.35) notes.push(`8 个高矮差得多（最高的是最矮的 ${(H / Math.min(...hs)).toFixed(2)} 倍），已按同一高度对齐；转起来看着忽大忽小就重出一次`);
  const cell = 640, [out, x] = canvas(cell * 4, cell * 2), ground = .955; let W = 0;
  const K = P.map(p => med / p.h > 1.12 || med / p.h < .9 ? Math.pow(med / p.h, .75) : 1), wide = Math.max(...P.map((p, i) => p.w * K[i])), tall = Math.max(...P.map((p, i) => p.h * K[i])), scale = Math.min(cell * .9 / tall, cell * .94 / wide);
  P.forEach((p, i) => { const s = scale * K[i], q = footing(p); x.save(); x.translate((i % 4) * cell + cell * .5, Math.floor(i / 4) * cell + cell * ground); let c = toCanvas(p), k = 1; while (s * k < .5) { c = scaleCanvas(c, Math.max(1, c.width >> 1), Math.max(1, c.height >> 1)); k *= 2 } x.imageSmoothingQuality = 'high'; x.scale(s * k, s * k); x.drawImage(c, -q.x / k, -p.h / k); x.restore(); W = Math.max(W, q.w * s / cell) });
  const done = fromCanvas(out); notes.push('已切成 8 格，脚底对齐');
  // 脚底是哪几块：正面看出左右，侧面看出前后，合起来最多四块（单位是一格的边长）
  const gait = (i, flip) => stance(P[i]).map(([a, b]) => [(a - footing(P[i]).x) * scale * K[i] / cell, (b - footing(P[i]).x) * scale * K[i] / cell]).map(([a, b]) => flip ? [-b, -a] : [a, b]), X = gait(0, false), Z = gait(2, true), feet = X.flatMap(([a, b]) => Z.map(([c, d]) => [(a + b) / 2, (c + d) / 2, (b - a) / 2, (d - c) / 2].map(v => +v.toFixed(4))));
  // 几只脚分开站的（人迈着步、四条腿的动物）：斜着看时后脚在图里更高，单看最低一层会漏，要八格合起来算
  const split = legs(P, P.map((p, i) => scale * K[i] / cell), P.map(p => footing(p).x)); facts.feet = split?.feet.length || feet.length;
  const meta = {tall: +(tall * scale / cell).toFixed(4), foot: +W.toFixed(4), feet: split?.feet || feet, ...(split ? {paws: split.paws} : feet.length === 4 ? {paws: {way: 1, tilt: .34, shift: Array(8).fill(0)}} : {}), ground, avg: average(done), flow: morph(done, cell)};
  facts.smooth = meta.flow.fit; if (meta.flow.fit < .62) notes.push('相邻两个方向差得比较多，转起来中间会有点虚。想更顺就重出一次，强调 the same subject, the same pose');
  await savePair(name, done, .93); return {ok: true, notes, facts, meta};
}
// 最低 8% 里，落地的是哪几段。隔得开的两只脚算两段，挨着的算一段
function stance(p) {
  const on = []; for (let x = 0; x < p.w; x++) { let n = 0; for (let y = Math.floor(p.h * .92); y < p.h; y++) if (p.d[(y * p.w + x) * 4 + 3] > 120) n++; on.push(n > p.h * .008) }
  let runs = []; for (let x = 0; x < p.w; x++) if (on[x]) { const l = runs.at(-1); l && x - l[1] < p.w * .1 ? l[1] = x + 1 : runs.push([x, x + 1]) } runs = runs.filter(r => r[1] - r[0] > p.w * .04); if (!runs.length) return [[p.w * .3, p.w * .7]];
  return runs.length < 3 ? runs : [runs[0], [runs[1][0], runs.at(-1)[1]]];
}
// 一格里有几只脚：从下往上看轮廓的底边，往下凸出来的每一截是一只。返回 [中心 x, 半宽, 底边 y]
function limbs(p) {
  const b = []; for (let x = 0; x < p.w; x++) { let y = p.h - 1; while (y >= 0 && p.d[(y * p.w + x) * 4 + 3] <= 120) y--; b.push(y) }
  const used = new Uint8Array(p.w), out = [];
  for (;;) {
    let k = -1; for (let x = 0; x < p.w; x++) if (!used[x] && b[x] > p.h * .74 && (k < 0 || b[x] > b[k])) k = x; if (k < 0) break;
    let l = k, r = k; while (l > 0 && b[l - 1] > b[k] - p.h * .035) l--; while (r < p.w - 1 && b[r + 1] > b[k] - p.h * .035) r++;
    // 顺着往上爬，爬到开始往下走（下一只脚）为止
    const climb = (x, d) => { let low = b[x]; while (x >= 0 && x < p.w && !used[x] && b[x] < low + p.h * .02) { low = Math.min(low, b[x]); used[x] = 1; x += d } };
    const free = !used[l] && !used[r]; for (let x = l; x <= r; x++) used[x] = 1; climb(l - 1, -1); climb(r + 1, 1);
    if (free && r - l > p.w * .02) out.push([(l + r + 1) / 2, (r - l + 1) / 2, b[k]]);
  }
  return out.sort((a, b) => a[0] - b[0]);
}
// 每两只脚之间是不是真的空着一道
const apart = (p, L) => { let n = L.length ? 1 : 0; for (let i = 1; i < L.length; i++) { let top = p.h; for (let x = Math.round(L[i - 1][0]); x < L[i][0]; x++) { let y = p.h - 1; while (y >= 0 && p.d[(y * p.w + x) * 4 + 3] <= 120) y--; top = Math.min(top, y) } if (Math.min(L[i - 1][2], L[i][2]) - top > p.h * .06) n++ } return n };
// 每只脚各在地上哪儿。八格都看一遍，左右取自图里的横向，前后取自底边的高低，再合成一份
function legs(P, unit, mid) {
  const L = P.map(limbs), gaps = P.map((p, i) => apart(p, L[i])), many = k => gaps.filter(n => n >= k).length >= 4, want = many(3) ? 4 : many(2) && L.filter(l => l.length > 2).length < 3 ? 2 : 0; if (!want) return null;
  const E = L.map((l, i) => { const a = Math.min(...l.map(q => q[0])), b = Math.max(...l.map(q => q[0])); return l.length ? {c: (a + b) / 2, r: (b - a) / 2 * unit[i]} : {c: mid[i], r: 0} }), deep = i => (E[(i + 2) % 8].r + E[(i + 6) % 8].r) / 2;
  // 图是从多高的地方往下看的：前后脚在图里差多高，除以它们实际隔多远
  const rise = L.flatMap((l, i) => { if (l.length < want || deep(i) < .04) return []; const y = l.map(q => q[2]); return [(Math.max(...y) - Math.min(...y)) * unit[i] / 2 / deep(i)] }).sort((a, b) => a - b), tilt = rise.length ? Math.min(.8, Math.max(.12, rise[rise.length >> 1])) : .34;
  let best = null;
  for (const way of [1, -1]) {
    const dots = L.flatMap((l, i) => { const t = way * i * Math.PI / 4, c = Math.cos(t), s = Math.sin(t), low = Math.max(...l.map(q => q[2])); return l.map(q => { const x = (q[0] - E[i].c) * unit[i], z = deep(i) - (low - q[2]) * unit[i] / tilt; return {i, x: x * c + z * s, z: z * c - x * s, r: q[1] * unit[i]} }) });
    for (let i = 0; i < 8; i++) {
      let C = dots.filter(d => d.i === i); if (C.length !== want) continue; let cost = 0, G;
      for (let n = 0; n < 8; n++) { G = C.map(() => []); cost = 0; for (const d of dots) { let k = 0, m = 1e9; C.forEach((c, j) => { const q = Math.hypot(c.x - d.x, c.z - d.z); if (q < m) { m = q; k = j } }); cost += Math.min(m, .15); if (m < .15) G[k].push(d) } C = C.map((c, j) => G[j].length ? {x: mean(G[j], 'x'), z: mean(G[j], 'z'), r: mean(G[j], 'r')} : c) }
      if (!best || cost < best.cost) best = {cost, off: cost / dots.length, way, feet: C.filter((c, j) => new Set(G[j].map(d => d.i)).size >= 3)};
    }
  }
  // 八格合不到一起（平均差了图宽的 6% 以上），说明认错了，也交给原来的算法
  if (!best || best.off > .06 || best.feet.length < Math.min(3, want)) return null;
  // 两块挨得太近的不是两只脚，是坐着、趴着的一整片，交给原来的算法
  if (best.feet.some((a, i) => best.feet.some((b, j) => j > i && a.r + b.r > .8 * Math.hypot(a.x - b.x, a.z - b.z)))) return null;
  const f = v => +v.toFixed(4);
  return {feet: best.feet.map(c => [f(c.x), f(c.z), f(c.r), f(c.r * 1.15)]), paws: {way: best.way, tilt: f(tilt), shift: E.map((e, i) => f((e.c - mid[i]) * unit[i]))}};
}
const mean = (l, k) => l.reduce((s, o) => s + o[k], 0) / l.length;
// 站在地上的那一截有多宽、中心在哪
function footing(p) { let a = p.w, b = 0, s = 0, n = 0; for (let y = Math.floor(p.h * .88); y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.d[(y * p.w + x) * 4 + 3] > 120) { a = Math.min(a, x); b = Math.max(b, x) } for (let y = 0; y < p.h; y += 3) for (let x = 0; x < p.w; x += 3) if (p.d[(y * p.w + x) * 4 + 3] > 120) { s += x; n++ } const mid = s / n, f = (a + b) / 2; return {x: f * .45 + mid * .55, w: Math.max(b - a, p.w * .25)} }
// 相邻两格之间每一小块挪到了哪儿：从粗到细找最像的地方，再抹平
function morph(sheet, cell) {
  const n = 40, levels = [10, 20, 40, 80], get = (i, s) => { const [c, x] = canvas(s, s); x.imageSmoothingQuality = 'high'; const src = fromCell(sheet, i, cell); x.drawImage(scaleCanvas(src, s, s), 0, 0); const q = fromCanvas(c), a = alphaOf(q), l = lum(q), e = boxBlur(a, s, s, Math.max(1, s >> 4), 2); return {a, l, e, r: q} };
  const pyr = Array.from({length: 8}, (_, i) => Object.fromEntries(levels.map(s => [s, get(i, s)]))), all = []; let k = 0, good = 0, cnt = 0;
  for (let p = 0; p < 8; p++) for (const [A, Bc] of [[p, (p + 1) % 8], [(p + 1) % 8, p]]) {
    let F = null, last = 0;
    for (const s of levels) {
      const a = pyr[A][s], b = pyr[Bc][s], f = new Float32Array(s * s * 2), R = s <= 10 ? 3 : 2, W = 2;
      for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
        const i = y * s + x; let gx = 0, gy = 0; if (F) { const u = Math.min(last - 1, x >> 1), v = Math.min(last - 1, y >> 1); gx = F[(v * last + u) * 2] * 2; gy = F[(v * last + u) * 2 + 1] * 2 }
        if (a.e[i] < .02) { f[i * 2] = gx * .9; f[i * 2 + 1] = gy * .9; continue }
        let best = 1e9, bx = gx, by = gy;
        for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) { const ox = Math.round(gx) + u, oy = Math.round(gy) + v; let c = 0; for (let q = -W; q <= W; q++) for (let t = -W; t <= W; t++) { const X = x + t, Y = y + q, X2 = X + ox, Y2 = Y + oy, inA = X >= 0 && Y >= 0 && X < s && Y < s, inB = X2 >= 0 && Y2 >= 0 && X2 < s && Y2 < s, i1 = Y * s + X, i2 = Y2 * s + X2, a1 = inA ? a.a[i1] : 0, a2 = inB ? b.a[i2] : 0, e1 = inA ? a.e[i1] : 0, e2 = inB ? b.e[i2] : 0; c += 1.3 * (a1 - a2) ** 2 + 2.2 * (e1 - e2) ** 2 + (a1 > .4 && a2 > .4 ? 1.2 * (a.l[i1] - b.l[i2]) ** 2 + .5 * (a.r.d[i1 * 4] / 255 - b.r.d[i2 * 4] / 255) ** 2 : 0) } c += .03 * ((u / R) ** 2 + (v / R) ** 2) + .012 * (oy / s * 16) ** 2; if (c < best) { best = c; bx = ox; by = oy } }
        f[i * 2] = bx; f[i * 2 + 1] = by;
      }
      const fx = new Float32Array(s * s), fy = new Float32Array(s * s), w = new Float32Array(s * s); for (let i = 0; i < s * s; i++) { const g = .04 + a.e[i]; fx[i] = f[i * 2] * g; fy[i] = f[i * 2 + 1] * g; w[i] = g } const r = Math.max(1, s >> 4), X = boxBlur(fx, s, s, r, 2), Y = boxBlur(fy, s, s, r, 2), Z = boxBlur(w, s, s, r, 2); for (let i = 0; i < s * s; i++) { f[i * 2] = X[i] / Z[i]; f[i * 2 + 1] = Y[i] / Z[i] } F = f; last = s;
    }
    const s = last, g = new Float32Array(n * n * 2); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 2; c++) { let v = 0; for (const [u, q] of [[0, 0], [1, 0], [0, 1], [1, 1]]) v += F[((y * 2 + q) * s + x * 2 + u) * 2 + c] / 4; g[(y * n + x) * 2 + c] = v / s; k = Math.max(k, Math.abs(v / s)) } all.push(g);
    const a = pyr[A][s], b = pyr[Bc][s]; for (let i = 0; i < s * s; i++) if (a.a[i] > .5) { const x = Math.round(i % s + F[i * 2]), y = Math.round(Math.floor(i / s) + F[i * 2 + 1]); cnt++; if (x >= 0 && y >= 0 && x < s && y < s && b.a[y * s + x] > .5) good++ }
  }
  const D = new Int8Array(16 * n * n * 2); all.forEach((g, p) => g.forEach((v, i) => D[p * n * n * 2 + i] = Math.round(clamp(v / k, -1, 1) * 127))); let s = ''; const u = new Uint8Array(D.buffer); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
  return {n, k: +k.toFixed(5), fit: +(good / cnt).toFixed(3), data: btoa(s)};
}
function fromCell(m, i, cell) { const [c, x] = canvas(cell, cell); x.putImageData(new ImageData(m.d, m.w, m.h), -(i % 4) * cell, -Math.floor(i / 4) * cell); return c }
