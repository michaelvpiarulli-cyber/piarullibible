/** Explicit allowlist: backups never include authentication tokens or unrelated browser data. */
export const BACKUP_KEYS = [
  'progress', 'highlights', 'notes', 'start-date', 'journal', 'memory', 'sermons',
  'sermon-folders', 'examens', 'rule', 'quizzes', 'id', 'due-date', 'start-dates',
  'drawings', 'drawings-v2', 'prayer-profile', 'prayer-requests', 'lifegroup-notes',
  'lifegroup-section', 'lifegroup-study', 'lifegroup-series-study', 'last-read',
].map(name => `bible-plan-${name}`);
const STRINGS = new Set(['id', 'start-date', 'due-date', 'lifegroup-section', 'lifegroup-study'].map(name => `bible-plan-${name}`));
const ARRAYS = new Set(['journal', 'sermons', 'sermon-folders', 'examens', 'prayer-requests'].map(name => `bible-plan-${name}`));
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const safeParse = text => JSON.parse(text, (key, value) => {
  if (['__proto__', 'constructor', 'prototype'].includes(key)) throw new Error('This backup contains an unsupported field.');
  return value;
});
const dateValid = value => { const date = new Date(`${value}T00:00:00Z`); return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value; };

function validateEntry(key, raw) {
  if (typeof raw !== 'string') throw new Error('This backup contains invalid entries.');
  if (STRINGS.has(key)) {
    if (['bible-plan-start-date', 'bible-plan-due-date'].includes(key) && raw && !dateValid(raw)) throw new Error('This backup contains an invalid plan date.');
    if (key === 'bible-plan-id' && !['bible-year', 'old-testament', 'new-testament', 'romans', 'pregnancy'].includes(raw)) throw new Error('This backup uses an unknown reading plan.');
    return raw;
  }
  const value = safeParse(raw);
  if (ARRAYS.has(key)) {
    if (!Array.isArray(value) || value.some(v => !isRecord(v))) throw new Error('This backup contains an invalid list.');
    if (key.endsWith('-journal') && value.some(v => typeof v.id !== 'string' || typeof v.text !== 'string' || typeof v.kind !== 'string')) throw new Error('This backup contains an invalid journal entry.');
    if (key.endsWith('-sermons') && value.some(v => typeof v.id !== 'string' || typeof v.title !== 'string' || (v.notes != null && typeof v.notes !== 'string'))) throw new Error('This backup contains invalid sermon notes.');
    if (key.endsWith('-prayer-requests') && value.some(v => typeof v.id !== 'string' || typeof (v.body ?? v.text) !== 'string')) throw new Error('This backup contains an invalid prayer request.');
    return value;
  }
  if (!isRecord(value)) throw new Error('This backup contains an invalid data section.');
  if (key === 'bible-plan-progress' && Object.entries(value).some(([id, v]) => id !== '__extras' && typeof v !== 'boolean')) throw new Error('This backup contains invalid reading progress.');
  if (['bible-plan-notes', 'bible-plan-highlights'].includes(key) && Object.values(value).some(v => typeof v !== 'string')) throw new Error('This backup contains invalid verse marks.');
  if (key === 'bible-plan-memory' && (!Array.isArray(value.verses) || value.verses.some(v => !isRecord(v) || typeof v.ref !== 'string' || typeof v.text !== 'string' || !Number.isInteger(v.level) || v.level < 0 || v.level > 5 || typeof v.dueAt !== 'number'))) throw new Error('This backup contains invalid memory verses.');
  if (key === 'bible-plan-rule' && (!Array.isArray(value.habits) || value.habits.some(v => !isRecord(v) || typeof v.id !== 'string' || typeof v.name !== 'string' || !isRecord(v.days)))) throw new Error('This backup contains invalid habits.');
  if (key === 'bible-plan-last-read' && (typeof value.book !== 'string' || !Number.isInteger(value.chapter) || value.chapter < 1)) throw new Error('This backup contains an invalid reading location.');
  return value;
}

export function createBackup(storage) {
  const entries = {};
  for (const key of BACKUP_KEYS) {
    const value = storage.getItem(key);
    if (value !== null) entries[key] = value;
  }
  return { app: 'piarulli-bible', version: 1, createdAt: new Date().toISOString(), entries };
}

export function parseBackup(text) {
  if (text.length > 20 * 1024 * 1024) throw new Error('Choose a backup smaller than 20 MB.');
  let backup;
  try { backup = safeParse(text); } catch { throw new Error('Choose a valid Piarulli Bible JSON backup.'); }
  if (backup?.app !== 'piarulli-bible' || backup.version !== 1 || !isRecord(backup.entries)) throw new Error('This is not a supported Piarulli Bible backup.');
  if (!Object.keys(backup.entries).length) throw new Error('This backup is empty.');
  for (const [key, raw] of Object.entries(backup.entries)) {
    if (!BACKUP_KEYS.includes(key)) throw new Error('This backup contains an unsupported data section.');
    validateEntry(key, raw);
  }
  return backup;
}

/** Union by stable identity. Existing local values win conflicts; nothing is removed. */
function mergeValue(local, incoming) {
  if (local === undefined || local === null || local === '') return incoming;
  if (Array.isArray(local) && Array.isArray(incoming)) {
    if (!local.length) return incoming;
    const identify = v => v?.id ?? v?.ref;
    if ([...local, ...incoming].every(v => isRecord(v) && identify(v) != null)) {
      const map = new Map(incoming.map(v => [identify(v), v]));
      for (const v of local) map.set(identify(v), mergeValue(v, map.get(identify(v))));
      return [...map.values()];
    }
    // Unidentified arrays include ink points; preserve existing strokes intact.
    return local;
  }
  if (isRecord(local) && isRecord(incoming)) {
    const result = { ...incoming };
    for (const [key, value] of Object.entries(local)) result[key] = mergeValue(value, incoming[key]);
    return result;
  }
  if (typeof local === 'boolean' && typeof incoming === 'boolean') return local || incoming;
  return local;
}

/** Validate first; roll back already-written keys if device storage fills up. */
export function importBackup(storage, backup) {
  const validated = parseBackup(JSON.stringify(backup));
  const writes = [];
  for (const [key, raw] of Object.entries(validated.entries)) {
    const before = storage.getItem(key);
    let next = raw;
    if (before !== null) {
      try {
        const local = validateEntry(key, before);
        const incoming = validateEntry(key, raw);
        next = STRINGS.has(key) ? (before || raw) : JSON.stringify(mergeValue(local, incoming));
      } catch { throw new Error('Existing device data needs attention. Export a backup before importing.'); }
    }
    writes.push({ key, before, next });
  }
  const changed = [];
  try {
    for (const entry of writes) { storage.setItem(entry.key, entry.next); changed.push(entry); }
  } catch {
    for (const entry of changed.reverse()) {
      if (entry.before === null) storage.removeItem(entry.key);
      else storage.setItem(entry.key, entry.before);
    }
    throw new Error('There is not enough device storage to import this backup. Your existing data has been kept.');
  }
  return writes.length;
}

export function backupSummary(backup) {
  const read = name => { try { return JSON.parse(backup.entries[`bible-plan-${name}`] || 'null'); } catch { return null; } };
  return {
    readings: Object.entries(read('progress') || {}).filter(([key, value]) => key !== '__extras' && value === true).length,
    notes: Object.keys(read('notes') || {}).length,
    journal: (read('journal') || []).length,
    sermons: (read('sermons') || []).length,
    sections: Object.keys(backup.entries).length,
  };
}
