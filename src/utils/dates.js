const MS_DAY = 86400000;

export function parseDate(value) {
  if (!value) return null;
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function todayStart() {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
}

export function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(days) {
  const t = todayStart();
  t.setDate(t.getDate() + days);
  return toISODate(t);
}

export function daysUntil(value) {
  const d = parseDate(value);
  if (!d) return null;
  return Math.round((d.getTime() - todayStart().getTime()) / MS_DAY);
}

export function formatDate(value, opts = { day: 'numeric', month: 'short', year: 'numeric' }) {
  const d = value instanceof Date ? value : parseDate(value) || new Date(value);
  if (!d || isNaN(d)) return '—';
  return d.toLocaleDateString('en-IN', opts);
}

export function formatRelative(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'Just now';
  if (min < 60) return `${min} min ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} hr ago`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day} day${day > 1 ? 's' : ''} ago`;
  return formatDate(new Date(iso));
}

/** Returns { key, days, label, tone } describing a certificate's expiry. */
export function expiryState(cert) {
  if (!cert.expiryDate) return { key: 'none', days: null, label: 'No expiry', tone: 'neutral' };
  const days = daysUntil(cert.expiryDate);
  if (days < 0) return { key: 'expired', days, label: `Expired ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'} ago`, tone: 'bad' };
  if (days === 0) return { key: 'soon7', days, label: 'Expires today', tone: 'bad' };
  if (days <= 7) return { key: 'soon7', days, label: `Expires in ${days} day${days === 1 ? '' : 's'}`, tone: 'bad' };
  if (days <= 15) return { key: 'soon15', days, label: `Expires in ${days} days`, tone: 'warn' };
  if (days <= 30) return { key: 'soon30', days, label: `Expires in ${days} days`, tone: 'warn' };
  return { key: 'valid', days, label: `Valid until ${formatDate(cert.expiryDate)}`, tone: 'ok' };
}
