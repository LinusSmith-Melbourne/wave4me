(function () {
  const db = window.Wave4Me.db;
  const formView = document.getElementById('resetFormView');
  const invalidView = document.getElementById('resetInvalidView');
  const successView = document.getElementById('resetSuccessView');
  const form = document.getElementById('resetForm');
  const newPassword = document.getElementById('newPassword');
  const confirmPassword = document.getElementById('confirmPassword');
  const resetError = document.getElementById('resetError');
  const resetSubmit = document.getElementById('resetSubmit');

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    resetError.textContent = '';

    if (newPassword.value.length < 6) {
      resetError.textContent = 'Password must be at least 6 characters.';
      return;
    }
    if (newPassword.value !== confirmPassword.value) {
      resetError.textContent = 'Passwords don\'t match.';
      return;
    }

    resetSubmit.disabled = true;
    const result = await db.updatePassword(newPassword.value);
    resetSubmit.disabled = false;

    if (result.error) {
      resetError.textContent = result.error.message || 'Could not update password — try again.';
      return;
    }

    formView.style.display = 'none';
    successView.style.display = '';
  });

  function init() {
    if (!db.isConfigured()) {
      invalidView.style.display = '';
      return;
    }

    let resolved = false;

    db.onAuthStateChange(function (event, session) {
      if (resolved) return;
      if (event === 'PASSWORD_RECOVERY' || session) {
        resolved = true;
        formView.style.display = '';
        invalidView.style.display = 'none';
      }
    });

    db.getSession().then(function (session) {
      if (session && !resolved) {
        resolved = true;
        formView.style.display = '';
      }
    });

    setTimeout(function () {
      if (!resolved) invalidView.style.display = '';
    }, 2000);
  }

  init();
})();
