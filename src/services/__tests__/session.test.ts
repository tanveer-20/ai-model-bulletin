import { describe, expect, it } from 'vitest';
import { roleFromUser } from '../session';

describe('roleFromUser', () => {
  it('grants administration only from server-side metadata', () => {
    expect(roleFromUser({ app_metadata: { role: 'admin' } })).toBe('admin');
  });

  it('treats a signed-in account without the role as a guest', () => {
    // The defect this replaces: "has a session" used to mean "is an admin".
    expect(roleFromUser({ app_metadata: {} })).toBe('guest');
    expect(roleFromUser({ app_metadata: { role: 'user' } })).toBe('guest');
    expect(roleFromUser({ app_metadata: { role: 'Admin' } })).toBe('guest');
  });

  it('treats a signed-out visitor as a guest', () => {
    expect(roleFromUser(null)).toBe('guest');
    expect(roleFromUser(undefined)).toBe('guest');
    expect(roleFromUser({ app_metadata: null })).toBe('guest');
  });

  it('ignores a role set in user metadata, which the client controls', () => {
    const user = {
      app_metadata: {},
      user_metadata: { role: 'admin' },
    };
    expect(roleFromUser(user as never)).toBe('guest');
  });
});
