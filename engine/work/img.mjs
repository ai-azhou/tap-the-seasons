// 图片处理的基本动作，都在无头浏览器里跑。图的格式统一成 {w,h,d}，d 是 RGBA 字节。
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = (a, b, t) => { t = clamp((t - a) / (b - a)); return t * t * (3 - 2 * t) };
export const canvas = (w, h) => { const c = new OffscreenCanvas(w, h); return [c, c.getContext('2d', {willReadFrequently: true})] };
export async function decode(url, cap = 4096) {
  const blob = await (await fetch(url)).blob(), head = new Uint8Array(await blob.slice(0, 16).arrayBuffer()), s = String.fromCharCode(...head);
  const type = s.startsWith('\x89PNG') ? 'image/png' : head[0] === 0xff && head[1] === 0xd8 ? 'image/jpeg' : s.startsWith('RIFF') && s.slice(8, 12) === 'WEBP' ? 'image/webp' : s.startsWith('GIF8') ? 'image/gif' : s.slice(4, 8) === 'ftyp' ? (/hei|mif/.test(s.slice(8, 12)) ? 'image/heic' : 'image/avif') : '';
  let bmp; try { bmp = await createImageBitmap(new Blob([blob], {type}), {colorSpaceConversion: 'default'}) } catch { throw new Error('读不出来') }
  const k = Math.min(1, cap / Math.max(bmp.width, bmp.height)), w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k)), [c, x] = canvas(w, h);
  x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, w, h);
  return {w, h, d: x.getImageData(0, 0, w, h).data, type, W: bmp.width, H: bmp.height};
}
export const blank = (w, h) => ({w, h, d: new Uint8ClampedArray(w * h * 4)});
export function toCanvas(m) { const [c, x] = canvas(m.w, m.h); x.putImageData(new ImageData(m.d, m.w, m.h), 0, 0); return c }
export function fromCanvas(c) { return {w: c.width, h: c.height, d: c.getContext('2d').getImageData(0, 0, c.width, c.height).data} }
// 高质量缩放：每次最多缩一半
export function scaleCanvas(c, w, h) {
  let a = c; while (a.width > w * 2 || a.height > h * 2) { const W = Math.max(w, Math.ceil(a.width / 2)), H = Math.max(h, Math.ceil(a.height / 2)), [n, x] = canvas(W, H); x.imageSmoothingQuality = 'high'; x.drawImage(a, 0, 0, W, H); a = n }
  const [n, x] = canvas(w, h); x.imageSmoothingQuality = 'high'; x.drawImage(a, 0, 0, w, h); return n;
}
export const resize = (m, w, h) => fromCanvas(scaleCanvas(toCanvas(m), w, h));
export async function encode(m, quality = .93) { const c = m.d ? toCanvas(m) : m, b = await c.convertToBlob({type: 'image/webp', quality}); if (b.type !== 'image/webp') throw new Error('这个浏览器存不了 WebP'); return b }
export const put = async (name, body) => { const r = await fetch('/save/' + encodeURIComponent(name), {method: 'POST', body}); if (!r.ok) throw new Error(await r.text()) };
export function boxBlur(a, w, h, r, passes = 3) {
  let s = a, t = new Float32Array(a.length);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < h; y++) { let v = 0; for (let i = -r; i <= r; i++) v += s[y * w + Math.max(0, Math.min(w - 1, i))]; for (let x = 0; x < w; x++) { t[y * w + x] = v / (2 * r + 1); v += s[y * w + Math.min(w - 1, x + r + 1)] - s[y * w + Math.max(0, x - r)] } }
    const u = new Float32Array(a.length);
    for (let x = 0; x < w; x++) { let v = 0; for (let i = -r; i <= r; i++) v += t[Math.max(0, Math.min(h - 1, i)) * w + x]; for (let y = 0; y < h; y++) { u[y * w + x] = v / (2 * r + 1); v += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x] } }
    s = u;
  }
  return s;
}
export const lum = m => { const a = new Float32Array(m.w * m.h); for (let i = 0; i < a.length; i++) a[i] = (m.d[i * 4] * .3 + m.d[i * 4 + 1] * .59 + m.d[i * 4 + 2] * .11) / 255; return a };
export const alphaOf = m => { const a = new Float32Array(m.w * m.h); for (let i = 0; i < a.length; i++) a[i] = m.d[i * 4 + 3] / 255; return a };

