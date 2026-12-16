import { addDays, today, mulberry32, pad } from './utils';

export const LAB_CATALOG = [
  { id: 't1', name: 'Complete Blood Count (CBC)', category: 'Haematology', price: 350, params: [
    { name: 'Hemoglobin', unit: 'g/dL', lo: 12, hi: 16 },
    { name: 'Total WBC Count', unit: '/cumm', lo: 4000, hi: 11000 },
    { name: 'Platelet Count', unit: 'lakh/cumm', lo: 1.5, hi: 4.1 },
    { name: 'RBC Count', unit: 'million/cumm', lo: 4.2, hi: 5.4 },
  ] },
  { id: 't2', name: 'Blood Sugar – Fasting', category: 'Biochemistry', price: 100, params: [{ name: 'Glucose (Fasting)', unit: 'mg/dL', lo: 70, hi: 100 }] },
  { id: 't3', name: 'Blood Sugar – Post Prandial', category: 'Biochemistry', price: 100, params: [{ name: 'Glucose (PP)', unit: 'mg/dL', lo: 70, hi: 140 }] },
  { id: 't4', name: 'HbA1c', category: 'Biochemistry', price: 550, params: [{ name: 'Glycosylated Hemoglobin', unit: '%', lo: 4, hi: 5.6 }] },
  { id: 't5', name: 'Lipid Profile', category: 'Biochemistry', price: 600, params: [
    { name: 'Total Cholesterol', unit: 'mg/dL', lo: 100, hi: 200 },
    { name: 'Triglycerides', unit: 'mg/dL', lo: 30, hi: 150 },
    { name: 'HDL Cholesterol', unit: 'mg/dL', lo: 40, hi: 60 },
    { name: 'LDL Cholesterol', unit: 'mg/dL', lo: 50, hi: 100 },
  ] },
  { id: 't6', name: 'Liver Function Test (LFT)', category: 'Biochemistry', price: 650, params: [
    { name: 'Bilirubin Total', unit: 'mg/dL', lo: 0.2, hi: 1.2 },
    { name: 'SGOT (AST)', unit: 'U/L', lo: 5, hi: 40 },
    { name: 'SGPT (ALT)', unit: 'U/L', lo: 5, hi: 40 },
    { name: 'Alkaline Phosphatase', unit: 'U/L', lo: 44, hi: 147 },
  ] },
  { id: 't7', name: 'Kidney Function Test (KFT)', category: 'Biochemistry', price: 550, params: [
    { name: 'Blood Urea', unit: 'mg/dL', lo: 15, hi: 40 },
    { name: 'Serum Creatinine', unit: 'mg/dL', lo: 0.6, hi: 1.3 },
    { name: 'Uric Acid', unit: 'mg/dL', lo: 3.5, hi: 7.2 },
  ] },
  { id: 't8', name: 'Thyroid Profile (T3, T4, TSH)', category: 'Immunoassay', price: 700, params: [
    { name: 'T3 Total', unit: 'ng/dL', lo: 80, hi: 200 },
    { name: 'T4 Total', unit: 'µg/dL', lo: 5.1, hi: 14.1 },
    { name: 'TSH', unit: 'µIU/mL', lo: 0.4, hi: 4.2 },
  ] },
  { id: 't9', name: 'Urine Routine & Microscopy', category: 'Clinical Pathology', price: 150, params: [
    { name: 'Colour', unit: '', type: 'text', normal: 'Pale Yellow', abn: 'Dark Yellow' },
    { name: 'Protein', unit: '', type: 'text', normal: 'Nil', abn: 'Trace' },
    { name: 'Sugar', unit: '', type: 'text', normal: 'Nil', abn: '+' },
    { name: 'Pus Cells', unit: '/hpf', lo: 0, hi: 5 },
  ] },
  { id: 't10', name: 'Dengue NS1 Antigen', category: 'Serology', price: 800, params: [{ name: 'Dengue NS1 Ag', unit: '', type: 'text', normal: 'Negative', abn: 'Positive' }] },
  { id: 't11', name: 'Vitamin D (25-OH)', category: 'Immunoassay', price: 1200, params: [{ name: '25-OH Vitamin D', unit: 'ng/mL', lo: 30, hi: 100 }] },
  { id: 't12', name: 'ESR', category: 'Haematology', price: 120, params: [{ name: 'ESR (1 hr)', unit: 'mm/hr', lo: 0, hi: 20 }] },
  { id: 't13', name: 'Malaria Antigen', category: 'Serology', price: 400, params: [{ name: 'Malaria Ag (P.v / P.f)', unit: '', type: 'text', normal: 'Negative', abn: 'Positive' }] },
];

export const SERVICES = [
  { id: 's1', name: 'ECG (12 lead)', price: 300 },
  { id: 's2', name: 'Nebulization', price: 200 },
  { id: 's3', name: 'Injection administration', price: 100 },
  { id: 's4', name: 'Dressing (minor)', price: 250 },
  { id: 's5', name: 'Suturing (minor)', price: 800 },
  { id: 's6', name: 'Ultrasound – abdomen', price: 900 },
  { id: 's7', name: 'Vaccination (admin fee)', price: 150 },
  { id: 's8', name: 'Physiotherapy session', price: 400 },
  { id: 's9', name: 'IV fluids with administration', price: 450 },
  { id: 's10', name: 'Plaster / cast application', price: 1200 },
  { id: 's11', name: 'Medical certificate', price: 100 },
];

