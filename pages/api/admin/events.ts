import type { NextApiRequest, NextApiResponse } from 'next';
import { getEvent, getRecentEvents } from '../../../lib/events';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).end();
  const eventId = typeof req.query.event_id === 'string' ? req.query.event_id : undefined;
  if (eventId) {
    const ev = await getEvent(eventId);
    if (!ev) return res.status(404).json({ error: 'not_found' });
    return res.status(200).json({ events: [ev] });
  }
  const events = await getRecentEvents(20);
  res.status(200).json({ events });
}
