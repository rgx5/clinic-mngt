import React, { createContext, useContext, useRef, useState, useEffect, useMemo, useCallback } from 'react';
import { makeSeed } from './seed';
import { nid, today, nowTime, diffDays } from './utils';

const KEY = 'onesync-erp-clinic-v1';
const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.data && s.data.seedDate === today()) return s;
  } catch (e) {}
  return null;
}

// ---- tiny hash router ----
export const go = (path) => {
  window.location.hash = path;
};
export function useRoute() {
  const read = () => (window.location.hash.slice(1) || '/dashboard').split('/').filter(Boolean);
  const [parts, setParts] = useState(read);
  useEffect(() => {
    const f = () => setParts(read());
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  return parts;
}

const blankTests = (catalog, ids) =>
  ids.map((id) => {
    const t = catalog.find((x) => x.id === id);
    return { testId: t.id, name: t.name, category: t.category, params: t.params.map((p) => ({ ...p, value: '' })) };
  });

export function StoreProvider({ children }) {
  const init = useMemo(load, []);
  const [data, setData] = useState(() => init?.data || makeSeed());
  const ref = useRef(data);
  const [session, setSession] = useState(init?.session || null);
  const [toasts, setToasts] = useState([]);
  const [modals, setModals] = useState([]);

  const commit = useCallback((next) => {
    ref.current = next;
    setData(next);
  }, []);

  // keep several tabs (e.g. reception + waiting-room TV) in sync
  useEffect(() => {
    const f = (e) => {
      if (e.key !== KEY || !e.newValue) return;
      try {
        const n = JSON.parse(e.newValue);
        if (n?.data) { ref.current = n.data; setData(n.data); }
      } catch (err) {}
    };
    window.addEventListener('storage', f);
    return () => window.removeEventListener('storage', f);
  }, []);

  useEffect(() => {
    if (window.location.hash.startsWith('#/display')) return; // the TV screen is read-only
    try {
      localStorage.setItem(KEY, JSON.stringify({ data, session }));
    } catch (e) {}
  }, [data, session]);

  const toast = useCallback((msg, tone = 'ok') => {
    const id = Math.random();
    setToasts((t) => [...t, { id, msg, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3400);
  }, []);
  const open = useCallback((type, props = {}) => setModals((m) => [...m, { key: Math.random(), type, props }]), []);
  const close = useCallback(() => setModals((m) => m.slice(0, -1)), []);

  const maps = useMemo(() => {
    const pm = Object.fromEntries(data.patients.map((p) => [p.id, p]));
    const dm = Object.fromEntries(data.doctors.map((d) => [d.id, d]));
    return { pm, dm };
  }, [data.patients, data.doctors]);

  const A = useMemo(() => {
    const upd = (key, id, patch) => {
      const d = ref.current;
      commit({ ...d, [key]: d[key].map((x) => (x.id === id ? { ...x, ...(typeof patch === 'function' ? patch(x) : patch) } : x)) });
    };
    const mkInvoice = (d, o) => {
      const n = d.invoices.reduce((m, x) => Math.max(m, parseInt(x.id.slice(1)) || 0), 0) + 1;
      return {
        id: 'i' + n,
        no: `INV-${new Date().getFullYear()}-${String(n).padStart(4, '0')}`,
        patientId: o.patientId || null,
        customer: o.customer || '',
        date: o.date || today(),
        items: o.items,
        discount: o.discount || 0,
        payments: o.payment && o.payment.amt > 0 ? [{ id: 'pay' + n + '-1', amt: Number(o.payment.amt), mode: o.payment.mode, ref: o.payment.ref || '', date: today() }] : [],
        apptId: o.apptId || null,
        admissionId: o.admissionId || null,
      };
    };
    const mkLab = (d, o) => {
      const n = d.labOrders.reduce((m, x) => Math.max(m, parseInt(x.id.slice(1)) || 0), 0) + 1;
      return {
        id: 'l' + n, no: 'LAB-' + String(n).padStart(4, '0'), patientId: o.patientId, doctorId: o.doctorId, visitId: o.visitId || null,
        date: today(), status: 'Ordered', tests: blankTests(d.labCatalog, o.testIds), collectedAt: '', reportedAt: '',
      };
    };

    return {
      addPatient(p) {
        const d = ref.current;
        const n = d.patients.reduce((m, x) => Math.max(m, parseInt(x.uhid.replace('CW-', '')) || 1000), 1000) + 1;
        const patient = { ...p, id: nid(d.patients, 'p'), uhid: 'CW-' + n, registeredOn: today() };
        commit({ ...d, patients: [...d.patients, patient] });
        return patient;
      },
      updatePatient: (id, patch) => upd('patients', id, patch),
      addAppointment(a) {
        const d = ref.current;
        const token = d.appointments.filter((x) => x.doctorId === a.doctorId && x.date === a.date).reduce((m, x) => Math.max(m, x.token || 0), 0) + 1;
        const appt = { status: 'Scheduled', ...a, id: nid(d.appointments, 'a'), token };
        if (appt.status === 'Checked-in') appt.checkedInAt = nowTime();
        commit({ ...d, appointments: [...d.appointments, appt] });
        return appt;
      },
      patchAppt: (id, patch) => upd('appointments', id, patch),
      setApptStatus(id, status) {
        upd('appointments', id, status === 'Checked-in' ? { status, checkedInAt: nowTime() } : status === 'In Consultation' ? { status, startedAt: nowTime() } : { status });
      },
      saveConsultation(f) {
        const d = ref.current;
        const { billNow, ...rest } = f;
        const visit = { ...rest, id: nid(d.visits, 'v'), date: today() };
        let next = { ...d, visits: [...d.visits, visit] };
        let lab = null;
        if (f.tests.length) {
          lab = mkLab(next, { patientId: f.patientId, doctorId: f.doctorId, visitId: visit.id, testIds: f.tests });
          next.labOrders = [...next.labOrders, lab];
        }
        const doc = d.doctors.find((x) => x.id === f.doctorId);
        const labItems = f.tests.map((id) => {
          const t = d.labCatalog.find((x) => x.id === id);
          return { desc: t.name, qty: 1, rate: t.price, kind: 'lab' };
        });
        let invoice = null;
        const existing = f.apptId && next.invoices.find((i) => i.apptId === f.apptId);
        if (existing) {
          if (labItems.length) {
            invoice = { ...existing, items: [...existing.items, ...labItems] };
            next.invoices = next.invoices.map((i) => (i.id === existing.id ? invoice : i));
          } else invoice = existing;
        } else if (billNow) {
          invoice = mkInvoice(next, { patientId: f.patientId, apptId: f.apptId, items: [{ desc: `Consultation – ${doc.name}`, qty: 1, rate: doc.fee, kind: 'consult' }, ...labItems] });
          next.invoices = [...next.invoices, invoice];
        }
        if (f.apptId) next.appointments = next.appointments.map((a) => (a.id === f.apptId ? { ...a, status: 'Completed' } : a));
        commit(next);
        return { visit, invoice, lab };
      },
      createLabOrder({ patientId, doctorId, testIds, addToBill }) {
        const d = ref.current;
        const lab = mkLab(d, { patientId, doctorId, testIds });
        let next = { ...d, labOrders: [...d.labOrders, lab] };
        if (addToBill) {
          const items = testIds.map((id) => {
            const t = d.labCatalog.find((x) => x.id === id);
            return { desc: t.name, qty: 1, rate: t.price, kind: 'lab' };
          });
          next.invoices = [...next.invoices, mkInvoice(next, { patientId, items })];
        }
        commit(next);
        return lab;
      },
      updateLabOrder: (id, patch) => upd('labOrders', id, patch),
      createInvoice(o) {
        const d = ref.current;
        const inv = mkInvoice(d, o);
        commit({ ...d, invoices: [...d.invoices, inv] });
        return inv;
      },
      addPayment(invId, pay) {
        upd('invoices', invId, (i) => ({ payments: [...i.payments, { id: 'pay' + i.id + '-' + (i.payments.length + 1), amt: Number(pay.amt), mode: pay.mode, ref: pay.ref || '', date: today() }] }));
      },
      addMedicine(m) {
        const d = ref.current;
        const med = { ...m, id: nid(d.medicines, 'm') };
        commit({ ...d, medicines: [...d.medicines, med] });
      },
      updateMedicine: (id, patch) => upd('medicines', id, patch),
      restock: (id, { qty, batch, expiry }) => upd('medicines', id, (m) => ({ stock: m.stock + Number(qty), batch: batch || m.batch, expiry: expiry || m.expiry })),
      dispense({ patientId, customer, items, discount, payment }) {
        const d = ref.current;
        const inv = mkInvoice(d, {
          patientId, customer, discount, payment,
          items: items.map((i) => ({ desc: i.name, qty: i.qty, rate: i.rate, kind: 'pharmacy' })),
        });
        const meds = d.medicines.map((m) => {
          const it = items.find((i) => i.medId === m.id);
          return it ? { ...m, stock: Math.max(m.stock - it.qty, 0) } : m;
        });
        commit({ ...d, medicines: meds, invoices: [...d.invoices, inv] });
        return inv;
      },
      admit(o) {
        const d = ref.current;
        const adm = { ...o, id: nid(d.admissions, 'ad'), status: 'Admitted', admittedOn: o.admittedOn || today() };
        commit({ ...d, admissions: [...d.admissions, adm] });
        return adm;
      },
      discharge(admId, { summary, dischargedOn, extraDesc, extraAmt }) {
        const d = ref.current;
        const adm = d.admissions.find((a) => a.id === admId);
        const bed = d.beds.find((b) => b.id === adm.bedId);
        const days = Math.max(1, diffDays(adm.admittedOn, dischargedOn));
        const items = [
          { desc: `${bed.ward} – Bed ${bed.id} (${days} day${days > 1 ? 's' : ''})`, qty: days, rate: bed.rate, kind: 'room' },
          { desc: 'Doctor visits & nursing charges', qty: days, rate: 800, kind: 'service' },
        ];
        if (Number(extraAmt) > 0) items.push({ desc: extraDesc || 'Medicines & consumables', qty: 1, rate: Number(extraAmt), kind: 'pharmacy' });
        const inv = mkInvoice(d, { patientId: adm.patientId, items, admissionId: adm.id, date: dischargedOn });
        if (adm.deposit?.amt > 0) inv.payments = [{ id: 'dep-' + adm.id, amt: adm.deposit.amt, mode: adm.deposit.mode, ref: 'Advance deposit', date: adm.admittedOn }];
        const next = {
          ...d,
          invoices: [...d.invoices, inv],
          admissions: d.admissions.map((a) => (a.id === admId ? { ...a, status: 'Discharged', dischargedOn, summary, invoiceId: inv.id } : a)),
        };
        commit(next);
        return { adm: next.admissions.find((a) => a.id === admId), invoice: inv };
      },
      addDoctor(doc) {
        const d = ref.current;
        commit({ ...d, doctors: [...d.doctors, { ...doc, id: nid(d.doctors, 'd') }] });
      },
      updateDoctor: (id, patch) => upd('doctors', id, patch),
      updateClinic(patch) {
        const d = ref.current;
        commit({ ...d, clinic: { ...d.clinic, ...patch } });
      },
      addDocument(doc) {
        const d = ref.current;
        commit({ ...d, documents: [...d.documents, { ...doc, id: nid(d.documents, 'doc'), date: today() }] });
      },
      resetDemo() {
        commit(makeSeed());
      },
    };
  }, [commit]);

  const value = {
    data, session, setSession, toast, toasts, modals, open, close,
    pt: (id) => maps.pm[id], dr: (id) => maps.dm[id],
    ...A,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
