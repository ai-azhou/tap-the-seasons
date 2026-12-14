// 能换的图都在这里：每张图画什么、几格、提示词、收进来以后怎么摆正。
const LIGHT = 'Light it with even, soft, shadowless daylight so it can be re-lit later; neutral white balance, no coloured lamp light, no strong highlights.';
const REAL = 'Photographic macro realism of a finely crafted miniature: real fibre, real petals, real ceramics, tiny irregularities, wear and dust. Not a 3D render, not a video game asset, no plastic sheen.';
const clean = key => `Background: completely transparent PNG with a true alpha channel. If you cannot output transparency, use one perfectly flat pure ${key === 'magenta' ? 'magenta #FF00FF' : key === 'blue' ? 'blue #0000FF' : 'green #00FF00'} background instead, with no gradient. Never draw a checkerboard. Clean natural edges, no drop shadow, no ground, no frame, no text, no numbers, no grid lines.`;
const gridOf = (c, r) => `Arrange them in a strict ${c} by ${r} grid, one per cell, centred in the cell, all at the same scale, with generous empty space between them; nothing touches or overlaps.`;
const T = {place: 'a tiny Chinese garden', tree: 'an old magnolia tree', blossom: 'magnolia blossoms, cream to blush white with a rose flush at the base', autumn: 'amber, orange and rust-red lobed leaves', building: 'a small two-storey Chinese timber tea house', style: ''};

const grid = (c, r, say, key, anchor, text, more = {}) => ({kind: 'grid', grid: [c, r], size: 1280, ask: c === r ? '4096 × 4096' : '4096 × 3072', say, key, anchor, text, ...more});
const tile = (say, text, more = {}) => ({kind: 'tile', size: 1664, ask: '2048 × 2048', say, key: null, text, ...more});
const wall = (say, text, more = {}) => ({kind: 'wall', size: 1664, ask: '3072 × 2048（横图）', say, key: 'green', text, ...more});

