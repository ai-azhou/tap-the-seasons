// 所有能调的参数只在这一处说明。配置校验、`node kit.mjs options`、AGENTS.md 里的表都从这里生成。
// path 里的 * 代表「每一季」或「每个零件」。
const n = (path, def, min, max, say, does, view, unit = '') => ({path, type: 'number', def, min, max, say, does, view, unit});
const c = (path, say, does, view) => ({path, type: 'color', def: 'auto', say, does, view});
const e = (path, def, values, say, does, view) => ({path, type: 'enum', def, values, say, does, view});
const b = (path, def, say, does, view) => ({path, type: 'bool', def, say, does, view});

export const LOOKS = ['starry', 'dawn', 'noon', 'dusk', 'ink', 'festival', 'glow'];
export const ARTS = ['plum'];
export const DRIFTS = ['petal', 'leaf', 'firefly', 'snow', 'none'];
export const LIKES = ['spring', 'summer', 'autumn', 'winter'];

export const GROUPS = [
  ['整套换样子', [
    e('look.preset', 'starry', LOOKS, '换个氛围 / 换成白天 / 黄昏 / 水墨', '一个词换掉天色、光、水、光带、飘落物', 'look'),
    e('look.art', 'auto', ['auto', ...ARTS], '换成红梅 / 换棵树但不想花钱生图', '花叶和地面换成一套现成的图；plum 是红梅', 'tree'),
  ]],
  ['季节', [
    {path: 'seasons.*.name', type: 'text', def: '', say: '季节改叫清晨、正午', does: '只是名字，命令里可以用它指这一季', view: 'seasons'},
    e('seasons.*.like', 'spring', LIKES, '这一季要开花 / 绿叶 / 红叶 / 下雪', '这一季树上长什么、地上是草是雪', 'seasons'),
    {...e('seasons.*.look', 'auto', ['auto', ...LOOKS], '第三季换成黄昏的光', '只给这一季单独换一套光和天色', 'seasons')},
    c('seasons.*.sky', '天再蓝一点', '这一季的天色', 'seasons'),
    c('seasons.*.water', '水再绿一点', '这一季的水面和池水颜色', 'water'),
    c('seasons.*.ground', '草地换成紫色', '这一季的地面和矮草颜色', 'ground'),
    c('seasons.*.leaf', '花换成蓝色 / 叶子换成金色', '这一季的花或叶颜色，落下来的也跟着变', 'tree'),
    c('seasons.*.lamp', '灯换成青色', '这一季的灯色', 'lamps'),
    c('seasons.*.flow', '光带换成蓝色', '这一季绕着底座的光带颜色', 'water'),
    {...e('seasons.*.drift', 'auto', ['auto', ...DRIFTS], '夏天别飘萤火虫', '这一季空中飘什么', 'drift')},
    n('seasons.*.snow', 'auto', 0, 1, '冬天雪少一点 / 不要雪', '这一季积多少雪，0 没有，1 铺满', 'ground'),
  ]],
  ['时间', [
    n('time.change', 4, 1.5, 12, '换季慢一点', '换一季从树根长到枝头要几秒', 'change', '秒'),
    n('time.stay', 2.4, .5, 12, '每一季多停一会儿', '自动演示时每季停几秒', 'timeline', '秒'),
    n('time.turn', 12, 5, 60, '转一圈慢一点', '自动演示里转一整圈几秒', 'timeline', '秒'),
    {path: 'time.start', type: 'season', def: '1', say: '从秋天开始', does: '打开网页先看到哪一季，写名字或第几个', view: 'seasons'},
  ]],
  ['光影', [
    n('light.lamp', 1, 0, 2.2, '灯太亮 / 把灯关暗', '所有灯的亮度，0 是全灭', 'lamps'),
    n('light.warmth', 0, -1, 1, '灯太黄 / 再暖一点', '灯的冷暖，-1 冷白，1 橙红', 'lamps'),
    n('light.glow', 1, 0, 3, '灯的光晕大一点', '灯周围那圈光晕的强弱', 'lamps'),
    n('light.ambient', 1, .35, 2.4, '夜太黑 / 再暗一点', '没有灯照到的地方有多亮', 'look'),
    n('light.moonlight', 1, 0, 2.6, '月光强一点', '月亮（白天是太阳）照在东西上的强弱', 'look'),
    n('light.shadow', 1, 0, 1.25, '影子淡一点', '影子深浅，0 没有影子', 'ground'),
    n('light.shadowSoft', 1, .3, 5, '影子软一点', '影子边缘的软硬', 'ground'),
    n('light.translucency', 1, 0, 2, '花瓣透光强一点', '灯从花叶后面透过来的强弱', 'tree'),
    n('light.reflection', 1, 0, 2.5, '倒影清楚一点 / 不要倒影', '水里倒影的强弱', 'water'),
  ]],
  ['天空', [
    n('sky.moon', 1, 0, 4, '月亮大一点 / 不要月亮', '月亮（白天是太阳）的大小，0 没有', 'sky'),
    n('sky.moonX', 'auto', .03, .97, '月亮放右边', '月亮的左右位置，0 左 1 右', 'sky'),
    n('sky.moonY', 'auto', .55, .97, '月亮低一点', '月亮的高低，1 在最上面', 'sky'),
    n('sky.stars', 1, 0, 4, '星星多一点 / 不要星星', '星星的亮度和多少', 'sky'),
    n('sky.haze', 1, 0, 2.5, '雾气重一点', '天上那层云雾的浓淡', 'sky'),
  ]],
  ['水和光带', [
    n('water.flow', 1, 0, 2.5, '不要光带 / 光带亮一点', '绕着底座流的光带有多亮，0 没有', 'water'),
    n('water.flowWidth', 1, .4, 2.6, '光带宽一点', '光带铺开多宽', 'water'),
    n('water.flowSpeed', 1, -3, 4, '水流快一点 / 反着流', '流动快慢，负数反着流，0 停住', 'water'),
    n('water.dust', 1, 0, 1.8, '金沙多一点', '光带里细沙的多少', 'water'),
    n('water.ripple', 1, 1, 24, '水面晃得厉害一点', '水面波纹把倒影揉碎多少', 'water'),
    n('water.bob', 1, 0, 4, '船晃得大一点 / 别晃', '底座在水上起伏的幅度', 'motion'),
  ]],
  ['飘落物', [
    n('drift.amount', 1, 0, 3, '花瓣多一点 / 不要飘东西', '空中飘的东西有多少', 'drift'),
    n('drift.speed', 1, .15, 3, '飘慢一点', '飘落快慢', 'drift'),
    n('drift.wind', 1, -4, 4, '往左飘', '风往哪边吹，负数往左，0 直着落', 'drift'),
    n('drift.size', 1, .4, 2.6, '花瓣大一点', '飘的东西多大', 'drift'),
  ]],
  ['材质颜色', [
    c('colors.wood', '木头换成红漆', '楼、桥、桌子的木头', 'house'),
    c('colors.roof', '瓦换成青绿色', '屋顶的瓦', 'house'),
    c('colors.deck', '地板换浅一点', '甲板和桥面的木板', 'ground'),
    c('colors.hull', '船身换成白色', '船身外侧的木板', 'water'),
    c('colors.bark', '树干换白一点', '树干和枝条', 'tree'),
    c('colors.stone', '石头换成黑的', '石板、石头、岸边的山石', 'ground'),
    c('colors.rail', '栏杆换成金色', '雕花栏杆', 'ground'),
  ]],
  ['镜头', [
    n('camera.yaw', 0, -180, 180, '从另一边看', '开场角度往右转多少', 'view', '度'),
    n('camera.tilt', 0, -14, 34, '再俯视一点', '开场机位抬高多少', 'view', '度'),
    n('camera.zoom', 1, .55, 2.4, '拉近一点', '开场远近，越大越近', 'view'),
    n('camera.turnRange', 360, 0, 360, '别让人转到背面', '手能拖着转多大范围', 'view', '度'),
    n('camera.autoTurn', 0, -30, 30, '自己慢慢转', '没人碰的时候每秒自己转几度，0 不转', 'turn', '度/秒'),
  ]],
  ['声音', [
    b('sound.on', true, '不要声音', '整页静音', 'sound'),
    n('sound.volume', 1, 0, 2, '声音小一点', '总音量', 'sound'),
    b('sound.music', true, '不要背景音乐', '底下那层慢悠悠的音乐', 'sound'),
    n('sound.musicVolume', 1, 0, 2.5, '音乐轻一点', '背景音乐的音量', 'sound'),
    n('sound.key', 0, -12, 12, '音调低一点', '整体升降几个半音', 'sound', '半音'),
    e('sound.mode', 'gong', ['gong', 'shang', 'jue', 'zhi', 'yu'], '调子忧伤一点', '五声音阶的调式：gong 明亮、shang 清冷、jue 幽、zhi 开阔、yu 忧伤', 'sound'),
  ]],
  ['画面质感', [
    n('finish.exposure', 1, .55, 1.7, '整体亮一点', '整张画面的明暗', 'look'),
    n('finish.contrast', 1, .7, 1.45, '对比强一点', '明暗反差', 'look'),
    n('finish.saturation', 1, 0, 1.7, '颜色淡一点 / 变黑白', '颜色浓淡，0 是黑白', 'look'),
    n('finish.grain', 1, 0, 6, '加点胶片颗粒', '颗粒的多少', 'finish'),
    n('finish.vignette', 1, 0, 2.6, '四角别那么暗', '四角压暗多少', 'finish'),
    n('finish.depthBlur', 1, 1, 5, '背景虚一点', '离得远的地方虚掉多少，大于 1 像微距照片', 'finish'),
    e('finish.quality', 'high', ['high', 'medium', 'low'], '手机上卡', '画质档位，卡的话换 medium 或 low', 'speed'),
  ]],
  ['底座', [
    e('base.shape', 'boat', ['boat', 'island', 'yard'], '换成小岛 / 院子', '船、圆岛、方院子；换完要重新摆零件，用 use 命令拿现成示例更省事', 'layout'),
    n('base.length', 'auto', 6, 20, '底座长一点', '左右多长', 'layout'),
    n('base.width', 'auto', 4, 14, '底座宽一点', '前后多宽', 'layout'),
    e('base.rail', 'all', ['all', 'back', 'none'], '不要栏杆', '四周的栏杆：全围、只围后面、不要', 'layout'),
    n('base.hill', 1, 0, 2.2, '岛再鼓一点', '圆岛中间隆起多高（只对 island 有用）', 'layout'),
    e('base.ground', 'paving', ['paving', 'moss'], '院子不要石板', '院子地面：石板或苔地（只对 yard 有用）', 'ground'),
    b('base.steps', true, '不要台阶', '院子前面下水的台阶（只对 yard 有用）', 'layout'),
  ]],
  ['导出视频', [
    e('video.shape', 'portrait', ['portrait', 'landscape', 'square'], '要横屏的', '竖屏、横屏、方形', 'timeline'),
    n('video.height', 1920, 480, 2560, '视频再清楚一点', '长边多少像素', 'timeline', '像素'),
    n('video.fps', 30, 24, 60, '再流畅一点', '每秒几张画面', 'timeline'),
    n('video.mbps', 16, 2, 60, '文件小一点', '每秒多少兆比特，按 1080×1920 算；越大越清楚、文件越大', 'timeline', 'Mbps'),
    n('video.laps', 1, 1, 4, '多放几遍', '整套演示重复几遍，首尾接得上', 'timeline', '遍'),
  ]],
];

