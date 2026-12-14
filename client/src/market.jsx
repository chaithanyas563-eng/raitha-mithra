import { useRef, useState } from 'react';
import { CATS, cleanText, cropName, digitsOnly, findCrop, parseNumber, parseYesNo, productCrop, unitName } from './data.js';
import { Change, Icon, Mic, NumField, Pic, Sheet, Spark, TREND_COLOR, money, useApp } from './ui.jsx';
import { CROP_MAP, ProductCard, SmallMic, Verified, VoicePanel, catName, useAsk } from './shared.jsx';

/* ---------------------------------------------------------------- market */
export function MarketView({ onBuy }) {
  const { t, lang, products, role, api, notify, fail } = useApp();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [sort, setSort] = useState('fresh');
  const list = products.filter((p) => {
    const c = productCrop(p);
    if (cat !== 'all' && (c ? c.cat : p.category) !== cat) return false;
    if (!q.trim()) return true;
    const qc = findCrop(q);
    if (qc && c) return qc.key === c.key;
    return `${p.cropName} ${p.village} ${p.farmerName}`.toLowerCase().includes(q.trim().toLowerCase());
  }).sort((a, b) => {
    const s = (a.status === 'Available' ? 0 : 1) - (b.status === 'Available' ? 0 : 1);
    if (s) return s;
    if (sort === 'low') return Number(a.currentPrice) - Number(b.currentPrice);
    return new Date(b.harvestedAt) - new Date(a.harvestedAt);
  });
  const report = async (p) => { try { await api(`/api/products/${p._id}/report`, { method: 'POST', body: '{}' }); notify(t('reported')); } catch (e) { fail(e); } };
  return (
    <div className="stack">
      <div className="toolbar">
        <div className="search"><Icon n="market" size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search')} /><SmallMic label={t('search')} onResult={(a) => { const c = findCrop(a.join(' ')); setQ(c ? cropName(c, lang) : cleanText(a[0])); }} /></div>
        <div className="seg">
          <button type="button" className={sort === 'fresh' ? 'on' : ''} onClick={() => setSort('fresh')}>{t('harvested')}</button>
          <button type="button" className={sort === 'low' ? 'on' : ''} onClick={() => setSort('low')}>₹ ↑</button>
        </div>
      </div>
      <div className="cats">
        <button type="button" className={`chip ${cat === 'all' ? 'active' : ''}`} onClick={() => setCat('all')}>{t('all')}</button>
        {CATS.map((c) => <button key={c.key} type="button" className={`chip ${cat === c.key ? 'active' : ''}`} onClick={() => setCat(c.key)}><Pic hex={c.hex} em={c.em} size={22} />{catName(c, lang)}</button>)}
      </div>
      {list.length ? <div className="grid">{list.map((p) => <ProductCard key={p._id} p={p} mode={role === 'customer' ? 'customer' : 'view'} onBuy={onBuy} onReport={report} />)}</div>
        : <div className="empty"><Pic hex="1f50d" em="🔍" size={72} /><p>{t('noProduce')}</p></div>}
    </div>
  );
}

