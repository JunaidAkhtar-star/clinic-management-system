import React, { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  BellRing,
  CalendarCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  ListOrdered,
  Plus,
  Printer,
  Siren,
  UserPlus,
  Users
} from 'lucide-react';
import { useClinic } from '../../context/ClinicContext';
import {
  DataTable,
  HeroBanner,
  Modal,
  PrintableDocumentModal,
  StatCard,
  StatusBadge
} from '../../components/ui/CommonUI';
import { Invoice, Patient } from '../../types/clinic';

export const ReceptionDashboard: React.FC = () => {
  const {
    db,
    updateDb,
    addToast,
    registerPatient,
    bookAppointment,
    checkInAppointment,
    collectPayment,
    registerEmergencyCase,
    pushNotification
  } = useClinic();
  const location = useLocation();
  const navigate = useNavigate();
  const subPath = location.pathname.replace('/reception', '') || '/';

  // Patient Form State
  const [patientModal, setPatientModal] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [profilePatient, setProfilePatient] = useState<Patient | null>(null);
  const [pForm, setPForm] = useState({
    fullName: '',
    dob: '1992-01-01',
    age: 34,
    gender: 'Male' as Patient['gender'],
    contactNumber: '',
    email: '',
    address: '',
    bloodGroup: 'O+',
    emergencyContact: '',
    emergencyPhone: '',
    allergiesText: '',
    conditionsText: ''
  });

  // Appointment Form State
  const [aptModal, setAptModal] = useState(false);
  const [aptForm, setAptForm] = useState({
    uhid: '',
    doctorId: '',
    date: new Date().toISOString().split('T')[0],
    timeSlot: '11:30 AM',
    type: 'Scheduled' as 'Scheduled' | 'Walk-In' | 'Follow-Up',
    priority: 'Normal' as 'Normal' | 'Priority',
    notes: ''
  });

  // OPD Queue filter
  const [doctorFilter, setDoctorFilter] = useState('ALL');

  // Billing State
  const [billModal, setBillModal] = useState(false);
  const [billUhid, setBillUhid] = useState('');
  const [billDesc, setBillDesc] = useState('OPD Consultation & Registration');
  const [billCat, setBillCat] = useState<'Consultation' | 'Service' | 'Laboratory'>('Consultation');
  const [billAmount, setBillAmount] = useState(90);
  const [billDiscount, setBillDiscount] = useState(0);

  const [payModalInv, setPayModalInv] = useState<Invoice | null>(null);
  const [payAmt, setPayAmt] = useState(0);
  const [payMethod, setPayMethod] = useState<'Cash' | 'Card' | 'UPI' | 'Online'>('UPI');
  const [printInv, setPrintInv] = useState<Invoice | null>(null);

  // Emergency Quick Action State
  const [emgForm, setEmgForm] = useState({
    patientName: '',
    gender: 'Male' as Patient['gender'],
    age: 35,
    arrivalMode: 'Walk-In' as 'Ambulance' | 'Walk-In' | 'Police' | 'Referral',
    emergencyContact: '',
    symptoms: '',
    triagePriority: 'ORANGE' as 'RED' | 'ORANGE' | 'YELLOW' | 'GREEN'
  });

  if (!db) return null;
  const currency = db.settings.currencySymbol;
  const today = new Date().toISOString().split('T')[0];

  const todaysApts = db.appointments.filter((a) => a.date === today);
  const waitingApts = db.appointments.filter((a) => a.status === 'Checked-In');
  const completedApts = db.appointments.filter((a) => a.status === 'Completed');
  const walkIns = db.appointments.filter((a) => a.type === 'Walk-In');
  const pendingBills = db.invoices.filter((i) => i.status !== 'Paid');

  const handleDobChange = (dob: string) => {
    const birth = new Date(dob);
    const calcAge = Number.isNaN(birth.getTime()) ? 0 : Math.max(0, new Date().getFullYear() - birth.getFullYear());
    setPForm((f) => ({ ...f, dob, age: calcAge }));
  };

  const handleSavePatient = (e: React.FormEvent) => {
    e.preventDefault();
    const allergies = pForm.allergiesText.split(',').map((s) => s.trim()).filter(Boolean);
    const chronicConditions = pForm.conditionsText.split(',').map((s) => s.trim()).filter(Boolean);

    if (editingPatient) {
      updateDb(
        (prev) => ({
          ...prev,
          patients: prev.patients.map((p) =>
            p.uhid === editingPatient.uhid
              ? {
                  ...p,
                  fullName: pForm.fullName,
                  dob: pForm.dob,
                  age: pForm.age,
                  gender: pForm.gender,
                  contactNumber: pForm.contactNumber,
                  email: pForm.email,
                  address: pForm.address,
                  bloodGroup: pForm.bloodGroup,
                  emergencyContact: pForm.emergencyContact,
                  emergencyPhone: pForm.emergencyPhone,
                  allergies,
                  chronicConditions
                }
              : p
          )
        }),
        { action: 'PATIENT_UPDATED', module: 'Patient Registration', details: `Updated ${pForm.fullName} (${editingPatient.uhid})` }
      );
      addToast('Patient Updated', `${pForm.fullName} profile saved.`, 'success');
    } else {
      const created = registerPatient({
        fullName: pForm.fullName,
        dob: pForm.dob,
        age: pForm.age,
        gender: pForm.gender,
        contactNumber: pForm.contactNumber,
        email: pForm.email,
        address: pForm.address,
        bloodGroup: pForm.bloodGroup,
        emergencyContact: pForm.emergencyContact,
        emergencyPhone: pForm.emergencyPhone,
        allergies,
        chronicConditions,
        branchId: 'BR-01'
      });
      addToast('Patient Registered', `Generated permanent ID: ${created.uhid}`, 'success');
    }
    setPatientModal(false);
    setEditingPatient(null);
  };

  const handleBookApt = (e: React.FormEvent) => {
    e.preventDefault();
    const pat = db.patients.find((p) => p.uhid === aptForm.uhid);
    const doc = db.doctors.find((d) => d.id === aptForm.doctorId);
    if (!pat || !doc) return;
    const created = bookAppointment({
      uhid: pat.uhid,
      patientName: pat.fullName,
      doctorId: doc.id,
      doctorName: doc.name,
      department: doc.department,
      date: aptForm.date,
      timeSlot: aptForm.timeSlot,
      type: aptForm.type,
      priority: aptForm.priority,
      notes: aptForm.notes,
      branchId: doc.branchId
    });
    addToast('Appointment Booked', `${created.id} for ${pat.fullName} with ${doc.name}`, 'success');
    setAptModal(false);
  };

  const handleCreateBill = (e: React.FormEvent) => {
    e.preventDefault();
    const pat = db.patients.find((p) => p.uhid === billUhid);
    if (!pat) return;
    const subtotal = Number(billAmount);
    const discount = Number(billDiscount);
    const taxable = Math.max(0, subtotal - discount);
    const tax = Number((taxable * (db.settings.taxRatePercent / 100)).toFixed(2));
    const totalAmount = Number((taxable + tax).toFixed(2));
    const invId = `INV-2026-${String(db.invoices.length + 1).padStart(3, '0')}`;

    const newInv: Invoice = {
      id: invId,
      uhid: pat.uhid,
      patientName: pat.fullName,
      date: today,
      items: [{ description: billDesc, category: billCat, quantity: 1, unitPrice: subtotal, total: subtotal }],
      subtotal,
      discount,
      tax,
      totalAmount,
      paidAmount: 0,
      balance: totalAmount,
      status: 'Pending',
      payments: [],
      branchId: 'BR-01'
    };
    updateDb(
      (prev) => ({ ...prev, invoices: [newInv, ...prev.invoices] }),
      { action: 'INVOICE_GENERATED', module: 'Billing', details: `Generated ${invId} (${currency}${totalAmount}) for ${pat.uhid}` }
    );
    addToast('Invoice Generated', `${invId} created for ${pat.fullName}.`, 'success');
    setBillModal(false);
  };

  if (subPath === '/patients') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Patient Registration & UHID Registry</h1>
            <p className="text-sm text-slate-500">Register patients with permanent UHIDs, manage medical allergies, documents, and clinical history.</p>
          </div>
          <button
            onClick={() => {
              setEditingPatient(null);
              setPForm({
                fullName: '',
                dob: '1992-01-01',
                age: 34,
                gender: 'Male',
                contactNumber: '',
                email: '',
                address: '',
                bloodGroup: 'O+',
                emergencyContact: '',
                emergencyPhone: '',
                allergiesText: '',
                conditionsText: ''
              });
              setPatientModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-xl"
          >
            <UserPlus className="w-4 h-4" />
            New Patient Registration
          </button>
        </div>

        <DataTable
          data={db.patients}
          searchPlaceholder="Search by UHID, Name, Phone, Blood Group..."
          searchKeys={(p) => `${p.uhid} ${p.fullName} ${p.contactNumber} ${p.bloodGroup}`}
          columns={[
            {
              key: 'uhid',
              header: 'UHID',
              sortValue: (p) => p.uhid,
              render: (p) => (
                <div>
                  <span className="font-mono-id font-bold text-teal-700 text-xs">{p.uhid}</span>
                  {p.isTemporary && <div className="text-[10px] font-semibold text-rose-600">TEMP ER ID</div>}
                </div>
              )
            },
            {
              key: 'name',
              header: 'Patient Details',
              sortValue: (p) => p.fullName,
              render: (p) => (
                <div>
                  <div className="font-semibold text-slate-900">{p.fullName}</div>
                  <div className="text-xs text-slate-500">{p.age}y · {p.gender} · Blood {p.bloodGroup}</div>
                </div>
              )
            },
            { key: 'contact', header: 'Contact', render: (p) => <div className="text-xs"><div>{p.contactNumber}</div><div className="text-slate-500">{p.email}</div></div> },
            {
              key: 'med',
              header: 'Allergies & Conditions',
              render: (p) => (
                <div className="text-xs">
                  <div className="text-rose-700 font-medium">{p.allergies.length ? `Allergies: ${p.allergies.join(', ')}` : 'No known allergies'}</div>
                  <div className="text-slate-500">{p.chronicConditions.join(', ') || 'None'}</div>
                </div>
              )
            },
            {
              key: 'act',
              header: 'Actions',
              render: (p) => (
                <div className="flex items-center gap-2">
                  <button onClick={() => setProfilePatient(p)} className="px-2.5 py-1 text-xs font-semibold text-sky-700 bg-sky-50 rounded-lg">
                    Profile
                  </button>
                  <button
                    onClick={() => {
                      setEditingPatient(p);
                      setPForm({
                        fullName: p.fullName,
                        dob: p.dob,
                        age: p.age,
                        gender: p.gender,
                        contactNumber: p.contactNumber,
                        email: p.email,
                        address: p.address,
                        bloodGroup: p.bloodGroup,
                        emergencyContact: p.emergencyContact,
                        emergencyPhone: p.emergencyPhone,
                        allergiesText: p.allergies.join(', '),
                        conditionsText: p.chronicConditions.join(', ')
                      });
                      setPatientModal(true);
                    }}
                    className="px-2.5 py-1 text-xs font-semibold text-teal-700 bg-teal-50 rounded-lg"
                  >
                    Edit
                  </button>
                </div>
              )
            }
          ]}
        />

        {/* Registration Modal */}
        <Modal open={patientModal} onClose={() => setPatientModal(false)} title={editingPatient ? `Edit Patient (${editingPatient.uhid})` : 'New Patient Registration (Auto UHID)'}>
          <form onSubmit={handleSavePatient} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input required value={pForm.fullName} onChange={(e) => setPForm({ ...pForm, fullName: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Date of Birth *</label>
                <input required type="date" value={pForm.dob} onChange={(e) => handleDobChange(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Age</label>
                  <input type="number" value={pForm.age} onChange={(e) => setPForm({ ...pForm, age: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Gender *</label>
                  <select value={pForm.gender} onChange={(e) => setPForm({ ...pForm, gender: e.target.value as Patient['gender'] })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Number *</label>
                <input required value={pForm.contactNumber} onChange={(e) => setPForm({ ...pForm, contactNumber: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <input type="email" value={pForm.email} onChange={(e) => setPForm({ ...pForm, email: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Blood Group</label>
                <select value={pForm.bloodGroup} onChange={(e) => setPForm({ ...pForm, bloodGroup: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
                  {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((bg) => <option key={bg} value={bg}>{bg}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Emergency Contact Name *</label>
                <input required value={pForm.emergencyContact} onChange={(e) => setPForm({ ...pForm, emergencyContact: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Address *</label>
                <input required value={pForm.address} onChange={(e) => setPForm({ ...pForm, address: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Medical Allergies (comma separated)</label>
                <input value={pForm.allergiesText} onChange={(e) => setPForm({ ...pForm, allergiesText: e.target.value })} placeholder="Penicillin, Peanuts" className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Existing Medical Conditions</label>
                <input value={pForm.conditionsText} onChange={(e) => setPForm({ ...pForm, conditionsText: e.target.value })} placeholder="Hypertension, Diabetes" className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPatientModal(false)} className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl">Cancel</button>
              <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-teal-600 rounded-xl">
                {editingPatient ? 'Save Changes' : 'Register & Generate UHID'}
              </button>
            </div>
          </form>
        </Modal>

        {/* Patient Profile Modal */}
        <Modal open={!!profilePatient} onClose={() => setProfilePatient(null)} title={`Patient Profile · ${profilePatient?.fullName || ''}`} subtitle={profilePatient?.uhid}>
          {profilePatient && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div><span className="text-xs text-slate-500 block">UHID</span><span className="font-mono-id font-bold text-teal-700">{profilePatient.uhid}</span></div>
                <div><span className="text-xs text-slate-500 block">Age / Gender</span><span className="font-semibold">{profilePatient.age}y / {profilePatient.gender}</span></div>
                <div><span className="text-xs text-slate-500 block">Blood Group</span><span className="font-semibold text-rose-600">{profilePatient.bloodGroup}</span></div>
                <div><span className="text-xs text-slate-500 block">Phone</span><span>{profilePatient.contactNumber}</span></div>
                <div><span className="text-xs text-slate-500 block">Emergency Contact</span><span>{profilePatient.emergencyContact}</span></div>
                <div><span className="text-xs text-slate-500 block">Registered</span><span>{profilePatient.registeredAt}</span></div>
              </div>
              <div>
                <h4 className="font-bold text-slate-900 mb-1.5 text-xs uppercase">Visit & Appointment History</h4>
                <div className="space-y-2">
                  {db.appointments.filter((a) => a.uhid === profilePatient.uhid).map((a) => (
                    <div key={a.id} className="p-2.5 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                      <div><span className="font-semibold">{a.id}</span> · {a.doctorName} ({a.department}) · {a.date}</div>
                      <StatusBadge status={a.status} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </Modal>
      </div>
    );
  }

  if (subPath === '/appointments') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Appointment Management & Calendar</h1>
            <p className="text-sm text-slate-500">Schedule, confirm, reschedule, cancel appointments, and inspect live doctor availability.</p>
          </div>
          <button
            onClick={() => {
              setAptForm({
                uhid: db.patients[0]?.uhid || '',
                doctorId: db.doctors[0]?.id || '',
                date: today,
                timeSlot: '11:30 AM',
                type: 'Scheduled',
                priority: 'Normal',
                notes: ''
              });
              setAptModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-xl"
          >
            <Plus className="w-4 h-4" />
            Book Appointment
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {db.doctors.slice(0, 3).map((d) => (
            <div key={d.id} className="bg-white rounded-xl border border-slate-200 p-3.5 flex items-center justify-between">
              <div>
                <div className="text-sm font-bold text-slate-900">{d.name}</div>
                <div className="text-xs text-slate-500">{d.department} · {d.scheduleHours}</div>
              </div>
              <StatusBadge status={d.availability} />
            </div>
          ))}
        </div>

        <DataTable
          data={db.appointments}
          searchPlaceholder="Search APT ID, Patient, UHID, Doctor..."
          columns={[
            { key: 'id', header: 'APT ID', render: (a) => <span className="font-mono-id font-bold text-teal-700 text-xs">{a.id}</span> },
            { key: 'pat', header: 'Patient', render: (a) => <div><div className="font-semibold text-slate-900">{a.patientName}</div><div className="text-xs font-mono-id text-slate-500">{a.uhid}</div></div> },
            { key: 'doc', header: 'Doctor', render: (a) => <div><div className="font-medium">{a.doctorName}</div><div className="text-xs text-slate-500">{a.department}</div></div> },
            { key: 'when', header: 'Date & Slot', sortValue: (a) => a.date, render: (a) => <div className="text-xs"><div className="font-semibold">{a.date}</div><div className="text-slate-500">{a.timeSlot} ({a.type})</div></div> },
            { key: 'status', header: 'Status', render: (a) => <StatusBadge status={a.status} /> },
            {
              key: 'act',
              header: 'Actions',
              render: (a) => (
                <div className="flex flex-wrap gap-1.5">
                  {a.status === 'Scheduled' && (
                    <button
                      onClick={() => {
                        updateDb((p) => ({
                          ...p,
                          appointments: p.appointments.map((x) => (x.id === a.id ? { ...x, status: 'Confirmed' } : x))
                        }));
                        addToast('Appointment Confirmed', `${a.id} confirmed.`, 'success');
                      }}
                      className="px-2 py-1 text-xs font-semibold bg-emerald-50 text-emerald-700 rounded-lg"
                    >
                      Confirm
                    </button>
                  )}
                  {(a.status === 'Scheduled' || a.status === 'Confirmed') && (
                    <button
                      onClick={() => {
                        const tok = checkInAppointment(a.id);
                        addToast('Checked In', `Token ${tok} generated for ${a.patientName}.`, 'success');
                      }}
                      className="px-2 py-1 text-xs font-semibold bg-teal-600 text-white rounded-lg"
                    >
                      Check-In + Token
                    </button>
                  )}
                  {a.status !== 'Completed' && a.status !== 'Cancelled' && (
                    <button
                      onClick={() => {
                        updateDb((p) => ({
                          ...p,
                          appointments: p.appointments.map((x) => (x.id === a.id ? { ...x, status: 'Cancelled' } : x))
                        }));
                        addToast('Cancelled', `${a.id} cancelled.`, 'warning');
                      }}
                      className="px-2 py-1 text-xs font-semibold bg-rose-50 text-rose-700 rounded-lg"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              )
            }
          ]}
        />

        <Modal open={aptModal} onClose={() => setAptModal(false)} title="Book New Appointment / Walk-In">
          <form onSubmit={handleBookApt} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Select Patient (UHID) *</label>
                <select value={aptForm.uhid} onChange={(e) => setAptForm({ ...aptForm, uhid: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
                  {db.patients.map((p) => <option key={p.uhid} value={p.uhid}>{p.fullName} ({p.uhid})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Select Doctor *</label>
                <select value={aptForm.doctorId} onChange={(e) => setAptForm({ ...aptForm, doctorId: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
                  {db.doctors.map((d) => <option key={d.id} value={d.id}>{d.name} · {d.department} ({currency}{d.consultationFee})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Date *</label>
                <input required type="date" value={aptForm.date} onChange={(e) => setAptForm({ ...aptForm, date: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Time Slot *</label>
                <select value={aptForm.timeSlot} onChange={(e) => setAptForm({ ...aptForm, timeSlot: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
                  {['09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM', '12:00 PM', '02:30 PM', '04:00 PM', '05:30 PM'].map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Visit Type</label>
                <select value={aptForm.type} onChange={(e) => setAptForm({ ...aptForm, type: e.target.value as 'Scheduled' | 'Walk-In' | 'Follow-Up' })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
                  <option value="Scheduled">Scheduled</option>
                  <option value="Walk-In">Walk-In</option>
                  <option value="Follow-Up">Follow-Up</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
                <select value={aptForm.priority} onChange={(e) => setAptForm({ ...aptForm, priority: e.target.value as 'Normal' | 'Priority' })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
                  <option value="Normal">Normal</option>
                  <option value="Priority">Priority</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Visit Notes</label>
                <input value={aptForm.notes} onChange={(e) => setAptForm({ ...aptForm, notes: e.target.value })} placeholder="Chief complaint or reason for visit" className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setAptModal(false)} className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl">Cancel</button>
              <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 rounded-xl">Confirm Booking</button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  if (subPath === '/queue') {
    const queueList = db.appointments.filter(
      (a) => a.status !== 'Cancelled' && (doctorFilter === 'ALL' || a.doctorId === doctorFilter)
    );
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">OPD Queue & Token Management</h1>
            <p className="text-sm text-slate-500">Issue OPD tokens, track doctor-wise queues, assign priority, and check-out completed patients.</p>
          </div>
          <select
            value={doctorFilter}
            onChange={(e) => setDoctorFilter(e.target.value)}
            className="px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl"
          >
            <option value="ALL">All Doctors</option>
            {db.doctors.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.department})</option>)}
          </select>
        </div>

        <DataTable
          data={queueList}
          searchPlaceholder="Search token, patient, doctor..."
          columns={[
            {
              key: 'tok',
              header: 'Token',
              render: (a) => a.tokenNumber ? <span className="font-mono-id font-bold px-2.5 py-1 rounded-lg bg-teal-50 text-teal-800 border border-teal-200">{a.tokenNumber}</span> : <span className="text-xs text-slate-400">Not Checked-In</span>
            },
            { key: 'pat', header: 'Patient', render: (a) => <div><div className="font-semibold">{a.patientName}</div><div className="text-xs font-mono-id text-slate-500">{a.uhid}</div></div> },
            { key: 'doc', header: 'Assigned Doctor', render: (a) => <div><div>{a.doctorName}</div><div className="text-xs text-slate-500">{a.department}</div></div> },
            { key: 'pri', header: 'Priority', render: (a) => <StatusBadge status={a.priority} /> },
            { key: 'status', header: 'Queue Status', render: (a) => <StatusBadge status={a.status} /> },
            {
              key: 'act',
              header: 'Queue Controls',
              render: (a) => (
                <div className="flex flex-wrap gap-1.5">
                  {!a.tokenNumber && (
                    <button
                      onClick={() => {
                        const tok = checkInAppointment(a.id);
                        addToast('Token Generated', `Issued ${tok} to ${a.patientName}`, 'success');
                      }}
                      className="px-2.5 py-1 text-xs font-semibold bg-teal-600 text-white rounded-lg"
                    >
                      Generate Token
                    </button>
                  )}
                  <button
                    onClick={() => {
                      const nextPri = a.priority === 'Normal' ? 'Priority' : 'Normal';
                      updateDb((p) => ({
                        ...p,
                        appointments: p.appointments.map((x) => (x.id === a.id ? { ...x, priority: nextPri } : x))
                      }));
                    }}
                    className="px-2.5 py-1 text-xs font-semibold bg-amber-50 text-amber-800 rounded-lg"
                  >
                    Toggle Priority
                  </button>
                  {a.status === 'In-Consultation' && (
                    <button
                      onClick={() => {
                        updateDb((p) => ({
                          ...p,
                          appointments: p.appointments.map((x) => (x.id === a.id ? { ...x, status: 'Completed' } : x))
                        }));
                        addToast('Checked Out', `${a.patientName} marked Completed.`, 'success');
                      }}
                      className="px-2.5 py-1 text-xs font-semibold bg-emerald-600 text-white rounded-lg"
                    >
                      Check-Out
                    </button>
                  )}
                </div>
              )
            }
          ]}
        />
      </div>
    );
  }

  if (subPath === '/billing') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Billing, Invoices & Payment Collection</h1>
            <p className="text-sm text-slate-500">Generate OPD/service/lab bills, collect Cash/Card/UPI/Online payments, and print invoices.</p>
          </div>
          <button
            onClick={() => {
              setBillUhid(db.patients[0]?.uhid || '');
              setBillModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-xl"
          >
            <Plus className="w-4 h-4" />
            Generate New Bill
          </button>
        </div>

        <DataTable
          data={db.invoices}
          searchPlaceholder="Search Invoice #, Patient, UHID..."
          columns={[
            { key: 'id', header: 'Invoice #', render: (i) => <span className="font-mono-id font-bold text-teal-700 text-xs">{i.id}</span> },
            { key: 'pat', header: 'Patient', render: (i) => <div><div className="font-semibold">{i.patientName}</div><div className="text-xs font-mono-id text-slate-500">{i.uhid}</div></div> },
            { key: 'tot', header: 'Total', sortValue: (i) => i.totalAmount, render: (i) => <span className="font-bold">{currency}{i.totalAmount.toFixed(2)}</span> },
            { key: 'bal', header: 'Balance Due', render: (i) => <span className={i.balance > 0 ? 'font-bold text-rose-600' : 'text-emerald-600'}>{currency}{i.balance.toFixed(2)}</span> },
            { key: 'status', header: 'Status', render: (i) => <StatusBadge status={i.status} /> },
            {
              key: 'act',
              header: 'Actions',
              render: (i) => (
                <div className="flex items-center gap-1.5">
                  {i.balance > 0 && (
                    <button
                      onClick={() => {
                        setPayModalInv(i);
                        setPayAmt(i.balance);
                      }}
                      className="px-2.5 py-1 text-xs font-semibold bg-teal-600 text-white rounded-lg"
                    >
                      Collect Payment
                    </button>
                  )}
                  <button
                    onClick={() => setPrintInv(i)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-slate-100 text-slate-700 rounded-lg"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Invoice
                  </button>
                </div>
              )
            }
          ]}
        />

        <Modal open={billModal} onClose={() => setBillModal(false)} title="Generate Patient Invoice">
          <form onSubmit={handleCreateBill} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Patient *</label>
              <select value={billUhid} onChange={(e) => setBillUhid(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
                {db.patients.map((p) => <option key={p.uhid} value={p.uhid}>{p.fullName} ({p.uhid})</option>)}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Charge Category</label>
                <select value={billCat} onChange={(e) => setBillCat(e.target.value as 'Consultation' | 'Service' | 'Laboratory')} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
                  <option value="Consultation">Consultation</option>
                  <option value="Service">Service / Procedure</option>
                  <option value="Laboratory">Laboratory</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Amount ({currency}) *</label>
                <input required type="number" min={1} value={billAmount} onChange={(e) => setBillAmount(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description *</label>
                <input required value={billDesc} onChange={(e) => setBillDesc(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Discount ({currency})</label>
                <input type="number" min={0} value={billDiscount} onChange={(e) => setBillDiscount(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setBillModal(false)} className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl">Cancel</button>
              <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 rounded-xl">Create Invoice</button>
            </div>
          </form>
        </Modal>

        <Modal open={!!payModalInv} onClose={() => setPayModalInv(null)} title={`Collect Payment · ${payModalInv?.id || ''}`} size="md">
          {payModalInv && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                collectPayment(payModalInv.id, Number(payAmt), payMethod);
                addToast('Payment Recorded', `${currency}${Number(payAmt).toFixed(2)} collected via ${payMethod}.`, 'success');
                setPayModalInv(null);
              }}
              className="space-y-4"
            >
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex justify-between">
                <span>Balance Due:</span>
                <span className="font-bold text-rose-600">{currency}{payModalInv.balance.toFixed(2)}</span>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Amount to Collect ({currency})</label>
                <input required type="number" step="0.01" max={payModalInv.balance} min={1} value={payAmt} onChange={(e) => setPayAmt(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Method</label>
                <select value={payMethod} onChange={(e) => setPayMethod(e.target.value as 'Cash' | 'Card' | 'UPI' | 'Online')} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                  <option value="Cash">Cash</option>
                  <option value="Online">Online Portal</option>
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setPayModalInv(null)} className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl">Cancel</button>
                <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 rounded-xl">Confirm Payment</button>
              </div>
            </form>
          )}
        </Modal>

        <PrintableDocumentModal open={!!printInv} onClose={() => setPrintInv(null)} title={`Invoice ${printInv?.id || ''}`}>
          {printInv && (
            <div className="space-y-6 text-sm">
              <div className="flex justify-between items-start border-b border-slate-200 pb-4">
                <div>
                  <h2 className="text-xl font-bold text-teal-700">{db.settings.clinicName}</h2>
                  <p className="text-xs text-slate-500">{db.settings.address}</p>
                  <p className="text-xs text-slate-500">{db.settings.phone}</p>
                </div>
                <div className="text-right">
                  <div className="font-mono-id font-bold text-lg">{printInv.id}</div>
                  <div className="text-xs text-slate-500">Date: {printInv.date}</div>
                  <StatusBadge status={printInv.status} />
                </div>
              </div>
              <div className="text-xs">
                <span className="text-slate-500">Billed To:</span>{' '}
                <span className="font-bold text-slate-900">{printInv.patientName}</span> ({printInv.uhid})
              </div>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2">Description</th>
                    <th className="py-2">Category</th>
                    <th className="py-2 text-right">Qty</th>
                    <th className="py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {printInv.items.map((it, i) => (
                    <tr key={i}>
                      <td className="py-2 font-medium">{it.description}</td>
                      <td className="py-2">{it.category}</td>
                      <td className="py-2 text-right">{it.quantity}</td>
                      <td className="py-2 text-right font-semibold">{currency}{it.total.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="border-t border-slate-200 pt-3 space-y-1 text-right text-xs">
                <div>Subtotal: {currency}{printInv.subtotal.toFixed(2)}</div>
                <div>Discount: -{currency}{printInv.discount.toFixed(2)}</div>
                <div>Tax ({db.settings.taxRatePercent}%): {currency}{printInv.tax.toFixed(2)}</div>
                <div className="text-base font-bold text-slate-900">Total: {currency}{printInv.totalAmount.toFixed(2)}</div>
                <div className="text-emerald-700 font-semibold">Paid: {currency}{printInv.paidAmount.toFixed(2)} · Balance: {currency}{printInv.balance.toFixed(2)}</div>
              </div>
            </div>
          )}
        </PrintableDocumentModal>
      </div>
    );
  }

  if (subPath === '/notifications') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Patient & Clinic Notifications</h1>
          <p className="text-sm text-slate-500">Dispatch appointment confirmations, reminders, payment reminders, and doctor updates.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              title: 'Send Appointment Reminders',
              desc: 'Notify all patients scheduled for today and tomorrow.',
              onClick: () => {
                pushNotification({
                  title: 'Appointment Reminder Sent',
                  message: 'Front desk dispatched reminders for upcoming OPD appointments.',
                  type: 'info',
                  targetRoles: ['patient', 'receptionist', 'doctor']
                });
                addToast('Reminders Dispatched', 'Patient appointment reminders sent.', 'success');
              }
            },
            {
              title: 'Send Payment Reminders',
              desc: `Notify ${pendingBills.length} patients with pending invoices.`,
              onClick: () => {
                pushNotification({
                  title: 'Payment Reminder',
                  message: 'Please settle pending clinic/OPD invoices at Reception or via Patient Portal.',
                  type: 'warning',
                  targetRoles: ['patient', 'receptionist']
                });
                addToast('Payment Reminders Sent', 'Patients notified of pending dues.', 'info');
              }
            },
            {
              title: 'Broadcast Doctor Availability',
              desc: 'Publish live OPD consultation schedule updates.',
              onClick: () => {
                pushNotification({
                  title: 'Doctor Availability Update',
                  message: 'Cardiology & General Medicine OPD counters are operating on schedule.',
                  type: 'info',
                  targetRoles: ['patient', 'receptionist']
                });
                addToast('Availability Broadcasted', 'Updated clinic notice board.', 'success');
              }
            }
          ].map((c) => (
            <div key={c.title} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4">
              <div>
                <BellRing className="w-6 h-6 text-teal-600 mb-2" />
                <h3 className="font-bold text-slate-900 text-sm">{c.title}</h3>
                <p className="text-xs text-slate-500 mt-1">{c.desc}</p>
              </div>
              <button onClick={c.onClick} className="w-full py-2 text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white rounded-xl">
                Send Now
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (subPath === '/emergency-quick') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Emergency Quick Intake</h1>
            <p className="text-sm text-slate-500">Rapidly register an emergency arrival, generate a Temporary UHID, alert trauma doctors, and redirect to Emergency.</p>
          </div>
          <button onClick={() => navigate('/emergency')} className="px-4 py-2 text-xs font-semibold bg-rose-600 text-white rounded-xl">
            Go to Emergency Dashboard
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const tempPat = registerPatient({
              isTemporary: true,
              fullName: emgForm.patientName || 'Unidentified Emergency Arrival',
              dob: '1988-01-01',
              age: emgForm.age,
              gender: emgForm.gender,
              contactNumber: emgForm.emergencyContact || 'Pending',
              email: '',
              address: `Emergency Arrival (${emgForm.arrivalMode})`,
              bloodGroup: 'Unknown',
              emergencyContact: emgForm.emergencyContact || 'Pending',
              emergencyPhone: emgForm.emergencyContact || 'Pending',
              allergies: [],
              chronicConditions: [],
              branchId: 'BR-01'
            });
            const emgCase = registerEmergencyCase({
              uhid: tempPat.uhid,
              patientName: tempPat.fullName,
              isTemporaryUhid: true,
              arrivalTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              arrivalMode: emgForm.arrivalMode,
              emergencyContact: emgForm.emergencyContact || 'Pending',
              vitals: { bp: 'Pending', pulse: 'Pending', spo2: 'Pending', temp: 'Pending', respRate: 'Pending' },
              consciousness: 'Alert',
              painScore: 7,
              symptoms: emgForm.symptoms,
              triagePriority: emgForm.triagePriority,
              status: 'Triage',
              procedures: [],
              billedAmount: 150
            });
            addToast('Emergency Alert Sent', `Created ${emgCase.id} (${tempPat.uhid}). Redirecting to Emergency Dashboard.`, 'warning');
            navigate('/emergency');
          }}
          className="bg-white rounded-2xl border border-rose-200 p-6 space-y-4 max-w-2xl"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Patient Name (or Unknown)</label>
              <input required value={emgForm.patientName} onChange={(e) => setEmgForm({ ...emgForm, patientName: e.target.value })} placeholder="e.g. John Doe / Unknown Male" className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Triage Priority *</label>
              <select value={emgForm.triagePriority} onChange={(e) => setEmgForm({ ...emgForm, triagePriority: e.target.value as 'RED' | 'ORANGE' | 'YELLOW' | 'GREEN' })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
                <option value="RED">RED — Critical (Immediate)</option>
                <option value="ORANGE">ORANGE — Urgent</option>
                <option value="YELLOW">YELLOW — Less Urgent</option>
                <option value="GREEN">GREEN — Non-Urgent</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Arrival Mode</label>
              <select value={emgForm.arrivalMode} onChange={(e) => setEmgForm({ ...emgForm, arrivalMode: e.target.value as 'Ambulance' | 'Walk-In' | 'Police' | 'Referral' })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
                <option value="Walk-In">Walk-In</option>
                <option value="Ambulance">Ambulance</option>
                <option value="Police">Police</option>
                <option value="Referral">Referral</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Emergency Contact / Phone</label>
              <input value={emgForm.emergencyContact} onChange={(e) => setEmgForm({ ...emgForm, emergencyContact: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Presenting Symptoms / Trauma Details *</label>
              <textarea required rows={3} value={emgForm.symptoms} onChange={(e) => setEmgForm({ ...emgForm, symptoms: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
          </div>
          <button type="submit" className="inline-flex items-center gap-2 px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold rounded-xl">
            <Siren className="w-4 h-4" />
            Generate Temp UHID & Alert Emergency Team
          </button>
        </form>
      </div>
    );
  }

  // Default Reception Overview
  return (
    <div className="space-y-6">
      <HeroBanner
        title="Front Desk & OPD Reception Command"
        subtitle="Fast UHID patient registration, appointment scheduling, live OPD token queues, billing collection, and emergency triage intake."
        badge="Reception Desk"
        image="/images/reception-desk.jpg"
        actions={
          <>
            <button onClick={() => navigate('/reception/patients')} className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-white text-xs font-bold">
              + Register Patient
            </button>
            <button onClick={() => navigate('/reception/emergency-quick')} className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold">
              Emergency Quick Action
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Today's Appointments" value={todaysApts.length} subtitle={`${walkIns.length} walk-in visits`} icon={<CalendarCheck className="w-5 h-5" />} tone="teal" onClick={() => navigate('/reception/appointments')} />
        <StatCard title="OPD Waiting Queue" value={waitingApts.length} subtitle="Checked-in with tokens" icon={<ListOrdered className="w-5 h-5" />} tone="blue" onClick={() => navigate('/reception/queue')} />
        <StatCard title="Completed Visits" value={completedApts.length} subtitle="Ready for checkout/billing" icon={<CheckCircle2 className="w-5 h-5" />} tone="emerald" />
        <StatCard title="Pending Payments" value={pendingBills.length} subtitle={`${currency}${pendingBills.reduce((s, b) => s + b.balance, 0).toFixed(2)} receivable`} icon={<CreditCard className="w-5 h-5" />} tone="amber" onClick={() => navigate('/reception/billing')} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 flex items-center gap-2"><Clock className="w-4 h-4 text-teal-600" /> Live OPD Token Queue</h3>
            <button onClick={() => navigate('/reception/queue')} className="text-xs font-semibold text-teal-700 hover:underline">Manage Queue</button>
          </div>
          {db.appointments.filter((a) => a.status === 'Checked-In' || a.status === 'In-Consultation').map((a) => (
            <div key={a.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="font-mono-id font-bold text-xs px-2.5 py-1 rounded-lg bg-teal-600 text-white">{a.tokenNumber || 'OPD'}</span>
                <div>
                  <div className="text-sm font-semibold text-slate-900">{a.patientName}</div>
                  <div className="text-xs text-slate-500">{a.doctorName} · {a.timeSlot}</div>
                </div>
              </div>
              <StatusBadge status={a.status} />
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 flex items-center gap-2"><Users className="w-4 h-4 text-sky-600" /> Recent Patient Registrations</h3>
            <button onClick={() => navigate('/reception/patients')} className="text-xs font-semibold text-teal-700 hover:underline">All Patients</button>
          </div>
          {db.patients.slice(0, 4).map((p) => (
            <div key={p.uhid} className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-slate-900">{p.fullName}</div>
                <div className="text-xs text-slate-500 font-mono-id">{p.uhid} · {p.age}y {p.gender} · {p.bloodGroup}</div>
              </div>
              <span className="text-xs text-slate-500">{p.registeredAt}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
