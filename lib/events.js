import { redis } from './redis';

export async function setEventStatus(eventId, status) {
  const now = Date.now();
  await redis.hset(`events:${eventId}`, { status, lastUpdate: String(now) });
}

export async function saveEventPayload(eventId, payloadStr) {
  await redis.hset(`events:${eventId}`, { payload: payloadStr });
  // For the 'recent' list we store only IDs, deduping simple by removing old entries if necessary.
  await redis.lpush('events:recent', eventId);
  await redis.ltrim('events:recent', 0, 19);
}

export async function getEvent(eventId) {
  const h = await redis.hgetall(`events:${eventId}`);
  if (!h || Object.keys(h).length === 0) return null;
  return {
    event_id: eventId,
    payload: h.payload ? JSON.parse(h.payload) : undefined,
    status: h.status || 'queued',
    lastUpdate: h.lastUpdate ? Number(h.lastUpdate) : undefined,
  };
}

export async function getRecentEvents(limit = 20) {
  const ids = await redis.lrange('events:recent', 0, limit - 1);
  const uniqueIds = [...new Set(ids)];
  const results = [];
  for (const id of uniqueIds) {
    const ev = await getEvent(id);
    if (ev) results.push(ev);
  }
  return results;
}
