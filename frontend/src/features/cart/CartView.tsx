'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';
import { getToken } from '@/lib/auth';
import { formatMoney, pickLocalizedText, type Locale } from '@/lib/i18n';
import type { CartState } from '@/lib/types';

export function CartView({ locale }: { locale: Locale }) {
  const router = useRouter();
  const [cart, setCart] = useState<CartState | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [region, setRegion] = useState('Toshkent');
  const [city, setCity] = useState('Toshkent');
  const [addressLine, setAddressLine] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash_on_delivery' | 'online'>('cash_on_delivery');

  async function loadCart() {
    if (!getToken()) {
      setLoading(false);
      return;
    }
    try {
      const response = await apiRequest<{ data: CartState }>('/cart');
      setCart(response.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Savatni yuklashda xatolik');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadCart();
  }, []);

  async function updateQuantity(productId: string, quantity: number) {
    try {
      const response = await apiRequest<{ data: CartState }>('/cart', {
        method: 'PUT',
        body: JSON.stringify({ productId, quantity: Math.max(0, quantity) }),
      });
      setCart(response.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Savatni yangilashda xatolik');
    }
  }

  async function handleCheckout(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await apiRequest('/orders', {
        method: 'POST',
        body: JSON.stringify({
          paymentMethod,
          address: { recipientName, phone, region, city, addressLine },
        }),
      });
      router.push(`/${locale}/orders`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Buyurtma berishda xatolik');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <p className="text-slate-500">Yuklanmoqda...</p>;
  if (!getToken()) {
    return (
      <div className="rounded-2xl border border-black/5 bg-white p-8 text-center">
        <p className="text-slate-600">Savatdan foydalanish uchun tizimga kiring.</p>
        <Link className="mt-4 inline-block rounded-xl bg-emerald-700 px-5 py-2.5 font-semibold text-white" href={`/${locale}/login`}>
          Kirish
        </Link>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
        Savat hozircha bo‘sh.
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        {cart.items.map((item) => (
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-black/5 bg-white p-4" key={item.productId}>
            <div>
              <h3 className="font-semibold text-slate-900">{pickLocalizedText(item.name, locale)}</h3>
              <p className="text-sm text-slate-500">{formatMoney(item.price, item.currency)}</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                className="h-8 w-8 rounded-lg border border-slate-200 font-bold"
                onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                type="button"
              >
                -
              </button>
              <span className="w-6 text-center font-semibold">{item.quantity}</span>
              <button
                className="h-8 w-8 rounded-lg border border-slate-200 font-bold"
                onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                type="button"
              >
                +
              </button>
              <span className="ml-4 font-bold text-emerald-800">{formatMoney(item.lineTotal, item.currency)}</span>
            </div>
          </div>
        ))}
      </div>

      <form className="space-y-4 rounded-2xl border border-black/5 bg-white p-6" onSubmit={handleCheckout}>
        <h2 className="text-xl font-bold">Buyurtmani rasmiylashtirish</h2>
        <p className="text-sm text-slate-600">
          Jami (yetkazishsiz): <strong className="text-emerald-800">{formatMoney(cart.subtotal, cart.currency)}</strong>
        </p>

        <input
          className="w-full rounded-xl border border-slate-200 px-3 py-2"
          onChange={(e) => setRecipientName(e.target.value)}
          placeholder="Qabul qiluvchi F.I.Sh."
          required
          value={recipientName}
        />
        <input
          className="w-full rounded-xl border border-slate-200 px-3 py-2"
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Telefon (+998...)"
          required
          value={phone}
        />
        <input
          className="w-full rounded-xl border border-slate-200 px-3 py-2"
          onChange={(e) => setRegion(e.target.value)}
          placeholder="Viloyat"
          required
          value={region}
        />
        <input
          className="w-full rounded-xl border border-slate-200 px-3 py-2"
          onChange={(e) => setCity(e.target.value)}
          placeholder="Shahar / tuman"
          required
          value={city}
        />
        <input
          className="w-full rounded-xl border border-slate-200 px-3 py-2"
          onChange={(e) => setAddressLine(e.target.value)}
          placeholder="Ko‘cha va uy raqami"
          required
          value={addressLine}
        />

        <select
          className="w-full rounded-xl border border-slate-200 px-3 py-2"
          onChange={(e) => setPaymentMethod(e.target.value as 'cash_on_delivery' | 'online')}
          value={paymentMethod}
        >
          <option value="cash_on_delivery">Naqd / Yetkazib berganda to‘lash</option>
          <option value="online">Onlayn to‘lov</option>
        </select>

        {error && <p className="text-sm font-medium text-red-600">{error}</p>}

        <button
          className="w-full rounded-xl bg-emerald-700 py-3 font-semibold text-white hover:bg-emerald-800 disabled:bg-slate-300"
          disabled={submitting}
          type="submit"
        >
          {submitting ? 'Yuborilmoqda...' : 'Buyurtma berish'}
        </button>
      </form>
    </div>
  );
}
