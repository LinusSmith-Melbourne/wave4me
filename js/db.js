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

  async function signUp(email, password) {
    const c = getClient();
    if (!c) return { data: null, error: { message: 'Accounts aren\'t set up yet.' } };
    const { data, error } = await c.auth.signUp({ email: email, password: password });
    return { data: data, error: error };
  }

  async function signIn(email, password) {
    const c = getClient();
    if (!c) return { data: null, error: { message: 'Accounts aren\'t set up yet.' } };
    const { data, error } = await c.auth.signInWithPassword({ email: email, password: password });
    return { data: data, error: error };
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

  const FREE_FAVORITES_LIMIT = 5;

  async function addFavorite(spotName) {
    const c = getClient();
    if (!c) return { data: null, error: { message: 'Accounts aren\'t set up yet.' } };
    const session = await getSession();
    if (!session) return { data: null, error: { message: 'Sign in to save favourites.' } };

    const subscription = await getSubscription();
    if (subscription.plan !== 'shredder') {
      const { data: existing, error: countError } = await c.from('favorites').select('spot_name').eq('user_id', session.user.id);
      if (!countError && existing) {
        const alreadyFavorited = existing.some(function (row) { return row.spot_name === spotName; });
        if (!alreadyFavorited && existing.length >= FREE_FAVORITES_LIMIT) {
          return { data: null, error: { message: `Free accounts can save up to ${FREE_FAVORITES_LIMIT} favourites — upgrade to Shredder for unlimited.` } };
        }
      }
    }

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

  async function getSubscription() {
    const c = getClient();
    if (!c) return { plan: 'free' };
    const session = await getSession();
    if (!session) return { plan: 'free' };
    const { data, error } = await c.from('subscriptions').select('*').eq('user_id', session.user.id).maybeSingle();
    if (error || !data) return { plan: 'free' };
    return data;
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

  async function createCheckoutSession() {
    const c = getClient();
    if (!c) return { data: null, error: { message: 'Accounts aren\'t set up yet.' } };
    const session = await getSession();
    if (!session) return { data: null, error: { message: 'Sign in to upgrade.' } };
    const { data, error } = await c.functions.invoke('create-checkout-session');
    if (error) return { data: null, error: await parseFunctionError(error) };
    return { data: data, error: null };
  }

  async function createPortalSession() {
    const c = getClient();
    if (!c) return { data: null, error: { message: 'Accounts aren\'t set up yet.' } };
    const session = await getSession();
    if (!session) return { data: null, error: { message: 'Sign in to manage your subscription.' } };
    const { data, error } = await c.functions.invoke('create-portal-session');
    if (error) return { data: null, error: await parseFunctionError(error) };
    return { data: data, error: null };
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
    getSubscription: getSubscription,
    createCheckoutSession: createCheckoutSession,
    createPortalSession: createPortalSession,
    invokeFunction: invokeFunction,
    askChatbot: askChatbot
  };
})();
