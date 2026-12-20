# Department journey release — 20 December 2026

Approved local layout is integrated with the existing production app, rather than deploying the isolated prototype runtime.

- Eight departments, illustrated map, dock, side anchors and guided resource hierarchy.
- Central with four circular metrics beside its introduction, eight department indicators, resource shelves, filters and checklist export.
- Native company forms, password controls, subscription manager, purchases and saved reports retained in the new Central.
- Application progress uses authenticated `user_progress` records (`department-v2`), scoped to user and verified company membership. Stable step IDs and independent writes preserve existing diagnostic data.
- New Admin modules retain the existing protected Admin shell and verified administrator/MFA authorization. Shared department configuration uses optimistic revisions.
- Anonymous navigation counters store only day, event, public target and count. No visitor/session/user ID, IP, form values, free text or individual clickstream is stored in those counters. GPC and Do Not Track are honored. Detailed analytics remains consent-gated. Preview hosts do not send these counters.
- Two explicitly identified disposable test accounts removed. Administrator and the account with a potentially real subscription were retained. No subscription cancellation or payment action was performed.

## Persistence and compatibility

Applied additive migrations: `20261220113818_department_journey_settings.sql` and `20261220114806_anonymous_navigation_totals.sql`. RLS enabled and direct anon/authenticated table and RPC grants denied; application endpoints authorize private operations. Existing plans, prices, purchases, diagnosis answers and subscription logic unchanged.

Both migrations were verified against the live database. The application can be rolled back to deployment `dpl_5RVDBRd6txXx9pnzZjn46KEDm7T2`; keep the additive settings/aggregate tables and department progress records to preserve saved work.

## Verification

98 Node tests passed, including cross-account and cross-company progress isolation, invalid states and step IDs, admin authorization, origin checks, optimistic revision conflicts, aggregate event allowlists and removal of personal fields. Frontend-only build and syntax checks passed.

Official domain smoke test: map image loaded at natural width 1920, identity gate, example entry, Marketing environment and Central demo rendered with four circles and eight shelves; mobile 390 px had no horizontal page overflow. Native account controls remained in the Central DOM. No billable AI or live payment operations were triggered. Actual account password changes and new payments were not tested.

The new plan benefit proposal remains a draft. Recurring prices are still PRO 4790 cents and Premium 9790 cents; no quota or entitlement changes were activated.
