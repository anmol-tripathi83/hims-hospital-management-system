import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  LayoutDashboard,
  Users,
  CalendarClock,
  Stethoscope,
  BedDouble,
  ReceiptIndianRupee,
  LogOut,
  FileCheck2,
  UserCog,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types/hims';

interface NavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  {
    label: 'Dashboard',
    to: '/',
    icon: <LayoutDashboard className="w-5 h-5" />,
    roles: ['ADMIN', 'RECEPTION', 'DOCTOR'],
  },
  {
    label: 'Patients (UHID)',
    to: '/patients',
    icon: <Users className="w-5 h-5" />,
    roles: ['ADMIN', 'RECEPTION', 'DOCTOR'],
  },
  {
    label: 'Appointments (OPD)',
    to: '/appointments',
    icon: <CalendarClock className="w-5 h-5" />,
    roles: ['ADMIN', 'RECEPTION', 'DOCTOR'],
  },
  {
    label: 'Doctor Consultations',
    to: '/consultations',
    icon: <Stethoscope className="w-5 h-5" />,
    roles: ['ADMIN', 'DOCTOR'],
  },
  {
    label: 'IPD Admissions & Beds',
    to: '/admissions',
    icon: <BedDouble className="w-5 h-5" />,
    roles: ['ADMIN', 'RECEPTION', 'DOCTOR'],
  },
  {
    label: 'Billing & Payments',
    to: '/billing',
    icon: <ReceiptIndianRupee className="w-5 h-5" />,
    roles: ['ADMIN', 'RECEPTION'],
  },
  {
    label: 'Discharge Desk',
    to: '/discharge',
    icon: <FileCheck2 className="w-5 h-5" />,
    roles: ['ADMIN', 'RECEPTION', 'DOCTOR'],
  },
  {
    label: 'Doctors & Staff',
    to: '/staff',
    icon: <UserCog className="w-5 h-5" />,
    roles: ['ADMIN'],
  },
];

export const Layout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!user) return null;

  const allowedNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const roleBadgeColor: Record<UserRole, string> = {
    ADMIN: 'bg-purple-100 text-purple-800 border-purple-200',
    RECEPTION: 'bg-sky-100 text-sky-800 border-sky-200',
    DOCTOR: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
      {/* Mobile Top Header */}
      <header className="md:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2 text-teal-700 font-bold text-lg">
          <Activity className="w-6 h-6" />
          <span>MediCore HIMS</span>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
          aria-label="Toggle Menu"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </header>

      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-30 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed md:static inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 ease-in-out ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="p-5 border-b border-slate-100 flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-teal-600 text-white">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-bold text-slate-900 text-lg leading-tight">MediCore HIMS</h1>
            <p className="text-xs text-slate-500">Hospital Management</p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {allowedNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-teal-50 text-teal-700 border border-teal-200/70'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* User Profile & Logout */}
        <div className="p-4 border-t border-slate-200 bg-slate-50/70">
          <div className="mb-3">
            <p className="text-sm font-semibold text-slate-900 truncate">{user.name}</p>
            <p className="text-xs text-slate-500 truncate">{user.email}</p>
            <span
              className={`inline-block mt-1.5 px-2 py-0.5 text-xs font-semibold rounded border ${
                roleBadgeColor[user.role]
              }`}
            >
              {user.role}
            </span>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-rose-600 bg-white border border-rose-200 rounded-lg hover:bg-rose-50 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
        <Outlet />
      </main>
    </div>
  );
};