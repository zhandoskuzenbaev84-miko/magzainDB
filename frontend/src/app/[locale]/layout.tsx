import { notFound } from 'next/navigation';
import { Header } from '@/components/Header';
import { LOCALES, type Locale } from '@/lib/i18n';

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!(LOCALES as readonly string[]).includes(locale)) {
    notFound();
  }

  const resolvedLocale = locale as Locale;

  return (
    <div className="min-h-screen" lang={resolvedLocale}>
      <Header locale={resolvedLocale} />
      {children}
    </div>
  );
}
