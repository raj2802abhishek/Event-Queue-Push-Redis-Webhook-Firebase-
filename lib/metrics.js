import { redis } from './redis';

const METRIC_KEYS = ['received', 'deduped', 'sent', 'failed', 'dlq'];

export async function incrementCounter(key) {
  await redis.incr(`metrics:${key}`);
}

export async function getMetrics() {
  const res = {};
  for (const key of METRIC_KEYS) {
    const v = await redis.get(`metrics:${key}`);
    res[key] = v ? Number(v) : 0;
  }
  return res;
}
