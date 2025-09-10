import { hmacHex, timingSafeEqualHex } from '../lib/hmac';
import crypto from 'crypto';

describe('HMAC', () => {
  test('valid signature compares equal', () => {
    const secret = 'shh';
    const body = Buffer.from('{"a":1}');
    const expected = crypto.createHmac('sha256', secret).update(body).digest('hex');
    expect(hmacHex(secret, body)).toBe(expected);
    expect(timingSafeEqualHex(expected, expected)).toBe(true);
  });

  test('invalid signature compares false', () => {
    const a = 'aa' + 'bb'.repeat(31);
    const b = 'aa' + 'cc'.repeat(31);
    expect(timingSafeEqualHex(a, b)).toBe(false);
  });
});
