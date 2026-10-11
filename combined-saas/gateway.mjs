import http from 'node:http';
import https from 'node:https';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain', '.xml': 'application/xml' };

export function routeFor(pathname) {
  if (pathname === '/inventory-api' || pathname.startsWith('/inventory-api/')) return 'inventory-api';
  if (pathname === '/api' || pathname.startsWith('/api/')) return 'storefront-api';
  if (pathname === '/inventory' || pathname.startsWith('/inventory/')) return 'inventory';
  if (pathname === '/workspace' || pathname === '/workspace/') return 'workspace';
  if (pathname === '/health') return 'health';
  return 'storefront';
}

function proxy(req, res, origin, strip = '') {
  const target = new URL(origin);
  const headers = { ...req.headers, host: target.host };
  // Backend cookies require same-origin requests; external CORS is not needed here.
  delete headers.origin;
  const upstream = (target.protocol === 'https:' ? https : http).request({
    protocol: target.protocol, hostname: target.hostname, port: target.port,
    method: req.method, path: req.url.slice(strip.length) || '/', headers,
  }, response => {
    res.writeHead(response.statusCode, response.headers);
    response.pipe(res);
  });
  upstream.setTimeout(30000, () => upstream.destroy(new Error('Upstream timeout')));
  upstream.on('error', () => {
    if (!res.headersSent) res.writeHead(502, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ message: 'Service temporarily unavailable' }));
  });
  req.on('aborted', () => upstream.destroy());
  req.pipe(upstream);
}

async function serve(req, res, directory, pathname) {
  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch { res.writeHead(400); return res.end(); }
  const base = path.resolve(directory);
  let file = path.resolve(base, '.' + decoded);
  if (file !== base && !file.startsWith(base + path.sep)) { res.writeHead(403); return res.end(); }
  let info;
  try { info = await stat(file); } catch {}
  if (!info?.isFile()) {
    if (path.extname(decoded)) { res.writeHead(404); return res.end('Not found'); }
    file = path.join(base, 'index.html');
    try { info = await stat(file); } catch { res.writeHead(503); return res.end('Build the frontend before starting the suite.'); }
  }
  res.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream', 'cache-control': path.extname(file) === '.html' ? 'no-cache' : 'public, max-age=3600' });
  if (req.method === 'HEAD') return res.end();
  const stream = createReadStream(file);
  stream.on('error', () => res.destroy());
  stream.pipe(res);
}

export function createGateway(options = {}) {
  return http.createServer(async (req, res) => {
    try {
      const pathname = new URL(req.url, 'http://localhost').pathname;
      const route = routeFor(pathname);
      if (route === 'inventory-api') return proxy(req, res, options.inventoryOrigin || process.env.INVENTORY_ORIGIN || 'http://127.0.0.1:4000', '/inventory-api');
      if (route === 'storefront-api' || pathname === '/sitemap.xml' || pathname.startsWith('/sitemap') || pathname.startsWith('/product-feed')) return proxy(req, res, options.storefrontOrigin || process.env.STOREFRONT_ORIGIN || 'http://127.0.0.1:3600');
      if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405); return res.end(); }
      if (route === 'health') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ status: 'ok', service: 'etimad-business-suite' })); }
      if (pathname === '/inventory') { res.writeHead(308, { location: '/inventory/' }); return res.end(); }
      if (route === 'workspace') return serve(req, res, path.join(root, 'workspace'), '/index.html');
      const directory = route === 'inventory' ? options.inventoryDist || path.join(root, 'inventory/frontend/dist') : options.storefrontDist || path.join(root, 'storefront/frontend/dist');
      return await serve(req, res, directory, route === 'inventory' ? pathname.slice('/inventory'.length) : pathname);
    } catch { if (!res.headersSent) res.writeHead(500); res.end('Request failed'); }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  createGateway().listen(Number(process.env.PORT || 8080), '0.0.0.0', () => console.log('Etimad suite gateway ready'));
}
