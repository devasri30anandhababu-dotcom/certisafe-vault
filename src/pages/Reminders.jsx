import { Link } from 'react-router-dom';
import { BellRing, CalendarX2, CalendarClock, CheckCheck, Mail, Smartphone } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import { Toggle, SelectField } from '../components/Field';
import { ExpiryBadge } from '../components/StatusBadge';
import { PageLoader } from '../components/Loaders';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { expiryState, formatDate } from '../utils/dates';
import { REMINDER_WINDOWS } from '../utils/constants';
import useDocumentTitle from '../hooks/useDocumentTitle';

function Group({ title, icon: Icon, tone, items }) {
  if (!items.length) return null;
  return (
    <section className="panel">
      <div className="panel-head"><h2><Icon size={18} aria-hidden="true" />{title}</h2><span className={`badge badge-${tone}`}>{items.length}</span></div>
      <ul className="list">
        {items.map((c) => (
          <li key={c.id}>
            <div>
              <Link to={`/certificates/${c.id}`} className="list-title">{c.name}</Link>
              <p className="muted small">{c.issuer}, expiry date {formatDate(c.expiryDate)}</p>
            </div>
            <ExpiryBadge certificate={c} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Reminders() {
  useDocumentTitle('Expiry reminders');
  const { certificates, settings, loading, updateSettings } = useData();
  const toast = useToast();
  if (loading || !settings) return <PageLoader />;

  const r = settings.reminders;
  const by = (key) => certificates.filter((c) => expiryState(c).key === key).sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
  const groups = { expired: by('expired'), d7: by('soon7'), d15: by('soon15'), d30: by('soon30') };
  const total = Object.values(groups).reduce((n, g) => n + g.length, 0);

  const save = async (patch, message = 'Reminder settings saved.') => {
    await updateSettings({ reminders: { ...r, ...patch } });
    toast.success(message);
  };
  const toggleWindow = (w) => {
    const windows = r.windows.includes(w) ? r.windows.filter((x) => x !== w) : [...r.windows, w].sort((a, b) => b - a);
    save({ windows });
  };

  return (
    <>
      <PageHeader title="Expiry reminders" description={total ? `${total} certificate${total > 1 ? 's' : ''} need attention.` : 'Nothing is expiring soon.'} />
      <div className="reminder-layout">
        <div className="stack-lg">
          {total === 0 && (
            <div className="panel"><div className="empty"><div className="empty-icon"><CheckCheck size={26} aria-hidden="true" /></div><h3>You are all clear</h3><p className="muted">No certificate has expired or expires in the next 30 days.</p></div></div>
          )}
          <Group title="Expired" icon={CalendarX2} tone="bad" items={groups.expired} />
          <Group title="Expiring within 7 days" icon={CalendarClock} tone="bad" items={groups.d7} />
          <Group title="Expiring within 15 days" icon={CalendarClock} tone="warn" items={groups.d15} />
          <Group title="Expiring within 30 days" icon={CalendarClock} tone="warn" items={groups.d30} />
        </div>

        <aside className="panel" aria-labelledby="rs-h">
          <h2 id="rs-h"><BellRing size={18} aria-hidden="true" />Reminder settings</h2>
          <Toggle label="Expiry reminders" description="Show reminders for certificates with an expiry date." checked={r.enabled} onChange={(v) => save({ enabled: v })} />
          <fieldset className="fieldset" disabled={!r.enabled}>
            <legend>Remind me</legend>
            {REMINDER_WINDOWS.map((w) => (
              <label key={w} className="check-row"><input type="checkbox" checked={r.windows.includes(w)} onChange={() => toggleWindow(w)} /> {w} days before expiry</label>
            ))}
          </fieldset>
          <fieldset className="fieldset" disabled={!r.enabled}>
            <legend>Delivery</legend>
            <label className="check-row"><input type="checkbox" checked={r.inApp} onChange={(e) => save({ inApp: e.target.checked })} /><Smartphone size={15} aria-hidden="true" /> In the app</label>
            <label className="check-row"><input type="checkbox" checked={r.email} onChange={(e) => save({ email: e.target.checked })} /><Mail size={15} aria-hidden="true" /> By email</label>
            <p className="muted small">Email delivery needs the backend. The preference is saved for when it is connected.</p>
          </fieldset>
          <SelectField label="Email digest" value={r.digest} disabled={!r.enabled || !r.email} onChange={(e) => save({ digest: e.target.value })} options={[{ value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly' }, { value: 'expiry', label: 'Only on reminder dates' }]} />
        </aside>
      </div>
    </>
  );
}
