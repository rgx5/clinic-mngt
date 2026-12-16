import React, { useState } from 'react';
import { LogIn, ArrowRightCircle, Stethoscope, Receipt, Ban, UserX, MoreHorizontal } from 'lucide-react';
import { useStore, go } from '../store';

export function More({ items }) {
  const [on, setOn] = useState(false);
  return (
    <span className="more menu-wrap" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOn(false)}>
      <button className="btn ghost sm icon" title="More" aria-label="More actions" onClick={() => setOn(!on)}><MoreHorizontal size={17} /></button>
      {on && (
        <div className="menu">
          {items.map(([Icon, label, fn]) => (
            <button key={label} onClick={() => { setOn(false); fn(); }}><Icon size={15} /> {label}</button>
          ))}
        </div>
      )}
    </span>
  );
}

export default function ApptActions({ a, doctorMode }) {
  const { setApptStatus, open, data, session } = useStore();
  const canConsult = session?.role !== 'Receptionist';
  const noShow = [UserX, 'Mark no-show', () => setApptStatus(a.id, 'No-show')];
  const cancel = [Ban, 'Cancel appointment', () => setApptStatus(a.id, 'Cancelled')];
  if (a.status === 'Scheduled')
    return (
      <div className="flex gap8 act items-c" style={{ justifyContent: 'flex-end' }}>
        <button className="btn sm blue" onClick={() => setApptStatus(a.id, 'Checked-in')}><LogIn size={14} /> Check in</button>
        <More items={[noShow, cancel]} />
      </div>
    );
  if (a.status === 'Checked-in')
    return (
      <div className="flex gap8 act items-c" style={{ justifyContent: 'flex-end' }}>
        <button className="btn sm purple" onClick={() => { setApptStatus(a.id, 'In Consultation'); if (doctorMode && canConsult) go('/consult/' + a.id); }}><ArrowRightCircle size={14} /> {doctorMode ? 'Start' : 'Send in'}</button>
        <More items={[cancel]} />
      </div>
    );
  if (a.status === 'In Consultation')
    return canConsult ? (
      <button className="btn sm green" onClick={() => go('/consult/' + a.id)}><Stethoscope size={14} /> Open</button>
    ) : (
      <span className="small muted">With doctor…</span>
    );
  if (a.status === 'Completed') {
    const inv = data.invoices.find((i) => i.apptId === a.id);
    return inv ? <button className="btn sm" onClick={() => open('invoice', { invoiceId: inv.id })}><Receipt size={14} /> Bill</button> : null;
  }
  return null;
}
