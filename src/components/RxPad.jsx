import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { MapPin, CalendarDays, Clock } from 'lucide-react';
import { useStore } from '../store';
import { calcAge, fmtDate, fmtTime, today } from '../utils';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function PadLogo({ size = 112 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <path d="M50 12a38 38 0 0 1 36 26" fill="none" stroke="#1d4f91" strokeWidth="9" strokeLinecap="round" />
      <path d="M86 38l-1 15-14-8z" fill="#1d4f91" />
      <path d="M50 88a38 38 0 0 1-36-26" fill="none" stroke="#d6182c" strokeWidth="9" strokeLinecap="round" />
      <path d="M14 62l1-15 14 8z" fill="#d6182c" />
      <path d="M50 12A38 38 0 0 0 14 38" fill="none" stroke="#1d4f91" strokeWidth="9" strokeLinecap="round" opacity=".35" />
      <path d="M44 32h12v12h12v12H56v12H44V56H32V44h12z" fill="#1d4f91" />
    </svg>
  );
}

// A4 prescription pad: doctor header, blank writing area, patient fields, clinic footer
export default function RxPad({ doctor: d, patient: p }) {
  const { data } = useStore();
  const c = data.clinic;
  const [qr, setQr] = useState('');
  const url = `${window.location.origin}${window.location.pathname}#/portal`;
  useEffect(() => { QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' }).then(setQr).catch(() => {}); }, [url]);
  const show = c.showLetterhead !== false;
  const parts = d.name.replace(/^Dr\.?\s*/, '').split(' ');
  const first = parts.slice(0, -1).join(' ') || parts[0];
  const last = parts.length > 1 ? parts[parts.length - 1] : '';
  const days = [...d.days].sort().map((x) => DAYS[x]).join(', ');

  const Field = ({ label, value, red }) => (
    <div className="rp-f"><span>{label}</span><div className="rp-line">{value && <b style={red ? { color: '#d6182c' } : {}}>{value}</b>}</div></div>
  );

  return (
    <div className="sheet rxpad">
      {show && (
        <>
          <svg className="rp-top" viewBox="0 0 210 22" preserveAspectRatio="none" aria-hidden="true">
            <polygon points="0,0 62,0 54,9 0,9" fill="#1d4f91" />
            <polygon points="92,0 210,0 210,9 100,9" fill="#1d4f91" />
            <rect x="0" y="9" width="210" height="3.6" fill="#d6182c" />
          </svg>
          <div className="rp-head">
            <div className="rp-name"><b>Dr. {first}</b> {last}</div>
            <div className="rp-dept">{d.dept}</div>
            <div className="rp-qual">{d.qual}</div>
            <div className="rp-qual">Reg. No: {d.regNo}</div>
            <div className="rp-qual">{c.name}</div>
          </div>
          <div className="rp-logo"><PadLogo /></div>
        </>
      )}

      <div className="rp-body">
        <div className="rp-left">
          <div className="rp-rx">℞</div>
          <div className="rp-date"><span>DATE:</span><div className="rp-line"><b>{p ? fmtDate(today()) : ''}</b></div></div>
        </div>
        <div className="rp-divider" />
        <div className="rp-right">
          <Field label="NAME:" value={p?.name} />
          <Field label="AGE:" value={p ? `${calcAge(p.dob)} yrs` : ''} />
          <Field label="SEX:" value={p?.gender} />
          <div className="rp-f"><span>DIAGNOSIS:</span></div>
          {p?.allergies && <div className="rp-allergy">Allergy: {p.allergies}</div>}
        </div>
      </div>

      {show && (
        <>
          <svg className="rp-bot" viewBox="0 0 210 24" preserveAspectRatio="none" aria-hidden="true">
            <polygon points="0,13 60,13 68,24 0,24" fill="#1d4f91" />
            <polygon points="68,24 60,13 210,13 210,24" fill="#1d4f91" />
            <polygon points="72,24 66,19 210,19 210,24" fill="#d6182c" />
          </svg>
          <div className="rp-foot">
            <div className="rp-sched">
              <div><CalendarDays size={11} /> <b>Days:</b> {days}</div>
              <div><Clock size={11} /> <b>Timings:</b> {fmtTime(d.start)} – {fmtTime(d.end)}</div>
            </div>
            <div className="rp-contact">
              <span className="rp-pin"><MapPin size={15} /></span>
              <div><b>{c.phone}</b><div>{c.address}</div></div>
            </div>
            <div className="rp-qr" dangerouslySetInnerHTML={{ __html: qr }} title="Scan to book online" />
          </div>
        </>
      )}
    </div>
  );
}
