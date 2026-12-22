import { createClient } from '@supabase/supabase-js';

const LS_URL_KEY = 'uet_stech_supabase_url';
const LS_ANON_KEY = 'uet_stech_supabase_anon';

let clientInstance = null;

export function getSupabaseConfig() {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
  if (envUrl && envKey) {
    return { url: envUrl, anonKey: envKey, source: 'env' };
  }
  const lsUrl = (localStorage.getItem(LS_URL_KEY) || '').trim();
  const lsKey = (localStorage.getItem(LS_ANON_KEY) || '').trim();
  if (lsUrl && lsKey) {
    return { url: lsUrl, anonKey: lsKey, source: 'local' };
  }
  return { url: '', anonKey: '', source: 'none' };
}

export function isSupabaseConfigured() {
  const cfg = getSupabaseConfig();
  return Boolean(cfg.url && cfg.anonKey);
}

export function saveSupabaseConfig(url, anonKey) {
  localStorage.setItem(LS_URL_KEY, url.trim());
  localStorage.setItem(LS_ANON_KEY, anonKey.trim());
  clientInstance = null;
}

export function clearSupabaseConfig() {
  localStorage.removeItem(LS_URL_KEY);
  localStorage.removeItem(LS_ANON_KEY);
  clientInstance = null;
}

export function getSupabaseClient() {
  if (clientInstance) return clientInstance;
  const { url, anonKey } = getSupabaseConfig();
  if (!url || !anonKey) return null;
  clientInstance = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true
    }
  });
  return clientInstance;
}

export async function getSessionAndRole() {
  const sb = getSupabaseClient();
  if (!sb) {
    return { configured: false, user: null, authRecord: null, isAuthorized: false, isAdmin: false };
  }
  const { data: sessionData, error: sessionErr } = await sb.auth.getSession();
  if (sessionErr || !sessionData?.session?.user) {
    return { configured: true, user: null, authRecord: null, isAuthorized: false, isAdmin: false };
  }
  const user = sessionData.session.user;
  const email = (user.email || '').toLowerCase().trim();

  const { data: authRecord } = await sb
    .from('authorized_users')
    .select('*')
    .eq('email', email)
    .maybeSingle();

  return {
    configured: true,
    user,
    authRecord: authRecord || null,
    isAuthorized: Boolean(authRecord),
    isAdmin: authRecord?.role === 'admin'
  };
}

export async function signInWithEmail(email, password) {
  const sb = getSupabaseClient();
  if (!sb) throw new Error('Chưa cấu hình kết nối Supabase.');
  const { data, error } = await sb.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password
  });
  if (error) throw error;
  return data;
}

export async function signUpWithEmail(email, password, fullName) {
  const sb = getSupabaseClient();
  if (!sb) throw new Error('Chưa cấu hình kết nối Supabase.');
  const { data, error } = await sb.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: {
      data: { full_name: fullName.trim() }
    }
  });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const sb = getSupabaseClient();
  if (!sb) return;
  await sb.auth.signOut();
}

export function onAuthChange(callback) {
  const sb = getSupabaseClient();
  if (!sb) return { unsubscribe: () => {} };
  const { data } = sb.auth.onAuthStateChange((_event, _session) => {
    callback();
  });
  return data.subscription;
}

export async function loadRemoteBoothContent() {
  const sb = getSupabaseClient();
  if (!sb) return null;
  try {
    const { data, error } = await sb
      .from('booth_content')
      .select('data, updated_by, updated_at')
      .eq('id', 'main')
      .maybeSingle();
    if (error || !data?.data) return null;
    return data;
  } catch {
    return null;
  }
}

export async function saveRemoteBoothContent(contentData, editorEmail) {
  const sb = getSupabaseClient();
  if (!sb) throw new Error('Chưa cấu hình Supabase.');
  const payload = {
    id: 'main',
    data: contentData,
    updated_by: editorEmail || '',
    updated_at: new Date().toISOString()
  };
  const { error } = await sb.from('booth_content').upsert(payload, { onConflict: 'id' });
  if (error) throw error;
  return payload;
}

export async function listAuthorizedUsers() {
  const sb = getSupabaseClient();
  if (!sb) return [];
  const { data, error } = await sb
    .from('authorized_users')
    .select('*')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function addAuthorizedUser({ email, full_name, club, role }, addedBy) {
  const sb = getSupabaseClient();
  if (!sb) throw new Error('Chưa cấu hình Supabase.');
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Email không hợp lệ.');
  }
  const { data, error } = await sb
    .from('authorized_users')
    .upsert(
      {
        email: cleanEmail,
        full_name: (full_name || '').trim(),
        club: club || '5SS',
        role: role === 'admin' ? 'admin' : 'editor',
        added_by: addedBy || ''
      },
      { onConflict: 'email' }
    )
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function removeAuthorizedUser(email) {
  const sb = getSupabaseClient();
  if (!sb) throw new Error('Chưa cấu hình Supabase.');
  const { error } = await sb.from('authorized_users').delete().eq('email', email.trim().toLowerCase());
  if (error) throw error;
}
