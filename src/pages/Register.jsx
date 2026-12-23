import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, User } from 'lucide-react';
import { TextField, PasswordField } from '../components/Field';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { validateEmail, validatePassword, passwordStrength } from '../utils/validators';
import useDocumentTitle from '../hooks/useDocumentTitle';

const STRENGTH = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'];

export default function Register() {
  useDocumentTitle('Create account');
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', agree: false });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const strength = passwordStrength(form.password);

  const onSubmit = async (e) => {
    e.preventDefault();
    const errs = {
      name: form.name.trim().length < 2 ? 'Enter your full name.' : '',
      email: validateEmail(form.email),
      password: validatePassword(form.password),
      confirm: form.confirm !== form.password ? 'Passwords do not match.' : '',
      agree: form.agree ? '' : 'Accept the terms to continue.',
    };
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) return;
    setFormError('');
    setLoading(true);
    try {
      await register(form);
      toast.success('Account created. Add your first certificate.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setFormError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <h1>Create your account</h1>
      <p className="muted auth-intro">It takes a minute, and you can add certificates straight away.</p>
      {formError && <div className="form-alert" role="alert">{formError}</div>}
      <form onSubmit={onSubmit} noValidate className="stack">
        <TextField label="Full name" icon={User} autoComplete="name" value={form.name} onChange={set('name')} error={errors.name} />
        <TextField label="Email" type="email" icon={Mail} autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} placeholder="you@example.com" />
        <div>
          <PasswordField label="Password" autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} hint="At least 8 characters with upper case, lower case and a number." />
          {form.password && (
            <div className="strength" aria-live="polite">
              <div className="strength-bars">{[1, 2, 3, 4].map((n) => <i key={n} className={strength >= n ? `on s${strength}` : ''} />)}</div>
              <span className="small muted">{STRENGTH[strength]}</span>
            </div>
          )}
        </div>
        <PasswordField label="Confirm password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} />
        <div className={`check ${errors.agree ? 'has-error' : ''}`}>
          <label><input type="checkbox" checked={form.agree} onChange={set('agree')} /> I understand this is a demo and my data is stored in this browser only.</label>
          {errors.agree && <p className="field-error" role="alert">{errors.agree}</p>}
        </div>
        <Button type="submit" size="lg" loading={loading} className="full">Create account</Button>
      </form>
      <p className="auth-switch">Already registered? <Link to="/login" className="link">Log in</Link></p>
    </>
  );
}
