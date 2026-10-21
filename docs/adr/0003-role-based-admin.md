# Administrator is a role in the account's metadata, not the fact of a session

The admin publisher can write to the catalogue's article table. Access is
decided by `app_metadata.role === 'admin'` on the Supabase account, and the
table's row-level security policy repeats the same check, so the rule holds
even if the interface is bypassed.

The previous rule — "anyone with a session is an administrator" — made the
publisher available to every signed-in reader, and relied on the interface
alone to keep the database closed.

**Considered options**: a separate `admins` table (rejected — a second
source of truth for one bit of role); checking the role only in the interface
(rejected — the policy has to enforce it); keeping the role in
`user_metadata` (rejected — that is the reader's own data and can be edited
by the reader).

**Consequences**: the role is set out of band, once:

```sql
update auth.users
set raw_app_meta_data = '{"role":"admin"}'
where email = 'you@example.com';
```

`app_metadata` is only writable by the service role, so a reader cannot
promote themselves. The schema and the policy are in `supabase-admin.sql`.
