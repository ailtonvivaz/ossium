# Release status

## Source repository

- [x] MIT license, public package metadata, contribution and security docs
- [x] Paid plans, checkout, Selfbot, issue alerts, verified ticks, and Ossistant routes removed
- [x] Remaining profile banners, forum posts, timelines, and Repo Analyzer have no paid entitlement gate
- [x] Fresh source copy installs, generates content, typechecks, and builds locally
- [x] `pnpm verify:cloudflare` passes
- [x] Production dependency audit reports no advisories
- [x] Git history reset to one root commit on `main`; the previous repository was retained as a private archive
- [x] New public repository created with only `main` and no old pull requests
- [x] Gitleaks on the root commit found only two public URL false positives in archived GSoC data
- [x] Project owner confirmed there are no active paid subscribers

## Operator actions before deploying the free-only application

- [ ] Disable old Dodo products and webhook configuration if they are still enabled.
- [ ] Rotate credentials previously exposed in diagnostic output and update Cloudflare secrets.
- [ ] Remove previously published Ossistant DNS-AID records and any old external integrations pointing to removed routes.
- [ ] Review third-party project logos and images for redistribution and trademark rights.
- [ ] Deploy the free-only Worker and smoke-test sign-in, database-backed pages, uploads, email, Repo Analyzer, and the removed routes.
