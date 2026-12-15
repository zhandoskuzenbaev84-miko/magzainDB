# Marketplace: loyiha arxitekturasi (MongoDB)

## 1. Mahsulot va texnologiyalar

Ko‘p sotuvchili onlayn marketplace: mijoz katalogni ko‘radi, savatga mahsulot qo‘shadi va buyurtma beradi; sotuvchi o‘z do‘koni hamda mahsulotlarini boshqaradi; admin platformani boshqaradi.

- **Frontend:** Next.js App Router, TypeScript, Tailwind CSS, uch til (`uz`, `ru`, `en`).
- **Backend:** Node.js, Express, TypeScript, REST API.
- **Ma’lumotlar bazasi:** MongoDB va Mongoose ODM (mahalliy `mongodb://localhost:27017` yoki MongoDB Atlas URI).
- **Fayllar (rasmlar):** Lokal `backend/uploads/` papkasi (`multer` orqali yuklanadi, `/uploads` statik yo‘li orqali beriladi).
- **Kirish (Auth):** JWT (`jsonwebtoken`) + parol xeshlash (`bcryptjs`). Foydalanuvchi login/register qilganda backend access token beradi; rol (`customer`, `seller`, `admin`) bazadagi foydalanuvchi hujjatida saqlanadi va faqat admin tomonidan o‘zgartiriladi.
- **Deploy:** Frontend va backend alohida servislarda (Render / VPS), MongoDB esa Atlas yoki alohida serverda.

## 2. Arxitektura va xavfsizlik

Brauzer → Next.js → Express REST API → MongoDB (`mongoose`) / `uploads/`.
- Har bir himoyalangan so‘rov `Authorization: Bearer <jwt_token>` yuboradi. Backend `requireAuth` va `requireRole` middlewarelari orqali `admin`, `seller` yoki `customer` huquqini tekshiradi.
- Sotuvchi faqat o‘z do‘koni va o‘z mahsulotlarini o‘zgartira oladi (`store.ownerId === req.authUser.id`).
- Buyurtma narxi, zaxira (stock) va jami summa har doim serverda DB ma’lumotlari asosida hisoblanadi; buyurtma yaratilganda mahsulot zaxirasi atomik tarzda kamaytiriladi (replica set bo‘lsa MongoDB transaction, standalone bo‘lsa xavfsiz fallback bilan).
- Onlayn to‘lov provayderi hozircha ulanmagan: birinchi bosqichda `cash_on_delivery` ishlaydi, `online` to‘lovi esa provayder aniqlangach imzolangan webhook callback orqali ulanadi. To‘lov tasdiqlanmaguncha buyurtma `paid` holatiga o‘tmaydi.
- API rate limiting, Helmet, CORS allowlist (`FRONTEND_ORIGIN` bir yoki bir nechta vergul bilan ajratilgan origin), Zod validatsiya va yagona xato formati (`{ error: { code, message } }`) qo‘llanadi.

## 3. Papkalar tuzilishi

```text
4-dars-mongoDB/
├── ARCHITECTURE.md
├── .env.example
├── .gitignore
├── frontend/                     # Next.js mijoz sayti va admin/sotuvchi panellari
│   └── src/
│       ├── app/
│       │   ├── layout.tsx
│       │   ├── page.tsx
│       │   └── [locale]/         # uz, ru, en sahifalari (catalog, search, login, product, cart, orders, seller, admin)
│       ├── components/           # Qayta ishlatiluvchi UI komponentlar
│       ├── features/             # catalog, cart, auth, dashboard mantiqlari
│       └── lib/                  # API client, auth helpers, i18n lug‘atlari
└── backend/                      # Express + MongoDB REST API
    ├── uploads/                  # Yuklangan mahsulot rasmlari
    └── src/
        ├── config/               # env, MongoDB ulanishi, multer sozlamalari
        ├── middleware/           # JWT auth, rollar, rate limit, xatolar
        ├── models/               # Mongoose sxema va modellar
        ├── routes/               # REST API marshrutlari
        ├── services/             # Biznes mantiq (auth, buyurtma)
        └── server.ts
```

## 4. Ma’lumotlar modeli (MongoDB kolleksiyalari)

