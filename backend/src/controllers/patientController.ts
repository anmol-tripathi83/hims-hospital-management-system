import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import {
  Patient,
  Appointment,
  Consultation,
  Admission,
  Bill,
  Discharge,
} from '../models';
import { generateSequenceCode } from '../utils/generateCode';

const patientSchema = z.object({
  fullName: z.string().min(2, 'Full name is required'),
  age: z.coerce.number().min(0, 'Age must be 0 or greater').max(150),
  dob: z.string().optional().default(''),
  gender: z.enum(['Male', 'Female', 'Other']),
  bloodGroup: z.string().optional().default('Unknown'),
  phone: z.string().min(7, 'Valid phone number is required'),
  address: z.string().min(3, 'Address is required'),
  emergencyContact: z.object({
    name: z.string().min(2, 'Emergency contact name is required'),
    phone: z.string().min(7, 'Emergency contact phone is required'),
    relation: z.string().min(2, 'Emergency contact relation is required'),
  }),
});

// GET /api/patients
export const getPatients = async (req: Request, res: Response): Promise<void> => {
  const { search } = req.query;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const filter: Record<string, any> = {};
  if (search && typeof search === 'string' && search.trim() !== '') {
    const q = search.trim();
    filter.$or = [
      { uhid: { $regex: q, $options: 'i' } },
      { fullName: { $regex: q, $options: 'i' } },
      { phone: { $regex: q, $options: 'i' } },
    ];
  }

  const patients = await Patient.find(filter).sort({ createdAt: -1 });
  res.status(200).json({
    success: true,
    count: patients.length,
    data: patients,
  });
};

// GET /api/patients/:id (Full profile + appointment, consultation, admission, billing & discharge history)
export const getPatientById = async (req: Request, res: Response): Promise<void> => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({ success: false, message: 'Invalid patient ID' });
    return;
  }

  const patient = await Patient.findById(id);
  if (!patient) {
    res.status(404).json({ success: false, message: 'Patient not found' });
    return;
  }

  const [appointments, consultations, admissions, bills, discharges] = await Promise.all([
    Appointment.find({ patientId: patient._id })
      .populate('doctorId', 'name department speciality')
      .sort({ appointmentDate: -1, createdAt: -1 }),
    Consultation.find({ patientId: patient._id })
      .populate('doctorId', 'name department speciality')
      .populate('appointmentId', 'appointmentNumber appointmentDate timeSlot')
      .sort({ createdAt: -1 }),
    Admission.find({ patientId: patient._id })
      .populate('doctorId', 'name department speciality')
      .populate('bedId', 'wardName roomNumber bedNumber type')
      .sort({ admissionAt: -1 }),
    Bill.find({ patientId: patient._id })
      .populate('admissionId', 'admissionNumber status')
      .sort({ createdAt: -1 }),
    Discharge.find({ patientId: patient._id })
      .populate('doctorId', 'name department')
      .populate('admissionId', 'admissionNumber admissionAt')
      .sort({ dischargeAt: -1 }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      patient,
      history: {
        appointments,
        consultations,
        admissions,
        bills,
        discharges,
      },
    },
  });
};

// POST /api/patients
export const createPatient = async (req: Request, res: Response): Promise<void> => {
  const parsed = patientSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid patient details',
    });
    return;
  }

  const uhid = await generateSequenceCode('UHID', Patient, 'uhid');
  const patient = await Patient.create({
    uhid,
    ...parsed.data,
  });

  res.status(201).json({
    success: true,
    message: `Patient registered successfully with UHID ${uhid}`,
    data: patient,
  });
};

// PUT /api/patients/:id
export const updatePatient = async (req: Request, res: Response): Promise<void> => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({ success: false, message: 'Invalid patient ID' });
    return;
  }

  const parsed = patientSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid update data',
    });
    return;
  }

  const patient = await Patient.findByIdAndUpdate(id, parsed.data, {
    new: true,
    runValidators: true,
  });

  if (!patient) {
    res.status(404).json({ success: false, message: 'Patient not found' });
    return;
  }

  res.status(200).json({
    success: true,
    message: 'Patient record updated successfully',
    data: patient,
  });
};