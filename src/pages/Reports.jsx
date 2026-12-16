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
  const mm = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const rangeAppts = data.appointments.filter((a) => a.date >= from && a.date <= T);
  const byDoc = data.doctors.map((d) => {
    const dv = visits.filter((v) => v.doctorId === d.id);
    const rev = dv.reduce((s, v) => { const inv = data.invoices.find((i) => i.apptId === v.apptId); return s + (inv ? inv.items.filter((it) => it.kind === 'consult').reduce((t, it) => t + it.qty * it.rate, 0) : 0); }, 0);
    const da = rangeAppts.filter((a) => a.doctorId === d.id && a.status !== 'Cancelled');
    const ns = da.filter((a) => a.status === 'No-show').length;
    const waits = da.filter((a) => a.checkedInAt && a.startedAt).map((a) => Math.max(0, mm(a.startedAt) - mm(a.checkedInAt)));
    return { d, n: dv.length, rev, ns, nsRate: da.length ? Math.round((ns / da.length) * 100) : 0, wait: waits.length ? Math.round(waits.reduce((s, x) => s + x, 0) / waits.length) : null };
  });
  const allWaits = byDoc.filter((x) => x.wait != null);
  const avgWait = allWaits.length ? Math.round(allWaits.reduce((s, x) => s + x.wait, 0) / allWaits.length) : null;
  const totNs = rangeAppts.filter((a) => a.status === 'No-show').length;
  const nsAll = rangeAppts.filter((a) => a.status !== 'Cancelled').length;
  const expList = (data.expenses || []).filter((e) => e.date >= from && e.date <= T);
  const spent = expList.reduce((s, e) => s + e.amount, 0);
  const expByCat = Object.entries(expList.reduce((m, e) => ((m[e.category] = (m[e.category] || 0) + e.amount), m), {})).sort((a, b) => b[1] - a[1]);

  // GST-style register: clinical services are exempt; medicines taxed at the rate set in Settings (MRP-inclusive)
  const gstRate = Number(data.clinic.pharmacyGst ?? 12);
  const regRows = invs.flatMap((i) => {
    const t = invTotals(i);
    const f = t.sub ? t.total / t.sub : 1;
    const who = i.patientId ? data.patients.find((p) => p.id === i.patientId)?.name : i.customer || 'Walk-in';
    return i.items.map((it) => {
      const net = it.qty * it.rate * f;
      const r = it.kind === 'pharmacy' ? gstRate : 0;
      const taxable = net / (1 + r / 100);
      return [i.no, i.date, who, it.desc, it.kind || 'service', Math.round(taxable * 100) / 100, r + '%', Math.round((net - taxable) * 100) / 100, Math.round(net * 100) / 100];
    });
  });
  const regSum = regRows.reduce((m, r) => { const k = r[6] === '0%' ? 'exempt' : 'taxable'; m[k] += r[8]; m.gst += r[7]; return m; }, { exempt: 0, taxable: 0, gst: 0 });
  const exportReg = () => downloadCSV('sales-register.csv', [['Invoice', 'Date', 'Customer', 'Item', 'Category', 'Taxable value', 'GST rate', 'GST amount', 'Invoice value'], ...regRows]);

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
        <Stat label="Avg. waiting time" value={avgWait == null ? '—' : avgWait + ' min'} sub="check-in to consultation" tone="amber" />
        <Stat label="No-show rate" value={nsAll ? Math.round((totNs / nsAll) * 100) + '%' : '—'} sub={`${totNs} of ${nsAll} appointments`} tone="red" />
        <Stat label="Expenses" value={inr(spent)} sub={`net ${inr(coll - spent)}`} tone="purple" />
      </div>
      <div className="grid2">
        <div className="card"><div className="card-h"><h3>Daily collections</h3></div><Bars data={daily} fmt={inr} /></div>
        <div className="card"><div className="card-h"><h3>Consultations per day</h3></div><Bars data={foot} color="#2563eb" /></div>
        <div className="card"><div className="card-h"><h3>Revenue by service</h3></div><Donut data={split} center={inr(billed).replace(/,\d{3}$/, 'k')} /></div>
        <div className="card"><div className="card-h"><h3>Payment modes</h3></div><Donut data={modes} /></div>
        <div className="card"><div className="card-h"><h3>Top diagnoses</h3></div><HBars data={dx} color="#7c3aed" /></div>
        <div className="card flush" style={{ gridColumn: '1 / -1' }}>
          <div className="card-h"><h3>Doctor-wise performance</h3></div>
          <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Doctor</th><th className="right">Visits</th><th className="right">Consult revenue</th><th className="right">No-show</th><th className="right">Avg wait</th></tr></thead>
            <tbody>{byDoc.map(({ d, n, rev, ns, nsRate, wait }) => <tr key={d.id}><td><b>{d.name}</b><div className="small muted">{d.dept}</div></td><td className="right">{n}</td><td className="right">{inr(rev)}</td><td className="right">{ns} <span className="muted small">({nsRate}%)</span></td><td className="right">{wait == null ? '—' : wait + ' min'}</td></tr>)}</tbody>
          </table></div>
        </div>
        <div className="card">
          <div className="card-h"><h3>Income vs expenses</h3></div>
          <div className="krow" style={{ padding: '8px 0' }}><span>Collections</span><b className="green-t">{inr(coll)}</b></div>
          <div className="krow" style={{ padding: '8px 0' }}><span>Expenses</span><b className="red-t">– {inr(spent)}</b></div>
          <div className="krow" style={{ padding: '8px 0', fontSize: 16 }}><span>Net</span><b className={coll - spent < 0 ? 'red-t' : ''}>{inr(coll - spent)}</b></div>
          {expByCat.map(([c, v]) => <div key={c} className="krow small" style={{ padding: '5px 0' }}><span className="muted">{c}</span><span>{inr(v)}</span></div>)}
        </div>
        <div className="card">
          <div className="card-h"><h3>GST-style sales register</h3><button className="btn sm" onClick={exportReg}><Download size={14} /> CSV</button></div>
          <div className="krow" style={{ padding: '8px 0' }}><span>Exempt (clinical services)</span><b>{inr(regSum.exempt)}</b></div>
          <div className="krow" style={{ padding: '8px 0' }}><span>Taxable (medicines @ {gstRate}%)</span><b>{inr(regSum.taxable)}</b></div>
          <div className="krow" style={{ padding: '8px 0' }}><span>GST included in medicine sales</span><b>{inr(regSum.gst)}</b></div>
          <div className="small muted mt8">Clinical services are treated as GST-exempt; the medicine rate is set in Settings and treated as inclusive of MRP. Confirm with your accountant before filing.</div>
        </div>
      </div>
    </>
  );
}
