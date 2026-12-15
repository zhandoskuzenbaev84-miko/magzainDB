'use client';

import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';
import { formatMoney, pickLocalizedText, type Locale } from '@/lib/i18n';
import type { CategoryItem, OrderRecord } from '@/lib/types';

type AdminStore = {
  _id: string;
  name: string;
  slug: string;
  status: 'pending' | 'active' | 'suspended';
};

type AdminUser = {
  _id: string;
  fullName: string;
  email: string;
  role: 'customer' | 'seller' | 'admin';
  isActive: boolean;
};

export function AdminDashboard({ locale }: { locale: Locale }) {
  const [stores, setStores] = useState<AdminStore[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [catNameUz, setCatNameUz] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function loadAll() {
    try {
      const [storesRes, categoriesRes, ordersRes, usersRes] = await Promise.all([
        apiRequest<{ data: AdminStore[] }>('/admin/stores'),
        apiRequest<{ data: CategoryItem[] }>('/admin/categories'),
        apiRequest<{ data: OrderRecord[] }>('/admin/orders'),
        apiRequest<{ data: AdminUser[] }>('/admin/users'),
      ]);
      setStores(storesRes.data);
      setCategories(categoriesRes.data);
      setOrders(ordersRes.data);
      setUsers(usersRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin ma’lumotlarini yuklashda xatolik');
    }
  }

  useEffect(() => {
    void loadAll();
  }, []);

  async function changeStoreStatus(id: string, status: AdminStore['status']) {
    try {
      await apiRequest(`/admin/stores/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Holatni yangilashda xatolik');
    }
  }

  async function handleAddCategory(event: React.FormEvent) {
    event.preventDefault();
    try {
      await apiRequest('/admin/categories', {
        method: 'POST',
        body: JSON.stringify({
          name: { uz: catNameUz, ru: catNameUz, en: catNameUz },
          slug: catSlug,
        }),
      });
      setCatNameUz('');
      setCatSlug('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kategoriya qo‘shishda xatolik');
    }
  }

  async function handleDeleteCategory(id: string) {
    try {
      await apiRequest(`/admin/categories/${id}`, { method: 'DELETE' });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kategoriyani o‘chirishda xatolik');
    }
  }

  async function changeOrderStatus(id: string, status: string) {
    try {
      await apiRequest(`/admin/orders/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Buyurtma holatini yangilashda xatolik');
    }
  }

  return (
    <div className="space-y-8">
      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <section className="rounded-2xl border border-black/5 bg-white p-6">
        <h2 className="mb-4 text-lg font-bold">Do‘konlarni boshqarish</h2>
        <div className="space-y-3">
          {stores.map((store) => (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-3" key={store._id}>
              <div>
                <p className="font-semibold">{store.name}</p>
                <p className="text-xs text-slate-500">Holat: {store.status}</p>
              </div>
              <div className="flex gap-2">
                {(['active', 'pending', 'suspended'] as const).map((status) => (
                  <button
                    className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                      store.status === status ? 'bg-emerald-700 text-white' : 'border border-slate-200 text-slate-700'
                    }`}
                    key={status}
                    onClick={() => changeStoreStatus(store._id, status)}
                    type="button"
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-black/5 bg-white p-6">
        <h2 className="mb-4 text-lg font-bold">Kategoriyalar ({categories.length})</h2>
        <form className="mb-4 flex flex-wrap gap-3" onSubmit={handleAddCategory}>
          <input
            className="rounded-xl border border-slate-200 px-3 py-2"
            onChange={(e) => setCatNameUz(e.target.value)}
            placeholder="Kategoriya nomi"
            required
            value={catNameUz}
          />
          <input
            className="rounded-xl border border-slate-200 px-3 py-2"
            onChange={(e) => setCatSlug(e.target.value)}
            placeholder="slug (masalan: sport)"
            required
            value={catSlug}
          />
          <button className="rounded-xl bg-emerald-700 px-4 py-2 font-semibold text-white" type="submit">
            Qo‘shish
          </button>
        </form>
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-1.5 text-sm font-medium" key={cat._id}>
              <span>{pickLocalizedText(cat.name, locale)} ({cat.slug})</span>
              <button
                className="text-xs text-red-600 hover:underline"
                onClick={() => handleDeleteCategory(cat._id)}
                type="button"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-black/5 bg-white p-6">
        <h2 className="mb-4 text-lg font-bold">Barcha buyurtmalar ({orders.length})</h2>
        <div className="space-y-3">
          {orders.map((order) => (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-3" key={order._id}>
              <div>
                <p className="font-semibold">{order.addressSnapshot.recipientName}</p>
                <p className="text-xs text-slate-500">
                  {formatMoney(order.total, order.currency)} · {order.paymentMethod} ({order.paymentStatus})
                </p>
              </div>
              <select
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold"
                onChange={(e) => changeOrderStatus(order._id, e.target.value)}
                value={order.status}
              >
                {['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'].map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-black/5 bg-white p-6">
        <h2 className="mb-4 text-lg font-bold">Foydalanuvchilar ({users.length})</h2>
        <div className="space-y-2 text-sm">
          {users.map((user) => (
            <div className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2" key={user._id}>
              <span>{user.fullName} ({user.email})</span>
              <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-semibold">{user.role}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