- `users`: `_id`, `fullName`, `email` (unique), `phone`, `passwordHash`, `role` (`customer|seller|admin`), `addresses[]` (embedded manzillar), `createdAt`, `updatedAt`.
- `stores`: `_id`, `ownerId` (ref `User`), `name`, `slug` (unique), `description`, `status` (`pending|active|suspended`), `createdAt`, `updatedAt`.
- `categories`: `_id`, `parentId` (ref `Category`), `name` (`{ uz, ru, en }`), `slug` (unique), `isActive`, `createdAt`, `updatedAt`.
- `products`: `_id`, `storeId` (ref `Store`), `categoryId` (ref `Category`), `name` (`{ uz, ru, en }`), `description` (`{ uz, ru, en }`), `sku`, `price`, `currency` (`UZS`), `stockQuantity`, `images[]` (`{ url, alt: { uz, ru, en }, sortOrder }`), `status` (`draft|active|archived`), `createdAt`, `updatedAt`.
- `carts`: `_id`, `customerId` (unique ref `User`), `items[]` (`{ productId, quantity }`), `updatedAt`.
- `orders`: `_id`, `customerId` (ref `User`), `addressSnapshot`, `items[]` (`{ productId, storeId, productNameSnapshot, skuSnapshot, unitPrice, quantity, lineTotal }`), `status` (`pending|confirmed|processing|shipped|delivered|cancelled`), `paymentMethod` (`cash_on_delivery|online`), `paymentStatus` (`unpaid|pending|paid|failed|refunded`), `subtotal`, `deliveryFee`, `total`, `currency`, `createdAt`, `updatedAt`.
- `payments`: `_id`, `orderId` (ref `Order`), `provider`, `externalId`, `amount`, `status` (`pending|paid|failed|refunded`), `idempotencyKey` (unique sparse), `createdAt`.

Asosiy indekslar:
- `products`: `(status, categoryId, createdAt)`, `(storeId, status)`, `(storeId, sku)` unique, hamda `name.uz`, `name.ru`, `name.en` bo‘yicha qidiruv indeksi.
- `orders`: `(customerId, createdAt)`, `(status, createdAt)`, `(items.storeId, createdAt)`.

## 5. REST API rejasi

Barcha yo‘llar `/api/v1` ostida. Himoyalangan so‘rovlarda `Authorization: Bearer <jwt_token>`.

| Method | Yo‘l | Ruxsat | Vazifa |
|---|---|---|---|
| GET | `/health` | Ochiq | Servis va MongoDB holati |
| POST | `/auth/register` | Ochiq | Ro‘yxatdan o‘tish (`customer` yoki `seller`) |
| POST | `/auth/login` | Ochiq | Kirish va JWT olish |
| GET | `/products` | Ochiq | Katalog; qidiruv (`q`), kategoriya, sahifalash |
| GET | `/products/:id` | Ochiq | Mahsulot tafsiloti |
| GET | `/categories` | Ochiq | Faol kategoriyalar |
| GET/PATCH | `/me` | Kirgan foydalanuvchi | Profil va manzillarni ko‘rish/tahrirlash |
| GET/PUT/DELETE | `/cart` | Mijoz | Savatni ko‘rish, yangilash va tozalash |
| POST/GET | `/orders` | Mijoz | Checkout (buyurtma yaratish) va o‘z buyurtmalari |
| GET/POST/PATCH/DELETE | `/seller/stores`, `/seller/products` | Sotuvchi | O‘z do‘koni va mahsulotlarini boshqarish |
| GET/PATCH | `/seller/orders` | Sotuvchi | Do‘kon buyurtmalarini ko‘rish/holat yangilash |
| POST | `/uploads/image` | Sotuvchi / Admin | Mahsulot rasmini `uploads/` ga yuklash |
| CRUD | `/admin/categories`, `/admin/products` | Admin | Katalog boshqaruvi |
| GET/PATCH | `/admin/orders`, `/admin/users`, `/admin/stores` | Admin | Platforma boshqaruvi |
| POST | `/payments/webhook/:provider` | Provayder imzosi | Onlayn to‘lov holatini tasdiqlash |

## 6. Ishga tushirish bosqichlari

1. Backend MongoDB ulanishi (`mongoose`), JWT auth va health endpoint.
2. Mongoose modellar, indekslar, katalog, savat, buyurtma va rasm yuklash API lari.
3. Next.js ko‘p tilli (`uz`, `ru`, `en`) katalog, qidiruv, mahsulot sahifasi va auth UI.
4. Savat, checkout, buyurtmalar va sotuvchi/admin panellari.
5. Seed / tekshiruv va production deploy.

## 7. Muhit o‘zgaruvchilari

- Backend: `PORT`, `FRONTEND_ORIGIN`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `PAYMENT_WEBHOOK_SECRET`, `UPLOAD_DIR`.
- Frontend: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_BACKEND_ORIGIN`.
- Maxfiy kalitlar `.env` da saqlanadi va gitga qo‘shilmaydi.
