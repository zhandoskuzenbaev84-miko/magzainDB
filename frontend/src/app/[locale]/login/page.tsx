import { AuthForm } from '@/features/auth/AuthForm';
import { resolveLocale } from '@/lib/i18n';

export default async function LoginPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: requestedLocale } = await params;
  const locale = resolveLocale(requestedLocale);

  return (
    <main className="mx-auto max-w-7xl px-6 py-12">
      <AuthForm locale={locale} />
    </main>
  );
}
