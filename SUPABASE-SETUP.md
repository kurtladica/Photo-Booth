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

`pg_cron` and `pg_net` must be on. To check both jobs, and the reply from
`booth-purge`:

```sql
select jobid, jobname, schedule, active from cron.job;
select j.jobname, d.status, d.return_message, d.start_time
  from cron.job j
  join lateral (
    select * from cron.job_run_details where jobid = j.jobid
    order by start_time desc limit 3
  ) d on true
 where j.jobname in ('booth-expire', 'booth-purge')
 order by j.jobname, d.start_time desc;
select status_code, left(content, 200) as body, created
  from net._http_response order by created desc limit 5;
```

A clean `booth-purge` reply looks like
`{"checked":0,"sessions":0,"photos":0,"failed":[]}`.

## 5. Limits and counts

- `booth_create` allows six new booths per visitor per hour. The error is
  `Too many new booths from this device.`
- `booth_events` keeps small counts only: `landing_view`, `booth_created`,
  `invite_copied`, `invite_nudged`, `host_link_emailed`, `link_opened`,
  `photo_uploaded`, `p1_saved`, `p2_saved`, `strip_downloaded`. No photo, name
  or address is stored. Read the funnel with:

```sql
select name, count(*) from public.booth_events group by name order by 2 desc;
```

- The dashboard page `/stats` asks for a passphrase. The hash of the
  passphrase is stored in `public.booth_secrets` (row `funnel`); the table has
  Row Level Security and no policies, so only `booth_funnel` can read it.
  Set or change the passphrase in the SQL editor:

```sql
insert into public.booth_secrets (id, secret_hash)
values ('funnel', encode(digest('YOUR-PASSPHRASE', 'sha256'), 'hex'))
on conflict (id) do update set secret_hash = excluded.secret_hash;
```

  The passphrase is typed on the stats page and kept only for the open tab.
  Do not put it in `stats.html` or in the repository.

## 6. Script errors

`public.booth_errors` stores a short note when a script fails in a visitor's
browser. The browser sends only the error text, the file name, the line number
and the page path. It never sends a name, a photo, an invitation link or a
token. Each signed-in visitor can add at most 20 notes per hour, and the
browser sends at most 5 per page view. Read recent notes with:

```sql
select created_at, page, left(message, 120) as message, source, line
  from public.booth_errors order by created_at desc limit 50;
```

To clear old notes:

```sql
delete from public.booth_errors where created_at < now() - interval '30 days';
```

## 7. Check the live access rules

Run this after you change `schema.sql` or redeploy:

```
node tools/check-access.mjs            # read-only checks (safe at any time)
node tools/check-access.mjs --full     # also makes one test booth and deletes it
```

The script reads `config.js`. It checks that the helper functions, the tables,
the photo bucket and the stats function are closed to the public key, and with
`--full` that one visitor cannot read another visitor's booth.

## How the data is protected

- Every session has two random 48-character tokens. Only their SHA-256 hashes are
  stored in the database.
- The host token stays on Partner 1's device (local storage). The guest token is
  in the invitation link, inside the URL `#` fragment, so it is not sent to the
  server or to other sites.
- Nothing is readable or writable until a token is proven. `booth_open`,
  `booth_join` and `booth_attach` check the token and then register the current
  anonymous user as a viewer of that session.
- The helper functions are closed to `PUBLIC` and `anon`. Only
  `booth_is_viewer` and `booth_can_upload` are open to signed-in visitors,
  because the storage policies call them. `booth_view` is closed to everyone
  and is only called inside the other functions.
- Storage insert is allowed only for the viewer whose role matches the path and
  only while that photo slot is empty. There is no update or delete policy, so a
  saved photo cannot be replaced or removed.
- Storage read is allowed only for the two viewers of that session. The bucket is
  private; the app shows photos through signed URLs that last one hour.
- Uploads are limited to JPEG, PNG or WebP and 8 MB, in both the bucket and
  `booth_attach`, which also records the size.

## 8. Release the site

One command sets the asset version, rebuilds the deploy folder and checks it:

```
node tools/release.mjs 20261218
```

Use the date of the release, plus a letter if you release twice in one day.
The script updates `?v=` in `index.html`, `sw.js` and `async-session.js`, sets
`VERSION` in `sw.js` and `ASSET_V` in `app.js`, copies only the listed site
files to `freebuff-sites-build/assets/`, and fails if a file is missing, extra
or out of date. `updates.js` must use the same date as `VERSION`, so update the
release notes in the same change; a letter suffix for a same-day fix (for
example `20261218b`) does not show the notes again. Use `--build` to rebuild
without changing the version, or `--check` to check only.

Then deploy `freebuff-sites-build` to the site.

## Files

| File | Purpose |
| --- | --- |
| `supabase/schema.sql` | Tables, functions, storage bucket and policies |
| `config.js` | Supabase URL and anon key |
| `async-session.js` | Session, camera, upload, Realtime and final render code |
| `index.html` | The five shared-booth screens |
| `stats.html` | Private funnel page (needs the passphrase) |
| `tools/release.mjs` | Version bump, deploy folder build and checks |
| `tools/check-access.mjs` | Live access check for Supabase |
| `tools/make-icons.py` | Builds the app icons from one drawing |
