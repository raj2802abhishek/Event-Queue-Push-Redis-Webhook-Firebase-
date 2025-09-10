// @ts-nocheck
import type { NextApiRequest, NextApiResponse } from 'next';
import { redis } from '../../../lib/redis';
import { hmacHex, timingSafeEqualHex } from '../../../lib/hmac';
import { isTimestampFresh } from '../../../lib/time';
import { incrementCounter } from '../../../lib/metrics';
import { saveEventPayload, setEventStatus } from '../../../lib/events';
const getRawBody = require('raw-body');

export const config = { api: { bodyParser: false } };

function asStringHeader(h: string | string[] | undefined): string | undefined {
  if (!h) return undefined;
  return Array.isArray(h) ? h[0] : h;
}

function clientIp(req: NextApiRequest): string {
  const xf = asStringHeader(req.headers['x-forwarded-for']);
  if (xf) return xf.split(',')[0].trim();
  // @ts-ignore
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();

  // Rate limit: 10 req / 10s per IP
  const ip = clientIp(req);
  const rlKey = `rl:${ip}`;
  const c = await redis.incr(rlKey);
  if (c === 1) await redis.expire(rlKey, 10);
  if (c > 10) return res.status(429).json({ error: 'rate_limit' });

  const raw: Buffer = await getRawBody(req);

  // Timestamp check
  const tsHeader = asStringHeader(req.headers['x-timestamp']);
  const ts = tsHeader ? Number(tsHeader) : 0;
  if (!isTimestampFresh(ts, 300)) return res.status(400).json({ error: 'stale_timestamp' });

  // Signature check
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret) return res.status(500).json({ error: 'server_misconfig' });
  const expected = hmacHex(secret, raw);
  const sig = asStringHeader(req.headers['x-signature']) || '';
  if (!timingSafeEqualHex(expected, sig)) {
    return res.status(401).json({ error: 'bad_signature' });
  }

  // Parse and idempotency
  const payloadStr = raw.toString('utf8');
  let payload: any;
  try {
    payload = JSON.parse(payloadStr);
  } catch {
    return res.status(400).json({ error: 'invalid_json' });
  }
  const eventId = payload?.event_id;
  if (!eventId) return res.status(400).json({ error: 'event_id_required' });

  // Idempotency 24h
  const ok = await redis.set(`idempotent:${eventId}`, '1', 'NX', 'EX', 86400);
  if (!ok) {
    await incrementCounter('deduped');
    return res.status(200).json({ ok: true, deduped: true });
  }

  // Enqueue to Redis Stream
  await redis.xadd('orders-stream', '*', 'event_id', eventId, 'payload', payloadStr, 'retries', '0');

  // Persist for admin/search and status
  await saveEventPayload(eventId, payloadStr);
  await setEventStatus(eventId, 'queued');
  await incrementCounter('received');

  // Respond fast
  res.status(200).json({ ok: true });
}
