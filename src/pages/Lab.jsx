import React, { useState } from 'react';
import { FlaskConical, TestTube, ClipboardCheck, Plus, Printer, Search, Beaker } from 'lucide-react';
import { useStore } from '../store';
import { PageHead, Stat, Badge, Avatar, Tabs, Modal, Field, PatientPicker, Empty } from '../components/ui';
import { fmtDate, flagOf, rangeText, today, nowTime, inr } from '../utils';

export default function Lab() {
  const { data, pt, dr, open, updateLabOrder, toast } = useStore();
  const [tab, setTab] = useState('orders');
  const [f, setF] = useState('All');
  const [q, setQ] = useState('');
  const [entry, setEntry] = useState(null);
  const [newOrder, setNewOrder] = useState(false);
  const s = q.trim().toLowerCase();
  const orders = [...data.labOrders].filter((l) => (f === 'All' || l.status === f) && (!s || (pt(l.patientId).name + l.no).toLowerCase().includes(s))).sort((a, b) => (b.date + b.no).localeCompare(a.date + a.no));
  const c = (st) => data.labOrders.filter((l) => l.status === st).length;
  return (
    <>
      <PageHead title="Laboratory" sub="Sample collection, result entry and reports">
        <button className="btn primary" onClick={() => setNewOrder(true)}><Plus size={16} /> New lab order</button>
      </PageHead>
      <div className="kpis">
        <Stat icon={TestTube} label="Awaiting sample" value={c('Ordered')} tone="blue" />
        <Stat icon={Beaker} label="Awaiting results" value={c('Sample Collected')} tone="amber" />
        <Stat icon={ClipboardCheck} label="Reports ready" value={data.labOrders.filter((l) => l.status === 'Completed' && l.reportedAt === today()).length} sub="today" tone="green" />
        <Stat icon={FlaskConical} label="Tests in catalogue" value={data.labCatalog.length} tone="purple" />
      </div>
      <Tabs tabs={[['orders', 'Lab orders'], ['catalog', 'Test catalogue']]} value={tab} onChange={setTab} />
      {tab === 'orders' ? (
        <div className="card flush">
          <div className="flex gap12 wrap" style={{ padding: 14 }}>
            <div className="search grow" style={{ minWidth: 220 }}><Search size={16} /><input className="inp" placeholder="Search patient or lab no" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <div className="pills">{['All', 'Ordered', 'Sample Collected', 'Completed'].map((x) => <button key={x} className={'pill' + (f === x ? ' on' : '')} onClick={() => setF(x)}>{x}</button>)}</div>
          </div>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Lab no</th><th>Patient</th><th>Tests</th><th>Ref. doctor</th><th>Date</th><th>Status</th><th /></tr></thead>
              <tbody>
                {orders.map((l) => {
                  const abn = l.tests.flatMap((t) => t.params).filter((x) => flagOf(x)).length;
                  return (
                    <tr key={l.id}>
                      <td className="nowrap"><b>{l.no}</b></td>
                      <td><div className="cell-p"><Avatar name={pt(l.patientId).name} size={30} /><b>{pt(l.patientId).name}</b></div></td>
                      <td className="small">{l.tests.map((t) => t.name).join(', ')}{l.status === 'Completed' && abn > 0 && <> <Badge tone="red">{abn} flagged</Badge></>}</td>
                      <td className="small">{dr(l.doctorId)?.name}</td>
                      <td className="nowrap">{fmtDate(l.date)}</td>
                      <td><Badge>{l.status}</Badge></td>
                      <td className="right nowrap">
                        {l.status === 'Ordered' && <button className="btn sm amber" onClick={() => { updateLabOrder(l.id, { status: 'Sample Collected', collectedAt: nowTime() }); toast('Sample collected – ' + l.no); }}><TestTube size={14} /> Collect sample</button>}
                        {l.status === 'Sample Collected' && <button className="btn sm purple" onClick={() => setEntry(l)}><ClipboardCheck size={14} /> Enter results</button>}
                        {l.status === 'Completed' && <div className="flex gap8" style={{ justifyContent: 'flex-end' }}><button className="btn sm" onClick={() => setEntry(l)}>Edit</button><button className="btn sm green" onClick={() => open('print', { kind: 'lab', orderId: l.id })}><Printer size={14} /> Report</button></div>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!orders.length && <Empty icon={FlaskConical} title="No lab orders" />}
          </div>
        </div>
      ) : (
        <div className="card flush"><div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>Test</th><th>Category</th><th>Parameters</th><th className="right">Price</th></tr></thead>
          <tbody>{data.labCatalog.map((t) => <tr key={t.id}><td><b>{t.name}</b></td><td>{t.category}</td><td className="small muted">{t.params.map((p) => p.name).join(', ')}</td><td className="right">{inr(t.price)}</td></tr>)}</tbody>
        </table></div></div>
      )}
      {entry && <ResultsModal order={entry} onClose={() => setEntry(null)} />}
      {newOrder && <NewOrderModal onClose={() => setNewOrder(false)} />}
    </>
  );
}

export function ResultsModal({ order, onClose }) {
  const { pt, updateLabOrder, toast, open } = useStore();
  const [tests, setTests] = useState(() => JSON.parse(JSON.stringify(order.tests)));
  const set = (ti, pi, v) => setTests((t) => t.map((x, i) => (i !== ti ? x : { ...x, params: x.params.map((p, j) => (j === pi ? { ...p, value: v } : p)) })));
  const complete = tests.every((t) => t.params.every((p) => String(p.value).trim() !== ''));
  const save = (final) => {
    updateLabOrder(order.id, { tests, status: final ? 'Completed' : 'Sample Collected', reportedAt: final ? today() : '' });
    toast(final ? 'Report validated – ready to print' : 'Draft results saved');
    onClose();
    if (final) open('print', { kind: 'lab', orderId: order.id });
  };
  return (
    <Modal title={`Enter results – ${order.no}`} sub={pt(order.patientId).name} onClose={onClose} wide
      footer={<><button className="btn" onClick={() => save(false)}>Save draft</button><button className="btn primary" disabled={!complete} onClick={() => save(true)}>Validate & complete</button></>}>
      {tests.map((t, ti) => (
        <div key={t.testId} style={{ marginBottom: 18 }}>
          <b>{t.name}</b>
          <div className="tbl-wrap"><table className="tbl">
            <thead><tr><th>Parameter</th><th style={{ width: 170 }}>Result</th><th>Unit</th><th>Reference</th><th style={{ width: 60 }}>Flag</th></tr></thead>
            <tbody>
              {t.params.map((p, pi) => { const fl = flagOf(p); return (
                <tr key={p.name}>
                  <td>{p.name}</td>
                  <td><input className="inp" value={p.value} onChange={(e) => set(ti, pi, e.target.value)} style={fl ? { borderColor: '#dc2626', background: '#fff6f6' } : {}} placeholder={p.type === 'text' ? p.normal : ''} /></td>
                  <td>{p.unit}</td><td>{rangeText(p)}</td>
                  <td>{fl && <Badge tone="red">{fl === 'H' ? 'High' : fl === 'L' ? 'Low' : 'Abn'}</Badge>}</td>
                </tr>); })}
            </tbody>
          </table></div>
        </div>
      ))}
    </Modal>
  );
}

export function NewOrderModal({ onClose, patientId = '' }) {
  const { data, createLabOrder, toast } = useStore();
  const [pid, setPid] = useState(patientId);
  const [did, setDid] = useState(data.doctors[0].id);
  const [ids, setIds] = useState([]);
  const [bill, setBill] = useState(true);
  const total = ids.reduce((s, id) => s + data.labCatalog.find((t) => t.id === id).price, 0);
  const tog = (id) => setIds((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  const save = () => { const o = createLabOrder({ patientId: pid, doctorId: did, testIds: ids, addToBill: bill }); toast(`Lab order ${o.no} created`); onClose(); };
  return (
    <Modal title="New lab order" onClose={onClose} wide footer={<><div className="grow"><b>{inr(total)}</b> <span className="muted small">for {ids.length} test(s)</span></div><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!pid || !ids.length} onClick={save}>Create order</button></>}>
      <div className="fg">
        <Field label="Patient" full req><PatientPicker value={pid} onChange={setPid} /></Field>
        <Field label="Referring doctor"><select className="inp" value={did} onChange={(e) => setDid(e.target.value)}>{data.doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></Field>
        <Field label="Billing"><label className="flex gap8 items-c" style={{ paddingTop: 8 }}><input type="checkbox" checked={bill} onChange={(e) => setBill(e.target.checked)} /> Create invoice for these tests</label></Field>
        <Field label="Select tests" full><div className="flex gap8 wrap">{data.labCatalog.map((t) => <button key={t.id} type="button" className={'pill' + (ids.includes(t.id) ? ' on' : '')} onClick={() => tog(t.id)}>{t.name} · {inr(t.price)}</button>)}</div></Field>
      </div>
    </Modal>
  );
}
