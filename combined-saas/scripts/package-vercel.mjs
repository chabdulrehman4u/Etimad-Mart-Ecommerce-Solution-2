import { cp, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
function origin(value, name) {
  if (!value) throw new Error(`Set ${name} to the trusted backend origin before packaging.`);
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error(`${name} must be an HTTPS origin without credentials, path, or query.`);
  }
  return url.origin;
}
const storefront = origin(process.env.STOREFRONT_ORIGIN || 'https://etimad-mart-api.onrender.com', 'STOREFRONT_ORIGIN');
const inventory = origin(process.env.INVENTORY_ORIGIN, 'INVENTORY_ORIGIN');
const output = path.join(root, '.vercel/output');
const staticRoot = path.join(output, 'static');
await mkdir(staticRoot, { recursive: true });
await cp(path.join(root, 'storefront/frontend/dist'), staticRoot, { recursive: true });
await cp(path.join(root, 'inventory/frontend/dist'), path.join(staticRoot, 'inventory'), { recursive: true });
await cp(path.join(root, 'workspace'), path.join(staticRoot, 'workspace'), { recursive: true });
const config = {
  version: 3,
  routes: [
    { src: '^/inventory-api/(.*)$', dest: `${inventory}/$1` },
    { src: '^/api/(.*)$', dest: `${storefront}/api/$1` },
    { src: '^/(sitemap[^/]*|product-feed\\.csv)$', dest: `${storefront}/$1` },
    { src: '^/inventory$', status: 308, headers: { Location: '/inventory/' } },
    { src: '^/workspace/?$', dest: '/workspace/index.html' },
    { handle: 'filesystem' },
    { src: '^/inventory/.*\\.[^/]+$', status: 404 },
    { src: '^/inventory/.*$', dest: '/inventory/index.html' },
    { src: '^/.*\\.[^/]+$', status: 404 },
    { src: '^/.*$', dest: '/index.html' }
  ]
};
await writeFile(path.join(output, 'config.json'), JSON.stringify(config, null, 2) + '\n');
console.log('Vercel build output prepared. No deployment performed.');
