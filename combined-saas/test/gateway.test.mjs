import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { once } from 'node:events';
import { mkdtemp, writeFile, mkdir, rm, access } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createGateway, routeFor } from '../gateway.mjs';

test('production builds load through their assigned URL paths', async t => {
  try {
    await access(new URL('../storefront/frontend/dist/index.html', import.meta.url));
    await access(new URL('../inventory/frontend/dist/index.html', import.meta.url));
  } catch { return t.skip('Production builds have not been generated'); }
  const gateway = createGateway();
  gateway.listen(0, '127.0.0.1'); await once(gateway, 'listening');
  t.after(async () => { gateway.closeAllConnections(); await new Promise(resolve => gateway.close(resolve)); });
  const origin = `http://127.0.0.1:${gateway.address().port}`;
  for (const route of ['/shop', '/inventory/finance']) {
    const response = await fetch(origin + route);
    assert.equal(response.status, 200);
    const html = await response.text();
    const scripts = [...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map(match => match[1]);
    assert.ok(scripts.length > 0);
    for (const src of scripts.filter(src => src.startsWith('/'))) {
      if (route.startsWith('/inventory')) assert.ok(src.startsWith('/inventory/'));
      const asset = await fetch(origin + src);
      assert.equal(asset.status, 200, src);
      assert.match(asset.headers.get('content-type'), /javascript/);
    }
  }
});

test('module boundaries do not capture similarly named storefront routes', () => {
  assert.equal(routeFor('/inventory/products'), 'inventory');
  assert.equal(routeFor('/inventory-sale'), 'storefront');
  assert.equal(routeFor('/inventory-api/api/auth/login'), 'inventory-api');
  assert.equal(routeFor('/api/v1/order'), 'storefront-api');
});

test('gateway serves both SPAs and forwards API bodies, queries, and cookies', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'etimad-gateway-'));
  const store = path.join(directory, 'store');
  const inventory = path.join(directory, 'inventory');
  await mkdir(store); await mkdir(inventory);
  await writeFile(path.join(store, 'index.html'), 'storefront');
  await writeFile(path.join(inventory, 'index.html'), 'inventory');
  const upstream = http.createServer(async (req, res) => {
    let body = ''; for await (const chunk of req) body += chunk;
    res.writeHead(200, { 'content-type': 'application/json', 'set-cookie': 'inventory_token=example; HttpOnly; Path=/' });
    res.end(JSON.stringify({ url: req.url, method: req.method, body, cookie: req.headers.cookie }));
  });
  upstream.listen(0, '127.0.0.1'); await once(upstream, 'listening');
  const origin = `http://127.0.0.1:${upstream.address().port}`;
  const gateway = createGateway({ storefrontDist: store, inventoryDist: inventory, storefrontOrigin: origin, inventoryOrigin: origin });
  gateway.listen(0, '127.0.0.1'); await once(gateway, 'listening');
  t.after(async () => {
    gateway.closeAllConnections(); upstream.closeAllConnections();
    await Promise.all([new Promise(resolve => gateway.close(resolve)), new Promise(resolve => upstream.close(resolve))]);
    await rm(directory, { recursive: true, force: true });
  });
  const base = `http://127.0.0.1:${gateway.address().port}`;
  assert.equal(await (await fetch(base + '/shop')).text(), 'storefront');
  assert.equal(await (await fetch(base + '/inventory/finance')).text(), 'inventory');
  assert.equal((await fetch(base + '/inventory/assets/missing.js')).status, 404);
  assert.equal((await fetch(base + '/inventory', { redirect: 'manual' })).headers.get('location'), '/inventory/');
  assert.match(await (await fetch(base + '/workspace')).text(), /Business workspace|BUSINESS WORKSPACE/);
  const response = await fetch(base + '/inventory-api/api/auth/login?check=1', { method: 'POST', headers: { cookie: 'inventory_token=example', 'content-type': 'application/json' }, body: '{"check":true}' });
  assert.match(response.headers.get('set-cookie'), /inventory_token=/);
  assert.deepEqual(await response.json(), { url: '/api/auth/login?check=1', method: 'POST', body: '{"check":true}', cookie: 'inventory_token=example' });
  assert.equal((await (await fetch(base + '/api/v1/product')).json()).url, '/api/v1/product');
  assert.equal((await (await fetch(base + '/health')).json()).status, 'ok');
});
