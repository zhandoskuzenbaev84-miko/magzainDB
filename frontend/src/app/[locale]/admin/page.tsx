import { AdminDashboard } from '@/features/dashboard/AdminDashboard';
import { copy, resolveLocale } from '@/lib/i18n';

export default async function AdminPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: requestedLocale } = await params;
  const locale = resolveLocale(requestedLocale);
  const t = copy[locale];

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <h1 className="mb-6 text-2xl font-bold">{t.adminPanel}</h1>
      <AdminDashboard locale={locale} />
    </main>
  );
}
