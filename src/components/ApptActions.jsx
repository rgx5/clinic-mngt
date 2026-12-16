import React from 'react';
import { LogIn, ArrowRightCircle, Stethoscope, Receipt, Ban, UserX } from 'lucide-react';
import { useStore, go } from '../store';

export default function ApptActions({ a, doctorMode }) {
  const { setApptStatus, open, data, session } = useStore();
  const canConsult = session?.role !== 'Receptionist';
  if (a.status === 'Scheduled')
    return (
      <div className="flex gap8 act">
        <button className="btn sm blue" onClick={() => setApptStatus(a.id, 'Checked-in')}><LogIn size={14} /> Check-in</button>
        <button className="btn sm ghost icon red-t" title="Mark no-show" onClick={() => setApptStatus(a.id, 'No-show')}><UserX size={15} /></button>
        <button className="btn sm ghost icon red-t" title="Cancel appointment" onClick={() => setApptStatus(a.id, 'Cancelled')}><Ban size={15} /></button>
      </div>
    );
  if (a.status === 'Checked-in')
    return (
      <div className="flex gap8 act">
        {canConsult ? (
          <button className="btn sm purple" onClick={() => { setApptStatus(a.id, 'In Consultation'); if (doctorMode) go('/consult/' + a.id); }}><ArrowRightCircle size={14} /> {doctorMode ? 'Start' : 'Send in'}</button>
        ) : (
          <button className="btn sm purple" onClick={() => setApptStatus(a.id, 'In Consultation')}><ArrowRightCircle size={14} /> Send in</button>
        )}
        <button className="btn sm ghost icon red-t" title="Cancel" onClick={() => setApptStatus(a.id, 'Cancelled')}><Ban size={15} /></button>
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
    return inv ? <button className="btn sm amber" onClick={() => open('invoice', { invoiceId: inv.id })}><Receipt size={14} /> Bill</button> : null;
  }
  return null;
}