const rx = (medicine, dose, freq, duration, instr = '') => ({ medicine, dose, freq, duration, instr });

const CASES = {
  d1: [
    { c: 'Fever with body ache and headache for 3 days', d: 'Viral fever', rx: [rx('Paracetamol 500mg Tab', '1 tab', '1-1-1', '3 days', 'After food'), rx('Cetirizine 10mg', '1 tab', '0-0-1', '3 days', 'At bedtime')], tests: ['t1'], adv: 'Plenty of oral fluids\nLight, easily digestible diet\nRest for 2–3 days' },
    { c: 'Routine follow-up, mild headache, home BP higher than usual', d: 'Essential hypertension', rx: [rx('Amlodipine 5mg', '1 tab', '1-0-0', '30 days', 'After food'), rx('Telmisartan 40mg', '1 tab', '1-0-0', '30 days', 'After food')], tests: ['t5'], adv: 'Low salt diet\nDaily 30 minute walk\nMonitor BP at home' },
    { c: 'Follow-up for sugar control, increased thirst', d: 'Type 2 diabetes mellitus', rx: [rx('Metformin 500mg SR', '1 tab', '1-0-1', '30 days', 'After food'), rx('Glimepiride 2mg', '1 tab', '1-0-0', '30 days', 'Before food')], tests: ['t2', 't4'], adv: 'Avoid sweets and refined carbohydrates\nWalk 30 minutes daily\nDaily foot care' },
    { c: 'Burning pain in upper abdomen, acidity after meals', d: 'Acute gastritis', rx: [rx('Pantoprazole 40mg', '1 tab', '1-0-0', '14 days', 'Before food'), rx('Domperidone 10mg', '1 tab', '1-0-1', '5 days', 'Before food')], tests: [], adv: 'Avoid spicy and oily food\nSmall frequent meals\nAvoid tea/coffee on empty stomach' },
    { c: 'Cough, cold and sore throat for 4 days', d: 'Upper respiratory tract infection', rx: [rx('Azithromycin 500mg', '1 tab', '1-0-0', '3 days', 'After food'), rx('Levocetirizine 5mg', '1 tab', '0-0-1', '5 days', 'At bedtime'), rx('Cough Syrup (Ambroxol)', '10 ml', '1-1-1', '5 days')], tests: [], adv: 'Warm saline gargles\nSteam inhalation twice daily' },
  ],
  d2: [
    { c: 'Fever and cough in child for 2 days, poor appetite', d: 'Viral fever with URTI', rx: [rx('Paracetamol Syrup 125mg/5ml', '5 ml', '1-1-1', '3 days'), rx('Cough Syrup (Ambroxol)', '2.5 ml', '1-0-1', '5 days')], tests: [], adv: 'Plenty of fluids\nSponging if temperature above 101°F' },
    { c: 'Loose stools and vomiting since yesterday', d: 'Acute gastroenteritis', rx: [rx('ORS Sachet', '1 sachet in 1 L water', 'SOS', '3 days'), rx('Zinc 20mg Dispersible', '1 tab', '1-0-0', '14 days'), rx('Ondansetron 4mg', '½ tab', 'SOS', '2 days')], tests: [], adv: 'Continue regular feeds\nGive ORS after every loose stool' },
    { c: 'Cough with wheeze at night for 5 days', d: 'Allergic bronchitis', rx: [rx('Montelukast 10mg', '½ tab', '0-0-1', '15 days', 'At bedtime'), rx('Cough Syrup (Ambroxol)', '5 ml', '1-1-1', '5 days')], tests: ['t1'], adv: 'Avoid dust exposure\nWarm fluids' },
  ],
  d3: [
    { c: 'Irregular periods for 4 months, weight gain', d: 'PCOS', rx: [rx('Vitamin D3 60000 IU', '1 cap', 'Once a week', '8 weeks'), rx('Iron + Folic Acid', '1 tab', '1-0-0', '30 days', 'After food')], tests: ['t8', 't11'], adv: 'Regular exercise\nWeight management\nBalanced diet' },
    { c: 'Routine antenatal visit, 24 weeks', d: 'Antenatal checkup – 24 weeks, uncomplicated', rx: [rx('Iron + Folic Acid', '1 tab', '1-0-0', '30 days', 'After food'), rx('Calcium + D3', '1 tab', '0-0-1', '30 days', 'After food')], tests: ['t1', 't9'], adv: 'Adequate rest\nHigh protein diet\nCount fetal movements daily' },
  ],
  d4: [
    { c: 'Lower back pain radiating to left leg for 2 weeks', d: 'Lumbar spondylosis', rx: [rx('Ibuprofen 400mg', '1 tab', '1-0-1', '5 days', 'After food'), rx('Diclofenac Gel 30g', 'Apply', '1-0-1', '7 days', 'Apply locally'), rx('Pantoprazole 40mg', '1 tab', '1-0-0', '5 days', 'Before food')], tests: [], adv: 'Avoid heavy lifting\nHot fomentation\nBack-strengthening exercises' },
    { c: 'Right knee pain on climbing stairs', d: 'Osteoarthritis – right knee', rx: [rx('Calcium + D3', '1 tab', '0-0-1', '30 days', 'After food'), rx('Diclofenac Gel 30g', 'Apply', '1-0-1', '10 days', 'Apply locally')], tests: ['t11'], adv: 'Avoid squatting and cross-legged sitting\nKnee strengthening exercises' },
  ],
  d5: [
    { c: 'Pimples on face for 3 months', d: 'Acne vulgaris', rx: [rx('Adapalene Gel 0.1%', 'Thin layer', '0-0-1', '30 days', 'Apply locally'), rx('Doxycycline 100mg', '1 cap', '1-0-0', '14 days', 'After food')], tests: [], adv: 'Wash face twice daily\nUse non-comedogenic sunscreen' },
    { c: 'Itchy circular rashes on groin and thighs', d: 'Tinea cruris', rx: [rx('Clotrimazole Cream 15g', 'Apply', '1-0-1', '14 days', 'Apply locally'), rx('Levocetirizine 5mg', '1 tab', '0-0-1', '7 days', 'At bedtime')], tests: [], adv: 'Keep area dry\nWear loose cotton clothes\nWash clothes in hot water' },
  ],
};

