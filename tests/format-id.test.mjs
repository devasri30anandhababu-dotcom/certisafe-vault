import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatBytes, initials } from '../src/utils/format.js';
import { uid } from '../src/utils/id.js';

describe('format utilities', () => {
  it('formats byte sizes cleanly', () => {
    assert.equal(formatBytes(0), '0 B');
    assert.equal(formatBytes(1024), '1 KB');
    assert.equal(formatBytes(1024 * 1024), '1.0 MB');
  });

  it('extracts uppercase initials from names and falls back to U', () => {
    assert.equal(initials('Devasri Anandhababu'), 'DA');
    assert.equal(initials('Dhivya'), 'D');
    assert.equal(initials(''), 'U');
  });
});

describe('id utilities', () => {
  it('generates unique prefixed identifiers', () => {
    const a = uid('cert');
    const b = uid('cert');
    assert.ok(a.startsWith('cert_'));
    assert.ok(b.startsWith('cert_'));
    assert.notEqual(a, b);
  });
});
