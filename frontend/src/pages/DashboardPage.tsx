import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  CalendarClock,
  BedDouble,
  Activity,
  IndianRupee,
  UserPlus,
  CalendarPlus,
  Stethoscope,
  Search,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import type { Admission, Appointment, Bill } from '../types/hims';

interface DashboardData {
  cards: {
    totalPatients: number;
    todaysAppointments: number;
    totalBeds: number;
    occupiedBeds: number;
    availableBeds: number;
    activeAdmissions: number;
    pendingDues: number;
    totalRevenueCollected: number;
  };
  todaysAppointments: Appointment[];
  activeAdmissions: Admission[];
  pendingBills: Bill[];
}

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filter controls for Today's Appointments table
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const fetchDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/dashboard');
      setData(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-500 text-sm">
        Loading hospital overview metrics...
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm">
          <AlertCircle className="w-5 h-5" />
          <span>{error}</span>
        </div>
        <button
          onClick={fetchDashboard}
          className="px-3 py-1.5 bg-rose-600 text-white rounded-lg text-xs font-semibold hover:bg-rose-700"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  const { cards, todaysAppointments, activeAdmissions, pendingBills } = data;

  const filteredAppointments = todaysAppointments.filter((apt) => {
    const matchesStatus = statusFilter === 'ALL' || apt.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      apt.appointmentNumber.toLowerCase().includes(q) ||
      apt.patientId?.fullName?.toLowerCase().includes(q) ||
      apt.patientId?.uhid?.toLowerCase().includes(q) ||
      apt.doctorId?.name?.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Hospital Operations Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Welcome back, <span className="font-semibold text-slate-700">{user?.name}</span> ({user?.role})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(user?.role === 'ADMIN' || user?.role === 'RECEPTION') && (
            <>
              <Link
                to="/patients"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                <span>Register Patient</span>
              </Link>
              <Link
                to="/appointments"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold rounded-lg transition-colors"
              >
                <CalendarPlus className="w-4 h-4 text-teal-600" />
                <span>Book Appointment</span>
              </Link>
            </>
          )}
          <button
            onClick={fetchDashboard}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-600 border border-slate-300 text-xs font-medium rounded-lg transition-colors"
            title="Refresh Dashboard"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* 5 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Patients</span>
            <div className="p-2 rounded-lg bg-teal-50 text-teal-600">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{cards.totalPatients}</p>
          <p className="text-xs text-slate-500 mt-1">Registered UHID records</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Today&apos;s OPD</span>
            <div className="p-2 rounded-lg bg-sky-50 text-sky-600">
              <CalendarClock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{cards.todaysAppointments}</p>
          <p className="text-xs text-slate-500 mt-1">Active scheduled visits</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Beds Status</span>
            <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
              <BedDouble className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">
            {cards.occupiedBeds}{' '}
            <span className="text-sm font-normal text-slate-500">/ {cards.totalBeds}</span>
          </p>
          <p className="text-xs text-emerald-600 font-medium mt-1">
            {cards.availableBeds} beds available
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Active IPD</span>
            <div className="p-2 rounded-lg bg-amber-50 text-amber-600">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{cards.activeAdmissions}</p>
          <p className="text-xs text-slate-500 mt-1">Currently admitted inpatients</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Pending Dues</span>
            <div className="p-2 rounded-lg bg-rose-50 text-rose-600">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-rose-600 mt-2">
            ₹{cards.pendingDues.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Collected: ₹{cards.totalRevenueCollected.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Filterable Report: Today's Appointments */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Today&apos;s Appointment Schedule</h2>
            <p className="text-xs text-slate-500">Filter by patient, UHID, doctor, or visit status</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search patient, UHID, doctor..."
                className="pl-9 pr-3 py-1.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="ALL">All Statuses</option>
              <option value="Booked">Booked</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Checked-in">Checked-in</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {filteredAppointments.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No appointments match your current filter for today.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                  <th className="py-3 px-4">Apt #</th>
                  <th className="py-3 px-4">Patient</th>
                  <th className="py-3 px-4">Doctor &amp; Dept</th>
                  <th className="py-3 px-4">Time Slot</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredAppointments.map((apt) => (
                  <tr key={apt._id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-700">
                      {apt.appointmentNumber}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{apt.patientId?.fullName}</p>
                      <p className="text-xs text-slate-500">{apt.patientId?.uhid}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-800">{apt.doctorId?.name}</p>
                      <p className="text-xs text-slate-500">{apt.department}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{apt.timeSlot}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={apt.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      {(user?.role === 'ADMIN' || user?.role === 'DOCTOR') &&
                      apt.status !== 'Cancelled' ? (
                        <Link
                          to={`/consultations?appointmentId=${apt._id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-teal-50 text-teal-700 hover:bg-teal-100 border border-teal-200 rounded-md text-xs font-semibold"
                        >
                          <Stethoscope className="w-3.5 h-3.5" />
                          <span>{apt.status === 'Completed' ? 'View Notes' : 'Consult'}</span>
                        </Link>
                      ) : (
                        <Link
                          to="/appointments"
                          className="text-xs font-semibold text-teal-600 hover:underline"
                        >
                          Manage
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Bottom Two Columns: Active Inpatients & Pending Bills */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Inpatients */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-sm">Active IPD Inpatients</h3>
            <Link to="/admissions" className="text-xs font-semibold text-teal-600 hover:underline">
              View All &rarr;
            </Link>
          </div>
          {activeAdmissions.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">No patients currently admitted.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {activeAdmissions.slice(0, 5).map((adm) => (
                <div key={adm._id} className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {adm.patientId?.fullName}{' '}
                      <span className="text-xs font-normal text-slate-500">
                        ({adm.patientId?.uhid})
                      </span>
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {adm.admissionNumber} &bull; {adm.doctorId?.name} ({adm.department})
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="inline-block px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold">
                      {adm.bedId?.bedNumber} ({adm.bedId?.type})
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pending Bills */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-sm">Bills with Pending Dues</h3>
            {user?.role !== 'DOCTOR' && (
              <Link to="/billing" className="text-xs font-semibold text-teal-600 hover:underline">
                Billing Desk &rarr;
              </Link>
            )}
          </div>
          {pendingBills.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">All bills are fully settled.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingBills.slice(0, 5).map((bill) => (
                <div key={bill._id} className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {bill.patientId?.fullName}{' '}
                      <span className="text-xs font-mono text-slate-500">({bill.billNumber})</span>
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Total: ₹{bill.grandTotal.toLocaleString('en-IN')} &bull; Paid: ₹
                      {bill.paidAmount.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-rose-600">
                      Due: ₹{bill.balance.toLocaleString('en-IN')}
                    </p>
                    <StatusBadge status={bill.paymentStatus} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};