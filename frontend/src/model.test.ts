import { describe, expect, it, vi } from 'vitest';
import {
  calculatorReducer,
  formatInput,
  formatNumber,
  initialState,
  readHistory,
  saveHistory,
} from './model';

describe('input rules', () => {
  it('supports decimals, sign, deletion, and clearing', () => {
    let state = calculatorReducer(initialState, { type: 'sign' });
    for (const value of ['1', '.', '2', '.'])
      state = calculatorReducer(state, { type: 'digit', value });
    expect(state.display).toBe('-1.2');
    expect(formatInput('-0.3', false)).toBe('-0.3');
    state = calculatorReducer(state, { type: 'backspace' });
    expect(state.display).toBe('-1.');
    expect(calculatorReducer(state, { type: 'clear' })).toEqual(initialState);
  });
  it('limits typed digits and replaces a completed result', () => {
    let state = initialState;
    for (const value of '1234567890123456')
      state = calculatorReducer(state, { type: 'digit', value });
    expect(state.display).toHaveLength(15);
    state = calculatorReducer(state, { type: 'restore', value: 20 });
    expect(
      calculatorReducer(state, { type: 'digit', value: '4' }).display,
    ).toBe('4');
  });
  it('preserves pending operation after a unary result and preserves input on error', () => {
    let state = calculatorReducer(initialState, {
      type: 'queue',
      value: 2,
      operator: 'add',
    });
    state = calculatorReducer(state, {
      type: 'result',
      value: 3,
      expression: 'sqrt(9)',
      final: false,
    });
    expect(state.operator).toBe('add');
    const failed = calculatorReducer(state, {
      type: 'error',
      message: 'Error',
    });
    expect(failed.display).toBe('3');
    expect(calculatorReducer(failed, { type: 'request' }).error).toBeNull();
    expect(
      calculatorReducer(state, {
        type: 'result',
        value: 5,
        expression: '2+3',
        final: true,
      }).operator,
    ).toBeNull();
  });
  it('formats without changing raw values', () => {
    expect(formatNumber(0.1 + 0.2)).toBe('0.3');
    expect(formatNumber(1e100)).toContain('E100');
    expect(formatNumber(1e-20)).toContain('E-20');
    expect(formatInput('1234.00', false)).toBe('1,234.00');
  });
});

describe('persistent history', () => {
  it('round-trips valid entries and retains only the latest twenty', () => {
    const entries = Array.from({ length: 25 }, (_, i) => ({
      id: String(i),
      expression: '1 + 1',
      result: i,
    }));
    saveHistory(entries);
    expect(readHistory()).toEqual(entries.slice(0, 20));
  });
  it.each([
    'broken json',
    '{}',
    '[null,{},{"id":"x","expression":"x","result":"2"}]',
  ])('recovers from invalid saved data: %s', (value) => {
    localStorage.setItem('forma.history.v1', value);
    expect(readHistory()).toEqual([]);
  });
  it('continues when storage access fails', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    expect(readHistory()).toEqual([]);
    expect(() => saveHistory([])).not.toThrow();
  });
});
