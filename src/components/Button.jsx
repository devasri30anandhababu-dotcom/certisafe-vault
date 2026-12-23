import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

export default function Button({ variant = 'primary', size = 'md', to, loading = false, icon: Icon, children, className = '', disabled, ...rest }) {
  const cls = `btn btn-${variant} btn-${size} ${className}`;
  const content = (
    <>
      {loading ? <Loader2 size={16} className="spin" aria-hidden="true" /> : Icon && <Icon size={16} aria-hidden="true" />}
      {children}
    </>
  );
  if (to) return <Link to={to} className={cls} {...rest}>{content}</Link>;
  return (
    <button className={cls} disabled={disabled || loading} {...rest}>
      {content}
    </button>
  );
}