// 每个零件都能写的几项。哪种零件能用哪些动作，见 PARTS
export const PART_OPTIONS = [
  {path: 'parts.*.at', type: 'pair', def: '必填', say: '猫挪到桥边', does: '放在哪：[左右, 前后]，右和近处是正数', view: 'layout'},
  n('parts.*.yaw', 0, -360, 360, '楼转个方向', '转向，0 朝着自己，正数往右转', 'layout', '度'),
  n('parts.*.size', 1, .3, 2.5, '楼小一点 / 猫大一点', '放大缩小', 'layout', '倍'),
  n('parts.*.height', 1, .2, 5, '猫高一点', '自己的东西有多高（figure 和 glb 用）；小楼约 3.9，兔子约 1', 'layout'),
  n('parts.*.lift', 0, 0, 4, '让它浮起来', '离地多高', 'layout'),
  c('parts.*.color', '茶壶换成白的', '给这一件染个色', 'parts'),
  {path: 'parts.*.click', type: 'verb', def: '看零件', say: '点猫要蹦一下', does: '点它有什么反应，能用的词见零件表', view: 'parts'},
  {path: 'parts.*.sound', type: 'sound', def: '看零件', say: '点它响一声铃', does: '点它发什么声音，能用的词见下面', view: 'sound'},
  n('parts.*.amount', 1, .2, 2.5, '蹦高一点 / 晃轻一点', '动作幅度', 'parts'),
  n('parts.*.tempo', 1, .3, 3, '动作慢一点', '动作快慢', 'parts'),
  {path: 'parts.*.idle', type: 'enum', values: ['none', 'breathe', 'steam'], def: 'none', say: '没点的时候也会呼吸', does: '平时自己有没有小动作', view: 'motion'},
];
export const TREE_OPTIONS = [
  e('parts.<树>.form', 'leaning', ['leaning', 'round', 'weeping'], '树换成圆的 / 垂下来的', '树形：斜着盘出去、圆冠、垂枝', 'tree'),
  n('parts.<树>.density', 1, .25, 1.6, '花密一点 / 疏一点', '花叶的疏密', 'tree'),
  n('parts.<树>.bloomSize', 1, .5, 1.9, '花朵大一点', '花朵大小', 'tree'),
  n('parts.<树>.leafSize', 1, .5, 1.7, '叶子小一点', '枝叶大小', 'tree'),
  e('parts.<树>.petals', 'cup', ['cup', 'flat', 'layered', 'slender', 'none'], '换成樱花那样的五瓣', '立体花瓣的形状：玉兰那样合拢、樱梅那样平开五瓣、牡丹那样层层叠、菊那样细长、不要立体花只用照片', 'tree'),
];

