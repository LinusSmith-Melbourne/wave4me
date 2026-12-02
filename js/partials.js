(function () {
  // Flip to true once the Anthropic API key has credit (see supabase/functions/ask-wave4me).
  const CHAT_ENABLED = false;

  const NAV_HTML = `
    <div class="nav-inner">
      <a class="nav-brand" href="index.html">
        <img src="assets/wave4me-icon.jpg" alt="">
        <span class="headline">Wave4Me</span>
      </a>
      <button class="nav-toggle" id="navToggle" aria-label="Toggle menu" aria-expanded="false">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
      </button>
      <div class="nav-right">
        <ul class="nav-links" id="navLinks">
          <li><a href="index.html" data-page="home">Home</a></li>
          <li><a href="find-my-wave.html" data-page="find">Find My Wave</a></li>
          <li><a href="about.html" data-page="about">About</a></li>
        </ul>
        <a class="nav-account" href="account.html">My Account</a>
      </div>
    </div>
  `;

  const FOOTER_HTML = `
    <div class="footer-inner">
      <div>
        <div class="footer-brand">
          <img src="assets/wave4me-icon.jpg" alt="">
          <span class="headline">Wave4Me</span>
        </div>
        <p style="max-width:22rem; opacity:0.85; font-size:0.92rem;">Personalised surf recommendations, built on live ocean and weather data.</p>
      </div>
      <div>
        <h4>Quick links</h4>
        <ul class="footer-links-grid">
          <li><a href="find-my-wave.html">Find My Wave</a></li>
          <li><a href="about.html">About</a></li>
          <li><a href="account.html">My Account</a></li>
          <li><a href="favorites.html">My Favourites</a></li>
          <li><a href="guides.html">Spot Guides</a></li>
          <li><a href="tips.html">Tips &amp; Resources</a></li>
        </ul>
      </div>
      <div>
        <h4>Contact</h4>
        <ul>
          <li><a href="mailto:contact@wave4me.com">contact@wave4me.com</a></li>
          <li><a href="mailto:contact@wave4me.com?subject=Partnership%20enquiry">Partner with us</a></li>
          ${CHAT_ENABLED ? '<li><button type="button" class="footer-link-btn" data-open-chat>Ask Wave4Me</button></li>' : ''}
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <span>&copy; 2026 Wave4Me</span>
      <span><a href="privacy.html" style="color:inherit; text-decoration:underline;">Privacy</a> &middot; <a href="terms.html" style="color:inherit; text-decoration:underline;">Terms</a></span>
    </div>
  `;

  const CHAT_FAB_HTML = `
    <div class="chat-fab-wrap">
      <button class="chat-fab" id="chatFabBtn" data-open-chat aria-label="Ask Wave4Me a question" aria-expanded="false">
        <svg class="scene" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
          <path class="wave-swoosh" d="M12,48 A21,21 0 1 1 46,9"/>
          <g class="rider">
            <path style="stroke:var(--blue-deep)" stroke-width="3.2" stroke-linecap="round" d="M9,42 L25,35"/>
            <circle style="fill:var(--ink)" cx="20" cy="26" r="2.6"/>
            <path style="stroke:var(--ink)" stroke-width="2.3" stroke-linecap="round" fill="none" d="M19.3,28.4 L17,36"/>
            <path style="stroke:var(--ink)" stroke-width="2.3" stroke-linecap="round" fill="none" d="M17,36 L11.5,39.5"/>
            <path style="stroke:var(--ink)" stroke-width="2.3" stroke-linecap="round" fill="none" d="M17,36 L23,38.5"/>
            <path style="stroke:var(--ink)" stroke-width="2.1" stroke-linecap="round" fill="none" d="M18.3,30 L11,27"/>
            <path style="stroke:var(--ink)" stroke-width="2.1" stroke-linecap="round" fill="none" d="M18.3,30 L27,24"/>
          </g>
          <circle class="foam-break" cx="0" cy="0" r="3.4"/>
          <circle class="ping" style="fill:var(--accent)" cx="50" cy="8" r="3" opacity="0.7"/>
          <circle style="fill:var(--accent)" cx="50" cy="8" r="2.4"/>
        </svg>
      </button>
      <span class="chat-fab-tip">Ask Wave4Me</span>
      <div class="chat-panel" id="chatPanel" hidden>
        <div class="chat-panel-head">
          <span>Ask Wave4Me</span>
          <button type="button" class="chat-panel-close" id="chatPanelClose" aria-label="Close chat">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>
          </button>
        </div>
        <div class="chat-panel-body" id="chatMessages"></div>
        <div class="chat-suggestions" id="chatSuggestions"></div>
        <form class="chat-panel-form" id="chatForm">
          <input type="text" id="chatInput" placeholder="Ask a question&hellip;" autocomplete="off" aria-label="Your question">
          <button type="submit" aria-label="Send">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
          </button>
        </form>
      </div>
    </div>
  `;

  function inject() {
    const navSlot = document.getElementById('site-nav');
    if (navSlot) navSlot.innerHTML = NAV_HTML;
    const footerSlot = document.getElementById('site-footer');
    if (footerSlot) footerSlot.innerHTML = FOOTER_HTML;
    if (CHAT_ENABLED && !document.querySelector('.chat-fab-wrap')) {
      document.body.insertAdjacentHTML('beforeend', CHAT_FAB_HTML);
    }
  }

  function highlightNav() {
    const page = document.body.getAttribute('data-page');
    if (!page) return;
    document.querySelectorAll('.nav-links a[data-page]').forEach(function (link) {
      if (link.getAttribute('data-page') === page) {
        link.setAttribute('aria-current', 'page');
      }
    });
  }

  function wireNavToggle() {
    const toggle = document.getElementById('navToggle');
    const links = document.getElementById('navLinks');
    if (!toggle || !links) return;
    toggle.addEventListener('click', function () {
      const isOpen = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(isOpen));
    });
    links.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        links.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  async function reflectAuthState() {
    const db = window.Wave4Me && window.Wave4Me.db;
    const accountLink = document.querySelector('.nav-account');
    if (!db || !accountLink || !db.isConfigured()) return;
    const session = await db.getSession();
    if (session && session.user && session.user.email) {
      accountLink.textContent = session.user.email.split('@')[0];
      accountLink.title = 'Signed in as ' + session.user.email;
    }
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    inject();
    highlightNav();
    wireNavToggle();
    reflectAuthState();
    registerServiceWorker();
  });
})();
