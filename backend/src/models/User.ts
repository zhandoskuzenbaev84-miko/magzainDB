import mongoose, { Schema, type InferSchemaType } from 'mongoose';

export type UserRole = 'admin' | 'seller' | 'customer';

const addressSchema = new Schema(
  {
    label: { type: String, trim: true, maxlength: 60 },
    recipientName: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    region: { type: String, required: true, trim: true, maxlength: 80 },
    city: { type: String, required: true, trim: true, maxlength: 80 },
    addressLine: { type: String, required: true, trim: true, maxlength: 200 },
    isDefault: { type: Boolean, default: false },
  },
  { _id: true }
);

const userSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, maxlength: 30 },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ['customer', 'seller', 'admin'],
      default: 'customer',
      required: true,
    },
    isActive: { type: Boolean, default: true, required: true },
    addresses: { type: [addressSchema], default: [] },
  },
  { timestamps: true }
);

export type UserDocument = InferSchemaType<typeof userSchema>;
export const User = mongoose.model('User', userSchema);
