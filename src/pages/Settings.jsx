import React, { useState } from 'react';
import { Save, RotateCcw, Printer, FileText, Download, Upload } from 'lucide-react';
import { useStore } from '../store';
import { PageHead, Field } from '../components/ui';

export default function Settings() {
  const { data, updateClinic, toast, resetDemo, open, restoreBackup } = useStore();
  const [f, setF] = useState(data.clinic);
  const [sure, setSure] = useState(false);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const sample = [...data.visits].sort((a, b) => b.date.localeCompare(a.date))[0];
  return (
    <>
      <PageHead title="Settings" sub="Clinic profile and print letterhead" />
      <div className="split">
        <div className="card">
          <div className="card-h"><h3>Clinic profile</h3></div>
          <div className="fg">
            <Field label="Clinic name" full><input className="inp" value={f.name} onChange={(e) => set('name', e.target.value)} /></Field>
            <Field label="Tagline" full><input className="inp" value={f.tagline} onChange={(e) => set('tagline', e.target.value)} /></Field>
            <Field label="Address" full><input className="inp" value={f.address} onChange={(e) => set('address', e.target.value)} /></Field>
            <Field label="Phone"><input className="inp" value={f.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
            <Field label="Email"><input className="inp" value={f.email} onChange={(e) => set('email', e.target.value)} /></Field>
            <Field label="Registration no."><input className="inp" value={f.regNo} onChange={(e) => set('regNo', e.target.value)} /></Field>
            <Field label="Working hours"><input className="inp" value={f.hours} onChange={(e) => set('hours', e.target.value)} /></Field>
            <Field label="Footer message (e.g. Get well soon)" full><input className="inp" value={f.wellWish ?? ''} onChange={(e) => set('wellWish', e.target.value)} placeholder="Get well soon! Wishing you good health." /></Field>
            <Field label="GST on medicines (%)" hint="Clinical services are exempt; medicine sales are taxed at this rate (MRP-inclusive)."><input className="inp" type="number" min="0" max="28" value={f.pharmacyGst ?? 12} onChange={(e) => set('pharmacyGst', Number(e.target.value))} /></Field>
            <Field label="Print footer note" full><textarea className="inp" value={f.footer} onChange={(e) => set('footer', e.target.value)} /></Field>
            <Field label="Letterhead" full>
              <label className="flex gap8 items-c"><input type="checkbox" checked={f.showLetterhead} onChange={(e) => set('showLetterhead', e.target.checked)} /> Print clinic letterhead (untick if you print on pre-printed stationery – a blank header space is kept)</label>
            </Field>
          </div>
          <div className="flex gap8 mt16">
            <button className="btn primary" onClick={() => { updateClinic(f); toast('Clinic settings saved'); }}><Save size={16} /> Save</button>
            <button className="btn teal" onClick={() => { updateClinic(f); open('print', { kind: 'blank' }); }}><FileText size={16} /> Print blank letterhead (A4)</button>
            {sample && <button className="btn" onClick={() => { updateClinic(f); open('print', { kind: 'rx', visit: sample }); }}><Printer size={16} /> Save & preview A4 prescription</button>}
          </div>
        </div>
        <div className="stack">
          <div className="card">
            <div className="card-h"><h3>Demo data</h3></div>
            <p className="muted small" style={{ marginTop: 0 }}>This build runs entirely in your browser with generated sample data. Changes are saved locally and the sample data is regenerated each day so “today” always has a live queue.</p>
            {!sure ? (
              <button className="btn danger" onClick={() => setSure(true)}><RotateCcw size={16} /> Reset demo data</button>
            ) : (
              <div className="flex gap8 items-c wrap"><span className="small">Erase your changes?</span><button className="btn danger" onClick={() => { resetDemo(); setSure(false); toast('Demo data reset'); }}>Yes, reset</button><button className="btn" onClick={() => setSure(false)}>Cancel</button></div>
            )}
          </div>
          <div className="card">
            <div className="card-h"><h3>Backup & restore</h3></div>
            <p className="muted small" style={{ marginTop: 0 }}>Data lives in this browser. Download a backup regularly and keep it somewhere safe.</p>
            <div className="flex gap8 wrap">
              <button className="btn" onClick={() => { const b = new Blob([JSON.stringify(data)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `clinic-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click(); toast('Backup downloaded'); }}><Download size={16} /> Download backup</button>
              <label className="btn"><Upload size={16} /> Restore backup<input type="file" accept="application/json" hidden onChange={(e) => { const file = e.target.files[0]; if (!file) return; file.text().then((t) => { try { const o = JSON.parse(t); if (!o.patients || !o.appointments || !o.invoices) throw new Error(); restoreBackup(o); toast('Backup restored'); } catch (err) { toast('That file is not a valid backup', 'warn'); } }); e.target.value = ''; }} /></label>
            </div>
          </div>
          <div className="card">
            <div className="card-h"><h3>Print sheets included</h3></div>
            <ul className="small" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
              <li>Prescription (A4)</li><li>Laboratory report with H/L flags</li><li>Invoice / receipt with amount in words</li>
              <li>Discharge summary</li><li>Patient case summary</li><li>Medical certificate</li>
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
