import React, { useState, useMemo } from 'react';
import { Search, UserPlus, Users } from 'lucide-react';
import { useStore, go } from '../store';
import { PageHead, Avatar, Empty, Badge } from '../components/ui';
import { calcAge, fmtDate, inr, invTotals, today } from '../utils';

export default function Patients() {
  const { data, open } = useStore();
  const [q, setQ] = useState('');
  const [g, setG] = useState('All');
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return data.patients
      .map((p) => {
        const vs = data.visits.filter((v) => v.patientId === p.id).map((v) => v.date).sort();
        const dues = data.invoices.filter((i) => i.patientId === p.id).reduce((t, i) => t + invTotals(i).due, 0);
        return { ...p, last: vs[vs.length - 1], dues, nVisits: vs.length };
      })
      .filter((p) => (!s || (p.name + p.phone + p.uhid).toLowerCase().includes(s)) && (g === 'All' || (g === 'Dues' ? p.dues > 0 : g === 'New' ? p.registeredOn >= today().slice(0, 8) + '01' : p.gender === g)))
      .sort((a, b) => b.id.localeCompare(a.id, undefined, { numeric: true }));
  }, [data, q, g]);
  return (
    <>
      <PageHead title="Patients" sub={`${data.patients.length} registered patients`}>
        <button className="btn primary" onClick={() => open('register')}><UserPlus size={16} /> Register patient</button>
      </PageHead>
      <div className="card flush">
        <div className="flex gap12 wrap" style={{ padding: 14 }}>
          <div className="search grow" style={{ minWidth: 220 }}>
            <Search size={16} />
            <input className="inp" placeholder="Search by name, phone or UHID" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="pills">
            {['All', 'Male', 'Female', 'New', 'Dues'].map((x) => <button key={x} className={'pill' + (g === x ? ' on' : '')} onClick={() => setG(x)}>{x === 'New' ? 'New this month' : x === 'Dues' ? 'With dues' : x}</button>)}
          </div>
        </div>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Patient</th><th>Age / Sex</th><th>Phone</th><th>Conditions</th><th>Last visit</th><th className="right">Dues</th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="click" onClick={() => go('/patients/' + p.id)}>
                  <td><div className="cell-p"><Avatar name={p.name} /><div><b>{p.name}</b><div className="small muted">{p.uhid}{p.allergies && <span className="red-t"> · Allergy: {p.allergies}</span>}</div></div></div></td>
                  <td>{calcAge(p.dob)} / {p.gender[0]}</td>
                  <td className="nowrap">{p.phone}</td>
                  <td className="small">{p.history || <span className="muted">—</span>}</td>
                  <td className="nowrap">{p.last ? fmtDate(p.last) : <Badge tone="blue">New</Badge>}</td>
                  <td className="right">{p.dues ? <b className="red-t">{inr(p.dues)}</b> : <span className="muted">—</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <Empty icon={Users} title="No patients found" text="Try a different search or register a new patient." />}
        </div>
      </div>
    </>
  );
}
