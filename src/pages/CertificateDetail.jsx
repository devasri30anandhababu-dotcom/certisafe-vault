import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2, Download, FileSearch } from 'lucide-react';
import Button from '../components/Button';
import FilePreview from '../components/FilePreview';
import EmptyState from '../components/EmptyState';
import { ExpiryBadge } from '../components/StatusBadge';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import useCertificateFile from '../hooks/useCertificateFile';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { formatDate, formatRelative } from '../utils/dates';
import { formatBytes } from '../utils/format';

export default function CertificateDetail() {
  const { id } = useParams();
  const { certificates, loading, removeCertificate } = useData();
  const toast = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const cert = certificates.find((c) => c.id === id);
  const { url } = useCertificateFile(id, Boolean(cert?.file));
  useDocumentTitle(cert?.name || 'Certificate');

  if (loading) return null;
  if (!cert) {
    return (
      <div className="panel">
        <EmptyState icon={FileSearch} title="Certificate not found" action={<Button to="/certificates" variant="secondary">Back to certificates</Button>}>
          It may have been deleted.
        </EmptyState>
      </div>
    );
  }

  const onDelete = async () => {
    const ok = await confirm({ title: 'Delete this certificate?', message: `“${cert.name}” and its attached file will be permanently removed.`, confirmLabel: 'Delete certificate', tone: 'danger' });
    if (!ok) return;
    await removeCertificate(cert.id);
    toast.success('Certificate deleted.');
    navigate('/certificates');
  };

  const rows = [
    ['Holder name', cert.holder || 'Not provided'],
    ['Issuing organization', cert.issuer],
    ['Category', cert.category],
    ['Certificate ID', cert.certificateId],
    ['Issue date', formatDate(cert.issueDate)],
    ['Expiry date', cert.expiryDate ? formatDate(cert.expiryDate) : 'No expiry'],
    ['Added', formatRelative(cert.createdAt)],
  ];

  return (
    <>
      <Link to="/certificates" className="back-link"><ArrowLeft size={16} aria-hidden="true" />My certificates</Link>
      <header className="page-header">
        <div>
          <h1>{cert.name}</h1>
          <div className="badge-row"><span className="tag">{cert.category}</span><ExpiryBadge certificate={cert} /></div>
        </div>
        <div className="page-actions">
          {url && <a className="btn btn-secondary btn-md" href={url} download={cert.file.name}><Download size={16} aria-hidden="true" />Download</a>}
          <Button to={`/certificates/${cert.id}/edit`} variant="secondary" icon={Pencil}>Edit</Button>
          <Button variant="danger-ghost" icon={Trash2} onClick={onDelete}>Delete</Button>
        </div>
      </header>

      <div className="detail-grid">
        <section className="panel">
          <h2>Document</h2>
          <FilePreview certificate={cert} />
          {cert.file && <p className="muted small file-meta">{cert.file.name}, {formatBytes(cert.file.size)}</p>}
        </section>

        <div className="stack-lg">
          <section className="panel">
            <h2>Details</h2>
            <dl className="detail-list">
              {rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
            {cert.description && <p className="detail-desc">{cert.description}</p>}
          </section>
        </div>
      </div>
    </>
  );
}
