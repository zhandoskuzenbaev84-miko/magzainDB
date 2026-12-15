'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { apiRequest } from '@/lib/api';
import { getToken } from '@/lib/auth';
import { copy, type Locale } from '@/lib/i18n';

export function AddToCartButton({
  productId,
  disabled,
  locale,
}: {
  productId: string;
  disabled?: boolean;
  locale: Locale;
}) {
  const router = useRouter();
  const t = copy[locale];
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd() {
    if (!getToken()) {
      router.push(`/${locale}/login`);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await apiRequest('/cart', {
        method: 'PUT',
        body: JSON.stringify({ productId, quantity: 1 }),
      });
      setStatus(t.addedToCart);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        className="w-full rounded-xl bg-emerald-700 px-6 py-3.5 font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-300"
        disabled={disabled || loading}
        onClick={handleAdd}
        type="button"
      >
        {loading ? t.loading : t.addToCart}
      </button>
      {status && <p className="text-sm font-medium text-emerald-700">{status}</p>}
      {error && <p className="text-sm font-medium text-red-600">{error}</p>}
    </div>
  );
}
