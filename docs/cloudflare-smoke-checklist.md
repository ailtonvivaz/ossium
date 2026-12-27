# Cloudflare smoke checklist

- [ ] Build with `pnpm build:local` and start with `pnpm start`.
- [ ] Open `/`, `/home`, trending repositories, issues, GSoC, forum, timelines, profiles, and Repo Analyzer.
- [ ] Verify sign-in and configured OAuth callbacks in the target environment.
- [ ] Verify database-backed pages, image uploads, and email using test data.
- [ ] Confirm `/premium`, `/chat`, `/home/bot`, `/home/alerts`, and `/api/checkout` return 404.
- [ ] Run `pnpm verify:cloudflare` before deploying with the intended environment and resources.
