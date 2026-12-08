import { test, expect } from '@playwright/test';

test('keeps focus in the cookie dialog and restores main focus after rejection', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/');
  const dialog = page.getByRole('dialog', { name: 'Cookie Preferences' });
  const reject = dialog.getByRole('button', { name: 'Reject All' });
  await expect(reject).toBeFocused();
  for (const name of ['Reject All', 'Accept All', 'Preferences']) {
    await expect(dialog.getByRole('button', { name })).toBeInViewport({ ratio: 1 });
  }
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Accept All' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(reject).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('main')).toBeFocused();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('cookie-preferences') ?? '{}').analytics)).toBe(false);
});

test('switches About tabs with the keyboard', async ({ page }) => {
  await page.goto('/about/');
  await page.getByRole('button', { name: 'Reject All' }).click();
  const overview = page.getByRole('tab', { name: 'Overview' });
  await overview.focus();
  await page.keyboard.press('ArrowRight');
  const journey = page.getByRole('tab', { name: 'My Journey' });
  await expect(journey).toBeFocused();
  await expect(journey).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel', { name: 'My Journey' })).toBeVisible();
});

test('Services navigation is distinguishable and keyboard users can leave the mobile menu', async ({ page }, testInfo) => {
  const mobile = testInfo.project.name === 'mobile';
  await page.setViewportSize({ width: mobile ? 390 : 1440, height: 900 });
  await page.goto('/services/');
  await page.getByRole('button', { name: 'Reject All' }).click();

  const main = page.getByRole('main');
  const navigation = page.getByRole('navigation', { name: 'Main navigation', exact: true });
  const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb', exact: true });
  await expect(page.getByRole('navigation')).toHaveCount(3);
  await expect(page.getByRole('navigation', { name: 'Social media' })).toHaveCount(1);
  await expect(page.getByRole('banner').getByRole('navigation')).toHaveCount(1);
  await expect(main.getByRole('navigation', { name: 'Breadcrumb' })).toHaveCount(1);
  await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText('Services');

  await page.getByRole('link', { name: 'Skip to content' }).focus();
  await page.keyboard.press('Enter');
  await expect(main).toBeFocused();

  const services = navigation.getByRole('link', { name: 'Services', exact: true });
  if (!mobile) {
    await expect(services).toHaveAttribute('aria-current', 'page');
    return;
  }

  const trigger = navigation.getByRole('button', { name: /navigation menu/i });
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(services).toHaveAttribute('aria-current', 'page');
  await expect(navigation.getByRole('link', { name: 'Home', exact: true })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(trigger).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(navigation.getByRole('link', { name: 'Home', exact: true })).toBeFocused();
  await navigation.getByRole('link', { name: 'Contact', exact: true }).focus();
  await page.keyboard.press('Tab');
  await expect(breadcrumb.getByRole('link', { name: 'Home', exact: true })).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

test('renders a stable hero without video for reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const videoRequests: string[] = [];
  page.on('request', request => {
    if (/\.(mp4|webm)$/.test(request.url())) videoRequests.push(request.url());
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Reject All' }).click();
  const hero = page.getByRole('heading', { level: 1 });
  await expect(hero).toHaveText(/José Acosta,\s*Quantitative Developer/);
  await expect(page.getByRole('link', { name: 'View Portfolio' }).first()).toBeInViewport();
  await page.waitForTimeout(6600);
  await expect(hero).toHaveText(/José Acosta,\s*Quantitative Developer/);
  await expect(page.locator('video')).toHaveCount(0);
  expect(videoRequests).toEqual([]);
});

test('has a skip target and no horizontal overflow at the four audit widths', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/', '/about/', '/portfolio/', '/contact/', '/blog/']) {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      const rejection = page.getByRole('button', { name: 'Reject All' });
      if (width === 320 && path === '/') await rejection.click();
      await expect(page.getByRole('main')).toHaveCount(1);
      await expect(page.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main-content');
      const metrics = await page.evaluate(() => ({ root: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
      expect(metrics.root, `${path} at ${width}px`).toBeLessThanOrEqual(metrics.client + 1);
    }
  }
});

test('publishes the Blog preview, canonical CV bytes and a single main per sitemap route', async ({ request }) => {
  const sitemap = await request.get('/sitemap.xml');
  const routes = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]).pathname);
  expect(routes).toHaveLength(24);
  for (const route of routes) {
    const response = await request.get(route);
    expect(response.ok(), route).toBe(true);
    expect((await response.text()).match(/<main\b/g), route).toHaveLength(1);
  }
  const blog = await request.get('/blog/');
  const html = await blog.text();
  expect(html).toContain('<link rel="canonical" href="https://ajtradingsystems.com/blog/"');
  const ogImages = [...html.matchAll(/<meta property="og:image" content="([^"]+)"/g)];
  expect(ogImages).toHaveLength(1);
  const image = new URL(ogImages[0][1]);
  expect(image.origin).toBe('https://ajtradingsystems.com');
  expect((await request.get(image.pathname)).ok()).toBe(true);
  const cv = await request.get('/downloads/quant_cv.pdf');
  const alias = await request.get('/Jose_Acosta_Resume.pdf');
  expect((await cv.body()).equals(await alias.body())).toBe(true);
});

test('loads local Inter and keeps Home media out of Contact and Blog requests', async ({ page }) => {
  for (const path of ['/contact/', '/blog/']) {
    const requested: string[] = [];
    const observe = (request: { url(): string }) => requested.push(request.url());
    page.on('request', observe);
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    expect(requested.some(url => url.includes('/_next/static/media/') && url.endsWith('.woff2'))).toBe(true);
    expect(requested.some(url => /fonts\.googleapis\.com|fonts\.gstatic\.com|profile-jose|market-data-hero|\.mp4$/.test(url))).toBe(false);
    page.off('request', observe);
  }
});

test('renders legible computed colors on the Pipeline results', async ({ page }) => {
  await page.goto('/portfolio/financial-data-pipeline/');
  await page.getByRole('button', { name: 'Reject All' }).click();
  for (const label of [
    'Checks required fields, converts timestamps to UTC and rejects invalid datasets',
    'Chronological train/test split: the test set is always later than the training set',
    'Bybit rate limits apply to long histories on small timeframes',
  ]) {
    const contrast = await page.getByText(label, { exact: true }).evaluate(element => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const context = canvas.getContext('2d')!;
      const box = element.parentElement!;
      const base = box.parentElement!.parentElement!;
      context.fillStyle = getComputedStyle(base).backgroundColor;
      context.fillRect(0, 0, 1, 1);
      context.fillStyle = getComputedStyle(box).backgroundColor;
      context.fillRect(0, 0, 1, 1);
      const background = context.getImageData(0, 0, 1, 1).data;
      context.fillStyle = getComputedStyle(element).color;
      context.fillRect(0, 0, 1, 1);
      const foreground = context.getImageData(0, 0, 1, 1).data;
      const luminance = ([r, g, b]: Uint8ClampedArray) => {
        const linear = (v: number) => v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4;
        return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
      };
      const levels = [luminance(background), luminance(foreground)].sort((a, b) => b - a);
      return (levels[0] + 0.05) / (levels[1] + 0.05);
    });
    expect(contrast, label).toBeGreaterThanOrEqual(4.5);
  }
});
