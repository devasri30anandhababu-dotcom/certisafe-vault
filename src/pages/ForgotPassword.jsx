import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, MailCheck } from 'lucide-react';
import { TextField } from '../components/Field';
import Button from '../components/Button';
import { requestPasswordReset } from '../services/authService';
import { validateEmail } from '../utils/validators';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function ForgotPassword() {
  useDocumentTitle('Reset password');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    const err = validateEmail(email);
    setError(err);
    if (err) return;
    setLoading(true);
    await requestPasswordReset(email);
    setLoading(false);
    setSent(true);
  };

  if (sent) {
    return (
      <div className="stack">
        <div className="success-icon"><MailCheck size={28} aria-hidden="true" /></div>
        <h1>Check your email</h1>
        <p className="muted">If an account exists for <strong>{email}</strong>, a reset link will arrive shortly. In this demo no email is actually sent.</p>
        <Button to="/login" variant="secondary" icon={ArrowLeft}>Back to log in</Button>
      </div>
    );
  }

  return (
    <>
      <h1>Reset your password</h1>
      <p className="muted auth-intro">Enter your account email and we’ll send a link to choose a new password.</p>
      <form onSubmit={onSubmit} noValidate className="stack">
        <TextField label="Email" type="email" icon={Mail} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={error} placeholder="you@example.com" />
        <Button type="submit" size="lg" loading={loading} className="full">Send reset link</Button>
      </form>
      <p className="auth-switch"><Link to="/login" className="link">Back to log in</Link></p>
    </>
  );
}
