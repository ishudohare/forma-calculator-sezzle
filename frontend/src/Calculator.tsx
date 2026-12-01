import { useEffect, useState } from 'react';
import { binaryLabels, formatInput } from './model';
import { scientificOperations, useCalculator } from './useCalculator';

const keys = [
  ['AC', 'AC'],
  ['sign', '+/−'],
  ['backspace', '⌫'],
  ['divide', '÷'],
  ['7', '7'],
  ['8', '8'],
  ['9', '9'],
  ['multiply', '×'],
  ['4', '4'],
  ['5', '5'],
  ['6', '6'],
  ['subtract', '−'],
  ['1', '1'],
  ['2', '2'],
  ['3', '3'],
  ['add', '+'],
  ['0', '0'],
  ['.', '.'],
  ['=', '='],
];
const keyNames: Record<string, string> = {
  AC: 'Clear',
  sign: 'Change sign',
  backspace: 'Delete last digit',
  divide: 'Divide',
  multiply: 'Multiply',
  subtract: 'Subtract',
  add: 'Add',
  '.': 'Decimal point',
  '=': 'Equals',
};
const scientificNames: Record<string, string> = {
  sin: 'Sine',
  cos: 'Cosine',
  tan: 'Tangent',
  power: 'Power',
  ln: 'Natural logarithm',
  log: 'Base ten logarithm',
  sqrt: 'Square root',
  square: 'Square',
  pi: 'Pi',
  e: 'Euler constant',
  reciprocal: 'Reciprocal',
  percent: 'Percentage',
};

export default function Calculator({
  calculator,
}: {
  calculator: ReturnType<typeof useCalculator>;
}) {
  const { state, busy, angleUnit, key, scientific, setAngleUnit } = calculator;
  const [advanced, setAdvanced] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        (event.target instanceof HTMLElement &&
          event.target.matches('input,select,textarea'))
      )
        return;
      // Focused controls retain their normal Enter/Space activation.
      if (
        event.target instanceof HTMLButtonElement &&
        ['Enter', ' '].includes(event.key)
      )
        return;
      const shortcuts: Record<string, string> = {
        '+': 'add',
        '-': 'subtract',
        '*': 'multiply',
        '/': 'divide',
        '^': 'power',
        Enter: '=',
        '=': '=',
        Escape: 'AC',
        Backspace: 'backspace',
        Delete: 'AC',
      };
      const value = /^[0-9.]$/.test(event.key)
        ? event.key
        : shortcuts[event.key];
      if (value) {
        event.preventDefault();
        key(value);
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [key]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(state.display);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }
  return (
    <section className="calculator" aria-label="Calculator">
      <div className="calculator-toolbar">
        <div className="mode-switch" role="group" aria-label="Calculator mode">
          <button aria-pressed={!advanced} onClick={() => setAdvanced(false)}>
            Standard
          </button>
          <button aria-pressed={advanced} onClick={() => setAdvanced(true)}>
            Scientific
          </button>
        </div>
        {advanced ? (
          <button
            className="angle-button"
            onClick={() => setAngleUnit(angleUnit === 'deg' ? 'rad' : 'deg')}
            aria-label={
              'Angle unit: ' + (angleUnit === 'deg' ? 'degrees' : 'radians')
            }
          >
            {angleUnit.toUpperCase()} <span>↔</span>
          </button>
        ) : (
          <span className="mode-note">EVERYDAY, SIMPLIFIED</span>
        )}
      </div>
      <div
        className={'display' + (state.error ? ' has-error' : '')}
        aria-busy={busy}
      >
        <div className="display-caption">
          <span>YOUR CALCULATION</span>
          <button
            className="copy-button"
            onClick={() => void copy()}
            aria-label="Copy result"
          >
            {copied ? 'Copied ✓' : 'Copy ↗'}
          </button>
        </div>
        <div className="expression" data-testid="expression">
          {state.expression || 'A fresh start.'}
        </div>
        <output
          aria-label="Result"
          aria-live="polite"
          className={state.display.length > 12 ? 'small-result' : ''}
        >
          {formatInput(state.display, state.fresh)}
        </output>
        <div className="display-status" aria-live="polite">
          {busy ? 'Calculating…' : '\u00a0'}
        </div>
        {state.error && (
          <div className="error-message" role="alert" key={state.error}>
            <span className="error-icon" aria-hidden="true">
              !
            </span>
            <div>
              <strong>{state.error}</strong>
              <span>Edit your number or clear to start again.</span>
            </div>
          </div>
        )}
      </div>
      {advanced && (
        <div className="scientific-keys" aria-label="Scientific operations">
          {scientificOperations.map(([operation, label]) => (
            <button
              key={operation}
              aria-label={scientificNames[operation]}
              disabled={busy}
              onClick={() => scientific(operation)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <div className="keypad">
        {keys.map(([value, label], index) => (
          <button
            key={value}
            aria-label={keyNames[value] ?? label}
            disabled={busy && value !== 'AC'}
            aria-pressed={
              value in binaryLabels ? state.operator === value : undefined
            }
            className={
              (index < 3 ? 'utility ' : '') +
              (value in binaryLabels ? 'operator ' : '') +
              (value === '=' ? 'equals ' : '') +
              (value === '0' ? 'zero' : '')
            }
            onClick={() => {
              setCopied(false);
              key(value);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="keyboard-note">
        <span aria-hidden="true">⌨</span>
        <span>Your keyboard is welcome here.</span>
        <span>↵ equals · esc clear</span>
      </div>
    </section>
  );
}
