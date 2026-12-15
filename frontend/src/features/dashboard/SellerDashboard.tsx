'use client';

import { useEffect, useState } from 'react';
import { apiRequest, uploadImageFile } from '@/lib/api';
import { formatMoney, pickLocalizedText, type Locale } from '@/lib/i18n';
import type { CategoryItem, OrderRecord, ProductItem } from '@/lib/types';

type SellerStore = {
  _id: string;
  name: string;
  slug: string;
  status: string;
};

export function SellerDashboard({ locale }: { locale: Locale }) {
  const [stores, setStores] = useState<SellerStore[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [newStoreName, setNewStoreName] = useState('');
  const [newStoreDesc, setNewStoreDesc] = useState('');

  const [storeId, setStoreId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [nameUz, setNameUz] = useState('');
  const [descriptionUz, setDescriptionUz] = useState('');
  const [sku, setSku] = useState('');
  const [price, setPrice] = useState('');
  const [stockQuantity, setStockQuantity] = useState('10');
  const [imageUrl, setImageUrl] = useState('');

  async function loadAll() {
    try {
      const [storesRes, categoriesRes, productsRes, ordersRes] = await Promise.all([
        apiRequest<{ data: SellerStore[] }>('/seller/stores'),
        apiRequest<{ data: CategoryItem[] }>('/categories'),
        apiRequest<{ data: ProductItem[] }>('/seller/products'),
        apiRequest<{ data: OrderRecord[] }>('/seller/orders'),
      ]);
      setStores(storesRes.data);
      setCategories(categoriesRes.data);
      setProducts(productsRes.data);
      setOrders(ordersRes.data);
      if (storesRes.data[0]?._id && !storeId) setStoreId(storesRes.data[0]._id);
      if (categoriesRes.data[0]?._id && !categoryId) setCategoryId(categoriesRes.data[0]._id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sotuvchi ma’lumotlarini yuklashda xatolik');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAll();
  }, []);

  async function handleCreateStore(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await apiRequest('/seller/stores', {
        method: 'POST',
        body: JSON.stringify({ name: newStoreName, description: newStoreDesc }),
      });
      setNewStoreName('');
      setNewStoreDesc('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Do‘kon yaratishda xatolik');
    }
  }

  async function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const uploaded = await uploadImageFile(file);
      setImageUrl(uploaded.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Rasm yuklashda xatolik');
    }
  }

  async function handleCreateProduct(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await apiRequest('/seller/products', {
        method: 'POST',
        body: JSON.stringify({
          storeId,
          categoryId: categoryId || null,
          name: { uz: nameUz, ru: nameUz, en: nameUz },
          description: { uz: descriptionUz, ru: descriptionUz, en: descriptionUz },
          sku,
          price: Number(price),
          stockQuantity: Number(stockQuantity),
          status: 'active',
          images: imageUrl ? [{ url: imageUrl, sortOrder: 0 }] : [],
        }),
      });
      setNameUz('');
      setDescriptionUz('');
      setSku('');
      setPrice('');
      setImageUrl('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Mahsulot qo‘shishda xatolik');
    }
  }

  async function handleDelete(id: string) {
    try {
      await apiRequest(`/seller/products/${id}`, { method: 'DELETE' });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'O‘chirishda xatolik');
    }
  }

  async function handleOrderStatus(id: string, status: string) {
    try {
      await apiRequest(`/seller/orders/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Buyurtma holatini yangilashda xatolik');
    }
  }

  if (loading) return <p className="text-slate-500">Yuklanmoqda...</p>;

  return (
    <div className="space-y-8">
      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <section className="rounded-2xl border border-black/5 bg-white p-6">
        <h2 className="text-lg font-bold">Mening do‘konlarim</h2>
        <div className="mt-3 flex flex-wrap gap-3">
          {stores.map((store) => (
            <div className="rounded-xl border border-slate-200 px-4 py-2 text-sm" key={store._id}>
              <strong>{store.name}</strong> · <span className="text-emerald-700">{store.status}</span>
            </div>
          ))}
          {stores.length === 0 && <p className="text-sm text-slate-500">Hali do‘kon mavjud emas.</p>}
        </div>

        <form className="mt-4 flex flex-wrap gap-3" onSubmit={handleCreateStore}>
          <input
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            onChange={(e) => setNewStoreName(e.target.value)}
            placeholder="Yangi do‘kon nomi"
            required
            value={newStoreName}
          />
          <input
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            onChange={(e) => setNewStoreDesc(e.target.value)}
            placeholder="Tavsif (ixtiyoriy)"
            value={newStoreDesc}
          />
          <button className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white" type="submit">
            Do‘kon ochish
          </button>
        </form>
      </section>

      {stores.length > 0 && (
        <form className="grid gap-4 rounded-2xl border border-black/5 bg-white p-6 md:grid-cols-2" onSubmit={handleCreateProduct}>
          <h2 className="text-lg font-bold md:col-span-2">Yangi mahsulot qo‘shish</h2>

          <select className="rounded-xl border border-slate-200 px-3 py-2" onChange={(e) => setStoreId(e.target.value)} value={storeId}>
            {stores.map((store) => (
              <option key={store._id} value={store._id}>{store.name} ({store.status})</option>
            ))}
          </select>

          <select className="rounded-xl border border-slate-200 px-3 py-2" onChange={(e) => setCategoryId(e.target.value)} value={categoryId}>
            <option value="">Kategoriyasiz</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>{pickLocalizedText(cat.name, locale)}</option>
            ))}
          </select>

          <input
            className="rounded-xl border border-slate-200 px-3 py-2"
            onChange={(e) => setNameUz(e.target.value)}
            placeholder="Mahsulot nomi"
            required
            value={nameUz}
          />
          <input
            className="rounded-xl border border-slate-200 px-3 py-2"
            onChange={(e) => setSku(e.target.value)}
            placeholder="SKU (masalan: SKU-101)"
            required
            value={sku}
          />
          <input
            className="rounded-xl border border-slate-200 px-3 py-2"
            min={0}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Narx (UZS)"
            required
            type="number"
            value={price}
          />
          <input
            className="rounded-xl border border-slate-200 px-3 py-2"
            min={0}
            onChange={(e) => setStockQuantity(e.target.value)}
            placeholder="Zaxira soni"
            required
            type="number"
            value={stockQuantity}
          />
          <input
            className="rounded-xl border border-slate-200 px-3 py-2 md:col-span-2"
            onChange={(e) => setDescriptionUz(e.target.value)}
            placeholder="Mahsulot tavsifi"
            value={descriptionUz}
          />
          <div className="md:col-span-2">
            <label className="mb-1 block text-sm text-slate-600">Mahsulot rasmi (uploads/)</label>
            <input accept="image/png,image/jpeg,image/webp" onChange={handleImageChange} type="file" />
            {imageUrl && <p className="mt-1 text-xs text-emerald-700">Yuklandi: {imageUrl}</p>}
          </div>

          <button className="rounded-xl bg-emerald-700 px-5 py-2.5 font-semibold text-white md:col-span-2" type="submit">
            Saqlash
          </button>
        </form>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Mahsulotlarim ({products.length})</h2>
        {products.map((product) => (
          <div className="flex items-center justify-between rounded-2xl border border-black/5 bg-white p-4" key={product._id}>
            <div>
              <p className="font-semibold">{pickLocalizedText(product.name, locale)}</p>
              <p className="text-sm text-slate-500">
                SKU: {product.sku} · {formatMoney(product.price, product.currency)} · Zaxira: {product.stockQuantity} · {product.status}
              </p>
            </div>
            <button
              className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50"
              onClick={() => handleDelete(product._id)}
              type="button"
            >
              O‘chirish
            </button>
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Do‘kon buyurtmalari ({orders.length})</h2>
        {orders.map((order) => (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/5 bg-white p-4" key={order._id}>
            <div>
              <p className="font-semibold">{order.addressSnapshot.recipientName} ({order.addressSnapshot.phone})</p>
              <p className="text-sm text-slate-500">
                {formatMoney(order.total, order.currency)} · Holat: <strong>{order.status}</strong>
              </p>
            </div>
            <select
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm"
              onChange={(e) => handleOrderStatus(order._id, e.target.value)}
              value={order.status}
            >
              {['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'].map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
        ))}
      </section>
    </div>
  );
}
