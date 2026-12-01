import { expect, test } from '@playwright/test';

test('the hero uses dimmed edge-to-edge media behind its links', async ({ page }) => {
  for (const width of [1920, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const hero = page.locator('main section').first();
    const media = hero.locator('[aria-hidden="true"][style*="market-data-hero"]');
    await expect(media).toBeVisible();
    await expect.poll(() => media.evaluate((element) => {
      const section = element.closest('section')!.getBoundingClientRect();
      const background = element.getBoundingClientRect();
      return section.width > 0 && section.height > 0 &&
        background.x === section.x && background.y === section.y &&
        background.width === section.width && background.height === section.height;
    })).toBe(true);
    if (width === 1920) {
      expect((await hero.boundingBox())!.height).toBeGreaterThanOrEqual(630);
      await expect(media).toHaveCSS('background-position', '50% 100%');
    }
    const opacity = await media.evaluate((element) => Number(getComputedStyle(element).opacity));
    expect(opacity).toBeGreaterThan(0);
    expect(opacity).toBeLessThanOrEqual(0.5);
    await expect(hero.locator('video')).toHaveCount(0);
    await hero.getByRole('link', { name: 'View Portfolio' }).click({ trial: true });
  }
});
