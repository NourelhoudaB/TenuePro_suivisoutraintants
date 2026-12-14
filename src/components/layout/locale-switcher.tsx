'use client';

import * as React from 'react';
import { useLocale } from 'next-intl';
import { Globe } from 'lucide-react';

const LOCALES = [
  { code: 'fr', label: 'FR' },
  { code: 'en', label: 'EN' },
  { code: 'ar', label: 'عربي' },
] as const;

export function LocaleSwitcher() {
  const locale = useLocale();
  const [busy, setBusy] = React.useState(false);

  const changeLocale = async (nextLocale: 'fr' | 'en' | 'ar') => {
    if (nextLocale === locale || busy) return;
    setBusy(true);
    try {
      await fetch('/api/locale', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locale: nextLocale }),
      });
      // Full reload ensures <html lang dir="rtl|ltr"> and all Server Components update cleanly
      window.location.reload();
    } catch {
      setBusy(false);
    }
  };

  return (
    <div
      className="inline-flex items-center rounded-md border border-gray-200 bg-white p-0.5 text-xs dark:border-gray-700 dark:bg-gray-900"
      role="group"
      aria-label="Choisir la langue"
    >
      <Globe className="mx-1.5 h-3.5 w-3.5 text-brand-red shrink-0" />
      {LOCALES.map((l) => {
        const active = locale === l.code;
        return (
          <button
            key={l.code}
            type="button"
            disabled={busy}
            onClick={() => changeLocale(l.code)}
            className={`rounded px-2 py-1 font-semibold transition-colors ${
              active
                ? 'bg-brand-red text-white'
                : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800'
            }`}
          >
            {l.label}
          </button>
        );
      })}
    </div>
  );
}