const DOCTORS = [
  { id: 'd1', name: 'Dr. Meera Kulkarni', dept: 'General Medicine', qual: 'MBBS, MD (Medicine)', regNo: 'MMC 2009/05/1234', fee: 500, days: [1, 2, 3, 4, 5, 6], start: '09:00', end: '13:00', slot: 15, room: 'OPD 1', phone: '+91 98220 11001' },
  { id: 'd2', name: 'Dr. Arjun Deshmukh', dept: 'Pediatrics', qual: 'MBBS, DCH, MD (Pediatrics)', regNo: 'MMC 2012/08/2210', fee: 600, days: [1, 2, 3, 4, 5], start: '10:00', end: '14:00', slot: 15, room: 'OPD 2', phone: '+91 98220 11002' },
  { id: 'd3', name: 'Dr. Sneha Patil', dept: 'Gynecology & Obstetrics', qual: 'MBBS, MS (OBGYN)', regNo: 'MMC 2011/03/1877', fee: 700, days: [1, 3, 5, 6], start: '11:00', end: '16:00', slot: 20, room: 'OPD 3', phone: '+91 98220 11003' },
  { id: 'd4', name: 'Dr. Rahul Joshi', dept: 'Orthopedics', qual: 'MBBS, MS (Ortho)', regNo: 'MMC 2010/11/0932', fee: 800, days: [2, 4, 6], start: '16:00', end: '20:00', slot: 20, room: 'OPD 4', phone: '+91 98220 11004' },
  { id: 'd5', name: 'Dr. Anita Shah', dept: 'Dermatology', qual: 'MBBS, MD (Dermatology)', regNo: 'MMC 2014/02/3345', fee: 600, days: [1, 2, 3, 4, 5], start: '14:00', end: '19:00', slot: 15, room: 'OPD 5', phone: '+91 98220 11005' },
];

const PATIENTS = [
  ['Ramesh Shinde', 54, 'M', 'B+', 'Penicillin', 'Hypertension (5 yrs)', 'Rahata'],
  ['Sunita Pawar', 47, 'F', 'A+', '', 'Type 2 Diabetes (3 yrs)', 'Shirdi'],
  ['Aarav Kale', 7, 'M', 'O+', '', '', 'Rahata'],
  ['Priya Jadhav', 29, 'F', 'B+', 'Sulfa drugs', 'PCOS', 'Loni'],
  ['Vikas Gaikwad', 38, 'M', 'O-', '', '', 'Kopargaon'],
  ['Meena Bhosale', 62, 'F', 'A+', '', 'Hypertension, Osteoarthritis (knee)', 'Shirdi'],
  ['Sanjay Thorat', 45, 'M', 'AB+', 'NSAIDs', 'Chronic gastritis', 'Rahuri'],
  ['Kavita Deshpande', 33, 'F', 'B+', '', 'Pregnancy – 24 weeks', 'Rahata'],
  ['Omkar Salunke', 12, 'M', 'O+', 'Dust', 'Allergic rhinitis', 'Loni'],
  ['Farhan Shaikh', 41, 'M', 'A+', '', 'Type 2 Diabetes', 'Shirdi'],
  ['Lata Kamble', 58, 'F', 'B+', '', 'Hypertension', 'Rahata'],
  ['Rohit Wagh', 24, 'M', 'O+', '', '', 'Kopargaon'],
  ['Ananya Kulkarni', 5, 'F', 'A+', '', '', 'Shirdi'],
  ['Dattatray More', 67, 'M', 'B+', 'Aspirin', 'Hypertension, Type 2 Diabetes', 'Rahata'],
  ['Pooja Chavan', 27, 'F', 'AB+', '', '', 'Loni'],
  ['Imran Pathan', 35, 'M', 'O+', '', '', 'Rahata'],
  ['Shobha Nikam', 51, 'F', 'A-', '', 'Osteoarthritis (knee)', 'Shirdi'],
  ['Yash Kadam', 19, 'M', 'B+', '', 'Acne', 'Loni'],
  ['Rekha Gawande', 40, 'F', 'O+', '', 'Hypothyroidism', 'Rahuri'],
  ['Harshad Mane', 31, 'M', 'A+', '', '', 'Rahata'],
  ['Nisha Bansode', 3, 'F', 'B+', '', '', 'Shirdi'],
  ['Balasaheb Jagtap', 72, 'M', 'O+', 'Sulfa drugs', 'Hypertension, Type 2 Diabetes', 'Rahata'],
  ['Swati Gaikwad', 36, 'F', 'A+', '', '', 'Kopargaon'],
  ['Tushar Bhalerao', 28, 'M', 'B+', '', '', 'Rahata'],
];

