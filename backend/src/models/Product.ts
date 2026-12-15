import mongoose, { Schema, type InferSchemaType } from 'mongoose';

export type ProductStatus = 'draft' | 'active' | 'archived';

const localizedRequiredSchema = new Schema(
  {
    uz: { type: String, required: true, trim: true },
    ru: { type: String, default: '', trim: true },
    en: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const localizedOptionalSchema = new Schema(
  {
    uz: { type: String, default: '', trim: true },
    ru: { type: String, default: '', trim: true },
    en: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const productImageSchema = new Schema(
  {
    url: { type: String, required: true, trim: true },
    alt: { type: localizedOptionalSchema, default: () => ({}) },
    sortOrder: { type: Number, default: 0 },
  },
  { _id: true }
);

const productSchema = new Schema(
  {
    storeId: { type: Schema.Types.ObjectId, ref: 'Store', required: true },
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', default: null },
    name: { type: localizedRequiredSchema, required: true },
    description: { type: localizedOptionalSchema, default: () => ({}) },
    sku: { type: String, required: true, trim: true, maxlength: 64 },
    price: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'UZS', uppercase: true, minlength: 3, maxlength: 3 },
    stockQuantity: { type: Number, required: true, default: 0, min: 0 },
    images: { type: [productImageSchema], default: [] },
    status: {
      type: String,
      enum: ['draft', 'active', 'archived'],
      default: 'draft',
      required: true,
    },
  },
  { timestamps: true }
);

productSchema.index({ status: 1, categoryId: 1, createdAt: -1 });
productSchema.index({ storeId: 1, status: 1 });
productSchema.index({ storeId: 1, sku: 1 }, { unique: true });

export type ProductDocument = InferSchemaType<typeof productSchema>;
export const Product = mongoose.model('Product', productSchema);
