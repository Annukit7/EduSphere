
import { describe, it, expect } from 'vitest';
import { hashPassword, verifyPassword, tokenFor } from './auth.js';

describe('authentication utilities', () => {
  it('hashes and verifies passwords', async () => {
    const h = await hashPassword('Demo@12345');
    expect(h).not.toBe('Demo@12345');
    expect(await verifyPassword('Demo@12345', h)).toBe(true);
    expect(await verifyPassword('wrong', h)).toBe(false);
  });

  it('creates a signed session token', () => {
    const t = tokenFor({
      id: 1,
      name: 'Demo',
      email: 'demo@example.com',
      role: 'learner'
    });

    expect(String(t).split('.')).toHaveLength(3);
  });
});
