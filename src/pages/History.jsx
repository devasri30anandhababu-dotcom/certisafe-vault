import PageHeader from '../components/PageHeader';
import { useData } from '../context/DataContext';
import { formatRelative } from '../utils/dates';

export default function History() {
  const { activity } = useData();
  return (
    <>
      <PageHeader title="Activity and notifications" />
      <section className="panel">
        {!activity.length && <p className="muted">Uploads and status changes will appear here.</p>}
        {activity.map((a) => (
          <div className="row-card" key={a.id}><span>{a.message}</span><span className="muted small">{formatRelative(a.at)}</span></div>
        ))}
      </section>
    </>
  );
}
