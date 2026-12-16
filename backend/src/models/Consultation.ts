import mongoose, { Schema, Document } from 'mongoose';

export interface IPrescriptionItem {
  medicineName: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions?: string;
}

export interface IConsultation extends Document {
  appointmentId: mongoose.Types.ObjectId;
  patientId: mongoose.Types.ObjectId;
  doctorId: mongoose.Types.ObjectId;
  symptoms: string;
  diagnosis: string;
  notes: string;
  advice: string;
  prescription: IPrescriptionItem[];
  createdAt: Date;
  updatedAt: Date;
}

const prescriptionItemSchema = new Schema<IPrescriptionItem>(
  {
    medicineName: { type: String, required: true, trim: true },
    dosage: { type: String, required: true, trim: true },
    frequency: { type: String, required: true, trim: true },
    duration: { type: String, required: true, trim: true },
    instructions: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const consultationSchema = new Schema<IConsultation>(
  {
    appointmentId: { type: Schema.Types.ObjectId, ref: 'Appointment', required: true, unique: true },
    patientId: { type: Schema.Types.ObjectId, ref: 'Patient', required: true },
    doctorId: { type: Schema.Types.ObjectId, ref: 'Doctor', required: true },
    symptoms: { type: String, required: true, trim: true },
    diagnosis: { type: String, required: true, trim: true },
    notes: { type: String, default: '', trim: true },
    advice: { type: String, default: '', trim: true },
    prescription: { type: [prescriptionItemSchema], default: [] },
  },
  { timestamps: true }
);

export const Consultation = mongoose.model<IConsultation>('Consultation', consultationSchema);