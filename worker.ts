import { redis } from './lib/redis';
import { backoffSeconds } from './lib/backoff';
import { setEventStatus } from './lib/events';
import { incrementCounter } from './lib/metrics';
import { sendFcm } from './lib/fcm';

const STREAM = 'orders-stream';
const GROUP = 'orders-group';
const CONSUMER = process.env.WORKER_ID || `worker-${Math.random().toString(36).slice(2, 8)}`;

type StreamEntry = [string, string[]]; // [id, [field1, value1, field2, value2...]]

function fieldsToObj(fields: string[]): Record<string, string> {
  const obj: Record<string, string> = {};
  for (let i=0; i<fields.length; i+=2) obj[fields[i]] = fields[i+1];
  return obj;
}

async function ensureGroup() {
  try {
    // @ts-ignore types don't include MKSTREAM in overload
    await redis.xgroup('CREATE', STREAM, GROUP, '$', 'MKSTREAM');
    console.log('Created consumer group');
  } catch (e: any) {
    if (String(e?.message || e).includes('BUSYGROUP')) {
      // already exists
    } else {
      console.error('xgroup create error', e);
    }
  }
}

async function processMessage(id: string, payloadStr: string, retries: number) {
  try {
    const payload = JSON.parse(payloadStr);
    const eventId = payload.event_id;
    const userId = payload?.data?.userId;
    const orderId = payload?.data?.order_id;
    await setEventStatus(eventId, 'processing');

    // Enrich: user -> token
    const token = await redis.get(`fcm:token:${userId}`);

    // Build and send FCM (or dry-run)
    const title = 'New Order';
    const body = `Order ${orderId} placed by ${userId}`;
    await sendFcm({ token, topic: 'orders', title, body });

    await redis.xack(STREAM, GROUP, id);
    await setEventStatus(eventId, 'sent');
    await incrementCounter('sent');
    console.log('Sent FCM for', eventId, 'msg id', id);
  } catch (err) {
    console.error('Process error =>', err);
    const nextAttempt = retries + 1;
    if (nextAttempt > 3) {
      await redis.xack(STREAM, GROUP, id);
      await redis.xadd('orders-dlq', '*', 'payload', payloadStr);
      await incrementCounter('dlq');
      try {
        const payload = JSON.parse(payloadStr);
        await setEventStatus(payload.event_id, 'failed');
      } catch {}
      console.error('Moved to DLQ');
      return;
    }
    const delay = backoffSeconds(nextAttempt) * 1000;
    // simple delayed requeue: wait in worker, then re-add
    await new Promise(r => setTimeout(r, delay));
    await redis.xadd(STREAM, '*', 'payload', payloadStr, 'retries', String(nextAttempt));
    await redis.xack(STREAM, GROUP, id);
    await incrementCounter('failed');
    try {
      const payload = JSON.parse(payloadStr);
      await setEventStatus(payload.event_id, 'queued');
    } catch {}
  }
}

async function workLoop() {
  await ensureGroup();
  console.log('Worker', CONSUMER, 'listening…');
  while (true) {
    const resp = await redis.xreadgroup('GROUP', GROUP, CONSUMER, 'BLOCK', 5000, 'COUNT', 10, 'STREAMS', STREAM, '>' as any);
    if (!resp) continue;
    // resp is [[stream, [[id, [f1,v1,...]], ... ]]]
    for (const [, entries] of resp as any as [string, StreamEntry[]][]) {
      for (const [id, fields] of entries) {
        const obj = fieldsToObj(fields);
        const payloadStr = obj.payload;
        const retries = Number(obj.retries || '0');
        await processMessage(id, payloadStr, retries);
      }
    }
  }
}

workLoop().catch(e => {
  console.error('Worker fatal', e);
  process.exit(1);
});
