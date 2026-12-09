import { test, expect } from '@playwright/test';
async function declineOptionalCookies(page: import('@playwright/test').Page) {
  const reject = page.getByRole('button', {name:'Reject All', exact:true});
  await expect(reject).toBeVisible();
  await reject.click();
  await expect(reject).not.toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('cookie-preferences') || '{}').analytics)).toBe(false);
}
const routes = ['/', '/about/', '/services/', '/portfolio/', '/contact/', '/blog/', '/portfolio/quant-block/', '/portfolio/mean-reversion-ou/', '/portfolio/edgar-sec-parser/', '/portfolio/portfolio-risk-engine/', '/portfolio/financial-data-pipeline/', '/portfolio/moving-average-bot/', '/privacy-policy/', '/terms-of-service/', '/tools/strategy-validation/'];
for (const route of routes) {
  test('route and render ' + route, async ({page}) => {
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    const response = await page.goto(route, {waitUntil:'domcontentloaded'});
    expect(response?.ok()).toBe(true);
    await expect(page.locator('body')).toBeVisible();
    await expect(page.locator('body')).not.toContainText('Application error:');
    await page.waitForTimeout(800);
    expect(errors).toEqual([]);
    const layout = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, viewport: window.innerWidth, offenders: [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > window.innerWidth + 5).slice(0,12).map(e => ({ tag:e.tagName, className:e.getAttribute('class'), right:e.getBoundingClientRect().right })) }));
    expect(layout.width, JSON.stringify(layout)).toBeLessThanOrEqual(layout.viewport + 5);
  });
}
test('strategy assessment, reset and download', async ({page}) => {
  await page.goto('/tools/strategy-validation/');
  await declineOptionalCookies(page);
  await expect(page.locator('fieldset')).toHaveCount(14);
  await page.getByRole('button', {name:'View assessment'}).click();
  await expect(page.getByRole('heading', {name:'INSUFFICIENT EVIDENCE'})).toBeVisible();
  for (const radio of await page.locator('input[value="yes"]').all()) await radio.check();
  await page.getByRole('button', {name:'View assessment'}).click();
  await expect(page.getByRole('heading', {name:'DECLARED CONTROLS COMPLETE'})).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', {name:'Download text report'}).click();
  expect((await download).suggestedFilename()).toBe('strategy-validation-report.txt');
  await page.getByRole('button', {name:'Reset', exact:true}).click();
  await expect(page.getByText('0 of 14 answered', {exact:false})).toBeVisible();
});
test('contact form exposes validation errors and accepts mocked provider success', async ({page}) => {
  await page.route('https://formsubmit.co/ajax/**', route => route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'content-type, accept'},body:JSON.stringify({success:true})}));
  await page.goto('/contact/');
  await declineOptionalCookies(page);
  for (const [id, value, error] of [
    ['name', 'T', 'Name must be at least 2 characters'],
    ['email', 'invalid-email', 'Please enter a valid email address'],
    ['subject', 'Hi', 'Subject must be at least 5 characters'],
    ['message', 'Short', 'Message must be at least 10 characters'],
  ]) {
    const field = page.locator(`#${id}`);
    await expect(field).not.toHaveAttribute('aria-describedby');
    await field.fill(value);
    await expect(field).toHaveAccessibleDescription(error);
  }
  await page.locator('#name').fill('Test User');
  await page.locator('#email').fill('test@example.com');
  await page.locator('#subject').fill('Technical test inquiry');
  await page.locator('#message').fill('This is a mocked browser test of the contact transport.');
  await page.locator('form').filter({has:page.locator('#message')}).locator('button[type="submit"]').click();
  await expect(page.getByText('Message accepted by the contact provider.', {exact:true})).toBeVisible();
});
test('CV and sitemap are served', async ({request}) => {
  const cv = await request.get('/downloads/quant_cv.pdf');
  expect(cv.ok()).toBe(true);
  expect((await cv.body()).subarray(0,4).toString()).toBe('%PDF');
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.ok()).toBe(true);
  expect(await sitemap.text()).toContain('https://ajtradingsystems.com/tools/strategy-validation/');
});
