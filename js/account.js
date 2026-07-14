(function () {
  const db = window.Wave4Me.db;

  const authView = document.getElementById('authView');
  const profileView = document.getElementById('profileView');
  const accountTitle = document.getElementById('accountTitle');
  const accountLede = document.getElementById('accountLede');
  const setupNote = document.getElementById('setupNote');

  const tabSignIn = document.getElementById('tabSignIn');
  const tabSignUp = document.getElementById('tabSignUp');
  const modeSwitchRow = document.getElementById('modeSwitchRow');
  const backToSignIn = document.getElementById('backToSignIn');
  const backToSignInLink = document.getElementById('backToSignInLink');
  const forgotPasswordLink = document.getElementById('forgotPasswordLink');
  const authPasswordField = document.getElementById('authPasswordField');
  const authForm = document.getElementById('authForm');
  const authEmail = document.getElementById('authEmail');
  const authPassword = document.getElementById('authPassword');
  const authError = document.getElementById('authError');
  const authSubmit = document.getElementById('authSubmit');

  const SKILLS = [
    ['first-timer', 'First-timer', 'This is my first time surfing.'],
    ['beginner', 'Beginner', "Have stood up a few times, but don't get up consistently. I'd like to think I'm not a kook."],
    ['competent-chilla', 'Competent Chilla', "I can stand on most waves. I can catch unbroken and decent waves and am working on consistency and turns. I'm best on a longboard but am working on my shortboard craft."],
    ['intermediate', 'Intermediate', 'I am confident on most waves. I am honing my craft with my turns.'],
    ['advanced', 'Advanced', 'I am consistently find barrels and good carves and turns. Call me Chicken Joe.'],
    ['expert', 'Expert', "I eat barrels, aerials, big turns and carves for breakfast. I'm basically Big Z."]
  ];
  const WAVE_TYPES = [
    ['any', "I don't mind"],
    ['small', 'Small, beginner waves'],
    ['intermediate', 'Intermediate-level waves'],
    ['large', 'Large, advanced waves (barrels)']
  ];
  const BOARDS = [
    ['shortboard', 'Shortboard'],
    ['fish', 'Fish'],
    ['funboard', 'Funboard / mid-length'],
    ['longboard', 'Longboard'],
    ['softboard', 'Soft-top']
  ];

  let mode = 'signin';

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatHour(hour) {
    const h12 = hour % 12 === 0 ? 12 : hour % 12;
    const ampm = hour < 12 ? 'am' : 'pm';
    return `${h12}${ampm}`;
  }

  const planChoiceField = document.getElementById('planChoiceField');

  function setMode(next) {
    mode = next;
    const isForgot = mode === 'forgot';
    tabSignIn.classList.toggle('btn-primary', mode === 'signin');
    tabSignIn.classList.toggle('btn-secondary', mode !== 'signin');
    tabSignUp.classList.toggle('btn-primary', mode === 'signup');
    tabSignUp.classList.toggle('btn-secondary', mode !== 'signup');
    authSubmit.textContent = mode === 'signin' ? 'Sign in' : mode === 'signup' ? 'Sign up' : 'Send reset link';
    planChoiceField.style.display = mode === 'signup' ? '' : 'none';
    authPasswordField.style.display = isForgot ? 'none' : '';
    authPassword.required = !isForgot;
    modeSwitchRow.style.display = isForgot ? 'none' : 'flex';
    backToSignIn.style.display = isForgot ? '' : 'none';
    authError.textContent = '';
    authError.style.color = '';
  }

  tabSignIn.addEventListener('click', function () { setMode('signin'); });
  tabSignUp.addEventListener('click', function () { setMode('signup'); });
  forgotPasswordLink.addEventListener('click', function (e) { e.preventDefault(); setMode('forgot'); });
  backToSignInLink.addEventListener('click', function (e) { e.preventDefault(); setMode('signin'); });

  authForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    authError.textContent = '';
    authError.style.color = '';
    const email = authEmail.value.trim();
    const password = authPassword.value;

    if (mode === 'forgot') {
      authSubmit.disabled = true;
      const result = await db.requestPasswordReset(email);
      authSubmit.disabled = false;
      if (result.error) {
        authError.textContent = result.error.message || 'Something went wrong.';
        return;
      }
      setMode('signin');
      authError.style.color = 'var(--good)';
      authError.textContent = 'If that email has an account, we\'ve sent a password reset link.';
      return;
    }

    const planEl = document.querySelector('input[name="plan"]:checked');
    const wantsShredder = mode === 'signup' && planEl && planEl.value === 'shredder';
    const result = mode === 'signin' ? await db.signIn(email, password) : await db.signUp(email, password);
    if (result.error) {
      authError.textContent = result.error.message || 'Something went wrong.';
      return;
    }
    if (mode === 'signup' && result.data && result.data.user && !result.data.session) {
      authError.style.color = 'var(--good)';
      authError.textContent = 'Check your email to confirm your account, then sign in.';
      return;
    }
    if (wantsShredder) {
      authSubmit.disabled = true;
      authError.textContent = 'Taking you to checkout…';
      const checkout = await db.createCheckoutSession();
      if (checkout.error || !checkout.data || !checkout.data.url) {
        authSubmit.disabled = false;
        authError.textContent = 'Account created, but checkout couldn\'t start — you can upgrade to Shredder from your account page.';
        await render();
        return;
      }
      window.location.href = checkout.data.url;
      return;
    }
    await render();
  });

  function renderOptionLists(profile) {
    const skillList = document.getElementById('profileSkillList');
    skillList.innerHTML = SKILLS.map(function (s) {
      const isDefault = !profile && s[0] === 'intermediate';
      const checked = (profile && profile.skill === s[0]) || isDefault ? ' checked' : '';
      return `<label class="skill-option"><input type="radio" name="profileSkill" value="${s[0]}"${checked}><span><strong class="skill-option-title">${s[1]}</strong><span class="skill-option-desc">${escapeHtml(s[2])}</span></span></label>`;
    }).join('');

    const waveTypeList = document.getElementById('profileWaveTypeList');
    waveTypeList.innerHTML = WAVE_TYPES.map(function (w) {
      const isDefault = !profile && w[0] === 'any';
      const checked = (profile && profile.wave_type === w[0]) || isDefault ? ' checked' : '';
      return `<label class="choice"><input type="radio" name="profileWaveType" value="${w[0]}"${checked}><span>${w[1]}</span></label>`;
    }).join('');

    const boardsList = document.getElementById('profileBoardsList');
    const ownedBoards = (profile && profile.boards) || [];
    boardsList.innerHTML = BOARDS.map(function (b) {
      const checked = ownedBoards.indexOf(b[0]) !== -1 ? ' checked' : '';
      return `<label class="board-check"><input type="checkbox" name="profileBoards" value="${b[0]}"${checked}> ${b[1]}</label>`;
    }).join('');

    const maxTravel = (profile && profile.max_travel) || 30;
    document.getElementById('profileMaxTravel').value = maxTravel;
    document.getElementById('profileMaxTravelOut').textContent = maxTravel;

    const hour = (profile && profile.preferred_hour) || 7;
    document.getElementById('profilePreferredHour').value = hour;
    document.getElementById('profilePreferredHourOut').textContent = formatHour(hour);

    document.getElementById('profileHomeLocation').value = (profile && profile.home_location_label) || '';
  }

  document.getElementById('profileMaxTravel').addEventListener('input', function (e) {
    document.getElementById('profileMaxTravelOut').textContent = e.target.value;
  });
  document.getElementById('profilePreferredHour').addEventListener('input', function (e) {
    document.getElementById('profilePreferredHourOut').textContent = formatHour(Number(e.target.value));
  });

  document.getElementById('signOutBtn').addEventListener('click', async function () {
    await db.signOut();
    await render();
  });

  document.getElementById('saveProfileBtn').addEventListener('click', async function () {
    const profileError = document.getElementById('profileError');
    const profileSaved = document.getElementById('profileSaved');
    profileError.textContent = '';
    profileSaved.textContent = '';

    const skillEl = document.querySelector('input[name="profileSkill"]:checked');
    const waveTypeEl = document.querySelector('input[name="profileWaveType"]:checked');
    const boards = Array.prototype.slice.call(document.querySelectorAll('input[name="profileBoards"]:checked')).map(function (el) { return el.value; });

    const result = await db.saveProfile({
      skill: skillEl ? skillEl.value : 'intermediate',
      wave_type: waveTypeEl ? waveTypeEl.value : 'any',
      boards: boards,
      max_travel: Number(document.getElementById('profileMaxTravel').value),
      preferred_hour: Number(document.getElementById('profilePreferredHour').value),
      home_location_label: document.getElementById('profileHomeLocation').value.trim()
    });

    if (result.error) {
      profileError.textContent = result.error.message || 'Could not save — try again.';
      return;
    }
    profileSaved.textContent = 'Saved.';
  });

  const planBadge = document.getElementById('planBadge');
  const upgradeBtn = document.getElementById('upgradeBtn');
  const manageSubscriptionBtn = document.getElementById('manageSubscriptionBtn');
  const upgradeError = document.getElementById('upgradeError');

  upgradeBtn.addEventListener('click', async function () {
    upgradeError.textContent = '';
    upgradeBtn.disabled = true;
    upgradeBtn.textContent = 'Taking you to checkout…';
    const checkout = await db.createCheckoutSession();
    if (checkout.error || !checkout.data || !checkout.data.url) {
      upgradeBtn.disabled = false;
      upgradeBtn.textContent = 'Upgrade to Shredder — $10/month';
      upgradeError.textContent = 'Could not start checkout — try again.';
      return;
    }
    window.location.href = checkout.data.url;
  });

  manageSubscriptionBtn.addEventListener('click', async function () {
    upgradeError.textContent = '';
    manageSubscriptionBtn.disabled = true;
    manageSubscriptionBtn.textContent = 'Opening…';
    const portal = await db.createPortalSession();
    if (portal.error || !portal.data || !portal.data.url) {
      manageSubscriptionBtn.disabled = false;
      manageSubscriptionBtn.textContent = 'Manage subscription';
      upgradeError.textContent = (portal.error && portal.error.message) || 'Could not open billing portal — try again.';
      return;
    }
    window.location.href = portal.data.url;
  });

  function renderCheckoutStatus() {
    const checkoutStatus = document.getElementById('checkoutStatus');
    const params = new URLSearchParams(window.location.search);
    const status = params.get('checkout');
    if (status === 'success') {
      checkoutStatus.style.display = '';
      checkoutStatus.innerHTML = '<div><strong>Welcome to Shredder!</strong> Your upgrade is processing — it should reflect below within a few seconds.</div>';
    } else if (status === 'cancelled') {
      checkoutStatus.style.display = '';
      checkoutStatus.innerHTML = '<div>Checkout was cancelled — you\'re still on the Free plan. You can upgrade any time from this page.</div>';
    }
    if (status) {
      params.delete('checkout');
      const cleanUrl = window.location.pathname + (params.toString() ? '?' + params.toString() : '');
      window.history.replaceState({}, '', cleanUrl);
    }
  }

  async function render() {
    if (!db.isConfigured()) {
      setupNote.style.display = '';
      authView.style.display = '';
      profileView.style.display = 'none';
      return;
    }

    const session = await db.getSession();
    if (session) {
      accountTitle.textContent = 'Your preferences';
      accountLede.textContent = 'These are used to skip straight to your results on Find My Wave.';
      authView.style.display = 'none';
      profileView.style.display = '';
      document.getElementById('profileEmail').textContent = session.user.email;
      const profile = await db.getProfile();
      renderOptionLists(profile);

      const subscription = await db.getSubscription();
      const isShredder = subscription.plan === 'shredder';
      planBadge.textContent = isShredder ? 'Shredder' : 'Free';
      planBadge.className = 'badge' + (isShredder ? ' badge-good' : '');
      upgradeBtn.style.display = isShredder ? 'none' : '';
      manageSubscriptionBtn.style.display = isShredder ? '' : 'none';
    } else {
      accountTitle.textContent = 'Save your preferences';
      accountLede.textContent = 'Sign in to save your skill level, boards, and defaults so Find My Wave skips straight to your results next time.';
      authView.style.display = '';
      profileView.style.display = 'none';
    }
  }

  setMode(new URLSearchParams(window.location.search).get('mode') === 'signup' ? 'signup' : 'signin');
  renderCheckoutStatus();
  render();
})();
