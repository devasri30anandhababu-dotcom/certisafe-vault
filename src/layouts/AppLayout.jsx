import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, FileText, PlusCircle, BellRing, ClipboardCheck, History, Landmark, Menu, X, LogOut, Settings } from 'lucide-react';
import Logo from '../components/Logo';
import { upcoming } from '../utils/exams';
import { useAuth } from '../context/AuthContext';

const MAIN = [
  ['/dashboard', 'Dashboard', LayoutDashboard],
  ['/certificates', 'My Certificates', FileText],
  ['/certificates/new', 'Add Certificate', PlusCircle],
  ['/reminders', 'Reminders', BellRing],
  ['/checklist', 'Checklist', ClipboardCheck],
  ['/history', 'Activity', History],
];
const MORE = [['/drafts', 'Drafts'], ['/modify', 'Manage certificates'], ['/apply', 'Apply'], ['/exams', 'My exams']];

export default function AppLayout() {
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(false);
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const soon = upcoming(user.id);

  useEffect(() => { setOpen(false); setMore(false); window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => {
    if (window.Notification?.permission !== 'granted') return;
    upcoming(user.id).forEach((e) => {
      const seen = `certisafe.notified.${e.id}.${new Date().toDateString()}`;
      if (!localStorage.getItem(seen)) { new Notification(`Upcoming exam: ${e.name}`, { body: e.date }); localStorage.setItem(seen, '1'); }
    });
  }, [user.id]);
  // Sign out after 10 idle minutes.
  useEffect(() => {
    let timer;
    const reset = () => { clearTimeout(timer); timer = setTimeout(logout, 600000); };
    const events = ['pointerdown', 'keydown', 'scroll'];
    events.forEach((n) => window.addEventListener(n, reset));
    reset();
    return () => { clearTimeout(timer); events.forEach((n) => window.removeEventListener(n, reset)); };
  }, [logout]);

  return (
    <div>
      <header className="appbar">
        <Logo to="/dashboard" light />
        <button className="icon-btn appbar-menu" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>{open ? <X size={20} /> : <Menu size={20} />}</button>
        <nav className={open ? 'open' : ''}>
          {MAIN.map(([to, label, Icon]) => <NavLink key={to} to={to} end={to === '/certificates'}><Icon size={16} aria-hidden="true" />{label}</NavLink>)}
          <div className="more">
            <button type="button" onClick={() => setMore(!more)} aria-expanded={more}>More ▾</button>
            {more && <div className="more-menu">{MORE.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}</div>}
          </div>
          <NavLink to="/settings" className="push"><Settings size={16} aria-hidden="true" />{user.name}</NavLink>
          <button type="button" onClick={logout}><LogOut size={16} aria-hidden="true" />Log out</button>
        </nav>
      </header>
      <main className="content" id="main">
        {soon.map((e) => <p key={e.id} className="notice" role="status">Upcoming exam: {e.name} on {e.date}</p>)}
        <Outlet />
      </main>
    </div>
  );
}
