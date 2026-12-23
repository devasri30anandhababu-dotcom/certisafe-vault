import { Link } from 'react-router-dom';
import { Eye, Pencil, Trash2, FileText, FileImage, Building2, Calendar } from 'lucide-react';
import { ExpiryBadge } from './StatusBadge';
import { formatDate } from '../utils/dates';

function FileIcon({ certificate }) {
  const Icon = certificate.file?.type?.startsWith('image/') ? FileImage : FileText;
  return <span className="cert-icon"><Icon size={20} aria-hidden="true" /></span>;
}

export function CertificateCard({ certificate: c, onDelete }) {
  return (
    <article className="cert-card">
      <div className="cert-card-top">
        <FileIcon certificate={c} />
        <span className="tag">{c.category}</span>
      </div>
      <h3><Link to={`/certificates/${c.id}`}>{c.name}</Link></h3>
      <dl className="cert-meta">
        <div><dt><Building2 size={14} aria-label="Issuer" /></dt><dd>{c.issuer}</dd></div>
        <div><dt><Calendar size={14} aria-label="Issued" /></dt><dd>Issued {formatDate(c.issueDate)}</dd></div>
      </dl>
      <div className="cert-card-foot">
        <ExpiryBadge certificate={c} compact />
      </div>
      <div className="cert-actions">
        <Link to={`/certificates/${c.id}`} className="icon-btn" aria-label={`View ${c.name}`}><Eye size={17} /></Link>
        <Link to={`/certificates/${c.id}/edit`} className="icon-btn" aria-label={`Edit ${c.name}`}><Pencil size={17} /></Link>
        <button className="icon-btn danger" onClick={() => onDelete(c)} aria-label={`Delete ${c.name}`}><Trash2 size={17} /></button>
      </div>
    </article>
  );
}

export function CertificateTable({ certificates, onDelete }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th scope="col">Certificate</th>
            <th scope="col">Category</th>
            <th scope="col">Issued</th>
            <th scope="col">Expiry</th>
            <th scope="col"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {certificates.map((c) => (
            <tr key={c.id}>
              <td>
                <Link to={`/certificates/${c.id}`} className="table-title">{c.name}</Link>
                <div className="muted small">{c.issuer}</div>
              </td>
              <td><span className="tag">{c.category}</span></td>
              <td>{formatDate(c.issueDate)}</td>
              <td><ExpiryBadge certificate={c} /></td>
              <td>
                <div className="row-actions">
                  <Link to={`/certificates/${c.id}`} className="icon-btn" aria-label={`View ${c.name}`}><Eye size={17} /></Link>
                  <Link to={`/certificates/${c.id}/edit`} className="icon-btn" aria-label={`Edit ${c.name}`}><Pencil size={17} /></Link>
                  <button className="icon-btn danger" onClick={() => onDelete(c)} aria-label={`Delete ${c.name}`}><Trash2 size={17} /></button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
