import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const children = [
  spawn(process.execPath, ['app.js'], { cwd: path.join(root, 'storefront/backend'), env: { ...process.env, PORT: '3600' }, stdio: 'inherit' }),
  spawn(process.execPath, ['app.js'], { cwd: path.join(root, 'inventory/backend'), env: { ...process.env, PORT: '4000' }, stdio: 'inherit' }),
  spawn(process.execPath, ['gateway.mjs'], { cwd: root, env: { ...process.env, PORT: '8080' }, stdio: 'inherit' }),
];
let stopping = false;
function stop(code = 0) { if (stopping) return; stopping = true; for (const child of children) child.kill(); process.exitCode = code; }
for (const child of children) {
  child.on('error', error => { console.error(error.message); stop(1); });
  child.on('exit', code => { if (!stopping) stop(code || 1); });
}
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
console.log('Open http://localhost:8080/workspace after building both frontends.');
