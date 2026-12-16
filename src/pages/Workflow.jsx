import React, { useState } from 'react';
import { Tv, FileText, Footprints, UserPlus, LogIn, Send, FlaskConical, TestTube, ClipboardCheck, Printer, Receipt, Stethoscope, CalendarPlus, Search, UserX, Pencil, Users } from 'lucide-react';
import { useStore, go } from '../store';
import { PageHead, Avatar, Empty } from '../components/ui';
import { More } from '../components/ApptActions';
import { ResultsModal, NewOrderModal } from './Lab';
import { today, fmtTime, nowTime, inr, invTotals } from '../utils';

const STAGES = [
  { k: 1, name: 'Booked', hint: 'Check in on arrival', color: '#2563eb', icon: LogIn },
  { k: 2, name: 'Waiting', hint: 'Send to doctor or lab', color: '#d97706', icon: Users },
  { k: 3, name: 'With doctor', hint: 'Consultation', color: '#7c3aed', icon: Stethoscope },
  { k: 4, name: 'Lab', hint: 'Sample & results', color: '#0e8f84', icon: TestTube },
  { k: 5, name: 'Reports', hint: 'Print & hand over', color: '#16a34a', icon: Printer },
  { k: 6, name: 'Billing', hint: 'Collect payment', color: '#e11d48', icon: Receipt },
];
const mins = (t) => { const [h, m] = (t || '0:0').split(':').map(Number); return h * 60 + m; };

