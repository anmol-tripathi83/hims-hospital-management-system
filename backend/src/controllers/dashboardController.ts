import { Request, Response } from 'express';
import {
  Patient,
  Appointment,
  Bed,
  Admission,
  Bill,
} from '../models';

// GET /api/dashboard
export const getDashboardSummary = async (_req: Request, res: Response): Promise<void> => {
  const todayStr = new Date().toISOString().split('T')[0];

  const [
    totalPatients,
    todaysAppointmentsCount,
    totalBeds,
    occupiedBeds,
    availableBeds,
    activeAdmissionsCount,
    bills,
    todaysAppointments,
    activeAdmissions,
  ] = await Promise.all([
    Patient.countDocuments(),
    Appointment.countDocuments({ appointmentDate: todayStr, status: { $ne: 'Cancelled' } }),
    Bed.countDocuments(),
    Bed.countDocuments({ status: 'Occupied' }),
    Bed.countDocuments({ status: 'Available' }),
    Admission.countDocuments({ status: 'Admitted' }),
    Bill.find()
      .populate('patientId', 'uhid fullName phone')
      .populate('admissionId', 'admissionNumber status')
      .sort({ createdAt: -1 }),
    Appointment.find({ appointmentDate: todayStr })
      .populate('patientId', 'uhid fullName age gender phone')
      .populate('doctorId', 'name department speciality')
      .sort({ timeSlot: 1 }),
    Admission.find({ status: 'Admitted' })
      .populate('patientId', 'uhid fullName age gender phone')
      .populate('doctorId', 'name department speciality')
      .populate('bedId', 'wardName roomNumber bedNumber type dailyRate')
      .sort({ admissionAt: -1 }),
  ]);

  const pendingDues = Number(
    bills.reduce((sum, bill) => sum + (bill.balance || 0), 0).toFixed(2)
  );
  const totalRevenueCollected = Number(
    bills.reduce((sum, bill) => sum + (bill.paidAmount || 0), 0).toFixed(2)
  );
  const pendingBills = bills.filter((b) => b.balance > 0);

  res.status(200).json({
    success: true,
    data: {
      cards: {
        totalPatients,
        todaysAppointments: todaysAppointmentsCount,
        totalBeds,
        occupiedBeds,
        availableBeds,
        activeAdmissions: activeAdmissionsCount,
        pendingDues,
        totalRevenueCollected,
      },
      todaysAppointments,
      activeAdmissions,
      pendingBills,
    },
  });
};