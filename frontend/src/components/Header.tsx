'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AUTH_CHANGE_EVENT, clearAuthSession, getStoredUser } from '@/lib/auth';
import { copy, LOCALES, type Locale } from '@/lib/i18n';
import type { AuthUser } from '@/lib/types';

export function Header({ locale }: { locale: Locale }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const t = copy[locale];

  useEffect(() => {
    const sync = () => setUser(getStoredUser());
    sync();
    window.addEventListener(AUTH_CHANGE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return (
    <header className="border-b border-black/5 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <Link className="text-2xl font-black tracking-tight text-emerald-800" href={`/${locale}`}>
          bozor<span className="text-emerald-500">.</span>
        </Link>

        <nav className="flex flex-wrap items-center gap-4 text-sm font-medium text-slate-600">
          <Link className="hover:text-emerald-700" href={`/${locale}/search`}>
            {t.allProducts}
          </Link>
          <Link className="hover:text-emerald-700" href={`/${locale}/cart`}>
            {t.cart}
          </Link>
          {user && (
            <Link className="hover:text-emerald-700" href={`/${locale}/orders`}>
              {t.orders}
            </Link>
          )}
          {(user?.role === 'seller' || user?.role === 'admin') && (
            <Link className="hover:text-emerald-700" href={`/${locale}/seller`}>
              {t.sellerPanel}
            </Link>
          )}
          {user?.role === 'admin' && (
            <Link className="hover:text-emerald-700" href={`/${locale}/admin`}>
              {t.adminPanel}
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-4">
          <nav className="flex items-center gap-2 text-sm font-medium text-slate-600" aria-label={t.languageLabel}>
            {LOCALES.map((item) => (
              <Link
                className={locale === item ? 'font-bold text-emerald-700' : 'hover:text-emerald-700'}
                href={`/${item}`}
                key={item}
              >
                {item.toUpperCase()}
              </Link>
            ))}
          </nav>

          {user ? (
            <div className="flex items-center gap-3">
              <span className="hidden text-sm font-medium text-slate-700 sm:inline">{user.fullName}</span>
              <button
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                onClick={() => clearAuthSession()}
                type="button"
              >
                {t.logout}
              </button>
            </div>
          ) : (
            <Link
              className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
              href={`/${locale}/login`}
            >
              {t.login}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
