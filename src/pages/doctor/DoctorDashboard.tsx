import React, { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ClipboardPlus,
  FlaskConical,
  Pill,
  Plus,
  Printer,
  Siren,
  Stethoscope,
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
import { Doctor, Patient, Prescription, PrescriptionItem } from '../../types/clinic';

export const DoctorDashboard: React.FC = () => {
  const {
    db,
    currentUser,
    updateDb,
    addToast,
    saveConsultation,
    createPrescription,
    createLabRequest,
    pushNotification
  } = useClinic();
  const location = useLocation();
  const navigate = useNavigate();
  const subPath = location.pathname.replace('/doctor', '') || '/';

  // Active Consultation EMR state
  const [selectedAptId, setSelectedAptId] = useState('');
  const [emrUhid, setEmrUhid] = useState('');
  const [vitals, setVitals] = useState({
    bp: '120/80',
    temp: '98.6°F',
    pulse: '78 bpm',
    spo2: '99%',
    weight: '70 kg',
    height: '172 cm',
    bmi: '23.7'
  });
  const [emrNotes, setEmrNotes] = useState({
    symptoms: '',
    examination: '',
    diagnosis: '',
    treatmentPlan: '',
    clinicalNotes: '',
    followUpDate: '',
    followUpInstructions: ''
  });

  // Prescription Builder State
  const [rxUhid, setRxUhid] = useState('');
  const [rxNotes, setRxNotes] = useState('');
  const [rxItems, setRxItems] = useState<PrescriptionItem[]>([]);
  const [medSearch, setMedSearch] = useState('');
  const [newMedItem, setNewMedItem] = useState({
    medicineId: '',
    dosage: '1 Tablet',
    frequency: 'Twice daily',
    duration: '14 Days',
    quantity: 28,
    instructions: 'After meals'
  });
  const [printRx, setPrintRx] = useState<Prescription | null>(null);

  // Lab Request Builder State
  const [labForm, setLabForm] = useState({
    uhid: '',
    testId: '',
    priority: 'Routine' as 'Routine' | 'Urgent' | 'STAT',
    clinicalInstructions: ''
  });

  // Patient History Modal
  const [viewPatient, setViewPatient] = useState<Patient | null>(null);

  // Emergency Quick Consultation Modal
  const [emgConsultId, setEmgConsultId] = useState<string | null>(null);
  const [emgDiag, setEmgDiag] = useState('');
  const [emgPlan, setEmgPlan] = useState('');

  if (!db || !currentUser) return null;
  const myDoc = db.doctors.find((d) => d.id === currentUser.linkedId) || db.doctors[0];
  const today = new Date().toISOString().split('T')[0];

  const myAppointments = db.appointments.filter((a) => a.doctorId === myDoc.id || a.status === 'Checked-In');
  const waitingPatients = myAppointments.filter((a) => a.status === 'Checked-In' || a.status === 'In-Consultation');
  const completedCount = myAppointments.filter((a) => a.status === 'Completed').length;
  const followUps = db.consultations.filter((c) => c.followUpDate);
  const activeEmergency = db.emergencyCases.filter((e) => e.status !== 'Discharged');

  const startConsultationFor = (aptId: string, uhid: string) => {
    setSelectedAptId(aptId);
    setEmrUhid(uhid);
    if (aptId) {
      updateDb((p) => ({
        ...p,
        appointments: p.appointments.map((a) => (a.id === aptId ? { ...a, status: 'In-Consultation' } : a))
      }));
    }
    navigate('/doctor/emr');
  };

  const handleWeightHeight = (wStr: string, hStr: string) => {
    const w = parseFloat(wStr);
    const hCm = parseFloat(hStr);
    const bmi = w > 0 && hCm > 0 ? (w / ((hCm / 100) * (hCm / 100))).toFixed(1) : vitals.bmi;
    setVitals((v) => ({ ...v, weight: wStr, height: hStr, bmi }));
  };

  const handleSaveEmr = (e: React.FormEvent) => {
    e.preventDefault();
    const targetUhid = emrUhid || db.patients[0]?.uhid;
    const pat = db.patients.find((p) => p.uhid === targetUhid);
    if (!pat) return;
    const saved = saveConsultation({
      appointmentId: selectedAptId || undefined,
      uhid: pat.uhid,
      patientName: pat.fullName,
      doctorId: myDoc.id,
      doctorName: myDoc.name,
      department: myDoc.department,
      date: today,
      vitals,
      symptoms: emrNotes.symptoms,
      examination: emrNotes.examination,
      diagnosis: emrNotes.diagnosis,
      treatmentPlan: emrNotes.treatmentPlan,
      clinicalNotes: emrNotes.clinicalNotes,
      followUpDate: emrNotes.followUpDate || undefined,
      followUpInstructions: emrNotes.followUpInstructions || undefined,
      status: 'Completed'
    });
    addToast('Consultation Saved', `EMR ${saved.id} recorded & consultation bill generated.`, 'success');
    setEmrNotes({ symptoms: '', examination: '', diagnosis: '', treatmentPlan: '', clinicalNotes: '', followUpDate: '', followUpInstructions: '' });
    setSelectedAptId('');
  };

  const filteredMeds = useMemo(
    () =>
      db.medicines.filter(
        (m) =>
          m.brandName.toLowerCase().includes(medSearch.toLowerCase()) ||
          m.genericName.toLowerCase().includes(medSearch.toLowerCase())
      ),
    [db.medicines, medSearch]
  );

  if (subPath === '/schedule') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">My Schedule & Availability</h1>
            <p className="text-sm text-slate-500">Manage consultation hours, availability status, and daily/weekly appointments.</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">Live Status:</span>
            <select
              value={myDoc.availability}
              onChange={(e) => {
                const avail = e.target.value as Doctor['availability'];
                updateDb((p) => ({
                  ...p,
                  doctors: p.doctors.map((d) => (d.id === myDoc.id ? { ...d, availability: avail } : d))
                }));
                addToast('Availability Updated', `You are now marked as ${avail}.`, 'info');
              }}
              className="px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl"
            >
              <option value="Available">Available</option>
              <option value="In Consultation">In Consultation</option>
              <option value="On Break">On Break</option>
              <option value="On Leave">On Leave</option>
            </select>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-mono-id font-bold text-teal-700">{myDoc.id} · {myDoc.department}</div>
            <h3 className="text-lg font-bold text-slate-900">{myDoc.name}</h3>
            <p className="text-xs text-slate-500">{myDoc.qualification} · {myDoc.scheduleDays} ({myDoc.scheduleHours})</p>
          </div>
          <StatusBadge status={myDoc.availability} />
        </div>

        <DataTable
          data={myAppointments}
          searchPlaceholder="Search appointment..."
          columns={[
            { key: 'id', header: 'APT ID', render: (a) => <span className="font-mono-id font-bold text-xs text-teal-700">{a.id}</span> },
            { key: 'pat', header: 'Patient', render: (a) => <div><div className="font-semibold">{a.patientName}</div><div className="text-xs font-mono-id text-slate-500">{a.uhid}</div></div> },
            { key: 'date', header: 'Date & Slot', render: (a) => `${a.date} · ${a.timeSlot}` },
            { key: 'type', header: 'Type', render: (a) => <StatusBadge status={a.type} /> },
            { key: 'status', header: 'Status', render: (a) => <StatusBadge status={a.status} /> }
          ]}
        />
      </div>
    );
  }

  if (subPath === '/queue') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">OPD Patient Queue</h1>
          <p className="text-sm text-slate-500">Waiting, in-consultation, priority, and emergency patients ready for clinical evaluation.</p>
        </div>

        <DataTable
          data={myAppointments}
          searchPlaceholder="Search patient, UHID, token..."
          columns={[
            { key: 'tok', header: 'Token', render: (a) => a.tokenNumber ? <span className="font-mono-id font-bold px-2.5 py-1 rounded-lg bg-teal-50 text-teal-800 border border-teal-200">{a.tokenNumber}</span> : '—' },
            { key: 'pat', header: 'Patient', render: (a) => <div><div className="font-semibold">{a.patientName}</div><div className="text-xs font-mono-id text-slate-500">{a.uhid}</div></div> },
            { key: 'notes', header: 'Chief Reason', render: (a) => <span className="text-xs">{a.notes || a.type}</span> },
            { key: 'pri', header: 'Priority', render: (a) => <StatusBadge status={a.priority} /> },
            { key: 'st', header: 'Status', render: (a) => <StatusBadge status={a.status} /> },
            {
              key: 'act',
              header: 'Action',
              render: (a) =>
                a.status !== 'Completed' && a.status !== 'Cancelled' ? (
                  <button
                    onClick={() => startConsultationFor(a.id, a.uhid)}
                    className="px-3 py-1.5 text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white rounded-lg"
                  >
                    Start Consultation
                  </button>
                ) : (
                  <span className="text-xs text-slate-400">Closed</span>
                )
            }
          ]}
        />
      </div>
    );
  }

  if (subPath === '/patients') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Patient Medical Records & History</h1>
          <p className="text-sm text-slate-500">Inspect allergies, chronic conditions, past consultations, prescriptions, and approved lab reports.</p>
        </div>

        <DataTable
          data={db.patients}
          searchPlaceholder="Search patient name or UHID..."
          columns={[
            { key: 'uhid', header: 'UHID', render: (p) => <span className="font-mono-id font-bold text-xs text-teal-700">{p.uhid}</span> },
            { key: 'name', header: 'Patient', render: (p) => <div><div className="font-semibold">{p.fullName}</div><div className="text-xs text-slate-500">{p.age}y · {p.gender} · {p.bloodGroup}</div></div> },
            { key: 'alg', header: 'Allergies', render: (p) => <span className="text-xs font-medium text-rose-700">{p.allergies.join(', ') || 'None'}</span> },
            { key: 'chr', header: 'Chronic Conditions', render: (p) => <span className="text-xs">{p.chronicConditions.join(', ') || 'None'}</span> },
            {
              key: 'act',
              header: 'EMR Actions',
              render: (p) => (
                <div className="flex gap-2">
                  <button onClick={() => setViewPatient(p)} className="px-2.5 py-1 text-xs font-semibold bg-sky-50 text-sky-700 rounded-lg">
                    Full History
                  </button>
                  <button onClick={() => startConsultationFor('', p.uhid)} className="px-2.5 py-1 text-xs font-semibold bg-teal-600 text-white rounded-lg">
                    New EMR
                  </button>
                </div>
              )
            }
          ]}
        />

        <Modal open={!!viewPatient} onClose={() => setViewPatient(null)} title={`Clinical History · ${viewPatient?.fullName || ''}`} subtitle={viewPatient?.uhid} size="xl">
          {viewPatient && (
            <div className="space-y-5 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div><span className="text-slate-500 block">Age / Gender</span><span className="font-bold">{viewPatient.age}y / {viewPatient.gender}</span></div>
                <div><span className="text-slate-500 block">Blood Group</span><span className="font-bold text-rose-600">{viewPatient.bloodGroup}</span></div>
                <div><span className="text-slate-500 block">Allergies</span><span className="font-bold text-rose-700">{viewPatient.allergies.join(', ') || 'None'}</span></div>
                <div><span className="text-slate-500 block">Conditions</span><span className="font-bold">{viewPatient.chronicConditions.join(', ') || 'None'}</span></div>
              </div>
              <div>
                <h4 className="font-bold text-slate-900 mb-2">Previous Consultations</h4>
                {db.consultations.filter((c) => c.uhid === viewPatient.uhid).map((c) => (
                  <div key={c.id} className="p-3 rounded-xl border border-slate-200 mb-2">
                    <div className="flex justify-between font-semibold text-slate-900">
                      <span>{c.id} · {c.diagnosis}</span>
                      <span className="text-slate-500">{c.date} ({c.doctorName})</span>
                    </div>
                    <p className="text-slate-600 mt-1">Vitals: BP {c.vitals.bp} · Pulse {c.vitals.pulse} · SpO2 {c.vitals.spo2}</p>
                    <p className="text-slate-600 mt-0.5">Plan: {c.treatmentPlan}</p>
                  </div>
                ))}
              </div>
              <div>
                <h4 className="font-bold text-slate-900 mb-2">Laboratory Reports</h4>
                {db.labRequests.filter((l) => l.uhid === viewPatient.uhid).map((l) => (
                  <div key={l.id} className="p-2.5 rounded-xl border border-slate-200 mb-1.5 flex justify-between items-center">
                    <div><span className="font-semibold">{l.testName}</span> ({l.id}) — Result: <span className="font-bold">{l.resultValue || 'Pending'} {l.unit}</span></div>
                    <StatusBadge status={l.resultFlag || l.status} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </Modal>
      </div>
    );
  }

  if (subPath === '/emr') {
    const activePatient = db.patients.find((p) => p.uhid === (emrUhid || db.patients[0]?.uhid));
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">EMR & Clinical Consultation Workspace</h1>
          <p className="text-sm text-slate-500">Record patient vitals, clinical examination, diagnosis, treatment plan, and follow-up schedule.</p>
        </div>

        <form onSubmit={handleSaveEmr} className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4 border-b border-slate-100">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Select Patient (UHID) *</label>
              <select
                value={emrUhid || db.patients[0]?.uhid || ''}
                onChange={(e) => setEmrUhid(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              >
                {db.patients.map((p) => <option key={p.uhid} value={p.uhid}>{p.fullName} ({p.uhid})</option>)}
              </select>
            </div>
            {activePatient && (
              <div className="bg-teal-50/70 border border-teal-100 rounded-xl p-3 text-xs flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-900">{activePatient.fullName} · {activePatient.age}y {activePatient.gender}</div>
                  <div className="text-rose-700 font-medium mt-0.5">Allergies: {activePatient.allergies.join(', ') || 'None'}</div>
                </div>
                <span className="font-mono-id font-bold text-teal-800">{activePatient.bloodGroup}</span>
              </div>
            )}
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Vital Signs</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              <div><label className="text-[11px] text-slate-500 block mb-1">BP (mmHg)</label><input value={vitals.bp} onChange={(e) => setVitals({ ...vitals, bp: e.target.value })} className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg" /></div>
              <div><label className="text-[11px] text-slate-500 block mb-1">Temp</label><input value={vitals.temp} onChange={(e) => setVitals({ ...vitals, temp: e.target.value })} className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg" /></div>
              <div><label className="text-[11px] text-slate-500 block mb-1">Pulse</label><input value={vitals.pulse} onChange={(e) => setVitals({ ...vitals, pulse: e.target.value })} className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg" /></div>
              <div><label className="text-[11px] text-slate-500 block mb-1">SpO2</label><input value={vitals.spo2} onChange={(e) => setVitals({ ...vitals, spo2: e.target.value })} className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg" /></div>
              <div><label className="text-[11px] text-slate-500 block mb-1">Weight (kg)</label><input value={vitals.weight} onChange={(e) => handleWeightHeight(e.target.value, vitals.height)} className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg" /></div>
              <div><label className="text-[11px] text-slate-500 block mb-1">Height (cm)</label><input value={vitals.height} onChange={(e) => handleWeightHeight(vitals.weight, e.target.value)} className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg" /></div>
              <div><label className="text-[11px] text-slate-500 block mb-1">BMI</label><input readOnly value={vitals.bmi} className="w-full px-2.5 py-1.5 text-sm bg-slate-100 border border-slate-200 rounded-lg font-semibold" /></div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Presenting Symptoms *</label>
              <textarea required rows={3} value={emrNotes.symptoms} onChange={(e) => setEmrNotes({ ...emrNotes, symptoms: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Clinical Examination *</label>
              <textarea required rows={3} value={emrNotes.examination} onChange={(e) => setEmrNotes({ ...emrNotes, examination: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Diagnosis *</label>
              <input required value={emrNotes.diagnosis} onChange={(e) => setEmrNotes({ ...emrNotes, diagnosis: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Treatment Plan *</label>
              <input required value={emrNotes.treatmentPlan} onChange={(e) => setEmrNotes({ ...emrNotes, treatmentPlan: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Follow-Up Date (Optional)</label>
              <input type="date" value={emrNotes.followUpDate} onChange={(e) => setEmrNotes({ ...emrNotes, followUpDate: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Follow-Up Instructions</label>
              <input value={emrNotes.followUpInstructions} onChange={(e) => setEmrNotes({ ...emrNotes, followUpInstructions: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
          </div>

          <div className="flex flex-wrap justify-between items-center gap-3 pt-2">
            <div className="flex gap-2">
              <button type="button" onClick={() => navigate('/doctor/prescriptions')} className="px-3.5 py-2 text-xs font-semibold bg-slate-100 text-slate-700 rounded-xl">
                Go to Prescriptions
              </button>
              <button type="button" onClick={() => navigate('/doctor/labs')} className="px-3.5 py-2 text-xs font-semibold bg-slate-100 text-slate-700 rounded-xl">
                Order Lab Test
              </button>
            </div>
            <button type="submit" className="px-5 py-2.5 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-xl">
              Save Consultation & Complete Visit
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (subPath === '/prescriptions') {
    const targetUhid = rxUhid || db.patients[0]?.uhid || '';
    const selectedMed = db.medicines.find((m) => m.id === (newMedItem.medicineId || filteredMeds[0]?.id));
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Prescription Management</h1>
          <p className="text-sm text-slate-500">Create digital prescriptions linked to live Pharmacy inventory, print Rx, and send straight to Pharmacy.</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
          <h3 className="font-bold text-slate-900 text-sm">Create & Send Prescription to Pharmacy</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Patient *</label>
              <select value={targetUhid} onChange={(e) => setRxUhid(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
                {db.patients.map((p) => <option key={p.uhid} value={p.uhid}>{p.fullName} ({p.uhid})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Search Pharmacy Catalog</label>
              <input value={medSearch} onChange={(e) => setMedSearch(e.target.value)} placeholder="Filter medicine..." className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 items-end bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <div className="col-span-2">
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">Medicine</label>
              <select
                value={newMedItem.medicineId || filteredMeds[0]?.id || ''}
                onChange={(e) => setNewMedItem({ ...newMedItem, medicineId: e.target.value })}
                className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                {filteredMeds.map((m) => (
                  <option key={m.id} value={m.id}>{m.brandName} ({m.strength}) — Stock: {m.stockQty}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">Dosage</label>
              <input value={newMedItem.dosage} onChange={(e) => setNewMedItem({ ...newMedItem, dosage: e.target.value })} className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white" />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">Frequency</label>
              <input value={newMedItem.frequency} onChange={(e) => setNewMedItem({ ...newMedItem, frequency: e.target.value })} className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white" />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">Qty</label>
              <input type="number" min={1} value={newMedItem.quantity} onChange={(e) => setNewMedItem({ ...newMedItem, quantity: Number(e.target.value) })} className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white" />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!selectedMed) return;
                setRxItems((prev) => [
                  ...prev,
                  {
                    medicineId: selectedMed.id,
                    medicineName: `${selectedMed.brandName} (${selectedMed.genericName})`,
                    strength: selectedMed.strength,
                    dosage: newMedItem.dosage,
                    frequency: newMedItem.frequency,
                    duration: newMedItem.duration,
                    quantity: newMedItem.quantity,
                    instructions: newMedItem.instructions
                  }
                ]);
              }}
              className="px-3 py-2 bg-teal-600 text-white text-xs font-semibold rounded-lg"
            >
              + Add Med
            </button>
          </div>

          {rxItems.length > 0 && (
            <div className="space-y-2">
              {rxItems.map((it, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs p-2.5 bg-teal-50/50 border border-teal-100 rounded-xl">
                  <span><strong>{it.medicineName}</strong> · {it.dosage} · {it.frequency} · Qty {it.quantity}</span>
                  <button onClick={() => setRxItems((prev) => prev.filter((_, i) => i !== idx))} className="text-rose-600 font-semibold">Remove</button>
                </div>
              ))}
              <div className="flex justify-end gap-2 pt-2">
                <input value={rxNotes} onChange={(e) => setRxNotes(e.target.value)} placeholder="Pharmacist instructions..." className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-xl" />
                <button
                  onClick={() => {
                    const pat = db.patients.find((p) => p.uhid === targetUhid);
                    if (!pat) return;
                    const created = createPrescription({
                      uhid: pat.uhid,
                      patientName: pat.fullName,
                      doctorId: myDoc.id,
                      doctorName: myDoc.name,
                      date: today,
                      items: rxItems,
                      notes: rxNotes || 'Take as directed'
                    });
                    setRxItems([]);
                    setRxNotes('');
                    addToast('Prescription Sent', `${created.id} dispatched to Pharmacy & Patient Portal.`, 'success');
                  }}
                  className="px-5 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-xl"
                >
                  Sign & Send to Pharmacy
                </button>
              </div>
            </div>
          )}
        </div>

        <DataTable
          data={db.prescriptions}
          searchPlaceholder="Search RX ID, Patient..."
          columns={[
            { key: 'id', header: 'RX ID', render: (r) => <span className="font-mono-id font-bold text-xs text-teal-700">{r.id}</span> },
            { key: 'pat', header: 'Patient', render: (r) => <div><div className="font-semibold">{r.patientName}</div><div className="text-xs font-mono-id text-slate-500">{r.uhid}</div></div> },
            { key: 'meds', header: 'Medicines', render: (r) => r.items.map((i) => `${i.medicineName} (x${i.quantity})`).join(', ') },
            { key: 'status', header: 'Pharmacy Status', render: (r) => <StatusBadge status={r.status} /> },
            {
              key: 'act',
              header: 'Print',
              render: (r) => (
                <button onClick={() => setPrintRx(r)} className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-slate-100 rounded-lg">
                  <Printer className="w-3.5 h-3.5" /> Print Rx
                </button>
              )
            }
          ]}
        />

        <PrintableDocumentModal open={!!printRx} onClose={() => setPrintRx(null)} title={`Prescription ${printRx?.id || ''}`}>
          {printRx && (
            <div className="space-y-5 text-sm">
              <div className="flex justify-between border-b border-slate-200 pb-4">
                <div>
                  <h2 className="text-xl font-bold text-teal-700">{db.settings.clinicName}</h2>
                  <p className="text-xs text-slate-500">{printRx.doctorName} · {myDoc.qualification}</p>
                </div>
                <div className="text-right font-mono-id text-xs">
                  <div className="font-bold text-base">{printRx.id}</div>
                  <div>Date: {printRx.date}</div>
                </div>
              </div>
              <div className="text-xs">Patient: <strong>{printRx.patientName}</strong> ({printRx.uhid})</div>
              <div className="space-y-2">
                {printRx.items.map((item, i) => (
                  <div key={i} className="p-3 rounded-xl border border-slate-200 text-xs flex justify-between">
                    <div>
                      <div className="font-bold text-slate-900">{i + 1}. {item.medicineName} ({item.strength})</div>
                      <div className="text-slate-600">{item.dosage} · {item.frequency} · {item.duration} — {item.instructions}</div>
                    </div>
                    <div className="font-semibold">Qty: {item.quantity}</div>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-slate-500 border-t border-slate-200 pt-3">{db.settings.prescriptionFooter}</p>
            </div>
          )}
        </PrintableDocumentModal>
      </div>
    );
  }

  if (subPath === '/labs') {
    const targetUhid = labForm.uhid || db.patients[0]?.uhid || '';
    const targetTestId = labForm.testId || db.labCatalog[0]?.id || '';
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Laboratory Requests & Results Review</h1>
          <p className="text-sm text-slate-500">Order diagnostic tests and review verified laboratory reports.</p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const pat = db.patients.find((p) => p.uhid === targetUhid);
            const tst = db.labCatalog.find((t) => t.id === targetTestId);
            if (!pat || !tst) return;
            const req = createLabRequest({
              uhid: pat.uhid,
              patientName: pat.fullName,
              doctorId: myDoc.id,
              doctorName: myDoc.name,
              testId: tst.id,
              testName: tst.name,
              category: tst.category,
              priority: labForm.priority,
              clinicalInstructions: labForm.clinicalInstructions || tst.instructions,
              normalRange: tst.normalRange,
              unit: tst.unit,
              price: tst.price
            });
            addToast('Lab Request Ordered', `${req.id} sent to Laboratory.`, 'success');
            setLabForm({ uhid: targetUhid, testId: targetTestId, priority: 'Routine', clinicalInstructions: '' });
          }}
          className="bg-white rounded-2xl border border-slate-200/80 p-5 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Patient</label>
            <select value={targetUhid} onChange={(e) => setLabForm({ ...labForm, uhid: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
              {db.patients.map((p) => <option key={p.uhid} value={p.uhid}>{p.fullName} ({p.uhid})</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Diagnostic Test</label>
            <select value={targetTestId} onChange={(e) => setLabForm({ ...labForm, testId: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
              {db.labCatalog.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
            <select value={labForm.priority} onChange={(e) => setLabForm({ ...labForm, priority: e.target.value as 'Routine' | 'Urgent' | 'STAT' })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
              <option value="Routine">Routine</option>
              <option value="Urgent">Urgent</option>
              <option value="STAT">STAT (Emergency)</option>
            </select>
          </div>
          <button type="submit" className="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-xl">
            + Order Lab Test
          </button>
        </form>

        <DataTable
          data={db.labRequests}
          searchPlaceholder="Search LAB ID, Patient, Test..."
          columns={[
            { key: 'id', header: 'Lab ID', render: (l) => <span className="font-mono-id font-bold text-xs text-teal-700">{l.id}</span> },
            { key: 'pat', header: 'Patient', render: (l) => <div><div className="font-semibold">{l.patientName}</div><div className="text-xs font-mono-id text-slate-500">{l.uhid}</div></div> },
            { key: 'tst', header: 'Test', render: (l) => <div><div className="font-medium">{l.testName}</div><div className="text-xs text-slate-500">{l.priority}</div></div> },
            { key: 'res', header: 'Result', render: (l) => l.resultValue ? <span className="font-bold">{l.resultValue} {l.unit}</span> : <span className="text-xs text-slate-400">Pending</span> },
            { key: 'st', header: 'Status', render: (l) => <StatusBadge status={l.resultFlag || l.status} /> }
          ]}
        />
      </div>
    );
  }

  if (subPath === '/followups') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Follow-Up Management</h1>
          <p className="text-sm text-slate-500">Track scheduled follow-up consultations and dispatch patient reminders.</p>
        </div>
        <DataTable
          data={followUps}
          searchPlaceholder="Search patient, diagnosis..."
          columns={[
            { key: 'con', header: 'Consultation', render: (c) => <span className="font-mono-id text-xs font-bold text-teal-700">{c.id}</span> },
            { key: 'pat', header: 'Patient', render: (c) => <div><div className="font-semibold">{c.patientName}</div><div className="text-xs font-mono-id text-slate-500">{c.uhid}</div></div> },
            { key: 'diag', header: 'Diagnosis', render: (c) => c.diagnosis },
            { key: 'dt', header: 'Follow-Up Date', render: (c) => <span className="font-semibold text-teal-700">{c.followUpDate}</span> },
            { key: 'inst', header: 'Instructions', render: (c) => <span className="text-xs text-slate-600">{c.followUpInstructions}</span> },
            {
              key: 'act',
              header: 'Reminder',
              render: (c) => (
                <button
                  onClick={() => {
                    pushNotification({
                      title: 'Follow-Up Reminder',
                      message: `Reminder for ${c.patientName}: Follow-up on ${c.followUpDate} with ${c.doctorName}.`,
                      type: 'info',
                      targetRoles: ['patient', 'receptionist'],
                      targetUhid: c.uhid
                    });
                    addToast('Reminder Sent', `Follow-up reminder sent to ${c.patientName}.`, 'success');
                  }}
                  className="px-2.5 py-1 text-xs font-semibold bg-teal-50 text-teal-700 rounded-lg"
                >
                  Send Reminder
                </button>
              )
            }
          ]}
        />
      </div>
    );
  }

  if (subPath === '/emergency-quick') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Emergency Quick Action</h1>
            <p className="text-sm text-slate-500">Review active emergency triage cases, accept emergency consultations, and update treatment.</p>
          </div>
          <button onClick={() => navigate('/emergency')} className="px-4 py-2 text-xs font-semibold bg-rose-600 text-white rounded-xl">
            Open Full Emergency Dashboard
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeEmergency.map((e) => (
            <div key={e.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <span className="font-mono-id text-xs font-bold text-slate-500">{e.id} · {e.uhid}</span>
                  <h3 className="text-base font-bold text-slate-900">{e.patientName}</h3>
                </div>
                <StatusBadge status={e.triagePriority} />
              </div>
              <p className="text-xs text-slate-600">{e.symptoms}</p>
              <div className="text-xs bg-slate-50 p-2.5 rounded-xl">
                BP {e.vitals.bp} · Pulse {e.vitals.pulse} · SpO2 {e.vitals.spo2} · Bed: <strong>{e.bedNumber || 'Pending'}</strong>
              </div>
              <button
                onClick={() => {
                  setEmgConsultId(e.id);
                  setEmgDiag(e.diagnosis || '');
                  setEmgPlan(e.treatmentPlan || '');
                }}
                className="w-full py-2 text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white rounded-xl"
              >
                Accept & Record Emergency Diagnosis
              </button>
            </div>
          ))}
        </div>

        <Modal open={!!emgConsultId} onClose={() => setEmgConsultId(null)} title={`Emergency Consultation · ${emgConsultId || ''}`} size="md">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateDb(
                (p) => ({
                  ...p,
                  emergencyCases: p.emergencyCases.map((c) =>
                    c.id === emgConsultId
                      ? { ...c, assignedDoctorId: myDoc.id, assignedDoctorName: myDoc.name, diagnosis: emgDiag, treatmentPlan: emgPlan, status: 'In-Consultation' }
                      : c
                  )
                }),
                { action: 'EMERGENCY_CONSULT', module: 'Emergency', details: `${myDoc.name} recorded diagnosis for ${emgConsultId}` }
              );
              addToast('Emergency Consultation Updated', `${emgConsultId} updated.`, 'success');
              setEmgConsultId(null);
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Emergency Diagnosis *</label>
              <input required value={emgDiag} onChange={(e) => setEmgDiag(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Emergency Treatment Plan *</label>
              <textarea required rows={3} value={emgPlan} onChange={(e) => setEmgPlan(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEmgConsultId(null)} className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl">Cancel</button>
              <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 rounded-xl">Save Emergency Notes</button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  // Default Doctor Overview
  return (
    <div className="space-y-6">
      <HeroBanner
        title={`Good Day, ${myDoc.name}`}
        subtitle={`${myDoc.department} · ${myDoc.qualification}. Manage your OPD queue, EMR consultations, prescriptions, and laboratory orders seamlessly.`}
        badge={`Doctor ID: ${myDoc.id}`}
        image="/images/doctor-consult.jpg"
        actions={
          <button onClick={() => navigate('/doctor/emr')} className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-white text-xs font-bold">
            Open EMR Workspace
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Waiting / In-Queue" value={waitingPatients.length} subtitle="Ready for consultation" icon={<Users className="w-5 h-5" />} tone="teal" onClick={() => navigate('/doctor/queue')} />
        <StatCard title="Completed Consults" value={completedCount} subtitle="EMR signed & billed" icon={<CheckCircle2 className="w-5 h-5" />} tone="emerald" />
        <StatCard title="Follow-Ups Scheduled" value={followUps.length} subtitle="Active follow-up plans" icon={<CalendarClock className="w-5 h-5" />} tone="blue" onClick={() => navigate('/doctor/followups')} />
        <StatCard title="Active Emergency Cases" value={activeEmergency.length} subtitle="Trauma & urgent care" icon={<Siren className="w-5 h-5" />} tone="rose" onClick={() => navigate('/doctor/emergency-quick')} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 flex items-center gap-2"><Stethoscope className="w-4 h-4 text-teal-600" /> Today's Waiting Queue</h3>
            <button onClick={() => navigate('/doctor/queue')} className="text-xs font-semibold text-teal-700 hover:underline">Full Queue</button>
          </div>
          {waitingPatients.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No patients currently waiting in queue.</p>
          ) : (
            waitingPatients.map((a) => (
              <div key={a.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    {a.tokenNumber && <span className="font-mono-id text-teal-700 mr-2">[{a.tokenNumber}]</span>}
                    {a.patientName}
                  </div>
                  <div className="text-xs text-slate-500">{a.uhid} · {a.notes}</div>
                </div>
                <button
                  onClick={() => startConsultationFor(a.id, a.uhid)}
                  className="px-3 py-1.5 text-xs font-semibold bg-teal-600 text-white rounded-lg shrink-0"
                >
                  Consult
                </button>
              </div>
            ))
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 flex items-center gap-2"><FlaskConical className="w-4 h-4 text-sky-600" /> Recent Lab Reports</h3>
            <button onClick={() => navigate('/doctor/labs')} className="text-xs font-semibold text-teal-700 hover:underline">Manage Labs</button>
          </div>
          {db.labRequests.slice(0, 4).map((l) => (
            <div key={l.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-slate-900">{l.testName}</div>
                <div className="text-xs text-slate-500">{l.patientName} · {l.resultValue ? `${l.resultValue} ${l.unit}` : l.status}</div>
              </div>
              <StatusBadge status={l.resultFlag || l.status} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
