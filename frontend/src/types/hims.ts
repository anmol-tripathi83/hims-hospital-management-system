export type UserRole = 'ADMIN' | 'RECEPTION' | 'DOCTOR';

export interface DoctorProfile {
  _id: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  speciality: string;
  consultationFee: number;
  availableDays: string[];
  timeSlots: string[];
  isActive: boolean;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  doctorProfile?: DoctorProfile | null;
}

export interface Patient {
  _id: string;
  uhid: string;
  fullName: string;
  age: number;
  dob?: string;
  gender: 'Male' | 'Female' | 'Other';
  bloodGroup?: string;
  phone: string;
  address: string;
  emergencyContact: {
    name: string;
    phone: string;
    relation: string;
  };
  createdAt: string;
}

export type AppointmentStatus = 'Booked' | 'Confirmed' | 'Checked-in' | 'Completed' | 'Cancelled';

export interface Appointment {
  _id: string;
  appointmentNumber: string;
  patientId: Pick<Patient, '_id' | 'uhid' | 'fullName' | 'age' | 'gender' | 'phone'>;
  doctorId: Pick<DoctorProfile, '_id' | 'name' | 'department' | 'speciality' | 'consultationFee'>;
  department: string;
  appointmentDate: string;
  timeSlot: string;
  status: AppointmentStatus;
  reason: string;
  createdAt: string;
}

export interface PrescriptionItem {
  medicineName: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions?: string;
}

export interface Consultation {
  _id: string;
  appointmentId: Appointment | string;
  patientId: Patient | string;
  doctorId: DoctorProfile | string;
  symptoms: string;
  diagnosis: string;
  notes: string;
  advice: string;
  prescription: PrescriptionItem[];
  createdAt: string;
}

export type BedStatus = 'Available' | 'Occupied' | 'Cleaning' | 'Maintenance';
export type BedType = 'General' | 'Semi-Private' | 'Private' | 'ICU';

export interface Bed {
  _id: string;
  wardName: string;
  roomNumber: string;
  bedNumber: string;
  type: BedType;
  dailyRate: number;
  status: BedStatus;
  currentPatientId?: Pick<Patient, '_id' | 'uhid' | 'fullName' | 'age' | 'gender' | 'phone'> | null;
  currentAdmissionId?: { _id: string; admissionNumber: string; admissionAt: string } | null;
}

export interface Admission {
  _id: string;
  admissionNumber: string;
  patientId: Pick<Patient, '_id' | 'uhid' | 'fullName' | 'age' | 'gender' | 'phone'>;
  doctorId: Pick<DoctorProfile, '_id' | 'name' | 'department' | 'speciality'>;
  bedId: Pick<Bed, '_id' | 'wardName' | 'roomNumber' | 'bedNumber' | 'type' | 'dailyRate' | 'status'>;
  department: string;
  reason: string;
  admissionAt: string;
  dischargeAt?: string | null;
  status: 'Admitted' | 'Discharged';
}

export type BillItemCategory = 'Consultation' | 'Room/Bed' | 'Procedure' | 'Lab' | 'Pharmacy' | 'Other';
export type PaymentStatus = 'Unpaid' | 'Partially Paid' | 'Paid';

export interface BillItem {
  _id?: string;
  category: BillItemCategory;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Bill {
  _id: string;
  billNumber: string;
  patientId: Pick<Patient, '_id' | 'uhid' | 'fullName' | 'phone' | 'age' | 'gender'>;
  admissionId?: { _id: string; admissionNumber: string; status: string; admissionAt?: string } | null;
  items: BillItem[];
  subtotal: number;
  discount: number;
  taxRate: number;
  taxAmount: number;
  grandTotal: number;
  paidAmount: number;
  balance: number;
  paymentStatus: PaymentStatus;
  createdAt: string;
}

export interface Payment {
  _id: string;
  paymentNumber: string;
  billId: string;
  amount: number;
  mode: 'Cash' | 'Card' | 'UPI' | 'Bank Transfer' | 'Insurance';
  reference: string;
  paidAt: string;
  recordedBy?: { name: string; role: string };
}

export interface DischargeRecord {
  _id: string;
  admissionId: { _id: string; admissionNumber: string; admissionAt: string; dischargeAt: string; status: string };
  patientId: Pick<Patient, '_id' | 'uhid' | 'fullName' | 'age' | 'gender' | 'phone'>;
  doctorId: Pick<DoctorProfile, '_id' | 'name' | 'department' | 'speciality'>;
  billId?: Pick<Bill, '_id' | 'billNumber' | 'grandTotal' | 'paidAmount' | 'balance' | 'paymentStatus'> | null;
  dischargeAt: string;
  finalDiagnosis: string;
  summary: string;
  advice: string;
  followUpDate?: string;
  finalStatus: 'Completed' | 'Admin Override';
  overrideReason?: string;
  overriddenBy?: { name: string; email: string; role: string } | null;
}