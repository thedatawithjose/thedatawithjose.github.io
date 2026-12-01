import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('the homepage publishes the approved title in document and social metadata', async ({ page }) => {
  const title = 'José Acosta — Quantitative Developer | AJ Trading Systems';
  const head = page.locator('head');

  await expect(page).toHaveTitle(title);
  await expect(head.locator('meta[property="og:title"]')).toHaveAttribute('content', title);
  await expect(head.locator('meta[name="twitter:title"]')).toHaveAttribute('content', title);
});

test('the homepage retains its canonical URL and descriptions', async ({ page }) => {
  const description = 'José Acosta, Quantitative Developer at AJ Trading Systems. Python, historical backtesting, market data, and trading automation.';
  const head = page.locator('head');

  await expect(head.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://ajtradingsystems.com/');
  await expect(head.locator('meta[name="description"]')).toHaveAttribute('content', description);
  await expect(head.locator('meta[property="og:description"]')).toHaveAttribute('content', description);
  await expect(head.locator('meta[name="twitter:description"]')).toHaveAttribute('content', description);
});

test('the Contact route keeps its own title', async ({ page }) => {
  await page.goto('/contact/');
  await expect(page).toHaveTitle('Contact | AJ Trading Systems');
});

test('the Home hero describes Python systems', async ({ page }) => {
  const hero = page.locator('main section').first();
  await expect.soft(hero.getByText('QUANTITATIVE DEVELOPMENT', { exact: true })).toBeVisible();
  await expect(hero.getByRole('heading', { name: 'José Acosta, Quantitative Developer', exact: true })).toBeVisible();
  await expect(hero.getByText('I build Python systems for quantitative research, market data, backtesting, and trading automation.', { exact: true })).toBeVisible();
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
