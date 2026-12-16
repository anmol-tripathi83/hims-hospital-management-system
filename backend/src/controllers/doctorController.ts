import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { Doctor, User } from '../models';

const createDoctorSchema = z.object({
  name: z.string().min(2, 'Doctor name is required'),
  email: z.string().email('Valid email is required'),
  phone: z.string().min(7, 'Valid phone number is required'),
  department: z.string().min(2, 'Department is required'),
  speciality: z.string().min(2, 'Speciality is required'),
  consultationFee: z.number().min(0).default(500),
  availableDays: z.array(z.string()).optional(),
  timeSlots: z.array(z.string()).optional(),
  createLoginAccount: z.boolean().optional(),
  password: z.string().min(6).optional(),
});

const updateDoctorSchema = z.object({
  name: z.string().min(2).optional(),
  phone: z.string().min(7).optional(),
  department: z.string().min(2).optional(),
  speciality: z.string().min(2).optional(),
  consultationFee: z.number().min(0).optional(),
  availableDays: z.array(z.string()).optional(),
  timeSlots: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
});

// GET /api/doctors
export const getDoctors = async (req: Request, res: Response): Promise<void> => {
  const { department, search, activeOnly } = req.query;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const filter: Record<string, any> = {};
  if (department && typeof department === 'string') {
    filter.department = { $regex: department, $options: 'i' };
  }
  if (activeOnly === 'true') {
    filter.isActive = true;
  }
  if (search && typeof search === 'string') {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { department: { $regex: search, $options: 'i' } },
      { speciality: { $regex: search, $options: 'i' } },
    ];
  }

  const doctors = await Doctor.find(filter).sort({ name: 1 });
  res.status(200).json({
    success: true,
    count: doctors.length,
    data: doctors,
  });
};

// GET /api/doctors/:id
export const getDoctorById = async (req: Request, res: Response): Promise<void> => {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) {
    res.status(404).json({ success: false, message: 'Doctor not found' });
    return;
  }

  res.status(200).json({
    success: true,
    data: doctor,
  });
};

// POST /api/doctors (Admin only)
export const createDoctor = async (req: Request, res: Response): Promise<void> => {
  const parsed = createDoctorSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid doctor details',
    });
    return;
  }

  const { createLoginAccount, password, ...doctorData } = parsed.data;

  const existingDoctor = await Doctor.findOne({ email: doctorData.email.toLowerCase() });
  if (existingDoctor) {
    res.status(409).json({
      success: false,
      message: 'A doctor with this email already exists.',
    });
    return;
  }

  const doctor = await Doctor.create({
    ...doctorData,
    email: doctorData.email.toLowerCase(),
  });

  // Optionally create a login account for the doctor simultaneously
  if (createLoginAccount && password) {
    const existingUser = await User.findOne({ email: doctorData.email.toLowerCase() });
    if (!existingUser) {
      const passwordHash = await bcrypt.hash(password, 10);
      const user = await User.create({
        name: doctor.name,
        email: doctor.email,
        passwordHash,
        role: 'DOCTOR',
        doctorId: doctor._id,
        active: true,
      });
      doctor.userId = user._id;
      await doctor.save();
    }
  }

  res.status(201).json({
    success: true,
    message: 'Doctor profile created successfully',
    data: doctor,
  });
};

// PUT /api/doctors/:id (Admin only)
export const updateDoctor = async (req: Request, res: Response): Promise<void> => {
  const parsed = updateDoctorSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid update payload',
    });
    return;
  }

  const doctor = await Doctor.findByIdAndUpdate(req.params.id, parsed.data, {
    new: true,
    runValidators: true,
  });

  if (!doctor) {
    res.status(404).json({ success: false, message: 'Doctor not found' });
    return;
  }

  res.status(200).json({
    success: true,
    message: 'Doctor profile updated successfully',
    data: doctor,
  });
};