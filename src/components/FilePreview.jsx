import { FileText, FileX2 } from 'lucide-react';
import useCertificateFile from '../hooks/useCertificateFile';
import { formatBytes } from '../utils/format';

export default function FilePreview({ certificate, height = 460 }) {
  const { file } = certificate;
  const { url, loading } = useCertificateFile(certificate.id, Boolean(file));

  if (!file) {
    return (
      <div className="preview-empty" style={{ minHeight: 220 }}>
        <FileX2 size={30} aria-hidden="true" />
        <strong>No file attached</strong>
        <p className="muted small">This is a sample record. Edit the certificate to attach a PDF, JPG or PNG.</p>
      </div>
    );
  }
  if (loading) return <div className="preview-empty skeleton" style={{ minHeight: 220 }} />;
  if (!url) {
    return (
      <div className="preview-empty" style={{ minHeight: 220 }}>
        <FileText size={30} aria-hidden="true" />
        <strong>Preview unavailable</strong>
        <p className="muted small">{file.name} ({formatBytes(file.size)}) was too large to keep in browser storage. Upload it again to preview it in this session.</p>
      </div>
    );
  }
  return file.type === 'application/pdf' ? (
    <iframe className="preview-frame" title={`Preview of ${file.name}`} src={url} style={{ height }} />
  ) : (
    <div className="preview-image"><img src={url} alt={`Preview of ${certificate.name}`} /></div>
  );
}
