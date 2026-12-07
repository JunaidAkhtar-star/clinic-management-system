import React, { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  CreditCard,
  FileText,
  FlaskConical,
  Pill,
  Search,
  Siren,
  Stethoscope,
  User,
  X
} from 'lucide-react';
import { useClinic } from '../../context/ClinicContext';

interface SearchResult {
  id: string;
  category: string;
  title: string;
  subtitle: string;
  path: string;
  icon: React.ReactNode;
}

export const GlobalSearchModal: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const { db, currentUser } = useClinic();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (open) onClose();
      } else if (e.key === 'Escape' && open) {
        onClose();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  const results = useMemo<SearchResult[]>(() => {
    if (!db || !currentUser) return [];
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const role = currentUser.role;
    const out: SearchResult[] = [];

    // Patients (restricted for patient role to self)
    if (['admin', 'receptionist', 'doctor', 'emergency', 'pharmacist', 'lab_tech'].includes(role)) {
      db.patients
        .filter((p) => p.fullName.toLowerCase().includes(q) || p.uhid.toLowerCase().includes(q))
        .slice(0, 4)
        .forEach((p) => {
          const path =
            role === 'doctor'
              ? '/doctor/patients'
              : role === 'receptionist'
              ? '/reception/patients'
              : role === 'emergency'
              ? '/emergency/register'
              : '/admin';
          out.push({
            id: p.uhid,
            category: 'Patient',
            title: `${p.fullName} (${p.uhid})`,
            subtitle: `${p.age}y ${p.gender} · Blood ${p.bloodGroup} · ${p.contactNumber}`,
            path,
            icon: <User className="w-4 h-4 text-teal-600" />
          });
        });
    }

    // Doctors
    db.doctors
      .filter((d) => d.name.toLowerCase().includes(q) || d.id.toLowerCase().includes(q) || d.department.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((d) => {
        const path =
          role === 'admin'
            ? '/admin/doctors'
            : role === 'patient'
            ? '/patient/book'
            : role === 'receptionist'
            ? '/reception/appointments'
            : role === 'doctor'
            ? '/doctor/schedule'
            : '/admin';
        out.push({
          id: d.id,
          category: 'Doctor',
          title: `${d.name} (${d.id})`,
          subtitle: `${d.department} · ${d.specialization} · ${d.availability}`,
          path,
          icon: <Stethoscope className="w-4 h-4 text-sky-600" />
        });
      });

    // Appointments
    if (['admin', 'receptionist', 'doctor', 'patient'].includes(role)) {
      db.appointments
        .filter((a) => {
          if (role === 'patient' && a.uhid !== currentUser.linkedId) return false;
          return (
            a.id.toLowerCase().includes(q) ||
            a.patientName.toLowerCase().includes(q) ||
            a.uhid.toLowerCase().includes(q)
          );
        })
        .slice(0, 3)
        .forEach((a) => {
          out.push({
            id: a.id,
            category: 'Appointment',
            title: `${a.id} · ${a.patientName}`,
            subtitle: `${a.doctorName} · ${a.date} ${a.timeSlot} · ${a.status}`,
            path: role === 'doctor' ? '/doctor/queue' : role === 'patient' ? '/patient/book' : '/reception/appointments',
            icon: <Calendar className="w-4 h-4 text-indigo-600" />
          });
        });
    }

    // Prescriptions
    if (['doctor', 'pharmacist', 'patient', 'admin'].includes(role)) {
      db.prescriptions
        .filter((r) => {
          if (role === 'patient' && r.uhid !== currentUser.linkedId) return false;
          return r.id.toLowerCase().includes(q) || r.patientName.toLowerCase().includes(q);
        })
        .slice(0, 3)
        .forEach((r) => {
          out.push({
            id: r.id,
            category: 'Prescription',
            title: `${r.id} · ${r.patientName}`,
            subtitle: `${r.doctorName} · ${r.items.length} meds · ${r.status}`,
            path: role === 'pharmacist' ? '/pharmacy/prescriptions' : role === 'patient' ? '/patient/prescriptions' : '/doctor/prescriptions',
            icon: <FileText className="w-4 h-4 text-emerald-600" />
          });
        });
    }

    // Lab Requests
    if (['lab_tech', 'doctor', 'patient', 'admin'].includes(role)) {
      db.labRequests
        .filter((l) => {
          if (role === 'patient' && l.uhid !== currentUser.linkedId) return false;
          return l.id.toLowerCase().includes(q) || l.testName.toLowerCase().includes(q) || l.patientName.toLowerCase().includes(q);
        })
        .slice(0, 3)
        .forEach((l) => {
          out.push({
            id: l.id,
            category: 'Laboratory',
            title: `${l.id} · ${l.testName}`,
            subtitle: `${l.patientName} · ${l.status} (${l.priority})`,
            path: role === 'lab_tech' ? '/lab/requests' : role === 'patient' ? '/patient/labs' : '/doctor/labs',
            icon: <FlaskConical className="w-4 h-4 text-purple-600" />
          });
        });
    }

    // Invoices
    if (['receptionist', 'admin', 'patient', 'emergency', 'lab_tech'].includes(role)) {
      db.invoices
        .filter((inv) => {
          if (role === 'patient' && inv.uhid !== currentUser.linkedId) return false;
          return inv.id.toLowerCase().includes(q) || inv.patientName.toLowerCase().includes(q);
        })
        .slice(0, 3)
        .forEach((inv) => {
          out.push({
            id: inv.id,
            category: 'Invoice',
            title: `${inv.id} · ${inv.patientName}`,
            subtitle: `${db.settings.currencySymbol}${inv.totalAmount.toFixed(2)} · Status: ${inv.status}`,
            path: role === 'patient' ? '/patient/billing' : role === 'lab_tech' ? '/lab/billing' : '/reception/billing',
            icon: <CreditCard className="w-4 h-4 text-amber-600" />
          });
        });
    }

    // Medicines
    if (['pharmacist', 'doctor', 'admin'].includes(role)) {
      db.medicines
        .filter((m) => m.brandName.toLowerCase().includes(q) || m.genericName.toLowerCase().includes(q))
        .slice(0, 3)
        .forEach((m) => {
          out.push({
            id: m.id,
            category: 'Medicine',
            title: `${m.brandName} (${m.strength})`,
            subtitle: `${m.genericName} · Stock: ${m.stockQty} · ${m.rackLocation}`,
            path: role === 'pharmacist' ? '/pharmacy/medicines' : '/doctor/prescriptions',
            icon: <Pill className="w-4 h-4 text-teal-600" />
          });
        });
    }

    // Emergency Cases
    if (['emergency', 'doctor', 'receptionist', 'admin'].includes(role)) {
      db.emergencyCases
        .filter((e) => e.id.toLowerCase().includes(q) || e.patientName.toLowerCase().includes(q) || e.uhid.toLowerCase().includes(q))
        .slice(0, 3)
        .forEach((e) => {
          out.push({
            id: e.id,
            category: 'Emergency',
            title: `${e.id} · ${e.patientName}`,
            subtitle: `Triage: ${e.triagePriority} · ${e.status} · Bed: ${e.bedNumber || 'Pending'}`,
            path: '/emergency',
            icon: <Siren className="w-4 h-4 text-rose-600" />
          });
        });
    }

    return out;
  }, [db, currentUser, query]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-slate-900/50 backdrop-blur-xs no-print">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100">
          <Search className="w-5 h-5 text-teal-600 shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search UHID, Patient, Doctor ID, APT-, RX-, LAB-, INV-, EMG-, or Medicine..."
            className="flex-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2">
          {!query.trim() ? (
            <div className="py-10 text-center text-xs text-slate-500">
              Type a Patient Name, <span className="font-mono-id font-semibold">UHID-2026-0001</span>,{' '}
              <span className="font-mono-id font-semibold">DOC-1001</span>,{' '}
              <span className="font-mono-id font-semibold">INV-</span>,{' '}
              <span className="font-mono-id font-semibold">EMG-</span>, or Medicine name. Results respect your role permissions.
            </div>
          ) : results.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No permitted records matched "{query}".
            </div>
          ) : (
            <div className="space-y-1">
              {results.map((r) => (
                <button
                  key={`${r.category}-${r.id}`}
                  onClick={() => {
                    navigate(r.path);
                    onClose();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-teal-50/70 text-left transition-colors"
                >
                  <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                    {r.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900 truncate">{r.title}</span>
                      <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                        {r.category}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 truncate">{r.subtitle}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
