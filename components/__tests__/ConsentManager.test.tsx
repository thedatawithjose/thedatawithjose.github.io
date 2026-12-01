import { render, renderHook, waitFor, act } from '@testing-library/react';
import ConsentManager, { useConsent } from '../ConsentManager';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { hasAnalyticsConsent, trackEvent } from '../../lib/analytics';

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};

  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value.toString();
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    }
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
});

// Mock gtag
const gtagMock = vi.fn();
Object.defineProperty(window, 'gtag', {
  value: gtagMock,
  writable: true
});

Object.defineProperty(window, 'dataLayer', {
  value: [],
  writable: true
});

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <ConsentManager>{children}</ConsentManager>
);

function commands() {
  return window.dataLayer.map(entry => Array.from(entry as ArrayLike<unknown>));
}

describe('ConsentManager', () => {
  beforeEach(() => {
    localStorageMock.clear();
    window.sessionStorage.clear();
    gtagMock.mockClear();
    window.dataLayer = [];
    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', 'G-AUDITONLY0');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    document.querySelector('#google-analytics-tag')?.remove();
  });

  it('initializes Consent Mode with denied defaults', async () => {
    render(
      <ConsentManager>
        <div>Test</div>
      </ConsentManager>
    );

    await waitFor(() => {
      expect(commands()).toContainEqual(['consent', 'default', {
        'analytics_storage': 'denied',
        'ad_storage': 'denied',
        'ad_user_data': 'denied',
        'ad_personalization': 'denied',
        'wait_for_update': 500
      }]);
    });
  });

  it('reads valid stored preferences correctly', async () => {
    const validPrefs = {
      necessary: true,
      analytics: true,
      marketing: false,
      timestamp: new Date().toISOString(),
      version: '1.0'
    };

    localStorageMock.setItem('cookie-preferences', JSON.stringify(validPrefs));

    const { result } = renderHook(() => useConsent(), { wrapper });

    await waitFor(() => {
      expect(result.current.preferences).toEqual(validPrefs);
      expect(result.current.hasConsent('analytics')).toBe(true);
      expect(result.current.hasConsent('marketing')).toBe(false);
    });
  });

  it('handles corrupted localStorage data', async () => {
    localStorageMock.setItem('cookie-preferences', 'invalid-json');

    const { result } = renderHook(() => useConsent(), { wrapper });

    await waitFor(() => {
      expect(result.current.preferences).toBeNull();
      expect(result.current.isLoading).toBe(false);
    });

    // Should have cleared the corrupted data
    expect(localStorageMock.getItem('cookie-preferences')).toBeNull();
  });

  it.each(['true', 'false', '"true"', '"false"'])('discards ambiguous scalar analytics_consent %s', value => {
    localStorageMock.setItem('analytics_consent', value);
    const { result } = renderHook(() => useConsent(), { wrapper });

    expect(result.current.hasConsent('analytics')).toBe(false);
    expect(result.current.preferences).toBeNull();
    expect(localStorageMock.getItem('analytics_consent')).toBeNull();
    expect(document.querySelector('#google-analytics-tag')).toBeNull();
  });

  it.each([
    ['string false', '{"analytics":"false","marketing":"false"}'],
    ['string true', '{"analytics":"true","marketing":"true"}'],
    ['missing analytics', '{"marketing":true}'],
    ['missing marketing', '{"analytics":true}'],
    ['null marketing', '{"analytics":true,"marketing":null}'],
    ['null record', 'null'],
    ['malformed JSON', '{'],
  ])('denies both flags for legacy %s', (_name, value) => {
    localStorageMock.setItem('cookie-consent', value);
    const { result } = renderHook(() => useConsent(), { wrapper });

    expect(result.current.hasConsent('analytics')).toBe(false);
    expect(result.current.hasConsent('marketing')).toBe(false);
    expect(result.current.preferences).toBeNull();
    expect(localStorageMock.getItem('cookie-consent')).toBeNull();
    expect(localStorageMock.getItem('cookie-preferences')).toBeNull();
    expect(commands()).toHaveLength(1);
    expect(document.querySelector('#google-analytics-tag')).toBeNull();
  });

  it('does not restore a stale legacy grant after a malformed current record', () => {
    localStorageMock.setItem('cookie-preferences', '{"analytics":true,"marketing":false}');
    localStorageMock.setItem('cookie-consent', '{"analytics":true,"marketing":true}');
    const { result } = renderHook(() => useConsent(), { wrapper });

    expect(result.current.preferences).toBeNull();
    expect(result.current.hasConsent('analytics')).toBe(false);
    expect(localStorageMock.getItem('cookie-consent')).toBeNull();
    expect(document.querySelector('#google-analytics-tag')).toBeNull();
  });

  it('migrates an explicit boolean denial without prompting or loading Google Analytics', () => {
    localStorageMock.setItem('cookie-consent', '{"analytics":false,"marketing":false}');
    const { result } = renderHook(() => useConsent(), { wrapper });

    expect(result.current.preferences).toMatchObject({ analytics: false, marketing: false });
    expect(result.current.shouldShowBanner).toBe(false);
    expect(document.querySelector('#google-analytics-tag')).toBeNull();
  });

  it('migrates old cookie-consent key', async () => {
    const oldConsent = {
      necessary: true,
      analytics: true,
      marketing: true,
      timestamp: new Date().toISOString()
    };

    localStorageMock.setItem('cookie-consent', JSON.stringify(oldConsent));

    const { result } = renderHook(() => useConsent(), { wrapper });

    await waitFor(() => {
      expect(result.current.preferences).not.toBeNull();
      expect(result.current.hasConsent('analytics')).toBe(true);
      expect(result.current.hasConsent('marketing')).toBe(true);
    });

    // Should have migrated to new format
    const stored = localStorageMock.getItem('cookie-preferences');
    expect(JSON.parse(stored ?? '{}')).toMatchObject({ analytics: true, marketing: true });
    expect(document.querySelectorAll('#google-analytics-tag')).toHaveLength(1);

    // Should have removed old key
    expect(localStorageMock.getItem('cookie-consent')).toBeNull();
  });

  it('updates consent and triggers consent mode update', async () => {
    const { result } = renderHook(() => useConsent(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    act(() => {
      result.current.updateConsent({
        necessary: true,
        analytics: true,
        marketing: false
      });
    });

    await waitFor(() => {
      expect(result.current.preferences).not.toBeNull();
      expect(result.current.hasConsent('analytics')).toBe(true);
    });

    // Should have updated consent mode
    expect(commands()).toContainEqual(['consent', 'update', {
      'analytics_storage': 'granted',
      'ad_storage': 'denied',
      'ad_user_data': 'denied',
      'ad_personalization': 'denied'
    }]);

    // Should have saved to localStorage
    const stored = localStorageMock.getItem('cookie-preferences');
    expect(stored).not.toBeNull();
    
    const parsed = JSON.parse(stored!);
    expect(parsed.analytics).toBe(true);
    expect(parsed.marketing).toBe(false);
  });

  it.each(['getItem', 'setItem'] as const)('dismisses the banner and denies all when %s fails', async method => {
    vi.spyOn(localStorageMock, method).mockImplementation(() => {
      throw new Error('Storage is unavailable');
    });
    const { result } = renderHook(() => useConsent(), { wrapper });

    expect(result.current.isLoading).toBe(false);
    await waitFor(() => expect(result.current.shouldShowBanner).toBe(true), { timeout: 2000 });
    act(() => result.current.updateConsent({ necessary: true, analytics: true, marketing: true }));

    expect(result.current.shouldShowBanner).toBe(false);
    expect(result.current.preferences).toMatchObject({ analytics: false, marketing: false });
    expect(hasAnalyticsConsent()).toBe(false);
    expect(document.querySelector('#google-analytics-tag')).toBeNull();
  });

  it('denies a valid migration when legacy cleanup fails', () => {
    localStorageMock.setItem('cookie-consent', '{"analytics":true,"marketing":true}');
    vi.spyOn(localStorageMock, 'removeItem').mockImplementation(() => {
      throw new Error('Storage cleanup is unavailable');
    });
    const { result } = renderHook(() => useConsent(), { wrapper });

    expect(result.current.preferences).toBeNull();
    expect(result.current.hasConsent('analytics')).toBe(false);
    expect(document.querySelector('#google-analytics-tag')).toBeNull();
  });

  it('withdraws vendor and application consent when the old grant cannot be overwritten or removed', () => {
    const { result } = renderHook(() => useConsent(), { wrapper });
    act(() => result.current.updateConsent({ necessary: true, analytics: true, marketing: true }));
    expect(hasAnalyticsConsent()).toBe(true);
    const tag = document.querySelector('#google-analytics-tag');
    expect(tag).not.toBeNull();

    vi.spyOn(localStorageMock, 'setItem').mockImplementation(() => { throw new Error('Read only'); });
    vi.spyOn(localStorageMock, 'removeItem').mockImplementation(() => { throw new Error('Read only'); });
    act(() => result.current.updateConsent({ necessary: true, analytics: false, marketing: false }));

    expect(JSON.parse(localStorageMock.getItem('cookie-preferences') ?? '{}').analytics).toBe(true);
    expect(result.current.hasConsent('analytics')).toBe(false);
    expect(result.current.hasConsent('marketing')).toBe(false);
    expect(commands().at(-1)).toEqual(['consent', 'update', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    }]);

    tag?.dispatchEvent(new Event('load'));
    trackEvent('booking_click');
    expect(commands()).not.toContainEqual(expect.arrayContaining(['config']));
    expect(commands()).not.toContainEqual(expect.arrayContaining(['event']));
  });

  it('shows and hides consent banner correctly', async () => {
    const { result } = renderHook(() => useConsent(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    // Initially should show banner (no stored preferences)
    await waitFor(() => {
      expect(result.current.shouldShowBanner).toBe(true);
    }, { timeout: 2000 });

    // Can manually show banner
    act(() => {
      result.current.showConsentBanner();
    });

    expect(result.current.shouldShowBanner).toBe(true);

    // Can manually hide banner
    act(() => {
      result.current.hideConsentBanner();
    });

    expect(result.current.shouldShowBanner).toBe(false);
  });
});
