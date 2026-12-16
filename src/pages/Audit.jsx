import React, { useState } from 'react';
import { Search, Download, ShieldCheck } from 'lucide-react';
import { useStore } from '../store';
import { PageHead, Badge, Empty } from '../components/ui';
import { downloadCSV } from '../utils';

export default function Audit() {
  const { data } = useStore();
  const [q, setQ] = useState('');
  const [role, setRole] = useState('All');
  const s = q.trim().toLowerCase();
  const rows = (data.audit || []).filter((a) => (role === 'All' || a.role === role) && (!s || (a.user + a.action + a.detail).toLowerCase().includes(s)));
  const t = (a) => new Date(a.at).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  return (
    <>
      <PageHead title="Audit log" sub="Who changed what, and when – kept for the latest 500 actions">
        <button className="btn" onClick={() => downloadCSV('audit-log.csv', [['Time', 'User', 'Role', 'Action', 'Detail'], ...rows.map((a) => [t(a), a.user, a.role, a.action, a.detail])])}><Download size={16} /> Export CSV</button>
      </PageHead>
      <div className="card flush">
        <div className="flex gap12 wrap" style={{ padding: 14 }}>
          <div className="search grow" style={{ minWidth: 220 }}><Search size={16} /><input className="inp" placeholder="Search user, action or detail" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="pills">{['All', 'Admin', 'Receptionist', 'Doctor', 'Public'].map((r) => <button key={r} className={'pill' + (role === r ? ' on' : '')} onClick={() => setRole(r)}>{r === 'Public' ? 'Patient portal' : r}</button>)}</div>
        </div>
        <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>Time</th><th>User</th><th>Action</th><th>Detail</th></tr></thead>
          <tbody>{rows.slice(0, 300).map((a) => (
            <tr key={a.id}><td className="nowrap small">{t(a)}</td><td><b>{a.user}</b> <Badge tone="gray">{a.role}</Badge></td><td>{a.action}</td><td className="small muted">{a.detail}</td></tr>
          ))}</tbody>
        </table>{!rows.length && <Empty icon={ShieldCheck} title="No activity recorded yet" text="Actions such as registering patients, billing and editing records appear here." />}</div>
      </div>
    </>
  );
}
