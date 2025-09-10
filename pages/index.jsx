export default function Home() {
  return (
    <main style={{ padding: 24, fontFamily: 'Inter, Arial, sans-serif' }}>
      <h1>Event → Queue → Push</h1>
      <p>Mini pipeline demo.</p>
      <ul>
        <li>
          <a href="/admin/events">Admin: Events</a>
        </li>
        <li>
          <a href="/api/health" target="_blank" rel="noopener noreferrer">
            /api/health
          </a>
        </li>
        <li>
          <a href="/api/metrics" target="_blank" rel="noopener noreferrer">
            /api/metrics
          </a>
        </li>
      </ul>
    </main>
  );
}
