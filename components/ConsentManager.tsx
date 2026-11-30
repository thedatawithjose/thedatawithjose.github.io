'use client';

import { createContext, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import { hasAnalyticsConsent, setAnalyticsConsent, trackPageView } from '../lib/analytics';

interface CookiePreferences {
  necessary: boolean;
  analytics: boolean;
  marketing: boolean;
  timestamp: string;
  version?: string;
}

interface ConsentContextType {
  preferences: CookiePreferences | null;
  hasConsent: (type: 'analytics' | 'marketing') => boolean;
  updateConsent: (preferences: Omit<CookiePreferences, 'timestamp' | 'version'>) => void;
  showConsentBanner: () => void;
  hideConsentBanner: () => void;
  shouldShowBanner: boolean;
  isLoading: boolean;
}

const ConsentContext = createContext<ConsentContextType | undefined>(undefined);

export const useConsent = () => {
  const context = useContext(ConsentContext);
  if (!context) {
    throw new Error('useConsent must be used within ConsentManager');
  }
  return context;
};

const STORAGE_KEY = 'cookie-preferences';
const SESSION_DENIAL_KEY = 'cookie-preferences-session-denied';
const LEGACY_COOKIE_KEY = 'cookie-consent';
const LEGACY_ANALYTICS_KEY = 'analytics_consent';
const denied = { necessary: true, analytics: false, marketing: false } as const;

type ConsentChoices = Omit<CookiePreferences, 'timestamp' | 'version'>;

function parseStoredValue(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function hasBooleanChoices(value: unknown): value is Pick<ConsentChoices, 'analytics' | 'marketing'> {
  return typeof value === 'object' && value !== null &&
    'analytics' in value && typeof value.analytics === 'boolean' &&
    'marketing' in value && typeof value.marketing === 'boolean';
}

function isTimestamp(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}

function createPreferences(choices: ConsentChoices): CookiePreferences {
  return { ...choices, timestamp: new Date().toISOString(), version: '1.0' };
}

function parsePreferences(stored: string | null): CookiePreferences | null {
  if (stored === null) return null;
  const value = parseStoredValue(stored);
  if (
    !hasBooleanChoices(value) ||
    !('necessary' in value) || value.necessary !== true ||
    !('timestamp' in value) || !isTimestamp(value.timestamp) ||
    ('version' in value && typeof value.version !== 'string')
  ) return null;

  return {
    necessary: true,
    analytics: value.analytics,
    marketing: value.marketing,
    timestamp: value.timestamp,
    ...('version' in value && typeof value.version === 'string' ? { version: value.version } : {}),
  };
}

function clearStoredPreferences() {
  // Try every key independently, including the current choice if legacy cleanup fails.
  let cleared = true;
  for (const key of [LEGACY_ANALYTICS_KEY, LEGACY_COOKIE_KEY, STORAGE_KEY]) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      cleared = false;
    }
  }
  return cleared;
}

function restorePreferences(): CookiePreferences | null {
  try {
    if (window.sessionStorage.getItem(SESSION_DENIAL_KEY)) return createPreferences(denied);

    const storage = window.localStorage;
    const stored = storage.getItem(STORAGE_KEY);

    if (stored !== null) {
      const preferences = parsePreferences(stored);
      if (preferences) {
        // A read-only store may hold a grant that the visitor could not revoke.
        if (preferences.analytics || preferences.marketing) storage.setItem(STORAGE_KEY, stored);
        return preferences;
      }
      clearStoredPreferences();
      return null;
    }

    const legacy = storage.getItem(LEGACY_COOKIE_KEY);
    // The old scalar flag cannot distinguish a boolean choice from an arbitrary string.
    if (storage.getItem(LEGACY_ANALYTICS_KEY) !== null) {
      clearStoredPreferences();
      return null;
    }
    if (legacy === null) return null;

    const value = parseStoredValue(legacy);
    if (
      !hasBooleanChoices(value) ||
      ('necessary' in value && value.necessary !== true) ||
      ('timestamp' in value && !isTimestamp(value.timestamp))
    ) {
      clearStoredPreferences();
      return null;
    }

    const migrated = createPreferences({ necessary: true, analytics: value.analytics, marketing: value.marketing });
    if ('timestamp' in value && isTimestamp(value.timestamp)) migrated.timestamp = value.timestamp;

    storage.removeItem(LEGACY_COOKIE_KEY);
    storage.setItem(STORAGE_KEY, JSON.stringify(migrated));
    return migrated;
  } catch {
    return null;
  }
}

