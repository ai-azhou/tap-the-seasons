// 只给本机自己用的小服务：把工程文件喂给无头浏览器，也收它画好的图。用完就关。
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const mime = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.mp4': 'video/mp4', '.txt': 'text/plain; charset=utf-8'};
export async function serve(root, routes = {}) {
  const real = fs.realpathSync(root);
  const server = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://x'), p = decodeURIComponent(u.pathname);
    const send = (code, type, body) => { res.writeHead(code, {'content-type': type, 'cache-control': 'no-store', 'cross-origin-resource-policy': 'same-origin'}); res.end(body) };
    try {
      for (const [k, f] of Object.entries(routes)) if ((p === k || k.endsWith('/') && p.startsWith(k)) && !(['/out/', '/save/', '/append/'].includes(k) && req.method !== 'POST')) {
        const chunks = []; if (req.method === 'POST') for await (const c of req) chunks.push(c);
        const r = await f({path: p.slice(k.length), query: u.searchParams, body: Buffer.concat(chunks), req});
        return r && r.type ? send(r.code || 200, r.type, r.body) : send(200, mime['.json'], JSON.stringify(r ?? {ok: true}));
      }
      const f = path.join(real, p), inside = path.relative(real, f);
      if (inside.startsWith('..') || path.isAbsolute(inside) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return send(404, mime['.txt'], 'not found');
      // 文件一律边读边发，视频再大也不会一口气读进内存；支持只要其中一段
      const size = fs.statSync(f).size, type = mime[path.extname(f).toLowerCase()] || 'application/octet-stream', head = {'content-type': type, 'cache-control': 'no-store', 'cross-origin-resource-policy': 'same-origin', 'accept-ranges': 'bytes'}, m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
      let a = 0, b = size - 1; if (m && size) { if (m[1]) { a = +m[1]; if (m[2]) b = Math.min(b, +m[2]) } else a = Math.max(0, size - +m[2]); if (a > b) { res.writeHead(416, {'content-range': 'bytes */' + size}); return res.end() } res.writeHead(206, {...head, 'content-range': `bytes ${a}-${b}/${size}`, 'content-length': b - a + 1}) } else res.writeHead(200, {...head, 'content-length': size});
      if (!size) return res.end(); fs.createReadStream(f, {start: a, end: b}).on('error', () => res.destroy()).pipe(res);
    } catch (e) { if (res.headersSent) res.destroy(); else send(500, mime['.txt'], (e.code ? e.code + ' ' : '') + String(e.message || e)) }
  });
  await new Promise((ok, no) => { server.once('error', no); server.listen(routes.port || 0, '127.0.0.1', ok) });
  const url = 'http://127.0.0.1:' + server.address().port;
  return {url, close: () => new Promise(r => { server.closeAllConnections?.(); server.close(r) })};
}
