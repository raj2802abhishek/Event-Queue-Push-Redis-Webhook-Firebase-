import type { NextApiRequest, NextApiResponse } from 'next';
import { redis } from '../../../lib/redis';
import { setEventStatus } from '../../../lib/events';
import { incrementCounter } from '../../../lib/metrics';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();
  const { event_id } = req.body || {};
  if (!event_id) return res.status(400).json({ error: 'event_id required' });
  const payload = await redis.hget(`events:${event_id}`, 'payload');
  if (!payload) return res.status(404).json({ error: 'payload_not_found' });
  await redis.xadd('orders-stream', '*', 'event_id', event_id, 'payload', payload, 'retries', '0');
  await setEventStatus(event_id, 'queued');
  await incrementCounter('received');
  res.status(200).json({ ok: true });
}
