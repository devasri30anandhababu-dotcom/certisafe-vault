export default function ProgressBar({ value, label, tone = 'royal' }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="progress" role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className={`progress-bar progress-${tone}`} style={{ width: `${v}%` }} />
    </div>
  );
}
