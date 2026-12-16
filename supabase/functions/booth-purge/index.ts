// K-BOOTH · remove old sessions and their photos.
// Called once an hour by pg_cron (job "booth-purge").
// A session is removed when expires_at is more than GRACE_HOURS in the past.
// Both photos of that session are removed from the private bucket first,
// then its usage events and the session row.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const BUCKET = 'session-photos';
const GRACE_HOURS = 24;
const MAX_SESSIONS = 200;
const SLOTS = ['host', 'guest'];

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405);

  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) return json({ error: 'Function is missing its Supabase keys.' }, 500);

  const db = createClient(url, key, { auth: { persistSession: false } });
  const cutoff = new Date(Date.now() - GRACE_HOURS * 3600 * 1000).toISOString();

  const { data: rows, error } = await db
    .from('booth_sessions')
    .select('id')
    .lt('expires_at', cutoff)
    .order('expires_at', { ascending: true })
    .limit(MAX_SESSIONS);
  if (error) return json({ error: error.message }, 500);

  let photos = 0;
  let sessions = 0;
  const failed: string[] = [];

  for (const row of rows || []) {
    try {
      const paths: string[] = [];
      for (const slot of SLOTS) {
        const { data: files } = await db.storage.from(BUCKET).list(`${row.id}/${slot}`, { limit: 100 });
        for (const file of files || []) {
          if (file.id) paths.push(`${row.id}/${slot}/${file.name}`);
        }
      }
      if (paths.length) {
        const { error: rmError } = await db.storage.from(BUCKET).remove(paths);
        if (rmError) throw new Error(rmError.message);
        photos += paths.length;
      }
      const { error: eventError } = await db.from('booth_events').delete().eq('session_id', row.id);
      if (eventError) throw new Error(eventError.message);
      const { error: delError } = await db.from('booth_sessions').delete().eq('id', row.id);
      if (delError) throw new Error(delError.message);
      sessions += 1;
    } catch (err) {
      failed.push(`${row.id}: ${(err as Error).message}`);
    }
  }

  return json({
    checked: (rows || []).length,
    sessions,
    photos,
    cutoff,
    failed,
  });
});