import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import Logo from '../components/Logo';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';

const NAV = [
  { href: '#features', label: 'Features' },
  { href: '#how', label: 'How it works' },
  { href: '#security', label: 'Security' },
];

export default function PublicLayout() {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();

  return (
    <div className="public">
      <header className="site-header">
        <div className="container site-header-inner">
          <Logo />
          <nav className={`site-nav ${open ? 'open' : ''}`} aria-label="Main">
            {NAV.map((n) => <a key={n.href} href={n.href} onClick={() => setOpen(false)}>{n.label}</a>)}
            <div className="site-nav-cta">
              {user ? (
                <Button to="/dashboard" size="sm">Open dashboard</Button>
              ) : (
                <>
                  <Button to="/register" size="sm">Get started</Button>
                </>
              )}
            </div>
          </nav>
          <button className="icon-btn menu-btn" onClick={() => setOpen((o) => !o)} aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}>
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>
      <main><Outlet /></main>
      <footer className="site-footer">
        <div className="container footer-inner">
          <div>
            <Logo light />
            <p>Personal certificate management, built to be backed by issuer confirmation.</p>
          </div>
          <div className="footer-links">
            <Link to="/register">Create account</Link>
            <Link to="/forgot-password">Forgot password</Link>
          </div>
        </div>
        <div className="container footer-note">This frontend is a demo. Data stays in your browser until the backend is connected.</div>
      </footer>
    </div>
  );
}
