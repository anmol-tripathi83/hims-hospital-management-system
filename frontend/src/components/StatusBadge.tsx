import React from 'react';

interface StatusBadgeProps {
  status: string;
}

const STATUS_STYLES: Record<string, string> = {
  // Appointment statuses
  Booked: 'bg-sky-100 text-sky-800 border-sky-200',
  Confirmed: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  'Checked-in': 'bg-amber-100 text-amber-800 border-amber-200',
  Completed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Cancelled: 'bg-rose-100 text-rose-800 border-rose-200',

  // Bed statuses
  Available: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Occupied: 'bg-rose-100 text-rose-800 border-rose-200',
  Cleaning: 'bg-amber-100 text-amber-800 border-amber-200',
  Maintenance: 'bg-slate-200 text-slate-800 border-slate-300',

  // Admission & Discharge statuses
  Admitted: 'bg-blue-100 text-blue-800 border-blue-200',
  Discharged: 'bg-slate-100 text-slate-700 border-slate-300',
  'Admin Override': 'bg-purple-100 text-purple-800 border-purple-200',

  // Payment statuses
  Unpaid: 'bg-rose-100 text-rose-800 border-rose-200',
  'Partially Paid': 'bg-amber-100 text-amber-800 border-amber-200',
  Paid: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${style}`}>
      {status}
    </span>
  );
};