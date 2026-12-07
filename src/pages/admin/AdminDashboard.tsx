import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Building,
  Building2,
  CalendarCheck,
  DollarSign,
  Download,
  Network,
  Plus,
  ShieldCheck,
  Siren,
  Stethoscope,
  UserCog,
  Users
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { useClinic } from '../../context/ClinicContext';
import { DataTable, HeroBanner, Modal, StatCard, StatusBadge } from '../../components/ui/CommonUI';
import { Clinic, Doctor, Role, StaffMember, UserAccount } from '../../types/clinic';

export const AdminDashboard: React.FC = () => {
  const { db, currentUser, updateDb, addToast } = useClinic();
  const location = useLocation();
  const navigate = useNavigate();
  const subPath = location.pathname.replace('/admin', '') || '/';

  // Clinic Management state
  const [clinicModal, setClinicModal] = useState(false);
  const [editingClinic, setEditingClinic] = useState<Clinic | null>(null);
  const [clinicForm, setClinicForm] = useState({
    name: '',
    code: '',
    city: '',
    address: '',
    phone: '',
    email: '',
    accreditation: 'NABH Accredited'
  });

  // User & Admin RBAC state
  const [adminModal, setAdminModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [userForm, setUserForm] = useState({
    name: '',
    username: '',
    email: '',
    password: 'Password@123',
    role: 'admin' as Role,
    department: 'Clinic Administration',
    phone: '',
    permissions: ['all', 'clinics', 'admins', 'analytics', 'staff', 'doctors', 'reports', 'settings']
  });

  // Staff state
  const [staffModal, setStaffModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [staffForm, setStaffForm] = useState({
    name: '',
    roleLabel: 'Nurse Coordinator',
    role: 'receptionist' as Role,
    department: 'General Medicine',
    branchId: 'BR-01',
    phone: '',
    email: '',
    schedule: 'Mon - Sat | 09:00 AM - 05:00 PM'
  });

  // Doctor state
  const [docModal, setDocModal] = useState(false);
  const [editingDoc, setEditingDoc] = useState<Doctor | null>(null);
  const [docForm, setDocForm] = useState({
    name: '',
    specialization: '',
    qualification: 'MBBS, MD',
    department: 'Cardiology',
    branchId: 'BR-01',
    phone: '',
    email: '',
    consultationFee: 100,
    scheduleDays: 'Mon - Sat',
    scheduleHours: '09:00 AM - 05:00 PM'
  });

  // Branch & Department state
  const [branchModal, setBranchModal] = useState(false);
  const [branchForm, setBranchForm] = useState({
    name: '',
    code: '',
    address: '',
    phone: '',
    workingHours: '08:00 AM - 08:00 PM'
  });

  const [deptModal, setDeptModal] = useState(false);
  const [deptForm, setDeptForm] = useState({
    name: '',
    code: '',
    headDoctorId: 'DOC-1001',
    branchId: 'BR-01',
    schedule: 'Mon - Sat | 09:00 AM - 05:00 PM',
    consultationFee: 90
  });

  const [reportPeriod, setReportPeriod] = useState<'Daily' | 'Weekly' | 'Monthly'>('Monthly');

  if (!db) return null;
  const currency = db.settings.currencySymbol;
  const today = new Date().toISOString().split('T')[0];

  const todaysApts = db.appointments.filter((a) => a.date === today);
  const completedApts = db.appointments.filter((a) => a.status === 'Completed').length;
  const pendingApts = db.appointments.filter((a) => ['Scheduled', 'Confirmed', 'Checked-In'].includes(a.status)).length;
  const collectedRev = db.invoices.reduce((s, i) => s + i.paidAmount, 0);
  const pendingPayments = db.invoices.reduce((s, i) => s + i.balance, 0);
  const activeEmergency = db.emergencyCases.filter((e) => e.status !== 'Discharged');
  const networkRevenue = db.clinics.reduce((s, c) => s + c.monthlyRevenue, 0);
  const activeDoctors = db.doctors.filter((d) => d.status === 'Active').length;

  const deptRevenueData = db.departments.map((d) => ({
    name: d.code,
    fee: d.consultationFee * 12
  }));

  const branchPerfData = db.branches.map((b) => ({
    name: b.code,
    revenue: b.monthlyRevenue,
    staff: b.staffCount
  }));

  const clinicChartData = db.clinics.map((c) => ({
    name: c.code,
    revenue: c.monthlyRevenue
  }));

  const appointmentStatusPie = [
    { name: 'Completed', value: completedApts || 1, color: '#10b981' },
    { name: 'Checked-In', value: db.appointments.filter((a) => a.status === 'Checked-In').length || 1, color: '#0284c7' },
    { name: 'Scheduled', value: db.appointments.filter((a) => a.status === 'Scheduled' || a.status === 'Confirmed').length || 1, color: '#f59e0b' }
  ];

  const saveClinic = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingClinic) {
      updateDb(
        (prev) => ({
          ...prev,
          clinics: prev.clinics.map((c) => (c.id === editingClinic.id ? { ...c, ...clinicForm } : c))
        }),
        { action: 'CLINIC_UPDATED', module: 'Clinic Management', details: `Updated clinic ${clinicForm.name}` }
      );
      addToast('Clinic Updated', `${clinicForm.name} details saved.`, 'success');
    } else {
      const id = `CLN-0${db.clinics.length + 1}`;
      updateDb(
        (prev) => ({
          ...prev,
          clinics: [
            ...prev.clinics,
            {
              id,
              ...clinicForm,
              branchesCount: 1,
              monthlyRevenue: 45000,
              status: 'Active'
            }
          ]
        }),
        { action: 'CLINIC_ADDED', module: 'Clinic Management', details: `Added new clinic ${clinicForm.name} (${id})` }
      );
      addToast('Clinic Added', `${clinicForm.name} is now active on the platform.`, 'success');
    }
    setClinicModal(false);
    setEditingClinic(null);
  };

  const toggleClinicStatus = (clinic: Clinic) => {
    const nextStatus = clinic.status === 'Active' ? 'Inactive' : 'Active';
    updateDb(
      (prev) => ({
        ...prev,
        clinics: prev.clinics.map((c) => (c.id === clinic.id ? { ...c, status: nextStatus } : c))
      }),
      { action: 'CLINIC_STATUS', module: 'Clinic Management', details: `${clinic.name} marked ${nextStatus}` }
    );
    addToast('Clinic Status Updated', `${clinic.name} is now ${nextStatus}.`, 'info');
  };

  const saveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingUser) {
      updateDb(
        (prev) => ({
          ...prev,
          users: prev.users.map((u) =>
            u.id === editingUser.id
              ? {
                  ...u,
                  name: userForm.name,
                  email: userForm.email,
                  role: userForm.role,
                  department: userForm.department,
                  phone: userForm.phone,
                  permissions: userForm.permissions
                }
              : u
          )
        }),
        { action: 'ADMIN_UPDATED', module: 'User & RBAC Management', details: `Updated role/permissions for ${userForm.name}` }
      );
      addToast('User Updated', `${userForm.name} permissions updated.`, 'success');
    } else {
      const id = `USR-${String(db.users.length + 1).padStart(2, '0')}`;
      updateDb(
        (prev) => ({
          ...prev,
          users: [
            ...prev.users,
            {
              id,
              username: userForm.username,
              email: userForm.email,
              password: userForm.password,
              name: userForm.name,
              role: userForm.role,
              linkedId: `STF-${2010 + prev.users.length}`,
              branchId: 'BR-01',
              department: userForm.department,
              phone: userForm.phone,
              status: 'Active',
              permissions: userForm.permissions
            }
          ]
        }),
        { action: 'USER_CREATED', module: 'User & RBAC Management', details: `Created user ${userForm.name} (${userForm.role})` }
      );
      addToast('User Created', `${userForm.name} added to platform.`, 'success');
    }
    setAdminModal(false);
    setEditingUser(null);
  };

  const toggleUserStatus = (u: UserAccount) => {
    const next = u.status === 'Active' ? 'Inactive' : 'Active';
    updateDb(
      (prev) => ({
        ...prev,
        users: prev.users.map((item) => (item.id === u.id ? { ...item, status: next } : item))
      }),
      { action: 'USER_STATUS', module: 'User & RBAC Management', details: `${u.name} account set to ${next}` }
    );
    addToast('Account Updated', `${u.name} is now ${next}.`, 'info');
  };

  const saveStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingStaff) {
      updateDb(
        (prev) => ({
          ...prev,
          staff: prev.staff.map((s) => (s.id === editingStaff.id ? { ...s, ...staffForm } : s))
        }),
        { action: 'STAFF_UPDATED', module: 'Staff Management', details: `Updated staff ${staffForm.name}` }
      );
      addToast('Staff Updated', `${staffForm.name} record saved.`, 'success');
    } else {
      const id = `STF-${2000 + db.staff.length + 1}`;
      updateDb(
        (prev) => ({
          ...prev,
          staff: [
            {
              id,
              ...staffForm,
              attendanceStatus: 'Present',
              performanceScore: 95,
              joinDate: today,
              status: 'Active'
            },
            ...prev.staff
          ]
        }),
        { action: 'STAFF_ADDED', module: 'Staff Management', details: `Added ${staffForm.name} (${id})` }
      );
      addToast('Staff Added', `${staffForm.name} assigned ID ${id}.`, 'success');
    }
    setStaffModal(false);
    setEditingStaff(null);
  };

  const saveDoctor = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingDoc) {
      updateDb(
        (prev) => ({
          ...prev,
          doctors: prev.doctors.map((d) => (d.id === editingDoc.id ? { ...d, ...docForm } : d))
        }),
        { action: 'DOCTOR_UPDATED', module: 'Doctor Management', details: `Updated ${docForm.name}` }
      );
      addToast('Doctor Updated', `${docForm.name} profile updated.`, 'success');
    } else {
      const id = `DOC-${1000 + db.doctors.length + 1}`;
      updateDb(
        (prev) => ({
          ...prev,
          doctors: [
            {
              id,
              ...docForm,
              availability: 'Available',
              rating: 4.8,
              patientsSeen: 0,
              status: 'Active'
            },
            ...prev.doctors
          ]
        }),
        { action: 'DOCTOR_ADDED', module: 'Doctor Management', details: `Added ${docForm.name} (${id})` }
      );
      addToast('Doctor Onboarded', `${docForm.name} assigned Doctor ID ${id}.`, 'success');
    }
    setDocModal(false);
    setEditingDoc(null);
  };

  const exportCsvReport = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Period', reportPeriod],
      ['Total Clinics', String(db.clinics.length)],
      ['Total Branches', String(db.branches.length)],
      ['Total Patients', String(db.patients.length)],
      ['Total Doctors', String(db.doctors.length)],
      ['Total Appointments', String(db.appointments.length)],
      ['Collected Revenue', `${currency}${collectedRev.toFixed(2)}`],
      ['Pending Payments', `${currency}${pendingPayments.toFixed(2)}`],
      ['Emergency Cases', String(db.emergencyCases.length)]
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `medicare-admin-report-${reportPeriod.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    addToast('Report Exported', `${reportPeriod} operational CSV report downloaded.`, 'success');
  };

  if (subPath === '/clinics') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Clinic Management</h1>
            <p className="text-sm text-slate-500">Onboard, configure, monitor, and activate clinics across the MediCare+ network.</p>
          </div>
          <button
            onClick={() => {
              setEditingClinic(null);
              setClinicForm({ name: '', code: '', city: '', address: '', phone: '', email: '', accreditation: 'NABH Accredited' });
              setClinicModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-xl"
          >
            <Plus className="w-4 h-4" />
            Add Clinic
          </button>
        </div>

        <DataTable
          data={db.clinics}
          searchPlaceholder="Search clinic name, code, city..."
          searchKeys={(c) => `${c.name} ${c.code} ${c.city} ${c.accreditation}`}
          columns={[
            {
              key: 'name',
              header: 'Clinic Name',
              sortValue: (c) => c.name,
              render: (c) => (
                <div>
                  <div className="font-semibold text-slate-900">{c.name}</div>
                  <div className="text-xs text-slate-500 font-mono-id">
                    {c.id} · {c.code} · {c.accreditation}
                  </div>
                </div>
              )
            },
            { key: 'city', header: 'City / Address', render: (c) => <div><div className="font-medium">{c.city}</div><div className="text-xs text-slate-500">{c.address}</div></div> },
            { key: 'branches', header: 'Branches', sortValue: (c) => c.branchesCount, render: (c) => <span className="font-semibold">{c.branchesCount}</span> },
            {
              key: 'rev',
              header: 'Monthly Revenue',
              sortValue: (c) => c.monthlyRevenue,
              render: (c) => <span className="font-semibold text-slate-900">{currency}{c.monthlyRevenue.toLocaleString()}</span>
            },
            { key: 'status', header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
            {
              key: 'actions',
              header: 'Actions',
              render: (c) => (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setEditingClinic(c);
                      setClinicForm({
                        name: c.name,
                        code: c.code,
                        city: c.city,
                        address: c.address,
                        phone: c.phone,
                        email: c.email,
                        accreditation: c.accreditation
                      });
                      setClinicModal(true);
                    }}
                    className="px-2.5 py-1 text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => toggleClinicStatus(c)}
                    className="px-2.5 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                  >
                    {c.status === 'Active' ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              )
            }
          ]}
        />

        <Modal open={clinicModal} onClose={() => setClinicModal(false)} title={editingClinic ? 'Edit Clinic' : 'Add New Clinic'}>
          <form onSubmit={saveClinic} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Clinic Name *</label>
                <input required value={clinicForm.name} onChange={(e) => setClinicForm({ ...clinicForm, name: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Clinic Code *</label>
                <input required value={clinicForm.code} onChange={(e) => setClinicForm({ ...clinicForm, code: e.target.value })} placeholder="MC-EAST" className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                <input required value={clinicForm.city} onChange={(e) => setClinicForm({ ...clinicForm, city: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Accreditation</label>
                <input value={clinicForm.accreditation} onChange={(e) => setClinicForm({ ...clinicForm, accreditation: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone *</label>
                <input required value={clinicForm.phone} onChange={(e) => setClinicForm({ ...clinicForm, phone: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
                <input required type="email" value={clinicForm.email} onChange={(e) => setClinicForm({ ...clinicForm, email: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Address *</label>
                <input required value={clinicForm.address} onChange={(e) => setClinicForm({ ...clinicForm, address: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setClinicModal(false)} className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl">Cancel</button>
              <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 rounded-xl">Save Clinic</button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  if (subPath === '/admins') {
    const allPerms = ['all', 'clinics', 'admins', 'analytics', 'staff', 'doctors', 'branches', 'departments', 'reports', 'settings', 'billing', 'emr', 'pharmacy', 'lab', 'emergency', 'audit'];
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">User & Admin RBAC Management</h1>
            <p className="text-sm text-slate-500">Manage administrators and staff accounts, role assignments, permissions, and account status.</p>
          </div>
          <button
            onClick={() => {
              setEditingUser(null);
              setUserForm({
                name: '',
                username: '',
                email: '',
                password: 'Password@123',
                role: 'admin',
                department: 'Clinic Administration',
                phone: '',
                permissions: ['all', 'clinics', 'admins', 'analytics', 'staff', 'doctors', 'reports', 'settings']
              });
              setAdminModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-xl"
          >
            <Plus className="w-4 h-4" />
            Add User / Admin
          </button>
        </div>

        <DataTable
          data={db.users}
          searchPlaceholder="Search name, email, role..."
          searchKeys={(u) => `${u.name} ${u.email} ${u.role} ${u.department}`}
          columns={[
            {
              key: 'name',
              header: 'Account Holder',
              sortValue: (u) => u.name,
              render: (u) => (
                <div>
                  <div className="font-semibold text-slate-900">{u.name}</div>
                  <div className="text-xs text-slate-500">{u.email}</div>
                </div>
              )
            },
            { key: 'role', header: 'Role', render: (u) => <span className="font-semibold text-teal-700 uppercase text-xs">{u.role.replace('_', ' ')}</span> },
            { key: 'dept', header: 'Department', render: (u) => u.department },
            {
              key: 'perms',
              header: 'Permissions',
              render: (u) => (
                <div className="flex flex-wrap gap-1 max-w-xs">
                  {u.permissions.slice(0, 3).map((p) => (
                    <span key={p} className="px-1.5 py-0.5 text-[10px] font-mono-id bg-slate-100 rounded text-slate-700">{p}</span>
                  ))}
                  {u.permissions.length > 3 && <span className="text-[10px] text-slate-400">+{u.permissions.length - 3}</span>}
                </div>
              )
            },
            { key: 'status', header: 'Status', render: (u) => <StatusBadge status={u.status} /> },
            {
              key: 'act',
              header: 'Actions',
              render: (u) => (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setEditingUser(u);
                      setUserForm({
                        name: u.name,
                        username: u.username,
                        email: u.email,
                        password: u.password,
                        role: u.role,
                        department: u.department,
                        phone: u.phone,
                        permissions: u.permissions
                      });
                      setAdminModal(true);
                    }}
                    className="px-2.5 py-1 text-xs font-semibold text-teal-700 bg-teal-50 rounded-lg"
                  >
                    Permissions
                  </button>
                  {u.id !== currentUser?.id && (
                    <button
                      onClick={() => toggleUserStatus(u)}
                      className="px-2.5 py-1 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg"
                    >
                      {u.status === 'Active' ? 'Deactivate' : 'Activate'}
                    </button>
                  )}
                </div>
              )
            }
          ]}
        />

        <Modal open={adminModal} onClose={() => setAdminModal(false)} title={editingUser ? 'Edit User & Permissions' : 'Add Platform User / Admin'}>
          <form onSubmit={saveUser} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input required value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Username *</label>
                <input required disabled={!!editingUser} value={userForm.username} onChange={(e) => setUserForm({ ...userForm, username: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl disabled:bg-slate-100" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
                <input required type="email" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Role *</label>
                <select value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value as Role })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
                  <option value="admin">Admin</option>
                  <option value="receptionist">Receptionist</option>
                  <option value="doctor">Doctor</option>
                  <option value="pharmacist">Pharmacist</option>
                  <option value="lab_tech">Lab Technician</option>
                  <option value="emergency">Emergency Staff</option>
                  <option value="patient">Patient</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Role Permissions</label>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {allPerms.map((perm) => {
                  const checked = userForm.permissions.includes(perm);
                  return (
                    <label key={perm} className="flex items-center gap-2 text-xs bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setUserForm((f) => ({
                            ...f,
                            permissions: checked ? f.permissions.filter((p) => p !== perm) : [...f.permissions, perm]
                          }))
                        }
                      />
                      <span className="font-mono-id">{perm}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setAdminModal(false)} className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl">Cancel</button>
              <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 rounded-xl">Save Account</button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  if (subPath === '/staff') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Staff Directory & Attendance</h1>
            <p className="text-sm text-slate-500">Manage staff profiles, attendance, schedules, departments, and performance.</p>
          </div>
          <button
            onClick={() => {
              setEditingStaff(null);
              setStaffForm({
                name: '',
                roleLabel: 'OPD Coordinator',
                role: 'receptionist',
                department: 'Front Desk & OPD',
                branchId: 'BR-01',
                phone: '',
                email: '',
                schedule: 'Mon - Sat | 09:00 AM - 05:00 PM'
              });
              setStaffModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-xl"
          >
            <Plus className="w-4 h-4" />
            Add Staff
          </button>
        </div>

        <DataTable
          data={db.staff}
          searchPlaceholder="Search staff ID, name, department..."
          columns={[
            {
              key: 'name',
              header: 'Staff Member',
              sortValue: (s) => s.name,
              render: (s) => (
                <div>
                  <div className="font-semibold text-slate-900">{s.name}</div>
                  <div className="text-xs font-mono-id text-slate-500">{s.id} · {s.roleLabel}</div>
                </div>
              )
            },
            { key: 'dept', header: 'Department', render: (s) => s.department },
            { key: 'sched', header: 'Schedule', render: (s) => <span className="text-xs">{s.schedule}</span> },
            {
              key: 'att',
              header: 'Attendance',
              render: (s) => (
                <select
                  value={s.attendanceStatus}
                  onChange={(e) => {
                    const val = e.target.value as StaffMember['attendanceStatus'];
                    updateDb((prev) => ({
                      ...prev,
                      staff: prev.staff.map((st) => (st.id === s.id ? { ...st, attendanceStatus: val } : st))
                    }));
                    addToast('Attendance Updated', `${s.name} marked ${val}`, 'info');
                  }}
                  className="text-xs px-2 py-1 rounded-lg border border-slate-200 bg-slate-50"
                >
                  <option value="Present">Present</option>
                  <option value="On Leave">On Leave</option>
                  <option value="Off Duty">Off Duty</option>
                </select>
              )
            },
            { key: 'perf', header: 'Performance', render: (s) => <span className="font-semibold text-teal-700">{s.performanceScore}%</span> },
            {
              key: 'act',
              header: 'Actions',
              render: (s) => (
                <button
                  onClick={() => {
                    setEditingStaff(s);
                    setStaffForm({
                      name: s.name,
                      roleLabel: s.roleLabel,
                      role: s.role,
                      department: s.department,
                      branchId: s.branchId,
                      phone: s.phone,
                      email: s.email,
                      schedule: s.schedule
                    });
                    setStaffModal(true);
                  }}
                  className="px-2.5 py-1 text-xs font-semibold text-teal-700 bg-teal-50 rounded-lg"
                >
                  Edit
                </button>
              )
            }
          ]}
        />

        <Modal open={staffModal} onClose={() => setStaffModal(false)} title={editingStaff ? 'Edit Staff Member' : 'Add Clinic Staff'}>
          <form onSubmit={saveStaff} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input required value={staffForm.name} onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Title / Role Label *</label>
                <input required value={staffForm.roleLabel} onChange={(e) => setStaffForm({ ...staffForm, roleLabel: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
                <select value={staffForm.department} onChange={(e) => setStaffForm({ ...staffForm, department: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
                  {db.departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
                  <option value="Front Desk & OPD">Front Desk & OPD</option>
                  <option value="Clinical Pharmacy">Clinical Pharmacy</option>
                  <option value="Pathology & Diagnostics">Pathology & Diagnostics</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone *</label>
                <input required value={staffForm.phone} onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
                <input required type="email" value={staffForm.email} onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Shift Schedule</label>
                <input value={staffForm.schedule} onChange={(e) => setStaffForm({ ...staffForm, schedule: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setStaffModal(false)} className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl">Cancel</button>
              <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 rounded-xl">Save Staff</button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  if (subPath === '/doctors') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Doctor Directory & Schedules</h1>
            <p className="text-sm text-slate-500">Manage physician profiles, unique Doctor IDs, consultation fees, and department assignments.</p>
          </div>
          <button
            onClick={() => {
              setEditingDoc(null);
              setDocForm({
                name: 'Dr. ',
                specialization: '',
                qualification: 'MBBS, MD',
                department: db.departments[0]?.name || 'Cardiology',
                branchId: 'BR-01',
                phone: '',
                email: '',
                consultationFee: 100,
                scheduleDays: 'Mon - Sat',
                scheduleHours: '09:00 AM - 05:00 PM'
              });
              setDocModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-xl"
          >
            <Plus className="w-4 h-4" />
            Add Doctor
          </button>
        </div>

        <DataTable
          data={db.doctors}
          searchPlaceholder="Search Doctor ID, name, specialization..."
          columns={[
            {
              key: 'doc',
              header: 'Physician',
              sortValue: (d) => d.name,
              render: (d) => (
                <div>
                  <div className="font-semibold text-slate-900">{d.name}</div>
                  <div className="text-xs text-slate-500 font-mono-id">{d.id} · {d.qualification}</div>
                </div>
              )
            },
            { key: 'dept', header: 'Department', render: (d) => <div><div className="font-medium">{d.department}</div><div className="text-xs text-slate-500">{d.specialization}</div></div> },
            { key: 'fee', header: 'Fee', sortValue: (d) => d.consultationFee, render: (d) => <span className="font-semibold">{currency}{d.consultationFee}</span> },
            { key: 'sched', header: 'Schedule', render: (d) => <div className="text-xs"><div>{d.scheduleDays}</div><div className="text-slate-500">{d.scheduleHours}</div></div> },
            { key: 'avail', header: 'Availability', render: (d) => <StatusBadge status={d.availability} /> },
            { key: 'perf', header: 'Patients Seen', sortValue: (d) => d.patientsSeen, render: (d) => <span className="font-semibold text-teal-700">{d.patientsSeen} ({d.rating}★)</span> },
            {
              key: 'act',
              header: 'Actions',
              render: (d) => (
                <button
                  onClick={() => {
                    setEditingDoc(d);
                    setDocForm({
                      name: d.name,
                      specialization: d.specialization,
                      qualification: d.qualification,
                      department: d.department,
                      branchId: d.branchId,
                      phone: d.phone,
                      email: d.email,
                      consultationFee: d.consultationFee,
                      scheduleDays: d.scheduleDays,
                      scheduleHours: d.scheduleHours
                    });
                    setDocModal(true);
                  }}
                  className="px-2.5 py-1 text-xs font-semibold text-teal-700 bg-teal-50 rounded-lg"
                >
                  Edit
                </button>
              )
            }
          ]}
        />

        <Modal open={docModal} onClose={() => setDocModal(false)} title={editingDoc ? 'Edit Doctor Profile' : 'Register New Doctor'}>
          <form onSubmit={saveDoctor} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Doctor Name *</label>
                <input required value={docForm.name} onChange={(e) => setDocForm({ ...docForm, name: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Department *</label>
                <select value={docForm.department} onChange={(e) => setDocForm({ ...docForm, department: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
                  {db.departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Specialization *</label>
                <input required value={docForm.specialization} onChange={(e) => setDocForm({ ...docForm, specialization: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Qualification *</label>
                <input required value={docForm.qualification} onChange={(e) => setDocForm({ ...docForm, qualification: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Consultation Fee ({currency})</label>
                <input type="number" value={docForm.consultationFee} onChange={(e) => setDocForm({ ...docForm, consultationFee: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone *</label>
                <input required value={docForm.phone} onChange={(e) => setDocForm({ ...docForm, phone: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
                <input required type="email" value={docForm.email} onChange={(e) => setDocForm({ ...docForm, email: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Schedule Hours</label>
                <input value={docForm.scheduleHours} onChange={(e) => setDocForm({ ...docForm, scheduleHours: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setDocModal(false)} className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl">Cancel</button>
              <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 rounded-xl">Save Doctor</button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  if (subPath === '/branches') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Branch Management</h1>
            <p className="text-sm text-slate-500">Manage clinic branches, working hours, branch staff, and branch revenue.</p>
          </div>
          <button
            onClick={() => setBranchModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-xl"
          >
            <Plus className="w-4 h-4" />
            Add Branch
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {db.branches.map((b) => (
            <div key={b.id} className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3 shadow-xs">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-mono-id font-bold text-teal-700">{b.id} · {b.code}</span>
                  <h3 className="text-base font-bold text-slate-900 mt-0.5">{b.name}</h3>
                </div>
                <StatusBadge status={b.status} />
              </div>
              <p className="text-xs text-slate-500">{b.address}</p>
              <div className="text-xs text-slate-600 space-y-1 border-t border-slate-100 pt-3">
                <div>Hours: <span className="font-medium text-slate-800">{b.workingHours}</span></div>
                <div>Departments: <span className="font-semibold">{b.departmentsCount}</span> · Staff: <span className="font-semibold">{b.staffCount}</span></div>
                <div>Monthly Revenue: <span className="font-bold text-teal-700">{currency}{b.monthlyRevenue.toLocaleString()}</span></div>
              </div>
            </div>
          ))}
        </div>

        <Modal open={branchModal} onClose={() => setBranchModal(false)} title="Add Clinic Branch">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const id = `BR-0${db.branches.length + 1}`;
              updateDb(
                (prev) => ({
                  ...prev,
                  branches: [
                    ...prev.branches,
                    { id, clinicId: 'CLN-01', ...branchForm, departmentsCount: 3, staffCount: 12, monthlyRevenue: 30000, status: 'Active' }
                  ]
                }),
                { action: 'BRANCH_ADDED', module: 'Branch Management', details: `Added branch ${branchForm.name}` }
              );
              addToast('Branch Created', `${branchForm.name} added.`, 'success');
              setBranchModal(false);
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input required placeholder="Branch Name" value={branchForm.name} onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              <input required placeholder="Branch Code (e.g. BR-WEST)" value={branchForm.code} onChange={(e) => setBranchForm({ ...branchForm, code: e.target.value })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              <input required placeholder="Phone" value={branchForm.phone} onChange={(e) => setBranchForm({ ...branchForm, phone: e.target.value })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              <input required placeholder="Working Hours" value={branchForm.workingHours} onChange={(e) => setBranchForm({ ...branchForm, workingHours: e.target.value })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              <input required placeholder="Address" value={branchForm.address} onChange={(e) => setBranchForm({ ...branchForm, address: e.target.value })} className="sm:col-span-2 px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setBranchModal(false)} className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl">Cancel</button>
              <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 rounded-xl">Create Branch</button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  if (subPath === '/departments') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Department Management</h1>
            <p className="text-sm text-slate-500">Clinical departments, department heads, schedules, and standard consultation fees.</p>
          </div>
          <button
            onClick={() => setDeptModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-xl"
          >
            <Plus className="w-4 h-4" />
            Add Department
          </button>
        </div>

        <DataTable
          data={db.departments}
          searchPlaceholder="Search department..."
          columns={[
            { key: 'name', header: 'Department', render: (d) => <div><div className="font-semibold text-slate-900">{d.name}</div><div className="text-xs font-mono-id text-slate-500">{d.id} · {d.code}</div></div> },
            { key: 'head', header: 'Department Head', render: (d) => d.headDoctorName },
            { key: 'sched', header: 'Schedule', render: (d) => <span className="text-xs">{d.schedule}</span> },
            { key: 'fee', header: 'Base Consultation Fee', render: (d) => <span className="font-semibold">{currency}{d.consultationFee}</span> },
            { key: 'docs', header: 'Assigned Doctors', render: (d) => db.doctors.filter((doc) => doc.department === d.name).length },
            { key: 'status', header: 'Status', render: (d) => <StatusBadge status={d.status} /> }
          ]}
        />

        <Modal open={deptModal} onClose={() => setDeptModal(false)} title="Add Clinical Department">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const head = db.doctors.find((d) => d.id === deptForm.headDoctorId);
              const id = `DEP-0${db.departments.length + 1}`;
              updateDb(
                (prev) => ({
                  ...prev,
                  departments: [
                    ...prev.departments,
                    { id, ...deptForm, headDoctorName: head?.name || 'Assigned Head', status: 'Active' }
                  ]
                }),
                { action: 'DEPARTMENT_ADDED', module: 'Departments', details: `Added department ${deptForm.name}` }
              );
              addToast('Department Added', `${deptForm.name} created.`, 'success');
              setDeptModal(false);
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input required placeholder="Department Name" value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              <input required placeholder="Code (e.g. NEUR)" value={deptForm.code} onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              <select value={deptForm.headDoctorId} onChange={(e) => setDeptForm({ ...deptForm, headDoctorId: e.target.value })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl">
                {db.doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <input type="number" placeholder="Consultation Fee" value={deptForm.consultationFee} onChange={(e) => setDeptForm({ ...deptForm, consultationFee: Number(e.target.value) })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              <input required placeholder="Schedule" value={deptForm.schedule} onChange={(e) => setDeptForm({ ...deptForm, schedule: e.target.value })} className="sm:col-span-2 px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setDeptModal(false)} className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl">Cancel</button>
              <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 rounded-xl">Save Department</button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  if (subPath === '/analytics') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Analytics, Reports & Audit Trail</h1>
            <p className="text-sm text-slate-500">Multi-clinic, branch, patient, appointment, revenue, pharmacy, lab, and emergency reports.</p>
          </div>
          <div className="flex items-center gap-2">
            {(['Daily', 'Weekly', 'Monthly'] as const).map((p) => (
              <button
                key={p}
                onClick={() => setReportPeriod(p)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl border ${
                  reportPeriod === p ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                {p}
              </button>
            ))}
            <button
              onClick={exportCsvReport}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
            <h3 className="font-bold text-slate-900 mb-4">Departmental Revenue ({reportPeriod})</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptRevenueData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="fee" fill="#0d9488" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
            <h3 className="font-bold text-slate-900 mb-4">Branch Performance ({currency})</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={branchPerfData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Area type="monotone" dataKey="revenue" stroke="#0284c7" fill="#bae6fd" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
            <h3 className="font-bold text-slate-900 mb-4">Clinic Revenue Comparison ({currency})</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={clinicChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="revenue" fill="#0f766e" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
            <h3 className="font-bold text-slate-900 mb-4">Appointment Funnel</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={appointmentStatusPie} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={85} paddingAngle={4}>
                    {appointmentStatusPie.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
            <h4 className="font-bold text-slate-900 text-sm">Pharmacy Report</h4>
            <p className="text-xs text-slate-500 mt-1">{db.medicines.length} SKUs · {db.medicines.filter((m) => m.stockQty <= m.reorderLevel).length} low stock · {db.prescriptions.filter((p) => p.status === 'Dispensed').length} dispensed Rx</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
            <h4 className="font-bold text-slate-900 text-sm">Laboratory Report</h4>
            <p className="text-xs text-slate-500 mt-1">{db.labRequests.length} test orders · {db.labRequests.filter((l) => l.status === 'Approved').length} approved · {currency}{db.labRequests.reduce((s, l) => s + l.price, 0)} lab value</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
            <h4 className="font-bold text-slate-900 text-sm">Emergency Report</h4>
            <p className="text-xs text-slate-500 mt-1">{db.emergencyCases.length} trauma cases · {db.emergencyCases.filter((e) => e.triagePriority === 'RED').length} critical RED · {currency}{db.emergencyCases.reduce((s, e) => s + e.billedAmount, 0)} billed</p>
          </div>
        </div>

        <DataTable
          data={db.auditLogs}
          searchPlaceholder="Search system audit events..."
          columns={[
            { key: 'time', header: 'Timestamp', render: (l) => <span className="text-xs font-mono-id">{new Date(l.timestamp).toLocaleString()}</span> },
            { key: 'user', header: 'Actor', render: (l) => <div><div className="font-semibold text-xs">{l.userName}</div><div className="text-[10px] text-slate-500 uppercase">{l.role}</div></div> },
            { key: 'mod', header: 'Module', render: (l) => <StatusBadge status={l.module} /> },
            { key: 'act', header: 'Action', render: (l) => <span className="font-mono-id text-xs font-semibold text-teal-700">{l.action}</span> },
            { key: 'det', header: 'Details', render: (l) => <span className="text-xs text-slate-600">{l.details}</span> }
          ]}
        />
      </div>
    );
  }

  if (subPath === '/emergency-kpis') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Emergency Operations KPIs</h1>
            <p className="text-sm text-slate-500">Live emergency department readiness, critical triage cases, admissions, and ER revenue.</p>
          </div>
          <button
            onClick={() => navigate('/emergency')}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold rounded-xl"
          >
            <Siren className="w-4 h-4" />
            Open Full Emergency Dashboard
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <StatCard title="Total Emergency Cases" value={db.emergencyCases.length} icon={<Siren className="w-5 h-5" />} tone="rose" />
          <StatCard title="Critical (RED) Cases" value={db.emergencyCases.filter((e) => e.triagePriority === 'RED').length} icon={<Activity className="w-5 h-5" />} tone="rose" />
          <StatCard title="Active Cases" value={activeEmergency.length} icon={<Users className="w-5 h-5" />} tone="amber" />
          <StatCard title="Admitted Patients" value={db.emergencyCases.filter((e) => e.status === 'Admitted').length} icon={<Building className="w-5 h-5" />} tone="blue" />
          <StatCard title="Referred Patients" value={db.emergencyCases.filter((e) => e.status === 'Referred').length} icon={<Network className="w-5 h-5" />} tone="slate" />
          <StatCard title="Emergency Revenue" value={`${currency}${db.emergencyCases.reduce((s, e) => s + e.billedAmount, 0).toLocaleString()}`} icon={<DollarSign className="w-5 h-5" />} tone="emerald" />
        </div>
      </div>
    );
  }

  if (subPath === '/settings') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Master & System Settings</h1>
          <p className="text-sm text-slate-500">Configure clinic profile, working hours, consultation fees, billing tax, security timeouts, and platform policies.</p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addToast('Settings Saved', 'Clinic and system configuration updated across all modules.', 'success');
          }}
          className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-5"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Clinic / Brand Name</label>
              <input value={db.settings.clinicName} onChange={(e) => updateDb((p) => ({ ...p, settings: { ...p.settings, clinicName: e.target.value } }))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Working Hours</label>
              <input value={db.settings.workingHours} onChange={(e) => updateDb((p) => ({ ...p, settings: { ...p.settings, workingHours: e.target.value } }))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Default Consultation Fee ({currency})</label>
              <input type="number" value={db.settings.defaultConsultationFee} onChange={(e) => updateDb((p) => ({ ...p, settings: { ...p.settings, defaultConsultationFee: Number(e.target.value) } }))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Billing Tax Rate (%)</label>
              <input type="number" value={db.settings.taxRatePercent} onChange={(e) => updateDb((p) => ({ ...p, settings: { ...p.settings, taxRatePercent: Number(e.target.value) } }))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Session Timeout (Minutes)</label>
              <input type="number" value={db.settings.securitySessionTimeoutMins} onChange={(e) => updateDb((p) => ({ ...p, settings: { ...p.settings, securitySessionTimeoutMins: Number(e.target.value) } }))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Low Stock Alert Threshold</label>
              <input type="number" value={db.settings.lowStockThreshold} onChange={(e) => updateDb((p) => ({ ...p, settings: { ...p.settings, lowStockThreshold: Number(e.target.value) } }))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Prescription Footer Note</label>
              <input value={db.settings.prescriptionFooter} onChange={(e) => updateDb((p) => ({ ...p, settings: { ...p.settings, prescriptionFooter: e.target.value } }))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
          </div>
          <div className="flex flex-wrap gap-6 pt-2">
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={db.settings.enableNotifications}
                onChange={(e) => updateDb((p) => ({ ...p, settings: { ...p.settings, enableNotifications: e.target.checked } }))}
              />
              Enable Real-Time Cross-Module Notifications
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={db.settings.maintenanceMode}
                onChange={(e) => updateDb((p) => ({ ...p, settings: { ...p.settings, maintenanceMode: e.target.checked } }))}
              />
              Platform Maintenance Mode
            </label>
          </div>
          <div className="flex justify-end">
            <button type="submit" className="px-5 py-2.5 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-xl">
              Save Master & System Settings
            </button>
          </div>
        </form>
      </div>
    );
  }

  // Unified Admin Overview
  return (
    <div className="space-y-6">
      <HeroBanner
        title="MediCare+ Clinic & Platform Administration"
        subtitle="Unified command center for multi-clinic governance, branch operations, user RBAC, staff & doctors, revenue collection, and emergency readiness."
        badge="Administrator Control Center"
        image="/images/clinic-banner.jpg"
        actions={
          <>
            <button
              onClick={() => navigate('/admin/clinics')}
              className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-white text-xs font-bold transition-colors"
            >
              Manage Clinics
            </button>
            <button
              onClick={() => navigate('/admin/analytics')}
              className="px-4 py-2 rounded-xl bg-white text-slate-900 text-xs font-bold hover:bg-teal-50 transition-colors"
            >
              View Analytics & Reports
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Clinics & Branches" value={`${db.clinics.length} / ${db.branches.length}`} subtitle={`${db.users.length} platform user accounts`} icon={<Building2 className="w-5 h-5" />} tone="teal" onClick={() => navigate('/admin/clinics')} />
        <StatCard title="Patients & Doctors" value={`${db.patients.length} / ${activeDoctors}`} subtitle={`${db.staff.length} staff · ${db.departments.length} departments`} icon={<Stethoscope className="w-5 h-5" />} tone="blue" onClick={() => navigate('/admin/doctors')} />
        <StatCard title="Today's Appointments" value={todaysApts.length} subtitle={`${completedApts} completed · ${pendingApts} pending`} icon={<CalendarCheck className="w-5 h-5" />} tone="emerald" />
        <StatCard title="Network / Collected" value={`${currency}${networkRevenue.toLocaleString()}`} subtitle={`${currency}${collectedRev.toFixed(0)} collected · ${currency}${pendingPayments.toFixed(0)} due`} icon={<DollarSign className="w-5 h-5" />} tone="amber" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900">Branch Revenue & Departmental Load</h3>
            <span className="text-xs text-slate-500">Consolidated ({currency})</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={branchPerfData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="revenue" fill="#0d9488" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900">Active Emergency Snapshot</h3>
            <span className="text-xs font-bold text-rose-600">{activeEmergency.length} Active</span>
          </div>
          {activeEmergency.map((e) => (
            <div key={e.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 truncate">{e.patientName}</div>
                <div className="text-[11px] text-slate-500">{e.id} · {e.bedNumber || 'Queue'}</div>
              </div>
              <StatusBadge status={e.triagePriority} />
            </div>
          ))}
          <button
            onClick={() => navigate('/emergency')}
            className="w-full py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-xl border border-rose-200"
          >
            Monitor Emergency Center
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <UserCog className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">User & Role Governance</div>
              <div className="text-xs text-slate-500">{db.users.filter((u) => u.status === 'Active').length} active accounts across 7 clinical & portal roles</div>
            </div>
          </div>
          <button onClick={() => navigate('/admin/admins')} className="px-3 py-1.5 text-xs font-semibold bg-teal-50 text-teal-700 rounded-lg">
            Manage RBAC
          </button>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">Security & Audit Integrity</div>
              <div className="text-xs text-slate-500">{db.auditLogs.length} audit events recorded · Protected routes enforced</div>
            </div>
          </div>
          <StatusBadge status="Verified" />
        </div>
      </div>
    </div>
  );
};
