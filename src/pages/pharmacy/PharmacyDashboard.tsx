import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Boxes,
  CalendarX2,
  DollarSign,
  FileText,
  PackageCheck,
  Pill,
  Plus,
  Truck
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useClinic } from '../../context/ClinicContext';
import { DataTable, HeroBanner, Modal, StatCard, StatusBadge } from '../../components/ui/CommonUI';
import { Medicine } from '../../types/clinic';

export const PharmacyDashboard: React.FC = () => {
  const { db, updateDb, addToast, dispensePrescription } = useClinic();
  const location = useLocation();
  const navigate = useNavigate();
  const subPath = location.pathname.replace('/pharmacy', '') || '/';

  const [medModal, setMedModal] = useState(false);
  const [medForm, setMedForm] = useState({
    genericName: '',
    brandName: '',
    category: 'Cardiovascular',
    manufacturer: '',
    strength: '500 mg',
    dosageForm: 'Tablet',
    unitPrice: 1.5,
    stockQty: 100,
    reorderLevel: 40,
    batchNumber: 'BCH-2605A',
    expiryDate: '2027-12-31',
    rackLocation: 'Rack A-05'
  });

  const [stockModalMed, setStockModalMed] = useState<Medicine | null>(null);
  const [stockDelta, setStockDelta] = useState(50);
  const [stockReason, setStockReason] = useState('Routine replenishment');

  const [poModal, setPoModal] = useState(false);
  const [poSupplierId, setPoSupplierId] = useState('');
  const [poMedId, setPoMedId] = useState('');
  const [poQty, setPoQty] = useState(100);

  const [supModal, setSupModal] = useState(false);
  const [supForm, setSupForm] = useState({ name: '', contactPerson: '', phone: '', email: '', address: '' });

  if (!db) return null;
  const currency = db.settings.currencySymbol;
  const today = new Date().toISOString().split('T')[0];

  const getMedStatus = (m: Medicine) => {
    const expTime = new Date(m.expiryDate).getTime();
    const now = Date.now();
    if (expTime < now) return 'Expired';
    if (m.stockQty === 0) return 'Out of Stock';
    if (m.stockQty <= m.reorderLevel) return 'Low Stock';
    if (expTime - now < 60 * 86400000) return 'Expiring Soon';
    return 'In Stock';
  };

  const lowStockMeds = db.medicines.filter((m) => m.stockQty <= m.reorderLevel);
  const outOfStock = db.medicines.filter((m) => m.stockQty === 0);
  const expiringOrExpired = db.medicines.filter((m) => new Date(m.expiryDate).getTime() - Date.now() < 60 * 86400000);
  const pendingRx = db.prescriptions.filter((p) => p.status !== 'Dispensed');
  const pharmacySales = db.invoices
    .flatMap((i) => i.items)
    .filter((it) => it.category === 'Pharmacy')
    .reduce((s, it) => s + it.total, 0);

  const stockChartData = db.medicines.map((m) => ({
    name: m.brandName.split(' ')[0],
    stock: m.stockQty,
    reorder: m.reorderLevel
  }));

  if (subPath === '/medicines') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Medicine Directory</h1>
            <p className="text-sm text-slate-500">Catalog of generic/brand medicines, dosage forms, manufacturers, strengths, and unit pricing.</p>
          </div>
          <button onClick={() => setMedModal(true)} className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-xl">
            <Plus className="w-4 h-4" /> Add Medicine
          </button>
        </div>

        <DataTable
          data={db.medicines}
          searchPlaceholder="Search brand, generic, category, batch..."
          columns={[
            { key: 'med', header: 'Medicine', sortValue: (m) => m.brandName, render: (m) => <div><div className="font-semibold text-slate-900">{m.brandName} ({m.strength})</div><div className="text-xs text-slate-500">{m.genericName} · {m.dosageForm}</div></div> },
            { key: 'cat', header: 'Category', render: (m) => <div><div>{m.category}</div><div className="text-xs text-slate-500">{m.manufacturer}</div></div> },
            { key: 'price', header: 'Unit Price', sortValue: (m) => m.unitPrice, render: (m) => <span className="font-semibold">{currency}{m.unitPrice.toFixed(2)}</span> },
            { key: 'qty', header: 'Stock', sortValue: (m) => m.stockQty, render: (m) => <span className="font-bold">{m.stockQty}</span> },
            { key: 'rack', header: 'Batch / Rack', render: (m) => <div className="text-xs font-mono-id"><div>{m.batchNumber}</div><div className="text-slate-500">{m.rackLocation}</div></div> },
            { key: 'st', header: 'Status', render: (m) => <StatusBadge status={getMedStatus(m)} /> }
          ]}
        />

        <Modal open={medModal} onClose={() => setMedModal(false)} title="Add Medicine to Catalog">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const id = `MED-${4000 + db.medicines.length + 1}`;
              updateDb(
                (p) => ({ ...p, medicines: [{ id, ...medForm }, ...p.medicines] }),
                { action: 'MEDICINE_ADDED', module: 'Pharmacy', details: `Added ${medForm.brandName} (${id})` }
              );
              addToast('Medicine Added', `${medForm.brandName} added to pharmacy inventory.`, 'success');
              setMedModal(false);
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <input required placeholder="Brand Name *" value={medForm.brandName} onChange={(e) => setMedForm({ ...medForm, brandName: e.target.value })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              <input required placeholder="Generic Name *" value={medForm.genericName} onChange={(e) => setMedForm({ ...medForm, genericName: e.target.value })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              <input required placeholder="Category" value={medForm.category} onChange={(e) => setMedForm({ ...medForm, category: e.target.value })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              <input required placeholder="Manufacturer" value={medForm.manufacturer} onChange={(e) => setMedForm({ ...medForm, manufacturer: e.target.value })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              <input required placeholder="Strength (e.g. 500 mg)" value={medForm.strength} onChange={(e) => setMedForm({ ...medForm, strength: e.target.value })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              <input required placeholder="Dosage Form (Tablet/Syrup)" value={medForm.dosageForm} onChange={(e) => setMedForm({ ...medForm, dosageForm: e.target.value })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              <input required type="number" step="0.01" placeholder="Unit Price" value={medForm.unitPrice} onChange={(e) => setMedForm({ ...medForm, unitPrice: Number(e.target.value) })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              <input required type="number" placeholder="Initial Stock Qty" value={medForm.stockQty} onChange={(e) => setMedForm({ ...medForm, stockQty: Number(e.target.value) })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              <input required placeholder="Batch Number" value={medForm.batchNumber} onChange={(e) => setMedForm({ ...medForm, batchNumber: e.target.value })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              <input required type="date" value={medForm.expiryDate} onChange={(e) => setMedForm({ ...medForm, expiryDate: e.target.value })} className="px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setMedModal(false)} className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl">Cancel</button>
              <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 rounded-xl">Save Medicine</button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  if (subPath === '/stock') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Stock & Batch Inventory Control</h1>
          <p className="text-sm text-slate-500">Add or adjust batch stock, monitor reorder alerts, and review stock movement logs.</p>
        </div>

        <DataTable
          data={db.medicines}
          searchPlaceholder="Search medicine or batch..."
          columns={[
            { key: 'name', header: 'Medicine', render: (m) => <div><div className="font-semibold">{m.brandName}</div><div className="text-xs font-mono-id text-slate-500">{m.id} · Batch {m.batchNumber}</div></div> },
            { key: 'qty', header: 'Available Qty', sortValue: (m) => m.stockQty, render: (m) => <span className="font-bold text-slate-900">{m.stockQty}</span> },
            { key: 'reo', header: 'Reorder Level', render: (m) => m.reorderLevel },
            { key: 'st', header: 'Alert Status', render: (m) => <StatusBadge status={getMedStatus(m)} /> },
            {
              key: 'act',
              header: 'Adjust Stock',
              render: (m) => (
                <button
                  onClick={() => {
                    setStockModalMed(m);
                    setStockDelta(50);
                  }}
                  className="px-3 py-1 text-xs font-semibold bg-teal-600 text-white rounded-lg"
                >
                  Update Stock
                </button>
              )
            }
          ]}
        />

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
          <h3 className="font-bold text-slate-900 text-sm mb-3">Recent Stock Movement History</h3>
          <div className="space-y-2">
            {db.stockLogs.slice(0, 8).map((log) => (
              <div key={log.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-slate-900">{log.medicineName}</span> · <span className="font-mono-id">{log.batchNumber}</span> · {log.notes}
                </div>
                <div className="flex items-center gap-3">
                  <span className={`font-bold ${log.quantity >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {log.quantity >= 0 ? `+${log.quantity}` : log.quantity}
                  </span>
                  <span className="text-slate-400">{log.date}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <Modal open={!!stockModalMed} onClose={() => setStockModalMed(null)} title={`Adjust Stock · ${stockModalMed?.brandName || ''}`} size="md">
          {stockModalMed && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateDb(
                  (p) => ({
                    ...p,
                    medicines: p.medicines.map((m) =>
                      m.id === stockModalMed.id ? { ...m, stockQty: Math.max(0, m.stockQty + Number(stockDelta)) } : m
                    ),
                    stockLogs: [
                      {
                        id: `SLG-${Date.now().toString().slice(-5)}`,
                        medicineId: stockModalMed.id,
                        medicineName: stockModalMed.brandName,
                        type: Number(stockDelta) >= 0 ? 'Stock In' : 'Adjustment',
                        quantity: Number(stockDelta),
                        batchNumber: stockModalMed.batchNumber,
                        date: today,
                        byUser: 'Pharmacist',
                        notes: stockReason
                      },
                      ...p.stockLogs
                    ]
                  }),
                  { action: 'STOCK_ADJUSTED', module: 'Pharmacy', details: `Adjusted ${stockModalMed.brandName} by ${stockDelta}` }
                );
                addToast('Stock Updated', `${stockModalMed.brandName} inventory adjusted by ${stockDelta}.`, 'success');
                setStockModalMed(null);
              }}
              className="space-y-4"
            >
              <div className="text-xs text-slate-600">Current Stock: <strong>{stockModalMed.stockQty}</strong> units</div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Quantity Change (+/-)</label>
                <input type="number" required value={stockDelta} onChange={(e) => setStockDelta(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Reason / Notes</label>
                <input required value={stockReason} onChange={(e) => setStockReason(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setStockModalMed(null)} className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl">Cancel</button>
                <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 rounded-xl">Apply Adjustment</button>
              </div>
            </form>
          )}
        </Modal>
      </div>
    );
  }

  if (subPath === '/expiry') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Batch Expiry Management</h1>
          <p className="text-sm text-slate-500">Track expired batches and medicines expiring within 60 days to prevent unsafe dispensing.</p>
        </div>
        <DataTable
          data={db.medicines}
          searchPlaceholder="Search medicine or batch..."
          columns={[
            { key: 'med', header: 'Medicine', render: (m) => <div><div className="font-semibold">{m.brandName}</div><div className="text-xs text-slate-500">{m.genericName}</div></div> },
            { key: 'batch', header: 'Batch #', render: (m) => <span className="font-mono-id text-xs">{m.batchNumber}</span> },
            { key: 'exp', header: 'Expiry Date', sortValue: (m) => m.expiryDate, render: (m) => <span className="font-semibold">{m.expiryDate}</span> },
            { key: 'qty', header: 'Remaining Units', render: (m) => m.stockQty },
            { key: 'st', header: 'Expiry Status', render: (m) => <StatusBadge status={getMedStatus(m)} /> }
          ]}
        />
      </div>
    );
  }

  if (subPath === '/prescriptions' || subPath === '/dispense') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {subPath === '/dispense' ? 'Dispensing Counter & Auto-Billing' : 'Received Prescriptions'}
          </h1>
          <p className="text-sm text-slate-500">Verify medicine availability, dispense prescriptions, auto-deduct batch stock, and generate pharmacy invoices.</p>
        </div>

        <DataTable
          data={db.prescriptions}
          searchPlaceholder="Search RX ID, Patient, Doctor..."
          columns={[
            { key: 'id', header: 'RX ID', render: (r) => <span className="font-mono-id font-bold text-xs text-teal-700">{r.id}</span> },
            { key: 'pat', header: 'Patient', render: (r) => <div><div className="font-semibold">{r.patientName}</div><div className="text-xs font-mono-id text-slate-500">{r.uhid}</div></div> },
            { key: 'doc', header: 'Prescriber', render: (r) => r.doctorName },
            { key: 'items', header: 'Medicines', render: (r) => <div className="text-xs">{r.items.map((i) => `${i.medicineName} x${i.quantity}`).join(', ')}</div> },
            { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
            {
              key: 'act',
              header: 'Actions',
              render: (r) => (
                <div className="flex items-center gap-1.5">
                  {r.status === 'Pending' && (
                    <button
                      onClick={() => {
                        updateDb((p) => ({
                          ...p,
                          prescriptions: p.prescriptions.map((x) => (x.id === r.id ? { ...x, status: 'Verified' } : x))
                        }));
                        addToast('Prescription Verified', `${r.id} verified and ready for dispensing.`, 'info');
                      }}
                      className="px-2.5 py-1 text-xs font-semibold bg-sky-50 text-sky-700 rounded-lg"
                    >
                      Verify
                    </button>
                  )}
                  {r.status !== 'Dispensed' && (
                    <button
                      onClick={() => {
                        const res = dispensePrescription(r.id);
                        if (res.ok) addToast('Dispensed & Billed', `${r.id} dispensed, stock updated & invoice created.`, 'success');
                        else addToast('Dispense Blocked', res.error, 'error');
                      }}
                      className="px-2.5 py-1 text-xs font-semibold bg-teal-600 text-white rounded-lg"
                    >
                      Dispense Now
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

  if (subPath === '/purchases') {
    const activeSupId = poSupplierId || db.suppliers[0]?.id || '';
    const activeMedId = poMedId || db.medicines[0]?.id || '';
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Purchase Orders & Suppliers</h1>
            <p className="text-sm text-slate-500">Manage medicine suppliers, create purchase orders, and receive incoming stock.</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setSupModal(true)} className="px-4 py-2 text-xs font-semibold bg-slate-100 text-slate-800 rounded-xl">+ Add Supplier</button>
            <button onClick={() => setPoModal(true)} className="px-4 py-2 text-xs font-semibold bg-teal-600 text-white rounded-xl">+ Create Purchase Order</button>
          </div>
        </div>

        <DataTable
          data={db.purchaseOrders}
          searchPlaceholder="Search PO #, Supplier..."
          columns={[
            { key: 'id', header: 'PO #', render: (po) => <span className="font-mono-id font-bold text-xs text-teal-700">{po.id}</span> },
            { key: 'sup', header: 'Supplier', render: (po) => po.supplierName },
            { key: 'items', header: 'Items', render: (po) => <span className="text-xs">{po.items.map((i) => `${i.medicineName} (x${i.quantity})`).join(', ')}</span> },
            { key: 'tot', header: 'Total Cost', render: (po) => <span className="font-bold">{currency}{po.totalAmount.toFixed(2)}</span> },
            { key: 'st', header: 'Status', render: (po) => <StatusBadge status={po.status} /> },
            {
              key: 'act',
              header: 'Receive Stock',
              render: (po) =>
                po.status === 'Ordered' ? (
                  <button
                    onClick={() => {
                      updateDb(
                        (p) => ({
                          ...p,
                          purchaseOrders: p.purchaseOrders.map((x) => (x.id === po.id ? { ...x, status: 'Received', invoiceNo: `SUP-${Date.now().toString().slice(-4)}` } : x)),
                          medicines: p.medicines.map((m) => {
                            const matched = po.items.find((i) => i.medicineId === m.id);
                            return matched ? { ...m, stockQty: m.stockQty + matched.quantity } : m;
                          })
                        }),
                        { action: 'PO_RECEIVED', module: 'Pharmacy Purchases', details: `Received stock for ${po.id}` }
                      );
                      addToast('Stock Received', `${po.id} received and inventory updated.`, 'success');
                    }}
                    className="px-2.5 py-1 text-xs font-semibold bg-emerald-600 text-white rounded-lg"
                  >
                    Mark Received
                  </button>
                ) : (
                  <span className="text-xs text-slate-400">{po.invoiceNo || 'Closed'}</span>
                )
            }
          ]}
        />

        <Modal open={poModal} onClose={() => setPoModal(false)} title="Create Purchase Order" size="md">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const sup = db.suppliers.find((s) => s.id === activeSupId);
              const med = db.medicines.find((m) => m.id === activeMedId);
              if (!sup || !med) return;
              const id = `PO-${8000 + db.purchaseOrders.length + 1}`;
              const unitCost = Number((med.unitPrice * 0.7).toFixed(2));
              updateDb(
                (p) => ({
                  ...p,
                  purchaseOrders: [
                    {
                      id,
                      supplierId: sup.id,
                      supplierName: sup.name,
                      date: today,
                      items: [{ medicineId: med.id, medicineName: med.brandName, quantity: poQty, unitCost }],
                      totalAmount: Number((unitCost * poQty).toFixed(2)),
                      status: 'Ordered'
                    },
                    ...p.purchaseOrders
                  ]
                }),
                { action: 'PO_CREATED', module: 'Pharmacy Purchases', details: `Created ${id} for ${med.brandName}` }
              );
              addToast('PO Created', `${id} sent to ${sup.name}.`, 'success');
              setPoModal(false);
            }}
            className="space-y-4"
          >
            <select value={activeSupId} onChange={(e) => setPoSupplierId(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
              {db.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select value={activeMedId} onChange={(e) => setPoMedId(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl">
              {db.medicines.map((m) => <option key={m.id} value={m.id}>{m.brandName} (Current Stock: {m.stockQty})</option>)}
            </select>
            <input type="number" min={10} value={poQty} onChange={(e) => setPoQty(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPoModal(false)} className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl">Cancel</button>
              <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 rounded-xl">Submit PO</button>
            </div>
          </form>
        </Modal>

        <Modal open={supModal} onClose={() => setSupModal(false)} title="Add Medicine Supplier" size="md">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const id = `SUP-0${db.suppliers.length + 1}`;
              updateDb((p) => ({ ...p, suppliers: [...p.suppliers, { id, ...supForm, rating: 4.8 }] }));
              addToast('Supplier Added', `${supForm.name} saved.`, 'success');
              setSupModal(false);
            }}
            className="space-y-3"
          >
            <input required placeholder="Supplier Name" value={supForm.name} onChange={(e) => setSupForm({ ...supForm, name: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            <input required placeholder="Contact Person" value={supForm.contactPerson} onChange={(e) => setSupForm({ ...supForm, contactPerson: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            <input required placeholder="Phone" value={supForm.phone} onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            <input required type="email" placeholder="Email" value={supForm.email} onChange={(e) => setSupForm({ ...supForm, email: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSupModal(false)} className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-xl">Cancel</button>
              <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 rounded-xl">Save Supplier</button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  if (subPath === '/reports') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Pharmacy Sales, Stock & Expiry Reports</h1>
          <p className="text-sm text-slate-500">Inventory valuation, reorder levels, and dispensing performance.</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
          <h3 className="font-bold text-slate-900 mb-4">Stock Level vs. Reorder Threshold</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stockChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="stock" fill="#0d9488" radius={[6, 6, 0, 0]} />
                <Bar dataKey="reorder" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    );
  }

  // Default Pharmacy Overview
  return (
    <div className="space-y-6">
      <HeroBanner
        title="Clinical Pharmacy & Inventory Control"
        subtitle="Manage medicine stocks, batch expiry compliance, electronic prescriptions from physicians, and automated dispensing invoices."
        badge="Pharmacy Manager"
        image="/images/pharmacy-shelves.jpg"
        actions={
          <button onClick={() => navigate('/pharmacy/dispense')} className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-white text-xs font-bold">
            Open Dispensing Counter
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Catalog Medicines" value={db.medicines.length} subtitle={`${outOfStock.length} out of stock`} icon={<Pill className="w-5 h-5" />} tone="teal" />
        <StatCard title="Low Stock Alerts" value={lowStockMeds.length} subtitle="Below reorder level" icon={<AlertTriangle className="w-5 h-5" />} tone="amber" onClick={() => navigate('/pharmacy/stock')} />
        <StatCard title="Expiring / Expired" value={expiringOrExpired.length} subtitle="Within 60-day window" icon={<CalendarX2 className="w-5 h-5" />} tone="rose" onClick={() => navigate('/pharmacy/expiry')} />
        <StatCard title="Pending Prescriptions" value={pendingRx.length} subtitle={`Sales: ${currency}${pharmacySales.toFixed(2)}`} icon={<PackageCheck className="w-5 h-5" />} tone="blue" onClick={() => navigate('/pharmacy/dispense')} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
          <h3 className="font-bold text-slate-900 flex items-center gap-2"><FileText className="w-4 h-4 text-teal-600" /> Prescriptions Awaiting Dispensing</h3>
          {pendingRx.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">All received prescriptions have been dispensed.</p>
          ) : (
            pendingRx.map((r) => (
              <div key={r.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold">{r.id} · {r.patientName}</div>
                  <div className="text-xs text-slate-500">{r.items.length} item(s) · By {r.doctorName}</div>
                </div>
                <button
                  onClick={() => {
                    const res = dispensePrescription(r.id);
                    if (res.ok) addToast('Dispensed', `${r.id} dispensed & invoiced.`, 'success');
                    else addToast('Stock Warning', res.error, 'error');
                  }}
                  className="px-3 py-1.5 text-xs font-semibold bg-teal-600 text-white rounded-lg"
                >
                  Dispense
                </button>
              </div>
            ))
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
          <h3 className="font-bold text-slate-900 flex items-center gap-2"><Boxes className="w-4 h-4 text-amber-600" /> Critical Stock & Expiry Alerts</h3>
          {lowStockMeds.map((m) => (
            <div key={m.id} className="p-3 rounded-xl bg-amber-50/50 border border-amber-200/70 flex items-center justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-slate-900">{m.brandName}</div>
                <div className="text-xs text-slate-500">Batch {m.batchNumber} · Qty: {m.stockQty} (Reorder: {m.reorderLevel})</div>
              </div>
              <StatusBadge status={getMedStatus(m)} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
