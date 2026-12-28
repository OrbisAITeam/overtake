/**
 * Custom Top Bar (Lobby + Settings) & Settings Modal for Overtake
 * Matches the WeCard Lobby visual design:
 * - Top-left: "← Lobby" pill button calling window.WeCardGame.close()
 * - Top-right: circular "≡" button opening the Menu modal
 * - Menu modal: Music (BGM), Sound (SFX), Language (Filipino / English), Game Rules, History (up to 24 runs)
 *   (No redundant "Back to lobby" button inside the modal)
 */
(function () {
  const I18N = {
    en: {
      lobby: 'Lobby',
      menu: 'Menu',
      music: 'Music (BGM)',
      sound: 'Sound (SFX)',
      language: 'Language',
      rulesTab: 'Game Rules',
      historyTab: 'History',
      intro: 'Choose a bet and difficulty. Tap ▶ to pull out and overtake the truck ahead.',
      betTitle: 'Bet limits',
      betBody: '0.1 – 10,000 G',
      winTitle: 'Successful overtakes.',
      winBody: 'Each truck passed raises the multiplier (with a chance for a BONUS +1~3 trucks jump). After your first overtake, tap CASHOUT anytime to take the amount shown.',
      loseTitle: 'Crash.',
      loseBody: 'Hitting oncoming traffic loses the bet. On harder levels the multiplier rises much faster (EASY up to x3.78, MEDIUM up to x17.22, HARD up to x94.23), but even the first overtake can end the run.',
      footer: 'The lobby confirms your gold and results. History shows up to 24 recent runs.',
      emptyHistory: 'No completed runs yet.',
      colBet: 'Bet',
      colMult: 'Mult.',
      colWin: 'Win',
      crashed: 'Crash'
    },
    fil: {
      lobby: 'Lobby',
      menu: 'Menu',
      music: 'Musika (BGM)',
      sound: 'Tunog (SFX)',
      language: 'Wika',
      rulesTab: 'Mga Patakaran',
      historyTab: 'Kasaysayan',
      intro: 'Pumili ng taya at antas ng hirap. Pindutin ang ▶ upang umovertake sa trak sa unahan.',
      betTitle: 'Limitasyon ng taya',
      betBody: '0.1 – 10,000 G',
      winTitle: 'Matagumpay na overtake.',
      winBody: 'Bawat trak na malampasan ay nagpapataas ng multiplier (may pagkakataon ding makakuha ng BONUS +1~3 trak). Pagkatapos ng unang overtake, pindutin ang CASHOUT anumang oras upang kunin ang panalo.',
      loseTitle: 'Banggaan.',
      loseBody: 'Kapag nabangga sa kasalubong na sasakyan, talo ang taya. Mas mabilis tumaas ang multiplier sa mas mahirap na antas (EASY hanggang x3.78, MEDIUM hanggang x17.22, HARD hanggang x94.23), ngunit kahit ang unang overtake ay maaaring magtapos ng laro.',
      footer: 'Kinukumpirma ng lobby ang iyong gold at resulta. Ipinapakita ng kasaysayan ang hanggang 24 na pinakabagong laro.',
      emptyHistory: 'Wala pang natapos na laro.',
      colBet: 'Taya',
      colMult: 'Mult.',
      colWin: 'Panalo',
      crashed: 'Talo'
    }
  };

  function getBool(key, def) {
    try {
      const v = localStorage.getItem(key);
      return v === null ? def : v === '1';
    } catch (e) {
      return def;
    }
  }
  function setBool(key, val) {
    try { localStorage.setItem(key, val ? '1' : '0'); } catch (e) {}
  }
  function getLang() {
    try {
      const v = localStorage.getItem('ot_lang');
      return v === 'fil' ? 'fil' : 'en';
    } catch (e) {
      return 'en';
    }
  }
  function setLang(l) {
    try { localStorage.setItem('ot_lang', l); } catch (e) {}
  }

  window.__wcHistory = window.__wcHistory || [];
  window.__wcPushHistory = function (item) {
    window.__wcHistory.unshift(item);
    if (window.__wcHistory.length > 24) window.__wcHistory.pop();
    if (typeof window.__wcRenderHistory === 'function') window.__wcRenderHistory();
  };

  function injectUI() {
    // Only show when inside lobby OR standalone preview (not blocked by wecard-game.js)
    if (!document.getElementById('canvas')) return;
    if (document.getElementById('wc-topbar')) return;

    const style = document.createElement('style');
    style.id = 'wc-topbar-style';
    style.textContent = `
      /* Hide original io_kit top-right hamburger button */
      #io button[aria-label="Open menu"],
      #io button[aria-label="Close menu"] {
        display: none !important;
      }

      #wc-topbar {
        position: fixed;
        top: max(12px, env(safe-area-inset-top, 12px));
        left: 12px;
        right: 12px;
        z-index: 9000;
        display: flex;
        align-items: center;
        justify-content: space-between;
        pointer-events: none;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      }
      body.wc-loading #wc-topbar {
        opacity: 0;
        pointer-events: none;
      }
      .wc-lobby-btn {
        pointer-events: auto;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        height: 40px;
        padding: 0 16px 0 8px;
        border-radius: 999px;
        background: rgba(15, 18, 28, 0.72);
        border: 1px solid rgba(255, 255, 255, 0.16);
        color: #ffffff;
        font-size: 14px;
        font-weight: 700;
        letter-spacing: 0.01em;
        cursor: pointer;
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
        -webkit-tap-highlight-color: transparent;
        transition: transform 0.12s ease, background 0.15s ease;
      }
      .wc-lobby-btn:active { transform: scale(0.95); }
      .wc-lobby-arrow {
        width: 26px;
        height: 26px;
        border-radius: 50%;
        border: 1px solid rgba(255, 255, 255, 0.22);
        background: rgba(255, 255, 255, 0.08);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      .wc-menu-btn {
        pointer-events: auto;
        width: 42px;
        height: 42px;
        border-radius: 50%;
        background: rgba(15, 18, 28, 0.72);
        border: 1px solid rgba(255, 255, 255, 0.16);
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
        -webkit-tap-highlight-color: transparent;
        transition: transform 0.12s ease, background 0.15s ease;
      }
      .wc-menu-btn:active { transform: scale(0.94); }

      /* Modal backdrop & card matching Reference 2 */
      #wc-menu-overlay {
        position: fixed;
        inset: 0;
        z-index: 99990;
        background: rgba(6, 10, 22, 0.72);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        display: none;
        align-items: center;
        justify-content: center;
        padding: 18px 14px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      }
      #wc-menu-overlay.is-open { display: flex; }

      .wc-modal {
        width: min(370px, 94vw);
        max-height: 86vh;
        display: flex;
        flex-direction: column;
        border-radius: 22px;
        background: linear-gradient(180deg, #1d274d 0%, #151c3a 100%);
        border: 1.5px solid rgba(148, 163, 184, 0.28);
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.65);
        padding: 18px 16px 20px;
        color: #e2e8f0;
        overflow: hidden;
      }
      .wc-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 14px;
      }
      .wc-modal-title {
        font-size: 20px;
        font-weight: 800;
        color: #fbbf24;
        letter-spacing: 0.01em;
      }
      .wc-modal-close {
        width: 38px;
        height: 38px;
        border-radius: 50%;
        background: rgba(15, 23, 42, 0.5);
        border: 2px solid #f5c249;
        color: #f8fafc;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }
      .wc-modal-close:active { transform: scale(0.92); }

      .wc-settings-card {
        background: rgba(11, 17, 40, 0.56);
        border: 1px solid rgba(148, 163, 184, 0.2);
        border-radius: 16px;
        padding: 6px 14px;
        margin-bottom: 14px;
      }
      .wc-setting-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 10px 0;
      }
      .wc-setting-row + .wc-setting-row {
        border-top: 1px solid rgba(148, 163, 184, 0.1);
      }
      .wc-setting-label {
        font-size: 14px;
        font-weight: 700;
        color: #f8fafc;
      }

      /* Emerald toggle switch */
      .wc-switch {
        position: relative;
        width: 50px;
        height: 28px;
        border-radius: 999px;
        background: #334155;
        border: 1px solid rgba(255, 255, 255, 0.14);
        cursor: pointer;
        transition: background 0.2s ease;
        padding: 0;
        -webkit-tap-highlight-color: transparent;
      }
      .wc-switch.is-on {
        background: linear-gradient(90deg, #34d399 0%, #2dd4bf 100%);
      }
      .wc-switch-knob {
        position: absolute;
        top: 2px;
        left: 2px;
        width: 22px;
        height: 22px;
        border-radius: 50%;
        background: #ffffff;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
        transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .wc-switch.is-on .wc-switch-knob {
        transform: translateX(22px);
      }

      /* Language segmented pill */
      .wc-lang-seg {
        display: inline-flex;
        background: rgba(15, 23, 42, 0.72);
        border: 1px solid rgba(148, 163, 184, 0.22);
        border-radius: 12px;
        padding: 3px;
        gap: 2px;
      }
      .wc-lang-btn {
        border: 0;
        background: transparent;
        color: #cbd5e1;
        font-size: 13px;
        font-weight: 700;
        padding: 6px 12px;
        border-radius: 9px;
        cursor: pointer;
        transition: all 0.16s ease;
        -webkit-tap-highlight-color: transparent;
      }
      .wc-lang-btn.is-active {
        background: linear-gradient(180deg, #fcd34d 0%, #f59e0b 100%);
        color: #111827;
        box-shadow: 0 2px 8px rgba(245, 158, 11, 0.35);
      }

      /* Tabs: Game Rules / History */
      .wc-tabs {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 4px;
        background: rgba(11, 17, 40, 0.6);
        border: 1px solid rgba(148, 163, 184, 0.2);
        border-radius: 14px;
        padding: 4px;
        margin-bottom: 14px;
      }
      .wc-tab-btn {
        border: 1px solid transparent;
        background: transparent;
        color: #94a3b8;
        font-size: 14px;
        font-weight: 700;
        padding: 9px 10px;
        border-radius: 10px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        transition: all 0.16s ease;
        -webkit-tap-highlight-color: transparent;
      }
      .wc-tab-btn.is-active {
        background: rgba(46, 73, 114, 0.72);
        border-color: rgba(125, 169, 224, 0.38);
        color: #ffffff;
      }
      .wc-tab-count {
        min-width: 22px;
        height: 20px;
        padding: 0 6px;
        border-radius: 999px;
        background: rgba(148, 163, 184, 0.2);
        color: #cbd5e1;
        font-size: 11px;
        font-weight: 800;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }

      .wc-modal-body {
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        padding: 2px 4px 4px;
        font-size: 14px;
        line-height: 1.55;
        color: #cbd5e1;
      }
      .wc-rules-list {
        margin: 12px 0;
        padding-left: 18px;
      }
      .wc-rules-list li {
        margin-bottom: 10px;
      }
      .wc-rules-list strong {
        color: #f8fafc;
      }
      .wc-rules-footer {
        font-size: 13px;
        color: #94a3b8;
        margin-top: 12px;
      }

      .wc-hist-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13px;
      }
      .wc-hist-table th {
        text-align: left;
        color: #94a3b8;
        font-weight: 700;
        padding: 6px 4px 8px;
        border-bottom: 1px solid rgba(148, 163, 184, 0.16);
      }
      .wc-hist-table td {
        padding: 8px 4px;
        border-bottom: 1px solid rgba(148, 163, 184, 0.08);
        font-variant-numeric: tabular-nums;
      }
      .wc-hist-win { color: #4ade80; font-weight: 700; }
      .wc-hist-loss { color: #f87171; font-weight: 700; }
      .wc-hist-empty {
        text-align: center;
        color: #94a3b8;
        padding: 28px 12px;
        font-size: 13px;
      }
    `;
    document.head.appendChild(style);

    // Build top bar
    const topbar = document.createElement('div');
    topbar.id = 'wc-topbar';
    topbar.innerHTML = `
      <button type="button" class="wc-lobby-btn" id="wc-btn-lobby" aria-label="Lobby">
        <span class="wc-lobby-arrow">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <path d="M10.5 3.5L6 8L10.5 12.5" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M6.5 8H13.5" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>
          </svg>
        </span>
        <span id="wc-lobby-label">Lobby</span>
      </button>
      <button type="button" class="wc-menu-btn" id="wc-btn-menu" aria-label="Settings">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path d="M3.5 5.5H16.5M3.5 10H16.5M3.5 14.5H16.5" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>
        </svg>
      </button>
    `;
    document.body.appendChild(topbar);

    // Build Settings / Menu modal (NO redundant "Back to lobby" inside)
    const overlay = document.createElement('div');
    overlay.id = 'wc-menu-overlay';
    overlay.innerHTML = `
      <div class="wc-modal" role="dialog" aria-modal="true" aria-labelledby="wc-modal-title">
        <div class="wc-modal-head">
          <div class="wc-modal-title" id="wc-modal-title">Menu</div>
          <button type="button" class="wc-modal-close" id="wc-modal-close" aria-label="Close">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M4 4L12 12M12 4L4 12" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
            </svg>
          </button>
        </div>

        <div class="wc-settings-card">
          <div class="wc-setting-row">
            <span class="wc-setting-label" id="wc-lbl-music">Music (BGM)</span>
            <button type="button" class="wc-switch" id="wc-sw-music" role="switch" aria-checked="false">
              <span class="wc-switch-knob"></span>
            </button>
          </div>
          <div class="wc-setting-row">
            <span class="wc-setting-label" id="wc-lbl-sound">Sound (SFX)</span>
            <button type="button" class="wc-switch" id="wc-sw-sound" role="switch" aria-checked="false">
              <span class="wc-switch-knob"></span>
            </button>
          </div>
          <div class="wc-setting-row">
            <span class="wc-setting-label" id="wc-lbl-lang">Language</span>
            <div class="wc-lang-seg">
              <button type="button" class="wc-lang-btn" id="wc-lang-fil" data-lang="fil">Filipino</button>
              <button type="button" class="wc-lang-btn" id="wc-lang-en" data-lang="en">English</button>
            </div>
          </div>
        </div>

        <div class="wc-tabs">
          <button type="button" class="wc-tab-btn is-active" id="wc-tab-rules">Game Rules</button>
          <button type="button" class="wc-tab-btn" id="wc-tab-history">
            <span id="wc-tab-hist-lbl">History</span>
            <span class="wc-tab-count" id="wc-hist-count">0</span>
          </button>
        </div>

        <div class="wc-modal-body" id="wc-pane-rules"></div>
        <div class="wc-modal-body" id="wc-pane-history" style="display:none"></div>
      </div>
    `;
    document.body.appendChild(overlay);

    let musOn = getBool('ot_mus', false);
    let sfxOn = getBool('ot_sfx', false);
    let lang = getLang();
    let activeTab = 'rules';

    const swMus = document.getElementById('wc-sw-music');
    const swSfx = document.getElementById('wc-sw-sound');
    const btnFil = document.getElementById('wc-lang-fil');
    const btnEn = document.getElementById('wc-lang-en');
    const tabRules = document.getElementById('wc-tab-rules');
    const tabHist = document.getElementById('wc-tab-history');
    const paneRules = document.getElementById('wc-pane-rules');
    const paneHist = document.getElementById('wc-pane-history');

    function syncAudio() {
      swMus.classList.toggle('is-on', musOn);
      swMus.setAttribute('aria-checked', String(musOn));
      swSfx.classList.toggle('is-on', sfxOn);
      swSfx.setAttribute('aria-checked', String(sfxOn));
      setBool('ot_mus', musOn);
      setBool('ot_sfx', sfxOn);
      try {
        if (window.__ot && window.__ot.sfx) {
          window.__ot.sfx.setMusic(musOn);
          window.__ot.sfx.setSound(sfxOn);
        }
      } catch (e) {}
    }

    function renderHistory() {
      const t = I18N[lang];
      const list = window.__wcHistory || [];
      const cntEl = document.getElementById('wc-hist-count');
      if (cntEl) cntEl.textContent = String(list.length);
      if (!list.length) {
        paneHist.innerHTML = `<div class="wc-hist-empty">${t.emptyHistory}</div>`;
        return;
      }
      const rows = list.map((it) => {
        const isWin = !!it.win;
        const multTxt = isWin ? `x${Number(it.mult || 0).toFixed(2)}` : t.crashed;
        const winTxt = isWin ? `+${Number(it.payout || 0).toFixed(2)} G` : '0.00 G';
        return `<tr>
          <td>${it.time || ''}</td>
          <td>${Number(it.bet || 0).toFixed(2)}</td>
          <td class="${isWin ? 'wc-hist-win' : 'wc-hist-loss'}">${multTxt}</td>
          <td class="${isWin ? 'wc-hist-win' : 'wc-hist-loss'}">${winTxt}</td>
        </tr>`;
      }).join('');
      paneHist.innerHTML = `
        <table class="wc-hist-table">
          <thead><tr><th>Time</th><th>${t.colBet}</th><th>${t.colMult}</th><th>${t.colWin}</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      `;
    }
    window.__wcRenderHistory = renderHistory;

    function renderLang() {
      const t = I18N[lang];
      document.getElementById('wc-lobby-label').textContent = t.lobby;
      document.getElementById('wc-modal-title').textContent = t.menu;
      document.getElementById('wc-lbl-music').textContent = t.music;
      document.getElementById('wc-lbl-sound').textContent = t.sound;
      document.getElementById('wc-lbl-lang').textContent = t.language;
      tabRules.textContent = t.rulesTab;
      document.getElementById('wc-tab-hist-lbl').textContent = t.historyTab;
      btnFil.classList.toggle('is-active', lang === 'fil');
      btnEn.classList.toggle('is-active', lang === 'en');
      paneRules.innerHTML = `
        <div>${t.intro}</div>
        <ul class="wc-rules-list">
          <li><strong>${t.betTitle}</strong> ${t.betBody}</li>
          <li><strong>${t.winTitle}</strong> ${t.winBody}</li>
          <li><strong>${t.loseTitle}</strong> ${t.loseBody}</li>
        </ul>
        <div class="wc-rules-footer">${t.footer}</div>
      `;
      renderHistory();
    }

    function setTab(next) {
      activeTab = next;
      tabRules.classList.toggle('is-active', next === 'rules');
      tabHist.classList.toggle('is-active', next === 'history');
      paneRules.style.display = next === 'rules' ? 'block' : 'none';
      paneHist.style.display = next === 'history' ? 'block' : 'none';
    }

    // Event bindings
    document.getElementById('wc-btn-lobby').addEventListener('click', () => {
      if (window.WeCardGame && typeof window.WeCardGame.close === 'function') {
        window.WeCardGame.close();
      } else if (window.history.length > 1) {
        window.history.back();
      }
    });
    document.getElementById('wc-btn-menu').addEventListener('click', () => {
      renderHistory();
      overlay.classList.add('is-open');
    });
    document.getElementById('wc-modal-close').addEventListener('click', () => {
      overlay.classList.remove('is-open');
    });
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.classList.remove('is-open');
    });
    swMus.addEventListener('click', () => { musOn = !musOn; syncAudio(); });
    swSfx.addEventListener('click', () => { sfxOn = !sfxOn; syncAudio(); });
    btnFil.addEventListener('click', () => { lang = 'fil'; setLang('fil'); renderLang(); });
    btnEn.addEventListener('click', () => { lang = 'en'; setLang('en'); renderLang(); });
    tabRules.addEventListener('click', () => setTab('rules'));
    tabHist.addEventListener('click', () => { renderHistory(); setTab('history'); });

    syncAudio();
    renderLang();
    setTab('rules');

    // Hide the in-canvas top-left OVERTAKE logo and apply saved audio prefs once Pixi mounts
    let logoHidden = false;
    let sfxApplied = false;
    const hideLogoTimer = setInterval(() => {
      const ot = window.__ot;
      if (!logoHidden && ot && ot.hud && ot.hud.logo) {
        ot.hud.logo.visible = false;
        if (ot.hud.logoMask) ot.hud.logoMask.visible = false;
        if (ot.hud.logoBand) ot.hud.logoBand.visible = false;
        if (ot.hud.logoBandCore) ot.hud.logoBandCore.visible = false;
        logoHidden = true;
      }
      if (!sfxApplied && ot && ot.sfx) {
        try {
          ot.sfx.setMusic(musOn);
          ot.sfx.setSound(sfxOn);
        } catch (e) {}
        sfxApplied = true;
      }
      if (logoHidden && sfxApplied) clearInterval(hideLogoTimer);
    }, 150);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectUI);
  } else {
    injectUI();
  }
})();
