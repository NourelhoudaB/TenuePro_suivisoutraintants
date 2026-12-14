'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import {
  LayoutDashboard,
  Building2,
  ClipboardList,
  Factory,
  Boxes,
  ShieldCheck,
  Banknote,
  BarChart3,
  Bell,
  Settings,
  Menu,
  X,
  LogOut,
  MessageCircle,
  AlertTriangle,
} from 'lucide-react';
import type { UserRole } from '@prisma/client';
import { cn, buildWhatsAppLink } from '@/lib/utils';
import { ROLE_LABELS_FR } from '@/lib/permissions';
import { LocaleSwitcher } from '@/components/layout/locale-switcher';
import { ThemeToggle } from '@/components/layout/theme-toggle';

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

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
  badge?: number;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

export function AppShell({
  user,
  unreadNotifications,
  alertBannerText,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const t = useTranslations();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  // Register PWA service worker
  React.useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  const navGroups: NavGroup[] = React.useMemo(() => {
    const groups: NavGroup[] = [
      {
        title: t('nav.groupOverview'),
        items: [
          {
            href: '/dashboard',
            label: t('nav.dashboard'),
            icon: LayoutDashboard,
            roles: ['ADMIN', 'PRODUCTION_MANAGER', 'QUALITY_CONTROLLER', 'STOREKEEPER', 'ACCOUNTANT'],
          },
          {
            href: '/notifications',
            label: t('nav.notifications'),
            icon: Bell,
            roles: ['ADMIN', 'PRODUCTION_MANAGER', 'QUALITY_CONTROLLER', 'STOREKEEPER', 'ACCOUNTANT'],
            badge: unreadNotifications,
          },
        ],
      },
      {
        title: t('nav.groupOperations'),
        items: [
          {
            href: '/subcontractors',
            label: t('nav.subcontractors'),
            icon: Building2,
            roles: ['ADMIN', 'PRODUCTION_MANAGER', 'QUALITY_CONTROLLER', 'STOREKEEPER', 'ACCOUNTANT'],
          },
          {
            href: '/orders',
            label: t('nav.orders'),
            icon: ClipboardList,
            roles: ['ADMIN', 'PRODUCTION_MANAGER', 'QUALITY_CONTROLLER', 'STOREKEEPER', 'ACCOUNTANT'],
          },
          {
            href: '/production',
            label: t('nav.production'),
            icon: Factory,
            roles: ['ADMIN', 'PRODUCTION_MANAGER', 'QUALITY_CONTROLLER', 'STOREKEEPER'],
          },
        ],
      },
      {
        title: t('nav.groupQualityStock'),
        items: [
          {
            href: '/materials',
            label: t('nav.materials'),
            icon: Boxes,
            roles: ['ADMIN', 'PRODUCTION_MANAGER', 'STOREKEEPER'],
          },
          {
            href: '/quality',
            label: t('nav.quality'),
            icon: ShieldCheck,
            roles: ['ADMIN', 'PRODUCTION_MANAGER', 'QUALITY_CONTROLLER'],
          },
        ],
      },
      {
        title: t('nav.groupFinance'),
        items: [
          {
            href: '/finances',
            label: t('nav.finances'),
            icon: Banknote,
            roles: ['ADMIN', 'ACCOUNTANT', 'PRODUCTION_MANAGER'],
          },
          {
            href: '/reports',
            label: t('nav.reports'),
            icon: BarChart3,
            roles: ['ADMIN', 'PRODUCTION_MANAGER', 'ACCOUNTANT', 'QUALITY_CONTROLLER'],
          },
        ],
      },
      {
        title: t('nav.groupSystem'),
        items: [
          {
            href: '/admin',
            label: t('nav.admin'),
            icon: Settings,
            roles: ['ADMIN'],
          },
        ],
      },
    ];

    return groups
      .map((g) => ({
        ...g,
        items: g.items.filter((item) => item.roles.includes(user.role)),
      }))
      .filter((g) => g.items.length > 0);
  }, [user.role, unreadNotifications, t]);

  const activeNavLabel = React.useMemo(() => {
    for (const group of navGroups) {
      for (const item of group.items) {
        if (pathname === item.href || pathname.startsWith(item.href + '/')) {
          return item.label;
        }
      }
    }
    return t('brand.subtitle');
  }, [navGroups, pathname, t]);

  const whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '21671000000';
  const whatsappUrl = buildWhatsAppLink(
    whatsappNumber,
    'Bonjour Tenue Pro, je vous contacte depuis la plateforme Suivi Sous-traitants.'
  );

  const SidebarContent = ({ onNavigate }: { onNavigate?: () => void }) => (
    <div className="flex h-full flex-col bg-white dark:bg-[#111827]">
      {/* Brand Logo */}
      <div className="flex h-16 items-center gap-3 border-b border-gray-200 px-5 dark:border-gray-800">
        <Link href="/dashboard" onClick={onNavigate} className="flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/tenuepro-logo.svg" alt="Tenue Pro" className="h-7 w-auto" />
        </Link>
      </div>

      {/* Grouped Navigation */}
      <nav
        className="flex-1 overflow-y-auto px-3 py-4 space-y-5"
        aria-label="Navigation principale"
      >
        {navGroups.map((group) => (
          <div key={group.title}>
            <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
              {group.title}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || pathname.startsWith(item.href + '/');
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    className={cn(
                      'flex items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors',
                      active
                        ? 'bg-brand-red text-white shadow-sm'
                        : 'text-gray-700 hover:bg-gray-100 hover:text-gray-950 dark:text-gray-300 dark:hover:bg-gray-800'
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon
                        className={cn(
                          'h-4 w-4 shrink-0',
                          active ? 'text-white' : 'text-gray-400'
                        )}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge && item.badge > 0 ? (
                      <span
                        className={cn(
                          'inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-bold',
                          active
                            ? 'bg-white text-brand-red'
                            : 'bg-brand-red text-white'
                        )}
                      >
                        {item.badge > 9 ? '9+' : item.badge}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Sidebar User Footer */}
      <div className="border-t border-gray-200 p-3 dark:border-gray-800">
        <div className="flex items-center justify-between gap-2 rounded-md bg-gray-50 px-3 py-2.5 dark:bg-gray-800/60">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-gray-900 dark:text-gray-100">
              {user.name}
            </p>
            <p className="truncate text-[11px] text-gray-500">
              {ROLE_LABELS_FR[user.role]}
            </p>
          </div>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="rounded-md p-1.5 text-gray-500 hover:bg-red-50 hover:text-brand-red"
            title={t('nav.logout')}
            aria-label={t('nav.logout')}
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-gray-50/70 dark:bg-[#0b0f19]">
      {/* Signature Tenue Pro Red Announcement / Alert Bar */}
      <div className="sticky top-0 z-40 bg-brand-red text-white px-4 py-1.5 text-center shadow-sm">
        <p className="font-serif text-xs font-bold tracking-wide inline-flex items-center justify-center gap-2">
          {alertBannerText && <AlertTriangle className="h-3.5 w-3.5 shrink-0" />}
          <span>{alertBannerText || t('brand.announcement')}</span>
        </p>
      </div>

      <div className="flex flex-1">
        {/* Desktop Fixed Sidebar */}
        <aside className="hidden lg:block w-60 shrink-0 border-e border-gray-200 bg-white dark:border-gray-800 dark:bg-[#111827] sticky top-7 h-[calc(100vh-1.75rem)]">
          <SidebarContent />
        </aside>

        {/* Mobile Drawer Overlay */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/50"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 w-64 max-w-[80vw] shadow-xl">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Fermer le menu"
                className="absolute end-3 top-4 z-20 rounded-md p-1.5 text-gray-500 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
              <SidebarContent onNavigate={() => setMobileOpen(false)} />
            </div>
          </div>
        )}

        {/* Right Area: Clean Top Header + Content Canvas */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="sticky top-7 z-30 flex h-16 items-center justify-between gap-4 border-b border-gray-200 bg-white/95 backdrop-blur px-4 sm:px-6 dark:border-gray-800 dark:bg-[#111827]/95">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-md p-2 text-gray-700 hover:bg-gray-100 lg:hidden dark:text-gray-200"
                aria-label="Ouvrir le menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-wider text-gray-400 hidden sm:block">
                  {t('brand.name')} • {t('brand.subtitle')}
                </p>
                <h2 className="font-serif text-base sm:text-lg font-bold text-gray-950 truncate dark:text-white">
                  {activeNavLabel}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <LocaleSwitcher />
              <ThemeToggle />
              <Link
                href="/notifications"
                className="relative rounded-md border border-gray-200 p-2 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200"
                aria-label={t('nav.notifications')}
              >
                <Bell className="h-4 w-4" />
                {unreadNotifications > 0 && (
                  <span className="absolute -end-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-red px-1 text-[10px] font-bold text-white">
                    {unreadNotifications > 9 ? '9+' : unreadNotifications}
                  </span>
                )}
              </Link>
            </div>
          </header>

          <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </main>

          <footer className="border-t border-gray-200 bg-white py-3.5 px-6 text-center text-xs text-gray-500 dark:border-gray-800 dark:bg-[#111827]">
            © {new Date().getFullYear()} Tenue Pro Tunisie — Outil interne de suivi des sous-traitants
          </footer>
        </div>
      </div>

      {/* Floating WhatsApp Contact Button */}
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
