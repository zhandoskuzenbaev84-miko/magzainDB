import Link from 'next/link';
import { ProductCard } from '@/components/ProductCard';
import { API_URL } from '@/lib/api';
import { copy, pickLocalizedText, resolveLocale } from '@/lib/i18n';
import type { CategoryItem, ProductItem } from '@/lib/types';

export const dynamic = 'force-dynamic';

async function loadCatalog(): Promise<{ categories: CategoryItem[]; products: ProductItem[] }> {
  try {
    const [catRes, prodRes] = await Promise.all([
      fetch(`${API_URL}/categories`, { cache: 'no-store' }),
      fetch(`${API_URL}/products?limit=8`, { cache: 'no-store' }),
    ]);

    const categories = catRes.ok ? (((await catRes.json()) as { data?: CategoryItem[] }).data ?? []) : [];
    const products = prodRes.ok ? (((await prodRes.json()) as { data?: ProductItem[] }).data ?? []) : [];
    return { categories, products };
  } catch {
    return { categories: [], products: [] };
  }
}

export default async function CatalogPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: requestedLocale } = await params;
  const locale = resolveLocale(requestedLocale);
  const t = copy[locale];
  const { categories, products } = await loadCatalog();

  return (
    <main className="mx-auto max-w-7xl px-6 pb-14 pt-10">
      <div className="rounded-3xl bg-emerald-950 px-8 py-12 text-white md:px-14 md:py-16">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-emerald-300">Bozor marketplace</p>
        <h1 className="max-w-2xl text-4xl font-bold tracking-tight md:text-6xl">{t.tagline}</h1>
        <form className="mt-8 flex max-w-2xl gap-2 rounded-2xl bg-white p-2" action={`/${locale}/search`}>
          <input className="min-w-0 flex-1 rounded-xl px-4 text-slate-900 outline-none" name="q" placeholder={t.search} />
          <button className="rounded-xl bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-700" type="submit">
            {t.searchBtn}
          </button>
        </form>
      </div>

      <section className="pt-12" aria-labelledby="categories-title">
        <h2 className="text-2xl font-bold" id="categories-title">{t.categories}</h2>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {categories.map((category) => (
            <Link
              className="rounded-2xl border border-black/5 bg-white p-5 transition hover:border-emerald-300"
              href={`/${locale}/search?categoryId=${category._id}`}
              key={category._id}
            >
              <p className="font-semibold text-slate-900">{pickLocalizedText(category.name, locale, category.slug)}</p>
            </Link>
          ))}
          {categories.length === 0 && (
            <p className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
              {t.empty}
            </p>
          )}
        </div>
      </section>

      <section className="pt-12" aria-labelledby="featured-title">
        <h2 className="text-2xl font-bold" id="featured-title">{t.featured}</h2>
        {products.length > 0 ? (
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product._id} locale={locale} product={product} />
            ))}
          </div>
        ) : (
          <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-slate-500">
            {t.empty}
          </div>
        )}
      </section>
    </main>
  );
}
