import { useEffect, useState } from 'react';
import { cropName, digitsOnly, findCrop, unitName } from './data.js';
import { Change, Icon, Pic, PinPad, Spark, TREND_COLOR, money, useApp } from './ui.jsx';
import { CROP_MAP, ProductCard, Verified } from './shared.jsx';

export function Slogan({ className = '' }) {
  const { t } = useApp();
  const [i, setI] = useState(0);
  useEffect(() => { const x = setInterval(() => setI((v) => (v + 1) % 8), 4200); return () => clearInterval(x); }, []);
  return <p key={i} className={`slogan ${className}`}>{t(`s${i + 1}`)}</p>;
}

/* ---------------------------------------------------------------- orders */
function Track({ status }) {
  const { t } = useApp();
  const steps = [['wait', t('stReserved')], ['handed', t('stHanded')], ['paid', t('stPaid')]];
  const at = steps.findIndex((s) => s[0] === status);
  return (
    <ol className="track">
      {steps.map(([k, label], i) => <li key={k} className={i <= at ? 'done' : ''}><span>{i <= at ? <Icon n="check" size={13} /> : i + 1}</span><em>{label}</em></li>)}
    </ol>
  );
}

function OrderCard({ o }) {
  const { t, lang, role, api, reload, notify, fail, voice } = useApp();
  const [code, setCode] = useState('');
  const crop = findCrop(o.cropName);
  const cancelled = o.status === 'Cancelled';
  const status = o.paymentStatus !== 'Pending' ? 'paid' : o.handoverVerified ? 'handed' : 'wait';
  const code6 = (c) => String(c).split('').join(', ');
  const verify = async (c) => {
    try { await api(`/api/orders/${o._id}/verify-handover`, { method: 'POST', body: JSON.stringify({ otp: c }) }); notify(t('handoverOk'), true); setCode(''); await reload(); }
    catch (e) { setCode(''); fail(e, t('codeWrong')); }
  };
  const speakCode = async () => {
    const alts = await voice.listen();
    if (!alts || !alts.length) return;
    for (const a of alts) { const dg = digitsOnly(a); if (dg.length >= 6) { verify(dg.slice(-6)); return; } }
    notify(t('didnt'));
  };
  const pay = async () => { try { await api(`/api/orders/${o._id}/payment`, { method: 'POST', body: JSON.stringify({ confirmed: true }) }); notify(t('paidDone'), true); await reload(); } catch (e) { fail(e); } };
  return (
    <article className="order">
      <div className="order-top">
        <Pic hex={crop ? crop.hex : '1f331'} em={crop ? crop.em : '🌱'} size={48} />
        <div className="order-main">
          <h3>{crop ? cropName(crop, lang) : o.cropName}</h3>
          <p>{Number(o.quantity)} {unitName(o.unit, lang)} · <b>{money(o.totalAmount)}</b></p>
          <p className="muted">{role === 'farmer' ? `${t('ordersFor')}: ${o.customerName} · ${o.customerPhone}` : `${t('by')} ${o.farmerName}`}</p>
        </div>
      </div>
      {cancelled ? <p className="cancelled">{t('stCancelled')}</p> : <Track status={status} />}
      {!cancelled && role === 'customer' && o.customerOtp ? (
        <div className="otp-inline"><span>{t('yourCode')}</span><div className="otp small">{String(o.customerOtp).split('').map((d, i) => <span key={i}>{d}</span>)}</div>
          <button type="button" className="mini-mic" onClick={() => voice.speak(`${t('yourCode')}: ${code6(o.customerOtp)}`, true)} aria-label="speak"><Icon n="speaker" size={18} /></button></div>
      ) : null}
      {!cancelled && role === 'farmer' && !o.handoverVerified ? (
        <div className="verify">
          <p className="muted">{t('qCode')}</p>
          <PinPad length={6} value={code} onChange={setCode} onFull={verify} />
          <button type="button" className="btn ghost" onClick={speakCode}><Icon n="mic" size={16} />{t('speakCode')}</button>
        </div>
      ) : null}
      {!cancelled && role === 'farmer' && o.handoverVerified && o.paymentStatus === 'Pending' ? <button type="button" className="btn primary xl" onClick={pay}>{t('moneyReceived')}</button> : null}
    </article>
  );
}

