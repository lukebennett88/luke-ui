# Visual review

Squint, the visual review app, shows a pull request's screenshot differences.
[Visual regression testing](../../docs/VISUAL_TESTING.md#visual-review-app) explains where a report
comes from and how a pull request links to it. [Deployment](#deployment) covers setup.

- `/?pr=<number>` opens a pull request's report. The comment on the pull request links here.
- `/?source=local` opens the comparison in `.artifacts/visual-regression`. Only the development
  server serves it.
- `/` asks for a pull request number.

## Development

Run these commands from the repository root:

```bash
pnpm test:visual
pnpm run dev:squint
```

`pnpm test:visual` writes the comparison that `http://localhost:5175/?source=local` opens. Set
`VISUAL_REVIEW_LOCAL_DIR` to open a comparison in another directory.

Two build-time variables configure a deployment:

- `VITE_VISUAL_REVIEW_DATA_URL_TEMPLATE` is the origin of a pull request's report, with `{pr}`
  standing for its number. Without it, only the local source loads.
- `VITE_VISUAL_REVIEW_REPOSITORY` is the `owner/name` of the GitHub repository. It defaults to
  `lukebennett88/luke-ui`.

## App

Squint is a TanStack Start app in SPA mode with no server. The build prerenders one shell to
`dist/client/index.html`, and the browser renders every view. `src/routes/index.tsx` is the only
route: the query string picks the view, so links in pull request comments keep working. The router
keeps search values as strings, as the app reads them.

The shell holds no view. The root route wraps its `<Outlet />` in `<ClientOnly>`, so the browser's
first render matches the shell. Without it, React can report a hydration error when the app loads. A
route's `ssr: false` does not help: the client build drops the option.

## Reports

The app reads a report over HTTP: `summary.json`, and one PNG per image at
`diff/<capture id>.<expected|actual|diff>.png`. `src/report/schema.ts` validates that contract with
Zod. The app imports nothing from the scripts that write it.

The app stores viewed progress only in `localStorage`, keyed by repository and capture id. It
compares the saved fingerprint with the capture's `fingerprint` in `summary.json`. A capture stays
viewed in later commits while its images are the same. The Mark viewed button requires a fingerprint
and the development server writes one for each local capture from its images. A report published
before fingerprints existed uses its head commit as the fingerprint, so its captures need marking
again after the next commit.

## Theme

The app has its own theme, so its chrome stays distinct from the screenshots it frames. A Vite
plugin in `vite.plugins.ts` compiles `src/theme/input.ts` and serves it as
`virtual:visual-review-theme.css`. Values the theme has no token for are in
`src/styles/app-tokens.css.ts`.

## Deployment

The app and every report live in one Cloudflare Pages project that takes direct uploads.
`Visual review deploy` deploys the app from `main`. `Visual review publish` deploys each pull
request's report to `https://pr-<number>.<project>.pages.dev`. Reports are public and `noindex`, and
stay up after their pull request closes.

Both workflows skip until `VISUAL_REVIEW_PAGES_PROJECT` is set.

| Setting                                            | Where                                      | Value                                                                |
| -------------------------------------------------- | ------------------------------------------ | -------------------------------------------------------------------- |
| `VISUAL_REVIEW_PAGES_PROJECT`                      | Repository variable                        | The Pages project's name, with production branch `main`              |
| `VISUAL_REVIEW_APP_URL`                            | Repository variable, optional              | The public link origin. Defaults to `https://squint.lukebennett.dev` |
| `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` | Secrets of the `visual-review` environment | A token with Cloudflare Pages edit, and its account id               |

Restrict the `visual-review` environment's deployment branches to `main`, so a workflow edited in a
pull request cannot read its secrets. Renovate does not update the pinned `wranglerVersion`, so
raise it by hand in both workflows.

After you change `VISUAL_REVIEW_APP_URL`, `Visual review publish` uses the new origin the next time
it writes a check or comment. Existing links keep the old origin until then.
