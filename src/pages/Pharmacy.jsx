import React, { useState } from 'react';
import { Pill, PackageX, CalendarClock, Boxes, Plus, Search, PackagePlus, ShoppingCart, Trash2, FileDown } from 'lucide-react';
import { useStore } from '../store';
import { PageHead, Stat, Badge, Tabs, Modal, Field, PatientPicker, Empty } from '../components/ui';
import { today, diffDays, fmtDate, inr, rxQty } from '../utils';

const status = (m) => {
  const dd = diffDays(today(), m.expiry);
  if (dd < 0) return 'Expired';
  if (m.stock === 0) return 'Out';
  if (m.stock <= m.reorder) return 'Low';
  if (dd <= 60) return 'Expiring';
  return 'OK';
};

export default function Pharmacy() {
  const { data, addMedicine, restock, toast } = useStore();
  const [tab, setTab] = useState('inv');
  const [q, setQ] = useState('');
  const [f, setF] = useState('All');
  const [stockFor, setStockFor] = useState(null);
  const [adding, setAdding] = useState(false);
  const s = q.trim().toLowerCase();
  const rows = data.medicines.filter((m) => (!s || (m.name + m.generic).toLowerCase().includes(s)) && (f === 'All' || (f === 'Low' ? ['Low', 'Out'].includes(status(m)) : status(m) === f))).sort((a, b) => a.name.localeCompare(b.name));
  const low = data.medicines.filter((m) => ['Low', 'Out'].includes(status(m))).length;
  const exp = data.medicines.filter((m) => ['Expiring', 'Expired'].includes(status(m)) || (m.stock > 0 && diffDays(today(), m.expiry) <= 60)).length;
  const value = data.medicines.reduce((t, m) => t + m.stock * m.price, 0);
  return (
    <>
      <PageHead title="Pharmacy" sub="Inventory, expiry tracking and counter dispensing">
        <button className="btn" onClick={() => setAdding(true)}><Plus size={16} /> New medicine</button>
        <button className="btn primary" onClick={() => setTab('sale')}><ShoppingCart size={16} /> Dispense</button>
      </PageHead>
      <div className="kpis">
        <Stat icon={Boxes} label="Medicines" value={data.medicines.length} tone="blue" />
        <Stat icon={PackageX} label="Low / out of stock" value={low} tone="amber" />
        <Stat icon={CalendarClock} label="Expiring ≤ 60 days" value={exp} tone="red" />
        <Stat icon={Pill} label="Stock value (at MRP)" value={inr(value)} tone="teal" />
      </div>
      <Tabs tabs={[['inv', 'Inventory'], ['sale', 'Counter dispense']]} value={tab} onChange={setTab} />
      {tab === 'inv' ? (
        <div className="card flush">
          <div className="flex gap12 wrap" style={{ padding: 14 }}>
            <div className="search grow" style={{ minWidth: 220 }}><Search size={16} /><input className="inp" placeholder="Search medicine or generic name" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <div className="pills">{['All', 'Low', 'Expiring', 'Expired', 'OK'].map((x) => <button key={x} className={'pill' + (f === x ? ' on' : '')} onClick={() => setF(x)}>{x === 'Low' ? 'Low / out' : x}</button>)}</div>
          </div>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Medicine</th><th>Form</th><th>Batch</th><th>Expiry</th><th className="right">Stock</th><th className="right">MRP</th><th>Status</th><th /></tr></thead>
              <tbody>
                {rows.map((m) => (
                  <tr key={m.id}>
                    <td><b>{m.name}</b><div className="small muted">{m.generic}</div></td>
                    <td>{m.form}</td><td className="small">{m.batch}</td>
                    <td className="nowrap">{fmtDate(m.expiry)}</td>
                    <td className="right"><b>{m.stock}</b><div className="small muted">reorder {m.reorder}</div></td>
                    <td className="right">{inr(m.price)}</td>
                    <td><Badge>{status(m)}</Badge></td>
                    <td className="right"><button className="btn sm" onClick={() => setStockFor(m)}><PackagePlus size={14} /> Add stock</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && <Empty icon={Pill} title="No medicines match" />}
          </div>
        </div>
      ) : <Dispense />}
      {stockFor && <StockModal med={stockFor} onClose={() => setStockFor(null)} onSave={(v) => { restock(stockFor.id, v); toast(`${v.qty} units added to ${stockFor.name}`); setStockFor(null); }} />}
      {adding && <NewMedModal onClose={() => setAdding(false)} onSave={(m) => { addMedicine(m); toast('Medicine added to inventory'); setAdding(false); }} />}
    </>
  );
}

function StockModal({ med, onClose, onSave }) {
  const [v, setV] = useState({ qty: '', batch: '', expiry: '' });
  return (
    <Modal title={`Add stock – ${med.name}`} sub={`Current stock ${med.stock}`} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!(Number(v.qty) > 0)} onClick={() => onSave(v)}>Add to stock</button></>}>
      <div className="fg">
        <Field label="Quantity received" req><input className="inp" type="number" min="1" value={v.qty} onChange={(e) => setV({ ...v, qty: e.target.value })} /></Field>
        <Field label="New batch no."><input className="inp" value={v.batch} onChange={(e) => setV({ ...v, batch: e.target.value })} /></Field>
        <Field label="Expiry date"><input className="inp" type="date" value={v.expiry} onChange={(e) => setV({ ...v, expiry: e.target.value })} /></Field>
      </div>
    </Modal>
  );
}

