import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ReceiptIndianRupee,
  Plus,
  Trash2,
  CreditCard,
  Eye,
  Search,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import type {
  Admission,
  Bill,
  BillItemCategory,
  Patient,
  Payment,
} from '../types/hims';

interface DraftLineItem {
  category: BillItemCategory;
  description: string;
  quantity: number;
  unitPrice: number;
}

const CATEGORIES: BillItemCategory[] = [
  'Consultation',
  'Room/Bed',
  'Procedure',
  'Lab',
  'Pharmacy',
  'Other',
];

export const BillingPage: React.FC = () => {
  const [searchParams] = useSearchParams();

  const [bills, setBills] = useState<Bill[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [admissions, setAdmissions] = useState<Admission[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  // Create Bill Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [creatingBill, setCreatingBill] = useState(false);
  const [billPatientId, setBillPatientId] = useState('');
  const [billAdmissionId, setBillAdmissionId] = useState('');
  const [discount, setDiscount] = useState(0);
  const [taxRate, setTaxRate] = useState(5);
  const [items, setItems] = useState<DraftLineItem[]>([
    { category: 'Room/Bed', description: 'Ward Bed Charges (1 Day)', quantity: 1, unitPrice: 3000 },
    { category: 'Consultation', description: 'Specialist Doctor Visit', quantity: 1, unitPrice: 800 },
  ]);

  // Bill Detail, Add Item & Record Payment Modal
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);
  const [billPayments, setBillPayments] = useState<Payment[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);

  // Extra Item Form inside Detail Modal
  const [newItem, setNewItem] = useState<DraftLineItem>({
    category: 'Lab',
    description: '',
    quantity: 1,
    unitPrice: 500,
  });
  const [addingItem, setAddingItem] = useState(false);

  // Record Payment Form inside Detail Modal
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState<
    'Cash' | 'Card' | 'UPI' | 'Bank Transfer' | 'Insurance'
  >('UPI');
  const [paymentReference, setPaymentReference] = useState('');
  const [recordingPayment, setRecordingPayment] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [billsRes, patRes, admRes] = await Promise.all([
        api.get('/bills', {
          params: {
            ...(statusFilter !== 'ALL' && { paymentStatus: statusFilter }),
            ...(search.trim() && { search: search.trim() }),
          },
        }),
        api.get('/patients'),
        api.get('/admissions', { params: { status: 'Admitted' } }),
      ]);
      setBills(billsRes.data.data);
      setPatients(patRes.data.data);
      setAdmissions(admRes.data.data);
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

  // Auto-open Create Bill Modal if navigated from Admissions with ?patientId=...&admissionId=...
  useEffect(() => {
    const qPatient = searchParams.get('patientId');
    const qAdmission = searchParams.get('admissionId');
    if (qPatient && patients.length > 0) {
      setBillPatientId(qPatient);
      setBillAdmissionId(qAdmission || '');
      const matchedAdm = admissions.find((a) => a._id === qAdmission);
      if (matchedAdm?.bedId) {
        setItems([
          {
            category: 'Room/Bed',
            description: `${matchedAdm.bedId.wardName} (${matchedAdm.bedId.bedNumber})`,
            quantity: 1,
            unitPrice: matchedAdm.bedId.dailyRate,
          },
          {
            category: 'Consultation',
            description: 'Attending Doctor Consultation',
            quantity: 1,
            unitPrice: 800,
          },
        ]);
      }
      setCreateOpen(true);
    }
  }, [searchParams, patients, admissions]);

  const openCreateModal = () => {
    const defaultPatient = patients[0]?._id || '';
    const linkedAdm = admissions.find((a) => a.patientId?._id === defaultPatient);
    setBillPatientId(defaultPatient);
    setBillAdmissionId(linkedAdm?._id || '');
    setDiscount(0);
    setTaxRate(5);
    setItems([
      {
        category: 'Room/Bed',
        description: linkedAdm?.bedId
          ? `${linkedAdm.bedId.wardName} (${linkedAdm.bedId.bedNumber})`
          : 'Room / Bed Charges',
        quantity: 1,
        unitPrice: linkedAdm?.bedId?.dailyRate || 1500,
      },
      {
        category: 'Pharmacy',
        description: 'Medications & Consumables',
        quantity: 1,
        unitPrice: 650,
      },
    ]);
    setCreateOpen(true);
  };

  const handlePatientSelectForBill = (patientId: string) => {
    setBillPatientId(patientId);
    const linkedAdm = admissions.find((a) => a.patientId?._id === patientId);
    setBillAdmissionId(linkedAdm?._id || '');
  };

  // Live preview math for Create Bill modal
  const draftSubtotal = items.reduce(
    (sum, item) => sum + Number(item.quantity || 0) * Number(item.unitPrice || 0),
    0
  );
  const draftDiscount = Math.min(Math.max(0, Number(discount || 0)), draftSubtotal);
  const draftTaxable = Math.max(0, draftSubtotal - draftDiscount);
  const draftTax = Number(((draftTaxable * Number(taxRate || 0)) / 100).toFixed(2));
  const draftGrandTotal = Number((draftTaxable + draftTax).toFixed(2));

  const handleCreateBill = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingBill(true);
    setFeedback(null);

    try {
      const res = await api.post('/bills', {
        patientId: billPatientId,
        admissionId: billAdmissionId || null,
        items,
        discount: Number(discount),
        taxRate: Number(taxRate),
      });
      setFeedback({ type: 'success', message: res.data.message });
      setCreateOpen(false);
      loadData();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setCreatingBill(false);
    }
  };

  const openBillDetails = async (billId: string) => {
    setDetailOpen(true);
    setDetailLoading(true);
    try {
      const res = await api.get(`/bills/${billId}`);
      const bill: Bill = res.data.data.bill;
      setSelectedBill(bill);
      setBillPayments(res.data.data.payments);
      setPaymentAmount(bill.balance > 0 ? String(bill.balance) : '');
      setPaymentReference('');
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleAddChargeItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBill) return;
    setAddingItem(true);

    try {
      const res = await api.post(`/bills/${selectedBill._id}/items`, newItem);
      setFeedback({ type: 'success', message: res.data.message });
      setNewItem({ category: 'Lab', description: '', quantity: 1, unitPrice: 500 });
      await openBillDetails(selectedBill._id);
      loadData();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setAddingItem(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBill) return;
    setRecordingPayment(true);

    try {
      const res = await api.post(`/bills/${selectedBill._id}/payments`, {
        amount: Number(paymentAmount),
        mode: paymentMode,
        reference: paymentReference,
      });
      setFeedback({ type: 'success', message: res.data.message });
      await openBillDetails(selectedBill._id);
      loadData();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setRecordingPayment(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Billing &amp; Payments</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Generate itemized patient invoices, add service charges, and record settlements
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors self-start"
        >
          <ReceiptIndianRupee className="w-4 h-4" />
          <span>Generate New Bill</span>
        </button>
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

      {/* Search & Status Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadData();
          }}
          className="flex-1 flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search bill #, patient name, or UHID..."
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-slate-800 text-white text-sm font-semibold rounded-lg hover:bg-slate-900"
          >
            Search
          </button>
        </form>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-teal-500 focus:outline-none"
        >
          <option value="ALL">All Payment Statuses</option>
          <option value="Unpaid">Unpaid</option>
          <option value="Partially Paid">Partially Paid</option>
          <option value="Paid">Paid</option>
        </select>
      </div>

      {/* Bills Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading billing records...</div>
        ) : bills.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No bills found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                  <th className="py-3 px-4">Bill #</th>
                  <th className="py-3 px-4">Patient &amp; IPD</th>
                  <th className="py-3 px-4">Grand Total</th>
                  <th className="py-3 px-4">Paid</th>
                  <th className="py-3 px-4">Balance Due</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {bills.map((bill) => (
                  <tr key={bill._id} className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-4 font-mono text-xs font-bold text-slate-800">
                      {bill.billNumber}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">{bill.patientId?.fullName}</p>
                      <p className="text-xs text-slate-500">
                        {bill.patientId?.uhid}
                        {bill.admissionId ? ` • ${bill.admissionId.admissionNumber}` : ' • OPD'}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      ₹{bill.grandTotal.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 text-emerald-700 font-medium">
                      ₹{bill.paidAmount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-rose-600">
                      ₹{bill.balance.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={bill.paymentStatus} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => openBillDetails(bill._id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-teal-50 text-teal-700 hover:bg-teal-100 border border-teal-200 rounded-md text-xs font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Manage &amp; Pay</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Itemized Bill Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full shadow-xl border border-slate-200 overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Create Itemized Hospital Bill</h2>
              <button
                onClick={() => setCreateOpen(false)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBill} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Select Patient *
                  </label>
                  <select
                    required
                    value={billPatientId}
                    onChange={(e) => handlePatientSelectForBill(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="">-- Choose Patient --</option>
                    {patients.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.uhid} — {p.fullName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Link to IPD Admission (Optional)
                  </label>
                  <select
                    value={billAdmissionId}
                    onChange={(e) => setBillAdmissionId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="">-- OPD / General Bill (No Admission) --</option>
                    {admissions
                      .filter((a) => !billPatientId || a.patientId?._id === billPatientId)
                      .map((a) => (
                        <option key={a._id} value={a._id}>
                          {a.admissionNumber} — Bed {a.bedId?.bedNumber}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {/* Line Items */}
              <div className="pt-2">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Charge Line Items *
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setItems([
                        ...items,
                        { category: 'Procedure', description: '', quantity: 1, unitPrice: 1000 },
                      ])
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-teal-50 text-teal-700 border border-teal-200 rounded-md text-xs font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Charge Line</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {items.map((item, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-lg items-center"
                    >
                      <select
                        value={item.category}
                        onChange={(e) => {
                          const copy = [...items];
                          copy[idx].category = e.target.value as BillItemCategory;
                          setItems(copy);
                        }}
                        className="sm:col-span-3 px-2 py-1.5 bg-white border border-slate-300 rounded text-xs"
                      >
                        {CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>

                      <input
                        type="text"
                        required
                        placeholder="Charge description"
                        value={item.description}
                        onChange={(e) => {
                          const copy = [...items];
                          copy[idx].description = e.target.value;
                          setItems(copy);
                        }}
                        className="sm:col-span-4 px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                      />

                      <input
                        type="number"
                        required
                        min={1}
                        placeholder="Qty"
                        value={item.quantity}
                        onChange={(e) => {
                          const copy = [...items];
                          copy[idx].quantity = Number(e.target.value);
                          setItems(copy);
                        }}
                        className="sm:col-span-2 px-2 py-1.5 bg-white border border-slate-300 rounded text-xs"
                      />

                      <input
                        type="number"
                        required
                        min={0}
                        placeholder="Unit ₹"
                        value={item.unitPrice}
                        onChange={(e) => {
                          const copy = [...items];
                          copy[idx].unitPrice = Number(e.target.value);
                          setItems(copy);
                        }}
                        className="sm:col-span-2 px-2 py-1.5 bg-white border border-slate-300 rounded text-xs"
                      />

                      <div className="sm:col-span-1 flex justify-end">
                        {items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setItems(items.filter((_, i) => i !== idx))}
                            className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Discount, Tax & Live Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-200 items-end">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Discount (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={discount}
                    onChange={(e) => setDiscount(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tax Rate (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={taxRate}
                    onChange={(e) => setTaxRate(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>₹{draftSubtotal.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Tax ({taxRate}%):</span>
                    <span>₹{draftTax.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between font-bold text-sm text-slate-900 pt-1 border-t border-slate-200">
                    <span>Grand Total:</span>
                    <span>₹{draftGrandTotal.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingBill}
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-sm font-semibold"
                >
                  {creatingBill ? 'Generating...' : 'Generate Bill'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bill Detail, Add Item & Payment Modal */}
      {detailOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full shadow-xl border border-slate-200 overflow-hidden my-8 max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h2 className="text-lg font-bold text-slate-900">
                Invoice Breakdown &amp; Payment Settlement
              </h2>
              <button
                onClick={() => setDetailOpen(false)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              {detailLoading || !selectedBill ? (
                <div className="py-10 text-center text-sm text-slate-500">Loading invoice...</div>
              ) : (
                <>
                  {/* Invoice Header */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <span className="font-mono text-xs font-bold text-teal-700">
                        {selectedBill.billNumber}
                      </span>
                      <p className="text-base font-bold text-slate-900">
                        {selectedBill.patientId?.fullName} ({selectedBill.patientId?.uhid})
                      </p>
                      <p className="text-xs text-slate-500">
                        {selectedBill.admissionId
                          ? `IPD Admission: ${selectedBill.admissionId.admissionNumber}`
                          : 'Outpatient Bill'}
                      </p>
                    </div>
                    <div className="text-right">
                      <StatusBadge status={selectedBill.paymentStatus} />
                      <p className="text-lg font-bold text-rose-600 mt-1">
                        Balance Due: ₹{selectedBill.balance.toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>

                  {/* Line Items Table */}
                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600 uppercase">
                        <tr>
                          <th className="py-2.5 px-3">Category</th>
                          <th className="py-2.5 px-3">Description</th>
                          <th className="py-2.5 px-3 text-right">Qty</th>
                          <th className="py-2.5 px-3 text-right">Unit Price</th>
                          <th className="py-2.5 px-3 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedBill.items.map((item, i) => (
                          <tr key={i}>
                            <td className="py-2.5 px-3 font-medium">{item.category}</td>
                            <td className="py-2.5 px-3">{item.description}</td>
                            <td className="py-2.5 px-3 text-right">{item.quantity}</td>
                            <td className="py-2.5 px-3 text-right">₹{item.unitPrice}</td>
                            <td className="py-2.5 px-3 text-right font-semibold">₹{item.total}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div className="bg-slate-50 p-3 border-t border-slate-200 text-xs flex flex-col items-end space-y-1">
                      <div>Subtotal: ₹{selectedBill.subtotal.toLocaleString('en-IN')}</div>
                      <div>Discount: -₹{selectedBill.discount.toLocaleString('en-IN')}</div>
                      <div>
                        Tax ({selectedBill.taxRate}%): ₹
                        {selectedBill.taxAmount.toLocaleString('en-IN')}
                      </div>
                      <div className="font-bold text-sm text-slate-900">
                        Grand Total: ₹{selectedBill.grandTotal.toLocaleString('en-IN')} | Paid: ₹
                        {selectedBill.paidAmount.toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>

                  {/* Add Additional Charge Item Form */}
                  <form
                    onSubmit={handleAddChargeItem}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3"
                  >
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Add Another Charge Line to This Bill
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <select
                        value={newItem.category}
                        onChange={(e) =>
                          setNewItem({ ...newItem, category: e.target.value as BillItemCategory })
                        }
                        className="sm:col-span-3 px-2.5 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        required
                        placeholder="e.g., ECG & Blood Sugar Test"
                        value={newItem.description}
                        onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                        className="sm:col-span-4 px-2.5 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                      />
                      <input
                        type="number"
                        required
                        min={1}
                        value={newItem.quantity}
                        onChange={(e) =>
                          setNewItem({ ...newItem, quantity: Number(e.target.value) })
                        }
                        className="sm:col-span-2 px-2.5 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                      />
                      <input
                        type="number"
                        required
                        min={0}
                        value={newItem.unitPrice}
                        onChange={(e) =>
                          setNewItem({ ...newItem, unitPrice: Number(e.target.value) })
                        }
                        className="sm:col-span-2 px-2.5 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                      />
                      <button
                        type="submit"
                        disabled={addingItem}
                        className="sm:col-span-1 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold flex items-center justify-center"
                        title="Add item"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </form>

                  {/* Record Payment Form */}
                  {selectedBill.balance > 0 && (
                    <form
                      onSubmit={handleRecordPayment}
                      className="p-4 rounded-xl border border-teal-200 bg-teal-50/40 space-y-3"
                    >
                      <div className="flex items-center gap-2 text-teal-800">
                        <CreditCard className="w-4 h-4" />
                        <span className="text-xs font-bold uppercase tracking-wider">
                          Record Payment Settlement
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Amount (₹) *
                          </label>
                          <input
                            type="number"
                            required
                            step="0.01"
                            min="0.01"
                            max={selectedBill.balance}
                            value={paymentAmount}
                            onChange={(e) => setPaymentAmount(e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Payment Mode *
                          </label>
                          <select
                            value={paymentMode}
                            onChange={(e) =>
                              setPaymentMode(
                                e.target.value as
                                  | 'Cash'
                                  | 'Card'
                                  | 'UPI'
                                  | 'Bank Transfer'
                                  | 'Insurance'
                              )
                            }
                            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                          >
                            <option value="UPI">UPI</option>
                            <option value="Cash">Cash</option>
                            <option value="Card">Card</option>
                            <option value="Bank Transfer">Bank Transfer</option>
                            <option value="Insurance">Insurance</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Transaction Ref
                          </label>
                          <input
                            type="text"
                            value={paymentReference}
                            onChange={(e) => setPaymentReference(e.target.value)}
                            placeholder="UPI / Receipt Ref"
                            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                          />
                        </div>
                        <div className="flex items-end">
                          <button
                            type="submit"
                            disabled={recordingPayment}
                            className="w-full py-2 px-4 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-lg"
                          >
                            {recordingPayment ? 'Saving...' : 'Record Payment'}
                          </button>
                        </div>
                      </div>
                    </form>
                  )}

                  {/* Payment Transactions History */}
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                      Recorded Payments ({billPayments.length})
                    </h3>
                    {billPayments.length === 0 ? (
                      <p className="text-xs text-slate-500">No payments recorded yet.</p>
                    ) : (
                      <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 text-xs">
                        {billPayments.map((pay) => (
                          <div key={pay._id} className="p-3 flex items-center justify-between">
                            <div>
                              <span className="font-mono font-bold text-slate-800">
                                {pay.paymentNumber}
                              </span>{' '}
                              &bull; {pay.mode}{' '}
                              {pay.reference && (
                                <span className="text-slate-500">({pay.reference})</span>
                              )}
                            </div>
                            <div className="text-right">
                              <span className="font-bold text-emerald-700">
                                ₹{pay.amount.toLocaleString('en-IN')}
                              </span>{' '}
                              <span className="text-slate-400">
                                &bull; {new Date(pay.paidAt).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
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