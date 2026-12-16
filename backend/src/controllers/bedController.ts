import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Bed } from '../models';

const createBedSchema = z.object({
  wardName: z.string().min(2, 'Ward name is required'),
  roomNumber: z.string().min(1, 'Room number is required'),
  bedNumber: z.string().min(2, 'Bed number is required'),
  type: z.enum(['General', 'Semi-Private', 'Private', 'ICU']),
  dailyRate: z.coerce.number().min(0, 'Daily rate must be 0 or greater'),
  status: z.enum(['Available', 'Occupied', 'Cleaning', 'Maintenance']).optional().default('Available'),
});

const updateBedStatusSchema = z.object({
  status: z.enum(['Available', 'Occupied', 'Cleaning', 'Maintenance']),
});

// GET /api/beds
export const getBeds = async (req: Request, res: Response): Promise<void> => {
  const { status, type, wardName } = req.query;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const filter: Record<string, any> = {};
  if (status && typeof status === 'string' && status !== 'ALL') {
    filter.status = status;
  }
  if (type && typeof type === 'string' && type !== 'ALL') {
    filter.type = type;
  }
  if (wardName && typeof wardName === 'string') {
    filter.wardName = { $regex: wardName, $options: 'i' };
  }

  const beds = await Bed.find(filter)
    .populate('currentPatientId', 'uhid fullName age gender phone')
    .populate('currentAdmissionId', 'admissionNumber admissionAt')
    .sort({ wardName: 1, bedNumber: 1 });

  res.status(200).json({
    success: true,
    count: beds.length,
    data: beds,
  });
};

// POST /api/beds (Admin only)
export const createBed = async (req: Request, res: Response): Promise<void> => {
  const parsed = createBedSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid bed details',
    });
    return;
  }

  const existing = await Bed.findOne({ bedNumber: parsed.data.bedNumber.trim() });
  if (existing) {
    res.status(409).json({
      success: false,
      message: `Bed number "${parsed.data.bedNumber}" already exists.`,
    });
    return;
  }

  const bed = await Bed.create(parsed.data);
  res.status(201).json({
    success: true,
    message: `Bed ${bed.bedNumber} created successfully`,
    data: bed,
  });
};

// PATCH /api/beds/:id/status (Admin & Reception)
export const updateBedStatus = async (req: Request, res: Response): Promise<void> => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({ success: false, message: 'Invalid bed ID' });
    return;
  }

  const parsed = updateBedStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid bed status',
    });
    return;
  }

  const bed = await Bed.findById(id);
  if (!bed) {
    res.status(404).json({ success: false, message: 'Bed not found' });
    return;
  }

  // Prevent manually changing Occupied beds without completing IPD Discharge
  if (bed.status === 'Occupied' && parsed.data.status !== 'Occupied') {
    res.status(400).json({
      success: false,
      message: 'Cannot manually change status of an Occupied bed. Complete patient discharge first.',
    });
    return;
  }

  if (parsed.data.status === 'Occupied' && !bed.currentAdmissionId) {
    res.status(400).json({
      success: false,
      message: 'Cannot manually set a bed to Occupied without an active IPD admission.',
    });
    return;
  }

  bed.status = parsed.data.status;
  await bed.save();

  res.status(200).json({
    success: true,
    message: `Bed ${bed.bedNumber} status updated to ${bed.status}`,
    data: bed,
  });
};