'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { apiRequest } from '@/lib/api';
import { saveAuthSession } from '@/lib/auth';
import type { Locale } from '@/lib/i18n';
import type { AuthUser } from '@/lib/types';

export function AuthForm({ locale }: { locale: Locale }) {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'customer' | 'seller'>('customer');
  const [storeName, setStoreName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const path = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload =
        mode === 'login'
          ? { email, password }
          : { fullName, email, phone, password, role, storeName: role === 'seller' ? storeName : undefined };

      const response = await apiRequest<{ data: { accessToken: string; user: AuthUser } }>(path, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      saveAuthSession(response.data.accessToken, response.data.user);
      router.push(`/${locale}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-3xl border border-black/5 bg-white p-8 shadow-sm">
      <div className="mb-6 flex gap-2 rounded-xl bg-slate-100 p-1">
        <button
          className={`flex-1 rounded-lg py-2 text-sm font-semibold ${mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
          onClick={() => setMode('login')}
          type="button"
        >
          Kirish
        </button>
        <button
          className={`flex-1 rounded-lg py-2 text-sm font-semibold ${mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
          onClick={() => setMode('register')}
          type="button"
        >
          Ro‘yxatdan o‘tish
        </button>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit}>
        {mode === 'register' && (
          <>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">To‘liq ism</label>
              <input
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-emerald-600"
                onChange={(e) => setFullName(e.target.value)}
                required
                value={fullName}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Telefon</label>
              <input
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-emerald-600"
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+998901234567"
                value={phone}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Hisob turi</label>
              <select
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-emerald-600"
                onChange={(e) => setRole(e.target.value as 'customer' | 'seller')}
                value={role}
              >
                <option value="customer">Xaridor (Customer)</option>
                <option value="seller">Sotuvchi (Seller)</option>
              </select>
            </div>
            {role === 'seller' && (
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Do‘kon nomi</label>
                <input
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-emerald-600"
                  onChange={(e) => setStoreName(e.target.value)}
                  required
                  value={storeName}
                />
              </div>
            )}
          </>
        )}

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
          <input
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-emerald-600"
            onChange={(e) => setEmail(e.target.value)}
            required
            type="email"
            value={email}
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Parol</label>
          <input
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-emerald-600"
            minLength={6}
            onChange={(e) => setPassword(e.target.value)}
            required
            type="password"
            value={password}
          />
        </div>

        {error && <p className="text-sm font-medium text-red-600">{error}</p>}

        <button
          className="w-full rounded-xl bg-emerald-700 py-3 font-semibold text-white hover:bg-emerald-800 disabled:bg-slate-300"
          disabled={loading}
          type="submit"
        >
          {loading ? 'Kutilmoqda...' : mode === 'login' ? 'Kirish' : 'Ro‘yxatdan o‘tish'}
        </button>
      </form>
    </div>
  );
}