function savePreferences(choices: ConsentChoices): CookiePreferences {
  const preferences = createPreferences(choices);
  try {
    const storage = window.localStorage;
    // Do not persist an opt-in if the browser cannot read the preference.
    storage.getItem(STORAGE_KEY);
    storage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    if (!clearStoredPreferences()) {
      try {
        window.sessionStorage.setItem(SESSION_DENIAL_KEY, '1');
      } catch {
        // Keep consent denied in memory if both stores are unavailable.
      }
    }
    return createPreferences(denied);
  }

  try {
    window.sessionStorage.removeItem(SESSION_DENIAL_KEY);
  } catch {
    // The explicit choice was saved in local storage.
  }
  return preferences;
}

function loadGoogleAnalytics() {
  const measurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  if (!measurementId || measurementId === 'G-XXXXXXXXXX') return;

  const existing = document.querySelector<HTMLScriptElement>('#google-analytics-tag');
  const script = existing ?? document.createElement('script');

  function initializeTag() {
    if (!hasAnalyticsConsent() || script.dataset.initialized) return;

    script.dataset.initialized = 'true';
    window.gtag('js', new Date());
    window.gtag('config', measurementId, {
      page_title: document.title,
      page_location: window.location.href,
      send_page_view: false,
    });
    trackPageView(window.location.href, document.title);
  }

  if (existing) {
    if (existing.dataset.loaded) initializeTag();
    return;
  }

  script.id = 'google-analytics-tag';
  script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
  script.async = true;
  script.onload = () => {
    script.dataset.loaded = 'true';
    initializeTag();
  };
  script.onerror = () => script.remove();
  document.head.appendChild(script);
}

function applyConsent(choices: ConsentChoices) {
  setAnalyticsConsent(choices.analytics);
  window.gtag('consent', 'update', {
    analytics_storage: choices.analytics ? 'granted' : 'denied',
    ad_storage: choices.marketing ? 'granted' : 'denied',
    ad_user_data: choices.marketing ? 'granted' : 'denied',
    ad_personalization: choices.marketing ? 'granted' : 'denied',
  });
  if (choices.analytics) loadGoogleAnalytics();
}

interface ConsentManagerProps {
  children: ReactNode;
}

export default function ConsentManager({ children }: ConsentManagerProps) {
  const [preferences, setPreferences] = useState<CookiePreferences | null>(null);
  const [showBanner, setShowBanner] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const initialBannerTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    function syncConsent(event: StorageEvent) {
      if (event.key !== STORAGE_KEY && event.key !== null) return;

      let stored: CookiePreferences | null = null;
      try {
        const storage = window.localStorage;
        if (event.storageArea !== storage) return;
        if (!window.sessionStorage.getItem(SESSION_DENIAL_KEY)) {
          // Read the latest value in case another update followed this event.
          stored = parsePreferences(storage.getItem(STORAGE_KEY));
        }
      } catch {
        // A change we cannot read must not leave optional consent enabled.
      }

      const effective = stored ?? createPreferences(denied);
      window.clearTimeout(initialBannerTimer.current);
      setPreferences(effective);
      setShowBanner(false);
      applyConsent(effective);
    }

    function initializeConsent() {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () {
        // eslint-disable-next-line prefer-rest-params -- Match Google's consent command queue format.
        window.dataLayer.push(arguments);
      };
      window.gtag('consent', 'default', {
        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
        wait_for_update: 500,
      });
      setAnalyticsConsent(false);

      const stored = restorePreferences();
      setPreferences(stored);
      setIsLoading(false);
      if (stored) applyConsent(stored);
      else initialBannerTimer.current = window.setTimeout(() => setShowBanner(true), 1000);
    }

    initializeConsent();
    window.addEventListener('storage', syncConsent);
    return () => {
      window.clearTimeout(initialBannerTimer.current);
      window.removeEventListener('storage', syncConsent);
    };
  }, []);

  const hasConsent = (type: 'analytics' | 'marketing') => preferences?.[type] === true;

  const updateConsent = (choices: ConsentChoices) => {
    const effective = savePreferences(choices);
    setPreferences(effective);
    setShowBanner(false);
    applyConsent(effective);
  };

  const showConsentBanner = () => {
    window.clearTimeout(initialBannerTimer.current);
    setShowBanner(true);
  };

  const hideConsentBanner = () => {
    setShowBanner(false);
  };

  const contextValue: ConsentContextType = {
    preferences,
    hasConsent,
    updateConsent,
    showConsentBanner,
    hideConsentBanner,
    shouldShowBanner: showBanner,
    isLoading
  };

  return (
    <ConsentContext.Provider value={contextValue}>
      {children}
    </ConsentContext.Provider>
  );
}
