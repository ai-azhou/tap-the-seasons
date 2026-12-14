// 读 .glb：只取静态造型和颜色图，摆正、减面、压成一小块数据。
import {MeshoptSimplifier} from '../vendor/meshopt_simplifier.mjs';
import {put, encode, canvas, fromCanvas, scaleCanvas, average} from './img.mjs';
const bad = (what, next) => ({ok: false, problems: [{what, next}]});
const mat = {mul(a, b) { const o = new Float64Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o }, id: () => Float64Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  trs(n) { if (n.matrix) return Float64Array.from(n.matrix); const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [a, b, c] = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0]; return Float64Array.from([(1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * w) * a, 2 * (x * z - y * w) * a, 0, 2 * (x * y - z * w) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * w) * b, 0, 2 * (x * z + y * w) * c, 2 * (y * z - x * w) * c, (1 - 2 * (x * x + y * y)) * c, 0, t[0], t[1], t[2], 1]) },
  p(m, x, y, z) { return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]] }, v(m, x, y, z) { return [m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z] }};
export async function glb(url, name, limit = 40000) {
  const buf = await (await fetch(url)).arrayBuffer(), dv = new DataView(buf), notes = [];
  if (buf.byteLength < 20 || dv.getUint32(0, true) !== 0x46546c67) return bad('这不是 .glb 文件', '在生成 3D 的工具里选导出 GLB（不是 OBJ、FBX、USDZ，也不是 .gltf 加一堆散文件）');
  const jl = dv.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))), at = 20 + jl + 8, bin = buf.slice(at, at + (dv.getUint32(20 + jl, true) || 0)), ext = J.extensionsRequired || [];
  for (const [e, w] of [['KHR_draco_mesh_compression', 'Draco'], ['EXT_meshopt_compression', 'Meshopt'], ['KHR_texture_basisu', 'KTX2 贴图']]) if (ext.includes(e)) return bad(`这个 glb 用了 ${w} 压缩，读不了`, '导出时把压缩关掉（compression: none）再来一次');
  const size = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}, T = {5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array}, dims = {SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16};
  const read = i => { const a = J.accessors[i], n = dims[a.type], out = new Float64Array(a.count * n); if (a.bufferView === undefined) return out; const bv = J.bufferViews[a.bufferView], st = bv.byteStride || n * size[a.componentType], base = (bv.byteOffset || 0) + (a.byteOffset || 0), V = new DataView(bin), g = {5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32'}[a.componentType], div = a.normalized ? {5120: 127, 5121: 255, 5122: 32767, 5123: 65535}[a.componentType] || 1 : 1; for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = V[g](base + k * st + c * size[a.componentType], true) / div; return out };
  const nodes = J.nodes || [], world = Array(nodes.length), walk = (i, M) => { world[i] = mat.mul(M, mat.trs(nodes[i])); for (const c of nodes[i].children || []) walk(c, world[i]) }; for (const r of J.scenes?.[J.scene || 0]?.nodes || nodes.map((_, i) => i).filter(i => !nodes.some(n => n.children?.includes(i)))) walk(r, mat.id());
  const P = [], N = [], UV = [], I = [], useMat = [], mats = new Map(); let given = true, hasUV = true;
  nodes.forEach((nd, ni) => {
    if (nd.mesh === undefined || !world[ni]) return; let M = world[ni], skin = null;
    if (nd.skin !== undefined) { const s = J.skins[nd.skin], inv = s.inverseBindMatrices !== undefined ? read(s.inverseBindMatrices) : null; skin = s.joints.map((j, k) => mat.mul(world[j], inv ? inv.slice(k * 16, k * 16 + 16) : mat.id())) }
    for (const pr of J.meshes[nd.mesh].primitives) {
      if ((pr.mode ?? 4) !== 4 || pr.attributes.POSITION === undefined) continue;
      const p = read(pr.attributes.POSITION), n = pr.attributes.NORMAL !== undefined ? read(pr.attributes.NORMAL) : null, uv = pr.attributes.TEXCOORD_0 !== undefined ? read(pr.attributes.TEXCOORD_0) : null, jo = skin && pr.attributes.JOINTS_0 !== undefined ? read(pr.attributes.JOINTS_0) : null, we = jo ? read(pr.attributes.WEIGHTS_0) : null, idx = pr.indices !== undefined ? read(pr.indices) : Float64Array.from({length: p.length / 3}, (_, i) => i), b = P.length / 3, mi = pr.material ?? -1;
      if (!n) given = false; if (!uv) hasUV = false; if (!mats.has(mi)) mats.set(mi, mats.size);
      for (let k = 0; k < p.length / 3; k++) { let q = [0, 0, 0], v = n ? [n[k * 3], n[k * 3 + 1], n[k * 3 + 2]] : [0, 1, 0]; if (jo) { const v0 = v; v = [0, 0, 0]; for (let c = 0; c < 4; c++) { const w = we[k * 4 + c]; if (!w) continue; const S = skin[jo[k * 4 + c]], a = mat.p(S, p[k * 3], p[k * 3 + 1], p[k * 3 + 2]), d = mat.v(S, ...v0); for (let e = 0; e < 3; e++) { q[e] += a[e] * w; v[e] += d[e] * w } } } else { q = mat.p(M, p[k * 3], p[k * 3 + 1], p[k * 3 + 2]); v = mat.v(M, ...v) } const l = Math.hypot(...v) || 1; P.push(...q); N.push(v[0] / l, v[1] / l, v[2] / l); UV.push(uv ? uv[k * 2] : 0, uv ? uv[k * 2 + 1] : 0); useMat.push(mats.get(mi)) }
      for (const i of idx) I.push(b + i);
    }
  });
  const tri0 = I.length / 3; if (!tri0) return bad('模型里没有找到能显示的面', '重新导出一次 GLB，确认导出的是网格（mesh）');
  if (J.animations?.length || J.skins?.length) notes.push('模型带骨骼或动画，只取了静止的样子');
  // 颜色图：只有一种材质就原样用，多种材质拼成一张
  const list = [...mats.keys()], n = Math.ceil(Math.sqrt(list.length)), cell = list.length === 1 ? 2048 : Math.floor(2048 / n), [sheet, x] = canvas(cell * n, cell * Math.ceil(list.length / n)); let plain = 0, emissive = false;
  for (let k = 0; k < list.length; k++) {
    const m = J.materials?.[list[k]] || {}, pbr = m.pbrMetallicRoughness || {}, f = pbr.baseColorFactor || [1, 1, 1, 1], t = pbr.baseColorTexture ?? m.extensions?.KHR_materials_pbrSpecularGlossiness?.diffuseTexture, X = k % n * cell, Y = Math.floor(k / n) * cell; if (m.emissiveTexture) emissive = true;
    const tone = v => Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055));
    if (t) { const tx = J.textures[t.index], im = J.images[tx.extensions?.EXT_texture_webp?.source ?? tx.source], bv = J.bufferViews[im.bufferView]; if (!bv) return bad('颜色图不在 glb 文件里', '导出时勾选把贴图打包进 GLB（embed textures）'); const bmp = await createImageBitmap(new Blob([new Uint8Array(bin, bv.byteOffset || 0, bv.byteLength)], {type: im.mimeType})), [c, y] = canvas(bmp.width, bmp.height); y.drawImage(bmp, 0, 0); x.drawImage(scaleCanvas(c, cell, cell), X, Y); if (f[0] < .99 || f[1] < .99 || f[2] < .99) { x.globalCompositeOperation = 'multiply'; x.fillStyle = `rgb(${f.slice(0, 3).map(tone)})`; x.fillRect(X, Y, cell, cell); x.globalCompositeOperation = 'source-over' } }
    else { plain++; x.fillStyle = `rgb(${f.slice(0, 3).map(tone)})`; x.fillRect(X, Y, cell, cell) }
  }
  if (plain === list.length) notes.push('模型没有贴图，只有纯色，近看会比较素。能的话在生成工具里勾选带贴图（texture）再导一次');
  if (!hasUV && plain < list.length) return bad('模型有贴图，但没有贴图坐标', '重新导出，勾选 UV');
  let mx = 0, mn = 0; for (const v of UV) { mx = Math.max(mx, v); mn = Math.min(mn, v) }
  if (list.length > 1) for (let i = 0; i < useMat.length; i++) { const k = useMat[i], f = v => v > 1 || v < 0 ? v - Math.floor(v) : v; UV[i * 2] = (k % n + .004 + f(UV[i * 2]) * .992) / n; UV[i * 2 + 1] = (Math.floor(k / n) + .004 + f(UV[i * 2 + 1]) * .992) / Math.ceil(list.length / n) }
  else if (mx > 1.001 || mn < -.001) for (let i = 0; i < UV.length; i++) UV[i] = UV[i] > 1 || UV[i] < 0 ? UV[i] - Math.floor(UV[i]) : UV[i];
  // 摆正：脚底落在 0，占地中心在原点
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { const c = i % 3; lo[c] = Math.min(lo[c], P[i]); hi[c] = Math.max(hi[c], P[i]) } const dim = hi.map((v, i) => v - lo[i]), big = Math.max(...dim), mid = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  if (dim[1] < big * .02) notes.push('模型几乎是平的，可能躺倒了');
  const pos = new Float32Array(P.length); for (let i = 0; i < P.length; i++) pos[i] = (P[i] - mid[i % 3]) / big;
  let idx = Uint32Array.from(I); if (tri0 > limit) { await MeshoptSimplifier.ready; const attr = new Float32Array(UV.length / 2 * 5); for (let i = 0; i < UV.length / 2; i++) attr.set([N[i * 3], N[i * 3 + 1], N[i * 3 + 2], UV[i * 2], UV[i * 2 + 1]], i * 5); let [s] = MeshoptSimplifier.simplifyWithAttributes(idx, pos, 3, attr, 5, [.35, .35, .35, 1.2, 1.2], null, limit * 3, .04, []); if (s.length > limit * 3 * 1.3) [s] = MeshoptSimplifier.simplifySloppy(idx, pos, 3, limit * 3, .05); idx = s; notes.push(`原来有 ${Math.round(tri0 / 1e4 * 10) / 10} 万个三角面，网页会卡，已减到 ${Math.round(idx.length / 3 / 1e4 * 10) / 10} 万`) }
  const map = new Int32Array(pos.length / 3).fill(-1), keep = []; for (let i = 0; i < idx.length; i++) { if (map[idx[i]] < 0) { map[idx[i]] = keep.length; keep.push(idx[i]) } idx[i] = map[idx[i]] }
  const V = keep.length, S = dim.map(d => d / big), nrm = new Float32Array(V * 3); if (given) keep.forEach((k, i) => nrm.set([N[k * 3], N[k * 3 + 1], N[k * 3 + 2]], i * 3)); else { for (let t = 0; t < idx.length; t += 3) { const [a, b, c] = [0, 1, 2].map(j => [0, 1, 2].map(e => pos[keep[idx[t + j]] * 3 + e])), u = b.map((v, e) => v - a[e]), w = c.map((v, e) => v - a[e]), q = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (let j = 0; j < 3; j++) for (let e = 0; e < 3; e++) nrm[idx[t + j] * 3 + e] += q[e] } for (let i = 0; i < V; i++) { const l = Math.hypot(nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]) || 1; for (let e = 0; e < 3; e++) nrm[i * 3 + e] /= l } }
  const aN = V * 6, aU = aN + V * 3 + (V * 3) % 2, aI = Math.ceil((aU + V * 4) / 4) * 4, bytes = new ArrayBuffer(aI + idx.length * 4), q = new Int16Array(bytes, 0, V * 3), nn = new Int8Array(bytes, aN, V * 3), uu = new Uint16Array(bytes, aU, V * 2); new Uint32Array(bytes, aI).set(idx);
  keep.forEach((k, i) => { for (let e = 0; e < 3; e++) { q[i * 3 + e] = Math.round(pos[k * 3 + e] * 32767); nn[i * 3 + e] = Math.round(nrm[i * 3 + e] * 127) } uu[i * 2] = Math.round(Math.min(1, Math.max(0, UV[k * 2])) * 65535); uu[i * 2 + 1] = Math.round(Math.min(1, Math.max(0, UV[k * 2 + 1])) * 65535) });
  const tex = fromCanvas(sheet); await put(name + '.webp', await encode(tex, .9)); await put(name + '.bin', bytes);
  return {ok: true, notes, facts: {triangles: idx.length / 3, from: tri0, materials: list.length}, meta: {vertices: V, indices: idx.length, size: S.map(v => +v.toFixed(4)), scale: [1, 1, 1], offset: [0, 0, 0], at: {normal: aN, uv: aU, index: aI}, avg: average(tex), triangles: idx.length / 3}};
}
