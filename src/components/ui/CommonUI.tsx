import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownUp,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  Printer,
  Search,
  Sparkles,
  X,
  XCircle
} from 'lucide-react';
import { useClinic } from '../../context/ClinicContext';

export const BrandLogo: React.FC<{ compact?: boolean; light?: boolean }> = ({ compact, light }) => (
  <div className="flex items-center gap-2.5 select-none">
    <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 drop-shadow-xs">
      <svg className="w-10 h-10" viewBox="0 0 64 64" fill="none">
        <defs>
          <linearGradient id="brandShieldGrad" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0F766E" />
            <stop offset="60%" stopColor="#0D9488" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
        </defs>
        <path
          d="M32 4L10 13.2V29.5C10 44.3 19.4 56.6 32 60C44.6 56.6 54 44.3 54 29.5V13.2L32 4Z"
          fill="url(#brandShieldGrad)"
        />
        <path
          d="M32 7.5L13.5 15.3V29.5C13.5 42.3 21.4 52.9 32 56.1C42.6 52.9 50.5 42.3 50.5 29.5V15.3L32 7.5Z"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1.5"
        />
        <rect x="28" y="16" width="8" height="28" rx="3" fill="rgba(255,255,255,0.24)" />
        <rect x="18" y="26" width="28" height="8" rx="3" fill="rgba(255,255,255,0.24)" />
        <path
          d="M15 31.5H23.5L27 22.5L32.5 42L37.5 26.5L40.5 31.5H49"
          stroke="#FFFFFF"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="49" cy="18" r="4" fill="#5EEAD4" />
      </svg>
    </div>
    {!compact && (
      <div className="leading-tight">
        <div className={`font-extrabold text-lg tracking-tight flex items-center gap-0.5 ${light ? 'text-white' : 'text-slate-900'}`}>
          Medi<span className={light ? 'text-teal-300' : 'text-teal-600'}>Care</span>
          <span className={`inline-flex items-center justify-center w-4 h-4 rounded-md text-xs font-black ml-0.5 ${light ? 'bg-teal-400/25 text-teal-200' : 'bg-teal-50 text-teal-700 border border-teal-200'}`}>
            +
          </span>
        </div>
        <div className={`text-[10px] font-semibold uppercase tracking-widest ${light ? 'text-teal-100/80' : 'text-slate-500'}`}>
          Smart Clinic CMS
        </div>
      </div>
    )}
  </div>
);

export const StatCard: React.FC<{
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: string;
  tone?: 'teal' | 'blue' | 'emerald' | 'amber' | 'rose' | 'slate';
  onClick?: () => void;
}> = ({ title, value, subtitle, icon, trend, tone = 'teal', onClick }) => {
  const toneStyles = {
    teal: 'bg-teal-50 text-teal-700 border-teal-100',
    blue: 'bg-sky-50 text-sky-700 border-sky-100',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    amber: 'bg-amber-50 text-amber-700 border-amber-100',
    rose: 'bg-rose-50 text-rose-700 border-rose-100',
    slate: 'bg-slate-100 text-slate-700 border-slate-200'
  }[tone];

  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs transition-all ${
        onClick ? 'cursor-pointer hover:border-teal-300 hover:shadow-md' : 'hover:shadow-sm'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tracking-tight">{value}</p>
          {(subtitle || trend) && (
            <div className="mt-1.5 flex items-center gap-2 text-xs">
              {trend && <span className="font-semibold text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded-md">{trend}</span>}
              {subtitle && <span className="text-slate-500">{subtitle}</span>}
            </div>
          )}
        </div>
        <div className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${toneStyles}`}>
          {icon}
        </div>
      </div>
    </div>
  );
};

export const HeroBanner: React.FC<{
  title: string;
  subtitle: string;
  badge: string;
  image: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, badge, image, actions }) => (
  <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-900 shadow-sm">
    <img
      src={image}
      alt={title}
      className="absolute inset-0 w-full h-full object-cover opacity-40"
    />
    <div className="absolute inset-0 bg-gradient-to-r from-slate-900/95 via-slate-900/80 to-teal-900/50" />
    <div className="relative z-10 p-6 md:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
      <div className="max-w-2xl">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-teal-500/20 text-teal-200 border border-teal-400/30 mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          {badge}
        </span>
        <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight">{title}</h1>
        <p className="mt-1.5 text-sm text-slate-200 leading-relaxed">{subtitle}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
    </div>
  </div>
);

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const normalized = status.toUpperCase();
  let cls = 'bg-slate-100 text-slate-700 border-slate-200';
  if (['ACTIVE', 'COMPLETED', 'PAID', 'APPROVED', 'VERIFIED', 'AVAILABLE', 'PRESENT', 'DISPENSED', 'NORMAL', 'RECEIVED', 'DISCHARGED'].includes(normalized)) {
    cls = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  } else if (['PENDING', 'SCHEDULED', 'REQUESTED', 'ORDERED', 'PARTIAL', 'OBSERVATION', 'ON BREAK', 'LOW STOCK', 'YELLOW'].includes(normalized)) {
    cls = 'bg-amber-50 text-amber-800 border-amber-200';
  } else if (['CRITICAL', 'RED', 'EXPIRED', 'OUT OF STOCK', 'INACTIVE', 'CANCELLED', 'REJECTED', 'ABNORMAL'].includes(normalized)) {
    cls = 'bg-rose-50 text-rose-700 border-rose-200';
  } else if (['URGENT', 'ORANGE', 'PRIORITY', 'EXPIRING SOON'].includes(normalized)) {
    cls = 'bg-orange-50 text-orange-700 border-orange-200';
  } else if (['CONFIRMED', 'CHECKED-IN', 'IN-CONSULTATION', 'IN PROGRESS', 'SAMPLE COLLECTED', 'COLLECTED', 'DISPATCHED', 'ADMITTED', 'OCCUPIED', 'IN-QUEUE', 'TRIAGE'].includes(normalized)) {
    cls = 'bg-sky-50 text-sky-700 border-sky-200';
  } else if (['GREEN'].includes(normalized)) {
    cls = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  }

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${cls}`}>
      {status}
    </span>
  );
};

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  sortValue?: (row: T) => string | number;
  className?: string;
}