export const SLOTS_INFO = {
  blossom: grid(4, 4, '单朵的花，16 朵', 'green', 'center', t => `Make a sprite sheet of 16 single blossoms from ${t.tree}: ${t.blossom}. All different individuals seen from many directions: facing us fully open, three-quarter left, three-quarter right, from the side, from slightly above, from slightly below, from behind with the sepals visible, half open, and cupped. The very first cell (top left) must be one fully open blossom facing us with one petal pointing straight up. Thin petal edges turn translucent, fine veins, small bruises, curls and folds, no two alike. ${gridOf(4, 4)}`, {from: 'spring', normal: 1}),
  twig_spring: grid(3, 3, '开着花的短枝，9 枝', 'blue', 'twig', t => `Make a sprite sheet of 9 short branch sprays cut from ${t.tree}: each a thin knotty twig carrying 4 to 8 ${t.blossom}, with buds at different stages and one or two fresh leaves. Every twig starts at the lower left corner of its cell and grows towards the upper right. All different. ${gridOf(3, 3)}`, {from: 'spring', ref: 'blossom'}),
  twig_summer: grid(3, 3, '绿叶短枝，9 枝', 'magenta', 'twig', t => `Make a sprite sheet of 9 short leafy twigs cut from ${t.tree} in summer: fresh green leaves with visible veins, slightly different greens, some tips curled. Every twig starts at the lower left corner of its cell and grows towards the upper right. All different. ${gridOf(3, 3)}`, {from: 'summer', ref: 'twig_spring'}),
  twig_autumn: grid(3, 3, '秋叶短枝，9 枝', 'green', 'twig', t => `Make a sprite sheet of 9 short twigs cut from ${t.tree} in autumn: ${t.autumn} with fine veins, dry curled edges, small spots. Every twig starts at the lower left corner of its cell and grows towards the upper right. All different. ${gridOf(3, 3)}`, {from: 'autumn', ref: 'twig_spring'}),
  twig_winter: grid(3, 3, '冬天的光枝，9 枝', 'green', 'twig', t => `Make a sprite sheet of 9 bare winter twigs cut from ${t.tree}: fine knotty branching, small closed buds, a soft uneven line of fresh snow resting on the upper side. Every twig starts at the lower left corner of its cell and grows towards the upper right. All different. ${gridOf(3, 3)}`, {from: 'winter', ref: 'twig_spring'}),
  fallen: grid(4, 4, '落下来的花瓣 8 片、秋叶 8 片', 'green', 'center', t => `Make a sprite sheet of 16 single fallen pieces, each lying flat and seen from above at slightly different angles. Rows one and two: 8 loose petals of ${t.blossom}, curled, some with brown edges. Rows three and four: 8 dry leaves, ${t.autumn}, curled, with veins. ${gridOf(4, 4)}`, {from: ''}),
  plants: grid(4, 4, '地上的花草，16 丛', 'magenta', 'ground', t => `Make a sprite sheet of 16 single small plants for ${t.place}, each standing upright and seen from the side: row one: fern clump, broad-leaved hosta, small dwarf pine, a bush in pale pink flower; row two: a bush in white flower, tall thin grass, a leafy bamboo shoot, ivy with trailing ends; row three: ferns on a mossy stone, a low fern, a dense evergreen shrub, a clump of reeds; row four: a bush in pink flower, a moss cushion, a fine-leaved fern, a small broad-leaved shrub. Natural and slightly irregular, roots hidden in a little soil. ${gridOf(4, 4)}`),
  stones: grid(4, 4, '踏石 8 块、卵石 8 块，正上方看', 'green', 'center', t => `Make a sprite sheet of 16 single stones for ${t.place}, seen exactly from straight above. Rows one and two: 8 flat round stepping stones with chips, moss at the edges and hairline cracks. Rows three and four: 8 rounded river pebbles in natural greys, browns and ochres. ${gridOf(4, 4)}`),
  lily: grid(3, 3, '荷叶、荷花，9 样', 'magenta', 'lily', t => `Make a sprite sheet of 9 single water plants. Row one: three lily pads seen from straight above, round with a slit, large, medium and small, waxy with veins. Row two: three open water lilies seen from above at an angle. Row three: one lily from the side, one half-open bud on a stalk, one dry brown pad with a seed head. ${gridOf(3, 3)}`),
  bark: tile('树皮', t => `Make a seamless, tileable material photograph of the bark of ${t.tree}, seen straight on and filling the square edge to edge: deep cracks, peeling plates, a little moss and lichen in the furrows. The grain runs vertically.`, {normal: 1}),
  deck: tile('木地板（甲板、桥面）', t => 'Make a seamless, tileable material photograph of a wooden deck, seen exactly from straight above and filling the square edge to edge: 12 long straight planks running horizontally, all the same width, dark thin seams, worn fasteners, visible grain, scuffs. Perfectly parallel, no perspective.', {rows: 1}),
  hull: tile('深色木板（船身、桌椅、房梁）', t => 'Make a seamless, tileable material photograph of dark wooden planking, seen exactly straight on and filling the square edge to edge: 6 long overlapping planks running horizontally, all the same width, caulked seams, small wooden pegs, varnish worn thin. Perfectly parallel, no perspective.', {rows: 1}),
  roof: tile('屋瓦', t => 'Make a seamless, tileable material photograph of old clay roof tiles, seen exactly straight on and filling the square edge to edge: 10 columns of half-round cover tiles with 8 overlapping courses each, slightly uneven hand-laid rows, chipped lips, faint lichen. Perfectly parallel, no perspective.', {rows: 1, cols: 1, normal: 1}),
  ground: tile('地面（苔、草、沙都行）', t => `Make a seamless, tileable material photograph of the ground of ${t.place}, seen exactly from straight above and filling the square edge to edge: uneven, natural, many slightly different tones, nothing repeats visibly, no single large object.`, {normal: 1}),
  snow: tile('雪面', t => 'Make a seamless, tileable material photograph of fresh snow seen exactly from straight above, filling the square edge to edge: soft wind-formed powder with tiny crystals, small dents. Even soft light, neutral white.'),
  wall_front: wall('楼的正面墙', t => `Draw the long FRONT side of ${t.building} as a flat architectural elevation: exactly straight on, no perspective, walls only, without the roof. Windows of pale paper that could glow from inside. Aged material with visible grain, joints, worn edges. No writing, no signs.`, {normal: 1}),
  wall_gable: wall('楼的侧面墙', t => `Draw the short SIDE wall of ${t.building} as a flat architectural elevation: exactly straight on, no perspective, walls only up to the roof line, without the roof. At least one window of pale paper that could glow from inside. No writing, no symbols.`, {normal: 1, ref: 'wall_front'}),
  wall_back: wall('楼的背面墙', t => `Draw the plain BACK wall of ${t.building} as a flat architectural elevation: exactly straight on, no perspective, walls only, without the roof. One closed door, two windows of pale paper. No writing.`, {normal: 1, ref: 'wall_front'}),
};
export const FIGURE = {kind: 'figure', say: '你自己的东西，八个方向的转身图', key: 'green', ask: '4096 × 2304（横图）', grid: [4, 2],
  text: (t, what) => `Make a turnaround sheet of exactly the same ${what || 'subject as in the reference image'}, 8 views in a strict grid of 4 columns and 2 rows. It turns by 45 degrees from cell to cell and keeps turning the same way. Top row, left to right: 1 front view facing us; 2 turned 45 degrees, its face points to the lower left of the picture; 3 full side view, its face points to the LEFT edge of the picture; 4 back three-quarter view, its face points away from us to the left. Bottom row, left to right: 5 back view facing away from us; 6 back three-quarter view, its face points away from us to the right; 7 full side view, its face points to the RIGHT edge of the picture; 8 turned 45 degrees, its face points to the lower right. Same size, same pose, same ground line in every cell, camera slightly above its eye level and never moving, nothing cropped, generous empty space between the cells.`};
