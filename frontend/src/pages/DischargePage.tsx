import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  FileCheck2,
  ShieldAlert,
  CheckCircle2,
  AlertCircle,
  ReceiptIndianRupee,
  BedDouble,
} from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import type { Admission, Bill, DischargeRecord } from '../types/hims';

interface DischargePreviewData {
  admission: Admission;
  bill: Bill | null;
  hasBill: boolean;
  outstandingBalance: number;
  canDischargeNormally: boolean;
}

export const DischargePage: React.FC = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const isAdmin = user?.role === 'ADMIN';

  const [activeAdmissions, setActiveAdmissions] = useState<Admission[]>([]);
  const [discharges, setDischarges] = useState<DischargeRecord[]>([]);
  const [selectedAdmissionId, setSelectedAdmissionId] = useState<string>(
    searchParams.get('admissionId') || ''
  );

  const [preview, setPreview] = useState<DischargePreviewData | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  // Discharge Form fields
  const [finalDiagnosis, setFinalDiagnosis] = useState('');
  const [summary, setSummary] = useState('');
  const [advice, setAdvice] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [adminOverride, setAdminOverride] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');

  const loadLists = async () => {
    try {
      const [admRes, disRes] = await Promise.all([
        api.get('/admissions', { params: { status: 'Admitted' } }),
        api.get('/discharges'),
      ]);
      const admitted: Admission[] = admRes.data.data;
      setActiveAdmissions(admitted);
      setDischarges(disRes.data.data);

      const paramId = searchParams.get('admissionId');
      if (paramId && admitted.some((a) => a._id === paramId)) {
        setSelectedAdmissionId(paramId);
      } else if (admitted.length > 0 && !admitted.some((a) => a._id === selectedAdmissionId)) {
        setSelectedAdmissionId(admitted[0]._id);
      } else if (admitted.length === 0) {
        setSelectedAdmissionId('');
        setPreview(null);
      }
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    }
  };

  useEffect(() => {
    loadLists();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const fetchPreview = async () => {
      if (!selectedAdmissionId) {
        setPreview(null);
        return;
      }
      setLoadingPreview(true);
      setAdminOverride(false);
      setOverrideReason('');
      try {
        const res = await api.get(`/discharges/preview/${selectedAdmissionId}`);
        setPreview(res.data.data);
      } catch (err) {
        setFeedback({ type: 'error', message: getErrorMessage(err) });
      } finally {
        setLoadingPreview(false);
      }
    };

    fetchPreview();
  }, [selectedAdmissionId]);

  const handleFinalizeDischarge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAdmissionId) return;

    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await api.post('/discharges', {
        admissionId: selectedAdmissionId,
        finalDiagnosis,
        summary,
        advice,
        followUpDate,
        adminOverride,
        overrideReason,
      });
      setFeedback({ type: 'success', message: res.data.message });
      setFinalDiagnosis('');
      setSummary('');
      setAdvice('');
      setFollowUpDate('');
      setAdminOverride(false);
      setOverrideReason('');
      setSearchParams({});
      await loadLists();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Patient Discharge Desk</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Verify final bill clearance, complete discharge summary, and release hospital bed to Available
        </p>
      </div>

      {/* Feedback Banner */}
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

      {/* Discharge Processing Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-5">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
            Select Active Inpatient for Discharge
          </label>
          <select
            value={selectedAdmissionId}
            onChange={(e) => {
              setSelectedAdmissionId(e.target.value);
              setSearchParams({ admissionId: e.target.value });
              setFeedback(null);
            }}
            className="w-full max-w-xl px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-teal-500 focus:outline-none"
          >
            {activeAdmissions.length === 0 ? (
              <option value="">-- No Active Inpatients Available for Discharge --</option>
            ) : (
              activeAdmissions.map((adm) => (
                <option key={adm._id} value={adm._id}>
                  {adm.admissionNumber} — {adm.patientId?.fullName} ({adm.patientId?.uhid}) | Bed{' '}
                  {adm.bedId?.bedNumber}
                </option>
              ))
            )}
          </select>
        </div>

        {loadingPreview ? (
          <div className="py-8 text-center text-sm text-slate-500">
            Checking admission &amp; final bill clearance...
          </div>
        ) : preview ? (
          <div className="space-y-6">
            {/* Admission & Financial Clearance Banner */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm space-y-1">
                <div className="flex items-center gap-2 text-slate-800 font-bold">
                  <BedDouble className="w-4 h-4 text-teal-600" />
                  <span>
                    {preview.admission.patientId?.fullName} ({preview.admission.patientId?.uhid})
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  Admission: <strong>{preview.admission.admissionNumber}</strong> &bull; Bed:{' '}
                  <strong>{preview.admission.bedId?.bedNumber}</strong> (
                  {preview.admission.bedId?.wardName})
                </p>
                <p className="text-xs text-slate-600">
                  Attending Doctor: {preview.admission.doctorId?.name} ({preview.admission.department})
                </p>
              </div>

              {/* Financial Clearance Box */}
              <div
                className={`p-4 rounded-xl border text-sm ${
                  preview.canDischargeNormally
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : 'bg-rose-50/80 border-rose-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Final Bill &amp; Balance Check
                  </span>
                  {preview.bill && <StatusBadge status={preview.bill.paymentStatus} />}
                </div>

                {!preview.bill ? (
                  <div className="mt-2 space-y-2">
                    <p className="text-xs font-semibold text-rose-700">
                      No itemized bill has been generated for this admission yet.
                    </p>
                    {user?.role !== 'DOCTOR' && (
                      <Link
                        to={`/billing?patientId=${preview.admission.patientId?._id}&admissionId=${preview.admission._id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-rose-600 text-white rounded-md text-xs font-semibold hover:bg-rose-700"
                      >
                        <ReceiptIndianRupee className="w-3.5 h-3.5" />
                        <span>Generate Bill Now</span>
                      </Link>
                    )}
                  </div>
                ) : (
                  <div className="mt-2 space-y-1 text-xs">
                    <p className="text-slate-700">
                      Bill <strong>{preview.bill.billNumber}</strong> &bull; Grand Total:{' '}
                      <strong>₹{preview.bill.grandTotal.toLocaleString('en-IN')}</strong> &bull;
                      Paid: <strong>₹{preview.bill.paidAmount.toLocaleString('en-IN')}</strong>
                    </p>
                    <p
                      className={`text-sm font-bold ${
                        preview.outstandingBalance === 0 ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      Outstanding Balance: ₹{preview.outstandingBalance.toLocaleString('en-IN')}
                    </p>
                    {preview.outstandingBalance > 0 && user?.role !== 'DOCTOR' && (
                      <Link
                        to="/billing"
                        className="inline-flex items-center gap-1 mt-1 px-3 py-1 bg-rose-600 text-white rounded-md text-xs font-semibold hover:bg-rose-700"
                      >
                        <ReceiptIndianRupee className="w-3.5 h-3.5" />
                        <span>Go to Billing to Settle Dues</span>
                      </Link>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Discharge Clinical Form */}
            <form onSubmit={handleFinalizeDischarge} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Final Diagnosis at Discharge *
                  </label>
                  <input
                    type="text"
                    required
                    value={finalDiagnosis}
                    onChange={(e) => setFinalDiagnosis(e.target.value)}
                    placeholder="e.g., Stabilized Unstable Angina"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Follow-Up Date
                  </label>
                  <input
                    type="date"
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Hospital Course &amp; Discharge Summary *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="Patient responded well to inpatient management; vitals stable at discharge."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Post-Discharge Medication &amp; Care Advice *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={advice}
                    onChange={(e) => setAdvice(e.target.value)}
                    placeholder="Continue prescribed oral medications, low-salt diet, review in OPD."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Admin Audited Override Block when dues remain */}
              {!preview.canDischargeNormally && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 space-y-3">
                  <div className="flex items-start gap-2 text-amber-900 text-xs">
                    <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0 text-amber-700" />
                    <div>
                      <p className="font-bold">
                        Discharge Blocked Due to Unsettled Dues (₹
                        {preview.outstandingBalance.toLocaleString('en-IN')})
                      </p>
                      <p className="mt-0.5">
                        Standard hospital policy requires full payment before releasing the bed.
                        {isAdmin
                          ? ' As an Admin, you may authorize an audited override below.'
                          : ' Please settle the balance in Billing or ask an Admin to authorize an override.'}
                      </p>
                    </div>
                  </div>

                  {isAdmin && (
                    <div className="space-y-2 pt-2 border-t border-amber-200">
                      <label className="inline-flex items-center gap-2 text-xs font-bold text-amber-950 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={adminOverride}
                          onChange={(e) => setAdminOverride(e.target.checked)}
                          className="rounded text-amber-600 focus:ring-amber-500"
                        />
                        <span>Authorize Audited Admin Override for Pending Dues</span>
                      </label>

                      {adminOverride && (
                        <div>
                          <label className="block text-xs font-semibold text-amber-900 mb-1">
                            Audit Override Reason (Required) *
                          </label>
                          <input
                            type="text"
                            required={adminOverride}
                            value={overrideReason}
                            onChange={(e) => setOverrideReason(e.target.value)}
                            placeholder="e.g., Corporate insurance pre-authorization approved; guarantor signed"
                            className="w-full px-3 py-2 bg-white border border-amber-300 rounded-lg text-xs"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="pt-3 border-t border-slate-200 flex justify-end">
                <button
                  type="submit"
                  disabled={submitting || (!preview.canDischargeNormally && !adminOverride)}
                  className="inline-flex items-center gap-2 px-6 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 disabled:text-slate-500 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors"
                >
                  <FileCheck2 className="w-4 h-4" />
                  <span>
                    {submitting
                      ? 'Finalizing Discharge...'
                      : 'Finalize Discharge & Release Bed'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        ) : null}
      </div>

      {/* Completed Discharges History */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <h2 className="text-base font-bold text-slate-900">
            Completed Discharges Log ({discharges.length})
          </h2>
        </div>

        {discharges.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500">
            No patients have been discharged yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                  <th className="py-3 px-4">IPD #</th>
                  <th className="py-3 px-4">Patient</th>
                  <th className="py-3 px-4">Final Diagnosis</th>
                  <th className="py-3 px-4">Discharged On</th>
                  <th className="py-3 px-4">Clearance Type</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {discharges.map((dis) => (
                  <tr key={dis._id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-mono text-xs font-bold text-slate-800">
                      {dis.admissionId?.admissionNumber}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{dis.patientId?.fullName}</p>
                      <p className="text-xs text-slate-500">{dis.patientId?.uhid}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-800">{dis.finalDiagnosis}</p>
                      {dis.overrideReason && (
                        <p className="text-xs text-purple-700 mt-0.5">
                          Audit Reason: {dis.overrideReason}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {new Date(dis.dischargeAt).toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={dis.finalStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};