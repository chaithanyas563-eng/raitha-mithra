import { useEffect, useRef, useState } from 'react';
import { CATS, CROPS, CROP_BY_KEY, UNITS, catOf, cleanText, cropName, findCrop, findUnit, parseNumber, parseYesNo, unitName } from './data.js';
import { Icon, Mic, NumField, Pic, Sheet, Spark, TREND_COLOR, money, useApp } from './ui.jsx';
import { ProductCard, SmallMic, TrustLine, Verified, VoicePanel, catName, resizeImage, useAsk } from './shared.jsx';

// Market price converted to the unit the farmer is selling in.
// A crop the farmer typed that is not in the picture list.
const makeCustom = (name, cat, shelf) => ({ key: 'custom', em: '🌱', hex: '1f331', cat, shelf: Number(shelf) > 0 ? Number(shelf) : 7, unit: 'kg', price: 0, n: Array(9).fill(name), x: [] });
const getCrop = (d, cat) => (d.crop === 'custom' ? makeCustom(d.customName, d.customCat || cat, d.shelf) : d.crop ? CROP_BY_KEY[d.crop] : null);
export const marketFor = (item, unit) => {
  if (!item) return null;
  if (item.unit === unit) return item.today;
  if (item.unit === 'kg' && unit === 'quintal') return item.today * 100;
  if (item.unit === 'quintal' && unit === 'kg') return Math.round(item.today / 100);
  return null;
};

