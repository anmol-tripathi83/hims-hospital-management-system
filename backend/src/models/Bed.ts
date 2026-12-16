import mongoose, { Schema, Document } from 'mongoose';

export type BedStatus = 'Available' | 'Occupied' | 'Cleaning' | 'Maintenance';
export type BedType = 'General' | 'Semi-Private' | 'Private' | 'ICU';

export interface IBed extends Document {
  wardName: string;
  roomNumber: string;
  bedNumber: string;
  type: BedType;
  dailyRate: number;
  status: BedStatus;
  currentPatientId?: mongoose.Types.ObjectId | null;
  currentAdmissionId?: mongoose.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const bedSchema = new Schema<IBed>(
  {
    wardName: { type: String, required: true, trim: true },
    roomNumber: { type: String, required: true, trim: true },
    bedNumber: { type: String, required: true, unique: true, trim: true },
    type: {
      type: String,
      enum: ['General', 'Semi-Private', 'Private', 'ICU'],
      required: true,
      default: 'General',
    },
    dailyRate: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['Available', 'Occupied', 'Cleaning', 'Maintenance'],
      default: 'Available',
    },
    currentPatientId: { type: Schema.Types.ObjectId, ref: 'Patient', default: null },
    currentAdmissionId: { type: Schema.Types.ObjectId, ref: 'Admission', default: null },
  },
  { timestamps: true }
);

export const Bed = mongoose.model<IBed>('Bed', bedSchema);