import React, { useEffect, useState } from 'react';
import {
  UserPlus,
  Search,
  Eye,
  Pencil,
  X,
  CheckCircle2,
  AlertCircle,
  Phone,
  MapPin,
} from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import type {
  Admission,
  Appointment,
  Bill,
  Consultation,
  DischargeRecord,
  Patient,
} from '../types/hims';

interface PatientHistoryResponse {
  patient: Patient;
  history: {
    appointments: Appointment[];
    consultations: Consultation[];
    admissions: Admission[];
    bills: Bill[];
    discharges: DischargeRecord[];
  };
}

const INITIAL_FORM = {
  fullName: '',
  age: '',
  dob: '',
  gender: 'Male' as 'Male' | 'Female' | 'Other',
  bloodGroup: 'O+',
  phone: '',
  address: '',
  emergencyName: '',
  emergencyPhone: '',
  emergencyRelation: 'Spouse',
};

export const PatientsPage: React.FC = () => {
  const { user } = useAuth();
  const canEdit = user?.role === 'ADMIN' || user?.role === 'RECEPTION';

  const [patients, setPatients] = useState<Patient[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  // Create / Edit Modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  // Patient History Modal state
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [selectedHistory, setSelectedHistory] = useState<PatientHistoryResponse | null>(null);

  const fetchPatients = async (query = '') => {
    setLoading(true);
    try {
      const res = await api.get('/patients', { params: query ? { search: query } : {} });
      setPatients(res.data.data);
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatients();
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchPatients(search);
  };

  const openCreateModal = () => {
    setEditingPatient(null);
    setForm(INITIAL_FORM);
    setFormOpen(true);
  };

  const openEditModal = (patient: Patient) => {
    setEditingPatient(patient);
    setForm({
      fullName: patient.fullName,
      age: String(patient.age),
      dob: patient.dob || '',
      gender: patient.gender,
      bloodGroup: patient.bloodGroup || 'Unknown',
      phone: patient.phone,
      address: patient.address,
      emergencyName: patient.emergencyContact?.name || '',
      emergencyPhone: patient.emergencyContact?.phone || '',
      emergencyRelation: patient.emergencyContact?.relation || '',
    });
    setFormOpen(true);
  };

  const handleSavePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const payload = {
      fullName: form.fullName,
      age: Number(form.age),
      dob: form.dob,
      gender: form.gender,
      bloodGroup: form.bloodGroup,
      phone: form.phone,
      address: form.address,
      emergencyContact: {
        name: form.emergencyName,
        phone: form.emergencyPhone,
        relation: form.emergencyRelation,
      },
    };

    try {
      if (editingPatient) {
        const res = await api.put(`/patients/${editingPatient._id}`, payload);
        setFeedback({ type: 'success', message: res.data.message });
      } else {
        const res = await api.post('/patients', payload);
        setFeedback({ type: 'success', message: res.data.message });
      }
      setFormOpen(false);
      fetchPatients(search);
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleViewHistory = async (patientId: string) => {
    setHistoryModalOpen(true);
    setHistoryLoading(true);
    setSelectedHistory(null);
    try {
      const res = await api.get(`/patients/${patientId}`);
      setSelectedHistory(res.data.data);
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
      setHistoryModalOpen(false);
    } finally {
      setHistoryLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Patient Registration &amp; Records</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Register patients with auto-generated UHID and inspect complete clinical &amp; billing history
          </p>
        </div>

        {canEdit && (
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors self-start"
          >
            <UserPlus className="w-4 h-4" />
            <span>Register New Patient</span>
          </button>
        )}
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border flex items-center justify-between text-sm ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="p-1 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search Bar */}
      <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by UHID (e.g., UHID-2026-0001), patient name, or phone number..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 bg-slate-800 hover:bg-slate-900 text-white text-sm font-semibold rounded-lg transition-colors"
        >
          Search
        </button>
        {search && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              fetchPatients('');
            }}
            className="px-4 py-2.5 bg-white border border-slate-300 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50"
          >
            Reset
          </button>
        )}
      </form>

      {/* Patients Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading patient records...</div>
        ) : patients.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No patient records found. Register a new patient to generate a UHID.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                  <th className="py-3 px-4">UHID</th>
                  <th className="py-3 px-4">Patient Details</th>
                  <th className="py-3 px-4">Contact &amp; Address</th>
                  <th className="py-3 px-4">Emergency Contact</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {patients.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-4 font-mono text-xs font-bold text-teal-700">
                      {p.uhid}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">{p.fullName}</p>
                      <p className="text-xs text-slate-500">
                        {p.age} yrs &bull; {p.gender} &bull; Blood: {p.bloodGroup || 'N/A'}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-slate-800 flex items-center gap-1 text-xs font-medium">
                        <Phone className="w-3.5 h-3.5 text-slate-400" /> {p.phone}
                      </p>
                      <p className="text-slate-500 flex items-center gap-1 text-xs mt-0.5 max-w-xs truncate">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" /> {p.address}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <p className="font-medium text-slate-800">
                        {p.emergencyContact?.name} ({p.emergencyContact?.relation})
                      </p>
                      <p className="text-slate-500">{p.emergencyContact?.phone}</p>
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => handleViewHistory(p._id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200 rounded-md text-xs font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Profile &amp; History</span>
                      </button>
                      {canEdit && (
                        <button
                          onClick={() => openEditModal(p)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-md text-xs font-semibold"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Patient Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-xl border border-slate-200 overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                {editingPatient
                  ? `Edit Patient (${editingPatient.uhid})`
                  : 'Register New Patient (Auto UHID)'}
              </h2>
              <button
                onClick={() => setFormOpen(false)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePatient} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="e.g., Arjun Mehta"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Age *</label>
                    <input
                      type="number"
                      required
                      min={0}
                      max={150}
                      value={form.age}
                      onChange={(e) => setForm({ ...form, age: e.target.value })}
                      placeholder="34"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Gender *
                    </label>
                    <select
                      value={form.gender}
                      onChange={(e) =>
                        setForm({ ...form, gender: e.target.value as 'Male' | 'Female' | 'Other' })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="9876543210"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      value={form.dob}
                      onChange={(e) => setForm({ ...form, dob: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Blood Group
                    </label>
                    <select
                      value={form.bloodGroup}
                      onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    >
                      {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'Unknown'].map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Residential Address *
                </label>
                <input
                  type="text"
                  required
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="House/Flat No, Street, City"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                />
              </div>

              <div className="pt-2 border-t border-slate-100">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Emergency Contact Details
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Contact Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.emergencyName}
                      onChange={(e) => setForm({ ...form, emergencyName: e.target.value })}
                      placeholder="Riya Mehta"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Contact Phone *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.emergencyPhone}
                      onChange={(e) => setForm({ ...form, emergencyPhone: e.target.value })}
                      placeholder="9876543219"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Relationship *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.emergencyRelation}
                      onChange={(e) => setForm({ ...form, emergencyRelation: e.target.value })}
                      placeholder="Spouse / Parent"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-700 disabled:bg-teal-400 text-white rounded-lg text-sm font-semibold"
                >
                  {saving ? 'Saving...' : editingPatient ? 'Update Patient' : 'Register Patient'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Patient Profile & Full Clinical History Modal */}
      {historyModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full shadow-xl border border-slate-200 overflow-hidden my-8 max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h2 className="text-lg font-bold text-slate-900">
                Patient Profile &amp; Longitudinal History
              </h2>
              <button
                onClick={() => setHistoryModalOpen(false)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              {historyLoading || !selectedHistory ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  Loading patient clinical &amp; billing records...
                </div>
              ) : (
                <>
                  {/* Demographics Card */}
                  <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-xs font-mono font-bold text-teal-700">
                        {selectedHistory.patient.uhid}
                      </span>
                      <p className="text-lg font-bold text-slate-900">
                        {selectedHistory.patient.fullName}
                      </p>
                      <p className="text-xs text-slate-600">
                        {selectedHistory.patient.age} yrs &bull; {selectedHistory.patient.gender}{' '}
                        &bull; Blood: {selectedHistory.patient.bloodGroup}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase">Contact</p>
                      <p className="text-slate-800 font-medium mt-0.5">
                        {selectedHistory.patient.phone}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {selectedHistory.patient.address}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase">
                        Emergency Contact
                      </p>
                      <p className="text-slate-800 font-medium mt-0.5">
                        {selectedHistory.patient.emergencyContact?.name} (
                        {selectedHistory.patient.emergencyContact?.relation})
                      </p>
                      <p className="text-xs text-slate-600">
                        {selectedHistory.patient.emergencyContact?.phone}
                      </p>
                    </div>
                  </div>

                  {/* Appointments History */}
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 mb-2">
                      OPD Appointments ({selectedHistory.history.appointments.length})
                    </h3>
                    {selectedHistory.history.appointments.length === 0 ? (
                      <p className="text-xs text-slate-500">No appointments recorded.</p>
                    ) : (
                      <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 text-xs">
                        {selectedHistory.history.appointments.map((apt) => (
                          <div key={apt._id} className="p-3 flex items-center justify-between">
                            <div>
                              <span className="font-mono font-semibold">{apt.appointmentNumber}</span>{' '}
                              &bull; {apt.appointmentDate} ({apt.timeSlot}) &bull;{' '}
                              <span className="font-medium">{apt.doctorId?.name}</span> (
                              {apt.department})
                            </div>
                            <StatusBadge status={apt.status} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Consultations History */}
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 mb-2">
                      Consultations &amp; Diagnoses ({selectedHistory.history.consultations.length})
                    </h3>
                    {selectedHistory.history.consultations.length === 0 ? (
                      <p className="text-xs text-slate-500">No consultation notes recorded.</p>
                    ) : (
                      <div className="space-y-2">
                        {selectedHistory.history.consultations.map((c) => (
                          <div
                            key={c._id}
                            className="p-3 border border-slate-200 rounded-lg text-xs space-y-1 bg-white"
                          >
                            <div className="flex justify-between font-semibold text-slate-800">
                              <span>Diagnosis: {c.diagnosis}</span>
                              <span className="text-slate-500">
                                {new Date(c.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                            <p className="text-slate-600">Symptoms: {c.symptoms}</p>
                            {c.advice && <p className="text-slate-600">Advice: {c.advice}</p>}
                            {c.prescription?.length > 0 && (
                              <p className="text-teal-700 font-medium">
                                Rx:{' '}
                                {c.prescription
                                  .map((m) => `${m.medicineName} (${m.dosage}, ${m.frequency})`)
                                  .join(' | ')}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Admissions & Discharges */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 mb-2">
                        IPD Admissions ({selectedHistory.history.admissions.length})
                      </h3>
                      {selectedHistory.history.admissions.length === 0 ? (
                        <p className="text-xs text-slate-500">No IPD admissions.</p>
                      ) : (
                        <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 text-xs">
                          {selectedHistory.history.admissions.map((adm) => (
                            <div key={adm._id} className="p-3 flex items-center justify-between">
                              <div>
                                <p className="font-semibold">{adm.admissionNumber}</p>
                                <p className="text-slate-500">
                                  Bed: {adm.bedId?.bedNumber} &bull; {adm.reason}
                                </p>
                              </div>
                              <StatusBadge status={adm.status} />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-slate-900 mb-2">
                        Billing History ({selectedHistory.history.bills.length})
                      </h3>
                      {selectedHistory.history.bills.length === 0 ? (
                        <p className="text-xs text-slate-500">No bills generated.</p>
                      ) : (
                        <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 text-xs">
                          {selectedHistory.history.bills.map((b) => (
                            <div key={b._id} className="p-3 flex items-center justify-between">
                              <div>
                                <p className="font-semibold">{b.billNumber}</p>
                                <p className="text-slate-500">
                                  Total: ₹{b.grandTotal} &bull; Balance: ₹{b.balance}
                                </p>
                              </div>
                              <StatusBadge status={b.paymentStatus} />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};