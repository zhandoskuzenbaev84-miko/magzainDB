export const LOCALES = ['uz', 'ru', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export type LocalizedText = {
  uz?: string;
  ru?: string;
  en?: string;
};

export function resolveLocale(value: string): Locale {
  return (LOCALES as readonly string[]).includes(value) ? (value as Locale) : 'uz';
}

export function pickLocalizedText(text: LocalizedText | undefined | null, locale: Locale, fallback = ''): string {
  if (!text) return fallback;
  return text[locale] || text.uz || text.en || text.ru || fallback;
}

export function formatMoney(amount: number, currency = 'UZS'): string {
  return `${new Intl.NumberFormat('uz-UZ').format(amount)} ${currency}`;
}

export const copy = {
  uz: {
    tagline: 'Kerakli narsangiz — bir joyda',
    search: 'Mahsulot qidirish...',
    searchBtn: 'Qidirish',
    categories: 'Kategoriyalar',
    featured: 'Yangi mahsulotlar',
    empty: 'Hozircha faol mahsulotlar yo‘q.',
    login: 'Kirish',
    logout: 'Chiqish',
    cart: 'Savat',
    orders: 'Buyurtmalar',
    sellerPanel: 'Sotuvchi paneli',
    adminPanel: 'Admin paneli',
    allProducts: 'Barcha mahsulotlar',
    inStock: 'Sotuvda bor',
    outOfStock: 'Tugagan',
    addToCart: 'Savatga qo‘shish',
    addedToCart: 'Savatga qo‘shildi',
    languageLabel: 'Til tanlash',
    price: 'Narx',
    store: 'Do‘kon',
    loading: 'Yuklanmoqda...',
  },
  ru: {
    tagline: 'Всё необходимое — в одном месте',
    search: 'Поиск товаров...',
    searchBtn: 'Найти',
    categories: 'Категории',
    featured: 'Новые товары',
    empty: 'Активных товаров пока нет.',
    login: 'Войти',
    logout: 'Выйти',
    cart: 'Корзина',
    orders: 'Заказы',
    sellerPanel: 'Панель продавца',
    adminPanel: 'Админ-панель',
    allProducts: 'Все товары',
    inStock: 'В наличии',
    outOfStock: 'Нет в наличии',
    addToCart: 'В корзину',
    addedToCart: 'Добавлено в корзину',
    languageLabel: 'Выбор языка',
    price: 'Цена',
    store: 'Магазин',
    loading: 'Загрузка...',
  },
  en: {
    tagline: 'Everything you need, in one place',
    search: 'Search products...',
    searchBtn: 'Search',
    categories: 'Categories',
    featured: 'New arrivals',
    empty: 'No active products yet.',
    login: 'Sign in',
    logout: 'Sign out',
    cart: 'Cart',
    orders: 'Orders',
    sellerPanel: 'Seller panel',
    adminPanel: 'Admin panel',
    allProducts: 'All products',
    inStock: 'In stock',
    outOfStock: 'Out of stock',
    addToCart: 'Add to cart',
    addedToCart: 'Added to cart',
    languageLabel: 'Language selector',
    price: 'Price',
    store: 'Store',
    loading: 'Loading...',
  },
} as const;
