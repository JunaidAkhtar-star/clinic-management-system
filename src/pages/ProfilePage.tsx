import React, { useState } from 'react';
import { KeyRound, RotateCcw, Shield, User } from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { ROLE_META } from '../utils/permissions';
import { ConfirmDialog, StatusBadge } from '../components/ui/CommonUI';

export const ProfilePage: React.FC = () => {
  const { db, currentUser, updateDb, addToast, resetDemoDatabase } = useClinic();
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (!currentUser || !db) return null;
  const meta = ROLE_META[currentUser.role];

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateDb(
      (prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id
            ? { ...u, phone, ...(newPassword.trim().length >= 6 ? { password: newPassword.trim() } : {}) }
            : u
        )
      }),
      { action: 'PROFILE_UPDATED', module: 'Security', details: `Updated profile/security settings for ${currentUser.username}` }
    );
    setNewPassword('');
    addToast('Profile Updated', 'Your contact and security preferences were saved.', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Profile & Security Settings</h1>
          <p className="text-sm text-slate-500">Manage your MediCare+ credentials, role permissions, and audit posture.</p>
        </div>
        {currentUser.role === 'admin' && (
          <button
            onClick={() => setConfirmOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Demo Database
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-teal-600 to-slate-800 text-white text-lg font-bold flex items-center justify-center">
              {currentUser.name
                .split(' ')
                .map((s) => s[0])
                .slice(0, 2)
                .join('')}
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{currentUser.name}</h2>
              <p className="text-xs font-semibold text-teal-700">{meta.label}</p>
              <div className="mt-1">
                <StatusBadge status={currentUser.status} />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-2.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Linked ID</span>
              <span className="font-mono-id font-semibold text-slate-900">{currentUser.linkedId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Username</span>
              <span className="font-mono-id text-slate-900">{currentUser.username}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Email</span>
              <span className="text-slate-900">{currentUser.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Department</span>
              <span className="text-slate-900">{currentUser.department}</span>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <div className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-teal-600" />
              Assigned RBAC Permissions
            </div>
            <div className="flex flex-wrap gap-1.5">
              {currentUser.permissions.map((perm) => (
                <span key={perm} className="px-2 py-0.5 text-[11px] font-mono-id bg-slate-100 text-slate-700 rounded-md">
                  {perm}
                </span>
              ))}
            </div>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <User className="w-4 h-4 text-teal-600" />
            <h3 className="font-bold text-slate-900">Account & Password Update</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Name</label>
              <input
                type="text"
                disabled
                value={currentUser.name}
                className="w-full px-3.5 py-2 text-sm bg-slate-100 border border-slate-200 rounded-xl text-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Contact Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                Change Password (leave blank to keep current)
              </label>
              <input
                type="password"
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-xl"
            >
              Save Security Changes
            </button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Reset Demonstration Database?"
        message="This will restore all clinics, patients, appointments, inventory, lab results, and invoices back to the original clean MediCare+ demonstration data."
        confirmLabel="Reset Database"
        tone="danger"
        onConfirm={() => {
          setConfirmOpen(false);
          resetDemoDatabase();
        }}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
};
