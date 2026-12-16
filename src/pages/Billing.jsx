import React, { useState } from 'react';
import { Receipt, IndianRupee, AlertCircle, FileText, Plus, Search, Printer, Download } from 'lucide-react';
import { useStore } from '../store';
import { PageHead, Stat, Badge, Avatar, Empty, Tabs } from '../components/ui';
import Claims from './Claims';
import { today, addDays, fmtDate, inr, invTotals, downloadCSV } from '../utils';

export default function Billing() {
  const { data, pt, open } = useStore();
  const [q, setQ] = useState('');
  const [f, setF] = useState('All');
  const [tab, setTab] = useState('invoices');
  const T = today();
  const rows = data.invoices
    .map((i) => ({ ...i, t: invTotals(i), who: i.patientId ? pt(i.patientId)?.name : i.customer || 'Walk-in' }))
    .filter((i) => (f === 'All' || i.t.status === f) && (!q.trim() || (i.who + i.no).toLowerCase().includes(q.trim().toLowerCase())))
    .sort((a, b) => (b.date + b.no).localeCompare(a.date + a.no));
  const pays = data.invoices.flatMap((i) => i.payments);
  const todayC = pays.filter((p) => p.date === T).reduce((s, p) => s + p.amt, 0);
  const monthC = pays.filter((p) => p.date >= T.slice(0, 8) + '01').reduce((s, p) => s + p.amt, 0);
  const dues = data.invoices.reduce((s, i) => s + invTotals(i).due, 0);
  const todayN = data.invoices.filter((i) => i.date === T).length;
  const modes = ['Cash', 'UPI', 'Card'].map((m) => [m, pays.filter((p) => p.date === T && p.mode === m).reduce((s, p) => s + p.amt, 0)]);

  const exportCsv = () => downloadCSV('invoices.csv', [['Invoice', 'Date', 'Patient', 'Total', 'Paid', 'Due', 'Status'], ...rows.map((i) => [i.no, i.date, i.who, i.t.total, i.t.paid, i.t.due, i.t.status])]);

  return (
    <>
      <PageHead title="Billing" sub="Invoices, collections and outstanding dues">
        <button className="btn" onClick={exportCsv}><Download size={16} /> Export CSV</button>
        <button className="btn primary" onClick={() => open('newInvoice')}><Plus size={16} /> New invoice</button>
      </PageHead>
      <Tabs tabs={[['invoices', 'Invoices'], ['claims', 'Insurance & TPA claims']]} value={tab} onChange={setTab} />
      {tab === 'claims' ? <Claims /> : <>
      <div className="kpis">
        <Stat icon={IndianRupee} label="Collected today" value={inr(todayC)} sub={modes.map(([m, v]) => `${m} ${inr(v)}`).join(' · ')} tone="green" />
        <Stat icon={Receipt} label="Collected this month" value={inr(monthC)} tone="teal" />
        <Stat icon={AlertCircle} label="Outstanding dues" value={inr(dues)} sub={`${data.invoices.filter((i) => invTotals(i).due > 0).length} invoices`} tone="red" />
        <Stat icon={FileText} label="Invoices today" value={todayN} tone="blue" />
      </div>
      <div className="card flush">
        <div className="flex gap12 wrap" style={{ padding: 14 }}>
          <div className="search grow" style={{ minWidth: 220 }}><Search size={16} /><input className="inp" placeholder="Search invoice no or patient" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="pills">{['All', 'Unpaid', 'Partial', 'Paid'].map((x) => <button key={x} className={'pill' + (f === x ? ' on' : '')} onClick={() => setF(x)}>{x}</button>)}</div>
        </div>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Invoice</th><th>Date</th><th>Patient</th><th>Items</th><th className="right">Total</th><th className="right">Paid</th><th className="right">Due</th><th>Status</th><th /></tr></thead>
            <tbody>
              {rows.slice(0, 80).map((i) => (
                <tr key={i.id} className="click" onClick={() => open('invoice', { invoiceId: i.id })}>
                  <td className="nowrap"><b>{i.no}</b></td>
                  <td className="nowrap">{fmtDate(i.date)}</td>
                  <td><div className="cell-p"><Avatar name={i.who} size={28} /><span>{i.who}</span></div></td>
                  <td className="small muted">{i.items.map((x) => x.desc).join(', ').slice(0, 46)}</td>
                  <td className="right">{inr(i.t.total)}</td>
                  <td className="right">{inr(i.t.paid)}</td>
                  <td className="right">{i.t.due ? <b className="red-t">{inr(i.t.due)}</b> : '—'}</td>
                  <td><Badge>{i.t.status}</Badge></td>
                  <td className="right"><button className="btn sm ghost icon" title="Print" onClick={(e) => { e.stopPropagation(); open('print', { kind: 'invoice', invoiceId: i.id }); }}><Printer size={15} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <Empty icon={Receipt} title="No invoices" />}
        </div>
        {rows.length > 80 && <div className="small muted center" style={{ padding: 10 }}>Showing latest 80 of {rows.length} invoices</div>}
      </div>
      </>}
    </>
  );
}
