import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { API, langOf } from './data.js';
import { A } from './strings_a.js';
import { B } from './strings_b.js';
import { C } from './strings_c.js';
import { useVoice } from './voice.js';
import { Ctx, Icon, Sheet } from './ui.jsx';
import { Ticker, Verified } from './shared.jsx';
import Auth, { LangGrid } from './auth.jsx';
import { HomeView, ListingsView, OrdersView, Slogan } from './orders.jsx';
import { MarketView, OrderSheet, RatesView } from './market.jsx';
import { SellView } from './sell.jsx';

const DICT = {};
for (const k of new Set([...Object.keys(A), ...Object.keys(B), ...Object.keys(C)])) DICT[k] = { ...(A[k] || {}), ...(B[k] || {}), ...(C[k] || {}) };

function useLS(key, init) {
  const [v, setV] = useState(() => { try { const s = localStorage.getItem(key); return s === null ? init : JSON.parse(s); } catch { return init; } });
  const set = useCallback((x) => { setV(x); try { if (x === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(x)); } catch { /* ignore */ } }, [key]);
  return [v, set];
}

const FAIL = { duplicate: 'errDup', own: 'errOwn', gone: 'errGone', locked: 'errLocked', login: 'errLogged', qty: 'errGeneric' };

export default function App() {
  const [lang, setLang] = useLS('rm_lang', null);
  const [guide, setGuide] = useLS('rm_guide', true);
  const [token, setToken] = useLS('rm_token', null);
  const [user, setUser] = useLS('rm_user', null);
  const [tab, setTab] = useState('');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [prices, setPrices] = useState([]);
  const [stats, setStats] = useState({ farmers: 0, listings: 0, completed: 0 });
  const [now, setNow] = useState(Date.now());
  const [toast, setToast] = useState('');
  const [langOpen, setLangOpen] = useState(false);
  const [buying, setBuying] = useState(null);
  const [offline, setOffline] = useState(false);
  const [preset, setPreset] = useState(null);
  const toastT = useRef();
  const tokenRef = useRef(token);
  tokenRef.current = token;

  const code = lang || 'en';
  const voice = useVoice(langOf(code).speech, guide);
  const t = useCallback((k, v) => {
    let s = (DICT[code] && DICT[code][k]) ?? DICT.en[k] ?? k;
    if (v) for (const x of Object.keys(v)) s = s.split(`{${x}}`).join(String(v[x]));
    return s;
  }, [code]);

  const logout = useCallback(() => { setToken(null); setUser(null); setTab(''); setOrders([]); }, [setToken, setUser]);
  const api = useCallback(async (path, options = {}) => {
    let res;
    try { res = await fetch(`${API}${path}`, { ...options, headers: { 'Content-Type': 'application/json', ...(tokenRef.current ? { Authorization: `Bearer ${tokenRef.current}` } : {}), ...(options.headers || {}) } }); }
    catch { const e = new Error('network'); e.network = true; throw e; }
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const e = new Error(body.error || 'error'); e.code = body.code; e.status = res.status;
      if (e.code === 'login' && tokenRef.current && !path.startsWith('/api/auth/')) logout();
      throw e;
    }
    return body;
  }, [logout]);

  const reload = useCallback(async () => {
    try {
      const [p, pr, st] = await Promise.all([api('/api/products'), api('/api/prices'), api('/api/stats')]);
      setProducts(p); setPrices(pr.prices); setStats(st); setOffline(false);
      if (tokenRef.current) setOrders(await api('/api/my/orders').catch(() => []));
    } catch { setOffline(true); }
  }, [api]);
  useEffect(() => { reload(); const i = setInterval(reload, 20000); const c = setInterval(() => setNow(Date.now()), 30000); return () => { clearInterval(i); clearInterval(c); }; }, [reload]);
  useEffect(() => { reload(); }, [token, reload]);

  const notify = useCallback((msg, speak) => { setToast(msg); clearTimeout(toastT.current); toastT.current = setTimeout(() => setToast(''), 4500); if (speak) voice.speak(msg); }, [voice]);
  const fail = useCallback((e, wrong) => {
    if (e && e.network) return notify(t('serverDown'));
    if (e && e.code === 'otp') return notify(wrong || t('codeWrong'));
    return notify(t(FAIL[e && e.code] || 'errGeneric'));
  }, [notify, t]);
  const onAuth = useCallback((r) => { setToken(r.token); tokenRef.current = r.token; setUser(r.user); setTab(r.user.role === 'farmer' ? 'home' : 'market'); }, [setToken, setUser]);

  const board = useMemo(() => Object.fromEntries(prices.map((b) => [b.key, b])), [prices]);
  const role = user ? user.role : null;
  const ctx = useMemo(() => ({ lang: code, langChosen: !!lang, setLang, t, voice, user, role, products, orders, prices, board, stats, now, notify, fail, reload, api, setTab, preset, setPreset, onAuth }),
    [code, lang, setLang, t, voice, user, role, products, orders, prices, board, stats, now, notify, fail, reload, api, preset, onAuth]);

  useEffect(() => { document.documentElement.lang = code; document.title = `${t('appName')} · ${t('tagline')}`; }, [code, t]);

  if (!user) return <Ctx.Provider value={ctx}><Auth />{toast ? <div className="toast">{toast}</div> : null}</Ctx.Provider>;

  const NAV = role === 'farmer'
    ? [['home', 'home', 'tabHome'], ['sell', 'sell', 'tabSell'], ['listings', 'list', 'tabHarvest'], ['orders', 'orders', 'tabOrders'], ['rates', 'rates', 'tabRates']]
    : [['market', 'market', 'tabMarket'], ['rates', 'rates', 'tabRates'], ['orders', 'orders', 'tabOrders']];
  const active = NAV.some((n) => n[0] === tab) ? tab : NAV[0][0];
  const go = (k) => { voice.stop(); setTab(k); window.scrollTo({ top: 0 }); };
  const title = t(NAV.find((n) => n[0] === active)[2]);

  return (
    <Ctx.Provider value={ctx}>
      <div className="shell">
        <aside className="side">
          <div className="side-brand"><span className="logo-mark"><Icon n="leaf" size={22} /></span><div><b>{t('appName')}</b><small>{t('tagline')}</small></div></div>
          <nav className="side-nav">
            {NAV.map(([k, ic, lb]) => <button key={k} type="button" className={active === k ? 'on' : ''} onClick={() => go(k)}><Icon n={ic} size={20} /><span>{t(lb)}</span></button>)}
          </nav>
          <div className="side-user">
            <span className="avatar">{user.name.slice(0, 1).toUpperCase()}</span>
            <div><b>{user.name}</b>{role === 'farmer' ? <Verified small /> : <small>{t('iCustomer')}</small>}</div>
            <button type="button" className="icon-btn" onClick={logout} title={t('logout')} aria-label={t('logout')}><Icon n="logout" size={18} /></button>
          </div>
        </aside>

        <div className="content">
          <header className="topbar">
            <h1>{title}</h1>
            <div className="top-actions">
              <button type="button" className={`icon-btn ${guide ? 'on' : ''}`} onClick={() => { if (guide) voice.stop(); setGuide(!guide); }} title={guide ? t('voiceOn') : t('voiceOff')} aria-label={guide ? t('voiceOn') : t('voiceOff')}><Icon n={guide ? 'speaker' : 'mute'} size={18} /></button>
              <button type="button" className="chip" onClick={() => setLangOpen(true)}><Icon n="globe" size={16} />{langOf(code).native}</button>
              <button type="button" className="icon-btn only-mobile" onClick={logout} aria-label={t('logout')}><Icon n="logout" size={18} /></button>
            </div>
          </header>
          <Ticker />
          <main className="main">
            {offline ? <div className="banner bad">{t('serverDown')}</div> : null}
            {!voice.supported ? <div className="banner">{t('needChrome')}</div> : null}
            {voice.error === 'blocked' ? <div className="banner bad">{t('micBlocked')}</div> : null}
            {active !== 'home' ? <div className="punch"><Icon n="leaf" size={16} /><Slogan className="inline" /></div> : null}
            {active === 'home' ? <HomeView /> : null}
            {active === 'sell' ? <SellView /> : null}
            {active === 'listings' ? <ListingsView /> : null}
            {active === 'orders' ? <OrdersView /> : null}
            {active === 'market' ? <MarketView onBuy={setBuying} /> : null}
            {active === 'rates' ? <RatesView /> : null}
          </main>
        </div>

        <nav className="tabbar">
          {NAV.map(([k, ic, lb]) => <button key={k} type="button" className={active === k ? 'on' : ''} onClick={() => go(k)}><Icon n={ic} size={22} /><span>{t(lb)}</span></button>)}
        </nav>
        {toast ? <div className="toast" role="status">{toast}</div> : null}
        {buying ? <OrderSheet p={buying} onClose={() => setBuying(null)} /> : null}
        {langOpen ? <Sheet onClose={() => setLangOpen(false)} title={t('chooseLang')}><LangGrid onPick={(c) => { setLang(c); setLangOpen(false); }} /></Sheet> : null}
      </div>
    </Ctx.Provider>
  );
}
