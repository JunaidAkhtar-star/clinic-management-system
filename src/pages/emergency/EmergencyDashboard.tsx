import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Ambulance as AmbulanceIcon,
  ArrowRightLeft,
  BedDouble,
  CreditCard,
  HeartPulse,
  Plus,
  Siren,
  UserCheck,
  UserPlus
} from 'lucide-react';
import { useClinic } from '../../context/ClinicContext';
import { DataTable, HeroBanner, Modal, StatCard, StatusBadge } from '../../components/ui/CommonUI';
import { EmergencyCase, Patient, TriagePriority } from '../../types/clinic';

export const EmergencyDashboard: React.FC = () => {
  const {
    db,
    updateDb,
    addToast,
    registerPatient,
    mergeTempPatient,
    registerEmergencyCase,
    createLabRequest
  } = useClinic();
  const location = useLocation();
  const navigate = useNavigate();
  const subPath = location.pathname.replace('/emergency', '') || '/';

  // Registration Form
  const [regForm, setRegForm] = useState({
    mode: 'new' as 'new' | 'existing',
    existingUhid: '',
    patientName: '',
    age: 40,
    gender: 'Male' as Patient['gender'],
    isTemporary: true,
    arrivalMode: 'Ambulance' as EmergencyCase['arrivalMode'],
    emergencyContact: '',
    symptoms: '',
    triagePriority: 'RED' as TriagePriority
  });

  // Merge Temp ID modal
  const [mergeTarget, setMergeTarget] = useState<EmergencyCase | null>(null);
  const [mergeForm, setMergeForm] = useState({ name: '', phone: '', gender: 'Male' as Patient['gender'], age: 38 });

  // Triage Modal
  const [triageCase, setTriageCase] = useState<EmergencyCase | null>(null);
  const [triageForm, setTriageForm] = useState({
    bp: '110/70',
    pulse: '98 bpm',
    spo2: '95%',
    temp: '98.8°F',
    respRate: '20/min',
    consciousness: 'Alert' as EmergencyCase['consciousness'],
    painScore: 6,
    triagePriority: 'ORANGE' as TriagePriority
  });

  // Consult / Services Modal
  const [consultCase, setConsultCase] = useState<EmergencyCase | null>(null);
  const [consultForm, setConsultForm] = useState({
    doctorId: '',
    diagnosis: '',
    treatmentPlan: '',
    newProcedure: ''
  });

  // Referral Modal
  const [referCase, setReferCase] = useState<EmergencyCase | null>(null);
  const [referForm, setReferForm] = useState({
    hospital: 'Metro Tertiary Heart & Trauma Institute',
    reason: '',
    ambulanceId: '',
    handoverNotes: ''
  });

  // Ambulance Registration Modal
  const [ambModal, setAmbModal] = useState(false);
  const [ambForm, setAmbForm] = useState({ vehicleNumber: '', type: 'ALS' as 'ALS' | 'BLS' | 'ICU Mobile', driverName: '', driverPhone: '' });

  if (!db) return null;
  const currency = db.settings.currencySymbol;
  const today = new Date().toISOString().split('T')[0];

  const activeCases = db.emergencyCases.filter((e) => !['Discharged', 'Referred'].includes(e.status));
  const criticalCases = activeCases.filter((e) => e.triagePriority === 'RED');
  const urgentCases = activeCases.filter((e) => e.triagePriority === 'ORANGE');
  const admittedCases = db.emergencyCases.filter((e) => e.status === 'Admitted');
  const referredCases = db.emergencyCases.filter((e) => e.status === 'Referred');

  const priorityOrder: Record<TriagePriority, number> = { RED: 1, ORANGE: 2, YELLOW: 3, GREEN: 4 };
  const sortedQueue = [...db.emergencyCases].sort((a, b) => priorityOrder[a.triagePriority] - priorityOrder[b.triagePriority]);

  const handleRegisterEmergency = (e: React.FormEvent) => {
    e.preventDefault();
    let uhid = regForm.existingUhid;
    let name = regForm.patientName;
    let isTemp = false;

    if (regForm.mode === 'existing') {
      const existing = db.patients.find((p) => p.uhid === regForm.existingUhid) || db.patients[0];
      uhid = existing.uhid;
      name = existing.fullName;
      isTemp = !!existing.isTemporary;
    } else {
      const pat = registerPatient({
        isTemporary: regForm.isTemporary,
        fullName: regForm.patientName || 'Unidentified ER Patient',
        dob: '1986-01-01',
        age: regForm.age,
        gender: regForm.gender,
        contactNumber: regForm.emergencyContact || 'Pending',
        email: '',
        address: `Emergency Arrival (${regForm.arrivalMode})`,
        bloodGroup: 'Unknown',
        emergencyContact: regForm.emergencyContact || 'Pending',
        emergencyPhone: regForm.emergencyContact || 'Pending',
        allergies: [],
        chronicConditions: [],
        branchId: 'BR-01'
      });
      uhid = pat.uhid;
      name = pat.fullName;
      isTemp = regForm.isTemporary;
    }

    const availBed = db.wardBeds.find((b) => b.ward === 'Emergency Bay' && b.status === 'Available');
    const created = registerEmergencyCase({
      uhid,
      patientName: name,
      isTemporaryUhid: isTemp,
      arrivalTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      arrivalMode: regForm.arrivalMode,
      emergencyContact: regForm.emergencyContact || 'Pending',
      vitals: { bp: 'Pending', pulse: 'Pending', spo2: 'Pending', temp: 'Pending', respRate: 'Pending' },
      consciousness: 'Alert',
      painScore: 7,
      symptoms: regForm.symptoms,
      triagePriority: regForm.triagePriority,
      status: 'Triage',
      bedNumber: availBed?.bedNumber,
      procedures: [],
      billedAmount: 150
    });

    addToast('Emergency Patient Registered', `${created.id} (${uhid}) prioritized as ${created.triagePriority}.`, 'warning');
    navigate('/emergency/triage');
  };

  const generateEmergencyInvoice = (c: EmergencyCase) => {
    const invId = `INV-2026-${String(db.invoices.length + 1).padStart(3, '0')}`;
    const tax = Number((c.billedAmount * (db.settings.taxRatePercent / 100)).toFixed(2));
    const total = Number((c.billedAmount + tax).toFixed(2));
    updateDb(
      (p) => ({
        ...p,
        invoices: [
          {
            id: invId,
            uhid: c.uhid,
            patientName: c.patientName,
            date: today,
            items: [
              {
                description: `Emergency & Trauma Care (${c.id} · ${c.procedures.join(', ') || 'ER Triage & Consult'})`,
                category: 'Emergency',
                quantity: 1,
                unitPrice: c.billedAmount,
                total: c.billedAmount
              }
            ],
            subtotal: c.billedAmount,
            discount: 0,
            tax,
            totalAmount: total,
            paidAmount: 0,
            balance: total,
            status: 'Pending',
            payments: [],
            branchId: 'BR-01'
          },
          ...p.invoices
        ]
      }),
      { action: 'EMERGENCY_BILLED', module: 'Emergency Billing', details: `Generated ${invId} for ${c.id}` }
    );
    addToast('Emergency Invoice Created', `${invId} generated for ${c.patientName}.`, 'success');
  };

  if (subPath === '/register') {
    const tempCases = db.emergencyCases.filter((c) => c.isTemporaryUhid);
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Emergency Registration & Temporary UHID Merge</h1>
          <p className="text-sm text-slate-500">Admit emergency arrivals immediately with Temporary UHIDs and verify/merge records once identity is confirmed.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleRegisterEmergency} className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
            <h3 className="font-bold text-slate-900 text-sm">Register New Emergency Arrival</h3>
            <div className="flex gap-2">
              <button type="button" onClick={() => setRegForm({ ...regForm, mode: 'new' })} className={`px-3 py-1.5 text-xs font-semibold rounded-xl border ${regForm.mode === 'new' ? 'bg-teal-600 text-white border-teal-600' : 'bg-slate-50 border-slate-200'}`}>
                New / Unknown Patient
              </button>
              <button type="button" onClick={() => setRegForm({ ...regForm, mode: 'existing', existingUhid: db.patients[0]?.uhid || '' })} className={`px-3 py-1.5 text-xs font-semibold rounded-xl border ${regForm.mode === 'existing' ? 'bg-teal-600 text-white border-teal-600' : 'bg-slate-50 border-slate-200'}`}>
                Existing UHID Search
              </button>
            </div>

            {regForm.mode === 'existing' ? (
              <select value={regForm.existingUhid} onChange={(e) => setRegForm({ ...regForm, existingUhid: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
                {db.patients.map((p) => <option key={p.uhid} value={p.uhid}>{p.fullName} ({p.uhid})</option>)}
              </select>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input required placeholder="Patient Name (or Unknown)" value={regForm.patientName} onChange={(e) => setRegForm({ ...regForm, patientName: e.target.value })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl" />
                <input type="number" placeholder="Est. Age" value={regForm.age} onChange={(e) => setRegForm({ ...regForm, age: Number(e.target.value) })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl" />
                <label className="sm:col-span-2 flex items-center gap-2 text-xs text-slate-700">
                  <input type="checkbox" checked={regForm.isTemporary} onChange={(e) => setRegForm({ ...regForm, isTemporary: e.target.checked })} />
                  Generate Temporary UHID (TMP-2026-XXX) for unverified identity
                </label>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select value={regForm.arrivalMode} onChange={(e) => setRegForm({ ...regForm, arrivalMode: e.target.value as EmergencyCase['arrivalMode'] })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl">
                <option value="Ambulance">Ambulance</option>
                <option value="Walk-In">Walk-In</option>
                <option value="Police">Police</option>
                <option value="Referral">Referral</option>
              </select>
              <select value={regForm.triagePriority} onChange={(e) => setRegForm({ ...regForm, triagePriority: e.target.value as TriagePriority })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl">
                <option value="RED">RED — Critical</option>
                <option value="ORANGE">ORANGE — Urgent</option>
                <option value="YELLOW">YELLOW — Less Urgent</option>
                <option value="GREEN">GREEN — Non-Urgent</option>
              </select>
              <input placeholder="Emergency Contact / EMS Info" value={regForm.emergencyContact} onChange={(e) => setRegForm({ ...regForm, emergencyContact: e.target.value })} className="sm:col-span-2 px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              <textarea required rows={3} placeholder="Presenting Symptoms / Trauma Details *" value={regForm.symptoms} onChange={(e) => setRegForm({ ...regForm, symptoms: e.target.value })} className="sm:col-span-2 px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>

            <button type="submit" className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold rounded-xl">
              Register & Assign to ER Triage
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-teal-600" />
              Temporary UHID Verification & Record Merging
            </h3>
            <p className="text-xs text-slate-500">Convert temporary emergency IDs into permanent UHIDs while preserving all lab orders, bills, and clinical records.</p>
            {tempCases.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">No pending temporary UHIDs require verification.</p>
            ) : (
              tempCases.map((c) => (
                <div key={c.id} className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-mono-id text-xs font-bold text-rose-700">{c.uhid} · {c.id}</div>
                    <div className="text-sm font-bold text-slate-900">{c.patientName}</div>
                    <div className="text-xs text-slate-600">{c.symptoms}</div>
                  </div>
                  <button
                    onClick={() => {
                      setMergeTarget(c);
                      setMergeForm({ name: '', phone: '', gender: 'Male', age: 38 });
                    }}
                    className="px-3 py-2 text-xs font-semibold bg-teal-600 text-white rounded-xl shrink-0"
                  >
                    Verify & Merge UHID
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <Modal open={!!mergeTarget} onClose={() => setMergeTarget(null)} title={`Verify Identity & Merge ${mergeTarget?.uhid || ''}`} size="md">
          {mergeTarget && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const permUhid = mergeTempPatient(mergeTarget.uhid, mergeForm.name, mergeForm.phone, mergeForm.gender, mergeForm.age);
                addToast('UHID Merged', `${mergeTarget.uhid} permanently merged into ${permUhid}.`, 'success');
                setMergeTarget(null);
              }}
              className="space-y-3.5"
            >
              <input required placeholder="Verified Full Legal Name *" value={mergeForm.name} onChange={(e) => setMergeForm({ ...mergeForm, name: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              <input required placeholder="Verified Contact Number *" value={mergeForm.phone} onChange={(e) => setMergeForm({ ...mergeForm, phone: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              <div className="grid grid-cols-2 gap-3">
                <input type="number" placeholder="Age" value={mergeForm.age} onChange={(e) => setMergeForm({ ...mergeForm, age: Number(e.target.value) })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl" />
                <select value={mergeForm.gender} onChange={(e) => setMergeForm({ ...mergeForm, gender: e.target.value as Patient['gender'] })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl">
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setMergeTarget(null)} className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl">Cancel</button>
                <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 rounded-xl">Merge to Permanent UHID</button>
              </div>
            </form>
          )}
        </Modal>
      </div>
    );
  }

  if (subPath === '/triage' || subPath === '/queue' || subPath === '/consultation' || subPath === '/services') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {subPath === '/triage'
              ? 'Triage Assessment & Priority Assignment'
              : subPath === '/consultation'
              ? 'Emergency Consultation & Treatment'
              : subPath === '/services'
              ? 'Emergency Services, STAT Labs & Procedures'
              : 'Color-Coded Emergency Queue'}
          </h1>
          <p className="text-sm text-slate-500">RED: Critical · ORANGE: Urgent · YELLOW: Less Urgent · GREEN: Non-Urgent. Live ER coordination.</p>
        </div>

        <DataTable
          data={sortedQueue}
          searchPlaceholder="Search EMG ID, UHID, Patient, Symptoms..."
          columns={[
            { key: 'pri', header: 'Triage', render: (c) => <StatusBadge status={c.triagePriority} /> },
            {
              key: 'pat',
              header: 'Patient & Case',
              render: (c) => (
                <div>
                  <div className="font-semibold text-slate-900">{c.patientName}</div>
                  <div className="text-xs font-mono-id text-slate-500">{c.id} · {c.uhid} · {c.arrivalTime}</div>
                </div>
              )
            },
            { key: 'vit', header: 'Vitals & Consciousness', render: (c) => <div className="text-xs">BP {c.vitals.bp} · HR {c.vitals.pulse} · SpO2 {c.vitals.spo2}<div className="text-slate-500">{c.consciousness} · Pain {c.painScore}/10</div></div> },
            { key: 'bed', header: 'Doctor / Bed', render: (c) => <div className="text-xs"><div>{c.assignedDoctorName || 'Unassigned'}</div><div className="font-mono-id text-teal-700">{c.bedNumber || 'Queue'}</div></div> },
            { key: 'st', header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
            {
              key: 'act',
              header: 'ER Actions',
              render: (c) => (
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => {
                      setTriageCase(c);
                      setTriageForm({
                        ...c.vitals,
                        consciousness: c.consciousness,
                        painScore: c.painScore,
                        triagePriority: c.triagePriority
                      });
                    }}
                    className="px-2 py-1 text-xs font-semibold bg-amber-50 text-amber-800 rounded-lg"
                  >
                    Triage
                  </button>
                  <button
                    onClick={() => {
                      setConsultCase(c);
                      setConsultForm({
                        doctorId: c.assignedDoctorId || db.doctors[0]?.id || '',
                        diagnosis: c.diagnosis || '',
                        treatmentPlan: c.treatmentPlan || '',
                        newProcedure: ''
                      });
                    }}
                    className="px-2 py-1 text-xs font-semibold bg-teal-600 text-white rounded-lg"
                  >
                    Consult / Services
                  </button>
                  <button
                    onClick={() => {
                      const statTest = db.labCatalog.find((t) => t.id === 'TST-5004') || db.labCatalog[0];
                      createLabRequest({
                        uhid: c.uhid,
                        patientName: c.patientName,
                        doctorId: c.assignedDoctorId || 'DOC-1006',
                        doctorName: c.assignedDoctorName || 'Dr. Kabir Malhotra',
                        testId: statTest.id,
                        testName: statTest.name,
                        category: statTest.category,
                        priority: 'STAT',
                        clinicalInstructions: `Emergency STAT order for ${c.id}`,
                        normalRange: statTest.normalRange,
                        unit: statTest.unit,
                        price: statTest.price
                      });
                      addToast('STAT Lab Ordered', `${statTest.name} sent to Lab immediately.`, 'warning');
                    }}
                    className="px-2 py-1 text-xs font-semibold bg-rose-50 text-rose-700 rounded-lg"
                  >
                    STAT Lab
                  </button>
                </div>
              )
            }
          ]}
        />

        {/* Triage Modal */}
        <Modal open={!!triageCase} onClose={() => setTriageCase(null)} title={`Triage Assessment · ${triageCase?.id || ''}`}>
          {triageCase && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateDb(
                  (p) => ({
                    ...p,
                    emergencyCases: p.emergencyCases.map((x) =>
                      x.id === triageCase.id
                        ? {
                            ...x,
                            vitals: { bp: triageForm.bp, pulse: triageForm.pulse, spo2: triageForm.spo2, temp: triageForm.temp, respRate: triageForm.respRate },
                            consciousness: triageForm.consciousness,
                            painScore: Number(triageForm.painScore),
                            triagePriority: triageForm.triagePriority,
                            status: x.status === 'Triage' ? 'In-Queue' : x.status
                          }
                        : x
                    )
                  }),
                  { action: 'TRIAGE_UPDATED', module: 'Emergency Triage', details: `Updated ${triageCase.id} to ${triageForm.triagePriority}` }
                );
                addToast('Triage Updated', `${triageCase.id} assigned priority ${triageForm.triagePriority}.`, 'success');
                setTriageCase(null);
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div><label className="text-[11px] font-semibold">BP</label><input value={triageForm.bp} onChange={(e) => setTriageForm({ ...triageForm, bp: e.target.value })} className="w-full px-2.5 py-1.5 text-sm border rounded-xl" /></div>
                <div><label className="text-[11px] font-semibold">Pulse</label><input value={triageForm.pulse} onChange={(e) => setTriageForm({ ...triageForm, pulse: e.target.value })} className="w-full px-2.5 py-1.5 text-sm border rounded-xl" /></div>
                <div><label className="text-[11px] font-semibold">SpO2</label><input value={triageForm.spo2} onChange={(e) => setTriageForm({ ...triageForm, spo2: e.target.value })} className="w-full px-2.5 py-1.5 text-sm border rounded-xl" /></div>
                <div><label className="text-[11px] font-semibold">Consciousness (AVPU)</label><select value={triageForm.consciousness} onChange={(e) => setTriageForm({ ...triageForm, consciousness: e.target.value as EmergencyCase['consciousness'] })} className="w-full px-2.5 py-1.5 text-sm border rounded-xl"><option>Alert</option><option>Verbal</option><option>Pain</option><option>Unresponsive</option></select></div>
                <div><label className="text-[11px] font-semibold">Pain (1-10)</label><input type="number" min={0} max={10} value={triageForm.painScore} onChange={(e) => setTriageForm({ ...triageForm, painScore: Number(e.target.value) })} className="w-full px-2.5 py-1.5 text-sm border rounded-xl" /></div>
                <div><label className="text-[11px] font-semibold">Priority</label><select value={triageForm.triagePriority} onChange={(e) => setTriageForm({ ...triageForm, triagePriority: e.target.value as TriagePriority })} className="w-full px-2.5 py-1.5 text-sm border rounded-xl"><option value="RED">RED (Critical)</option><option value="ORANGE">ORANGE (Urgent)</option><option value="YELLOW">YELLOW (Less Urgent)</option><option value="GREEN">GREEN (Non-Urgent)</option></select></div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setTriageCase(null)} className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl">Cancel</button>
                <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 rounded-xl">Save Triage</button>
              </div>
            </form>
          )}
        </Modal>

        {/* Consult & Procedures Modal */}
        <Modal open={!!consultCase} onClose={() => setConsultCase(null)} title={`ER Consultation & Procedures · ${consultCase?.id || ''}`}>
          {consultCase && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const doc = db.doctors.find((d) => d.id === consultForm.doctorId);
                updateDb(
                  (p) => ({
                    ...p,
                    emergencyCases: p.emergencyCases.map((x) =>
                      x.id === consultCase.id
                        ? {
                            ...x,
                            assignedDoctorId: doc?.id || x.assignedDoctorId,
                            assignedDoctorName: doc?.name || x.assignedDoctorName,
                            diagnosis: consultForm.diagnosis,
                            treatmentPlan: consultForm.treatmentPlan,
                            procedures: consultForm.newProcedure.trim()
                              ? [...x.procedures, consultForm.newProcedure.trim()]
                              : x.procedures,
                            billedAmount: consultForm.newProcedure.trim() ? x.billedAmount + 85 : x.billedAmount,
                            status: 'In-Consultation'
                          }
                        : x
                    )
                  }),
                  { action: 'ER_CONSULT_SAVED', module: 'Emergency', details: `Updated treatment & procedures for ${consultCase.id}` }
                );
                addToast('ER Consultation Saved', `${consultCase.id} treatment plan updated.`, 'success');
                setConsultCase(null);
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Assign Emergency Physician</label>
                <select value={consultForm.doctorId} onChange={(e) => setConsultForm({ ...consultForm, doctorId: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
                  {db.doctors.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.department})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Emergency Diagnosis *</label>
                <input required value={consultForm.diagnosis} onChange={(e) => setConsultForm({ ...consultForm, diagnosis: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Treatment & Medication Plan *</label>
                <textarea required rows={3} value={consultForm.treatmentPlan} onChange={(e) => setConsultForm({ ...consultForm, treatmentPlan: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Add Procedure (+{currency}85)</label>
                <input value={consultForm.newProcedure} onChange={(e) => setConsultForm({ ...consultForm, newProcedure: e.target.value })} placeholder="e.g. Suturing / Nebulization / Splinting" className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setConsultCase(null)} className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl">Cancel</button>
                <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 rounded-xl">Update ER Record</button>
              </div>
            </form>
          )}
        </Modal>
      </div>
    );
  }

  if (subPath === '/billing') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Emergency Billing & Discharge Settlement</h1>
          <p className="text-sm text-slate-500">Generate emergency invoices (consultation, procedures, labs, meds) and settle discharge.</p>
        </div>

        <DataTable
          data={db.emergencyCases}
          searchPlaceholder="Search EMG ID, Patient..."
          columns={[
            { key: 'id', header: 'Case ID', render: (c) => <span className="font-mono-id font-bold text-xs text-rose-700">{c.id}</span> },
            { key: 'pat', header: 'Patient', render: (c) => <div><div className="font-semibold">{c.patientName}</div><div className="text-xs font-mono-id text-slate-500">{c.uhid}</div></div> },
            { key: 'proc', header: 'Procedures', render: (c) => <span className="text-xs">{c.procedures.join(', ') || 'Initial Triage'}</span> },
            { key: 'amt', header: 'ER Charges', render: (c) => <span className="font-bold">{currency}{c.billedAmount.toFixed(2)}</span> },
            { key: 'st', header: 'Case Status', render: (c) => <StatusBadge status={c.status} /> },
            {
              key: 'act',
              header: 'Actions',
              render: (c) => (
                <div className="flex gap-1.5">
                  <button onClick={() => generateEmergencyInvoice(c)} className="px-2.5 py-1 text-xs font-semibold bg-teal-600 text-white rounded-lg">
                    Generate Invoice
                  </button>
                  {c.status !== 'Discharged' && (
                    <button
                      onClick={() => {
                        updateDb((p) => ({
                          ...p,
                          emergencyCases: p.emergencyCases.map((x) => (x.id === c.id ? { ...x, status: 'Discharged' } : x)),
                          wardBeds: p.wardBeds.map((b) => (b.patientUhid === c.uhid ? { ...b, status: 'Available', patientUhid: undefined, patientName: undefined } : b))
                        }));
                        addToast('Patient Discharged', `${c.patientName} discharged & bed freed.`, 'success');
                      }}
                      className="px-2.5 py-1 text-xs font-semibold bg-emerald-50 text-emerald-700 rounded-lg"
                    >
                      Discharge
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

  if (subPath === '/ambulances') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Ambulance Fleet Management</h1>
            <p className="text-sm text-slate-500">Register emergency vehicles, monitor driver status, and dispatch ambulances.</p>
          </div>
          <button onClick={() => setAmbModal(true)} className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-600 text-white text-sm font-semibold rounded-xl">
            <Plus className="w-4 h-4" /> Register Ambulance
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {db.ambulances.map((a) => (
            <div key={a.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <span className="font-mono-id text-xs font-bold text-teal-700">{a.id} · {a.type}</span>
                  <h3 className="text-base font-bold text-slate-900">{a.vehicleNumber}</h3>
                </div>
                <StatusBadge status={a.status} />
              </div>
              <div className="text-xs text-slate-600">
                <div>Driver: <strong>{a.driverName}</strong></div>
                <div>Contact: {a.driverPhone}</div>
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => {
                    const next = a.status === 'Available' ? 'Dispatched' : 'Available';
                    updateDb((p) => ({
                      ...p,
                      ambulances: p.ambulances.map((x) => (x.id === a.id ? { ...x, status: next } : x))
                    }));
                    addToast('Ambulance Status Updated', `${a.vehicleNumber} is now ${next}.`, 'info');
                  }}
                  className="w-full py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl"
                >
                  {a.status === 'Available' ? 'Dispatch Vehicle' : 'Mark Available'}
                </button>
              </div>
            </div>
          ))}
        </div>

        <Modal open={ambModal} onClose={() => setAmbModal(false)} title="Register New Ambulance" size="md">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const id = `AMB-0${db.ambulances.length + 1}`;
              updateDb((p) => ({ ...p, ambulances: [...p.ambulances, { id, ...ambForm, status: 'Available' }] }));
              addToast('Ambulance Registered', `${ambForm.vehicleNumber} added to fleet.`, 'success');
              setAmbModal(false);
            }}
            className="space-y-3"
          >
            <input required placeholder="Vehicle Number (e.g. MC-EMS-104)" value={ambForm.vehicleNumber} onChange={(e) => setAmbForm({ ...ambForm, vehicleNumber: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl" />
            <select value={ambForm.type} onChange={(e) => setAmbForm({ ...ambForm, type: e.target.value as 'ALS' | 'BLS' | 'ICU Mobile' })} className="w-full px-3 py-2 text-sm border rounded-xl">
              <option value="ICU Mobile">ICU Mobile</option>
              <option value="ALS">Advanced Life Support (ALS)</option>
              <option value="BLS">Basic Life Support (BLS)</option>
            </select>
            <input required placeholder="Driver Name" value={ambForm.driverName} onChange={(e) => setAmbForm({ ...ambForm, driverName: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl" />
            <input required placeholder="Driver Phone" value={ambForm.driverPhone} onChange={(e) => setAmbForm({ ...ambForm, driverPhone: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setAmbModal(false)} className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl">Cancel</button>
              <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 rounded-xl">Register</button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  if (subPath === '/admissions') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Ward, ICU & Bed Admission Management</h1>
          <p className="text-sm text-slate-500">Live bed occupancy across Emergency Bay, ICU, General Ward, and Private Suites.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {db.wardBeds.map((bed) => (
            <div key={bed.id} className={`rounded-2xl border p-4 space-y-2.5 ${bed.status === 'Occupied' ? 'bg-rose-50/40 border-rose-200' : 'bg-white border-slate-200'}`}>
              <div className="flex items-center justify-between">
                <span className="font-mono-id font-bold text-sm text-slate-900">{bed.bedNumber}</span>
                <StatusBadge status={bed.status} />
              </div>
              <div className="text-xs font-medium text-teal-700">{bed.ward}</div>
              {bed.status === 'Occupied' ? (
                <div className="text-xs text-slate-700 pt-1 border-t border-slate-200/70">
                  <div className="font-bold">{bed.patientName}</div>
                  <div className="font-mono-id text-slate-500">{bed.patientUhid}</div>
                  <button
                    onClick={() => {
                      updateDb((p) => ({
                        ...p,
                        wardBeds: p.wardBeds.map((b) => (b.id === bed.id ? { ...b, status: 'Available', patientUhid: undefined, patientName: undefined } : b))
                      }));
                      addToast('Bed Released', `${bed.bedNumber} is now Available.`, 'info');
                    }}
                    className="mt-2 w-full py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg"
                  >
                    Release Bed
                  </button>
                </div>
              ) : (
                <div className="pt-1">
                  {activeCases[0] && (
                    <button
                      onClick={() => {
                        const target = activeCases[0];
                        updateDb((p) => ({
                          ...p,
                          wardBeds: p.wardBeds.map((b) =>
                            b.id === bed.id ? { ...b, status: 'Occupied', patientUhid: target.uhid, patientName: target.patientName, admittedAt: today } : b
                          ),
                          emergencyCases: p.emergencyCases.map((c) =>
                            c.id === target.id ? { ...c, status: 'Admitted', bedNumber: bed.bedNumber } : c
                          )
                        }));
                        addToast('Patient Admitted', `${target.patientName} admitted to ${bed.bedNumber} (${bed.ward}).`, 'success');
                      }}
                      className="w-full py-1.5 text-xs font-semibold bg-teal-600 text-white rounded-lg"
                    >
                      Admit {activeCases[0].id}
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (subPath === '/referrals') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">External Referrals & Hospital Transfers</h1>
          <p className="text-sm text-slate-500">Coordinate ambulance transfers, receiving hospital details, and medical handover documentation.</p>
        </div>

        <DataTable
          data={db.emergencyCases}
          searchPlaceholder="Search case ID, patient..."
          columns={[
            { key: 'id', header: 'Case ID', render: (c) => <span className="font-mono-id font-bold text-xs text-rose-700">{c.id}</span> },
            { key: 'pat', header: 'Patient', render: (c) => c.patientName },
            { key: 'st', header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
            { key: 'ref', header: 'Receiving Hospital', render: (c) => c.referralHospital || '—' },
            {
              key: 'act',
              header: 'Transfer Action',
              render: (c) =>
                c.status !== 'Referred' ? (
                  <button
                    onClick={() => {
                      setReferCase(c);
                      setReferForm({
                        hospital: 'Metro Tertiary Heart & Trauma Institute',
                        reason: 'Requires specialized neurosurgical / tertiary intervention',
                        ambulanceId: db.ambulances.find((a) => a.status === 'Available')?.id || db.ambulances[0]?.id || '',
                        handoverNotes: `Vitals BP ${c.vitals.bp}, HR ${c.vitals.pulse}, SpO2 ${c.vitals.spo2}`
                      });
                    }}
                    className="px-3 py-1 text-xs font-semibold bg-teal-600 text-white rounded-lg"
                  >
                    Initiate Referral
                  </button>
                ) : (
                  <span className="text-xs text-emerald-700 font-semibold">Transferred</span>
                )
            }
          ]}
        />

        <Modal open={!!referCase} onClose={() => setReferCase(null)} title={`Referral & Transfer · ${referCase?.id || ''}`}>
          {referCase && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateDb(
                  (p) => ({
                    ...p,
                    emergencyCases: p.emergencyCases.map((x) =>
                      x.id === referCase.id
                        ? {
                            ...x,
                            status: 'Referred',
                            referralHospital: referForm.hospital,
                            referralReason: referForm.reason,
                            ambulanceId: referForm.ambulanceId,
                            handoverNotes: referForm.handoverNotes
                          }
                        : x
                    ),
                    ambulances: p.ambulances.map((a) =>
                      a.id === referForm.ambulanceId ? { ...a, status: 'Dispatched', currentCaseId: referCase.id } : a
                    )
                  }),
                  { action: 'PATIENT_REFERRED', module: 'Emergency Referral', details: `Transferred ${referCase.id} to ${referForm.hospital}` }
                );
                addToast('Referral Completed', `${referCase.patientName} assigned ambulance & transferred.`, 'success');
                setReferCase(null);
              }}
              className="space-y-4"
            >
              <input required placeholder="Receiving Hospital *" value={referForm.hospital} onChange={(e) => setReferForm({ ...referForm, hospital: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl" />
              <input required placeholder="Transfer Reason *" value={referForm.reason} onChange={(e) => setReferForm({ ...referForm, reason: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl" />
              <select value={referForm.ambulanceId} onChange={(e) => setReferForm({ ...referForm, ambulanceId: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl">
                {db.ambulances.map((a) => <option key={a.id} value={a.id}>{a.vehicleNumber} ({a.type}) — {a.status}</option>)}
              </select>
              <textarea rows={3} placeholder="Medical Handover Summary" value={referForm.handoverNotes} onChange={(e) => setReferForm({ ...referForm, handoverNotes: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-xl" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setReferCase(null)} className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl">Cancel</button>
                <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 rounded-xl">Confirm Transfer</button>
              </div>
            </form>
          )}
        </Modal>
      </div>
    );
  }

  if (subPath === '/reports') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Emergency & Trauma Reports</h1>
          <p className="text-sm text-slate-500">Summary of daily emergency cases, triage severity, admissions, referrals, and ER revenue.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total ER Cases" value={db.emergencyCases.length} icon={<Siren className="w-5 h-5" />} tone="rose" />
          <StatCard title="Critical (RED)" value={criticalCases.length} icon={<HeartPulse className="w-5 h-5" />} tone="rose" />
          <StatCard title="Admissions / Referrals" value={`${admittedCases.length} / ${referredCases.length}`} icon={<BedDouble className="w-5 h-5" />} tone="blue" />
          <StatCard title="Emergency Revenue" value={`${currency}${db.emergencyCases.reduce((s, e) => s + e.billedAmount, 0)}`} icon={<CreditCard className="w-5 h-5" />} tone="emerald" />
        </div>
      </div>
    );
  }

  // Default Emergency Overview
  return (
    <div className="space-y-6">
      <HeroBanner
        title="24/7 Emergency & Trauma Command Center"
        subtitle="Rapid RED/ORANGE/YELLOW/GREEN triage, Temporary UHID intake & merging, ER bay & ICU admissions, and ambulance coordination."
        badge="Emergency & Trauma"
        image="/images/emergency-care.jpg"
        actions={
          <>
            <button onClick={() => navigate('/emergency/register')} className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold">
              + Register Emergency Patient
            </button>
            <button onClick={() => navigate('/emergency/triage')} className="px-4 py-2 rounded-xl bg-white text-slate-900 text-xs font-bold">
              Open Triage Queue
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Active Emergency Cases" value={activeCases.length} subtitle={`${db.emergencyCases.length} total logged`} icon={<Siren className="w-5 h-5" />} tone="rose" />
        <StatCard title="Critical (RED) / Urgent" value={`${criticalCases.length} / ${urgentCases.length}`} subtitle="Immediate physician attention" icon={<HeartPulse className="w-5 h-5" />} tone="rose" onClick={() => navigate('/emergency/queue')} />
        <StatCard title="Available Ward / ER Beds" value={db.wardBeds.filter((b) => b.status === 'Available').length} subtitle={`of ${db.wardBeds.length} total beds`} icon={<BedDouble className="w-5 h-5" />} tone="blue" onClick={() => navigate('/emergency/admissions')} />
        <StatCard title="Ambulances Ready" value={db.ambulances.filter((a) => a.status === 'Available').length} subtitle={`${db.ambulances.filter((a) => a.status === 'Dispatched').length} dispatched`} icon={<AmbulanceIcon className="w-5 h-5" />} tone="teal" onClick={() => navigate('/emergency/ambulances')} />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
        <h3 className="font-bold text-slate-900 flex items-center gap-2"><Activity className="w-4 h-4 text-rose-600" /> Live Triage Board (Priority Sorted)</h3>
        {sortedQueue.map((c) => (
          <div key={c.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <StatusBadge status={c.triagePriority} />
                <span className="font-bold text-slate-900 text-sm">{c.patientName}</span>
                <span className="font-mono-id text-xs text-slate-500">({c.uhid})</span>
              </div>
              <p className="text-xs text-slate-600 mt-1">{c.symptoms} · Vitals: BP {c.vitals.bp}, HR {c.vitals.pulse}, SpO2 {c.vitals.spo2}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono-id font-semibold text-teal-700">{c.bedNumber || 'Triage'}</span>
              <StatusBadge status={c.status} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