const MEDS = [
  ['Paracetamol 500mg Tab', 'Paracetamol', 'Tablet', 2, 420, 100, 420],
  ['Paracetamol Syrup 125mg/5ml', 'Paracetamol', 'Syrup', 48, 36, 15, 300],
  ['Azithromycin 500mg', 'Azithromycin', 'Tablet', 24, 90, 30, 380],
  ['Amoxicillin + Clavulanate 625', 'Amoxicillin / Clavulanic acid', 'Tablet', 18, 15, 40, 40],
  ['Pantoprazole 40mg', 'Pantoprazole', 'Tablet', 6.5, 300, 80, 500],
  ['Cetirizine 10mg', 'Cetirizine', 'Tablet', 1.5, 240, 60, 450],
  ['Levocetirizine 5mg', 'Levocetirizine', 'Tablet', 3, 180, 50, 330],
  ['Metformin 500mg SR', 'Metformin', 'Tablet', 2.2, 600, 150, 390],
  ['Glimepiride 2mg', 'Glimepiride', 'Tablet', 4.5, 150, 40, 400],
  ['Amlodipine 5mg', 'Amlodipine', 'Tablet', 2.4, 380, 100, 410],
  ['Telmisartan 40mg', 'Telmisartan', 'Tablet', 5, 260, 80, 470],
  ['Atorvastatin 10mg', 'Atorvastatin', 'Tablet', 5.5, 45, 60, 360],
  ['Ondansetron 4mg', 'Ondansetron', 'Tablet', 4, 120, 40, 25],
  ['Domperidone 10mg', 'Domperidone', 'Tablet', 3, 140, 40, 330],
  ['ORS Sachet', 'Oral rehydration salts', 'Sachet', 22, 70, 30, 600],
  ['Ibuprofen 400mg', 'Ibuprofen', 'Tablet', 2.5, 200, 60, 360],
  ['Diclofenac Gel 30g', 'Diclofenac', 'Gel', 95, 22, 10, 500],
  ['Montelukast 10mg', 'Montelukast', 'Tablet', 11, 110, 40, 420],
  ['Vitamin D3 60000 IU', 'Cholecalciferol', 'Capsule', 38, 60, 20, 300],
  ['Calcium + D3', 'Calcium carbonate / D3', 'Tablet', 7, 150, 50, 380],
  ['Iron + Folic Acid', 'Ferrous ascorbate / Folic acid', 'Tablet', 6, 0, 50, 350],
  ['Cough Syrup (Ambroxol)', 'Ambroxol', 'Syrup', 85, 28, 12, 260],
  ['Clotrimazole Cream 15g', 'Clotrimazole', 'Cream', 72, 34, 12, 410],
  ['Adapalene Gel 0.1%', 'Adapalene', 'Gel', 210, 18, 8, 350],
  ['Doxycycline 100mg', 'Doxycycline', 'Capsule', 8, 100, 30, 280],
  ['Zinc 20mg Dispersible', 'Zinc sulfate', 'Tablet', 4.5, 90, 30, 520],
];

export const BEDS = [
  ...[1, 2, 3, 4, 5, 6].map((n) => ({ id: `G-0${n}`, ward: 'General Ward', rate: 1200 })),
  ...[1, 2, 3, 4].map((n) => ({ id: `P-0${n}`, ward: 'Private Room', rate: 2500 })),
  ...[1, 2].map((n) => ({ id: `ICU-${n}`, ward: 'ICU', rate: 6000 })),
];

