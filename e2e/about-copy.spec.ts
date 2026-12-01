import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/about/');
});

test('the hero and closing copy describe design goals', async ({ page }) => {
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { level: 1 })).toHaveText("I'm José Acosta, Quantitative Developer");
  await expect(main.getByRole('link', { name: 'View My Work' })).toHaveAttribute('href', '/portfolio/');
  await Promise.all([
    expect.soft(main.getByText('Quantitative Development for Research, Backtesting & Trading Automation', { exact: true })).toBeVisible(),
    expect.soft(main.getByText('Turning trading logic into systematic, testable, and automation-ready systems', { exact: true })).toBeVisible(),
    expect.soft(main.getByText('Failure-Aware Design', { exact: true })).toBeVisible(),
    expect.soft(main.getByText('Failure-aware system design', { exact: true })).toBeVisible(),
    expect.soft(main.getByText('Risk-aware system design', { exact: true })).toBeVisible(),
  ]);
});

test('Overview describes the validation framework and market data work', async ({ page }) => {
  const overview = page.getByRole('tabpanel', { name: 'Overview', exact: true });
  await Promise.all([
    expect.soft(overview.getByText('My approach is deliberately practical: a strategy is not considered robust simply because it produces an attractive backtest. My validation framework considers out-of-sample testing, walk-forward validation, sensitivity analysis, transaction costs, slippage, and execution constraints.', { exact: true })).toBeVisible(),
    expect.soft(overview.getByText('Market data pipelines:', { exact: true })).toBeVisible(),
  ]);
});

test('Core Values states risk and reliability principles without duplicating them', async ({ page }) => {
  await page.getByRole('tab', { name: 'Core Values', exact: true }).click();
  const values = page.getByRole('tabpanel', { name: 'Core Values', exact: true });
  await expect(values.getByRole('heading', { name: 'Validation-First', exact: true }).locator('+ p')).toHaveText('Out-of-sample testing, walk-forward analysis, and sensitivity testing. A backtest is a hypothesis, not a promise.');
  await Promise.all([
    expect.soft(values.getByRole('heading', { name: 'Reliability First', exact: true }).locator('+ p')).toHaveText('Systems designed with capital-at-risk scenarios in mind. Design for failure, instrument everything, define monitoring and recovery requirements.'),
    expect.soft(values.getByRole('heading', { name: 'Risk-Aware', exact: true }).locator('+ p')).toHaveText('Position sizing, drawdown controls, and execution safeguards should be considered part of the system design, not added afterward.'),
    expect.soft(values.getByRole('heading', { name: 'Capital Protection', exact: true })).toHaveCount(0),
    expect.soft(values.getByRole('blockquote')).toHaveText('"Quantitative development is not just about writing strategies. It\'s about building systems that can be researched rigorously, tested honestly, and engineered to operate in the real world. Every backtest should be treated as a hypothesis, every assumption should be questioned, and every system should make its risk assumptions and failure modes explicit. That\'s what drives me every day."'),
  ]);
});

test('Technical Focus retains the tab relationship and describes reliability practices', async ({ page }) => {
  const tab = page.getByRole('tab').and(page.locator('#about-tab-achievements'));
  await tab.click();
  await expect(tab).toHaveAttribute('aria-controls', 'about-panel-achievements');
  const panel = page.getByRole('tabpanel').and(page.locator('#about-panel-achievements'));
  await expect(panel).toHaveAttribute('aria-labelledby', 'about-tab-achievements');
  await Promise.all([
    expect.soft(tab).toHaveAccessibleName('Technical Focus'),
    expect.soft(panel.getByRole('heading', { name: 'Technical Focus', exact: true })).toBeVisible(),
    expect.soft(panel.getByText('Failure-Aware Design', { exact: true }).locator('+ div')).toHaveText('Designing for failure modes and planning recovery'),
    expect.soft(panel.getByText('Monitoring & Observability', { exact: true }).locator('+ div')).toHaveText('Designing instrumentation and defining alerting requirements'),
  ]);
});
