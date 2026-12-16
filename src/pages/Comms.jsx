import React, { useState } from 'react';
import { MessageCircle, MessageSquare, BellRing, CalendarClock, FlaskConical, History, Info } from 'lucide-react';
import { useStore } from '../store';
import { PageHead, Tabs, Badge, Avatar, Empty } from '../components/ui';
import { today, addDays, fmtDate, fmtTime, fmtShort } from '../utils';

const DEF = {
  reminder: 'Hello {name}, this is a reminder of your appointment with {doctor} at {clinic} on {date} at {time}. Please arrive 10 minutes early. Reply to reschedule.',
  recall: 'Hello {name}, your follow-up with {doctor} at {clinic} is due on {date}. Call {phone} or reply to book a slot. Get well soon!',
  report: 'Hello {name}, your lab report {ref} is ready at {clinic}. You can collect it at the front desk (9 AM – 8 PM). Thank you.',
};
const fill = (t, o) => t.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
const digits = (p) => { const d = String(p || '').replace(/\D/g, ''); return d.length === 10 ? '91' + d : d; };

export default function Comms() {
  const { data, pt, dr, logMessage, patchAppt, updateClinic, toast } = useStore();
  const [tab, setTab] = useState('reminder');
  const [edit, setEdit] = useState(false);
  const T = today();
  const tm = { ...DEF, ...(data.clinic.msgT || {}) };
  const [draft, setDraft] = useState(tm);
  const log = data.messages || [];
  const sentKeys = new Set(log.map((m) => m.kind + ':' + m.ref));
  const clinic = data.clinic.name;

  const lastVisit = {};
  data.visits.forEach((v) => { if (!lastVisit[v.patientId] || v.date > lastVisit[v.patientId].date) lastVisit[v.patientId] = v; });

  const lists = {
    reminder: data.appointments.filter((a) => a.date === addDays(T, 1) && a.status === 'Scheduled').map((a) => {
      const p = pt(a.patientId), d = dr(a.doctorId);
      return { key: a.id, p, ref: a.id, sub: `${d.name} · ${fmtShort(a.date)} ${fmtTime(a.time)}`, text: fill(tm.reminder, { name: p.name.split(' ')[0], doctor: d.name, date: fmtDate(a.date), time: fmtTime(a.time), clinic }), after: () => patchAppt(a.id, { reminded: true }) };
    }),
    recall: Object.values(lastVisit).filter((v) => v.followUp && v.followUp <= addDays(T, 7) && v.followUp >= addDays(T, -30) && !data.appointments.some((a) => a.patientId === v.patientId && a.date > v.date && !['Cancelled', 'No-show'].includes(a.status))).map((v) => {
      const p = pt(v.patientId), d = dr(v.doctorId);
      return { key: v.id, p, ref: v.id, sub: `${v.diagnosis} · due ${fmtShort(v.followUp)}${v.followUp < T ? ' (overdue)' : ''}`, text: fill(tm.recall, { name: p.name.split(' ')[0], doctor: d.name, date: fmtDate(v.followUp), clinic, phone: data.clinic.phone }) };
    }),
    report: data.labOrders.filter((l) => l.status === 'Completed' && l.reportedAt >= addDays(T, -7)).map((l) => {
      const p = pt(l.patientId);
      return { key: l.id, p, ref: l.no, sub: `${l.no} · ${l.tests.map((t) => t.name).join(', ').slice(0, 40)}`, text: fill(tm.report, { name: p.name.split(' ')[0], ref: l.no, clinic }) };
    }),
  };
  const rows = lists[tab] || [];

  const send = (r, channel) => {
    if (!r.p.consent?.messages && r.p.consent) return toast(`${r.p.name} has not agreed to receive messages`, 'warn');
    const url = channel === 'WhatsApp' ? `https://wa.me/${digits(r.p.phone)}?text=${encodeURIComponent(r.text)}` : `sms:${digits(r.p.phone)}?body=${encodeURIComponent(r.text)}`;
    window.open(url, '_blank');
    logMessage({ patientId: r.p.id, kind: tab, ref: r.ref, channel, text: r.text });
    r.after?.();
  };

  return (
    <>
      <PageHead title="Messages" sub="Appointment reminders, follow-up recall and report-ready notices">
        <button className="btn" onClick={() => setEdit(!edit)}>Edit message templates</button>
      </PageHead>
      <div className="note"><Info size={16} /> Messages open in WhatsApp / your SMS app with the text ready – staff press send. Fully automatic sending needs the WhatsApp Business API or an SMS gateway, which requires a server and an approved sender account.</div>

      {edit && (
        <div className="card mb8" style={{ marginBottom: 16 }}>
          <div className="card-h"><h3>Message templates</h3><span className="small muted">Use {'{name} {doctor} {date} {time} {clinic} {phone} {ref}'}</span></div>
          {[['reminder', 'Appointment reminder'], ['recall', 'Follow-up recall'], ['report', 'Report ready']].map(([k, l]) => (
            <div key={k} className="field mb8"><label>{l}</label><textarea className="inp" value={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} /></div>
          ))}
          <button className="btn primary" onClick={() => { updateClinic({ msgT: draft }); toast('Templates saved'); setEdit(false); }}>Save templates</button>
        </div>
      )}

      <Tabs tabs={[['reminder', 'Appointment reminders', lists.reminder.length], ['recall', 'Follow-up recall', lists.recall.length], ['report', 'Reports ready', lists.report.length], ['log', 'Sent log', log.length]]} value={tab} onChange={setTab} />

      {tab === 'log' ? (
        <div className="card flush"><div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>When</th><th>Patient</th><th>Type</th><th>Channel</th><th>Message</th></tr></thead>
          <tbody>{log.map((m) => (
            <tr key={m.id}><td className="nowrap small">{new Date(m.at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</td><td><b>{pt(m.patientId)?.name}</b></td><td><Badge tone="blue">{{ reminder: 'Reminder', recall: 'Recall', report: 'Report' }[m.kind]}</Badge></td><td>{m.channel}</td><td className="small muted">{m.text.slice(0, 90)}…</td></tr>
          ))}</tbody>
        </table>{!log.length && <Empty icon={History} title="Nothing sent yet" />}</div></div>
      ) : (
        <div className="card flush"><div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>Patient</th><th>Details</th><th>Message</th><th /></tr></thead>
          <tbody>{rows.map((r) => {
            const sent = sentKeys.has(tab + ':' + r.ref);
            const ok = !r.p.consent || r.p.consent.messages;
            return (
              <tr key={r.key}>
                <td><div className="cell-p"><Avatar name={r.p.name} size={30} /><div><b>{r.p.name}</b><div className="small muted">{r.p.phone}</div></div></div></td>
                <td className="small">{r.sub}</td>
                <td className="small muted" style={{ maxWidth: 360 }}>{r.text.slice(0, 120)}…</td>
                <td className="right nowrap">
                  {sent && <Badge tone="green">Sent</Badge>}{' '}
                  {ok ? <>
                    <button className="btn sm green" onClick={() => send(r, 'WhatsApp')}><MessageCircle size={14} /> WhatsApp</button>{' '}
                    <button className="btn sm" onClick={() => send(r, 'SMS')}><MessageSquare size={14} /> SMS</button>
                  </> : <Badge tone="amber">No message consent</Badge>}
                </td>
              </tr>
            );
          })}</tbody>
        </table>{!rows.length && <Empty icon={tab === 'report' ? FlaskConical : tab === 'recall' ? CalendarClock : BellRing} title="Nothing to send" text="You are all caught up." />}</div></div>
      )}
    </>
  );
}
