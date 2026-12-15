'use client';

import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';
import { formatMoney, pickLocalizedText, type Locale } from '@/lib/i18n';
import type { OrderRecord } from '@/lib/types';

export function OrdersView({ locale }: { locale: Locale }) {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ data: OrderRecord[] }>('/orders')
      .then((res) => setOrders(res.data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Xatolik'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-slate-500">Yuklanmoqda...</p>;
  if (error) return <p className="text-red-600">{error}</p>;
  if (orders.length === 0) {
    return <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">Buyurtmalar topilmadi.</p>;
  }

  return (
    <div className="space-y-4">
      {orders.map((order) => (
        <div className="rounded-2xl border border-black/5 bg-white p-6" key={order._id}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <p className="text-xs text-slate-500">ID: {order._id}</p>
              <p className="font-semibold text-slate-900">
                Holat: <span className="text-emerald-700">{order.status}</span> · To‘lov: {order.paymentStatus}
              </p>
            </div>
            <p className="text-lg font-bold text-emerald-800">{formatMoney(order.total, order.currency)}</p>
          </div>
          <ul className="mt-3 space-y-1 text-sm text-slate-700">
            {order.items.map((item, idx) => (
              <li className="flex justify-between" key={`${order._id}-${idx}`}>
                <span>
                  {pickLocalizedText(item.productNameSnapshot, locale)} × {item.quantity}
                </span>
                <span>{formatMoney(item.lineTotal, order.currency)}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