/* ------------------------------------------------------------- buy sheet */
export function OrderSheet({ p, onClose }) {
  const { t, lang, user, api, reload, fail, voice, notify } = useApp();
  const flow = useAsk();
  const crop = productCrop(p);
  const price = Number(p.currentPrice ?? p.pricePerUnit);
  const max = Number(p.quantityValue);
  const [qty, setQty] = useState('1');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const ref = useRef('1');
  const set = (v) => { ref.current = v; setQty(v); };
  const cname = crop ? cropName(crop, lang) : p.cropName;
  const n = Number(qty);
  const ok = n > 0 && n <= max;
  const code = (o) => String(o).split('').join(', ');

  const submit = async () => {
    setBusy(true);
    try {
      const r = await api('/api/orders', { method: 'POST', body: JSON.stringify({ productId: p._id, quantity: Number(ref.current) }) });
      setDone({ otp: r.customerOtp, total: r.order.totalAmount });
      reload();
      voice.speak(`${t('orderPlaced')} ${t('yourCode')}: ${code(r.customerOtp)}`);
    } catch (e) { setConfirm(false); fail(e); } finally { setBusy(false); }
  };
  const runOrder = async () => {
    const id = flow.begin();
    try {
      const r = await flow.ask(id, t('qOrderQty'), (alts) => { for (const a of alts) { const x = parseNumber(a); if (x > 0) return x; } return null; });
      if (!r) return;
      set(String(Math.min(r, max)));
      const total = Math.round(Number(ref.current) * price);
      const yn = await flow.ask(id, t('qOrderConfirm', { qty: ref.current, unit: unitName(p.unit, lang), crop: cname, total }), (a) => parseYesNo(a));
      if (yn === 'yes') await submit(); else if (yn === 'no') setConfirm(false);
    } finally { flow.end(id); }
  };

  if (done) {
    return (
      <Sheet onClose={onClose} title={t('orderPlaced')}>
        <div className="otp-card">
          <span className="okmark"><Icon n="check" size={30} /></span>
          <p className="muted">{t('yourCode')}</p>
          <div className="otp">{String(done.otp).split('').map((d, i) => <span key={i}>{d}</span>)}</div>
          <p className="muted">{t('codeHelp')}</p>
          <div className="totalbar"><span>{t('total')}</span><b>{money(done.total)}</b></div>
          <button type="button" className="btn ghost" onClick={() => voice.speak(`${t('yourCode')}: ${code(done.otp)}`, true)}><Icon n="speaker" size={16} />{t('yourCode')}</button>
          <button type="button" className="btn primary xl" onClick={onClose}>OK</button>
        </div>
      </Sheet>
    );
  }
  return (
    <Sheet onClose={() => { flow.cancel(); onClose(); }} title={confirm ? t('reviewTitle') : cname}>
      <div className="buy-head">
        {p.photo ? <img className="photo-sm" src={p.photo} alt="" /> : <Pic hex={crop ? crop.hex : '1f331'} em={crop ? crop.em : '🌱'} size={60} />}
        <div><h3>{cname}</h3><p className="muted">{p.village} · {p.farmerName}</p>{p.farmerVerified ? <Verified small /> : null}</div>
        <div className="pricetag"><b>{money(price)}</b><small>/ {unitName(p.unit, lang)}</small></div>
      </div>
      {!confirm ? (
        <>
          <VoicePanel flow={flow} onStart={runOrder} hint={t('qOrderQty')} title={t('buy')} />
          <label className="lbl">{t('qty')} ({unitName(p.unit, lang)}) · max {max}</label>
          <NumField value={qty} onChange={(v) => set(v)} step={1} min={1} suffix={unitName(p.unit, lang)} />
          <div className="totalbar"><span>{t('total')}</span><b>{money(n * price)}</b></div>
          <button type="button" className="btn primary xl" disabled={!ok} onClick={() => setConfirm(true)}>{t('buy')}</button>
        </>
      ) : (
        <>
          <dl className="kv">
            <div><dt>{t('qty')}</dt><dd>{qty} {unitName(p.unit, lang)}</dd></div>
            <div><dt>{t('price')}</dt><dd>{money(price)} / {unitName(p.unit, lang)}</dd></div>
            <div><dt>{t('by')}</dt><dd>{p.farmerName}</dd></div>
            <div><dt>{t('village')}</dt><dd>{p.village}</dd></div>
          </dl>
          <div className="totalbar"><span>{t('total')}</span><b>{money(n * price)}</b></div>
          <p className="ask-line">{t('orderAsk')}</p>
          <div className="btn-row">
            <button type="button" className="btn ghost grow" onClick={() => setConfirm(false)}>{t('editBack')}</button>
            <button type="button" className="btn primary grow" disabled={busy} onClick={submit}>{t('orderYes')}</button>
          </div>
        </>
      )}
    </Sheet>
  );
}

