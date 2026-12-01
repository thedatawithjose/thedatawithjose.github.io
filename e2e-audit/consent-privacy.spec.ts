import { test, expect, type Page } from '@playwright/test';

const denied = {
  analytics_storage: 'denied',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
};

const granted = {
  analytics_storage: 'granted',
  ad_storage: 'granted',
  ad_user_data: 'granted',
  ad_personalization: 'granted',
};

function consentUpdates(page: Page) {
  return page.evaluate(() => (window.dataLayer ?? [])
    .map(entry => Array.from(entry as ArrayLike<unknown>))
    .filter(([command, action]) => command === 'consent' && action === 'update')
    .map(([, , choices]) => choices));
}

function cookieDialog(page: Page) {
  return page.getByRole('dialog', { name: 'Cookie Preferences' });
}

async function navigateFromHeader(page: Page, name: string) {
  const menu = page.getByRole('button', { name: 'Open navigation menu' });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole('navigation', { name: /main navigation|mobile navigation/i })
    .getByRole('link', { name, exact: true }).click();
}

async function navigateToPortfolio(page: Page) {
  await navigateFromHeader(page, 'Portfolio');
  await expect(page).toHaveURL(/\/portfolio\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Portfolio');
}

async function interceptGoogleTag(page: Page) {
  const requests: string[] = [];
  await page.route('https://www.googletagmanager.com/gtag/js?**', route => {
    requests.push(route.request().url());
    return route.fulfill({ contentType: 'application/javascript', body: '// Mocked Google tag' });
  });
  return requests;
}

for (const stringValue of ['false', 'true']) {
  test(`legacy "${stringValue}" strings send no Google request before a valid choice`, async ({ page }) => {
    const requests = await interceptGoogleTag(page);
    await page.addInitScript(value => {
      localStorage.setItem('cookie-consent', JSON.stringify({ analytics: value, marketing: value }));
    }, stringValue);
    await page.goto('/');
    const dialog = cookieDialog(page);
    await expect(dialog).toBeVisible();
    expect(await consentUpdates(page)).toEqual([]);
    expect(requests).toEqual([]);
    await expect(page.locator('script[src*="googletagmanager.com"]')).toHaveCount(0);

    await dialog.getByRole('button', { name: 'Accept All' }).click();
    await expect(dialog).toHaveCount(0);
    expect(await consentUpdates(page)).toEqual([granted]);
    if (process.env.AUDIT_EXPECT_GA_REQUEST === '1') {
      await expect.poll(() => requests.length).toBe(1);
      await expect(page.locator('#google-analytics-tag[data-initialized]')).toHaveCount(1);
    }
  });
}

test('valid boolean legacy consent migrates and can be withdrawn', async ({ page }) => {
  const requests = await interceptGoogleTag(page);
  await page.addInitScript(() => {
    localStorage.setItem('cookie-consent', JSON.stringify({ analytics: true, marketing: false }));
  });
  await page.goto('/');
  await expect.poll(() => consentUpdates(page)).toEqual([{ ...denied, analytics_storage: 'granted' }]);
  await expect(cookieDialog(page)).toHaveCount(0);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('cookie-preferences') ?? '{}'));
  expect(saved).toMatchObject({ necessary: true, analytics: true, marketing: false });
  if (process.env.AUDIT_EXPECT_GA_REQUEST === '1') await expect.poll(() => requests.length).toBe(1);

  const settings = page.getByRole('button', { name: 'Cookie Settings' });
  await settings.click();
  await cookieDialog(page).getByRole('button', { name: 'Reject All' }).click();
  await expect(cookieDialog(page)).toHaveCount(0);
  await expect(settings).toBeFocused();
  expect((await consentUpdates(page)).at(-1)).toEqual(denied);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('cookie-preferences') ?? '{}')))
    .toMatchObject({ analytics: false, marketing: false });
});

test('a fresh visit can reject and navigate without loading the Google tag', async ({ page }) => {
  const requests = await interceptGoogleTag(page);
  await page.goto('/');
  const dialog = cookieDialog(page);
  await expect(dialog).toBeVisible();
  expect(await consentUpdates(page)).toEqual([]);
  expect(requests).toEqual([]);
  await dialog.getByRole('button', { name: 'Reject All' }).click();
  await expect(dialog).toHaveCount(0);
  await navigateToPortfolio(page);
  expect(requests).toEqual([]);
});

