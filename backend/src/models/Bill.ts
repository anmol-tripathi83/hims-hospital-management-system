import mongoose, { Schema, Document } from 'mongoose';

export type BillItemCategory = 'Consultation' | 'Room/Bed' | 'Procedure' | 'Lab' | 'Pharmacy' | 'Other';
export type PaymentStatus = 'Unpaid' | 'Partially Paid' | 'Paid';

export interface IBillItem {
  _id?: mongoose.Types.ObjectId;
  category: BillItemCategory;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface IBill extends Document {
  billNumber: string;
  patientId: mongoose.Types.ObjectId;
  admissionId?: mongoose.Types.ObjectId | null;
  items: IBillItem[];
  subtotal: number;
  discount: number;
  taxRate: number;
  taxAmount: number;
  grandTotal: number;
  paidAmount: number;
  balance: number;
  paymentStatus: PaymentStatus;
  createdAt: Date;
  updatedAt: Date;
}

const billItemSchema = new Schema<IBillItem>({
  category: {
    type: String,
    enum: ['Consultation', 'Room/Bed', 'Procedure', 'Lab', 'Pharmacy', 'Other'],
    required: true,
  },
  description: { type: String, required: true, trim: true },
  quantity: { type: Number, required: true, min: 1 },
  unitPrice: { type: Number, required: true, min: 0 },
  total: { type: Number, required: true, min: 0 },
});

const billSchema = new Schema<IBill>(
  {
    billNumber: { type: String, required: true, unique: true, trim: true },
    patientId: { type: Schema.Types.ObjectId, ref: 'Patient', required: true },
    admissionId: { type: Schema.Types.ObjectId, ref: 'Admission', default: null },
    items: { type: [billItemSchema], default: [] },
    subtotal: { type: Number, required: true, default: 0, min: 0 },
    discount: { type: Number, required: true, default: 0, min: 0 },
    taxRate: { type: Number, required: true, default: 5, min: 0 }, // 5% sample GST
    taxAmount: { type: Number, required: true, default: 0, min: 0 },
    grandTotal: { type: Number, required: true, default: 0, min: 0 },
    paidAmount: { type: Number, required: true, default: 0, min: 0 },
    balance: { type: Number, required: true, default: 0, min: 0 },
    paymentStatus: {
      type: String,
      enum: ['Unpaid', 'Partially Paid', 'Paid'],
      default: 'Unpaid',
    },
  },
  { timestamps: true }
);

export const Bill = mongoose.model<IBill>('Bill', billSchema);