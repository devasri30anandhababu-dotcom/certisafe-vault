import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getDraft, saveDraft, removeDraft } from '../utils/drafts';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Camera from '../components/Camera';
import PageHeader from '../components/PageHeader';
import Button from '../components/Button';
import { TextField, TextArea, SelectField } from '../components/Field';
import { useData } from '../context/DataContext';
import { USE_MOCK } from '../services/config';
import { useToast } from '../context/ToastContext';
import { readText, extract } from '../utils/scan';
import { CATEGORIES, ACCEPTED_TYPES, ACCEPTED_EXTENSIONS, MAX_FILE_MB } from '../utils/constants';

export default function Scan() {
  const { addCertificate } = useData();
  const toast = useToast();
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState(false);
  const [params] = useSearchParams();
  const { user } = useAuth();
  const draftId = useRef(params.get('draft') || crypto.randomUUID());

  useEffect(() => {
    getDraft(draftId.current).then((d) => {
      if (d?.userId === user.id) { setFile(d.file); setResult(d.result); }
    });
  }, [user.id]);

  // Every change is kept as a draft until the certificate is saved.
  useEffect(() => {
    if (file && result) saveDraft({ id: draftId.current, userId: user.id, file, result, at: Date.now() }).catch(() => setStatus('This browser could not save the draft.'));
  }, [file, result, user.id]);

  const scan = async (f) => {
    if (!f) return;
    if (!ACCEPTED_TYPES.includes(f.type) || f.size > MAX_FILE_MB * 1048576) return toast.error(`Choose a PDF, JPG or PNG up to ${MAX_FILE_MB} MB.`);
    draftId.current = crypto.randomUUID(); setReview(false); setFile(f); setResult(null); setBusy(true); setStatus('Scanning your document…');
    try {
      const text = await readText(f, (p) => setStatus(`Reading text: ${p}%`));
      setResult({ ...extract(text), text });
      setStatus('');
    } catch {
      setResult(extract(''));
      setStatus('The scan failed. Enter the details yourself.');
    }
    setBusy(false);
  };

  const v = result?.values;
  const set = (k) => (e) => setResult((r) => ({ ...r, values: { ...r.values, [k]: e.target.value } }));
  const add = async (e) => {
    e.preventDefault();
    if (!v.name.trim()) return toast.error('Enter a certificate title.');
    if (!USE_MOCK) {
      if (!v.issuer.trim()) return toast.error('Enter the issuing organization.');
      if (!v.issueDate) return toast.error('Enter the issue date.');
      if (!v.certificateId.trim()) return toast.error('Enter the certificate ID.');
    }
    if (!review) return setReview(true);
    setBusy(true);
    try {
      const cert = await addCertificate(v, file);
      await removeDraft(draftId.current);
      toast.success('Certificate saved.');
      navigate(`/certificates/${cert.id}`);
    } catch (err) {
      toast.error(err.message);
      setBusy(false);
    }
  };
  const missingHint = (val) => (val ? undefined : 'Not detected automatically — enter manually.');

  return (
    <>
      <PageHeader title="Add Certificate" description="Upload a PDF or image to extract details automatically, review them, and save." />
      <section className="panel stack narrow">
        <label className="dropzone">
          <strong>Choose a document</strong>
          <span className="muted small">PDF, JPG or PNG, up to {MAX_FILE_MB} MB. Read locally on this device.</span>
          <input type="file" accept={ACCEPTED_EXTENSIONS} onChange={(e) => scan(e.target.files[0])} disabled={busy} />
        </label>
        <Camera onCapture={scan} />
        <p role="status">{status}</p>
        {v && (
          <form onSubmit={add} className="stack">
            {review ? (
              <>
                <h2>Review before saving</h2>
                <dl className="detail-list">{[['Holder', v.holder], ['Title', v.name], ['Issuer', v.issuer], ['Category', v.category], ['Issued', v.issueDate], ['Expires', v.expiryDate || (v.noExpiry ? 'No expiry' : '')], ['Certificate ID', v.certificateId], ['Notes', v.description], ['File', file.name]].map(([k, val]) => <div key={k}><dt>{k}</dt><dd>{val || 'Not provided'}</dd></div>)}</dl>
                <Button type="button" variant="secondary" onClick={() => setReview(false)}>Make changes</Button>
                <Button type="submit" loading={busy}>Save Certificate</Button>
              </>
            ) : (
              <>
                <p>Detected: <strong>{result.type}</strong>. Review the extracted details below and fill in any missing fields before saving.</p>
                <TextField label="Certificate holder name" value={v.holder || ''} onChange={set('holder')} hint={missingHint(v.holder)} />
                <TextField label="Title" value={v.name} onChange={set('name')} hint={missingHint(v.name)} />
                <TextField label="Issuing organization" value={v.issuer} onChange={set('issuer')} hint={missingHint(v.issuer)} />
                <SelectField label="Category" value={v.category} onChange={set('category')} options={CATEGORIES.map((c) => ({ value: c, label: c }))} />
                <div className="two-col">
                  <TextField label="Issue date" type="date" value={v.issueDate} onChange={set('issueDate')} hint={missingHint(v.issueDate)} />
                  <TextField label="Expiry date" type="date" value={v.expiryDate} onChange={set('expiryDate')} hint={v.noExpiry ? 'No expiry detected.' : undefined} />
                </div>
                <TextField label="Certificate ID" value={v.certificateId} onChange={set('certificateId')} hint={missingHint(v.certificateId)} />
                <TextArea label="Extracted details and notes" rows={5} value={v.description} onChange={set('description')} />
                <label className="small"><input type="checkbox" checked={v.noExpiry} disabled={!!v.expiryDate} onChange={(e) => setResult((r) => ({ ...r, values: { ...r.values, noExpiry: e.target.checked } }))} /> No expiry</label>
                <Button type="submit">Review</Button>
                <Button to="/drafts" variant="ghost">Finish later</Button>
              </>
            )}
          </form>
        )}
      </section>
    </>
  );
}
