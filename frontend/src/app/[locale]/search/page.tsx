import { ProductCard } from '@/components/ProductCard';
import { API_URL } from '@/lib/api';
import { copy, resolveLocale } from '@/lib/i18n';
import type { ProductItem } from '@/lib/types';

export const dynamic = 'force-dynamic';

async function searchProducts(q?: string, categoryId?: string): Promise<ProductItem[]> {
  try {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (categoryId) params.set('categoryId', categoryId);
    const res = await fetch(`${API_URL}/products?${params.toString()}`, { cache: 'no-store' });
    if (!res.ok) return [];
    const json = (await res.json()) as { data?: ProductItem[] };
    return json.data ?? [];
  } catch {
    return [];
  }
}

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; categoryId?: string }>;
}) {
  const { locale: requestedLocale } = await params;
  const locale = resolveLocale(requestedLocale);
  const { q, categoryId } = await searchParams;
  const t = copy[locale];
  const products = await searchProducts(q, categoryId);

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <form className="mb-8 flex max-w-2xl gap-2 rounded-2xl border border-black/5 bg-white p-2" action={`/${locale}/search`}>
        <input
          className="min-w-0 flex-1 rounded-xl px-4 text-slate-900 outline-none"
          defaultValue={q ?? ''}
          name="q"
          placeholder={t.search}
        />
        <button className="rounded-xl bg-emerald-700 px-5 py-2.5 font-semibold text-white" type="submit">
          {t.searchBtn}
        </button>
      </form>

      {products.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product._id} locale={locale} product={product} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-slate-500">
          {t.empty}
        </div>
      )}
    </main>
  );
}
