import { useEffect, useReducer, useRef, useState } from 'react';
import { calculate } from './api';
import {
  binaryLabels,
  calculatorReducer,
  formatNumber,
  initialState,
  readHistory,
  saveHistory,
  type AngleUnit,
  type BinaryOperation,
  type HistoryEntry,
} from './model';

export const scientificOperations = [
  ['sin', 'sin'],
  ['cos', 'cos'],
  ['tan', 'tan'],
  ['power', 'xʸ'],
  ['ln', 'ln'],
  ['log', 'log'],
  ['sqrt', '√x'],
  ['square', 'x²'],
  ['pi', 'π'],
  ['e', 'e'],
  ['reciprocal', '1/x'],
  ['percent', '%'],
] as const;

export function useCalculator() {
  const [state, dispatch] = useReducer(calculatorReducer, initialState);
  const [history, setHistory] = useState<HistoryEntry[]>(readHistory);
  const [angleUnit, setAngleUnit] = useState<AngleUnit>('deg');
  const [busy, setBusy] = useState(false);
  const activeRequest = useRef<AbortController | null>(null);
  useEffect(() => {
    saveHistory(history);
  }, [history]);
  useEffect(() => () => activeRequest.current?.abort(), []);
  async function run(
    operation: string,
    operands: number[],
    expression: string,
    final: boolean,
  ) {
    const controller = new AbortController();
    activeRequest.current = controller;
    setBusy(true);
    dispatch({ type: 'request' });
    try {
      const value = await calculate(
        operation,
        operands,
        angleUnit,
        controller.signal,
      );
      // Clear/unmount cancels ownership, even if the response has already arrived.
      if (controller.signal.aborted) return null;
      dispatch({ type: 'result', value, expression, final });
      setHistory((previous) =>
        [
          { id: crypto.randomUUID(), expression, result: value },
          ...previous,
        ].slice(0, 20),
      );
      return value;
    } catch (error) {
      if (!controller.signal.aborted)
        dispatch({
          type: 'error',
          message: error instanceof Error ? error.message : 'Please try again.',
        });
      return null;
    } finally {
      if (activeRequest.current === controller) {
        activeRequest.current = null;
        setBusy(false);
      }
    }
  }
  function clear() {
    activeRequest.current?.abort();
    activeRequest.current = null;
    setBusy(false);
    dispatch({ type: 'clear' });
  }
  async function chooseOperator(operator: BinaryOperation) {
    if (busy) return;
    let value = Number(state.display);
    if (state.operator && state.stored !== null && !state.awaitingOperand) {
      const result = await run(
        state.operator,
        [state.stored, value],
        formatNumber(state.stored) +
          ' ' +
          binaryLabels[state.operator] +
          ' ' +
          formatNumber(value),
        true,
      );
      if (result === null) return;
      value = result;
    }
    dispatch({ type: 'queue', value, operator });
  }
  async function equals() {
    if (
      busy ||
      !state.operator ||
      state.stored === null ||
      state.awaitingOperand
    )
      return;
    await run(
      state.operator,
      [state.stored, Number(state.display)],
      formatNumber(state.stored) +
        ' ' +
        binaryLabels[state.operator] +
        ' ' +
        formatNumber(Number(state.display)),
      true,
    );
  }
  function scientific(operation: string) {
    if (busy) return;
    if (operation === 'power') {
      void chooseOperator('power');
      return;
    }
    if (operation === 'pi' || operation === 'e') {
      dispatch({
        type: 'constant',
        value: operation === 'pi' ? Math.PI : Math.E,
        label: operation === 'pi' ? 'π' : 'e',
      });
      return;
    }
    const label =
      scientificOperations.find(([name]) => name === operation)?.[1] ??
      operation;
    const unit = ['sin', 'cos', 'tan'].includes(operation)
      ? ' ' + angleUnit.toUpperCase()
      : '';
    void run(
      operation,
      [Number(state.display)],
      label + '(' + formatNumber(Number(state.display)) + ')' + unit,
      false,
    );
  }
  function key(value: string) {
    if (value === 'AC') {
      clear();
      return;
    }
    if (busy) return;
    if (/^[0-9.]$/.test(value)) dispatch({ type: 'digit', value });
    else if (value === 'backspace' || value === 'sign')
      dispatch({ type: value });
    else if (value === '=') void equals();
    else if (value in binaryLabels)
      void chooseOperator(value as BinaryOperation);
  }
  return {
    state,
    busy,
    history,
    angleUnit,
    key,
    scientific,
    setAngleUnit,
    clearHistory: () => setHistory([]),
    restore: (value: number) => {
      if (!busy) dispatch({ type: 'restore', value });
    },
  };
}
