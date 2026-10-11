# Vercel deployment preparation

Existing project: `etimad-mart-ecommerce-solution-2`.
Repository: `chabdulrehman4u/Etimad-Mart-Ecommerce-Solution-2`.
Current root directory: `frontend`.
Production domain: `etimadmart.com`.

The deployed Inventory frontend at `https://etimad-mart-frontend.vercel.app/` embeds API base `https://etimad-mart-ims.vercel.app/api` in its public JavaScript bundle (checked 2026-10-11). Its backend origin is therefore `https://etimad-mart-ims.vercel.app`, even though the currently displayed frontend `VITE_API_URL` setting is blank. This identifies the existing backend; it does not verify the cookie change needed for combined-domain deployment. Preserve that original backend deployment and stage the revised copy separately before switching routing.

The current production project settings have not been changed. The combined source is not yet pushed to GitHub.

## Staging first

1. Publish the combined source on an integration branch, preserving the existing production branch.
2. Create a separate preview project for that branch and set its root directory to `combined-saas`, framework to Other, and leave the Output Directory override disabled. The tracked vercel.json specifies installation and builds; the packaging script emits Vercel Build Output API v3.
3. Deploy the copied inventory backend as a separate staging backend with its own staging database and environment configuration. It contains the `inventory_token` cookie change. The old inventory backend sets `token`, which would conflict with the storefront session if used unchanged.
4. Set `INVENTORY_ORIGIN` on the combined frontend project to the new inventory backend HTTPS hostname, without `/api`. Set `STOREFRONT_ORIGIN` to the storefront backend hostname, without `/api/v1` (default: `https://etimad-mart-api.onrender.com`). Use staging backend/database copies for write tests.
5. Set the inventory backend `FRONTEND_URL` to the combined preview origin for CORS, and `INVENTORY_PUBLIC_URL` to that origin plus `/inventory` for reset emails. Check the storefront backend CORS also allows the preview origin. Production uses `https://etimadmart.com`.
6. Verify both logins, logout, roles, password resets, checkout, stock, billing, and finance. No automatic product/stock synchronization or shared login is implemented by this initial URL integration.

## Production and rollback

Record the existing successful deployment URL/ID and project settings, especially Root Directory `frontend`, before changing anything. Create current live database dumps before migrations. Keep the original standalone inventory deployment available.

After successful staging validation, deploy the combined source and assign `etimadmart.com` to the validated deployment. If using the existing project, change its Root Directory to `combined-saas` only when the source and backend configuration are available. Avoid changing the original Root Directory during preparation.

Rollback restores the previous deployment/domain assignment and the recorded settings. Source snapshots remain in `../.integration-backups/2026-10-11/`; they are not fresh live database backups. Keep backend deployments using the prior database schemas available.

The standalone gateway remains an option for local or persistent Node hosting. Vercel serves the combined static output and proxies APIs using generated routes instead.
