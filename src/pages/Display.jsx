import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Maximize } from 'lucide-react';
import { useStore } from '../store';
import { today, fmtTime } from '../utils';

const short = (name) => {
  const p = (name || '').replace(/^(Mr|Ms|Mrs|Dr)\.?\s+/i, '').split(' ');
  return p[0] + (p[1] ? ' ' + p[1][0] + '.' : '');
};

function chime() {
  try {
    const c = new (window.AudioContext || window.webkitAudioContext)();
    [880, 1175].forEach((f, i) => {
      const o = c.createOscillator(); const g = c.createGain();
      o.frequency.value = f; o.connect(g); g.connect(c.destination);
      const t = c.currentTime + i * 0.28;
      g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      o.start(t); o.stop(t + 0.28);
    });
  } catch (e) {}
}

export default function Display() {
  const { data, pt } = useStore();
  const [now, setNow] = useState(new Date());
  const [sound, setSound] = useState(false);
  const [flash, setFlash] = useState({});
  const prev = useRef(null);
  const T = today();

  useEffect(() => { const i = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(i); }, []);

  const appts = data.appointments.filter((a) => a.date === T);
  const wd = now.getDay();
  const docs = data.doctors.filter((d) => d.days.includes(wd) || appts.some((a) => a.doctorId === d.id && !['Cancelled', 'No-show'].includes(a.status)));
  const cards = docs.map((d) => {
    const mine = appts.filter((a) => a.doctorId === d.id);
    const serving = mine.filter((a) => a.status === 'In Consultation').sort((a, b) => (b.startedAt || '').localeCompare(a.startedAt || '') || b.token - a.token)[0];
    const wait = mine.filter((a) => a.status === 'Checked-in').sort((a, b) => a.token - b.token);
    return { d, serving, wait };
  });

  // announce when the token in a room changes
  const key = cards.map((c) => c.d.id + ':' + (c.serving?.token || '')).join('|');
  useEffect(() => {
    const cur = Object.fromEntries(cards.map((c) => [c.d.id, c.serving?.token || '']));
    if (prev.current) {
      const ch = Object.keys(cur).filter((id) => cur[id] && cur[id] !== prev.current[id]);
      if (ch.length) {
        setFlash(Object.fromEntries(ch.map((id) => [id, true])));
        if (sound) chime();
        setTimeout(() => setFlash({}), 6000);
      }
    }
    prev.current = cur;
    // eslint-disable-next-line
  }, [key]);

  const full = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.());

  return (
    <div className="tv">
      <header className="tv-h">
        <div>
          <div className="tv-clinic">{data.clinic.name}</div>
          <div className="tv-sub">Patient queue · please wait for your token</div>
        </div>
        <div className="tv-clock">
          <b>{now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</b>
          <span>{now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
        </div>
        <div className="tv-ctl">
          <button onClick={() => { setSound(!sound); if (!sound) chime(); }} title="Chime on new token">{sound ? <Volume2 size={20} /> : <VolumeX size={20} />}</button>
          <button onClick={full} title="Full screen"><Maximize size={20} /></button>
        </div>
      </header>
      <main className="tv-grid">
        {cards.map(({ d, serving, wait }) => (
          <section key={d.id} className={'tv-card' + (flash[d.id] ? ' flash' : '')}>
            <div className="tv-doc">
              <div><b>{d.name}</b><span>{d.dept}</span></div>
              <em>{d.room}</em>
            </div>
            <div className="tv-now">
              <small>NOW SERVING</small>
              {serving ? <><div className="tv-tok">{serving.token}</div><div className="tv-who">{short(pt(serving.patientId).name)}</div></> : <div className="tv-none">—</div>}
            </div>
            <div className="tv-next">
              <small>NEXT · {wait.length} waiting</small>
              <div className="tv-chips">
                {wait.slice(0, 5).map((a) => <span key={a.id}>{a.token}</span>)}
                {!wait.length && <i>No one waiting</i>}
              </div>
            </div>
          </section>
        ))}
        {!cards.length && <div className="tv-empty">No doctors on duty today</div>}
      </main>
      <footer className="tv-f">{data.clinic.wellWish ?? 'Get well soon!'} · {data.clinic.name} · {data.clinic.phone}</footer>
    </div>
  );
}
