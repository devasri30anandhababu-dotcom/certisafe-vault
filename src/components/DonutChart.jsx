const COLORS = ['#19E6C1', '#22B8FF', '#7FA2F5', '#FFC857', '#5E6C84', '#C8CFDD'];

export default function DonutChart({ data, total }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="donut">
      <svg viewBox="0 0 140 140" role="img" aria-label={`Certificates by category: ${data.map((d) => `${d.label} ${d.value}`).join(', ')}`}>
        <circle cx="70" cy="70" r={r} fill="none" stroke="#17314A" strokeWidth="16" />
        {data.map((d, i) => {
          const len = (d.value / total) * c;
          const el = (
            <circle key={d.label} cx="70" cy="70" r={r} fill="none" stroke={COLORS[i % COLORS.length]} strokeWidth="16"
              strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} transform="rotate(-90 70 70)" />
          );
          offset += len;
          return el;
        })}
        <text x="70" y="68" textAnchor="middle" className="donut-total">{total}</text>
        <text x="70" y="86" textAnchor="middle" className="donut-caption">total</text>
      </svg>
      <ul className="legend">
        {data.map((d, i) => (
          <li key={d.label}>
            <span className="swatch" style={{ background: COLORS[i % COLORS.length] }} />
            <span>{d.label}</span>
            <strong>{d.value}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
