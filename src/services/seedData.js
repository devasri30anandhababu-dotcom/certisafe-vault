import { addDays } from '../utils/dates';
import { uid, verifyCode } from '../utils/id';
import { DEFAULT_CHECKLIST } from '../utils/constants';

const ts = (daysAgo) => new Date(Date.now() - daysAgo * 86400000).toISOString();

function cert(data, status, daysAgo, note) {
  return {
    id: uid('cert'),
    description: '',
    expiryDate: '',
    file: null,
    verifyCode: verifyCode(),
    verification: { status, source: 'demo', note: note || '', updatedAt: ts(daysAgo) },
    createdAt: ts(daysAgo),
    updatedAt: ts(daysAgo),
    ...data,
  };
}

export function buildSampleCertificates() {
  return [
    cert({ name: 'AWS Certified Cloud Practitioner', issuer: 'Amazon Web Services', category: 'Professional', issueDate: addDays(-420), expiryDate: addDays(675), certificateId: 'AWS-CLF-7731-0042', description: 'Foundational cloud knowledge covering core AWS services, pricing and security.' }, 'verified', 40),
    cert({ name: 'Java SE 8 Programmer I', issuer: 'Oracle', category: 'Professional', issueDate: addDays(-200), certificateId: 'ORCL-JSE8-558120', description: 'Core Java language certification.' }, 'verified', 31),
    cert({ name: 'Google IT Support Professional Certificate', issuer: 'Coursera', category: 'Course', issueDate: addDays(-150), certificateId: 'CRS-GITS-9Q4LM2', description: 'Five-course program covering troubleshooting, networking and system administration.' }, 'pending', 4, 'Verification requested. Waiting for issuer response.'),
    cert({ name: 'Programming, Data Structures and Algorithms using Python', issuer: 'NPTEL, IIT Madras', category: 'Course', issueDate: addDays(-300), certificateId: 'NPTEL25CS48S1234', description: 'Elite certificate, 12-week course.' }, 'verified', 26),
    cert({ name: 'Software Development Internship', issuer: 'Brightlane Technologies', category: 'Professional', issueDate: addDays(-90), certificateId: 'BLT-INT-2026-118', description: 'Eight-week internship working on a React and Spring Boot product.' }, 'pending', 2, 'Verification requested. Waiting for issuer response.'),
    cert({ name: 'First Aid and CPR Certificate', issuer: 'Indian Red Cross Society', category: 'Course', issueDate: addDays(-708), expiryDate: addDays(22), certificateId: 'IRCS-FA-33071', description: 'Valid for two years. Needs renewal.' }, 'verified', 20),
    cert({ name: 'Smart India Hackathon Participation', issuer: 'Ministry of Education', category: 'Achievement', issueDate: addDays(-260), certificateId: 'SIH-2025-TN-0917', description: 'Software edition, grand finale participant.' }, 'verified', 18),
    cert({ name: "Learner's Driving Licence", issuer: 'Regional Transport Office', category: 'Government ID', issueDate: addDays(-170), expiryDate: addDays(12), certificateId: 'LLR-TN-2026-448210', description: 'Apply for the permanent licence before expiry.' }, 'pending', 9, 'Verification requested. Waiting for issuer response.'),
    cert({ name: 'Higher Secondary Certificate', issuer: 'Tamil Nadu State Board', category: 'Academic', issueDate: addDays(-1250), certificateId: 'TNSB-HSC-2021-0075519', description: 'Provisional mark statement and certificate.' }, 'verified', 60),
    cert({ name: 'Cybersecurity Essentials', issuer: 'Cisco Networking Academy', category: 'Course', issueDate: addDays(-800), expiryDate: addDays(-18), certificateId: 'CNA-CSE-62810', description: 'Online course completion badge.' }, 'verified', 14),
    cert({ name: 'Python Bootcamp Completion', issuer: 'CodeNest Academy', category: 'Course', issueDate: addDays(-120), certificateId: 'CN-PY-0099', description: '' }, 'invalid', 6, 'Issuer record could not be matched to this certificate ID.'),
  ];
}

export function buildDefaultChecklist(withProgress = false) {
  const available = [1, 1, 0, 1, 0, 1, 1, 1, 1, 0];
  return DEFAULT_CHECKLIST.map((label, i) => ({
    id: uid('chk'),
    label,
    custom: false,
    available: withProgress ? Boolean(available[i]) : false,
  }));
}

export function buildSampleActivity() {
  return [
    { id: uid('act'), type: 'upload', message: 'Uploaded Software Development Internship', at: ts(2) },
    { id: uid('act'), type: 'verify', message: 'Requested verification for Google IT Support Professional Certificate', at: ts(4) },
    { id: uid('act'), type: 'invalid', message: 'Python Bootcamp Completion was marked invalid', at: ts(6) },
    { id: uid('act'), type: 'edit', message: "Updated Learner's Driving Licence", at: ts(9) },
    { id: uid('act'), type: 'upload', message: 'Uploaded AWS Certified Cloud Practitioner', at: ts(40) },
  ];
}

export function defaultSettings() {
  return {
    privacy: { publicVerification: false, showIssuerPublicly: true, hideCertificateId: false },
    reminders: { enabled: true, windows: [30, 15, 7], inApp: true, email: false, digest: 'weekly' },
    preferences: { defaultView: 'grid' },
  };
}
