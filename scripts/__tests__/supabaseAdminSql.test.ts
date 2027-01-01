import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const sql = readFileSync(resolve(import.meta.dirname, '../../supabase-admin.sql'), 'utf8');

describe('supabase-admin.sql', () => {
  it('does not publish an administrator listing in the public schema', () => {
    expect(sql).not.toMatch(/CREATE\s+(OR\s+REPLACE\s+)?VIEW\s+public\.admin_accounts/i);
  });

  it('revokes leftover access and drops the unused view, and can be run again', () => {
    expect(sql).toMatch(/REVOKE ALL ON TABLE public\.admin_accounts FROM PUBLIC/i);
    expect(sql).toMatch(/ARRAY\['anon', 'authenticated'\]/);
    expect(sql).toMatch(/DROP VIEW IF EXISTS public\.admin_accounts/i);
    expect(sql).toMatch(/to_regclass\('public\.admin_accounts'\) IS NULL/);
  });
});
