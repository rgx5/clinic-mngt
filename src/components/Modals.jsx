import React, { useState, useMemo } from 'react';
import { Plus, Trash2, IndianRupee, Printer } from 'lucide-react';
import { useStore } from '../store';
import { Modal, Field, PatientPicker, Badge } from './ui';
import { today, nowTime, calcAge, dobFromAge, fmtDate, fmtTime, inr, invTotals, pad } from '../utils';

const BLOOD = ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export function RegisterModal({ onClose, onDone, patient }) {
  const { addPatient, updatePatient, toast, open, close } = useStore();
  const [f, setF] = useState(
    patient || { name: '', gender: 'Male', age: '', dob: '', phone: '', email: '', address: '', bloodGroup: '', allergies: '', history: '', emergency: '', weight: '', height: '', abhaId: '', consent: { data: false, messages: true } }
  );
  const [book, setBook] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const age = f.dob ? calcAge(f.dob) : f.age;
  const abhaOk = !f.abhaId || /^\d{2}-?\d{4}-?\d{4}-?\d{4}$/.test(f.abhaId.trim());
  const ok = f.name.trim() && f.phone.trim() && (f.dob || f.age !== '') && abhaOk && (patient || f.consent?.data);
  const save = () => {
    const rec = { ...f, name: f.name.trim(), dob: f.dob || dobFromAge(f.age), consent: { ...f.consent, date: f.consent?.date || today() } };
    delete rec.age;
    if (patient) {
      updatePatient(patient.id, rec);
      toast('Patient details updated');
      onClose();
      return;
    }
    const p = addPatient(rec);
    toast(`Registered ${p.name} · UHID ${p.uhid}`);
    onClose();
    onDone?.(p);
    if (book) open('book', { patientId: p.id });
  };
  return (
    <Modal title={patient ? 'Edit patient' : 'Register new patient'} sub={patient ? patient.uhid : 'A UHID is generated automatically'} onClose={onClose} wide
      footer={<>
        {!patient && (
          <label className="flex gap8 items-c grow small">
            <input type="checkbox" checked={book} onChange={(e) => setBook(e.target.checked)} /> Book an appointment after saving
          </label>
        )}
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" disabled={!ok} onClick={save}>{patient ? 'Save changes' : 'Register patient'}</button>
      </>}>
      <div className="fg">
        <Field label="Full name" req full><input className="inp" autoFocus value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Ramesh Shinde" /></Field>
        <Field label="Gender" req>
          <select className="inp" value={f.gender} onChange={(e) => set('gender', e.target.value)}>
            <option>Male</option><option>Female</option><option>Other</option>
          </select>
        </Field>
        <Field label="Age (years)" req><input className="inp" type="number" min="0" max="120" value={age} onChange={(e) => setF((p) => ({ ...p, age: e.target.value, dob: '' }))} /></Field>
        <Field label="Date of birth"><input className="inp" type="date" max={today()} value={f.dob} onChange={(e) => set('dob', e.target.value)} /></Field>
        <Field label="Mobile number" req><input className="inp" value={f.phone} onChange={(e) => set('phone', e.target.value)} placeholder="+91 98xxx xxxxx" /></Field>
        <Field label="Email"><input className="inp" type="email" value={f.email} onChange={(e) => set('email', e.target.value)} /></Field>
        <Field label="Blood group"><select className="inp" value={f.bloodGroup} onChange={(e) => set('bloodGroup', e.target.value)}>{BLOOD.map((b) => <option key={b} value={b}>{b || 'Unknown'}</option>)}</select></Field>
        <Field label="Weight (kg)"><input className="inp" type="number" value={f.weight} onChange={(e) => set('weight', e.target.value)} /></Field>
        <Field label="Height (cm)"><input className="inp" type="number" value={f.height} onChange={(e) => set('height', e.target.value)} /></Field>
        <Field label="Address" full><input className="inp" value={f.address} onChange={(e) => set('address', e.target.value)} /></Field>
        <Field label="Known allergies"><input className="inp" value={f.allergies} onChange={(e) => set('allergies', e.target.value)} placeholder="e.g. Penicillin" /></Field>
        <Field label="Existing conditions / history"><input className="inp" value={f.history} onChange={(e) => set('history', e.target.value)} placeholder="e.g. Hypertension, Diabetes" /></Field>
        <Field label="Emergency contact"><input className="inp" value={f.emergency} onChange={(e) => set('emergency', e.target.value)} placeholder="Name – phone" /></Field>
        <Field label="ABHA ID (optional)" hint={abhaOk ? '14 digits, e.g. 12-3456-7890-1234' : ''}><input className="inp" style={abhaOk ? {} : { borderColor: '#dc2626' }} value={f.abhaId || ''} onChange={(e) => set('abhaId', e.target.value)} placeholder="12-3456-7890-1234" />{!abhaOk && <div className="small red-t">Enter a valid 14-digit ABHA number</div>}</Field>
        <Field label="Consent" full>
          <label className="flex gap8 items-c small"><input type="checkbox" checked={!!f.consent?.data} onChange={(e) => set('consent', { ...f.consent, data: e.target.checked })} /> Patient consents to storage of their health records <span className="req">*</span></label>
          <label className="flex gap8 items-c small mt8"><input type="checkbox" checked={!!f.consent?.messages} onChange={(e) => set('consent', { ...f.consent, messages: e.target.checked })} /> Patient agrees to receive appointment, report and follow-up messages (WhatsApp / SMS)</label>
        </Field>
      </div>
    </Modal>
  );
}

