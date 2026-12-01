'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useConsent } from './ConsentManager';

export default function CookieConsent() {
  const { shouldShowBanner } = useConsent();
  return shouldShowBanner ? <CookieDialog /> : null;
}

function CookieDialog() {
  const { preferences, updateConsent, hideConsentBanner } = useConsent();
  const dialog = useRef<HTMLDialogElement>(null);
  const reject = useRef<HTMLButtonElement>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [analytics, setAnalytics] = useState(preferences?.analytics ?? false);
  const [marketing, setMarketing] = useState(preferences?.marketing ?? false);

  useLayoutEffect(() => {
    const element = dialog.current;
    const trigger = document.activeElement;
    if (!element) return;
    element.showModal();
    reject.current?.focus();
    return () => {
      element.close();
      if (trigger instanceof HTMLElement && trigger !== document.body && trigger !== document.documentElement && trigger.isConnected) {
        trigger.focus({ preventScroll: true });
      } else {
        document.querySelector<HTMLElement>('#main-content')?.focus({ preventScroll: true });
      }
    };
  }, []);

  function save(nextAnalytics: boolean, nextMarketing: boolean) {
    updateConsent({ necessary: true, analytics: nextAnalytics, marketing: nextMarketing });
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="cookie-preferences-title"
      aria-describedby="cookie-preferences-description"
      onCancel={(event) => {
        event.preventDefault();
        if (preferences) hideConsentBanner();
        else save(false, false);
      }}
      className="fixed inset-x-0 bottom-4 top-auto mx-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-xl border border-gray-200 bg-white p-4 text-gray-900 shadow-xl backdrop:bg-black/60 sm:p-6"
    >
      <h2 id="cookie-preferences-title" className="text-lg font-bold">Cookie Preferences</h2>
      <p id="cookie-preferences-description" className="mt-2 text-sm text-gray-700">
        Necessary cookies are always on. You can choose whether to allow optional cookies.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button ref={reject} type="button" onClick={() => save(false, false)} className="rounded-lg border border-gray-600 px-3 py-2 font-semibold">Reject All</button>
        <button type="button" onClick={() => save(true, true)} className="rounded-lg bg-blue-800 px-3 py-2 font-semibold text-white">Accept All</button>
        <button type="button" aria-expanded={showSettings} aria-controls="cookie-settings-panel" onClick={() => setShowSettings(!showSettings)} className="rounded-lg px-2 py-2 text-sm font-semibold underline">Preferences</button>
      </div>
      <div id="cookie-settings-panel" hidden={!showSettings} className="mt-4 space-y-3 border-t pt-4 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" checked={analytics} onChange={(event) => setAnalytics(event.target.checked)} /> Analytics cookies</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={marketing} onChange={(event) => setMarketing(event.target.checked)} /> Marketing cookies</label>
        <button type="button" onClick={() => save(analytics, marketing)} className="block rounded-lg bg-gray-800 px-3 py-2 font-semibold text-white">Save Preferences</button>
        <Link href="/privacy-policy/" className="inline-block underline" onClick={hideConsentBanner}>Privacy Policy</Link>
      </div>
    </dialog>
  );
}
