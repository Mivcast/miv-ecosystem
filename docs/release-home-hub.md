# Homepage hub production release

Approved local homepage promoted to index.html. Production loads home-hub.js, home-hub.css and home-hub-config.js; experimental pages remain outside the public build.

## Shared administration

Admin > Home e necessidades edits hero copy, plan benefit copy, 1–4 featured resources and the eight categories with their existing need filters and resource references. Existing Products/prices and plan rules remain authoritative for payments and access. The server validates resource references, stable IDs, text sizes, administrator/MFA authorization, same-origin writes and optimistic revisions. ?editar=1 does not enable an editor in production.

homepage_settings contains public presentation data only, with RLS and no anonymous/authenticated table grants. The existing diagnoses API serves the public document and authorized admin actions. No changes to users, purchases, payment providers, existing plans or credit activation.

Priority stars remain private to the account/company in the current browser, as in the approved prototype; they do not change paid permissions or sync between devices.

## Validation

- node --test tests/*.test.cjs: 90 passing tests, including validation, access denial, revision conflicts, public build boundaries, payments and subscriptions.
- tests/home-hub.browser.cjs: shared configuration, all eight categories after loading, local editor disabled, filters/priorities, hero niche, prices, sample report, quick diagnosis, 1440/390/320 layouts, admin editing/category switches and logout. Admin identity and API writes mocked; no live charges.
- Supabase: seeded eight categories/four defaults; RLS enabled; no client table access; compare-and-swap updates and stale revision rejection verified in a rolled-back transaction.
- Existing recurring prices verified: Pro 4790 cents/80 interactions and Premium 9790 cents/300 interactions. No pricing migration.

The monthly report currently assembles existing content and available research; regenerating the report itself does not issue a new AI call. No new monthly report quota, credit promotion or unlimited AI entitlement was introduced. Market channel selections use the existing authenticated/plan-gated research flow, one research request per selected channel.

## Deployment and rollback

Deploy the reviewed release commit to Vercel project prj_Ha7kDwBK6Xk3KlnygJ8KmNVxp4lS under team_ygqcxwuQImHvtu1vaxTLs9Cz. Verify production HTML/assets, public home-config, anonymous denials and public product/plan prices after rollout.

Previous main commit: 8c7a4b0b931a717cf6cc69330ab3f90093e459ab. Previous production deployment observed: dpl_DFgAeB69Kfw71eHg6xq5o4riuinX. Roll back the application to the previous release if needed; retain the additive homepage_settings table to preserve admin edits. No user/payment data must be deleted.

Production verified: https://miv-ecosystem.vercel.app (deployment dpl_49QVtg9Ptfzi3HmzNcQ5c4oWpUae, merge e734b04). All eight categories navigated, public configuration and 29 active products loaded, no page errors or same-origin HTTP errors, 390px mobile layout verified. Anonymous admin/API and direct table access denied. No live payments or billable AI invoked. Migration filenames match Supabase migration history: 20261203130904 and 20261203131206.
