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

The existing documented production hostname is `https://yeshen-1aj.pages.dev`.

A GitHub Actions workflow has been added at `.github/workflows/deploy-cloudflare.yml`. It builds the public `dist/` artifact, runs the distribution check, and deploys to the Pages project `yeshen-1aj` on pushes to `main` or manual dispatch.

Required repository Actions secrets:

- `CLOUDFLARE_API_TOKEN`: Cloudflare API token with permission to deploy Cloudflare Pages.
- `CLOUDFLARE_ACCOUNT_ID`: Cloudflare account ID that owns the existing Pages project.

Add these in GitHub repository Settings → Secrets and variables → Actions. The workflow deliberately skips deployment while either secret is absent. This chat session does not have a Cloudflare account connector or an account token, so it cannot create those secrets or directly invoke the Cloudflare deployment API.

## Analytics

PostHog is connected to ChatGPT, but website event ingestion has not been enabled. Before adding analytics to the site, configure the intended PostHog project and ensure only consented, non-sensitive learning events are sent. Never capture source code, passwords, keystrokes, tokens, or private communications.
