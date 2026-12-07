import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  Appointment,
  ClinicDatabase,
  Consultation,
  EmergencyCase,
  Invoice,
  LabRequest,
  NotificationItem,
  Patient,
  Prescription,
  Role,
  UserAccount
} from '../types/clinic';

export type SafeUser = Omit<UserAccount, 'password'>;

export interface ToastMessage {
  id: string;
  title: string;
  message?: string;
  type: 'success' | 'error' | 'info' | 'warning';
}

interface ClinicContextValue {
  db: ClinicDatabase | null;
  loading: boolean;
  currentUser: SafeUser | null;
  toasts: ToastMessage[];
  addToast: (title: string, message?: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
  login: (identifier: string, password: string, remember?: boolean) => Promise<{ ok: boolean; error?: string; user?: SafeUser }>;
  quickDemoLogin: (role: Role) => Promise<SafeUser | null>;
  logout: () => void;
  updateDb: (
    updater: (prev: ClinicDatabase) => ClinicDatabase,
    audit?: { action: string; module: string; details: string }
  ) => void;
  pushNotification: (item: Omit<NotificationItem, 'id' | 'timestamp' | 'readBy'>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  registerPatient: (data: Omit<Patient, 'uhid' | 'registeredAt' | 'documents'>) => Patient;
  mergeTempPatient: (tempUhid: string, permanentName: string, contactNumber: string, gender: Patient['gender'], age: number) => string;
  bookAppointment: (data: Omit<Appointment, 'id' | 'status'>) => Appointment;
  checkInAppointment: (aptId: string) => string;
  saveConsultation: (data: Omit<Consultation, 'id'>) => Consultation;
  createPrescription: (data: Omit<Prescription, 'id' | 'status'>) => Prescription;
  dispensePrescription: (rxId: string) => { ok: boolean; error?: string };
  createLabRequest: (data: Omit<LabRequest, 'id' | 'requestedAt' | 'sampleStatus' | 'status' | 'billed'>) => LabRequest;
  collectPayment: (invoiceId: string, amount: number, method: 'Cash' | 'Card' | 'UPI' | 'Online', reference?: string) => void;
  registerEmergencyCase: (data: Omit<EmergencyCase, 'id'>) => EmergencyCase;
  resetDemoDatabase: () => Promise<void>;
}

const ClinicContext = createContext<ClinicContextValue | null>(null);

const USER_STORAGE_KEY = 'medicare_plus_user';
const DB_CACHE_KEY = 'medicare_plus_db_cache';

const VALID_ROLES = new Set(['admin', 'receptionist', 'doctor', 'pharmacist', 'lab_tech', 'emergency', 'patient']);

export const ClinicProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<ClinicDatabase | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<SafeUser | null>(() => {
    const raw = localStorage.getItem(USER_STORAGE_KEY) || sessionStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || !VALID_ROLES.has(parsed.role)) {
        localStorage.removeItem(USER_STORAGE_KEY);
        sessionStorage.removeItem(USER_STORAGE_KEY);
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((title: string, message?: string, type: ToastMessage['type'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, title, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const persistDb = useCallback(async (nextDb: ClinicDatabase) => {
    localStorage.setItem(DB_CACHE_KEY, JSON.stringify(nextDb));
    try {
      await fetch('/api/db', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextDb)
      });
    } catch {
      // Cache stays intact if offline
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch('/api/db');
        if (res.ok) {
          const data: ClinicDatabase = await res.json();
          if (active) {
            setDb(data);
            localStorage.setItem(DB_CACHE_KEY, JSON.stringify(data));
          }
          setLoading(false);
          return;
        }
      } catch {
        // Fallback to localStorage cache
      }
      const cached = localStorage.getItem(DB_CACHE_KEY);
      if (cached && active) {
        try {
          setDb(JSON.parse(cached));
        } catch {
          // ignore
        }
      }
      if (active) setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const updateDb = useCallback(
    (
      updater: (prev: ClinicDatabase) => ClinicDatabase,
      audit?: { action: string; module: string; details: string }
    ) => {
      setDb((prev) => {
        if (!prev) return prev;
        let next = updater(prev);
        if (audit && currentUser) {
          const entry = {
            id: `AUD-${Date.now().toString().slice(-6)}`,
            timestamp: new Date().toISOString(),
            userId: currentUser.id,
            userName: currentUser.name,
            role: currentUser.role,
            action: audit.action,
            module: audit.module,
            details: audit.details
          };
          next = {
            ...next,
            auditLogs: [entry, ...next.auditLogs].slice(0, 150)
          };
        }
        persistDb(next);
        return next;
      });
    },
    [currentUser, persistDb]
  );

  const login = useCallback(
    async (identifier: string, password: string, remember = true) => {
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier, password })
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || 'Authentication failed.' };
        }
        setCurrentUser(data.user);
        if (remember) {
          localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user));
        } else {
          sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user));
        }
        return { ok: true, user: data.user as SafeUser };
      } catch {
        // Offline / local fallback against loaded db
        if (!db) return { ok: false, error: 'Server unavailable.' };
        const q = identifier.trim().toLowerCase();
        const found = db.users.find(
          (u) => (u.email.toLowerCase() === q || u.username.toLowerCase() === q) && u.password === password
        );
        if (!found) return { ok: false, error: 'Invalid email/username or password.' };
        if (found.status !== 'Active') return { ok: false, error: 'Account is inactive.' };
        const { password: _pwd, ...safeUser } = found;
        setCurrentUser(safeUser);
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(safeUser));
        return { ok: true, user: safeUser };
      }
    },
    [db]
  );

  const quickDemoLogin = useCallback(
    async (role: Role): Promise<SafeUser | null> => {
      if (!db) return null;
      const found = db.users.find((u) => u.role === role && u.status === 'Active');
      if (!found) return null;
      const { password: _pwd, ...safeUser } = found;
      setCurrentUser(safeUser);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(safeUser));
      addToast(`Signed in as ${safeUser.name}`, `Role: ${role.replace('_', ' ').toUpperCase()}`, 'info');
      return safeUser;
    },
    [db, addToast]
  );

  const logout = useCallback(() => {
    setCurrentUser(null);
    localStorage.removeItem(USER_STORAGE_KEY);
    sessionStorage.removeItem(USER_STORAGE_KEY);
  }, []);

  const pushNotification = useCallback(
    (item: Omit<NotificationItem, 'id' | 'timestamp' | 'readBy'>) => {
      updateDb((prev) => ({
        ...prev,
        notifications: [
          {
            ...item,
            id: `NTF-${Date.now().toString().slice(-5)}`,
            timestamp: 'Just now',
            readBy: []
          },
          ...prev.notifications
        ].slice(0, 60)
      }));
    },
    [updateDb]
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      if (!currentUser) return;
      updateDb((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === id && !n.readBy.includes(currentUser.id)
            ? { ...n, readBy: [...n.readBy, currentUser.id] }
            : n
        )
      }));
    },
    [currentUser, updateDb]
  );

  const markAllNotificationsRead = useCallback(() => {
    if (!currentUser) return;
    updateDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.readBy.includes(currentUser.id) ? n : { ...n, readBy: [...n.readBy, currentUser.id] }
      )
    }));
  }, [currentUser, updateDb]);

  const registerPatient = useCallback(
    (data: Omit<Patient, 'uhid' | 'registeredAt' | 'documents'>): Patient => {
      const seq = (db?.patients.length || 0) + 10;
      const uhid = data.isTemporary
        ? `TMP-2026-${String(seq).padStart(3, '0')}`
        : `UHID-2026-${String(seq).padStart(4, '0')}`;
      const newPatient: Patient = {
        ...data,
        uhid,
        registeredAt: new Date().toISOString().split('T')[0],
        documents: []
      };
      updateDb(
        (prev) => ({
          ...prev,
          patients: [newPatient, ...prev.patients],
          notifications: [
            {
              id: `NTF-${Date.now().toString().slice(-5)}`,
              title: 'New Patient Registered',
              message: `${newPatient.fullName} registered with ${newPatient.uhid}.`,
              type: 'success',
              targetRoles: ['receptionist', 'admin', 'doctor'],
              linkPath: '/reception/patients',
              timestamp: 'Just now',
              readBy: []
            },
            ...prev.notifications
          ]
        }),
        { action: 'PATIENT_REGISTERED', module: 'Patient Registry', details: `Registered ${newPatient.fullName} (${uhid})` }
      );
      return newPatient;
    },
    [db, updateDb]
  );

  const mergeTempPatient = useCallback(
    (tempUhid: string, permanentName: string, contactNumber: string, gender: Patient['gender'], age: number): string => {
      const seq = (db?.patients.length || 0) + 12;
      const permUhid = `UHID-2026-${String(seq).padStart(4, '0')}`;
      updateDb(
        (prev) => ({
          ...prev,
          patients: prev.patients.map((p) =>
            p.uhid === tempUhid
              ? {
                  ...p,
                  uhid: permUhid,
                  isTemporary: false,
                  mergedIntoUhid: permUhid,
                  fullName: permanentName,
                  contactNumber,
                  gender,
                  age
                }
              : p
          ),
          emergencyCases: prev.emergencyCases.map((e) =>
            e.uhid === tempUhid ? { ...e, uhid: permUhid, isTemporaryUhid: false, patientName: permanentName } : e
          ),
          labRequests: prev.labRequests.map((l) =>
            l.uhid === tempUhid ? { ...l, uhid: permUhid, patientName: permanentName } : l
          ),
          invoices: prev.invoices.map((inv) =>
            inv.uhid === tempUhid ? { ...inv, uhid: permUhid, patientName: permanentName } : inv
          )
        }),
        {
          action: 'TEMP_UHID_MERGED',
          module: 'Emergency / Identity',
          details: `Verified and merged temporary ${tempUhid} into permanent ${permUhid} (${permanentName})`
        }
      );
      return permUhid;
    },
    [db, updateDb]
  );

  const bookAppointment = useCallback(
    (data: Omit<Appointment, 'id' | 'status'>): Appointment => {
      const id = `APT-${1000 + (db?.appointments.length || 0) + 1}`;
      const newApt: Appointment = {
        ...data,
        id,
        status: data.type === 'Walk-In' ? 'Confirmed' : 'Scheduled'
      };
      updateDb(
        (prev) => ({
          ...prev,
          appointments: [newApt, ...prev.appointments],
          notifications: [
            {
              id: `NTF-${Date.now().toString().slice(-5)}`,
              title: 'Appointment Booked',
              message: `${newApt.patientName} scheduled with ${newApt.doctorName} on ${newApt.date} (${newApt.timeSlot}).`,
              type: 'info',
              targetRoles: ['receptionist', 'doctor', 'patient'],
              targetUhid: newApt.uhid,
              linkPath: '/reception/appointments',
              timestamp: 'Just now',
              readBy: []
            },
            ...prev.notifications
          ]
        }),
        { action: 'APPOINTMENT_BOOKED', module: 'Appointments', details: `Booked ${id} for ${newApt.patientName} with ${newApt.doctorName}` }
      );
      return newApt;
    },
    [db, updateDb]
  );

  const checkInAppointment = useCallback(
    (aptId: string): string => {
      const prefix = db?.settings.autoTokenPrefix || 'T-';
      const tokenNum = `${prefix}${104 + (db?.appointments.filter((a) => a.tokenNumber).length || 0)}`;
      const apt = db?.appointments.find((a) => a.id === aptId);
      updateDb(
        (prev) => ({
          ...prev,
          appointments: prev.appointments.map((a) =>
            a.id === aptId ? { ...a, status: 'Checked-In', tokenNumber: a.tokenNumber || tokenNum } : a
          ),
          notifications: apt
            ? [
                {
                  id: `NTF-${Date.now().toString().slice(-5)}`,
                  title: `OPD Token Issued: ${apt.tokenNumber || tokenNum}`,
                  message: `${apt.patientName} checked in for ${apt.doctorName}.`,
                  type: 'info',
                  targetRoles: ['doctor', 'receptionist', 'patient'],
                  targetUhid: apt.uhid,
                  linkPath: '/doctor/queue',
                  timestamp: 'Just now',
                  readBy: []
                },
                ...prev.notifications
              ]
            : prev.notifications
        }),
        { action: 'OPD_CHECKIN', module: 'OPD Queue', details: `Checked in ${aptId} with token ${tokenNum}` }
      );
      return tokenNum;
    },
    [db, updateDb]
  );

  const saveConsultation = useCallback(
    (data: Omit<Consultation, 'id'>): Consultation => {
      const id = `CON-${2000 + (db?.consultations.length || 0) + 1}`;
      const newCon: Consultation = { ...data, id };
      updateDb(
        (prev) => {
          const doc = prev.doctors.find((d) => d.id === data.doctorId);
          const fee = doc?.consultationFee || prev.settings.defaultConsultationFee;
          const taxRate = prev.settings.taxRatePercent / 100;
          const tax = Number((fee * taxRate).toFixed(2));
          const invId = `INV-2026-${String(prev.invoices.length + 1).padStart(3, '0')}`;
          const shouldBill = data.status === 'Completed' && data.appointmentId;
          const newInvoice: Invoice | null = shouldBill
            ? {
                id: invId,
                uhid: data.uhid,
                patientName: data.patientName,
                date: new Date().toISOString().split('T')[0],
                items: [
                  {
                    description: `${data.department} Consultation (${data.doctorName})`,
                    category: 'Consultation',
                    quantity: 1,
                    unitPrice: fee,
                    total: fee
                  }
                ],
                subtotal: fee,
                discount: 0,
                tax,
                totalAmount: Number((fee + tax).toFixed(2)),
                paidAmount: 0,
                balance: Number((fee + tax).toFixed(2)),
                status: 'Pending',
                payments: [],
                branchId: 'BR-01'
              }
            : null;

          return {
            ...prev,
            consultations: [newCon, ...prev.consultations],
            appointments: data.appointmentId
              ? prev.appointments.map((a) =>
                  a.id === data.appointmentId
                    ? { ...a, status: data.status === 'Completed' ? 'Completed' : 'In-Consultation' }
                    : a
                )
              : prev.appointments,
            invoices: newInvoice ? [newInvoice, ...prev.invoices] : prev.invoices,
            notifications: [
              {
                id: `NTF-${Date.now().toString().slice(-5)}`,
                title: 'Consultation & EMR Updated',
                message: `EMR ${id} recorded by ${data.doctorName} for ${data.patientName}.`,
                type: 'success',
                targetRoles: ['patient', 'receptionist'],
                targetUhid: data.uhid,
                linkPath: '/patient/records',
                timestamp: 'Just now',
                readBy: []
              },
              ...prev.notifications
            ]
          };
        },
        { action: 'EMR_SAVED', module: 'EMR / Consultation', details: `Saved ${id} (${data.diagnosis}) for ${data.uhid}` }
      );
      return newCon;
    },
    [db, updateDb]
  );

  const createPrescription = useCallback(
    (data: Omit<Prescription, 'id' | 'status'>): Prescription => {
      const id = `RX-${3000 + (db?.prescriptions.length || 0) + 1}`;
      const newRx: Prescription = { ...data, id, status: 'Pending' };
      updateDb(
        (prev) => ({
          ...prev,
          prescriptions: [newRx, ...prev.prescriptions],
          notifications: [
            {
              id: `NTF-${Date.now().toString().slice(-5)}`,
              title: `New Prescription ${id}`,
              message: `${data.doctorName} prescribed ${data.items.length} medicine(s) for ${data.patientName}.`,
              type: 'info',
              targetRoles: ['pharmacist', 'patient'],
              targetUhid: data.uhid,
              linkPath: '/pharmacy/prescriptions',
              timestamp: 'Just now',
              readBy: []
            },
            ...prev.notifications
          ]
        }),
        { action: 'PRESCRIPTION_CREATED', module: 'Prescriptions', details: `Created ${id} for ${data.uhid}` }
      );
      return newRx;
    },
    [db, updateDb]
  );

  const dispensePrescription = useCallback(
    (rxId: string): { ok: boolean; error?: string } => {
      if (!db) return { ok: false, error: 'Database unavailable' };
      const rx = db.prescriptions.find((r) => r.id === rxId);
      if (!rx) return { ok: false, error: 'Prescription not found' };
      if (rx.status === 'Dispensed') return { ok: false, error: 'Prescription already dispensed' };

      for (const item of rx.items) {
        const med = db.medicines.find((m) => m.id === item.medicineId);
        if (!med || med.stockQty < item.quantity) {
          return {
            ok: false,
            error: `Insufficient stock for ${item.medicineName} (Available: ${med?.stockQty ?? 0}, Required: ${item.quantity})`
          };
        }
      }

      const today = new Date().toISOString().split('T')[0];
      updateDb(
        (prev) => {
          const billItems = rx.items.map((item) => {
            const med = prev.medicines.find((m) => m.id === item.medicineId)!;
            return {
              description: `${med.brandName} (${med.strength}) x${item.quantity}`,
              category: 'Pharmacy' as const,
              quantity: item.quantity,
              unitPrice: med.unitPrice,
              total: Number((med.unitPrice * item.quantity).toFixed(2))
            };
          });
          const subtotal = Number(billItems.reduce((s, i) => s + i.total, 0).toFixed(2));
          const tax = Number((subtotal * (prev.settings.taxRatePercent / 100)).toFixed(2));
          const totalAmount = Number((subtotal + tax).toFixed(2));
          const invId = `INV-2026-${String(prev.invoices.length + 1).padStart(3, '0')}`;

          const nextMedicines = prev.medicines.map((m) => {
            const matched = rx.items.find((i) => i.medicineId === m.id);
            return matched ? { ...m, stockQty: Math.max(0, m.stockQty - matched.quantity) } : m;
          });

          const newLogs = rx.items.map((item, idx) => {
            const med = prev.medicines.find((m) => m.id === item.medicineId)!;
            return {
              id: `SLG-${Date.now().toString().slice(-4)}-${idx}`,
              medicineId: med.id,
              medicineName: med.brandName,
              type: 'Dispensed' as const,
              quantity: -item.quantity,
              batchNumber: med.batchNumber,
              date: today,
              byUser: currentUser?.name || 'Pharmacist',
              notes: `Dispensed for ${rx.id} (${rx.patientName})`
            };
          });

          const lowStockAlerts = nextMedicines
            .filter((m) => m.stockQty <= m.reorderLevel && rx.items.some((i) => i.medicineId === m.id))
            .map((m) => ({
              id: `NTF-LS-${m.id}-${Date.now().toString().slice(-4)}`,
              title: `Low Stock Alert: ${m.brandName}`,
              message: `Only ${m.stockQty} units remaining after dispensing ${rx.id}.`,
              type: 'warning' as const,
              targetRoles: ['pharmacist', 'admin'] as Role[],
              linkPath: '/pharmacy/stock',
              timestamp: 'Just now',
              readBy: []
            }));

          return {
            ...prev,
            medicines: nextMedicines,
            stockLogs: [...newLogs, ...prev.stockLogs],
            prescriptions: prev.prescriptions.map((p) =>
              p.id === rxId
                ? { ...p, status: 'Dispensed', dispensedAt: today, dispensedBy: currentUser?.name || 'Pharmacist' }
                : p
            ),
            invoices: [
              {
                id: invId,
                uhid: rx.uhid,
                patientName: rx.patientName,
                date: today,
                items: billItems,
                subtotal,
                discount: 0,
                tax,
                totalAmount,
                paidAmount: 0,
                balance: totalAmount,
                status: 'Pending',
                payments: [],
                branchId: 'BR-01'
              },
              ...prev.invoices
            ],
            notifications: [
              ...lowStockAlerts,
              {
                id: `NTF-${Date.now().toString().slice(-5)}`,
                title: `Prescription ${rx.id} Dispensed`,
                message: `Medicines dispensed for ${rx.patientName}. Pharmacy bill ${invId} generated.`,
                type: 'success',
                targetRoles: ['patient', 'receptionist'],
                targetUhid: rx.uhid,
                linkPath: '/patient/prescriptions',
                timestamp: 'Just now',
                readBy: []
              },
              ...prev.notifications
            ]
          };
        },
        { action: 'PHARMACY_DISPENSED', module: 'Pharmacy', details: `Dispensed ${rx.id} and generated pharmacy invoice` }
      );
      return { ok: true };
    },
    [db, currentUser, updateDb]
  );

  const createLabRequest = useCallback(
    (data: Omit<LabRequest, 'id' | 'requestedAt' | 'sampleStatus' | 'status' | 'billed'>): LabRequest => {
      const id = `LAB-${6000 + (db?.labRequests.length || 0) + 1}`;
      const newReq: LabRequest = {
        ...data,
        id,
        requestedAt: new Date().toISOString().split('T')[0],
        sampleStatus: 'Pending',
        status: 'Requested',
        billed: false
      };
      updateDb(
        (prev) => ({
          ...prev,
          labRequests: [newReq, ...prev.labRequests],
          notifications: [
            {
              id: `NTF-${Date.now().toString().slice(-5)}`,
              title: `New Lab Request (${data.priority})`,
              message: `${data.testName} ordered for ${data.patientName} by ${data.doctorName}.`,
              type: data.priority === 'STAT' ? 'critical' : 'info',
              targetRoles: ['lab_tech', 'patient'],
              targetUhid: data.uhid,
              linkPath: '/lab/requests',
              timestamp: 'Just now',
              readBy: []
            },
            ...prev.notifications
          ]
        }),
        { action: 'LAB_REQUESTED', module: 'Laboratory', details: `Ordered ${data.testName} (${id}) for ${data.uhid}` }
      );
      return newReq;
    },
    [db, updateDb]
  );

  const collectPayment = useCallback(
    (invoiceId: string, amount: number, method: 'Cash' | 'Card' | 'UPI' | 'Online', reference?: string) => {
      const today = new Date().toISOString().split('T')[0];
      updateDb(
        (prev) => {
          const target = prev.invoices.find((i) => i.id === invoiceId);
          return {
            ...prev,
            invoices: prev.invoices.map((inv) => {
              if (inv.id !== invoiceId) return inv;
              const nextPaid = Number((inv.paidAmount + amount).toFixed(2));
              const nextBal = Math.max(0, Number((inv.totalAmount - nextPaid).toFixed(2)));
              const nextStatus = nextBal <= 0.01 ? 'Paid' : 'Partial';
              return {
                ...inv,
                paidAmount: nextPaid,
                balance: nextBal,
                status: nextStatus,
                payments: [
                  ...inv.payments,
                  {
                    id: `PAY-${Date.now().toString().slice(-5)}`,
                    amount,
                    method,
                    date: today,
                    reference: reference || `${method.toUpperCase()}-${Date.now().toString().slice(-5)}`
                  }
                ]
              };
            }),
            notifications: target
              ? [
                  {
                    id: `NTF-${Date.now().toString().slice(-5)}`,
                    title: `Payment Received (${invoiceId})`,
                    message: `${prev.settings.currencySymbol}${amount.toFixed(2)} paid via ${method} for ${target.patientName}.`,
                    type: 'success',
                    targetRoles: ['receptionist', 'admin', 'patient'],
                    targetUhid: target.uhid,
                    linkPath: '/patient/billing',
                    timestamp: 'Just now',
                    readBy: []
                  },
                  ...prev.notifications
                ]
              : prev.notifications
          };
        },
        { action: 'PAYMENT_COLLECTED', module: 'Billing', details: `Collected ${amount} via ${method} for ${invoiceId}` }
      );
    },
    [updateDb]
  );

  const registerEmergencyCase = useCallback(
    (data: Omit<EmergencyCase, 'id'>): EmergencyCase => {
      const id = `EMG-${7000 + (db?.emergencyCases.length || 0) + 1}`;
      const newCase: EmergencyCase = { ...data, id };
      updateDb(
        (prev) => ({
          ...prev,
          emergencyCases: [newCase, ...prev.emergencyCases],
          wardBeds: data.bedNumber
            ? prev.wardBeds.map((b) =>
                b.bedNumber === data.bedNumber
                  ? {
                      ...b,
                      status: 'Occupied',
                      patientUhid: data.uhid,
                      patientName: data.patientName,
                      admittedAt: new Date().toISOString().split('T')[0]
                    }
                  : b
              )
            : prev.wardBeds,
          notifications: [
            {
              id: `NTF-${Date.now().toString().slice(-5)}`,
              title: `Emergency Triage ${data.triagePriority}: ${id}`,
              message: `${data.patientName} (${data.uhid}) arrived via ${data.arrivalMode}. Symptoms: ${data.symptoms}`,
              type: data.triagePriority === 'RED' || data.triagePriority === 'ORANGE' ? 'critical' : 'warning',
              targetRoles: ['emergency', 'doctor', 'admin', 'receptionist'],
              linkPath: '/emergency',
              timestamp: 'Just now',
              readBy: []
            },
            ...prev.notifications
          ]
        }),
        { action: 'EMERGENCY_REGISTERED', module: 'Emergency', details: `Registered ${id} (${data.triagePriority}) for ${data.patientName}` }
      );
      return newCase;
    },
    [db, updateDb]
  );

  const resetDemoDatabase = useCallback(async () => {
    try {
      const res = await fetch('/api/reset', { method: 'POST' });
      if (res.ok) {
        const fresh = await res.json();
        setDb(fresh);
        localStorage.setItem(DB_CACHE_KEY, JSON.stringify(fresh));
        addToast('Demo Data Reset', 'All clinic records restored to clean demonstration state.', 'info');
      }
    } catch {
      addToast('Reset Failed', 'Could not reach API server.', 'error');
    }
  }, [addToast]);

  return (
    <ClinicContext.Provider
      value={{
        db,
        loading,
        currentUser,
        toasts,
        addToast,
        dismissToast,
        login,
        quickDemoLogin,
        logout,
        updateDb,
        pushNotification,
        markNotificationRead,
        markAllNotificationsRead,
        registerPatient,
        mergeTempPatient,
        bookAppointment,
        checkInAppointment,
        saveConsultation,
        createPrescription,
        dispensePrescription,
        createLabRequest,
        collectPayment,
        registerEmergencyCase,
        resetDemoDatabase
      }}
    >
      {children}
    </ClinicContext.Provider>
  );
};

export function useClinic() {
  const ctx = useContext(ClinicContext);
  if (!ctx) throw new Error('useClinic must be used within ClinicProvider');
  return ctx;
}
