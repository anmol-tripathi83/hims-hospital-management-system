import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Admission, Bed, Bill, Discharge } from '../models';

const createDischargeSchema = z.object({
  admissionId: z.string().min(1, 'Admission ID is required'),
  dischargeAt: z.string().optional(),
  finalDiagnosis: z.string().min(2, 'Final diagnosis is required'),
  summary: z.string().min(5, 'Discharge clinical summary is required'),
  advice: z.string().min(3, 'Post-discharge advice is required'),
  followUpDate: z.string().optional().default(''),
  adminOverride: z.boolean().optional().default(false),
  overrideReason: z.string().optional().default(''),
});

// Helper to find the relevant bill for an admission
const findAdmissionBill = async (
  admissionId: mongoose.Types.ObjectId,
  patientId: mongoose.Types.ObjectId
) => {
  let bill = await Bill.findOne({ admissionId }).sort({ createdAt: -1 });
  if (!bill) {
    bill = await Bill.findOne({ patientId }).sort({ createdAt: -1 });
  }
  return bill;
};

// GET /api/discharges
export const getDischarges = async (_req: Request, res: Response): Promise<void> => {
  const discharges = await Discharge.find()
    .populate('patientId', 'uhid fullName age gender phone')
    .populate('doctorId', 'name department speciality')
    .populate('admissionId', 'admissionNumber admissionAt dischargeAt status')
    .populate('billId', 'billNumber grandTotal paidAmount balance paymentStatus')
    .populate('overriddenBy', 'name email role')
    .sort({ dischargeAt: -1 });

  res.status(200).json({
    success: true,
    count: discharges.length,
    data: discharges,
  });
};

// GET /api/discharges/preview/:admissionId (Shows final bill & balance before discharge)
export const getDischargePreview = async (req: Request, res: Response): Promise<void> => {
  const admissionId = String(req.params.admissionId);
  if (!mongoose.Types.ObjectId.isValid(admissionId)) {
    res.status(400).json({ success: false, message: 'Invalid admission ID' });
    return;
  }

  const admission = await Admission.findById(admissionId)
    .populate('patientId', 'uhid fullName age gender phone address')
    .populate('doctorId', 'name department speciality')
    .populate('bedId', 'wardName roomNumber bedNumber type dailyRate status');

  if (!admission) {
    res.status(404).json({ success: false, message: 'Admission not found' });
    return;
  }

  const bill = await findAdmissionBill(
    admission._id as mongoose.Types.ObjectId,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (admission.patientId as any)._id
  );

  const outstandingBalance = bill ? bill.balance : 0;
  const hasBill = Boolean(bill);
  const canDischargeNormally = hasBill && outstandingBalance === 0;

  res.status(200).json({
    success: true,
    data: {
      admission,
      bill: bill || null,
      hasBill,
      outstandingBalance,
      canDischargeNormally,
    },
  });
};

// POST /api/discharges (Finalize discharge, enforce payment check / Admin override, release bed)
export const createDischarge = async (req: Request, res: Response): Promise<void> => {
  const parsed = createDischargeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid discharge details',
    });
    return;
  }

  const {
    admissionId,
    dischargeAt,
    finalDiagnosis,
    summary,
    advice,
    followUpDate,
    adminOverride,
    overrideReason,
  } = parsed.data;

  if (!mongoose.Types.ObjectId.isValid(admissionId)) {
    res.status(400).json({ success: false, message: 'Invalid admission ID format' });
    return;
  }

  const admission = await Admission.findById(admissionId);
  if (!admission) {
    res.status(404).json({ success: false, message: 'Admission record not found' });
    return;
  }

  if (admission.status === 'Discharged') {
    res.status(400).json({
      success: false,
      message: `Admission ${admission.admissionNumber} is already discharged.`,
    });
    return;
  }

  const bill = await findAdmissionBill(
    admission._id as mongoose.Types.ObjectId,
    admission.patientId
  );

  const hasUnpaidDues = !bill || bill.balance > 0;
  let finalStatus: 'Completed' | 'Admin Override' = 'Completed';
  let overriddenByObjectId: mongoose.Types.ObjectId | undefined = undefined;

  if (hasUnpaidDues) {
    const dueMessage = !bill
      ? 'No final bill has been generated for this admission.'
      : `Discharge blocked: Outstanding bill balance of ₹${bill.balance} (${bill.billNumber}) must be settled first.`;

    if (!adminOverride) {
      res.status(400).json({
        success: false,
        message: `${dueMessage} Settle dues or request an authorized Admin override.`,
        requiresOverride: true,
        outstandingBalance: bill ? bill.balance : null,
      });
      return;
    }

    if (req.user?.role !== 'ADMIN') {
      res.status(403).json({
        success: false,
        message: 'Forbidden: Only an Admin can override pending dues during discharge.',
      });
      return;
    }

    if (!overrideReason || overrideReason.trim().length < 5) {
      res.status(400).json({
        success: false,
        message: 'An audit reason (at least 5 characters) is required when applying an Admin override.',
      });
      return;
    }

    finalStatus = 'Admin Override';
    if (req.user?.id && mongoose.Types.ObjectId.isValid(req.user.id)) {
      overriddenByObjectId = new mongoose.Types.ObjectId(req.user.id);
    }
  }

  const dischargeDate = dischargeAt ? new Date(dischargeAt) : new Date();

  const discharge = await Discharge.create({
    admissionId: admission._id,
    patientId: admission.patientId,
    doctorId: admission.doctorId,
    billId: bill ? bill._id : undefined,
    dischargeAt: dischargeDate,
    finalDiagnosis,
    summary,
    advice,
    followUpDate,
    finalStatus,
    overrideReason: finalStatus === 'Admin Override' ? overrideReason.trim() : '',
    overriddenBy: overriddenByObjectId,
  });

  // 1. Update Admission status to Discharged
  admission.status = 'Discharged';
  admission.dischargeAt = dischargeDate;
  await admission.save();

  // 2. Release Bed back to Available
  await Bed.findByIdAndUpdate(admission.bedId, {
    $set: {
      status: 'Available',
      currentPatientId: null,
      currentAdmissionId: null,
    },
  });

  const populated = await Discharge.findById(discharge._id)
    .populate('patientId', 'uhid fullName age gender phone')
    .populate('doctorId', 'name department speciality')
    .populate('admissionId', 'admissionNumber admissionAt dischargeAt status')
    .populate('billId', 'billNumber grandTotal paidAmount balance paymentStatus')
    .populate('overriddenBy', 'name email role');

  res.status(201).json({
    success: true,
    message:
      finalStatus === 'Admin Override'
        ? 'Patient discharged with audited Admin Override and bed released to Available'
        : 'Patient discharged successfully and bed released to Available',
    data: populated,
  });
};