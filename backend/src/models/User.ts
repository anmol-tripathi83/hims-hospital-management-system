import mongoose, { Schema, Document } from 'mongoose';

export type UserRole = 'ADMIN' | 'RECEPTION' | 'DOCTOR';

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  doctorId?: mongoose.Types.ObjectId;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ['ADMIN', 'RECEPTION', 'DOCTOR'],
      required: true,
      default: 'RECEPTION',
    },
    doctorId: { type: Schema.Types.ObjectId, ref: 'Doctor', default: null },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>('User', userSchema);