for (const [method, choice] of [
  ['getItem', 'Accept All'],
  ['setItem', 'Accept All'],
  ['setItem', 'Reject All'],
] as const) {
  test(`storage ${method} failure dismisses ${choice} with optional cookies denied`, async ({ page }) => {
    const requests = await interceptGoogleTag(page);
    await page.addInitScript(methodName => {
      const original = Storage.prototype[methodName];
      Object.defineProperty(Storage.prototype, methodName, {
        value(this: Storage, key: string, value: string) {
          if (key === 'cookie-preferences') throw new DOMException('Storage is unavailable', 'SecurityError');
          return Reflect.apply(original, this, [key, value]);
        },
      });
    }, method);

    await page.goto('/');
    const dialog = cookieDialog(page);
    await dialog.getByRole('button', { name: choice }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole('main')).toBeFocused();
    expect(await consentUpdates(page)).toEqual([denied]);
    await navigateToPortfolio(page);
    expect(requests).toEqual([]);
  });
}

test('Escape dismisses the first-visit dialog when the preference write fails', async ({ page }) => {
  const requests = await interceptGoogleTag(page);
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'cookie-preferences') throw new DOMException('Storage is unavailable', 'QuotaExceededError');
      original.call(this, key, value);
    };
  });
  await page.goto('/');
  const dialog = cookieDialog(page);
  await expect(dialog.getByRole('button', { name: 'Reject All' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('main')).toBeFocused();
  expect(await consentUpdates(page)).toEqual([denied]);
  await navigateToPortfolio(page);
  expect(requests).toEqual([]);
});

async function applicationEvents(page: Page) {
  return page.evaluate(() => window.dataLayer
    .map(entry => Array.from(entry as ArrayLike<unknown>))
    .filter(([command]) => command === 'event'));
}

test('consent grants and revocations reach a second tab without tracking after revocation', async ({ context, page }) => {
  const secondTab = await context.newPage();
  await interceptGoogleTag(page);
  await interceptGoogleTag(secondTab);
  await Promise.all([page.goto('/'), secondTab.goto('/')]);
  await expect(cookieDialog(secondTab)).toBeVisible();

  await cookieDialog(page).getByRole('button', { name: 'Accept All' }).click();
  await expect.poll(async () => (await consentUpdates(secondTab)).at(-1)).toEqual(granted);
  await expect(cookieDialog(secondTab)).toHaveCount(0);
  if (process.env.AUDIT_EXPECT_GA_REQUEST === '1') {
    for (const tab of [page, secondTab]) {
      await expect(tab.locator('#google-analytics-tag[data-initialized]')).toHaveCount(1);
    }
  }
  await navigateFromHeader(secondTab, 'About Me');
  await expect(secondTab).toHaveURL(/\/about\/$/);
  await expect.poll(() => applicationEvents(secondTab)).toContainEqual([
    'event', 'page_view', expect.objectContaining({ page_location: expect.stringMatching(/\/about\/$/) }),
  ]);

  await page.getByRole('button', { name: 'Cookie Settings' }).click();
  await cookieDialog(page).getByRole('button', { name: 'Reject All' }).click();
  await expect.poll(async () => (await consentUpdates(page)).at(-1)).toEqual(denied);
  await expect.poll(async () => (await consentUpdates(secondTab)).at(-1)).toEqual(denied);

  for (const tab of [page, secondTab]) {
    const events = await applicationEvents(tab);
    const settings = tab.getByRole('button', { name: 'Cookie Settings' });
    await settings.click();
    await cookieDialog(tab).getByRole('button', { name: 'Preferences', exact: true }).click();
    await expect(tab.getByRole('checkbox', { name: 'Analytics cookies' })).not.toBeChecked();
    await expect(tab.getByRole('checkbox', { name: 'Marketing cookies' })).not.toBeChecked();
    await tab.keyboard.press('Escape');
    await expect(settings).toBeFocused();
    await navigateToPortfolio(tab);
    expect(await applicationEvents(tab)).toEqual(events);
  }
});

async function throwOnConsentStorageOperations(page: Page, methods: ('setItem' | 'removeItem')[]) {
  await page.addInitScript(blockedMethods => {
    const local = window.localStorage;
    for (const method of blockedMethods) {
      const original = Storage.prototype[method];
      Object.defineProperty(Storage.prototype, method, {
        value(this: Storage, key: string, value?: string) {
          if (this === local && key.startsWith('cookie-') && sessionStorage.getItem('audit-block-consent-storage')) {
            sessionStorage.setItem('audit-last-blocked-consent-operation', method);
            throw new DOMException(`Consent storage ${method} is blocked`, 'SecurityError');
          }
          return Reflect.apply(original, this, [key, value]);
        },
      });
    }
  }, methods);
}

