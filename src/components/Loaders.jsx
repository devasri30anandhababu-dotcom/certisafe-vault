import { Loader2 } from 'lucide-react';

export function PageLoader({ label = 'Loading' }) {
  return (
    <div className="page-loader" role="status">
      <Loader2 size={26} className="spin" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function Skeleton({ height = 16, width = '100%' }) {
  return <div className="skeleton" style={{ height, width }} aria-hidden="true" />;
}

export function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Loading dashboard">
      <div className="stat-grid">
        {[0, 1, 2, 3].map((i) => <div key={i} className="panel"><Skeleton width="50%" /><div style={{ height: 14 }} /><Skeleton height={32} width="35%" /></div>)}
      </div>
      <div className="panel" style={{ marginTop: 20 }}><Skeleton width="30%" /><div style={{ height: 16 }} /><Skeleton height={80} /></div>
    </div>
  );
}
