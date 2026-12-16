import mongoose, { Schema, Document } from 'mongoose';

export interface IDischarge extends Document {
  admissionId: mongoose.Types.ObjectId;
  patientId: mongoose.Types.ObjectId;
  doctorId: mongoose.Types.ObjectId;
  billId?: mongoose.Types.ObjectId | null;
  dischargeAt: Date;
  finalDiagnosis: string;
  summary: string;
  advice: string;
  followUpDate?: string;
  finalStatus: 'Completed' | 'Admin Override';
  overrideReason?: string;
  overriddenBy?: mongoose.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const dischargeSchema = new Schema<IDischarge>(
  {
    admissionId: { type: Schema.Types.ObjectId, ref: 'Admission', required: true, unique: true },
    patientId: { type: Schema.Types.ObjectId, ref: 'Patient', required: true },
    doctorId: { type: Schema.Types.ObjectId, ref: 'Doctor', required: true },
    billId: { type: Schema.Types.ObjectId, ref: 'Bill', default: null },
    dischargeAt: { type: Date, required: true, default: Date.now },
    finalDiagnosis: { type: String, required: true, trim: true },
    summary: { type: String, required: true, trim: true },
    advice: { type: String, required: true, trim: true },
    followUpDate: { type: String, trim: true, default: '' },
    finalStatus: {
      type: String,
      enum: ['Completed', 'Admin Override'],
      default: 'Completed',
    },
    overrideReason: { type: String, trim: true, default: '' },
    overriddenBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

export const Discharge = mongoose.model<IDischarge>('Discharge', dischargeSchema);