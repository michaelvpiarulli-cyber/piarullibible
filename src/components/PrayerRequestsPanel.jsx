import { useState } from 'react';
const KEY = 'bible-plan-prayer-requests';
function load() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } }
export default function PrayerRequestsPanel() {
  const [requests, setRequests] = useState(load);
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('open');
  const save = (next) => { try { localStorage.setItem(KEY, JSON.stringify(next)); setRequests(next); setError(''); } catch { setError('This device could not save the change. Export a backup in Settings and check your available storage.'); } };
  const visible = requests.filter(r => filter === 'all' || (filter === 'answered' ? r.answered_at : !r.answered_at));
  return <div className="prayer-req"><div className="feature-intro"><span className="eyebrow">Carry each other in prayer</span><h2>Remember what matters.</h2><p>A personal prayer list, saved on this device.</p></div>
    <form className="journal-compose" onSubmit={e => { e.preventDefault(); if (!body.trim()) return; const next = [{ id: crypto.randomUUID(), body: body.trim(), circle: 'group', display_name: 'You', created_at: new Date().toISOString(), answered_at: null }, ...requests]; try { localStorage.setItem(KEY, JSON.stringify(next)); setRequests(next); setBody(''); setError(''); } catch { setError('Could not save. Please keep your text and check device storage.'); } }}>
      <label className="field-label" htmlFor="prayer-request">Who or what is on your heart?</label><textarea id="prayer-request" className="journal-edit" rows={4} value={body} onChange={e => setBody(e.target.value)} placeholder="A name, a need, a quiet hope…" required />
      <div className="journal-compose-actions"><button type="submit" className="btn-primary" disabled={!body.trim()}>Save prayer</button></div>
    </form>{error && <p role="alert" className="account-error">{error}</p>}
    <div className="filter-row" aria-label="Filter prayers">{[['open','Praying for'],['answered','Answered'],['all','All']].map(([id,label]) => <button type="button" key={id} className={`chip${filter === id ? ' active' : ''}`} aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>)}</div>
    {visible.length ? <ul className="journal-list">{visible.map(r => <li key={r.id} className={`journal-card${r.answered_at ? ' answered' : ''}`}><div className="journal-card-head"><span className="journal-kind">{r.answered_at ? 'Answered' : 'In prayer'}</span><time className="journal-date">{new Date(r.created_at || r.createdAt).toLocaleDateString(undefined,{month:'short',day:'numeric'})}</time></div><p className="journal-text">{r.body || r.text}</p><button type="button" className="btn-text" onClick={() => save(requests.map(item => item.id === r.id ? {...item, answered_at: item.answered_at ? null : new Date().toISOString()} : item))}>{r.answered_at ? 'Keep praying' : 'Mark answered'}</button></li>)}</ul> : <div className="empty-state"><p className="empty-title">{filter === 'answered' ? 'Room for gratitude' : 'A place for your prayers'}</p><p className="empty-sub">{filter === 'answered' ? 'Answered prayers will appear here so you can look back with thanks.' : 'Add a request above. Come back whenever you want to pause and pray.'}</p></div>}
  </div>;
}
