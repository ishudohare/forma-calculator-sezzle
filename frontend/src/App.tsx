import { useEffect, useState } from 'react';
import Calculator from './Calculator';
import History from './History';
import { useCalculator } from './useCalculator';
const themes = ['light', 'dark', 'sage', 'sand'] as const;
type Theme = (typeof themes)[number];
function initialTheme(): Theme {
  try {
    const value = localStorage.getItem('forma.theme');
    if (themes.includes(value as Theme)) return value as Theme;
  } catch {
    /* Storage may be disabled. */
  }
  return 'dark';
}
export default function App() {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [mobileView, setMobileView] = useState(false);
  const calculator = useCalculator();
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('forma.theme', theme);
    } catch {
      /* Switching still works without persistence. */
    }
  }, [theme]);
  return (
    <div className={'app-shell' + (mobileView ? ' mobile-preview' : '')}>
      <header className="app-header">
        <a className="brand" href="/" aria-label="Forma home">
          <span className="brand-mark" aria-hidden="true">
            f.
          </span>
          <span>
            forma<span className="brand-divider"> / </span>
            <small>room to think</small>
          </span>
        </a>
        <div className="theme-picker" role="group" aria-label="Color theme">
          {themes.map((value) => (
            <button
              key={value}
              aria-pressed={theme === value}
              onClick={() => setTheme(value)}
            >
              <span className={'theme-swatch ' + value} aria-hidden="true" />
              {value}
            </button>
          ))}
        </div>
      </header>
      <main>
        <div className="intro">
          <div>
            <p className="eyebrow">A LITTLE SPACE FOR BIG IDEAS</p>
            <h1>Good things add up.</h1>
          </div>
          <p className="intro-note">
            Everyday numbers.
            <br />A little more possibility.
          </p>
        </div>
        <div className="workspace">
          <Calculator calculator={calculator} />
          <History
            entries={calculator.history}
            onRestore={calculator.restore}
            onClear={calculator.clearHistory}
            disabled={calculator.busy}
          />
        </div>
      </main>
      <footer>
        <span>Less friction. More figuring things out.</span>
        <div className="layout-picker" role="group" aria-label="View layout">
          <button
            aria-pressed={!mobileView}
            onClick={() => setMobileView(false)}
          >
            Site view
          </button>
          <button aria-pressed={mobileView} onClick={() => setMobileView(true)}>
            Mobile view
          </button>
        </div>
      </footer>
    </div>
  );
}
