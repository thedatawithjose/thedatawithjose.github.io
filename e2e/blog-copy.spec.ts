import { expect, test } from '@playwright/test';

const description = 'Technical articles on quantitative research, trading system development, backtesting, and financial data engineering.';
const tradingCards = [
  {
    slug: 'look-ahead-bias-backtesting',
    excerpt: 'Look-ahead bias is the most common reason a backtest beats live trading. Seven concrete ways it sneaks into Python backtests, with code, and a simple test that catches most of them.',
  },
  {
    slug: 'backtest-data-integrity',
    excerpt: 'A backtest is only as good as its data. The checks I run on historical OHLCV data before trusting any result: missing bars, bad ticks, duplicates, timezones and sessions.',
  },
  {
    slug: 'walk-forward-analysis-python',
    excerpt: "Walk-forward analysis tests whether a strategy's optimisation process works on unseen data. How it works, how to implement it in Python, and how to read the results without fooling yourself.",
  },
];

test('blog index presents the revised hero and engineering section copy', async ({ page }) => {
  await page.goto('/blog/');
  const main = page.getByRole('main');
  await Promise.all([
    ...[
      'Technical Articles & Research',
      'Technical articles on quantitative research, trading system design, backtesting, and financial data workflows.',
      'Quantitative Development',
      'Risk & Execution Systems',
    ].map((copy) => expect.soft(main.getByText(copy, { exact: true })).toBeVisible()),
    expect.soft(main.getByText('Quant Research', { exact: true })).toHaveCount(0),
    expect.soft(main.getByRole('heading', { level: 2, name: 'Data & Software Engineering', exact: true })).toHaveCount(0),
  ]);
});

test('blog index uses the same SEO description for search, social, and Blog JSON-LD', async ({ page }) => {
  await page.goto('/blog/');
  await Promise.all([
    ...['meta[name="description"]', 'meta[property="og:description"]', 'meta[name="twitter:description"]']
      .map((selector) => expect.soft(page.locator(selector)).toHaveAttribute('content', description)),
    expect.soft(await page.locator('script[type="application/ld+json"]').evaluateAll((scripts) =>
      scripts.map((script) => JSON.parse(script.textContent ?? '{}')).find((schema) => schema['@type'] === 'Blog')?.description,
    )).toBe(description),
  ]);
});

test('the first three cards retain their links and match the BlogPosting excerpts', async ({ page }) => {
  await page.goto('/blog/');
  const cards = page.getByRole('main').getByRole('article');
  const blogPosts = await page.locator('script[type="application/ld+json"]').evaluateAll((scripts) =>
    scripts.map((script) => JSON.parse(script.textContent ?? '{}')).find((schema) => schema['@type'] === 'Blog')?.blogPost,
  );

  await Promise.all(tradingCards.map(async ({ slug, excerpt }, index) => {
    const card = cards.nth(index);
    const href = `/blog/${slug}`;
    await expect(card.locator('..')).toHaveAttribute('href', `${href}/`);
    await expect.soft(card.getByText(excerpt, { exact: true })).toBeVisible();
    expect.soft(blogPosts).toContainEqual(expect.objectContaining({
      '@type': 'BlogPosting',
      url: `https://ajtradingsystems.com${href}`,
      description: excerpt,
    }));
  }));

});

test('article detail retains its original excerpt and social description', async ({ page }) => {
  const excerpt = 'Look-ahead bias is the most common reason a backtest beats live trading. Seven concrete ways it sneaks into Python backtests, with code, and a simple test that catches most of them.';
  await page.goto('/blog/look-ahead-bias-backtesting/');
  await expect(page.getByRole('main').getByText(excerpt, { exact: true })).toBeVisible();
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content', excerpt);
});
