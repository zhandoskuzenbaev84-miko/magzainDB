import { notFound } from 'next/navigation';
import { AddToCartButton } from '@/features/catalog/AddToCartButton';
import { API_URL, resolveMediaUrl } from '@/lib/api';
import { copy, formatMoney, pickLocalizedText, resolveLocale } from '@/lib/i18n';
import type { ProductItem } from '@/lib/types';

export const dynamic = 'force-dynamic';

async function loadProduct(id: string): Promise<ProductItem | null> {
  try {
    const res = await fetch(`${API_URL}/products/${id}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: ProductItem };
    return json.data ?? null;
  } catch {
    return null;
  }
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale: requestedLocale, id } = await params;
  const locale = resolveLocale(requestedLocale);
  const t = copy[locale];
  const product = await loadProduct(id);

  if (!product) {
    notFound();
  }

  const title = pickLocalizedText(product.name, locale, product.sku);
  const description = pickLocalizedText(product.description, locale, '');
  const storeName = typeof product.storeId === 'object' ? product.storeId.name : '';
  const imageUrl = resolveMediaUrl(product.images?.[0]?.url);

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <div className="grid gap-8 rounded-3xl border border-black/5 bg-white p-8 md:grid-cols-2">
        <div className="flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-slate-100 text-slate-400">
          {imageUrl ? <img alt={title} className="h-full w-full object-cover" src={imageUrl} /> : <span>{product.sku}</span>}
        </div>
        <div className="flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            {storeName && <p className="text-sm font-semibold text-emerald-700">{t.store}: {storeName}</p>}
            <h1 className="text-3xl font-bold text-slate-900">{title}</h1>
            <p className="text-2xl font-black text-emerald-800">{formatMoney(product.price, product.currency)}</p>
            <p className="text-sm text-slate-500">
              {product.stockQuantity > 0 ? `${t.inStock}: ${product.stockQuantity}` : t.outOfStock}
            </p>
            {description && <p className="pt-2 text-slate-700">{description}</p>}
          </div>

          <AddToCartButton disabled={product.stockQuantity <= 0} locale={locale} productId={product._id} />
        </div>
      </div>
    </main>
  );
}
