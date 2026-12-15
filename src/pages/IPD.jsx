import React, { useState } from 'react';
import { BedDouble, BedSingle, Users, Percent, LogOut, Printer, Receipt } from 'lucide-react';
import { useStore, go } from '../store';
import { PageHead, Stat, Badge, Modal, Field, PatientPicker, RxEditor, Avatar } from '../components/ui';
import { today, diffDays, fmtDate, inr } from '../utils';

const days = (a, to = today()) => Math.max(1, diffDays(a.admittedOn, to));

export default function IPD() {
  const { data, pt, dr, open } = useStore();
  const [admitBed, setAdmitBed] = useState(null);
  const [view, setView] = useState(null);
  const [dis, setDis] = useState(null);
  const current = data.admissions.filter((a) => a.status === 'Admitted');
  const occ = Object.fromEntries(current.map((a) => [a.bedId, a]));
  const wards = [...new Set(data.beds.map((b) => b.ward))];
  const history = [...data.admissions].sort((a, b) => (b.dischargedOn || '9999').localeCompare(a.dischargedOn || '9999') || b.admittedOn.localeCompare(a.admittedOn));

  return (
    <>
      <PageHead title="Beds & IPD" sub="Ward occupancy, admissions and discharge summaries" />
      <div className="kpis">
        <Stat icon={BedDouble} label="Occupied beds" value={current.length} tone="amber" />
        <Stat icon={BedSingle} label="Available beds" value={data.beds.length - current.length} tone="green" />
        <Stat icon={Percent} label="Occupancy" value={Math.round((current.length / data.beds.length) * 100) + '%'} tone="blue" />
        <Stat icon={Users} label="Admitted today" value={current.filter((a) => a.admittedOn === today()).length} tone="purple" />
      </div>

      {wards.map((w) => {
        const beds = data.beds.filter((b) => b.ward === w);
        return (
          <div key={w} className="card" style={{ marginBottom: 16 }}>
            <div className="card-h"><h3>{w}</h3><span className="small muted">{inr(beds[0].rate)} / day · {beds.filter((b) => !occ[b.id]).length} free of {beds.length}</span></div>
            <div className="beds">
              {beds.map((b) => {
                const a = occ[b.id];
                return (
                  <button key={b.id} className={'bed ' + (a ? 'occ' : 'free') + (w === 'ICU' ? ' icu' : '')} onClick={() => (a ? setView(a) : setAdmitBed(b))}>
                    <div className="flex between"><b>{b.id}</b><Badge tone={a ? 'amber' : 'green'}>{a ? 'Occupied' : 'Available'}</Badge></div>
                    {a ? (
                      <div style={{ marginTop: 8 }}><b>{pt(a.patientId).name}</b><div className="small muted">{dr(a.doctorId).name}</div><div className="small">Day {days(a)}</div></div>
                    ) : <div className="small muted" style={{ marginTop: 14 }}>Tap to admit a patient</div>}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}

      <div className="card flush">
        <div className="card-h"><h3>Admissions</h3></div>
        <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>Patient</th><th>Bed</th><th>Consultant</th><th>Admitted</th><th>Discharged</th><th>Status</th><th /></tr></thead>
          <tbody>
            {history.map((a) => (
              <tr key={a.id}>
                <td><div className="cell-p" style={{ cursor: 'pointer' }} onClick={() => go('/patients/' + a.patientId)}><Avatar name={pt(a.patientId).name} size={30} /><div><b>{pt(a.patientId).name}</b><div className="small muted">{a.diagnosis.slice(0, 50)}</div></div></div></td>
                <td>{a.bedId}</td><td className="small">{dr(a.doctorId).name}</td>
                <td className="nowrap">{fmtDate(a.admittedOn)}</td><td className="nowrap">{a.dischargedOn ? fmtDate(a.dischargedOn) : '—'}</td>
                <td><Badge>{a.status}</Badge></td>
                <td className="right nowrap">
                  {a.status === 'Admitted' ? <button className="btn sm" onClick={() => setDis(a)}><LogOut size={14} /> Discharge</button> : (
                    <div className="flex gap8" style={{ justifyContent: 'flex-end' }}>
                      {a.invoiceId && <button className="btn sm" onClick={() => open('invoice', { invoiceId: a.invoiceId })}><Receipt size={14} /> Bill</button>}
                      <button className="btn sm" onClick={() => open('print', { kind: 'discharge', admissionId: a.id })}><Printer size={14} /> Summary</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </div>

      {admitBed && <AdmitModal bed={admitBed} onClose={() => setAdmitBed(null)} />}
      {view && <AdmissionModal adm={view} onClose={() => setView(null)} onDischarge={() => { setDis(view); setView(null); }} />}
      {dis && <DischargeModal adm={dis} onClose={() => setDis(null)} />}
    </>
  );
}

function AdmitModal({ bed, onClose }) {
  const { data, admit, toast } = useStore();
  const [f, setF] = useState({ patientId: '', doctorId: data.doctors[0].id, diagnosis: '', attendant: '', depAmt: '', mode: 'Cash' });
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const save = () => {
    admit({ patientId: f.patientId, doctorId: f.doctorId, bedId: bed.id, diagnosis: f.diagnosis, attendant: f.attendant, deposit: { amt: Number(f.depAmt || 0), mode: f.mode } });
    toast(`Admitted to ${bed.ward} · ${bed.id}`);
    onClose();
  };
  return (
    <Modal title={`Admit patient – ${bed.id}`} sub={`${bed.ward} · ${inr(bed.rate)} per day`} onClose={onClose} wide footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!f.patientId || !f.diagnosis} onClick={save}>Admit</button></>}>
      <div className="fg">
        <Field label="Patient" req full><PatientPicker value={f.patientId} onChange={(v) => set('patientId', v)} /></Field>
        <Field label="Consultant"><select className="inp" value={f.doctorId} onChange={(e) => set('doctorId', e.target.value)}>{data.doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></Field>
        <Field label="Attendant name & phone"><input className="inp" value={f.attendant} onChange={(e) => set('attendant', e.target.value)} /></Field>
        <Field label="Provisional diagnosis" req full><input className="inp" value={f.diagnosis} onChange={(e) => set('diagnosis', e.target.value)} /></Field>
        <Field label="Advance deposit (₹)"><input className="inp" type="number" value={f.depAmt} onChange={(e) => set('depAmt', e.target.value)} /></Field>
        <Field label="Mode"><select className="inp" value={f.mode} onChange={(e) => set('mode', e.target.value)}><option>Cash</option><option>UPI</option><option>Card</option></select></Field>
      </div>
    </Modal>
  );
}

function AdmissionModal({ adm, onClose, onDischarge }) {
  const { data, pt, dr, open } = useStore();
  const p = pt(adm.patientId);
  const bed = data.beds.find((b) => b.id === adm.bedId);
  const d = days(adm);
  const est = d * (bed.rate + 800);
  return (
    <Modal title={p.name} sub={`${bed.ward} · ${bed.id} · ${p.uhid}`} onClose={onClose}
      footer={<><button className="btn" onClick={() => go('/patients/' + p.id)}>Patient record</button><button className="btn" onClick={() => open('print', { kind: 'discharge', admissionId: adm.id })}><Printer size={15} /> Draft summary</button><button className="btn primary" onClick={onDischarge}><LogOut size={15} /> Discharge</button></>}>
      <div className="kv">
        <span>Consultant</span><span>{dr(adm.doctorId).name}</span>
        <span>Diagnosis</span><span>{adm.diagnosis}</span>
        <span>Admitted</span><span>{fmtDate(adm.admittedOn)} (day {d})</span>
        <span>Attendant</span><span>{adm.attendant || '—'}</span>
        <span>Deposit</span><span>{inr(adm.deposit?.amt)} ({adm.deposit?.mode})</span>
        <span>Charges so far</span><span><b>{inr(est)}</b> <span className="muted small">bed + nursing/visits, excl. medicines</span></span>
      </div>
      {p.allergies && <div className="chip red mt16">Allergy: {p.allergies}</div>}
    </Modal>
  );
}

function DischargeModal({ adm, onClose }) {
  const { data, pt, discharge, toast, open } = useStore();
  const bed = data.beds.find((b) => b.id === adm.bedId);
  const [f, setF] = useState({ dischargedOn: today(), condition: 'Improved', finalDx: adm.diagnosis, course: '', rx: [], advice: '', followUp: '', extraAmt: '', extraDesc: 'Medicines & consumables' });
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const d = Math.max(1, diffDays(adm.admittedOn, f.dischargedOn));
  const bill = d * (bed.rate + 800) + Number(f.extraAmt || 0);
  const bal = bill - (adm.deposit?.amt || 0);
  const save = () => {
    const { adm: a } = discharge(adm.id, { dischargedOn: f.dischargedOn, extraAmt: f.extraAmt, extraDesc: f.extraDesc, summary: { finalDx: f.finalDx, course: f.course, condition: f.condition, rx: f.rx.filter((r) => r.medicine), advice: f.advice, followUp: f.followUp } });
    toast(`${pt(adm.patientId).name} discharged · bill generated`);
    onClose();
    open('print', { kind: 'discharge', admissionId: a.id });
  };
  return (
    <Modal title={`Discharge – ${pt(adm.patientId).name}`} sub={`${bed.ward} · ${bed.id} · admitted ${fmtDate(adm.admittedOn)}`} onClose={onClose} wide
      footer={<><div className="grow small muted">Stay {d} day(s) · Bill <b>{inr(bill)}</b> · Deposit {inr(adm.deposit?.amt)} · Balance <b>{inr(Math.max(bal, 0))}</b></div><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!f.finalDx || !f.course} onClick={save}>Discharge & generate summary</button></>}>
      <div className="fg">
        <Field label="Discharge date"><input className="inp" type="date" min={adm.admittedOn} value={f.dischargedOn} onChange={(e) => set('dischargedOn', e.target.value)} /></Field>
        <Field label="Condition at discharge"><select className="inp" value={f.condition} onChange={(e) => set('condition', e.target.value)}>{['Recovered', 'Improved', 'Stable', 'Referred', 'LAMA'].map((x) => <option key={x}>{x}</option>)}</select></Field>
        <Field label="Final diagnosis" req full><input className="inp" value={f.finalDx} onChange={(e) => set('finalDx', e.target.value)} /></Field>
        <Field label="Hospital course & treatment given" req full><textarea className="inp" rows="4" value={f.course} onChange={(e) => set('course', e.target.value)} placeholder="Presenting complaints, investigations, treatment, response…" /></Field>
        <Field label="Discharge medication" full><RxEditor rows={f.rx} onChange={(v) => set('rx', v)} /></Field>
        <Field label="Advice (one per line)" full><textarea className="inp" value={f.advice} onChange={(e) => set('advice', e.target.value)} /></Field>
        <Field label="Follow-up date"><input className="inp" type="date" value={f.followUp} onChange={(e) => set('followUp', e.target.value)} /></Field>
        <Field label="Other charges (₹)"><input className="inp" type="number" value={f.extraAmt} onChange={(e) => set('extraAmt', e.target.value)} placeholder="Medicines, procedures…" /></Field>
      </div>
    </Modal>
  );
}
