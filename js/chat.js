(function () {
  const SUGGESTED_QUESTIONS = [
    'Is Wave4Me free to use?',
    'How does the recommendation logic work?',
    'Is the surf data live right now?',
    'Do I need to create an account?'
  ];

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  document.addEventListener('DOMContentLoaded', function () {
    const panel = document.getElementById('chatPanel');
    const messagesEl = document.getElementById('chatMessages');
    const suggestionsEl = document.getElementById('chatSuggestions');
    const form = document.getElementById('chatForm');
    const input = document.getElementById('chatInput');
    const closeBtn = document.getElementById('chatPanelClose');
    const fabBtn = document.getElementById('chatFabBtn');
    if (!panel || !messagesEl || !form || !input) return;

    const history = [];
    let sending = false;

    function renderSuggestions() {
      if (!suggestionsEl) return;
      if (history.length > 0) {
        suggestionsEl.innerHTML = '';
        suggestionsEl.style.display = 'none';
        return;
      }
      suggestionsEl.style.display = '';
      suggestionsEl.innerHTML = SUGGESTED_QUESTIONS.map(function (q) {
        return `<button type="button" class="chat-suggestion">${escapeHtml(q)}</button>`;
      }).join('');
      suggestionsEl.querySelectorAll('.chat-suggestion').forEach(function (btn) {
        btn.addEventListener('click', function () { sendMessage(btn.textContent); });
      });
    }

    function appendBubble(role, text) {
      const bubble = document.createElement('div');
      bubble.className = 'chat-bubble chat-bubble-' + role;
      bubble.textContent = text;
      messagesEl.appendChild(bubble);
      messagesEl.scrollTop = messagesEl.scrollHeight;
      return bubble;
    }

    function openPanel() {
      panel.hidden = false;
      if (fabBtn) fabBtn.setAttribute('aria-expanded', 'true');
      if (history.length === 0) {
        appendBubble('assistant', "Hi! Ask me anything about how Wave4Me works, or pick a question below.");
        renderSuggestions();
      }
      input.focus();
    }

    function closePanel() {
      panel.hidden = true;
      if (fabBtn) fabBtn.setAttribute('aria-expanded', 'false');
    }

    document.querySelectorAll('[data-open-chat]').forEach(function (el) {
      el.addEventListener('click', function () {
        if (panel.hidden) openPanel(); else closePanel();
      });
    });
    if (closeBtn) closeBtn.addEventListener('click', closePanel);

    async function sendMessage(text) {
      const trimmed = (text || '').trim();
      if (!trimmed || sending) return;
      sending = true;
      input.value = '';
      history.push({ role: 'user', content: trimmed });
      appendBubble('user', trimmed);
      renderSuggestions();

      const typingBubble = appendBubble('assistant', 'Thinking…');
      typingBubble.classList.add('is-typing');

      const db = window.Wave4Me && window.Wave4Me.db;
      const result = db ? await db.askChatbot(history) : { data: null, error: { message: 'Chat isn’t set up yet.' } };

      typingBubble.remove();
      sending = false;

      if (result.error || !result.data || !result.data.reply) {
        appendBubble('assistant', (result.error && result.error.message) || "Sorry, something went wrong — try again in a moment.");
        return;
      }

      history.push({ role: 'assistant', content: result.data.reply });
      appendBubble('assistant', result.data.reply);
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      sendMessage(input.value);
    });
  });
})();
