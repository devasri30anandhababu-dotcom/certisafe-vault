import { CalendarX2, CalendarClock, Infinity as InfinityIcon } from 'lucide-react';
import { expiryState } from '../utils/dates';

export function ExpiryBadge({ certificate, compact = false }) {
  const s = expiryState(certificate);
  if (s.key === 'none' && compact) return null;
  const Icon = s.key === 'expired' ? CalendarX2 : s.key === 'none' ? InfinityIcon : CalendarClock;
  return (
    <span className={`badge badge-${s.tone}`}>
      <Icon size={13} aria-hidden="true" />
      {compact && s.key === 'valid' ? 'Valid' : s.label}
    </span>
  );
}