function ReviewSheet({ d, crop, user, onEdit, onConfirm, busy }) {
  const { t, lang, voice } = useApp();
  const total = Number(d.qty) * Number(d.price);
  const spoken = t('reviewSpeak', { qty: d.qty, unit: unitName(d.unit, lang), crop: cropName(crop, lang), price: d.price, village: d.village, total: Math.round(total) });
  const [listening, setListening] = useState(false);
  const alive = useRef(true);
  const listenYN = async () => {
    setListening(true);
    const alts = await voice.listen();
    setListening(false);
    if (!alive.current || !alts || !alts.length) return;
    const yn = parseYesNo(alts);
    if (yn === 'yes') onConfirm(); else if (yn === 'no') onEdit();
  };
  useEffect(() => {
    alive.current = true;
    (async () => { await voice.speak(spoken); if (alive.current) listenYN(); })();
    return () => { alive.current = false; voice.stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const rows = [[t('stepCrop').replace(/^\d\.\s*/, ''), cropName(crop, lang)], [t('qty'), `${d.qty} ${unitName(d.unit, lang)}`], [t('price'), `${money(d.price)} / ${unitName(d.unit, lang)}`], [t('village'), d.village], [t('name'), user.name]];
  return (
    <Sheet onClose={onEdit} title={t('reviewTitle')}>
      <div className="review">
        <div className="review-hero">
          {d.photo ? <img className="photo-sm" src={d.photo} alt="" /> : <Pic hex={crop.hex} em={crop.em} size={64} />}
          <div><Verified /><h3>{cropName(crop, lang)}</h3></div>
        </div>
        <dl className="kv">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <div className="totalbar"><span>{t('worth')}</span><b>{money(total)}</b></div>
        <p className="ask-line">{t('reviewAsk')}</p>
        <div className="review-voice"><Mic state={listening ? 'listening' : 'idle'} size="sm" onClick={() => (listening ? voice.stop() : listenYN())} label={t('sayYesNo')} /><span>{listening ? t('listening') : t('sayYesNo')}</span></div>
        <div className="btn-row">
          <button type="button" className="btn ghost grow" onClick={onEdit}>{t('editBack')}</button>
          <button type="button" className="btn primary grow" disabled={busy} onClick={onConfirm}>{t('sellYes')}</button>
        </div>
      </div>
    </Sheet>
  );
}

export function SellView() {
  const { t, lang, user, notify, reload, api, fail, setTab, voice, board, preset, setPreset } = useApp();
  const flow = useAsk();
  const [d, setD] = useState({ customName: '', customCat: '', shelf: '7', crop: preset || null, qty: '', unit: preset ? CROP_BY_KEY[preset].unit : 'kg', price: '', village: user.village || '', photo: '' });
  const dRef = useRef(d);
  const [cat, setCat] = useState(preset ? CROP_BY_KEY[preset].cat : 'Vegetables');
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState('');
  const [review, setReview] = useState(false);
  const [err, setErr] = useState('');
  const fileRef = useRef();
  const upd = (patch) => { dRef.current = { ...dRef.current, ...patch }; setD(dRef.current); setErr(''); };
  useEffect(() => { if (preset) setPreset(null); }, [preset, setPreset]);
  const crop = getCrop(d, cat);
  const mp = crop ? marketFor(board[crop.key], d.unit) : null;
  const ratio = mp && Number(d.price) > 0 ? Number(d.price) / mp : null;
  const priceState = ratio === null ? null : ratio > 1.4 ? 'high' : ratio < 0.6 ? 'low' : 'fair';
  const complete = crop && Number(d.qty) > 0 && Number(d.price) > 0 && d.village.trim();

  const openReview = () => { if (!complete) { setErr(t('required')); return; } setReview(true); };
  const submit = async () => {
    const x = dRef.current; const c = getCrop(x, cat); setBusy(true);
    try {
      await api('/api/products', { method: 'POST', body: JSON.stringify({ cropName: c.n[0], category: c.cat, quantityValue: Number(x.qty), unit: x.unit, pricePerUnit: Number(x.price), village: x.village.trim(), photo: x.photo, harvestedAt: new Date().toISOString(), shelfLifeDays: c.shelf, location: null }) });
      setReview(false);
      upd({ crop: null, qty: '', price: '', photo: '' });
      notify(t('published'), true);
      await reload();
      setTab('listings');
    } catch (e) { setReview(false); fail(e); } finally { setBusy(false); }
  };

  const runSell = async () => {
    const id = flow.begin();
    try {
      if (!dRef.current.crop) {
        let tries = 0;
        const r = await flow.ask(id, t('qCrop'), (alts) => {
          tries += 1;
          for (const a of alts) { const c = findCrop(a); if (c) return { c, qty: parseNumber(a), unit: findUnit(a) }; }
          // second try: accept whatever was said as a new crop name
          const nm = cleanText(alts[0].replace(/[\d\u0966-\u096F\u0CE6-\u0CEF].*$/, ''));
          return tries >= 2 && nm ? { custom: nm, qty: parseNumber(alts[0]), unit: findUnit(alts[0]) } : null;
        });
        if (!r) return;
        if (r.custom) upd({ crop: 'custom', customName: r.custom, customCat: cat, unit: r.unit || 'kg', price: '', ...(r.qty > 0 ? { qty: String(r.qty) } : {}) });
        else { upd({ crop: r.c.key, unit: r.unit || r.c.unit, price: '', ...(r.qty > 0 ? { qty: String(r.qty) } : {}) }); setCat(r.c.cat); }
      }
      if (!(Number(dRef.current.qty) > 0)) {
        const r = await flow.ask(id, t('qQty'), (alts) => { for (const a of alts) { const n = parseNumber(a); if (n > 0) return { n, u: findUnit(a) }; } return null; });
        if (!r) return;
        upd({ qty: String(r.n), ...(r.u ? { unit: r.u } : {}) });
      }
      if (!(Number(dRef.current.price) > 0)) {
        const u = dRef.current.unit; const m = marketFor(board[dRef.current.crop], u);
        const q = m ? t('qPriceMkt', { mp: m, unit: unitName(u, lang) }) : t('qPrice', { unit: unitName(u, lang) });
        const r = await flow.ask(id, q, (alts) => { for (const a of alts) { const n = parseNumber(a); if (n > 0) return n; } return null; });
        if (!r) return;
        upd({ price: String(r) });
      }
      if (!dRef.current.village.trim()) {
        const r = await flow.ask(id, t('qVillage'), (alts) => cleanText(alts[0]) || null);
        if (!r) return;
        upd({ village: r });
      }
      flow.end(id);
      setReview(true);
    } finally { flow.end(id); }
  };

  const onPhoto = async (e) => { const f = e.target.files && e.target.files[0]; if (!f) return; const url = await resizeImage(f); if (url) upd({ photo: url }); e.target.value = ''; };
  const qq = q.trim().toLowerCase();
  const list = qq ? CROPS.filter((c) => [...c.n, ...c.x].some((n) => n.toLowerCase().includes(qq)) || findCrop(qq)?.key === c.key) : CROPS.filter((c) => c.cat === cat);
  const exact = CROPS.some((c) => [...c.n, ...c.x].some((n) => n.toLowerCase() === qq));
  const addCustom = () => { upd({ crop: 'custom', customName: cleanText(q), customCat: cat, unit: 'kg', price: '' }); setQ(''); };
  const u = UNITS[d.unit];
  const preview = crop ? { cropName: crop.n[0], category: crop.cat, quantityValue: Number(d.qty) || 0, unit: d.unit, pricePerUnit: Number(d.price) || 0, currentPrice: Number(d.price) || 0, village: d.village, farmerName: user.name, farmerVerified: true, photo: d.photo, harvestedAt: new Date().toISOString(), shelfLifeDays: crop.shelf, status: 'Available', flashSale: { active: false } } : null;

  return (
    <div className="sell-grid">
      <div className="col">
        <VoicePanel flow={flow} onStart={runSell} hint={`${t('qCrop')}  ·  ${t('hint')}`} />

        <section className="card-s">
          <header className="card-h"><h3>{t('stepCrop')}</h3><span className="muted">{t('typeOrSpeak')}</span></header>
          <div className="search"><Icon n="sell" size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('searchCrop')} /><SmallMic label={t('searchCrop')} onResult={(a) => { const c = findCrop(a.join(' ')); if (c) { setQ(''); upd({ crop: c.key, unit: c.unit, price: '' }); setCat(c.cat); } else setQ(cleanText(a[0])); }} /></div>
          {qq.length >= 2 && !exact ? <button type="button" className="btn gold" onClick={addCustom}><Icon n="sell" size={16} />{t('addCrop', { name: cleanText(q) })}</button> : null}
          <div className="cats">{CATS.map((c) => <button key={c.key} type="button" className={`chip ${cat === c.key ? 'active' : ''}`} onClick={() => { setCat(c.key); setQ(''); if (d.crop === 'custom') upd({ customCat: c.key }); }}><Pic hex={c.hex} em={c.em} size={22} />{catName(c, lang)}</button>)}</div>
          <div className="tiles">
            {list.map((c) => (
              <button key={c.key} type="button" className={`tile ${d.crop === c.key ? 'picked' : ''}`} onClick={() => { upd({ crop: c.key, unit: c.unit, price: '' }); setQ(''); }}>
                <span className="tile-art" style={{ background: `linear-gradient(150deg, ${catOf(c.cat).bg[0]}, ${catOf(c.cat).bg[1]})` }}><Pic hex={c.hex} em={c.em} size={52} /></span>
                <span className="tile-name">{cropName(c, lang)}</span>
                {d.crop === c.key ? <i className="tick-badge"><Icon n="check" size={12} /></i> : null}
              </button>
            ))}
          </div>
        </section>

        {crop ? (
          <>
            <section className="card-s">
              <header className="card-h"><h3>{t('stepQty')}</h3></header>
              <NumField value={d.qty} onChange={(v) => upd({ qty: v })} step={u.step} suffix={unitName(d.unit, lang)} label={t('qty')} />
              <div className="chips">{u.quick.map((q) => <button key={q} type="button" className={`chip sm ${Number(d.qty) === q ? 'active' : ''}`} onClick={() => upd({ qty: String(q) })}>{q}</button>)}</div>
              <div className="chips seg">{Object.keys(UNITS).map((k) => <button key={k} type="button" className={`chip sm ${d.unit === k ? 'active' : ''}`} onClick={() => upd({ unit: k, price: '' })}>{unitName(k, lang)}</button>)}</div>
            </section>

            <section className="card-s">
              <header className="card-h"><h3>{t('stepPrice')}</h3><span className="muted">₹ / {unitName(d.unit, lang)}</span></header>
              <NumField value={d.price} onChange={(v) => upd({ price: v })} step={d.unit === 'quintal' ? 100 : 1} suffix={`₹ / ${unitName(d.unit, lang)}`} label={t('price')} />
              {mp ? (
                <div className="mkt-panel">
                  <div><span className="eyebrow">{t('mandi')}</span><b className="mkt-price">{money(mp)}<small> / {unitName(d.unit, lang)}</small></b></div>
                  {board[crop.key] ? <Spark series={board[crop.key].series} w={110} h={38} color={TREND_COLOR[board[crop.key].trend]} /> : null}
                  <button type="button" className="btn ghost" onClick={() => upd({ price: String(mp) })}>{t('useMarket')}</button>
                </div>
              ) : null}
              {priceState ? <p className={`price-note ${priceState}`}><Icon n={priceState === 'fair' ? 'check' : 'flag'} size={16} />{priceState === 'fair' ? t('priceFair') : priceState === 'high' ? t('priceHigh') : t('priceLow')}</p> : null}
            </section>

            <section className="card-s">
              <header className="card-h"><h3>{t('stepDetails')}</h3></header>
              {d.crop === 'custom' ? (<><label className="lbl">{t('shelfDays')}</label><NumField value={d.shelf} onChange={(v) => upd({ shelf: v })} step={1} min={1} decimals={false}  /></>) : null}
              <label className="lbl">{t('village')}</label>
              <div className="field"><input value={d.village} onChange={(e) => upd({ village: e.target.value })} placeholder={t('village')} /><SmallMic label={t('village')} onResult={(a) => upd({ village: cleanText(a[0]) })} /></div>
              <label className="lbl">{t('addPhoto')}</label>
              <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={onPhoto} />
              <button type="button" className={`photo-drop ${d.photo ? 'has' : ''}`} onClick={() => fileRef.current.click()}>
                {d.photo ? <img src={d.photo} alt="" /> : <Icon n="camera" size={28} />}
                <span><b>{d.photo ? t('changePhoto') : t('addPhoto')}</b><small>{t('photoHelp')}</small></span>
              </button>
            </section>

            {err ? <p className="warn">{err}</p> : null}
            <button type="button" className="btn primary xl" onClick={openReview} disabled={busy}>{t('publish')}</button>
          </>
        ) : null}
      </div>

      <aside className="col side-col">
        <div className="sticky">
          <div className="card-s">
            <header className="card-h"><h3>{t('preview')}</h3></header>
            {preview ? <ProductCard p={preview} mode="view" /> : <div className="empty-sm"><Pic hex="1f33e" em="🌾" size={56} /><p>{t('qCrop')}</p></div>}
          </div>
          <div className="card-s">
            <header className="card-h"><h3>{t('trust')}</h3></header>
            <ul className="trust">
              <TrustLine ok><Icon n="shield" size={0} />{t('verifiedFarmer')}</TrustLine>
              <TrustLine ok={priceState === 'fair'} warn={priceState === 'high' || priceState === 'low'}>{priceState === 'fair' ? t('priceFair') : priceState ? t('priceCheck') : t('stepPrice')}</TrustLine>
              <TrustLine ok={!!d.photo}>{d.photo ? t('photoAdded') : t('noPhoto')}</TrustLine>
            </ul>
          </div>
        </div>
      </aside>
      {review && crop ? <ReviewSheet d={d} crop={crop} user={user} busy={busy} onEdit={() => setReview(false)} onConfirm={submit} /> : null}
    </div>
  );
}
