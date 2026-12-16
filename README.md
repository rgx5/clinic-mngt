# OneSyncERP Clinic – Clinic Management System (front-end demo)

A React (Vite) front-end demo of a clinic / small-hospital management system.
All data is generated in the browser (no backend) and saved to `localStorage`.
Sample data is regenerated daily so "today" always has a live OPD queue.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # outputs one self-contained dist/index.html
```

## Modules

| Area | What it does |
|---|---|
| Login | Demo roles: Receptionist, Doctor, Admin (menus and KPIs change per role) |
| Reception dashboard | KPIs, live OPD queue per doctor (check-in → send in → done), walk-in token, alerts, footfall chart |
| Patients | Register (auto UHID), search, filters, profile with vitals trend, visits, lab, billing, documents |
| Appointments | Day sheet by doctor with free slots, list view, booking with slot picker, status workflow |
| Consultation | Doctor queue, vitals, notes, diagnosis templates, prescription builder, lab orders, auto-billing |
| Laboratory | Orders, sample collection, result entry with H/L flags, validated reports |
| Pharmacy | Inventory, low-stock / expiry tracking, restock, counter dispensing (load from Rx) |
| Billing | Invoices, part payments, discount, collections, CSV export |
| Beds & IPD | Ward bed board, admit, discharge with auto-bill and summary |
| Doctors | Profiles, timings, fees, working days |
| Reports | Collections, footfall, revenue split, payment modes, top diagnoses, doctor-wise |
| Settings | Clinic profile and letterhead used on every printout |

## A4 printing

Prescription, lab report, invoice/receipt (with amount in words), discharge summary, patient case summary and
medical certificate. Each opens an A4 preview; **Print / Save PDF** uses the browser print dialog
(`@page { size: A4; margin: 0 }`). Printing may be blocked inside sandboxed previews – open the demo in its own tab.

## Where things live

```
src/seed.js          demo data generator + lab/service catalogues
src/store.jsx        state, actions (patients, appointments, consult, lab, billing, IPD…), hash router
src/components/      ui kit, modals, charts, Print.jsx (all A4 sheets)
src/pages/           one file per module
src/styles.css       design tokens, layout, print rules
```

Swap `store.jsx` actions for API calls to turn this into the real product.