// —— 看底色是哪一种 ——
export function background(m) {
  const {w, h, d} = m; let clear = 0, solid = 0;
  for (let i = 3; i < d.length; i += 4) { if (d[i] < 16) clear++; else if (d[i] > 240) solid++ }
  const n = w * h; if (clear > n * .995) return {kind: 'empty'};
  if (clear > n * .04) return {kind: 'alpha'};
  const band = Math.max(2, Math.round(Math.min(w, h) * .02)), px = [];
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (x < band || y < band || x >= w - band || y >= h - band) { const i = (y * w + x) * 4; px.push([d[i], d[i + 1], d[i + 2]]) }
  const top = cluster(px), [a, b] = top, sat = c => Math.max(...c) - Math.min(...c);
  if (b && sat(a.c) < 16 && sat(b.c) < 16 && a.share + b.share > .7 && b.share > .2 && Math.abs(a.c[0] - b.c[0]) > 6 && checker(m, a.c, b.c, band)) return {kind: 'checker'};
  if (a.share < .82) return {kind: 'photo', share: a.share, color: a.c};
  const c = a.c, e = c[1] - Math.max(c[0], c[2]), g = Math.min(c[0], c[2]) - c[1], u = c[2] - Math.max(c[0], c[1]);
  return {kind: e > 60 ? 'green' : g > 60 ? 'magenta' : u > 60 ? 'blue' : Math.min(...c) > 225 ? 'white' : Math.max(...c) < 34 ? 'black' : 'plain', color: c, share: a.share};
}
function cluster(px) {
  const bins = new Map(); for (const p of px) { const k = (p[0] >> 4) << 8 | (p[1] >> 4) << 4 | p[2] >> 4; const b = bins.get(k) || [0, 0, 0, 0]; b[0]++; b[1] += p[0]; b[2] += p[1]; b[3] += p[2]; bins.set(k, b) }
  const out = [];
  for (const b of [...bins.values()].sort((x, y) => y[0] - x[0])) { const c = [b[1] / b[0], b[2] / b[0], b[3] / b[0]], near = out.find(o => Math.hypot(o.c[0] - c[0], o.c[1] - c[1], o.c[2] - c[2]) < (o.n > px.length * .2 && Math.max(...o.c) - Math.min(...o.c) > 60 ? 60 : 11)); if (near) near.n += b[0]; else out.push({c, n: b[0]}) }
  return out.sort((a, b) => b.n - a.n).map(o => ({c: o.c, share: o.n / px.length}));
}
function checker(m, a, b, band) {
  const runs = line => { const r = []; let last = null, n = 0; for (const [R, G, B] of line) { const da = Math.abs(R - a[0]) + Math.abs(G - a[1]) + Math.abs(B - a[2]), db = Math.abs(R - b[0]) + Math.abs(G - b[1]) + Math.abs(B - b[2]), k = Math.min(da, db) > 40 ? 2 : da < db ? 0 : 1; if (k === last) n++; else { if (last !== null) r.push(n); last = k; n = 1 } } r.sort((x, y) => x - y); return r };
  let hits = 0, tries = 0;
  for (const y of [1, band >> 1, m.h - 1 - (band >> 1), m.h - 2]) { const L = []; for (let x = 0; x < m.w; x++) { const i = (y * m.w + x) * 4; L.push([m.d[i], m.d[i + 1], m.d[i + 2]]) } const r = runs(L), med = r[r.length >> 1]; tries++; if (r.length > 7 && med > 2 && med < m.w / 7 && r.filter(v => Math.abs(v - med) <= Math.max(2, med * .35)).length > r.length * .6) hits++ }
  return hits >= tries / 2;
}
// —— 抠底 ——
export function cutout(m, bg) {
  const {w, h, d} = m, N = w * h, notes = [];
  if (bg.kind === 'alpha') return {m, notes};
  const C = bg.color, sat = ['green', 'magenta', 'blue'].includes(bg.kind), dist = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
    if (sat) { const Y = .3 * (r - C[0]) + .59 * (g - C[1]) + .11 * (b - C[2]); dist[i] = Math.hypot(r - C[0] - Y, g - C[1] - Y, b - C[2] - Y) / 255 + Math.abs(Y) / 255 * .25 }
    else dist[i] = Math.hypot(r - C[0], g - C[1], b - C[2]) / 441;
  }
  const t0 = sat ? .13 : .022, t1 = sat ? .42 : .085, out = new Uint8Array(N); // out=1 表示确定是底
  if (sat) for (let i = 0; i < N; i++) out[i] = dist[i] < t0 ? 1 : 0;
  else {
    // 白底黑底只从边上往里淹，免得把白猫黑狗淹穿；被围住的洞要更像底色才算
    const q = new Int32Array(N); let a = 0, z = 0; const push = i => { if (!out[i] && dist[i] < t0 * 1.6) { out[i] = 1; q[z++] = i } };
    for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x) } for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1) }
    while (a < z) { const i = q[a++], x = i % w; if (x) push(i - 1); if (x < w - 1) push(i + 1); if (i >= w) push(i - w); if (i < N - w) push(i + w) }
    const seen = new Uint8Array(N);
    for (let s = 0; s < N; s++) if (!out[s] && !seen[s] && dist[s] < t0 * .5) { a = z = 0; const p = i => { if (!seen[i] && !out[i] && dist[i] < t0 * .5) { seen[i] = 1; q[z++] = i } }; p(s); while (a < z) { const i = q[a++], x = i % w; if (x) p(i - 1); if (x < w - 1) p(i + 1); if (i >= w) p(i - w); if (i < N - w) p(i + w) } if (z > N * .00004 && z < N * .02) for (let k = 0; k < z; k++) out[q[k]] = 1 }
  }
  // 白底上的软影子：没颜色、极平滑、和底连着。毛和布再白也有纹理，不会被带走
  let shade = 0; if (!sat) {
    const L = lum(m), r = Math.max(2, Math.round(w / 900)), A = boxBlur(L, w, h, r, 1), Q = boxBlur(L.map((v, i) => (v - A[i]) ** 2), w, h, r, 1), q = new Int32Array(N), got = []; let a = 0, z = 0; const ok = i => { const R = d[i * 4], G = d[i * 4 + 1], B = d[i * 4 + 2]; return Math.max(R, G, B) - Math.min(R, G, B) < 14 && Math.sqrt(Math.max(0, Q[i])) < .0036 }, mark = new Uint8Array(N), push = i => { if (!out[i] && !mark[i] && ok(i)) { mark[i] = 1; q[z++] = i; got.push(i) } };
    for (let i = 0; i < N; i++) if (out[i]) { const x = i % w; if (x && !out[i - 1]) push(i - 1); if (x < w - 1 && !out[i + 1]) push(i + 1); if (i >= w && !out[i - w]) push(i - w); if (i < N - w && !out[i + w]) push(i + w) }
    while (a < z) { const i = q[a++], x = i % w; if (x) push(i - 1); if (x < w - 1) push(i + 1); if (i >= w) push(i - w); if (i < N - w) push(i + w) }
    let solid = 0; for (let i = 0; i < N; i++) if (!out[i]) solid++; if (got.length > solid * .004 && got.length < solid * .3) { for (const i of got) out[i] = 1; shade = got.length / solid; // 影子和主体交界那一圈残留的灰也收掉
      for (let k = 0; k < Math.max(2, r); k++) { const add = []; for (let i = w; i < N - w; i++) if (!out[i] && (out[i - 1] || out[i + 1] || out[i - w] || out[i + w])) { const R = d[i * 4], G = d[i * 4 + 1], B = d[i * 4 + 2]; if (mark[i] || Math.max(R, G, B) - Math.min(R, G, B) < 10 && ok(i)) add.push(i) } if (!add.length) break; for (const i of add) out[i] = 1 } }
  }
  // 边上的像素按离底色多远给半透明，并把掺进去的底色退掉
  let edgeSum = 0, edgeN = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, j = i * 4; if (out[i]) { d[j + 3] = 0; continue }
    let near = 0; for (let v = -2; v <= 2 && !near; v++) for (let u = -2; u <= 2; u++) { const X = x + u, Y = y + v; if (X >= 0 && Y >= 0 && X < w && Y < h && out[Y * w + X]) { near = 1; break } }
    if (!near && !(sat && dist[i] < t1)) { d[j + 3] = 255; continue }
    const a = clamp((dist[i] - t0) / (t1 - t0)); if (near) { edgeSum += dist[i]; edgeN++ }
    d[j + 3] = Math.round(a * 255); if (a > .03) for (let c = 0; c < 3; c++) d[j + c] = clamp((d[j + c] - C[c] * (1 - a)) / a, 0, 255);
  }
  if (sat) { // 边缘泛出来的绿、紫、蓝收掉
    const k = bg.kind; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = (y * w + x) * 4; if (!d[j + 3]) continue; let near = d[j + 3] < 250; for (let v = -4; v <= 4 && !near; v += 2) for (let u = -4; u <= 4; u += 2) { const X = x + u, Y = y + v; if (X >= 0 && Y >= 0 && X < w && Y < h && out[Y * w + X]) { near = true; break } } if (!near) continue; const r = d[j], g = d[j + 1], b = d[j + 2]; if (k === 'green') d[j + 1] = Math.min(g, Math.max(r, b) * 1.04 + 3); else if (k === 'blue') d[j + 2] = Math.min(b, Math.max(r, g) * 1.04 + 3); else { const m2 = g * 1.12 + 6; d[j] = Math.min(r, Math.max(m2, r * .55 + m2 * .45)); d[j + 2] = Math.min(b, Math.max(m2, b * .35 + m2 * .65)) } }
  }
  notes.push({green: '绿底', magenta: '紫底', blue: '蓝底', white: '白底', black: '黑底', plain: '纯色底'}[bg.kind] + '已抠掉' + (shade ? '，连同底下的灰影子' : ''));
  return {m, notes, faint: !sat && edgeN && edgeSum / edgeN < .05};
}
// 物体底下的灰影：半透明、发暗、没颜色、又软。去掉
export function dropShadow(m) {
  const {w, h, d} = m; let n = 0, all = 0; const a = alphaOf(m), soft = boxBlur(a, w, h, Math.max(1, Math.round(w / 700)), 2);
  for (let i = 0; i < w * h; i++) { const j = i * 4, A = d[j + 3]; if (A < 8) continue; all++; if (A > 176) continue; const r = d[j], g = d[j + 1], b = d[j + 2], mx = Math.max(r, g, b); if (mx < 92 && mx - Math.min(r, g, b) < 30 && soft[i] < .72) { d[j + 3] = 0; n++ } }
  return all ? n / all : 0;
}
// 透明区域下面铺上邻近的颜色，缩小时边缘才不会发白发黑
export function bleed(m) {
  const {w, h, d} = m; let cw = w, ch = h, level = {w, h, r: new Float32Array(w * h), g: new Float32Array(w * h), b: new Float32Array(w * h), a: new Float32Array(w * h)};
  for (let i = 0; i < w * h; i++) { const a = d[i * 4 + 3] / 255, k = a > .5 ? 1 : a * a; level.r[i] = d[i * 4] * k; level.g[i] = d[i * 4 + 1] * k; level.b[i] = d[i * 4 + 2] * k; level.a[i] = k }
  const pyr = [level];
  while (cw > 1 || ch > 1) { const p = pyr.at(-1), W = Math.max(1, cw >> 1), H = Math.max(1, ch >> 1), q = {w: W, h: H, r: new Float32Array(W * H), g: new Float32Array(W * H), b: new Float32Array(W * H), a: new Float32Array(W * H)}; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (const k of ['r', 'g', 'b', 'a']) { let s = 0; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) s += p[k][Math.min(ch - 1, y * 2 + v) * cw + Math.min(cw - 1, x * 2 + u)]; q[k][y * W + x] = s } pyr.push(q); cw = W; ch = H }
  for (let l = pyr.length - 2; l >= 0; l--) { const p = pyr[l], q = pyr[l + 1]; for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const i = y * p.w + x; if (p.a[i] < 1) { const j = Math.min(q.h - 1, y >> 1) * q.w + Math.min(q.w - 1, x >> 1), t = 1 - Math.min(1, p.a[i]), s = q.a[j] || 1; for (const k of ['r', 'g', 'b']) p[k][i] += q[k][j] / s * t; p.a[i] += t } } }
  const o = blank(w, h), L = pyr[0]; for (let i = 0; i < w * h; i++) { const a = d[i * 4 + 3]; if (a > 200) { o.d[i * 4] = d[i * 4]; o.d[i * 4 + 1] = d[i * 4 + 1]; o.d[i * 4 + 2] = d[i * 4 + 2] } else { o.d[i * 4] = L.r[i] / L.a[i]; o.d[i * 4 + 1] = L.g[i] / L.a[i]; o.d[i * 4 + 2] = L.b[i] / L.a[i] } o.d[i * 4 + 3] = 255 }
  return o;
}
export const alphaImage = m => { const o = blank(m.w, m.h); for (let i = 0; i < m.w * m.h; i++) { const a = m.d[i * 4 + 3]; o.d[i * 4] = o.d[i * 4 + 1] = o.d[i * 4 + 2] = a; o.d[i * 4 + 3] = 255 } return o };
export async function savePair(name, m, q = .92) { await put(name + '.webp', await encode(bleed(m), q)); await put(name + '_a.webp', await encode(alphaImage(m), .9)) }