for (const blockRemoval of [false, true]) {
  test(`consent stays denied after reload when writing${blockRemoval ? ' and clearing' : ''} fails`, async ({ page }) => {
    const requests = await interceptGoogleTag(page);
    const errors: Error[] = [];
    page.on('pageerror', error => errors.push(error));
    await throwOnConsentStorageOperations(page, blockRemoval ? ['setItem', 'removeItem'] : ['setItem']);
    await page.goto('/');
    await cookieDialog(page).getByRole('button', { name: 'Accept All' }).click();
    await expect.poll(async () => (await consentUpdates(page)).at(-1)).toEqual(granted);
    if (process.env.AUDIT_EXPECT_GA_REQUEST === '1') await expect.poll(() => requests.length).toBe(1);
    await page.evaluate(() => sessionStorage.setItem('audit-block-consent-storage', '1'));
    await page.getByRole('button', { name: 'Cookie Settings' }).click();
    await cookieDialog(page).getByRole('button', { name: 'Reject All' }).click();
    await expect(cookieDialog(page)).toHaveCount(0);
    await expect.poll(async () => (await consentUpdates(page)).at(-1)).toEqual(denied);
    expect(await page.evaluate(() => sessionStorage.getItem('audit-last-blocked-consent-operation')))
      .toBe(blockRemoval ? 'removeItem' : 'setItem');

    const previousRequests = requests.length;
    await page.reload();
    if (!blockRemoval) {
      await expect(cookieDialog(page)).toBeVisible();
      await page.keyboard.press('Escape');
    }
    await expect.poll(async () => (await consentUpdates(page)).at(-1)).toEqual(denied);
    expect(await consentUpdates(page)).toEqual([denied]);
    await expect(cookieDialog(page)).toHaveCount(0);
    if (blockRemoval) {
      await page.evaluate(() => sessionStorage.removeItem('audit-block-consent-storage'));
      await page.reload();
      await expect.poll(async () => (await consentUpdates(page)).at(-1)).toEqual(denied);
      await expect(cookieDialog(page)).toHaveCount(0);
    }
    await navigateToPortfolio(page);
    expect(requests.length).toBe(previousRequests);
    expect(await applicationEvents(page)).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('failed legacy removal leaves consent denied and the page usable after reload', async ({ page }) => {
  const requests = await interceptGoogleTag(page);
  const errors: Error[] = [];
  page.on('pageerror', error => errors.push(error));
  await throwOnConsentStorageOperations(page, ['removeItem']);
  await page.goto('/');
  await expect(cookieDialog(page)).toBeVisible();
  await page.evaluate(() => {
    localStorage.setItem('cookie-consent', JSON.stringify({ analytics: true, marketing: true }));
    sessionStorage.setItem('audit-block-consent-storage', '1');
  });
  await page.reload();
  await expect(cookieDialog(page)).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem('audit-last-blocked-consent-operation'))).toBe('removeItem');
  expect(await consentUpdates(page)).toEqual([]);
  await cookieDialog(page).getByRole('button', { name: 'Reject All' }).click();
  await expect.poll(async () => (await consentUpdates(page)).at(-1)).toEqual(denied);
  await page.reload();
  await expect.poll(async () => (await consentUpdates(page)).at(-1)).toEqual(denied);
  await expect(cookieDialog(page)).toHaveCount(0);
  await navigateToPortfolio(page);
  expect(requests).toEqual([]);
  expect(await applicationEvents(page)).toEqual([]);
  expect(errors).toEqual([]);
});

test('Services contacts Calendly only when the booking link opens the calendar', async ({ context, page }) => {
  const calendlyRequests: string[] = [];
  const bookingUrl = 'https://calendly.com/ajtradingsystems/30min';
  await context.route(/https:\/\/([\w-]+\.)?calendly\.com\//, route => {
    const url = route.request().url();
    calendlyRequests.push(url);
    if (url !== bookingUrl) return route.abort();
    return route.fulfill({ contentType: 'text/html', body: '<h1>Calendly booking calendar</h1>' });
  });

  await page.goto('/services/');
  await cookieDialog(page).getByRole('button', { name: 'Reject All' }).click();
  const booking = page.getByRole('main').getByRole('link', { name: /Book a Discovery Call/i });
  await expect(booking).toHaveAttribute('href', bookingUrl);
  await booking.scrollIntoViewIfNeeded();
  await expect(booking).toBeVisible();
  await expect(page.locator('script[src*="calendly.com"]')).toHaveCount(0);
  expect(calendlyRequests).toEqual([]);

  const [calendar] = await Promise.all([page.waitForEvent('popup'), booking.click()]);
  await expect(calendar).toHaveURL(bookingUrl);
  await expect(calendar.getByRole('heading', { name: 'Calendly booking calendar' })).toBeVisible();
  expect(calendlyRequests).toEqual([bookingUrl]);
});
