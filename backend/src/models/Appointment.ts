import mongoose, { Schema, Document } from 'mongoose';

export type AppointmentStatus = 'Booked' | 'Confirmed' | 'Checked-in' | 'Completed' | 'Cancelled';

export interface IAppointment extends Document {
  appointmentNumber: string;
  patientId: mongoose.Types.ObjectId;
  doctorId: mongoose.Types.ObjectId;
  department: string;
  appointmentDate: string; // Format: YYYY-MM-DD
  timeSlot: string;
  status: AppointmentStatus;
  reason: string;
  createdAt: Date;
  updatedAt: Date;
}

const appointmentSchema = new Schema<IAppointment>(
  {
    appointmentNumber: { type: String, required: true, unique: true, trim: true },
    patientId: { type: Schema.Types.ObjectId, ref: 'Patient', required: true },
    doctorId: { type: Schema.Types.ObjectId, ref: 'Doctor', required: true },
    department: { type: String, required: true, trim: true },
    appointmentDate: { type: String, required: true, trim: true },
    timeSlot: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['Booked', 'Confirmed', 'Checked-in', 'Completed', 'Cancelled'],
      default: 'Booked',
    },
    reason: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

export const Appointment = mongoose.model<IAppointment>('Appointment', appointmentSchema);