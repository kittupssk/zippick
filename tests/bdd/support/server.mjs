// Serves the built site (_site) three ways:
//   /practice/...  no Firebase: orders stay in the browser      /live/...  Firebase emulator      /site/...  exactly as built
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('_site');
const EMULATOR = JSON.stringify({ apiKey: 'x', projectId: 'demo-zippick', authDomain: 'localhost', emulator: true });
const TYPES = { '.html': 'text/html;charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const [, mode, rest] = url.pathname.match(/^\/(practice|live|site)(?:\/(.*))?$/) || [];
  if (url.pathname === '/health') return res.end('ok');
  let file = path.join(ROOT, decodeURIComponent(rest || ''));
  if (mode && file.startsWith(ROOT) && fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    if (!url.pathname.endsWith('/')) return res.writeHead(301, { location: url.pathname + '/' }).end();
    file = path.join(file, 'index.html');
  }
  let status = 200;
  if (!mode || !file.startsWith(ROOT) || !fs.existsSync(file)) { status = 404; file = path.join(ROOT, '404.html'); }
  let body = fs.readFileSync(file);
  if (file.endsWith('.html') && mode !== 'site') {
    body = String(body).replace(/;window\.FB=\{.*?\}/g, mode === 'live' ? `;window.FB=${EMULATOR}` : '');
  }
  res.writeHead(status, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }).end(body);
}).listen(8123, '127.0.0.1');
