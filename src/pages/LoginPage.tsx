import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { BrandLogo, Modal } from '../components/ui/CommonUI';
import { ROLE_META } from '../utils/permissions';

const QUOTES = [
  {
    text: 'Wherever the art of medicine is loved, there is also a love of humanity.',
    author: 'Hippocrates'
  },
  {
    text: 'Precision in records. Compassion in every visit.',
    author: 'MediCare+ Care Standard'
  },
  {
    text: 'Every second matters when care moves together.',
    author: '24/7 Connected Clinic'
  }
];

export const LoginPage: React.FC = () => {
  const { login, addToast } = useClinic();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [quoteIdx, setQuoteIdx] = useState(0);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');

  useEffect(() => {
    const timer = setInterval(() => {
      setQuoteIdx((prev) => (prev + 1) % QUOTES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password) {
      setError('Please enter your email/username and password.');
      return;
    }
    setSubmitting(true);
    const res = await login(identifier, password, rememberMe);
    setSubmitting(false);
    if (!res.ok || !res.user) {
      setError(res.error || 'Authentication failed.');
      return;
    }
    addToast(`Welcome back, ${res.user.name}`, `Signed in to ${ROLE_META[res.user.role].label}`, 'success');
    navigate(ROLE_META[res.user.role].homePath);
  };

  const activeQuote = QUOTES[quoteIdx];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left Healthcare Hero Panel */}
      <div className="relative lg:w-[42%] xl:w-[45%] bg-slate-900 text-white flex flex-col justify-between p-6 sm:p-8 lg:p-10 overflow-hidden min-h-[240px] sm:min-h-[280px] lg:min-h-screen">
        <img
          src="/images/login-hero.jpg"
          alt="MediCare+ Modern Hospital Reception"
          className="absolute inset-0 w-full h-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950/90 via-slate-900/80 to-teal-900/75" />

        <div className="relative z-10 flex items-center justify-between gap-2">
          <BrandLogo light />
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 shrink-0">
            <Activity className="w-3.5 h-3.5" />
            All Systems Operational
          </span>
        </div>

        <div className="relative z-10 my-6 lg:my-0 max-w-md">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 border border-teal-400/30 text-teal-200 text-[11px] font-semibold mb-3">
            <ShieldCheck className="w-3.5 h-3.5" />
            Unified RBAC Healthcare Operations Platform
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
            Connected Clinical Care, Streamlined from Front Desk to Recovery.
          </h1>
        </div>

        {/* Bottom Compact Rotating Quotes & Footer */}
        <div className="relative z-10 space-y-4">
          <div className="flex items-center justify-between gap-4 bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl px-4 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative w-7 h-7 rounded-full border border-teal-300/40 flex items-center justify-center shrink-0">
                <span className="w-7 h-7 rounded-full border-2 border-transparent border-t-teal-300 animate-spin absolute inset-0" style={{ animationDuration: '4.5s' }} />
                <span className="text-[10px] font-bold text-teal-200">{quoteIdx + 1}</span>
              </div>
              <div key={quoteIdx} className="animate-quote-fade min-w-0">
                <p className="text-xs sm:text-sm font-medium text-slate-100 italic truncate sm:whitespace-normal">
                  “{activeQuote.text}”
                </p>
                <p className="text-[11px] text-teal-300/90 font-semibold mt-0.5">— {activeQuote.author}</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {QUOTES.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setQuoteIdx(idx)}
                  aria-label={`Quote ${idx + 1}`}
                  className={`rounded-full transition-all duration-300 ${idx === quoteIdx ? 'w-5 h-2 bg-teal-300' : 'w-2 h-2 bg-white/30 hover:bg-white/60'
                    }`}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-300/80 border-t border-white/10 pt-4">
            <span>MediCare+ Smart Clinic Management System</span>
            <span>HIPAA-Aligned RBAC & Audit Trail</span>
          </div>
        </div>
      </div>

      {/* Right Authentication Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-12">
        <div className="w-full max-w-md space-y-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Sign in to MediCare+</h2>
            <p className="mt-1 text-sm text-slate-500">
              Enter your registered email or username and password to access your dashboard.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address or Username
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter your email or username"
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-10 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                Remember me on this workstation
              </label>
              <button
                type="button"
                onClick={() => setForgotOpen(true)}
                className="font-semibold text-teal-700 hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-xl shadow-sm shadow-teal-900/15 transition-colors disabled:opacity-60"
            >
              {submitting ? 'Authenticating...' : 'Sign In'}
            </button>
          </form>

          <p className="text-center text-xs text-slate-400">
            Role-based access control automatically directs you to your authorized workspace.
          </p>
        </div>
      </div>

      {/* Forgot Password Modal */}
      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset Account Password"
        subtitle="Enter your registered MediCare+ email to receive reset instructions."
        size="md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!resetEmail.trim()) return;
            addToast('Reset Link Dispatched', `Recovery instructions sent to ${resetEmail}.`, 'info');
            setForgotOpen(false);
            setResetEmail('');
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Registered Email</label>
            <input
              type="email"
              required
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="name@medicareplus.org"
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/30"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 rounded-xl">
              Send Reset Link
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
