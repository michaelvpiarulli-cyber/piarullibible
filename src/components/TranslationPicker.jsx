import { READER_TRANSLATIONS, useReaderPrefs } from '../hooks/useReaderPrefs';

export default function TranslationPicker() {
  const { translationId, setTranslationId } = useReaderPrefs();
  return (
    <label className="translation-picker">
      <span>Bible translation</span>
      <select aria-label="Bible translation" value={translationId} onChange={e => setTranslationId(e.target.value)}>
        {READER_TRANSLATIONS.map(t => <option key={t.id} value={t.id}>{t.label} · {t.name}</option>)}
      </select>
    </label>
  );
}
