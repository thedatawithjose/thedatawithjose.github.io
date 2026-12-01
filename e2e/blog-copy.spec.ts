import { expect, test } from '@playwright/test';

const description = 'Technical articles on quantitative research, trading system development, backtesting, and financial data engineering.';
const tradingCards = [
  {
    slug: 'quantification-data-engineering',
    excerpt: 'Exploring how systematic trading principles such as data integrity, explicit performance requirements, and failure-aware design can improve financial and business data workflows.',
  },
  {
    slug: 'crypto-trading-algorithms',
    excerpt: 'Exploring how Python, systematic strategy rules, and market data processing can be combined to design automated cryptocurrency trading workflows.',
  },
  {
    slug: 'real-time-trading-systems',
    excerpt: 'Exploring how Python and WebSockets can support real-time market data ingestion, message handling, and trading system architecture.',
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
    expect.soft(main.getByRole('heading', { level: 2, name: 'Data & Software Engineering', exact: true })).toBeVisible(),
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

  await expect(cards.nth(3).getByText("The data engineering role has fundamentally transformed. It's no longer about mastering every tool in the modern data stack—it's about delivering business value, ensuring governance, and building strategic partnerships across the organization.", { exact: true })).toBeVisible();
});

test('article detail retains its original excerpt and social description', async ({ page }) => {
  const excerpt = 'Applying the principles of data integrity, measurable latency requirements and operational reliability to financial and business data systems.';
  await page.goto('/blog/quantification-data-engineering/');
  await expect(page.getByRole('main').getByText(excerpt, { exact: true })).toBeVisible();
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content', excerpt);
});
