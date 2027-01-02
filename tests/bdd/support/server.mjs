// Serves the built site (_site) three ways:
//   /practice/...  no Firebase: orders stay in the browser      /live/...  Firebase emulator      /site/...  exactly as built
//   /android/...  like live, for a phone that reaches this computer as 10.0.2.2. ?c= names the scenario's shop.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('_site');
const EMULATOR = JSON.stringify({ apiKey: 'x', projectId: 'demo-zippick', authDomain: 'localhost', emulator: true });
const TYPES = { '.html': 'text/html;charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

const logs = {};
// the same changes that world.ts makes for a browser on this computer: the scenario's shop code, and never closed
const ANDROID = `<script>{let v;Object.defineProperty(window,'SHOP',{get:()=>v,set:s=>{Object.assign(s.wa,{open:0,close:1440,notice:16});v={...s,code:new URLSearchParams(location.search).get('c')}}})}</script>`;

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const log = url.pathname.match(/^\/log\/(\w+)$/);
  if (log) {
    const list = logs[log[1]] ??= [];
    if (req.method === 'POST') list.push({ what: url.searchParams.get('what'), at: Date.now() });
    return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(list));
  }
  const [, mode, rest] = url.pathname.match(/^\/(practice|live|site|android)(?:\/(.*))?$/) || [];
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
    body = String(body).replace(/;window\.FB=\{.*?\}/g, mode === 'practice' ? '' : `;window.FB=${EMULATOR}`);
    if (mode === 'android') body = body.replace('<script>', ANDROID + '<script>');
  }
  if (mode === 'android' && file.endsWith('live.js')) body = String(body).replaceAll('127.0.0.1', '10.0.2.2');
  res.writeHead(status, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }).end(body);
}).listen(8123, '127.0.0.1');
