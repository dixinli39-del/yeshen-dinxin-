# NOCTURNE deployment status

Last updated: 2026-12-05

## Supabase production backend

- Project: `nocturne-platform`
- Project ref: `xgazlxlpolskqlqjeiwe`
- Region: `ap-northeast-1` (Tokyo)
- Project status: `ACTIVE_HEALTHY`
- API URL: `https://xgazlxlpolskqlqjeiwe.supabase.co`
- Pricing quote at creation: `$0/month`

Applied migrations:

1. `platform_foundation_202612050001`
2. `optimize_rls_initplan_20261205`

Verified database objects:

- 10 public tables created; RLS enabled on all 10.
- Seven insect role levels seeded.
- Weekly report cron job `nocturne-weekly-reports` active at `0 2 * * 1` (UTC).
- Supabase security, performance, and health checks returned no warning findings after the RLS policy optimization.

The weekly report job only generates reports for users who explicitly enable learning analytics. Cloud progress sync and learning analytics remain separate opt-in permissions.

## Frontend activation gate

The browser config in `js/cloud-config.js` intentionally remains empty. Before enabling it:

1. In Supabase Authentication, set the Site URL to the production site URL.
2. Add the exact production and preview callback URLs to the Redirect URLs allowlist.
3. Verify email signup, email confirmation, login, logout, and session refresh.
4. Test with two accounts and confirm that each account can only access its own profile, consents, events, progress, and reports.

Only then add the Supabase project URL and publishable key to `js/cloud-config.js`. Never put the service-role key or database password in browser code.

## Cloudflare Pages

- Existing Pages hostname: `https://yeshen-1aj.pages.dev`
- GitHub Actions workflow: `.github/workflows/deploy-cloudflare.yml`
- Build output: `dist/`
- Pages project: `yeshen-1aj`
- User confirmed that the repository Actions secret `CLOUDFLARE_ACCOUNT_ID` has been corrected; the secret value is never stored in this file.
- A fresh main-branch commit was created to trigger a new deployment. The workflow result must be checked before claiming the site is live.

## Analytics

PostHog is connected to ChatGPT, but website event ingestion has not been enabled. Before adding analytics to the site, configure the intended PostHog project and ensure only consented, non-sensitive learning events are sent. Never capture source code, passwords, keystrokes, tokens, or private communications.
