import { Outlet } from 'react-router-dom';
import VaultArt from '../components/VaultArt';
import Logo from '../components/Logo';

export default function AuthLayout() {
  return (
    <div className="auth">
      <aside className="auth-side">
        <Logo light />
        <div>
          <VaultArt />
          <p className="auth-quote">Your certificates, locked away and easy to find.</p>
          <p className="auth-sub">Store every document in one place, track expiry dates and share proof when asked.</p>
        </div>
        <small>CertiSafe demo build. Data is stored in this browser only.</small>
      </aside>
      <main className="auth-main">
        <div className="auth-card"><Outlet /></div>
      </main>
    </div>
  );
}
