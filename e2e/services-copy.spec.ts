import { expect, test, type Locator } from '@playwright/test';

function copy(section: Locator, text: string) {
  return section.getByText(text, { exact: true });
}

test.beforeEach(async ({ page }) => {
  await page.goto('/services/');
  await page.getByRole('dialog').getByText('Reject All', { exact: true }).click();
});

test('hero describes the work and shows three experience and approach cards', async ({ page }) => {
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { level: 1, name: 'Quantitative Development Services' })).toBeVisible();
  await expect(main.getByRole('link', { name: 'Explore Services' })).toHaveAttribute('href', '#services-details');
  await Promise.all([
    ...[
      'Quantitative development for research, backtesting, and trading automation',
      'Trading Experience', 'Since 2018',
      'Validation Approach', 'Walk-Forward & Out-of-Sample',
      'Risk-Aware Design', 'Risk Controls & Monitoring',
    ].map((text) => expect.soft(copy(main, text)).toBeVisible()),
    expect.soft(copy(main, 'Selected Projects')).toHaveCount(0),
    expect.soft(copy(main, 'Years Market Experience')).toHaveCount(0),
  ]);
});

test('strategy and research panels state the agreed assumptions', async ({ page }) => {
  const services = page.locator('#services-details');
  await expect(services.getByRole('button')).toHaveCount(4);
  await expect(services.getByRole('heading', { name: 'Systematic Strategy Development', exact: true })).toBeVisible();
  await Promise.all([
    expect.soft(copy(services, 'Hypothesis-first framing to reduce curve-fitting risk')).toBeVisible(),
    expect.soft(copy(services, 'Designed for agreed asset classes, including futures, FX, crypto, and equities')).toBeVisible(),
    expect(copy(services, 'NumPy')).toBeVisible(),
  ]);

  await services.getByRole('button').and(copy(services, 'Quantitative Research')).click();
  await expect(services.getByRole('heading', { name: 'Quantitative Research & Backtesting', exact: true })).toBeVisible();
  await Promise.all([
    expect.soft(copy(services, 'Execution constraints considered from the beginning of the research process.')).toBeVisible(),
    expect(copy(services, 'Backtrader')).toBeVisible(),
  ]);
});

test('automation and risk selectors open the corresponding panels', async ({ page }) => {
  const services = page.locator('#services-details');
  const automation = services.getByRole('button').nth(2);
  const risk = services.getByRole('button').nth(3);
  await Promise.all([
    expect.soft(automation).toHaveText('Trading Automation'),
    expect.soft(risk).toHaveText('Risk Controls'),
  ]);

  await automation.click();
  await Promise.all([
    expect.soft(services.getByRole('heading', { name: 'Trading Automation & Execution Integration', exact: true })).toBeVisible(),
    expect.soft(copy(services, 'From validated logic to broker-integrated automation')).toBeVisible(),
    expect.soft(copy(services, 'Automation systems that translate validated strategy logic into broker or exchange integrations, with explicit error handling, payload validation, and agreed operational requirements.')).toBeVisible(),
    expect.soft(copy(services, 'Real-time alerting designed to surface operational failures')).toBeVisible(),
    expect(copy(services, 'Broker API integration (e.g., Binance, Tradovate)')).toBeVisible(),
    expect(copy(services, 'WebSockets')).toBeVisible(),
  ]);

  await risk.click();
  await Promise.all([
    expect.soft(services.getByRole('heading', { name: 'Risk Controls & Execution Safeguards', exact: true })).toBeVisible(),
    expect.soft(copy(services, 'Risk controls can be incorporated into the system according to agreed requirements, including position sizing, drawdown limits, execution safeguards, and failure conditions.')).toBeVisible(),
    expect(copy(services, 'PostgreSQL')).toBeVisible(),
  ]);
  await expect.soft(page.getByRole('main').getByText(/capital protection/i)).toHaveCount(0);
});

test('engagement cards keep pricing and scope integration, controls, and monitoring', async ({ page }) => {
  const pricing = page.locator('#pricing');
  await expect(copy(pricing, 'Custom Quote').filter({ visible: true })).toHaveCount(3);
  await expect(copy(pricing, 'Scope dependent')).toHaveCount(3);
  await expect(pricing.getByRole('link', { name: 'Schedule Free Consultation' })).toHaveCount(3);
  await expect(pricing.getByRole('heading', { name: 'Strategy Research Sprint', exact: true })).toBeVisible();
  await Promise.all([
    ...['Strategy Automation Build', 'End-to-End Trading Automation'].map((name) =>
      expect.soft(pricing.getByRole('heading', { name, exact: true })).toBeVisible()),
    expect.soft(pricing.getByRole('heading', { name: 'Engagement Commitments', exact: true })).toHaveCount(3),
    expect.soft(copy(pricing, 'Build & Deploy')).toHaveCount(0),
    ...[
      'Research-to-Automation',
      'Backtesting with agreed transaction cost, slippage, and execution assumptions.',
      'A scoped engagement covering strategy implementation, research, automation, execution integration, and agreed risk controls.',
      'Broker API integration if included in the build scope',
      'Error handling, payload validation, and alerting as agreed',
      'Position sizing, drawdown limits, and execution safeguards as agreed',
      'Broker integration where included in the engagement scope',
      'Risk and exposure controls according to agreed requirements',
      'Monitoring, alerting, and observability as agreed',
      'Comprehensive engagement. Live rollout is a separate decision gated by agreed risk checks and evidence from testing.',
      'Performance & Robustness Review',
      'Review of strategy performance, costs, assumptions, and robustness.',
    ].map((text) => expect.soft(copy(pricing, text)).toBeVisible()),
  ]);
});

test('booking sets expectations for the free discovery call', async ({ page }) => {
  const booking = page.getByRole('heading', { name: 'Ready to Start Your Project?' }).locator('xpath=ancestor::section');
  await expect(booking.getByRole('link', { name: 'Book a Discovery Call' })).toHaveAttribute('href', 'https://calendly.com/ajtradingsystems/30min');
  await expect(copy(booking, '30 minutes to discuss your goals, scope and next steps')).toBeVisible();
  await Promise.all([
    expect.soft(booking.getByRole('heading', { name: 'Project Scoping', exact: true })).toBeVisible(),
    expect.soft(copy(booking, 'Initial observations and possible next steps')).toBeVisible(),
  ]);
});