export function DataTable<T>({
  data,
  columns,
  searchPlaceholder = 'Search records...',
  searchKeys,
  pageSize = 7,
  filterElement,
  emptyTitle = 'No matching records found',
  emptyDescription = 'Try adjusting your search query or filters.'
}: {
  data: T[];
  columns: Column<T>[];
  searchPlaceholder?: string;
  searchKeys?: (row: T) => string;
  pageSize?: number;
  filterElement?: React.ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = !q
      ? data
      : data.filter((row) => {
          const text = searchKeys ? searchKeys(row) : JSON.stringify(row);
          return text.toLowerCase().includes(q);
        });
    if (sortKey) {
      const col = columns.find((c) => c.key === sortKey);
      if (col?.sortValue) {
        list = [...list].sort((a, b) => {
          const va = col.sortValue!(a);
          const vb = col.sortValue!(b);
          if (va < vb) return sortAsc ? -1 : 1;
          if (va > vb) return sortAsc ? 1 : -1;
          return 0;
        });
      }
    }
    return list;
  }, [data, query, searchKeys, sortKey, sortAsc, columns]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
      <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
          />
        </div>
        {filterElement && <div className="flex flex-wrap items-center gap-2">{filterElement}</div>}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-200/70">
              {columns.map((col) => (
                <th
                  key={col.key}
                  onClick={() => {
                    if (!col.sortValue) return;
                    if (sortKey === col.key) setSortAsc(!sortAsc);
                    else {
                      setSortKey(col.key);
                      setSortAsc(true);
                    }
                  }}
                  className={`px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 whitespace-nowrap ${
                    col.sortValue ? 'cursor-pointer hover:text-slate-800 select-none' : ''
                  } ${col.className || ''}`}
                >
                  <span className="inline-flex items-center gap-1">
                    {col.header}
                    {col.sortValue && <ArrowDownUp className="w-3 h-3 opacity-50" />}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="py-12 text-center">
                  <p className="font-semibold text-slate-700">{emptyTitle}</p>
                  <p className="text-xs text-slate-500 mt-1">{emptyDescription}</p>
                </td>
              </tr>
            ) : (
              pageRows.map((row, idx) => (
                <tr key={idx} className="hover:bg-teal-50/30 transition-colors">
                  {columns.map((col) => (
                    <td key={col.key} className={`px-4 py-3.5 text-slate-700 align-middle ${col.className || ''}`}>
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {filtered.length > pageSize && (
        <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filtered.length)} of {filtered.length}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage === 1}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 font-medium text-slate-700">
              Page {safePage} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'md' | 'lg' | 'xl';
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, size = 'lg', children }) => {
  if (!open) return null;
  const maxW = size === 'xl' ? 'max-w-4xl' : size === 'lg' ? 'max-w-2xl' : 'max-w-lg';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs no-print">
      <div className={`w-full ${maxW} bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col`}>
        <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-4 bg-slate-50/70">
          <div>
            <h3 className="text-lg font-bold text-slate-900">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, message, confirmLabel = 'Confirm', tone = 'primary', onConfirm, onCancel }) => {
  if (!open) return null;
  return (
    <Modal open={open} onClose={onCancel} title={title} size="md">
      <p className="text-sm text-slate-600 leading-relaxed">{message}</p>
      <div className="mt-6 flex justify-end gap-2.5">
        <button
          onClick={onCancel}
          className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl"
        >
          Cancel
        </button>
        <button
          onClick={onConfirm}
          className={`px-4 py-2 text-sm font-semibold text-white rounded-xl ${
            tone === 'danger' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-teal-600 hover:bg-teal-700'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useClinic();
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-5 left-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none no-print">
      {toasts.map((t) => {
        const icon =
          t.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : t.type === 'error' ? (
            <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
          ) : t.type === 'warning' ? (
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
          ) : (
            <Info className="w-5 h-5 text-sky-600 shrink-0" />
          );

        return (
          <div
            key={t.id}
            className="pointer-events-auto bg-white border border-slate-200 shadow-lg rounded-xl p-3.5 flex items-start gap-3 animate-in fade-in"
          >
            {icon}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-900">{t.title}</p>
              {t.message && <p className="text-xs text-slate-600 mt-0.5">{t.message}</p>}
            </div>
            <button onClick={() => dismissToast(t.id)} className="text-slate-400 hover:text-slate-600">
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export const PrintableDocumentModal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 no-print">
          <h3 className="font-bold text-slate-900">{title}</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-xl"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </button>
            <button onClick={onClose} className="p-2 rounded-xl text-slate-500 hover:bg-slate-200">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        <div className="p-8 overflow-y-auto bg-white">{children}</div>
      </div>
    </div>
  );
};
