# IMS storefront rollout

The legacy storefront remains active unless IMS_STOREFRONT=true. Use the paired frontend build with VITE_IMS_STOREFRONT=true. Set STOREFRONT_API_ORIGIN to the public HTTPS API origin without a path. Set IMS_MONGODB_URI only in the backend secret store, with the IMS database name included. MONGO_URI continues to identify the storefront database. Both databases must support MongoDB transactions.

1. Deploy Phase 2 and match old listings, redirects, reviews and images before switching traffic. Verify published records have valid parent categories, prices, unique slugs and a cover. Compare the published count against the staged shop. An empty published set produces an empty shop.
2. Test on staging with separate database copies. Exercise checkout, order history, coupons, sold-out controls and deletion. Confirm media URLs load from the public API. Disable legacy product editing in operational workflows. The public mode rejects legacy catalog writes.
3. Switch both services together. Purge cached homepage and feed responses. Check the homepage, search, product pages, sitemap and feed. Each relevant request refreshes the isolated imsPublic collections. Open pages require a reload. Unavailable IMS reads return 503.
4. To revert, pause checkout, reconcile new website orders and inventory, then switch both flags off and rebuild/restart. The original storefront collections remain separate.

## Stock reservations

The IMS websiteReservations collection uses the storefront order ID. Confirmed rows indicate an order was saved. Released rows indicate an unsuccessful save that restored stock. If a process stops between database operations, a reserved row can remain. Compare aged reserved rows against storefront orders by ID before resolving. Never blindly restore a reservation for a saved order. Cancellation and return adjustments are separate from the initial deduction. The legacy order bridge is skipped in IMS mode.

## Tests

Run node --test services/imsCatalog.test.cjs services/imsRoutes.test.cjs with the backend dependencies, supertest and mongodb-memory-server available. The tests use disposable local replica sets and a MongoDB 7.0.24 binary.
