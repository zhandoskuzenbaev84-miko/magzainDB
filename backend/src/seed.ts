import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { Category } from './models/Category.js';
import { Product } from './models/Product.js';
import { Store } from './models/Store.js';
import { User } from './models/User.js';

async function seed() {
  await connectDatabase();

  const adminEmail = 'admin@bozor.uz';
  const sellerEmail = 'seller@bozor.uz';
  const customerEmail = 'customer@bozor.uz';
  const defaultPasswordHash = await bcrypt.hash('123456', 10);

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      fullName: 'Platforma Admini',
      email: adminEmail,
      phone: '+998901112233',
      passwordHash: defaultPasswordHash,
      role: 'admin',
    });
  }

  let seller = await User.findOne({ email: sellerEmail });
  if (!seller) {
    seller = await User.create({
      fullName: 'Ali Texnika',
      email: sellerEmail,
      phone: '+998904445566',
      passwordHash: defaultPasswordHash,
      role: 'seller',
    });
  }

  const customer = await User.findOne({ email: customerEmail });
  if (!customer) {
    await User.create({
      fullName: 'Dilshod Xaridor',
      email: customerEmail,
      phone: '+998907778899',
      passwordHash: defaultPasswordHash,
      role: 'customer',
    });
  }

  let store = await Store.findOne({ ownerId: seller._id });
  if (!store) {
    store = await Store.create({
      ownerId: seller._id,
      name: 'Ali Tech Store',
      slug: 'ali-tech-store',
      description: 'Ishonchli elektronika va gadjetlar do‘koni',
      status: 'active',
    });
  }

  const categoryDefs = [
    { slug: 'elektronika', name: { uz: 'Elektronika', ru: 'Электроника', en: 'Electronics' } },
    { slug: 'uy-va-bog', name: { uz: 'Uy va bog‘', ru: 'Дом и сад', en: 'Home & Garden' } },
    { slug: 'kiyimlar', name: { uz: 'Kiyimlar', ru: 'Одежда', en: 'Clothing' } },
    { slug: 'gozallik', name: { uz: 'Go‘zallik', ru: 'Красота', en: 'Beauty' } },
  ];

  const categories = [];
  for (const def of categoryDefs) {
    let cat = await Category.findOne({ slug: def.slug });
    if (!cat) {
      cat = await Category.create({ ...def, isActive: true });
    }
    categories.push(cat);
  }

  const sampleProducts = [
    {
      storeId: store._id,
      categoryId: categories[0]._id,
      sku: 'TECH-001',
      name: {
        uz: 'Simsiz quloqchin AirPro',
        ru: 'Беспроводные наушники AirPro',
        en: 'AirPro Wireless Earbuds',
      },
      description: {
        uz: 'Shovqinni pasaytirish tizimiga ega qulay quloqchin.',
        ru: 'Удобные наушники с системой шумоподавления.',
        en: 'Comfortable earbuds with active noise cancellation.',
      },
      price: 450000,
      stockQuantity: 25,
      status: 'active' as const,
    },
    {
      storeId: store._id,
      categoryId: categories[0]._id,
      sku: 'TECH-002',
      name: {
        uz: 'Aqlli soat Watch S9',
        ru: 'Умные часы Watch S9',
        en: 'Watch S9 Smartwatch',
      },
      description: {
        uz: 'Sport va kundalik hayot uchun suvga chidamli aqlli soat.',
        ru: 'Водонепроницаемые умные часы для спорта и повседневной жизни.',
        en: 'Water-resistant smartwatch for sports and daily use.',
      },
      price: 890000,
      stockQuantity: 12,
      status: 'active' as const,
    },
    {
      storeId: store._id,
      categoryId: categories[1]._id,
      sku: 'HOME-001',
      name: {
        uz: 'LED stol chirog‘i Minimal',
        ru: 'Настольная LED лампа Minimal',
        en: 'Minimal LED Desk Lamp',
      },
      description: {
        uz: 'Ko‘zni charchatmaydigan uch rejimli zamonaviy stol chirog‘i.',
        ru: 'Современная настольная лампа с тремя режимами освещения.',
        en: 'Modern desk lamp with three eye-care lighting modes.',
      },
      price: 220000,
      stockQuantity: 40,
      status: 'active' as const,
    },
  ];

  for (const prod of sampleProducts) {
    await Product.updateOne(
      { storeId: prod.storeId, sku: prod.sku },
      { $setOnInsert: prod },
      { upsert: true }
    );
  }

  console.log('Seed muvaffaqiyatli yakunlandi:');
  console.log('Admin: admin@bozor.uz / 123456');
  console.log('Seller: seller@bozor.uz / 123456');
  console.log('Customer: customer@bozor.uz / 123456');

  await disconnectDatabase();
}

seed().catch((error) => {
  console.error('Seed xatoligi:', error);
  process.exit(1);
});
