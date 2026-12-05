// MPH Presenter: everything that talks to Supabase. Your own Supabase project holds your account,
// the list of documents (table pr_docs), the files (private bucket "presenter") and the remote link (Realtime).
const CFG = 'mphp:cfg', LIB = 'mphp:lib', CACHE = 'mphp-docs-v1';
export let sb = null, user = null;

// Connection: config.js (for a host who fixes it) or what the person typed in Connect.
export function config() {
  const c = window.MPHP_CONFIG || {};
  if (c.url && c.key) return { url: c.url.trim(), key: c.key.trim(), fixed: true };
  try { const v = JSON.parse(localStorage.getItem(CFG)); return v && v.url && v.key ? v : null; } catch (e) { return null; }
}
export function saveConfig(url, key) { localStorage.setItem(CFG, JSON.stringify({ url: url.trim().replace(/\/+$/, ''), key: key.trim() })); }
export function forgetConfig() { localStorage.removeItem(CFG); }
export function connect() {
  const c = config(); if (!c) return null;
  sb = window.supabase.createClient(c.url, c.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'mphp-auth' } });
  return sb;
}
// Is this a real Supabase project with the setup run? Returns '' when fine, or a plain explanation.
export async function probe(url, key) {
  try {
    const r = await fetch(url.replace(/\/+$/, '') + '/rest/v1/pr_docs?select=id&limit=1', { headers: { apikey: key, Authorization: 'Bearer ' + key } });
    if (r.ok) return '';
    const t = await r.text();
    if (r.status === 401 || /Invalid API key|JWT/i.test(t)) return 'The key was not accepted. Copy the anon public key (or publishable key) again from Project Settings, API Keys.';
    if (r.status === 404 || /pr_docs|relation|schema cache/i.test(t)) return 'Connected, but the setup has not been run yet. Run the setup SQL in the SQL Editor, then try again.';
    return 'Supabase answered with an error (' + r.status + '). ' + t.slice(0, 160);
  } catch (e) { return 'This address could not be reached. Check the Project URL (it looks like https://abcd.supabase.co) and your internet connection.'; }
}

// Accounts
export async function session() { const { data } = await sb.auth.getSession(); user = data.session ? data.session.user : null; return data.session; }
export async function signIn(email, password) { const { data, error } = await sb.auth.signInWithPassword({ email, password }); if (error) throw error; user = data.user; return data; }
export async function signUp(email, password) {
  const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.href.split('#')[0] } });
  if (error) throw error; user = data.session ? data.user : null; return data;
}
export async function signOut() { await sb.auth.signOut(); user = null; try { localStorage.removeItem(LIB); } catch (e) {} }

// Documents
export function cachedList() { try { return JSON.parse(localStorage.getItem(LIB)) || []; } catch (e) { return []; } }
export async function list() {
  const { data, error } = await sb.from('pr_docs').select('*').order('opened_at', { ascending: false, nullsFirst: false }).order('created_at', { ascending: false });
  if (error) throw error;
  try { localStorage.setItem(LIB, JSON.stringify(data)); } catch (e) {}
  return data;
}
export function kindOf(file, text) {
  if (/\.pdf$/i.test(file.name) || file.type === 'application/pdf') return 'pdf';
  if (text && (/class=["'][^"']*\bmph-deck\b/.test(text) || /MPH DECK KIT/.test(text))) return 'deck';
  return 'html';
}
export function titleOf(file, text) {
  const m = text && text.match(/<title[^>]*>([^<]{1,140})<\/title>/i);
  const t = m ? m[1] : file.name.replace(/\.(html?|pdf)$/i, '').replace(/[_]+/g, ' ');
  return t.replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim() || 'Untitled';
}
export async function add(file) {
  const isPdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
  if (!isPdf && !/\.html?$/i.test(file.name) && !/html/.test(file.type)) throw new Error(file.name + ' is not an HTML or PDF file.');
  if (file.size > 50 * 1024 * 1024) throw new Error(file.name + ' is larger than 50 MB, the limit of the free Supabase plan.');
  const text = isPdf ? '' : await file.text();
  const kind = kindOf(file, text), title = titleOf(file, text);
  const slides = kind === 'deck' ? (text.split('MPH DECK KIT')[0].match(/<section[^>]*class=["'][^"']*\bslide\b/g) || []).length : 0;
  const id = crypto.randomUUID(); const path = `${user.id}/${id}.${isPdf ? 'pdf' : 'html'}`;
  const body = isPdf ? file : new Blob([text], { type: 'text/html' });
  const up = await sb.storage.from('presenter').upload(path, body, { contentType: isPdf ? 'application/pdf' : 'text/html; charset=utf-8', upsert: true });
  if (up.error) throw up.error;
  const { data, error } = await sb.from('pr_docs').insert({ id, title, kind, path, size: file.size, slides }).select().single();
  if (error) { await sb.storage.from('presenter').remove([path]); throw error; }
  await keep(data, body);
  return data;
}
export async function update(id, fields) {
  const { data, error } = await sb.from('pr_docs').update({ ...fields, updated_at: new Date().toISOString() }).eq('id', id).select().single();
  if (error) throw error; return data;
}
export async function opened(id, extra = {}) { try { await sb.from('pr_docs').update({ opened_at: new Date().toISOString(), ...extra }).eq('id', id); } catch (e) {} }
export async function remove(doc) {
  await sb.storage.from('presenter').remove([doc.path]);
  const { error } = await sb.from('pr_docs').delete().eq('id', doc.id); if (error) throw error;
  try { (await caches.open(CACHE)).delete(key(doc)); } catch (e) {}
}

// Files, kept on the device after the first open so they work offline
const key = d => new URL('__doc/' + d.id, location.href).href;
async function keep(doc, blob) { try { const c = await caches.open(CACHE); await c.put(key(doc), new Response(blob, { headers: { 'content-type': blob.type || 'application/octet-stream', 'x-updated': doc.updated_at || '' } })); } catch (e) {} }
export async function file(doc) {
  if (doc.builtin) return await (await fetch(doc.url)).blob();
  let hit = null; try { hit = await (await caches.open(CACHE)).match(key(doc)); } catch (e) {}
  if (hit && (hit.headers.get('x-updated') === (doc.updated_at || '') || !navigator.onLine)) return await hit.blob();
  const { data, error } = await sb.storage.from('presenter').download(doc.path);
  if (error) { if (hit) return await hit.blob(); throw error; }
  await keep(doc, data); return data;
}
