import { backoffSeconds } from '../lib/backoff';

describe('Backoff', () => {
  test('attempt 1 -> 1s', () => expect(backoffSeconds(1)).toBe(1));
  test('attempt 2 -> 4s', () => expect(backoffSeconds(2)).toBe(4));
  test('attempt 3 -> 10s', () => expect(backoffSeconds(3)).toBe(10));
  test('attempt 4 -> 10s (cap)', () => expect(backoffSeconds(4)).toBe(10));
});
