import mongoose from 'mongoose';
import { AppError } from '../middleware/errorHandler.js';
import { Cart } from '../models/Cart.js';
import { Order, type PaymentMethod } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { Store } from '../models/Store.js';

export type CheckoutAddress = {
  recipientName: string;
  phone: string;
  region: string;
  city: string;
  addressLine: string;
};

const FREE_DELIVERY_THRESHOLD = 300_000;
const STANDARD_DELIVERY_FEE = 15_000;

export async function createOrderFromCart(input: {
  customerId: string;
  addressSnapshot: CheckoutAddress;
  paymentMethod: PaymentMethod;
}) {
  const cart = await Cart.findOne({ customerId: input.customerId });
  if (!cart || cart.items.length === 0) {
    throw new AppError(400, 'EMPTY_CART', 'Buyurtma berish uchun savat bo‘sh bo‘lmasligi kerak.');
  }

  const productIds = cart.items.map((item) => item.productId);
  const products = await Product.find({ _id: { $in: productIds } }).lean();
  const productMap = new Map(products.map((product) => [product._id.toString(), product]));

  const storeIds = [...new Set(products.map((product) => product.storeId.toString()))];
  const activeStores = await Store.find({ _id: { $in: storeIds }, status: 'active' }).select('_id').lean();
  const activeStoreSet = new Set(activeStores.map((store) => store._id.toString()));

  // Validate availability before modifying stock
  for (const item of cart.items) {
    const product = productMap.get(item.productId.toString());
    if (!product || product.status !== 'active' || !activeStoreSet.has(product.storeId.toString())) {
      throw new AppError(400, 'PRODUCT_UNAVAILABLE', 'Savatdagi ayrim mahsulotlar hozir sotuvda emas.');
    }
    if (product.stockQuantity < item.quantity) {
      throw new AppError(400, 'INSUFFICIENT_STOCK', `"${product.name.uz}" mahsuloti zaxirada yetarli emas.`);
    }
  }

  // Atomically decrement stock with rollback compensation so it works on both standalone MongoDB and replica sets
  const decremented: Array<{ productId: mongoose.Types.ObjectId; quantity: number }> = [];
  try {
    for (const item of cart.items) {
      const updated = await Product.findOneAndUpdate(
        {
          _id: item.productId,
          status: 'active',
          stockQuantity: { $gte: item.quantity },
        },
        { $inc: { stockQuantity: -item.quantity } },
        { new: true }
      );
      if (!updated) {
        throw new AppError(409, 'INSUFFICIENT_STOCK', 'Mahsulot zaxirasi o‘zgardi, iltimos savatni qayta tekshiring.');
      }
      decremented.push({ productId: item.productId, quantity: item.quantity });
    }

    const orderItems = cart.items.map((item) => {
      const product = productMap.get(item.productId.toString())!;
      const unitPrice = product.price;
      const lineTotal = unitPrice * item.quantity;
      return {
        productId: product._id,
        storeId: product.storeId,
        productNameSnapshot: {
          uz: product.name.uz,
          ru: product.name.ru || product.name.uz,
          en: product.name.en || product.name.uz,
        },
        skuSnapshot: product.sku,
        unitPrice,
        quantity: item.quantity,
        lineTotal,
      };
    });

    const subtotal = orderItems.reduce((sum, item) => sum + item.lineTotal, 0);
    const deliveryFee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
    const total = subtotal + deliveryFee;

    const order = await Order.create({
      customerId: input.customerId,
      addressSnapshot: input.addressSnapshot,
      items: orderItems,
      status: 'pending',
      paymentMethod: input.paymentMethod,
      paymentStatus: input.paymentMethod === 'online' ? 'pending' : 'unpaid',
      subtotal,
      deliveryFee,
      total,
      currency: 'UZS',
    });

    cart.items = [] as unknown as typeof cart.items;
    await cart.save();

    return order;
  } catch (error) {
    await Promise.all(
      decremented.map((entry) =>
        Product.updateOne({ _id: entry.productId }, { $inc: { stockQuantity: entry.quantity } })
      )
    );
    throw error;
  }
}
