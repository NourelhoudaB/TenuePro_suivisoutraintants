import { getRequestConfig } from 'next-intl/server';
import { cookies } from 'next/headers';

export const SUPPORTED_LOCALES = ['fr', 'en', 'ar'] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];

export default getRequestConfig(async () => {
  const cookieStore = cookies();
  const rawLocale = cookieStore.get('NEXT_LOCALE')?.value ?? 'fr';
  const locale: AppLocale =
    rawLocale === 'ar' ? 'ar' : rawLocale === 'en' ? 'en' : 'fr';

  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});
