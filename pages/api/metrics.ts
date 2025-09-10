import type { NextApiRequest, NextApiResponse } from 'next';
import { getMetrics } from '../../lib/metrics';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const metrics = await getMetrics();
  res.status(200).json(metrics);
}
