import React, { useState, useEffect, useMemo } from 'react';
import { Stethoscope, Printer, CheckCircle2, AlertTriangle, Copy, ClipboardList } from 'lucide-react';
import { useStore, go } from '../store';
import { PageHead, Avatar, Badge, Field, RxEditor, Empty } from '../components/ui';
import { today, calcAge, fmtDate, fmtTime, inr } from '../utils';

export default function Consultation({ apptId }) {
  const { data, session, pt, setApptStatus, dr } = useStore();
  const [docId, setDocId] = useState(session.doctorId || data.doctors[0].id);
  const [sel, setSel] = useState(apptId || '');
  useEffect(() => {
    if (apptId) {
      setSel(apptId);
      const a = data.appointments.find((x) => x.id === apptId);
      if (a) setDocId(a.doctorId);
    }
  }, [apptId]);
  const T = today();
  const queue = data.appointments.filter((a) => a.date === T && a.doctorId === docId && ['Checked-in', 'In Consultation'].includes(a.status)).sort((a, b) => (a.status === b.status ? a.token - b.token : a.status === 'In Consultation' ? -1 : 1));
  const upcoming = data.appointments.filter((a) => a.date === T && a.doctorId === docId && a.status === 'Scheduled');
  const doneN = data.appointments.filter((a) => a.date === T && a.doctorId === docId && a.status === 'Completed').length;
  const appt = data.appointments.find((a) => a.id === sel);

  const pick = (a) => {
    if (a.status === 'Checked-in') setApptStatus(a.id, 'In Consultation');
    setSel(a.id);
    go('/consult/' + a.id);
  };

  return (
    <>
      <PageHead title="Consultation" sub="Doctor’s workspace – vitals, diagnosis, prescription and orders">
        {session.role === 'Admin' && (
          <select className="inp" style={{ width: 240 }} value={docId} onChange={(e) => { setDocId(e.target.value); setSel(''); go('/consult'); }}>
            {data.doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        )}
      </PageHead>
      <div className="split" style={{ gridTemplateColumns: 'minmax(250px, 300px) minmax(0, 1fr)' }}>
        <div className="card" style={{ position: 'sticky', top: 0 }}>
          <div className="card-h"><h3>My queue</h3><span className="small muted">{doneN} done today</span></div>
          {queue.map((a) => (
            <div key={a.id} className="qrow" style={{ cursor: 'pointer', borderRadius: 10, background: sel === a.id ? '#e4f5f3' : 'transparent', padding: '9px 8px' }} onClick={() => pick(a)}>
              <span className="tok sm">{a.token}</span>
              <div className="grow"><b>{pt(a.patientId).name}</b><div className="small muted">{calcAge(pt(a.patientId).dob)}y · {a.reason?.slice(0, 28)}</div></div>
              <Badge>{a.status === 'Checked-in' ? 'Checked-in' : 'In Consultation'}</Badge>
            </div>
          ))}
          {!queue.length && <Empty icon={ClipboardList} title="Queue is empty" text="Patients appear here once reception checks them in." />}
          {upcoming.length > 0 && <div className="small muted mt8">{upcoming.length} more booked, not yet arrived</div>}
        </div>

        {appt ? <ConsultForm key={appt.id} appt={appt} /> : (
          <div className="card"><Empty icon={Stethoscope} title="Select a patient from your queue" text="Opening a checked-in patient starts the consultation." /></div>
        )}
      </div>
    </>
  );
}

function ConsultForm({ appt }) {
  const { data, pt, dr, saveConsultation, saveTemplate, deleteTemplate, toast, open } = useStore();
  const p = pt(appt.patientId);
  const d = dr(appt.doctorId);
  const past = data.visits.filter((v) => v.patientId === p.id).sort((a, b) => b.date.localeCompare(a.date));
  const hasBill = data.invoices.some((i) => i.apptId === appt.id);
  const [f, setF] = useState({
    vitals: { bp: '', pulse: '', temp: '', spo2: '', weight: String(p.weight || ''), height: String(p.height || '') },
    complaints: appt.reason || '', exam: '', diagnosis: '', rx: [], tests: [], advice: '', followUp: '', billNow: true,
  });
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const setV = (k, v) => setF((x) => ({ ...x, vitals: { ...x.vitals, [k]: v } }));

  const templates = data.templates || [];
  const applyTemplate = (t) => {
    setF((x) => ({ ...x, diagnosis: t.diagnosis, rx: t.rx.map((r) => ({ ...r })), tests: [...t.tests], advice: t.advice || x.advice }));
    toast(`“${t.name}” applied – review before saving`);
  };
  const saveAsTemplate = () => {
    const rx = f.rx.filter((r) => r.medicine.trim());
    if (!f.diagnosis.trim() || !rx.length) return toast('Add a diagnosis and at least one medicine first', 'warn');
    if (templates.some((t) => t.name.toLowerCase() === f.diagnosis.trim().toLowerCase())) return toast('A template with this name already exists', 'warn');
    saveTemplate({ name: f.diagnosis.trim(), diagnosis: f.diagnosis.trim(), rx, tests: f.tests, advice: f.advice });
    toast('Saved as prescription template');
  };
  const toggleTest = (id) => set('tests', f.tests.includes(id) ? f.tests.filter((t) => t !== id) : [...f.tests, id]);
  const draft = () => ({ ...f, id: '', patientId: p.id, doctorId: d.id, date: today() });
  const save = () => {
    if (!f.diagnosis.trim()) return toast('Please enter a diagnosis', 'warn');
    const { visit } = saveConsultation({ ...f, apptId: appt.id, patientId: p.id, doctorId: d.id, rx: f.rx.filter((r) => r.medicine.trim()) });
    toast(`Consultation completed for ${p.name}`);
    go('/consult');
    open('print', { kind: 'rx', visit });
  };
  const testTotal = f.tests.reduce((s, id) => s + data.labCatalog.find((t) => t.id === id).price, 0);

  return (
    <div className="stack">
      <div className="card">
        <div className="p-head">
          <Avatar name={p.name} size={50} />
          <div className="grow">
            <div className="flex gap8 items-c wrap"><h2 style={{ fontSize: 20 }}>{p.name}</h2><span className="tok sm">{appt.token}</span><Badge tone="purple">{appt.type}</Badge></div>
            <div className="muted small">{p.uhid} · {calcAge(p.dob)} yrs · {p.gender} · {p.bloodGroup || 'BG unknown'} · {p.phone}</div>
            <div className="small mt8"><b>History:</b> {p.history || 'None recorded'}</div>
          </div>
          <button className="btn sm" onClick={() => go('/patients/' + p.id)}>Full record</button>
        </div>
        {p.allergies && <div className="chip red mt8"><AlertTriangle size={14} /> Allergy: {p.allergies} – check before prescribing</div>}
        {past.length > 0 && (
          <details className="mt8">
            <summary className="small bold" style={{ cursor: 'pointer' }}>Previous visits ({past.length})</summary>
            {past.slice(0, 3).map((v) => (
              <div key={v.id} className="flex between gap12" style={{ padding: '7px 0', borderBottom: '1px solid #eef2f6' }}>
                <div className="small"><b>{fmtDate(v.date)} – {v.diagnosis}</b><div className="muted">{v.rx.map((r) => r.medicine).join(', ') || 'No medicines'}</div></div>
                <button className="btn sm" onClick={() => { setF((x) => ({ ...x, rx: v.rx.map((r) => ({ ...r })) })); toast('Previous prescription copied'); }}><Copy size={13} /> Repeat Rx</button>
              </div>
            ))}
          </details>
        )}
      </div>

      <div className="card">
        <div className="card-h"><h3>Vitals</h3></div>
        <div className="fg" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))' }}>
          {[['bp', 'BP (mmHg)', '120/80'], ['pulse', 'Pulse (/min)', '78'], ['temp', 'Temp (°F)', '98.6'], ['spo2', 'SpO₂ (%)', '98'], ['weight', 'Weight (kg)', ''], ['height', 'Height (cm)', '']].map(([k, l, ph]) => (
            <Field key={k} label={l}><input className="inp" placeholder={ph} value={f.vitals[k]} onChange={(e) => setV(k, e.target.value)} /></Field>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="card-h"><h3>Clinical notes</h3></div>
        <div className="fg">
          <Field label="Chief complaints" full><textarea className="inp" value={f.complaints} onChange={(e) => set('complaints', e.target.value)} /></Field>
          <Field label="Examination findings" full><textarea className="inp" value={f.exam} onChange={(e) => set('exam', e.target.value)} placeholder="General condition, systemic examination…" /></Field>
          <Field label="Diagnosis" req full>
            <input className="inp" value={f.diagnosis} onChange={(e) => set('diagnosis', e.target.value)} placeholder="e.g. Viral fever" />
            <div className="flex gap8 wrap mt8 small items-c">
              <span className="muted">Rx templates:</span>
              {templates.map((t) => (
                <span key={t.id} className="tpl"><button className="pill" onClick={() => applyTemplate(t)}>{t.name}</button><button className="tpl-x" title="Delete template" onClick={() => deleteTemplate(t.id)}>×</button></span>
              ))}
              <button className="btn sm soft-green" onClick={saveAsTemplate}>+ Save current as template</button>
            </div>
          </Field>
        </div>
      </div>

      <div className="card">
        <div className="card-h"><h3>℞ Prescription</h3></div>
        <RxEditor rows={f.rx} onChange={(v) => set('rx', v)} />
      </div>

      <div className="card">
        <div className="card-h"><h3>Investigations</h3>{testTotal > 0 && <span className="small muted">Test charges {inr(testTotal)} will be added to the bill</span>}</div>
        <div className="flex gap8 wrap">
          {data.labCatalog.map((t) => <button key={t.id} className={'pill' + (f.tests.includes(t.id) ? ' on' : '')} onClick={() => toggleTest(t.id)}>{t.name}</button>)}
        </div>
      </div>

      <div className="card">
        <div className="fg">
          <Field label="Advice (one per line)" full><textarea className="inp" value={f.advice} onChange={(e) => set('advice', e.target.value)} placeholder={'Plenty of fluids\nRest for 2 days'} /></Field>
          <Field label="Follow-up date"><input className="inp" type="date" min={today()} value={f.followUp} onChange={(e) => set('followUp', e.target.value)} /></Field>
          {!hasBill && <Field label="Billing"><label className="flex gap8 items-c" style={{ paddingTop: 8 }}><input type="checkbox" checked={f.billNow} onChange={(e) => set('billNow', e.target.checked)} /> Add consultation fee ({inr(d.fee)}) to billing</label></Field>}
        </div>
      </div>

      <div className="card flex gap12 wrap items-c between" style={{ position: 'sticky', bottom: 0, boxShadow: '0 -6px 18px rgba(0,0,0,.08)' }}>
        <span className="muted small">Completing marks the appointment done, creates the lab order and hands billing to reception.</span>
        <div className="flex gap8">
          <button className="btn" onClick={() => open('print', { kind: 'rx', visit: draft() })}><Printer size={16} /> Preview Rx</button>
          <button className="btn primary" onClick={save}><CheckCircle2 size={16} /> Save & complete</button>
        </div>
      </div>
    </div>
  );
}
