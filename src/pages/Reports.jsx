import React, { useState } from 'react';
import { IndianRupee, Users, Stethoscope, Receipt, Download } from 'lucide-react';
import { useStore } from '../store';
import { PageHead, Stat } from '../components/ui';
import { Bars, Donut, HBars } from '../components/charts';
import { today, addDays, fmtShort, inr, invTotals, downloadCSV } from '../utils';

const COLORS = ['#0e8f84', '#2563eb', '#7c3aed', '#f59e0b', '#ef4444', '#64748b'];

export default function Reports() {
  const { data, dr } = useStore();
  const [range, setRange] = useState(14);
  const T = today();
  const from = addDays(T, -(range - 1));
  const dates = Array.from({ length: range }, (_, i) => addDays(T, i - range + 1));
  const pays = data.invoices.flatMap((i) => i.payments).filter((p) => p.date >= from && p.date <= T);
  const invs = data.invoices.filter((i) => i.date >= from && i.date <= T);
  const visits = data.visits.filter((v) => v.date >= from && v.date <= T);
  const newPts = data.patients.filter((p) => p.registeredOn >= from).length;
  const coll = pays.reduce((s, p) => s + p.amt, 0);
  const billed = invs.reduce((s, i) => s + invTotals(i).total, 0);

  const daily = dates.map((d) => ({ label: fmtShort(d).slice(0, 6), value: pays.filter((p) => p.date === d).reduce((s, p) => s + p.amt, 0) }));
  const foot = dates.map((d) => ({ label: fmtShort(d).slice(0, 6), value: visits.filter((v) => v.date === d).length }));
  const modes = ['Cash', 'UPI', 'Card', 'Insurance / TPA'].map((m, i) => ({ label: m, value: pays.filter((p) => p.mode === m).reduce((s, p) => s + p.amt, 0), color: COLORS[i], fmt: inr })).filter((x) => x.value > 0);
  const kinds = { consult: 'Consultations', lab: 'Laboratory', pharmacy: 'Pharmacy', room: 'Room / IPD', service: 'Procedures' };
  const split = Object.entries(kinds).map(([k, label], i) => ({ label, color: COLORS[i], fmt: inr, value: invs.flatMap((x) => x.items).filter((it) => (it.kind || 'service') === k).reduce((s, it) => s + it.qty * it.rate, 0) })).filter((x) => x.value > 0);
  const dx = Object.entries(visits.reduce((m, v) => ((m[v.diagnosis] = (m[v.diagnosis] || 0) + 1), m), {})).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([label, value]) => ({ label, value }));
  const byDoc = data.doctors.map((d) => {
    const dv = visits.filter((v) => v.doctorId === d.id);
    const rev = dv.reduce((s, v) => { const inv = data.invoices.find((i) => i.apptId === v.apptId); return s + (inv ? inv.items.filter((it) => it.kind === 'consult').reduce((t, it) => t + it.qty * it.rate, 0) : 0); }, 0);
    return { d, n: dv.length, rev };
  });

  const exp = () => downloadCSV('daily-summary.csv', [['Date', 'Collections', 'Consultations'], ...dates.map((d, i) => [d, daily[i].value, foot[i].value])]);

  return (
    <>
      <PageHead title="Reports & analytics" sub={`${fmtShort(from)} – ${fmtShort(T)}`}>
        <div className="pills">{[7, 14, 30].map((r) => <button key={r} className={'pill' + (range === r ? ' on' : '')} onClick={() => setRange(r)}>Last {r} days</button>)}</div>
        <button className="btn" onClick={exp}><Download size={16} /> Export CSV</button>
      </PageHead>
      <div className="kpis">
        <Stat icon={IndianRupee} label="Collections" value={inr(coll)} sub={`${inr(billed)} billed`} tone="green" />
        <Stat icon={Stethoscope} label="Consultations" value={visits.length} sub={`${(visits.length / range).toFixed(1)} per day`} tone="blue" />
        <Stat icon={Users} label="New patients" value={newPts} tone="purple" />
        <Stat icon={Receipt} label="Avg. bill value" value={inr(invs.length ? billed / invs.length : 0)} sub={`${invs.length} invoices`} tone="teal" />
      </div>
      <div className="grid2">
        <div className="card"><div className="card-h"><h3>Daily collections</h3></div><Bars data={daily} fmt={inr} /></div>
        <div className="card"><div className="card-h"><h3>Consultations per day</h3></div><Bars data={foot} color="#2563eb" /></div>
        <div className="card"><div className="card-h"><h3>Revenue by service</h3></div><Donut data={split} center={inr(billed).replace(/,\d{3}$/, 'k')} /></div>
        <div className="card"><div className="card-h"><h3>Payment modes</h3></div><Donut data={modes} /></div>
        <div className="card"><div className="card-h"><h3>Top diagnoses</h3></div><HBars data={dx} color="#7c3aed" /></div>
        <div className="card flush">
          <div className="card-h"><h3>Doctor-wise</h3></div>
          <table className="tbl"><thead><tr><th>Doctor</th><th className="right">Visits</th><th className="right">Consult revenue</th></tr></thead>
            <tbody>{byDoc.map(({ d, n, rev }) => <tr key={d.id}><td><b>{d.name}</b><div className="small muted">{d.dept}</div></td><td className="right">{n}</td><td className="right">{inr(rev)}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    </>
  );
}
