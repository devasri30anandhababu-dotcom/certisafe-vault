import { useEffect, useState } from 'react';
import PageHeader from '../components/PageHeader';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { listDrafts, removeDraft } from '../utils/drafts';

export default function Drafts() {
  const { user } = useAuth();
  const [drafts, setDrafts] = useState(null);
  useEffect(() => { listDrafts(user.id).then(setDrafts, () => setDrafts([])); }, [user.id]);
  const discard = async (id) => { await removeDraft(id); setDrafts((d) => d.filter((x) => x.id !== id)); };
  return (
    <>
      <PageHeader title="Drafts" />
      <section className="panel">
        {!drafts ? <p className="muted">Loading…</p> : !drafts.length && <p className="muted">No drafts. A scanned certificate stays here until you add it.</p>}
        {drafts?.map((d) => (
          <div className="row-card" key={d.id}>
            <div><strong>{d.result.values.name || d.file.name}</strong><p className="muted small">Saved {new Date(d.at).toLocaleString('en-IN')}</p></div>
            <div className="btn-row">
              <Button to={`/certificates/new?draft=${d.id}`}>Review</Button>
              <Button variant="danger-ghost" onClick={() => discard(d.id)}>Discard</Button>
            </div>
          </div>
        ))}
      </section>
    </>
  );
}
