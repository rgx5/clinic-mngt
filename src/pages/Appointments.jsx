import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, CalendarPlus, List, LayoutGrid, CalendarX } from 'lucide-react';
import { useStore, go } from '../store';
import { PageHead, Badge, Avatar, Empty } from '../components/ui';
import ApptActions from '../components/ApptActions';
import { slotsFor } from '../components/Modals';
import { today, addDays, fmtDay, fmtTime, APPT_STATUS } from '../utils';

export default function Appointments() {
  const { data, pt, dr, open, setApptStatus, session } = useStore();
  const [date, setDate] = useState(today());
  const [doc, setDoc] = useState('all');
  const [view, setView] = useState('grid');
  const day = data.appointments.filter((a) => a.date === date && (doc === 'all' || a.doctorId === doc)).sort((a, b) => a.time.localeCompare(b.time));
  const docs = data.doctors.filter((d) => doc === 'all' || d.id === doc);
  const wd = new Date(date + 'T00:00:00').getDay();
  const cnt = (s) => day.filter((a) => a.status === s).length;

  return (
    <>
      <PageHead title="Appointments" sub={fmtDay(date)}>
        <button className="btn primary" onClick={() => open('book', { date })}><CalendarPlus size={16} /> Book appointment</button>
      </PageHead>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="flex gap12 wrap items-c">
          <div className="flex gap8 items-c">
            <button className="btn icon" onClick={() => setDate(addDays(date, -1))}><ChevronLeft size={18} /></button>
            <input type="date" className="inp" style={{ width: 160 }} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
            <button className="btn icon" onClick={() => setDate(addDays(date, 1))}><ChevronRight size={18} /></button>
            <button className="btn" onClick={() => setDate(today())}>Today</button>
          </div>
          <select className="inp" style={{ width: 220 }} value={doc} onChange={(e) => setDoc(e.target.value)}>
            <option value="all">All doctors</option>
            {data.doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <div className="grow" />
          <div className="flex gap8 wrap small">
            <Badge tone="blue">{cnt('Scheduled')} booked</Badge><Badge tone="amber">{cnt('Checked-in')} waiting</Badge><Badge tone="purple">{cnt('In Consultation')} inside</Badge><Badge tone="green">{cnt('Completed')} done</Badge>
          </div>
          <div className="pills">
            <button className={'pill' + (view === 'grid' ? ' on' : '')} onClick={() => setView('grid')}><LayoutGrid size={13} style={{ verticalAlign: -2 }} /> Day sheet</button>
            <button className={'pill' + (view === 'list' ? ' on' : '')} onClick={() => setView('list')}><List size={13} style={{ verticalAlign: -2 }} /> List</button>
          </div>
        </div>
      </div>

      {view === 'list' ? (
        <div className="card flush">
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Time</th><th>Token</th><th>Patient</th><th>Doctor</th><th>Type</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {day.map((a) => (
                  <tr key={a.id}>
                    <td className="nowrap"><b>{fmtTime(a.time)}</b></td>
                    <td><span className="tok sm">{a.token}</span></td>
                    <td><div className="cell-p" style={{ cursor: 'pointer' }} onClick={() => go('/patients/' + a.patientId)}><Avatar name={pt(a.patientId).name} size={30} /><div><b>{pt(a.patientId).name}</b><div className="small muted">{a.reason}</div></div></div></td>
                    <td className="small">{dr(a.doctorId).name}<div className="muted">{dr(a.doctorId).dept}</div></td>
                    <td className="small">{a.type}</td>
                    <td>
                      <select className="inp" style={{ width: 150, padding: '4px 8px' }} value={a.status} onChange={(e) => setApptStatus(a.id, e.target.value)}>
                        {APPT_STATUS.map((s) => <option key={s}>{s}</option>)}
                      </select>
                    </td>
                    <td><ApptActions a={a} doctorMode={session.role === 'Doctor'} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!day.length && <Empty icon={CalendarX} title="No appointments on this day" text="Book one with the button above." />}
          </div>
        </div>
      ) : (
        <div className="qgrid" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(250px, 1fr))` }}>
          {docs.map((d) => {
            const slots = slotsFor(d);
            const mine = day.filter((a) => a.doctorId === d.id);
            const active = mine.filter((a) => !['Cancelled', 'No-show'].includes(a.status));
            const extras = mine.filter((a) => !slots.includes(a.time) || ['Cancelled', 'No-show'].includes(a.status));
            const off = !d.days.includes(wd);
            return (
              <div key={d.id} className="qcard">
                <div className="qcard-h">
                  <Avatar name={d.name} size={34} />
                  <div className="grow"><b>{d.name}</b><div className="small muted">{d.dept} · {d.start}–{d.end}</div></div>
                  <Badge tone={off ? 'gray' : 'green'}>{off ? 'Off' : `${active.length}/${slots.length}`}</Badge>
                </div>
                <div style={{ padding: '6px 10px 10px', display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 520, overflow: 'auto' }}>
                  {off && !mine.length && <div className="small muted" style={{ padding: 8 }}>Not on duty this day.</div>}
                  {(!off || mine.length > 0) && slots.map((s) => {
                    const a = active.find((x) => x.time === s);
                    return a ? (
                      <div key={s} className="apptbox" onClick={() => go('/patients/' + a.patientId)}>
                        <div className="flex between small"><b>{fmtTime(s)} · #{a.token}</b><Badge>{a.status}</Badge></div>
                        <div><b>{pt(a.patientId).name}</b></div>
                        <div className="small muted">{a.reason?.slice(0, 40)}</div>
                      </div>
                    ) : (
                      <div key={s} className="slot-free small" style={{ padding: '3px 8px', borderRadius: 6 }} onClick={() => open('book', { doctorId: d.id, date, time: s })}>{fmtTime(s)} · free</div>
                    );
                  })}
                  {extras.length > 0 && <div className="small muted" style={{ marginTop: 6 }}>Other entries</div>}
                  {extras.map((a) => (
                    <div key={a.id} className="apptbox" style={{ opacity: ['Cancelled', 'No-show'].includes(a.status) ? 0.55 : 1 }}>
                      <div className="flex between small"><b>{fmtTime(a.time)} · #{a.token}</b><Badge>{a.status}</Badge></div>
                      <div>{pt(a.patientId).name}</div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
