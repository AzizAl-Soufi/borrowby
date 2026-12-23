// Serve the built site in out/ the way GitHub Pages does, under BASE_PATH.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { root } from './load.mjs';

const out = path.join(root, 'out');
const base = process.env.BASE_PATH ?? '';
const port = Number(process.env.PORT ?? 3000);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json',
};

/** The file for an address, or null. Never leaves out/. */
function find(pathname) {
  if (!pathname.startsWith(`${base}/`)) return null;
  const file = path.join(out, path.normalize(pathname.slice(base.length)));
  if (!file.startsWith(out)) return null;
  const target = pathname.endsWith('/') ? path.join(file, 'index.html') : file;
  return fs.statSync(target, { throwIfNoEntry: false })?.isFile() ? target : null;
}

http.createServer((request, response) => {
  let pathname = '';
  try {
    pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  } catch {}
  const file = find(pathname);
  if (!file && find(`${pathname}/`)) {
    response.writeHead(301, { Location: `${encodeURI(pathname)}/` }).end();
    return;
  }
  const served = file ?? path.join(out, '404.html');
  response.writeHead(file ? 200 : 404, { 'Content-Type': TYPES[path.extname(served)] ?? 'application/octet-stream' });
  fs.createReadStream(served).pipe(response);
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}${base}/`));
