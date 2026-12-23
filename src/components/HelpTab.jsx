// Replace with the administrator's real address.
const ADMIN_EMAIL = 'admin@example.com';

export default function HelpTab() {
  return (
    <div className="narrow stack">
      <h2>Help</h2>
      <p>Having trouble? Email the administrator and describe what happened. Do not attach ID documents or share your password.</p>
      <a className="btn btn-primary btn-md" href={`mailto:${ADMIN_EMAIL}?subject=CertiSafe%20help`}>Email the administrator</a>
      <p className="muted small">{ADMIN_EMAIL}</p>
    </div>
  );
}
