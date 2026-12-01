import { expect, test, type Locator } from '@playwright/test';

function copy(section: Locator, text: string) {
  return section.getByText(text, { exact: true });
}

test.beforeEach(async ({ page }) => {
  await page.goto('/portfolio/');
  await page.getByRole('dialog').getByText('Reject All', { exact: true }).click();
});

test('hero describes quantitative development and limits portfolio claims', async ({ page }) => {
  const main = page.getByRole('main');
  const featuredCards = main.locator('#featured-projects').getByRole('heading', { level: 3 });
  const featuredStat = copy(main, 'Featured Projects');

  await expect(main.getByRole('heading', { level: 1, name: 'Portfolio Showcase' })).toBeVisible();
  await expect(main.getByRole('link', { name: 'View Projects' })).toHaveAttribute('href', '#featured-projects');
  await Promise.all([
    ...[
      'Quantitative development for trading research, backtesting, and automation.',
      '"From strategy research to financial data infrastructure — each project focuses on explicit assumptions, reproducible workflows, and measurable validation."',
      'Quantitative Development', 'Public Repositories', 'Trading Experience', 'Since 2018',
    ].map((text) => expect.soft(copy(main, text)).toBeVisible()),
    expect.soft(featuredStat).toBeVisible(),
    expect.soft(copy(featuredStat.locator('..'), String(await featuredCards.count()))).toBeVisible(),
    ...['Quant Research', 'Featured & Selected Projects', 'Open source', '4 markets', 'Market Focus', 'Years Market Experience', 'Futures · FX · Crypto · Equities']
      .map((text) => expect.soft(copy(main, text)).toHaveCount(0)),
  ]);
});

test('featured section presents the same three projects with revised topic tags', async ({ page }) => {
  const featured = page.locator('#featured-projects');
  const intro = featured.getByRole('heading', { level: 2 }).locator('..');
  const cards = featured.getByRole('heading', { level: 3 });
  await expect(cards).toHaveText(['Mean Reversion OU Research', 'EDGAR SEC Parser', 'Financial Data Pipeline']);
  for (const [index, slug] of ['mean-reversion-ou', 'edgar-sec-parser', 'financial-data-pipeline'].entries()) {
    await expect(featured.getByRole('link', { name: 'Explore Project →' }).nth(index)).toHaveAttribute('href', `/portfolio/${slug}/`);
  }
  await expect(page.getByRole('heading', { name: 'All Projects', exact: true })).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Ready to Discuss Your Trading System?', exact: true })).toBeHidden();
  await Promise.all([
    ...[
      'Selected projects demonstrating quantitative research, financial data processing, and reproducible engineering workflows.',
      'Quantitative Research', 'Financial Data Engineering', 'Backtesting', 'Data Quality',
    ].map((text) => expect.soft(copy(intro, text)).toBeVisible()),
    expect.soft(intro.getByText(/capital protection/i)).toHaveCount(0),
  ]);
});

test('expertise badges use selected visible card metadata without repeating unresolved claims', async ({ page }) => {
  const main = page.getByRole('main');
  const expertise = main.getByRole('heading', { name: 'Technical Expertise' }).locator('../..');
  const featured = main.locator('#featured-projects');
  const badges = [
    'Python', 'NumPy', 'SciPy', 'Historical backtest', 'PostgreSQL', 'SQLAlchemy', 'ETL', 'Failure isolation', 'Validation checks',
  ];
  await Promise.all([
    expect.soft(copy(expertise, 'Technologies and methods used across selected projects.')).toBeVisible(),
    ...badges.map((text) => expect.soft(copy(featured, text).first()).toBeVisible()),
    ...badges.map((text) => expect.soft(copy(expertise, text).first()).toBeVisible()),
    expect.soft(expertise.locator('h3 + div > div')).toHaveText(badges),
    ...['Maximum likelihood', 'TimescaleDB'].map((text) => expect.soft(copy(featured, text)).toBeVisible()),
  ]);
});

test('failure-aware standard and closing invitation describe practical next steps', async ({ page }) => {
  const main = page.getByRole('main');
  const failureAware = copy(main, 'Failure-aware').locator('..');
  const closing = main.getByRole('heading', { name: 'Ready to Build Something Robust?' }).locator('..');
  await Promise.all([
    expect.soft(copy(failureAware, 'Identify failure modes and define appropriate handling')).toBeVisible(),
    expect.soft(copy(failureAware, 'Fault-Tolerant Design')).toHaveCount(0),
    expect.soft(copy(closing, "Let's discuss your strategy and define a practical path from research and backtesting to trading automation.")).toBeVisible(),
    expect(closing.getByRole('link', { name: 'Discuss Your Project' })).toHaveAttribute('href', '/contact/'),
    expect(closing.getByRole('link', { name: 'View Services' })).toHaveAttribute('href', '/services/'),
  ]);
});
