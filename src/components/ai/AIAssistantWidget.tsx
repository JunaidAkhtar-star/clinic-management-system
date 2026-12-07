import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Send,
  ShieldAlert,
  Sparkles,
  X
} from 'lucide-react';
import { useClinic } from '../../context/ClinicContext';
import { ROLE_META, ROLE_NAVIGATION } from '../../utils/permissions';

interface ChatMessage {
  id: string;
  sender: 'assistant' | 'user';
  text: string;
  actions?: { label: string; path: string }[];
}

export const AIAssistantWidget: React.FC<{ open: boolean; onToggle: () => void }> = ({ open, onToggle }) => {
  const { db, currentUser } = useClinic();
  const navigate = useNavigate();
  const [input, setInput] = useState('');

  const role = currentUser?.role && ROLE_META[currentUser.role] ? currentUser.role : 'patient';
  const roleMeta = ROLE_META[role];
  const navItems = ROLE_NAVIGATION[role].flatMap((g) => g.items);

  const smartAlerts = useMemo(() => {
    if (!db || !currentUser) return [];
    const alerts: { label: string; tone: 'critical' | 'warning' | 'info'; path: string }[] = [];

    const criticalEr = db.emergencyCases.filter((e) => e.triagePriority === 'RED' && e.status !== 'Discharged');
    if (criticalEr.length > 0 && ['emergency', 'doctor', 'admin'].includes(role)) {
      alerts.push({
        label: `${criticalEr.length} Critical (RED) Emergency case(s) active`,
        tone: 'critical',
        path: '/emergency'
      });
    }

    const lowStock = db.medicines.filter((m) => m.stockQty <= m.reorderLevel);
    if (lowStock.length > 0 && ['pharmacist', 'admin'].includes(role)) {
      alerts.push({
        label: `${lowStock.length} medicine(s) at low or zero stock`,
        tone: 'warning',
        path: '/pharmacy/stock'
      });
    }

    const pendingLabs = db.labRequests.filter((l) => l.status !== 'Approved');
    if (pendingLabs.length > 0 && ['lab_tech', 'doctor'].includes(role)) {
      alerts.push({
        label: `${pendingLabs.length} lab request(s) awaiting processing/review`,
        tone: 'info',
        path: role === 'lab_tech' ? '/lab/processing' : '/doctor/labs'
      });
    }

    const waitingOpd = db.appointments.filter((a) => a.status === 'Checked-In');
    if (waitingOpd.length > 0 && ['receptionist', 'doctor'].includes(role)) {
      alerts.push({
        label: `${waitingOpd.length} checked-in OPD patient(s) in waiting queue`,
        tone: 'info',
        path: role === 'doctor' ? '/doctor/queue' : '/reception/queue'
      });
    }

    const pendingBills = db.invoices.filter((i) =>
      role === 'patient' ? i.uhid === currentUser.linkedId && i.status !== 'Paid' : i.status !== 'Paid'
    );
    if (pendingBills.length > 0 && ['receptionist', 'admin', 'patient'].includes(role)) {
      alerts.push({
        label: `${pendingBills.length} unpaid/partial invoice(s) pending settlement`,
        tone: 'warning',
        path: role === 'patient' ? '/patient/billing' : '/reception/billing'
      });
    }

    return alerts.slice(0, 3);
  }, [db, currentUser, role]);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: `Hello ${currentUser?.name || 'there'}! I am MediCare+ AI Copilot, scoped to your ${roleMeta.label} permissions. Ask me for module navigation, live operational summaries, or smart alerts.`
    }
  ]);

  const suggestedQuestions = useMemo(() => {
    switch (role) {
      case 'doctor':
        return ['Show waiting patients', 'Summarize pending labs', 'Open EMR workspace'];
      case 'pharmacist':
        return ['Check low stock alerts', 'Pending prescriptions', 'Expiring medicines summary'];
      case 'lab_tech':
        return ['Pending lab requests', 'Open sample collection', 'Summarize today lab workload'];
      case 'emergency':
        return ['Active triage summary', 'Available ambulances & beds', 'Register trauma patient'];
      case 'receptionist':
        return ['Today OPD summary', 'Pending payments', 'Open patient registration'];
      case 'patient':
        return ['My upcoming appointments', 'My pending bills', 'View my lab reports'];
      default:
        return ['Summarize clinic performance', 'Revenue & billing overview', 'Emergency KPIs'];
    }
  }, [role]);

  const buildReply = (question: string): ChatMessage => {
    const q = question.toLowerCase();
    if (!db || !currentUser) {
      return { id: String(Date.now()), sender: 'assistant', text: 'System data is loading.' };
    }

    // Clinical safety guardrail
    if (q.includes('diagnose') || q.includes('prescribe for me') || q.includes('what medicine should')) {
      return {
        id: String(Date.now()),
        sender: 'assistant',
        text: 'Clinical Safety Notice: As an administrative and workflow AI Copilot, I do not make independent clinical diagnoses or prescribing decisions. All medical decisions remain strictly with authorized physicians.'
      };
    }

    // Out-of-role guardrail
    if (role === 'patient' && (q.includes('all patients') || q.includes('revenue') || q.includes('staff'))) {
      return {
        id: String(Date.now()),
        sender: 'assistant',
        text: 'Access Restricted: Your Patient Portal permissions only allow viewing your own appointments, medical records, prescriptions, lab reports, and bills.'
      };
    }

    // Navigation matching
    const matchedNav = navItems.find((item) => q.includes(item.label.toLowerCase().split(' ')[0]));
    if (q.includes('open') || q.includes('go to') || q.includes('where') || matchedNav) {
      const target = matchedNav || navItems[0];
      return {
        id: String(Date.now()),
        sender: 'assistant',
        text: `You can access **${target.label}** directly under your ${roleMeta.shortLabel} navigation.`,
        actions: [{ label: `Open ${target.label}`, path: target.path }]
      };
    }

    if (q.includes('stock') || q.includes('expir') || q.includes('medicine') || q.includes('pharmacy')) {
      if (!['pharmacist', 'admin', 'doctor'].includes(role)) {
        return {
          id: String(Date.now()),
          sender: 'assistant',
          text: 'Pharmacy inventory insights are restricted to Pharmacy and Administration roles.'
        };
      }
      const low = db.medicines.filter((m) => m.stockQty <= m.reorderLevel).length;
      const pendingRx = db.prescriptions.filter((p) => p.status !== 'Dispensed').length;
      return {
        id: String(Date.now()),
        sender: 'assistant',
        text: `Pharmacy Snapshot: ${db.medicines.length} total catalog items, ${low} low/out-of-stock alerts, and ${pendingRx} prescription(s) awaiting dispensing.`,
        actions: role === 'pharmacist' ? [{ label: 'Open Stock & Alerts', path: '/pharmacy/stock' }] : undefined
      };
    }

    if (q.includes('lab')) {
      const targetLabs = role === 'patient' ? db.labRequests.filter((l) => l.uhid === currentUser.linkedId) : db.labRequests;
      const approved = targetLabs.filter((l) => l.status === 'Approved').length;
      const pending = targetLabs.length - approved;
      return {
        id: String(Date.now()),
        sender: 'assistant',
        text: `Laboratory Summary: ${targetLabs.length} total test request(s) — ${approved} approved report(s) ready and ${pending} in progress/pending.`,
        actions: [
          {
            label: role === 'patient' ? 'View My Lab Reports' : role === 'lab_tech' ? 'Open Test Processing' : 'View Lab Requests',
            path: role === 'patient' ? '/patient/labs' : role === 'lab_tech' ? '/lab/processing' : '/doctor/labs'
          }
        ]
      };
    }

    if (q.includes('emergency') || q.includes('triage') || q.includes('ambulance') || q.includes('bed')) {
      if (!['emergency', 'doctor', 'receptionist', 'admin'].includes(role)) {
        return {
          id: String(Date.now()),
          sender: 'assistant',
          text: 'Emergency operations data is restricted to clinical, reception, emergency, and admin teams.'
        };
      }
      const active = db.emergencyCases.filter((e) => e.status !== 'Discharged');
      const red = active.filter((e) => e.triagePriority === 'RED').length;
      const availBeds = db.wardBeds.filter((b) => b.status === 'Available').length;
      const availAmb = db.ambulances.filter((a) => a.status === 'Available').length;
      return {
        id: String(Date.now()),
        sender: 'assistant',
        text: `Emergency Live Status: ${active.length} active case(s) (${red} RED critical). ${availBeds} ward/ER beds and ${availAmb} ambulance(s) currently available.`,
        actions: [{ label: 'Open Emergency Dashboard', path: '/emergency' }]
      };
    }

    if (q.includes('revenue') || q.includes('bill') || q.includes('payment') || q.includes('performance') || q.includes('summary')) {
      if (role === 'patient') {
        const myBills = db.invoices.filter((i) => i.uhid === currentUser.linkedId);
        const due = myBills.reduce((s, b) => s + b.balance, 0);
        return {
          id: String(Date.now()),
          sender: 'assistant',
          text: `Your Billing Summary: ${myBills.length} invoice(s) on file, with ${db.settings.currencySymbol}${due.toFixed(2)} remaining balance due.`,
          actions: [{ label: 'Go to Billing & Payments', path: '/patient/billing' }]
        };
      }
      const totalRev = db.invoices.reduce((s, i) => s + i.paidAmount, 0);
      const pendingRev = db.invoices.reduce((s, i) => s + i.balance, 0);
      return {
        id: String(Date.now()),
        sender: 'assistant',
        text: `Operational Report Insight: ${db.patients.length} registered patients, ${db.appointments.length} total appointments, ${db.settings.currencySymbol}${totalRev.toFixed(2)} collected revenue, and ${db.settings.currencySymbol}${pendingRev.toFixed(2)} pending receivables.`,
        actions: [{ label: `Open ${navItems[0].label}`, path: navItems[0].path }]
      };
    }

    // Default helpful response
    return {
      id: String(Date.now()),
      sender: 'assistant',
      text: `Here is your live ${roleMeta.shortLabel} snapshot: ${smartAlerts.length} active alert(s) and ${navItems.length} permitted modules available. Select a quick link below or ask about appointments, patients, billing, pharmacy, labs, or emergency.`,
      actions: navItems.slice(0, 2).map((n) => ({ label: n.label, path: n.path }))
    };
  };

  const sendMessage = (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content) return;
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, sender: 'user', text: content };
    const reply = buildReply(content);
    setMessages((prev) => [...prev, userMsg, reply]);
    if (!textToSend) setInput('');
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 no-print">
      {!open ? (
        <button
          onClick={onToggle}
          className="group flex items-center gap-2.5 bg-gradient-to-r from-teal-700 to-teal-600 hover:from-teal-800 hover:to-teal-700 text-white px-4 py-3 rounded-full shadow-lg shadow-teal-900/25 transition-all hover:scale-105"
        >
          <div className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-teal-100" />
          </div>
          <span className="text-sm font-semibold pr-1">MediCare+ AI</span>
          {smartAlerts.length > 0 && (
            <span className="w-5 h-5 rounded-full bg-amber-400 text-slate-900 text-[11px] font-bold flex items-center justify-center">
              {smartAlerts.length}
            </span>
          )}
        </button>
      ) : (
        <div className="w-[360px] sm:w-[400px] h-[540px] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
          <div className="bg-gradient-to-r from-slate-900 to-teal-800 px-4 py-3.5 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                <Bot className="w-5 h-5 text-teal-200" />
              </div>
              <div>
                <div className="font-bold text-sm flex items-center gap-1.5">
                  MediCare+ AI Copilot
                  <span className="text-[10px] bg-teal-500/30 border border-teal-300/30 px-1.5 py-0.5 rounded-full">
                    {roleMeta.shortLabel}
                  </span>
                </div>
                <p className="text-[11px] text-teal-100/80">Role-aware clinic assistant</p>
              </div>
            </div>
            <button onClick={onToggle} className="p-1.5 rounded-lg hover:bg-white/10 text-white/80">
              <X className="w-4 h-4" />
            </button>
          </div>

          {smartAlerts.length > 0 && (
            <div className="bg-slate-50 border-b border-slate-200 px-3 py-2 space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3 text-amber-600" />
                Smart Live Alerts
              </div>
              {smartAlerts.map((a, idx) => (
                <button
                  key={idx}
                  onClick={() => navigate(a.path)}
                  className={`w-full text-left text-xs px-2.5 py-1.5 rounded-lg flex items-center justify-between border transition-colors ${
                    a.tone === 'critical'
                      ? 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
                      : a.tone === 'warning'
                      ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                      : 'bg-sky-50 text-sky-800 border-sky-200 hover:bg-sky-100'
                  }`}
                >
                  <span className="truncate font-medium">{a.label}</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0 ml-2" />
                </button>
              ))}
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-white">
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.sender === 'user'
                      ? 'bg-teal-600 text-white rounded-br-xs'
                      : 'bg-slate-100 text-slate-800 rounded-bl-xs'
                  }`}
                >
                  <p>{m.text}</p>
                  {m.actions && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {m.actions.map((act) => (
                        <button
                          key={act.path}
                          onClick={() => navigate(act.path)}
                          className="inline-flex items-center gap-1 bg-white text-teal-700 border border-teal-200 hover:bg-teal-50 px-2.5 py-1 rounded-lg font-semibold text-[11px]"
                        >
                          {act.label}
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="px-3 py-2 border-t border-slate-100 bg-slate-50/70 flex flex-wrap gap-1.5">
            {suggestedQuestions.map((sq) => (
              <button
                key={sq}
                onClick={() => sendMessage(sq)}
                className="text-[11px] font-medium bg-white border border-slate-200 hover:border-teal-400 hover:text-teal-700 text-slate-600 px-2.5 py-1 rounded-full transition-colors"
              >
                {sq}
              </button>
            ))}
          </div>

          <div className="p-3 border-t border-slate-200 bg-white">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                placeholder="Ask MediCare+ AI..."
                className="flex-1 text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              />
              <button
                onClick={() => sendMessage()}
                className="p-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <p className="mt-1.5 text-[10px] text-slate-400 flex items-center gap-1">
              <ShieldAlert className="w-3 h-3" />
              Informational copilot only · Clinical decisions require licensed clinicians
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