function NewMedModal({ onClose, onSave }) {
  const [m, setM] = useState({ name: '', generic: '', form: 'Tablet', price: '', stock: '', reorder: '20', expiry: '', batch: '' });
  const set = (k, v) => setM((x) => ({ ...x, [k]: v }));
  return (
    <Modal title="New medicine" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!m.name || !m.price || !m.expiry} onClick={() => onSave({ ...m, price: Number(m.price), stock: Number(m.stock || 0), reorder: Number(m.reorder || 0) })}>Save</button></>}>
      <div className="fg">
        <Field label="Brand / name" req full><input className="inp" value={m.name} onChange={(e) => set('name', e.target.value)} /></Field>
        <Field label="Generic name"><input className="inp" value={m.generic} onChange={(e) => set('generic', e.target.value)} /></Field>
        <Field label="Form"><select className="inp" value={m.form} onChange={(e) => set('form', e.target.value)}>{['Tablet', 'Capsule', 'Syrup', 'Injection', 'Cream', 'Gel', 'Sachet', 'Drops'].map((x) => <option key={x}>{x}</option>)}</select></Field>
        <Field label="MRP per unit (₹)" req><input className="inp" type="number" value={m.price} onChange={(e) => set('price', e.target.value)} /></Field>
        <Field label="Opening stock"><input className="inp" type="number" value={m.stock} onChange={(e) => set('stock', e.target.value)} /></Field>
        <Field label="Reorder level"><input className="inp" type="number" value={m.reorder} onChange={(e) => set('reorder', e.target.value)} /></Field>
        <Field label="Expiry" req><input className="inp" type="date" value={m.expiry} onChange={(e) => set('expiry', e.target.value)} /></Field>
        <Field label="Batch no."><input className="inp" value={m.batch} onChange={(e) => set('batch', e.target.value)} /></Field>
      </div>
    </Modal>
  );
}

