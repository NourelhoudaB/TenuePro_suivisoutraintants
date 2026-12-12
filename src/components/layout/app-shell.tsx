'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { useTranslations, useLocale } from 'next-intl';
import {
  Bell,
  Menu,
  X,
  LogOut,
  Globe,
  MessageCircle,
  AlertTriangle,
} from 'lucide-react';
import type { UserRole } from '@prisma/client';
import { cn, buildWhatsAppLink } from '@/lib/utils';
import { ROLE_LABELS_FR } from '@/lib/permissions';

interface AppShellProps {
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  };
  unreadNotifications: number;
  alertBannerText?: string;
  children: React.ReactNode;
}

export function AppShell({
  user,
  unreadNotifications,
  alertBannerText,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations();
  const locale = useLocale();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  // Register PWA service worker
  React.useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  const navItems = React.useMemo(() => {
    const items = [
      { href: '/dashboard', label: t('nav.dashboard'), roles: ['ADMIN', 'PRODUCTION_MANAGER', 'QUALITY_CONTROLLER', 'STOREKEEPER', 'ACCOUNTANT'] },
      { href: '/subcontractors', label: t('nav.subcontractors'), roles: ['ADMIN', 'PRODUCTION_MANAGER', 'QUALITY_CONTROLLER', 'STOREKEEPER', 'ACCOUNTANT'] },
      { href: '/orders', label: t('nav.orders'), roles: ['ADMIN', 'PRODUCTION_MANAGER', 'QUALITY_CONTROLLER', 'STOREKEEPER', 'ACCOUNTANT'] },
      { href: '/production', label: t('nav.production'), roles: ['ADMIN', 'PRODUCTION_MANAGER', 'QUALITY_CONTROLLER', 'STOREKEEPER'] },
      { href: '/materials', label: t('nav.materials'), roles: ['ADMIN', 'PRODUCTION_MANAGER', 'STOREKEEPER'] },
      { href: '/quality', label: t('nav.quality'), roles: ['ADMIN', 'PRODUCTION_MANAGER', 'QUALITY_CONTROLLER'] },
      { href: '/finances', label: t('nav.finances'), roles: ['ADMIN', 'ACCOUNTANT', 'PRODUCTION_MANAGER'] },
      { href: '/reports', label: t('nav.reports'), roles: ['ADMIN', 'PRODUCTION_MANAGER', 'ACCOUNTANT', 'QUALITY_CONTROLLER'] },
      { href: '/admin', label: t('nav.admin'), roles: ['ADMIN'] },
    ];
    return items.filter((item) => item.roles.includes(user.role));
  }, [user.role, t]);

  const toggleLocale = async () => {
    const nextLocale = locale === 'fr' ? 'ar' : 'fr';
    await fetch('/api/locale', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ locale: nextLocale }),
    });
    router.refresh();
  };

  const whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '21671000000';
  const whatsappUrl = buildWhatsAppLink(
    whatsappNumber,
    'Bonjour Tenue Pro, je vous contacte depuis la plateforme Suivi Sous-traitants.'
  );

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Top Red Announcement / Alert Bar (Tenue Pro signature style) */}
      <div className="bg-brand-red text-white px-4 py-2 text-center">
        <p className="font-serif text-xs sm:text-sm font-bold tracking-wide inline-flex items-center justify-center gap-2">
          {alertBannerText && <AlertTriangle className="h-4 w-4 shrink-0" />}
          <span>{alertBannerText || t('brand.announcement')}</span>
        </p>
      </div>

      {/* Main Header */}
      <header className="sticky top-0 z-30 border-b border-gray-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          {/* Left: Logo */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="rounded-md p-2 text-gray-700 hover:bg-gray-100 lg:hidden"
              aria-label="Menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link href="/dashboard" className="flex items-center gap-2.5 shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/tenuepro-logo.svg"
                alt="Tenue Pro"
                className="h-8 w-auto"
              />
              <span className="hidden xl:inline-block border-s border-gray-200 ps-2.5 text-xs font-medium uppercase tracking-wider text-gray-500">
                {t('brand.subtitle')}
              </span>
            </Link>
          </div>

          {/* Center: Horizontal Serif Semi-Bold Nav */}
          <nav className="hidden lg:flex items-center gap-1 overflow-x-auto" aria-label="Navigation principale">
            {navItems.map((item) => {
              const active = pathname === item.href || pathname.startsWith(item.href + '/');
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'rounded-md px-2.5 py-2 font-serif text-xs xl:text-[13px] font-semibold transition-colors whitespace-nowrap',
                    active
                      ? 'bg-brand-red-light text-brand-red'
                      : 'text-gray-800 hover:bg-gray-50 hover:text-brand-red'
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Language, Alerts, Profile, Logout */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLocale}
              title={locale === 'fr' ? 'Passer en Arabe (RTL)' : 'Passer en Français'}
              className="inline-flex items-center gap-1 rounded-md border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
            >
              <Globe className="h-3.5 w-3.5 text-brand-red" />
              {locale === 'fr' ? 'AR' : 'FR'}
            </button>

            <Link
              href="/notifications"
              className="relative rounded-md border border-gray-200 p-2 text-gray-700 hover:bg-gray-50"
              aria-label={t('nav.notifications')}
            >
              <Bell className="h-4 w-4" />
              {unreadNotifications > 0 && (
                <span className="absolute -end-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-red px-1 text-[10px] font-bold text-white">
                  {unreadNotifications > 9 ? '9+' : unreadNotifications}
                </span>
              )}
            </Link>

            <div className="hidden sm:flex flex-col items-end text-end border-s border-gray-200 ps-3">
              <span className="text-xs font-semibold text-gray-900 leading-tight">
                {user.name}
              </span>
              <span className="text-[11px] text-gray-500 leading-tight">
                {ROLE_LABELS_FR[user.role]}
              </span>
            </div>

            <button
              type="button"
              onClick={() => signOut({ callbackUrl: '/login' })}
              className="rounded-md border border-gray-200 p-2 text-gray-600 hover:border-red-200 hover:bg-red-50 hover:text-brand-red"
              title={t('nav.logout')}
              aria-label={t('nav.logout')}
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileOpen && (
          <nav className="border-t border-gray-200 bg-white px-4 py-3 lg:hidden">
            <div className="grid grid-cols-2 gap-2">
              {navItems.map((item) => {
                const active = pathname === item.href || pathname.startsWith(item.href + '/');
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'rounded-md px-3 py-2 font-serif text-sm font-semibold',
                      active
                        ? 'bg-brand-red-light text-brand-red'
                        : 'text-gray-800 hover:bg-gray-50'
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 bg-gray-50/50 py-4 text-center text-xs text-gray-500">
        © {new Date().getFullYear()} Tenue Pro Tunisie — Outil interne de suivi des sous-traitants
      </footer>

      {/* Floating WhatsApp Contact Button (matching tenuepro.tn) */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contacter Tenue Pro sur WhatsApp"
        className="fixed bottom-5 end-5 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#25D366]"
      >
        <MessageCircle className="h-6 w-6" />
      </a>
    </div>
  );
}