// —— 一块一块地找物体 ——
export function blobs(m, size = 640, th = .3) {
  const k = size / Math.max(m.w, m.h), w = Math.round(m.w * k), h = Math.round(m.h * k), s = resize(m, w, h), on = new Uint8Array(w * h), id = new Int32Array(w * h).fill(-1), list = [];
  for (let i = 0; i < w * h; i++) on[i] = s.d[i * 4 + 3] > th * 255 ? 1 : 0;
  const q = new Int32Array(w * h);
  for (let s0 = 0; s0 < w * h; s0++) if (on[s0] && id[s0] < 0) { let a = 0, z = 0; const n = list.length, b = {n: 0, x0: w, y0: h, x1: 0, y1: 0, sx: 0, sy: 0}; id[s0] = n; q[z++] = s0; while (a < z) { const i = q[a++], x = i % w, y = (i - x) / w; b.n++; b.sx += x; b.sy += y; b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y); for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (on[j] && id[j] < 0) { id[j] = n; q[z++] = j } } } b.x = b.sx / b.n; b.y = b.sy / b.n; list.push(b) }
  return {list, id, w, h, k};
}
// 把散的小块并到离它最近的大块上，得到一个个完整的物体，再看排成几行几列
export function objects(m, want) {
  const B = blobs(m), big = Math.max(...B.list.map(b => b.n), 1), main = B.list.map((b, i) => ({...b, i})).filter(b => b.n > big * .16), of = new Int32Array(B.list.length).fill(-1);
  main.forEach((b, k) => of[b.i] = k);
  const gap = (a, b) => Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.y0 - b.y1, b.y0 - a.y1));
  // 两大块挨得极近又叠着，多半是同一株被切开了
  const par = main.map((_, i) => i), find = i => par[i] === i ? i : par[i] = find(par[i]);
  if (want && main.length > want) { const pairs = []; for (let i = 0; i < main.length; i++) for (let j = 0; j < i; j++) pairs.push([gap(main[i], main[j]), i, j]); pairs.sort((a, b) => a[0] - b[0]); let n = main.length; for (const [g, i, j] of pairs) { if (n <= want || g > Math.max(B.w, B.h) * .03) break; const a = find(i), b = find(j); if (a !== b) { par[a] = b; n-- } } }
  B.list.forEach((b, i) => { if (of[i] >= 0 || b.n < big * .0004) return; let best = -1, g = 1e9; main.forEach((q, k) => { const t = gap(b, q); if (t < g) { g = t; best = k } }); if (g < Math.max(B.w, B.h) * .06) of[i] = best });
  const out = {}; B.list.forEach((b, i) => { if (of[i] < 0) return; const r = find(of[i]), o = out[r] ??= {x0: 1e9, y0: 1e9, x1: 0, y1: 0, n: 0, sx: 0, sy: 0, ids: new Set()}; o.ids.add(i); o.x0 = Math.min(o.x0, b.x0); o.y0 = Math.min(o.y0, b.y0); o.x1 = Math.max(o.x1, b.x1); o.y1 = Math.max(o.y1, b.y1); o.n += b.n; o.sx += b.sx; o.sy += b.sy });
  return {B, items: Object.values(out).map(o => ({...o, x: o.sx / o.n, y: o.sy / o.n, cx: (o.x0 + o.x1) / 2, cy: (o.y0 + o.y1) / 2}))};
}
// 抠出一个物体（只要属于它的像素）
export function lift(m, B, o, pad = 3) {
  const x0 = Math.max(0, Math.floor((o.x0 - pad) / B.k)), y0 = Math.max(0, Math.floor((o.y0 - pad) / B.k)), x1 = Math.min(m.w, Math.ceil((o.x1 + pad + 1) / B.k)), y1 = Math.min(m.h, Math.ceil((o.y1 + pad + 1) / B.k)), w = x1 - x0, h = y1 - y0, r = blank(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = ((y + y0) * m.w + x + x0) * 4, j = (y * w + x) * 4; if (!m.d[i + 3]) continue;
    const X = Math.min(B.w - 1, Math.floor((x + x0) * B.k)), Y = Math.min(B.h - 1, Math.floor((y + y0) * B.k)); let ok = false, other = false;
    for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const a = X + u, b = Y + v; if (a < 0 || b < 0 || a >= B.w || b >= B.h) continue; const q = B.id[b * B.w + a]; if (q >= 0) o.ids.has(q) ? ok = true : Math.abs(u) + Math.abs(v) < 2 && (other = true) }
    if (!ok || other && B.id[Y * B.w + X] >= 0 && !o.ids.has(B.id[Y * B.w + X])) continue;
    r.d[j] = m.d[i]; r.d[j + 1] = m.d[i + 1]; r.d[j + 2] = m.d[i + 2]; r.d[j + 3] = m.d[i + 3];
  }
  return r;
}
export function average(m, pick = () => true) { let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < m.w * m.h; i += 3) { const j = i * 4, a = m.d[j + 3]; if (a < 200 || !pick(m.d[j], m.d[j + 1], m.d[j + 2])) continue; r += m.d[j]; g += m.d[j + 1]; b += m.d[j + 2]; n++ } return n ? [r / n / 255, g / n / 255, b / n / 255].map(v => +v.toFixed(4)) : null }
export const hex = c => '#' + c.map(v => Math.round(clamp(v) * 255).toString(16).padStart(2, '0')).join('');
// 由明暗推凹凸：大中小三层起伏相加
export function normalMap(m, size, strength = 1) {
  const s = resize(m, size, size), L = lum(s), A = alphaOf(s); for (let i = 0; i < L.length; i++) if (A[i] < .3) L[i] = .5;
  const wide = boxBlur(L, size, size, Math.round(size / 24), 2), mid = boxBlur(L, size, size, Math.round(size / 130), 2), H = new Float32Array(L.length); for (let i = 0; i < H.length; i++) H[i] = (mid[i] - wide[i]) * 1.5 + (L[i] - mid[i]) * .7;
  const o = blank(size, size), k = size / 1024 * 9.5 * strength;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const l = H[y * size + (x + size - 1) % size], r = H[y * size + (x + 1) % size], u = H[((y + size - 1) % size) * size + x], b = H[((y + 1) % size) * size + x]; let X = (l - r) * k, Y = (b - u) * k; const n = 1 / Math.hypot(X, Y, 1), j = (y * size + x) * 4; o.d[j] = (X * n * .5 + .5) * 255; o.d[j + 1] = (Y * n * .5 + .5) * 255; o.d[j + 2] = (n * .5 + .5) * 255; o.d[j + 3] = 255 }
  return o;
}
