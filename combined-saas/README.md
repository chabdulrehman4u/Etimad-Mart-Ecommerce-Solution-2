# Etimad Business Suite — initial integration

Separate working copy of the two applications. Original repositories and deployments remain available. Targets etimadmart.com for one business.

## Routes

- `/`: existing customer storefront.
- `/workspace`: shared business module navigation.
- `/inventory/`: inventory, billing, logistics, and finance.
- `/api/v1/`: storefront API.
- `/inventory-api/api/`: inventory API.

Both frontend builds use relative API URLs. Inventory uses a router basename and Vite asset base of `/inventory/`. Its cookie is renamed to `inventory_token` so existing storefront cookies do not collide. Existing credentials and separate databases are retained. This release does not implement shared login, multi-business isolation, or automatic product/order/stock synchronization.

## Setup and checks

Install dependencies with `npm ci` in each of `storefront/frontend`, `storefront/backend`, `inventory/frontend`, and `inventory/backend`.

Keep each backend's `.env` private and configure its own existing MongoDB database and JWT secret. Do not point the two backends at the same database: their Product schemas differ. Database connections are started by the existing applications; local launch can connect to live databases if their copied configuration references them. Use staging database copies for integration testing.

Set `INVENTORY_PUBLIC_URL=https://etimadmart.com/inventory` in the inventory backend for password-reset emails after deployment. Use the staging domain during staging validation. `FRONTEND_URL` remains the origin allowlist setting, without an `/inventory` suffix.

The local frontend dependency folders currently link to the original projects' installed dependencies for validation. For a standalone deployment, install dependencies with `npm ci` in a clean checkout; do not package these local links.

From this directory run `npm run build`, `npm test`, then `npm run start:local`. Open `http://localhost:8080/workspace`. For deployments with separately running backends use `npm start` and set `STOREFRONT_ORIGIN`, `INVENTORY_ORIGIN`, and optionally `PORT`. Upstream origins must be trusted backend origins without path prefixes. Keep internal upstream endpoints private when self-hosting.

## Deployment and rollback

For the confirmed Vercel hosting, follow `VERCEL-DEPLOYMENT.md`. `npm run build:vercel` creates combined static output and API routing using Vercel Build Output API; it requires `INVENTORY_ORIGIN` for the revised inventory backend. A persistent gateway host is not required for this Vercel deployment path. The gateway instructions below apply to the alternative Node hosting path.

The domain has not been changed. Deploy and verify the combined build on a staging hostname first, including logins, permissions, billing, checkout, asset loading, and API availability. Gateway `/health` verifies the gateway only, not database connectivity.

The gateway needs a persistent Node host or equivalent reverse proxy. Existing static Vercel/Netlify hosting alone cannot run this persistent server. Retain the old storefront deployment and record its domain assignment before moving etimadmart.com. Move the domain only after staging checks and current database dumps succeed. Rollback is to restore the prior domain assignment; old deployments remain intact. If shared-data migrations are later introduced, they require a separately tested data rollback procedure.

Filesystem snapshots are in `../.integration-backups/2026-10-11/`, including source history, local configuration, uploads and previously existing database backup files. They are not fresh live database dumps. Dependency directories are excluded. Keep snapshots private.
