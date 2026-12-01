# AJ Trading Systems implementation baseline

Recorded November 28, 2026 against `main` at `69b6dbec0c32d578394c67c7e7d9250fbc12dc95`. GitHub `refs/heads/main` resolved to the same SHA. `git status --porcelain=v1` was empty before implementation. The three linked project checkouts were also clean and matched their remote heads.

| Command | Result |
|---|---|
| `npm ci` | Exit 0. |
| `npm run test:run` | Exit 0. 53 tests passed across seven files. |
| `npx tsc --noEmit --incremental false` | Exit 0. |
| `npm run lint` | Exit 1. 222 errors and 89 warnings. |
| `NEXT_TELEMETRY_DISABLED=1 npm run build` | Exit 1. Turbopack could not download Inter from Google Fonts in this workspace. The recorded GitHub Pages deployment of the exact commit passed. |
| `npm audit --omit=dev --json` | Exit 1. 39 reported entries, including 14 high and 2 critical. |

The audited SHA is the current SHA, so the 26 audit findings remain the implementation baseline. The earlier npm `edgesOut` crash was already corrected in PR #3. `website-audit.yml` uses npm 11 for resolution, but the tested dependency candidate had not been adopted by `main`. The public site uses static export and the publish workflow allowed lint, tests and audit failures to proceed.

Verified external constraints include the unavailable personal employment and credential evidence, the need for a permitted live FormSubmit delivery check, and the requirement to keep all implementation changes local for review.
