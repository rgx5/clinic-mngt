import React from 'react';
import { CalendarCheck } from 'lucide-react';
import { useStore, go } from '../store';
import { today, addDays, fmtTime, inr, invTotals, nowTime, diffDays, parseD, fmtDay } from '../utils';
import { Badge, Empty } from '../components/ui';
import ApptActions from '../components/ApptActions';

export default function Dashboard() {
  const { data, session, pt, dr, open } = useStore();
  const T = today();
  const money = session.role !== 'Doctor';
  const appts = data.appointments.filter((a) => a.date === T).sort((a, b) => a.time.localeCompare(b.time));
  const live = appts.filter((a) => !['Cancelled', 'No-show'].includes(a.status));
  const waiting = appts.filter((a) => a.status === 'Checked-in');
  const inCons = appts.filter((a) => a.status === 'In Consultation');
  const done = appts.filter((a) => a.status === 'Completed');
  const collected = data.invoices.flatMap((i) => i.payments).filter((p) => p.date === T).reduce((s, p) => s + p.amt, 0);
  const dues = data.invoices.reduce((s, i) => s + invTotals(i).due, 0);
  const occ = data.admissions.filter((a) => a.status === 'Admitted').length;
  const hr = new Date().getHours();
  const greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const wd = new Date().getDay();

  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(T, i - 6);
    return { label: parseD(d).toLocaleDateString('en-IN', { weekday: 'short' }), value: data.appointments.filter((a) => a.date === d && ['Completed', 'In Consultation', 'Checked-in'].includes(a.status)).length };
  });

  const low = data.medicines.filter((m) => m.stock <= m.reorder);
  const expiring = data.medicines.filter((m) => m.stock > 0 && diffDays(T, m.expiry) <= 45);
  const pendingLab = data.labOrders.filter((l) => l.status !== 'Completed');
  const unpaid = data.invoices.filter((i) => invTotals(i).due > 0);

  const [tab, setTab] = React.useState('all');
  const tabs = [
    ['all', 'All', appts],
    ['wait', 'Waiting', waiting],
    ['cons', 'In consultation', inCons],
    ['done', 'Completed', done],
  ];
  const rows = tabs.find((t) => t[0] === tab)[2];

  const attention = [
    ['/lab', 'Lab orders pending', pendingLab.length],
    ...(session.role !== 'Doctor' ? [['/pharmacy', 'Low or out of stock', low.length], ['/pharmacy', 'Expiring within 45 days', expiring.length]] : []),
    ...(money ? [['/billing', `Unpaid invoices · ${inr(dues)}`, unpaid.length]] : []),
  ].filter((x) => x[2] > 0);
  const onDuty = data.doctors.filter((d) => d.days.includes(wd));

  return (
    <>
      <div className="dhead">
        <div>
          <h1>{greet}, {session.first || session.name}</h1>
          <div className="muted">{fmtDay(T)} · {live.length} patients today</div>
        </div>
        {session.role !== 'Doctor' && <button className="btn" onClick={() => go('/workflow')}>Open reception workflow</button>}
      </div>

      <div className="dkpis">
        <div className="dk hot"><span>Waiting now</span><b>{waiting.length}</b><small>checked in, not yet seen</small></div>
        <div className="dk"><span>In consultation</span><b>{inCons.length}</b><small>{done.length} completed so far</small></div>
        <div className="dk"><span>Today's appointments</span><b>{live.length}</b><small>{appts.length - live.length} cancelled / no-show</small></div>
        {money ? <div className="dk"><span>Collected today</span><b>{inr(collected)}</b><small>{occ} of {data.beds.length} beds occupied</small></div>
          : <div className="dk"><span>Beds occupied</span><b>{occ} / {data.beds.length}</b><small>inpatients</small></div>}
      </div>

      <div className="dlayout">
        <section className="dpanel">
          <div className="dpanel-h">
            <h3>Today's patient queue</h3>
            <div className="seg">
              {tabs.map(([k, label, list]) => (
                <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{label} · {list.length}</button>
              ))}
            </div>
          </div>
          <div className="tbl-wrap">
            <table className="dtbl">
              <thead><tr><th>Patient</th><th>Doctor</th><th>Time</th><th>Status</th><th style={{ textAlign: 'right' }}>Action</th></tr></thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id}>
                    <td style={{ cursor: 'pointer' }} onClick={() => go('/patients/' + a.patientId)}>
                      <div className="cell-p"><span className="tok sm">{a.token}</span><div><b>{pt(a.patientId).name}</b><div className="small muted">{a.reason?.slice(0, 40)}</div></div></div>
                    </td>
                    <td className="small nowrap">{dr(a.doctorId).name}</td>
                    <td className="nowrap">{fmtTime(a.time)}</td>
                    <td><Badge>{a.status}</Badge></td>
                    <td style={{ textAlign: 'right' }}><ApptActions a={a} doctorMode={session.role === 'Doctor'} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && <Empty icon={CalendarCheck} title="Nothing here" text="Use the New button at the top to add a patient or appointment." />}
          </div>
        </section>

        <aside className="dside">
          <section className="dpanel dsec">
            <h4>Needs attention</h4>
            {attention.map(([to, label, n]) => (
              <div key={label} className="drow" onClick={() => go(to)}><span>{label}</span><span className="pill-n">{n}</span></div>
            ))}
            {!attention.length && <div className="alldone">All clear – nothing pending.</div>}
          </section>
          <section className="dpanel dsec">
            <h4>Doctors on duty</h4>
            {onDuty.map((d) => {
              const mine = appts.filter((a) => a.doctorId === d.id);
              const serving = mine.find((a) => a.status === 'In Consultation');
              const w = mine.filter((a) => a.status === 'Checked-in').length;
              return (
                <div key={d.id} className="drow" onClick={() => go('/appointments')}>
                  <span>{d.name}</span>
                  <span className="muted small">{serving ? `In room${w ? ` · ${w} waiting` : ''}` : w ? `${w} waiting` : 'Available'}</span>
                </div>
              );
            })}
            {!onDuty.length && <div className="alldone">No doctors scheduled today.</div>}
          </section>
        </aside>
      </div>
    </>
  );
}
