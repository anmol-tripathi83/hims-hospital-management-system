import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db';
import {
  User,
  Doctor,
  Patient,
  Bed,
  Appointment,
  Consultation,
  Admission,
  Bill,
  Payment,
  Discharge,
} from '../models';

const getTodayDateString = (): string => {
  return new Date().toISOString().split('T')[0];
};

const seedDatabase = async () => {
  try {
    await connectDB();
    console.log('Clearing existing demo data...');

    await Promise.all([
      User.deleteMany({}),
      Doctor.deleteMany({}),
      Patient.deleteMany({}),
      Bed.deleteMany({}),
      Appointment.deleteMany({}),
      Consultation.deleteMany({}),
      Admission.deleteMany({}),
      Bill.deleteMany({}),
      Payment.deleteMany({}),
      Discharge.deleteMany({}),
    ]);

    const passwordHash = await bcrypt.hash('Password@123', 10);

    // 1. Seed Doctors
    const doctors = await Doctor.insertMany([
      {
        name: 'Dr. Aarav Sharma',
        email: 'dr.sharma@hims.demo',
        phone: '+91-9811100001',
        department: 'Cardiology',
        speciality: 'Interventional Cardiologist',
        consultationFee: 800,
      },
      {
        name: 'Dr. Priya Nair',
        email: 'dr.priya@hims.demo',
        phone: '+91-9811100002',
        department: 'General Medicine',
        speciality: 'Internal Medicine Physician',
        consultationFee: 500,
      },
      {
        name: 'Dr. Vikram Mehta',
        email: 'dr.vikram@hims.demo',
        phone: '+91-9811100003',
        department: 'Orthopedics',
        speciality: 'Joint & Trauma Surgeon',
        consultationFee: 700,
      },
      {
        name: 'Dr. Ananya Rao',
        email: 'dr.ananya@hims.demo',
        phone: '+91-9811100004',
        department: 'Pediatrics',
        speciality: 'Consultant Pediatrician',
        consultationFee: 600,
      },
    ]);

    // 2. Seed Users (Admin, Reception, and 2 Doctor logins)
    const users = await User.insertMany([
      {
        name: 'System Admin',
        email: 'admin@hims.demo',
        passwordHash,
        role: 'ADMIN',
        active: true,
      },
      {
        name: 'Front Desk Reception',
        email: 'reception@hims.demo',
        passwordHash,
        role: 'RECEPTION',
        active: true,
      },
      {
        name: 'Dr. Aarav Sharma',
        email: 'dr.sharma@hims.demo',
        passwordHash,
        role: 'DOCTOR',
        doctorId: doctors[0]._id,
        active: true,
      },
      {
        name: 'Dr. Priya Nair',
        email: 'dr.priya@hims.demo',
        passwordHash,
        role: 'DOCTOR',
        doctorId: doctors[1]._id,
        active: true,
      },
    ]);

    // Link userId back to doctors
    doctors[0].userId = users[2]._id as mongoose.Types.ObjectId;
    doctors[1].userId = users[3]._id as mongoose.Types.ObjectId;
    await Promise.all([doctors[0].save(), doctors[1].save()]);

    // 3. Seed Wards & Beds
    const beds = await Bed.insertMany([
      { wardName: 'General Ward A', roomNumber: 'GW-101', bedNumber: 'BED-101', type: 'General', dailyRate: 1500, status: 'Available' },
      { wardName: 'General Ward A', roomNumber: 'GW-101', bedNumber: 'BED-102', type: 'General', dailyRate: 1500, status: 'Available' },
      { wardName: 'General Ward A', roomNumber: 'GW-102', bedNumber: 'BED-103', type: 'General', dailyRate: 1500, status: 'Cleaning' },
      { wardName: 'Semi-Private Ward', roomNumber: 'SP-201', bedNumber: 'BED-201', type: 'Semi-Private', dailyRate: 3000, status: 'Available' },
      { wardName: 'Semi-Private Ward', roomNumber: 'SP-202', bedNumber: 'BED-202', type: 'Semi-Private', dailyRate: 3000, status: 'Occupied' },
      { wardName: 'Private Suite', roomNumber: 'PV-301', bedNumber: 'BED-301', type: 'Private', dailyRate: 5500, status: 'Available' },
      { wardName: 'Private Suite', roomNumber: 'PV-302', bedNumber: 'BED-302', type: 'Private', dailyRate: 5500, status: 'Maintenance' },
      { wardName: 'Intensive Care Unit', roomNumber: 'ICU-01', bedNumber: 'ICU-101', type: 'ICU', dailyRate: 9000, status: 'Available' },
    ]);

    // 4. Seed Demo Patients
    const patients = await Patient.insertMany([
      {
        uhid: 'UHID-2026-0001',
        fullName: 'Rohan Verma',
        age: 42,
        dob: '1984-05-14',
        gender: 'Male',
        bloodGroup: 'B+',
        phone: '9876543210',
        address: '45 Green Park Extension, New Delhi',
        emergencyContact: { name: 'Neha Verma', phone: '9876543211', relation: 'Spouse' },
      },
      {
        uhid: 'UHID-2026-0002',
        fullName: 'Meera Kulkarni',
        age: 29,
        dob: '1997-08-22',
        gender: 'Female',
        bloodGroup: 'O+',
        phone: '9822011223',
        address: '12 Kothrud Main Road, Pune',
        emergencyContact: { name: 'Suresh Kulkarni', phone: '9822011224', relation: 'Father' },
      },
      {
        uhid: 'UHID-2026-0003',
        fullName: 'Kabir Malhotra',
        age: 58,
        dob: '1968-11-03',
        gender: 'Male',
        bloodGroup: 'A+',
        phone: '9810099887',
        address: '88 Sector 15, Chandigarh',
        emergencyContact: { name: 'Simran Malhotra', phone: '9810099888', relation: 'Daughter' },
      },
      {
        uhid: 'UHID-2026-0004',
        fullName: 'Sunita Devi',
        age: 35,
        dob: '1991-02-19',
        gender: 'Female',
        bloodGroup: 'AB+',
        phone: '9711223344',
        address: '19 Civil Lines, Jaipur',
        emergencyContact: { name: 'Rajesh Kumar', phone: '9711223345', relation: 'Husband' },
      },
    ]);

    const today = getTodayDateString();

    // 5. Seed Appointments & 1 Completed Consultation
    const appointments = await Appointment.insertMany([
      {
        appointmentNumber: 'APT-2026-0001',
        patientId: patients[0]._id,
        doctorId: doctors[0]._id,
        department: 'Cardiology',
        appointmentDate: today,
        timeSlot: '09:00 AM - 09:30 AM',
        status: 'Completed',
        reason: 'Mild chest tightness and routine blood pressure review',
      },
      {
        appointmentNumber: 'APT-2026-0002',
        patientId: patients[1]._id,
        doctorId: doctors[1]._id,
        department: 'General Medicine',
        appointmentDate: today,
        timeSlot: '10:00 AM - 10:30 AM',
        status: 'Confirmed',
        reason: 'Persistent seasonal fever and fatigue for 3 days',
      },
      {
        appointmentNumber: 'APT-2026-0003',
        patientId: patients[3]._id,
        doctorId: doctors[0]._id,
        department: 'Cardiology',
        appointmentDate: today,
        timeSlot: '11:30 AM - 12:00 PM',
        status: 'Booked',
        reason: 'Palpitations and ECG evaluation',
      },
    ]);

    await Consultation.create({
      appointmentId: appointments[0]._id,
      patientId: patients[0]._id,
      doctorId: doctors[0]._id,
      symptoms: 'Occasional chest heaviness on exertion, BP 145/92 mmHg',
      diagnosis: 'Stage 1 Essential Hypertension',
      notes: 'ECG normal sinus rhythm. Advised low-sodium diet and daily 30-minute brisk walk.',
      advice: 'Monitor BP morning and evening for 7 days; avoid excess caffeine.',
      prescription: [
        {
          medicineName: 'Telmisartan 40mg',
          dosage: '1 Tablet',
          frequency: 'Once daily (Morning)',
          duration: '30 Days',
          instructions: 'Take after breakfast',
        },
        {
          medicineName: 'Atorvastatin 10mg',
          dosage: '1 Tablet',
          frequency: 'Once daily (Night)',
          duration: '30 Days',
          instructions: 'Take after dinner',
        },
      ],
    });

    // 6. Seed 1 Active IPD Admission (Kabir Malhotra in BED-202) + Partially Paid Bill
    const occupiedBed = beds[4]; // BED-202 (Semi-Private, Rs. 3000/day)
    const admission = await Admission.create({
      admissionNumber: 'IPD-2026-0001',
      patientId: patients[2]._id,
      doctorId: doctors[0]._id,
      bedId: occupiedBed._id,
      department: 'Cardiology',
      reason: 'Observation for unstable angina and cardiac biomarker monitoring',
      admissionAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
      status: 'Admitted',
    });

    occupiedBed.currentPatientId = patients[2]._id as mongoose.Types.ObjectId;
    occupiedBed.currentAdmissionId = admission._id as mongoose.Types.ObjectId;
    await occupiedBed.save();

    const bill = await Bill.create({
      billNumber: 'BILL-2026-0001',
      patientId: patients[2]._id,
      admissionId: admission._id,
      items: [
        {
          category: 'Room/Bed',
          description: 'Semi-Private Ward (BED-202) - 2 Days',
          quantity: 2,
          unitPrice: 3000,
          total: 6000,
        },
        {
          category: 'Consultation',
          description: 'Cardiology Specialist Consultation (Dr. Aarav Sharma)',
          quantity: 1,
          unitPrice: 800,
          total: 800,
        },
        {
          category: 'Lab',
          description: 'Cardiac Troponin-I & Lipid Profile Panel',
          quantity: 1,
          unitPrice: 2200,
          total: 2200,
        },
      ],
      subtotal: 9000,
      discount: 0,
      taxRate: 5,
      taxAmount: 450,
      grandTotal: 9450,
      paidAmount: 5000,
      balance: 4450,
      paymentStatus: 'Partially Paid',
    });

    await Payment.create({
      paymentNumber: 'PAY-2026-0001',
      billId: bill._id,
      patientId: patients[2]._id,
      amount: 5000,
      mode: 'UPI',
      reference: 'UPI-REF-8923412',
      recordedBy: users[1]._id,
    });

    console.log('\n=========================================');
    console.log('Database Seeded Successfully!');
    console.log('Demo Login Credentials (Password: Password@123)');
    console.log('  Admin:     admin@hims.demo');
    console.log('  Reception: reception@hims.demo');
    console.log('  Doctor 1:  dr.sharma@hims.demo');
    console.log('  Doctor 2:  dr.priya@hims.demo');
    console.log('=========================================\n');

    process.exit(0);
  } catch (error) {
    console.error('Seed Error:', error);
    process.exit(1);
  }
};

seedDatabase();