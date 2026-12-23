import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, UploadCloud, FileText, FileImage, X, Hash, Building2 } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import Button from '../components/Button';
import ProgressBar from '../components/ProgressBar';
import { TextField, SelectField, TextArea } from '../components/Field';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { ACCEPTED_TYPES, ACCEPTED_EXTENSIONS, CATEGORIES, MAX_FILE_MB } from '../utils/constants';
import { validateCertificate } from '../utils/validators';
import { formatBytes } from '../utils/format';

const EMPTY = { name: '', issuer: '', category: '', issueDate: '', expiryDate: '', certificateId: '', description: '', noExpiry: false, holder: '' };

export default function CertificateForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const { certificates, loading, addCertificate, editCertificate } = useData();
  const toast = useToast();
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const existing = certificates.find((c) => c.id === id);
  useDocumentTitle(editing ? 'Edit certificate' : 'Upload certificate');

  const [values, setValues] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [errors, setErrors] = useState({});
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(null);
  const [saving, setSaving] = useState(false);
  const [thumb, setThumb] = useState('');

  useEffect(() => {
    if (existing) {
      const { name = '', issuer = '', category = '', issueDate = '', expiryDate = '', certificateId = '', description = '', noExpiry, holder = '' } = existing;
      setValues({ name, issuer, category, issueDate, expiryDate: expiryDate || '', certificateId, description: description || '', noExpiry: !!noExpiry, holder: holder || '' });
    }
  }, [existing?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (file && file.type.startsWith('image/')) {
      const u = URL.createObjectURL(file);
      setThumb(u);
      return () => URL.revokeObjectURL(u);
    }
    setThumb('');
    return undefined;
  }, [file]);

  if (editing && !loading && !existing) {
    return <div className="panel"><p>This certificate no longer exists.</p><Button to="/certificates" variant="secondary">Back to certificates</Button></div>;
  }

  const set = (k) => (e) => setValues((v) => ({ ...v, [k]: e.target.value }));

  const pickFile = (f) => {
    if (!f) return;
    if (!ACCEPTED_TYPES.includes(f.type)) { setFileError('Only PDF, JPG and PNG files are supported.'); return; }
    if (f.size > MAX_FILE_MB * 1024 * 1024) { setFileError(`This file is ${formatBytes(f.size)}. The limit is ${MAX_FILE_MB} MB.`); return; }
    setFileError('');
    setFile(f);
    setErrors((e) => ({ ...e, file: undefined }));
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    pickFile(e.dataTransfer.files?.[0]);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const errs = validateCertificate(values, { hasFile: Boolean(file || existing?.file), requireFile: !editing });
    setErrors(errs);
    if (Object.keys(errs).length) {
      document.querySelector('[aria-invalid="true"], .dropzone.has-error')?.focus?.();
      return;
    }
    setSaving(true);
    setProgress(5);
    try {
      const onProgress = (p) => setProgress(p);
      const cert = editing
        ? await editCertificate(id, values, file, onProgress)
        : await addCertificate(values, file, onProgress);
      toast.success(editing ? 'Changes saved.' : 'Certificate added.');
      navigate(`/certificates/${cert.id}`);
    } catch (err) {
      toast.error(err.message);
      setProgress(null);
      setSaving(false);
    }
  };

  const FileIcon = file?.type === 'application/pdf' ? FileText : FileImage;

  return (
    <>
      <Link to={editing ? `/certificates/${id}` : '/certificates'} className="back-link"><ArrowLeft size={16} aria-hidden="true" />Back</Link>
      <PageHeader title={editing ? 'Edit certificate' : 'Upload a certificate'} description={editing ? 'Update the details or replace the file.' : 'Add the file, then fill in what is printed on it.'} />

      <form onSubmit={onSubmit} noValidate className="form-grid">
        <section className="panel">
          <h2>File {editing && <span className="optional">(optional, replaces the current file)</span>}</h2>
          <div
            className={`dropzone ${dragging ? 'drag' : ''} ${errors.file || fileError ? 'has-error' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), inputRef.current?.click())}
            aria-label="Choose a certificate file"
          >
            <input ref={inputRef} type="file" accept={ACCEPTED_EXTENSIONS} hidden onChange={(e) => { pickFile(e.target.files?.[0]); e.target.value = ''; }} />
            <UploadCloud size={30} aria-hidden="true" />
            <strong>Drag a file here, or choose one</strong>
            <span className="muted small">PDF, JPG or PNG, up to {MAX_FILE_MB} MB</span>
          </div>
          {(fileError || errors.file) && <p className="field-error" role="alert">{fileError || errors.file}</p>}

          {file && (
            <div className="file-chip">
              {thumb ? <img src={thumb} alt="" /> : <FileIcon size={22} aria-hidden="true" />}
              <div><strong>{file.name}</strong><span className="muted small">{formatBytes(file.size)}</span></div>
              <button type="button" className="icon-btn" onClick={() => setFile(null)} aria-label="Remove selected file"><X size={16} /></button>
            </div>
          )}
          {!file && existing?.file && <p className="muted small file-meta">Current file: {existing.file.name}</p>}

          {progress !== null && (
            <div className="upload-progress">
              <div className="between small"><span>{progress < 100 ? 'Saving' : 'Done'}</span><span>{progress}%</span></div>
              <ProgressBar value={progress} label="Upload progress" />
            </div>
          )}
        </section>

        <section className="panel">
          <h2>Details</h2>
          <div className="stack">
            <TextField label="Certificate name" value={values.name} onChange={set('name')} error={errors.name} placeholder="e.g. AWS Certified Cloud Practitioner" />
            <div className="two-col">
              <TextField label="Issuing organization" icon={Building2} value={values.issuer} onChange={set('issuer')} error={errors.issuer} />
              <SelectField label="Category" value={values.category} onChange={set('category')} error={errors.category} options={CATEGORIES} placeholder="Choose category" />
            </div>
            <div className="two-col">
              <TextField label="Issue date" type="date" value={values.issueDate} onChange={set('issueDate')} error={errors.issueDate} max={new Date().toISOString().slice(0, 10)} />
              <TextField label="Expiry date" type="date" optional value={values.expiryDate} onChange={set('expiryDate')} error={errors.expiryDate} min={values.issueDate || undefined} />
              <label className="small"><input type="checkbox" checked={values.noExpiry} disabled={!!values.expiryDate} onChange={(e) => setValues((v) => ({ ...v, noExpiry: e.target.checked }))} /> This certificate has no expiry</label>
            </div>
            <TextField label="Certificate holder name" value={values.holder} onChange={set('holder')} />
            <TextField label="Certificate ID" icon={Hash} value={values.certificateId} onChange={set('certificateId')} error={errors.certificateId} hint="The number or code printed on the certificate." />
            <TextArea label="Description" optional value={values.description} onChange={set('description')} maxLength={2000} hint={`${(values.description || '').length}/2000`} />
          </div>
          <div className="form-actions">
            <Button to={editing ? `/certificates/${id}` : '/certificates'} variant="ghost">Cancel</Button>
            <Button type="submit" loading={saving}>{editing ? 'Update Certificate' : 'Save Certificate'}</Button>
          </div>
        </section>
      </form>
    </>
  );
}
