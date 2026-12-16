import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BedDouble,
  UserPlus,
  Plus,
  Search,
  X,
  CheckCircle2,
  AlertCircle,
  ReceiptIndianRupee,
  FileCheck2,
} from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import type {
  Admission,
  Bed,
  BedStatus,
  BedType,
  DoctorProfile,
  Patient,
} from '../types/hims';

export const AdmissionsPage: React.FC = () => {
  const { user } = useAuth();
  const canAdmit = user?.role === 'ADMIN' || user?.role === 'RECEPTION';
  const isAdmin = user?.role === 'ADMIN';

  const [beds, setBeds] = useState<Bed[]>([]);
  const [admissions, setAdmissions] = useState<Admission[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);

  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Admitted' | 'Discharged'>('Admitted');
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  // Admit Patient Modal
  const [admitOpen, setAdmitOpen] = useState(false);
  const [submittingAdmit, setSubmittingAdmit] = useState(false);
  const [admitForm, setAdmitForm] = useState({
    patientId: '',
    doctorId: '',
    bedId: '',
    department: '',
    reason: '',
  });

  // Add New Bed Modal (Admin)
  const [bedModalOpen, setBedModalOpen] = useState(false);
  const [submittingBed, setSubmittingBed] = useState(false);
  const [bedForm, setBedForm] = useState({
    wardName: 'General Ward A',
    roomNumber: 'GW-103',
    bedNumber: '',
    type: 'General' as BedType,
    dailyRate: '1500',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [bedsRes, admRes, patRes, docRes] = await Promise.all([
        api.get('/beds'),
        api.get('/admissions', {
          params: {
            ...(statusFilter !== 'ALL' && { status: statusFilter }),
            ...(search.trim() && { search: search.trim() }),
          },
        }),
        api.get('/patients'),
        api.get('/doctors', { params: { activeOnly: 'true' } }),
      ]);
      setBeds(bedsRes.data.data);
      setAdmissions(admRes.data.data);
      setPatients(patRes.data.data);
      setDoctors(docRes.data.data);
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const availableBeds = beds.filter((b) => b.status === 'Available');

  const openAdmitModal = (preselectedBedId = '') => {
    const defaultDoc = doctors[0];
    setAdmitForm({
      patientId: patients[0]?._id || '',
      doctorId: defaultDoc?._id || '',
      bedId: preselectedBedId || availableBeds[0]?._id || '',
      department: defaultDoc?.department || '',
      reason: '',
    });
    setAdmitOpen(true);
  };

  const handleDoctorChange = (doctorId: string) => {
    const doc = doctors.find((d) => d._id === doctorId);
    setAdmitForm({
      ...admitForm,
      doctorId,
      department: doc?.department || admitForm.department,
    });
  };

  const handleAdmitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingAdmit(true);
    setFeedback(null);

    try {
      const res = await api.post('/admissions', admitForm);
      setFeedback({ type: 'success', message: res.data.message });
      setAdmitOpen(false);
      loadData();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setSubmittingAdmit(false);
    }
  };

  const handleCreateBed = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingBed(true);
    setFeedback(null);

    try {
      const res = await api.post('/beds', {
        ...bedForm,
        dailyRate: Number(bedForm.dailyRate),
      });
      setFeedback({ type: 'success', message: res.data.message });
      setBedModalOpen(false);
      setBedForm({
        wardName: 'General Ward A',
        roomNumber: '',
        bedNumber: '',
        type: 'General',
        dailyRate: '1500',
      });
      loadData();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setSubmittingBed(false);
    }
  };

  const handleBedStatusChange = async (bedId: string, newStatus: BedStatus) => {
    setFeedback(null);
    try {
      const res = await api.patch(`/beds/${bedId}/status`, { status: newStatus });
      setFeedback({ type: 'success', message: res.data.message });
      loadData();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">IPD Admissions &amp; Bed Allocation</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Admit patients into available beds, monitor occupancy, and manage ward status
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {isAdmin && (
            <button
              onClick={() => setBedModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-sm font-semibold rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4 text-teal-600" />
              <span>Add Bed</span>
            </button>
          )}
          {canAdmit && (
            <button
              onClick={() => openAdmitModal()}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span>Admit Patient</span>
            </button>
          )}
        </div>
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

      {/* Visual Ward & Bed Matrix */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <BedDouble className="w-5 h-5 text-teal-600" />
            <h2 className="text-base font-bold text-slate-900">
              Live Hospital Bed Matrix ({availableBeds.length} Available / {beds.length} Total)
            </h2>
          </div>
          <div className="flex flex-wrap gap-2 text-xs text-slate-500">
            <span>Occupied beds can only be released through Discharge.</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {beds.map((bed) => {
            const isOccupied = bed.status === 'Occupied';
            const isAvailable = bed.status === 'Available';
            return (
              <div
                key={bed._id}
                className={`rounded-xl border p-4 flex flex-col justify-between transition-shadow ${
                  isOccupied
                    ? 'bg-rose-50/40 border-rose-200'
                    : isAvailable
                      ? 'bg-emerald-50/30 border-emerald-200'
                      : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-slate-900">
                      {bed.bedNumber}
                    </span>
                    <StatusBadge status={bed.status} />
                  </div>
                  <p className="text-xs font-medium text-slate-700 mt-1">
                    {bed.wardName} &bull; Room {bed.roomNumber}
                  </p>
                  <p className="text-xs text-slate-500">
                    {bed.type} &bull; ₹{bed.dailyRate.toLocaleString('en-IN')}/day
                  </p>

                  {isOccupied && bed.currentPatientId && (
                    <div className="mt-2.5 p-2 rounded-lg bg-white border border-rose-200/80 text-xs">
                      <p className="font-semibold text-slate-900 truncate">
                        {bed.currentPatientId.fullName}
                      </p>
                      <p className="text-slate-500 font-mono">{bed.currentPatientId.uhid}</p>
                    </div>
                  )}
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-200/70 flex items-center justify-between gap-2">
                  {isAvailable && canAdmit ? (
                    <button
                      onClick={() => openAdmitModal(bed._id)}
                      className="w-full py-1.5 px-2.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg transition-colors"
                    >
                      Allocate Bed
                    </button>
                  ) : !isOccupied && canAdmit ? (
                    <select
                      aria-label={`Change status for ${bed.bedNumber}`}
                      value={bed.status}
                      onChange={(e) => handleBedStatusChange(bed._id, e.target.value as BedStatus)}
                      className="w-full px-2 py-1 border border-slate-300 rounded-md text-xs bg-white"
                    >
                      <option value="Available">Mark Available</option>
                      <option value="Cleaning">Cleaning</option>
                      <option value="Maintenance">Maintenance</option>
                    </select>
                  ) : (
                    <span className="text-xs text-rose-700 font-medium">Locked (Inpatient)</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* IPD Admissions Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">IPD Admissions Registry</h2>
            <p className="text-xs text-slate-500">
              Track active inpatients, generate bills, or initiate discharge
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadData();
              }}
              className="flex gap-1.5"
            >
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search IPD #, patient, bed..."
                  className="pl-9 pr-3 py-1.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="px-3 py-1.5 bg-slate-800 text-white text-xs font-semibold rounded-lg hover:bg-slate-900"
              >
                Search
              </button>
            </form>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'Admitted' | 'Discharged')}
              className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-teal-500 focus:outline-none"
            >
              <option value="Admitted">Active Admitted</option>
              <option value="Discharged">Discharged</option>
              <option value="ALL">All Admissions</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading IPD admissions...</div>
        ) : admissions.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No admissions found for the selected filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                  <th className="py-3 px-4">IPD #</th>
                  <th className="py-3 px-4">Patient</th>
                  <th className="py-3 px-4">Ward &amp; Bed</th>
                  <th className="py-3 px-4">Attending Doctor</th>
                  <th className="py-3 px-4">Admitted On</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Workflow Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {admissions.map((adm) => (
                  <tr key={adm._id} className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-4 font-mono text-xs font-bold text-slate-800">
                      {adm.admissionNumber}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">{adm.patientId?.fullName}</p>
                      <p className="text-xs text-slate-500">{adm.patientId?.uhid}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-indigo-700">{adm.bedId?.bedNumber}</p>
                      <p className="text-xs text-slate-500">
                        {adm.bedId?.wardName} (₹{adm.bedId?.dailyRate}/day)
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-800">{adm.doctorId?.name}</p>
                      <p className="text-xs text-slate-500">{adm.department}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {new Date(adm.admissionAt).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={adm.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                      {adm.status === 'Admitted' && (
                        <>
                          {user?.role !== 'DOCTOR' && (
                            <Link
                              to={`/billing?patientId=${adm.patientId?._id}&admissionId=${adm._id}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200 rounded-md text-xs font-semibold"
                            >
                              <ReceiptIndianRupee className="w-3.5 h-3.5" />
                              <span>Bill</span>
                            </Link>
                          )}
                          <Link
                            to={`/discharge?admissionId=${adm._id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded-md text-xs font-semibold"
                          >
                            <FileCheck2 className="w-3.5 h-3.5" />
                            <span>Discharge</span>
                          </Link>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Admit Patient Modal */}
      {admitOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-xl border border-slate-200 overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">New IPD Patient Admission</h2>
              <button
                onClick={() => setAdmitOpen(false)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAdmitSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Select Patient *
                </label>
                <select
                  required
                  value={admitForm.patientId}
                  onChange={(e) => setAdmitForm({ ...admitForm, patientId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-teal-500 focus:outline-none"
                >
                  <option value="">-- Choose Patient --</option>
                  {patients.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.uhid} — {p.fullName} ({p.age}y, {p.gender})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Attending Doctor *
                  </label>
                  <select
                    required
                    value={admitForm.doctorId}
                    onChange={(e) => handleDoctorChange(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  >
                    <option value="">-- Choose Doctor --</option>
                    {doctors.map((d) => (
                      <option key={d._id} value={d._id}>
                        {d.name} ({d.department})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Department *
                  </label>
                  <input
                    type="text"
                    required
                    value={admitForm.department}
                    onChange={(e) => setAdmitForm({ ...admitForm, department: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Allocate Available Bed *
                </label>
                <select
                  required
                  value={admitForm.bedId}
                  onChange={(e) => setAdmitForm({ ...admitForm, bedId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-teal-500 focus:outline-none"
                >
                  <option value="">-- Select Available Bed --</option>
                  {availableBeds.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.bedNumber} — {b.wardName} ({b.type}, ₹{b.dailyRate}/day)
                    </option>
                  ))}
                </select>
                {availableBeds.length === 0 && (
                  <p className="text-xs text-rose-600 mt-1">
                    No available beds currently. Discharge an inpatient or mark a Cleaning bed as Available.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Reason for Admission *
                </label>
                <textarea
                  required
                  rows={2}
                  value={admitForm.reason}
                  onChange={(e) => setAdmitForm({ ...admitForm, reason: e.target.value })}
                  placeholder="e.g., Inpatient observation and IV antibiotic therapy"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAdmitOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingAdmit || availableBeds.length === 0}
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-700 disabled:bg-teal-400 text-white rounded-lg text-sm font-semibold"
                >
                  {submittingAdmit ? 'Admitting...' : 'Confirm Admission & Lock Bed'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add New Bed Modal (Admin) */}
      {bedModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Add New Hospital Bed</h2>
              <button
                onClick={() => setBedModalOpen(false)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBed} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ward Name *</label>
                <input
                  type="text"
                  required
                  value={bedForm.wardName}
                  onChange={(e) => setBedForm({ ...bedForm, wardName: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Room Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={bedForm.roomNumber}
                    onChange={(e) => setBedForm({ ...bedForm, roomNumber: e.target.value })}
                    placeholder="GW-104"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Bed Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={bedForm.bedNumber}
                    onChange={(e) => setBedForm({ ...bedForm, bedNumber: e.target.value })}
                    placeholder="BED-104"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Bed Type *</label>
                  <select
                    value={bedForm.type}
                    onChange={(e) => setBedForm({ ...bedForm, type: e.target.value as BedType })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="General">General</option>
                    <option value="Semi-Private">Semi-Private</option>
                    <option value="Private">Private</option>
                    <option value="ICU">ICU</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Daily Rate (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={bedForm.dailyRate}
                    onChange={(e) => setBedForm({ ...bedForm, dailyRate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setBedModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingBed}
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-sm font-semibold"
                >
                  {submittingBed ? 'Saving...' : 'Create Bed'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};