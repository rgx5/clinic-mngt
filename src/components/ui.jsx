import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, UserPlus, Search } from 'lucide-react';
import { useStore } from '../store';
import { hashStr, initials, calcAge, FREQS, INSTRS } from '../utils';

export function Modal({ title, onClose, children, footer, wide, sub }) {
  useEffect(() => {
    const f = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className={'modal drawer' + (wide ? ' wide' : '')} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-h">
          <div>
            <h3>{title}</h3>
            {sub && <div className="small muted">{sub}</div>}
          </div>
          <button className="btn ghost sm icon" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="modal-b">{children}</div>
        {footer && <div className="modal-f">{footer}</div>}
      </aside>
    </div>
  );
}

const TONES = {
  Scheduled: 'blue', 'Checked-in': 'amber', 'In Consultation': 'purple', Completed: 'green', Cancelled: 'gray', 'No-show': 'red',
  Paid: 'green', Partial: 'amber', Unpaid: 'red', Ordered: 'blue', 'Sample Collected': 'amber', Admitted: 'purple', Discharged: 'gray',
  Low: 'amber', Out: 'red', Expiring: 'amber', Expired: 'red', OK: 'green', Available: 'green', Occupied: 'amber',
};
export const Badge = ({ tone, children }) => <span className={'badge ' + (tone || TONES[children] || 'gray')}>{children}</span>;

const AV = ['#0e8f84', '#2563eb', '#7c3aed', '#c2410c', '#be185d', '#0369a1', '#4d7c0f', '#b45309'];
export const Avatar = ({ name, size = 36 }) => (
  <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38, background: AV[hashStr(name) % AV.length] }}>
    {initials(name)}
  </span>
);

export const Field = ({ label, children, hint, full, req }) => (
  <div className={'field' + (full ? ' full' : '')}>
    <label>
      {label}
      {req && <span className="req"> *</span>}
    </label>
    {children}
    {hint && <div className="small muted">{hint}</div>}
  </div>
);

export const Tabs = ({ tabs, value, onChange }) => (
  <div className="tabs">
    {tabs.map((t) => {
      const [k, label, count] = Array.isArray(t) ? t : [t, t];
      return (
        <button key={k} className={'tab' + (value === k ? ' on' : '')} onClick={() => onChange(k)}>
          {label}
          {count != null && <span className="cnt">{count}</span>}
        </button>
      );
    })}
  </div>
);

export const Empty = ({ icon: Icon, title, text, children }) => (
  <div className="empty">
    {Icon && <Icon size={34} />}
    <b>{title}</b>
    {text && <div className="muted small">{text}</div>}
    {children}
  </div>
);

export const Stat = ({ label, value, sub, tone = 'teal' }) => (
  <div className="kpi">
    <div className="kpi-l"><i className={'kdot ' + tone} />{label}</div>
    <div className="kpi-v">{value}</div>
    {sub && <div className="small muted">{sub}</div>}
  </div>
);

export const PageHead = ({ title, sub, children }) => (
  <div className="page-head">
    <div>
      <h1>{title}</h1>
      {sub && <div className="muted">{sub}</div>}
    </div>
    <div className="flex gap8 wrap">{children}</div>
  </div>
);

