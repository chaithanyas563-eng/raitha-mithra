import { useState } from 'react';
import { LANGS, cleanText, cropName, digitsOnly, langOf } from './data.js';
import { Icon, Pic, PinPad, Spark, TREND_COLOR, money, useApp } from './ui.jsx';
import { CROP_MAP, SmallMic } from './shared.jsx';
import { Slogan } from './orders.jsx';

const ERR = { phone: 'errPhone', pin: 'errPin', exists: 'errExists', login: 'errLogin', code: 'errCode', expired: 'errCode', locked: 'errLocked', name: 'required', village: 'required' };

export function LangGrid({ onPick }) {
  return (
    <div className="lang-grid">
      {LANGS.map((l) => <button key={l.code} type="button" className="lang-btn" onClick={() => onPick(l.code)}><span style={{ background: l.color }} />{l.native}</button>)}
    </div>
  );
}

export default function Auth() {
  const { t, lang, langChosen, setLang, api, onAuth, stats, prices } = useApp();
  const [mode, setMode] = useState('start'); // start | register | login | otp
  const [role, setRole] = useState('farmer');
  const [f, setF] = useState({ name: '', phone: '', village: '', pin: '' });
  const [code, setCode] = useState('');
  const [demo, setDemo] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (p) => { setF({ ...f, ...p }); setErr(''); };
  const fail = (e) => setErr(e.network ? t('serverDown') : t(ERR[e.code] || 'errGeneric'));

  const register = async () => {
    if (f.name.trim().length < 2 || (role === 'farmer' && f.village.trim().length < 2)) return setErr(t('required'));
    if (!/^[6-9]\d{9}$/.test(f.phone)) return setErr(t('errPhone'));
    if (f.pin.length !== 4) return setErr(t('errPin'));
    setBusy(true);
    try { const r = await api('/api/auth/register', { method: 'POST', body: JSON.stringify({ role, ...f }) }); setDemo(r.demoCode || ''); setCode(''); setMode('otp'); } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const verify = async (c) => {
    setBusy(true);
    try { const r = await api('/api/auth/verify', { method: 'POST', body: JSON.stringify({ phone: f.phone, code: c }) }); onAuth(r); } catch (e) { setCode(''); fail(e); } finally { setBusy(false); }
  };
  const login = async (pin) => {
    if (!/^[6-9]\d{9}$/.test(f.phone)) return setErr(t('errPhone'));
    setBusy(true);
    try { const r = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ phone: f.phone, pin }) }); onAuth(r); } catch (e) { set({ pin: '' }); fail(e); } finally { setBusy(false); }
  };
  const demoLogin = async (r) => { try { onAuth(await api('/api/auth/demo', { method: 'POST', body: JSON.stringify({ role: r }) })); } catch (e) { fail(e); } };

  const sample = prices.slice(0, 3);
  const phoneField = (
    <>
      <label className="lbl">{t('phone')}</label>
      <div className="field"><span className="prefix">+91</span><input inputMode="numeric" maxLength={10} value={f.phone} onChange={(e) => set({ phone: e.target.value.replace(/\D/g, '') })} placeholder="9XXXXXXXXX" />
        <SmallMic label={t('phone')} onResult={(a) => { for (const x of a) { const dg = digitsOnly(x); if (dg.length >= 10) { set({ phone: dg.slice(-10) }); break; } } }} /></div>
    </>
  );

  return (
    <div className="landing">
      <section className="land-hero">
        <div className="land-brand"><span className="logo-mark"><Icon n="leaf" size={22} /></span><b>{t('appName')}</b></div>
        <div className="land-copy">
          <Slogan className="big" />
          <p className="sub">{t('heroSub')}</p>
          <ul className="bullets"><li><Icon n="shield" size={18} />{t('b1')}</li><li><Icon n="rates" size={18} />{t('b2')}</li><li><Icon n="mic" size={18} />{t('b3')}</li></ul>
        </div>
        <div className="glass">
          <div className="glass-rows">
            {sample.map((b) => { const c = CROP_MAP[b.key]; return (
              <div key={b.key} className="glass-row"><Pic hex={c.hex} em={c.em} size={26} /><span>{cropName(c, lang)}</span><Spark series={b.series} w={64} h={24} color="#8ef0b8" /><b>{money(b.today)}</b></div>); })}
          </div>
          <div className="stats"><div><b>{stats.farmers}</b><small>{t('statFarmers')}</small></div><div><b>{stats.listings}</b><small>{t('statListings')}</small></div><div><b>{stats.completed}</b><small>{t('statDeals')}</small></div></div>
        </div>
      </section>

      <section className="land-panel">
        <div className="auth-card">
          {!langChosen ? (
            <>
              <h2>Choose your language</h2><p className="muted">ಭಾಷೆ ಆರಿಸಿ · भाषा चुनें · மொழி · భాష</p>
              <LangGrid onPick={setLang} />
            </>
          ) : (
            <>
              <div className="auth-top">
                <button type="button" className="chip" onClick={() => setLang(null)}><Icon n="globe" size={16} />{langOf(lang).native}</button>
                {mode !== 'start' ? <button type="button" className="chip" onClick={() => { setMode('start'); setErr(''); }}><Icon n="back" size={16} /></button> : null}
              </div>

              {mode === 'start' ? (
                <>
                  <h2>{t('chooseRole')}</h2>
                  <div className="role-cards">
                    <button type="button" className="role-card" onClick={() => { setRole('farmer'); setMode('register'); }}><Pic hex="1f9d1-200d-1f33e" em="🧑‍🌾" size={64} /><b>{t('iFarmer')}</b><small>{t('createAccount')}</small></button>
                    <button type="button" className="role-card" onClick={() => { setRole('customer'); setMode('register'); }}><Pic hex="1f6d2" em="🛒" size={64} /><b>{t('iCustomer')}</b><small>{t('createAccount')}</small></button>
                  </div>
                  <button type="button" className="btn ghost xl" onClick={() => setMode('login')}>{t('logIn')}</button>
                  <div className="demo-row"><button type="button" onClick={() => demoLogin('farmer')}>▶ Demo · {t('iFarmer')}</button><button type="button" onClick={() => demoLogin('customer')}>▶ Demo · {t('iCustomer')}</button></div>
                </>
              ) : null}

              {mode === 'register' ? (
                <>
                  <h2>{t('createAccount')}</h2>
                  <label className="lbl">{t('name')}</label>
                  <div className="field"><input value={f.name} onChange={(e) => set({ name: e.target.value })} placeholder={t('name')} /><SmallMic label={t('name')} onResult={(a) => set({ name: cleanText(a[0]) })} /></div>
                  {phoneField}
                  {role === 'farmer' ? (<><label className="lbl">{t('village')}</label><div className="field"><input value={f.village} onChange={(e) => set({ village: e.target.value })} placeholder={t('village')} /><SmallMic label={t('village')} onResult={(a) => set({ village: cleanText(a[0]) })} /></div></>) : null}
                  <label className="lbl">{t('setPin')}</label>
                  <PinPad length={4} value={f.pin} onChange={(v) => set({ pin: v })} />
                  {err ? <p className="warn">{err}</p> : null}
                  <button type="button" className="btn primary xl" disabled={busy} onClick={register}>{t('sendCode')}</button>
                  <button type="button" className="link center" onClick={() => setMode('login')}>{t('haveAcct')}</button>
                </>
              ) : null}

              {mode === 'login' ? (
                <>
                  <h2>{t('logIn')}</h2>
                  {phoneField}
                  <label className="lbl">{t('enterPin')}</label>
                  <PinPad length={4} value={f.pin} onChange={(v) => set({ pin: v })} onFull={login} />
                  {err ? <p className="warn">{err}</p> : null}
                  <button type="button" className="link center" onClick={() => setMode('register')}>{t('newHere')}</button>
                </>
              ) : null}

              {mode === 'otp' ? (
                <>
                  <h2>{t('verifyTitle')}</h2>
                  <p className="muted">{t('verifyHelp', { phone: `+91 ${f.phone}` })}</p>
                  {demo ? <div className="demo-code"><small>{t('demoNote')}</small><b>{demo}</b></div> : null}
                  <PinPad length={4} value={code} onChange={setCode} onFull={verify} />
                  {err ? <p className="warn">{err}</p> : null}
                  <button type="button" className="btn primary xl" disabled={busy || code.length !== 4} onClick={() => verify(code)}>{t('verifyBtn')}</button>
                </>
              ) : null}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
