import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, KeyRound, UserCog, LogOut, Download, Trash2 } from 'lucide-react';
import HelpTab from '../components/HelpTab';
import PageHeader from '../components/PageHeader';
import Tabs from '../components/Tabs';
import Button from '../components/Button';
import { TextField, PasswordField, TextArea, Toggle, SelectField } from '../components/Field';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import { changePassword } from '../services/authService';
import { validateEmail, validatePassword } from '../utils/validators';
import { initials } from '../utils/format';
import { formatDate } from '../utils/dates';
import useDocumentTitle from '../hooks/useDocumentTitle';

function ProfileTab() {
  const { user, updateProfile } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ name: user.name, email: user.email, phone: user.phone || '', location: user.location || '', about: user.about || '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const errs = { name: form.name.trim().length < 2 ? 'Enter your full name.' : '', email: validateEmail(form.email) };
    setErrors(errs);
    if (errs.name || errs.email) return;
    setSaving(true);
    try {
      await updateProfile({ ...form, name: form.name.trim(), email: form.email.trim() });
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="stack">
      <div className="profile-head">
        <span className="avatar avatar-lg">{initials(user.name)}</span>
        <div><strong>{user.name}</strong><p className="muted small">Member since {formatDate(new Date(user.createdAt))}</p></div>
      </div>
      <div className="two-col">
        <TextField label="Full name" value={form.name} onChange={set('name')} error={errors.name} />
        <TextField label="Email" type="email" value={form.email} onChange={set('email')} error={errors.email} />
      </div>
      <div className="two-col">
        <TextField label="Phone" optional value={form.phone} onChange={set('phone')} />
        <TextField label="Location" optional value={form.location} onChange={set('location')} />
      </div>
      <TextArea label="About" optional rows={3} value={form.about} onChange={set('about')} maxLength={200} />
      <div className="form-actions"><Button type="submit" loading={saving}>Save changes</Button></div>
    </form>
  );
}

function SecurityTab() {
  const { user } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const errs = {
      current: form.current ? '' : 'Enter your current password.',
      next: validatePassword(form.next) || (form.next === form.current ? 'Choose a password you have not used here.' : ''),
      confirm: form.confirm === form.next ? '' : 'Passwords do not match.',
    };
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) return;
    setSaving(true);
    try {
      await changePassword(user.id, form.current, form.next);
      setForm({ current: '', next: '', confirm: '' });
      toast.success('Password changed.');
    } catch (err) {
      setErrors({ current: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="stack narrow">
      <PasswordField label="Current password" autoComplete="current-password" value={form.current} onChange={set('current')} error={errors.current} />
      <PasswordField label="New password" autoComplete="new-password" value={form.next} onChange={set('next')} error={errors.next} hint="At least 8 characters with upper case, lower case and a number." />
      <PasswordField label="Confirm new password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} />
      <div className="form-actions"><Button type="submit" loading={saving}>Change password</Button></div>
    </form>
  );
}

function AccountTab() {
  const { user, logout, deleteAccount } = useAuth();
  const { certificates, checklist, settings, updateSettings } = useData();
  const toast = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();

  const exportData = () => {
    const payload = { exportedAt: new Date().toISOString(), account: { name: user.name, email: user.email }, certificates, checklist };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'certisafe-export.json';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Export downloaded. Files are not included, only records.');
  };

  const onLogout = async () => { await logout(); toast.info('You have been logged out.'); navigate('/login'); };

  const onDelete = async () => {
    const ok = await confirm({
      title: 'Delete your account?',
      message: 'Your profile, certificates and attached files will be permanently removed from this browser. This cannot be undone.',
      confirmLabel: 'Delete account',
      tone: 'danger',
    });
    if (!ok) return;
    await deleteAccount();
    toast.success('Your account was deleted.');
    navigate('/');
  };

  return (
    <div className="narrow stack-lg">
      <SelectField label="Default certificate view" value={settings.preferences.defaultView} onChange={(e) => updateSettings({ preferences: { ...settings.preferences, defaultView: e.target.value } }).then(() => toast.success('Preference saved.'))} options={[{ value: 'grid', label: 'Grid' }, { value: 'list', label: 'List' }]} />
      <div className="row-card">
        <div><strong>Export your data</strong><p className="muted small">Download your certificate records as a JSON file.</p></div>
        <Button variant="secondary" icon={Download} onClick={exportData}>Export</Button>
      </div>
      <div className="row-card">
        <div><strong>Log out</strong><p className="muted small">End your session on this device.</p></div>
        <Button variant="secondary" icon={LogOut} onClick={onLogout}>Log out</Button>
      </div>
      <div className="row-card danger-zone">
        <div><strong>Delete account</strong><p className="muted small">Permanently remove your account and every certificate.</p></div>
        <Button variant="danger" icon={Trash2} onClick={onDelete}>Delete account</Button>
      </div>
    </div>
  );
}

export default function Settings() {
  useDocumentTitle('Settings');
  const { loading } = useData();
  const [tab, setTab] = useState('profile');
  return (
    <>
      <PageHeader title="Profile and settings" />
      <div className="panel panel-flush">
        <Tabs label="Settings sections" value={tab} onChange={setTab} tabs={[
          { value: 'profile', label: 'Profile', icon: User },
          { value: 'security', label: 'Password', icon: KeyRound },
          { value: 'account', label: 'Account', icon: UserCog },
          { value: 'help', label: 'Help', icon: User },
        ]} />
        <div className="panel-pad">
          {tab === 'help' && <HelpTab />}
          {tab === 'profile' && <ProfileTab />}
          {tab === 'security' && <SecurityTab />}
          {!loading && tab === 'account' && <AccountTab />}
        </div>
      </div>
    </>
  );
}
