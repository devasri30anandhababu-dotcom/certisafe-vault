import { FolderLock, BellRing, ListChecks, ScanLine, ShieldCheck, Lock, Server } from 'lucide-react';
import Button from '../components/Button';
import Photos from '../components/Photos';
import VaultArt from '../components/VaultArt';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  { icon: FolderLock, title: 'One place for every certificate', text: 'Store PDFs and photos of marksheets, course certificates, licences and letters. Search by name, filter by issuer or category.' },
  { icon: ScanLine, title: 'Automatic detail extraction', text: 'Upload a PDF or image and local OCR extracts the title, holder, issuer, ID and dates for you to review before saving.' },
  { icon: BellRing, title: 'Expiry reminders before it is too late', text: 'See what expires in 30, 15 and 7 days, and what already has. Renewals stop being a surprise.' },
  { icon: ListChecks, title: 'A checklist of what you still need', text: 'Tick off standard documents, add your own, and see how complete your set is for an application.' },
];

const STEPS = [
  { title: 'Upload a certificate', text: 'Drop in a PDF, JPG or PNG and let local OCR read the details on your device.' },
  { title: 'Review and edit', text: 'Check the extracted fields, fix anything missing, and organize by category and issuer.' },
  { title: 'Save and manage', text: 'View, download, update and track expiry dates from your personal vault anytime.' },
];

export default function Landing() {
  useDocumentTitle('');
  const { user } = useAuth();
  const primary = user ? { to: '/dashboard', label: 'Open dashboard' } : { to: '/register', label: 'Get Started' };

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <h1>Your Certificates. Securely Stored. Always Ready.</h1>
            <p className="lead">Manage, organize, and download your personal digital certificates from one secure place.</p>
            <div className="hero-cta">
              <Button to={primary.to} size="lg">{primary.label}</Button>
            </div>
          </div>
          <VaultArt />
        </div>
      </section>

      <Photos />

      <section className="section" id="features">
        <div className="container">
          <div className="section-head">
            <h2>Built around what you actually do with certificates</h2>
            <p className="muted">You upload them once. You look for them under pressure, with a deadline. CertiSafe is designed for that second moment.</p>
          </div>
          <ul className="feature-list">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <Icon size={22} aria-hidden="true" />
                <div><h3>{title}</h3><p className="muted">{text}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section section-tint" id="how">
        <div className="container">
          <div className="section-head"><h2>How it works</h2></div>
          <ol className="steps">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <span className="step-no">{i + 1}</span>
                <h3>{s.title}</h3>
                <p className="muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section section-navy" id="security">
        <div className="container">
          <div className="section-head"><h2>Security and privacy</h2><p>What the product is designed to do, and what this demo does today.</p></div>
          <ul className="security-grid">
            <li><Lock size={20} aria-hidden="true" /><h3>Protected accounts</h3><p>Spring Security with stateless JWT sessions and BCrypt-hashed passwords protects your vault.</p></li>
            <li><Server size={20} aria-hidden="true" /><h3>Private by default</h3><p>Your certificates and uploaded files are accessible only to your signed-in account.</p></li>
            <li><ShieldCheck size={20} aria-hidden="true" /><h3>Delete means delete</h3><p>Removing a certificate removes its file and record. You can delete your whole account from Settings.</p></li>
          </ul>
        </div>
      </section>

      <section className="section"><div className="container stack">
        <h2>{user ? 'Back to your certificates' : 'Already have an account?'}</h2>
        <div className="hero-cta"><Button to={user ? '/dashboard' : '/login'} size="lg">{user ? 'Open dashboard' : 'Login'}</Button></div>
      </div></section>
    </>
  );
}
