import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Admission, Bill, IBillItem, Patient, Payment } from '../models';
import { generateSequenceCode } from '../utils/generateCode';

const billItemInputSchema = z.object({
  category: z.enum(['Consultation', 'Room/Bed', 'Procedure', 'Lab', 'Pharmacy', 'Other']),
  description: z.string().min(2, 'Item description is required'),
  quantity: z.coerce.number().min(1, 'Quantity must be at least 1'),
  unitPrice: z.coerce.number().min(0, 'Unit price cannot be negative'),
});

const createBillSchema = z.object({
  patientId: z.string().min(1, 'Patient is required'),
  admissionId: z.string().optional().nullable(),
  items: z.array(billItemInputSchema).min(1, 'At least one bill item is required'),
  discount: z.coerce.number().min(0).optional().default(0),
  taxRate: z.coerce.number().min(0).max(100).optional().default(5),
});

const recordPaymentSchema = z.object({
  amount: z.coerce.number().min(0.01, 'Payment amount must be greater than 0'),
  mode: z.enum(['Cash', 'Card', 'UPI', 'Bank Transfer', 'Insurance']),
  reference: z.string().optional().default(''),
});

const recalculateBillTotals = (
  items: IBillItem[],
  discountInput: number,
  taxRateInput: number,
  paidAmountInput: number
) => {
  const normalizedItems: IBillItem[] = items.map((item) => ({
    category: item.category,
    description: item.description,
    quantity: Number(item.quantity),
    unitPrice: Number(item.unitPrice),
    total: Number((Number(item.quantity) * Number(item.unitPrice)).toFixed(2)),
  }));

  const subtotal = Number(
    normalizedItems.reduce((sum, item) => sum + item.total, 0).toFixed(2)
  );
  const discount = Number(Math.min(Math.max(0, discountInput), subtotal).toFixed(2));
  const taxableAmount = Number(Math.max(0, subtotal - discount).toFixed(2));
  const taxRate = Number(Math.max(0, taxRateInput).toFixed(2));
  const taxAmount = Number(((taxableAmount * taxRate) / 100).toFixed(2));
  const grandTotal = Number((taxableAmount + taxAmount).toFixed(2));
  const paidAmount = Number(Math.max(0, paidAmountInput).toFixed(2));
  const balance = Number(Math.max(0, grandTotal - paidAmount).toFixed(2));

  let paymentStatus: 'Unpaid' | 'Partially Paid' | 'Paid' = 'Unpaid';
  if (grandTotal === 0 || balance === 0) {
    paymentStatus = 'Paid';
  } else if (paidAmount > 0) {
    paymentStatus = 'Partially Paid';
  }

  return {
    items: normalizedItems,
    subtotal,
    discount,
    taxRate,
    taxAmount,
    grandTotal,
    paidAmount,
    balance,
    paymentStatus,
  };
};

// GET /api/bills
export const getBills = async (req: Request, res: Response): Promise<void> => {
  const { paymentStatus, patientId, search } = req.query;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const filter: Record<string, any> = {};
  if (paymentStatus && typeof paymentStatus === 'string' && paymentStatus !== 'ALL') {
    filter.paymentStatus = paymentStatus;
  }
  if (patientId && typeof patientId === 'string' && mongoose.Types.ObjectId.isValid(patientId)) {
    filter.patientId = new mongoose.Types.ObjectId(patientId);
  }

  let bills = await Bill.find(filter)
    .populate('patientId', 'uhid fullName phone age gender')
    .populate('admissionId', 'admissionNumber status admissionAt')
    .sort({ createdAt: -1 });

  if (search && typeof search === 'string' && search.trim() !== '') {
    const q = search.trim().toLowerCase();
    bills = bills.filter((bill) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const p = bill.patientId as any;
      return (
        bill.billNumber.toLowerCase().includes(q) ||
        p?.fullName?.toLowerCase().includes(q) ||
        p?.uhid?.toLowerCase().includes(q)
      );
    });
  }

  res.status(200).json({
    success: true,
    count: bills.length,
    data: bills,
  });
};

// GET /api/bills/:id (Bill details + payment history)
export const getBillById = async (req: Request, res: Response): Promise<void> => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({ success: false, message: 'Invalid bill ID' });
    return;
  }

  const bill = await Bill.findById(id)
    .populate('patientId', 'uhid fullName phone address age gender')
    .populate('admissionId', 'admissionNumber status admissionAt dischargeAt');

  if (!bill) {
    res.status(404).json({ success: false, message: 'Bill not found' });
    return;
  }

  const payments = await Payment.find({ billId: bill._id })
    .populate('recordedBy', 'name role')
    .sort({ paidAt: -1 });

  res.status(200).json({
    success: true,
    data: {
      bill,
      payments,
    },
  });
};

