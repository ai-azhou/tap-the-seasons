// 全部命令。每条都先说要做什么；成了打印「通过」，没成写清哪里不对、下一步怎么做，并以非 0 退出。
import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {at, ROOT, readJSON, withWalls, pickAssets, artSay, platesFor, plateSig, payload, html, SLOTS} from './page.mjs';
import {Stage, CACHE, rel} from './stage.mjs';
import {findChrome} from './tools/chrome.mjs';
import {Stop, log, todo, note, item, pass, warn, stop, printProblems, table} from './say.mjs';
import {readConfig, pairsOf, guess, cut, assign, withChanges, save, backup, engineChanges, CONFIG} from './project.mjs';
import {GROUPS, PART_OPTIONS, TREE_OPTIONS, PARTS, VERBS, SOUNDS, ALL, LOOKS, ARTS} from './options.mjs';
import {PRESETS} from './presets.mjs';
import {DEFAULT_VIEW, format, nearest, load, check as checkConfig} from './config.mjs';
import {SLOTS_INFO, FIGURE, REDRAW, DEFAULTS, promptFor, unsaid, likeTree, slotOf} from './slots.mjs';
import {preview, VIEWS, layoutSheet} from './preview.mjs';
import {problems as layoutProblems, hiddenOnes, freeSpot} from './layout.mjs';

const MINE = () => at('assets/mine');
const mineMeta = () => readJSON(at('assets/mine/meta.json'));
const exampleNames = () => (fs.existsSync(at('examples')) ? fs.readdirSync(at('examples')) : []).filter(d => fs.existsSync(at('examples', d, 'config.json')));

