// 重画投回：先核这张图和底图对不对得上，对得上才烘进贴图。
import {decode, resize, lum, canvas, toCanvas, fromCanvas, scaleCanvas, blank, encode, put, clamp, boxBlur} from './img.mjs';
const square = m => { const s = Math.min(m.w, m.h), [c, x] = canvas(s, s); x.drawImage(toCanvas(m), -((m.w - s) >> 1), -((m.h - s) >> 1)); return fromCanvas(c) };
const edges = (m, s) => { const q = resize(m, s, s), l = boxBlur(lum(q), s, s, 1, 1), e = new Float32Array(s * s); let a = 0; for (let y = 1; y < s - 1; y++) for (let x = 1; x < s - 1; x++) { const i = y * s + x; e[i] = Math.sqrt(Math.hypot(l[i + 1] - l[i - 1], l[i + s] - l[i - s])); a += e[i] } a /= s * s; let v = 0; for (let i = 0; i < e.length; i++) { e[i] -= a; v += e[i] * e[i] } v = Math.sqrt(v); for (let i = 0; i < e.length; i++) e[i] /= v || 1; return e };
// 在小范围里找平移和缩放，让两张图的边对得最齐
function align(A, B, s) {
  const score = (k, dx, dy) => { let v = 0; const c = s / 2; for (let y = 2; y < s - 2; y += 2) for (let x = 2; x < s - 2; x += 2) { const X = Math.round((x - c) * k + c + dx), Y = Math.round((y - c) * k + c + dy); if (X > 0 && Y > 0 && X < s && Y < s) v += A[y * s + x] * B[Y * s + X] } return v * 4 };
  let best = [-1, 1, 0, 0]; for (const k of [.92, .96, 1, 1.04, 1.08]) for (let dy = -18; dy <= 18; dy += 3) for (let dx = -18; dx <= 18; dx += 3) { const v = score(k, dx, dy); if (v > best[0]) best = [v, k, dx, dy] }
  for (const [sk, sd] of [[.02, 2], [.01, 1], [.005, 1]]) { const [, k0, x0, y0] = best; for (let a = -1; a <= 1; a++) for (let b = -2; b <= 2; b++) for (let c = -2; c <= 2; c++) { const v = score(k0 + a * sk, x0 + b * sd, y0 + c * sd); if (v > best[0]) best = [v, k0 + a * sk, x0 + b * sd, y0 + c * sd] } } return {fit: best[0], k: best[1], dx: best[2] / s, dy: best[3] / s, raw: score(1, 0, 0)};
}
export async function acceptPlate({src, base, depth, name, tags}) {
  const bad = (what, next) => ({ok: false, problems: [{what, next}]}), redo = `把 out/redraw/${name}.png 重新发给生图模型，用同一段提示词再画一次（node kit.mjs redraw ${name} 会打印）`;
  let m; try { m = await decode(src) } catch { return bad('这个文件不是能读的图片', '另存为 PNG 再放进 inbox/') }
  const notes = [], r = m.w / m.h; if (r > 1.06 || r < .94) return bad(`要方图，这张是 ${m.W}×${m.H}`, redo + '，并要求输出 1:1 方图'); if (Math.min(m.W, m.H) < 1000) return bad(`图太小了（${m.W}×${m.H}）`, redo + '，要 2048 像素以上');
  m = square(m); const O = await decode(base), Z = await decode(depth), S = 256, A = edges(O, S), B = edges(m, S), f = align(A, B, S);
  const size = 2048, [c, x] = canvas(size, size); x.fillStyle = 'rgb(22,33,48)'; x.fillRect(0, 0, size, size); x.imageSmoothingQuality = 'high'; const k = 1 / f.k; x.translate(size / 2, size / 2); x.scale(k, k); x.translate(-size / 2 - f.dx * size, -size / 2 - f.dy * size); x.drawImage(scaleCanvas(toCanvas(m), size, size), 0, 0); const out = fromCanvas(c);
  if (Math.abs(f.k - 1) > .004 || Math.hypot(f.dx, f.dy) > .004) notes.push(`画歪了一点（移 ${(Math.hypot(f.dx, f.dy) * 100).toFixed(1)}%，缩放 ${((1 / f.k - 1) * 100).toFixed(1)}%），已校正`);
  // 轮廓重合几成：背景是深蓝底，东西不是
  const sm = resize(out, S, S), zs = resize(Z, S, S), bg = [22, 33, 48]; let both = 0, any = 0, inner = 0, n = 0; for (let i = 0; i < S * S; i++) { const a = zs.d[i * 4] > 20, r0 = sm.d[i * 4], b0 = sm.d[i * 4 + 2], b = !(b0 - r0 > 12 && r0 < 48 && Math.abs(sm.d[i * 4 + 1] - bg[1]) < 24); if (a && b) both++; if (a || b) any++ }
  const iou = both / any, facts = {fit: +f.fit.toFixed(3), iou: +iou.toFixed(3)}; void inner; void n;
  if (f.fit < .34) return {...bad(`画的和底图对不上（边线吻合度 ${f.fit.toFixed(2)}，要 0.34 以上）。模型多半重新构图了`, redo + '，强调 EXACTLY the same framing, do not recompose'), facts};
  if (iou < .86) return {...bad(`轮廓不一样了（重合 ${(iou * 100).toFixed(0)}%，要 86% 以上）。可能多画或少画了东西`, redo + '，强调 do not add or remove anything'), facts};
  // 深度留第一层；颜色退成背景蓝的地方不贴；遮挡边界附近慢慢淡掉
  const z = new Uint8Array(size * size), T = new Uint8Array(size * size); for (let i = 0; i < z.length; i++) { const r0 = out.d[i * 4], b0 = out.d[i * 4 + 2]; z[i] = b0 - r0 > 14 && r0 < 45 ? 0 : Z.d[i * 4]; T[i] = Z.d[i * 4 + 1] }
  const hard = new Float32Array(size * size), W = size; for (let y = 2; y < W - 2; y++) for (let X = 2; X < W - 2; X++) { const i = y * W + X; let lo = 255, hi = 0, d = false; for (const j of [i - 2, i + 2, i - W * 2, i + W * 2, i]) { lo = Math.min(lo, z[j]); hi = Math.max(hi, z[j]); if (T[j] !== T[i]) d = true } const flat = tags === 'tea' && [42, 31, 1, 53].includes(T[i]); if (hi - lo > 3 || d && flat) hard[i] = 1 }
  const far = boxBlur(hard, W, W, tags === 'tea' ? 13 : 4, 2), conf = blank(W, W); for (let i = 0; i < z.length; i++) { const fur = T[i] === 35 || T[i] === 40, v = fur ? 1 : clamp(1 - far[i] * (tags === 'tea' ? 5.5 : 2.2)); conf.d[i * 4] = z[i]; conf.d[i * 4 + 1] = Math.round(v * 255); conf.d[i * 4 + 2] = 0; conf.d[i * 4 + 3] = 255 }
  await put(name + '.webp', await encode(out, .93)); const b = await toCanvas(conf).convertToBlob({type: 'image/webp', quality: 1}); await put(name + '_z.webp', b);
  // 存完再读一次，确认深度没被压坏
  const back = await decode('/.cache/intake/plates/' + name + '_z.webp?' + Date.now()); let off = 0; for (let i = 0; i < z.length; i += 101) off = Math.max(off, Math.abs(back.d[i * 4] - z[i])); if (off > 1) { await put(name + '_z.webp', await toCanvas(conf).convertToBlob({type: 'image/png'})) }
  return {ok: true, notes, facts};
}