export default function Workflow() {
  const { data, pt, dr, open, setApptStatus, updateLabOrder, toast, session } = useStore();
  const [entry, setEntry] = useState(null);
  const [labFor, setLabFor] = useState(null);
  const [stage, setStage] = useState(0);
  const [q, setQ] = useState('');
  const T = today();
  const nowM = mins(nowTime());
  const isRec = session.role === 'Receptionist';

  // one flat list of "things reception needs to move along"
  const items = [];
  data.appointments.filter((a) => a.date === T).forEach((a) => {
    const p = pt(a.patientId), d = dr(a.doctorId);
    const base = { id: 'a' + a.id, patientId: a.patientId, p, token: a.token, sort: a.time, detail: `${d.name} · ${fmtTime(a.time)}`, sub: a.reason };
    if (a.status === 'Scheduled') items.push({ ...base, stage: 1, since: null, primary: { label: 'Check in', cls: 'blue', icon: LogIn, fn: () => { setApptStatus(a.id, 'Checked-in'); toast(`${p.name} checked in · token #${a.token}`); } }, more: [[UserX, 'Mark no-show', () => setApptStatus(a.id, 'No-show')], [Pencil, 'Cancel appointment', () => setApptStatus(a.id, 'Cancelled')]] });
    if (a.status === 'Checked-in') items.push({ ...base, stage: 2, since: Math.max(0, nowM - mins(a.checkedInAt || a.time)), primary: { label: 'Send to doctor', cls: 'purple', icon: Send, fn: () => { setApptStatus(a.id, 'In Consultation'); toast(`${p.name} sent to ${d.name}`); } }, more: [[FlaskConical, 'Send to lab', () => setLabFor(a.patientId)], [FileText, 'Print Rx pad', () => open('print', { kind: 'blank', patientId: a.patientId, doctorId: a.doctorId })]] });
    if (a.status === 'In Consultation') items.push({ ...base, stage: 3, since: Math.max(0, nowM - mins(a.startedAt || a.checkedInAt || a.time)), primary: isRec ? null : { label: 'Open', cls: 'green', icon: Stethoscope, fn: () => go('/consult/' + a.id) }, note: isRec ? 'With doctor' : '', more: [[FlaskConical, 'Send to lab', () => setLabFor(a.patientId)], [FileText, 'Print Rx pad', () => open('print', { kind: 'blank', patientId: a.patientId, doctorId: a.doctorId })]] });
    if (a.status === 'Completed') {
      const inv = data.invoices.find((i) => i.apptId === a.id);
      if (inv && invTotals(inv).due > 0) items.push({ ...base, stage: 6, since: null, detail: `${d.name} · visit done`, sub: `Invoice ${inv.no}`, primary: { label: `Collect ${inr(invTotals(inv).due)}`, cls: 'amber', icon: Receipt, fn: () => open('invoice', { invoiceId: inv.id }) } });
    }
  });
  data.labOrders.filter((l) => l.date === T || l.reportedAt === T).forEach((l) => {
    const p = pt(l.patientId);
    const base = { id: 'l' + l.id, patientId: l.patientId, p, token: null, sort: '99', detail: l.no, sub: l.tests.map((x) => x.name).join(', ') };
    if (l.status === 'Ordered') items.push({ ...base, stage: 4, since: null, primary: { label: 'Collect sample', cls: 'amber', icon: TestTube, fn: () => { updateLabOrder(l.id, { status: 'Sample Collected', collectedAt: nowTime() }); toast('Sample collected – ' + l.no); } } });
    if (l.status === 'Sample Collected') items.push({ ...base, stage: 4, since: null, note: 'Awaiting results', primary: { label: 'Enter results', cls: 'purple', icon: ClipboardCheck, fn: () => setEntry(l) } });
    if (l.status === 'Completed' && l.reportedAt === T) items.push({ ...base, stage: 5, since: null, primary: { label: 'Print report', cls: 'green', icon: Printer, fn: () => open('print', { kind: 'lab', orderId: l.id }) }, more: [[Pencil, 'Edit results', () => setEntry(l)]] });
  });

  const count = (k) => items.filter((i) => i.stage === k).length;
  const s = q.trim().toLowerCase();
  const rows = items
    .filter((i) => (!stage || i.stage === stage) && (!s || (i.p.name + i.p.phone + i.p.uhid).toLowerCase().includes(s)))
    .sort((a, b) => a.stage - b.stage || (b.since ?? -1) - (a.since ?? -1) || a.sort.localeCompare(b.sort));
  const cur = STAGES.find((x) => x.k === stage);
  const longWait = (i) => i.stage === 2 && i.since >= 30;

  return (
    <>
      <PageHead title="Reception desk" sub="Move each patient to the next step with one click">
        <button className="btn" onClick={() => window.open('#/display', '_blank')}><Tv size={16} /> Token display</button>
        <button className="btn" onClick={() => open('print', { kind: 'blank' })}><FileText size={16} /> Rx pad</button>
        <button className="btn" onClick={() => open('register')}><UserPlus size={16} /> Register</button>
        <button className="btn" onClick={() => open('book', { walkIn: true })}><Footprints size={16} /> Walk-in</button>
        <button className="btn primary" onClick={() => open('book')}><CalendarPlus size={16} /> Book appointment</button>
      </PageHead>

      <div className="steps">
        <button className={'step all' + (!stage ? ' on' : '')} onClick={() => setStage(0)}>
          <span className="st-n" style={{ background: '#14212b' }}>{items.length}</span><span className="st-t"><b>All active</b><small>everything open</small></span>
        </button>
        {STAGES.map((x) => (
          <button key={x.k} className={'step' + (stage === x.k ? ' on' : '')} style={{ '--c': x.color }} onClick={() => setStage(stage === x.k ? 0 : x.k)}>
            <span className="st-n" style={{ background: x.color }}>{count(x.k)}</span>
            <span className="st-t"><b>{x.name}</b><small>{x.hint}</small></span>
          </button>
        ))}
      </div>

      <div className="card flush">
        <div className="flex gap12 wrap items-c" style={{ padding: 14 }}>
          <div className="grow"><b>{cur ? cur.name : 'All active patients'}</b> <span className="muted small">· {rows.length} {rows.length === 1 ? 'item' : 'items'}</span></div>
          <div className="search" style={{ width: 280 }}><Search size={16} /><input className="inp" placeholder="Search name, phone, UHID" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        </div>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Patient</th><th>Step</th><th>Details</th><th>Time in step</th><th className="right">Next action</th></tr></thead>
            <tbody>
              {rows.map((i) => {
                const st = STAGES[i.stage - 1];
                return (
                  <tr key={i.id}>
                    <td>
                      <div className="cell-p" style={{ cursor: 'pointer' }} onClick={() => go('/patients/' + i.patientId)}>
                        {i.token ? <span className="tok sm">{i.token}</span> : <span className="tok sm lab">Lab</span>}
                        <Avatar name={i.p.name} size={30} />
                        <div><b>{i.p.name}</b><div className="small muted">{i.p.uhid} · {i.p.phone}</div></div>
                      </div>
                    </td>
                    <td><span className="stg" style={{ '--c': st.color }}>{st.name}</span></td>
                    <td className="small"><div>{i.detail}</div><div className="muted">{(i.sub || '').slice(0, 52)}</div></td>
                    <td className="nowrap">{i.since == null ? <span className="muted">—</span> : <span className={longWait(i) ? 'red-t' : ''} style={longWait(i) ? { fontWeight: 700 } : {}}>{i.since} min{longWait(i) ? ' ⚠' : ''}</span>}</td>
                    <td className="right nowrap">
                      <div className="flex gap8 items-c" style={{ justifyContent: 'flex-end' }}>
                        {i.note && <span className="small muted">{i.note}</span>}
                        {i.primary && <button className={'btn sm ' + i.primary.cls} onClick={i.primary.fn}><i.primary.icon size={14} /> {i.primary.label}</button>}
                        {i.more && <More items={i.more} />}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!rows.length && <Empty icon={Users} title={stage ? `Nobody in “${cur.name}”` : 'All clear'} text={stage ? 'Pick another step above, or choose All active.' : 'No open items. New arrivals will appear here.'} />}
        </div>
      </div>

      {entry && <ResultsModal order={entry} onClose={() => setEntry(null)} />}
      {labFor && <NewOrderModal patientId={labFor} onClose={() => setLabFor(null)} />}
    </>
  );
}
