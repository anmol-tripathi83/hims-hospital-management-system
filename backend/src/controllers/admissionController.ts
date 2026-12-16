import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Admission, Bed, Doctor, Patient } from '../models';
import { generateSequenceCode } from '../utils/generateCode';

const createAdmissionSchema = z.object({
  patientId: z.string().min(1, 'Patient is required'),
  doctorId: z.string().min(1, 'Attending doctor is required'),
  bedId: z.string().min(1, 'Available bed selection is required'),
  department: z.string().optional(),
  reason: z.string().min(2, 'Reason for admission is required'),
  admissionAt: z.string().optional(),
});

// GET /api/admissions
export const getAdmissions = async (req: Request, res: Response): Promise<void> => {
  const { status, search } = req.query;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const filter: Record<string, any> = {};
  if (status && typeof status === 'string' && status !== 'ALL') {
    filter.status = status;
  }

  let admissions = await Admission.find(filter)
    .populate('patientId', 'uhid fullName age gender phone')
    .populate('doctorId', 'name department speciality')
    .populate('bedId', 'wardName roomNumber bedNumber type dailyRate status')
    .sort({ admissionAt: -1 });

  if (search && typeof search === 'string' && search.trim() !== '') {
    const q = search.trim().toLowerCase();
    admissions = admissions.filter((adm) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const p = adm.patientId as any;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const b = adm.bedId as any;
      return (
        adm.admissionNumber.toLowerCase().includes(q) ||
        p?.fullName?.toLowerCase().includes(q) ||
        p?.uhid?.toLowerCase().includes(q) ||
        b?.bedNumber?.toLowerCase().includes(q)
      );
    });
  }

  res.status(200).json({
    success: true,
    count: admissions.length,
    data: admissions,
  });
};

// GET /api/admissions/:id
export const getAdmissionById = async (req: Request, res: Response): Promise<void> => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({ success: false, message: 'Invalid admission ID' });
    return;
  }

  const admission = await Admission.findById(id)
    .populate('patientId', 'uhid fullName age gender phone address emergencyContact')
    .populate('doctorId', 'name department speciality')
    .populate('bedId', 'wardName roomNumber bedNumber type dailyRate status');

  if (!admission) {
    res.status(404).json({ success: false, message: 'Admission record not found' });
    return;
  }

  res.status(200).json({
    success: true,
    data: admission,
  });
};

// POST /api/admissions (Admit patient & atomically allocate Available bed)
export const createAdmission = async (req: Request, res: Response): Promise<void> => {
  const parsed = createAdmissionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid admission details',
    });
    return;
  }

  const { patientId, doctorId, bedId, department, reason, admissionAt } = parsed.data;

  if (
    !mongoose.Types.ObjectId.isValid(patientId) ||
    !mongoose.Types.ObjectId.isValid(doctorId) ||
    !mongoose.Types.ObjectId.isValid(bedId)
  ) {
    res.status(400).json({ success: false, message: 'Invalid patientId, doctorId, or bedId format' });
    return;
  }

  const [patient, doctor] = await Promise.all([
    Patient.findById(patientId),
    Doctor.findById(doctorId),
  ]);

  if (!patient) {
    res.status(404).json({ success: false, message: 'Patient not found' });
    return;
  }
  if (!doctor) {
    res.status(404).json({ success: false, message: 'Attending doctor not found' });
    return;
  }

  // Prevent admitting a patient who is already admitted
  const activeAdmission = await Admission.findOne({
    patientId: patient._id,
    status: 'Admitted',
  });
  if (activeAdmission) {
    res.status(409).json({
      success: false,
      message: `Patient ${patient.fullName} (${patient.uhid}) is already admitted under ${activeAdmission.admissionNumber}.`,
    });
    return;
  }

  // Atomically claim the bed ONLY if its status is currently 'Available'
  const claimedBed = await Bed.findOneAndUpdate(
    { _id: new mongoose.Types.ObjectId(bedId), status: 'Available' },
    {
      $set: {
        status: 'Occupied',
        currentPatientId: patient._id,
      },
    },
    { new: true }
  );

  if (!claimedBed) {
    res.status(409).json({
      success: false,
      message: 'Selected bed is not available (already Occupied, Cleaning, or under Maintenance). Please select an Available bed.',
    });
    return;
  }

  const admissionNumber = await generateSequenceCode('IPD', Admission, 'admissionNumber');

  const admission = await Admission.create({
    admissionNumber,
    patientId: patient._id,
    doctorId: doctor._id,
    bedId: claimedBed._id,
    department: department || doctor.department,
    reason,
    admissionAt: admissionAt ? new Date(admissionAt) : new Date(),
    status: 'Admitted',
  });

  // Link admission ID onto the claimed bed
  claimedBed.currentAdmissionId = admission._id;
  await claimedBed.save();

  const populated = await Admission.findById(admission._id)
    .populate('patientId', 'uhid fullName age gender phone')
    .populate('doctorId', 'name department speciality')
    .populate('bedId', 'wardName roomNumber bedNumber type dailyRate status');

  res.status(201).json({
    success: true,
    message: `Patient admitted (${admissionNumber}) and allocated to ${claimedBed.bedNumber}`,
    data: populated,
  });
};