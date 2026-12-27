import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, daysUntil, expiryState, parseDate, toISODate } from '../src/utils/dates.js';
import { validateCertificate, validateEmail, validatePassword, passwordStrength } from '../src/utils/validators.js';

describe('dates utilities', () => {
  it('parses and formats ISO dates consistently', () => {
    const d = parseDate('2025-03-14');
    assert.equal(toISODate(d), '2025-03-14');
    assert.equal(parseDate(''), null);
  });

  it('computes relative days and expiryState buckets', () => {
    assert.equal(daysUntil(addDays(0)), 0);
    assert.equal(expiryState({ expiryDate: '' }).key, 'none');
    assert.equal(expiryState({ expiryDate: addDays(-5) }).key, 'expired');
    assert.equal(expiryState({ expiryDate: addDays(0) }).key, 'soon7');
    assert.equal(expiryState({ expiryDate: addDays(5) }).key, 'soon7');
    assert.equal(expiryState({ expiryDate: addDays(12) }).key, 'soon15');
    assert.equal(expiryState({ expiryDate: addDays(25) }).key, 'soon30');
    assert.equal(expiryState({ expiryDate: addDays(90) }).key, 'valid');
  });
});

describe('validators utilities', () => {
  it('validates email addresses', () => {
    assert.notEqual(validateEmail(''), '');
    assert.notEqual(validateEmail('invalid-email'), '');
    assert.equal(validateEmail('user@example.com'), '');
  });

  it('validates password rules and strength score', () => {
    assert.notEqual(validatePassword('weak'), '');
    assert.notEqual(validatePassword('alllowercase1'), '');
    assert.equal(validatePassword('StrongPass1'), '');
    assert.equal(passwordStrength('StrongPass12!'), 4);
  });

  it('validates certificate forms accurately', () => {
    const valid = {
      name: 'Cloud Cert',
      issuer: 'AWS',
      category: 'Professional',
      issueDate: '2025-01-10',
      expiryDate: '2027-01-10',
      certificateId: 'AWS-001',
    };
    assert.deepEqual(validateCertificate(valid, { hasFile: true, requireFile: true }), {});
    assert.ok(validateCertificate(valid, { hasFile: false, requireFile: true }).file);
    assert.ok(
      validateCertificate({ ...valid, expiryDate: '2024-01-01' }, { hasFile: true, requireFile: true }).expiryDate,
    );
  });
});