export const slotsFor = (d) => {
  const out = [];
  const [sh, sm] = d.start.split(':').map(Number);
  const [eh, em] = d.end.split(':').map(Number);
  for (let m = sh * 60 + sm; m < eh * 60 + em; m += d.slot) out.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`);
  return out;
};

export function BookModal({ onClose, patientId = '', doctorId, date, time, walkIn }) {
  const { data, addAppointment, toast } = useStore();
  const [f, setF] = useState({ patientId, doctorId: doctorId || data.doctors[0].id, date: date || today(), time: time || '', type: walkIn ? 'Walk-in' : 'New', reason: '' });
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const doc = data.doctors.find((d) => d.id === f.doctorId);
  const slots = useMemo(() => slotsFor(doc), [doc]);
  const taken = new Set(data.appointments.filter((a) => a.doctorId === f.doctorId && a.date === f.date && !['Cancelled', 'No-show'].includes(a.status)).map((a) => a.time));
  const wd = new Date(f.date + 'T00:00:00').getDay();
  const offDay = !doc.days.includes(wd);
  const t = walkIn ? nowTime() : f.time;
  const save = () => {
    const a = addAppointment({ patientId: f.patientId, doctorId: f.doctorId, date: f.date, time: t, type: f.type, reason: f.reason, status: walkIn ? 'Checked-in' : 'Scheduled' });
    toast(`Token #${a.token} issued · ${doc.name} · ${fmtTime(t)}`);
    onClose();
  };
  return (
    <Modal title={walkIn ? 'Walk-in registration' : 'Book appointment'} sub={walkIn ? 'Patient is checked in and added to the live queue immediately' : 'Pick a doctor, date and a free slot'} onClose={onClose} wide
      footer={<>
        <div className="grow small muted">Consultation fee: <b>{inr(doc.fee)}</b></div>
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" disabled={!f.patientId || !t} onClick={save}>{walkIn ? 'Issue token' : 'Confirm booking'}</button>
      </>}>
      <div className="fg">
        <Field label="Patient" req full><PatientPicker value={f.patientId} onChange={(v) => set('patientId', v)} /></Field>
        <Field label="Doctor" req>
          <select className="inp" value={f.doctorId} onChange={(e) => setF((p) => ({ ...p, doctorId: e.target.value, time: '' }))}>
            {data.doctors.map((d) => <option key={d.id} value={d.id}>{d.name} – {d.dept}</option>)}
          </select>
        </Field>
        {!walkIn && <Field label="Date" req><input className="inp" type="date" min={today()} value={f.date} onChange={(e) => setF((p) => ({ ...p, date: e.target.value, time: '' }))} /></Field>}
        <Field label="Visit type">
          <select className="inp" value={f.type} onChange={(e) => set('type', e.target.value)}>
            <option>New</option><option>Follow-up</option><option>Walk-in</option><option>Emergency</option>
          </select>
        </Field>
        <Field label="Reason / complaint" full><input className="inp" value={f.reason} onChange={(e) => set('reason', e.target.value)} placeholder="e.g. Fever for 2 days" /></Field>
        {!walkIn && (
          <Field label={`Time slot (${doc.start}–${doc.end}, ${doc.slot} min)`} full hint={offDay ? `${doc.name} does not usually sit on this day – booking will still be allowed.` : ''}>
            <div className="slots">
              {slots.map((s) => (
                <button key={s} type="button" disabled={taken.has(s)} className={'slotbtn' + (f.time === s ? ' on' : '')} onClick={() => set('time', s)}>{fmtTime(s)}</button>
              ))}
            </div>
          </Field>
        )}
      </div>
    </Modal>
  );
}

