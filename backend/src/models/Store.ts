import mongoose, { Schema, type InferSchemaType } from 'mongoose';

export type StoreStatus = 'pending' | 'active' | 'suspended';

const storeSchema = new Schema(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    status: {
      type: String,
      enum: ['pending', 'active', 'suspended'],
      default: 'pending',
      required: true,
    },
  },
  { timestamps: true }
);

storeSchema.index({ status: 1, createdAt: -1 });

export type StoreDocument = InferSchemaType<typeof storeSchema>;
export const Store = mongoose.model('Store', storeSchema);
