import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';

const KEY = 'bible-plan-reader-prefs';

/** Free English Bibles available as the primary reader text. */
export const READER_TRANSLATIONS = [
  { id: 'ENGWEBP', label: 'WEB', name: 'World English Bible' },
  { id: 'BSB', label: 'BSB', name: 'Berean Standard Bible' },
  { id: 'eng_kjv', label: 'KJV', name: 'King James Version' },
  { id: 'eng_asv', label: 'ASV', name: 'American Standard Version' },
];

const SIZE_STEPS = [0.95, 1.05, 1.125, 1.25, 1.4];
const DEFAULT = { translationId: 'ENGWEBP', fontSize: 1.125 };
let cachedRaw;
let memoryOnly = false;
let cachedPrefs = DEFAULT;

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!raw || typeof raw !== 'object') return { ...DEFAULT };
    const translationId = READER_TRANSLATIONS.some((t) => t.id === raw.translationId)
      ? raw.translationId
      : DEFAULT.translationId;
    const fontSize = SIZE_STEPS.includes(Number(raw.fontSize))
      ? Number(raw.fontSize)
      : DEFAULT.fontSize;
    return { translationId, fontSize };
  } catch {
    return { ...DEFAULT };
  }
}

function getSnapshot() {
  if (memoryOnly) return cachedPrefs;
  let raw;
  try { raw = localStorage.getItem(KEY); } catch { return cachedPrefs; }
  if (raw !== cachedRaw) { cachedRaw = raw; cachedPrefs = load(); }
  return cachedPrefs;
}
function subscribe(callback) {
  window.addEventListener('bible-reader-prefs', callback);
  window.addEventListener('storage', callback);
  return () => { window.removeEventListener('bible-reader-prefs', callback); window.removeEventListener('storage', callback); };
}

function applyFontSize(size) {
  document.documentElement.style.setProperty('--reader-size', `${size}rem`);
}

/**
 * Local reading comfort prefs — translation + scripture font size.
 * Kept out of DataProvider so they stay device-local and instant.
 */
export function useReaderPrefs() {
  const prefs = useSyncExternalStore(subscribe, getSnapshot, () => DEFAULT);
  const setPrefs = useCallback((update) => {
    const next = update(getSnapshot());
    cachedPrefs = next;
    cachedRaw = JSON.stringify(next);
    try { localStorage.setItem(KEY, cachedRaw); memoryOnly = false; } catch { memoryOnly = true; }
    window.dispatchEvent(new Event('bible-reader-prefs'));
  }, []);

  useEffect(() => {
    applyFontSize(prefs.fontSize);

  }, [prefs]);

  const setTranslationId = useCallback((translationId) => {
    if (!READER_TRANSLATIONS.some((t) => t.id === translationId)) return;
    setPrefs((p) => ({ ...p, translationId }));
  }, [setPrefs]);

  const bumpFont = useCallback((dir) => {
    setPrefs((p) => {
      const i = SIZE_STEPS.indexOf(p.fontSize);
      const next = SIZE_STEPS[Math.min(SIZE_STEPS.length - 1, Math.max(0, (i < 0 ? 2 : i) + dir))];
      return { ...p, fontSize: next };
    });
  }, [setPrefs]);

  const translation = useMemo(
    () => READER_TRANSLATIONS.find((t) => t.id === prefs.translationId) || READER_TRANSLATIONS[0],
    [prefs.translationId]
  );

  return {
    translationId: prefs.translationId,
    translationLabel: translation.label,
    translationName: translation.name,
    fontSize: prefs.fontSize,
    canShrink: prefs.fontSize > SIZE_STEPS[0],
    canGrow: prefs.fontSize < SIZE_STEPS[SIZE_STEPS.length - 1],
    setTranslationId,
    bumpFont,
  };
}