// POST /api/bills (Create itemized bill)
export const createBill = async (req: Request, res: Response): Promise<void> => {
  const parsed = createBillSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid bill details',
    });
    return;
  }

  const { patientId, admissionId, items, discount, taxRate } = parsed.data;

  if (!mongoose.Types.ObjectId.isValid(patientId)) {
    res.status(400).json({ success: false, message: 'Invalid patient ID format' });
    return;
  }

  const patient = await Patient.findById(patientId);
  if (!patient) {
    res.status(404).json({ success: false, message: 'Patient not found' });
    return;
  }

  let validAdmissionId: mongoose.Types.ObjectId | undefined = undefined;
  if (admissionId && admissionId.trim() !== '') {
    if (!mongoose.Types.ObjectId.isValid(admissionId)) {
      res.status(400).json({ success: false, message: 'Invalid admission ID format' });
      return;
    }
    const admission = await Admission.findById(admissionId);
    if (!admission) {
      res.status(404).json({ success: false, message: 'Selected IPD admission not found' });
      return;
    }
    validAdmissionId = admission._id as mongoose.Types.ObjectId;
  }

  const calculated = recalculateBillTotals(items as IBillItem[], discount, taxRate, 0);
  const billNumber = await generateSequenceCode('BILL', Bill, 'billNumber');

  const bill = await Bill.create({
    billNumber,
    patientId: patient._id,
    admissionId: validAdmissionId,
    ...calculated,
  });

  const populated = await Bill.findById(bill._id)
    .populate('patientId', 'uhid fullName phone age gender')
    .populate('admissionId', 'admissionNumber status');

  res.status(201).json({
    success: true,
    message: `Bill ${billNumber} created successfully`,
    data: populated,
  });
};

// POST /api/bills/:id/items (Add new charge line item to an existing bill)
export const addBillItem = async (req: Request, res: Response): Promise<void> => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({ success: false, message: 'Invalid bill ID' });
    return;
  }

  const parsed = billItemInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid bill line item',
    });
    return;
  }

  const bill = await Bill.findById(id);
  if (!bill) {
    res.status(404).json({ success: false, message: 'Bill not found' });
    return;
  }

  const updatedItems: IBillItem[] = [
    ...bill.items.map((item) => ({
      category: item.category,
      description: item.description,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      total: item.total,
    })),
    {
      category: parsed.data.category,
      description: parsed.data.description,
      quantity: parsed.data.quantity,
      unitPrice: parsed.data.unitPrice,
      total: Number((parsed.data.quantity * parsed.data.unitPrice).toFixed(2)),
    },
  ];

  const recalculated = recalculateBillTotals(
    updatedItems,
    bill.discount,
    bill.taxRate,
    bill.paidAmount
  );

  Object.assign(bill, recalculated);
  await bill.save();

  const populated = await Bill.findById(bill._id)
    .populate('patientId', 'uhid fullName phone age gender')
    .populate('admissionId', 'admissionNumber status');

  res.status(200).json({
    success: true,
    message: 'Charge item added and bill totals recalculated',
    data: populated,
  });
};

// POST /api/bills/:id/payments (Record payment against a bill)
export const recordPayment = async (req: Request, res: Response): Promise<void> => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({ success: false, message: 'Invalid bill ID' });
    return;
  }

  const parsed = recordPaymentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid payment details',
    });
    return;
  }

  const bill = await Bill.findById(id);
  if (!bill) {
    res.status(404).json({ success: false, message: 'Bill not found' });
    return;
  }

  if (bill.balance <= 0) {
    res.status(400).json({
      success: false,
      message: 'This bill is already fully paid.',
    });
    return;
  }

  const { amount, mode, reference } = parsed.data;
  if (amount > bill.balance) {
    res.status(400).json({
      success: false,
      message: `Payment amount (₹${amount}) cannot exceed the outstanding balance (₹${bill.balance}).`,
    });
    return;
  }

  const paymentNumber = await generateSequenceCode('PAY', Payment, 'paymentNumber');
  const recordedByObjectId =
    req.user?.id && mongoose.Types.ObjectId.isValid(req.user.id)
      ? new mongoose.Types.ObjectId(req.user.id)
      : undefined;

  const payment = await Payment.create({
    paymentNumber,
    billId: bill._id,
    patientId: bill.patientId,
    amount: Number(amount.toFixed(2)),
    mode,
    reference,
    paidAt: new Date(),
    recordedBy: recordedByObjectId,
  });

  const newPaidAmount = Number((bill.paidAmount + amount).toFixed(2));
  const recalculated = recalculateBillTotals(
    bill.items,
    bill.discount,
    bill.taxRate,
    newPaidAmount
  );

  Object.assign(bill, recalculated);
  await bill.save();

  const updatedBill = await Bill.findById(bill._id)
    .populate('patientId', 'uhid fullName phone age gender')
    .populate('admissionId', 'admissionNumber status');

  res.status(201).json({
    success: true,
    message: `Payment ${paymentNumber} of ₹${amount} recorded`,
    data: {
      payment,
      bill: updatedBill,
    },
  });
};