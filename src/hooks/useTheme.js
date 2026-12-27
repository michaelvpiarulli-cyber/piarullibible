import { useCallback, useEffect, useState } from 'react';

const KEY = 'bible-plan-theme'; // 'light' | 'dark' | 'system'

const systemPrefersDark = () =>
  window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;

function themeColorFor(dark) {
  return dark ? '#000000' : '#f5f5f7';
}

function apply(pref) {
  const dark = pref === 'dark' || (pref === 'system' && systemPrefersDark());
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  // Keep the mobile browser chrome in step with the page.
  document.querySelectorAll('meta[name="theme-color"]').forEach(meta => meta.setAttribute('content', themeColorFor(dark)));
}

/** Theme preference: follow the system, or pin light/dark. */
export function useTheme() {
  const [pref, setPref] = useState(() => { const value = localStorage.getItem(KEY); return ['light', 'dark', 'system'].includes(value) ? value : 'system'; });

  useEffect(() => {
    apply(pref);
    localStorage.setItem(KEY, pref);

    if (pref !== 'system' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => apply('system');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [pref]);

  useEffect(() => {
    const update = () => setPref(localStorage.getItem(KEY) || 'system');
    window.addEventListener('bible-theme-change', update);
    return () => window.removeEventListener('bible-theme-change', update);
  }, []);

  const changePref = useCallback((next) => {
    if (!['light', 'dark', 'system'].includes(next)) return;
    localStorage.setItem(KEY, next);
    setPref(next);
    apply(next);
    window.dispatchEvent(new Event('bible-theme-change'));
  }, []);

  // Refresh browser chrome when the reading plan switches (pink vs navy).
  useEffect(() => {
    const onPlan = () => apply(pref);
    document.documentElement.addEventListener('plan-change', onPlan);
    return () => document.documentElement.removeEventListener('plan-change', onPlan);
  }, [pref]);

  const isDark = pref === 'dark' || (pref === 'system' && systemPrefersDark());

  /** Cycle light → dark → system. */
  const cycle = useCallback(() => {
    const current = localStorage.getItem(KEY) || 'system';
    changePref(current === 'light' ? 'dark' : current === 'dark' ? 'system' : 'light');
  }, [changePref]);

  return { pref, setPref: changePref, isDark, cycle };
}
