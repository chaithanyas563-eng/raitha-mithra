import { useEffect, useRef, useState } from 'react';
import { CATS, UNITS, catOf, cropName, freshness, productCrop, unitName } from './data.js';
import { Change, Icon, Mic, Pic, Spark, TREND_COLOR, money, useApp } from './ui.jsx';

export const CAT_IDX = ['en', 'kn', 'hi', 'te', 'ta', 'ml', 'mr', 'bn', 'gu'];
export const catName = (c, lang) => c.n[CAT_IDX.indexOf(lang)] || c.n[0];

// Shrinks a camera photo so it is small enough to upload (about 40-90 KB).
export function resizeImage(file, max = 640) {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = () => resolve('');
    img.src = url;
  });
}

/* ---- ask a spoken question, listen, parse; retries once ---- */
export function useAsk() {
  const { voice, t } = useApp();
  const run = useRef(0);
  const [prompt, setPrompt] = useState('');
  const [note, setNote] = useState('');
  const [running, setRunning] = useState(false);
  const ask = async (id, text, parse) => {
    for (let i = 0; i < 2; i += 1) {
      if (run.current !== id) return undefined;
      setPrompt(text); setNote('');
      await voice.speak(text);
      if (run.current !== id) return undefined;
      const alts = await voice.listen();
      if (run.current !== id || alts === null) return undefined;
      const r = alts.length ? parse(alts) : null;
      if (r !== null && r !== undefined) return r;
      setNote(t('didnt'));
      await voice.speak(t('didnt'));
    }
    return undefined;
  };
  const begin = () => { run.current += 1; setRunning(true); setNote(''); return run.current; };
  const end = (id) => { if (run.current === id) setRunning(false); };
  const cancel = () => { run.current += 1; voice.stop(); setRunning(false); setNote(''); };
  return { ask, begin, end, cancel, prompt, note, running };
}

export function VoicePanel({ flow, onStart, hint, title }) {
  const { t, voice } = useApp();
  const state = flow.running ? (voice.state === 'idle' ? 'speaking' : voice.state) : 'idle';
  const label = state === 'listening' ? t('listening') : state === 'speaking' ? t('speaking') : t('tapMic');
  return (
    <section className={`voicebar ${state}`}>
      <Mic state={state} size="lg" onClick={() => (flow.running ? flow.cancel() : onStart())} label={label} />
      <div className="voicebar-text">
        <div className="voicebar-top"><span className="eyebrow">{title || t('voiceAll')}</span><span className={`dot-status ${state}`}>{label}</span></div>
        <p className="prompt">{flow.prompt || hint}</p>
        {voice.heard ? <p className="heard">“{voice.heard}”</p> : null}
        {flow.note ? <p className="warn">{flow.note}</p> : null}
      </div>
    </section>
  );
}

export function SmallMic({ onResult, label }) {
  const { voice } = useApp();
  const [on, setOn] = useState(false);
  const go = async () => {
    if (on) { voice.stop(); setOn(false); return; }
    setOn(true);
    const alts = await voice.listen();
    setOn(false);
    if (alts && alts.length) onResult(alts);
  };
  return <button type="button" className={`mini-mic ${on ? 'on' : ''}`} onClick={go} aria-label={label}><Icon n="mic" size={20} /></button>;
}

// Live ticking countdown (days : hours : minutes : seconds) until the crop is no longer fresh.
export function Countdown({ p, level }) {
  const { t } = useApp();
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);
  const end = new Date(p.harvestedAt || p.createdAt).getTime() + (Number(p.shelfLifeDays) || 7) * 86400000;
  const ms = Math.max(0, end - now);
  if (ms <= 0) return <span className="cd off">{t('expired')}</span>;
  const d = Math.floor(ms / 86400000); const hh = Math.floor((ms % 86400000) / 3600000); const mm = Math.floor((ms % 3600000) / 60000); const ss = Math.floor((ms % 60000) / 1000);
  const parts = [...(d > 0 ? [[d, 'dd']] : []), [hh, 'hh'], [mm, 'mm'], [ss, 'ss']];
  return <span className={`cd ${level}`}>{parts.map(([v, k]) => <span key={k}><b>{String(v).padStart(2, '0')}</b><u>{t(k)}</u></span>)}</span>;
}

export const freshText = (t, f) => {
  if (f.level === 'expired') return t('expired');
  if (f.left >= 1) return t('daysLeft', { n: Math.floor(f.left) });
  return t('hoursLeft', { n: Math.max(1, Math.round(f.left * 24)) });
};

export function Verified({ small }) {
  const { t } = useApp();
  return <span className={`badge verified ${small ? 'sm' : ''}`}><Icon n="shield" size={small ? 12 : 14} />{t('verifiedFarmer')}</span>;
}

export function TrustLine({ ok, children, warn }) {
  return <li className={ok ? 'ok' : warn ? 'warn' : ''}><span><Icon n={ok ? 'check' : warn ? 'flag' : 'x'} size={14} /></span>{children}</li>;
}

