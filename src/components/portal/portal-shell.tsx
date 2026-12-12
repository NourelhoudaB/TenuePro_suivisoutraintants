'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { useLocale, useTranslations } from 'next-intl';
import { Globe, LogOut, ClipboardList, Receipt, MessageCircle } from 'lucide-react';
import { cn, buildWhatsAppLink } from '@/lib/utils';

export function PortalShell({
  userName,
  companyName,
  children,
}: {
  userName: string;
  companyName: string;
  children: React.ReactNode;
}) {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations();

  React.useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  const toggleLocale = async () => {
    const next = locale === 'fr' ? 'ar' : 'fr';
    await fetch('/api/locale', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ locale: next }),
    });
    router.refresh();
  };

  const waUrl = buildWhatsAppLink(
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '21671000000',
    `Bonjour Tenue Pro, ici l'atelier ${companyName}.`
  );

  return (
    <div className="min-h-screen flex flex-col bg-gray-50/40 pb-20 sm:pb-6">
      {/* Top Red Bar */}
      <div className="bg-brand-red text-white py-2 px-4 text-center">
        <p className="font-serif text-xs font-bold">{t('brand.announcement')}</p>
      </div>

      {/* Mobile-first Header */}
      <header className="sticky top-0 z-30 border-b border-gray-200 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2">
          <Link href="/portal" className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/tenuepro-logo.svg" alt="Tenue Pro" className="h-7 w-auto" />
          </Link>
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline text-xs font-medium text-gray-600">
              {companyName} ({userName})
            </span>
            <button
              type="button"
              onClick={toggleLocale}
              className={cn(
                'inline-flex items-center gap-1 rounded-md border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-700'
              )}
            >
              <Globe className="h-3.5 w-3.5 text-brand-red" />
              {locale === 'fr' ? 'AR' : 'FR'}
            </button>
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: '/login' })}
              className="rounded-md border border-gray-200 p-2 text-gray-600 hover:text-brand-red"
              aria-label="Déconnexion"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-5">{children}</main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-30 border-t border-gray-200 bg-white sm:hidden">
        <div className="grid grid-cols-3 text-xs font-medium">
          <Link
            href="/portal"
            className="flex flex-col items-center justify-center py-2.5 text-gray-700 hover:text-brand-red"
          >
            <ClipboardList className="h-5 w-5 text-brand-red mb-0.5" />
            {t('portal.myOrders')}
          </Link>
          <Link
            href="/portal#invoices"
            className="flex flex-col items-center justify-center py-2.5 text-gray-700 hover:text-brand-red"
          >
            <Receipt className="h-5 w-5 text-gray-600 mb-0.5" />
            {t('portal.myInvoices')}
          </Link>
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center justify-center py-2.5 text-emerald-700"
          >
            <MessageCircle className="h-5 w-5 mb-0.5" />
            WhatsApp
          </a>
        </div>
      </nav>
    </div>
  );
}
