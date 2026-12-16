import React, { useState } from 'react';
import { CalendarPlus, FileText, Receipt, LogOut, CheckCircle2, ArrowLeft, Printer } from 'lucide-react';
import { useStore } from '../store';
import { BrandMark, Badge, Field } from '../components/ui';
import { slotsFor } from '../components/Modals';
import { today, addDays, fmtDate, fmtTime, inr, invTotals, calcAge, dobFromAge } from '../utils';

const last10 = (p) => String(p || '').replace(/\D/g, '').slice(-10);

export default function Portal() {
  const { data, addAppointment, addPatient, open } = useStore();
  const [me, setMe] = useState(null);
  const [view, setView] = useState('home'); // home | book | done
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [err, setErr] = useState('');
  const [bk, setBk] = useState({ doctorId: data.doctors[0].id, date: addDays(today(), 1), time: '', reason: '', name: '', age: '', gender: 'Male' });
  const [done, setDone] = useState(null);
  const T = today();

  const login = () => {
    const p = data.patients.find((x) => last10(x.phone) === last10(phone) && x.dob === dob);
    if (!p) return setErr('No patient found with this mobile number and date of birth. New here? Use “Book as a new patient”.');
    setErr(''); setMe(p.id);
  };
  const patient = me && data.patients.find((p) => p.id === me);
  const doc = data.doctors.find((d) => d.id === bk.doctorId);
  const slots = slotsFor(doc);
  const taken = new Set(data.appointments.filter((a) => a.doctorId === bk.doctorId && a.date === bk.date && !['Cancelled', 'No-show'].includes(a.status)).map((a) => a.time));
  const set = (k, v) => setBk((x) => ({ ...x, [k]: v }));
  const [newPt, setNewPt] = useState(false);

  const confirm = () => {
    let pid = patient?.id;
    if (!pid) {
      const found = data.patients.find((x) => last10(x.phone) === last10(phone));
      pid = found ? found.id : addPatient({ name: bk.name.trim(), gender: bk.gender, dob: dobFromAge(bk.age), phone, email: '', address: '', bloodGroup: '', allergies: '', history: '', emergency: '', weight: '', height: '', abhaId: '', consent: { data: true, messages: true, date: T } }).id;
    }
    const a = addAppointment({ patientId: pid, doctorId: bk.doctorId, date: bk.date, time: bk.time, type: 'Online', reason: bk.reason, status: 'Scheduled' });
    setDone({ a, pid });
    setView('done');
  };

  const mine = patient ? {
    appts: data.appointments.filter((a) => a.patientId === patient.id && a.date >= T && !['Cancelled', 'No-show', 'Completed'].includes(a.status)).sort((a, b) => a.date.localeCompare(b.date)),
    labs: data.labOrders.filter((l) => l.patientId === patient.id && l.status === 'Completed').sort((a, b) => b.date.localeCompare(a.date)),
    invs: data.invoices.filter((i) => i.patientId === patient.id).sort((a, b) => b.date.localeCompare(a.date)),
    visits: data.visits.filter((v) => v.patientId === patient.id).sort((a, b) => b.date.localeCompare(a.date)),
  } : null;

  const Book = (
    <div className="pcard">
      <button className="btn ghost sm" onClick={() => { setView('home'); setNewPt(false); }}><ArrowLeft size={14} /> Back</button>
      <h3 style={{ margin: '8px 0 14px' }}>Book an appointment</h3>
      <div className="fg">
        {!patient && <>
          <Field label="Full name" req><input className="inp" value={bk.name} onChange={(e) => set('name', e.target.value)} /></Field>
          <Field label="Mobile number" req><input className="inp" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98xxx xxxxx" /></Field>
          <Field label="Age" req><input className="inp" type="number" min="0" max="120" value={bk.age} onChange={(e) => set('age', e.target.value)} /></Field>
          <Field label="Gender"><select className="inp" value={bk.gender} onChange={(e) => set('gender', e.target.value)}><option>Male</option><option>Female</option><option>Other</option></select></Field>
        </>}
        <Field label="Doctor"><select className="inp" value={bk.doctorId} onChange={(e) => setBk((x) => ({ ...x, doctorId: e.target.value, time: '' }))}>{data.doctors.map((d) => <option key={d.id} value={d.id}>{d.name} – {d.dept} ({inr(d.fee)})</option>)}</select></Field>
        <Field label="Date"><input className="inp" type="date" min={T} value={bk.date} onChange={(e) => setBk((x) => ({ ...x, date: e.target.value, time: '' }))} /></Field>
        <Field label="Reason for visit" full><input className="inp" value={bk.reason} onChange={(e) => set('reason', e.target.value)} placeholder="e.g. Fever for 2 days" /></Field>
        <Field label={`Choose a time (${doc.start}–${doc.end})`} full>
          <div className="slots">{slots.map((s) => <button key={s} type="button" disabled={taken.has(s) || (bk.date === T && s < new Date().toTimeString().slice(0, 5))} className={'slotbtn' + (bk.time === s ? ' on' : '')} onClick={() => set('time', s)}>{fmtTime(s)}</button>)}</div>
        </Field>
      </div>
      <button className="btn primary mt16" disabled={!bk.time || (!patient && (!bk.name.trim() || last10(phone).length < 10 || bk.age === ''))} onClick={confirm}>Confirm booking</button>
      {!patient && <div className="small muted mt8">By booking you agree to the clinic storing your details and sending appointment messages.</div>}
    </div>
  );

  return (
    <div className="portal">
      <header className="portal-h">
        <BrandMark size={34} /><div><b>{data.clinic.name}</b><div className="small muted">Patient portal · online booking</div></div>
        <div className="grow" />
        {patient && <><span className="small muted">{patient.name}</span><button className="btn sm" onClick={() => { setMe(null); setView('home'); setPhone(''); setDob(''); }}><LogOut size={14} /> Sign out</button></>}
      </header>
      <main className="portal-b">
        {view === 'done' && done && (
          <div className="pcard center">
            <CheckCircle2 size={46} color="#16a34a" />
            <h2 style={{ margin: '10px 0 4px' }}>Appointment booked</h2>
            <p className="muted">Token <b>#{done.a.token}</b> · {doc.name} · {fmtDate(done.a.date)} at {fmtTime(done.a.time)}<br />Please arrive 10 minutes early. {data.clinic.address}</p>
            <button className="btn primary" onClick={() => { setView('home'); setDone(null); setNewPt(false); }}>Done</button>
          </div>
        )}
        {view === 'book' && Book}
        {view === 'home' && !patient && (
          <div className="pcard">
            <h2 style={{ marginBottom: 4 }}>Welcome</h2>
            <p className="muted" style={{ marginTop: 0 }}>Sign in to see your reports, bills and appointments.</p>
            <div className="fg">
              <Field label="Registered mobile number"><input className="inp" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98xxx xxxxx" /></Field>
              <Field label="Date of birth"><input className="inp" type="date" value={dob} onChange={(e) => setDob(e.target.value)} /></Field>
            </div>
            {err && <div className="small red-t mt8">{err}</div>}
            <div className="flex gap8 mt16 wrap">
              <button className="btn primary" disabled={!phone || !dob} onClick={login}>Sign in</button>
              <button className="btn" onClick={() => { setNewPt(true); setView('book'); }}><CalendarPlus size={15} /> Book as a new patient</button>
            </div>
            <div className="small muted mt16">Demo: sign in with any sample patient’s mobile number and date of birth from the clinic software.</div>
          </div>
        )}
        {view === 'home' && patient && (
          <>
            <div className="pcard flex between items-c wrap gap12">
              <div><h2 style={{ marginBottom: 2 }}>Hello, {patient.name.split(' ')[0]}</h2><div className="muted small">{patient.uhid} · {calcAge(patient.dob)} yrs{patient.abhaId ? ` · ABHA ${patient.abhaId}` : ''}</div></div>
              <button className="btn primary" onClick={() => setView('book')}><CalendarPlus size={15} /> Book appointment</button>
            </div>
            <div className="pcard"><h3>Upcoming appointments</h3>
              {mine.appts.map((a) => <div key={a.id} className="prow"><span><b>{fmtDate(a.date)} · {fmtTime(a.time)}</b><div className="small muted">{data.doctors.find((d) => d.id === a.doctorId).name} · token #{a.token}</div></span><Badge>{a.status}</Badge></div>)}
              {!mine.appts.length && <div className="muted small">No upcoming appointments.</div>}
            </div>
            <div className="pcard"><h3><FileText size={16} style={{ verticalAlign: -3 }} /> Lab reports</h3>
              {mine.labs.map((l) => <div key={l.id} className="prow"><span><b>{l.no}</b><div className="small muted">{l.tests.map((t) => t.name).join(', ')} · {fmtDate(l.date)}</div></span><button className="btn sm" onClick={() => open('print', { kind: 'lab', orderId: l.id })}><Printer size={14} /> View / print</button></div>)}
              {!mine.labs.length && <div className="muted small">No reports yet.</div>}
            </div>
            <div className="pcard"><h3><Receipt size={16} style={{ verticalAlign: -3 }} /> Bills</h3>
              {mine.invs.slice(0, 8).map((i) => { const t = invTotals(i); return <div key={i.id} className="prow"><span><b>{i.no}</b><div className="small muted">{fmtDate(i.date)} · {inr(t.total)}{t.due > 0 ? ` · due ${inr(t.due)}` : ''}</div></span><span className="flex gap8 items-c"><Badge>{t.status}</Badge><button className="btn sm" onClick={() => open('print', { kind: 'invoice', invoiceId: i.id })}><Printer size={14} /></button></span></div>; })}
            </div>
            <div className="pcard"><h3>Prescriptions</h3>
              {mine.visits.slice(0, 6).map((v) => <div key={v.id} className="prow"><span><b>{v.diagnosis}</b><div className="small muted">{fmtDate(v.date)} · {data.doctors.find((d) => d.id === v.doctorId).name}</div></span><button className="btn sm" onClick={() => open('print', { kind: 'rx', visit: v })}><Printer size={14} /> View</button></div>)}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
