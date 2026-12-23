import { useMemo, useState } from 'react';
import { expiryState } from '../utils/dates';

export const SORT_OPTIONS = [
  { value: 'added-desc', label: 'Recently added' },
  { value: 'added-asc', label: 'Oldest added' },
  { value: 'issue-desc', label: 'Issue date, newest' },
  { value: 'issue-asc', label: 'Issue date, oldest' },
  { value: 'expiry-asc', label: 'Expiry, soonest' },
  { value: 'name-asc', label: 'Name, A to Z' },
];

export const STATUS_OPTIONS = [
  { value: 'all', label: 'All expiry states' },
  { value: 'valid', label: 'Valid' },
  { value: 'expiring', label: 'Expiring in 30 days' },
  { value: 'expired', label: 'Expired' },
  { value: 'none', label: 'No expiry' },
];

export default function useCertificateFilters(certificates) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [issuer, setIssuer] = useState('all');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState('added-desc');

  const issuers = useMemo(() => [...new Set(certificates.map((c) => c.issuer))].sort(), [certificates]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = certificates.filter((c) => {
      if (q) {
        const hay = `${c.name} ${c.issuer || ''} ${c.certificateId || ''} ${c.holder || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (category !== 'all' && c.category !== category) return false;
      if (issuer !== 'all' && c.issuer !== issuer) return false;
      const ex = expiryState(c).key;
      if (status === 'expiring') return ['soon7', 'soon15', 'soon30'].includes(ex);
      if (status === 'expired') return ex === 'expired';
      if (status === 'valid') return ex === 'valid';
      if (status === 'none') return ex === 'none';
      return true;
    });
    const far = '9999-12-31';
    const sorters = {
      'added-desc': (a, b) => b.createdAt.localeCompare(a.createdAt),
      'added-asc': (a, b) => a.createdAt.localeCompare(b.createdAt),
      'issue-desc': (a, b) => b.issueDate.localeCompare(a.issueDate),
      'issue-asc': (a, b) => a.issueDate.localeCompare(b.issueDate),
      'expiry-asc': (a, b) => (a.expiryDate || far).localeCompare(b.expiryDate || far),
      'name-asc': (a, b) => a.name.localeCompare(b.name),
    };
    return [...list].sort(sorters[sort]);
  }, [certificates, query, category, issuer, status, sort]);

  const active = query || category !== 'all' || issuer !== 'all' || status !== 'all';
  const reset = () => { setQuery(''); setCategory('all'); setIssuer('all'); setStatus('all'); };

  return { query, setQuery, category, setCategory, issuer, setIssuer, status, setStatus, sort, setSort, issuers, results, active, reset };
}
