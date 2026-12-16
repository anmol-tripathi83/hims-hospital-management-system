import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { z } from 'zod';
import { User, Doctor } from '../models';

const loginSchema = z.object({
  email: z.string().email('Valid email address is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const createUserSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  email: z.string().email('Valid email address is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['ADMIN', 'RECEPTION', 'DOCTOR']),
  doctorId: z.string().optional().nullable(),
});

const signToken = (userId: string, role: string): string => {
  const secret = process.env.JWT_SECRET || 'fallback_dev_secret';
  const expiresIn = (process.env.JWT_EXPIRES_IN || '7d') as jwt.SignOptions['expiresIn'];
  return jwt.sign({ userId, role }, secret, { expiresIn });
};

// POST /api/auth/login
export const loginUser = async (req: Request, res: Response): Promise<void> => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid login credentials format',
    });
    return;
  }

  const { email, password } = parsed.data;
  const user = await User.findOne({ email: email.toLowerCase() }).populate('doctorId');

  if (!user || !user.active) {
    res.status(401).json({
      success: false,
      message: 'Invalid email or password, or account is inactive.',
    });
    return;
  }

  const isPasswordMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordMatch) {
    res.status(401).json({
      success: false,
      message: 'Invalid email or password.',
    });
    return;
  }

  const token = signToken(user._id.toString(), user.role);

  res.status(200).json({
    success: true,
    message: 'Login successful',
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      doctorProfile: user.doctorId || null,
    },
  });
};

// GET /api/auth/me
export const getCurrentUser = async (req: Request, res: Response): Promise<void> => {
  const user = await User.findById(req.user?.id).select('-passwordHash').populate('doctorId');
  if (!user) {
    res.status(404).json({ success: false, message: 'User not found' });
    return;
  }

  res.status(200).json({
    success: true,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      doctorProfile: user.doctorId || null,
    },
  });
};

// POST /api/auth/logout
export const logoutUser = (_req: Request, res: Response): void => {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
};

// GET /api/auth/users (Admin only)
export const getAllUsers = async (_req: Request, res: Response): Promise<void> => {
  const users = await User.find()
    .select('-passwordHash')
    .populate('doctorId', 'name department speciality')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: users.length,
    data: users,
  });
};

// POST /api/auth/users (Admin only)
export const createStaffUser = async (req: Request, res: Response): Promise<void> => {
  const parsed = createUserSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid user data',
    });
    return;
  }

  const { name, email, password, role, doctorId } = parsed.data;

  if (role === 'DOCTOR' && doctorId && !mongoose.Types.ObjectId.isValid(doctorId)) {
    res.status(400).json({
      success: false,
      message: 'Invalid doctorId format provided.',
    });
    return;
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    res.status(409).json({
      success: false,
      message: 'A user with this email already exists.',
    });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const validDoctorObjectId =
    role === 'DOCTOR' && doctorId ? new mongoose.Types.ObjectId(doctorId) : undefined;

  const newUser = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role,
    doctorId: validDoctorObjectId,
    active: true,
  });

  if (role === 'DOCTOR' && validDoctorObjectId) {
    await Doctor.findByIdAndUpdate(validDoctorObjectId, { userId: newUser._id });
  }

  res.status(201).json({
    success: true,
    message: 'Staff account created successfully',
    data: {
      id: newUser._id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      active: newUser.active,
    },
  });
};

// PATCH /api/auth/users/:id/status (Admin only)
export const toggleUserStatus = async (req: Request, res: Response): Promise<void> => {
  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404).json({ success: false, message: 'User not found' });
    return;
  }

  if (user._id.toString() === req.user?.id) {
    res.status(400).json({ success: false, message: 'You cannot deactivate your own Admin account.' });
    return;
  }

  user.active = !user.active;
  await user.save();

  res.status(200).json({
    success: true,
    message: `User ${user.active ? 'activated' : 'deactivated'} successfully`,
    data: { id: user._id, active: user.active },
  });
};