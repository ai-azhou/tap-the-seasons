// 成套的样子。数值都是相对原版夜景的倍数或直接的颜色（0–1）。每套按四种季节各给一组。
const A = {sky: [.079, .117, .157], low: [0, 0, 0], glow: [.129, .125, .155], water: [.62, .654, .66], waterAdd: [.012, .009, .004], flow: [1, 1, 1], moon: [1, 1, 1], amb: [1, 1, 1], key: [1, 1, 1], lamp: [1, 1, 1], fill: [1, 1, 1], pool: [1, 1, 1], stars: 1, sun: 0, moonSize: 1, flowGain: 1, drift: null, mirror: 1, saturation: 1, contrast: 1, steady: true};
export const PRESETS = {
  starry: {name: '星河夜', say: '深蓝夜空、圆月、暖灯，金色光带绕着走（原版）', base: {}, summer: {sky: [.051, .149, .182]}, autumn: {sky: [.116, .101, .18]}, winter: {sky: [.083, .13, .182]}},
  dawn: {name: '清晨薄雾', say: '灰蓝亮天、淡粉晨光、灯快灭了，水面泛银', base: {sky: [.50, .575, .625], low: [.20, .115, .06], glow: [.13, .11, .10], water: [.80, .845, .86], waterAdd: [.01, .012, .015], flow: [.62, .74, .86], moon: [1.15, 1.1, 1.05], amb: [2.2, 2.05, 1.72], key: [1.75, 1.5, 1.22], lamp: [.42, .40, .38], fill: [1.16, 1.12, 1.08], pool: [2.0, 1.8, 1.9], stars: 0, moonSize: .9, flowGain: .6, mirror: 1.9, steady: false}, summer: {sky: [.47, .60, .60], low: [.14, .13, .04]}, autumn: {sky: [.56, .54, .55], low: [.25, .12, .03]}, winter: {sky: [.58, .63, .68], low: [.12, .10, .10]}},
  noon: {name: '晴天正午', say: '明亮的淡青天、太阳、清清楚楚的影子，灯不亮', base: {sky: [.50, .64, .70], low: [.17, .13, .07], glow: [.12, .11, .08], water: [.60, .755, .78], waterAdd: [.0, .02, .025], flow: [1.0, 1.1, 1.0], moon: [1.5, 1.4, 1.15], amb: [1.75, 1.55, 1.26], key: [3.5, 2.7, 1.7], lamp: [.12, .12, .12], fill: [1.3, 1.26, 1.18], pool: [2.6, 2.5, 2.2], stars: 0, sun: 1, moonSize: 1.5, flowGain: .42, mirror: 1.7, steady: false}, summer: {sky: [.42, .64, .68]}, autumn: {sky: [.56, .645, .68], low: [.24, .14, .03]}, winter: {sky: [.62, .70, .76], low: [.14, .13, .12]}},
  dusk: {name: '落日黄昏', say: '紫红天、低低的大太阳，橙光从后面斜着打过来', base: {sky: [.27, .185, .275], low: [.46, .235, .085], glow: [.20, .105, .05], water: [.66, .56, .63], waterAdd: [.02, .008, .012], flow: [1.2, .78, .62], moon: [1.35, .80, .44], amb: [1.75, 1.12, .98], key: [3.0, 1.42, .62], lamp: [.95, .9, .86], fill: [1.14, 1.0, .95], pool: [1.6, 1.2, 1.4], stars: .25, sun: 1, moonSize: 2.9, flowGain: .9, mirror: 1.55, steady: false}, summer: {sky: [.21, .20, .32]}, autumn: {sky: [.34, .18, .20]}, winter: {sky: [.30, .25, .35], low: [.34, .19, .12]}},
  ink: {name: '淡墨', say: '像宣纸上的水墨：灰白的天、颜色收到很淡，只剩花和灯有一点色', base: {sky: [.64, .63, .585], low: [.10, .095, .08], glow: [.06, .06, .055], water: [.86, .87, .86], waterAdd: [0, 0, 0], flow: [.5, .5, .47], moon: [1.05, 1.03, .98], amb: [1.55, 1.42, 1.14], key: [1.35, 1.16, .88], lamp: [.62, .58, .52], fill: [1.05, 1.02, .98], pool: [2.2, 1.6, 1.5], stars: 0, moonSize: 2.1, flowGain: .3, mirror: 1.4, saturation: .42, contrast: 1.1, steady: false}, summer: {sky: [.60, .625, .585]}, autumn: {sky: [.66, .625, .56]}, winter: {sky: [.71, .715, .70]}},
  festival: {name: '朱红灯会', say: '暗红的夜、满河红金灯火、橙色大月亮', base: {sky: [.098, .030, .043], low: [.10, .026, .010], glow: [.17, .052, .034], water: [.60, .5, .5], waterAdd: [.025, .006, .002], flow: [1.5, .78, .42], moon: [1.35, .82, .48], amb: [1.25, .72, .66], key: [1.1, .68, .6], lamp: [1.42, 1.16, .84], fill: [1.06, .92, .88], pool: [1.5, .7, .7], stars: .5, moonSize: 2.5, flowGain: 1.7, mirror: 1.5, steady: false}, summer: {sky: [.075, .036, .062]}, autumn: {sky: [.118, .038, .022]}, winter: {sky: [.092, .045, .072]}},
  glow: {name: '幽蓝萤光', say: '墨绿的深夜、青绿色的光带、冷白的灯，一年四季都有萤火', base: {sky: [.016, .075, .092], low: [.0, .075, .075], glow: [.02, .10, .12], water: [.5, .7, .72], waterAdd: [0, .018, .022], flow: [.22, 1.12, 1.35], moon: [.7, 1.05, 1.1], amb: [.62, 1.08, 1.08], key: [.6, 1.1, 1.12], lamp: [.42, 1.1, 1.75], fill: [.82, 1.02, 1.05], pool: [.6, 1.6, 2.0], stars: 1.5, moonSize: 1.3, flowGain: 1.9, mirror: 1.7, drift: 'firefly', steady: false}, summer: {sky: [.012, .088, .078]}, autumn: {sky: [.045, .05, .115]}, winter: {sky: [.03, .085, .13]}},
};
const DRIFT = {spring: 'petal', summer: 'firefly', autumn: 'leaf', winter: 'snow'};
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const times = (a, k) => a.map((v, i) => v * (Array.isArray(k) ? k[i] : k));
const lum = a => a[0] * .3 + a[1] * .59 + a[2] * .11;
const set = v => v && v !== 'auto';

