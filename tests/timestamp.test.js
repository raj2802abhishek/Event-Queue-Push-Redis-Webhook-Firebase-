import { isTimestampFresh } from '../lib/time';

describe('Timestamp window', () => {
  test('fresh timestamp passes', () => {
    const now = Math.floor(Date.now()/1000);
    expect(isTimestampFresh(now)).toBe(true);
  });

  test('stale timestamp fails', () => {
    const old = Math.floor(Date.now()/1000) - 100000;
    expect(isTimestampFresh(old)).toBe(false);
  });
});
