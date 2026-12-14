// Voice engine: text-to-speech + speech recognition, wrapped for easy use.
import { useCallback, useEffect, useRef, useState } from 'react';

const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
export const voiceSupported = () => !!SR;

export function useVoice(speechLang, guideOn) {
  const [state, setState] = useState('idle'); // idle | speaking | listening
  const [heard, setHeard] = useState('');
  const [error, setError] = useState('');
  const recRef = useRef(null);
  const langRef = useRef(speechLang);
  const guideRef = useRef(guideOn);
  langRef.current = speechLang;
  guideRef.current = guideOn;

  const stop = useCallback(() => {
    try { window.speechSynthesis?.cancel(); } catch { /* ignore */ }
    try { recRef.current?.abort(); } catch { /* ignore */ }
    recRef.current = null;
    setState('idle');
  }, []);

  const speak = useCallback((text, force = false) => new Promise((resolve) => {
    if ((!guideRef.current && !force) || !text || !window.speechSynthesis) return resolve();
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = langRef.current;
      const voices = window.speechSynthesis.getVoices();
      const base = langRef.current.slice(0, 2);
      const v = voices.find((x) => x.lang === langRef.current) || voices.find((x) => x.lang.startsWith(base));
      if (v) u.voice = v;
      u.rate = 0.9;
      let done = false;
      const finish = () => { if (!done) { done = true; setState('idle'); resolve(); } };
      u.onend = finish;
      u.onerror = finish;
      setState('speaking');
      window.speechSynthesis.speak(u);
      setTimeout(finish, Math.min(15000, 2500 + text.length * 90));
    } catch { resolve(); }
  }), []);

  // Resolves with a list of alternative transcripts ([] if nothing was heard).
  const listen = useCallback(() => new Promise((resolve) => {
    if (!SR) { setError('unsupported'); return resolve(null); }
    try { recRef.current?.abort(); } catch { /* ignore */ }
    const rec = new SR();
    recRef.current = rec;
    rec.lang = langRef.current;
    rec.interimResults = true;
    rec.maxAlternatives = 3;
    rec.continuous = false;
    let final = [];
    let hard = false;
    let settled = false;
    const end = () => {
      if (settled) return;
      settled = true;
      if (recRef.current === rec) recRef.current = null;
      setState('idle');
      setHeard('');
      resolve(hard ? null : final);
    };
    rec.onstart = () => { setError(''); setState('listening'); setHeard(''); };
    rec.onresult = (e) => {
      const r = e.results[e.results.length - 1];
      setHeard(r[0].transcript);
      if (r.isFinal) final = Array.from(r).map((a) => a.transcript);
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { setError('blocked'); hard = true; }
      else if (e.error === 'network') { setError('network'); hard = true; }
      end();
    };
    rec.onend = end;
    try { rec.start(); } catch { end(); }
    setTimeout(() => { try { rec.stop(); } catch { /* ignore */ } }, 12000);
  }), []);

  useEffect(() => () => stop(), [stop]);
  useEffect(() => { window.speechSynthesis?.getVoices(); }, []);

  return { state, heard, error, speak, listen, stop, setError, supported: !!SR };
}
