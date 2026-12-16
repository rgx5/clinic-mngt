import React, { useState } from 'react';
import { Plus, Trash2, Wallet, TrendingDown, PiggyBank, Tag } from 'lucide-react';
import { useStore } from '../store';
import { PageHead, Stat, Modal, Field, Empty } from '../components/ui';
import { today, addDays, fmtDate, inr } from '../utils';

export const EXP_CATS = ['Rent', 'Salaries', 'Utilities', 'Medicines & consumables', 'Lab reagents', 'Equipment', 'Maintenance', 'Marketing', 'Other'];

export default function Expenses() {
  const { data, deleteExpense, session } = useStore();
  const [adding, setAdding] = useState(false);
  const [cat, setCat] = useState('All');
  const T = today();
  const ms = T.slice(0, 8) + '01';
  const prevStart = addDays(ms, -1).slice(0, 8) + '01';
  const all = data.expenses || [];
  const month = all.filter((e) => e.date >= ms);
  const prev = all.filter((e) => e.date >= prevStart && e.date < ms);
  const tot = (l) => l.reduce((s, e) => s + e.amount, 0);
  const income = data.invoices.flatMap((i) => i.payments).filter((p) => p.date >= ms).reduce((s, p) => s + p.amt, 0);
  const byCat = Object.entries(month.reduce((m, e) => ((m[e.category] = (m[e.category] || 0) + e.amount), m), {})).sort((a, b) => b[1] - a[1]);
  const rows = [...all].filter((e) => cat === 'All' || e.category === cat).sort((a, b) => b.date.localeCompare(a.date));
  const net = income - tot(month);
  return (
    <>
      <PageHead title="Expenses" sub="Track clinic spending and see your net position">
        <button className="btn primary" onClick={() => setAdding(true)}><Plus size={16} /> Add expense</button>
      </PageHead>
      <div className="kpis">
        <Stat label="Spent this month" value={inr(tot(month))} sub={`last month ${inr(tot(prev))}`} tone="red" />
        <Stat label="Collected this month" value={inr(income)} tone="green" />
        <Stat label="Net this month" value={inr(net)} sub={net >= 0 ? 'collections minus expenses' : 'spending exceeds collections'} tone={net >= 0 ? 'teal' : 'red'} />
        <Stat label="Top category" value={byCat[0]?.[0] || '—'} sub={byCat[0] ? inr(byCat[0][1]) : ''} tone="amber" />
      </div>
      <div className="split">
        <div className="card flush">
          <div className="flex gap12 wrap" style={{ padding: 14 }}>
            <div className="pills">{['All', ...EXP_CATS.filter((c) => all.some((e) => e.category === c))].map((c) => <button key={c} className={'pill' + (cat === c ? ' on' : '')} onClick={() => setCat(c)}>{c}</button>)}</div>
          </div>
          <div className="tbl-wrap"><table className="tbl">
            <thead><tr><th>Date</th><th>Category</th><th>Description</th><th>Paid by</th><th className="right">Amount</th><th /></tr></thead>
            <tbody>{rows.map((e) => (
              <tr key={e.id}><td className="nowrap">{fmtDate(e.date)}</td><td>{e.category}</td><td>{e.desc}</td><td>{e.mode}</td><td className="right"><b>{inr(e.amount)}</b></td>
                <td className="right">{session.role === 'Admin' && <button className="btn sm ghost icon" title="Delete" onClick={() => deleteExpense(e.id)}><Trash2 size={15} /></button>}</td></tr>
            ))}</tbody>
          </table>{!rows.length && <Empty icon={Wallet} title="No expenses yet" />}</div>
        </div>
        <div className="card">
          <div className="card-h"><h3>This month by category</h3></div>
          {byCat.map(([c, v]) => (
            <div key={c} className="krow" style={{ padding: '9px 0', borderTop: '1px solid #efece6' }}><span>{c}</span><b>{inr(v)}</b></div>
          ))}
          {!byCat.length && <div className="muted small">Nothing spent this month.</div>}
        </div>
      </div>
      {adding && <ExpenseModal onClose={() => setAdding(false)} />}
    </>
  );
}

function ExpenseModal({ onClose }) {
  const { addExpense, toast } = useStore();
  const [f, setF] = useState({ date: today(), category: EXP_CATS[0], desc: '', amount: '', mode: 'Cash' });
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  return (
    <Modal title="Add expense" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!f.desc.trim() || !(Number(f.amount) > 0)} onClick={() => { addExpense({ ...f, desc: f.desc.trim() }); toast('Expense recorded'); onClose(); }}>Save expense</button></>}>
      <div className="fg">
        <Field label="Date"><input className="inp" type="date" max={today()} value={f.date} onChange={(e) => set('date', e.target.value)} /></Field>
        <Field label="Category"><select className="inp" value={f.category} onChange={(e) => set('category', e.target.value)}>{EXP_CATS.map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Description" req full><input className="inp" autoFocus value={f.desc} onChange={(e) => set('desc', e.target.value)} placeholder="e.g. Electricity bill – December" /></Field>
        <Field label="Amount (₹)" req><input className="inp" type="number" min="1" value={f.amount} onChange={(e) => set('amount', e.target.value)} /></Field>
        <Field label="Paid by"><select className="inp" value={f.mode} onChange={(e) => set('mode', e.target.value)}><option>Cash</option><option>UPI</option><option>Bank</option><option>Card</option></select></Field>
      </div>
    </Modal>
  );
}
