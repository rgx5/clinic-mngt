import React from 'react';

export function Bars({ data, height = 180, color = 'var(--pri)', fmt = (v) => v, showEvery, width }) {
  const n = data.length;
  const W = width || Math.max(n * 30, 380);
  const fs = width ? 12 : Math.max(11, W / 40);
  const H = height;
  const pt = 24, pb = 26, pl = 8, pr = 8;
  const max = Math.max(...data.map((d) => d.value), 1);
  const bw = (W - pl - pr) / n;
  const step = showEvery || Math.ceil(n / 12);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img">
      {[0.5, 1].map((g) => (
        <line key={g} x1={pl} x2={W - pr} y1={H - pb - (H - pt - pb) * g} y2={H - pb - (H - pt - pb) * g} stroke="#e8eef3" strokeDasharray="3 3" />
      ))}
      <line x1={pl} x2={W - pr} y1={H - pb} y2={H - pb} stroke="#cdd7e0" />
      {data.map((d, i) => {
        const h = ((H - pt - pb) * d.value) / max;
        const x = pl + i * bw + bw * 0.16;
        return (
          <g key={i}>
            <rect x={x} y={H - pb - h} width={bw * 0.68} height={Math.max(h, 0)} rx="4" fill={d.color || color}>
              <title>{`${d.label}: ${fmt(d.value)}`}</title>
            </rect>
            {n <= 10 && d.value > 0 && (
              <text x={x + bw * 0.34} y={H - pb - h - 5} textAnchor="middle" fontSize={fs} fill="#475569">
                {fmt(d.value)}
              </text>
            )}
            {i % step === 0 && (
              <text x={x + bw * 0.34} y={H - 7} textAnchor="middle" fontSize={fs} fill="#64748b">
                {d.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function Donut({ data, size = 150, center }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const r = 52, c = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div className="donut">
      <svg viewBox="0 0 140 140" width={size} height={size}>
        <circle cx="70" cy="70" r={r} fill="none" stroke="#eef2f6" strokeWidth="18" />
        {data.map((d, i) => {
          const len = (d.value / total) * c;
          const el = <circle key={i} cx="70" cy="70" r={r} fill="none" stroke={d.color} strokeWidth="18" strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-acc} transform="rotate(-90 70 70)" />;
          acc += len;
          return el;
        })}
        {center && (
          <text x="70" y="75" textAnchor="middle" fontSize="15" fontWeight="700" fill="#14212b">
            {center}
          </text>
        )}
      </svg>
      <div className="legend">
        {data.map((d) => (
          <div key={d.label} className="flex between gap12">
            <span>
              <i style={{ background: d.color }} />
              {d.label}
            </span>
            <b>{d.fmt ? d.fmt(d.value) : d.value}</b>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HBars({ data, color = 'var(--pri)', fmt = (v) => v }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="hbars">
      {data.map((d) => (
        <div key={d.label} className="hb">
          <div className="flex between small">
            <span>{d.label}</span>
            <b>{fmt(d.value)}</b>
          </div>
          <div className="hb-t">
            <div style={{ width: `${(d.value / max) * 100}%`, background: color }} />
          </div>
        </div>
      ))}
    </div>
  );
}