export function NewInvoiceModal({ onClose, patientId = '', items: init = [] }) {
  const { data, createInvoice, toast, open } = useStore();
  const [pid, setPid] = useState(patientId);
  const [customer, setCustomer] = useState('');
  const [items, setItems] = useState(init);
  const [discount, setDiscount] = useState('');
  const [pay, setPay] = useState('');
  const [mode, setMode] = useState('Cash');
  const sub = items.reduce((s, i) => s + i.qty * i.rate, 0);
  const total = Math.max(sub - Number(discount || 0), 0);
  const setItem = (i, k, v) => setItems((l) => l.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const addCat = (val) => {
    if (!val) return;
    const [g, id] = val.split(':');
    let it;
    if (g === 'doc') { const d = data.doctors.find((x) => x.id === id); it = { desc: `Consultation – ${d.name}`, qty: 1, rate: d.fee, kind: 'consult' }; }
    if (g === 'svc') { const s = data.services.find((x) => x.id === id); it = { desc: s.name, qty: 1, rate: s.price, kind: 'service' }; }
    if (g === 'lab') { const s = data.labCatalog.find((x) => x.id === id); it = { desc: s.name, qty: 1, rate: s.price, kind: 'lab' }; }
    setItems((l) => [...l, it]);
  };
  const save = () => {
    const inv = createInvoice({ patientId: pid || null, customer, items: items.filter((i) => i.desc), discount: Number(discount || 0), payment: { amt: Number(pay || 0), mode } });
    toast(`Invoice ${inv.no} created`);
    onClose();
    open('invoice', { invoiceId: inv.id });
  };
  return (
    <Modal title="New invoice" onClose={onClose} wide
      footer={<>
        <div className="grow"><span className="muted small">Total </span><b style={{ fontSize: 18 }}>{inr(total)}</b></div>
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" disabled={(!pid && !customer) || !items.length} onClick={save}>Create invoice</button>
      </>}>
      <div className="fg">
        <Field label="Patient" full><PatientPicker value={pid} onChange={setPid} /></Field>
        {!pid && <Field label="…or walk-in customer name" full><input className="inp" value={customer} onChange={(e) => setCustomer(e.target.value)} /></Field>}
      </div>
      <div className="flex gap8 mt16 wrap">
        <select className="inp grow" value="" onChange={(e) => addCat(e.target.value)}>
          <option value="">+ Add service from catalogue…</option>
          <optgroup label="Consultation">{data.doctors.map((d) => <option key={d.id} value={'doc:' + d.id}>{d.name} – {inr(d.fee)}</option>)}</optgroup>
          <optgroup label="Procedures">{data.services.map((s) => <option key={s.id} value={'svc:' + s.id}>{s.name} – {inr(s.price)}</option>)}</optgroup>
          <optgroup label="Lab tests">{data.labCatalog.map((s) => <option key={s.id} value={'lab:' + s.id}>{s.name} – {inr(s.price)}</option>)}</optgroup>
        </select>
        <button className="btn" onClick={() => setItems((l) => [...l, { desc: '', qty: 1, rate: 0, kind: 'service' }])}><Plus size={15} /> Custom item</button>
      </div>
      <div className="tbl-wrap mt">
        <table className="tbl">
          <thead><tr><th>Description</th><th style={{ width: 80 }}>Qty</th><th style={{ width: 120 }}>Rate (₹)</th><th className="right" style={{ width: 110 }}>Amount</th><th style={{ width: 40 }} /></tr></thead>
          <tbody>
            {items.map((it, i) => (
              <tr key={i}>
                <td><input className="inp" value={it.desc} onChange={(e) => setItem(i, 'desc', e.target.value)} /></td>
                <td><input className="inp" type="number" min="1" value={it.qty} onChange={(e) => setItem(i, 'qty', Math.max(1, Number(e.target.value)))} /></td>
                <td><input className="inp" type="number" min="0" value={it.rate} onChange={(e) => setItem(i, 'rate', Number(e.target.value))} /></td>
                <td className="right"><b>{inr(it.qty * it.rate)}</b></td>
                <td><button className="btn ghost sm icon" onClick={() => setItems((l) => l.filter((_, j) => j !== i))}><Trash2 size={15} /></button></td>
              </tr>
            ))}
            {!items.length && <tr><td colSpan="5" className="center muted">Add services above to build the bill</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="fg mt16">
        <Field label="Discount (₹)"><input className="inp" type="number" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} /></Field>
        <Field label="Receive payment now (₹)">
          <div className="flex gap8">
            <input className="inp" type="number" min="0" value={pay} onChange={(e) => setPay(e.target.value)} />
            <button type="button" className="btn sm" onClick={() => setPay(String(total))}>Full</button>
          </div>
        </Field>
        <Field label="Payment mode">
          <select className="inp" value={mode} onChange={(e) => setMode(e.target.value)}><option>Cash</option><option>UPI</option><option>Card</option><option>Insurance / TPA</option></select>
        </Field>
      </div>
    </Modal>
  );
}

export function InvoiceDetailModal({ onClose, invoiceId }) {
  const { data, pt, addPayment, toast, open } = useStore();
  const inv = data.invoices.find((i) => i.id === invoiceId);
  const t = invTotals(inv);
  const p = inv.patientId ? pt(inv.patientId) : null;
  const [amt, setAmt] = useState(String(t.due));
  const [mode, setMode] = useState('Cash');
  const [ref, setRef] = useState('');
  const collect = () => {
    addPayment(inv.id, { amt: Math.min(Number(amt), t.due), mode, ref });
    toast(`${inr(Math.min(Number(amt), t.due))} received via ${mode}`);
    setAmt('0');
  };
  return (
    <Modal title={`Invoice ${inv.no}`} sub={`${fmtDate(inv.date)} · ${p ? p.name + ' (' + p.uhid + ')' : inv.customer || 'Walk-in customer'}`} onClose={onClose} wide
      footer={<>
        <div className="grow"><Badge>{t.status}</Badge></div>
        <button className="btn" onClick={onClose}>Close</button>
        <button className="btn primary" onClick={() => open('print', { kind: 'invoice', invoiceId: inv.id })}><Printer size={15} /> Print A4</button>
      </>}>
      <div className="tbl-wrap">
        <table className="tbl">
          <thead><tr><th>Description</th><th className="right">Qty</th><th className="right">Rate</th><th className="right">Amount</th></tr></thead>
          <tbody>
            {inv.items.map((it, i) => <tr key={i}><td>{it.desc}</td><td className="right">{it.qty}</td><td className="right">{inr(it.rate)}</td><td className="right">{inr(it.qty * it.rate)}</td></tr>)}
          </tbody>
        </table>
      </div>
      <div className="flex gap16 wrap mt16">
        <div className="grow" style={{ minWidth: 240 }}>
          <b>Payments</b>
          {inv.payments.length ? inv.payments.map((pm) => (
            <div key={pm.id} className="flex between small" style={{ padding: '5px 0', borderBottom: '1px solid #eef2f6' }}>
              <span>{fmtDate(pm.date)} · {pm.mode}{pm.ref ? ` · ${pm.ref}` : ''}</span><b>{inr(pm.amt)}</b>
            </div>
          )) : <div className="muted small">No payment received yet</div>}
        </div>
        <div style={{ minWidth: 220 }}>
          <div className="flex between"><span className="muted">Sub-total</span><b>{inr(t.sub)}</b></div>
          {inv.discount > 0 && <div className="flex between"><span className="muted">Discount</span><b>– {inr(inv.discount)}</b></div>}
          <div className="flex between"><span className="muted">Total</span><b>{inr(t.total)}</b></div>
          <div className="flex between"><span className="muted">Paid</span><b className="green-t">{inr(t.paid)}</b></div>
          <div className="flex between" style={{ fontSize: 17 }}><span>Balance</span><b className={t.due ? 'red-t' : ''}>{inr(t.due)}</b></div>
        </div>
      </div>
      {t.due > 0 && (
        <div className="card mt16" style={{ background: '#f6fbfa' }}>
          <b>Collect payment</b>
          <div className="fg mt8">
            <Field label="Amount (₹)"><input className="inp" type="number" value={amt} onChange={(e) => setAmt(e.target.value)} /></Field>
            <Field label="Mode"><select className="inp" value={mode} onChange={(e) => setMode(e.target.value)}><option>Cash</option><option>UPI</option><option>Card</option><option>Insurance / TPA</option></select></Field>
            <Field label="Reference (optional)"><input className="inp" value={ref} onChange={(e) => setRef(e.target.value)} placeholder="UPI txn / card last 4" /></Field>
            <Field label=" "><button className="btn primary" disabled={!(Number(amt) > 0)} onClick={collect}><IndianRupee size={15} /> Receive</button></Field>
          </div>
        </div>
      )}
    </Modal>
  );
}

export function CertModal({ onClose, patientId }) {
  const { data, pt, open } = useStore();
  const last = [...data.visits].filter((v) => v.patientId === patientId).sort((a, b) => b.date.localeCompare(a.date))[0];
  const [f, setF] = useState({ doctorId: last?.doctorId || data.doctors[0].id, days: 2, from: today(), reason: last?.diagnosis || '' });
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  return (
    <Modal title="Medical certificate" sub={pt(patientId).name} onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={() => { onClose(); open('print', { kind: 'cert', patientId, ...f }); }}>Preview & print</button></>}>
      <div className="fg">
        <Field label="Issuing doctor"><select className="inp" value={f.doctorId} onChange={(e) => set('doctorId', e.target.value)}>{data.doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></Field>
        <Field label="Rest advised (days)"><input className="inp" type="number" min="1" value={f.days} onChange={(e) => set('days', e.target.value)} /></Field>
        <Field label="From"><input className="inp" type="date" value={f.from} onChange={(e) => set('from', e.target.value)} /></Field>
        <Field label="Diagnosis / reason" full><input className="inp" value={f.reason} onChange={(e) => set('reason', e.target.value)} /></Field>
      </div>
    </Modal>
  );
}