/* ----------------------------------------------------------------- rates */
const trendKey = { up: 'up', down: 'down', flat: 'flat' };
export function RatesView() {
  const { t, lang, prices, role, setPreset, setTab } = useApp();
  const [cat, setCat] = useState('all');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(null);
  const rows = prices.filter((b) => {
    const c = CROP_MAP[b.key];
    if (cat !== 'all' && c.cat !== cat) return false;
    if (!q.trim()) return true;
    const qc = findCrop(q);
    return qc ? qc.key === c.key : cropName(c, lang).toLowerCase().includes(q.trim().toLowerCase());
  });
  const best = [...prices].sort((a, b) => b.changePct - a.changePct);
  const selB = sel ? prices.find((b) => b.key === sel) : null;
  const selC = sel ? CROP_MAP[sel] : null;
  return (
    <div className="stack">
      <div className="page-head"><div><h2>{t('ratesTitle')}</h2><p className="muted">{t('ratesNote')}</p></div></div>
      <div className="movers">
        {[...best.slice(0, 2), ...best.slice(-2)].map((b) => {
          const c = CROP_MAP[b.key];
          return (<button key={b.key} type="button" className="mover" onClick={() => setSel(b.key)}><Pic hex={c.hex} em={c.em} size={34} /><div><b>{cropName(c, lang)}</b><Change pct={b.changePct} /></div><Spark series={b.series} w={70} h={28} color={TREND_COLOR[b.trend]} /></button>);
        })}
      </div>
      <div className="toolbar">
        <div className="search"><Icon n="rates" size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search')} /><SmallMic label={t('search')} onResult={(a) => { const c = findCrop(a.join(' ')); setQ(c ? cropName(c, lang) : cleanText(a[0])); }} /></div>
      </div>
      <div className="cats">
        <button type="button" className={`chip ${cat === 'all' ? 'active' : ''}`} onClick={() => setCat('all')}>{t('all')}</button>
        {CATS.map((c) => <button key={c.key} type="button" className={`chip ${cat === c.key ? 'active' : ''}`} onClick={() => setCat(c.key)}><Pic hex={c.hex} em={c.em} size={22} />{catName(c, lang)}</button>)}
      </div>
      <div className="rates">
        {rows.map((b) => {
          const c = CROP_MAP[b.key];
          return (
            <button key={b.key} type="button" className="rate" onClick={() => setSel(b.key)}>
              <Pic hex={c.hex} em={c.em} size={40} />
              <div className="rate-name"><b>{cropName(c, lang)}</b><small>{t(trendKey[b.trend])}</small></div>
              <Spark series={b.series} w={84} h={30} color={TREND_COLOR[b.trend]} />
              <div className="rate-price"><b>{money(b.today)}</b><small>/ {unitName(b.unit, lang)}</small><Change pct={b.changePct} /></div>
            </button>
          );
        })}
      </div>
      {selB ? (
        <Sheet onClose={() => setSel(null)} title={cropName(selC, lang)} wide>
          <div className="detail-top"><Pic hex={selC.hex} em={selC.em} size={72} /><div><b className="mkt-price big">{money(selB.today)}<small> / {unitName(selB.unit, lang)}</small></b><Change pct={selB.changePct} /></div></div>
          <Spark series={selB.series} w={520} h={140} color={TREND_COLOR[selB.trend]} />
          <div className="minmax"><div><span>{t('low14')}</span><b>{money(selB.min)}</b></div><div><span>{t('today')}</span><b>{money(selB.today)}</b></div><div><span>{t('high14')}</span><b>{money(selB.max)}</b></div></div>
          <p className={`advice ${selB.trend}`}><Icon n={selB.trend === 'up' ? 'up' : selB.trend === 'down' ? 'down' : 'flat'} size={16} />{t(selB.trend === 'up' ? 'adviceUp' : selB.trend === 'down' ? 'adviceDown' : 'adviceFlat')}</p>
          {role === 'farmer' ? <button type="button" className="btn primary xl" onClick={() => { setPreset(sel); setSel(null); setTab('sell'); }}>{t('publish')}</button> : null}
        </Sheet>
      ) : null}
    </div>
  );
}