export function makeSeed() {
  const R = mulberry32(20260115);
  const pick = (a) => a[Math.floor(R() * a.length)];
  const rint = (a, b) => a + Math.floor(R() * (b - a + 1));
  const T = today();
  const dow = (s) => new Date(s + 'T00:00:00').getDay();

  const clinic = {
    name: 'OneSyncERP Clinic',
    tagline: 'Compassionate care • Modern medicine',
    address: '12, Sai Nagar Road, Rahata, Maharashtra 423107',
    phone: '+91 98765 43210',
    email: 'hello@carewellclinic.in',
    regNo: 'MH/CL/2021/04567',
    hours: 'Mon–Sat 9:00 AM – 8:00 PM',
    footer: 'This is a computer generated document. Valid without signature unless stated otherwise.',
    wellWish: 'Get well soon! Wishing you good health.',
    showLetterhead: true,
    pharmacyGst: 12,
    bankHint: '',
  };

  const patients = PATIENTS.map((p, i) => {
    const age = p[1];
    const ph = ['98', '97', '88', '93', '70'][i % 5] + String(Math.floor(R() * 1e8)).padStart(8, '0');
    const base = new Date().getFullYear() - age;
    const adult = age > 14;
    return {
      id: 'p' + (i + 1),
      uhid: 'CW-' + (1001 + i),
      name: p[0],
      gender: p[2] === 'M' ? 'Male' : 'Female',
      dob: `${base}-${pad(rint(1, 12))}-${pad(rint(1, 27))}`,
      phone: `+91 ${ph.slice(0, 5)} ${ph.slice(5)}`,
      email: '',
      address: `${rint(2, 90)}, ${p[6]}, Maharashtra`,
      bloodGroup: p[3],
      allergies: p[4],
      history: p[5],
      emergency: `${pick(['Spouse', 'Son', 'Daughter', 'Brother', 'Father', 'Mother'])} – +91 9${rint(100, 999)}${rint(10000, 99999)}`,
      weight: adult ? rint(52, 86) : Math.round(age * 2.6 + 9),
      height: adult ? rint(150, 178) : Math.round(age * 6 + 75),
      abhaId: '',
      consent: { data: true, messages: true },
      registeredOn: addDays(T, -rint(5, 70)),
    };
  });
  patients[19].registeredOn = addDays(T, -2);
  patients[23].registeredOn = T;
  patients[20].registeredOn = addDays(T, -1);
  const P = (id) => patients.find((p) => p.id === id);

  const appointments = [];
  const visits = [];
  const labOrders = [];
  const invoices = [];
  const tokenMap = {};
  const tests = (ids) => ids.map((id) => LAB_CATALOG.find((t) => t.id === id));

  const makeLab = (ids, withValues, abn = 0.25) =>
    tests(ids).map((t) => ({
      testId: t.id,
      name: t.name,
      category: t.category,
      params: t.params.map((p) => {
        let value = '';
        if (withValues) {
          if (p.type === 'text') value = R() < 0.08 ? p.abn || 'Positive' : p.normal;
          else {
            const span = p.hi - p.lo;
            let v = p.lo + span * (0.2 + R() * 0.6);
            if (R() < abn) v = R() < 0.4 ? p.lo - span * (0.05 + R() * 0.25) : p.hi + span * (0.05 + R() * 0.35);
            v = Math.max(v, 0);
            value = p.hi >= 100 ? String(Math.round(v)) : v.toFixed(1);
          }
        }
        return { ...p, value };
      }),
    }));

  const newInvoice = (date, patientId, items, payFraction, mode, extra = {}) => {
    const n = invoices.length + 1;
    const total = items.reduce((s, i) => s + i.qty * i.rate, 0);
    const amt = Math.round(total * payFraction);
    invoices.push({
      id: 'i' + n,
      no: `INV-${new Date().getFullYear()}-${String(n).padStart(4, '0')}`,
      patientId,
      date,
      items,
      discount: 0,
      payments: amt > 0 ? [{ id: 'pay' + n, amt, mode, date }] : [],
      ...extra,
    });
  };

  const vitals = (p, fever) => ({
    bp: `${rint(108, 146)}/${rint(68, 92)}`,
    pulse: String(rint(64, 98)),
    temp: (fever ? 99 + R() * 3 : 97.6 + R() * 1.2).toFixed(1),
    spo2: String(rint(95, 99)),
    weight: String(p.weight),
    height: String(p.height),
  });

  const issueToken = (docId, date) => {
    const k = docId + '|' + date;
    tokenMap[k] = (tokenMap[k] || 0) + 1;
    return tokenMap[k];
  };

  const addAppt = (date, doc, time, pid, status, reason, type = 'New') => {
    const a = { id: 'a' + (appointments.length + 1), patientId: pid, doctorId: doc.id, date, time, type, status, token: issueToken(doc.id, date), reason };
    if (['Checked-in', 'In Consultation', 'Completed'].includes(status)) a.checkedInAt = time;
    if (['In Consultation', 'Completed'].includes(status)) {
      const [h, m] = time.split(':').map(Number);
      const t = h * 60 + m + rint(4, 32);
      a.startedAt = `${pad(Math.floor(t / 60) % 24)}:${pad(t % 60)}`;
    }
    appointments.push(a);
    return a;
  };

  const completeAppt = (date, doc, time, pid, c, type = 'New', payFraction, mode) => {
    const p = P(pid);
    const a = addAppt(date, doc, time, pid, 'Completed', c.c, type);
    const vid = 'v' + (visits.length + 1);
    visits.push({
      id: vid, patientId: pid, doctorId: doc.id, apptId: a.id, date,
      vitals: vitals(p, c.c.toLowerCase().includes('fever')),
      complaints: c.c,
      exam: 'General condition fair. Afebrile/febrile as per vitals. Systemic examination unremarkable except as noted.',
      diagnosis: c.d, rx: c.rx, tests: c.tests, advice: c.adv || '',
      followUp: R() < 0.5 ? addDays(date, pick([7, 14, 30])) : '',
    });
    if (c.tests.length) {
      const isToday = date === T;
      const st = isToday ? pick(['Ordered', 'Sample Collected']) : 'Completed';
      labOrders.push({
        id: 'l' + (labOrders.length + 1), no: 'LAB-' + String(labOrders.length + 1).padStart(4, '0'),
        patientId: pid, doctorId: doc.id, visitId: vid, date, status: st,
        tests: makeLab(c.tests, st === 'Completed'),
        collectedAt: st === 'Ordered' ? '' : time, reportedAt: st === 'Completed' ? date : '',
      });
    }
    const items = [{ desc: `Consultation – ${doc.name}`, qty: 1, rate: doc.fee, kind: 'consult' }, ...tests(c.tests).map((t) => ({ desc: t.name, qty: 1, rate: t.price, kind: 'lab' }))];
    const r = R();
    newInvoice(date, pid, items, payFraction ?? (r < 0.82 ? 1 : r < 0.92 ? 0.5 : 0), mode || pick(['Cash', 'UPI', 'Card', 'UPI', 'Cash']), { apptId: a.id });
    return a;
  };

  const adms = [
    { id: 'ad1', patientId: 'p14', bedId: 'G-02', doctorId: 'd1', admittedOn: addDays(T, -3), diagnosis: 'Uncontrolled diabetes with cellulitis (left foot)', status: 'Admitted', attendant: 'Suresh More – +91 98221 40055', deposit: { amt: 5000, mode: 'UPI' } },
    { id: 'ad2', patientId: 'p22', bedId: 'ICU-1', doctorId: 'd1', admittedOn: addDays(T, -1), diagnosis: 'Acute coronary syndrome – under observation', status: 'Admitted', attendant: 'Vinod Jagtap – +91 98903 22110', deposit: { amt: 20000, mode: 'Cash' } },
    { id: 'ad3', patientId: 'p8', bedId: 'P-01', doctorId: 'd3', admittedOn: addDays(T, -2), diagnosis: 'Pregnancy-induced hypertension – bed rest & monitoring', status: 'Admitted', attendant: 'Amit Deshpande – +91 98221 78090', deposit: { amt: 10000, mode: 'UPI' } },
    { id: 'ad4', patientId: 'p6', bedId: 'G-03', doctorId: 'd1', admittedOn: addDays(T, -12), dischargedOn: addDays(T, -9), diagnosis: 'Acute gastroenteritis with dehydration', status: 'Discharged', attendant: 'Mohan Bhosale – +91 98221 66330', deposit: { amt: 3000, mode: 'Cash' },
      summary: { finalDx: 'Acute gastroenteritis with moderate dehydration – resolved', course: 'Admitted with vomiting and loose stools for 2 days. Managed with IV fluids, antiemetics and antibiotics. Electrolytes corrected. Tolerating oral diet at discharge.', condition: 'Recovered', rx: [rx('Pantoprazole 40mg', '1 tab', '1-0-0', '5 days', 'Before food'), rx('ORS Sachet', '1 sachet', 'SOS', '3 days')], advice: 'Boiled water and home-cooked food\nHand hygiene', followUp: addDays(T, -2) } },
    { id: 'ad5', patientId: 'p17', bedId: 'P-02', doctorId: 'd4', admittedOn: addDays(T, -20), dischargedOn: addDays(T, -16), diagnosis: 'Lumbar disc prolapse L4-L5 – conservative management', status: 'Discharged', attendant: 'Ganesh Nikam – +91 98221 12987', deposit: { amt: 8000, mode: 'UPI' },
      summary: { finalDx: 'Lumbar disc prolapse L4-L5, no neurological deficit', course: 'Managed conservatively with bed rest, analgesics, muscle relaxants and physiotherapy. Pain reduced from 8/10 to 3/10. Ambulating with support.', condition: 'Improved', rx: [rx('Ibuprofen 400mg', '1 tab', '1-0-1', '7 days', 'After food'), rx('Pantoprazole 40mg', '1 tab', '1-0-0', '7 days', 'Before food')], advice: 'Avoid bending and lifting\nContinue physiotherapy exercises\nUse lumbar belt while walking', followUp: addDays(T, -9) } },
  ];

  // past 45 days
  for (let off = -45; off <= -1; off++) {
    const date = addDays(T, off);
    const wd = dow(date);
    DOCTORS.filter((d) => wd !== 0 && d.days.includes(wd)).forEach((doc) => {
      const slots = [];
      const [sh, sm] = doc.start.split(':').map(Number);
      const [eh, em] = doc.end.split(':').map(Number);
      for (let m = sh * 60 + sm; m < eh * 60 + em; m += doc.slot) slots.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`);
      const n = rint(1, doc.id === 'd1' ? 4 : 3);
      const times = [...slots].sort(() => R() - 0.5).slice(0, n).sort();
      times.forEach((time) => {
        const pool = patients.filter((p) => {
          const age = new Date().getFullYear() - Number(p.dob.slice(0, 4));
          if (doc.id === 'd2') return age <= 14;
          if (doc.id === 'd3') return p.gender === 'Female' && age >= 18 && age <= 50;
          return age > 14;
        });
        const p = pick(pool);
        const c = pick(CASES[doc.id]);
        const r = R();
        if (r < 0.06) addAppt(date, doc, time, p.id, 'Cancelled', c.c);
        else if (r < 0.1) addAppt(date, doc, time, p.id, 'No-show', c.c);
        else completeAppt(date, doc, time, p.id, c, pick(['New', 'Follow-up', 'Follow-up', 'Walk-in']));
      });
    });
    adms.filter((a) => a.dischargedOn === date).forEach((a) => {
      const bed = BEDS.find((b) => b.id === a.bedId);
      const days = Math.max(1, Math.round((new Date(a.dischargedOn) - new Date(a.admittedOn)) / 86400000));
      const items = [
        { desc: `${bed.ward} – Bed ${bed.id} (${days} days)`, qty: days, rate: bed.rate, kind: 'room' },
        { desc: 'Doctor visits & nursing charges', qty: days, rate: 800, kind: 'service' },
        { desc: 'IV fluids & medicines', qty: 1, rate: 3200, kind: 'pharmacy' },
      ];
      newInvoice(date, a.patientId, items, 0, 'Cash', { admissionId: a.id });
      const inv = invoices[invoices.length - 1];
      inv.payments = [{ id: 'dep' + a.id, amt: a.deposit.amt, mode: a.deposit.mode, date: a.admittedOn }];
      const rest = items.reduce((s, i) => s + i.qty * i.rate, 0) - a.deposit.amt;
      if (rest > 0) inv.payments.push({ id: 'fin' + a.id, amt: rest, mode: 'UPI', date });
      a.invoiceId = inv.id;
    });
  }

  // today – handcrafted OPD board
  const D = (id) => DOCTORS.find((d) => d.id === id);
  const cs = (id, i) => CASES[id][i % CASES[id].length];
  completeAppt(T, D('d1'), '09:00', 'p1', cs('d1', 1), 'Follow-up', 1, 'UPI');
  completeAppt(T, D('d1'), '09:15', 'p2', cs('d1', 2), 'Follow-up', 1, 'Cash');
  addAppt(T, D('d1'), '09:30', 'p7', 'In Consultation', cs('d1', 3).c);
  addAppt(T, D('d1'), '09:45', 'p14', 'Checked-in', 'Review after discharge planning, foot wound dressing', 'Follow-up');
  addAppt(T, D('d1'), '10:00', 'p16', 'Checked-in', cs('d1', 0).c, 'Walk-in');
  addAppt(T, D('d1'), '10:30', 'p20', 'Scheduled', cs('d1', 4).c);
  addAppt(T, D('d1'), '11:00', 'p12', 'Scheduled', 'Fever for 2 days');
  completeAppt(T, D('d2'), '10:00', 'p3', cs('d2', 0), 'New', 1, 'UPI');
  addAppt(T, D('d2'), '10:15', 'p9', 'In Consultation', cs('d2', 2).c, 'Follow-up');
  addAppt(T, D('d2'), '10:30', 'p13', 'Checked-in', cs('d2', 1).c);
  addAppt(T, D('d2'), '11:00', 'p21', 'Scheduled', 'Vaccination – routine');
  addAppt(T, D('d4'), '16:00', 'p6', 'Scheduled', cs('d4', 1).c, 'Follow-up');
  addAppt(T, D('d4'), '16:20', 'p17', 'Scheduled', 'Post-discharge review – back pain', 'Follow-up');
  addAppt(T, D('d5'), '14:00', 'p18', 'Scheduled', cs('d5', 0).c, 'Follow-up');
  addAppt(T, D('d5'), '14:15', 'p15', 'Scheduled', cs('d5', 1).c);

  // upcoming
  const tmr = addDays(T, 1);
  addAppt(tmr, D('d3'), '11:00', 'p8', 'Scheduled', 'Antenatal review', 'Follow-up');
  addAppt(tmr, D('d3'), '11:20', 'p4', 'Scheduled', 'PCOS follow-up with reports', 'Follow-up');
  addAppt(tmr, D('d1'), '09:00', 'p10', 'Scheduled', 'Diabetes review with HbA1c report', 'Follow-up');
  addAppt(tmr, D('d1'), '09:15', 'p11', 'Scheduled', 'BP check', 'Follow-up');
  addAppt(addDays(T, 2), D('d4'), '16:00', 'p5', 'Scheduled', 'Right shoulder pain');

  // extra lab orders today
  const addLab = (pid, did, ids, status) => {
    const n = labOrders.length + 1;
    labOrders.push({ id: 'l' + n, no: 'LAB-' + String(n).padStart(4, '0'), patientId: pid, doctorId: did, visitId: null, date: T, status, tests: makeLab(ids, status === 'Completed'), collectedAt: status === 'Ordered' ? '' : '09:20', reportedAt: status === 'Completed' ? T : '' });
  };
  addLab('p10', 'd1', ['t4', 't2'], 'Sample Collected');
  addLab('p19', 'd1', ['t8'], 'Ordered');
  addLab('p5', 'd1', ['t1', 't12'], 'Completed');

  const medicines = MEDS.map((m, i) => ({
    id: 'm' + (i + 1), name: m[0], generic: m[1], form: m[2], price: m[3], stock: m[4], reorder: m[5],
    expiry: addDays(T, m[6]), batch: `B${rint(10, 99)}${String.fromCharCode(65 + rint(0, 25))}${rint(100, 999)}`,
  }));

  const documents = [
    { id: 'doc1', patientId: 'p1', name: 'ECG_report_Ramesh.pdf', type: 'ECG', date: addDays(T, -20), size: '312 KB' },
    { id: 'doc2', patientId: 'p2', name: 'Eye_checkup_diabetic_retinopathy.pdf', type: 'Referral', date: addDays(T, -35), size: '1.1 MB' },
    { id: 'doc3', patientId: 'p14', name: 'Previous_discharge_card_2025.pdf', type: 'Discharge', date: addDays(T, -50), size: '620 KB' },
  ];

  const templates = [
    { id: 'tp1', name: 'Viral fever', diagnosis: 'Viral fever', rx: [rx('Paracetamol 650mg', '1 tab', '1-1-1', '3 days', 'After food'), rx('Cetirizine 10mg', '1 tab', '0-0-1', '3 days', 'At bedtime')], tests: ['t1'], advice: 'Plenty of oral fluids\nRest for 2–3 days\nReturn if fever persists beyond 3 days' },
    { id: 'tp2', name: 'Acute gastritis', diagnosis: 'Acute gastritis', rx: [rx('Pantoprazole 40mg', '1 tab', '1-0-0', '7 days', 'Before food'), rx('Domperidone 10mg', '1 tab', '1-0-1', '5 days', 'Before food')], tests: [], advice: 'Avoid spicy and oily food\nSmall frequent meals\nAvoid tea/coffee on empty stomach' },
    { id: 'tp3', name: 'Upper respiratory infection', diagnosis: 'Upper respiratory tract infection', rx: [rx('Cetirizine 10mg', '1 tab', '0-0-1', '5 days', 'At bedtime'), rx('Paracetamol 650mg', '1 tab', 'SOS', '3 days', 'After food')], tests: [], advice: 'Steam inhalation twice daily\nWarm saline gargles\nAvoid cold drinks' },
    { id: 'tp4', name: 'Hypertension follow-up', diagnosis: 'Essential hypertension', rx: [rx('Amlodipine 5mg', '1 tab', '1-0-0', '30 days', 'After food')], tests: ['t5'], advice: 'Low salt diet\nDaily 30 min walk\nCheck BP at home weekly' },
    { id: 'tp5', name: 'Type 2 diabetes follow-up', diagnosis: 'Type 2 diabetes mellitus', rx: [rx('Metformin 500mg', '1 tab', '1-0-1', '30 days', 'After food')], tests: ['t2', 't4'], advice: 'Diabetic diet, avoid sugar\nDaily walking\nFoot care' },
    { id: 'tp6', name: 'Acute gastroenteritis', diagnosis: 'Acute gastroenteritis', rx: [rx('ORS Sachet', '1 sachet', 'SOS', '3 days', 'With water'), rx('Ondansetron 4mg', '1 tab', '1-0-1', '2 days', 'Before food')], tests: [], advice: 'Boiled water only\nORS after every loose stool\nBland diet' },
  ];
  let eN = 0;
  const mkExp = (daysAgo, cat, desc, amt, mode) => ({ id: 'e' + ++eN, date: addDays(T, -daysAgo), category: cat, desc, amount: amt, mode });
  const expenses = [
    mkExp(2, 'Medicines & consumables', 'Wholesale medicine purchase', 14500, 'UPI'), mkExp(4, 'Salaries', 'Support staff – advance', 18000, 'Bank'),
    mkExp(6, 'Utilities', 'Electricity bill', 6200, 'UPI'), mkExp(9, 'Rent', 'Clinic rent', 35000, 'Bank'),
    mkExp(11, 'Lab reagents', 'CBC & biochemistry reagents', 9800, 'UPI'), mkExp(14, 'Maintenance', 'AC servicing', 2400, 'Cash'),
    mkExp(17, 'Medicines & consumables', 'Syringes, gloves, dressings', 5100, 'Cash'), mkExp(21, 'Marketing', 'Local health camp banners', 3500, 'Cash'),
    mkExp(25, 'Utilities', 'Internet & phone', 1800, 'UPI'),
  ];
  const invT = (i) => i.items.reduce((t, x) => t + x.qty * x.rate, 0) - (i.discount || 0);
  const withPt = invoices.filter((i) => i.patientId && invT(i) > 900);
  const claims = [withPt[3], withPt[8]].filter(Boolean).map((i, k) => ({
    id: 'c' + (k + 1), invoiceId: i.id, patientId: i.patientId, payer: k ? 'PM-JAY (Ayushman Bharat)' : 'Star Health', kind: k ? 'PM-JAY' : 'Insurance',
    policyNo: k ? 'PMJAY-MH-7741' : 'SH-2290417', claimAmt: invT(i), status: k ? 'Approved' : 'Submitted', date: addDays(T, -3 - k * 6), note: k ? 'Approved – awaiting settlement' : '',
  }));
  return { seedDate: T, templates, expenses, claims, messages: [], audit: [], clinic, doctors: DOCTORS, patients, appointments, visits, labOrders, labCatalog: LAB_CATALOG, services: SERVICES, invoices, medicines, beds: BEDS, admissions: adms, documents };
}
