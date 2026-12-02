/*
 * Owns the Supabase client and all account/profile data access — the only
 * file that talks to our backend, mirroring how js/liveData.js owns all
 * external I/O for surf data.
 *
 * SETUP REQUIRED: create a free project at supabase.com, then paste your
 * project URL and anon key below (Project Settings > API). The anon key is
 * meant to be public — Row Level Security policies in Postgres are the real
 * security boundary, not key secrecy. Run the SQL from the account setup
 * plan in the Supabase SQL editor once before this will work.
 *
 * Until configured, every function below returns a safe empty/error result
 * instead of throwing — the rest of the site behaves exactly as it did
 * before this file existed.
 */
(function () {
  const SUPABASE_URL = 'https://clfoynbzmrtqhnxiyaac.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_ghJTbZHsW64nz0b6SzjAqg_CQz-si5A';

  let client = null;

  function isConfigured() {
    return SUPABASE_URL !== 'YOUR_SUPABASE_URL' &&
      SUPABASE_ANON_KEY !== 'YOUR_SUPABASE_ANON_KEY' &&
      typeof window.supabase !== 'undefined';
  }

  function getClient() {
    if (!isConfigured()) return null;
    if (!client) client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    return client;
  }

  function friendlyAuthError(error) {
    if (!error) return error;
    const msg = (error.message || '').toLowerCase();
    if (msg.indexOf('rate limit') !== -1) {
      return { message: 'Too many sign-up emails were sent just now — please wait a few minutes and try again.' };
    }
    if (msg.indexOf('invalid login credentials') !== -1) {
      return { message: 'That email and password don\'t match. Try again, or use "Forgot password?".' };
    }
    if (msg.indexOf('email not confirmed') !== -1) {
      return { message: 'Please confirm your email first — check your inbox for the link we sent.' };
    }
    if (msg.indexOf('already registered') !== -1) {
      return { message: 'That email already has an account — sign in instead.' };
    }
    return error;
  }

  async function signUp(email, password) {
    const c = getClient();
    if (!c) return { data: null, error: { message: 'Accounts aren\'t set up yet.' } };
    const { data, error } = await c.auth.signUp({ email: email, password: password });
    return { data: data, error: friendlyAuthError(error) };
  }

  async function signIn(email, password) {
    const c = getClient();
    if (!c) return { data: null, error: { message: 'Accounts aren\'t set up yet.' } };
    const { data, error } = await c.auth.signInWithPassword({ email: email, password: password });
    return { data: data, error: friendlyAuthError(error) };
  }

  async function signOut() {
    const c = getClient();
    if (!c) return;
    await c.auth.signOut();
  }

  async function requestPasswordReset(email) {
    const c = getClient();
    if (!c) return { data: null, error: { message: 'Accounts aren\'t set up yet.' } };
    const { data, error } = await c.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + '/reset-password.html'
    });
    return { data: data, error: error };
  }

  async function updatePassword(newPassword) {
    const c = getClient();
    if (!c) return { data: null, error: { message: 'Accounts aren\'t set up yet.' } };
    const { data, error } = await c.auth.updateUser({ password: newPassword });
    return { data: data, error: error };
  }

  function onAuthStateChange(callback) {
    const c = getClient();
    if (!c) return { data: { subscription: { unsubscribe: function () {} } } };
    return c.auth.onAuthStateChange(callback);
  }

  async function getSession() {
    const c = getClient();
    if (!c) return null;
    const { data } = await c.auth.getSession();
    return (data && data.session) || null;
  }

  async function getProfile() {
    const c = getClient();
    if (!c) return null;
    const session = await getSession();
    if (!session) return null;
    const { data, error } = await c.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
    if (error) return null;
    return data;
  }

  async function saveProfile(profileData) {
    const c = getClient();
    if (!c) return { data: null, error: { message: 'Accounts aren\'t set up yet.' } };
    const session = await getSession();
    if (!session) return { data: null, error: { message: 'Sign in to save your preferences.' } };
    const row = Object.assign({ id: session.user.id, updated_at: new Date().toISOString() }, profileData);
    const { data, error } = await c.from('profiles').upsert(row).select().maybeSingle();
    return { data: data, error: error };
  }

  async function getFavorites() {
    const c = getClient();
    if (!c) return [];
    const session = await getSession();
    if (!session) return [];
    const { data, error } = await c.from('favorites').select('spot_name').eq('user_id', session.user.id);
    if (error || !data) return [];
    return data.map(function (row) { return row.spot_name; });
  }

  async function addFavorite(spotName) {
    const c = getClient();
    if (!c) return { data: null, error: { message: 'Accounts aren\'t set up yet.' } };
    const session = await getSession();
    if (!session) return { data: null, error: { message: 'Sign in to save favourites.' } };

    const { data, error } = await c.from('favorites')
      .upsert({ user_id: session.user.id, spot_name: spotName }, { onConflict: 'user_id,spot_name', ignoreDuplicates: true })
      .select();
    return { data: data, error: error };
  }

  async function removeFavorite(spotName) {
    const c = getClient();
    if (!c) return { data: null, error: { message: 'Accounts aren\'t set up yet.' } };
    const session = await getSession();
    if (!session) return { data: null, error: { message: 'Sign in to manage favourites.' } };
    const { error } = await c.from('favorites').delete().eq('user_id', session.user.id).eq('spot_name', spotName);
    return { data: null, error: error };
  }

  async function requireUser(message) {
    const c = getClient();
    if (!c) return { error: { message: 'Accounts aren\'t set up yet.' } };
    const session = await getSession();
    if (!session) return { error: { message: message } };
    return { c: c, userId: session.user.id };
  }

  async function getSessions() {
    const u = await requireUser('Sign in to see your sessions.');
    if (u.error) return [];
    const { data, error } = await u.c.from('surf_sessions').select('*').eq('user_id', u.userId)
      .order('surfed_on', { ascending: false }).order('created_at', { ascending: false });
    return error || !data ? [] : data;
  }

  async function addSession(entry) {
    const u = await requireUser('Sign in to log a session.');
    if (u.error) return { data: null, error: u.error };
    const row = {
      user_id: u.userId,
      spot_name: entry.spot_name,
      surfed_on: entry.surfed_on,
      rating: entry.rating || null,
      board: entry.board || null,
      notes: entry.notes || null
    };
    const { data, error } = await u.c.from('surf_sessions').insert(row).select().maybeSingle();
    return { data: data, error: error };
  }

  async function deleteSession(id) {
    const u = await requireUser('Sign in to manage your sessions.');
    if (u.error) return { error: u.error };
    const { error } = await u.c.from('surf_sessions').delete().eq('id', id).eq('user_id', u.userId);
    return { error: error };
  }

  async function getAlerts() {
    const u = await requireUser('Sign in to see your alerts.');
    if (u.error) return [];
    const { data, error } = await u.c.from('surf_alerts').select('*').eq('user_id', u.userId);
    return error || !data ? [] : data;
  }

  async function saveAlert(spotName, criteria) {
    const u = await requireUser('Sign in to set alerts.');
    if (u.error) return { data: null, error: u.error };
    const row = {
      user_id: u.userId,
      spot_name: spotName,
      min_swell: criteria.min_swell == null ? null : criteria.min_swell,
      max_wind_kmh: criteria.max_wind_kmh == null ? null : criteria.max_wind_kmh,
      offshore_only: !!criteria.offshore_only
    };
    const { data, error } = await u.c.from('surf_alerts').upsert(row, { onConflict: 'user_id,spot_name' }).select().maybeSingle();
    return { data: data, error: error };
  }

  async function deleteAlert(spotName) {
    const u = await requireUser('Sign in to manage your alerts.');
    if (u.error) return { error: u.error };
    const { error } = await u.c.from('surf_alerts').delete().eq('user_id', u.userId).eq('spot_name', spotName);
    return { error: error };
  }

  async function parseFunctionError(error) {
    if (error && error.context && typeof error.context.json === 'function') {
      try {
        const body = await error.context.clone().json();
        if (body && body.error) return { message: body.error };
      } catch (e) {
        // fall through to the generic message below
      }
    }
    return { message: (error && error.message) || 'Something went wrong.' };
  }

  async function invokeFunction(name, body) {
    const c = getClient();
    if (!c) return { data: null, error: { message: 'Backend isn\'t set up yet.' } };
    const { data, error } = await c.functions.invoke(name, { body: body });
    if (error) return { data: null, error: await parseFunctionError(error) };
    return { data: data, error: null };
  }

  async function askChatbot(messages) {
    return invokeFunction('ask-wave4me', { messages: messages });
  }

  window.Wave4Me = window.Wave4Me || {};
  window.Wave4Me.db = {
    isConfigured: isConfigured,
    signUp: signUp,
    signIn: signIn,
    signOut: signOut,
    requestPasswordReset: requestPasswordReset,
    updatePassword: updatePassword,
    onAuthStateChange: onAuthStateChange,
    getSession: getSession,
    getProfile: getProfile,
    saveProfile: saveProfile,
    getFavorites: getFavorites,
    addFavorite: addFavorite,
    removeFavorite: removeFavorite,
    getSessions: getSessions,
    addSession: addSession,
    deleteSession: deleteSession,
    getAlerts: getAlerts,
    saveAlert: saveAlert,
    deleteAlert: deleteAlert,
    invokeFunction: invokeFunction,
    askChatbot: askChatbot
  };
})();
