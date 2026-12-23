import { Link } from 'react-router-dom';
import { LayoutGrid, List, Search, Plus, FolderOpen, SearchX, X } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import Button from '../components/Button';
import EmptyState from '../components/EmptyState';
import { SelectField } from '../components/Field';
import { CertificateCard, CertificateTable } from '../components/CertificateItems';
import { PageLoader } from '../components/Loaders';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import useCertificateFilters, { SORT_OPTIONS, STATUS_OPTIONS } from '../hooks/useCertificateFilters';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { CATEGORIES } from '../utils/constants';

export default function Certificates() {
  useDocumentTitle('My certificates');
  const { certificates, loading, removeCertificate, settings, updateSettings } = useData();
  const toast = useToast();
  const confirm = useConfirm();
  const view = settings?.preferences?.defaultView || 'grid';
  const setView = (v) => updateSettings({ preferences: { ...settings.preferences, defaultView: v } });
  const f = useCertificateFilters(certificates);

  const onDelete = async (c) => {
    const ok = await confirm({
      title: 'Delete this certificate?',
      message: `“${c.name}” and its attached file will be permanently removed. This cannot be undone.`,
      confirmLabel: 'Delete certificate',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await removeCertificate(c.id);
      toast.success('Certificate deleted.');
    } catch (e) {
      toast.error(e.message);
    }
  };

  if (loading) return <PageLoader label="Loading certificates" />;

  return (
    <>
      <PageHeader
        title="My certificates"
        description={`${certificates.length} saved`}
      />

      {certificates.length === 0 ? (
        <div className="panel">
          <EmptyState icon={FolderOpen} title="No certificates saved">
            Upload a PDF or image to start building your vault.
          </EmptyState>
        </div>
      ) : (
        <>
          <div className="toolbar">
            <div className="search">
              <Search size={17} aria-hidden="true" />
              <input type="search" value={f.query} onChange={(e) => f.setQuery(e.target.value)} placeholder="Search by certificate name" aria-label="Search by certificate name" />
              {f.query && <button className="icon-btn" onClick={() => f.setQuery('')} aria-label="Clear search"><X size={15} /></button>}
            </div>
            <div className="view-toggle" role="group" aria-label="Layout">
              <button className={view === 'grid' ? 'active' : ''} onClick={() => setView('grid')} aria-pressed={view === 'grid'} aria-label="Grid view"><LayoutGrid size={17} /></button>
              <button className={view === 'list' ? 'active' : ''} onClick={() => setView('list')} aria-pressed={view === 'list'} aria-label="List view"><List size={17} /></button>
            </div>
          </div>

          <div className="filters">
            <SelectField label="Category" value={f.category} onChange={(e) => f.setCategory(e.target.value)} options={[{ value: 'all', label: 'All categories' }, ...CATEGORIES]} />
            <SelectField label="Issuer" value={f.issuer} onChange={(e) => f.setIssuer(e.target.value)} options={[{ value: 'all', label: 'All issuers' }, ...f.issuers]} />
            <SelectField label="Expiry" value={f.status} onChange={(e) => f.setStatus(e.target.value)} options={STATUS_OPTIONS} />
            <SelectField label="Sort by" value={f.sort} onChange={(e) => f.setSort(e.target.value)} options={SORT_OPTIONS} />
          </div>

          <p className="result-count" aria-live="polite">
            Showing {f.results.length} of {certificates.length}
            {f.active && <button className="link small" onClick={f.reset}>Clear filters</button>}
          </p>

          {f.results.length === 0 ? (
            <div className="panel"><EmptyState icon={SearchX} title="No certificates match" action={<Button variant="secondary" onClick={f.reset}>Clear filters</Button>}>Try a different name, or remove a filter.</EmptyState></div>
          ) : view === 'grid' ? (
            <div className="cert-grid">{f.results.map((c) => <CertificateCard key={c.id} certificate={c} onDelete={onDelete} />)}</div>
          ) : (
            <CertificateTable certificates={f.results} onDelete={onDelete} />
          )}
        </>
      )}
    </>
  );
}
