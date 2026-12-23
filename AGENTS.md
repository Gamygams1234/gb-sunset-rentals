# Development conventions
Read PROJECT_SPEC.md and TASKS.md first. Respect phase gates. Use npm, strict TypeScript and App Router. Keep business rules in shared services and configuration, use integer cents and America/Los_Angeles. No real sends, secrets or payments. Keep demos noindex. Run lint, typecheck, tests, build and browser checks before marking tasks done.
Use lib/rentals/engine.ts for availability. Keep the fixture, assignments, block reasons and operational limits on the server. Do not trust URL state for reservations. Recheck availability on every future write.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
Use lib/rentals/pricing.ts and recommend.ts for estimates and sizing. Never bill a customer for an inferred end time. Use demo.json for unapproved rate and sizing inputs.
Enforce the business's 100-mile threshold server-side. Unknown routes require review. Keep .mock and .mock-test out of builds and archives. Test mutations in isolated fixtures. Use the same availability engine for admin and customer workflows.
Use lib/rentals/checkout.ts for public booking transitions. Keep checkout customer details out of URLs. Use fictional test data. Phase 5 has no live processing, invoice generation or real customer messaging.


Phase 6 uses lib/sales/service.ts and the shared checkout simulator. Never place administrative notes, full order objects or other customers in private client props. Keep mock email previews local and test price tampering, balances, inventory and expiry in isolated stores.

Use lib/admin/desk.ts for local demo loading, contact grouping and dashboard metrics. Keep owner notes and lead history off customer pages. Run tests/walkthrough.spec.ts with the isolated Playwright store. Never package .mock or session data.
