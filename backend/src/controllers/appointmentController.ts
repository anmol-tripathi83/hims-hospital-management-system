import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Appointment, Doctor, Patient } from '../models';
import { generateSequenceCode } from '../utils/generateCode';

const createAppointmentSchema = z.object({
  patientId: z.string().min(1, 'Patient is required'),
  doctorId: z.string().min(1, 'Doctor is required'),
  department: z.string().optional(),
  appointmentDate: z.string().min(8, 'Appointment date (YYYY-MM-DD) is required'),
  timeSlot: z.string().min(3, 'Time slot is required'),
  reason: z.string().min(2, 'Reason for visit is required'),
});

const updateStatusSchema = z.object({
  status: z.enum(['Booked', 'Confirmed', 'Checked-in', 'Completed', 'Cancelled']),
});

// GET /api/appointments
export const getAppointments = async (req: Request, res: Response): Promise<void> => {
  const { status, date, doctorId, patientId, search } = req.query;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const filter: Record<string, any> = {};

  if (status && typeof status === 'string' && status !== 'ALL') {
    filter.status = status;
  }
  if (date && typeof date === 'string') {
    filter.appointmentDate = date;
  }
  if (doctorId && typeof doctorId === 'string' && mongoose.Types.ObjectId.isValid(doctorId)) {
    filter.doctorId = new mongoose.Types.ObjectId(doctorId);
  }
  if (patientId && typeof patientId === 'string' && mongoose.Types.ObjectId.isValid(patientId)) {
    filter.patientId = new mongoose.Types.ObjectId(patientId);
  }

  let appointments = await Appointment.find(filter)
    .populate('patientId', 'uhid fullName age gender phone')
    .populate('doctorId', 'name department speciality consultationFee')
    .sort({ appointmentDate: -1, createdAt: -1 });

  if (search && typeof search === 'string' && search.trim() !== '') {
    const q = search.trim().toLowerCase();
    appointments = appointments.filter((apt) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const p = apt.patientId as any;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const d = apt.doctorId as any;
      return (
        apt.appointmentNumber.toLowerCase().includes(q) ||
        p?.fullName?.toLowerCase().includes(q) ||
        p?.uhid?.toLowerCase().includes(q) ||
        d?.name?.toLowerCase().includes(q)
      );
    });
  }

  res.status(200).json({
    success: true,
    count: appointments.length,
    data: appointments,
  });
};

// POST /api/appointments
export const createAppointment = async (req: Request, res: Response): Promise<void> => {
  const parsed = createAppointmentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid appointment details',
    });
    return;
  }

  const { patientId, doctorId, department, appointmentDate, timeSlot, reason } = parsed.data;

  if (!mongoose.Types.ObjectId.isValid(patientId) || !mongoose.Types.ObjectId.isValid(doctorId)) {
    res.status(400).json({ success: false, message: 'Invalid patientId or doctorId format' });
    return;
  }

  const [patient, doctor] = await Promise.all([
    Patient.findById(patientId),
    Doctor.findById(doctorId),
  ]);

  if (!patient) {
    res.status(404).json({ success: false, message: 'Selected patient not found' });
    return;
  }
  if (!doctor || !doctor.isActive) {
    res.status(404).json({ success: false, message: 'Selected doctor not found or inactive' });
    return;
  }

  // Prevent duplicate booking for the same doctor, date, and time slot (unless Cancelled)
  const duplicateSlot = await Appointment.findOne({
    doctorId: doctor._id,
    appointmentDate,
    timeSlot,
    status: { $ne: 'Cancelled' },
  });

  if (duplicateSlot) {
    res.status(409).json({
      success: false,
      message: `${doctor.name} is already booked on ${appointmentDate} for slot "${timeSlot}". Please select another slot.`,
    });
    return;
  }

  const appointmentNumber = await generateSequenceCode('APT', Appointment, 'appointmentNumber');

  const appointment = await Appointment.create({
    appointmentNumber,
    patientId: new mongoose.Types.ObjectId(patientId),
    doctorId: new mongoose.Types.ObjectId(doctorId),
    department: department || doctor.department,
    appointmentDate,
    timeSlot,
    status: 'Booked',
    reason,
  });

  const populated = await Appointment.findById(appointment._id)
    .populate('patientId', 'uhid fullName age gender phone')
    .populate('doctorId', 'name department speciality consultationFee');

  res.status(201).json({
    success: true,
    message: `Appointment ${appointmentNumber} booked successfully`,
    data: populated,
  });
};

// PATCH /api/appointments/:id/status
export const updateAppointmentStatus = async (req: Request, res: Response): Promise<void> => {
  const id = String(req.params.id);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({ success: false, message: 'Invalid appointment ID' });
    return;
  }

  const parsed = updateStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid appointment status',
    });
    return;
  }

  const appointment = await Appointment.findByIdAndUpdate(
    id,
    { status: parsed.data.status },
    { new: true }
  )
    .populate('patientId', 'uhid fullName age gender phone')
    .populate('doctorId', 'name department speciality');

  if (!appointment) {
    res.status(404).json({ success: false, message: 'Appointment not found' });
    return;
  }

  res.status(200).json({
    success: true,
    message: `Appointment marked as ${parsed.data.status}`,
    data: appointment,
  });
};