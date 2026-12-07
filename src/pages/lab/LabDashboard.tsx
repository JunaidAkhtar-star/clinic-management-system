import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardList,
  FileCheck2,
  FlaskConical,
  Microscope,
  Plus,
  Printer,
  TestTube2
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useClinic } from '../../context/ClinicContext';
import {
  DataTable,
  HeroBanner,
  Modal,
  PrintableDocumentModal,
  StatCard,
  StatusBadge
} from '../../components/ui/CommonUI';
import { LabRequest } from '../../types/clinic';

export const LabDashboard: React.FC = () => {
  const { db, currentUser, updateDb, addToast } = useClinic();
  const location = useLocation();
  const navigate = useNavigate();
  const subPath = location.pathname.replace('/lab', '') || '/';

  const [testModal, setTestModal] = useState(false);
  const [testForm, setTestForm] = useState({
    name: '',
    category: 'Biochemistry',
    price: 50,
    sampleType: 'Serum',
    instructions: 'Standard collection',
    normalRange: '10 - 50',
    unit: 'U/L'
  });

  const [resultModal, setResultModal] = useState<LabRequest | null>(null);
  const [resultVal, setResultVal] = useState('');
  const [resultFlag, setResultFlag] = useState<'Normal' | 'Abnormal' | 'Critical'>('Normal');
  const [observations, setObservations] = useState('');
  const [reportFileName, setReportFileName] = useState('');

  const [printReport, setPrintReport] = useState<LabRequest | null>(null);

  if (!db || !currentUser) return null;
  const currency = db.settings.currencySymbol;
  const today = new Date().toISOString().split('T')[0];

  const pendingTests = db.labRequests.filter((l) => l.status === 'Requested');
  const samplesCollected = db.labRequests.filter((l) => l.status === 'Sample Collected');
  const inProgress = db.labRequests.filter((l) => l.status === 'In Progress');
  const completedOrApproved = db.labRequests.filter((l) => l.status === 'Completed' || l.status === 'Approved');

  const categoryCounts = Object.entries(
    db.labRequests.reduce<Record<string, number>>((acc, r) => {
      acc[r.category] = (acc[r.category] || 0) + 1;
      return acc;
    }, {})
  ).map(([category, count]) => ({ category, count }));

  const collectSample = (req: LabRequest) => {
    const sampleId = `SMP-${9000 + db.labRequests.filter((r) => r.sampleId).length + 1}`;
    updateDb(
      (p) => ({
        ...p,
        labRequests: p.labRequests.map((l) =>
          l.id === req.id
            ? { ...l, sampleId, sampleStatus: 'Verified', sampleCollectedAt: today, status: 'Sample Collected' }
            : l
        )
      }),
      { action: 'SAMPLE_COLLECTED', module: 'Laboratory', details: `Collected & verified ${sampleId} for ${req.id}` }
    );
    addToast('Sample Collected', `Sample ID ${sampleId} assigned to ${req.id}.`, 'success');
  };

  const approveReport = (req: LabRequest) => {
    updateDb(
      (p) => ({
        ...p,
        labRequests: p.labRequests.map((l) =>
          l.id === req.id
            ? { ...l, status: 'Approved', verifiedBy: currentUser.name, approvedAt: today }
            : l
        ),
        notifications: [
          {
            id: `NTF-${Date.now().toString().slice(-5)}`,
            title: `Lab Report Ready: ${req.testName}`,
            message: `${req.id} for ${req.patientName} is verified and ready to view.`,
            type: req.resultFlag === 'Critical' ? 'critical' : 'success',
            targetRoles: ['doctor', 'patient'],
            targetUhid: req.uhid,
            linkPath: '/patient/labs',
            timestamp: 'Just now',
            readBy: []
          },
          ...p.notifications
        ]
      }),
      { action: 'LAB_REPORT_APPROVED', module: 'Laboratory', details: `Approved ${req.id} and sent to Doctor & Patient` }
    );
    addToast('Report Approved & Sent', `${req.id} sent to Doctor and Patient Portal.`, 'success');
  };

  if (subPath === '/catalog') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Diagnostic Test Directory</h1>
            <p className="text-sm text-slate-500">Manage laboratory test catalog, sample requirements, pricing, and normal reference ranges.</p>
          </div>
          <button onClick={() => setTestModal(true)} className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-600 text-white text-sm font-semibold rounded-xl">
            <Plus className="w-4 h-4" /> Add Test
          </button>
        </div>

        <DataTable
          data={db.labCatalog}
          searchPlaceholder="Search test name, category..."
          columns={[
            { key: 'id', header: 'Test ID', render: (t) => <span className="font-mono-id font-bold text-xs text-teal-700">{t.id}</span> },
            { key: 'name', header: 'Test Name', render: (t) => <div><div className="font-semibold">{t.name}</div><div className="text-xs text-slate-500">{t.category}</div></div> },
            { key: 'smp', header: 'Sample Type', render: (t) => t.sampleType },
            { key: 'rng', header: 'Normal Range', render: (t) => <span className="font-mono-id text-xs">{t.normalRange} {t.unit}</span> },
            { key: 'prc', header: 'Price', render: (t) => <span className="font-bold">{currency}{t.price}</span> }
          ]}
        />

        <Modal open={testModal} onClose={() => setTestModal(false)} title="Add Laboratory Test">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const id = `TST-${5000 + db.labCatalog.length + 1}`;
              updateDb((p) => ({ ...p, labCatalog: [...p.labCatalog, { id, ...testForm }] }));
              addToast('Test Added', `${testForm.name} added to catalog.`, 'success');
              setTestModal(false);
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <input required placeholder="Test Name *" value={testForm.name} onChange={(e) => setTestForm({ ...testForm, name: e.target.value })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              <input required placeholder="Category" value={testForm.category} onChange={(e) => setTestForm({ ...testForm, category: e.target.value })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              <input required placeholder="Sample Type" value={testForm.sampleType} onChange={(e) => setTestForm({ ...testForm, sampleType: e.target.value })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              <input required type="number" placeholder="Price" value={testForm.price} onChange={(e) => setTestForm({ ...testForm, price: Number(e.target.value) })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              <input required placeholder="Normal Range" value={testForm.normalRange} onChange={(e) => setTestForm({ ...testForm, normalRange: e.target.value })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              <input required placeholder="Unit" value={testForm.unit} onChange={(e) => setTestForm({ ...testForm, unit: e.target.value })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setTestModal(false)} className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl">Cancel</button>
              <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 rounded-xl">Save Test</button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  if (subPath === '/requests' || subPath === '/samples' || subPath === '/processing' || subPath === '/reports-mgmt') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {subPath === '/samples'
              ? 'Sample Collection & Verification'
              : subPath === '/processing'
              ? 'Test Processing & Result Entry'
              : subPath === '/reports-mgmt'
              ? 'Lab Report Approval & Distribution'
              : 'Laboratory Test Requests'}
          </h1>
          <p className="text-sm text-slate-500">End-to-end diagnostic workflow: Request → Sample Collection → Result Entry → Verification & Distribution.</p>
        </div>

        <DataTable
          data={db.labRequests}
          searchPlaceholder="Search LAB ID, Patient, UHID, Test..."
          columns={[
            { key: 'id', header: 'Lab ID', render: (l) => <span className="font-mono-id font-bold text-xs text-teal-700">{l.id}</span> },
            { key: 'pat', header: 'Patient & Doctor', render: (l) => <div><div className="font-semibold">{l.patientName}</div><div className="text-xs text-slate-500">{l.uhid} · {l.doctorName}</div></div> },
            { key: 'tst', header: 'Test & Priority', render: (l) => <div><div className="font-medium">{l.testName}</div><div className="text-xs text-slate-500">{l.priority} · Sample: {l.sampleId || 'Pending'}</div></div> },
            { key: 'res', header: 'Result', render: (l) => l.resultValue ? <span className="font-bold">{l.resultValue} {l.unit}</span> : <span className="text-xs text-slate-400">Ref: {l.normalRange}</span> },
            { key: 'st', header: 'Status', render: (l) => <StatusBadge status={l.resultFlag || l.status} /> },
            {
              key: 'act',
              header: 'Workflow Action',
              render: (l) => (
                <div className="flex flex-wrap gap-1.5">
                  {l.status === 'Requested' && (
                    <button onClick={() => collectSample(l)} className="px-2.5 py-1 text-xs font-semibold bg-sky-600 text-white rounded-lg">
                      Collect Sample
                    </button>
                  )}
                  {(l.status === 'Sample Collected' || l.status === 'In Progress') && (
                    <button
                      onClick={() => {
                        setResultModal(l);
                        setResultVal(l.resultValue || '');
                        setResultFlag(l.resultFlag || 'Normal');
                        setObservations(l.observations || '');
                        setReportFileName(l.reportFileName || `${l.id}-Report.pdf`);
                      }}
                      className="px-2.5 py-1 text-xs font-semibold bg-teal-600 text-white rounded-lg"
                    >
                      Enter Results
                    </button>
                  )}
                  {l.status === 'Completed' && (
                    <button onClick={() => approveReport(l)} className="px-2.5 py-1 text-xs font-semibold bg-emerald-600 text-white rounded-lg">
                      Verify & Approve
                    </button>
                  )}
                  {l.status === 'Approved' && (
                    <button onClick={() => setPrintReport(l)} className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-slate-100 rounded-lg">
                      <Printer className="w-3.5 h-3.5" /> Report
                    </button>
                  )}
                </div>
              )
            }
          ]}
        />

        <Modal open={!!resultModal} onClose={() => setResultModal(null)} title={`Enter Lab Results · ${resultModal?.id || ''}`} subtitle={resultModal?.testName}>
          {resultModal && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateDb(
                  (p) => ({
                    ...p,
                    labRequests: p.labRequests.map((l) =>
                      l.id === resultModal.id
                        ? { ...l, status: 'Completed', resultValue: resultVal, resultFlag, observations, reportFileName }
                        : l
                    )
                  }),
                  { action: 'LAB_RESULT_ENTERED', module: 'Laboratory', details: `Entered results for ${resultModal.id}: ${resultVal} (${resultFlag})` }
                );
                addToast('Results Saved', `${resultModal.id} ready for verification.`, 'success');
                setResultModal(null);
              }}
              className="space-y-4"
            >
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                Reference Range: <strong>{resultModal.normalRange} {resultModal.unit}</strong>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Measured Value *</label>
                  <input required value={resultVal} onChange={(e) => setResultVal(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Result Interpretation Flag</label>
                  <select value={resultFlag} onChange={(e) => setResultFlag(e.target.value as 'Normal' | 'Abnormal' | 'Critical')} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
                    <option value="Normal">Normal</option>
                    <option value="Abnormal">Abnormal</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Pathologist Observations</label>
                <textarea rows={3} value={observations} onChange={(e) => setObservations(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Report Document Filename</label>
                <input value={reportFileName} onChange={(e) => setReportFileName(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setResultModal(null)} className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl">Cancel</button>
                <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 rounded-xl">Save Results</button>
              </div>
            </form>
          )}
        </Modal>

        <PrintableDocumentModal open={!!printReport} onClose={() => setPrintReport(null)} title={`Laboratory Report · ${printReport?.id || ''}`}>
          {printReport && (
            <div className="space-y-5 text-sm">
              <div className="flex justify-between border-b border-slate-200 pb-4">
                <div>
                  <h2 className="text-xl font-bold text-teal-700">{db.settings.clinicName} — Pathology Lab</h2>
                  <p className="text-xs text-slate-500">NABL & ISO Compliant Diagnostic Center</p>
                </div>
                <div className="text-right font-mono-id text-xs">
                  <div className="font-bold text-base">{printReport.id}</div>
                  <div>Sample: {printReport.sampleId}</div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-xl">
                <div>Patient: <strong>{printReport.patientName}</strong> ({printReport.uhid})</div>
                <div>Ordered By: <strong>{printReport.doctorName}</strong></div>
                <div>Test: <strong>{printReport.testName}</strong></div>
                <div>Approved: <strong>{printReport.approvedAt}</strong> by {printReport.verifiedBy}</div>
              </div>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2">Parameter</th>
                    <th className="py-2">Observed Value</th>
                    <th className="py-2">Normal Reference</th>
                    <th className="py-2">Flag</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="py-2.5 font-semibold">{printReport.testName}</td>
                    <td className="py-2.5 font-bold text-slate-900">{printReport.resultValue} {printReport.unit}</td>
                    <td className="py-2.5">{printReport.normalRange} {printReport.unit}</td>
                    <td className="py-2.5"><StatusBadge status={printReport.resultFlag || 'Normal'} /></td>
                  </tr>
                </tbody>
              </table>
              {printReport.observations && <div className="text-xs text-slate-700"><strong>Clinical Remarks:</strong> {printReport.observations}</div>}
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
          <h1 className="text-2xl font-bold text-slate-900">Laboratory Billing</h1>
          <p className="text-sm text-slate-500">Generate lab invoices for unbilled tests and track payment status.</p>
        </div>

        <DataTable
          data={db.labRequests}
          searchPlaceholder="Search LAB ID, Patient..."
          columns={[
            { key: 'id', header: 'Lab ID', render: (l) => <span className="font-mono-id font-bold text-xs text-teal-700">{l.id}</span> },
            { key: 'pat', header: 'Patient', render: (l) => <div><div className="font-semibold">{l.patientName}</div><div className="text-xs font-mono-id text-slate-500">{l.uhid}</div></div> },
            { key: 'tst', header: 'Test', render: (l) => l.testName },
            { key: 'prc', header: 'Fee', render: (l) => <span className="font-bold">{currency}{l.price.toFixed(2)}</span> },
            { key: 'bill', header: 'Billing Status', render: (l) => <StatusBadge status={l.billed ? 'Paid' : 'Pending'} /> },
            {
              key: 'act',
              header: 'Action',
              render: (l) =>
                !l.billed ? (
                  <button
                    onClick={() => {
                      const invId = `INV-2026-${String(db.invoices.length + 1).padStart(3, '0')}`;
                      const tax = Number((l.price * (db.settings.taxRatePercent / 100)).toFixed(2));
                      const total = Number((l.price + tax).toFixed(2));
                      updateDb(
                        (p) => ({
                          ...p,
                          labRequests: p.labRequests.map((x) => (x.id === l.id ? { ...x, billed: true } : x)),
                          invoices: [
                            {
                              id: invId,
                              uhid: l.uhid,
                              patientName: l.patientName,
                              date: today,
                              items: [{ description: `${l.testName} (${l.id})`, category: 'Laboratory', quantity: 1, unitPrice: l.price, total: l.price }],
                              subtotal: l.price,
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
                        { action: 'LAB_BILLED', module: 'Lab Billing', details: `Generated ${invId} for ${l.id}` }
                      );
                      addToast('Lab Bill Generated', `Invoice ${invId} created for ${l.patientName}.`, 'success');
                    }}
                    className="px-3 py-1 text-xs font-semibold bg-teal-600 text-white rounded-lg"
                  >
                    Generate Lab Bill
                  </button>
                ) : (
                  <span className="text-xs text-emerald-700 font-semibold">Billed</span>
                )
            }
          ]}
        />
      </div>
    );
  }

  if (subPath === '/analytics') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Laboratory Analytics & Category Reports</h1>
          <p className="text-sm text-slate-500">Test volume by diagnostic category and completion throughput.</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
          <h3 className="font-bold text-slate-900 mb-4">Tests by Category</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryCounts}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="category" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#0d9488" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    );
  }

  // Default Laboratory Overview
  return (
    <div className="space-y-6">
      <HeroBanner
        title="Pathology & Clinical Diagnostics Lab"
        subtitle="Manage sample collection barcodes, analyzer test processing, normal-range flagging, report verification, and laboratory billing."
        badge="Laboratory Operations"
        image="/images/lab-diagnostics.jpg"
        actions={
          <button onClick={() => navigate('/lab/processing')} className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-white text-xs font-bold">
            Open Test Processing
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Test Requests" value={db.labRequests.length} subtitle={`${pendingTests.length} pending collection`} icon={<ClipboardList className="w-5 h-5" />} tone="teal" onClick={() => navigate('/lab/requests')} />
        <StatCard title="Samples Collected" value={samplesCollected.length} subtitle="Ready for analysis" icon={<TestTube2 className="w-5 h-5" />} tone="blue" onClick={() => navigate('/lab/samples')} />
        <StatCard title="Tests In Progress" value={inProgress.length} subtitle="Awaiting result entry" icon={<FlaskConical className="w-5 h-5" />} tone="amber" onClick={() => navigate('/lab/processing')} />
        <StatCard title="Completed / Approved" value={completedOrApproved.length} subtitle="Reports published" icon={<CheckCircle2 className="w-5 h-5" />} tone="emerald" onClick={() => navigate('/lab/reports-mgmt')} />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900 flex items-center gap-2"><Microscope className="w-4 h-4 text-teal-600" /> Priority Diagnostic Queue</h3>
          <button onClick={() => navigate('/lab/requests')} className="text-xs font-semibold text-teal-700 hover:underline">View All Requests</button>
        </div>
        {db.labRequests.map((l) => (
          <div key={l.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold text-slate-900">{l.id} · {l.testName}</div>
              <div className="text-xs text-slate-500">{l.patientName} ({l.uhid}) · Ordered by {l.doctorName}</div>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={l.priority} />
              <StatusBadge status={l.status} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
