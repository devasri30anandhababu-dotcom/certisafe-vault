import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

function Wrapper({ id, label, error, hint, optional, children }) {
  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      {label && (
        <label htmlFor={id}>
          {label}
          {optional && <span className="optional"> (optional)</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="field-hint" id={`${id}-hint`}>{hint}</p>}
      {error && <p className="field-error" id={`${id}-err`} role="alert">{error}</p>}
    </div>
  );
}

const aria = (id, error, hint) => ({
  'aria-invalid': error ? 'true' : undefined,
  'aria-describedby': error ? `${id}-err` : hint ? `${id}-hint` : undefined,
});

export function TextField({ label, error, hint, optional, icon: Icon, ...props }) {
  const id = useId();
  return (
    <Wrapper id={id} label={label} error={error} hint={hint} optional={optional}>
      <div className={`input-wrap ${Icon ? 'with-icon' : ''}`}>
        {Icon && <Icon size={17} className="input-icon" aria-hidden="true" />}
        <input id={id} className="input" {...aria(id, error, hint)} {...props} />
      </div>
    </Wrapper>
  );
}

export function PasswordField({ label, error, hint, ...props }) {
  const id = useId();
  const [show, setShow] = useState(false);
  return (
    <Wrapper id={id} label={label} error={error} hint={hint}>
      <div className="input-wrap with-action">
        <input id={id} className="input" type={show ? 'text' : 'password'} {...aria(id, error, hint)} {...props} />
        <button type="button" className="input-action" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}>
          {show ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
    </Wrapper>
  );
}

export function SelectField({ label, error, hint, options, placeholder, optional, ...props }) {
  const id = useId();
  return (
    <Wrapper id={id} label={label} error={error} hint={hint} optional={optional}>
      <select id={id} className="input select" {...aria(id, error, hint)} {...props}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => {
          const opt = typeof o === 'string' ? { value: o, label: o } : o;
          return <option key={opt.value} value={opt.value}>{opt.label}</option>;
        })}
      </select>
    </Wrapper>
  );
}

export function TextArea({ label, error, hint, optional, ...props }) {
  const id = useId();
  return (
    <Wrapper id={id} label={label} error={error} hint={hint} optional={optional}>
      <textarea id={id} className="input textarea" rows={4} {...aria(id, error, hint)} {...props} />
    </Wrapper>
  );
}

export function Toggle({ checked, onChange, label, description }) {
  const id = useId();
  return (
    <div className="toggle-row">
      <div>
        <label htmlFor={id} className="toggle-label">{label}</label>
        {description && <p className="muted small">{description}</p>}
      </div>
      <button id={id} type="button" role="switch" aria-checked={checked} className={`switch ${checked ? 'on' : ''}`} onClick={() => onChange(!checked)}>
        <span />
      </button>
    </div>
  );
}
