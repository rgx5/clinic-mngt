import React, { useState, useEffect } from 'react';
import { LayoutDashboard, Users, CalendarDays, Stethoscope, FlaskConical, Pill, Receipt, BedDouble, Contact, BarChart3, Settings as Cog, Menu, Search, UserPlus, LogOut, ShieldCheck, Headset, HeartPulse, Workflow as WorkflowIcon } from 'lucide-react';
import { useStore, useRoute, go } from './store';
import { fmtDay, today, calcAge } from './utils';
import { Avatar } from './components/ui';
import { RegisterModal, BookModal, NewInvoiceModal, InvoiceDetailModal, CertModal } from './components/Modals';
import PrintModal from './components/Print';
import Workflow from './pages/Workflow';
import Dashboard from './pages/Dashboard';
import Patients from './pages/Patients';
import PatientProfile from './pages/PatientProfile';
import Appointments from './pages/Appointments';
import Consultation from './pages/Consultation';
import Lab from './pages/Lab';
import Pharmacy from './pages/Pharmacy';
import Billing from './pages/Billing';
import IPD from './pages/IPD';
import Doctors from './pages/Doctors';
import Reports from './pages/Reports';
import Settings from './pages/Settings';

const ALL = ['Admin', 'Receptionist', 'Doctor'];
const NAV = [
  ['Front desk', [
    ['dashboard', 'Dashboard', LayoutDashboard, ALL],
    ['workflow', 'Workflow', WorkflowIcon, ['Admin', 'Receptionist']],
    ['patients', 'Patients', Users, ALL],
    ['appointments', 'Appointments', CalendarDays, ALL],
  ]],
  ['Clinical', [
    ['consult', 'Consultation', Stethoscope, ['Admin', 'Doctor']],
    ['lab', 'Laboratory', FlaskConical, ALL],
    ['ipd', 'Beds & IPD', BedDouble, ALL],
  ]],
  ['Operations', [
    ['pharmacy', 'Pharmacy', Pill, ['Admin', 'Receptionist']],
    ['billing', 'Billing', Receipt, ['Admin', 'Receptionist']],
    ['doctors', 'Doctors', Contact, ['Admin', 'Receptionist']],
  ]],
  ['Management', [
    ['reports', 'Reports', BarChart3, ['Admin']],
    ['settings', 'Settings', Cog, ['Admin']],
  ]],
];

function Login() {
  const { setSession, data } = useStore();
  const roles = [
    { role: 'Receptionist', name: 'Neha – Front Desk', first: 'Neha', icon: Headset, text: 'Registration, appointments, live queue, billing' },
    { role: 'Doctor', name: 'Dr. Meera Kulkarni', first: 'Dr. Kulkarni', doctorId: 'd1', icon: Stethoscope, text: 'Consultation, prescriptions, lab orders' },
    { role: 'Admin', name: 'Clinic Admin', first: 'Admin', icon: ShieldCheck, text: 'Everything + reports and settings' },
  ];
  return (
    <div className="login">
      <div className="login-l">
        <div className="flex gap12 items-c"><svg width="52" height="52" viewBox="0 0 46 46"><circle cx="23" cy="23" r="22" fill="#0e8f84" /><path d="M19 11h8v8h8v8h-8v8h-8v-8h-8v-8h8z" fill="#fff" /></svg><b style={{ color: '#fff', fontSize: 20 }}>{data.clinic.name}</b></div>
        <h1>One desk for your whole clinic.</h1>
        <p style={{ maxWidth: 440, fontSize: 16 }}>Reception queue, patient records, consultations, lab, pharmacy, billing and IPD – with A4 prescriptions, lab reports, invoices and discharge summaries ready to print.</p>
        <div className="flex gap8 wrap"><span className="chip">OPD</span><span className="chip">IPD</span><span className="chip">Lab</span><span className="chip">Pharmacy</span><span className="chip">Billing</span></div>
      </div>
      <div className="login-r">
        <div style={{ width: '100%', maxWidth: 420 }}>
          <h2 style={{ fontSize: 24 }}>Sign in to demo</h2>
          <p className="muted">Pick a role to explore. No password needed – this is a front-end demo with sample data.</p>
          {roles.map((r) => (
            <button key={r.role} className="role-btn" onClick={() => { setSession(r); go(r.role === 'Receptionist' ? '/workflow' : '/dashboard'); }}>
              <span className="kpi-i teal"><r.icon size={22} /></span>
              <span><b>{r.role}</b><div className="small muted">{r.text}</div></span>
            </button>
          ))}
          <p className="small muted mt16">Demo data resets every day. Changes you make are saved in this browser only.</p>
        </div>
      </div>
    </div>
  );
}