// 把配置算成引擎直接能用的数：预设 × 单项调整
export function resolve(config) {
  const C = structuredClone(config), L = C.light, P0 = {...A, ...PRESETS[C.look.preset].base};
  const w = L.warmth, hue = w < 0 ? [1 + .2 * w, 1 - .13 * w, 1 - .72 * w] : [1 + .08 * w, 1 - .24 * w, 1 - .47 * w];
  C.seasons = C.seasons.map((s, i) => {
    const P = PRESETS[set(s.look) ? s.look : C.look.preset], v = {...A, ...P.base, ...(P[s.like] || {})};
    const lampHue = set(s.lamp) ? (() => { const c = rgb(s.lamp), m = Math.max(...c, .05), q = c.map(x => Math.max(.03, x / m)); return [q[0] / 1, q[1] / .67, q[2] / .41] })() : [1, 1, 1];
    const sky = set(s.sky) ? rgb(s.sky) : v.sky, bright = lum(sky) / Math.max(.02, lum(v.sky));
    const wash = set(s.water) ? (() => { const c = rgb(s.water), m = Math.max(.08, lum(c)); return times(c, 1 / m) })() : [1, 1, 1];
    return {name: s.name || ['春', '夏', '秋', '冬'][['spring', 'summer', 'autumn', 'winter'].indexOf(s.like)], like: s.like,
      snow: set(s.snow) || s.snow === 0 ? s.snow : s.like === 'winter' ? 1 : 0, drift: set(s.drift) ? s.drift : v.drift || DRIFT[s.like],
      skyV: sky, lowV: v.low, glowV: set(s.sky) ? times(v.glow, [0, 1, 2].map(k => .4 + .6 * sky[k] / Math.max(.02, lum(sky)))) : v.glow, waterV: times(v.water, wash.map(x => .35 + .65 * x)), waterAddV: times(v.waterAdd, 1).map((x, k) => x + (set(s.water) ? rgb(s.water)[k] * .06 : 0)),
      flowV: set(s.flow) ? (() => { const c = rgb(s.flow), m = Math.max(.1, ...c); return [c[0] / m / 1.0 * 1.05, c[1] / m / .74, c[2] / m / .5] })() : v.flow, moonV: v.moon,
      ambV: times(v.amb, L.ambient * (set(s.sky) ? Math.min(1.6, Math.max(.7, Math.sqrt(bright))) : 1)), keyV: times(v.key, L.moonlight), lampV: times(times(v.lamp, hue), lampHue).map(x => x * L.lamp), fillV: times(v.fill, .35 + .65 * L.ambient),
      poolV: times(v.pool, set(s.water) ? wash : [1, 1, 1]), leafV: set(s.leaf) ? rgb(s.leaf) : null, groundV: set(s.ground) ? rgb(s.ground) : null,
      starGain: v.stars * C.sky.stars, sun: v.sun, moonSize: v.moonSize * C.sky.moon, flowGain: v.flowGain, mirror: v.mirror * L.reflection, saturation: v.saturation, contrast: v.contrast, steady: v.steady};
  });
  const st = C.seasons;
  C.look = {haze: C.sky.haze, moonX: C.sky.moonX, moonY: C.sky.moonY, steadyLight: st.every(s => s.steady)};
  C.finish.saturation *= st.reduce((a, s) => a + s.saturation, 0) / st.length;
  C.finish.contrast *= st.reduce((a, s) => a + s.contrast, 0) / st.length;
  const start = String(C.time.start), k = st.findIndex(s => s.name === start);
  C.time.startIndex = k >= 0 ? k : Math.max(0, Math.min(st.length - 1, (parseInt(start) || 1) - 1));
  for (const key of Object.keys(C.colors)) if (!set(C.colors[key])) delete C.colors[key];
  for (const p of Object.values(C.parts)) if (!set(p.color)) delete p.color;
  return C;
}