/* ---- product card ---- */
export function ProductCard({ p, mode, onBuy, onSold, onQuick, onReport }) {
  const { t, lang, now, board } = useApp();
  const crop = productCrop(p);
  const f = freshness(p, now);
  const cat = catOf(crop ? crop.cat : p.category);
  const sale = p.flashSale && p.flashSale.active;
  const shown = Number(p.currentPrice ?? p.pricePerUnit);
  const sold = p.status !== 'Available';
  const expiredCard = p.status === 'Expired';
  const total = Number(p.quantityTotal) || 0; const soldQty = total ? Math.max(0, total - Number(p.quantityValue)) : 0;
  const name = crop ? cropName(crop, lang) : p.cropName;
  const live = crop && board[crop.key] && board[crop.key].unit === p.unit ? board[crop.key].today : null;
  const diff = live ? Math.round((shown / live - 1) * 100) : 0;
  return (
    <article className={`pcard ${sold ? 'is-sold' : ''}`}>
      <div className="pcard-media" style={{ background: `linear-gradient(150deg, ${cat.bg[0]}, ${cat.bg[1]})` }}>
        {p.photo ? <img className="photo" src={p.photo} alt={name} /> : <Pic hex={crop ? crop.hex : '1f331'} em={crop ? crop.em : '🌱'} size={92} className="art" />}
        <div className="badges">{p.farmerVerified ? <Verified small /> : <span />}{sale ? <span className="badge sale"><Icon n="bolt" size={12} />{p.flashSale.auto ? `${t('autoSale')} ` : ''}-{Math.round(p.flashSale.discountPercent)}%</span> : null}</div>
        {sold ? <div className="sold-veil"><span>{expiredCard ? t('expired') : t('soldOut')}</span></div> : null}
      </div>
      <div className="pcard-body">
        <div className="pcard-title"><h3>{name}</h3><span className="qty">{Number(p.quantityValue)} {unitName(p.unit, lang)}</span></div>
        <p className="by"><Icon n="pin" size={13} />{p.village || '—'} · {p.farmerName}</p>
        <div className="pricerow">
          <b>{money(shown)}</b><small>/ {unitName(p.unit, lang)}</small>
          {sale ? <s>{money(p.pricePerUnit)}</s> : null}
          {Math.abs(diff) >= 3 ? <span className={`chip-mini ${diff < 0 ? 'good' : 'amber'}`}>{t(diff < 0 ? 'belowMkt' : 'aboveMkt', { n: Math.abs(diff) })}</span> : null}
          {p.priceFlag ? <span className="chip-mini amber">{t('priceCheck')}</span> : null}
        </div>
        {p.status === 'Available' || expiredCard ? (
          <div className={`fresh ${f.level}`}>
            <div className="fresh-top"><em>{t('freshFor')}</em><Countdown p={p} level={f.level} /></div>
            <div className="fresh-bar"><i style={{ width: `${f.pct * 100}%` }} /></div>
          </div>
        ) : null}
        {mode === 'farmer' && total > 0 ? <p className="soldof">{t('soldOf', { a: soldQty, b: total, unit: unitName(p.unit, lang) })}</p> : null}
        {!sold && mode === 'customer' ? (
          <div className="card-actions"><button type="button" className="btn primary grow" onClick={() => onBuy(p)}>{t('buy')}</button>
            <button type="button" className="btn icon" title={t('report')} aria-label={t('report')} onClick={() => onReport(p)}><Icon n="flag" size={16} /></button></div>
        ) : null}
        {!sold && mode === 'farmer' ? (
          <div className="card-actions">
            <button type="button" className="btn ghost grow" onClick={() => onSold(p)}><Icon n="check" size={16} />{t('markSold')}</button>
            {f.level !== 'fresh' && !sale ? <button type="button" className="btn amber grow" onClick={() => onQuick(p)}><Icon n="bolt" size={16} />{t('quickSale')}</button> : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}

/* ---- scrolling price ticker ---- */
export function Ticker() {
  const { lang, prices } = useApp();
  const items = prices.slice(0, 16);
  if (!items.length) return null;
  const row = items.map((b) => {
    const crop = CROP_MAP[b.key];
    return (
      <span key={b.key} className="tick">
        <Pic hex={crop.hex} em={crop.em} size={20} /><b>{cropName(crop, lang)}</b>{money(b.today)}<em className={b.changePct > 0 ? 'up' : b.changePct < 0 ? 'down' : ''}>{b.changePct > 0 ? '▲' : b.changePct < 0 ? '▼' : '•'} {Math.abs(b.changePct)}%</em>
      </span>
    );
  });
  return <div className="ticker"><div className="ticker-track">{row}{row}</div></div>;
}
import { CROPS } from './data.js';
const CROP_MAP = Object.fromEntries(CROPS.map((c) => [c.key, c]));
export { CROP_MAP, CATS, UNITS, Change, Spark, TREND_COLOR };
