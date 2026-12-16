import React, { useState } from 'react';
import { ShieldCheck, Plus, Send, CheckCircle2, XCircle, Landmark } from 'lucide-react';
import { useStore } from '../store';
import { Badge, Avatar, Empty, Modal, Field, Stat } from '../components/ui';
import { fmtDate, inr, invTotals, today } from '../utils';

export const PAYERS = ['PM-JAY (Ayushman Bharat)', 'Star Health', 'HDFC ERGO', 'ICICI Lombard', 'Care Health', 'Niva Bupa', 'New India Assurance', 'Other TPA / insurer'];
const TONE = { Draft: 'gray', Submitted: 'blue', Approved: 'purple', Settled: 'green', Rejected: 'red' };

export default function Claims() {
  const { data, pt, updateClaim, addPayment, toast } = useStore();
  const [adding, setAdding] = useState(false);
  const [f, setF] = useState('All');
  const claims = [...(data.claims || [])].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id, undefined, { numeric: true }));
  const rows = claims.filter((c) => f === 'All' || c.status === f);
  const sum = (st) => claims.filter((c) => st.includes(c.status)).reduce((s, c) => s + c.claimAmt, 0);
  const inv = (id) => data.invoices.find((i) => i.id === id);

  const settle = (c) => {
    addPayment(c.invoiceId, { amt: c.claimAmt, mode: 'Insurance / TPA', ref: `${c.payer} · ${c.policyNo}` });
    updateClaim(c.id, { status: 'Settled', settledOn: today() });
    toast(`Claim settled – ${inr(c.claimAmt)} added to the invoice as an insurance payment`);
  };

  return (
    <>
      <div className="kpis">
        <Stat label="In process" value={inr(sum(['Draft', 'Submitted']))} sub="draft + submitted" tone="blue" />
        <Stat label="Approved, awaiting settlement" value={inr(sum(['Approved']))} tone="purple" />
        <Stat label="Settled" value={inr(sum(['Settled']))} tone="green" />
        <Stat label="Rejected" value={inr(sum(['Rejected']))} tone="red" />
      </div>
      <div className="card flush">
        <div className="flex gap12 wrap" style={{ padding: 14 }}>
          <div className="pills grow">{['All', 'Draft', 'Submitted', 'Approved', 'Settled', 'Rejected'].map((x) => <button key={x} className={'pill' + (f === x ? ' on' : '')} onClick={() => setF(x)}>{x}</button>)}</div>
          <button className="btn primary" onClick={() => setAdding(true)}><Plus size={16} /> New claim</button>
        </div>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Claim</th><th>Patient</th><th>Payer</th><th>Policy / Card no.</th><th className="right">Claim amount</th><th>Status</th><th /></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td className="nowrap"><b>CLM-{c.id.slice(1).padStart(3, '0')}</b><div className="small muted">{fmtDate(c.date)} · {inv(c.invoiceId)?.no}</div></td>
                  <td><div className="cell-p"><Avatar name={pt(c.patientId).name} size={28} />{pt(c.patientId).name}</div></td>
                  <td>{c.payer}<div className="small muted">{c.kind}</div></td>
                  <td className="small">{c.policyNo}</td>
                  <td className="right"><b>{inr(c.claimAmt)}</b></td>
                  <td><Badge tone={TONE[c.status]}>{c.status}</Badge>{c.note && <div className="small muted">{c.note}</div>}</td>
                  <td className="right nowrap">
                    {c.status === 'Draft' && <button className="btn sm blue" onClick={() => updateClaim(c.id, { status: 'Submitted', date: today() })}><Send size={14} /> Submit</button>}
                    {c.status === 'Submitted' && <div className="flex gap8" style={{ justifyContent: 'flex-end' }}><button className="btn sm green" onClick={() => updateClaim(c.id, { status: 'Approved', note: 'Approved – awaiting settlement' })}><CheckCircle2 size={14} /> Approve</button><button className="btn sm danger" onClick={() => updateClaim(c.id, { status: 'Rejected', note: 'Rejected by payer' })}><XCircle size={14} /> Reject</button></div>}
                    {c.status === 'Approved' && <button className="btn sm amber" onClick={() => settle(c)}><Landmark size={14} /> Mark settled</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <Empty icon={ShieldCheck} title="No claims" text="Create a claim from an invoice for insured or PM-JAY patients." />}
        </div>
      </div>
      {adding && <ClaimModal onClose={() => setAdding(false)} />}
    </>
  );
}

function ClaimModal({ onClose }) {
  const { data, pt, addClaim, toast } = useStore();
  const claimed = new Set((data.claims || []).filter((c) => c.status !== 'Rejected').map((c) => c.invoiceId));
  const invs = data.invoices.filter((i) => i.patientId && !claimed.has(i.id) && invTotals(i).total > 0).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 60);
  const [invId, setInvId] = useState(invs[0]?.id || '');
  const [payer, setPayer] = useState(PAYERS[1]);
  const [policy, setPolicy] = useState('');
  const inv = data.invoices.find((i) => i.id === invId);
  const [amt, setAmt] = useState('');
  const amount = amt === '' ? (inv ? invTotals(inv).total : 0) : Number(amt);
  const save = () => {
    addClaim({ invoiceId: invId, patientId: inv.patientId, payer, kind: payer.startsWith('PM-JAY') ? 'PM-JAY' : 'Insurance', policyNo: policy.trim(), claimAmt: amount });
    toast('Claim created as draft');
    onClose();
  };
  return (
    <Modal title="New insurance / TPA claim" sub="Link an invoice to the payer" onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!inv || !policy.trim() || !(amount > 0)} onClick={save}>Create claim</button></>}>
      <div className="fg">
        <Field label="Invoice" req full>
          <select className="inp" value={invId} onChange={(e) => { setInvId(e.target.value); setAmt(''); }}>
            {invs.map((i) => <option key={i.id} value={i.id}>{i.no} · {pt(i.patientId).name} · {inr(invTotals(i).total)}</option>)}
          </select>
        </Field>
        <Field label="Insurer / TPA" req full><select className="inp" value={payer} onChange={(e) => setPayer(e.target.value)}>{PAYERS.map((p) => <option key={p}>{p}</option>)}</select></Field>
        <Field label={payer.startsWith('PM-JAY') ? 'PM-JAY / Ayushman card no.' : 'Policy / member ID'} req><input className="inp" value={policy} onChange={(e) => setPolicy(e.target.value)} /></Field>
        <Field label="Claim amount (₹)"><input className="inp" type="number" min="1" value={amt === '' ? amount : amt} onChange={(e) => setAmt(e.target.value)} /></Field>
      </div>
    </Modal>
  );
}
