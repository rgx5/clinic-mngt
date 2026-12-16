import React, { useState } from 'react';
import { CalendarCheck, RefreshCw, ChevronRight, BellRing, CalendarClock, Phone } from 'lucide-react';
import { useStore, go } from '../store';
import { today, addDays, fmtTime, fmtShort, inr, invTotals, diffDays, fmtDay, nowTime } from '../utils';
import { Badge, Empty, Avatar } from '../components/ui';
import ApptActions from '../components/ApptActions';

const mins = (t) => { const [h, m] = (t || '0:0').split(':').map(Number); return h * 60 + m; };

const Kpi = ({ label, value, sub, tone }) => (
  <div className="kcell">
    <div className="kc-l">{label}</div>
    <div className={'kc-v ' + (tone || '')}>{value}</div>
    <div className={'kc-s ' + (tone || '')}>{sub}</div>
  </div>
);

export default function Dashboard() {
  const { data, session, pt, dr, patchAppt, toast } = useStore();
  const [, setTick] = useState(0);
  const [tab, setTab] = useState('all');
  const T = today();
  const money = session.role !== 'Doctor';
  const isDoc = session.role === 'Doctor';
  const mine = (a) => !isDoc || !session.doctorId || a.doctorId === session.doctorId;
  const appts = data.appointments.filter((a) => a.date === T && mine(a)).sort((a, b) => a.time.localeCompare(b.time));
  const live = appts.filter((a) => !['Cancelled', 'No-show'].includes(a.status));
  const waiting = appts.filter((a) => a.status === 'Checked-in');
  const inCons = appts.filter((a) => a.status === 'In Consultation');
  const done = appts.filter((a) => a.status === 'Completed');

  // live wait = minutes since check-in for patients still waiting
  const nowM = mins(nowTime());
  const waits = waiting.map((a) => Math.max(0, nowM - mins(a.checkedInAt || a.time)));
  const longest = waits.length ? Math.max(...waits) : 0;
  const waitTxt = (m) => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m} min`);

  // money
  const pays = data.invoices.flatMap((i) => i.payments);
  const todayPays = pays.filter((p) => p.date === T);
  const collected = todayPays.reduce((s, p) => s + p.amt, 0);
  const byMode = ['Cash', 'UPI', 'Card'].map((m) => [m, todayPays.filter((p) => p.mode === m).reduce((s, p) => s + p.amt, 0)]).filter((x) => x[1] > 0);
  const unpaid = data.invoices.filter((i) => invTotals(i).due > 0);
  const dues = unpaid.reduce((s, i) => s + invTotals(i).due, 0);

  // no-show rate – last 30 days, before today
  const past = data.appointments.filter((a) => a.date < T && a.date >= addDays(T, -30));
  const noShows = past.filter((a) => a.status === 'No-show').length;
  const nsRate = past.length ? Math.round((noShows / past.length) * 100) : null;

  // follow-ups: latest visit per patient whose follow-up is due within 7 days (or overdue) and not yet rebooked
  const lastVisit = {};
  data.visits.forEach((v) => { if (!lastVisit[v.patientId] || v.date > lastVisit[v.patientId].date) lastVisit[v.patientId] = v; });
  const followUps = Object.values(lastVisit)
    .filter((v) => v.followUp && v.followUp <= addDays(T, 7) && v.followUp >= addDays(T, -30))
    .filter((v) => !data.appointments.some((a) => a.patientId === v.patientId && a.date > v.date && !['Cancelled', 'No-show'].includes(a.status)))
    .sort((a, b) => a.followUp.localeCompare(b.followUp));

  // tomorrow's reminders
  const tmrw = addDays(T, 1);
  const tmrwAppts = data.appointments.filter((a) => a.date === tmrw && a.status === 'Scheduled' && mine(a));
  const toRemind = tmrwAppts.filter((a) => !a.reminded);
  const sendReminders = () => {
    toRemind.forEach((a) => patchAppt(a.id, { reminded: true }));
    toast(`${toRemind.length} reminder${toRemind.length > 1 ? 's' : ''} marked as sent (demo – no real SMS/WhatsApp is sent)`);
  };

  const low = data.medicines.filter((m) => m.stock <= m.reorder);
  const expiring = data.medicines.filter((m) => m.stock > 0 && diffDays(T, m.expiry) <= 45);
  const pendingLab = data.labOrders.filter((l) => l.status !== 'Completed');
  const occ = data.admissions.filter((a) => a.status === 'Admitted').length;
  const wd = new Date().getDay();
  const hr = new Date().getHours();
  const greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';

  const attention = [
    ['/workflow', 'Patients waiting to be seen', waiting.length, !isDoc],
    ['/lab', 'Lab reports pending', pendingLab.length, true],
    ['/appointments', 'Follow-ups due this week', followUps.length, true],
    ['/pharmacy', 'Low or out of stock', low.length, !isDoc],
    ['/pharmacy', 'Medicines expiring in 45 days', expiring.length, !isDoc],
    ['/billing', 'Invoices with dues', unpaid.length, money],
  ].filter((x) => x[3]);

  const tabs = [['all', 'All', appts], ['wait', 'Waiting', waiting], ['cons', 'In consultation', inCons], ['done', 'Completed', done]];
  const rows = tabs.find((t) => t[0] === tab)[2];
  const docs = data.doctors.filter((d) => d.days.includes(wd) || appts.some((a) => a.doctorId === d.id)).filter((d) => !isDoc || !session.doctorId || d.id === session.doctorId);

  return (
    <>
      <div className="dhead">
        <div>
          <h1>Dashboard</h1>
          <div className="muted">{greet}, {session.first || session.name} · {fmtDay(T)}</div>
        </div>
        <button className="btn" onClick={() => setTick((t) => t + 1)}><RefreshCw size={15} /> Refresh</button>
      </div>

      <div className="kstrip">
        <Kpi label="Patients today" value={live.length} sub={`${done.length} seen · ${live.length - done.length} to go`} />
        <Kpi label="Waiting now" value={waiting.length} sub={waiting.length ? `Longest wait ${waitTxt(longest)}` : `${inCons.length} in consultation`} tone={longest >= 45 ? 'red' : ''} />
        {money
          ? <Kpi label="Collected today" value={inr(collected)} sub={byMode.length ? byMode.map(([m, v]) => `${m} ${inr(v)}`).join(' · ') : 'No payments yet'} />
          : <Kpi label="Follow-ups due" value={followUps.length} sub="this week" />}
        {money
          ? <Kpi label="Receivables" value={inr(dues)} tone={dues > 0 ? 'red' : ''} sub={`${unpaid.length} invoices outstanding`} />
          : <Kpi label="No-show rate" value={nsRate == null ? '—' : nsRate + '%'} sub="last 30 days" />}
      </div>

      <div className="drow2">
        <section className="dpanel">
          <div className="dpanel-h"><h3>Live OPD · doctor queues</h3><span className="small muted">{inCons.length} in room · {waiting.length} waiting · <a className="lnk" onClick={() => window.open('#/display', '_blank')}>Open token display</a></span></div>
          <div className="tbl-wrap">
            <table className="dtbl">
              <thead><tr><th>Doctor</th><th>Now in room</th><th>Waiting</th><th>Next token</th><th>Seen / booked</th></tr></thead>
              <tbody>
                {docs.map((d) => {
                  const dm = appts.filter((a) => a.doctorId === d.id);
                  const inRoom = dm.find((a) => a.status === 'In Consultation');
                  const wq = dm.filter((a) => a.status === 'Checked-in');
                  const dl = dm.filter((a) => !['Cancelled', 'No-show'].includes(a.status));
                  return (
                    <tr key={d.id}>
                      <td><b>{d.name}</b><div className="small muted">{d.dept} · {d.start}–{d.end}</div></td>
                      <td>{inRoom ? <span className="dotl busy">#{inRoom.token} {pt(inRoom.patientId).name}</span> : <span className="dotl free">{d.days.includes(wd) ? 'Available' : 'Off today'}</span>}</td>
                      <td>{wq.length ? <b>{wq.length}</b> : <span className="muted">0</span>}</td>
                      <td>{wq[0] ? <span className="tok sm">{wq[0].token}</span> : <span className="muted">—</span>}</td>
                      <td>{dm.filter((a) => a.status === 'Completed').length} / {dl.length}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!docs.length && <Empty icon={CalendarCheck} title="No doctors on duty today" />}
          </div>
        </section>
        <section className="dpanel">
          <div className="dpanel-h"><h3>Needs attention</h3></div>
          {attention.map(([to, label, n]) => (
            <div key={label} className={'arow' + (n ? ' hot' : '')} onClick={() => n && go(to)}>
              <span className="abadge">{n}</span><span className="grow">{label}</span>{n > 0 && <ChevronRight size={16} />}
            </div>
          ))}
        </section>
      </div>

      <div className="drow3">
        <section className="dpanel">
          <div className="dpanel-h">
            <h3>Today's queue</h3>
            <div className="seg">{tabs.map(([k, label, list]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{label} · {list.length}</button>)}</div>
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
                    <td style={{ textAlign: 'right' }}><ApptActions a={a} doctorMode={isDoc} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && <Empty icon={CalendarCheck} title="Nothing here" text="Use the New button at the top to add a patient or appointment." />}
          </div>
        </section>

        <div className="dside">
          <section className="dpanel">
            <div className="dpanel-h"><h3>Follow-ups due</h3><span className="small muted">next 7 days</span></div>
            {followUps.slice(0, 5).map((v) => {
              const p = pt(v.patientId);
              const late = v.followUp < T;
              return (
                <div key={v.id} className="frow">
                  <Avatar name={p.name} size={28} />
                  <div className="grow" style={{ cursor: 'pointer' }} onClick={() => go('/patients/' + p.id)}><b>{p.name}</b><div className="small muted">{v.diagnosis?.slice(0, 30)}</div></div>
                  <div className="right"><div className={'small ' + (late ? 'red-t' : '')} style={{ fontWeight: 600 }}>{late ? 'Overdue · ' : ''}{fmtShort(v.followUp)}</div><a className="small muted" href={'tel:' + p.phone}><Phone size={11} /> Call</a></div>
                </div>
              );
            })}
            {!followUps.length && <div className="alldone" style={{ padding: '10px 20px 14px' }}>No follow-ups due.</div>}
          </section>
          <section className="dpanel">
            <div className="dpanel-h"><h3>Tomorrow's reminders</h3><span className="small muted">{fmtShort(tmrw)}</span></div>
            <div style={{ padding: '14px 20px' }}>
              <div className="flex between items-c">
                <div><b style={{ fontSize: 22 }}>{tmrwAppts.length}</b> <span className="muted">appointments</span><div className="small muted">{tmrwAppts.length - toRemind.length} reminded · {toRemind.length} pending</div></div>
                <button className="btn green sm" disabled={!toRemind.length} onClick={sendReminders}><BellRing size={14} /> Send reminders</button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
