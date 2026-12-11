# AJ Trading Systems

This is the portfolio of José Acosta, a Quantitative Developer focused on Python trading systems, backtesting, validation, and financial market data.

**Live site** · [ajtradingsystems.com](https://ajtradingsystems.com/)

## Local development

Use Node.js 22 to match GitHub Actions.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Checks and static build

```bash
npm run lint
npx next typegen
npx tsc --noEmit --incremental false
npm run test:run
npm run build
```

The production build writes the static site to `out/`. To run the browser acceptance checks against the build:

```bash
npx playwright install chromium
npx playwright test --config=playwright.audit.config.ts
```

## Deployment

The [GitHub Actions workflow](.github/workflows/deploy.yml) runs checks on pull requests to `main`. Successful pushes to `main` publish `out/` to GitHub Pages and verify that the live homepage serves the expected commit.