function GlobalSearch() {
  const { data } = useStore();
  const [q, setQ] = useState('');
  const [focus, setFocus] = useState(false);
  const s = q.trim().toLowerCase();
  const res = s ? data.patients.filter((p) => (p.name + p.phone + p.uhid).toLowerCase().includes(s)).slice(0, 6) : [];
  return (
    <div className="picker grow" style={{ maxWidth: 420 }}>
      <div className="search">
        <Search size={16} />
        <input className="inp" placeholder="Search patient – name, phone, UHID" value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setFocus(true)} onBlur={() => setTimeout(() => setFocus(false), 150)} />
      </div>
      {focus && s && (
        <div className="drop">
          {res.map((p) => (
            <div key={p.id} className="drop-i" onMouseDown={() => { go('/patients/' + p.id); setQ(''); }}>
              <Avatar name={p.name} size={28} />
              <div><b>{p.name}</b><div className="small muted">{p.uhid} · {calcAge(p.dob)}y / {p.gender[0]} · {p.phone}</div></div>
            </div>
          ))}
          {!res.length && <div className="drop-h muted">No match</div>}
        </div>
      )}
    </div>
  );
}

function ModalHost() {
  const { modals, close } = useStore();
  const noop = () => {};
  return modals.map((m, i) => {
    const onClose = i === modals.length - 1 ? close : noop;
    const p = m.props;
    switch (m.type) {
      case 'register': return <RegisterModal key={m.key} onClose={onClose} {...p} />;
      case 'book': return <BookModal key={m.key} onClose={onClose} {...p} />;
      case 'newInvoice': return <NewInvoiceModal key={m.key} onClose={onClose} {...p} />;
      case 'invoice': return <InvoiceDetailModal key={m.key} onClose={onClose} {...p} />;
      case 'cert': return <CertModal key={m.key} onClose={onClose} {...p} />;
      case 'print': return <PrintModal key={m.key} onClose={onClose} {...p} />;
      default: return null;
    }
  });
}

export default function App() {
  const { session, setSession, toasts, open } = useStore();
  const route = useRoute();
  const [menu, setMenu] = useState(false);
  useEffect(() => setMenu(false), [route.join('/')]);
  if (!session) return <Login />;

  const page = route[0] || 'dashboard';
  const allowed = NAV.flatMap(([, items]) => items).filter((i) => i[3].includes(session.role)).map((i) => i[0]);
  const cur = allowed.includes(page) ? page : 'dashboard';

  let view;
  switch (cur) {
    case 'patients': view = route[1] ? <PatientProfile id={route[1]} /> : <Patients />; break;
    case 'workflow': view = <Workflow />; break;
    case 'appointments': view = <Appointments />; break;
    case 'consult': view = <Consultation apptId={route[1]} />; break;
    case 'lab': view = <Lab />; break;
    case 'pharmacy': view = <Pharmacy />; break;
    case 'billing': view = <Billing />; break;
    case 'ipd': view = <IPD />; break;
    case 'doctors': view = <Doctors />; break;
    case 'reports': view = <Reports />; break;
    case 'settings': view = <Settings />; break;
    default: view = <Dashboard />;
  }

  return (
    <div className="app">
      <header className="topnav">
        <div className="tn-row">
          <div className="brand">
            <svg width="26" height="26" viewBox="0 0 46 46"><rect width="46" height="46" rx="10" fill="#1e3a8a" /><path d="M19 11h8v8h8v8h-8v8h-8v-8h-8v-8h8z" fill="#fff" /></svg>
            <b>CareWell</b>
          </div>
          <nav className="nav">
            {NAV.flatMap(([, items]) => items).filter((i) => i[3].includes(session.role)).map(([k, label]) => (
              <a key={k} className={cur === k ? 'on' : ''} onClick={() => go('/' + k)}>{label}</a>
            ))}
          </nav>
          <div className="grow" />
          <GlobalSearch />
          <span className="muted small hide-m">{session.name} · {session.role}</span>
          <button className="btn ghost sm icon" title="Switch role" onClick={() => { setSession(null); }}><LogOut size={17} /></button>
        </div>
      </header>
      <main className="content">{view}</main>
      <ModalHost />
      <div className="toasts">{toasts.map((t) => <div key={t.id} className={'toast ' + t.tone}>{t.msg}</div>)}</div>
    </div>
  );
}
