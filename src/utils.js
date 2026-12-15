export const pad = (n) => String(n).padStart(2, '0');
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => iso(new Date());
export const nowTime = () => {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
export const parseD = (s) => new Date(s + 'T00:00:00');
export const addDays = (s, n) => {
  const d = parseD(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};
export const diffDays = (a, b) => Math.round((parseD(b) - parseD(a)) / 86400000);
export const fmtDate = (s) =>
  s ? parseD(s).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
export const fmtShort = (s) => (s ? parseD(s).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : '—');
export const fmtDay = (s) =>
  parseD(s).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const fmtTime = (t) => {
  if (!t) return '—';
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${pad(m)} ${h >= 12 ? 'PM' : 'AM'}`;
};
export const inr = (n) => '₹' + Math.round(Number(n || 0)).toLocaleString('en-IN');
export const calcAge = (dob) => {
  if (!dob) return '';
  const d = parseD(dob);
  const n = new Date();
  let a = n.getFullYear() - d.getFullYear();
  if (n.getMonth() < d.getMonth() || (n.getMonth() === d.getMonth() && n.getDate() < d.getDate())) a--;
  return Math.max(a, 0);
};
export const dobFromAge = (age) => {
  const n = new Date();
  return iso(new Date(n.getFullYear() - Number(age || 0), 5, 15));
};
export const initials = (name = '') =>
  name
    .replace(/^(dr\.?|mr\.?|mrs\.?|ms\.?)\s+/i, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
export const hashStr = (s = '') => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

export function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// next id like p12 from a list with ids p1..p11
export const nid = (list, prefix) => {
  const max = list.reduce((m, x) => Math.max(m, parseInt(String(x.id).slice(prefix.length)) || 0), 0);
  return prefix + (max + 1);
};
export const seqOf = (id, prefix) => parseInt(String(id).slice(prefix.length)) || 0;

// Indian numbering to words
const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const two = (n) => (n < 20 ? ones[n] : tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : ''));
const three = (n) => (n >= 100 ? ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + two(n % 100) : '') : two(n));
export function numberToWords(num) {
  num = Math.round(Number(num) || 0);
  if (num === 0) return 'Zero Rupees Only';
  const cr = Math.floor(num / 10000000);
  const lk = Math.floor((num % 10000000) / 100000);
  const th = Math.floor((num % 100000) / 1000);
  const rest = num % 1000;
  const parts = [];
  if (cr) parts.push(three(cr) + ' Crore');
  if (lk) parts.push(two(lk) + ' Lakh');
  if (th) parts.push(two(th) + ' Thousand');
  if (rest) parts.push(three(rest));
  return parts.join(' ') + ' Rupees Only';
}

export function invTotals(inv) {
  const sub = inv.items.reduce((s, i) => s + i.qty * i.rate, 0);
  const total = Math.max(sub - (inv.discount || 0), 0);
  const paid = (inv.payments || []).reduce((s, p) => s + p.amt, 0);
  const due = Math.max(total - paid, 0);
  const status = total === 0 || due <= 0 ? 'Paid' : paid > 0 ? 'Partial' : 'Unpaid';
  return { sub, total, paid, due, status };
}

export function flagOf(p) {
  const v = p.value;
  if (v === '' || v == null) return '';
  if (p.type === 'text') return String(v).trim().toLowerCase() === String(p.normal).toLowerCase() ? '' : 'A';
  const n = parseFloat(v);
  if (isNaN(n)) return '';
  if (n < p.lo) return 'L';
  if (n > p.hi) return 'H';
  return '';
}
export const rangeText = (p) => (p.type === 'text' ? p.normal : `${p.lo} – ${p.hi}`);

export function rxQty(freq, duration) {
  const days = parseInt(duration) || 1;
  if (/^\d(-\d)+$/.test(freq || '')) return freq.split('-').reduce((s, x) => s + Number(x), 0) * days;
  return days;
}

export function downloadCSV(name, rows) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = rows.map((r) => r.map(esc).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
}

export const FREQS = ['1-0-0', '0-1-0', '0-0-1', '1-0-1', '1-1-1', '1-1-1-1', 'SOS', 'Once a week'];
export const INSTRS = ['After food', 'Before food', 'With water', 'At bedtime', 'Apply locally', 'Empty stomach', ''];
export const APPT_STATUS = ['Scheduled', 'Checked-in', 'In Consultation', 'Completed', 'Cancelled', 'No-show'];