function Dispense() {
  const { data, dispense, toast, open } = useStore();
  const [pid, setPid] = useState('');
  const [customer, setCustomer] = useState('');
  const [lines, setLines] = useState([]);
  const [discount, setDiscount] = useState('');
  const [mode, setMode] = useState('Cash');
  const sub = lines.reduce((s, l) => s + l.qty * l.rate, 0);
  const total = Math.max(sub - Number(discount || 0), 0);
  const add = (id) => {
    const m = data.medicines.find((x) => x.id === id);
    if (!m || lines.some((l) => l.medId === id)) return;
    setLines((l) => [...l, { medId: id, name: m.name, qty: 1, rate: m.price, max: m.stock }]);
  };
  const loadRx = () => {
    const v = [...data.visits].filter((x) => x.patientId === pid).sort((a, b) => b.date.localeCompare(a.date))[0];
    if (!v) return toast('No prescription found for this patient', 'warn');
    const next = [];
    let miss = 0;
    v.rx.forEach((r) => {
      const m = data.medicines.find((x) => x.name === r.medicine);
      if (m && m.stock > 0) next.push({ medId: m.id, name: m.name, qty: Math.min(rxQty(r.freq, r.duration), m.stock), rate: m.price, max: m.stock });
      else miss++;
    });
    setLines(next);
    toast(`Loaded ${next.length} item(s) from ${fmtDate(v.date)}${miss ? ` · ${miss} unavailable` : ''}`);
  };
  const complete = () => {
    const inv = dispense({ patientId: pid || null, customer, items: lines, discount: Number(discount || 0), payment: { amt: total, mode } });
    toast(`Sale complete – ${inv.no}`);
    setLines([]); setPid(''); setCustomer(''); setDiscount('');
    open('print', { kind: 'invoice', invoiceId: inv.id });
  };
  return (
    <div className="card">
      <div className="fg">
        <Field label="Patient (optional)" full><PatientPicker value={pid} onChange={setPid} /></Field>
        {!pid && <Field label="Customer name (walk-in)"><input className="inp" value={customer} onChange={(e) => setCustomer(e.target.value)} /></Field>}
        <Field label="Add medicine">
          <select className="inp" value="" onChange={(e) => add(e.target.value)}>
            <option value="">Select medicine…</option>
            {data.medicines.filter((m) => m.stock > 0).sort((a, b) => a.name.localeCompare(b.name)).map((m) => <option key={m.id} value={m.id}>{m.name} · {m.stock} in stock</option>)}
          </select>
        </Field>
        {pid && <Field label=" "><button className="btn" onClick={loadRx}><FileDown size={15} /> Load from latest prescription</button></Field>}
      </div>
      <div className="tbl-wrap mt16">
        <table className="tbl">
          <thead><tr><th>Medicine</th><th style={{ width: 110 }}>Qty</th><th className="right">Rate</th><th className="right">Amount</th><th style={{ width: 40 }} /></tr></thead>
          <tbody>
            {lines.map((l, i) => (
              <tr key={l.medId}>
                <td><b>{l.name}</b><div className="small muted">{l.max} in stock</div></td>
                <td><input className="inp" type="number" min="1" max={l.max} value={l.qty} onChange={(e) => setLines((x) => x.map((y, j) => (j === i ? { ...y, qty: Math.min(Math.max(1, Number(e.target.value)), y.max) } : y)))} /></td>
                <td className="right">{inr(l.rate)}</td><td className="right"><b>{inr(l.qty * l.rate)}</b></td>
                <td><button className="btn ghost sm icon" onClick={() => setLines((x) => x.filter((_, j) => j !== i))}><Trash2 size={15} /></button></td>
              </tr>
            ))}
            {!lines.length && <tr><td colSpan="5" className="center muted">Add medicines to start a sale</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="fg mt16">
        <Field label="Discount (₹)"><input className="inp" type="number" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} /></Field>
        <Field label="Payment mode"><select className="inp" value={mode} onChange={(e) => setMode(e.target.value)}><option>Cash</option><option>UPI</option><option>Card</option></select></Field>
        <Field label="Payable"><div style={{ fontSize: 24, fontWeight: 800 }}>{inr(total)}</div></Field>
        <Field label=" "><button className="btn primary" disabled={!lines.length || (!pid && !customer.trim())} onClick={complete}><ShoppingCart size={16} /> Complete sale & print</button></Field>
      </div>
    </div>
  );
}
