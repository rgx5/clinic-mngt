import React from 'react';
import { CalendarCheck, UserPlus, CalendarPlus, Footprints, Receipt } from 'lucide-react';
import { useStore, go } from '../store';
import { today, addDays, fmtTime, inr, invTotals, nowTime, diffDays, parseD, fmtDay } from '../utils';
import { PageHead, Badge, Empty } from '../components/ui';
import ApptActions from '../components/ApptActions';
import { Bars } from '../components/charts';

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

  return (
    <>
      <PageHead title={`${greet}, ${session.first || session.name}`} sub={fmtDay(T)}>
        <button className="btn" onClick={() => open('book', { walkIn: true })}><Footprints size={16} /> Walk-in token</button>
        {money && <button className="btn" onClick={() => open('newInvoice')}><Receipt size={16} /> New invoice</button>}
        <button className="btn" onClick={() => open('register')}><UserPlus size={16} /> Register patient</button>
        <button className="btn primary" onClick={() => open('book')}><CalendarPlus size={16} /> New appointment</button>
      </PageHead>

      <div className="dstats">
        <div><span>Booked</span><b>{live.length}</b></div>
        <div><span>Waiting</span><b>{waiting.length}</b></div>
        <div><span>In consultation</span><b>{inCons.length}</b></div>
        <div><span>Completed</span><b>{done.length}</b></div>
        {money && <div><span>Collected today</span><b>{inr(collected)}</b></div>}
        <div><span>Beds</span><b>{occ} / {data.beds.length}</b></div>
      </div>

      <div className="dlayout">
        <section className="dmain">
          <div className="dtabs">
            {tabs.map(([k, label, list]) => (
              <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{label} ({list.length})</button>
            ))}
          </div>
          <div className="tbl-wrap">
            <table className="dtbl">
              <thead><tr><th>Token</th><th>Patient</th><th>Doctor</th><th>Time</th><th>Status</th><th style={{ textAlign: 'right' }}>Action</th></tr></thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id}>
                    <td><b>#{a.token}</b></td>
                    <td style={{ cursor: 'pointer' }} onClick={() => go('/patients/' + a.patientId)}>
                      <b>{pt(a.patientId).name}</b>
                      <div className="small muted">{a.type} · {a.reason?.slice(0, 36)}</div>
                    </td>
                    <td className="small">{dr(a.doctorId).name.replace('Dr. ', 'Dr ')}</td>
                    <td className="nowrap">{fmtTime(a.time)}</td>
                    <td><Badge>{a.status}</Badge></td>
                    <td style={{ textAlign: 'right' }}><ApptActions a={a} doctorMode={session.role === 'Doctor'} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && <Empty icon={CalendarCheck} title="Nothing here" text="Use ‘New appointment’ or ‘Walk-in token’." />}
          </div>
        </section>

        <aside className="dside">
          <section className="dsec">
            <h4>Doctors</h4>
            {data.doctors.map((d) => {
              const mine = appts.filter((a) => a.doctorId === d.id);
              const serving = mine.find((a) => a.status === 'In Consultation');
              const w = mine.filter((a) => a.status === 'Checked-in').length;
              const onDuty = d.days.includes(wd);
              return (
                <div key={d.id} className="drow" onClick={() => go('/appointments')}>
                  <span>{d.name.replace('Dr. ', 'Dr ')}</span>
                  <span className="muted small">{serving ? `In room · ${w} waiting` : !onDuty ? 'Off today' : w ? `${w} waiting` : 'Available'}</span>
                </div>
              );
            })}
          </section>
          <section className="dsec">
            <h4>Needs attention</h4>
            <div className="drow" onClick={() => go('/lab')}><span>Lab orders pending</span><b>{pendingLab.length}</b></div>
            {session.role !== 'Doctor' && <div className="drow" onClick={() => go('/pharmacy')}><span>Low or out of stock</span><b>{low.length}</b></div>}
            {session.role !== 'Doctor' && <div className="drow" onClick={() => go('/pharmacy')}><span>Expiring within 45 days</span><b>{expiring.length}</b></div>}
            {money && <div className="drow" onClick={() => go('/billing')}><span>Invoices with dues ({inr(dues)})</span><b>{unpaid.length}</b></div>}
          </section>
          <section className="dsec">
            <h4>Footfall · last 7 days</h4>
            <Bars data={week} height={130} />
          </section>
        </aside>
      </div>
    </>
  );
}

