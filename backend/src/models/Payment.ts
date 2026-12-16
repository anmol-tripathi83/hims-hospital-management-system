import mongoose, { Schema, Document } from 'mongoose';

export type PaymentMode = 'Cash' | 'Card' | 'UPI' | 'Bank Transfer' | 'Insurance';

export interface IPayment extends Document {
  paymentNumber: string;
  billId: mongoose.Types.ObjectId;
  patientId: mongoose.Types.ObjectId;
  amount: number;
  mode: PaymentMode;
  reference: string;
  paidAt: Date;
  recordedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    paymentNumber: { type: String, required: true, unique: true, trim: true },
    billId: { type: Schema.Types.ObjectId, ref: 'Bill', required: true },
    patientId: { type: Schema.Types.ObjectId, ref: 'Patient', required: true },
    amount: { type: Number, required: true, min: 0.01 },
    mode: {
      type: String,
      enum: ['Cash', 'Card', 'UPI', 'Bank Transfer', 'Insurance'],
      required: true,
    },
    reference: { type: String, trim: true, default: '' },
    paidAt: { type: Date, required: true, default: Date.now },
    recordedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const Payment = mongoose.model<IPayment>('Payment', paymentSchema);