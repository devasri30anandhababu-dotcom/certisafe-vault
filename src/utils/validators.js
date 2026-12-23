const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEmail(v) {
  if (!v.trim()) return 'Enter your email address.';
  if (!EMAIL_RE.test(v.trim())) return 'Enter a valid email, like name@example.com.';
  return '';
}

export function validatePassword(v) {
  if (!v) return 'Enter a password.';
  if (v.length < 8) return 'Use at least 8 characters.';
  if (!/[A-Z]/.test(v) || !/[a-z]/.test(v) || !/\d/.test(v)) return 'Include an uppercase letter, a lowercase letter and a number.';
  return '';
}

export function passwordStrength(v) {
  let score = 0;
  if (v.length >= 8) score++;
  if (/[A-Z]/.test(v) && /[a-z]/.test(v)) score++;
  if (/\d/.test(v)) score++;
  if (/[^A-Za-z0-9]/.test(v) || v.length >= 12) score++;
  return score; // 0-4
}

export function validateCertificate(values, { hasFile, requireFile }) {
  const e = {};
  if (!values.name.trim()) e.name = 'Enter the certificate name.';
  if (!values.issuer.trim()) e.issuer = 'Enter the issuing organization.';
  if (!values.category) e.category = 'Choose a category.';
  if (!values.issueDate) e.issueDate = 'Choose the issue date.';
  if (values.issueDate && new Date(values.issueDate) > new Date()) e.issueDate = 'Issue date cannot be in the future.';
  if (values.expiryDate && values.issueDate && values.expiryDate < values.issueDate) e.expiryDate = 'Expiry date must be after the issue date.';
  if (!values.certificateId.trim()) e.certificateId = 'Enter the ID printed on the certificate.';
  if (requireFile && !hasFile) e.file = 'Attach a PDF, JPG or PNG file.';
  return e;
}
