import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from './App';
import { readHistory, saveHistory } from './model';

function mockResult(result: number) {
  const fetcher = vi
    .fn()
    .mockResolvedValue({ ok: true, json: async () => ({ result }) });
  vi.stubGlobal('fetch', fetcher);
  return fetcher;
}
async function enterSum() {
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: '2' }));
  await user.click(screen.getByRole('button', { name: 'Add' }));
  await user.click(screen.getByRole('button', { name: '3' }));
  await user.click(screen.getByRole('button', { name: 'Equals' }));
  return user;
}
describe('calculator journeys', () => {
  it('switches view layouts without losing the current calculation', async () => {
    render(<App />);
    const user = userEvent.setup();
    await user.keyboard('42');
    await user.click(screen.getByRole('button', { name: 'Mobile view' }));
    expect(screen.getByRole('button', { name: 'Mobile view' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByLabelText('Result')).toHaveTextContent('42');
    await user.click(screen.getByRole('button', { name: 'Site view' }));
    expect(screen.getByRole('button', { name: 'Site view' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByLabelText('Result')).toHaveTextContent('42');
  });
  it('accepts a negative right operand and copies the current result', async () => {
    mockResult(-1);
    render(<App />);
    const user = userEvent.setup();
    await user.keyboard('2+');
    await user.click(screen.getByRole('button', { name: 'Change sign' }));
    await user.keyboard('3');
    expect(screen.getByLabelText('Result')).toHaveTextContent('-3');
    await user.click(screen.getByRole('button', { name: 'Equals' }));
    await waitFor(() =>
      expect(screen.getByLabelText('Result')).toHaveTextContent('-1'),
    );
    const copy = vi
      .spyOn(navigator.clipboard, 'writeText')
      .mockResolvedValue(undefined);
    await user.click(screen.getByRole('button', { name: 'Copy result' }));
    expect(copy).toHaveBeenCalledWith('-1');
    expect(
      screen.getByRole('button', { name: 'Copy result' }),
    ).toHaveTextContent('Copied');
    copy.mockRejectedValueOnce(new Error('blocked'));
    await user.click(screen.getByRole('button', { name: 'Copy result' }));
    expect(
      screen.getByRole('button', { name: 'Copy result' }),
    ).toHaveTextContent('Copy');
  });
  it('calculates through the API, persists history, restores it after reload, and clears it', async () => {
    const fetcher = mockResult(5);
    const view = render(<App />);
    const user = await enterSum();
    await waitFor(() =>
      expect(screen.getByLabelText('Result')).toHaveTextContent('5'),
    );
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toMatchObject({
      operation: 'add',
      operands: [2, 3],
    });
    await waitFor(() => expect(readHistory()).toHaveLength(1));
    view.unmount();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Reuse result 5' }));
    expect(screen.getByLabelText('Result')).toHaveTextContent('5');
    await user.click(screen.getByRole('button', { name: 'Clear history' }));
    expect(readHistory()).toEqual([]);
  });
  it('retains only twenty entries when a new calculation succeeds', async () => {
    saveHistory(
      Array.from({ length: 20 }, (_, i) => ({
        id: String(i),
        expression: 'old ' + i,
        result: i,
      })),
    );
    mockResult(5);
    render(<App />);
    await enterSum();
    await waitFor(() => expect(readHistory()[0].expression).toBe('2 + 3'));
    expect(readHistory()).toHaveLength(20);
    expect(readHistory().at(-1)?.expression).toBe('old 18');
  });
  it('preserves invalid input, excludes failures from history, and recovers after correction', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'Cannot divide by zero.' }),
      })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ result: 4 }) });
    vi.stubGlobal('fetch', fetcher);
    render(<App />);
    const user = userEvent.setup();
    await user.keyboard('12/0{Enter}');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Cannot divide by zero.',
    );
    expect(screen.getByLabelText('Result')).toHaveTextContent('0');
    expect(readHistory()).toHaveLength(0);
    await user.keyboard('3{Enter}');
    await waitFor(() =>
      expect(screen.getByLabelText('Result')).toHaveTextContent('4'),
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(readHistory()).toHaveLength(1);
  });
  it('executes chained operations sequentially', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ result: 5 }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ result: 20 }) });
    vi.stubGlobal('fetch', fetcher);
    render(<App />);
    const user = userEvent.setup();
    await user.keyboard('2+3*');
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(1));
    await user.keyboard('4{Enter}');
    await waitFor(() =>
      expect(screen.getByLabelText('Result')).toHaveTextContent('20'),
    );
    expect(JSON.parse(fetcher.mock.calls[1][1].body)).toMatchObject({
      operation: 'multiply',
      operands: [5, 4],
    });
  });
  it('supports scientific operations, angle units, and constants', async () => {
    const fetcher = mockResult(3);
    render(<App />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Scientific' }));
    await user.keyboard('9');
    await user.click(screen.getByRole('button', { name: 'Square root' }));
    await waitFor(() =>
      expect(screen.getByLabelText('Result')).toHaveTextContent('3'),
    );
    await user.click(
      screen.getByRole('button', { name: 'Angle unit: degrees' }),
    );
    await user.click(screen.getByRole('button', { name: 'Sine' }));
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(2));
    expect(JSON.parse(fetcher.mock.calls[1][1].body).angleUnit).toBe('rad');
    await user.click(screen.getByRole('button', { name: 'Pi' }));
    expect(screen.getByLabelText('Result').textContent).toContain('3.14159');
    await user.click(screen.getByRole('button', { name: 'Standard' }));
    expect(
      screen.queryByRole('button', { name: 'Sine' }),
    ).not.toBeInTheDocument();
  });
  it('uses the right operand after a unary operation in a pending sum', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ result: 3 }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ result: 5 }) });
    vi.stubGlobal('fetch', fetcher);
    render(<App />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Scientific' }));
    await user.keyboard('2+9');
    await user.click(screen.getByRole('button', { name: 'Square root' }));
    await waitFor(() =>
      expect(screen.getByLabelText('Result')).toHaveTextContent('3'),
    );
    await user.click(screen.getByRole('button', { name: 'Equals' }));
    await waitFor(() =>
      expect(screen.getByLabelText('Result')).toHaveTextContent('5'),
    );
  });
  it('cancels pending calculations when cleared', async () => {
    let finish!: (response: unknown) => void;
    vi.stubGlobal(
      'fetch',
      vi.fn(
        () =>
          new Promise((resolve) => {
            finish = resolve;
          }),
      ),
    );
    render(<App />);
    const user = await enterSum();
    expect(screen.getByText('Calculating…')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    await act(async () => {
      finish({ ok: true, json: async () => ({ result: 5 }) });
    });
    expect(screen.getByLabelText('Result')).toHaveTextContent('0');
    expect(readHistory()).toHaveLength(0);
  });
  it('persists theme selection and calculates even when storage is blocked', async () => {
    mockResult(5);
    const view = render(<App />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'sage' }));
    expect(document.documentElement.dataset.theme).toBe('sage');
    view.unmount();
    render(<App />);
    expect(screen.getByRole('button', { name: 'sage' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    await enterSum();
    await waitFor(() =>
      expect(screen.getByLabelText('Result')).toHaveTextContent('5'),
    );
  });
});
