import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { ROLE_META } from '../utils/permissions';

export const AccessDeniedPage: React.FC = () => {
  const { currentUser } = useClinic();
  const navigate = useNavigate();
  const home = currentUser ? ROLE_META[currentUser.role].homePath : '/login';

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-2xl border border-rose-200 p-8 text-center space-y-4 shadow-sm">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Access Restricted (RBAC)</h2>
        <p className="text-sm text-slate-600">
          Your current role ({currentUser ? ROLE_META[currentUser.role].label : 'Guest'}) does not have permission to access this module.
        </p>
        <button
          onClick={() => navigate(home)}
          className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-xl"
        >
          Return to My Dashboard
        </button>
      </div>
    </div>
  );
};
