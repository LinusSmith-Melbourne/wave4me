(function () {
  const db = window.Wave4Me.db;
  const shell = document.getElementById('tipsShell');

  const CATEGORIES = [
    {
      title: 'Board & wetsuit hire',
      intro: "Don't own a board yet, or trying somewhere new? Here's where to look before you fly home with an oversized board bag.",
      cards: [
        { title: 'Ask at your accommodation', body: 'Hostels and surf camps near popular breaks often have hire arrangements with a local shop, sometimes cheaper than walking in cold.' },
        { title: 'Walk the car park', body: 'Most towns with any real surf culture have at least one hire shop within walking distance of the main beach — no booking needed.' },
        { title: 'Facebook Marketplace', body: 'Local, short-term board and wetsuit hire from other surfers is often listed here, usually cheaper than a shop.', url: 'https://www.facebook.com/marketplace' },
        { title: 'Gumtree', body: 'Especially useful in Australia — search your suburb for weekly or weekend board and wetsuit hire.', url: 'https://www.gumtree.com.au' }
      ]
    },
    {
      title: 'Wax guide',
      intro: 'Wax matched to water temperature is the difference between grip and a slippery board. Wave4Me already works this out for you — here’s more on the brands themselves.',
      cards: [
        { title: 'Find My Wave', body: 'We already recommend a wax temperature band for every session, based on the water temp at your matched spot.', url: 'find-my-wave.html', internal: true },
        { title: "Mr. Zog's Sex Wax", body: 'The original surf wax, colour-coded by water temperature since 1972 — the most widely stocked brand worldwide.', url: 'https://sexwax.com' },
        { title: 'Sticky Bumps', body: 'Another long-running temperature-graded wax brand, with a similar colour system to Sex Wax.', url: 'https://stickybumps.com' }
      ]
    },
    {
      title: 'Wetsuits on a budget',
      intro: "Wetsuits are the priciest bit of kit — timing and where you look matter more than brand loyalty.",
      cards: [
        { title: 'End-of-season clearance', body: 'Prices drop hardest right after the coldest months, when shops clear last season’s stock to make room for new arrivals.' },
        { title: 'Rip Curl', body: 'Runs regular outlet and clearance sales on past-season wetsuits alongside current stock.', url: 'https://www.ripcurl.com' },
        { title: 'Facebook Marketplace / Gumtree', body: 'Secondhand wetsuits are often barely used, since a lot of surfers upgrade before their suit is actually worn out.', url: 'https://www.facebook.com/marketplace' }
      ]
    },
    {
      title: 'Technique & coaching',
      intro: "Free instruction is everywhere if you know where to look — you don't need private lessons to fix most of the common habits that hold surfers back.",
      cards: [
        { title: 'World Surf League', body: 'Heat analysis and technique breakdowns from watching professional events — genuinely useful even at a beginner or intermediate level.', url: 'https://www.worldsurfleague.com' },
        { title: 'Search by move name', body: 'Searching a specific move (e.g. "backhand cutback", "duck dive") on YouTube turns up a huge free library of step-by-step breakdowns.' },
        { title: 'Local surf schools', body: 'Many run casual skills clinics for surfers who already know the basics, not just beginner lessons — worth asking even if you’re past the learner stage.' }
      ]
    }
  ];

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function cardHtml(card) {
    const link = card.url
      ? `<a class="btn btn-secondary" href="${escapeHtml(card.url)}"${card.internal ? '' : ' target="_blank" rel="noopener"'}>${card.internal ? 'Open' : 'Visit site'}</a>`
      : '';
    return `
      <div class="contact-card">
        <h3>${escapeHtml(card.title)}</h3>
        <p>${escapeHtml(card.body)}</p>
        ${link}
      </div>`;
  }

  function categoryHtml(category) {
    return `
      <div class="section-head" style="margin-top:2.5rem;">
        <h2 class="section-title" style="font-size:1.3rem;">${escapeHtml(category.title)}</h2>
        <p class="section-body">${escapeHtml(category.intro)}</p>
      </div>
      <div class="contact-grid">
        ${category.cards.map(cardHtml).join('')}
      </div>`;
  }

  function renderLocked() {
    shell.innerHTML = `
      <div class="report-note">
        <div><strong>Tips &amp; resources are a Shredder perk.</strong> Curated gear hire, wax, budget wetsuit, and technique resources are available on the Shredder plan ($10/month). <a href="account.html">Upgrade to Shredder</a>.</div>
      </div>`;
  }

  function renderUnlocked() {
    shell.innerHTML = CATEGORIES.map(categoryHtml).join('');
  }

  async function render() {
    if (!db.isConfigured()) {
      renderLocked();
      return;
    }
    const subscription = await db.getSubscription();
    if (subscription.plan !== 'shredder') {
      renderLocked();
      return;
    }
    renderUnlocked();
  }

  render();
})();
