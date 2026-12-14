import { createContext, useContext, useState } from 'react';
import { twemoji } from './data.js';

export const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

const ICONS = {
  home: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  sell: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8v8M8 12h8',
  list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  orders: 'M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8',
  rates: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  market: 'M3 9l1.5-5h15L21 9M4 9v11h16V9M9 20v-6h6v6',
  user: 'M20 21a8 8 0 0 0-16 0M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4',
  camera: 'M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  speaker: 'M11 5L6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a9 9 0 0 1 0 14',
  mute: 'M11 5L6 9H2v6h4l5 4zM22 9l-6 6M16 9l6 6',
  check: 'M5 12.5l4.5 4.5L19 7',
  flag: 'M5 21V4h12l-2 4 2 4H5',
  x: 'M6 6l12 12M18 6L6 18',
  up: 'M12 19V5M5 12l7-7 7 7',
  down: 'M12 5v14M19 12l-7 7-7-7',
  flat: 'M5 12h14',
  pin: 'M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
  back: 'M19 12H5M12 19l-7-7 7-7',
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
  leaf: 'M5 21c0-9 5-15 15-16 0 10-6 15-15 16zM5 21c2-5 5-8 9-10',
};
export function Icon({ n, size = 20, className = '' }) {
  if (n === 'mic') return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 15a4 4 0 0 0 4-4V6a4 4 0 0 0-8 0v5a4 4 0 0 0 4 4zm6-4a6 6 0 0 1-12 0H4a8 8 0 0 0 7 7.94V22h2v-3.06A8 8 0 0 0 20 11h-2z" /></svg>
  );
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[n]} /></svg>
  );
}

// Picture of a crop. Falls back to the plain emoji if offline.
export function Pic({ hex, em, size = 64, className = '' }) {
  const [bad, setBad] = useState(false);
  if (bad) return <span className={`pic emoji ${className}`} style={{ width: size, height: size, fontSize: size * 0.8 }} aria-hidden="true">{em}</span>;
  return <img className={`pic ${className}`} style={{ width: size, height: size }} src={twemoji(hex)} alt="" loading="lazy" onError={() => setBad(true)} />;
}

export function Spark({ series, w = 96, h = 32, color = '#0f6b4b' }) {
  const min = Math.min(...series); const max = Math.max(...series); const span = max - min || 1;
  const pts = series.map((v, i) => [(i / (series.length - 1)) * w, h - 3 - ((v - min) / span) * (h - 6)]);
  const line = pts.map((p) => p.join(',')).join(' ');
  const area = `0,${h} ${line} ${w},${h}`;
  const id = `g${color.slice(1)}${w}`;
  return (
    <svg className="spark" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".25" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      <polygon points={area} fill={`url(#${id})`} />
      <polyline points={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="2.6" fill={color} />
    </svg>
  );
}

export function Change({ pct, trend }) {
  const k = pct > 0.05 ? 'up' : pct < -0.05 ? 'down' : 'flat';
  return <span className={`change ${k}`}><Icon n={k} size={12} />{Math.abs(pct).toFixed(1)}%</span>;
}
export const TREND_COLOR = { up: '#0f8a4b', down: '#c8412b', flat: '#6b7a73' };

export function Mic({ state, onClick, size = 'lg', label }) {
  const on = state === 'listening';
  return (
    <button type="button" className={`mic mic-${size} ${on ? 'on' : ''} ${state === 'speaking' ? 'talk' : ''}`} onClick={onClick} aria-label={label || 'microphone'}>
      <span className="mic-wave" /><span className="mic-wave w2" />
      <Icon n="mic" size={size === 'lg' ? 34 : 22} />
    </button>
  );
}

export function Sheet({ onClose, title, children, wide }) {
  return (
    <div className="scrim" onClick={onClose}>
      <div className={`sheet ${wide ? 'wide' : ''}`} role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head"><h2>{title}</h2><button type="button" className="x" onClick={onClose} aria-label="close"><Icon n="x" size={18} /></button></div>
        {children}
      </div>
    </div>
  );
}

// Typable number box with +/- buttons.
export function NumField({ value, onChange, step = 1, min = 0, suffix, decimals = true, label }) {
  const clean = (s) => { const t = s.replace(/[^\d.]/g, ''); return decimals ? t.replace(/^(\d*\.\d*).*$/, '$1') : t.replace(/\./g, ''); };
  const bump = (d) => { const v = Math.max(min, Math.round(((Number(value) || 0) + d) * 1000) / 1000); onChange(String(v)); };
  return (
    <div className="num">
      <button type="button" onClick={() => bump(-step)} aria-label="minus">−</button>
      <label className="num-box"><input inputMode={decimals ? 'decimal' : 'numeric'} value={value} placeholder={label || '0'} onChange={(e) => onChange(clean(e.target.value))} />{suffix ? <span>{suffix}</span> : null}</label>
      <button type="button" onClick={() => bump(step)} aria-label="plus">+</button>
    </div>
  );
}

// Big on-screen keypad: no typing needed, ideal for PIN and OTP codes.
export function PinPad({ length, value, onChange, onFull }) {
  const press = (d) => { const v = (value + d).slice(0, length); onChange(v); if (v.length === length && onFull) onFull(v); };
  return (
    <div className="pinpad">
      <div className="pin-dots">{Array.from({ length }, (_, i) => <i key={i} className={i < value.length ? 'on' : ''} />)}</div>
      <div className="keys">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => <button key={d} type="button" onClick={() => press(d)}>{d}</button>)}
        <span />
        <button type="button" onClick={() => press('0')}>0</button>
        <button type="button" className="del" onClick={() => onChange(value.slice(0, -1))} aria-label="delete">⌫</button>
      </div>
    </div>
  );
}

export const money = (n) => `₹${Math.round(Number(n) || 0).toLocaleString('en-IN')}`;
