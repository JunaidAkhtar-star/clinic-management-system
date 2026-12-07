import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  CalendarCheck,
  CalendarPlus,
  CreditCard,
  FlaskConical,
  FolderHeart,
  MessageSquareHeart,
  Pill,
  Printer,
  Star
} from 'lucide-react';
import { Line, LineChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useClinic } from '../../context/ClinicContext';
import {
  HeroBanner,
  Modal,
  PrintableDocumentModal,
  StatCard,
  StatusBadge
} from '../../components/ui/CommonUI';
import { Invoice, LabRequest, Prescription } from '../../types/clinic';

export const PatientPortal: React.FC = () => {
  const { db, currentUser, updateDb, addToast, bookAppointment, collectPayment } = useClinic();
  const location = useLocation();
  const navigate = useNavigate();
  const subPath = location.pathname.replace('/patient', '') || '/';

  const [selectedDept, setSelectedDept] = useState('ALL');
  const [selectedDocId, setSelectedDocId] = useState('');
  const [aptDate, setAptDate] = useState(new Date(Date.now() + 86400000).toISOString().split('T')[0]);
  const [aptSlot, setAptSlot] = useState('10:30 AM');
  const [aptNotes, setAptNotes] = useState('');

  const [payInv, setPayInv] = useState<Invoice | null>(null);
  const [payMethod, setPayMethod] = useState<'UPI' | 'Card' | 'Online'>('UPI');
  const [printRx, setPrintRx] = useState<Prescription | null>(null);
  const [printLab, setPrintLab] = useState<LabRequest | null>(null);
  const [printInv, setPrintInv] = useState<Invoice | null>(null);

  const [fbDocId, setFbDocId] = useState('');
  const [docRating, setDocRating] = useState(5);
  const [clinicRating, setClinicRating] = useState(5);
  const [fbComment, setFbComment] = useState('');

  if (!db || !currentUser) return null;
  const currency = db.settings.currencySymbol;
  const patient = db.patients.find((p) => p.uhid === currentUser.linkedId) || db.patients[0];

  const myApts = db.appointments.filter((a) => a.uhid === patient.uhid);
  const myConsults = db.consultations.filter((c) => c.uhid === patient.uhid);
  const myRx = db.prescriptions.filter((r) => r.uhid === patient.uhid);
  const myLabs = db.labRequests.filter((l) => l.uhid === patient.uhid);
  const myInvoices = db.invoices.filter((i) => i.uhid === patient.uhid);
  const myNotifs = db.notifications.filter(
    (n) => n.targetRoles.includes('patient') && (!n.targetUhid || n.targetUhid === patient.uhid)
  );
  const myFeedbacks = db.feedbacks.filter((f) => f.uhid === patient.uhid);

  const pendingDue = myInvoices.reduce((s, i) => s + i.balance, 0);

  const vitalsTrendData = myConsults.map((c) => ({
    date: c.date,
    pulse: parseInt(c.vitals.pulse) || 75,
    systolic: parseInt(c.vitals.bp.split('/')[0]) || 120
  }));

  if (subPath === '/book') {
    const filteredDocs = selectedDept === 'ALL' ? db.doctors : db.doctors.filter((d) => d.department === selectedDept);
    const activeDoc = filteredDocs.find((d) => d.id === selectedDocId) || filteredDocs[0];

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Book an Appointment</h1>
          <p className="text-sm text-slate-500">Choose a specialty department, review live doctor availability, and select your preferred time slot.</p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!activeDoc) return;
            const created = bookAppointment({
              uhid: patient.uhid,
              patientName: patient.fullName,
              doctorId: activeDoc.id,
              doctorName: activeDoc.name,
              department: activeDoc.department,
              date: aptDate,
              timeSlot: aptSlot,
              type: 'Scheduled',
              priority: 'Normal',
              notes: aptNotes || 'Patient portal booking',
              branchId: activeDoc.branchId
            });
            addToast('Appointment Scheduled', `${created.id} booked with ${activeDoc.name} on ${aptDate}.`, 'success');
            setAptNotes('');
          }}
          className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
              <select value={selectedDept} onChange={(e) => setSelectedDept(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
                <option value="ALL">All Departments</option>
                {db.departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Doctor</label>
              <select value={activeDoc?.id || ''} onChange={(e) => setSelectedDocId(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
                {filteredDocs.map((d) => <option key={d.id} value={d.id}>{d.name} ({currency}{d.consultationFee})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Date</label>
              <input type="date" required value={aptDate} onChange={(e) => setAptDate(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Time Slot</label>
              <select value={aptSlot} onChange={(e) => setAptSlot(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
                {['09:00 AM', '10:30 AM', '11:30 AM', '02:00 PM', '04:00 PM', '05:30 PM'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          {activeDoc && (
            <div className="p-3.5 rounded-xl bg-teal-50/70 border border-teal-100 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <span className="font-bold text-slate-900">{activeDoc.name}</span> · {activeDoc.qualification} · {activeDoc.specialization}
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold text-teal-700">Fee: {currency}{activeDoc.consultationFee}</span>
                <StatusBadge status={activeDoc.availability} />
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              value={aptNotes}
              onChange={(e) => setAptNotes(e.target.value)}
              placeholder="Reason for visit or symptoms (optional)"
              className="flex-1 px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
            <button type="submit" className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-xl">
              Confirm Appointment
            </button>
          </div>
        </form>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
          <h3 className="font-bold text-slate-900 text-sm">My Appointment History</h3>
          {myApts.map((a) => (
            <div key={a.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <div className="font-bold text-slate-900 text-sm">{a.doctorName} ({a.department})</div>
                <div className="text-slate-500">{a.id} · {a.date} at {a.timeSlot} {a.tokenNumber ? `· Token ${a.tokenNumber}` : ''}</div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={a.status} />
                {(a.status === 'Scheduled' || a.status === 'Confirmed') && (
                  <button
                    onClick={() => {
                      updateDb((p) => ({
                        ...p,
                        appointments: p.appointments.map((x) => (x.id === a.id ? { ...x, status: 'Cancelled' } : x))
                      }));
                      addToast('Appointment Cancelled', `${a.id} cancelled.`, 'warning');
                    }}
                    className="px-2.5 py-1 font-semibold bg-rose-50 text-rose-700 rounded-lg"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (subPath === '/records') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Medical Records & Vitals</h1>
          <p className="text-sm text-slate-500">Permanent UHID profile, allergies, chronic conditions, and physician consultation summaries.</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div><span className="text-slate-500 block">UHID</span><span className="font-mono-id font-bold text-teal-700 text-sm">{patient.uhid}</span></div>
          <div><span className="text-slate-500 block">Blood Group</span><span className="font-bold text-rose-600 text-sm">{patient.bloodGroup}</span></div>
          <div><span className="text-slate-500 block">Known Allergies</span><span className="font-semibold text-rose-700">{patient.allergies.join(', ') || 'None'}</span></div>
          <div><span className="text-slate-500 block">Chronic Conditions</span><span className="font-semibold">{patient.chronicConditions.join(', ') || 'None'}</span></div>
        </div>

        {vitalsTrendData.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
            <h3 className="font-bold text-slate-900 text-sm mb-3">Blood Pressure & Pulse Trend</h3>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={vitalsTrendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="systolic" stroke="#0d9488" strokeWidth={2} name="Systolic BP" />
                  <Line type="monotone" dataKey="pulse" stroke="#0284c7" strokeWidth={2} name="Pulse (bpm)" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        <div className="space-y-3">
          {myConsults.map((c) => (
            <div key={c.id} className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <div className="font-bold text-slate-900 text-sm">{c.diagnosis}</div>
                <span className="text-slate-500">{c.date} · {c.doctorName}</span>
              </div>
              <p className="text-slate-600"><strong>Vitals:</strong> BP {c.vitals.bp} · Temp {c.vitals.temp} · Pulse {c.vitals.pulse} · SpO2 {c.vitals.spo2} · BMI {c.vitals.bmi}</p>
              <p className="text-slate-600"><strong>Treatment Plan:</strong> {c.treatmentPlan}</p>
              {c.followUpDate && <p className="text-teal-700 font-semibold">Next Follow-Up: {c.followUpDate} — {c.followUpInstructions}</p>}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (subPath === '/prescriptions') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Prescriptions</h1>
          <p className="text-sm text-slate-500">View dosage instructions and print or download your official prescriptions.</p>
        </div>

        <div className="space-y-4">
          {myRx.map((r) => (
            <div key={r.id} className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono-id font-bold text-xs text-teal-700">{r.id}</span> · <span className="font-bold text-slate-900">{r.doctorName}</span>
                  <div className="text-xs text-slate-500">Issued: {r.date}</div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={r.status} />
                  <button onClick={() => setPrintRx(r)} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 rounded-xl">
                    <Printer className="w-3.5 h-3.5" /> Download / Print
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {r.items.map((it, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-xs">
                    <div className="font-bold text-slate-900">{it.medicineName} ({it.strength})</div>
                    <div className="text-slate-600 mt-0.5">{it.dosage} · {it.frequency} · {it.duration}</div>
                    <div className="text-teal-700 mt-0.5">{it.instructions}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <PrintableDocumentModal open={!!printRx} onClose={() => setPrintRx(null)} title={`Prescription · ${printRx?.id || ''}`}>
          {printRx && (
            <div className="space-y-4 text-sm">
              <div className="flex justify-between border-b pb-3">
                <div><h2 className="text-xl font-bold text-teal-700">{db.settings.clinicName}</h2><p className="text-xs text-slate-500">{printRx.doctorName}</p></div>
                <div className="text-right font-mono-id text-xs"><div className="font-bold">{printRx.id}</div><div>{printRx.date}</div></div>
              </div>
              <div className="text-xs">Patient: <strong>{printRx.patientName}</strong> ({printRx.uhid})</div>
              {printRx.items.map((it, i) => (
                <div key={i} className="p-2.5 border rounded-xl text-xs">
                  <strong>{it.medicineName}</strong> ({it.strength}) — {it.dosage}, {it.frequency} for {it.duration} ({it.instructions})
                </div>
              ))}
            </div>
          )}
        </PrintableDocumentModal>
      </div>
    );
  }

  if (subPath === '/labs') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Laboratory Reports</h1>
          <p className="text-sm text-slate-500">Track pending lab tests and download verified diagnostic reports.</p>
        </div>

        <div className="space-y-3">
          {myLabs.map((l) => (
            <div key={l.id} className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="font-mono-id text-xs font-bold text-teal-700">{l.id} · {l.category}</div>
                <div className="text-base font-bold text-slate-900">{l.testName}</div>
                <div className="text-xs text-slate-500">Ordered by {l.doctorName} on {l.requestedAt}</div>
                {l.resultValue && (
                  <div className="mt-1.5 text-xs font-semibold text-slate-800">
                    Result: {l.resultValue} {l.unit} (Reference: {l.normalRange})
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={l.resultFlag || l.status} />
                {l.status === 'Approved' && (
                  <button onClick={() => setPrintLab(l)} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-teal-600 text-white rounded-xl">
                    <Printer className="w-3.5 h-3.5" /> View Report
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <PrintableDocumentModal open={!!printLab} onClose={() => setPrintLab(null)} title={`Lab Report · ${printLab?.id || ''}`}>
          {printLab && (
            <div className="space-y-4 text-sm">
              <h2 className="text-xl font-bold text-teal-700">{db.settings.clinicName} — Diagnostic Report</h2>
              <div className="text-xs bg-slate-50 p-3 rounded-xl">
                Patient: <strong>{printLab.patientName}</strong> ({printLab.uhid}) · Test: <strong>{printLab.testName}</strong>
              </div>
              <div className="p-4 border rounded-xl text-xs space-y-1">
                <div>Result Value: <strong>{printLab.resultValue} {printLab.unit}</strong></div>
                <div>Reference Range: {printLab.normalRange} {printLab.unit}</div>
                <div>Status: <StatusBadge status={printLab.resultFlag || 'Normal'} /></div>
                {printLab.observations && <div>Remarks: {printLab.observations}</div>}
              </div>
            </div>
          )}
        </PrintableDocumentModal>
      </div>
    );
  }

  if (subPath === '/billing') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Billing & Online Payments</h1>
          <p className="text-sm text-slate-500">Review itemized bills, pay outstanding invoices securely online, and download receipts.</p>
        </div>

        <div className="space-y-3">
          {myInvoices.map((inv) => (
            <div key={inv.id} className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="font-mono-id text-xs font-bold text-teal-700">{inv.id} · {inv.date}</div>
                <div className="text-sm font-bold text-slate-900 mt-0.5">{inv.items.map((i) => i.description).join(', ')}</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Total: {currency}{inv.totalAmount.toFixed(2)} · Paid: {currency}{inv.paidAmount.toFixed(2)} ·{' '}
                  <span className={inv.balance > 0 ? 'text-rose-600 font-bold' : 'text-emerald-600 font-bold'}>
                    Balance: {currency}{inv.balance.toFixed(2)}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={inv.status} />
                {inv.balance > 0 && (
                  <button onClick={() => setPayInv(inv)} className="px-3.5 py-1.5 text-xs font-semibold bg-teal-600 text-white rounded-xl">
                    Pay Online
                  </button>
                )}
                <button onClick={() => setPrintInv(inv)} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-slate-100 rounded-xl">
                  <Printer className="w-3.5 h-3.5" /> Invoice
                </button>
              </div>
            </div>
          ))}
        </div>

        <Modal open={!!payInv} onClose={() => setPayInv(null)} title={`Online Payment · ${payInv?.id || ''}`} size="md">
          {payInv && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                collectPayment(payInv.id, payInv.balance, payMethod, `PORTAL-${Date.now().toString().slice(-5)}`);
                addToast('Payment Successful', `${currency}${payInv.balance.toFixed(2)} paid via ${payMethod}.`, 'success');
                setPayInv(null);
              }}
              className="space-y-4"
            >
              <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 flex justify-between items-center">
                <span className="text-xs font-semibold text-teal-800">Amount Due</span>
                <span className="text-lg font-bold text-teal-900">{currency}{payInv.balance.toFixed(2)}</span>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Select Payment Method</label>
                <select value={payMethod} onChange={(e) => setPayMethod(e.target.value as 'UPI' | 'Card' | 'Online')} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
                  <option value="UPI">UPI Instant Pay</option>
                  <option value="Card">Debit / Credit Card</option>
                  <option value="Online">NetBanking / Online Wallet</option>
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setPayInv(null)} className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl">Cancel</button>
                <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-teal-600 rounded-xl">Pay {currency}{payInv.balance.toFixed(2)}</button>
              </div>
            </form>
          )}
        </Modal>

        <PrintableDocumentModal open={!!printInv} onClose={() => setPrintInv(null)} title={`Invoice · ${printInv?.id || ''}`}>
          {printInv && (
            <div className="space-y-4 text-sm">
              <h2 className="text-xl font-bold text-teal-700">{db.settings.clinicName} — Official Receipt</h2>
              <div className="text-xs">Invoice: <strong>{printInv.id}</strong> · Patient: <strong>{printInv.patientName}</strong> ({printInv.uhid})</div>
              {printInv.items.map((it, idx) => (
                <div key={idx} className="flex justify-between border-b py-2 text-xs">
                  <span>{it.description}</span>
                  <span className="font-semibold">{currency}{it.total.toFixed(2)}</span>
                </div>
              ))}
              <div className="text-right text-xs font-bold">Total: {currency}{printInv.totalAmount.toFixed(2)} · Paid: {currency}{printInv.paidAmount.toFixed(2)}</div>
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
          <h1 className="text-2xl font-bold text-slate-900">My Notifications & Reminders</h1>
          <p className="text-sm text-slate-500">Appointment confirmations, lab report alerts, prescription updates, and billing reminders.</p>
        </div>
        <div className="space-y-2.5">
          {myNotifs.map((n) => (
            <div key={n.id} className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">{n.title}</div>
                  <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                </div>
              </div>
              <span className="text-[11px] text-slate-400 shrink-0">{n.timestamp}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (subPath === '/feedback') {
    const targetDoc = db.doctors.find((d) => d.id === (fbDocId || db.doctors[0]?.id)) || db.doctors[0];
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Patient Feedback & Ratings</h1>
          <p className="text-sm text-slate-500">Rate your doctor consultation and overall clinic care experience.</p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const id = `FBK-${Date.now().toString().slice(-4)}`;
            updateDb((p) => ({
              ...p,
              feedbacks: [
                {
                  id,
                  uhid: patient.uhid,
                  patientName: patient.fullName,
                  doctorId: targetDoc.id,
                  doctorName: targetDoc.name,
                  doctorRating: docRating,
                  clinicRating,
                  comment: fbComment,
                  date: new Date().toISOString().split('T')[0]
                },
                ...p.feedbacks
              ]
            }));
            setFbComment('');
            addToast('Thank You!', 'Your feedback has been submitted to MediCare+ Quality Care.', 'success');
          }}
          className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4 max-w-2xl"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Select Doctor</label>
            <select value={targetDoc.id} onChange={(e) => setFbDocId(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
              {db.doctors.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.department})</option>)}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Doctor Rating (1-5 Stars)</label>
              <select value={docRating} onChange={(e) => setDocRating(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
                {[5, 4, 3, 2, 1].map((r) => <option key={r} value={r}>{r} Star(s)</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Clinic Rating (1-5 Stars)</label>
              <select value={clinicRating} onChange={(e) => setClinicRating(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
                {[5, 4, 3, 2, 1].map((r) => <option key={r} value={r}>{r} Star(s)</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Your Feedback *</label>
            <textarea required rows={3} value={fbComment} onChange={(e) => setFbComment(e.target.value)} placeholder="Share your experience with our care team..." className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
          </div>
          <button type="submit" className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-xl">
            Submit Feedback
          </button>
        </form>

        <div className="space-y-3">
          {myFeedbacks.map((f) => (
            <div key={f.id} className="bg-white rounded-2xl border border-slate-200/80 p-4 text-xs space-y-1">
              <div className="flex justify-between font-bold text-slate-900">
                <span>{f.doctorName} · Doctor {f.doctorRating}★ · Clinic {f.clinicRating}★</span>
                <span className="text-slate-400">{f.date}</span>
              </div>
              <p className="text-slate-600">{f.comment}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Default Patient Portal Overview
  return (
    <div className="space-y-6">
      <HeroBanner
        title={`Welcome, ${patient.fullName}`}
        subtitle={`Your personal MediCare+ health hub (${patient.uhid}). Book appointments, track prescriptions, inspect verified lab reports, and pay bills online.`}
        badge={`Patient Portal · Blood Group ${patient.bloodGroup}`}
        image="/images/patient-portal.jpg"
        actions={
          <button onClick={() => navigate('/patient/book')} className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-white text-xs font-bold">
            + Book Appointment
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="My Appointments" value={myApts.length} subtitle="Scheduled & completed" icon={<CalendarCheck className="w-5 h-5" />} tone="teal" onClick={() => navigate('/patient/book')} />
        <StatCard title="Active Prescriptions" value={myRx.length} subtitle="View & download Rx" icon={<Pill className="w-5 h-5" />} tone="blue" onClick={() => navigate('/patient/prescriptions')} />
        <StatCard title="Lab Reports" value={myLabs.length} subtitle={`${myLabs.filter((l) => l.status === 'Approved').length} ready to download`} icon={<FlaskConical className="w-5 h-5" />} tone="emerald" onClick={() => navigate('/patient/labs')} />
        <StatCard title="Pending Bills" value={`${currency}${pendingDue.toFixed(2)}`} subtitle={`${myInvoices.filter((i) => i.balance > 0).length} unpaid invoice(s)`} icon={<CreditCard className="w-5 h-5" />} tone="amber" onClick={() => navigate('/patient/billing')} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 flex items-center gap-2"><CalendarPlus className="w-4 h-4 text-teal-600" /> Upcoming & Recent Visits</h3>
            <button onClick={() => navigate('/patient/book')} className="text-xs font-semibold text-teal-700 hover:underline">Book New</button>
          </div>
          {myApts.slice(0, 4).map((a) => (
            <div key={a.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
              <div>
                <div className="font-bold text-slate-900">{a.doctorName} ({a.department})</div>
                <div className="text-slate-500">{a.date} · {a.timeSlot} {a.tokenNumber ? `· Token ${a.tokenNumber}` : ''}</div>
              </div>
              <StatusBadge status={a.status} />
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 flex items-center gap-2"><FolderHeart className="w-4 h-4 text-sky-600" /> Recent Consultations & Labs</h3>
            <button onClick={() => navigate('/patient/records')} className="text-xs font-semibold text-teal-700 hover:underline">Full History</button>
          </div>
          {myConsults.slice(0, 3).map((c) => (
            <div key={c.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div className="flex justify-between font-bold text-slate-900">
                <span>{c.diagnosis}</span>
                <span className="text-slate-500">{c.date}</span>
              </div>
              <p className="text-slate-600 mt-1">{c.treatmentPlan}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