export const REDRAW = `Do a pixel-aligned MATERIAL RETOUCH of image 1 only. This is a texture projection plate. Preserve image 1's square crop, every edge, silhouette, camera angle, object position, size, framing and the plain dark navy background EXACTLY. Do not zoom, do not recompose, do not add or remove anything. Only make the surfaces look like photographed real materials: old wood with fine grain, worn joints and soft edges, individually chipped tiles, real paper, real ceramics with restrained glaze, real fur. Keep the same light: soft local pools of lamp light in a blue night, small contact shadows. Matte surfaces, natural wear, sharp focus throughout. No lettering, no signs, no logos.`;

export const DEFAULTS = T;
// 常见的树春天和秋天什么样。petals 是那层立体花瓣的形状，没有显眼的花就不要
const TREES = [
  [/ginkgo|银杏/i, 'small clusters of fresh light-green fan-shaped young leaves', 'golden-yellow fan-shaped leaves', 'none'],
  [/cherry|sakura|樱/i, 'pale pink cherry blossoms with five notched petals', 'orange and red oval leaves with finely toothed edges', 'flat'],
  [/plum|梅/i, 'small deep crimson plum blossoms with five round petals and long yellow stamens', 'small oval leaves turning golden yellow with brown edges', 'flat'],
  [/peach|桃/i, 'deep pink peach blossoms with five rounded petals', 'narrow pointed leaves in yellow-green and amber', 'flat'],
  [/pear|梨/i, 'pure white pear blossoms with five round petals and dark red stamens', 'glossy oval leaves in orange and deep red', 'flat'],
  [/maple|枫|槭/i, 'fresh light-green young maple leaves with tiny dark-red flowers', 'scarlet and orange maple leaves with five to seven pointed lobes', 'none'],
  [/willow|柳/i, 'soft yellow-green willow catkins with narrow young leaves', 'long narrow pale-yellow leaves', 'none'],
  [/osmanthus|桂/i, 'dense clusters of tiny golden-orange osmanthus flowers with four petals', 'glossy dark-green oval leaves with bronze edges', 'none'],
];
const whose = s => TREES.find(([re]) => re.test(s));
export const likeTree = s => { const t = whose(s); return t ? {blossom: t[1], autumn: t[2], petals: t[3]} : null };
// 树改过了，要打印的这几张里又用得到花或秋叶，却没写、或者写的还是别的树的：返回还缺哪几项
export function unsaid(P = {}, list, config) {
  if (!P?.tree || P.tree === T.tree) return []; const text = list.map(f => promptFor(f, config)?.text || '').join('\n'), own = whose(P.tree);
  const lack = [['blossom', 1], ['autumn', 2]].filter(([k, i]) => { if (!P[k]) return true; const t = TREES.find(t => t[i] === P[k]); return t && t !== own }).map(([k]) => k);
  return lack.some(k => text.includes(P[k] || T[k])) ? lack : [];
}
export function promptFor(name, config) {
  const t = {...T, ...Object.fromEntries(Object.entries(config.prompts || {}).filter(([, v]) => v))};
  if (name.startsWith('figure_')) return {info: FIGURE, text: [FIGURE.text(t), REAL, t.style, LIGHT, clean(FIGURE.key)].filter(Boolean).join('\n')};
  const s = SLOTS_INFO[name]; if (!s) return null;
  return {info: s, text: [s.text(t), REAL, t.style, LIGHT, s.key ? clean(s.key) : 'No text, no border, no vignette, no shadow falling across it.'].filter(Boolean).join('\n')};
}
// 用户随手起的文件名，尽量认出来
const ALIAS = {flower: 'blossom', flowers: 'blossom', blossoms: 'blossom', bloom: 'blossom', spring: 'twig_spring', summer: 'twig_summer', autumn: 'twig_autumn', fall: 'twig_autumn', winter: 'twig_winter', leaves: 'fallen', petals: 'fallen', moss: 'ground', grass: 'ground', floor: 'deck', planks: 'deck', wood: 'hull', tiles: 'roof', rooftile: 'roof', front: 'wall_front', gable: 'wall_gable', side: 'wall_gable', back: 'wall_back', plant: 'plants', stone: 'stones', lotus: 'lily', 花: 'blossom', 春: 'twig_spring', 夏: 'twig_summer', 秋: 'twig_autumn', 冬: 'twig_winter', 树皮: 'bark', 地面: 'ground', 瓦: 'roof', 屋瓦: 'roof', 甲板: 'deck', 地板: 'deck', 木板: 'hull', 雪: 'snow', 石头: 'stones', 花草: 'plants', 荷花: 'lily', 落叶: 'fallen', 正面: 'wall_front', 侧面: 'wall_gable', 背面: 'wall_back'};
export function slotOf(file) {
  const b = file.replace(/\.[^.]+$/, '').normalize('NFC').trim().toLowerCase().replace(/[\s-]+/g, '_').replace(/_?\(?\d+\)?$/, m => /^(figure|glb|plate)_/.test(file.toLowerCase()) ? m : '');
  if (/^(figure|glb)_./.test(b)) return b.replace(/[^\w一-鿿]/g, '_');
  if (/^plate_(front|side|stern|rear|top|bow)$/.test(b)) return b;
  if (SLOTS_INFO[b]) return b; if (ALIAS[b]) return ALIAS[b];
  const hit = new Set(Object.keys(SLOTS_INFO).filter(k => b.includes(k))); if (!hit.size) for (const w of b.split('_')) if (ALIAS[w]) hit.add(ALIAS[w]); return hit.size === 1 ? [...hit][0] : null;
}
