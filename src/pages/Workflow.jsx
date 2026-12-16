import React, { useState } from 'react';
import { FileText, UserPlus, Footprints, LogIn, Send, FlaskConical, TestTube, ClipboardCheck, Printer, Receipt, ArrowRight, Stethoscope } from 'lucide-react';
import { useStore, go } from '../store';
import { PageHead, Badge, Avatar } from '../components/ui';
import { ResultsModal, NewOrderModal } from './Lab';
import { today, fmtTime, nowTime, inr, invTotals } from '../utils';

function Col({ cls, icon: Icon, title, sub, count, children }) {
  return (
    <div className={'fcol ' + cls}>
      <div className="fcol-h"><Icon size={17} /> {title}<span className="n">{count}</span></div>
      <div className="fcol-s">{sub}</div>
      {count ? children : <div className="fempty">Nobody here</div>}
    </div>
  );
}

export default function Workflow() {
  const { data, pt, dr, open, setApptStatus, updateLabOrder, toast, session } = useStore();
  const [entry, setEntry] = useState(null);
  const [labFor, setLabFor] = useState(null);
  const t = today();
  const appts = data.appointments.filter((a) => a.date === t).sort((a, b) => a.time.localeCompare(b.time));
  const by = (s) => appts.filter((a) => a.status === s);
  const labs = data.labOrders.filter((l) => l.date === t || l.reportedAt === t);
  const lab = (s) => labs.filter((l) => l.status === s);
  const unpaid = appts.filter((a) => a.status === 'Completed').map((a) => ({ a, inv: data.invoices.find((i) => i.apptId === a.id) })).filter((x) => x.inv && invTotals(x.inv).due > 0);

  const Who = ({ id, extra }) => (
    <div className="row">
      <Avatar name={pt(id).name} size={30} />
      <div className="grow" style={{ cursor: 'pointer' }} onClick={() => go('/patients/' + id)}><b>{pt(id).name}</b><div className="small muted">{extra}</div></div>
    </div>
  );
  const ApptCard = ({ a, children }) => (
    <div className="fcard">
      <div className="row"><span className="tok sm">{a.token}</span><div className="grow"><Who id={a.patientId} extra={`${dr(a.doctorId).name} · ${fmtTime(a.time)}`} /></div></div>
      {a.reason && <div className="small muted">{a.reason}</div>}
      <div className="acts">{children}</div>
    </div>
  );
  const LabCard = ({ l, children }) => (
    <div className="fcard">
      <Who id={l.patientId} extra={l.no} />
      <div className="small">{l.tests.map((x) => x.name).join(', ')}</div>
      <div className="acts">{children}</div>
    </div>
  );

  return (
    <>
      <PageHead title="Reception workflow" sub="Register → check in → send to doctor → lab → report → bill. One click moves each patient to the next step.">
        <button className="btn soft-green" onClick={() => open('print', { kind: 'blank' })}><FileText size={16} /> Blank Rx paper</button>
        <button className="btn teal" onClick={() => open('register')}><UserPlus size={16} /> Register patient</button>
        <button className="btn amber" onClick={() => open('book', { walkIn: true })}><Footprints size={16} /> Walk-in</button>
        <button className="btn primary" onClick={() => open('book')}>Book appointment</button>
      </PageHead>

      <div className="flow">
        <Col cls="c1" icon={LogIn} title="1 · Booked" sub="Arrived? Check them in" count={by('Scheduled').length}>
          {by('Scheduled').map((a) => (
            <ApptCard key={a.id} a={a}>
              <button className="btn sm blue" onClick={() => { setApptStatus(a.id, 'Checked-in'); toast(`${pt(a.patientId).name} checked in · token #${a.token}`); }}><LogIn size={14} /> Check in</button>
              <button className="btn sm ghost red-t" onClick={() => setApptStatus(a.id, 'No-show')}>No-show</button>
            </ApptCard>
          ))}
        </Col>

        <Col cls="c2" icon={Send} title="2 · Waiting" sub="Send to doctor or lab" count={by('Checked-in').length}>
          {by('Checked-in').map((a) => (
            <ApptCard key={a.id} a={a}>
              <button className="btn sm purple" onClick={() => { setApptStatus(a.id, 'In Consultation'); toast(`${pt(a.patientId).name} sent to ${dr(a.doctorId).name}`); }}><Send size={14} /> Send to doctor</button>
              <button className="btn sm teal" onClick={() => setLabFor(a.patientId)}><FlaskConical size={14} /> Send to lab</button>
              <button className="btn sm soft-green" title="Print blank letterhead paper for this patient" onClick={() => open('print', { kind: 'blank', patientId: a.patientId })}><FileText size={14} /> Rx paper</button>
            </ApptCard>
          ))}
        </Col>

        <Col cls="c3" icon={Stethoscope} title="3 · With doctor" sub="Consultation in progress" count={by('In Consultation').length}>
          {by('In Consultation').map((a) => (
            <ApptCard key={a.id} a={a}>
              {session.role === 'Receptionist' ? <span className="small muted">With {dr(a.doctorId).name}…</span> : <button className="btn sm green" onClick={() => go('/consult/' + a.id)}><Stethoscope size={14} /> Open</button>}
              <button className="btn sm teal" onClick={() => setLabFor(a.patientId)}><FlaskConical size={14} /> Lab</button>
            </ApptCard>
          ))}
        </Col>

        <Col cls="c4" icon={TestTube} title="4 · Lab" sub="Collect sample → enter results" count={lab('Ordered').length + lab('Sample Collected').length}>
          {lab('Ordered').map((l) => (
            <LabCard key={l.id} l={l}>
              <button className="btn sm amber" onClick={() => { updateLabOrder(l.id, { status: 'Sample Collected', collectedAt: nowTime() }); toast('Sample collected – ' + l.no); }}><TestTube size={14} /> Collect sample</button>
            </LabCard>
          ))}
          {lab('Sample Collected').map((l) => (
            <LabCard key={l.id} l={l}>
              <Badge tone="amber">Awaiting results</Badge>
              <button className="btn sm purple" onClick={() => setEntry(l)}><ClipboardCheck size={14} /> Enter results</button>
            </LabCard>
          ))}
        </Col>

        <Col cls="c5" icon={Printer} title="5 · Reports ready" sub="Print or hand over" count={lab('Completed').filter((l) => l.reportedAt === t).length}>
          {lab('Completed').filter((l) => l.reportedAt === t).map((l) => (
            <LabCard key={l.id} l={l}>
              <button className="btn sm green" onClick={() => open('print', { kind: 'lab', orderId: l.id })}><Printer size={14} /> Print report</button>
              <button className="btn sm" onClick={() => setEntry(l)}>Edit</button>
            </LabCard>
          ))}
        </Col>

        <Col cls="c6" icon={Receipt} title="6 · Billing" sub="Visit done – collect payment" count={unpaid.length}>
          {unpaid.map(({ a, inv }) => (
            <ApptCard key={a.id} a={a}>
              <button className="btn sm amber" onClick={() => open('invoice', { invoiceId: inv.id })}><Receipt size={14} /> Collect {inr(invTotals(inv).due)}</button>
            </ApptCard>
          ))}
        </Col>
      </div>

      {entry && <ResultsModal order={entry} onClose={() => setEntry(null)} />}
      {labFor && <NewOrderModal patientId={labFor} onClose={() => setLabFor(null)} />}
    </>
  );
}
