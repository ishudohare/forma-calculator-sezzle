export async function calculate(
  operation: string,
  operands: number[],
  angleUnit: 'deg' | 'rad',
  signal: AbortSignal,
): Promise<number> {
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), 8000);
  let response: Response;
  try {
    response = await fetch('/api/calculate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ operation, operands, angleUnit }),
      signal: AbortSignal.any([signal, timeout.signal]),
    });
  } catch {
    if (signal.aborted) throw new DOMException('Cancelled', 'AbortError');
    throw new Error(
      timeout.signal.aborted
        ? 'That took too long. Please try again.'
        : 'Cannot reach the calculator. Please try again.',
    );
  } finally {
    clearTimeout(timer);
  }
  let data: { result?: unknown; error?: unknown };
  try {
    data = await response.json();
  } catch {
    throw new Error('The server returned an invalid response.');
  }
  if (!response.ok)
    throw new Error(
      typeof data?.error === 'string'
        ? data.error
        : 'Calculation failed. Please try again.',
    );
  if (typeof data?.result !== 'number' || !Number.isFinite(data.result))
    throw new Error('The server returned an invalid result.');
  return data.result;
}
