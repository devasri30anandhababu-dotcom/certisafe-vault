import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Sparkles } from 'lucide-react';
import { TextField, PasswordField } from '../components/Field';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { validateEmail } from '../utils/validators';
import { DEMO_ACCOUNT } from '../utils/constants';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function Login() {
  useDocumentTitle('Log in');
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (creds) => {
    setFormError('');
    setLoading(true);
    try {
      await login(creds);
      toast.success('Welcome back.');
      navigate(location.state?.from || '/dashboard', { replace: true });
    } catch (err) {
      setFormError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    const errs = {
      email: validateEmail(form.email),
      password: form.password ? '' : 'Enter your password.',
    };
    setErrors(errs);
    if (errs.email || errs.password) return;
    submit(form);
  };

  return (
    <>
      <h1>Log in</h1>
      <p className="muted auth-intro">Welcome back. Your certificates are where you left them.</p>
      {formError && <div className="form-alert" role="alert">{formError}</div>}
      <form onSubmit={onSubmit} noValidate className="stack">
        <TextField label="Email" type="email" autoComplete="email" icon={Mail} value={form.email} onChange={set('email')} error={errors.email} placeholder="you@example.com" />
        <PasswordField label="Password" autoComplete="current-password" value={form.password} onChange={set('password')} error={errors.password} />
        <div className="between">
          <span />
          <Link to="/forgot-password" className="link small">Forgot password?</Link>
        </div>
        <Button type="submit" size="lg" loading={loading} className="full">Log in</Button>
      </form>
      <div className="divider"><span>or</span></div>
      <Button variant="secondary" className="full" icon={Sparkles} disabled={loading} onClick={() => submit(DEMO_ACCOUNT)}>Try the demo account</Button>
      <p className="auth-switch">New to CertiSafe? <Link to="/register" className="link">Create an account</Link></p>
    </>
  );
}
