import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('the Home hero describes Python systems', async ({ page }) => {
  const hero = page.locator('main section').first();
  await expect(hero.getByText('I build Python systems for market data, historical backtesting, and trading automation.', { exact: true })).toBeVisible();
});

test('the pipeline copy preserves its opening and explains its design goals', async ({ page }) => {
  const main = page.getByRole('main');
  await expect(main.getByText('Backtests are only as good as the data behind them. I build market data pipelines and validation frameworks designed to make research reproducible and data quality explicit.', { exact: true })).toBeVisible();
});

test('Robustness First describes failure modes without promising outcomes', async ({ page }) => {
  const heading = page.getByRole('heading', { name: 'Robustness First', exact: true });
  await expect(heading).toBeVisible();
  await expect(heading.locator('+ p')).toHaveText('Systems designed around failure modes. Explicit quality gates, failure handling, and monitoring are considered before live execution.');
});

test('the About copy describes the portfolio without project counts', async ({ page }) => {
  const main = page.getByRole('main');
  await expect(main.getByText('I build Python tools for market data, historical backtesting, and trading automation. The portfolio includes strategy research and financial data projects.', { exact: true })).toBeVisible();
});

test('the Home call to action asks about real execution constraints', async ({ page }) => {
  await expect(page.getByRole('main').getByText('Ready to build trading systems with real execution constraints in mind?', { exact: true })).toBeVisible();
});
