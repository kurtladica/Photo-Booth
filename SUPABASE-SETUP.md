# K-BOOTH shared booth — setup

The shared booth runs on the Supabase project **Photo-booth**
(`kvbthwfwpqvwiwuimmnf`). The schema, the private `session-photos` bucket and the
security policies are already installed, anonymous sign-ins are on, and
`config.js` holds the project URL and public anon key.

This page keeps the same steps for a new project, or for a rebuild.

## 1. Create the project

1. Sign in at https://supabase.com and create a project.
2. Open **SQL Editor → New query**.
3. Paste all of `supabase/schema.sql` and press **Run**.
   This creates the tables, the RPC functions, the private `session-photos`
   bucket, the Row Level Security policies and the Realtime publication.

## 2. Allow anonymous sign-in

Dashboard → **Authentication → Sign In / Providers → Anonymous sign-ins** →
turn it on.

The app signs each visitor in anonymously. The browser only gets a temporary
user id, never an email or password. That id is what the storage policies use to
let exactly two people read a session's photos.

## 3. Add the keys

Dashboard → **Project Settings → API**. Copy:

- Project URL
- `anon` / public key

Paste them into `config.js`:

```js
window.KBOOTH_SUPABASE = {
  url: 'https://YOUR-PROJECT.supabase.co',
  anonKey: 'eyJ...',
  bucket: 'session-photos',
};
```

Do not put the `service_role` key in the front end. Nothing in this app needs it.

## 4. Clean up old sessions

Sessions expire after 14 days (`expires_at`). The `booth-expire` job marks them
`EXPIRED` every hour at minute 17. `schema.sql` creates this job, and the live
project already has it. To check it:

```sql
select jobid, jobname, schedule, active from cron.job;
select jobid, status, return_message, start_time
  from cron.job_run_details order by start_time desc limit 5;
```

When a booth is more than one day past `expires_at`, the Edge Function
`booth-purge` deletes both photos, its usage events and then the row. The job `booth-purge`
calls it every hour at minute 42 through `pg_net`.

To deploy the function again from this folder:

```
npx supabase functions deploy booth-purge --project-ref <ref>
```

`pg_cron` and `pg_net` must be on. To check both jobs:

```sql
select jobid, jobname, schedule, active from cron.job;
select jobid, status, return_message, start_time
  from cron.job_run_details order by start_time desc limit 5;
```

## 5. Limits and counts

- `booth_create` allows six new booths per visitor per hour. The error is
  `Too many new booths from this device.`
- `booth_events` keeps small counts only: `landing_view`, `booth_created`,
  `link_opened`, `p1_saved`, `p2_saved`, `strip_downloaded`. No photo, name
  or address is stored. Read the funnel with:

```sql
select name, count(*) from public.booth_events group by name order by 2 desc;
```

## How the data is protected

- Every session has two random 48-character tokens. Only their SHA-256 hashes are
  stored in the database.
- The host token stays on Partner 1's device (local storage). The guest token is
  in the invitation link, inside the URL `#` fragment, so it is not sent to the
  server or to other sites.
- Nothing is readable or writable until a token is proven. `booth_open`,
  `booth_join` and `booth_attach` check the token and then register the current
  anonymous user as a viewer of that session.
- Storage insert is allowed only for the viewer whose role matches the path and
  only while that photo slot is empty. There is no update or delete policy, so a
  saved photo cannot be replaced or removed.
- Storage read is allowed only for the two viewers of that session. The bucket is
  private; the app shows photos through signed URLs that last one hour.
- Uploads are limited to JPEG, PNG or WebP and 8 MB, in both the bucket and
  `booth_attach`, which also records the size.

## Files

| File | Purpose |
| --- | --- |
| `supabase/schema.sql` | Tables, functions, storage bucket and policies |
| `config.js` | Supabase URL and anon key |
| `async-session.js` | Session, camera, upload, Realtime and final render code |
| `index.html` | The five shared-booth screens |
