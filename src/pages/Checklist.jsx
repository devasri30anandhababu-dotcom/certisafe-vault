import { useState } from 'react';
import { Check, Plus, Trash2, ClipboardCheck } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import Button from '../components/Button';
import ProgressBar from '../components/ProgressBar';
import { TextField } from '../components/Field';
import { PageLoader } from '../components/Loaders';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function Checklist() {
  useDocumentTitle('Checklist');
  const { checklist, loading, toggleChecklistItem, addChecklistItem, removeChecklistItem } = useData();
  const toast = useToast();
  const confirm = useConfirm();
  const [label, setLabel] = useState('');
  const [error, setError] = useState('');

  if (loading) return <PageLoader />;

  const done = checklist.filter((i) => i.available).length;
  const pct = checklist.length ? Math.round((done / checklist.length) * 100) : 0;
  const missing = checklist.filter((i) => !i.available);

  const add = async (e) => {
    e.preventDefault();
    const v = label.trim();
    if (!v) return setError('Enter a document name.');
    if (checklist.some((i) => i.label.toLowerCase() === v.toLowerCase())) return setError('This document is already on your list.');
    setError('');
    await addChecklistItem(v);
    setLabel('');
    toast.success('Document added to your checklist.');
  };

  const remove = async (item) => {
    const ok = await confirm({ title: 'Remove this document?', message: `“${item.label}” will be removed from your checklist.`, confirmLabel: 'Remove', tone: 'danger' });
    if (ok) { await removeChecklistItem(item.id); toast.success('Removed from checklist.'); }
  };

  return (
    <>
      <PageHeader title="Document checklist" description="Mark what you have on hand and see what is still missing." />

      <section className="panel progress-panel" aria-label="Completion">
        <div className="progress-figure"><strong>{pct}%</strong><span className="muted">complete</span></div>
        <div className="progress-detail">
          <ProgressBar value={pct} label="Checklist completion" tone={pct === 100 ? 'ok' : 'royal'} />
          <p className="muted small">{done} of {checklist.length} documents available{missing.length > 0 && `, ${missing.length} missing`}.</p>
        </div>
      </section>

      <div className="panel">
        <h2>Documents</h2>
        {checklist.length === 0 ? (
          <p className="muted">Your checklist is empty. Add the documents you need below.</p>
        ) : (
          <ul className="checklist">
            {checklist.map((item) => (
              <li key={item.id} className={item.available ? 'done' : ''}>
                <button className={`checkbox ${item.available ? 'on' : ''}`} role="checkbox" aria-checked={item.available} onClick={() => toggleChecklistItem(item.id)} aria-label={item.label}>
                  {item.available && <Check size={14} aria-hidden="true" />}
                </button>
                <span className="check-label">{item.label}</span>
                <span className={`badge ${item.available ? 'badge-ok' : 'badge-warn'}`}>{item.available ? 'Available' : 'Missing'}</span>
                {item.custom && <button className="icon-btn danger" onClick={() => remove(item)} aria-label={`Remove ${item.label}`}><Trash2 size={16} /></button>}
              </li>
            ))}
          </ul>
        )}

        <form className="add-row" onSubmit={add} noValidate>
          <TextField label="Add a custom document" value={label} onChange={(e) => setLabel(e.target.value)} error={error} placeholder="e.g. Scholarship award letter" />
          <Button type="submit" icon={Plus}>Add document</Button>
        </form>
      </div>

      {pct === 100 && checklist.length > 0 && (
        <div className="notice notice-ok"><ClipboardCheck size={18} aria-hidden="true" /><p>Every document on your list is available.</p></div>
      )}
    </>
  );
}
