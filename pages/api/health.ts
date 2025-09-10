import type { NextApiRequest, NextApiResponse } from 'next';
import { pingRedis } from '../../lib/redis';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const redisUp = await pingRedis();
  res.status(200).json({ ok: true, redis: redisUp ? 'up' : 'down' });
}
