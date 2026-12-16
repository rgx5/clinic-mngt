import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';
import { useStore } from '../store';
import { fmtDate, inr, calcAge, invTotals, flagOf, rangeText, numberToWords, diffDays, today, iso } from '../utils';

const Logo = () => (
  <svg width="46" height="46" viewBox="0 0 46 46" aria-hidden="true">
    <circle cx="23" cy="23" r="22" fill="#0e8f84" />
    <path d="M19 11h8v8h8v8h-8v8h-8v-8h-8v-8h8z" fill="#fff" />
  </svg>
);

function Letterhead() {
  const { data } = useStore();
  const c = data.clinic;
  if (!c.showLetterhead) return <div style={{ height: '34mm' }} />;
  return (
    <div className="lh">
      <div className="flex gap12">
        <Logo />
        <div>
          <div className="lh-name">{c.name}</div>
          <div className="lh-tag">{c.tagline}</div>
        </div>
      </div>
      <div className="lh-r">
        <div>{c.address}</div>
        <div>
          {c.phone} · {c.email}
        </div>
        <div>Reg. No: {c.regNo}</div>
        <div>{c.hours}</div>
      </div>
    </div>
  );
}

function Sheet({ title, children, sub }) {
  const { data } = useStore();
  return (
    <div className="sheet">
      <Letterhead />
      {title && (
        <div className="doc-title">
          {title}
          {sub && <span>{sub}</span>}
        </div>
      )}
      <div className="sheet-body">{children}</div>
      <div className="sheet-wish">{data.clinic.wellWish ?? 'Get well soon!'}</div>
      <div className="sheet-foot">
        <div>{data.clinic.footer}</div>
        <div>
          Printed on {fmtDate(today())} · {data.clinic.name}
        </div>
      </div>
    </div>
  );
}

function PatientBox({ p, rows = [] }) {
  return (
    <div className="pbox">
      <div>
        <b className="pn">{p?.name || 'Walk-in Customer'}</b>
        {p && (
          <div>
            {calcAge(p.dob)} yrs / {p.gender} · UHID: {p.uhid}
          </div>
        )}
        {p && <div>{p.phone}</div>}
        {p && <div className="muted">{p.address}</div>}
      </div>
      <div className="pbox-r">
        {rows.map(([k, v]) => (
          <div key={k}>
            <span>{k}:</span> <b>{v}</b>
          </div>
        ))}
      </div>
    </div>
  );
}

