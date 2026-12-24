# Deployment and CI checks

Gotchas that neither `astro.config.mjs` nor `wrangler.toml` reveals.

## Build-time environment variables (Cloudflare Pages)

Astro inlines `import.meta.env.PUBLIC_*` at **build time**. Setting a variable in the Cloudflare Pages dashboard changes the project config, not already-built assets, and Deployment details showing a variable does **not** prove the build received it.

- Authoritative signal is the **Build log** line `Build environment variables: (...)`. `(none found)` means the build process got no variables; `nodejs@X` should match `NODE_VERSION` if set.
- Effective proof in production is that the built JS hash changed and contains the value (e.g. `analytics.*.js` contains the `G-...` ID). Same asset hash as a previous deploy means the new value was never inlined.
- When `PUBLIC_GA_MEASUREMENT_ID` is unset, the consent bar stays hidden and no analytics script loads — this is the intended zero-request state, not a bug.
- Avoid triggering rebuilds with `git commit --allow-empty`: an unchanged source tree makes it hard to tell cache reuse from a fresh build. Make a real change or use Dashboard Retry deployment, and read the Build log.

## Reading CI status

- Public Actions HTML (`/winluckybird/spinthewheel/actions`) is often cached; append a cache-busting query (`?t=<unix>`) to see the latest run.
- Anonymous `api.github.com` polling hits 403 rate limits quickly; prefer the HTML page or `gh run list` when authenticated, and don't poll in a tight loop.
- E2E failures now upload `playwright-report/` as an artifact; read that for the failing assertion instead of trying to view sign-in-gated logs.
