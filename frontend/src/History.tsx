import { formatNumber, type HistoryEntry } from './model';
type Props = {
  entries: HistoryEntry[];
  onRestore: (value: number) => void;
  onClear: () => void;
  disabled: boolean;
};
export default function History({
  entries,
  onRestore,
  onClear,
  disabled,
}: Props) {
  return (
    <aside className="history" aria-label="Calculation history">
      <div className="history-heading">
        <h2>Recent thinking</h2>
        <span>{entries.length.toString().padStart(2, '0')}</span>
      </div>
      <p>Pick up where you left off.</p>
      {entries.length ? (
        <>
          <ol>
            {entries.map((entry) => (
              <li key={entry.id}>
                <button
                  disabled={disabled}
                  onClick={() => onRestore(entry.result)}
                  aria-label={'Reuse result ' + formatNumber(entry.result)}
                >
                  <span>{entry.expression}</span>
                  <strong>
                    {formatNumber(entry.result)}
                    <span aria-hidden="true">↗</span>
                  </strong>
                </button>
              </li>
            ))}
          </ol>
          <button className="clear-history" onClick={onClear}>
            Clear history
          </button>
        </>
      ) : (
        <div className="history-empty">
          <span className="empty-orbit" aria-hidden="true">
            ↗
          </span>
          <h3>Nothing to retrace. Yet.</h3>
          <p>
            Your calculations will find a home here.
            <br />
            Tap any result to use it again.
          </p>
        </div>
      )}
      <div className="history-note">
        <span aria-hidden="true">↳</span>
        <p>
          A little peace of mind.
          <br />
          History stays in this browser.
        </p>
      </div>
    </aside>
  );
}