export function OrdersView() {
  const { t, orders } = useApp();
  if (!orders.length) return <div className="empty"><Pic hex="1f4e6" em="📦" size={72} /><p>{t('noOrders')}</p></div>;
  return <div className="orders">{orders.map((o) => <OrderCard key={o._id} o={o} />)}</div>;
}

/* -------------------------------------------------------- farmer listings */
export function ListingsView() {
  const { t, products, user, api, reload, notify, fail, setTab } = useApp();
  const mine = products.filter((p) => p.farmerId === user.id).sort((a, b) => (a.status === 'Available' ? 0 : 1) - (b.status === 'Available' ? 0 : 1));
  const sold = async (p) => { try { await api(`/api/products/${p._id}`, { method: 'PATCH', body: JSON.stringify({ status: 'Sold Out' }) }); await reload(); } catch (e) { fail(e); } };
  const quick = async (p) => {
    try { await api(`/api/products/${p._id}/flash-sale`, { method: 'POST', body: JSON.stringify({ discountPercent: 10, minimumPrice: Math.round(p.pricePerUnit * 0.7), durationHours: 6, approved: true }) }); notify(t('quickDone'), true); await reload(); } catch (e) { fail(e); }
  };
  if (!mine.length) return <div className="empty"><Pic hex="1f331" em="🌱" size={72} /><p>{t('noProduce')}</p><button type="button" className="btn primary" onClick={() => setTab('sell')}>{t('tabSell')}</button></div>;
  return <div className="grid">{mine.map((p) => <ProductCard key={p._id} p={p} mode="farmer" onSold={sold} onQuick={quick} />)}</div>;
}

/* ------------------------------------------------------------- farmer home */
export function HomeView() {
  const { t, lang, user, products, orders, prices, setTab, setPreset } = useApp();
  const mine = products.filter((p) => p.farmerId === user.id);
  const earn = orders.filter((o) => o.paymentStatus !== 'Pending').reduce((s, o) => s + Number(o.totalAmount), 0);
  const kpis = [
    ['kEarn', money(earn), 'sell'], ['kLive', mine.filter((p) => p.status === 'Available').length, 'list'],
    ['kPending', orders.filter((o) => !o.handoverVerified && o.status !== 'Cancelled').length, 'orders'], ['kDone', orders.filter((o) => o.paymentStatus !== 'Pending').length, 'check'],
  ];
  const movers = [...prices].sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct)).slice(0, 4);
  return (
    <div className="stack">
      <section className="hero-card">
        <div>
          <Verified />
          <h2>{t('welcome', { name: user.name })}</h2>
          <Slogan />
        </div>
        <button type="button" className="btn gold xl" onClick={() => setTab('sell')}><Icon n="mic" size={20} />{t('publish')}</button>
      </section>
      <div className="kpis">{kpis.map(([k, v, ic]) => <div key={k} className="kpi"><span className="kpi-ic"><Icon n={ic} size={18} /></span><small>{t(k)}</small><b>{v}</b></div>)}</div>
      <section className="card-s">
        <header className="card-h"><h3>{t('marketToday')}</h3><button type="button" className="link" onClick={() => setTab('rates')}>{t('viewAll')}</button></header>
        <div className="movers">
          {movers.map((b) => { const c = CROP_MAP[b.key]; return (
            <button key={b.key} type="button" className="mover" onClick={() => { setPreset(b.key); setTab('sell'); }}>
              <Pic hex={c.hex} em={c.em} size={34} /><div><b>{cropName(c, lang)}</b><span className="muted">{money(b.today)} / {unitName(b.unit, lang)}</span><Change pct={b.changePct} /></div>
              <Spark series={b.series} w={70} h={28} color={TREND_COLOR[b.trend]} />
            </button>); })}
        </div>
      </section>
      {orders.length ? <section><header className="card-h"><h3>{t('tabOrders')}</h3><button type="button" className="link" onClick={() => setTab('orders')}>{t('viewAll')}</button></header><div className="orders">{orders.slice(0, 2).map((o) => <OrderCard key={o._id} o={o} />)}</div></section> : null}
    </div>
  );
}
