import Button from '../components/Button';
import Logo from '../components/Logo';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function NotFound() {
  useDocumentTitle('Page not found');
  return (
    <div className="not-found">
      <Logo />
      <h1>This page doesn’t exist</h1>
      <p className="muted">The link may be broken, or the page may have moved.</p>
      <div className="btn-row"><Button to="/dashboard">Go to dashboard</Button><Button to="/" variant="secondary">Back to home</Button></div>
    </div>
  );
}
