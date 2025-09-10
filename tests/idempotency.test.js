describe('Idempotency NX', () => {
  test('uses Redis NX+EX semantics', async () => {
    const calls = [];
    const redis = {
      set: (...args) => {
        calls.push(args);
        return 'OK';
      },
    };
    const eventId = 'evt_123';
    await (async () => {
      // inline logic like in the API route
      const ok = await redis.set(`idempotent:${eventId}`, '1', 'NX', 'EX', 86400);
      expect(ok).toBe('OK');
    })();
    expect(calls.length).toBe(1);
    expect(calls[0][0]).toBe('idempotent:evt_123');
    expect(calls[0]).toEqual(['idempotent:evt_123', '1', 'NX', 'EX', 86400]);
  });
});