export function PatientPicker({ value, onChange, allowNew = true }) {
  const { data, pt, open } = useStore();
  const [q, setQ] = useState('');
  const [focus, setFocus] = useState(false);
  const sel = value && pt(value);
  if (sel)
    return (
      <div className="picked">
        <Avatar name={sel.name} size={34} />
        <div className="grow">
          <b>{sel.name}</b>
          <div className="small muted">
            {sel.uhid} · {calcAge(sel.dob)}y / {sel.gender[0]} · {sel.phone}
          </div>
        </div>
        <button type="button" className="btn sm" onClick={() => onChange('')}>
          Change
        </button>
      </div>
    );
  const s = q.trim().toLowerCase();
  const matches = s ? data.patients.filter((p) => (p.name + p.phone + p.uhid).toLowerCase().includes(s)).slice(0, 6) : [...data.patients].slice(-5).reverse();
  return (
    <div className="picker">
      <div className="flex gap8">
        <div className="search grow">
          <Search size={16} />
          <input className="inp" placeholder="Search by name, phone or UHID" value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setFocus(true)} onBlur={() => setTimeout(() => setFocus(false), 150)} />
        </div>
        {allowNew && (
          <button type="button" className="btn" onClick={() => open('register', { onDone: (p) => onChange(p.id) })}>
            <UserPlus size={16} /> New
          </button>
        )}
      </div>
      {focus && (
        <div className="drop">
          {!s && <div className="small muted drop-h">Recently registered</div>}
          {matches.map((p) => (
            <div key={p.id} className="drop-i" onMouseDown={() => { onChange(p.id); setQ(''); }}>
              <Avatar name={p.name} size={28} />
              <div>
                <b>{p.name}</b>
                <div className="small muted">
                  {p.uhid} · {calcAge(p.dob)}y / {p.gender[0]} · {p.phone}
                </div>
              </div>
            </div>
          ))}
          {!matches.length && <div className="drop-h muted">No patient found</div>}
        </div>
      )}
    </div>
  );
}

export function RxEditor({ rows, onChange }) {
  const { data } = useStore();
  const set = (i, k, v) => onChange(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  return (
    <div>
      <datalist id="med-list">
        {data.medicines.map((m) => (
          <option key={m.id} value={m.name} />
        ))}
      </datalist>
      <div className="rx-grid rx-head small muted">
        <span>Medicine</span>
        <span>Dose</span>
        <span>Frequency</span>
        <span>Duration</span>
        <span>Instruction</span>
        <span />
      </div>
      {rows.map((r, i) => (
        <div className="rx-grid" key={i}>
          <input className="inp" list="med-list" placeholder="Medicine name" value={r.medicine} onChange={(e) => set(i, 'medicine', e.target.value)} />
          <input className="inp" placeholder="1 tab" value={r.dose} onChange={(e) => set(i, 'dose', e.target.value)} />
          <select className="inp" value={r.freq} onChange={(e) => set(i, 'freq', e.target.value)}>
            {FREQS.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
          <input className="inp" placeholder="5 days" value={r.duration} onChange={(e) => set(i, 'duration', e.target.value)} />
          <select className="inp" value={r.instr} onChange={(e) => set(i, 'instr', e.target.value)}>
            {INSTRS.map((f) => (
              <option key={f} value={f}>
                {f || '—'}
              </option>
            ))}
          </select>
          <button type="button" className="btn ghost sm icon" onClick={() => onChange(rows.filter((_, j) => j !== i))} aria-label="Remove">
            <Trash2 size={16} />
          </button>
        </div>
      ))}
      <button type="button" className="btn sm mt8" onClick={() => onChange([...rows, { medicine: '', dose: '1 tab', freq: '1-0-1', duration: '5 days', instr: 'After food' }])}>
        <Plus size={14} /> Add medicine
      </button>
    </div>
  );
}

// OneSyncERP mark: sync ring (two arrows) around a medical cross
export const BrandMark = ({ size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" aria-label="OneSyncERP Clinic">
    <defs><linearGradient id="bm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3b82f6" /><stop offset="1" stopColor="#1e3a8a" /></linearGradient></defs>
    <rect width="40" height="40" rx="10" fill="url(#bm)" />
    <g fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9.5 18.5A11 11 0 0 1 28.6 11.4" /><path d="M29.5 7v5.2h-5.2" />
      <path d="M30.5 21.5A11 11 0 0 1 11.4 28.6" /><path d="M10.5 33v-5.2h5.2" />
    </g>
    <path d="M18.4 15.5h3.2v2.9h2.9v3.2h-2.9v2.9h-3.2v-2.9h-2.9v-3.2h2.9z" fill="#fff" />
  </svg>
);
