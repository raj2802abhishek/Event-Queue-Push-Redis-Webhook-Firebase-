import { useEffect, useState } from 'react';

export default function AdminEvents() {
  const [events, setEvents] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState();

  async function load(evId) {
    setLoading(true);
    setError(undefined);
    try {
      const url = evId
        ? `/api/admin/events?event_id=${encodeURIComponent(evId)}`
        : '/api/admin/events';
      const res = await fetch(url);
      const data = await res.json();
      setEvents(data.events || []);
    } catch (e) {
      setError(e?.message || 'Failed to load');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function replay(id) {
    setLoading(true);
    setError(undefined);
    try {
      const res = await fetch('/api/admin/replay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event_id: id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Replay failed');
      await load(id);
    } catch (e) {
      setError(e?.message || 'Replay failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ padding: 24, fontFamily: 'Inter, Arial, sans-serif' }}>
      <h1>Admin • Events</h1>
      <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by event_id"
          style={{ padding: 8, width: 320 }}
        />
        <button onClick={() => load(q || undefined)} style={{ padding: '8px 12px' }}>
          Search
        </button>
        <button onClick={() => load(undefined)} style={{ padding: '8px 12px' }}>
          Refresh
        </button>
      </div>
      {loading && <p>Loading…</p>}
      {error && <p style={{ color: 'crimson' }}>{error}</p>}
      <table style={{ borderCollapse: 'collapse', width: '100%' }}>
        <thead>
          <tr>
            <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 8 }}>
              event_id
            </th>
            <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 8 }}>
              status
            </th>
            <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 8 }}>
              lastUpdate
            </th>
            <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 8 }}>
              actions
            </th>
          </tr>
        </thead>
        <tbody>
          {events.map((ev) => (
            <tr key={ev.event_id}>
              <td style={{ padding: 8, borderBottom: '1px solid #f0f0f0' }}>{ev.event_id}</td>
              <td style={{ padding: 8, borderBottom: '1px solid #f0f0f0' }}>{ev.status}</td>
              <td style={{ padding: 8, borderBottom: '1px solid #f0f0f0' }}>
                {ev.lastUpdate ? new Date(ev.lastUpdate).toLocaleString() : '-'}
              </td>
              <td style={{ padding: 8, borderBottom: '1px solid #f0f0f0' }}>
                <button onClick={() => replay(ev.event_id)} style={{ padding: '6px 10px' }}>
                  Replay
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