export const VERBS = {
  season: '换季', shake: '摇晃', hop: '蹦一下', steam: '冒热气', swing: '荡起来', sway: '慢慢摇', ripple: '起涟漪，荷花开合', blink: '灯灭了再亮', chain: '挨个亮', flare: '一下子变亮', spin: '转一圈', nod: '前后点头', ring: '摇响', none: '没反应'
};
export const SOUNDS = {
  bell: '铜铃', porcelain: '瓷器', water: '水滴', wood: '敲木头', stone: '石头', pluck: '拨弦', scale: '五声音阶跑一遍', windows: '低音阶', sway: '两个音来回', hop: '往上滑一下', chirp: '鸟叫', wind: '风声', season: '换季那串音', 'note-1': '五声音阶第 1 个音，依此类推到 note-10', none: '没声音'
};
for (let i = 2; i <= 10; i++) SOUNDS['note-' + i] = '';
const whole = ['hop', 'shake', 'sway', 'spin', 'nod', 'steam', 'none', 'season'];
// 零件表。need 必填，own 是这种零件自己的字段
export const PARTS = {
  tree: {say: '树', need: ['at'], own: ['form', 'density', 'bloomSize', 'leafSize', 'petals', 'lanterns', 'flip'], click: 'season', sound: 'season', verbs: ['season', 'sway', 'shake', 'none'], foot: 'r 约 0.6，树冠宽约 12 × size（leaning）或 6 × size'},
  house: {say: '两层小木楼', need: ['at'], own: ['floors', 'walls', 'eaveLamps'], click: 'blink', sound: 'windows', verbs: ['blink', 'shake', 'hop', 'none', 'season'], foot: '3 × 4.2'},
  pond: {say: '荷花池', need: ['at'], own: ['lotus'], click: 'ripple', sound: 'water', verbs: ['ripple', 'none', 'season'], foot: '2.6 × 4.3'},
  bridge: {say: '小拱桥，架在池子上', need: ['at'], own: [], click: 'none', sound: 'wood', verbs: ['none', 'shake', 'hop', 'season'], foot: '2.8 × 0.9'},
  tea: {say: '茶桌和两个蒲团', need: ['at'], own: [], click: 'steam', sound: 'porcelain', verbs: ['steam', 'shake', 'hop', 'none', 'season'], foot: '1.2 × 2'},
  rabbit: {say: '自带的白兔', need: ['at'], own: [], click: 'hop', sound: 'hop', verbs: ['hop', 'spin', 'shake', 'none', 'season'], foot: 'r 0.35'},
  swing: {say: '秋千。不写 at 就挂在 leaning 树的横枝上，写了就自带木架', need: [], own: [], click: 'swing', sound: 'sway', verbs: ['swing', 'spin', 'none', 'season'], foot: 'r 0.7'},
  bell: {say: '铜铃。船上不写 at 就挂船头，写了就自带木架', need: [], own: [], click: 'ring', sound: 'bell', verbs: ['ring', 'none', 'season'], foot: 'r 0.2'},
  lanterns: {say: '灯笼串，从一头拉到另一头', need: [], own: ['from', 'to', 'count', 'sag', 'bow'], click: 'chain', sound: 'scale', verbs: ['chain', 'none', 'season'], foot: ''},
  lamps: {say: '落地小灯，spots 里一盏一项：[左右, 前后, 高]', need: ['spots'], own: ['spots'], click: 'none', sound: 'note-5', verbs: ['none', 'flare', 'blink', 'season'], foot: 'r 0.15'},
  steps: {say: '踏石，写 path 按路线自动铺，或写 spots 一块块放', need: [], own: ['path', 'spots', 'gap'], click: 'none', sound: 'none', verbs: ['none'], foot: ''},
  bushes: {say: '花草石丛，spots 里一丛一项：[左右, 前后, 大小, "flower"]，最后一项可不写', need: ['spots'], own: ['spots', 'rocks'], click: 'none', sound: 'none', verbs: ['none'], foot: ''},
  bamboo: {say: '竹丛，spots 里一丛一项：[左右, 前后, 长, 朝向]', need: ['spots'], own: ['spots'], click: 'none', sound: 'wind', verbs: ['none'], foot: ''},
  shrub: {say: '一棵小花树', need: ['at'], own: [], click: 'none', sound: 'none', verbs: ['none', 'sway', 'shake', 'season'], foot: 'r 0.5'},
  ferns: {say: '蕨草，spots 里一丛一项：[左右, 前后]', need: ['spots'], own: ['spots'], click: 'none', sound: 'none', verbs: ['none'], foot: ''},
  rocks: {say: '石头，spots 里一块一项：[左右, 前后, 大小]', need: ['spots'], own: ['spots'], click: 'none', sound: 'none', verbs: ['none'], foot: ''},
  rail: {say: '一段栏杆，path 写经过的点', need: ['path'], own: ['path'], click: 'none', sound: 'none', verbs: ['none'], foot: ''},
  figure: {say: '你自己的东西（八个方向的转身图）', need: ['at', 'image'], own: ['image', 'reverse'], click: 'hop', sound: 'hop', verbs: whole, foot: '看图自动量'},
  glb: {say: '你自己的东西（.glb 模型）', need: ['at', 'model'], own: ['model', 'glow', 'glowAt'], click: 'hop', sound: 'wood', verbs: [...whole, 'flare', 'blink'], foot: '看模型自动量'},
};
// 零件自己的字段各是什么类型
export const OWN = {
  form: {type: 'enum', values: ['leaning', 'round', 'weeping'], say: '树形：斜着盘出去、圆冠、垂枝'}, density: {type: 'number', min: .25, max: 1.6, say: '花叶疏密，默认 1'}, bloomSize: {type: 'number', min: .5, max: 1.9, say: '花朵大小，默认 1'}, leafSize: {type: 'number', min: .5, max: 1.7, say: '枝叶大小，默认 1'},
  petals: {type: 'enum', values: ['cup', 'flat', 'layered', 'slender', 'none'], say: '立体花瓣的形状：合拢、平开五瓣、层层叠、细长、不要'}, lanterns: {type: 'bool', say: '树枝下单挂的两盏灯笼，默认 true'}, flip: {type: 'bool', say: '左右翻过来，树往另一边长'},
  floors: {type: 'number', min: 1, max: 2, whole: true, say: '几层楼，默认 2'}, walls: {type: 'enum', values: ['built', 'picture'], say: 'built 用自带的木楼，picture 用你画的墙面图。换过 wall_front 会自动用 picture'}, eaveLamps: {type: 'bool', say: '屋檐下的两盏灯笼，默认 true'}, lotus: {type: 'bool', say: '池子里的荷花荷叶，默认 true'},
  from: {type: 'anchor', say: '灯笼串的一头，默认 "tree"。写位置会自动立一根杆子'}, to: {type: 'anchor', say: '灯笼串的另一头，默认 "house"'}, count: {type: 'number', min: 1, max: 14, whole: true, say: '几盏灯笼，默认 8'}, sag: {type: 'number', min: 0, max: 2.5, say: '灯笼串中间垂下来多少，默认 0.5'}, bow: {type: 'number', min: -3, max: 3, say: '灯笼串往旁边弯多少，默认 0'},
  spots: {type: 'spots', say: '一项一个，写法看上面那张表'}, path: {type: 'path', say: '踏石的路线，或栏杆经过的点'}, gap: {type: 'number', min: .3, max: 1.5, say: '两块踏石之间多远，默认 0.5'}, rocks: {type: 'bool', say: '花丛底下要不要垫石头，默认 true'}, image: {type: 'name', say: '用哪张转身图，写 figure_ 后面的名字'}, reverse: {type: 'bool', say: '转起来方向反了就写 true'}, model: {type: 'name', say: '用哪个模型，写 glb_ 后面的名字'},
  glow: {type: 'number', min: 0, max: 2, say: '自己发光多亮，火把、灯这类用，默认 0'}, glowAt: {type: 'number', min: 0, max: 1.3, say: '光从多高的地方发出来，1 是顶上，默认 0.95'}, foot: {type: 'number', min: .1, max: 5, say: '占地半径，自动量得不准时手动写'}
};
export const ALL = GROUPS.flatMap(([, list]) => list).concat(PART_OPTIONS);
