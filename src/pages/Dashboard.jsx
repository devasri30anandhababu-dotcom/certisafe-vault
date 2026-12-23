import { Link } from 'react-router-dom';
import { PlusCircle, FileText, FolderKanban, CalendarClock, CalendarX2, Award } from 'lucide-react';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { expiryState } from '../utils/dates';

export default function Dashboard() {
  useDocumentTitle('Dashboard');
  const { user } = useAuth();
  const { certificates, loading } = useData();
  if (loading) return <p className="muted">Opening your vault…</p>;

  const total = certificates.length;
  const expired = certificates.filter((c) => expiryState(c).key === 'expired').length;
  const expiringSoon = certificates.filter((c) => ['soon7', 'soon15', 'soon30'].includes(expiryState(c).key)).length;
  const categories = new Set(certificates.map((c) => c.category).filter(Boolean)).size;

  const tiles = [
    ['/certificates', FileText, 'Total Certificates', `${total} saved`],
    ['/certificates', FolderKanban, 'Categories', `${categories} active`],
    ['/reminders', CalendarClock, 'Expiring Soon', `${expiringSoon} within 30 days`],
    ['/reminders', CalendarX2, 'Expired Certificates', `${expired} expired`],
  ];

  return (
    <>
      <section className="vault-hero">
        <div>
          <h1>Welcome, {user.name}</h1>
          <p>Your personal certificate vault holds {total} {total === 1 ? 'document' : 'documents'}.</p>
          <Button to="/certificates/new" icon={PlusCircle} size="lg">Add Certificate</Button>
        </div>
        <div className="ring" style={{ '--p': '100%' }}><div><strong>{total}</strong><span>saved</span></div></div>
      </section>
      <div className="tiles">
        {tiles.map(([to, Icon, title, text]) => (
          <Link key={title} to={to} className="tile">
            <Icon size={26} aria-hidden="true" />
            <strong>{title}</strong>
            <span>{text}</span>
          </Link>
        ))}
      </div>
      <h2 className="shelf-title">Recently added certificates</h2>
      {!certificates.length && <p className="panel panel-pad">Nothing here yet. Add your first certificate.</p>}
      <div className="shelf">
        {certificates.slice(0, 6).map((c) => (
          <Link key={c.id} to={`/certificates/${c.id}`} className="paper">
            <Award size={34} aria-hidden="true" />
            <strong>{c.name}</strong>
            <span>{c.issuer}</span>
            <em>{c.category}</em>
          </Link>
        ))}
      </div>
    </>
  );
}