function RxSheet({ visit, medsOnly }) {
  const { pt, dr } = useStore();
  const p = pt(visit.patientId);
  const d = dr(visit.doctorId);
  const v = visit.vitals || {};
  const { data } = useStore();
  const tests = (visit.tests || []).map((id) => data.labCatalog.find((t) => t.id === id)?.name).filter(Boolean);
  const rx = (visit.rx || []).filter((r) => r.medicine);
  return (
    <Sheet title="PRESCRIPTION">
      <div className="docline">
        <div>
          <b>{d.name}</b>
          <div>{d.qual}</div>
        </div>
        <div className="right">
          <div>{d.dept}</div>
          <div>Reg. No: {d.regNo}</div>
        </div>
      </div>
      <PatientBox p={p} rows={[['Date', fmtDate(visit.date || today())], ['Visit', visit.id ? visit.id.toUpperCase() : 'Draft'], ['Room', d.room]]} />
      {!medsOnly && <div className="vitals">
        {[['BP', v.bp && v.bp + ' mmHg'], ['Pulse', v.pulse && v.pulse + ' /min'], ['Temp', v.temp && v.temp + ' °F'], ['SpO₂', v.spo2 && v.spo2 + ' %'], ['Weight', v.weight && v.weight + ' kg'], ['Height', v.height && v.height + ' cm']].map(([k, val]) => (
          <div key={k}>
            <span>{k}</span>
            <b>{val || '—'}</b>
          </div>
        ))}
      </div>}
      {p?.allergies && (
        <div className="alert-line">
          <b>Known allergies:</b> {p.allergies}
        </div>
      )}
      {!medsOnly && <div className="sec">
        <h4>Chief Complaints</h4>
        <p>{visit.complaints || '—'}</p>
        {visit.exam && (
          <>
            <h4>Examination</h4>
            <p>{visit.exam}</p>
          </>
        )}
        <h4>Diagnosis</h4>
        <p>
          <b>{visit.diagnosis || '—'}</b>
        </p>
      </div>}
      <div className="rx-sym">℞</div>
      <table className="ptable">
        <thead>
          <tr>
            <th style={{ width: 24 }}>#</th>
            <th>Medicine</th>
            <th>Dose</th>
            <th>Frequency</th>
            <th>Duration</th>
            <th>Instruction</th>
          </tr>
        </thead>
        <tbody>
          {rx.map((r, i) => (
            <tr key={i}>
              <td>{i + 1}</td>
              <td>
                <b>{r.medicine}</b>
              </td>
              <td>{r.dose}</td>
              <td>{r.freq}</td>
              <td>{r.duration}</td>
              <td>{r.instr}</td>
            </tr>
          ))}
          {!rx.length && (
            <tr>
              <td colSpan="6" className="center muted">
                No medicines prescribed
              </td>
            </tr>
          )}
        </tbody>
      </table>
      {!medsOnly && tests.length > 0 && (
        <div className="sec">
          <h4>Investigations Advised</h4>
          <p>{tests.join(' · ')}</p>
        </div>
      )}
      {!medsOnly && visit.advice && (
        <div className="sec">
          <h4>Advice</h4>
          <ul>
            {visit.advice.split('\n').filter(Boolean).map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        </div>
      )}
      {visit.followUp && (
        <p>
          <b>Follow-up:</b> {fmtDate(visit.followUp)}
        </p>
      )}
      <div className="grow" />
      <div className="sign">
        <div>
          <div className="sign-line" />
          <b>{d.name}</b>
          <div>{d.qual}</div>
          <div>Reg. No: {d.regNo}</div>
        </div>
      </div>
    </Sheet>
  );
}

function BlankSheet({ patientId, lines, patientStrip }) {
  const { pt } = useStore();
  const p = patientId ? pt(patientId) : null;
  return (
    <Sheet>
      {patientStrip && (
        <div className="pbox">
          <div>
            <b className="pn">{p ? p.name : 'Name: ______________________________'}</b>
            <div>{p ? `${calcAge(p.dob)} yrs / ${p.gender} · UHID: ${p.uhid}` : 'Age / Sex: ______________   UHID: ______________'}</div>
          </div>
          <div className="pbox-r"><span>Date:</span> <b>{fmtDate(today())}</b></div>
        </div>
      )}
      <div className={'blank-area' + (lines ? ' ruled' : '')} />
    </Sheet>
  );
}

function LabSheet({ order }) {
  const { pt, dr } = useStore();
  const p = pt(order.patientId);
  const d = dr(order.doctorId);
  return (
    <Sheet title="LABORATORY REPORT" sub={order.status !== 'Completed' ? 'PRELIMINARY – NOT VALIDATED' : ''}>
      <PatientBox p={p} rows={[['Lab No', order.no], ['Ordered', fmtDate(order.date)], ['Reported', order.reportedAt ? fmtDate(order.reportedAt) : '—'], ['Ref. by', d?.name || 'Self']]} />
      {order.tests.map((t) => (
        <div key={t.testId} className="lab-block">
          <div className="lab-h">
            {t.name} <span>{t.category}</span>
          </div>
          <table className="ptable">
            <thead>
              <tr>
                <th>Parameter</th>
                <th>Result</th>
                <th>Unit</th>
                <th>Reference Range</th>
                <th style={{ width: 40 }}>Flag</th>
              </tr>
            </thead>
            <tbody>
              {t.params.map((pr) => {
                const f = flagOf(pr);
                return (
                  <tr key={pr.name} className={f ? 'abn' : ''}>
                    <td>{pr.name}</td>
                    <td>
                      <b>{pr.value || '—'}</b>
                    </td>
                    <td>{pr.unit}</td>
                    <td>{rangeText(pr)}</td>
                    <td>
                      <b>{f}</b>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ))}
      <p className="small muted">H = High, L = Low, A = Abnormal. Results should be interpreted in correlation with clinical findings.</p>
      <div className="grow" />
      <div className="sign two">
        <div>
          <div className="sign-line" />
          <b>Lab Technician</b>
        </div>
        <div>
          <div className="sign-line" />
          <b>Pathologist / Authorised Signatory</b>
        </div>
      </div>
    </Sheet>
  );
}

function InvoiceSheet({ inv }) {
  const { pt } = useStore();
  const p = inv.patientId ? pt(inv.patientId) : null;
  const t = invTotals(inv);
  return (
    <Sheet title="INVOICE / RECEIPT">
      <PatientBox p={p || { name: inv.customer || 'Walk-in Customer', dob: '', gender: '', uhid: '—', phone: '', address: '' }} rows={[['Invoice No', inv.no], ['Date', fmtDate(inv.date)], ['Status', t.status]]} />
      <table className="ptable mt">
        <thead>
          <tr>
            <th style={{ width: 28 }}>#</th>
            <th>Description</th>
            <th className="right">Qty</th>
            <th className="right">Rate</th>
            <th className="right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {inv.items.map((it, i) => (
            <tr key={i}>
              <td>{i + 1}</td>
              <td>{it.desc}</td>
              <td className="right">{it.qty}</td>
              <td className="right">{inr(it.rate)}</td>
              <td className="right">{inr(it.qty * it.rate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="tot-row">
        {t.status === 'Paid' ? <div className="stamp">PAID</div> : <span />}
      <div className="totals">
        <div>
          <span>Sub-total</span>
          <b>{inr(t.sub)}</b>
        </div>
        {inv.discount > 0 && (
          <div>
            <span>Discount</span>
            <b>– {inr(inv.discount)}</b>
          </div>
        )}
        <div className="gt">
          <span>Total</span>
          <b>{inr(t.total)}</b>
        </div>
        <div>
          <span>Amount paid</span>
          <b>{inr(t.paid)}</b>
        </div>
        <div className="gt due">
          <span>Balance due</span>
          <b>{inr(t.due)}</b>
        </div>
      </div>
      </div>
      <p>
        <b>Amount in words:</b> {numberToWords(t.total)}
      </p>
      {inv.payments.length > 0 && (
        <div className="sec">
          <h4>Payments received</h4>
          <table className="ptable">
            <thead>
              <tr>
                <th>Date</th>
                <th>Mode</th>
                <th>Reference</th>
                <th className="right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {inv.payments.map((pm) => (
                <tr key={pm.id}>
                  <td>{fmtDate(pm.date)}</td>
                  <td>{pm.mode}</td>
                  <td>{pm.ref || '—'}</td>
                  <td className="right">{inr(pm.amt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="small muted">Healthcare services provided by a clinical establishment are exempt from GST. Fees once paid are non-refundable except as per clinic policy.</p>
      <div className="grow" />
      <div className="sign">
        <div>
          <div className="sign-line" />
          <b>Authorised Signatory</b>
        </div>
      </div>
    </Sheet>
  );
}

function DischargeSheet({ adm }) {
  const { pt, dr, data } = useStore();
  const p = pt(adm.patientId);
  const d = dr(adm.doctorId);
  const bed = data.beds.find((b) => b.id === adm.bedId);
  const s = adm.summary || {};
  const days = Math.max(1, diffDays(adm.admittedOn, adm.dischargedOn || today()));
  return (
    <Sheet title="DISCHARGE SUMMARY" sub={adm.status === 'Admitted' ? 'DRAFT – PATIENT STILL ADMITTED' : ''}>
      <PatientBox p={p} rows={[['IPD No', 'IPD-' + String(parseInt(adm.id.slice(2)) || 0).padStart(4, '0')], ['Admitted', fmtDate(adm.admittedOn)], ['Discharged', adm.dischargedOn ? fmtDate(adm.dischargedOn) : '—'], ['Stay', `${days} day(s)`], ['Bed', `${bed.ward} / ${bed.id}`]]} />
      <div className="docline">
        <div>
          <b>Consultant:</b> {d.name} ({d.dept})
        </div>
        <div className="right">
          <b>Condition at discharge:</b> {s.condition || '—'}
        </div>
      </div>
      <div className="sec">
        <h4>Diagnosis at admission</h4>
        <p>{adm.diagnosis}</p>
        <h4>Final diagnosis</h4>
        <p>
          <b>{s.finalDx || '—'}</b>
        </p>
        <h4>Hospital course & treatment given</h4>
        <p>{s.course || '—'}</p>
      </div>
      <div className="rx-sym">Discharge Medication</div>
      <table className="ptable">
        <thead>
          <tr>
            <th>#</th>
            <th>Medicine</th>
            <th>Dose</th>
            <th>Frequency</th>
            <th>Duration</th>
            <th>Instruction</th>
          </tr>
        </thead>
        <tbody>
          {(s.rx || []).filter((r) => r.medicine).map((r, i) => (
            <tr key={i}>
              <td>{i + 1}</td>
              <td>
                <b>{r.medicine}</b>
              </td>
              <td>{r.dose}</td>
              <td>{r.freq}</td>
              <td>{r.duration}</td>
              <td>{r.instr}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {s.advice && (
        <div className="sec">
          <h4>Advice on discharge</h4>
          <ul>
            {s.advice.split('\n').filter(Boolean).map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        </div>
      )}
      {s.followUp && (
        <p>
          <b>Follow-up:</b> {fmtDate(s.followUp)} (OPD – {d.name})
        </p>
      )}
      <p className="small muted">In case of fever, worsening pain, breathlessness or any emergency, contact {data.clinic.phone} or visit the nearest hospital immediately.</p>
      <div className="grow" />
      <div className="sign two">
        <div>
          <div className="sign-line" />
          <b>Patient / Attendant</b>
        </div>
        <div>
          <div className="sign-line" />
          <b>{d.name}</b>
          <div>Reg. No: {d.regNo}</div>
        </div>
      </div>
    </Sheet>
  );
}

function SummarySheet({ patientId }) {
  const { pt, dr, data } = useStore();
  const p = pt(patientId);
  const visits = data.visits.filter((v) => v.patientId === patientId).sort((a, b) => b.date.localeCompare(a.date));
  const labs = data.labOrders.filter((l) => l.patientId === patientId && l.status === 'Completed').sort((a, b) => b.date.localeCompare(a.date));
  const invs = data.invoices.filter((i) => i.patientId === patientId);
  const tot = invs.reduce((s, i) => { const t = invTotals(i); return { b: s.b + t.total, p: s.p + t.paid, d: s.d + t.due }; }, { b: 0, p: 0, d: 0 });
  const lv = visits[0]?.vitals || {};
  return (
    <Sheet title="PATIENT CASE SUMMARY">
      <PatientBox p={p} rows={[['Blood group', p.bloodGroup || '—'], ['Registered', fmtDate(p.registeredOn)], ['Emergency', p.emergency || '—']]} />
      <div className="sec">
        <h4>Medical history</h4>
        <p>{p.history || 'No significant history recorded'}</p>
        <h4>Allergies</h4>
        <p>{p.allergies ? <b style={{ color: '#b91c1c' }}>{p.allergies}</b> : 'None known'}</p>
      </div>
      {visits[0] && (
        <div className="vitals">
          {[['BP', lv.bp], ['Pulse', lv.pulse], ['Temp °F', lv.temp], ['SpO₂ %', lv.spo2], ['Weight kg', lv.weight], ['Height cm', lv.height]].map(([k, v]) => (
            <div key={k}>
              <span>{k} (last)</span>
              <b>{v || '—'}</b>
            </div>
          ))}
        </div>
      )}
      <div className="sec">
        <h4>Consultation history ({visits.length})</h4>
        <table className="ptable">
          <thead>
            <tr>
              <th>Date</th>
              <th>Doctor</th>
              <th>Diagnosis</th>
              <th>Medicines</th>
            </tr>
          </thead>
          <tbody>
            {visits.slice(0, 6).map((v) => (
              <tr key={v.id}>
                <td>{fmtDate(v.date)}</td>
                <td>{dr(v.doctorId)?.name}</td>
                <td>{v.diagnosis}</td>
                <td>{v.rx.map((r) => r.medicine).join(', ')}</td>
              </tr>
            ))}
            {!visits.length && (
              <tr>
                <td colSpan="4" className="center muted">
                  No visits yet
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {labs.length > 0 && (
        <div className="sec">
          <h4>Recent investigations – abnormal values</h4>
          <table className="ptable">
            <thead>
              <tr>
                <th>Date</th>
                <th>Test</th>
                <th>Parameter</th>
                <th>Result</th>
                <th>Range</th>
              </tr>
            </thead>
            <tbody>
              {labs.slice(0, 2).flatMap((l) =>
                l.tests.flatMap((t) =>
                  t.params.filter((x) => flagOf(x)).slice(0, 4).map((x) => (
                    <tr key={l.id + x.name} className="abn">
                      <td>{fmtDate(l.date)}</td>
                      <td>{t.name}</td>
                      <td>{x.name}</td>
                      <td>
                        <b>
                          {x.value} {x.unit} ({flagOf(x)})
                        </b>
                      </td>
                      <td>{rangeText(x)}</td>
                    </tr>
                  ))
                )
              )}
            </tbody>
          </table>
        </div>
      )}
      <div className="sec">
        <h4>Billing summary</h4>
        <p>
          Total billed <b>{inr(tot.b)}</b> · Paid <b>{inr(tot.p)}</b> · Outstanding <b>{inr(tot.d)}</b>
        </p>
      </div>
      <div className="grow" />
    </Sheet>
  );
}

function CertSheet({ patientId, doctorId, days, from, reason }) {
  const { pt, dr } = useStore();
  const p = pt(patientId);
  const d = dr(doctorId);
  const upto = new Date(from + 'T00:00:00');
  upto.setDate(upto.getDate() + Number(days) - 1);
  const uptoS = iso(upto);
  const he = p.gender === 'Male' ? 'he' : 'she';
  return (
    <Sheet title="MEDICAL CERTIFICATE">
      <p className="right">Date: {fmtDate(today())}</p>
      <p style={{ marginTop: 30 }}>To Whom It May Concern,</p>
      <p style={{ lineHeight: 2, fontSize: 14, marginTop: 20 }}>
        This is to certify that <b>{p.gender === 'Male' ? 'Mr.' : 'Ms.'} {p.name}</b>, aged {calcAge(p.dob)} years (UHID: {p.uhid}), residing at {p.address}, was examined by me on {fmtDate(today())} and is suffering from <b>{reason || 'illness'}</b>. In my opinion, {he} requires rest for <b>{days} day(s)</b> from <b>{fmtDate(from)}</b> to <b>{fmtDate(uptoS)}</b>, and is expected to be fit to resume duties thereafter, subject to clinical review.
      </p>
      <p style={{ marginTop: 20 }}>This certificate is issued on the patient's request for the purpose of leave / records and carries no medico-legal liability.</p>
      <div className="grow" />
      <div className="sign">
        <div>
          <div className="sign-line" />
          <b>{d.name}</b>
          <div>{d.qual}</div>
          <div>Reg. No: {d.regNo}</div>
        </div>
      </div>
    </Sheet>
  );
}

export default function PrintModal({ kind, onClose, ...pl }) {
  const { data, toast } = useStore();
  const [zoom, setZoom] = useState(1);
  const [medsOnly, setMedsOnly] = useState(false);
  const [lines, setLines] = useState(false);
  const [strip, setStrip] = useState(true);
  useEffect(() => {
    const f = () => setZoom(Math.min(1, (window.innerWidth - 20) / 794));
    f();
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, []);
  let title = 'Print preview';
  let body = null;
  if (kind === 'rx') { title = 'Prescription'; body = <RxSheet visit={pl.visit} medsOnly={medsOnly} />; }
  if (kind === 'blank') { title = 'Blank letterhead paper'; body = <BlankSheet patientId={pl.patientId} lines={lines} patientStrip={strip} />; }
  if (kind === 'lab') { const o = data.labOrders.find((x) => x.id === pl.orderId); title = 'Lab report ' + o.no; body = <LabSheet order={o} />; }
  if (kind === 'invoice') { const i = data.invoices.find((x) => x.id === pl.invoiceId); title = 'Invoice ' + i.no; body = <InvoiceSheet inv={i} />; }
  if (kind === 'discharge') { const a = data.admissions.find((x) => x.id === pl.admissionId); title = 'Discharge summary'; body = <DischargeSheet adm={a} />; }
  if (kind === 'summary') { title = 'Patient case summary'; body = <SummarySheet patientId={pl.patientId} />; }
  if (kind === 'cert') { title = 'Medical certificate'; body = <CertSheet {...pl} />; }

  const doPrint = () => {
    try {
      window.print();
    } catch (e) {
      toast('Printing is blocked in this preview – open the demo in its own tab and try again.', 'warn');
    }
  };
  return createPortal(
    <div className="print-overlay">
      <div className="print-bar">
        <b className="grow">{title} · A4</b>
        {kind === 'rx' && <label className="flex gap8 items-c small"><input type="checkbox" checked={medsOnly} onChange={(e) => setMedsOnly(e.target.checked)} /> Medicines only</label>}
        {kind === 'blank' && <>
          <label className="flex gap8 items-c small"><input type="checkbox" checked={strip} onChange={(e) => setStrip(e.target.checked)} /> Patient / date strip</label>
          <label className="flex gap8 items-c small"><input type="checkbox" checked={lines} onChange={(e) => setLines(e.target.checked)} /> Ruled lines</label>
        </>}
        <button className="btn primary" onClick={doPrint}>
          <Printer size={16} /> Print / Save PDF
        </button>
        <button className="btn" onClick={onClose}>
          <X size={16} /> Close
        </button>
      </div>
      <div className="print-scroll">
        <div className="sheet-wrap" style={{ zoom }}>
          {body}
        </div>
      </div>
    </div>,
    document.body
  );
}
