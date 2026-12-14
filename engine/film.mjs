// 导出演示视频，Node 这一半：排好段、盯着录、断了重开、最后边读边写合成 MP4。手里从不攥着整条视频，多长都不会撑爆内存。
import fs from 'node:fs';
import {Muxer, StreamTarget} from './vendor/mp4-muxer.mjs';
import {at, sha, payload} from './page.mjs';
import {Stage} from './stage.mjs';
import {Stop, log, todo, item, note, pass, warn} from './say.mjs';
import {readConfig, withChanges, fingerprints, pairsOf} from './project.mjs';
import {printShow} from './preview.mjs';

const GB = n => n >= 1e9 ? (n / 1e9).toFixed(1) + ' GB' : Math.max(1, Math.round(n / 1e6)) + ' MB';
export const frameSize = V => { const long = Math.round(V.height / 2) * 2, short = Math.round(long * 9 / 16 / 2) * 2, side = Math.round(long * .75 / 2) * 2; return V.shape === 'portrait' ? [short, long] : V.shape === 'landscape' ? [long, short] : [side, side] };
const bitrateOf = (V, w, h) => Math.round(V.mbps * 1e6 * Math.max(.12, Math.min(1.6, w * h / 2073600)));
// 合成：一段一段读、按时间先后把画面和声音交错着写。目录留在文件开头，边下边能放
function mux({dir, names, audio, width, height, fps, out}) {
  const heads = names.map(n => JSON.parse(fs.readFileSync(at(dir, n + '.json'), 'utf8'))), A = audio && JSON.parse(fs.readFileSync(at(dir, audio + '.json'), 'utf8')), fd = fs.openSync(at(out), 'w'); let bytes = 0;
  try {
    const target = new StreamTarget({onData: (data, pos) => { let o = 0; while (o < data.length) o += fs.writeSync(fd, data, o, data.length - o, pos + o); bytes = Math.max(bytes, pos + data.length) }, chunked: true, chunkSize: 8 * 1024 * 1024});
    const m = new Muxer({target, fastStart: {expectedVideoChunks: heads.reduce((s, h) => s + h.list.length, 0), ...(A ? {expectedAudioChunks: A.list.length} : {})}, video: {codec: 'avc', width, height, frameRate: fps}, ...(A ? {audio: {codec: A.codec === 'opus' ? 'opus' : 'aac', sampleRate: 48000, numberOfChannels: 2}} : {}), firstTimestampBehavior: 'offset'});
    const abuf = A && fs.readFileSync(at(dir, audio + '.bin')); let ai = 0, ao = 0, first = true; const soundUpTo = t => { while (A && ai < A.list.length && A.list[ai][1] <= t) { const [key, ts, d, len] = A.list[ai]; m.addAudioChunkRaw(new Uint8Array(abuf.buffer, abuf.byteOffset + ao, len), key ? 'key' : 'delta', ts, d, ai ? undefined : {decoderConfig: {codec: A.meta?.codec || A.codec, sampleRate: 48000, numberOfChannels: 2, description: A.meta?.desc ? Uint8Array.from(A.meta.desc) : undefined}}); ao += len; ai++ } };
    heads.forEach((h, i) => { const b = fs.readFileSync(at(dir, names[i] + '.bin')); let o = 0; for (const [key, t, d, len] of h.list) { soundUpTo(t); m.addVideoChunkRaw(new Uint8Array(b.buffer, b.byteOffset + o, len), key ? 'key' : 'delta', t, d, first ? {decoderConfig: {codec: h.codec, codedWidth: width, codedHeight: height, description: h.desc ? Uint8Array.from(h.desc) : undefined, colorSpace: {primaries: 'bt709', transfer: 'bt709', matrix: 'bt709', fullRange: false}}} : undefined); first = false; o += len } });
    soundUpTo(Infinity); m.finalize();
  } finally { fs.closeSync(fd) } return bytes;
}
export async function video(args) {
  const now = readConfig(), word = {竖屏: 'portrait', 横屏: 'landscape', 方形: 'square'}, shape = a => ['portrait', 'landscape', 'square'].includes(word[a] || a) ? word[a] || a : null, {pairs, rest} = pairsOf(args), odd = rest.filter(a => !shape(a)); if (odd.length) throw new Stop({what: `看不懂「${odd[0].slice(0, 40)}」`, next: '照这样写：node kit.mjs video，或 node kit.mjs video landscape，或 node kit.mjs video video.height=1280 video.mbps=8'});
  for (const a of rest) pairs.push(['video.shape', shape(a)]); const {config: C} = pairs.length ? withChanges(now, pairs) : now, V = C.video, [w, h] = frameSize(V), rate = bitrateOf(V, w, h), out = V.shape === 'portrait' ? 'dist/demo.mp4' : `dist/demo-${V.shape}.mp4`, smaller = '先试小一点：node kit.mjs video video.height=1280 video.fps=30';
  todo(`导出演示视频 ${w}×${h}，每秒 ${V.fps} 帧`); let stage = await Stage.start();
  const boot = async () => { await stage.load(C, {size: [w, h], season: C.time.startIndex ?? 0}); await stage.api(async () => { window.FILMWORK = await import('/engine/work/film.mjs'); KITAPI.tour(true) }) };
  try {
    const {resolve} = await import('./presets.mjs'); C.time.startIndex = resolve(C).time.startIndex; await boot(); const seconds = await stage.api(() => KITAPI.lens()) * V.laps, total = Math.round(seconds * V.fps);
    // —— 做不到的，开录之前就说 ——
    const cfg = await stage.api((w, h, f, b) => FILMWORK.pickCodec(w, h, f, b), w, h, V.fps, rate); if (!cfg) throw new Stop({what: `这台电脑编不了 ${w}×${h}、每秒 ${V.fps} 帧、${Math.round(rate / 1e6)} Mbps 的 H.264 视频`, next: smaller + '；还不行就换成 Google Chrome 或 Edge 的最新版'});
    const p = payload(C, {link: f => f + ':' + fs.statSync(f).size}), key = sha(JSON.stringify([2, p.kit, w, h, V.fps, V.mbps, Object.entries(fingerprints()).filter(([f]) => f.includes('runtime'))])), dir = `.cache/film/${key}`; fs.mkdirSync(at(dir), {recursive: true}); fs.mkdirSync(at('dist'), {recursive: true});
    const step = V.fps * 4, n = Math.ceil(total / step), names = Array.from({length: n}, (_, i) => String(i).padStart(3, '0')), done = i => fs.existsSync(at(dir, names[i] + '.json')) && fs.existsSync(at(dir, names[i] + '.bin')), have = names.filter((_, i) => done(i)).length, file = seconds * rate / 8, need = file * (2.15 - have / n) + 3e8; let free = Infinity; try { const s = fs.statfsSync(at('.')); free = s.bavail * s.bsize } catch {}
    if (free < need) { const fit = Math.floor(V.mbps * Math.max(0, free - 3e8) / (file * 2.15)); throw new Stop({what: `硬盘不够：这条视频约 ${GB(file)}，录的时候要 ${GB(need)} 空地方，现在只剩 ${GB(free)}`, next: fit >= 2 ? `把文件调小：node kit.mjs video video.mbps=${fit}；或者先腾出地方` : '先腾出几个 GB 的地方再导'}) }
    await printShow(stage, C); item(`成片 ${seconds.toFixed(1)} 秒，文件大约 ${GB(file)}`); if (have) note(`上次录了 ${have}/${n} 段，接着录`);
    let fresh = false, t0 = Date.now(), made = 0; for (let i = 0; i < n; i++) { if (done(i)) { fresh = false; continue } const from = i * step, to = Math.min(total, from + step);
      for (let tries = 1; ; tries++) { try { if (!fresh) { await stage.api(t => { KITAPI.tour(true); KITAPI.seek(t) }, from / V.fps) } const job = stage.api((c, a, b, f, name) => FILMWORK.segment(c, a, b, f, name), cfg, from, to, V.fps, `${dir}/${names[i]}`); let timer; const dog = new Promise((_, no) => timer = setTimeout(() => no(new Error('超过 4 分钟没有新画面')), 240000)); try { await Promise.race([job, dog]) } finally { clearTimeout(timer); job.catch(() => {}) } fresh = true; break } catch (e) { if (e.message.includes('ENOSPC')) throw e; if (tries >= 3) throw new Stop({what: `第 ${i + 1} 段录了 3 次都没成：${e.message.split('\n')[0]}`, next: '关掉占显卡的程序，再跑一次同样的命令，会从这一段接着录；还不行就 node kit.mjs video video.height=1280'}); warn(`第 ${i + 1} 段断了（${e.message.split('\n')[0]}），重开浏览器接着录`); try { stage.browser.stop(); await stage.server.close() } catch {} stage = await Stage.start(); await boot(); fresh = false } }
      made++; const left = names.filter((_, k) => k > i && !done(k)).length; log(`  ${i + 1}/${n} 段${left ? `，大约还要 ${Math.ceil((Date.now() - t0) / made * left / 1000)} 秒` : ''}`) }
    const cues = await stage.api(t => { KITAPI.tour(true); KITAPI.seek(t); return KITAPI.cues() }, seconds), S = await stage.api(o => FILMWORK.sound(o), {seconds, cues: cues.filter(c => c[0] < seconds), name: `${dir}/sound`});
    log('  合成'); const bytes = mux({dir, names, audio: S && 'sound', width: w, height: h, fps: V.fps, out: out + '.part'}); fs.renameSync(at(out + '.part'), at(out)); const v = await stage.api(s => FILMWORK.verify(s), '/' + out + '?' + Date.now());
    if (Math.abs(v.seconds - seconds) > .2 || v.w !== w || Math.max(...v.means) < 3) throw new Stop({what: `导出来的视频不对：${v.seconds.toFixed(1)} 秒，${v.w}×${v.h}`, next: '再跑一次同样的命令'}); if (!S) warn('这个浏览器编不了声音，视频是静音的。换 Chrome 或 Edge 再导一次就有'); else if (S.codec === 'opus') note('声音用的是 Opus 编码，有的播放器放不出声；换 Windows 或 mac 上的 Chrome 导出就是 AAC'); if (S?.peak >= .97) note('声音顶到头了，把 sound.volume 调小一点再导会更干净');
    for (const f of fs.readdirSync(at(dir))) fs.unlinkSync(at(dir, f)); pass(`${out}，${v.seconds.toFixed(1)} 秒，${w}×${h}，${GB(bytes)}，${S ? '有声音' : '没声音'}`)
  } finally { await stage.close() }
}
