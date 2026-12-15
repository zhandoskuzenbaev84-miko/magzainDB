import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const localizedTextSchema = new Schema(
  {
    uz: { type: String, required: true, trim: true },
    ru: { type: String, default: '', trim: true },
    en: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const categorySchema = new Schema(
  {
    parentId: { type: Schema.Types.ObjectId, ref: 'Category', default: null },
    name: { type: localizedTextSchema, required: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    isActive: { type: Boolean, default: true, required: true },
  },
  { timestamps: true }
);

categorySchema.index({ isActive: 1, 'name.uz': 1 });

export type CategoryDocument = InferSchemaType<typeof categorySchema>;
export const Category = mongoose.model('Category', categorySchema);
