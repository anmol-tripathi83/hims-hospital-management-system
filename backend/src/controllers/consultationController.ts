import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Appointment, Consultation } from '../models';

const prescriptionItemSchema = z.object({
  medicineName: z.string().min(1, 'Medicine name is required'),
  dosage: z.string().min(1, 'Dosage is required'),
  frequency: z.string().min(1, 'Frequency is required'),
  duration: z.string().min(1, 'Duration is required'),
  instructions: z.string().optional().default(''),
});

const consultationSchema = z.object({
  appointmentId: z.string().min(1, 'Appointment ID is required'),
  symptoms: z.string().min(2, 'Symptoms are required'),
  diagnosis: z.string().min(2, 'Diagnosis is required'),
  notes: z.string().optional().default(''),
  advice: z.string().optional().default(''),
  prescription: z.array(prescriptionItemSchema).optional().default([]),
});

// GET /api/consultations
export const getConsultations = async (req: Request, res: Response): Promise<void> => {
  const { patientId, doctorId } = req.query;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const filter: Record<string, any> = {};
  if (patientId && typeof patientId === 'string' && mongoose.Types.ObjectId.isValid(patientId)) {
    filter.patientId = new mongoose.Types.ObjectId(patientId);
  }
  if (doctorId && typeof doctorId === 'string' && mongoose.Types.ObjectId.isValid(doctorId)) {
    filter.doctorId = new mongoose.Types.ObjectId(doctorId);
  }

  const consultations = await Consultation.find(filter)
    .populate('patientId', 'uhid fullName age gender')
    .populate('doctorId', 'name department speciality')
    .populate('appointmentId', 'appointmentNumber appointmentDate timeSlot status')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: consultations.length,
    data: consultations,
  });
};

// GET /api/consultations/appointment/:appointmentId
export const getConsultationByAppointment = async (req: Request, res: Response): Promise<void> => {
  const appointmentId = String(req.params.appointmentId);
  if (!mongoose.Types.ObjectId.isValid(appointmentId)) {
    res.status(400).json({ success: false, message: 'Invalid appointment ID' });
    return;
  }

  const consultation = await Consultation.findOne({
    appointmentId: new mongoose.Types.ObjectId(appointmentId),
  })
    .populate('patientId', 'uhid fullName age gender phone bloodGroup')
    .populate('doctorId', 'name department speciality')
    .populate('appointmentId', 'appointmentNumber appointmentDate timeSlot status reason');

  res.status(200).json({
    success: true,
    data: consultation || null,
  });
};

// POST /api/consultations (Create or update consultation & mark appointment Completed)
export const saveConsultation = async (req: Request, res: Response): Promise<void> => {
  const parsed = consultationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid consultation details',
    });
    return;
  }

  const { appointmentId, symptoms, diagnosis, notes, advice, prescription } = parsed.data;

  if (!mongoose.Types.ObjectId.isValid(appointmentId)) {
    res.status(400).json({ success: false, message: 'Invalid appointmentId format' });
    return;
  }

  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) {
    res.status(404).json({ success: false, message: 'Appointment not found' });
    return;
  }

  if (appointment.status === 'Cancelled') {
    res.status(400).json({
      success: false,
      message: 'Cannot record consultation for a cancelled appointment.',
    });
    return;
  }

  // Upsert consultation so doctors can also update notes if needed
  let consultation = await Consultation.findOne({ appointmentId: appointment._id });

  if (consultation) {
    consultation.symptoms = symptoms;
    consultation.diagnosis = diagnosis;
    consultation.notes = notes;
    consultation.advice = advice;
    consultation.prescription = prescription;
    await consultation.save();
  } else {
    consultation = await Consultation.create({
      appointmentId: appointment._id,
      patientId: appointment.patientId,
      doctorId: appointment.doctorId,
      symptoms,
      diagnosis,
      notes,
      advice,
      prescription,
    });
  }

  // Automatically mark the appointment Completed
  appointment.status = 'Completed';
  await appointment.save();

  const populated = await Consultation.findById(consultation._id)
    .populate('patientId', 'uhid fullName age gender')
    .populate('doctorId', 'name department speciality')
    .populate('appointmentId', 'appointmentNumber appointmentDate timeSlot status');

  res.status(201).json({
    success: true,
    message: 'Consultation saved and appointment marked Completed',
    data: populated,
  });
};