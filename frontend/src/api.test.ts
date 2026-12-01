import { describe, expect, it, vi } from 'vitest';
import { calculate } from './api';
const signal = () => new AbortController().signal;
describe('API boundary', () => {
  it('sends a typed operation and returns the server result', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => ({ result: 5 }) });
    vi.stubGlobal('fetch', fetcher);
    expect(await calculate('add', [2, 3], 'deg', signal())).toBe(5);
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({
      operation: 'add',
      operands: [2, 3],
      angleUnit: 'deg',
    });
  });
  it('surfaces server validation errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({ error: 'Cannot divide by zero.' }),
      }),
    );
    await expect(calculate('divide', [2, 0], 'deg', signal())).rejects.toThrow(
      'Cannot divide by zero.',
    );
  });
  it.each([null, {}, { result: '5' }, { result: Infinity }])(
    'rejects an invalid result: %j',
    async (data) => {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({ ok: true, json: async () => data }),
      );
      await expect(calculate('add', [2, 3], 'deg', signal())).rejects.toThrow(
        'invalid result',
      );
    },
  );
  it('handles malformed responses and unavailable servers', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => {
          throw new Error();
        },
      })
      .mockRejectedValueOnce(new TypeError());
    vi.stubGlobal('fetch', fetcher);
    await expect(calculate('add', [2, 3], 'deg', signal())).rejects.toThrow(
      'invalid response',
    );
    await expect(calculate('add', [2, 3], 'deg', signal())).rejects.toThrow(
      'Cannot reach',
    );
  });
  it('distinguishes cancellation from failure', async () => {
    const controller = new AbortController();
    controller.abort();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new DOMException('Aborted', 'AbortError')),
    );
    await expect(
      calculate('add', [2, 3], 'deg', controller.signal),
    ).rejects.toMatchObject({ name: 'AbortError' });
  });
  it('times out stalled requests', async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url, options) =>
          new Promise((_resolve, reject) => {
            options.signal.addEventListener('abort', () =>
              reject(new DOMException('Aborted', 'AbortError')),
            );
          }),
      ),
    );
    const result = expect(
      calculate('add', [2, 3], 'deg', signal()),
    ).rejects.toThrow('too long');
    await vi.advanceTimersByTimeAsync(8000);
    await result;
    vi.useRealTimers();
  });
});
