import React, { useState } from 'react';
import { Plus, Pencil, Clock, DoorOpen, Phone } from 'lucide-react';
import { useStore } from '../store';
import { PageHead, Avatar, Modal, Field, Badge } from '../components/ui';
import { today, inr } from '../utils';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function Doctors() {
  const { data, session } = useStore();
  const [edit, setEdit] = useState(null);
  const T = today();
  const wd = new Date().getDay();
  return (
    <>
      <PageHead title="Doctors" sub="Consultants, timings and fees">
        {session.role === 'Admin' && <button className="btn primary" onClick={() => setEdit({})}><Plus size={16} /> Add doctor</button>}
      </PageHead>
      <div className="grid2">
        {data.doctors.map((d) => {
          const today_ = data.appointments.filter((a) => a.doctorId === d.id && a.date === T && !['Cancelled', 'No-show'].includes(a.status)).length;
          return (
            <div key={d.id} className="card">
              <div className="flex gap12">
                <Avatar name={d.name} size={52} />
                <div className="grow">
                  <div className="flex between"><b style={{ fontSize: 16 }}>{d.name}</b>{session.role === 'Admin' && <button className="btn ghost sm icon" onClick={() => setEdit(d)}><Pencil size={15} /></button>}</div>
                  <div className="muted small">{d.qual}</div>
                  <div className="mt8"><Badge tone="blue">{d.dept}</Badge> <Badge tone={d.days.includes(wd) ? 'green' : 'gray'}>{d.days.includes(wd) ? 'On duty today' : 'Off today'}</Badge></div>
                </div>
              </div>
              <div className="kv mt16" style={{ gridTemplateColumns: '110px 1fr' }}>
                <span>Reg. no.</span><span>{d.regNo}</span>
                <span>Fee</span><span><b>{inr(d.fee)}</b></span>
                <span>Timing</span><span className="flex gap8 items-c"><Clock size={14} /> {d.start} – {d.end} ({d.slot} min slots)</span>
                <span>Room</span><span className="flex gap8 items-c"><DoorOpen size={14} /> {d.room}</span>
                <span>Phone</span><span className="flex gap8 items-c"><Phone size={14} /> {d.phone}</span>
                <span>Days</span><span className="flex gap8 wrap">{DAYS.map((x, i) => <span key={x} className={'chip' + (d.days.includes(i) ? '' : ' red')} style={d.days.includes(i) ? {} : { background: '#f1f4f7', color: '#9aa8b5' }}>{x}</span>)}</span>
                <span>Today</span><span><b>{today_}</b> appointments</span>
              </div>
            </div>
          );
        })}
      </div>
      {edit && <DoctorModal doc={edit} onClose={() => setEdit(null)} />}
    </>
  );
}

function DoctorModal({ doc, onClose }) {
  const { addDoctor, updateDoctor, toast } = useStore();
  const [f, setF] = useState({ name: '', dept: '', qual: '', regNo: '', fee: 500, days: [1, 2, 3, 4, 5, 6], start: '09:00', end: '13:00', slot: 15, room: '', phone: '', ...doc });
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const save = () => {
    const rec = { ...f, fee: Number(f.fee), slot: Number(f.slot) };
    if (doc.id) { updateDoctor(doc.id, rec); toast('Doctor updated'); } else { addDoctor(rec); toast('Doctor added'); }
    onClose();
  };
  return (
    <Modal title={doc.id ? 'Edit doctor' : 'Add doctor'} onClose={onClose} wide footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!f.name || !f.dept} onClick={save}>Save</button></>}>
      <div className="fg">
        <Field label="Name" req><input className="inp" value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Dr. Full Name" /></Field>
        <Field label="Department" req><input className="inp" value={f.dept} onChange={(e) => set('dept', e.target.value)} /></Field>
        <Field label="Qualifications"><input className="inp" value={f.qual} onChange={(e) => set('qual', e.target.value)} /></Field>
        <Field label="Registration no."><input className="inp" value={f.regNo} onChange={(e) => set('regNo', e.target.value)} /></Field>
        <Field label="Consultation fee (₹)"><input className="inp" type="number" value={f.fee} onChange={(e) => set('fee', e.target.value)} /></Field>
        <Field label="Room"><input className="inp" value={f.room} onChange={(e) => set('room', e.target.value)} /></Field>
        <Field label="Start time"><input className="inp" type="time" value={f.start} onChange={(e) => set('start', e.target.value)} /></Field>
        <Field label="End time"><input className="inp" type="time" value={f.end} onChange={(e) => set('end', e.target.value)} /></Field>
        <Field label="Slot (minutes)"><select className="inp" value={f.slot} onChange={(e) => set('slot', e.target.value)}>{[10, 15, 20, 30].map((x) => <option key={x}>{x}</option>)}</select></Field>
        <Field label="Phone"><input className="inp" value={f.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
        <Field label="Working days" full>
          <div className="pills">{DAYS.map((x, i) => <button type="button" key={x} className={'pill' + (f.days.includes(i) ? ' on' : '')} onClick={() => set('days', f.days.includes(i) ? f.days.filter((d) => d !== i) : [...f.days, i])}>{x}</button>)}</div>
        </Field>
      </div>
    </Modal>
  );
}
