// Mali poslužitelj za testove i pregled: node test/posluzitelj.mjs [port]
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname, join, normalize} from 'node:path';
import {fileURLToPath} from 'node:url';
const KORIJEN = fileURLToPath(new URL('..', import.meta.url));
const VRSTE = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp'};
export const pokreni = (port = 0, zamjene = {}) => new Promise(r => {
  const s = createServer(async (q, o) => {
    const put = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/\/$/, '/index.html');
    try {
      const t = zamjene[put] ?? await readFile(join(KORIJEN, put));
      o.writeHead(200, {'content-type': VRSTE[extname(put)] || 'application/octet-stream', 'cache-control': 'no-store'}).end(t);
    } catch { o.writeHead(404).end() }
  }).listen(port, '127.0.0.1', () => r({url: `http://127.0.0.1:${s.address().port}/`, stani: () => { s.closeAllConnections(); s.close() }}));
});
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log((await pokreni(+process.argv[2] || 5173)).url);
