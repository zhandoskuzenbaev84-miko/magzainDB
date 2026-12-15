import Link from 'next/link';
import { resolveMediaUrl } from '@/lib/api';
import { formatMoney, pickLocalizedText, type Locale } from '@/lib/i18n';
import type { ProductItem } from '@/lib/types';

export function ProductCard({ product, locale }: { product: ProductItem; locale: Locale }) {
  const title = pickLocalizedText(product.name, locale, product.sku);
  const storeName = typeof product.storeId === 'object' ? product.storeId.name : '';
  const imageUrl = resolveMediaUrl(product.images?.[0]?.url);

  return (
    <Link
      className="group flex flex-col overflow-hidden rounded-2xl border border-black/5 bg-white transition hover:border-emerald-300 hover:shadow-sm"
      href={`/${locale}/products/${product._id}`}
    >
      <div className="flex aspect-[4/3] items-center justify-center bg-slate-100 text-sm text-slate-400">
        {imageUrl ? (
          <img alt={title} className="h-full w-full object-cover transition group-hover:scale-[1.02]" src={imageUrl} />
        ) : (
          <span>{product.sku}</span>
        )}
      </div>
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          {storeName && <p className="text-xs font-medium text-emerald-700">{storeName}</p>}
          <h3 className="mt-1 line-clamp-2 font-semibold text-slate-900">{title}</h3>
        </div>
        <p className="mt-3 text-lg font-bold text-emerald-800">{formatMoney(product.price, product.currency)}</p>
      </div>
    </Link>
  );
}
