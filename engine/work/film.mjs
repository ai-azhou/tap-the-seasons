// 出片，页面这一半：画一帧编一帧，攒够几兆就交给 Node 写盘，手里不留东西。合成 MP4 在 Node 那一半做。
const CODECS = ['avc1.640034', 'avc1.640033', 'avc1.64002A', 'avc1.4D0034', 'avc1.420034', 'avc1.42E01F'], PIECE = 6 * 1024 * 1024;
const wait = ms => new Promise(r => setTimeout(r, ms));
// 光问「支不支持」不准，真编几帧才算数
export async function pickCodec(w, h, fps, bitrate) {
  for (const hw of ['no-preference', 'prefer-software']) for (const codec of CODECS) {
    const c = {codec, width: w, height: h, framerate: fps, bitrate, latencyMode: 'quality', hardwareAcceleration: hw, avc: {format: 'avc'}};
    try { if (!(await VideoEncoder.isConfigSupported(c)).supported) continue } catch { continue }
    let got = 0, fail = null; const e = new VideoEncoder({output: () => got++, error: x => fail = x}), k = new OffscreenCanvas(w, h), x = k.getContext('2d');
    try { e.configure(c); for (let i = 0; i < 3; i++) { x.fillStyle = `rgb(${i * 60},80,90)`; x.fillRect(0, 0, w, h); const f = new VideoFrame(k, {timestamp: Math.round(i * 1e6 / fps)}); e.encode(f, {keyFrame: !i}); f.close() } await Promise.race([e.flush(), wait(15000)]); if (e.state !== 'closed') e.close() } catch (x) { fail = x }
    if (!fail && got === 3) return c;
  } return null;
}
// 一块一块往 Node 传，前一块写完才传下一块；积压多了就让画面等一等
function uploader(name) {
  let hold = [], size = 0, at = 0, chain = Promise.resolve(), queued = 0, bad = null;
  const flush = () => { if (!size) return; const b = new Blob(hold); hold = []; size = 0; queued++; chain = chain.then(async () => { if (bad) return; const r = await fetch(`/append/${encodeURIComponent(name)}?at=${at}`, {method: 'POST', body: b}); if (!r.ok) throw new Error(await r.text()); at += b.size }).catch(e => { bad ??= e }).finally(() => queued--) };
  return {add(bytes) { hold.push(bytes); size += bytes.byteLength; if (size >= PIECE) flush() }, async room() { while (queued > 2 && !bad) await wait(4); if (bad) throw bad }, async done() { flush(); await chain; if (bad) throw bad; return at }};
}
const index = async (name, v) => { const r = await fetch('/out/' + encodeURIComponent(name), {method: 'POST', body: JSON.stringify(v)}); if (!r.ok) throw new Error(await r.text()) };
const bytesOf = v => v ? Array.from(ArrayBuffer.isView(v) ? new Uint8Array(v.buffer, v.byteOffset, v.byteLength) : new Uint8Array(v)) : null;
export async function segment(cfg, from, to, fps, name) {
  const c = document.querySelector('canvas'), up = uploader(name + '.bin'), list = []; let fail = null, desc = null;
  const enc = new VideoEncoder({error: e => fail = String(e.message || e), output: (k, meta) => { const b = new Uint8Array(k.byteLength); k.copyTo(b); list.push([k.type === 'key' ? 1 : 0, k.timestamp, k.duration || 1e6 / fps, b.length]); up.add(b); if (meta?.decoderConfig?.description) desc = bytesOf(meta.decoderConfig.description) }});
  enc.configure(cfg);
  for (let i = from; i < to; i++) {
    KITAPI.draw(i / fps); if (KITAPI.lost()) throw new Error('显卡丢了画面'); if (fail) throw new Error(fail);
    const f = new VideoFrame(c, {timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps)}); enc.encode(f, {keyFrame: i === from || (i - from) % (fps * 2) === 0}); f.close();
    while (enc.encodeQueueSize > 2 && !fail) await wait(2); await up.room(); if (i % 8 === 7) await wait(4); // 给别的程序留点空
  }
  await enc.flush(); enc.close(); if (fail) throw new Error(fail); if (list.length !== to - from) throw new Error(`少了 ${to - from - list.length} 张`);
  await up.done(); await index(name + '.json', {codec: cfg.codec, desc, list}); return list.length; // 有了 json 才算这一段录完
}
export async function sound({seconds, cues, name}) {
  const rate = 48000; let cfg = null; for (const c of [{codec: 'mp4a.40.2', bitrate: 192000}, {codec: 'opus', bitrate: 160000}]) { const a = {...c, sampleRate: rate, numberOfChannels: 2}; try { if (typeof AudioEncoder !== 'undefined' && (await AudioEncoder.isConfigSupported(a)).supported) { cfg = a; break } } catch {} } if (!cfg) return null;
  const pcm = await KITAPI.mixdown(cues, seconds), up = uploader(name + '.bin'), list = []; let peak = 0, fail = null, meta = null; for (const v of pcm) peak = Math.max(peak, Math.abs(v));
  const enc = new AudioEncoder({error: e => fail = String(e.message || e), output: (k, m) => { const b = new Uint8Array(k.byteLength); k.copyTo(b); list.push([k.type === 'key' ? 1 : 0, k.timestamp, k.duration, b.length]); up.add(b); if (m?.decoderConfig) meta = {codec: m.decoderConfig.codec, sampleRate: m.decoderConfig.sampleRate, numberOfChannels: m.decoderConfig.numberOfChannels, desc: bytesOf(m.decoderConfig.description)} }}); enc.configure(cfg);
  const step = 4800; for (let i = 0; i < pcm.length / 2; i += step) { const len = Math.min(step, pcm.length / 2 - i), d = new AudioData({format: 'f32', sampleRate: rate, numberOfFrames: len, numberOfChannels: 2, timestamp: Math.round(i * 1e6 / rate), data: pcm.slice(i * 2, (i + len) * 2)}); enc.encode(d); d.close(); if (enc.encodeQueueSize > 40) await wait(2) }
  await enc.flush(); enc.close(); if (fail) throw new Error(fail); await up.done(); await index(name + '.json', {codec: cfg.codec, meta, peak, list}); return {codec: cfg.codec, peak};
}
// 放回去验一遍：能解、时长对、抽几张不是黑的
export async function verify(src) {
  const v = document.createElement('video'); v.muted = true; v.preload = 'auto'; v.src = src; await Promise.race([new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('导出的视频打不开')) }), wait(60000).then(() => { throw new Error('导出的视频一分钟还没读出来') })]);
  const c = new OffscreenCanvas(64, 64), x = c.getContext('2d'), means = []; for (const k of [.02, .3, .6, .95]) { const seen = new Promise(r => v.onseeked = r); v.currentTime = v.duration * k; await Promise.race([seen, wait(30000)]); x.drawImage(v, 0, 0, 64, 64); const d = x.getImageData(0, 0, 64, 64).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; means.push(Math.round(s / 64 / 64 / 3)) }
  return {seconds: v.duration, w: v.videoWidth, h: v.videoHeight, means};
}
