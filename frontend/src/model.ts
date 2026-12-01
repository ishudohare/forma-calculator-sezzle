export const binaryLabels = {
  add: '+',
  subtract: '−',
  multiply: '×',
  divide: '÷',
  power: '^',
} as const;
export type BinaryOperation = keyof typeof binaryLabels;
export type AngleUnit = 'deg' | 'rad';
export type HistoryEntry = { id: string; expression: string; result: number };
export type CalculatorState = {
  display: string;
  stored: number | null;
  operator: BinaryOperation | null;
  fresh: boolean;
  awaitingOperand: boolean;
  expression: string;
  error: string | null;
};
export const initialState: CalculatorState = {
  display: '0',
  stored: null,
  operator: null,
  fresh: true,
  awaitingOperand: false,
  expression: '',
  error: null,
};
type Action =
  | { type: 'digit'; value: string }
  | { type: 'clear' | 'backspace' | 'sign' | 'request' }
  | { type: 'restore'; value: number }
  | { type: 'constant'; value: number; label: string }
  | { type: 'queue'; value: number; operator: BinaryOperation }
  | { type: 'result'; value: number; expression: string; final: boolean }
  | { type: 'error'; message: string };

// Pure transitions keep input behavior independently testable.
export function calculatorReducer(
  state: CalculatorState,
  action: Action,
): CalculatorState {
  switch (action.type) {
    case 'clear':
      return initialState;
    case 'request':
      return { ...state, error: null };
    case 'error':
      return { ...state, error: action.message };
    case 'restore':
      return { ...initialState, display: String(action.value) };
    case 'constant':
      return {
        ...state,
        display: String(action.value),
        expression: action.label,
        fresh: true,
        awaitingOperand: false,
        error: null,
      };
    case 'digit': {
      const base = state.fresh ? '0' : state.display;
      if (action.value === '.' && base.includes('.')) return state;
      if (base.replace(/[-.]/g, '').length >= 15 && action.value !== '.')
        return state;
      const display =
        action.value === '.'
          ? base + '.'
          : base === '0'
            ? action.value
            : base === '-0'
              ? '-' + action.value
              : base + action.value;
      return {
        ...state,
        display,
        fresh: false,
        awaitingOperand: false,
        error: null,
      };
    }
    case 'backspace': {
      const display = state.fresh ? '0' : state.display.slice(0, -1);
      return {
        ...state,
        display: !display || display === '-' ? '0' : display,
        fresh: false,
        awaitingOperand: false,
        error: null,
      };
    }
    case 'sign': {
      const display = state.awaitingOperand ? '0' : state.display;
      return {
        ...state,
        display: display.startsWith('-') ? display.slice(1) : '-' + display,
        fresh: false,
        awaitingOperand: false,
        error: null,
      };
    }
    case 'queue':
      return {
        ...state,
        display: String(action.value),
        stored: action.value,
        operator: action.operator,
        expression:
          formatNumber(action.value) + ' ' + binaryLabels[action.operator],
        fresh: true,
        awaitingOperand: true,
        error: null,
      };
    case 'result':
      return {
        ...state,
        display: String(action.value),
        expression: action.expression,
        stored: action.final ? null : state.stored,
        operator: action.final ? null : state.operator,
        fresh: true,
        awaitingOperand: false,
        error: null,
      };
  }
}
// Display rounding never feeds back into the stored calculation value.
export function formatNumber(value: number): string {
  const magnitude = Math.abs(value);
  return new Intl.NumberFormat('en-US', {
    maximumSignificantDigits: 12,
    notation:
      magnitude >= 1e12 || (magnitude > 0 && magnitude < 1e-8)
        ? 'scientific'
        : 'standard',
  }).format(value);
}
export function formatInput(value: string, fresh: boolean): string {
  if (fresh || value.includes('e')) return formatNumber(Number(value));
  const [whole, fraction] = value.split('.');
  const grouped = whole === '-0' ? '-0' : Number(whole).toLocaleString('en-US');
  return grouped + (fraction !== undefined ? '.' + fraction : '');
}
const historyKey = 'forma.history.v1';
export function readHistory(): HistoryEntry[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(historyKey) ?? '[]');
    if (!Array.isArray(saved)) return [];
    return saved
      .filter(
        (item): item is HistoryEntry =>
          typeof item === 'object' &&
          item !== null &&
          typeof item.id === 'string' &&
          typeof item.expression === 'string' &&
          item.expression.length <= 120 &&
          typeof item.result === 'number' &&
          Number.isFinite(item.result),
      )
      .slice(0, 20);
  } catch {
    return [];
  }
}
export function saveHistory(history: HistoryEntry[]): void {
  // Privacy settings or quota limits must not stop calculations.
  try {
    localStorage.setItem(historyKey, JSON.stringify(history.slice(0, 20)));
  } catch {
    /* Persistence is best-effort. */
  }
}
