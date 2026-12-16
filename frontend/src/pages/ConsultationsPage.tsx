import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Stethoscope,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  ClipboardList,
} from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import type { Appointment, Consultation, PrescriptionItem } from '../types/hims';

const EMPTY_MED: PrescriptionItem = {
  medicineName: '',
  dosage: '1 Tablet',
  frequency: 'Twice daily (BD)',
  duration: '5 Days',
  instructions: 'After meals',
};

export const ConsultationsPage: React.FC = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [selectedAptId, setSelectedAptId] = useState<string>(
    searchParams.get('appointmentId') || ''
  );
  const [showAllDoctors, setShowAllDoctors] = useState<boolean>(user?.role !== 'DOCTOR');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  // Clinical Form state
  const [symptoms, setSymptoms] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [notes, setNotes] = useState('');
  const [advice, setAdvice] = useState('');
  const [prescription, setPrescription] = useState<PrescriptionItem[]>([{ ...EMPTY_MED }]);

  const loadQueueAndHistory = async () => {
    setLoading(true);
    try {
      const doctorFilter =
        !showAllDoctors && user?.doctorProfile?._id ? { doctorId: user.doctorProfile._id } : {};

      const [aptRes, consRes] = await Promise.all([
        api.get('/appointments', { params: doctorFilter }),
        api.get('/consultations', { params: doctorFilter }),
      ]);

      const activeList: Appointment[] = (aptRes.data.data as Appointment[]).filter(
        (a) => a.status !== 'Cancelled'
      );
      setAppointments(activeList);
      setConsultations(consRes.data.data);

      // Auto-select first pending appointment if none selected yet
      const paramId = searchParams.get('appointmentId');
      if (paramId && activeList.some((a) => a._id === paramId)) {
        setSelectedAptId(paramId);
      } else if (!selectedAptId && activeList.length > 0) {
        const firstPending = activeList.find((a) => a.status !== 'Completed') || activeList[0];
        setSelectedAptId(firstPending._id);
      }
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQueueAndHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showAllDoctors]);

  // Load existing consultation notes whenever selectedAptId changes
  useEffect(() => {
    const loadExistingConsultation = async () => {
      if (!selectedAptId) return;
      try {
        const res = await api.get(`/consultations/appointment/${selectedAptId}`);
        const existing: Consultation | null = res.data.data;
        if (existing) {
          setSymptoms(existing.symptoms);
          setDiagnosis(existing.diagnosis);
          setNotes(existing.notes || '');
          setAdvice(existing.advice || '');
          setPrescription(
            existing.prescription && existing.prescription.length > 0
              ? existing.prescription
              : [{ ...EMPTY_MED }]
          );
        } else {
          setSymptoms('');
          setDiagnosis('');
          setNotes('');
          setAdvice('');
          setPrescription([{ ...EMPTY_MED }]);
        }
      } catch {
        // Keep clean form if none exists yet
      }
    };

    loadExistingConsultation();
  }, [selectedAptId]);

  const selectedAppointment = appointments.find((a) => a._id === selectedAptId);

  const handleSelectAppointment = (id: string) => {
    setSelectedAptId(id);
    setSearchParams({ appointmentId: id });
    setFeedback(null);
  };

  const addMedicineRow = () => {
    setPrescription([...prescription, { ...EMPTY_MED }]);
  };

  const removeMedicineRow = (index: number) => {
    setPrescription(prescription.filter((_, i) => i !== index));
  };

  const updateMedicineField = (
    index: number,
    field: keyof PrescriptionItem,
    value: string
  ) => {
    const updated = [...prescription];
    updated[index] = { ...updated[index], [field]: value };
    setPrescription(updated);
  };

  const handleSaveConsultation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAptId) return;

    setSaving(true);
    setFeedback(null);

    const validPrescription = prescription.filter((item) => item.medicineName.trim() !== '');

    try {
      const res = await api.post('/consultations', {
        appointmentId: selectedAptId,
        symptoms,
        diagnosis,
        notes,
        advice,
        prescription: validPrescription,
      });
      setFeedback({ type: 'success', message: res.data.message });
      loadQueueAndHistory();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Doctor Consultation Desk</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Record clinical findings, diagnosis, advice, and electronic prescriptions
          </p>
        </div>

        {user?.role === 'DOCTOR' && (
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 bg-white px-3 py-2 rounded-lg border border-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showAllDoctors}
              onChange={(e) => setShowAllDoctors(e.target.checked)}
              className="rounded text-teal-600 focus:ring-teal-500"
            />
            <span>Show All Doctors&apos; Appointments</span>
          </label>
        )}
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border flex items-center gap-2 text-sm ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Main Split Grid: Left Appointment Queue, Right Clinical Consultation Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Appointment Queue */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col max-h-[650px]">
          <div className="p-4 border-b border-slate-200 bg-slate-50">
            <h2 className="text-sm font-bold text-slate-900">
              OPD Consultation Queue ({appointments.length})
            </h2>
            <p className="text-xs text-slate-500">Select an appointment to document visit</p>
          </div>

          <div className="divide-y divide-slate-100 overflow-y-auto flex-1">
            {loading ? (
              <div className="p-6 text-center text-xs text-slate-500">Loading queue...</div>
            ) : appointments.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No active appointments found.
              </div>
            ) : (
              appointments.map((apt) => {
                const isSelected = apt._id === selectedAptId;
                return (
                  <button
                    key={apt._id}
                    type="button"
                    onClick={() => handleSelectAppointment(apt._id)}
                    className={`w-full text-left p-4 transition-colors ${
                      isSelected
                        ? 'bg-teal-50/90 border-l-4 border-l-teal-600'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-teal-700">
                        {apt.appointmentNumber}
                      </span>
                      <StatusBadge status={apt.status} />
                    </div>
                    <p className="font-semibold text-slate-900 text-sm mt-1">
                      {apt.patientId?.fullName}{' '}
                      <span className="text-xs font-normal text-slate-500">
                        ({apt.patientId?.uhid})
                      </span>
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {apt.doctorId?.name} &bull; {apt.appointmentDate}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">{apt.timeSlot}</p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Clinical Consultation Form */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 shadow-sm p-5 sm:p-6">
          {!selectedAppointment ? (
            <div className="py-16 text-center text-slate-500 text-sm">
              Select an appointment from the queue to record consultation notes.
            </div>
          ) : (
            <form onSubmit={handleSaveConsultation} className="space-y-5">
              {/* Patient Header Box */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Stethoscope className="w-4 h-4 text-teal-600" />
                    <span className="font-bold text-slate-900 text-base">
                      {selectedAppointment.patientId?.fullName}
                    </span>
                    <span className="text-xs font-mono bg-white px-2 py-0.5 rounded border border-slate-200 text-teal-700 font-semibold">
                      {selectedAppointment.patientId?.uhid}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    {selectedAppointment.patientId?.age} yrs &bull;{' '}
                    {selectedAppointment.patientId?.gender} &bull; Chief Complaint:{' '}
                    <span className="font-medium text-slate-800">{selectedAppointment.reason}</span>
                  </p>
                </div>
                <StatusBadge status={selectedAppointment.status} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Presenting Symptoms &amp; Vitals *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={symptoms}
                    onChange={(e) => setSymptoms(e.target.value)}
                    placeholder="e.g., Fever 101°F, dry cough, mild fatigue for 2 days"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Clinical Diagnosis *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                    placeholder="e.g., Acute Viral Upper Respiratory Tract Infection"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Doctor Visit Notes
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Examination findings, chest clear, hydration advised..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Patient Advice &amp; Follow-Up
                  </label>
                  <textarea
                    rows={2}
                    value={advice}
                    onChange={(e) => setAdvice(e.target.value)}
                    placeholder="Warm fluids, rest, return if fever persists beyond 48 hours"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Electronic Prescription Builder */}
              <div className="pt-3 border-t border-slate-200">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Prescription Medications (Rx)
                  </span>
                  <button
                    type="button"
                    onClick={addMedicineRow}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-teal-50 text-teal-700 hover:bg-teal-100 border border-teal-200 rounded-md text-xs font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Medicine</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {prescription.map((med, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-3 rounded-lg bg-slate-50 border border-slate-200 items-center"
                    >
                      <input
                        type="text"
                        placeholder="Medicine Name (e.g. Paracetamol 650mg)"
                        value={med.medicineName}
                        onChange={(e) => updateMedicineField(idx, 'medicineName', e.target.value)}
                        className="sm:col-span-4 px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Dosage"
                        value={med.dosage}
                        onChange={(e) => updateMedicineField(idx, 'dosage', e.target.value)}
                        className="sm:col-span-2 px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Frequency"
                        value={med.frequency}
                        onChange={(e) => updateMedicineField(idx, 'frequency', e.target.value)}
                        className="sm:col-span-3 px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Duration"
                        value={med.duration}
                        onChange={(e) => updateMedicineField(idx, 'duration', e.target.value)}
                        className="sm:col-span-2 px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                      />
                      <div className="sm:col-span-1 flex justify-end">
                        {prescription.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeMedicineRow(idx)}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded"
                            title="Remove medicine"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:bg-teal-400 text-white text-sm font-semibold rounded-lg shadow-sm"
                >
                  {saving ? 'Saving Consultation...' : 'Save Consultation & Mark Completed'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Recent Consultations Log */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center gap-2">
          <ClipboardList className="w-4 h-4 text-teal-600" />
          <h2 className="text-sm font-bold text-slate-900">
            Completed Consultations Log ({consultations.length})
          </h2>
        </div>

        {consultations.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500">
            No consultations recorded yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {consultations.map((c) => {
              const pat = typeof c.patientId === 'object' ? c.patientId : null;
              const doc = typeof c.doctorId === 'object' ? c.doctorId : null;
              return (
                <div key={c._id} className="p-4 text-sm space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-slate-900">
                      {pat?.fullName}{' '}
                      <span className="text-xs font-mono text-teal-700">({pat?.uhid})</span> —{' '}
                      <span className="text-slate-700">{c.diagnosis}</span>
                    </p>
                    <span className="text-xs text-slate-500">
                      By {doc?.name} &bull; {new Date(c.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    <strong>Symptoms:</strong> {c.symptoms} | <strong>Advice:</strong>{' '}
                    {c.advice || 'N/A'}
                  </p>
                  {c.prescription?.length > 0 && (
                    <p className="text-xs text-teal-700">
                      <strong>Prescription:</strong>{' '}
                      {c.prescription
                        .map((m) => `${m.medicineName} (${m.dosage}, ${m.frequency}, ${m.duration})`)
                        .join('; ')}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};