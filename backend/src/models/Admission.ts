import mongoose, { Schema, Document } from 'mongoose';

export type AdmissionStatus = 'Admitted' | 'Discharged';

export interface IAdmission extends Document {
  admissionNumber: string;
  patientId: mongoose.Types.ObjectId;
  doctorId: mongoose.Types.ObjectId;
  bedId: mongoose.Types.ObjectId;
  department: string;
  reason: string;
  admissionAt: Date;
  dischargeAt?: Date | null;
  status: AdmissionStatus;
  createdAt: Date;
  updatedAt: Date;
}

const admissionSchema = new Schema<IAdmission>(
  {
    admissionNumber: { type: String, required: true, unique: true, trim: true },
    patientId: { type: Schema.Types.ObjectId, ref: 'Patient', required: true },
    doctorId: { type: Schema.Types.ObjectId, ref: 'Doctor', required: true },
    bedId: { type: Schema.Types.ObjectId, ref: 'Bed', required: true },
    department: { type: String, required: true, trim: true },
    reason: { type: String, required: true, trim: true },
    admissionAt: { type: Date, required: true, default: Date.now },
    dischargeAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ['Admitted', 'Discharged'],
      default: 'Admitted',
    },
  },
  { timestamps: true }
);

export const Admission = mongoose.model<IAdmission>('Admission', admissionSchema);