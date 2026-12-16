import React, { useState } from 'react';
import { CalendarCheck, RefreshCw, ChevronRight } from 'lucide-react';
import { useStore, go } from '../store';
import { today, addDays, fmtTime, inr, invTotals, diffDays, parseD, fmtDay } from '../utils';
import { Badge, Empty } from '../components/ui';
import ApptActions from '../components/ApptActions';
import { Bars } from '../components/charts';

const Kpi = ({ label, value, sub, tone }) => (
  <div className="kcell">
    <div className="kc-l">{label}</div>
    <div className={'kc-v ' + (tone || '')}>{value}</div>
    <div className={'kc-s ' + (tone === 'red' ? 'red' : '')}>{sub}</div>
  </div>
);

const Row = ({ label, value, strong }) => (
  <div className="krow"><span>{label}</span><b className={strong ? 'strong' : ''}>{value}</b></div>
);

export default function Dashboard() {
  const { data, session, pt, dr } = useStore();
  const [, setTick] = useState(0);
  const [metric, setMetric] = useState('patients');
  const [tab, setTab] = useState('all');
  const T = today();
  const money = session.role !== 'Doctor';
  const appts = data.appointments.filter((a) => a.date === T).sort((a, b) => a.time.localeCompare(b.time));
  const live = appts.filter((a) => !['Cancelled', 'No-show'].includes(a.status));
  const waiting = appts.filter((a) => a.status === 'Checked-in');
  const inCons = appts.filter((a) => a.status === 'In Consultation');
  const done = appts.filter((a) => a.status === 'Completed');
  const pays = data.invoices.flatMap((i) => i.payments);
  const collected = pays.filter((p) => p.date === T).reduce((s, p) => s + p.amt, 0);
  const unpaid = data.invoices.filter((i) => invTotals(i).due > 0);
  const dues = unpaid.reduce((s, i) => s + invTotals(i).due, 0);
  const occ = data.admissions.filter((a) => a.status === 'Admitted').length;
  const hr = new Date().getHours();
  const greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const wd = new Date().getDay();

  const days = Array.from({ length: 14 }, (_, i) => addDays(T, i - 13));
  const series = days.map((d) => ({
    label: String(parseD(d).getDate()),
    color: d === T ? '#0f7b55' : '#c7d2fe',
    value: metric === 'patients'
      ? data.appointments.filter((a) => a.date === d && ['Completed', 'In Consultation', 'Checked-in'].includes(a.status)).length
      : pays.filter((p) => p.date === d).reduce((s, p) => s + p.amt, 0),
  }));

  const low = data.medicines.filter((m) => m.stock <= m.reorder);
  const expiring = data.medicines.filter((m) => m.stock > 0 && diffDays(T, m.expiry) <= 45);
  const pendingLab = data.labOrders.filter((l) => l.status !== 'Completed');
  const attention = [
    ['/workflow', 'Patients waiting to be seen', waiting.length, session.role !== 'Doctor'],
    ['/lab', 'Lab orders pending', pendingLab.length, true],
    ['/pharmacy', 'Low or out of stock', low.length, session.role !== 'Doctor'],
    ['/pharmacy', 'Medicines expiring in 45 days', expiring.length, session.role !== 'Doctor'],
    ['/billing', 'Invoices with dues', unpaid.length, money],
  ].filter((x) => x[3]);

  const tabs = [['all', 'All', appts], ['wait', 'Waiting', waiting], ['cons', 'In consultation', inCons], ['done', 'Completed', done]];
  const rows = tabs.find((t) => t[0] === tab)[2];
  const onDuty = data.doctors.filter((d) => d.days.includes(wd));

  return (
    <>
      <div className="dhead">
        <div>
          <h1>Dashboard</h1>
          <div className="muted">{greet}, {session.first || session.name} · as of {fmtDay(T)}</div>
        </div>
        <button className="btn" onClick={() => setTick((t) => t + 1)}><RefreshCw size={15} /> Refresh</button>
      </div>

      <div className="kstrip">
        <Kpi label="Patients today" value={live.length} sub={`${done.length} completed · ${appts.length - live.length} cancelled / no-show`} />
        <Kpi label="Waiting now" value={waiting.length} sub={`${inCons.length} in consultation`} />
        {money
          ? <Kpi label="Collected today" value={inr(collected)} sub={`${pays.filter((p) => p.date === T).length} payments received`} />
          : <Kpi label="Completed today" value={done.length} sub="consultations finished" />}
        {money
          ? <Kpi label="Receivables" value={inr(dues)} tone={dues > 0 ? 'red' : ''} sub={`${unpaid.length} invoices outstanding`} />
          : <Kpi label="Beds occupied" value={`${occ} / ${data.beds.length}`} sub="inpatients" />}
      </div>

      <div className="drow2">
        <section className="dpanel">
          <div className="dpanel-h">
            <h3>{metric === 'patients' ? 'Patients seen' : 'Collections'} · last 14 days</h3>
            {money && <div className="seg"><button className={metric === 'patients' ? 'on' : ''} onClick={() => setMetric('patients')}>Patients</button><button className={metric === 'money' ? 'on' : ''} onClick={() => setMetric('money')}>Collections</button></div>}
          </div>
          <div style={{ padding: '10px 14px 4px' }}>
            <Bars data={series} width={900} height={250} showEvery={1} fmt={metric === 'money' ? (v) => '₹' + (v >= 1000 ? Math.round(v / 100) / 10 + 'k' : v) : undefined} />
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
                    <td style={{ textAlign: 'right' }}><ApptActions a={a} doctorMode={session.role === 'Doctor'} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && <Empty icon={CalendarCheck} title="Nothing here" text="Use the New button at the top to add a patient or appointment." />}
          </div>
        </section>
        <div className="dside">
          <section className="dpanel">
            <div className="dpanel-h"><h3>Position</h3></div>
            <Row label="In consultation" value={inCons.length} />
            <Row label="Beds occupied" value={`${occ} / ${data.beds.length}`} />
            <Row label="Lab reports pending" value={pendingLab.length} />
            {money && <Row label="Collected this month" value={inr(pays.filter((p) => p.date >= T.slice(0, 8) + '01').reduce((s, p) => s + p.amt, 0))} />}
          </section>
          <section className="dpanel">
            <div className="dpanel-h"><h3>Doctors on duty</h3></div>
            {onDuty.map((d) => {
              const mine = appts.filter((a) => a.doctorId === d.id);
              const serving = mine.find((a) => a.status === 'In Consultation');
              const w = mine.filter((a) => a.status === 'Checked-in').length;
              return <Row key={d.id} label={d.name} value={<span className="muted small" style={{ fontWeight: 500 }}>{serving ? `In room${w ? ` · ${w} waiting` : ''}` : w ? `${w} waiting` : 'Available'}</span>} />;
            })}
            {!onDuty.length && <div className="alldone" style={{ padding: '10px 18px' }}>No doctors scheduled today.</div>}
          </section>
        </div>
      </div>
    </>
  );
}
