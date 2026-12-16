import React, { useState, useRef } from 'react';
import { ArrowLeft, CalendarPlus, Receipt, Printer, FileText, Pencil, Phone, Droplets, AlertTriangle, MapPin, Upload, File, HeartPulse } from 'lucide-react';
import { useStore, go } from '../store';
import { Avatar, Badge, Tabs, Empty } from '../components/ui';
import { Bars } from '../components/charts';
import { calcAge, fmtDate, fmtShort, inr, invTotals, flagOf, today } from '../utils';

export default function PatientProfile({ id }) {
  const { data, pt, dr, open, addDocument, toast } = useStore();
  const p = pt(id);
  const [tab, setTab] = useState('overview');
  const fileRef = useRef();
  if (!p) return <Empty title="Patient not found" text="The record may have been removed.">{<button className="btn" onClick={() => go('/patients')}>Back to patients</button>}</Empty>;

  const visits = data.visits.filter((v) => v.patientId === id).sort((a, b) => b.date.localeCompare(a.date));
  const labs = data.labOrders.filter((l) => l.patientId === id).sort((a, b) => b.date.localeCompare(a.date));
  const invs = data.invoices.filter((i) => i.patientId === id).sort((a, b) => b.date.localeCompare(a.date));
  const docs = data.documents.filter((d) => d.patientId === id);
  const appts = data.appointments.filter((a) => a.patientId === id && a.date >= today() && ['Scheduled', 'Checked-in', 'In Consultation'].includes(a.status)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const adm = data.admissions.find((a) => a.patientId === id && a.status === 'Admitted');
  const dues = invs.reduce((s, i) => s + invTotals(i).due, 0);
  const lv = visits[0]?.vitals;
  const trend = [...visits].reverse().slice(-8).map((v) => ({ label: fmtShort(v.date), value: parseInt(v.vitals.bp) || 0 }));

  return (
    <>
      <button className="btn ghost sm mb8" onClick={() => go('/patients')}><ArrowLeft size={15} /> All patients</button>
      <div className="card">
        <div className="p-head">
          <Avatar name={p.name} size={64} />
          <div className="grow" style={{ minWidth: 220 }}>
            <div className="flex gap12 items-c wrap"><h1 style={{ fontSize: 24 }}>{p.name}</h1>{adm && <Badge tone="purple">Admitted · {adm.bedId}</Badge>}</div>
            <div className="muted">{p.uhid} · {calcAge(p.dob)} yrs · {p.gender}</div>
            <div className="flex gap16 wrap small mt8">
              <span className="flex gap8 items-c"><Phone size={14} /> {p.phone}</span>
              {p.bloodGroup && <span className="flex gap8 items-c"><Droplets size={14} /> {p.bloodGroup}</span>}
              <span className="flex gap8 items-c"><MapPin size={14} /> {p.address}</span>
            </div>
            {p.allergies && <div className="mt8"><span className="chip red"><AlertTriangle size={13} /> Allergy: {p.allergies}</span></div>}
          </div>
          <div className="flex gap8 wrap">
            <button className="btn primary" onClick={() => open('book', { patientId: id })}><CalendarPlus size={16} /> Book</button>
            <button className="btn" onClick={() => open('newInvoice', { patientId: id })}><Receipt size={16} /> Invoice</button>
            <button className="btn soft-green" onClick={() => open('print', { kind: 'blank', patientId: id })}><FileText size={16} /> Blank Rx paper</button>
            <button className="btn" onClick={() => open('print', { kind: 'summary', patientId: id })}><Printer size={16} /> Case summary</button>
            <button className="btn" onClick={() => open('cert', { patientId: id })}><FileText size={16} /> Certificate</button>
            <button className="btn" onClick={() => open('register', { patient: p })}><Pencil size={16} /></button>
          </div>
        </div>
      </div>

      <div style={{ height: 16 }} />
      <Tabs tabs={[['overview', 'Overview'], ['visits', 'Visits', visits.length], ['lab', 'Lab reports', labs.length], ['billing', 'Billing', invs.length], ['docs', 'Documents', docs.length]]} value={tab} onChange={setTab} />

      {tab === 'overview' && (
        <div className="split">
          <div className="stack">
            <div className="card">
              <div className="card-h"><h3>Latest vitals</h3><span className="small muted">{visits[0] ? fmtDate(visits[0].date) : ''}</span></div>
              {lv ? (
                <div className="kpis" style={{ marginBottom: 0 }}>
                  {[['BP', lv.bp, 'mmHg'], ['Pulse', lv.pulse, '/min'], ['Temp', lv.temp, '°F'], ['SpO₂', lv.spo2, '%'], ['Weight', lv.weight, 'kg']].map(([k, v, u]) => (
                    <div key={k} className="kpi"><div><div className="kpi-l">{k}</div><div className="kpi-v">{v || '—'} <span className="small muted" style={{ fontWeight: 500 }}>{u}</span></div></div></div>
                  ))}
                </div>
              ) : <div className="muted">No vitals recorded yet.</div>}
            </div>
            {trend.length > 1 && (
              <div className="card"><div className="card-h"><h3>Systolic BP trend</h3></div><Bars data={trend} height={150} color="#2563eb" /></div>
            )}
            <div className="card">
              <div className="card-h"><h3>Recent diagnoses</h3></div>
              {visits.slice(0, 4).map((v) => (
                <div key={v.id} className="flex between gap12" style={{ padding: '7px 0', borderBottom: '1px solid #eef2f6' }}>
                  <div><b>{v.diagnosis}</b><div className="small muted">{dr(v.doctorId).name} · {v.complaints}</div></div>
                  <span className="small muted nowrap">{fmtDate(v.date)}</span>
                </div>
              ))}
              {!visits.length && <div className="muted">No consultations yet.</div>}
            </div>
          </div>
          <div className="stack">
            <div className="card">
              <div className="card-h"><h3>Patient details</h3></div>
              <div className="kv">
                <span>History</span><span>{p.history || '—'}</span>
                <span>Allergies</span><span>{p.allergies || 'None known'}</span>
                <span>Height / Wt</span><span>{p.height || '—'} cm / {p.weight || '—'} kg</span>
                <span>Email</span><span>{p.email || '—'}</span>
                <span>Emergency</span><span>{p.emergency || '—'}</span>
                <span>ABHA ID</span><span>{p.abhaId || '—'}</span>
                <span>Consent</span><span>{p.consent?.data ? 'Records stored' : 'Not recorded'}{p.consent?.messages ? ' · Messages OK' : ' · No messages'}</span>
                <span>Registered</span><span>{fmtDate(p.registeredOn)}</span>
              </div>
            </div>
            <div className="card">
              <div className="card-h"><h3>Upcoming</h3></div>
              {appts.map((a) => <div key={a.id} className="flex between" style={{ padding: '6px 0' }}><div><b>{fmtDate(a.date)}</b> · {a.time}<div className="small muted">{dr(a.doctorId).name}</div></div><Badge>{a.status}</Badge></div>)}
              {!appts.length && <div className="muted small">No upcoming appointment.</div>}
            </div>
            <div className="card">
              <div className="card-h"><h3>Account</h3></div>
              <div className="flex between"><span className="muted">Outstanding dues</span><b className={dues ? 'red-t' : 'green-t'}>{inr(dues)}</b></div>
              <div className="flex between mt8"><span className="muted">Total visits</span><b>{visits.length}</b></div>
            </div>
          </div>
        </div>
      )}

      {tab === 'visits' && (
        visits.length ? (
          <div className="timeline">
            {visits.map((v) => (
              <div key={v.id} className="tl-i card">
                <div className="flex between wrap gap8">
                  <div><b style={{ fontSize: 15 }}>{v.diagnosis}</b><div className="small muted">{fmtDate(v.date)} · {dr(v.doctorId).name} · {dr(v.doctorId).dept}</div></div>
                  <button className="btn sm" onClick={() => open('print', { kind: 'rx', visit: v })}><Printer size={14} /> Prescription</button>
                </div>
                <p style={{ margin: '8px 0' }}><span className="muted">Complaints:</span> {v.complaints}</p>
                <div className="small muted">BP {v.vitals.bp} · Pulse {v.vitals.pulse} · Temp {v.vitals.temp}°F · SpO₂ {v.vitals.spo2}% · Wt {v.vitals.weight} kg</div>
                <div className="flex gap8 wrap mt8">{v.rx.map((r, i) => <span key={i} className="chip">{r.medicine} · {r.freq} · {r.duration}</span>)}</div>
                {v.followUp && <div className="small mt8"><b>Follow-up:</b> {fmtDate(v.followUp)}</div>}
              </div>
            ))}
          </div>
        ) : <Empty icon={HeartPulse} title="No consultations yet" text="Visits appear here once a doctor completes a consultation." />
      )}

      {tab === 'lab' && (
        <div className="card flush"><div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>Lab no</th><th>Date</th><th>Tests</th><th>Abnormal</th><th>Status</th><th /></tr></thead>
          <tbody>
            {labs.map((l) => {
              const abn = l.tests.flatMap((t) => t.params).filter((x) => flagOf(x)).length;
              return (
                <tr key={l.id}>
                  <td><b>{l.no}</b></td><td>{fmtDate(l.date)}</td><td>{l.tests.map((t) => t.name).join(', ')}</td>
                  <td>{l.status === 'Completed' ? (abn ? <Badge tone="red">{abn} flagged</Badge> : <Badge tone="green">Normal</Badge>) : '—'}</td>
                  <td><Badge>{l.status}</Badge></td>
                  <td className="right">{l.status === 'Completed' && <button className="btn sm" onClick={() => open('print', { kind: 'lab', orderId: l.id })}><Printer size={14} /> Report</button>}</td>
                </tr>
              );
            })}
          </tbody></table>{!labs.length && <Empty title="No lab orders" />}</div></div>
      )}

      {tab === 'billing' && (
        <div className="card flush"><div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>Invoice</th><th>Date</th><th>Items</th><th className="right">Total</th><th className="right">Due</th><th>Status</th></tr></thead>
          <tbody>
            {invs.map((i) => { const t = invTotals(i); return (
              <tr key={i.id} className="click" onClick={() => open('invoice', { invoiceId: i.id })}>
                <td><b>{i.no}</b></td><td>{fmtDate(i.date)}</td><td className="small">{i.items.map((x) => x.desc).join(', ').slice(0, 60)}</td>
                <td className="right">{inr(t.total)}</td><td className="right">{t.due ? <b className="red-t">{inr(t.due)}</b> : '—'}</td><td><Badge>{t.status}</Badge></td>
              </tr>); })}
          </tbody></table>{!invs.length && <Empty title="No invoices" />}</div></div>
      )}

      {tab === 'docs' && (
        <div className="card">
          <div className="card-h"><h3>Uploaded documents</h3>
            <button className="btn sm" onClick={() => fileRef.current.click()}><Upload size={14} /> Upload</button>
            <input ref={fileRef} type="file" hidden onChange={(e) => { const f = e.target.files[0]; if (f) { addDocument({ patientId: id, name: f.name, type: 'Upload', size: Math.max(1, Math.round(f.size / 1024)) + ' KB' }); toast('Document attached to record'); } e.target.value = ''; }} />
          </div>
          {docs.map((d) => <div key={d.id} className="flex gap12 items-c" style={{ padding: '9px 0', borderBottom: '1px solid #eef2f6' }}><File size={20} className="muted" /><div className="grow"><b>{d.name}</b><div className="small muted">{d.type} · {d.size}</div></div><span className="small muted">{fmtDate(d.date)}</span></div>)}
          {!docs.length && <Empty icon={File} title="No documents" text="Upload scans, referral letters, previous reports." />}
          <div className="small muted mt8">Demo note: only the file name is stored, the file itself stays on your device.</div>
        </div>
      )}
    </>
  );
}