// 树换了，花和秋叶还是上一棵树的：照着画会长出一棵开玉兰花的银杏。先停下，让人补齐
function askTree(r, list) {
  const lack = unsaid(r.raw.prompts, list, r.config); if (!lack.length) return;
  const tree = r.raw.prompts.tree, eg = likeTree(tree), say = {blossom: '春天开什么花', autumn: '秋天的叶子什么样'}, [id] = Object.entries(r.config.parts).find(([, p]) => p.type === 'tree') || [];
  const line = 'node kit.mjs set ' + lack.map(k => `prompts.${k}="${eg ? eg[k] : k === 'blossom' ? '<这棵树的花>' : '<这棵树的秋叶>'}"`).join(' ') + (eg && id && lack.includes('blossom') ? ` parts.${id}.petals=${eg.petals}` : ''), cherry = likeTree('cherry');
  stop(`树换成了「${cut(tree)}」，还要补：${lack.map(k => `prompts.${k}（${say[k]}）`).join('、')}。不补的话，画出来是${lack.map(k => `「${cut(r.raw.prompts[k] || DEFAULTS[k])}」`).join('和')}，不是这棵树的`,
    eg ? `先跑 ${line}　再重新打印` : `先跑 ${line}　尖括号里换成英文描述${lack.includes('blossom') ? '，没有显眼的花就写春天的嫩叶' : ''}。例如樱花树写的是 ${lack.map(k => `"${cherry[k]}"`).join(' 和 ')}`);
}
// 开场时脸朝着镜头。转身图只有八个方向，竖屏、横屏的开场角度都要落在某一格上，卡在两格中间脸会发虚
function faceUs(type, config) {
  const views = DEFAULT_VIEW[config.base.shape].yaw.map(v => v * 180 / Math.PI + config.camera.yaw), mid = (views[0] + views[1]) / 2; if (type !== 'figure') return Math.round(mid);
  const off = y => Math.max(...views.map(v => { const c = (v - y) / 45; return Math.abs(c - Math.round(c)) })); return Math.round([mid, views[1], views[0]].reduce((a, b) => off(b) < off(a) - .02 ? b : a));
}
const commands = {
  async doctor() {
    todo('检查这台电脑和这份工程能不能用'); const bad = []; item('Node ' + process.versions.node);
    let exe; try { exe = findChrome(); item('浏览器 ' + path.basename(exe).replace(/\.exe$/, '')) } catch (e) { const [a, b] = e.message.split('\n下一步：'); throw new Stop({what: a, next: b}) }
    const ch = engineChanges(); if (ch === null) bad.push({what: 'engine/checksums.json 不见了，没法核对引擎有没有被改过', next: '重新下载一份工程，把 engine/ 整个换回来'}); else if (ch.length) bad.push({what: `不该动的文件被动过：${ch.slice(0, 6).map(c => c.join(' ')).join('；')}${ch.length > 6 ? ` 等 ${ch.length} 个` : ''}`, next: '把 engine/、kit.mjs、assets/default/ 和 examples/ 还原成原来的（从原始压缩包里复制这几样覆盖回来；有 git 就 git checkout -- engine kit.mjs assets/default examples）。想改样子只改 config.json 和 assets/mine/'}); else item('引擎没被改过');
    try { const {table: T} = await import('./docs.mjs'); const md = fs.readFileSync(at('AGENTS.md'), 'utf8').replace(/\r\n/g, '\n'); if (!md.includes(T())) bad.push({what: 'AGENTS.md 里的参数表和引擎里的不一致', next: '还原 AGENTS.md，或者跑 node engine/docs.mjs 重新生成'}); else item('参数表和引擎一致') } catch (e) { if (e.code === 'ENOENT') bad.push({what: 'AGENTS.md 不见了', next: '从原始压缩包里拿回来'}); else throw e }
    const s = await Stage.start({page: false}); try { const d = await s.work(), g = await d.eval(() => { const c = document.createElement('canvas').getContext('webgl2'); if (!c) return null; const e = c.getExtension('WEBGL_debug_renderer_info'); return {name: e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?', tex: c.getParameter(c.MAX_TEXTURE_SIZE), h264: typeof VideoEncoder !== 'undefined'} }); if (!g) bad.push({what: '浏览器用不了 WebGL2', next: '更新显卡驱动和 Chrome 再试'}); else { item('显卡 ' + g.name.replace(/^ANGLE \(|\)$/g, '').slice(0, 70)); if (/SwiftShader|llvmpipe|Basic Render/i.test(g.name)) warn('没用上显卡，在用处理器硬算。能出图，但每一步要慢十几倍'); if (g.tex < 6144) warn('显卡最大贴图只有 ' + g.tex + '，会自动用一半大小的贴图'); if (!g.h264) warn('这个浏览器不能编视频，video 命令用不了，其余都行') } } finally { await s.close() }
    if (bad.length) throw new Stop(bad); pass('可以开工')
  },
  async use(args) {
    const [n] = args, all = exampleNames(); if (!all.includes(n)) stop(n ? `没有叫「${n}」的示例` : '没说用哪个示例', all.length ? '能用的：' + all.map(x => `node kit.mjs use ${x}`).join('，') : 'examples/ 不见了，从原始压缩包里拿回来');
    todo(`把配置换成示例 ${n}`); backup(); fs.copyFileSync(at('examples', n, 'config.json'), CONFIG); const A = pickAssets(readConfig().config), own = Object.keys(A.mine).filter(k => A.from[k] === '你的' && !k.endsWith('_n')); if (own.length) note(`你自己换过的 ${own.join('、')} 还盖在示例上面。不想要就 node kit.mjs drop ${own[0]}，一次退一张`); pass(`config.json 换好了。原来那份存着，node kit.mjs undo 能回去。现在跑 node kit.mjs preview view 看一眼`)
  },
  async undo() {
    todo('回到上一份 config.json'); const d = at('.cache/history'), list = fs.existsSync(d) ? fs.readdirSync(d).sort() : []; const cur = fs.existsSync(CONFIG) ? fs.readFileSync(CONFIG, 'utf8') : ''; let f; while (list.length && (f = list.pop()) && fs.readFileSync(path.join(d, f), 'utf8') === cur) f = null;
    if (!f) stop('没有更早的配置可以回', '跑 node kit.mjs use flower-boat 拿一份能用的'); fs.writeFileSync(at('.cache/undone-config.json'), cur); fs.copyFileSync(path.join(d, f), CONFIG); for (const g of fs.readdirSync(d).sort()) if (g >= f) fs.unlinkSync(path.join(d, g)); pass('已经回到上一份（刚才那份在 .cache/undone-config.json）')
  },
  async options(args) {
    const key = args.join(' ').trim(), rows = [], hit = o => !key || [o.path, o.say, o.does, o.group].some(s => String(s).includes(key)) || key.split(/\s+|的/).filter(w => w.length > 1).some(w => (o.say + o.does).includes(w));
    todo(key ? `找和「${key}」有关的参数` : '列出全部参数'); const full = [...GROUPS.flatMap(([g, l]) => l.map(o => ({...o, group: g}))), ...PART_OPTIONS.map(o => ({...o, group: '零件'})), ...TREE_OPTIONS.map(o => ({...o, group: '树和花'}))];
    for (const o of full.filter(hit)) rows.push([o.path, o.type === 'number' ? `${o.min}–${o.max}${o.unit}` : o.type === 'color' ? '"#rrggbb"' : o.values ? o.values.join('|') : o.type === 'bool' ? 'true|false' : o.type, '默认 ' + o.def, o.does, '预览 ' + o.view]);
    if (!rows.length) { const g = nearest(key, full.map(o => o.path)); stop(`没找到和「${key}」有关的参数`, (g ? `是不是想找 ${g}？` : '') + '跑 node kit.mjs options 看全部') }
    table([['字段', '能写什么', '默认', '改了会怎样', '看效果'], ...rows]); if (!key || /click|动作|反应/.test(key)) { log(''); log('  动作（click）：' + Object.entries(VERBS).map(([k, v]) => `${k} ${v}`).join('、')) } if (!key || /sound|声音/.test(key)) log('  声音（sound）：' + Object.entries(SOUNDS).filter(([, v]) => v).map(([k, v]) => `${k} ${v}`).join('、')); pass(`${rows.length} 个`)
  },
  async looks() { todo('列出成套的样子'); for (const k of LOOKS) item(`${k}　${PRESETS[k].name}：${PRESETS[k].say}`); pass('用法：node kit.mjs preview seasons look.preset=dusk。每套的缩略图在 docs/presets.jpg') },
  async get(args) { const r = readConfig({quiet: true}); let v = r.config; for (const k of (args[0] || '').split('.').filter(Boolean)) { v = Array.isArray(v) ? v.find(s => s.name === k) ?? v[+k - 1] : v?.[k] } if (v === undefined) stop(`没有「${args[0]}」`, '跑 node kit.mjs options 看全部参数'); log(format(v)) },
  async set(args) {
    const how = '照这样写：node kit.mjs set light.lamp 1.4；一次改好几项用等号：node kit.mjs set light.lamp=1.4 time.change=6', {pairs: list, rest} = pairsOf(args);
    if (rest.length) { const [q, val] = rest.join(' ').trim().split(/\s+/), [full, near] = guess(q), said = !near.length && [...ALL, ...TREE_OPTIONS].some(o => (o.say + o.does).includes(q)); stop(`「${cut(q)}」不是字段名`, full && val !== undefined ? `要写全，是不是想写：node kit.mjs set ${full} ${cut(val)}` : (near.length ? `是不是想写 ${near.slice(0, 3).join(' 或 ')}？` : said ? `先跑 node kit.mjs options ${q} 找字段名。` : '') + how) } if (!list.length) stop('没说改什么', how);
    todo(list.length > 4 ? `改配置，${list.length} 项` : '改配置：' + list.map(([k, v]) => `${k} = ${cut(v)}`).join('，')); const r = readConfig(), c = withChanges(r, list); save(c.raw); if (list.length > 4) for (const [k, v] of list) item(`${k} = ${cut(v)}`); lookHint(list, c.config); for (const p of checkConfig(c.raw).notes) warn(p.text); const views = [...new Set(list.map(([k]) => ALL.find(o => o.path === k.replace(/^(seasons|parts)\.[^.]+/, '$1.*'))?.view).filter(Boolean))]; pass('写进 config.json 了。' + (views.length ? `看效果：node kit.mjs preview ${views[0]}` + (views.length > 1 ? `，也可以看 ${views.slice(1, 4).join('、')}` : '') : ''))
  },
  async unset(args) {
    if (!args[0]) stop('没说删哪一项', '例如 node kit.mjs unset light.lamp（恢复默认）、unset parts.swing（拿掉一件东西）、unset seasons.冬（删掉一季）'); const r = readConfig(), raw = structuredClone(r.raw), names = r.config.seasons.map(s => s.name), out = [], cutSeason = [];
    for (const k of args) {
      if (/^parts\.[^.]+$/.test(k)) { const id = k.slice(6); if (!raw.parts?.[id]) stop(`没有叫「${cut(id)}」的零件`, '现有：' + Object.keys(raw.parts).join('、')); delete raw.parts[id]; out.push('拿掉 ' + id) }
      else if (/^seasons?\.[^.]+$/.test(k)) { const q = k.slice(k.indexOf('.') + 1), L = r.config.seasons, i = L.findIndex(s => s.name === q || s.like === q), n = i >= 0 ? i : +q - 1; if (!(n >= 0 && n < L.length)) stop(`没有「${cut(q)}」这一季`, `现有：${names.join('、')}，也可以写第几个，例如 node kit.mjs unset seasons.${L.length}`); cutSeason.push(n); out.push('删掉 ' + names[n]) }
      else { assign(raw, k, undefined, r.config); out.push(k + ' 恢复默认') }
    }
    if (cutSeason.length) { const gone = new Set(cutSeason); if (gone.size >= names.length) stop('季节至少要留一个', `现有：${names.join('、')}`); raw.seasons = (raw.seasons || r.config.seasons.map(({name, like}) => ({name, like}))).map((s, i) => ({name: names[i], like: r.config.seasons[i].like, ...s})).filter((_, i) => !gone.has(i)); const start = String(raw.time?.start ?? ''); if (start && (!raw.seasons.some(s => s.name === start) && !(+start >= 1 && +start <= raw.seasons.length))) { delete raw.time.start; out.push('开场那一季没了，改成从第一季开始') } }
    todo(out.join('，')); const c = checkConfig(raw); if (c.problems.length) throw new Stop(c.problems.map(p => ({what: `删掉以后 ${p.path} 会有问题：${p.text}`, next: '先把用到它的地方改掉'}))); save(raw); for (const p of c.notes) warn(p.text); pass(cutSeason.length ? `现在有 ${raw.seasons.length} 季：${raw.seasons.map(s => s.name).join('、')}。看一眼：node kit.mjs preview seasons` : '好了')
  },
  async preview(args) {
    const {pairs: list, rest} = pairsOf(args), view = rest[0]; if (rest.length > 1) stop(`看不懂「${cut(rest[1])}」`, '照这样写：node kit.mjs preview lamps light.lamp=1.4 light.warmth=0.3'); if (list.some(([k]) => k === 'look.preset')) lookHint(list, readConfig({quiet: true}).config);
    if (!view) { const o = list[0] && ALL.find(o => o.path === list[0][0].replace(/^(seasons|parts)\.[^.]+/, '$1.*')); if (!o) stop('没说预览哪一块', '例如 node kit.mjs preview tree。能用的：' + Object.entries(VIEWS).map(([k, v]) => `${k}（${v.say}）`).join('、')); return preview(o.view, list) } return preview(view, list)
  },
  async prompts(args) {
    const r = readConfig({quiet: true}), P = r.raw.prompts || {}, A = pickAssets(r.config), figures = Object.values(r.config.parts).filter(p => p.type === 'figure').map(p => 'figure_' + p.image), ask = args.filter(a => !a.startsWith('-')); for (const a of ask) if (!SLOTS_INFO[a] && !a.startsWith('figure_')) stop(`没有叫「${a}」的图`, `能换的：${Object.keys(SLOTS_INFO).join('、')}，以及 figure_<名字>`);
    const missing = figures.filter(f => !A.images[f]), list = ask.length ? ask : missing;
    if (!ask.length) { todo('列出能换的图，和还缺哪几张'); table([['文件名', '画什么', '现在用的'], ...Object.entries(SLOTS_INFO).map(([k, s]) => [k, s.say, A.from[k] || '自带的']), ...figures.map(f => [f, '你自己的东西（转身图）', A.from[f] || '还没有'])]); log('') }
    if (!list.length) { pass('没有缺的图。想换哪张就写名字，例如 node kit.mjs prompts blossom twig_summer ground'); return }
    if (ask.length) todo(`打印 ${list.length} 张图的提示词`);
    askTree(r, list);
    for (const [i, f] of list.entries()) { const {info, text} = promptFor(f, r.config), ref = info.ref && (A.from[info.ref] === '你的' ? `assets/mine/${info.ref}.webp（你刚换的 ${info.ref}，让它照着画同一棵树、同一栋楼）` : null); log(`\n———— 第 ${i + 1} 张，共 ${list.length} 张：${f}（${info.say}）————`); log(`尺寸：${info.ask}`); log(`挂参考图：${ref || (f.startsWith('figure_') ? '你要放进去的那个东西的照片或图（一定要挂）' : '可以不挂；有自己喜欢的风格图就挂一张，并在最前面加一句 Match the material and style of image 1.')}`); log(`存成：inbox/${f}.png`); log('提示词（整段复制）：'); log(text) }
    log(''); if (Object.keys(P).length === 0 && ask.some(a => a !== 'snow')) note('提示词里写的是默认的玉兰和木楼。想换成别的，先 node kit.mjs set prompts.tree "an old cherry tree" 这样写清楚，再重新打印。能写的：place、tree、blossom、autumn、building、style（都用英文）'); pass(`要生 ${list.length} 张图。生之前先把张数和价格告诉用户，等用户点头。存进 inbox/ 以后跑 node kit.mjs intake`)
  },
  async intake(args) {
    const box = at('inbox'); fs.mkdirSync(box, {recursive: true}); const files = fs.readdirSync(box).filter(f => /\.(png|jpe?g|webp|gif|avif|heic|bmp|tiff?|glb|gltf|obj|fbx|usdz)$/i.test(f) && (!args.length || args.some(a => path.basename(a) === f || slotOf(f) === a))); todo(`收图：inbox/ 里有 ${files.length} 个文件`); if (!files.length) stop(args.length ? `inbox/ 里没有 ${args.join('、')}` : 'inbox/ 是空的', '把图存进 inbox/，文件名照 node kit.mjs prompts 写的来');
    const r = readConfig({quiet: true}), bad = [], good = [], done = at('inbox/done'); fs.mkdirSync(done, {recursive: true}); const s = await Stage.start({page: false});
    try {
      const d = await s.work(), meta = mineMeta(), plates = [];
      for (const f of files) {
        const name = slotOf(f); if (!name) { const g = nearest(f.replace(/\.[^.]+$/, '').toLowerCase(), Object.keys(SLOTS_INFO)); bad.push({what: `inbox/${f}：看不出是哪张图`, next: `改文件名。${g ? `像是 ${g}.png？` : ''}能用的名字：${Object.keys(SLOTS_INFO).join('、')}；自己的东西写 figure_<名字>.png 或 glb_<名字>.glb，<名字> 用英文`}); continue }
        if (/\.(gltf|obj|fbx|usdz)$/i.test(f)) { bad.push({what: `inbox/${f}：只认 .glb`, next: '在生成 3D 的工具里重新导出，格式选 GLB'}); continue }
        const isGlb = /\.glb$/i.test(f); if (isGlb && !name.startsWith('glb_')) { bad.push({what: `inbox/${f}：模型的名字要以 glb_ 开头`, next: `改名成 glb_${f.replace(/\.glb$/i, '').replace(/[^\w]/g, '_')}.glb`}); continue }
        if (name.startsWith('plate_')) { plates.push([f, name]); continue }
        item(`${f} → ${name}`); const raw = at('.cache/intake', 'in' + path.extname(f)); fs.mkdirSync(path.dirname(raw), {recursive: true}); fs.copyFileSync(path.join(box, f), raw); s.saveDir = at('.cache/intake/out'); fs.mkdirSync(s.saveDir, {recursive: true}); for (const q of fs.readdirSync(s.saveDir)) fs.unlinkSync(path.join(s.saveDir, q));
        let q; try { q = await d.eval((u, n, g) => g ? WORK.glb(u, n) : WORK.intake(u, n), '/.cache/intake/' + path.basename(raw) + '?' + Date.now(), name, isGlb) } catch (e) { q = {ok: false, problems: [{what: '处理的时候出错了：' + e.message.split('\n')[0], next: '换一张图试试；还不行就把这句话原样告诉用户'}]} }
        if (q.facts) log(`    ${q.facts.size || ''} ${q.facts.type || ''}${q.facts.triangles ? `${q.facts.triangles} 个三角面` : ''}`.trimEnd()); for (const n of q.notes || []) note(n);
        if (!q.ok) { for (const p of q.problems) bad.push({what: `${f}：${p.what}`, next: p.next}); continue }
        fs.mkdirSync(MINE(), {recursive: true}); for (const old of [name + '_a.webp', name + '_n.webp']) if (fs.existsSync(at('assets/mine', old))) fs.unlinkSync(at('assets/mine', old)); for (const g of fs.readdirSync(s.saveDir)) fs.renameSync(path.join(s.saveDir, g), at('assets/mine', g)); meta[name] = q.meta; fs.writeFileSync(at('assets/mine/meta.json'), JSON.stringify(meta)); fs.renameSync(path.join(box, f), path.join(done, f)); good.push(name); log('    收好了')
      }
      if (plates.length) await takePlates(s, plates, r, bad, good, done);
      const show = good.filter(n => !n.startsWith('plate_')); if (show.length) { await d.eval(s => WORK.assetSheet(s), {items: show.map(n => ({src: `/assets/mine/${n}.webp?${Date.now()}`, alpha: fs.existsSync(at('assets/mine', n + '_a.webp')) ? `/assets/mine/${n}_a.webp?${Date.now()}` : null, label: n})), out: 'out/intake.jpg'}); item('收进来的样子：out/intake.jpg（看边缘有没有白边、缺块）') }
    } finally { await s.close() }
    const names = Object.values(r.config.parts).map(p => p.type === 'figure' ? 'figure_' + p.image : p.type === 'glb' ? 'glb_' + p.model : ''); for (const g of good) if (/^(figure|glb)_/.test(g) && !names.includes(g)) { const n = g.replace(/^[a-z]+_/, ''); note(`${g} 还没放进场景。跑 node kit.mjs add ${n}`) }
    if (bad.length) { if (good.length) log(`  收好 ${good.length} 个：${good.join('、')}`); throw new Stop(bad) } pass(`收好 ${good.length} 个：${good.join('、')}。接着跑 node kit.mjs check`)
  },
  // 把收好的转身图或模型放进场景，自动找空位
  async add(args) {
    const [n] = args, M = mineMeta(), D = Object.assign({}, ...['assets/default', ...ARTS.map(a => `examples/${a}/assets`)].map(d => readJSON(at(d, 'meta.json')))), key = ['figure_' + n, 'glb_' + n].find(k => M[k] || D[k]); if (!n || !key) stop(n ? `没有叫「${n}」的素材` : '没说放什么', '先把 figure_<名字>.png 或 glb_<名字>.glb 放进 inbox/ 跑 node kit.mjs intake。已经有的：' + [...Object.keys(M), ...Object.keys(D)].filter(k => /^(figure|glb)_/.test(k)).join('、'));
    const type = key.startsWith('glb_') ? 'glb' : 'figure', height = +(args.find(a => a.startsWith('height=')) || '').slice(7) || 1.3; todo(`把 ${n} 放进场景`); const r = readConfig(), raw = structuredClone(r.raw); let id = n, i = 2; while (raw.parts[id]) id = n + i++; raw.parts[id] = {type, [type === 'glb' ? 'model' : 'image']: n, at: [0, 0], yaw: faceUs(type, r.config), height, click: 'hop'}; const c = checkConfig(raw); if (c.problems.length) throw new Stop(c.problems.map(p => ({what: p.path + '：' + p.text, next: '换个名字再试'}))); save(raw); await commands.place([id, 'auto']); const star = Object.entries(raw.parts).find(([k, p]) => k !== id && (p.type === 'rabbit' || p.type === 'figure' && p.image === 'rabbit')); if (star) note(`自带的兔子占着最显眼的位置。想让 ${id} 当主角：先 node kit.mjs unset parts.${star[0]}，再 node kit.mjs place ${id} auto`)
  },
  async drop(args) { const [n] = args; if (!n) stop('没说退掉哪张', '例如 node kit.mjs drop blossom'); todo(`退掉你的 ${n}，换回自带的`); const M = mineMeta(), list = fs.existsSync(MINE()) ? fs.readdirSync(MINE()).filter(f => [n + '.webp', n + '_a.webp', n + '_n.webp', n + '.bin'].includes(f)) : []; if (!list.length) stop(`assets/mine/ 里没有 ${n}`, (readConfig({quiet: true}).config.look.art !== 'auto' ? '现在用的是现成的那套图，想全换回自带的就跑 node kit.mjs unset look.art。' : '') + '你自己换过的有：' + (Object.keys(M).join('、') || '（没有）')); const d = at('.cache/dropped'); fs.mkdirSync(d, {recursive: true}); for (const f of list) fs.renameSync(at('assets/mine', f), path.join(d, f)); delete M[n]; fs.writeFileSync(at('assets/mine/meta.json'), JSON.stringify(M)); pass(`换回来了（退掉的在 .cache/dropped/）`) },
  async place(args) {
    const [id, a, b, c] = args; let r; try { r = readConfig({quiet: true}) } catch (e) { const q = load(CONFIG); if (!(q.raw.parts?.[id]?.type && q.problems.every(p => p.path === 'parts.' + id || p.path === `parts.${id}.at`))) throw e; r = q } const raw = structuredClone(r.raw); // 只差它自己的位置没写对时，照样能摆
    if (!id) stop('没说挪哪一件', '例如 node kit.mjs place tea 1.2 -0.5，或 node kit.mjs place tea auto。现有：' + Object.keys(raw.parts).join('、')); if (!raw.parts[id]) stop(`没有叫「${id}」的零件`, '现有：' + Object.keys(raw.parts).join('、')); if (raw.parts[id].spots || raw.parts[id].path || raw.parts[id].type === 'lanterns') stop(`${id} 是一串东西，不是一件`, `改 config.json 里 parts.${id} 的 spots 或 path`);
    if (a === 'auto') { todo(`给 ${id} 找个空位`); const s = await Stage.start(); try { raw.parts[id].at = [0, 0]; const k = checkConfig(raw); await s.load(k.config, {size: [1280, 800]}); const {parts, info, yaw} = await s.api(() => ({parts: KITAPI.parts(), info: KITAPI.info(), yaw: KITAPI.state().yaw})); const p = freeSpot(parts, info, id, yaw, k.config); if (!p) stop(`没有能放下 ${id} 的空位`, `把它缩小（node kit.mjs set parts.${id}.${raw.parts[id].height ? 'height' : 'size'} …），或先挪走、删掉一样东西（node kit.mjs unset parts.<名字>）`); raw.parts[id].at = [p.x, p.z]; if (p.block) note('这个位置会被高的东西挡住一点') } finally { await s.close() } }
    else { const x = parseFloat(a), z = parseFloat(b); if (isNaN(x) || isNaN(z)) stop('位置要写两个数', `例如 node kit.mjs place ${id} 1.2 -0.5（右和近处是正数），或 node kit.mjs place ${id} auto`); todo(`把 ${id} 挪到 ${x}, ${z}`); raw.parts[id].at = [x, z]; if (c !== undefined) raw.parts[id].yaw = parseFloat(c) }
    const k = checkConfig(raw); if (k.problems.length) throw new Stop(k.problems.map(p => ({what: p.path + '：' + p.text, next: '换一个位置'}))); save(raw); pass(`${id} 现在在 [${raw.parts[id].at.join(', ')}]。看一眼：node kit.mjs preview layout`)
  },
  async check(args) { const {check} = await import('./check.mjs'); await check(args) },
  async build() { const {build} = await import('./check.mjs'); await build() },
  async video(args) { const {video} = await import('./film.mjs'); await video(args) },
  async redraw(args) {
    const names = {plate_front: ['house', 0, '楼的正面'], plate_side: ['house', 1, '楼的侧面'], plate_stern: ['house', 2, '楼的背面斜看'], plate_rear: ['house', 3, '楼的另一侧'], plate_top: ['tea', 0, '茶席正上方'], plate_bow: ['tea', 1, '茶席近景']}, r = readConfig({quiet: true}), A = pickAssets(r.config); r.config = withWalls(r.config, A); const has = g => Object.values(r.config.parts).some(p => p.type === g && p.walls !== 'picture');
    if (args[0] === 'off') { const M = readJSON(at('assets/mine/plates.json')); if (!Object.keys(M).length) stop('还没有重画过', '先跑 node kit.mjs redraw'); fs.renameSync(at('assets/mine/plates.json'), at('.cache/plates-off.json')); pass('重画的先不用了'); return }
    for (const a of args) if (!names[a]) stop(`没有「${a}」这个机位`, '能用的：' + Object.keys(names).join('、')); const want = Object.keys(names).filter(n => (!args.length || args.includes(n)) && has(names[n][0])); if (!want.length) stop('场景里没有小楼，也没有茶席，这一级用不上', '这一级专门让自带的小楼和茶席更像实物。放自己的模型不需要它'); todo(`从 ${want.length} 个机位截底图，给生图模型重画`);
    const s = await Stage.start(); try { await s.load(r.config, {size: [1024, 1024], season: Math.max(0, r.config.seasons.findIndex(q => q.like === 'spring'))}); fs.mkdirSync(at('out/redraw'), {recursive: true}); const axes = readJSON(at('.cache/redraw.json')); for (const n of want) { const [g, i] = names[n]; axes[n] = {axis: await s.api(async (g, i, n) => { const p = await KITAPI.plate(g, i); for (const [f, b] of [[`out/redraw/${n}.png`, p.color], [`.cache/redraw/${n}-z.png`, p.depth]]) { const r = await fetch('/out/' + encodeURIComponent(f), {method: 'POST', body: b}); if (!r.ok) throw new Error(await r.text()) } return p.axis }, g, i, n), sig: plateSig(g, r.config, A)} } fs.writeFileSync(at('.cache/redraw.json'), JSON.stringify(axes)); if (s.page.errors.length) stop('截图时页面报错：' + s.page.errors[0].slice(0, 200), '跑 node kit.mjs doctor') } finally { await s.close() }
    for (const n of want) log(`  out/redraw/${n}.png（${names[n][2]}）→ 重画后存成 inbox/${n}.png`); log('\n每一张都这样发给生图模型：第 1 张参考图挂 out/redraw/ 里对应的那张，输出 1:1 方图，2048 像素以上。提示词（六张通用）：'); log(REDRAW); log(''); pass(`要重画 ${want.length} 张。先把张数和价格告诉用户，等用户点头。画好存进 inbox/，跑 node kit.mjs intake。不重画也完全能用`)
  },
  async mark(args) { const {mark} = await import('./mark.mjs'); await mark(args) },
  async dev(args) { const {mark} = await import('./mark.mjs'); await mark(args, true) },
  async status() {
    todo('看看做到哪一步了'); const r = readConfig(), A = pickAssets(r.config), P = platesFor(withWalls(r.config, A), A), own = artSay(A), things = Object.values(r.config.parts).filter(p => ['figure', 'glb'].includes(p.type));
    item(`底座 ${r.config.base.shape}，${Object.keys(r.config.parts).length} 样零件，${r.config.seasons.length} 季（${r.config.seasons.map(s => s.name).join('、')}），整体样子 ${r.config.look.preset}`); item(`第 2 级　换过的图：${own.join('；') || '还没有'}`); item(`第 3 级　自己的东西 ${things.length} 件`); item(`第 4 级　重画投回：小楼 ${P.why.house || '没有'}；茶席 ${P.why.tea || '没有'}`); for (const m of A.missing) warn(m.text); const f = at('dist/index.html'); item(fs.existsSync(f) ? `dist/index.html 打包于 ${new Date(fs.statSync(f).mtimeMs).toLocaleString('zh-CN')}${fs.statSync(f).mtimeMs < fs.statSync(CONFIG).mtimeMs ? '，之后又改过配置，要重新 build' : ''}` : '还没打包，跑 node kit.mjs build'); pass('就这些')
  },
};
async function takePlates(s, plates, r, bad, good, done) {
  const A = pickAssets(r.config); r.config = withWalls(r.config, A); const shots = readJSON(at('.cache/redraw.json')), d = await s.work(), M = readJSON(at('assets/mine/plates.json')), G = {house: ['plate_front', 'plate_side', 'plate_stern', 'plate_rear'], tea: ['plate_top', 'plate_bow']}, D = readJSON(at('assets/default/plates.json')), pend = readJSON(at('.cache/plates-ok.json')); s.saveDir = at('.cache/intake/plates'); fs.mkdirSync(s.saveDir, {recursive: true});
  for (const [f, name] of plates) { item(`${f} → 重画投回`); const g = G.house.includes(name) ? 'house' : 'tea', sig = plateSig(g, r.config, A); if (!shots[name] || !fs.existsSync(at('out/redraw', name + '.png'))) { bad.push({what: `${f}：还没有这个机位的底图`, next: `先跑 node kit.mjs redraw ${name}，用它截的图去重画`}); continue } if (shots[name].sig !== sig) { bad.push({what: `${f}：截底图以后，造型或材质又改过，对不上了`, next: `重新跑 node kit.mjs redraw ${name}，用新底图再画一次`}); continue }
    const raw = at('.cache/intake', name + path.extname(f)); fs.copyFileSync(at('inbox', f), raw); const q = await d.eval(o => WORK.acceptPlate(o), {src: '/.cache/intake/' + path.basename(raw) + '?' + Date.now(), base: `/out/redraw/${name}.png?${Date.now()}`, depth: `/.cache/redraw/${name}-z.png?${Date.now()}`, name, tags: g}); if (q.facts) log(`    边线吻合 ${q.facts.fit}，轮廓重合 ${Math.round(q.facts.iou * 100)}%`); for (const n of q.notes || []) note(n); if (!q.ok) { for (const p of q.problems) bad.push({what: `${f}：${p.what}`, next: p.next}); continue } pend[name] = {axis: shots[name].axis, sig}; for (const e of ['.webp', '_z.webp']) fs.renameSync(path.join(s.saveDir, name + e), at('assets/mine', name + e)); fs.renameSync(at('inbox', f), path.join(done, f)); good.push(name); log('    对得上，收好了') }
  fs.writeFileSync(at('.cache/plates-ok.json'), JSON.stringify(pend));
  for (const [g, list] of Object.entries(G)) { const sig = plateSig(g, r.config, A), ok = list.filter(n => pend[n]?.sig === sig); if (!ok.length) continue; if (ok.length < list.length) { // 没重画的那几面先用截图顶着
      const std = D[g], same = std && !['hull', 'roof', 'deck', 'wall_front', 'wall_gable', 'wall_back', 'teaset'].some(k => A.mine[k]); note(`${g === 'house' ? '小楼' : '茶席'}这组重画了 ${ok.length}/${list.length} 张，其余的先${same ? '用自带的' : '不贴，等画齐'}`); if (!same) { M[g] = {sig, files: list.map(n => ok.includes(n) ? n : ok[0]), axes: list.map(n => ok.includes(n) ? pend[n].axis : [0, 0, 0, 9, 0, 0, 0, 9, 0, 1, 0, 99])}; continue } for (const n of list) if (!ok.includes(n)) { const i = std.files.indexOf(n); for (const e of ['.webp', '_z.webp']) fs.copyFileSync(at('assets/default', n + e), at('assets/mine', n + e)); pend[n] = {axis: std.axes[i], sig} } }
    M[g] = {sig, files: list, axes: list.map(n => pend[n].axis)} }
  fs.writeFileSync(at('assets/mine/plates.json'), JSON.stringify(M));
}
// 每一季都单独选了样子的话，改总的 look.preset 是看不出来的，提醒一句
const lookHint = (list, config) => { if (list.some(([k]) => k === 'look.preset')) { const own = config.seasons.map((s, i) => s.look !== 'auto' ? i + 1 : 0).filter(Boolean); if (own.length) warn(`第 ${own.join('、')} 季单独选了自己的样子，不跟着 look.preset 变。想让它们也跟着变：node kit.mjs set ${own.map(i => `seasons.${i}.look=auto`).join(' ')}`) } };
const HELP = [['doctor', '第一次先跑：这台电脑能不能用、引擎有没有被改坏'], ['status', '做到哪一步了'], ['use <示例>', '换成现成示例：flower-boat、island、plum'], ['', ''], ['options [关键词]', '找参数，例如 options 灯'], ['set <字段> <值>', '改一项，例如 set light.lamp 1.4；好几项写成 a=1 b=2'], ['unset <字段>', '恢复默认；unset parts.swing 拿掉一件，unset seasons.冬 删一季'], ['undo', '回到上一份配置'], ['looks', '成套的样子有哪几种'], ['preview <哪一块> [字段=值 …]', '几秒出图，改前改后并排；带 字段=值 是先试不写入'], ['', ''], ['place <零件> auto | 左右 前后', '挪一件东西；auto 自动找空位'], ['mark', '开一个网页，用鼠标点着摆'], ['', ''], ['prompts [图名 …]', '能换哪些图、每张的提示词'], ['intake', '把 inbox/ 里的图和模型收进来'], ['add <名字>', '把收好的转身图或模型放进场景'], ['drop <图名>', '退掉自己的图，换回自带的'], ['redraw', '最后一级：截底图、重画、投回去'], ['', ''], ['check', '全面检查，出总览图 out/check.jpg'], ['build', '打包成 dist/index.html'], ['video', '导出演示视频 dist/demo.mp4'], ['dev', '开一个会自动刷新的网页']];
// 没料到的错也要说人话：哪里不对、下一步怎么做。技术细节写进 out/error.txt，不倒在屏幕上
const KNOWN = [[/ENOSPC/, '硬盘满了', '腾出几个 GB 再跑一次同样的命令'], [/EACCES|EPERM|EROFS/, '有个文件打不开或写不进去', '看看是不是被别的程序占着、或者这个文件夹只能读。把整个工程挪到自己的文件夹里（例如桌面）再试'], [/EBUSY/, '有个文件正被别的程序占着', '关掉正在用它的程序（播放器、看图软件、网盘同步），再跑一次'], [/EMFILE|ENFILE/, '这台电脑同时开的文件太多了', '关掉一些程序再跑一次'], [/ENOENT/, '少了一个文件', '跑 node kit.mjs doctor，看缺的是哪一个'], [/浏览器自己退出|浏览器打不开|浏览器 30 秒没有回应|Target closed|Session closed/, '后台的浏览器中途退出了', '关掉几个占内存的程序，再跑一次同样的命令。录视频会从断的地方接着录'], [/显卡丢了画面|CONTEXT_LOST/, '显卡中途断了一下', '关掉占显卡的程序，再跑一次同样的命令'], [/ERR_STRING_TOO_LONG|Invalid string length|out of memory|allocation failed/i, '一次要处理的东西太大，内存装不下', '调小一点再试，例如 node kit.mjs video video.mbps=8'], [/等了 \d+ 秒|\d+ 秒(没有回应|还没)|超过 4 分钟/, '等太久了没有反应', '关掉占显卡的程序再跑一次；还不行就 node kit.mjs set finish.quality medium']];
const keepDetail = e => { try { fs.mkdirSync(at('out'), {recursive: true}); fs.writeFileSync(at('out/error.txt'), [new Date().toLocaleString('zh-CN'), 'node ' + process.versions.node + '　' + process.platform, process.argv.slice(2).join(' '), String(e?.stack || e)].join('\n') + '\n'); return true } catch { return false } };
export function explain(e) { const own = /^([\s\S]*?)\n下一步：([\s\S]*)$/.exec(String(e?.message || '')); if (own) { keepDetail(e); return {what: own[1].split('\n')[0], next: own[2].split('\n')[0]} } const text = `${e?.code || ''} ${e?.message || e}`, hit = KNOWN.find(([r]) => r.test(text)), saved = keepDetail(e), tail = saved ? '技术细节在 out/error.txt，要找人帮忙就把它发过去' : ''; const where = e?.path ? `（${path.relative(ROOT, String(e.path)) || e.path}）` : ''; if (hit) return {what: hit[1] + where, next: hit[2] + (tail ? '。' + tail : '')}; return {what: '出了没料到的错：' + cut(String(e?.message || e).split('\n')[0].replace(/\(?(file:\/\/|https?:\/\/|\/)[^\s)]*\)?/g, '').trim() || '没有说明'), next: '先跑 node kit.mjs doctor；doctor 说没问题，就把刚才那条命令再跑一次。' + (tail || '')} }
const crash = e => { try { printProblems([explain(e)]) } catch {} process.exit(1) };
export async function main(argv) {
  // 管道、定时器里冒出来的错也接住；输出被 head 之类的截断不算错
  process.on('uncaughtException', crash); process.on('unhandledRejection', crash); process.stdout.on('error', () => {}); process.stderr.on('error', () => {});
  const [name, ...args] = argv; try {
    if (!name || ['help', '-h', '--help'].includes(name)) { log('用法：node kit.mjs <命令>\n'); for (const [a, b] of HELP) log(a ? '  ' + a + ' '.repeat(Math.max(2, 34 - [...a].reduce((n, c) => n + (/[ᄀ-￿]/.test(c) ? 2 : 1), 0))) + b : ''); return 0 }
    const f = commands[name]; if (!f) { const g = nearest(name, Object.keys(commands)); stop(`没有「${name}」这个命令`, (g ? `是不是想写 node kit.mjs ${g}？` : '') + '跑 node kit.mjs 看全部') } await f(args); return 0
  } catch (e) { printProblems(e instanceof Stop ? e.list : [explain(e)]); return 1 }
}
