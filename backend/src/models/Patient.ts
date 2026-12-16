import mongoose, { Schema, Document } from 'mongoose';

export interface IPatient extends Document {
  uhid: string;
  fullName: string;
  age: number;
  dob?: string;
  gender: 'Male' | 'Female' | 'Other';
  bloodGroup?: string;
  phone: string;
  address: string;
  emergencyContact: {
    name: string;
    phone: string;
    relation: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const patientSchema = new Schema<IPatient>(
  {
    uhid: { type: String, required: true, unique: true, trim: true },
    fullName: { type: String, required: true, trim: true },
    age: { type: Number, required: true, min: 0, max: 150 },
    dob: { type: String, trim: true },
    gender: {
      type: String,
      enum: ['Male', 'Female', 'Other'],
      required: true,
    },
    bloodGroup: { type: String, trim: true, default: 'Unknown' },
    phone: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    emergencyContact: {
      name: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      relation: { type: String, required: true, trim: true },
    },
  },
  { timestamps: true }
);

export const Patient = mongoose.model<IPatient>('Patient', patientSchema);