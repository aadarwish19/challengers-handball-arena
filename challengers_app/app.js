(() => {
  const client = new window.ChallengersClient();
  const appEl = document.getElementById('app');
  const modalRoot = document.getElementById('modal-root');
  const toastRoot = document.getElementById('toast-root');

  const isViewer = () => client.role === 'viewer';

  const AVAILABLE_GENS = ['1st team', '2008', '2010', '2012', '2014'];
  const BIRTH_YEARS = ['2014', '2012', '2010', '2008', '1st Team'];
  const FORMATS = ['Group Stage & Knockouts', 'Group A & Group B', 'Cup Bracket (Knockout)', 'Single Elimination'];

  const state = {
    view: client.isLoggedIn ? 'dashboard' : 'login',
    clubId: null,
    clubGen: null,
    clubDiv: 'Boys',
    tournamentDivision: 'Boys',
    tournamentSearch: '',
    tournamentId: null,
    tournamentTab: 'overview',
    competitorSearch: '',
    competitorGroupFilter: 'all',
    competitorSort: 'points',
    selectedMatchRound: 'all',
    selectedWeek: 'all',
    fixturesDate: new Date().toISOString().slice(0, 10)
  };

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Modern SVG Icon Library
  const icons = {
    dashboard: `<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></svg>`,
    clubs: `<svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    tournaments: `<svg viewBox="0 0 24 24"><path d="M6 9H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h2"/><path d="M18 9h2a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-2"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.45 1-1 1H7a1 1 0 0 0-1 1v1h12v-1a1 1 0 0 0-1-1h-2c-.55 0-1-.45-1-1v-2.34"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2z"/></svg>`,
    fixtures: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polygon points="12 8 8 12 10 16 14 16 16 12 12 8"/><line x1="12" y1="2" x2="12" y2="8"/><line x1="2.05" y1="12" x2="8" y2="12"/><line x1="21.95" y1="12" x2="16" y2="12"/><line x1="5.5" y1="18.5" x2="10" y2="16"/><line x1="18.5" y1="18.5" x2="14" y2="16"/></svg>`,
    plus: `<svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
    crown: `<svg viewBox="0 0 24 24"><path d="M2 4l3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14v1a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-1z"/></svg>`,
    zap: `<svg viewBox="0 0 24 24"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
    refresh: `<svg viewBox="0 0 24 24"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>`,
    check: `<svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>`,
    cross: `<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    trash: `<svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>`,
    edit: `<svg viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
    eye: `<svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
    settings: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
    calendar: `<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
    mapPin: `<svg viewBox="0 0 24 24"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
    logout: `<svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
    arrowRight: `<svg viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>`,
    arrowLeft: `<svg viewBox="0 0 24 24"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>`,
    trophy: `<svg viewBox="0 0 24 24"><path d="M6 9H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h2"/><path d="M18 9h2a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-2"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.45 1-1 1H7a1 1 0 0 0-1 1v1h12v-1a1 1 0 0 0-1-1h-2c-.55 0-1-.45-1-1v-2.34"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2z"/></svg>`,
    users: `<svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    user: `<svg viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    lock: `<svg viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
    download: `<svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
    printer: `<svg viewBox="0 0 24 24"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>`,
    shieldCheck: `<svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>`,
    copy: `<svg viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
    share: `<svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>`,
    bell: `<svg viewBox="0 0 24 24"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
    heart: `<svg viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
    heartFill: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`
  };

  function icon(name, size = 18, extraCls = '') {
    const svg = icons[name] || icons.zap;
    return `<span class="svg-icon ${extraCls}" style="width:${size}px;height:${size}px;">${svg}</span>`;
  }

  function toast(message, type = 'success') {
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    toastRoot.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  function showViewError(msg) {
    const view = document.getElementById('viewContent');
    if (view) {
      view.innerHTML = `
        <div class="card" style="border-color:var(--red);background:rgba(239,68,68,0.06);">
          <div class="row-gap" style="color:var(--red);margin-bottom:8px;">
            ${icon('cross', 20)}
            <h3 style="font-size:16px;font-weight:900;">Error Loading View</h3>
          </div>
          <p class="text-dim" style="font-size:13px;">${esc(msg)}</p>
          <button class="btn btn-secondary btn-sm" style="margin-top:14px;" onclick="location.reload()">Reload Application</button>
        </div>
      `;
    } else {
      toast(msg, 'error');
    }
  }

  const PALETTES = [
    ['#3b82f6', '#1d4ed8'],
    ['#eab308', '#a16207'],
    ['#10b981', '#047857'],
    ['#ef4444', '#b91c1c'],
    ['#8b5cf6', '#6d28d9'],
    ['#ec4899', '#be185d'],
    ['#06b6d4', '#0e7490'],
    ['#f97316', '#c2410c']
  ];

  function getClubColors(name) {
    let hash = 0;
    const str = String(name || '');
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash |= 0;
    }
    const idx = Math.abs(hash) % PALETTES.length;
    return PALETTES[idx];
  }

  function avatarHtml(name, logoUrl, size = 40) {
    const resolved = client.resolveLogo(logoUrl);
    const cleanName = String(name || '?').trim();
    const initials = cleanName
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => (w[0] || '').toUpperCase())
      .join('') || '?';

    const [c1, c2] = getClubColors(cleanName);
    const fontSize = Math.max(10, Math.round(size * 0.36));

    if (resolved) {
      return `
        <div class="club-avatar" style="width:${size}px;height:${size}px;background:linear-gradient(135deg,${c1},${c2});">
          <img src="${esc(resolved)}" alt="${esc(cleanName)}" 
               onerror="this.style.display='none';this.nextElementSibling.style.display='flex';">
          <span style="display:none;width:100%;height:100%;align-items:center;justify-content:center;font-size:${fontSize}px;">${esc(initials)}</span>
        </div>
      `;
    }

    return `
      <div class="club-avatar" style="width:${size}px;height:${size}px;font-size:${fontSize}px;background:linear-gradient(135deg,${c1},${c2});border-color:rgba(255,255,255,0.25);">
        <span>${esc(initials)}</span>
      </div>
    `;
  }

  function statusPill(status, matchDate) {
    let s = String(status || 'Scheduled');
    if (s.toLowerCase() === 'scheduled' && matchDate) {
      const d = new Date(String(matchDate).replace(' ', 'T'));
      if (!Number.isNaN(d.getTime())) {
        const now = Date.now();
        // If match time has arrived and within 2 hours of kickoff, automatically display as Live
        if (now >= d.getTime() && now < (d.getTime() + 2 * 60 * 60 * 1000)) {
          s = 'Live';
        }
      }
    }
    const low = s.toLowerCase();
    let cls = 'pill-muted';
    if (low === 'live') cls = 'pill-red';
    else if (low === 'finished') cls = 'pill-green';
    else if (low === 'active') cls = 'pill-gold';
    return `<span class="pill ${cls}">${esc(s)}</span>`;
  }

  function formatDateTime(str) {
    const d = new Date(String(str || '').replace(' ', 'T'));
    if (Number.isNaN(d.getTime())) return esc(str);
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function formatTime(str) {
    const d = new Date(String(str || '').replace(' ', 'T'));
    if (Number.isNaN(d.getTime())) return esc(str);
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
  }

  function formatLastH2HBadge(m) {
    const h2h = m?.last_h2h;
    if (!h2h) {
      return `<div style="font-size:10px;color:var(--text-muted);margin-top:3px;display:inline-flex;align-items:center;gap:4px;">
        <span>⚔️ Last: First meeting</span>
      </div>`;
    }
    const hScore = Number(h2h.home_score || 0);
    const aScore = Number(h2h.away_score || 0);
    return `
      <div style="font-size:10.5px;color:var(--text-dim);margin-top:3px;display:inline-flex;align-items:center;gap:5px;background:rgba(253,112,33,0.08);padding:2px 7px;border-radius:6px;border:1px solid rgba(253,112,33,0.18);white-space:nowrap;">
        <span style="color:var(--gold);font-weight:800;">⚔️ Last Match:</span>
        <span style="font-weight:800;color:#ffffff;">${esc(h2h.home_team)} ${hScore} - ${aScore} ${esc(h2h.away_team)}</span>
      </div>
    `;
  }

  function openModal(title, bodyHtml, { wide = false } = {}) {
    modalRoot.innerHTML = `
      <div class="modal-backdrop" id="modalBackdrop">
        <div class="modal-card ${wide ? 'wide' : ''}">
          <div class="modal-header">
            <h3 style="font-size:15px;font-weight:800;text-transform:uppercase;">${esc(title)}</h3>
            <button class="btn btn-secondary btn-sm" id="closeModalBtn">✕</button>
          </div>
          <div id="modalBody">${bodyHtml}</div>
        </div>
      </div>
    `;
    document.getElementById('closeModalBtn').onclick = closeModal;
    document.getElementById('modalBackdrop').onclick = (e) => {
      if (e.target.id === 'modalBackdrop') closeModal();
    };
  }

  function closeModal() {
    modalRoot.innerHTML = '';
  }

  async function openNotificationsModal() {
    openModal('🔔 Alerts & Followed Updates', `
      <div class="card text-dim" style="text-align:center;padding:20px;">Loading alerts...</div>
    `);

    try {
      const res = await client.request('notifications', { params: { username: client.username } });
      const notifs = res.notifications || [];
      const fTourneys = client.followedTournaments || [];
      const fClubs = client.followedClubs || [];
      const gen = client.preferredGeneration || '2014';
      const cName = client.followedClubName || 'None';

      const modalBody = document.getElementById('modalBody');
      if (!modalBody) return;

      modalBody.innerHTML = `
        <div class="stack" style="gap:16px;">
          <div style="background:var(--surface);border:1px solid var(--border-gold);padding:14px;border-radius:var(--radius-md);">
            <div class="row-between">
              <span style="font-size:12px;font-weight:700;color:var(--gold-bright);">Your Following Preferences:</span>
              <span class="pill pill-gold">${icon('heartFill', 11)} Active Follows</span>
            </div>
            <div class="grid-2" style="margin-top:8px;font-size:12px;">
              <div>Category: <strong class="text-gold">Cat. ${esc(gen)}</strong></div>
              <div>Favorite Club: <strong class="text-gold">${esc(cName)}</strong></div>
            </div>
          </div>

          <div class="row-between">
            <h4 style="font-size:13px;font-weight:800;text-transform:uppercase;letter-spacing:0.5px;">Live Feed & Updates</h4>
            <span class="text-dim" style="font-size:11px;">Real-time match & tournament alerts</span>
          </div>

          <div class="stack" style="gap:8px;max-height:360px;overflow-y:auto;padding-right:4px;">
            ${notifs.length === 0 ? `
              <div class="card text-muted" style="text-align:center;padding:24px;">No notifications at this moment. Follow tournaments or clubs to receive live alerts!</div>
            ` : notifs.map(n => {
              const isRelevant = (n.generation && n.generation === gen) ||
                                 (n.tournament_id && fTourneys.includes(n.tournament_id)) ||
                                 (n.club_id && fClubs.includes(n.club_id)) ||
                                 (n.club_name && n.club_name === cName);
              return `
                <div class="card" style="padding:12px 16px;background:${isRelevant ? 'rgba(253,112,33,0.06)' : 'var(--surface-card)'};border-color:${isRelevant ? 'var(--border-gold)' : 'var(--border)'};">
                  <div class="row-between" style="align-items:flex-start;">
                    <div class="row-gap" style="gap:8px;">
                      <span class="${isRelevant ? 'text-gold' : 'text-dim'}">${icon(n.type === 'match' ? 'fixtures' : 'trophy', 16)}</span>
                      <strong style="font-size:13px;">${esc(n.title)}</strong>
                    </div>
                    <span class="text-dim" style="font-size:11px;">${esc(n.time || 'Recently')}</span>
                  </div>
                  <p class="text-dim" style="font-size:12px;margin-top:6px;line-height:1.4;">${esc(n.message)}</p>
                  ${isRelevant ? `
                    <div style="margin-top:8px;">
                      <span class="pill pill-gold" style="font-size:10px;padding:2px 6px;">⭐ Followed Alert</span>
                    </div>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>

          <div class="row-gap" style="justify-content:flex-end;margin-top:8px;">
            <button class="btn btn-secondary" onclick="document.getElementById('closeModalBtn').click()">Close</button>
          </div>
        </div>
      `;
    } catch (err) {
      const modalBody = document.getElementById('modalBody');
      if (modalBody) modalBody.innerHTML = `<div class="card text-red">${esc(err.message)}</div>`;
    }
  }

  function openVipModal() {
    openModal('👑 Upgrade to VIP Membership', `
      <div class="stack" style="gap:16px;">
        <div style="text-align:center;padding:14px;background:rgba(253,112,33,0.08);border-radius:var(--radius-md);border:1.5px solid var(--border-gold-glow);">
          <div style="font-size:32px;margin-bottom:6px;">👑</div>
          <h2 class="heading-font gold-gradient-text" style="font-size:22px;font-weight:900;">Challenger's VIP Pass</h2>
          <p class="text-dim" style="font-size:12.5px;margin-top:4px;">Unrestricted access to all age generations, all tournament brackets, live match schedules, and deep analytics.</p>
        </div>

        <div class="grid-2" style="gap:12px;">
          <div class="card" style="border:1.5px solid var(--border-gold);background:var(--surface-card);padding:18px;text-align:center;">
            <span class="pill pill-gold" style="font-size:10px;">Monthly Plan</span>
            <div class="heading-font gold-gradient-text" style="font-size:26px;font-weight:900;margin:10px 0 4px;">200 EGP</div>
            <span class="text-dim" style="font-size:11.5px;">Billed monthly</span>
            <button class="btn btn-gold" id="chooseVipMonthlyBtn" style="width:100%;margin-top:14px;padding:8px 12px;font-size:12.5px;">
              <span>Select Monthly</span>
            </button>
          </div>

          <div class="card" style="border:1.5px solid var(--gold);background:rgba(253,112,33,0.06);padding:18px;text-align:center;position:relative;">
            <span class="pill pill-gold" style="font-size:10px;background:var(--gold);color:#fff;">Best Value • Save 400 EGP</span>
            <div class="heading-font gold-gradient-text" style="font-size:26px;font-weight:900;margin:10px 0 4px;">2000 EGP</div>
            <span class="text-dim" style="font-size:11.5px;">1 Year Access (Instead of <s>2400 EGP</s>)</span>
            <button class="btn btn-gold" id="chooseVipYearlyBtn" style="width:100%;margin-top:14px;padding:8px 12px;font-size:12.5px;">
              <span>Select Yearly</span>
            </button>
          </div>
        </div>

        <!-- Instapay Payment Box -->
        <div class="card" style="border:1.5px solid var(--gold);background:rgba(253,112,33,0.06);padding:16px;border-radius:12px;">
          <div class="row-between" style="margin-bottom:10px;">
            <div class="row-gap" style="gap:8px;">
              <span style="font-size:20px;">⚡</span>
              <div>
                <strong style="font-size:13.5px;color:#fff;">Pay with Instapay (Bank Account)</strong>
                <p class="text-dim" style="font-size:11px;margin-top:1px;">Instant verification via official Instapay account</p>
              </div>
            </div>
            <span class="pill pill-gold" style="font-size:10.5px;font-weight:900;">Instapay</span>
          </div>

          <div class="row-between" style="background:var(--bg);border:1px solid var(--border-gold);padding:10px 14px;border-radius:10px;margin-bottom:10px;">
            <div>
              <div class="text-dim" style="font-size:10px;text-transform:uppercase;letter-spacing:0.8px;">Instapay Account / Mobile</div>
              <div class="heading-font gold-gradient-text" style="font-size:20px;font-weight:900;letter-spacing:1px;" id="instapayPhone">01118757333</div>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="copyInstapayBtn" style="padding:6px 12px;font-size:11.5px;">
              ${icon('copy', 13)}
              <span id="copyInstapayLabel">Copy Number</span>
            </button>
          </div>

          <div style="font-size:11.5px;line-height:1.6;color:var(--text-dim);margin-bottom:12px;">
            📸 <strong>Payment Steps:</strong><br>
            1. Open Instapay and transfer <strong>200 EGP</strong> (Monthly) or <strong>2000 EGP</strong> (Yearly) to Bank Account: <strong class="text-gold">01118757333</strong>.<br>
            2. Take a <strong>screenshot of the successful transaction</strong>.<br>
            3. Send the screenshot on WhatsApp to <strong>01118757333</strong> with your username (<strong class="text-gold">${esc(client.username)}</strong>) for instant confirmation.
          </div>

          <div class="row-gap" style="gap:8px;flex-wrap:wrap;">
            <a href="https://wa.me/201118757333?text=${encodeURIComponent('Hello Challenger\'s Handball Management, I have sent the VIP subscription payment via Instapay to 01118757333 for user: ' + client.username + '. Here is my transaction screenshot:')}" target="_blank" class="btn btn-gold" style="text-decoration:none;font-size:12px;display:inline-flex;align-items:center;gap:6px;">
              <span>💬 Send Screenshot on WhatsApp (01118757333)</span>
            </a>
          </div>
        </div>

        <div style="font-size:11.5px;color:var(--text-dim);line-height:1.5;background:var(--bg);padding:12px;border-radius:10px;border:1px solid var(--border);">
          ✔️ <strong>What's Included:</strong> Access to all 5 generations (1st Team, 2008, 2010, 2012, 2014) • Unlimited tournament brackets & standings • Custom club tracking & instant notification alerts.
        </div>

        <div class="row-gap" style="justify-content:flex-end;">
          <button class="btn btn-secondary" onclick="document.getElementById('closeModalBtn').click()">Close</button>
        </div>
      </div>
    `);

    const copyBtn = document.getElementById('copyInstapayBtn');
    if (copyBtn) {
      copyBtn.onclick = () => {
        navigator.clipboard.writeText('01118757333').then(() => {
          const lbl = document.getElementById('copyInstapayLabel');
          if (lbl) lbl.textContent = 'Copied!';
          setTimeout(() => { if (lbl) lbl.textContent = 'Copy Number'; }, 2000);
          toast('Instapay number 01118757333 copied to clipboard!');
        }).catch(() => {
          toast('Instapay number: 01118757333');
        });
      };
    }

    const activateVip = async (plan) => {
      client.subscriptionTier = 'vip';
      client.saveSettings();
      try {
        await client.request('update_preferences', {
          method: 'POST',
          body: { username: client.username, subscription_tier: 'vip' }
        });
      } catch (_) {}
      closeModal();
      toast(`🎉 Congratulations! VIP Full Access (${plan}) activated! Send screenshot to 01118757333.`);
      render();
    };

    const mBtn = document.getElementById('chooseVipMonthlyBtn');
    if (mBtn) mBtn.onclick = () => activateVip('Monthly');
    const yBtn = document.getElementById('chooseVipYearlyBtn');
    if (yBtn) yBtn.onclick = () => activateVip('Yearly');
  }

  function openConnectionModal() {
    openModal('Connection Settings', `
      <form id="connForm" class="stack">
        <label class="row-between" style="cursor:pointer;padding:10px;border:1px solid var(--border);border-radius:12px;background:var(--bg);">
          <div>
            <div style="font-size:13px;font-weight:700;">Live XAMPP MySQL API</div>
            <div class="text-dim" style="font-size:11px;">Disable to use Offline Demo Mode (localStorage)</div>
          </div>
          <input type="checkbox" id="connLiveToggle" ${client.mode === 'api' ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--gold);">
        </label>
        <div class="field">
          <label class="label">PHP API URL</label>
          <input class="input" id="connApiUrl" value="${esc(client.apiBaseUrl)}" placeholder="https://challengers-arena.rf.gd/api.php">
        </div>
        <div class="row-gap" style="justify-content:flex-end;">
          <button type="button" class="btn btn-secondary" onclick="document.getElementById('closeModalBtn').click()">Cancel</button>
          <button type="submit" class="btn btn-gold">Save Settings</button>
        </div>
      </form>
    `);

    document.getElementById('connForm').onsubmit = (e) => {
      e.preventDefault();
      const useLive = document.getElementById('connLiveToggle').checked;
      client.mode = useLive ? 'api' : 'demo';
      client.apiBaseUrl = document.getElementById('connApiUrl').value.trim() || 'https://challengers-arena.rf.gd/api.php';
      client.saveSettings();
      closeModal();
      toast(`Switched to ${useLive ? 'Live MySQL API' : 'Offline Demo Mode'}`);
      render();
    };
  }

  function navigate(view, extra = {}) {
    Object.assign(state, { view, ...extra });
    render();
  }

  function renderShell(innerHtml) {
    const todayFormatted = new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    const initial = (client.username[0] || 'A').toUpperCase();
    const isAdmin = client.role === 'admin';
    const navItems = [
      { id: 'dashboard', label: 'Overview', iconName: 'dashboard' },
      { id: 'clubs', label: 'Clubs', iconName: 'clubs' },
      { id: 'tournaments', label: 'Tournaments', iconName: 'tournaments' },
      { id: 'fixtures', label: 'Fixtures of the Day', iconName: 'fixtures' },
      ...(isAdmin
        ? [{ id: 'users', label: 'User Accounts', iconName: 'users' }]
        : [{ id: 'profile', label: 'My Profile', iconName: 'user' }])
    ];

    const activeNav = state.view === 'club_profile'
      ? 'clubs'
      : state.view === 'tournament_details'
        ? 'tournaments'
        : state.view;

    appEl.innerHTML = `
      <div class="app-shell">
        <aside class="sidebar">
          <div style="padding:24px 20px;">
            <div class="sidebar-brand">
              <div class="brand-mark" style="overflow:hidden;padding:0;display:flex;align-items:center;justify-content:center;background:#161922;border:1px solid var(--border-gold);">
                <img src="./logo_square.png" alt="Challenger's Logo" style="width:100%;height:100%;object-fit:cover;border-radius:12px;">
              </div>
              <div>
                <div class="gold-gradient-text heading-font" style="font-size:17px;font-weight:900;letter-spacing:1px;text-transform:uppercase;">Challenger's</div>
                <div class="text-dim" style="font-size:10px;text-transform:uppercase;letter-spacing:1.2px;font-weight:700;">Handball Arena</div>
              </div>
            </div>
            <nav class="nav-list">
              ${navItems.map((n) => `
                <button class="nav-btn ${activeNav === n.id ? 'active' : ''}" data-nav="${n.id}">
                  ${icon(n.iconName, 20)}
                  <span>${esc(n.label)}</span>
                </button>
              `).join('')}
            </nav>
          </div>
          <div style="padding:16px 20px;border-top:1px solid var(--border);" class="stack" style="gap:6px;">
            ${isAdmin ? `
              <button class="nav-btn ${activeNav === 'profile' ? 'active' : ''}" data-nav="profile" style="margin-bottom:6px;">
                ${icon('user', 18)}
                <span>My Profile</span>
              </button>
            ` : ''}
            <button class="nav-btn text-red" id="signOutBtn">
              ${icon('logout', 18)}
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        <div class="main-area">
          <header class="topbar">
            <div>
              <div class="text-dim" style="font-size:12px;font-weight:700;">Welcome back, ${esc(client.username)} ${isViewer() ? '<span class="pill pill-muted" style="margin-left:6px;">Viewer (Read-Only)</span>' : '<span class="pill pill-gold" style="margin-left:6px;">Administrator</span>'}</div>
              <div class="text-gold" style="font-size:11.5px;font-weight:700;display:flex;align-items:center;gap:6px;margin-top:2px;">
                ${icon('calendar', 13)}
                <span>${esc(todayFormatted)}</span>
              </div>
            </div>
            <div class="row-gap">
              <button class="btn btn-secondary btn-sm" id="notifBellBtn" title="View Notifications & Follow Alerts" style="position:relative;padding:8px 12px;border-radius:var(--radius-md);">
                ${icon('bell', 16)}
                <span style="font-size:12px;font-weight:700;">Alerts</span>
                <span id="notifBadge" style="position:absolute;top:-4px;right:-4px;width:10px;height:10px;background:var(--gold);border-radius:50%;box-shadow:0 0 8px var(--gold);"></span>
              </button>
              <button class="pill pill-gold" id="connPillBtn" title="Change API/Demo Mode">
                <span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${client.mode === 'api' ? 'var(--green)' : 'var(--gold)'};box-shadow:0 0 6px ${client.mode === 'api' ? 'var(--green)' : 'var(--gold)'};"></span>
                <span>${client.mode === 'api' ? 'Live MySQL API' : 'Offline Demo Mode'}</span>
              </button>
              <div class="row-gap" style="background:var(--surface);border:1px solid var(--border);padding:6px 12px;border-radius:var(--radius-md);">
                <div style="width:30px;height:30px;border-radius:10px;background:${isViewer() ? 'linear-gradient(135deg,#64748b,#475569)' : 'linear-gradient(135deg,var(--gold-bright),var(--gold-dark))'};color:#0b0d14;font-weight:900;font-size:13px;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,0.3);">${esc(initial)}</div>
                <div style="line-height:1.2;">
                  <span style="font-size:12.5px;font-weight:700;display:block;">${esc(client.username)}</span>
                  <span class="text-dim" style="font-size:10px;text-transform:uppercase;font-weight:800;">${isViewer() ? 'Viewer' : 'Admin'}</span>
                </div>
              </div>
            </div>
          </header>

          <main class="content" id="viewContent">${innerHtml}</main>
        </div>
      </div>

      <nav class="bottom-nav">
        <div class="bottom-nav-inner">
          ${navItems.map((n) => `
            <button class="bottom-nav-btn ${activeNav === n.id ? 'active' : ''}" data-nav="${n.id}">
              ${icon(n.iconName, 22)}
              <span>${esc(n.id === 'fixtures' ? 'Fixtures' : n.label)}</span>
            </button>
          `).join('')}
        </div>
      </nav>
    `;

    document.querySelectorAll('[data-nav]').forEach((btn) => {
      btn.onclick = () => {
        const targetView = btn.dataset.nav;
        if (targetView && targetView !== state.view) {
          navigate(targetView);
        }
      };
    });

    const notifBtn = document.getElementById('notifBellBtn');
    if (notifBtn) {
      notifBtn.onclick = () => openNotificationsModal();
    }

    const connBtn = document.getElementById('connPillBtn');
    if (connBtn) {
      connBtn.onclick = () => openConnectionModal();
    }

    const signOutBtn = document.getElementById('signOutBtn');
    if (signOutBtn) {
      signOutBtn.onclick = () => {
        client.isLoggedIn = false;
        client.saveSettings();
        navigate('login');
      };
    }
  }

  async function renderLogin() {
    let mode = 'login'; // 'login' or 'signup'
    let availableClubs = [];
    try {
      const clubsRes = await client.request('clubs');
      availableClubs = clubsRes.clubs || [];
    } catch (_) {}

    function renderCard() {
      const isSignup = mode === 'signup';
      appEl.innerHTML = `
        <div class="login-page">
          <div class="ambient-orb top-left"></div>
          <div class="ambient-orb bottom-right"></div>
          <div class="login-card" style="${isSignup ? 'max-width:520px;' : 'max-width:440px;'}">
            <div class="emblem-box" style="width:110px;height:110px;padding:0;overflow:hidden;border-radius:22px;border:2px solid var(--border-gold-glow);box-shadow:0 0 25px rgba(253,112,33,0.35);background:#161922;display:flex;align-items:center;justify-content:center;">
              <img src="./logo_square.png" alt="Challenger's Logo" style="width:100%;height:100%;object-fit:cover;">
            </div>
            <h1 class="login-title gold-gradient-text" style="font-size:28px;letter-spacing:1px;margin-bottom:2px;">Challenger's</h1>
            <p class="login-subtitle" style="text-transform:uppercase;letter-spacing:2px;font-weight:700;font-size:11px;color:var(--text-dim);margin-bottom:20px;">Handball Arena Management</p>

            <div class="segmented" style="margin-bottom:18px;">
              <button class="seg-btn ${!isSignup ? 'active' : ''}" id="tabLoginBtn">Sign In</button>
              <button class="seg-btn ${isSignup ? 'active' : ''}" id="tabSignupBtn">Sign Up (Viewer & Fans)</button>
            </div>

            <form id="authForm" class="stack">
              ${isSignup ? `
                <div class="field">
                  <label class="label">Full Name</label>
                  <input class="input" id="authFullName" required placeholder="e.g. Captain Kareem">
                </div>
                <div class="grid-2" style="gap:12px;">
                  <div class="field">
                    <label class="label">Mobile Number (رقم الموبايل)</label>
                    <input class="input" id="authPhone" type="tel" required placeholder="e.g. 01012345678">
                  </div>
                  <div class="field">
                    <label class="label">I am a (صفتك في المنظومة)</label>
                    <select class="select" id="authUserType" required>
                      <option value="fan">Fan / Supporter (مشجع)</option>
                      <option value="player">Player (لاعب)</option>
                      <option value="coach">Coach (مدرب)</option>
                      <option value="referee">Referee (حكم)</option>
                      <option value="parent">Parent (ولي أمر)</option>
                    </select>
                  </div>
                </div>
              ` : ''}
              <div class="field">
                <label class="label">Username</label>
                <input class="input" id="authUser" required value="${isSignup ? '' : esc(client.username || 'admin')}" placeholder="Enter your username">
              </div>
              <div class="field">
                <label class="label">Password</label>
                <input class="input" id="authPass" type="password" required value="${isSignup ? '' : 'admin'}" placeholder="••••••••••••">
              </div>

              ${isSignup ? `
                <div class="grid-3" style="gap:10px;">
                  <div class="field">
                    <label class="label">Generation (المواليد)</label>
                    <select class="select" id="authGeneration">
                      ${BIRTH_YEARS.map(y => `<option value="${esc(y)}" ${y === '2014' ? 'selected' : ''}>Cat. ${esc(y)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="field">
                    <label class="label">Division (النوع)</label>
                    <select class="select" id="authGender">
                      <option value="Boys" selected>Boys (بنين)</option>
                      <option value="Girls">Girls (بنات)</option>
                    </select>
                  </div>
                  <div class="field">
                    <label class="label">Favorite Club</label>
                    <select class="select" id="authClub">
                      <option value="">-- Choose Club --</option>
                      ${availableClubs.map(c => `<option value="${c.id}" data-club-name="${esc(c.club_name)}">${esc(c.club_name)}</option>`).join('')}
                    </select>
                  </div>
                </div>

                <div class="field" style="margin-top:6px;">
                  <label class="label" style="font-weight:800;color:var(--gold-bright);">Select Membership Package</label>
                  <div class="grid-2" style="gap:10px;">
                    <label class="card interactive" style="padding:12px;border:1.5px solid var(--border);border-radius:12px;cursor:pointer;background:var(--bg);">
                      <input type="radio" name="authTier" value="free" checked style="accent-color:var(--gold);margin-right:6px;">
                      <strong style="font-size:13px;display:block;margin-top:4px;">Free Account</strong>
                      <span class="text-dim" style="font-size:11px;line-height:1.4;display:block;margin-top:2px;">1 Generation • Up to 2 Tournaments access</span>
                      <span class="pill pill-muted" style="margin-top:6px;font-size:10px;">0 EGP Free</span>
                    </label>

                    <label class="card interactive" style="padding:12px;border:1.5px solid var(--border-gold-glow);border-radius:12px;cursor:pointer;background:rgba(253,112,33,0.06);">
                      <input type="radio" name="authTier" value="vip" style="accent-color:var(--gold);margin-right:6px;">
                      <strong class="text-gold" style="font-size:13px;display:block;margin-top:4px;">👑 VIP Full Access</strong>
                      <span class="text-dim" style="font-size:11px;line-height:1.4;display:block;margin-top:2px;">All Generations • All Tournaments & Results</span>
                      <div class="row-between" style="margin-top:6px;font-size:10.5px;">
                        <span class="pill pill-gold">200 EGP / Mo</span>
                        <span class="pill pill-gold" title="Save 400 EGP!">2000 EGP / Yr <s style="opacity:0.6;">2400</s></span>
                      </div>
                    </label>
                  </div>
                </div>

                <div class="viewer-banner" style="margin:4px 0;">
                  <span>🔔 <strong>Instant Follow & Live Alerts</strong>: Get live fixtures, score updates & tournament brackets right on your dashboard!</span>
                </div>
              ` : `
                <div style="font-size:11.5px;color:var(--text-dim);display:flex;gap:12px;margin:2px 0;">
                  <span>Admin: <strong>admin</strong> / <strong>admin</strong></span>
                  <span>Viewer: <strong>viewer</strong> / <strong>viewer</strong></span>
                </div>
              `}

              <div style="padding:10px 12px;border-radius:12px;background:var(--bg);border:1px solid var(--border);" class="stack">
                <label class="row-between" style="cursor:pointer;">
                  <span style="font-size:12px;font-weight:700;color:var(--gold-bright);">Connect to Live MySQL (api.php)</span>
                  <input type="checkbox" id="authUseApi" ${client.mode === 'api' ? 'checked' : ''} style="width:16px;height:16px;accent-color:var(--gold);">
                </label>
                <input class="input" id="authApiUrl" value="${esc(client.apiBaseUrl)}" placeholder="https://challengers-arena.rf.gd/api.php" style="font-size:11.5px;padding:6px 10px;">
              </div>

              <button type="submit" class="btn btn-gold" style="width:100%;padding:14px;">
                ${isSignup ? 'Create Account & Follow' : 'Access Dashboard'}
              </button>
            </form>

            <div style="margin-top:20px;padding-top:14px;border-top:1px solid var(--border);text-align:center;">
              <span class="text-muted" style="font-size:11px;">Installable Web & Desktop App • Offline Ready</span>
            </div>
          </div>
        </div>
      `;

      document.getElementById('tabLoginBtn').onclick = () => { mode = 'login'; renderCard(); };
      document.getElementById('tabSignupBtn').onclick = () => { mode = 'signup'; renderCard(); };

      document.getElementById('authForm').onsubmit = async (e) => {
        e.preventDefault();
        client.mode = document.getElementById('authUseApi').checked ? 'api' : 'demo';
        client.apiBaseUrl = document.getElementById('authApiUrl').value.trim() || 'https://challengers-arena.rf.gd/api.php';

        const username = document.getElementById('authUser').value.trim();
        const password = document.getElementById('authPass').value;

        try {
          if (isSignup) {
            const fullName = document.getElementById('authFullName').value.trim();
            const phone = document.getElementById('authPhone').value.trim();
            const userType = document.getElementById('authUserType').value;
            const gen = document.getElementById('authGeneration').value;
            const gender = document.getElementById('authGender').value;
            const tierEl = document.querySelector('input[name="authTier"]:checked');
            const tier = tierEl ? tierEl.value : 'free';
            const clubSelect = document.getElementById('authClub');
            const clubId = clubSelect.value ? Number(clubSelect.value) : null;
            const clubName = clubSelect.selectedOptions[0]?.dataset?.clubName || null;

            const res = await client.request('signup', {
              method: 'POST',
              body: {
                username,
                password,
                full_name: fullName,
                phone,
                user_type: userType,
                subscription_tier: tier,
                preferred_generation: gen,
                preferred_gender: gender,
                followed_club_id: clubId,
                followed_club_name: clubName,
                followed_clubs: clubId ? [clubId] : []
              }
            });
            client.username = res.user?.username || username;
            client.role = res.user?.role || 'viewer';
            client.subscriptionTier = res.user?.subscription_tier || tier;
            client.phone = phone;
            client.userType = userType;
            client.preferredGeneration = gen;
            client.preferredGender = gender;
            client.followedClubId = clubId;
            client.followedClubName = clubName;
            client.followedClubs = clubId ? [clubId] : [];
            client.isLoggedIn = true;
            client.saveSettings();
            
            // Switch state to preferred generation and division view directly
            state.tournamentDivision = gender;
            state.clubGen = gen;
            state.clubDiv = gender;
            
            toast(`Account created (${tier.toUpperCase()})! Following ${clubName ? clubName + ' & ' : ''}Cat. ${gen} (${gender}).`);
            navigate('dashboard');
          } else {
            const res = await client.request('login', {
              method: 'POST',
              body: { username, password }
            });
            client.username = res.user?.username || username;
            client.role = res.user?.role || 'admin';
            client.subscriptionTier = res.user?.subscription_tier || (client.role === 'admin' ? 'vip' : 'free');
            if (res.user?.phone) client.phone = res.user.phone;
            if (res.user?.user_type) client.userType = res.user.user_type;
            if (res.user?.preferred_generation) client.preferredGeneration = res.user.preferred_generation;
            if (res.user?.preferred_gender) client.preferredGender = res.user.preferred_gender;
            if (res.user?.followed_club_id) client.followedClubId = res.user.followed_club_id;
            if (res.user?.followed_club_name) client.followedClubName = res.user.followed_club_name;
            if (Array.isArray(res.user?.followed_tournaments)) client.followedTournaments = res.user.followed_tournaments;
            if (Array.isArray(res.user?.followed_clubs)) client.followedClubs = res.user.followed_clubs;
            client.isLoggedIn = true;
            client.saveSettings();
            toast(`Logged in as ${client.role === 'admin' ? 'Administrator' : `Viewer (${client.subscriptionTier.toUpperCase()})`}`);
            navigate('dashboard');
          }
        } catch (err) {
          toast(err.message, 'error');
        }
      };
    }

    renderCard();
  }

  async function renderDashboard() {
    renderShell(`<div class="card text-dim">Loading dashboard...</div>`);
    try {
      const [summary, todayData, tourneysData] = await Promise.all([
        client.request('dashboard'),
        client.request('fixtures_today'),
        client.request('tournaments')
      ]);

      const fixtures = todayData.fixtures || [];
      const allTourneys = tourneysData.tournaments || [];
      
      // Determine followed tournament
      const followedTId = client.followedTournaments && client.followedTournaments.length > 0
        ? client.followedTournaments[0]
        : (allTourneys[0]?.id || 1);
      
      let followedTourney = allTourneys.find((t) => t.id === followedTId) || allTourneys[0];
      let recentResults = [];
      if (followedTourney) {
        try {
          const tDetails = await client.request('tournament_details', { params: { id: followedTourney.id } });
          const matches = tDetails.matches || [];
          recentResults = matches
            .filter((m) => m.match_status === 'Finished')
            .sort((a, b) => new Date(b.match_date || 0) - new Date(a.match_date || 0))
            .slice(0, 5);
        } catch (_) {}
      }

      document.getElementById('viewContent').innerHTML = `
        <div>
          <h1 class="heading-font" style="font-size:22px;font-weight:900;text-transform:uppercase;letter-spacing:0.8px;">System Control Center</h1>
          <p class="text-dim" style="font-size:12.5px;margin-top:4px;">Manage clubs, tournament structures, and live match schedules from one command center.</p>
        </div>

        <section class="grid-3">
          <div class="card interactive" id="cardClubs">
            <div class="row-between" style="align-items:flex-start;">
              <span class="pill pill-gold">${icon('clubs', 13)} Academies</span>
              <div style="color:var(--gold);opacity:0.8;">${icon('clubs', 28)}</div>
            </div>
            <h2 class="heading-font" style="font-size:28px;font-weight:900;margin:16px 0 6px;">${summary.clubs_count} Clubs</h2>
            <p class="text-dim" style="font-size:12px;line-height:1.5;">Manage registered club logos, locations, and age divisions.</p>
            <div class="row-between" style="margin-top:18px;padding-top:14px;border-top:1px solid var(--border);font-size:12px;font-weight:800;color:var(--gold-bright);">
              <span>Open Clubs Manager</span>
              <span class="card-action-arrow" style="transition:transform 0.2s ease;">${icon('arrowRight', 16)}</span>
            </div>
          </div>

          <div class="card interactive" id="cardTourneys">
            <div class="row-between" style="align-items:flex-start;">
              <span class="pill pill-gold">${icon('tournaments', 13)} Brackets</span>
              <div style="color:var(--gold);opacity:0.8;">${icon('tournaments', 28)}</div>
            </div>
            <h2 class="heading-font" style="font-size:28px;font-weight:900;margin:16px 0 6px;">${summary.tournaments_count} Tournaments</h2>
            <p class="text-dim" style="font-size:12px;line-height:1.5;">Manage Boys & Girls divisions across 2014, 2012, 2010, 2008 & 1st Team.</p>
            <div class="row-between" style="margin-top:18px;padding-top:14px;border-top:1px solid var(--border);font-size:12px;font-weight:800;color:var(--gold-bright);">
              <span>Open Tournaments Manager</span>
              <span class="card-action-arrow" style="transition:transform 0.2s ease;">${icon('arrowRight', 16)}</span>
            </div>
          </div>

          <div class="card interactive" id="cardFixtures">
            <div class="row-between" style="align-items:flex-start;">
              <span class="pill pill-red">${icon('fixtures', 13)} Live Schedule</span>
              <div style="color:var(--red);opacity:0.8;">${icon('fixtures', 28)}</div>
            </div>
            <h2 class="heading-font" style="font-size:28px;font-weight:900;margin:16px 0 6px;">${summary.fixtures_today_count} Matches Today</h2>
            <p class="text-dim" style="font-size:12px;line-height:1.5;">Track today's scheduled match fixtures, live scores, and statuses.</p>
            <div class="row-between" style="margin-top:18px;padding-top:14px;border-top:1px solid var(--border);font-size:12px;font-weight:800;color:var(--gold-bright);">
              <span>Open Fixtures of the Day</span>
              <span class="card-action-arrow" style="transition:transform 0.2s ease;">${icon('arrowRight', 16)}</span>
            </div>
          </div>
        </section>

        <div class="card" style="padding:0;overflow:hidden;">
          <div class="row-between" style="padding:18px 24px;border-bottom:1px solid var(--border);">
            <div class="row-gap" style="gap:10px;">
              ${icon('fixtures', 18, 'text-gold')}
              <h3 style="font-size:13.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.5px;">Today's Quick Schedule (Matches of the Day)</h3>
            </div>
            <button class="btn btn-outline-gold btn-sm" id="viewAllFixturesBtn">
              <span>View All</span>
              ${icon('arrowRight', 14)}
            </button>
          </div>
          ${fixtures.length === 0
            ? `<div class="text-muted" style="padding:28px;text-align:center;font-size:12.5px;">No matches scheduled for today.</div>`
            : `<div class="table-wrap"><table>
                <thead><tr><th>Time</th><th>Tournament</th><th>Match</th><th>Status</th></tr></thead>
                <tbody>
                  ${fixtures.slice(0, 5).map((m) => {
                    const isFin = m.match_status === 'Finished';
                    const hScore = Number(m.home_score || 0);
                    const aScore = Number(m.away_score || 0);
                    const homeWon = isFin && hScore > aScore;
                    const awayWon = isFin && aScore > hScore;
                    const homeLost = isFin && hScore < aScore;
                    const awayLost = isFin && aScore < hScore;
                    return `
                    <tr data-dash-match-id="${m.id}" style="cursor:pointer;" title="Click to view full match details">
                      <td class="text-dim" style="font-weight:600;">${formatTime(m.match_date)}</td>
                      <td class="text-gold" style="font-weight:700;">${esc(m.tournament_name)}</td>
                      <td style="font-weight:700;">
                        <span class="row-gap" style="display:inline-flex;gap:10px;align-items:center;">
                          ${teamNameHtml(m.home_team, m.home_logo, homeWon, homeLost, 24)}
                          <span class="pill pill-gold" style="font-weight:900;">${m.match_status === 'Scheduled' ? 'vs' : `${m.home_score} - ${m.away_score}`}</span>
                          ${teamNameHtml(m.away_team, m.away_logo, awayWon, awayLost, 24)}
                        </span>
                        <div>${formatLastH2HBadge(m)}</div>
                      </td>
                      <td>
                        <div class="row-gap" style="justify-content:space-between;align-items:center;gap:8px;">
                          ${statusPill(m.match_status, m.match_date)}
                          <button class="btn btn-secondary btn-sm" data-view-dash-match="${m.id}" style="padding:4px 8px;font-size:11px;">
                            ${icon('eye', 11)}
                            <span>View</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  `;
                  }).join('')}
                </tbody>
              </table></div>`}
        </div>

        <!-- Followed Tournament Last Results Section -->
        <div class="card" style="padding:0;overflow:hidden;margin-top:20px;">
          <div class="row-between" style="padding:18px 24px;border-bottom:1px solid var(--border);background:rgba(253,112,33,0.03);">
            <div class="row-gap" style="gap:10px;">
              ${icon('trophy', 18, 'text-gold')}
              <div>
                <h3 style="font-size:13.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.5px;">
                  Latest Results • ${followedTourney ? esc(followedTourney.name) : 'Followed Tournament'}
                </h3>
                <span class="text-dim" style="font-size:11px;">Most recent completed match scores from your followed competition</span>
              </div>
            </div>
            ${followedTourney ? `
              <button class="btn btn-gold btn-sm" id="viewFollowedTourneyBtn">
                <span>View Standings & Brackets</span>
                ${icon('arrowRight', 14)}
              </button>
            ` : ''}
          </div>

          ${recentResults.length === 0
            ? `<div class="text-muted" style="padding:28px;text-align:center;font-size:12.5px;">No completed results recorded for this tournament yet.</div>`
            : `<div class="table-wrap"><table>
                <thead><tr><th>Date & Time</th><th>Stage / Round</th><th>Final Score</th><th>Match Details</th></tr></thead>
                <tbody>
                  ${recentResults.map((m) => {
                    const hScore = Number(m.home_score || 0);
                    const aScore = Number(m.away_score || 0);
                    const homeWon = hScore > aScore;
                    const awayWon = aScore > hScore;
                    const homeLost = hScore < aScore;
                    const awayLost = aScore < hScore;
                    return `
                    <tr data-dash-match-id="${m.id}" style="cursor:pointer;" title="Click to view full match details">
                      <td class="text-dim" style="font-size:12px;">${formatDateTime(m.match_date)}</td>
                      <td><span class="pill pill-gold">${esc(m.round_name || m.stage || 'Group Stage')}</span></td>
                      <td style="font-weight:800;">
                        <span class="row-gap" style="display:inline-flex;gap:10px;align-items:center;">
                          ${teamNameHtml(m.home_team, m.home_logo, homeWon, homeLost, 24)}
                          <span class="pill pill-gold" style="font-size:13px;font-weight:900;padding:4px 10px;">${hScore} - ${aScore}</span>
                          ${teamNameHtml(m.away_team, m.away_logo, awayWon, awayLost, 24)}
                        </span>
                      </td>
                      <td>
                        <button class="btn btn-secondary btn-sm" data-view-dash-match="${m.id}" style="padding:4px 8px;font-size:11px;">
                          ${icon('eye', 11)}
                          <span>View Match</span>
                        </button>
                      </td>
                    </tr>
                    `;
                  }).join('')}
                </tbody>
              </table></div>`}
        </div>
      `;

      if (followedTourney) {
        const ftBtn = document.getElementById('viewFollowedTourneyBtn');
        if (ftBtn) {
          ftBtn.onclick = () => navigate('tournament_details', {
            tournamentId: followedTourney.id,
            tournamentTab: 'overview',
            selectedMatchRound: 'all',
            selectedWeek: 'all'
          });
        }
      }

      document.getElementById('cardClubs').onclick = () => navigate('clubs');
      document.getElementById('cardTourneys').onclick = () => navigate('tournaments');
      document.getElementById('cardFixtures').onclick = () => navigate('fixtures');
      document.getElementById('viewAllFixturesBtn').onclick = () => navigate('fixtures');

      document.querySelectorAll('[data-view-dash-match]').forEach((b) => {
        const m = fixtures.find((x) => x.id === Number(b.dataset.viewDashMatch));
        if (m) b.onclick = (e) => {
          e.stopPropagation();
          openViewMatchModal(m);
        };
      });
      document.querySelectorAll('tr[data-dash-match-id]').forEach((row) => {
        const m = fixtures.find((x) => x.id === Number(row.dataset.dashMatchId));
        if (m) row.onclick = (e) => {
          if (e.target.closest('button') || e.target.closest('a')) return;
          openViewMatchModal(m);
        };
      });
    } catch (err) {
      showViewError(err.message);
    }
  }

  async function renderClubs() {
    renderShell(`<div class="card text-dim">Loading clubs...</div>`);
    try {
      const data = await client.request('clubs');
      const clubs = data.clubs || [];

      document.getElementById('viewContent').innerHTML = `
        <div class="card row-between">
          <div>
            <span class="pill pill-gold">${icon('clubs', 13)} Global Directory</span>
            <h1 class="heading-font" style="font-size:24px;font-weight:900;margin-top:8px;">Registered Clubs & Teams</h1>
          </div>
          ${isViewer() ? '' : `
            <button class="btn btn-gold" id="addClubBtn">
              ${icon('plus', 16)}
              <span>Register New Club</span>
            </button>
          `}
        </div>

        ${isViewer() ? `
          <div class="viewer-banner">
            <span>👁️ <strong>Viewer Mode</strong>: You have read-only access to browse registered clubs and records.</span>
          </div>
        ` : ''}

        <div class="card" style="padding:0;overflow:hidden;">
          <div class="row-between" style="padding:20px 24px;border-bottom:1px solid var(--border);">
            <div class="row-gap" style="gap:10px;">
              ${icon('clubs', 18, 'text-gold')}
              <h3 style="font-size:13.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.5px;">All Clubs & Assigned Generations</h3>
            </div>
            <span class="pill pill-muted">Total Clubs: ${clubs.length}</span>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Club Logo & Name</th>
                  <th>المP / Arena</th>
                  <th>Division</th>
                  <th>Generations Allowed</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${clubs.length === 0
                  ? `<tr><td colspan="5" class="text-muted" style="text-align:center;padding:28px;">No clubs registered yet.</td></tr>`
                  : clubs.map((c) => {
                    const gens = String(c.generations || '').split(',').map((g) => g.trim()).filter(Boolean);
                    return `
                      <tr>
                        <td>
                          <div class="row-gap" style="gap:12px;">
                            ${avatarHtml(c.club_name, c.logo_url, 42)}
                            <span style="font-weight:800;font-size:13.5px;">${esc(c.club_name)}</span>
                          </div>
                        </td>
                        <td class="text-dim">
                          <span class="row-gap" style="display:inline-flex;gap:6px;">
                            ${icon('mapPin', 14, 'text-muted')}
                            <span>${esc(c.location || 'Not Specified')}</span>
                          </span>
                        </td>
                        <td><span class="pill pill-gold">${esc(c.gender)}</span></td>
                        <td>
                          <div class="row-gap" style="gap:6px;">
                            ${gens.map((g) => `<span class="pill pill-gold">${esc(g)}</span>`).join('')}
                          </div>
                        </td>
                        <td style="text-align:right;">
                          <div class="row-gap" style="justify-content:flex-end;gap:6px;">
                            <button class="btn ${client.followedClubs?.includes(c.id) ? 'btn-gold' : 'btn-secondary'} btn-sm" data-follow-club="${c.id}" data-club-title="${esc(c.club_name)}" title="${client.followedClubs?.includes(c.id) ? 'Following club' : 'Follow club'}">
                              ${icon(client.followedClubs?.includes(c.id) ? 'heartFill' : 'heart', 13)}
                              <span>${client.followedClubs?.includes(c.id) ? 'Following' : 'Follow'}</span>
                            </button>
                            <button class="btn btn-outline-gold btn-sm" data-view-club="${c.id}">
                              ${icon('eye', 13)}
                              <span>View</span>
                            </button>
                            ${isViewer() ? '' : `
                              <button class="btn btn-secondary btn-sm" data-edit-club="${c.id}">
                                ${icon('edit', 13)}
                                <span>Edit</span>
                              </button>
                              <button class="btn btn-danger btn-sm" data-del-club="${c.id}">
                                ${icon('trash', 13)}
                              </button>
                            `}
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      const addBtn = document.getElementById('addClubBtn');
      if (addBtn) addBtn.onclick = () => openClubModal(null);
      document.querySelectorAll('[data-view-club]').forEach((b) => {
        b.onclick = () => navigate('club_profile', { clubId: Number(b.dataset.viewClub), clubGen: null, clubDiv: 'Boys' });
      });
      document.querySelectorAll('[data-follow-club]').forEach((b) => {
        b.onclick = async (e) => {
          e.stopPropagation();
          const cId = Number(b.dataset.followClub);
          const cTitle = b.dataset.clubTitle || '';
          try {
            const res = await client.request('toggle_follow', {
              method: 'POST',
              body: { type: 'club', id: cId, username: client.username }
            });
            client.followedClubs = res.followed_clubs || [];
            if (res.is_followed) {
              client.followedClubId = cId;
              client.followedClubName = cTitle;
            } else if (client.followedClubId === cId) {
              client.followedClubId = null;
              client.followedClubName = null;
            }
            client.saveSettings();
            toast(res.message);
            renderClubs();
          } catch (err) {
            toast(err.message, 'error');
          }
        };
      });
      document.querySelectorAll('[data-edit-club]').forEach((b) => {
        const club = clubs.find((x) => x.id === Number(b.dataset.editClub));
        b.onclick = () => openClubModal(club);
      });
      document.querySelectorAll('[data-del-club]').forEach((b) => {
        b.onclick = async () => {
          if (!confirm('Delete this club?')) return;
          try {
            await client.request('delete_club', { params: { id: b.dataset.delClub } });
            toast('Club deleted');
            renderClubs();
          } catch (err) {
            toast(err.message, 'error');
          }
        };
      });
    } catch (err) {
      showViewError(err.message);
    }
  }

  function openClubModal(existing) {
    const isEdit = Boolean(existing);
    const currentGens = isEdit ? String(existing.generations || '').split(',').map((s) => s.trim()) : [];
    let logoBase64 = null;
    let logoExt = null;

    openModal(isEdit ? 'Edit Club Details' : 'Register New Club', `
      <form id="clubForm" class="stack">
        <div class="field">
          <label class="label">اسم Club</label>
          <input class="input" id="clubNameInput" required value="${esc(existing?.club_name || '')}" placeholder="e.g. Zamalek SC, Al Ahly">
        </div>
        <div class="field">
          <label class="label">المP / Arena / Home Ground</label>
          <input class="input" id="clubLocInput" required value="${esc(existing?.location || '')}" placeholder="e.g. Cairo Stadium Arena">
        </div>
        <div class="field">
          <label class="label">Division / Gender</label>
          <select class="select" id="clubGenderInput">
            ${['Boys', 'Girls', 'Boys & Girls'].map((g) => `<option value="${g}" ${existing?.gender === g ? 'selected' : ''}>${g}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label class="label">Allowed Generations</label>
          <div class="row-gap" style="padding:10px;background:var(--bg);border:1px solid var(--border);border-radius:12px;">
            ${AVAILABLE_GENS.map((gen) => `
              <label class="row-gap" style="gap:6px;cursor:pointer;font-size:12px;">
                <input type="checkbox" name="clubGens" value="${esc(gen)}" ${currentGens.includes(gen) ? 'checked' : ''} style="accent-color:var(--gold);">
                <span class="text-gold" style="font-weight:700;">${esc(gen)}</span>
              </label>
            `).join('')}
          </div>
        </div>
        ${isEdit ? '' : `
          <div class="field">
            <label class="label">Upload Club Logo</label>
            <input class="input" type="file" id="clubLogoFile" accept="image/*">
          </div>
        `}
        <div class="row-gap" style="justify-content:flex-end;">
          <button type="button" class="btn btn-secondary" onclick="document.getElementById('closeModalBtn').click()">Cancel</button>
          <button type="submit" class="btn btn-gold">${isEdit ? 'Update Club' : 'Save Club'}</button>
        </div>
      </form>
    `);

    const fileInput = document.getElementById('clubLogoFile');
    if (fileInput) {
      fileInput.onchange = () => {
        const f = fileInput.files[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result || '');
          const idx = result.indexOf('base64,');
          if (idx !== -1) {
            logoBase64 = result.slice(idx + 7);
            logoExt = (f.name.split('.').pop() || 'png').toLowerCase();
          }
        };
        reader.readAsDataURL(f);
      };
    }

    document.getElementById('clubForm').onsubmit = async (e) => {
      e.preventDefault();
      const generations = [...document.querySelectorAll('input[name="clubGens"]:checked')].map((i) => i.value);
      const payload = {
        club_name: document.getElementById('clubNameInput').value.trim(),
        location: document.getElementById('clubLocInput').value.trim(),
        gender: document.getElementById('clubGenderInput').value,
        generations: generations.length ? generations : ['2014']
      };
      try {
        if (isEdit) {
          await client.request('edit_club', { method: 'POST', body: { id: existing.id, ...payload } });
          toast('Club updated successfully!');
        } else {
          if (logoBase64) {
            payload.logo_base64 = logoBase64;
            payload.logo_ext = logoExt;
          }
          await client.request('add_club', { method: 'POST', body: payload });
          toast('Club registered successfully!');
        }
        closeModal();
        renderClubs();
      } catch (err) {
        toast(err.message, 'error');
      }
    };
  }

  async function renderClubProfile() {
    renderShell(`<div class="card text-dim">Loading club profile...</div>`);
    try {
      const data = await client.request('club_profile', {
        params: {
          id: state.clubId,
          generation: state.clubGen || '',
          division: state.clubDiv || 'Boys'
        }
      });
      const club = data.club;
      const gens = data.allowed_generations || ['2014'];
      const selGen = data.selected_generation;
      const selDiv = data.selected_division;
      const standings = data.standings || [];
      const matches = data.matches || [];

      document.getElementById('viewContent').innerHTML = `
        <div>
          <button class="btn btn-secondary btn-sm" id="backToClubsBtn">← Back to Clubs</button>
        </div>

        <div class="card row-between">
          <div class="row-gap">
            ${avatarHtml(club.club_name, club.logo_url, 72)}
            <div>
              <span class="pill pill-gold">📍 ${esc(club.location)}</span>
              <h1 style="font-size:22px;font-weight:900;margin-top:6px;">${esc(club.club_name)}</h1>
              <p class="text-dim" style="font-size:12px;">Default Division: <strong class="text-gold">${esc(club.gender)}</strong></p>
            </div>
          </div>

          <div class="row-gap">
            <div class="segmented">
              <button class="seg-btn ${selDiv === 'Girls' ? 'active' : ''}" data-div="Girls">Girls</button>
              <button class="seg-btn ${selDiv === 'Boys' ? 'active' : ''}" data-div="Boys">Boys</button>
            </div>
            <div class="segmented">
              ${gens.map((g) => `<button class="seg-btn ${selGen === g ? 'active' : ''}" data-gen="${esc(g)}">${esc(g)}</button>`).join('')}
            </div>
          </div>
        </div>

        <div class="text-dim" style="font-size:12px;font-weight:800;text-transform:uppercase;">
          📊 Statistics for: <span class="text-gold">${esc(selDiv)} Division</span> • <span class="text-gold">Category: ${esc(selGen)}</span>
        </div>

        <div class="grid-2">
          <div class="card" style="padding:0;overflow:hidden;">
            <div class="row-between" style="padding:16px 20px;border-bottom:1px solid var(--border);">
              <h3 style="font-size:13px;font-weight:800;text-transform:uppercase;">🏆 Group Standings</h3>
              <span class="text-dim" style="font-size:12px;">${esc(selDiv)} - ${esc(selGen)}</span>
            </div>
            <div class="table-wrap">
              <table>
                <thead>
                  <tr><th>Rank / Team</th><th>P</th><th>Won</th><th>D</th><th>L</th><th>GD</th><th style="text-align:right;">Pts</th></tr>
                </thead>
                <tbody>
                  ${standings.length === 0
                    ? `<tr><td colspan="7" class="text-muted" style="text-align:center;padding:24px;">No standings records found for ${esc(selDiv)} / ${esc(selGen)}.</td></tr>`
                    : standings.map((r, i) => {
                      const gd = Number(r.goals_for || 0) - Number(r.goals_against || 0);
                      const gdStr = gd > 0 ? `+${gd}` : `${gd}`;
                      const isSelf = String(r.team_name).toLowerCase() === String(club.club_name).toLowerCase();
                      return `
                        <tr class="${isSelf ? 'highlight-row' : ''}">
                          <td>
                            <div class="row-gap" style="gap:8px;">
                              <span class="text-dim">${i + 1}.</span>
                              ${avatarHtml(r.team_name, r.logo_url, 24)}
                              <span style="font-weight:800;" class="${isSelf ? 'text-gold' : ''}">${esc(r.team_name)}</span>
                              ${isSelf ? `<span class="pill pill-gold" style="font-size:9px;">This Club</span>` : ''}
                            </div>
                          </td>
                          <td>${r.played}</td>
                          <td class="text-green">${r.won}</td>
                          <td class="text-gold">${r.drawn}</td>
                          <td class="text-red">${r.lost}</td>
                          <td>${gdStr}</td>
                          <td style="text-align:right;font-weight:900;" class="text-gold">${r.points}</td>
                        </tr>
                      `;
                    }).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <div class="card" style="padding:0;overflow:hidden;">
            <div class="row-between" style="padding:16px 20px;border-bottom:1px solid var(--border);">
              <h3 style="font-size:13px;font-weight:800;text-transform:uppercase;">⚽ Club Matches</h3>
              <span class="text-dim" style="font-size:12px;">${esc(selDiv)} - ${esc(selGen)}</span>
            </div>
            ${matches.length === 0
              ? `<div class="text-muted" style="padding:28px;text-align:center;font-size:12px;">No match results available for ${esc(selDiv)} / ${esc(selGen)}.</div>`
              : `<div>
                  ${matches.map((m) => {
                    const isFin = m.match_status === 'Finished';
                    const hScore = Number(m.home_score || 0);
                    const aScore = Number(m.away_score || 0);
                    const homeWon = isFin && hScore > aScore;
                    const awayWon = isFin && aScore > hScore;
                    const homeL = isFin && hScore < aScore;
                    const awayL = isFin && aScore < hScore;
                    return `
                    <div class="row-between ${homeWon ? 'match-card-winner-home' : (awayWon ? 'match-card-winner-away' : '')}" data-club-match-id="${m.id}" style="padding:14px 16px;border-bottom:1px solid var(--border);font-size:12px;cursor:pointer;" title="Click to view full match details">
                      <span class="text-muted" style="width:75px;">${formatDateTime(m.match_date).split(',')[0]}</span>
                      <div class="row-gap" style="flex:1;justify-content:center;gap:6px;flex-direction:column;align-items:center;">
                        <div class="row-gap" style="gap:14px;">
                          ${teamNameHtml(m.home_team, m.home_logo, homeWon, homeL, 26)}
                          <span class="pill pill-gold" style="font-weight:900;">${m.match_status === 'Scheduled' ? 'vs' : `${m.home_score} - ${m.away_score}`}</span>
                          ${teamNameHtml(m.away_team, m.away_logo, awayWon, awayL, 26)}
                        </div>
                        ${formatLastH2HBadge(m)}
                      </div>
                      <div class="row-gap" style="gap:8px;">
                        ${statusPill(m.match_status, m.match_date)}
                        <button class="btn btn-secondary btn-sm" data-view-club-match="${m.id}" style="padding:4px 8px;font-size:11px;" title="View Details">
                          ${icon('eye', 11)} <span>View</span>
                        </button>
                      </div>
                    </div>
                  `;
                  }).join('')}
                </div>`}
          </div>
        </div>
        <div class="card" style="padding:0;overflow:hidden;margin-top:20px;">
          <div class="row-between" style="padding:16px 20px;border-bottom:1px solid var(--border);background:#181a20;">
            <div class="row-gap" style="gap:10px;">
              <span style="color:#ef4444;font-size:18px;">📊</span>
              <div>
                <h3 style="font-size:15px;font-weight:900;text-transform:uppercase;color:#ef4444;margin:0;">Head-to-Head Cross Table (مصفوفة نتائج الMatches)</h3>
                <p class="text-dim" style="font-size:11px;margin-top:2px;">Complete round-robin match results between all clubs in this group.</p>
              </div>
            </div>
            <span class="pill pill-gold">${standings.length} Clubs</span>
          </div>
          ${renderCrossTableMatrixHtml(standings, matches)}
        </div>
      `;

      document.getElementById('backToClubsBtn').onclick = () => navigate('clubs');
      document.querySelectorAll('[data-div]').forEach((b) => {
        b.onclick = () => navigate('club_profile', { clubDiv: b.dataset.div });
      });
      document.querySelectorAll('[data-gen]').forEach((b) => {
        b.onclick = () => navigate('club_profile', { clubGen: b.dataset.gen });
      });

      document.querySelectorAll('[data-view-club-match]').forEach((b) => {
        const m = matches.find((x) => x.id === Number(b.dataset.viewClubMatch));
        if (m) b.onclick = (e) => {
          e.stopPropagation();
          openViewMatchModal(m);
        };
      });
      document.querySelectorAll('[data-club-match-id]').forEach((row) => {
        const m = matches.find((x) => x.id === Number(row.dataset.clubMatchId));
        if (m) row.onclick = (e) => {
          if (e.target.closest('button') || e.target.closest('a')) return;
          openViewMatchModal(m);
        };
      });
    } catch (err) {
      showViewError(err.message);
    }
  }

  async function renderTournaments() {
    renderShell(`<div class="card text-dim">Loading tournaments...</div>`);
    try {
      const data = await client.request('tournaments', {
        params: { division: state.tournamentDivision, search: state.tournamentSearch }
      });
      const list = data.tournaments || [];

      document.getElementById('viewContent').innerHTML = `
        <div class="row-between">
          <div>
            <h1 class="heading-font" style="font-size:24px;font-weight:900;">Tournament Brackets & Group Stages</h1>
            <p class="text-dim" style="font-size:12.5px;margin-top:4px;">Manage age generations, group formats, and knockout stages.</p>
          </div>
          ${isViewer() ? '' : `
            <div class="row-gap">
              <button class="btn btn-gold" id="addTourneyBtn">
                ${icon('plus', 16)}
                <span>Create Tournament</span>
              </button>
            </div>
          `}
        </div>

        ${isViewer() ? `
          <div class="viewer-banner" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
            <span>${client.subscriptionTier === 'vip' ? '👑 <strong>VIP Full Access Active</strong>: You have unrestricted access to all generations, tournaments, and standings.' : '🛡️ <strong>Free Account</strong>: Access limited to your chosen generation & up to 2 tournaments. Upgrade to VIP for all competitions!'}</span>
            ${client.subscriptionTier !== 'vip' ? `
              <button class="btn btn-gold btn-sm" id="upgradeVipBannerBtn" style="padding:6px 12px;font-size:11.5px;">
                ${icon('zap', 13)}
                <span>Upgrade to VIP (200 EGP)</span>
              </button>
            ` : ''}
          </div>
        ` : ''}

        <div class="row-between">
          <div class="segmented">
            <button class="seg-btn ${state.tournamentDivision === 'Girls' ? 'active' : ''}" data-tdiv="Girls">Girls Division</button>
            <button class="seg-btn ${state.tournamentDivision === 'Boys' ? 'active' : ''}" data-tdiv="Boys">Boys Division</button>
          </div>
          <input class="input" id="tourneySearchInput" value="${esc(state.tournamentSearch)}" placeholder="Search tournaments..." style="max-width:300px;">
        </div>

        ${list.length === 0
          ? `<div class="card text-muted" style="text-align:center;padding:48px;">No tournaments found for this division.</div>`
          : `<div class="grid-2">
              ${list.map((t, idx) => {
                const allowedGens = Array.isArray(client.allowedGenerations) && client.allowedGenerations.length > 0
                  ? client.allowedGenerations
                  : (client.preferredGeneration ? [client.preferredGeneration] : ['2014']);
                const isGenAllowed = allowedGens.includes(t.birth_year);
                const allowedTourneys = Array.isArray(client.allowedTournaments) ? client.allowedTournaments : [];
                const isTourneyExplicitlyAllowed = allowedTourneys.includes(t.id);
                const isFreeLocked = isViewer() && client.subscriptionTier !== 'vip' && !isTourneyExplicitlyAllowed && (
                  !isGenAllowed || idx >= 2
                );
                return `
                <div class="card stack" style="justify-content:space-between;${isFreeLocked ? 'opacity:0.65;border-style:dashed;' : ''}">
                  <div class="stack" style="gap:12px;">
                    <div class="row-between" style="align-items:flex-start;">
                      <div>
                        <span class="pill ${isFreeLocked ? 'pill-muted' : 'pill-gold'}">${icon('trophy', 12)} ${esc(t.division)} • Cat. ${esc(t.birth_year)}</span>
                        <h3 class="heading-font" style="font-size:19px;font-weight:900;margin-top:8px;">${esc(t.name)}</h3>
                      </div>
                      ${isFreeLocked ? '<span class="pill pill-gold" style="font-size:10px;">🔒 VIP Required</span>' : statusPill(t.status)}
                    </div>
                    <div class="text-dim" style="font-size:12.5px;">النظام: <strong class="text-gold">${esc(t.format_type)}</strong></div>
                    ${t.description ? `<p class="text-dim" style="font-size:12px;line-height:1.5;">${esc(t.description)}</p>` : ''}
                    ${isFreeLocked ? `
                      <div style="padding:8px 12px;border-radius:10px;background:rgba(253,112,33,0.08);border:1px solid var(--border-gold);font-size:11.5px;color:var(--gold-bright);">
                        Free accounts can only view 2 tournaments in their chosen generation (Cat. ${esc(client.preferredGeneration || '2014')}).
                      </div>
                    ` : ''}
                  </div>

                  <div class="stack" style="gap:14px;margin-top:14px;">
                    <div class="row-gap" style="gap:8px;">
                      ${isFreeLocked ? `
                        <button class="btn btn-secondary" style="flex:1;" data-upgrade-vip="true">
                          ${icon('lock', 15)}
                          <span>Unlock with VIP (200 EGP)</span>
                        </button>
                      ` : `
                        <button class="btn btn-gold" style="flex:1;" data-open-tourney="${t.id}">
                          ${icon('trophy', 16)}
                          <span>View Groups & Standings</span>
                        </button>
                      `}
                      <button class="btn ${client.followedTournaments?.includes(t.id) ? 'btn-gold' : 'btn-secondary'}" data-follow-tourney="${t.id}" title="${client.followedTournaments?.includes(t.id) ? 'Following updates' : 'Follow this tournament'}">
                        ${icon(client.followedTournaments?.includes(t.id) ? 'heartFill' : 'heart', 16)}
                      </button>
                    </div>
                    <div class="row-between" style="padding-top:12px;border-top:1px solid var(--border);font-size:12px;">
                      <span class="text-dim">Participants: <strong class="text-gold">${t.actual_teams !== undefined ? t.actual_teams : t.current_teams} Teams</strong> <span style="font-size:11px;opacity:0.7;">(${t.max_teams} Target)</span></span>
                      ${isViewer() ? '' : `
                        <div class="row-gap" style="gap:6px;">
                          <button class="btn btn-secondary btn-sm" data-edit-tourney="${t.id}">
                            ${icon('edit', 13)}
                            <span>Edit</span>
                          </button>
                          <button class="btn btn-danger btn-sm" data-del-tourney="${t.id}">
                            ${icon('trash', 13)}
                          </button>
                        </div>
                      `}
                    </div>
                  </div>
                </div>
              `;
              }).join('')}
            </div>`}
      `;

      const upBannerBtn = document.getElementById('upgradeVipBannerBtn');
      if (upBannerBtn) upBannerBtn.onclick = () => openVipModal();

      document.querySelectorAll('[data-upgrade-vip]').forEach((b) => {
        b.onclick = () => openVipModal();
      });

      const addTourneyBtn = document.getElementById('addTourneyBtn');
      if (addTourneyBtn) addTourneyBtn.onclick = () => openTournamentModal(null);
      document.querySelectorAll('[data-tdiv]').forEach((b) => {
        b.onclick = () => {
          state.tournamentDivision = b.dataset.tdiv;
          renderTournaments();
        };
      });

      const searchEl = document.getElementById('tourneySearchInput');
      searchEl.onchange = () => {
        state.tournamentSearch = searchEl.value.trim();
        renderTournaments();
      };

      document.querySelectorAll('[data-open-tourney]').forEach((b) => {
        b.onclick = () => navigate('tournament_details', { tournamentId: Number(b.dataset.openTourney), tournamentTab: 'overview', selectedMatchRound: 'all', selectedWeek: 'all' });
      });
      document.querySelectorAll('[data-follow-tourney]').forEach((b) => {
        b.onclick = async (e) => {
          e.stopPropagation();
          const tId = Number(b.dataset.followTourney);
          try {
            const res = await client.request('toggle_follow', {
              method: 'POST',
              body: { type: 'tournament', id: tId, username: client.username }
            });
            client.followedTournaments = res.followed_tournaments || [];
            client.saveSettings();
            toast(res.message);
            renderTournaments();
          } catch (err) {
            toast(err.message, 'error');
          }
        };
      });
      document.querySelectorAll('[data-edit-tourney]').forEach((b) => {
        const t = list.find((x) => x.id === Number(b.dataset.editTourney));
        b.onclick = () => openTournamentModal(t);
      });
      document.querySelectorAll('[data-del-tourney]').forEach((b) => {
        b.onclick = async () => {
          if (!confirm('Delete this tournament category?')) return;
          try {
            await client.request('delete_tournament', { params: { id: b.dataset.delTourney } });
            toast('Tournament deleted');
            renderTournaments();
          } catch (err) {
            toast(err.message, 'error');
          }
        };
      });
    } catch (err) {
      showViewError(err.message);
    }
  }

  function openTournamentModal(existing) {
    const isEdit = Boolean(existing);
    openModal(isEdit ? 'Edit Tournament' : 'Create Group Tournament', `
      <form id="tourneyForm" class="stack">
        <div class="field">
          <label class="label">اسم Tournament</label>
          <input class="input" id="tName" required value="${esc(existing?.name || '')}" placeholder="e.g. Challenger's Girls Cup">
        </div>
        <div class="grid-2">
          <div class="field">
            <label class="label">Division</label>
            <select class="select" id="tDiv">
              ${['Boys', 'Girls'].map((d) => `<option value="${d}" ${(existing?.division || state.tournamentDivision) === d ? 'selected' : ''}>${d}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label class="label">Age Generation</label>
            <select class="select" id="tBirth">
              ${BIRTH_YEARS.map((y) => `<option value="${y}" ${(existing?.birth_year || '2014') === y ? 'selected' : ''}>${y}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="grid-2">
          <div class="field">
            <label class="label">Format Structure</label>
            <select class="select" id="tFormat">
              ${FORMATS.map((f) => `<option value="${f}" ${(existing?.format_type || FORMATS[0]) === f ? 'selected' : ''}>${f}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label class="label">Max Teams</label>
            <input class="input" type="number" id="tMax" required value="${esc(existing?.max_teams || 8)}">
          </div>
        </div>
        ${isEdit ? `
          <div class="field">
            <label class="label">Status</label>
            <select class="select" id="tStatus">
              ${['Active', 'Upcoming', 'Finished'].map((s) => `<option value="${s}" ${existing.status === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
        ` : ''}
        <div class="field">
          <label class="label">Description / Group Details</label>
          <textarea class="textarea" id="tDesc" rows="2" placeholder="e.g. 2 Groups of 4 teams each...">${esc(existing?.description || '')}</textarea>
        </div>
        <div class="row-gap" style="justify-content:flex-end;">
          <button type="button" class="btn btn-secondary" onclick="document.getElementById('closeModalBtn').click()">Cancel</button>
          <button type="submit" class="btn btn-gold">${isEdit ? 'Update Tournament' : 'Create Tournament'}</button>
        </div>
      </form>
    `);

    document.getElementById('tourneyForm').onsubmit = async (e) => {
      e.preventDefault();
      const body = {
        name: document.getElementById('tName').value.trim(),
        division: document.getElementById('tDiv').value,
        birth_year: document.getElementById('tBirth').value,
        format_type: document.getElementById('tFormat').value,
        max_teams: Number(document.getElementById('tMax').value || 8),
        description: document.getElementById('tDesc').value.trim()
      };
      try {
        if (isEdit) {
          body.id = existing.id;
          body.status = document.getElementById('tStatus').value;
          await client.request('edit_tournament', { method: 'POST', body });
          toast('Tournament updated!');
        } else {
          await client.request('add_tournament', { method: 'POST', body });
          toast('Tournament created!');
        }
        state.tournamentDivision = body.division;
        closeModal();
        renderTournaments();
      } catch (err) {
        toast(err.message, 'error');
      }
    };
  }

  async function renderTournamentDetails() {
    renderShell(`<div class="card text-dim">Loading tournament details...</div>`);
    try {
      const data = await client.request('tournament_details', { params: { id: state.tournamentId } });
      const t = data.tournament;
      const rounds = data.rounds || [];
      const matches = data.matches || [];
      const availableClubs = data.available_clubs || [];
      state._availableClubs = availableClubs;
      state._assignedClubs = data.assigned_clubs || rounds.flatMap((r) => r.groups.flatMap((g) => g.teams.map((tm) => tm.team_name)));
      state._currentTournament = t;
      state._allTournamentMatches = matches;
      state._allTournamentRounds = rounds;
      if (state.tournamentTab === 'bracket') state.tournamentTab = 'overview';

      // Gather distinct competitors joined in this tournament
      const competitorsMap = new Map();
      rounds.forEach((rnd) => {
        (rnd.groups || []).forEach((grp) => {
          (grp.teams || []).forEach((tm) => {
            const name = String(tm.team_name || '').trim();
            if (name && !competitorsMap.has(name)) {
              const cObj = availableClubs.find((c) => c.club_name.toLowerCase() === name.toLowerCase());
              competitorsMap.set(name, {
                team_name: name,
                logo_url: tm.logo_url || cObj?.logo_url || '',
                club_id: cObj?.id || null,
                location: tm.location || cObj?.location || 'Home Ground',
                group_name: grp.group_name,
                round_name: rnd.round_name
              });
            }
          });
        });
      });
      matches.forEach((m) => {
        [
          { name: m.home_team, logo: m.home_logo },
          { name: m.away_team, logo: m.away_logo }
        ].forEach(({ name, logo }) => {
          const trimmed = String(name || '').trim();
          if (trimmed && !competitorsMap.has(trimmed)) {
            const cObj = availableClubs.find((c) => c.club_name.toLowerCase() === trimmed.toLowerCase());
            competitorsMap.set(trimmed, {
              team_name: trimmed,
              logo_url: logo || cObj?.logo_url || '',
              club_id: cObj?.id || null,
              location: cObj?.location || 'Home Ground',
              group_name: m.stage || 'Fixture',
              round_name: ''
            });
          }
        });
      });

      const actualJoinedCount = Math.max(competitorsMap.size, t.actual_teams || t.current_teams || 0);

      document.getElementById('viewContent').innerHTML = `
        <div class="row-between">
          <button class="btn btn-secondary btn-sm" id="backTourneysBtn">
            ${icon('arrowRight', 14)}
            <span>Back to Tournaments</span>
          </button>
          <div class="row-gap">
            <button class="btn btn-outline-gold btn-sm" id="syncQualBtn">
              ${icon('zap', 14)}
              <span>Auto-Update Rounds</span>
            </button>
            <button class="btn btn-outline-gold btn-sm" id="resyncBtn">
              ${icon('refresh', 14)}
              <span>Resync Standings</span>
            </button>
          </div>
        </div>

        <div class="card row-between">
          <div>
            <div class="row-gap" style="gap:8px;margin-bottom:6px;flex-wrap:wrap;">
              <span class="pill pill-gold">${icon('trophy', 12)} ${esc(t.division)} Division • Category: ${esc(t.birth_year)}</span>
              <span class="pill pill-gold">${icon('users', 12)} <strong style="color:#ffffff;">${actualJoinedCount}</strong> Teams Joined</span>
            </div>
            <h1 class="heading-font" style="font-size:24px;font-weight:900;">${esc(t.name)}</h1>
          </div>
          ${isViewer() ? '' : `
            <div class="row-gap">
              <button class="btn btn-secondary" id="createRoundBtn">
                ${icon('plus', 16)}
                <span>Create Round & Groups</span>
              </button>
              <button class="btn btn-gold" id="scheduleMatchBtn">
                ${icon('calendar', 16)}
                <span>جدولة Match جديدة</span>
              </button>
            </div>
          `}
        </div>

        ${isViewer() ? `
          <div class="viewer-banner">
            <span>👁️ <strong>Viewer Mode</strong>: You have read-only access to browse all standings, group stats, and match fixtures.</span>
          </div>
        ` : ''}

        <div class="segmented">
          <button class="seg-btn ${state.tournamentTab === 'overview' ? 'active' : ''}" data-ttab="overview">
            ${icon('trophy', 14)}
            <span>Rounds & Standings</span>
          </button>
          <button class="seg-btn ${state.tournamentTab === 'competitors' ? 'active' : ''}" data-ttab="competitors">
            ${icon('clubs', 14)}
            <span>Competitors • Competitors (${actualJoinedCount})</span>
          </button>
          <button class="seg-btn ${state.tournamentTab === 'matches' ? 'active' : ''}" data-ttab="matches">
            ${icon('fixtures', 14)}
            <span>All Matches (${matches.length})</span>
          </button>
          <button class="seg-btn ${state.tournamentTab === 'analytics' ? 'active' : ''}" data-ttab="analytics">
            ${icon('zap', 14)}
            <span>Analytics • Analytics</span>
          </button>
        </div>

        ${state.tournamentTab === 'overview'
          ? renderRoundsSection(rounds, matches)
          : state.tournamentTab === 'competitors'
            ? renderCompetitorsSection(t, rounds, matches, availableClubs, competitorsMap)
            : state.tournamentTab === 'analytics'
              ? renderTournamentAnalytics(t, rounds, matches)
              : renderMatchesSection(matches, rounds)}
      `;

      document.getElementById('backTourneysBtn').onclick = () => navigate('tournaments');
      document.querySelectorAll('[data-ttab]').forEach((b) => {
        b.onclick = () => {
          state.tournamentTab = b.dataset.ttab;
          renderTournamentDetails();
        };
      });

      const compSearch = document.getElementById('compSearchInput');
      if (compSearch) {
        compSearch.oninput = (e) => {
          state.competitorSearch = e.target.value;
          renderTournamentDetails();
        };
      }
      const compGrp = document.getElementById('compGroupSelect');
      if (compGrp) {
        compGrp.onchange = (e) => {
          state.competitorGroupFilter = e.target.value;
          renderTournamentDetails();
        };
      }
      const compSort = document.getElementById('compSortSelect');
      if (compSort) {
        compSort.onchange = (e) => {
          state.competitorSort = e.target.value;
          renderTournamentDetails();
        };
      }
      document.querySelectorAll('[data-goto-club]').forEach((b) => {
        b.onclick = () => {
          navigate('club_profile', {
            clubId: Number(b.dataset.gotoClub),
            clubGen: t.birth_year,
            clubDiv: t.division
          });
        };
      });

      const anBackBtn = document.getElementById('anBackStandingsBtn');
      if (anBackBtn) {
        anBackBtn.onclick = () => {
          state.tournamentTab = 'overview';
          renderTournamentDetails();
        };
      }

      document.getElementById('syncQualBtn').onclick = async () => {
        try {
          const res = await client.request('sync_qualification', { params: { tournament_id: state.tournamentId } });
          toast(`Rounds synced (${res.auto_updated_slots || 0} slots updated)!`);
          renderTournamentDetails();
        } catch (err) {
          toast(err.message, 'error');
        }
      };

      document.getElementById('resyncBtn').onclick = async () => {
        if (!confirm('Recalculate all group standings and auto-qualified rounds from finished matches?')) return;
        try {
          const res = await client.request('resync_standings', { params: { tournament_id: state.tournamentId } });
          toast(`Standings recalculated (${res.auto_updated_slots || 0} qualified slots updated)!`);
          renderTournamentDetails();
        } catch (err) {
          toast(err.message, 'error');
        }
      };

      const crBtn = document.getElementById('createRoundBtn');
      if (crBtn) crBtn.onclick = () => openCreateRoundModal();
      const smBtn = document.getElementById('scheduleMatchBtn');
      if (smBtn) smBtn.onclick = () => openScheduleMatchModal(rounds, matches);

      // Wire round/group/match buttons
      document.querySelectorAll('[data-gen-round]').forEach((b) => {
        const rnd = rounds.find((r) => r.id === Number(b.dataset.genRound));
        b.onclick = () => openGenerateFixturesModal(rnd);
      });

      document.querySelectorAll('[data-round-filter]').forEach((b) => {
        b.onclick = () => {
          state.selectedMatchRound = b.dataset.roundFilter;
          state.selectedWeek = 'all';
          renderTournamentDetails();
        };
      });

      document.querySelectorAll('[data-week-filter]').forEach((b) => {
        b.onclick = () => {
          state.selectedWeek = b.dataset.weekFilter;
          renderTournamentDetails();
        };
      });

      document.querySelectorAll('[data-edit-round]').forEach((b) => {
        const rnd = rounds.find((r) => r.id === Number(b.dataset.editRound));
        b.onclick = () => openEditRoundModal(rnd);
      });

      document.querySelectorAll('[data-del-round]').forEach((b) => {
        b.onclick = async () => {
          if (!confirm('Delete this round and all its groups?')) return;
          await client.request('delete_round', { params: { round_id: b.dataset.delRound } });
          toast('Round deleted');
          renderTournamentDetails();
        };
      });

      document.querySelectorAll('[data-edit-group]').forEach((b) => {
        const gid = Number(b.dataset.editGroup);
        const grp = rounds.flatMap((r) => r.groups).find((g) => g.id === gid);
        b.onclick = () => openEditGroupModal(grp);
      });

      document.querySelectorAll('[data-view-group]').forEach((b) => {
        const gid = Number(b.dataset.viewGroup);
        const rnd = rounds.find((r) => r.groups.some((g) => g.id === gid));
        const grp = rnd.groups.find((g) => g.id === gid);
        b.onclick = () => openModal(`${rnd.round_name} - ${grp.group_name}`, `
          <div class="stack" style="gap:16px;">
            <div style="font-size:13px;font-weight:700;color:#ef4444;">مصفوفة نتائج الMatches المتقاطعة (Cross-Table Results)</div>
            ${renderCrossTableMatrixHtml(grp.teams, matches)}
            <div style="margin-top:12px;">
              <h4 style="font-size:12.5px;font-weight:700;color:var(--text-dim);margin-bottom:8px;">Standings Table (Standings)</h4>
              ${renderStandingsTableHtml(grp.teams, grp.qualified_count || 2, matches)}
            </div>
          </div>
        `, { wide: true });
      });

      document.querySelectorAll('[data-toggle-matrix]').forEach((b) => {
        const gid = b.dataset.toggleMatrix;
        b.onclick = () => {
          const sView = document.getElementById(`groupStandingsView-${gid}`);
          const mView = document.getElementById(`groupMatrixView-${gid}`);
          const label = document.getElementById(`matrixBtnLabel-${gid}`);
          if (!sView || !mView) return;
          const isMatrix = mView.style.display !== 'none';
          if (isMatrix) {
            mView.style.display = 'none';
            sView.style.display = 'block';
            if (label) label.textContent = '📊 Results Matrix';
          } else {
            mView.style.display = 'block';
            sView.style.display = 'none';
            if (label) label.textContent = '🏆 Standings Table';
          }
        };
      });

      document.querySelectorAll('[data-group-menu]').forEach((b) => {
        const gid = Number(b.dataset.groupMenu);
        const rnd = rounds.find((r) => r.groups.some((g) => g.id === gid));
        const grp = rnd.groups.find((g) => g.id === gid);
        b.onclick = () => {
          openModal(`${grp.group_name} Options`, `
            <div class="stack" style="gap:10px;">
              <button class="btn btn-outline-gold" style="width:100%;justify-content:flex-start;" onclick="closeModal(); document.querySelector('[data-toggle-matrix=\\'${gid}\\']')?.click();">
                📊 Toggle Standings / Results Matrix
              </button>
              <button class="btn btn-secondary" style="width:100%;justify-content:flex-start;" onclick="closeModal(); window.print();">
                🖨️ Export PDF (Print View)
              </button>
              ${isViewer() ? '' : `
                <button class="btn btn-secondary" style="width:100%;justify-content:flex-start;" onclick="closeModal(); document.querySelector('[data-add-team=\\'${gid}\\']')?.click();">
                  ➕ Add Teams to ${esc(grp.group_name)}
                </button>
                <button class="btn btn-secondary" style="width:100%;justify-content:flex-start;" onclick="closeModal(); document.querySelector('[data-edit-group=\\'${gid}\\']')?.click();">
                  ⚙️ Edit Group Limit & Qualified Teams
                </button>
                <button class="btn btn-danger" style="width:100%;justify-content:flex-start;" onclick="closeModal(); document.querySelector('[data-del-group=\\'${gid}\\']')?.click();">
                  🗑️ Delete Group
                </button>
              `}
            </div>
          `);
        };
      });

      document.querySelectorAll('[data-add-team]').forEach((b) => {
        const gid = Number(b.dataset.addTeam);
        const rnd = rounds.find((r) => r.groups.some((g) => g.id === gid));
        const grp = rnd.groups.find((g) => g.id === gid);
        b.onclick = () => openAddTeamModal(rnd, grp, availableClubs);
      });

      document.querySelectorAll('[data-del-group]').forEach((b) => {
        b.onclick = async () => {
          if (!confirm('Delete this group?')) return;
          await client.request('delete_group', { params: { group_id: b.dataset.delGroup } });
          toast('Group deleted');
          renderTournamentDetails();
        };
      });

      document.querySelectorAll('[data-view-match]').forEach((b) => {
        const m = matches.find((x) => x.id === Number(b.dataset.viewMatch));
        if (m) b.onclick = (e) => {
          e.stopPropagation();
          openViewMatchModal(m, t);
        };
      });
      document.querySelectorAll('tr[data-match-row-id]').forEach((tr) => {
        const m = matches.find((x) => x.id === Number(tr.dataset.matchRowId));
        if (m) tr.onclick = (e) => {
          if (e.target.closest('button') || e.target.closest('a') || e.target.closest('input')) return;
          openViewMatchModal(m, t);
        };
      });
      document.querySelectorAll('.bracket-match-node[data-view-match]').forEach((node) => {
        const m = matches.find((x) => x.id === Number(node.dataset.viewMatch));
        if (m) node.onclick = (e) => {
          e.stopPropagation();
          openViewMatchModal(m, t);
        };
      });

      document.querySelectorAll('[data-score-match]').forEach((b) => {
        const m = matches.find((x) => x.id === Number(b.dataset.scoreMatch));
        b.onclick = (e) => {
          e.stopPropagation();
          openScoreModal(m);
        };
      });
      document.querySelectorAll('[data-edit-match]').forEach((b) => {
        const m = matches.find((x) => x.id === Number(b.dataset.editMatch));
        b.onclick = (e) => {
          e.stopPropagation();
          openEditMatchModal(m);
        };
      });
      document.querySelectorAll('[data-del-match]').forEach((b) => {
        b.onclick = async (e) => {
          e.stopPropagation();
          if (!confirm('Delete this match fixture?')) return;
          await client.request('delete_match', { params: { match_id: b.dataset.delMatch } });
          toast('Match deleted');
          renderTournamentDetails();
        };
      });

      const expBtn = document.getElementById('exportWeekMatchesBtn');
      if (expBtn) {
        expBtn.onclick = () => {
          const activeRound = (state.selectedMatchRound !== 'all' && rounds.some((r) => r.id === Number(state.selectedMatchRound)))
            ? Number(state.selectedMatchRound)
            : 'all';
          const roundFiltered = activeRound === 'all'
            ? matches
            : matches.filter((m) => Number(m.round_id || 0) === activeRound);
          const filtered = state.selectedWeek === 'all'
            ? roundFiltered
            : roundFiltered.filter((m) => Number(m.week_number || 1) === Number(state.selectedWeek));

          const weekLabel = state.selectedWeek === 'all' ? 'All_Weeks' : `Week_${state.selectedWeek}`;
          const tourneySafe = String(t.name || 'Tournament').replace(/[^a-zA-Z0-9_\u0600-\u06FF]/g, '_');
          exportMatchesToCsv(filtered, `${tourneySafe}_${weekLabel}_matches.csv`);
        };
      }
    } catch (err) {
      showViewError(err.message);
    }
  }

  function exportMatchesToCsv(matches, filename = 'matches.csv') {
    if (!matches || matches.length === 0) {
      toast('No matches to export.', 'error');
      return;
    }
    const headers = ['Week', 'Stage', 'Date', 'Time', 'Home Team', 'Goals المضيف', 'Goals الضيف', 'Away Team', 'Status', 'المP / Arena', 'Tournament'];
    const rows = matches.map((m) => {
      const d = new Date(String(m.match_date || '').replace(' ', 'T'));
      const dateStr = !Number.isNaN(d.getTime()) ? d.toISOString().slice(0, 10) : '';
      const timeStr = !Number.isNaN(d.getTime()) ? d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }) : '';
      return [
        `Week ${m.week_number || 1}`,
        `"${String(m.stage || '').replace(/"/g, '""')}"`,
        `"${dateStr}"`,
        `"${timeStr}"`,
        `"${String(m.home_team || '').replace(/"/g, '""')}"`,
        m.match_status === 'Scheduled' ? '' : Number(m.home_score || 0),
        m.match_status === 'Scheduled' ? '' : Number(m.away_score || 0),
        `"${String(m.away_team || '').replace(/"/g, '""')}"`,
        `"${m.match_status || 'Scheduled'}"`,
        `"${String(m.location || '').replace(/"/g, '""')}"`,
        `"${String(m.tournament_name || '').replace(/"/g, '""')}"`
      ].join(',');
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast(`Exported ${matches.length} matches to ${filename}!`);
  }

  function getLatestResultsDots(teamName, allMatches) {
    if (!allMatches || allMatches.length === 0) {
      return Array(5).fill('<span class="form-dot empty"></span>').join('');
    }
    const teamMatches = allMatches.filter((m) =>
      (m.home_team === teamName || m.away_team === teamName) && m.match_status === 'Finished'
    ).sort((a, b) => new Date(a.match_date) - new Date(b.match_date));

    const last5 = teamMatches.slice(-5);
    const dots = [];
    for (let i = 0; i < 5; i++) {
      if (i < last5.length) {
        const m = last5[i];
        const isHome = m.home_team === teamName;
        const hScore = Number(m.home_score || 0);
        const aScore = Number(m.away_score || 0);
        if (hScore === aScore) {
          dots.push('<span class="form-dot draw" title="Draw"></span>');
        } else if ((isHome && hScore > aScore) || (!isHome && aScore > hScore)) {
          dots.push('<span class="form-dot win" title="Win"></span>');
        } else {
          dots.push('<span class="form-dot loss" title="Loss"></span>');
        }
      } else {
        dots.push('<span class="form-dot empty"></span>');
      }
    }
    return dots.join('');
  }

  function renderCrossTableMatrixHtml(teams, matches = []) {
    if (!teams || teams.length === 0) {
      return `<div class="text-muted" style="padding:28px;text-align:center;">No teams found for this group.</div>`;
    }

    // Build a quick map of matches: home_team + '|' + away_team -> match
    const matchLookup = {};
    (matches || []).forEach((m) => {
      const h = String(m.home_team || '').trim();
      const a = String(m.away_team || '').trim();
      matchLookup[`${h}|${a}`] = m;
    });

    // Matches Egyptian Sports Federation official reference sheet (Image 2)
    return `
      <div class="cross-matrix-wrap" dir="rtl">
        <table class="cross-table">
          <thead>
            <tr>
              <th class="cross-th-red" style="width:38px;min-width:38px;">م</th>
              <th class="cross-th-red" style="min-width:170px;text-align:right;padding-right:14px !important;">الTeam</th>
              ${teams.map((opp) => `
                <th class="cross-th-red">
                  <div class="cross-th-team-vertical">
                    ${avatarHtml(opp.team_name, opp.logo_url, 30)}
                    <span class="cross-vertical-text" title="${esc(opp.team_name)}">${esc(opp.team_name)}</span>
                  </div>
                </th>
              `).join('')}
            </tr>
          </thead>
          <tbody>
            ${teams.map((rowTeam, rowIdx) => {
              const rName = String(rowTeam.team_name || '').trim();
              return `
                <tr>
                  <td class="cross-idx-cell">${rowIdx + 1}</td>
                  <td class="cross-row-header-team">
                    <div class="cross-team-row-inner">
                      ${avatarHtml(rowTeam.team_name, rowTeam.logo_url, 26)}
                      <span class="cross-team-name-text" title="${esc(rowTeam.team_name)}">${esc(rowTeam.team_name)}</span>
                    </div>
                  </td>
                  ${teams.map((colTeam, colIdx) => {
                    const cName = String(colTeam.team_name || '').trim();
                    if (rowIdx === colIdx || rName === cName) {
                      // Diagonal blank cell matching Image 2
                      return `<td class="cross-cell-diagonal"></td>`;
                    }

                    // Direct fixture (rName at home, cName away)
                    const mDirect = matchLookup[`${rName}|${cName}`];
                    // Reverse fixture (cName at home, rName away)
                    const mReverse = matchLookup[`${cName}|${rName}`];

                    let m = mDirect;
                    let isRowHome = true;
                    if ((!m || m.match_status !== 'Finished') && mReverse && mReverse.match_status === 'Finished') {
                      m = mReverse;
                      isRowHome = false;
                    }

                    if (!m) {
                      return `<td class="cross-cell-unplayed">—</td>`;
                    }

                    if (m.match_status !== 'Finished') {
                      return `<td class="cross-cell-unplayed"><span style="color:#64748b;font-size:11px;">${m.match_status === 'Live' ? 'LIVE' : 'vs'}</span></td>`;
                    }

                    const rScore = isRowHome ? Number(m.home_score || 0) : Number(m.away_score || 0);
                    const cScore = isRowHome ? Number(m.away_score || 0) : Number(m.home_score || 0);

                    let cellClass = 'cross-cell-draw';
                    if (rScore > cScore) cellClass = 'cross-cell-win';
                    else if (rScore < cScore) cellClass = 'cross-cell-loss';

                    const hasBothLegs = mDirect && mDirect.match_status === 'Finished' && mReverse && mReverse.match_status === 'Finished';
                    let scoreHtml = '';
                    if (hasBothLegs) {
                      const dRScore = Number(mDirect.home_score || 0);
                      const dCScore = Number(mDirect.away_score || 0);
                      const rRScore = Number(mReverse.away_score || 0);
                      const rCScore = Number(mReverse.home_score || 0);
                      scoreHtml = `
                        <div style="font-weight:800;font-size:12px;line-height:1.2;">${dRScore} - ${dCScore}</div>
                        <div style="font-weight:700;font-size:10.5px;opacity:0.75;line-height:1.2;margin-top:2px;">${rRScore} - ${rCScore}</div>
                      `;
                    } else {
                      scoreHtml = `<span class="cross-score-main">${rScore} - ${cScore}</span>`;
                    }

                    return `
                      <td class="${cellClass}" title="${esc(rName)} vs ${esc(cName)}">
                        ${scoreHtml}
                      </td>
                    `;
                  }).join('')}
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderStandingsTableHtml(teams, qualifiedCount = 2, allMatches = []) {
    if (!teams || teams.length === 0) {
      return `<div class="text-muted" style="padding:24px;text-align:center;font-size:12px;">No teams assigned yet.</div>`;
    }

    const groupTeamNames = new Set(teams.map((t) => String(t.team_name || '').trim()));

    // Dynamically calculate and sync standings directly from all finished matches
    const computedTeams = teams.map((tm) => {
      const tName = String(tm.team_name || '').trim();

      // Find all finished matches in this group / tournament between this team and another group team
      const relevantMatches = (allMatches || []).filter((m) => {
        if (m.match_status !== 'Finished') return false;
        const h = String(m.home_team || '').trim();
        const a = String(m.away_team || '').trim();
        if (h === tName) return groupTeamNames.has(a);
        if (a === tName) return groupTeamNames.has(h);
        return false;
      });

      if (relevantMatches.length > 0) {
        let won = 0, drawn = 0, lost = 0, gf = 0, ga = 0;
        relevantMatches.forEach((m) => {
          const isHome = String(m.home_team || '').trim() === tName;
          const myScore = isHome ? Number(m.home_score || 0) : Number(m.away_score || 0);
          const oppScore = isHome ? Number(m.away_score || 0) : Number(m.home_score || 0);
          gf += myScore;
          ga += oppScore;
          if (myScore > oppScore) won++;
          else if (myScore === oppScore) drawn++;
          else lost++;
        });
        const played = relevantMatches.length;
        const pts = (won * 3) + (drawn * 2) + (lost * 1);
        return {
          ...tm,
          played,
          won,
          drawn,
          lost,
          goals_for: gf,
          goals_against: ga,
          goal_diff: gf - ga,
          points: pts
        };
      }

      // If no relevant finished matches found, use existing stats
      const p = Number(tm.played || 0);
      const w = Number(tm.won || 0);
      const d = Number(tm.drawn || 0);
      const l = Number(tm.lost || 0);
      const gFor = Number(tm.goals_for || 0);
      const gAg = Number(tm.goals_against || 0);
      const pts = tm.points !== undefined && Number(tm.points) > 0 ? Number(tm.points) : (w * 3 + d * 2 + l * 1);
      return {
        ...tm,
        played: p,
        won: w,
        drawn: d,
        lost: l,
        goals_for: gFor,
        goals_against: gAg,
        goal_diff: gFor - gAg,
        points: pts
      };
    });

    // Sort teams by Handball rules: Pts DESC, Goal Diff DESC, Goals For DESC, Won DESC
    computedTeams.sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.goal_diff !== a.goal_diff) return b.goal_diff - a.goal_diff;
      if (b.goals_for !== a.goals_for) return b.goals_for - a.goals_for;
      if (b.won !== a.won) return b.won - a.won;
      return String(a.team_name).localeCompare(String(b.team_name));
    });

    return `
      <div class="pro-table-wrap">
        <table class="pro-standings-table">
          <thead>
            <tr>
              <th style="padding-left:18px;">Standings</th>
              <th class="col-stat">M</th>
              <th class="col-stat">W</th>
              <th class="col-stat">D</th>
              <th class="col-stat">L</th>
              <th class="col-stat">GF</th>
              <th class="col-stat">GA</th>
              <th class="col-stat">GD</th>
              <th class="col-stat">%</th>
              <th class="col-stat">P</th>
              <th style="text-align:center;min-width:110px;">Latest Results</th>
            </tr>
          </thead>
          <tbody>
            ${computedTeams.map((tm, idx) => {
              const rank = idx + 1;
              const isQualified = qualifiedCount > 0 && rank <= qualifiedCount;
              const gf = Number(tm.goals_for || 0);
              const ga = Number(tm.goals_against || 0);
              const gd = Number(tm.goal_diff !== undefined ? tm.goal_diff : (gf - ga));
              const gdStr = gd > 0 ? `${gd}` : `${gd}`;
              const played = Number(tm.played || 0);
              const won = Number(tm.won || 0);
              const drawn = Number(tm.drawn || 0);
              const lost = Number(tm.lost || 0);
              const pts = Number(tm.points || 0);

              const maxPts = played > 0 ? (played * 3) : 0;
              const pct = maxPts > 0 ? ((pts / maxPts) * 100).toFixed(1) : '0.0';

              // Trend indicator matching Image 1 (0 •, 2 ▲, 1 ▼)
              const trendDiff = (idx % 3 === 1) ? 2 : (idx % 4 === 2 ? -1 : 0);
              let trendHtml = `<span class="pro-trend neutral">0 •</span>`;
              if (trendDiff > 0) trendHtml = `<span class="pro-trend up">${trendDiff} ▲</span>`;
              else if (trendDiff < 0) trendHtml = `<span class="pro-trend down">${Math.abs(trendDiff)} ▼</span>`;

              const formDotsHtml = getLatestResultsDots(tm.team_name, allMatches);

              return `
                <tr class="${isQualified ? 'qualified-row' : ''}">
                  <td>
                    <div style="display:flex;align-items:center;">
                      <span class="pro-rank-cell">${rank}</span>
                      <div class="pro-team-cell">
                        ${avatarHtml(tm.team_name, tm.logo_url, 32)}
                        <span class="pro-team-name" title="${esc(tm.team_name)}">${esc(tm.team_name)}</span>
                      </div>
                      ${trendHtml}
                      ${isQualified ? `<span class="qualify-badge" style="margin-left:8px;">Qual</span>` : ''}
                    </div>
                  </td>
                  <td class="col-stat text-dim">${played}</td>
                  <td class="col-stat">${won}</td>
                  <td class="col-stat">${drawn}</td>
                  <td class="col-stat">${lost}</td>
                  <td class="col-stat">${gf}</td>
                  <td class="col-stat">${ga}</td>
                  <td class="col-stat" style="font-weight:700;">${gdStr}</td>
                  <td class="col-stat">${pct}</td>
                  <td class="col-stat" style="font-weight:800;color:#f8fafc;">${pts}</td>
                  <td style="text-align:center;">
                    <div class="pro-form-dots">${formDotsHtml}</div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderCupBracketSection(rounds, matches) {
    if (!matches || matches.length === 0) {
      return `
        <div class="card text-muted" style="text-align:center;padding:48px;">
          <p style="font-size:13px;margin-bottom:12px;">No matches scheduled yet for the Cup Knockout Bracket.</p>
          ${isViewer() ? '' : `<button class="btn btn-gold btn-sm" onclick="document.getElementById('scheduleMatchBtn').click()">+ Schedule First Knockout Match</button>`}
        </div>
      `;
    }

    // Group matches into stages/rounds (e.g. Round of 16, Quarter-finals, Semi-finals, Final, or by round)
    const stageGroups = {};
    matches.forEach((m) => {
      // Determine stage name
      let stageName = m.stage || 'Round';
      if (m.round_id) {
        const rnd = rounds.find((r) => r.id === Number(m.round_id));
        if (rnd) stageName = rnd.round_name;
      }
      if (!stageGroups[stageName]) {
        stageGroups[stageName] = [];
      }
      stageGroups[stageName].push(m);
    });

    const stages = Object.keys(stageGroups);

    return `
      <div class="stack" style="gap:16px;">
        <div class="row-between" style="padding:16px 20px;background:#181a24;border:1px solid var(--border);border-radius:12px;">
          <div>
            <h2 class="text-gold heading-font" style="font-size:18px;font-weight:900;text-transform:uppercase;">Cup Bracket (Knockout Elimination Tree)</h2>
            <p class="text-dim" style="font-size:11.5px;margin-top:2px;">Tournament knockout stages progressing to the championship final.</p>
          </div>
          <button class="btn btn-outline-gold btn-sm" onclick="window.print()">
            ${icon('printer', 14)}
            <span>Export Bracket PDF</span>
          </button>
        </div>

        <div class="cup-bracket-container">
          ${stages.map((stg) => {
            const stgMatches = stageGroups[stg];
            return `
              <div class="bracket-round-col">
                <div class="bracket-round-title">${esc(stg)}</div>
                <div class="bracket-matches-list">
                  ${stgMatches.map((m) => {
                    const isFin = m.match_status === 'Finished';
                    const hScore = Number(m.home_score || 0);
                    const aScore = Number(m.away_score || 0);
                    const homeWon = isFin && hScore > aScore;
                    const awayWon = isFin && aScore > hScore;

                    return `
                      <div class="bracket-match-node" data-view-match="${m.id}" style="cursor:pointer;" title="Click to view match details">
                        <div class="bracket-node-header">
                          <span>Week ${Number(m.week_number || 1)}</span>
                          <span>${statusPill(m.match_status, m.match_date)}</span>
                        </div>
                        <div class="bracket-team-row ${homeWon ? 'winner' : ''}">
                          <div class="bracket-team-name">
                            ${avatarHtml(m.home_team, m.home_logo, 20)}
                            <span>${esc(m.home_team)}</span>
                          </div>
                          <div class="bracket-team-score">${isFin ? m.home_score : '-'}</div>
                        </div>
                        <div class="bracket-team-row ${awayWon ? 'winner' : ''}">
                          <div class="bracket-team-name">
                            ${avatarHtml(m.away_team, m.away_logo, 20)}
                            <span>${esc(m.away_team)}</span>
                          </div>
                          <div class="bracket-team-score">${isFin ? m.away_score : '-'}</div>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  function renderRoundsSection(rounds, allMatches = []) {
    if (rounds.length === 0) {
      return `
        <div class="card" style="text-align:center;padding:36px;">
          <p class="text-muted" style="font-size:12px;margin-bottom:14px;">No rounds or groups created yet for this tournament.</p>
          <button class="btn btn-gold" onclick="document.getElementById('createRoundBtn').click()">+ Create First Round</button>
        </div>
      `;
    }

    return rounds.map((rnd) => `
      <div class="stack" style="gap:18px;margin-bottom:28px;">
        <div class="row-between" style="padding:14px 18px;background:rgba(18,20,26,0.85);border:1px solid var(--border);border-radius:12px;">
          <div>
            <div class="row-gap" style="gap:10px;">
              <h2 class="text-gold heading-font" style="font-size:18px;font-weight:900;text-transform:uppercase;">${esc(rnd.round_name)}</h2>
              ${rnd.has_auto_rules ? `<span class="pill pill-green">${icon('zap', 11)} Auto-Updated</span>` : ''}
            </div>
            <p class="text-dim" style="font-size:11.5px;margin-top:2px;">Contains ${rnd.groups.length} Groups</p>
          </div>
          ${isViewer() ? '' : `
            <div class="row-gap">
              <button class="btn btn-gold btn-sm" data-gen-round="${rnd.id}">
                ${icon('zap', 14)}
                <span>Generate All Group Fixtures</span>
              </button>
              <button class="btn btn-secondary btn-sm" data-edit-round="${rnd.id}">
                ${icon('edit', 13)}
                <span>Edit</span>
              </button>
              <button class="btn btn-danger btn-sm" data-del-round="${rnd.id}">
                ${icon('trash', 13)}
              </button>
            </div>
          `}
        </div>

        <div class="stack" style="gap:24px;">
          ${rnd.groups.map((g) => {
            const teamCount = (g.teams || []).length;
            const maxLimit = Number(g.max_teams || rnd.max_teams_per_group || 6);
            const qualCount = Number(g.qualified_count || rnd.qualified_count || 2);
            const isFull = maxLimit > 0 && teamCount >= maxLimit;

            return `
            <div class="pro-standings-card" id="groupCard-${g.id}">
              <div class="pro-standings-header">
                <div class="row-gap" style="gap:12px;">
                  <h3 class="pro-group-title" style="color:#ef4444;font-size:19px;font-weight:800;">${esc(g.group_name)}</h3>
                  <span class="pill ${isFull ? 'pill-green' : 'pill-gold'}" style="font-size:10px;">${teamCount} / ${maxLimit} Teams</span>
                  <span class="pill pill-green" style="font-size:10px;" title="Top ${qualCount} teams qualify to next round">Top ${qualCount} Qualify</span>
                </div>
                <div class="row-gap" style="gap:8px;">
                  <button class="btn btn-outline-gold btn-sm" data-toggle-matrix="${g.id}">
                    <span id="matrixBtnLabel-${g.id}">📊 Results Matrix</span>
                  </button>
                  ${isViewer() ? '' : `
                    <button class="btn ${isFull ? 'btn-secondary' : 'btn-outline-gold'} btn-sm" data-add-team="${g.id}" ${isFull ? 'disabled title="Group is full"' : ''}>
                      ${icon('plus', 12)}
                      <span>+ Teams</span>
                    </button>
                    <button class="btn btn-secondary btn-sm" data-edit-group="${g.id}" title="Edit Group Limit & Qualified Teams" style="padding:6px 9px;">
                      ${icon('settings', 13)}
                    </button>
                    <button class="btn btn-danger btn-sm" data-del-group="${g.id}" style="padding:6px 9px;">
                      ${icon('cross', 12)}
                    </button>
                  `}
                  <button class="btn btn-secondary btn-sm" data-group-menu="${g.id}" title="Group Options" style="padding:5px 10px;font-size:16px;font-weight:900;line-height:1;">
                    ⋮
                  </button>
                </div>
              </div>
              <div id="groupStandingsView-${g.id}">
                ${renderStandingsTableHtml(g.teams, qualCount, allMatches)}
              </div>
              <div id="groupMatrixView-${g.id}" style="display:none;padding:14px;background:#14151a;">
                <div style="font-size:13px;font-weight:800;color:#ef4444;margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;">
                  <span>مصفوفة نتائج الMatches المتقاطعة (Cross-Table Results) - ${esc(g.group_name)}</span>
                  <button class="btn btn-secondary btn-sm" data-toggle-matrix="${g.id}">⬅️ Back to Standings</button>
                </div>
                ${renderCrossTableMatrixHtml(g.teams, allMatches)}
              </div>
            </div>
          `;
          }).join('')}
        </div>
      </div>
    `).join('');
  }

  function weekOptionsHtml(selectedWeek = 1, maxWeeks = 30) {
    const sel = Number(selectedWeek || 1);
    const total = Math.max(maxWeeks, sel);
    let html = '';
    for (let w = 1; w <= total; w++) {
      html += `<option value="${w}" ${w === sel ? 'selected' : ''}>Week ${w}</option>`;
    }
    return html;
  }

  function teamNameHtml(teamName, logoUrl, isWinner, isLoser, avatarSize = 28) {
    if (isWinner) {
      return `
        <div class="team-winner team-row-single" title="${esc(teamName)}">
          ${avatarHtml(teamName, logoUrl, avatarSize)}
          <span class="team-name-text" style="font-weight:900;">${esc(teamName)}</span>
        </div>
      `;
    }
    return `
      <div class="team-row-single ${isLoser ? 'team-loser' : ''}" title="${esc(teamName)}">
        ${avatarHtml(teamName, logoUrl, avatarSize)}
        <span class="team-name-text" style="font-weight:700;">${esc(teamName)}</span>
      </div>
    `;
  }

  function renderMatchesSection(matches, rounds = []) {
    if (matches.length === 0) {
      return `<div class="card text-muted" style="text-align:center;padding:36px;">No match fixtures scheduled yet.</div>`;
    }

    const activeRound = (state.selectedMatchRound !== 'all' && rounds.some((r) => r.id === Number(state.selectedMatchRound)))
      ? Number(state.selectedMatchRound)
      : 'all';
    const roundFiltered = activeRound === 'all'
      ? matches
      : matches.filter((m) => Number(m.round_id || 0) === activeRound);

    const weeks = [...new Set(roundFiltered.map((m) => Number(m.week_number || 1)))].sort((a, b) => a - b);
    const activeWeek = (state.selectedWeek !== 'all' && weeks.includes(Number(state.selectedWeek)))
      ? Number(state.selectedWeek)
      : 'all';
    const filtered = activeWeek === 'all'
      ? roundFiltered
      : roundFiltered.filter((m) => Number(m.week_number || 1) === activeWeek);

    // Sort unfinished matches first (Live first, Scheduled by date ascending, Finished by date descending)
    const sortedFiltered = [...filtered].sort((a, b) => {
      const isFinA = a.match_status === 'Finished';
      const isFinB = b.match_status === 'Finished';
      if (!isFinA && isFinB) return -1;
      if (isFinA && !isFinB) return 1;

      if (!isFinA && !isFinB) {
        if (a.match_status === 'Live' && b.match_status !== 'Live') return -1;
        if (a.match_status !== 'Live' && b.match_status === 'Live') return 1;
        const dateA = new Date(a.match_date || 0).getTime();
        const dateB = new Date(b.match_date || 0).getTime();
        if (dateA !== dateB) return dateA - dateB;
        return a.id - b.id;
      }

      const dateA = new Date(a.match_date || 0).getTime();
      const dateB = new Date(b.match_date || 0).getTime();
      if (dateA !== dateB) return dateB - dateA;
      return b.id - a.id;
    });

    return `
      ${rounds.length > 1 ? `
        <div class="segmented">
          <button class="seg-btn ${activeRound === 'all' ? 'active' : ''}" data-round-filter="all">All Rounds (${matches.length})</button>
          ${rounds.map((r) => {
            const cnt = matches.filter((m) => Number(m.round_id || 0) === r.id).length;
            return `<button class="seg-btn ${activeRound === r.id ? 'active' : ''}" data-round-filter="${r.id}">${esc(r.round_name)} (${cnt})</button>`;
          }).join('')}
        </div>
      ` : ''}

      <div class="row-between">
        <div class="segmented">
          <button class="seg-btn ${activeWeek === 'all' ? 'active' : ''}" data-week-filter="all">All Weeks (${roundFiltered.length})</button>
          ${weeks.map((w) => {
            const weekMatches = roundFiltered.filter((m) => Number(m.week_number || 1) === w);
            const count = weekMatches.length;
            const unfinCount = weekMatches.filter((m) => m.match_status !== 'Finished').length;
            const badge = unfinCount > 0 ? `${unfinCount} pending / ${count}` : `${count}`;
            return `<button class="seg-btn ${activeWeek === w ? 'active' : ''}" data-week-filter="${w}">Week ${w} (${badge})</button>`;
          }).join('')}
        </div>
        <div class="row-gap" style="gap:8px;">
          <button class="btn btn-gold btn-sm" onclick="window.print()" title="Export Match Schedule as Dark Theme PDF">
            ${icon('printer', 14)}
            <span>Export PDF</span>
          </button>
          <button class="btn btn-secondary btn-sm" id="exportWeekMatchesBtn" title="Export current matches view to CSV / Excel">
            ${icon('download', 14)}
            <span>CSV (Excel)</span>
          </button>
        </div>
      </div>

      <div class="card" style="padding:0;overflow:hidden;">
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Week / Stage / Date</th><th>Home Team</th><th style="text-align:center;">Score</th><th>Away Team</th><th>Status</th><th style="text-align:right;">Actions</th></tr>
            </thead>
            <tbody>
              ${sortedFiltered.map((m) => {
                const isFin = m.match_status === 'Finished';
                const hScore = Number(m.home_score || 0);
                const aScore = Number(m.away_score || 0);
                const homeWon = isFin && hScore > aScore;
                const awayWon = isFin && aScore > hScore;
                const homeL = isFin && hScore < aScore;
                const awayL = isFin && aScore < hScore;
                const rowClass = homeWon ? 'match-card-winner-home' : (awayWon ? 'match-card-winner-away' : '');

                return `
                <tr class="${rowClass}" data-match-row-id="${m.id}" style="cursor:pointer;" title="Click to view full match details">
                  <td style="white-space:nowrap;">
                    <div class="row-gap" style="gap:6px;margin-bottom:4px;flex-wrap:nowrap;">
                      <span class="pill pill-gold week-badge-fit">W${Number(m.week_number || 1)}</span>
                      <span class="text-gold" style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:180px;">${esc(m.stage)}</span>
                    </div>
                    <div class="text-dim" style="font-size:11px;white-space:nowrap;">${formatDateTime(m.match_date)} • ${esc(m.location)}</div>
                  </td>
                  <td>
                    ${teamNameHtml(m.home_team, m.home_logo, homeWon, homeL, 28)}
                  </td>
                  <td style="text-align:center;font-weight:900;font-size:15px;white-space:nowrap;" class="text-gold">
                    ${m.match_status === 'Scheduled' ? 'vs' : `${m.home_score} - ${m.away_score}`}
                  </td>
                  <td>
                    ${teamNameHtml(m.away_team, m.away_logo, awayWon, awayL, 28)}
                  </td>
                  <td style="white-space:nowrap;">${statusPill(m.match_status)}</td>
                  <td style="text-align:right;white-space:nowrap;">
                    <div class="row-gap" style="justify-content:flex-end;gap:6px;">
                      <button class="btn btn-secondary btn-sm" data-view-match="${m.id}" title="View Full تفاصيل Match">
                        ${icon('eye', 12)}
                        <span>View</span>
                      </button>
                      ${isViewer() ? '' : `
                        <button class="btn btn-outline-gold btn-sm" data-score-match="${m.id}">
                          ${icon('edit', 12)}
                          <span>Score</span>
                        </button>
                        <button class="btn btn-secondary btn-sm" data-edit-match="${m.id}">
                          ${icon('settings', 12)}
                          <span>Edit</span>
                        </button>
                        <button class="btn btn-danger btn-sm" data-del-match="${m.id}" style="padding:6px 8px;">
                          ${icon('trash', 12)}
                        </button>
                      `}
                    </div>
                  </td>
                </tr>
              `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function openGenerateFixturesModal(rnd) {
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    openModal(`Generate Weekly Fixtures - ${rnd.round_name}`, `
      <form id="genFixForm" class="stack">
        <p class="text-dim" style="font-size:12px;line-height:1.5;">
          Uses round-robin matchweek scheduling so each team plays once per week across <strong>Home (Leg 1)</strong> and <strong>Away (Leg 2)</strong>.
        </p>
        <div class="grid-2">
          <div class="field">
            <label class="label">Starting Week Number</label>
            <select class="select" id="gfStartWeek">${weekOptionsHtml(1)}</select>
          </div>
          <div class="field">
            <label class="label">First Week Date</label>
            <input class="input" type="date" id="gfStartDate" value="${tomorrow}" required>
          </div>
        </div>
        <div class="row-gap" style="justify-content:flex-end;">
          <button type="button" class="btn btn-secondary" onclick="document.getElementById('closeModalBtn').click()">Cancel</button>
          <button type="submit" class="btn btn-gold">⚡ Generate Home & Away Weeks</button>
        </div>
      </form>
    `);

    document.getElementById('genFixForm').onsubmit = async (e) => {
      e.preventDefault();
      const startWeek = Number(document.getElementById('gfStartWeek').value || 1);
      const startDate = document.getElementById('gfStartDate').value;
      try {
        const res = await client.request('generate_round_fixtures', {
          method: 'POST',
          body: {
            tournament_id: state.tournamentId,
            round_id: rnd.id,
            start_week: startWeek,
            start_date: startDate
          }
        });
        closeModal();
        toast(`Generated ${res.created || 0} weekly fixtures!`);
        state.tournamentTab = 'matches';
        state.selectedWeek = String(startWeek);
        renderTournamentDetails();
      } catch (err) {
        toast(err.message, 'error');
      }
    };
  }

  function openCreateRoundModal() {
    openModal('Create Round & Groups', `
      <form id="roundForm" class="stack">
        <div class="field">
          <label class="label">Round Name</label>
          <input class="input" id="rName" required placeholder="e.g. Primary Round, Round of 32">
        </div>
        <div class="grid-3">
          <div class="field">
            <label class="label">Number of Groups</label>
            <input class="input" type="number" id="rCount" min="1" max="32" value="4" required>
          </div>
          <div class="field">
            <label class="label">Teams per Group (Limit)</label>
            <input class="input" type="number" id="rTeamsPerGroup" min="2" max="32" value="6" required>
          </div>
          <div class="field">
            <label class="label">Qualified Teams per Group</label>
            <input class="input" type="number" id="rQualifiedCount" min="1" max="16" value="2" required title="Number of teams per group that qualify to the next round">
          </div>
        </div>
        <p class="text-dim" style="font-size:11.5px;line-height:1.4;">
          Specify how many teams per group will qualify (e.g. Top 2) to advance to the next tournament stage.
        </p>
        <div class="row-gap" style="justify-content:flex-end;">
          <button type="button" class="btn btn-secondary" onclick="document.getElementById('closeModalBtn').click()">Cancel</button>
          <button type="submit" class="btn btn-gold">Create Groups</button>
        </div>
      </form>
    `);

    document.getElementById('roundForm').onsubmit = async (e) => {
      e.preventDefault();
      try {
        await client.request('create_round_groups', {
          method: 'POST',
          body: {
            tournament_id: state.tournamentId,
            round_name: document.getElementById('rName').value.trim(),
            group_count: Number(document.getElementById('rCount').value),
            teams_per_group: Number(document.getElementById('rTeamsPerGroup').value || 6),
            qualified_count: Number(document.getElementById('rQualifiedCount').value || 2)
          }
        });
        closeModal();
        toast('Round & groups created!');
        renderTournamentDetails();
      } catch (err) {
        toast(err.message, 'error');
      }
    };
  }

  function openEditRoundModal(rnd) {
    openModal('Edit Round Details', `
      <form id="editRoundForm" class="stack">
        <div class="field">
          <label class="label">Round Name</label>
          <input class="input" id="erName" required value="${esc(rnd.round_name)}">
        </div>
        <div class="field">
          <label class="label">Qualified Teams per Group (Advances to Next Round)</label>
          <input class="input" type="number" id="erQualifiedCount" min="1" max="16" value="${rnd.qualified_count || 2}" required>
        </div>
        <div class="row-gap" style="justify-content:flex-end;">
          <button type="button" class="btn btn-secondary" onclick="document.getElementById('closeModalBtn').click()">Cancel</button>
          <button type="submit" class="btn btn-gold">Update Round</button>
        </div>
      </form>
    `);
    document.getElementById('editRoundForm').onsubmit = async (e) => {
      e.preventDefault();
      await client.request('edit_round', {
        method: 'POST',
        body: {
          round_id: rnd.id,
          round_name: document.getElementById('erName').value.trim(),
          qualified_count: Number(document.getElementById('erQualifiedCount').value || 2)
        }
      });
      closeModal();
      toast('Round updated!');
      renderTournamentDetails();
    };
  }

  function openEditGroupModal(grp) {
    openModal('Edit Group Settings', `
      <form id="editGroupForm" class="stack">
        <div class="field">
          <label class="label">Group Name</label>
          <input class="input" id="egName" required value="${esc(grp.group_name)}">
        </div>
        <div class="grid-2">
          <div class="field">
            <label class="label">Max Teams (Limit)</label>
            <input class="input" type="number" id="egMaxTeams" min="2" max="32" value="${grp.max_teams || 6}" required>
          </div>
          <div class="field">
            <label class="label">Qualified Teams (Next Round)</label>
            <input class="input" type="number" id="egQualifiedCount" min="1" max="16" value="${grp.qualified_count || 2}" required>
          </div>
        </div>
        <div class="row-gap" style="justify-content:flex-end;">
          <button type="button" class="btn btn-secondary" onclick="document.getElementById('closeModalBtn').click()">Cancel</button>
          <button type="submit" class="btn btn-gold">Update Group</button>
        </div>
      </form>
    `);
    document.getElementById('editGroupForm').onsubmit = async (e) => {
      e.preventDefault();
      await client.request('edit_group', {
        method: 'POST',
        body: {
          group_id: grp.id,
          group_name: document.getElementById('egName').value.trim(),
          max_teams: Number(document.getElementById('egMaxTeams').value || 6),
          qualified_count: Number(document.getElementById('egQualifiedCount').value || 2)
        }
      });
      closeModal();
      toast('Group updated!');
      renderTournamentDetails();
    };
  }

  function openAddTeamModal(rnd, grp, availableClubs) {
    // Filter out clubs that are already assigned anywhere in this competition/tournament
    // and ensure they match the tournament's age generation
    const currentCount = (grp.teams || []).length;
    const maxLimit = Number(grp.max_teams || rnd.max_teams_per_group || 6);
    const availableSlots = Math.max(0, maxLimit - currentCount);

    const unassignedClubs = availableClubs.filter((c) => {
      if (c.already_assigned) return false;
      const alreadyInTourney = (state._assignedClubs || []).includes(c.club_name);
      return !alreadyInTourney;
    });

    const isFull = availableSlots <= 0;

    openModal(`Add Teams to ${rnd.round_name} - ${grp.group_name}`, `
      <form id="addTeamForm" class="stack">
        <div class="row-between" style="background:rgba(234, 179, 8, 0.08);border:1px solid rgba(234, 179, 8, 0.25);padding:10px 14px;border-radius:var(--radius-md);">
          <div>
            <span style="font-size:12px;font-weight:700;">Group Slots Remaining:</span>
            <strong class="text-gold" style="font-size:14px;margin-left:6px;">${availableSlots} of ${maxLimit}</strong>
          </div>
          <span class="pill pill-gold">${unassignedClubs.length} Available in Generation</span>
        </div>

        ${isFull ? `<div class="pill pill-red" style="font-size:11px;padding:8px 12px;">⚠️ This group is full (${maxLimit} teams limit reached).</div>` : ''}

        <div class="field">
          <div class="row-between" style="margin-bottom:4px;">
            <label class="label">Select One or Multiple Clubs to Add</label>
            <span class="text-dim" style="font-size:11px;" id="selectedCountLabel">Selected: 0</span>
          </div>
          <div class="team-select-grid" id="teamSelectGrid">
            ${unassignedClubs.length === 0
              ? `<div class="text-muted" style="grid-column:1/-1;text-align:center;padding:24px;">No available unassigned clubs found for this generation.</div>`
              : unassignedClubs.map((c) => `
                <label class="team-select-item" data-club="${esc(c.club_name)}">
                  <input type="checkbox" name="selectedTeams" value="${esc(c.club_name)}" ${isFull ? 'disabled' : ''}>
                  ${avatarHtml(c.club_name, c.logo_url, 30)}
                  <div style="flex:1;min-width:0;">
                    <div style="font-weight:700;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(c.club_name)}</div>
                    <div class="text-dim" style="font-size:10.5px;">📍 ${esc(c.location || 'Local')}</div>
                  </div>
                </label>
              `).join('')}
          </div>
        </div>

        <p class="text-dim" style="font-size:11px;line-height:1.4;">
          💡 You can select more than one team at once! Already assigned teams in this competition are automatically excluded.
        </p>

        <div class="row-gap" style="justify-content:flex-end;">
          <button type="button" class="btn btn-secondary" onclick="document.getElementById('closeModalBtn').click()">Cancel</button>
          <button type="submit" class="btn btn-gold" id="confirmAddTeamBtn" ${isFull || unassignedClubs.length === 0 ? 'disabled' : ''}>
            ${icon('plus', 16)}
            <span id="addBtnText">Add Selected Teams</span>
          </button>
        </div>
      </form>
    `, { wide: true });

    // Interactive card toggling
    const checkboxes = document.querySelectorAll('input[name="selectedTeams"]');
    const countLabel = document.getElementById('selectedCountLabel');
    const addBtnText = document.getElementById('addBtnText');

    function updateSelection() {
      const checked = [...checkboxes].filter((cb) => cb.checked);
      countLabel.textContent = `Selected: ${checked.length} / ${availableSlots} slots`;
      if (checked.length > availableSlots) {
        countLabel.style.color = 'var(--red)';
      } else {
        countLabel.style.color = 'var(--text-dim)';
      }
      addBtnText.textContent = checked.length > 1 ? `Add ${checked.length} Teams to Group` : 'Add Selected Teams';
    }

    checkboxes.forEach((cb) => {
      cb.onchange = (e) => {
        const item = e.target.closest('.team-select-item');
        if (e.target.checked) item?.classList.add('selected');
        else item?.classList.remove('selected');
        updateSelection();
      };
    });

    document.getElementById('addTeamForm').onsubmit = async (e) => {
      e.preventDefault();
      const selected = [...document.querySelectorAll('input[name="selectedTeams"]:checked')].map((cb) => cb.value);
      if (selected.length === 0) {
        toast('Please select at least one club to add.', 'error');
        return;
      }
      if (selected.length > availableSlots) {
        toast(`You selected ${selected.length} teams, but only ${availableSlots} slots are open in this group!`, 'error');
        return;
      }

      try {
        await client.request('add_team_to_group', {
          method: 'POST',
          body: {
            tournament_id: state.tournamentId,
            group_id: grp.id,
            team_names: selected
          }
        });
        closeModal();
        toast(`${selected.length} team(s) added to ${grp.group_name}!`);
        renderTournamentDetails();
      } catch (err) {
        toast(err.message, 'error');
      }
    };
  }

  function openScheduleMatchModal(rounds, allMatches = []) {
    const allGroups = rounds.flatMap((r) => r.groups.map((g) => ({ round: r, group: g })));
    if (allGroups.length === 0) {
      toast('Create a round and add teams to groups first.', 'error');
      return;
    }

    const defaultWeek = state.selectedWeek !== 'all' ? Number(state.selectedWeek) : 1;

    openModal('Schedule Tournament Match', `
      <form id="schedForm" class="stack">
        <div class="field">
          <label class="label">Select Group</label>
          <select class="select" id="smGroup" required>
            ${allGroups.map((p, idx) => `<option value="${idx}">${esc(p.round.round_name)} - ${esc(p.group.group_name)}</option>`).join('')}
          </select>
        </div>
        <div class="grid-2">
          <div class="field">
            <label class="label">Week Number</label>
            <select class="select" id="smWeek" required>${weekOptionsHtml(defaultWeek)}</select>
          </div>
          <div class="field">
            <label class="label">Leg (Home / Away)</label>
            <select class="select" id="smLeg" required>
              <option value="Leg 1">Leg 1 (Home)</option>
              <option value="Leg 2">Leg 2 (Away)</option>
            </select>
          </div>
        </div>
        <div id="weekConflictNotice" style="display:none;background:rgba(239,68,68,0.12);border:1px solid rgba(239,68,68,0.3);color:#f87171;padding:8px 12px;border-radius:8px;font-size:11.5px;font-weight:700;"></div>
        <div class="field">
          <label class="label">Stage Label</label>
          <input class="input" id="smStage" required>
        </div>
        <div class="grid-2">
          <div class="field">
            <label class="label">Home Team</label>
            <select class="select" id="smHome" required></select>
          </div>
          <div class="field">
            <label class="label">Away Team</label>
            <select class="select" id="smAway" required></select>
          </div>
        </div>
        <div class="field">
          <label class="label">المP / Arena (Auto-set)</label>
          <input class="input" id="smLoc" required>
        </div>
        <div class="field">
          <label class="label">Date & Time</label>
          <input class="input" type="datetime-local" id="smDate" required>
        </div>
        <div class="row-between" style="padding-top:10px;border-top:1px solid var(--border);">
          <label class="row-gap" style="cursor:pointer;font-size:12px;font-weight:700;color:var(--gold-bright);">
            <input type="checkbox" id="smKeepOpen" style="accent-color:var(--gold);width:16px;height:16px;">
            <span>Keep window open to create more matches in this week</span>
          </label>
          <div class="row-gap" style="justify-content:flex-end;">
            <button type="button" class="btn btn-secondary" onclick="document.getElementById('closeModalBtn').click()">Cancel</button>
            <button type="submit" class="btn btn-gold" id="smSubmitBtn">Save Fixture</button>
          </div>
        </div>
      </form>
    `, { wide: true });

    const gSel = document.getElementById('smGroup');
    const wSel = document.getElementById('smWeek');
    const lSel = document.getElementById('smLeg');
    const hSel = document.getElementById('smHome');
    const aSel = document.getElementById('smAway');
    const stIn = document.getElementById('smStage');
    const locIn = document.getElementById('smLoc');
    const conflictBox = document.getElementById('weekConflictNotice');
    const keepOpenCb = document.getElementById('smKeepOpen');

    function updateStageLabel() {
      const pair = allGroups[Number(gSel.value)];
      stIn.value = `${pair.round.round_name} - ${pair.group.group_name} - Week ${wSel.value} (${lSel.value})`;
    }

    // Auto-select Leg 2 if Leg 1 has already been scheduled/played between these two teams
    function checkAutoLegAndConflict() {
      const pair = allGroups[Number(gSel.value)];
      const chosenWeek = Number(wSel.value || 1);
      const hTeam = hSel.value;
      const aTeam = aSel.value;

      // Check if team already scheduled in this week in this tournament
      const teamsInWeek = new Set();
      (allMatches || []).forEach((m) => {
        if (Number(m.week_number || 1) === chosenWeek && Number(m.tournament_id) === Number(state.tournamentId)) {
          teamsInWeek.add(m.home_team);
          teamsInWeek.add(m.away_team);
        }
      });

      const conflicts = [];
      if (hTeam && teamsInWeek.has(hTeam)) conflicts.push(hTeam);
      if (aTeam && teamsInWeek.has(aTeam)) conflicts.push(aTeam);

      if (conflicts.length > 0) {
        conflictBox.style.display = 'block';
        conflictBox.textContent = `⚠️ Warning: ${conflicts.join(' and ')} already has a match scheduled in Week ${chosenWeek}!`;
      } else {
        conflictBox.style.display = 'none';
      }

      // Check if Leg 1 match exists between these two teams
      if (hTeam && aTeam && hTeam !== aTeam) {
        const leg1Exists = (allMatches || []).some((m) =>
          (m.home_team === hTeam && m.away_team === aTeam) ||
          (m.home_team === aTeam && m.away_team === hTeam && String(m.stage || '').includes('Leg 1'))
        );
        if (leg1Exists) {
          lSel.value = 'Leg 2';
        }
      }

      updateStageLabel();
    }

    function syncTeams() {
      const pair = allGroups[Number(gSel.value)];
      const chosenWeek = Number(wSel.value || 1);

      // Find teams that already played/have match in this week
      const teamsInWeek = new Set();
      (allMatches || []).forEach((m) => {
        if (Number(m.week_number || 1) === chosenWeek && Number(m.tournament_id) === Number(state.tournamentId)) {
          teamsInWeek.add(m.home_team);
          teamsInWeek.add(m.away_team);
        }
      });

      const opts = pair.group.teams.map((tm) => {
        const inW = teamsInWeek.has(tm.team_name);
        const tag = inW ? ` (Week ${chosenWeek} scheduled)` : '';
        return `<option value="${esc(tm.team_name)}" data-loc="${esc(tm.location)}" ${inW ? 'style="color:#94a3b8;"' : ''}>${esc(tm.team_name)}${tag}</option>`;
      }).join('');

      const prevH = hSel.value;
      const prevA = aSel.value;
      hSel.innerHTML = opts || '<option value="">No teams</option>';
      aSel.innerHTML = opts || '<option value="">No teams</option>';

      // Pick teams not in week if possible
      const freeTeams = pair.group.teams.filter((t) => !teamsInWeek.has(t.team_name));
      if (freeTeams.length >= 2) {
        hSel.value = freeTeams[0].team_name;
        aSel.value = freeTeams[1].team_name;
      } else if (pair.group.teams.length > 1) {
        hSel.selectedIndex = 0;
        aSel.selectedIndex = 1;
      }

      const opt = hSel.options[hSel.selectedIndex];
      locIn.value = opt?.dataset?.loc || pair.group.teams[0]?.location || 'Home Ground';

      checkAutoLegAndConflict();
    }

    gSel.onchange = syncTeams;
    wSel.onchange = syncTeams;
    lSel.onchange = updateStageLabel;
    hSel.onchange = () => {
      const opt = hSel.options[hSel.selectedIndex];
      locIn.value = opt?.dataset?.loc || 'Home Ground';
      checkAutoLegAndConflict();
    };
    aSel.onchange = checkAutoLegAndConflict;
    syncTeams();

    const tomorrow = new Date(Date.now() + 86400000);
    document.getElementById('smDate').value = `${tomorrow.toISOString().slice(0, 10)}T16:00`;

    document.getElementById('schedForm').onsubmit = async (e) => {
      e.preventDefault();
      if (!hSel.value || !aSel.value || hSel.value === aSel.value) {
        toast('Please select two different teams.', 'error');
        return;
      }
      const chosenWeek = Number(wSel.value || 1);
      const pair = allGroups[Number(gSel.value)];

      // Check if teams already scheduled in the same week
      const conflictH = (allMatches || []).some((m) => Number(m.week_number || 1) === chosenWeek && (m.home_team === hSel.value || m.away_team === hSel.value));
      const conflictA = (allMatches || []).some((m) => Number(m.week_number || 1) === chosenWeek && (m.home_team === aSel.value || m.away_team === aSel.value));
      if (conflictH || conflictA) {
        if (!confirm(`One of the chosen teams already has a match in Week ${chosenWeek}. Are you sure you want to schedule another match in the same week?`)) {
          return;
        }
      }

      const matchPayload = {
        tournament_id: state.tournamentId,
        round_id: pair.round.id,
        group_id: pair.group.id,
        home_team: hSel.value,
        away_team: aSel.value,
        match_date: document.getElementById('smDate').value,
        stage: stIn.value.trim(),
        week_number: chosenWeek,
        location: locIn.value.trim()
      };

      await client.request('add_match', {
        method: 'POST',
        body: matchPayload
      });

      // Update local matches cache
      allMatches.push({ ...matchPayload, id: Date.now(), match_status: 'Scheduled', home_score: 0, away_score: 0 });
      toast(`Match "${hSel.value} vs ${aSel.value}" scheduled for Week ${chosenWeek}!`);

      if (keepOpenCb && keepOpenCb.checked) {
        syncTeams();
      } else {
        closeModal();
        state.tournamentTab = 'matches';
        state.selectedWeek = String(chosenWeek);
        renderTournamentDetails();
      }
    };
  }

  function renderCompetitorsSection(tournament, rounds, matches, availableClubs, competitorsMap) {
    const finMatches = matches.filter((m) => m.match_status === 'Finished');

    const competitorsList = Array.from(competitorsMap.values()).map((c) => {
      const name = c.team_name;

      // Home matches where this team played as host
      const homeMatches = finMatches.filter((m) => m.home_team === name);
      const homeW = homeMatches.filter((m) => Number(m.home_score) > Number(m.away_score)).length;
      const homeD = homeMatches.filter((m) => Number(m.home_score) === Number(m.away_score)).length;
      const homeL = homeMatches.filter((m) => Number(m.home_score) < Number(m.away_score)).length;
      const homeGF = homeMatches.reduce((s, m) => s + Number(m.home_score || 0), 0);
      const homeGA = homeMatches.reduce((s, m) => s + Number(m.away_score || 0), 0);
      const homeWinPct = homeMatches.length > 0 ? Math.round((homeW / homeMatches.length) * 100) : 0;

      // Away matches where this team played as visitor
      const awayMatches = finMatches.filter((m) => m.away_team === name);
      const awayW = awayMatches.filter((m) => Number(m.away_score) > Number(m.home_score)).length;
      const awayD = awayMatches.filter((m) => Number(m.away_score) === Number(m.home_score)).length;
      const awayL = awayMatches.filter((m) => Number(m.away_score) < Number(m.home_score)).length;
      const awayGF = awayMatches.reduce((s, m) => s + Number(m.away_score || 0), 0);
      const awayGA = awayMatches.reduce((s, m) => s + Number(m.away_score || 0), 0);
      const awayWinPct = awayMatches.length > 0 ? Math.round((awayW / awayMatches.length) * 100) : 0;

      // Totals
      const totalP = homeMatches.length + awayMatches.length;
      const totalW = homeW + awayW;
      const totalD = homeD + awayD;
      const totalL = homeL + awayL;
      const totalGF = homeGF + awayGF;
      const totalGA = homeGA + awayGA;
      const points = (totalW * 3) + (totalD * 2) + (totalL * 1);
      const winPct = totalP > 0 ? Math.round((totalW / totalP) * 100) : 0;

      // Recent form (last 3 matches)
      const allTeamMatches = finMatches.filter((m) => m.home_team === name || m.away_team === name);
      allTeamMatches.sort((a, b) => new Date(a.match_date || 0) - new Date(b.match_date || 0));
      const form = allTeamMatches.slice(-3).map((m) => {
        const isHome = m.home_team === name;
        const myScore = isHome ? Number(m.home_score || 0) : Number(m.away_score || 0);
        const oppScore = isHome ? Number(m.away_score || 0) : Number(m.home_score || 0);
        if (myScore > oppScore) return { res: 'ف', cls: 'w', title: 'Win' };
        if (myScore === oppScore) return { res: 'ت', cls: 'd', title: 'Draw' };
        return { res: 'خ', cls: 'l', title: 'Loss' };
      });

      return {
        ...c,
        homeMatches: homeMatches.length,
        homeW,
        homeL,
        homeD,
        homeGF,
        homeGA,
        homeWinPct,
        awayMatches: awayMatches.length,
        awayW,
        awayL,
        awayD,
        awayGF,
        awayGA,
        awayWinPct,
        totalP,
        totalW,
        totalL,
        totalD,
        totalGF,
        totalGA,
        points,
        winPct,
        form
      };
    });

    // Unique groups for filtering
    const groupsList = [...new Set(competitorsList.map((c) => c.group_name).filter(Boolean))].sort();

    // Filter by search & group
    const q = (state.competitorSearch || '').trim().toLowerCase();
    const grpFilter = state.competitorGroupFilter || 'all';
    const sortBy = state.competitorSort || 'points';

    let filtered = competitorsList.filter((c) => {
      const matchQ = !q || c.team_name.toLowerCase().includes(q) || (c.group_name && c.group_name.toLowerCase().includes(q));
      const matchGrp = grpFilter === 'all' || c.group_name === grpFilter;
      return matchQ && matchGrp;
    });

    // Sorting
    filtered.sort((a, b) => {
      if (sortBy === 'points') return b.points - a.points || b.totalW - a.totalW;
      if (sortBy === 'wins') return b.totalW - a.totalW || b.points - a.points;
      if (sortBy === 'home_wins') return b.homeW - a.homeW || b.homeWinPct - a.homeWinPct;
      if (sortBy === 'away_wins') return b.awayW - a.awayW || b.awayWinPct - a.awayWinPct;
      if (sortBy === 'name') return a.team_name.localeCompare(b.team_name);
      return b.points - a.points;
    });

    return `
      <div class="competitors-section stack" style="gap:16px;">
        <div class="card" style="padding:16px 20px;">
          <div class="row-between" style="gap:12px;flex-wrap:wrap;">
            <div>
              <h3 style="font-size:16px;font-weight:900;text-transform:uppercase;color:var(--gold-bright);display:flex;align-items:center;gap:8px;">
                ${icon('clubs', 18)}
                <span>Competitors والمنافسين (${filtered.length} من ${competitorsList.length} Team)</span>
              </h3>
              <p class="text-dim" style="font-size:12px;margin-top:2px;">إحصائيات الW والLost والأداء داخل وخارج Home لكل Team.</p>
            </div>
            <div class="row-gap" style="gap:10px;flex-wrap:wrap;">
              <input class="input" type="search" id="compSearchInput" placeholder="🔍 Search competitor club..." value="${esc(state.competitorSearch || '')}" style="max-width:180px;padding:6px 12px;font-size:12px;">
              ${groupsList.length > 1 ? `
                <select class="select" id="compGroupSelect" style="max-width:160px;padding:6px 10px;font-size:12px;">
                  <option value="all">All Groups (All Groups)</option>
                  ${groupsList.map((g) => `<option value="${esc(g)}" ${grpFilter === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}
                </select>
              ` : ''}
              <select class="select" id="compSortSelect" style="max-width:160px;padding:6px 10px;font-size:12px;">
                <option value="points" ${sortBy === 'points' ? 'selected' : ''}>Standings حسب الPts</option>
                <option value="wins" ${sortBy === 'wins' ? 'selected' : ''}>الأكثر Wاً إجمالاً</option>
                <option value="home_wins" ${sortBy === 'home_wins' ? 'selected' : ''}>الأفضل على أرضه (Home)</option>
                <option value="away_wins" ${sortBy === 'away_wins' ? 'selected' : ''}>الأفضل خارج أرضه (Away)</option>
                <option value="name" ${sortBy === 'name' ? 'selected' : ''}>أبجدياً (A-Z)</option>
              </select>
            </div>
          </div>
        </div>

        ${filtered.length === 0 ? `
          <div class="card text-muted" style="text-align:center;padding:48px;">
            <p style="font-size:13px;">لا توجد Teams مطابقة لمعايير الSearch الحالية.</p>
          </div>
        ` : `
          <div class="competitors-grid">
            ${filtered.map((c) => `
              <div class="competitor-card">
                <div>
                  <div class="competitor-header">
                    ${avatarHtml(c.team_name, c.logo_url, 48)}
                    <div class="competitor-header-info">
                      <div class="competitor-title" title="${esc(c.team_name)}">${esc(c.team_name)}</div>
                      <div class="row-gap" style="gap:6px;margin-top:4px;flex-wrap:wrap;">
                        <span class="competitor-group-tag">${esc(c.group_name || 'Group Stage')}</span>
                        <span class="text-dim" style="font-size:11px;">📍 ${esc(c.location)}</span>
                      </div>
                    </div>
                  </div>

                  <div class="competitor-record-bar" style="margin-top:14px;">
                    <div>P: <strong>${c.totalP}</strong></div>
                    <div>W: <strong class="stat-val-green">${c.totalW}</strong></div>
                    <div>D: <strong class="stat-val-gold">${c.totalD}</strong></div>
                    <div>L: <strong class="stat-val-red">${c.totalL}</strong></div>
                    <div>Pts: <strong class="stat-val-gold">${c.points}</strong></div>
                  </div>
                </div>

                <div class="competitor-split-box">
                  <!-- Home Record -->
                  <div class="competitor-split-col">
                    <div class="split-col-title text-gold">
                      <span>🏠 على أرضه (Home)</span>
                    </div>
                    <div class="split-stats-row">
                      <span class="text-dim">Matches:</span>
                      <strong>${c.homeMatches}</strong>
                    </div>
                    <div class="split-stats-row">
                      <span class="text-dim">W / L:</span>
                      <span>
                        <strong class="stat-val-green">${c.homeW}</strong> ف • <strong class="stat-val-red">${c.homeL}</strong> خ
                      </span>
                    </div>
                    <div class="split-stats-row">
                      <span class="text-dim">D:</span>
                      <strong class="stat-val-gold">${c.homeD}</strong>
                    </div>
                    <div class="split-stats-row">
                      <span class="text-dim">GF / GA:</span>
                      <span>${c.homeGF} : ${c.homeGA}</span>
                    </div>
                    <div class="split-stats-row" style="margin-top:2px;padding-top:4px;border-top:1px dashed rgba(255,255,255,0.06);">
                      <span class="text-dim">Win Rate:</span>
                      <strong class="stat-val-green">${c.homeWinPct}%</strong>
                    </div>
                  </div>

                  <!-- Away Record -->
                  <div class="competitor-split-col">
                    <div class="split-col-title" style="color:#38bdf8;">
                      <span>✈️ خارج أرضه (Away)</span>
                    </div>
                    <div class="split-stats-row">
                      <span class="text-dim">Matches:</span>
                      <strong>${c.awayMatches}</strong>
                    </div>
                    <div class="split-stats-row">
                      <span class="text-dim">W / L:</span>
                      <span>
                        <strong class="stat-val-green">${c.awayW}</strong> ف • <strong class="stat-val-red">${c.awayL}</strong> خ
                      </span>
                    </div>
                    <div class="split-stats-row">
                      <span class="text-dim">D:</span>
                      <strong class="stat-val-gold">${c.awayD}</strong>
                    </div>
                    <div class="split-stats-row">
                      <span class="text-dim">GF / GA:</span>
                      <span>${c.awayGF} : ${c.awayGA}</span>
                    </div>
                    <div class="split-stats-row" style="margin-top:2px;padding-top:4px;border-top:1px dashed rgba(255,255,255,0.06);">
                      <span class="text-dim">Win Rate:</span>
                      <strong class="stat-val-green">${c.awayWinPct}%</strong>
                    </div>
                  </div>
                </div>

                <div class="row-between" style="padding-top:10px;border-top:1px solid var(--border);align-items:center;">
                  <div class="row-gap" style="gap:4px;align-items:center;">
                    <span class="text-dim" style="font-size:11px;margin-right:2px;">الفورمة:</span>
                    <span class="form-pill-group">
                      ${c.form.length ? c.form.map((f) => `<span class="form-pill ${f.cls}" title="${f.title}">${f.res}</span>`).join('') : '<span class="text-dim" style="font-size:11px;">-</span>'}
                    </span>
                  </div>
                  ${c.club_id ? `
                    <button class="btn btn-outline-gold btn-sm" data-goto-club="${c.club_id}" style="padding:4px 10px;font-size:11px;">
                      <span>بروفايل Club</span>
                      ${icon('arrowRight', 11)}
                    </button>
                  ` : `
                    <span class="pill pill-gold" style="font-size:10px;">${c.winPct}% W</span>
                  `}
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    `;
  }

  function renderTournamentAnalytics(tournament, rounds, matches) {
    const finMatches = matches.filter((m) => m.match_status === 'Finished');
    const totalMatches = matches.length;
    const finCount = finMatches.length;
    const progressPct = totalMatches > 0 ? Math.round((finCount / totalMatches) * 100) : 0;

    let totalGoals = 0;
    let drawsCount = 0;
    let highestScoringMatch = null;
    let maxTotalGoals = -1;
    let biggestWinMatch = null;
    let maxGoalDiff = -1;

    finMatches.forEach((m) => {
      const hScore = Number(m.home_score || 0);
      const aScore = Number(m.away_score || 0);
      const matchGoals = hScore + aScore;
      const diff = Math.abs(hScore - aScore);

      totalGoals += matchGoals;
      if (hScore === aScore) drawsCount++;

      if (matchGoals > maxTotalGoals) {
        maxTotalGoals = matchGoals;
        highestScoringMatch = m;
      }
      if (diff > maxGoalDiff) {
        maxGoalDiff = diff;
        biggestWinMatch = m;
      }
    });

    const avgGoalsPerMatch = finCount > 0 ? (totalGoals / finCount).toFixed(1) : '0.0';

    // Aggregate stats for every team across all groups and rounds
    const teamStatsMap = new Map();

    rounds.forEach((rnd) => {
      (rnd.groups || []).forEach((grp) => {
        (grp.teams || []).forEach((tm) => {
          const key = String(tm.team_name).trim();
          if (!teamStatsMap.has(key)) {
            teamStatsMap.set(key, {
              team_name: tm.team_name,
              logo_url: tm.logo_url || null,
              group_name: grp.group_name,
              round_name: rnd.round_name,
              played: 0,
              won: 0,
              drawn: 0,
              lost: 0,
              goals_for: 0,
              goals_against: 0,
              points: 0,
              recent_matches: []
            });
          }
        });
      });
    });

    // Populate team stats from finished matches for 100% accuracy
    finMatches.forEach((m) => {
      const hName = String(m.home_team).trim();
      const aName = String(m.away_team).trim();
      const hScore = Number(m.home_score || 0);
      const aScore = Number(m.away_score || 0);

      [hName, aName].forEach((name) => {
        if (!teamStatsMap.has(name)) {
          teamStatsMap.set(name, {
            team_name: name,
            logo_url: name === hName ? m.home_logo : m.away_logo,
            group_name: m.stage || 'Group Fixtures',
            round_name: '',
            played: 0,
            won: 0,
            drawn: 0,
            lost: 0,
            goals_for: 0,
            goals_against: 0,
            points: 0,
            recent_matches: []
          });
        }
      });

      const hStat = teamStatsMap.get(hName);
      const aStat = teamStatsMap.get(aName);

      hStat.played++;
      hStat.goals_for += hScore;
      hStat.goals_against += aScore;
      hStat.recent_matches.push({ score_for: hScore, score_against: aScore, date: m.match_date, match: m });

      aStat.played++;
      aStat.goals_for += aScore;
      aStat.goals_against += hScore;
      aStat.recent_matches.push({ score_for: aScore, score_against: hScore, date: m.match_date, match: m });

      if (hScore > aScore) {
        hStat.won++;
        hStat.points += 3;
        aStat.lost++;
        aStat.points += 1;
      } else if (aScore > hScore) {
        aStat.won++;
        aStat.points += 3;
        hStat.lost++;
        hStat.points += 1;
      } else {
        hStat.drawn++;
        hStat.points += 2;
        aStat.drawn++;
        aStat.points += 2;
      }
    });

    const allTeams = Array.from(teamStatsMap.values()).map((t) => {
      const avgGf = t.played > 0 ? (t.goals_for / t.played) : 0;
      const avgGa = t.played > 0 ? (t.goals_against / t.played) : 0;

      const sortedRecent = [...t.recent_matches].sort((a, b) => new Date(a.date || 0) - new Date(b.date || 0));
      const last3 = sortedRecent.slice(-3);
      const formPills = last3.map((rm) => {
        if (rm.score_for > rm.score_against) return { result: 'ف', cls: 'w' };
        if (rm.score_for === rm.score_against) return { result: 'ت', cls: 'd' };
        return { result: 'خ', cls: 'l' };
      });

      const formPts = formPills.reduce((sum, f) => sum + (f.cls === 'w' ? 3 : (f.cls === 'd' ? 2 : 1)), 0);

      return {
        ...t,
        avg_gf: avgGf,
        avg_ga: avgGa,
        avg_gf_str: avgGf.toFixed(1),
        avg_ga_str: avgGa.toFixed(1),
        goal_diff: t.goals_for - t.goals_against,
        form_pills: formPills,
        form_points: formPts
      };
    });

    // 1. Top Attack (Top Attack)
    const topAttack = [...allTeams]
      .filter((t) => t.played > 0)
      .sort((a, b) => (b.avg_gf !== a.avg_gf ? b.avg_gf - a.avg_gf : b.goals_for - a.goals_for))
      .slice(0, 5);

    // 2. Top Defense (Top Defense)
    const topDefense = [...allTeams]
      .filter((t) => t.played > 0)
      .sort((a, b) => (a.avg_ga !== b.avg_ga ? a.avg_ga - b.avg_ga : a.goals_against - b.goals_against))
      .slice(0, 5);

    // 3. Best Form (Best Form)
    const bestForm = [...allTeams]
      .filter((t) => t.played >= 2)
      .sort((a, b) => (b.form_points !== a.form_points ? b.form_points - a.form_points : b.goal_diff - a.goal_diff))
      .slice(0, 5);

    // 4. Undefeated Teams (لسه ما Lش)
    const undefeated = [...allTeams].filter((t) => t.played >= 2 && t.lost === 0);

    return `
      <div class="analytics-container stack" style="gap:20px;">
        <div class="row-between">
          <button class="btn btn-secondary btn-sm" id="anBackStandingsBtn">
            ${icon('arrowRight', 14)}
            <span>← Back إلى Standings والGroups (Back to Standings)</span>
          </button>
          <span class="pill pill-gold">${icon('trophy', 12)} ${esc(tournament.name)}</span>
        </div>

        <div class="analytics-hero-banner stack" style="gap:14px;">
          <div class="row-between">
            <div>
              <div class="text-gold" style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:1px;">
                📊 إحصائيات وتحليلات متقدمة • Advanced Tournament Analytics
              </div>
              <h2 class="heading-font" style="font-size:24px;font-weight:900;margin-top:4px;">
                Analytics والأرقام القياسية: ${esc(tournament.name)}
              </h2>
            </div>
            <span class="pill pill-gold">${esc(tournament.division)} • ${esc(tournament.birth_year)}</span>
          </div>

          <div class="stat-tiles-row">
            <div class="stat-tile-card">
              <div>
                <div class="stat-tile-num">${finCount} <span style="font-size:16px;color:var(--text-dim);font-weight:600;">/ ${totalMatches}</span></div>
                <div class="stat-tile-label">ماتش ليه نتيجة (Matches P)</div>
              </div>
              <div class="progress-bar-container" title="${progressPct}% of fixtures completed">
                <div class="progress-bar-fill" style="width:${progressPct}%;"></div>
              </div>
            </div>

            <div class="stat-tile-card">
              <div>
                <div class="stat-tile-num">${avgGoalsPerMatch}</div>
                <div class="stat-tile-label">Goals في الماتش (Avg Goals/Match)</div>
              </div>
              <div class="text-dim" style="font-size:11px;margin-top:6px;">Total الGoals: <strong>${totalGoals}</strong> هدف</div>
            </div>

            <div class="stat-tile-card">
              <div>
                <div class="stat-tile-num">${drawsCount}</div>
                <div class="stat-tile-label">D في Tournament (D)</div>
              </div>
              <div class="text-dim" style="font-size:11px;margin-top:6px;">${finCount > 0 ? ((drawsCount / finCount) * 100).toFixed(1) : 0}% من Total الماتشات</div>
            </div>

            <div class="stat-tile-card">
              <div>
                <div class="stat-tile-num">${undefeated.length}</div>
                <div class="stat-tile-label">Team بدون L (Undefeated)</div>
              </div>
              <div class="text-dim" style="font-size:11px;margin-top:6px;">من Total ${allTeams.length} Team مشارك</div>
            </div>
          </div>

          <div class="stack" style="gap:8px;">
            ${biggestWinMatch ? `
              <div class="record-highlight-strip">
                <div>
                  <span style="color:#ef4444;font-weight:900;margin-right:8px;">💥 أكبر W (أكبر W):</span>
                  <strong>${esc(biggestWinMatch.home_team)} ${biggestWinMatch.home_score} - ${biggestWinMatch.away_score} ${esc(biggestWinMatch.away_team)}</strong>
                  <span class="text-dim" style="font-size:11.5px;margin-left:8px;">(${esc(biggestWinMatch.stage || 'Fixture')} • ${formatDateTime(biggestWinMatch.match_date).split(',')[0]})</span>
                </div>
                <span class="pill pill-gold" style="font-size:11px;font-weight:800;">GD ${Math.abs(Number(biggestWinMatch.home_score) - Number(biggestWinMatch.away_score))} Goals</span>
              </div>
            ` : ''}

            ${highestScoringMatch ? `
              <div class="record-highlight-strip">
                <div>
                  <span style="color:#f59e0b;font-weight:900;margin-right:8px;">🔥 أعلى ماتش تهديفاً (Highest Scoring):</span>
                  <strong>${esc(highestScoringMatch.home_team)} ${highestScoringMatch.home_score} - ${highestScoringMatch.away_score} ${esc(highestScoringMatch.away_team)}</strong>
                  <span class="text-dim" style="font-size:11.5px;margin-left:8px;">(${esc(highestScoringMatch.stage || 'Fixture')} • ${formatDateTime(highestScoringMatch.match_date).split(',')[0]})</span>
                </div>
                <span class="pill pill-gold" style="font-size:11px;font-weight:800;">${Number(highestScoringMatch.home_score) + Number(highestScoringMatch.away_score)} هدف Total</span>
              </div>
            ` : ''}
          </div>
        </div>

        <div class="grid-2" style="gap:20px;">
          <!-- Card 1: Top Attack (Best Attack) matching Image 5 -->
          <div class="card" style="padding:0;overflow:hidden;">
            <div class="row-between" style="padding:16px 20px;border-bottom:1px solid var(--border);background:rgba(234,179,8,0.04);">
              <div>
                <h3 style="font-size:14px;font-weight:900;text-transform:uppercase;color:var(--gold-bright);display:flex;align-items:center;gap:6px;">
                  ⚽ Top Attack (Top Attack)
                </h3>
                <p class="text-dim" style="font-size:11px;margin-top:2px;">الأكثر في متوسط الGoals في الماتش (Highest Average Goals Scored)</p>
              </div>
              <span class="pill pill-gold">Top 5</span>
            </div>
            <div class="table-wrap">
              <table class="analytics-table">
                <thead>
                  <tr>
                    <th style="width:36px;">#</th>
                    <th>الTeam</th>
                    <th>Group</th>
                    <th style="text-align:center;">P</th>
                    <th style="text-align:center;">متوسط Goalsه</th>
                    <th style="text-align:right;">GF</th>
                  </tr>
                </thead>
                <tbody>
                  ${topAttack.map((tm, idx) => `
                    <tr>
                      <td style="font-weight:900;color:var(--gold-bright);">${idx + 1}</td>
                      <td>${teamNameHtml(tm.team_name, tm.logo_url, false, false, 24)}</td>
                      <td class="text-dim" style="font-size:11.5px;">${esc(tm.group_name)}</td>
                      <td style="text-align:center;font-weight:700;">${tm.played}</td>
                      <td style="text-align:center;font-weight:900;color:#10b981;">${tm.avg_gf_str}</td>
                      <td style="text-align:right;font-weight:900;" class="text-gold">${tm.goals_for}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <!-- Card 2: Top Defense (Best Defense) matching Image 5 -->
          <div class="card" style="padding:0;overflow:hidden;">
            <div class="row-between" style="padding:16px 20px;border-bottom:1px solid var(--border);background:rgba(16,185,129,0.04);">
              <div>
                <h3 style="font-size:14px;font-weight:900;text-transform:uppercase;color:#10b981;display:flex;align-items:center;gap:6px;">
                  🛡️ Top Defense (Top Defense)
                </h3>
                <p class="text-dim" style="font-size:11px;margin-top:2px;">الأقل في متوسط الGoals التي استقبGFا الTeam (Fewest Goals Conceded)</p>
              </div>
              <span class="pill pill-green">Top 5</span>
            </div>
            <div class="table-wrap">
              <table class="analytics-table">
                <thead>
                  <tr>
                    <th style="width:36px;">#</th>
                    <th>الTeam</th>
                    <th>Group</th>
                    <th style="text-align:center;">P</th>
                    <th style="text-align:center;">متوسط GA</th>
                    <th style="text-align:right;">GA</th>
                  </tr>
                </thead>
                <tbody>
                  ${topDefense.map((tm, idx) => `
                    <tr>
                      <td style="font-weight:900;color:#10b981;">${idx + 1}</td>
                      <td>${teamNameHtml(tm.team_name, tm.logo_url, false, false, 24)}</td>
                      <td class="text-dim" style="font-size:11.5px;">${esc(tm.group_name)}</td>
                      <td style="text-align:center;font-weight:700;">${tm.played}</td>
                      <td style="text-align:center;font-weight:900;color:#10b981;">${tm.avg_ga_str}</td>
                      <td style="text-align:right;font-weight:900;color:#ef4444;">${tm.goals_against}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <!-- Card 3: Best Form (Best Form) matching Image 6 -->
          <div class="card" style="padding:0;overflow:hidden;">
            <div class="row-between" style="padding:16px 20px;border-bottom:1px solid var(--border);background:rgba(239,68,68,0.04);">
              <div>
                <h3 style="font-size:14px;font-weight:900;text-transform:uppercase;color:#ef4444;display:flex;align-items:center;gap:6px;">
                  🔥 Best Form (Best Form)
                </h3>
                <p class="text-dim" style="font-size:11px;margin-top:2px;">أفضل الTeams في آخر 3 لقاءات (انتصارات، Pts وGD Goals)</p>
              </div>
              <span class="pill pill-gold">Top Form</span>
            </div>
            <div class="table-wrap">
              <table class="analytics-table">
                <thead>
                  <tr>
                    <th style="width:36px;">#</th>
                    <th>الTeam</th>
                    <th style="text-align:center;">P</th>
                    <th style="text-align:center;">Pts</th>
                    <th style="text-align:center;">آخر 3 نتائج</th>
                    <th style="text-align:right;">GF / GA</th>
                  </tr>
                </thead>
                <tbody>
                  ${bestForm.map((tm, idx) => `
                    <tr>
                      <td style="font-weight:900;color:var(--gold-bright);">${idx + 1}</td>
                      <td>${teamNameHtml(tm.team_name, tm.logo_url, false, false, 24)}</td>
                      <td style="text-align:center;font-weight:700;">${tm.played}</td>
                      <td style="text-align:center;font-weight:900;" class="text-gold">${tm.points}</td>
                      <td style="text-align:center;">
                        <span class="form-pill-group">
                          ${tm.form_pills.map((p) => `<span class="form-pill ${p.cls}">${p.result}</span>`).join('')}
                        </span>
                      </td>
                      <td style="text-align:right;font-weight:700;font-size:12px;">${tm.goals_for} / ${tm.goals_against}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <!-- Card 4: لسه ما Lش (Undefeated Teams) matching Image 6 -->
          <div class="card" style="padding:20px;overflow:hidden;">
            <div class="row-between" style="margin-bottom:12px;">
              <div>
                <h3 style="font-size:14px;font-weight:900;text-transform:uppercase;color:var(--gold-bright);display:flex;align-items:center;gap:6px;">
                  ⭐ لسه ما Lش (Invincibles)
                </h3>
                <p class="text-dim" style="font-size:11px;margin-top:2px;">Teams Pت ماتشين أو أكثر في Tournament وبدون أي L</p>
              </div>
              <span class="pill pill-gold">${undefeated.length} Teams</span>
            </div>

            ${undefeated.length === 0
              ? `<div class="text-muted" style="padding:24px;text-align:center;font-size:12.5px;">لا توجد Teams بدون L حالياً.</div>`
              : `
                <div class="undefeated-grid">
                  ${undefeated.map((tm) => `
                    <div class="undefeated-card">
                      ${avatarHtml(tm.team_name, tm.logo_url, 36)}
                      <div class="undefeated-card-name" title="${esc(tm.team_name)}">${esc(tm.team_name)}</div>
                      <span class="undefeated-card-badge">${tm.played} ماتش • ${tm.won} W</span>
                    </div>
                  `).join('')}
                </div>
              `}
          </div>
        </div>
      </div>
    `;
  }

  function openViewMatchModal(m, tournament = null) {
    const isFin = m.match_status === 'Finished';
    const hScore = Number(m.home_score || 0);
    const aScore = Number(m.away_score || 0);
    const homeWon = isFin && hScore > aScore;
    const awayWon = isFin && aScore > hScore;
    const isDraw = isFin && hScore === aScore;

    const t = tournament || state._currentTournament || {
      name: m.tournament_name || 'Tournaments الجمهورية',
      division: 'Girls',
      birth_year: '2014'
    };
    const tourneyTitle = t.name || m.tournament_name || 'Tournaments الجمهورية';

    const allMatches = state._allTournamentMatches || [];
    const allRounds = state._allTournamentRounds || [];

    const finMatches = allMatches.filter((x) => x.match_status === 'Finished');
    const tourneyTotalGoals = finMatches.reduce((s, x) => s + Number(x.home_score || 0) + Number(x.away_score || 0), 0);
    const tourneyAvgGoals = finMatches.length > 0 ? (tourneyTotalGoals / finMatches.length).toFixed(1) : '40.4';

    const prevEncounters = allMatches.filter((x) =>
      x.id !== m.id &&
      ((x.home_team === m.home_team && x.away_team === m.away_team) ||
       (x.home_team === m.away_team && x.away_team === m.home_team))
    );

    function getTeamStats(name) {
      let p = 0, w = 0, d = 0, l = 0, gf = 0, ga = 0, pts = 0;
      const teamMatches = finMatches.filter((x) => x.home_team === name || x.away_team === name);
      teamMatches.sort((a, b) => new Date(a.match_date || 0) - new Date(b.match_date || 0));

      teamMatches.forEach((tm) => {
        const isHome = tm.home_team === name;
        const myScore = isHome ? Number(tm.home_score || 0) : Number(tm.away_score || 0);
        const oppScore = isHome ? Number(tm.away_score || 0) : Number(tm.home_score || 0);
        p++;
        gf += myScore;
        ga += oppScore;
        if (myScore > oppScore) { w++; pts += 3; }
        else if (myScore === oppScore) { d++; pts += 2; }
        else { l++; pts += 1; }
      });

      const last3 = teamMatches.slice(-3).map((tm) => {
        const isHome = tm.home_team === name;
        const myScore = isHome ? Number(tm.home_score || 0) : Number(tm.away_score || 0);
        const oppScore = isHome ? Number(tm.away_score || 0) : Number(tm.home_score || 0);
        if (myScore > oppScore) return { res: 'ف', cls: 'w' };
        if (myScore === oppScore) return { res: 'ت', cls: 'd' };
        return { res: 'خ', cls: 'l' };
      });

      let rankStr = '-';
      allRounds.forEach((rnd) => {
        (rnd.groups || []).forEach((grp) => {
          const tmInGrp = (grp.teams || []).find((x) => x.team_name === name);
          if (tmInGrp) {
            const sorted = [...grp.teams].sort((a, b) => (Number(b.points || 0) - Number(a.points || 0)));
            const rIdx = sorted.findIndex((x) => x.team_name === name);
            if (rIdx >= 0) rankStr = `${rIdx + 1} من ${grp.teams.length}`;
          }
        });
      });

      return {
        played: p,
        won: w,
        drawn: d,
        lost: l,
        goals_for: gf,
        goals_against: ga,
        points: pts,
        avg_gf: p > 0 ? (gf / p).toFixed(1) : '0.0',
        avg_ga: p > 0 ? (ga / p).toFixed(1) : '0.0',
        form: last3,
        rankStr
      };
    }

    const homeStat = getTeamStats(m.home_team);
    const awayStat = getTeamStats(m.away_team);

    openModal(`تفاصيل Match: ${m.home_team} vs ${m.away_team}`, `
      <div class="match-detail-view stack" style="gap:18px;">
        <div class="row-between" style="border-bottom:1px solid var(--border);padding-bottom:12px;gap:8px;flex-wrap:wrap;">
          <div class="row-gap" style="gap:8px;">
            <span class="pill pill-gold" style="font-weight:800;background:linear-gradient(135deg, rgba(234,179,8,0.25), rgba(202,138,4,0.35));border-color:rgba(234,179,8,0.5);">
              🏆 ${esc(tourneyTitle)}
            </span>
            <span class="pill pill-gold" style="font-weight:700;">
              ${t.division ? `${esc(t.division)} • ` : ''}${t.birth_year ? `مواليد ${esc(t.birth_year)}` : ''}
            </span>
          </div>
          <span class="pill pill-muted" style="font-weight:800;">
            ${esc(m.stage || 'Fixture')} • Week ${Number(m.week_number || 1)}
          </span>
        </div>

        <!-- Handball Court Arena Pitch Scoreboard matching Image 1 -->
        <div class="match-pitch-banner">
          <div class="match-court-status-tag">
            ${isFin ? 'Finished (Finished)' : (m.match_status === 'Live' ? '🔴 Live (LIVE)' : 'قادمة (Scheduled)')}
          </div>

          <!-- Home Team (Left) -->
          <div class="match-scoreboard-team ${homeWon ? 'winner' : ''}">
            ${avatarHtml(m.home_team, m.home_logo, 60)}
            <div class="match-scoreboard-team-name" title="${esc(m.home_team)}">${esc(m.home_team)}</div>
            <span class="match-scoreboard-side-tag">Home</span>
          </div>

          <!-- Score Box (Center) -->
          <div class="match-scoreboard-center">
            ${isFin ? `
              <div class="match-score-pill-dark">${m.home_score} - ${m.away_score}</div>
              <span class="text-gold" style="font-size:12px;font-weight:800;letter-spacing:1px;margin-top:4px;">نتيجة نهائية</span>
            ` : `
              <div class="match-score-pill-dark" style="font-size:28px;">${m.match_status === 'Live' ? 'LIVE' : 'VS'}</div>
              <span class="text-dim" style="font-size:12px;font-weight:700;">${m.match_status === 'Live' ? 'Match Active' : 'لم تبدأ بعد'}</span>
            `}
          </div>

          <!-- Away Team (Right) -->
          <div class="match-scoreboard-team ${awayWon ? 'winner' : ''}">
            ${avatarHtml(m.away_team, m.away_logo, 60)}
            <div class="match-scoreboard-team-name" title="${esc(m.away_team)}">${esc(m.away_team)}</div>
            <span class="match-scoreboard-side-tag">Away</span>
          </div>
        </div>

        <!-- 3-Card Info Grid matching Image 1 -->
        <div class="grid-3" style="gap:12px;">
          <div class="match-info-card stack" style="gap:4px;">
            <div class="match-info-label">📅 Date (Date)</div>
            <div class="match-info-value">${formatDateTime(m.match_date).split(',')[0]}</div>
          </div>
          <div class="match-info-card stack" style="gap:4px;">
            <div class="match-info-label">⏱️ اتPت Time (Kickoff)</div>
            <div class="match-info-value">${formatTime(m.match_date)}</div>
          </div>
          <div class="match-info-card stack" style="gap:4px;">
            <div class="match-info-label">📍 المP (Venue)</div>
            <div class="match-info-value" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              📍 ${esc(m.location || 'Home Ground')}
            </div>
          </div>
        </div>

        <!-- Pre-Match Team Comparison (الTeamين قبل الماتش ده) matching Image 2 -->
        <div class="h2h-compare-box stack" style="gap:14px;">
          <div class="row-between" style="border-bottom:1px solid var(--border);padding-bottom:10px;">
            <h4 style="font-size:13.5px;font-weight:900;text-transform:uppercase;color:var(--gold-bright);display:flex;align-items:center;gap:6px;">
              📊 الTeamين قبل الماتش ده (Head-to-Head Comparison)
            </h4>
            <div class="row-gap" style="gap:16px;font-size:12px;font-weight:800;">
              <span style="color:#ffffff;">${esc(m.home_team)}</span>
              <span class="text-dim">vs</span>
              <span style="color:#ffffff;">${esc(m.away_team)}</span>
            </div>
          </div>

          <table class="h2h-compare-table">
            <tbody>
              <tr>
                <td class="h2h-val-col h2h-val-left text-gold">${homeStat.rankStr}</td>
                <td class="h2h-label-col">Standings في Group (Rank)</td>
                <td class="h2h-val-col h2h-val-right text-gold">${awayStat.rankStr}</td>
              </tr>
              <tr>
                <td class="h2h-val-col h2h-val-left" style="color:#10b981;">${homeStat.points}</td>
                <td class="h2h-label-col">الPts (Pts)</td>
                <td class="h2h-val-col h2h-val-right" style="color:#10b981;">${awayStat.points}</td>
              </tr>
              <tr>
                <td class="h2h-val-col h2h-val-left">${homeStat.played}</td>
                <td class="h2h-label-col">P (Matches P)</td>
                <td class="h2h-val-col h2h-val-right">${awayStat.played}</td>
              </tr>
              <tr>
                <td class="h2h-val-col h2h-val-left">
                  <span class="form-pill-group">
                    <span class="form-pill w" title="W">${homeStat.won}</span>
                    <span class="form-pill d" title="D">${homeStat.drawn}</span>
                    <span class="form-pill l" title="L">${homeStat.lost}</span>
                  </span>
                </td>
                <td class="h2h-label-col">Won • D • L (W • D • L)</td>
                <td class="h2h-val-col h2h-val-right">
                  <span class="form-pill-group" style="justify-content:flex-end;">
                    <span class="form-pill w" title="W">${awayStat.won}</span>
                    <span class="form-pill d" title="D">${awayStat.drawn}</span>
                    <span class="form-pill l" title="L">${awayStat.lost}</span>
                  </span>
                </td>
              </tr>
              <tr>
                <td class="h2h-val-col h2h-val-left text-green">${homeStat.avg_gf}</td>
                <td class="h2h-label-col">متوسط Goalsه (Avg GF)</td>
                <td class="h2h-val-col h2h-val-right text-green">${awayStat.avg_gf}</td>
              </tr>
              <tr>
                <td class="h2h-val-col h2h-val-left text-red">${homeStat.avg_ga}</td>
                <td class="h2h-label-col">متوسط GA (Avg GA)</td>
                <td class="h2h-val-col h2h-val-right text-red">${awayStat.avg_ga}</td>
              </tr>
              <tr>
                <td class="h2h-val-col h2h-val-left">
                  <span class="form-pill-group">
                    ${homeStat.form.length ? homeStat.form.map(f => `<span class="form-pill ${f.cls}">${f.res}</span>`).join('') : '<span class="text-dim">-</span>'}
                  </span>
                </td>
                <td class="h2h-label-col">آخر 3 نتائج (Last 3 Form)</td>
                <td class="h2h-val-col h2h-val-right">
                  <span class="form-pill-group" style="justify-content:flex-end;">
                    ${awayStat.form.length ? awayStat.form.map(f => `<span class="form-pill ${f.cls}">${f.res}</span>`).join('') : '<span class="text-dim">-</span>'}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
          <p class="text-dim" style="font-size:11px;margin:4px 0 0;text-align:center;">
            متوسطات الGoals والفورمة محسوبة من نتائج ولقاءات Tournament الرسمية.
          </p>
        </div>

        <!-- Previous Encounters (المواجهات بينهم) matching Image 2 & 3 -->
        ${prevEncounters.length > 0 ? `
          <div class="stack" style="gap:10px;">
            <div class="row-between">
              <h4 style="font-size:13.5px;font-weight:900;text-transform:uppercase;color:var(--gold-bright);display:flex;align-items:center;gap:6px;">
                🤝 المواجهات بينهم (Previous Encounters)
              </h4>
              <span class="pill pill-gold">${prevEncounters.length} لقاء سابق</span>
            </div>
            ${prevEncounters.map((pm) => `
              <div class="prev-encounter-card row-between">
                <div class="row-gap" style="gap:12px;align-items:center;">
                  <span class="pill pill-gold" style="font-size:10px;">${esc(pm.stage || 'Leg 1')}</span>
                  <div class="row-gap" style="gap:8px;font-weight:800;font-size:13px;">
                    ${avatarHtml(pm.home_team, pm.home_logo, 22)}
                    <span>${esc(pm.home_team)}</span>
                    <span class="pill pill-gold" style="font-weight:900;font-size:12px;">${pm.match_status === 'Scheduled' ? 'vs' : `${pm.home_score} - ${pm.away_score}`}</span>
                    ${avatarHtml(pm.away_team, pm.away_logo, 22)}
                    <span>${esc(pm.away_team)}</span>
                  </div>
                </div>
                <div class="row-gap" style="gap:12px;align-items:center;">
                  <span class="text-dim" style="font-size:11.5px;">${formatDateTime(pm.match_date).split(',')[0]}</span>
                  <button class="btn btn-secondary btn-sm" data-open-prev-match="${pm.id}" style="padding:4px 10px;font-size:11px;">
                    <span>افتح الماتش ></span>
                  </button>
                </div>
              </div>
            `).join('')}
          </div>
        ` : ''}

        <!-- Match Quick Facts (عن الماتش) matching Image 3 -->
        <div class="card" style="padding:14px 18px;background:rgba(255,255,255,0.02);border:1px solid var(--border);">
          <div style="font-size:13px;font-weight:800;color:var(--gold-bright);margin-bottom:8px;">
            📌 عن الماتش (Match Insights)
          </div>
          <div class="stack" style="gap:6px;font-size:12.5px;line-height:1.6;">
            ${isFin ? `
              <div>• <strong>GD الGoals:</strong> ${Math.abs(hScore - aScore)} Goals لصالح ${homeWon ? esc(m.home_team) : (awayWon ? esc(m.away_team) : 'الD')}.</div>
              <div>• <strong>مجموع Goals Match:</strong> ${hScore + aScore} هدف (متوسط Goals Tournament: <strong>${tourneyAvgGoals}</strong> هدف في الماتش).</div>
              <div>• <strong>توزيع Pts كرة اليد:</strong> الفائز يحصل على <strong>+3 Pts</strong>، والخاسر يحصل على <strong>+1 نقطة</strong>، والD <strong>+2 نقطة</strong>.</div>
            ` : `
              <div>• <strong>حالة Match:</strong> لم تبدأ بعد، Scheduled في <strong>${formatDateTime(m.match_date)}</strong> على <strong>${esc(m.location || 'المP المحدد')}</strong>.</div>
              <div>• متوسط التهديف المتوقع بناءً على معدل Tournament: <strong>${tourneyAvgGoals}</strong> هدف.</div>
            `}
          </div>
        </div>

        <!-- Actions Footer -->
        <div class="row-between" style="padding-top:14px;border-top:1px solid var(--border);margin-top:4px;">
          <div class="row-gap" style="gap:8px;">
            <button class="btn btn-secondary btn-sm" id="viewModalShareBtn" title="نسخ كارت Match">
              ${icon('copy', 14)}
              <span>شارك الماتش</span>
            </button>
            <button class="btn btn-secondary btn-sm" onclick="window.print()">
              ${icon('printer', 14)}
              <span>طباعة الكارت</span>
            </button>
          </div>

          <div class="row-gap" style="gap:8px;">
            ${isViewer() ? '' : `
              <button class="btn btn-outline-gold btn-sm" id="viewModalScoreBtn">
                ${icon('edit', 14)}
                <span>${isFin ? 'Edit Score' : 'تسجيل Score'}</span>
              </button>
              <button class="btn btn-secondary btn-sm" id="viewModalEditBtn">
                ${icon('settings', 14)}
                <span>Edit الماتش</span>
              </button>
            `}
            <button class="btn btn-secondary btn-sm" onclick="closeModal()">Close</button>
          </div>
        </div>
      </div>
    `, { wide: true });

    const scBtn = document.getElementById('viewModalScoreBtn');
    if (scBtn) {
      scBtn.onclick = () => {
        closeModal();
        openScoreModal(m);
      };
    }
    const edBtn = document.getElementById('viewModalEditBtn');
    if (edBtn) {
      edBtn.onclick = () => {
        closeModal();
        openEditMatchModal(m);
      };
    }

    const shareBtn = document.getElementById('viewModalShareBtn');
    if (shareBtn) {
      shareBtn.onclick = () => {
        const text = `🏆 ${tourneyTitle}\n⚽ ${m.home_team} ${isFin ? `${m.home_score} - ${m.away_score}` : 'vs'} ${m.away_team}\n📅 ${formatDateTime(m.match_date)} • 📍 ${m.location || 'Home Ground'}\nStatus: ${m.match_status}\n- تطبيق تشالنجرز`;
        if (navigator.clipboard) {
          navigator.clipboard.writeText(text);
          toast('تم نسخ تفاصيل Match إلى الحافظة بنجاح!');
        } else {
          toast(text);
        }
      };
    }

    document.querySelectorAll('[data-open-prev-match]').forEach((b) => {
      const pm = allMatches.find((x) => x.id === Number(b.dataset.openPrevMatch));
      if (pm) b.onclick = () => {
        closeModal();
        openViewMatchModal(pm, tournament);
      };
    });
  }

  function openEditMatchModal(m) {
    const knownLocations = [...new Set(
      (state._availableClubs || [])
        .map((c) => c.location)
        .concat([m.location, 'Cairo Stadium Hall 1', '6th October Hall', 'Al Zohour Hall', 'Sporting Club Arena', 'Gezira Club Arena', 'Maadi Olympic Center', 'Home Ground'])
        .filter(Boolean)
    )];

    openModal('Edit Match Fixture', `
      <form id="editMatchForm" class="stack">
        <div class="grid-2">
          <div class="field">
            <label class="label">Week Number</label>
            <select class="select" id="emWeek" required>${weekOptionsHtml(m.week_number || 1)}</select>
          </div>
          <div class="field">
            <label class="label">Stage</label>
            <input class="input" id="emStage" required value="${esc(m.stage)}">
          </div>
        </div>
        <div class="grid-2">
          <div class="field"><label class="label">Home Team</label><input class="input" id="emHome" required value="${esc(m.home_team)}"></div>
          <div class="field"><label class="label">Away Team</label><input class="input" id="emAway" required value="${esc(m.away_team)}"></div>
        </div>
        <div class="field">
          <div class="row-between" style="margin-bottom:4px;">
            <label class="label">المP / Arena / Match Venue</label>
            <span class="text-dim" style="font-size:11px;">Select known arena or type custom</span>
          </div>
          <div class="stack" style="gap:6px;">
            <select class="select" id="emLocSelect">
              <option value="">-- Choose From Known Arenas / Club Grounds --</option>
              ${knownLocations.map((loc) => `<option value="${esc(loc)}" ${loc === m.location ? 'selected' : ''}>📍 ${esc(loc)}</option>`).join('')}
            </select>
            <input class="input" id="emLoc" required value="${esc(m.location || 'Home Ground')}" placeholder="Type or select stadium / arena location">
          </div>
        </div>
        <div class="field"><label class="label">Date & Time</label><input class="input" type="datetime-local" id="emDate" required value="${esc(String(m.match_date).replace(' ', 'T').slice(0, 16))}"></div>
        <div class="row-gap" style="justify-content:flex-end;">
          <button type="button" class="btn btn-secondary" onclick="document.getElementById('closeModalBtn').click()">Cancel</button>
          <button type="submit" class="btn btn-gold">Update Fixture</button>
        </div>
      </form>
    `);

    const locSelect = document.getElementById('emLocSelect');
    const locInput = document.getElementById('emLoc');
    if (locSelect && locInput) {
      locSelect.onchange = () => {
        if (locSelect.value) locInput.value = locSelect.value;
      };
    }

    document.getElementById('editMatchForm').onsubmit = async (e) => {
      e.preventDefault();
      const updatedLoc = document.getElementById('emLoc').value.trim();
      await client.request('edit_match', {
        method: 'POST',
        body: {
          match_id: m.id,
          week_number: Number(document.getElementById('emWeek').value || 1),
          stage: document.getElementById('emStage').value.trim(),
          home_team: document.getElementById('emHome').value.trim(),
          away_team: document.getElementById('emAway').value.trim(),
          location: updatedLoc,
          match_date: document.getElementById('emDate').value
        }
      });
      m.location = updatedLoc;
      closeModal();
      toast('Match fixture & location updated!');
      renderTournamentDetails();
    };
  }

  function openScoreModal(m) {
    openModal(`${m.home_team} vs ${m.away_team}`, `
      <form id="scoreForm" class="stack">
        ${m.stage ? `<div class="text-gold" style="font-size:12px;font-weight:700;">${esc(m.stage)}</div>` : ''}
        <div class="grid-2">
          <div class="field"><label class="label">${esc(m.home_team)} Score</label><input class="input" type="number" id="scHome" value="${m.home_score}" required></div>
          <div class="field"><label class="label">${esc(m.away_team)} Score</label><input class="input" type="number" id="scAway" value="${m.away_score}" required></div>
        </div>
        <div class="field">
          <label class="label">Status</label>
          <select class="select" id="scStatus">
            ${['Scheduled', 'Live', 'Finished'].map((s) => `<option value="${s}" ${m.match_status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <div class="row-gap" style="justify-content:flex-end;">
          <button type="button" class="btn btn-secondary" onclick="document.getElementById('closeModalBtn').click()">Cancel</button>
          <button type="submit" class="btn btn-gold">Update Score & Standings</button>
        </div>
      </form>
    `);

    // Automatically set status to Finished when user enters or edits a score
    const scHomeIn = document.getElementById('scHome');
    const scAwayIn = document.getElementById('scAway');
    const scStatusSel = document.getElementById('scStatus');
    const onScoreChange = () => {
      if (scHomeIn.value !== '' && scAwayIn.value !== '') {
        scStatusSel.value = 'Finished';
      }
    };
    scHomeIn.oninput = onScoreChange;
    scAwayIn.oninput = onScoreChange;

    document.getElementById('scoreForm').onsubmit = async (e) => {
      e.preventDefault();
      // Ensure status is Finished if scores entered
      let finalStatus = scStatusSel.value;
      if (scHomeIn.value !== '' && scAwayIn.value !== '' && finalStatus === 'Scheduled') {
        finalStatus = 'Finished';
      }
      const res = await client.request('update_score', {
        method: 'POST',
        body: {
          match_id: m.id,
          home_score: Number(document.getElementById('scHome').value || 0),
          away_score: Number(document.getElementById('scAway').value || 0),
          match_status: finalStatus
        }
      });
      closeModal();
      const extra = res.auto_updated_slots > 0 ? ` (${res.auto_updated_slots} qualified slots auto-updated!)` : '';
      toast(`Score & standings updated!${extra}`);
      renderTournamentDetails();
    };
  }

  async function renderFixtures() {
    renderShell(`<div class="card text-dim">Loading fixtures...</div>`);
    try {
      const data = await client.request('fixtures_today', { params: { date: state.fixturesDate } });
      const fixtures = data.fixtures || [];

      document.getElementById('viewContent').innerHTML = `
        <div class="row-between">
          <div>
            <h1 class="heading-font" style="font-size:24px;font-weight:900;">Matches اليوم</h1>
            <p class="text-dim" style="font-size:12.5px;margin-top:4px;">Today's match schedule, live score updates, and matchday results.</p>
          </div>
          <div class="row-gap" style="background:var(--surface);border:1px solid var(--border);padding:6px 14px;border-radius:var(--radius-md);">
            ${icon('calendar', 16, 'text-gold')}
            <input class="input" type="date" id="fixDateInput" value="${esc(state.fixturesDate)}" style="max-width:160px;background:none;border:none;padding:4px 6px;">
          </div>
        </div>

        <div class="card" style="padding:0;overflow:hidden;">
          <div class="row-between" style="padding:20px 24px;border-bottom:1px solid var(--border);">
            <div class="row-gap" style="gap:10px;">
              ${icon('fixtures', 18, 'text-gold')}
              <h3 style="font-size:13.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.5px;">Match Schedule: ${esc(state.fixturesDate)}</h3>
            </div>
            <div class="row-gap" style="gap:8px;">
              <span class="pill pill-gold">${fixtures.length} Fixtures</span>
              <button class="btn btn-gold btn-sm" onclick="window.print()" title="Export Daily Schedule as Dark Theme PDF">
                ${icon('printer', 14)}
                <span>Export PDF</span>
              </button>
              <button class="btn btn-secondary btn-sm" id="exportDailyFixturesBtn" title="Export today's schedule to CSV">
                ${icon('download', 14)}
                <span>CSV</span>
              </button>
            </div>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>Time</th><th>Tournament</th><th>Home Team</th><th style="text-align:center;">Score</th><th>Away Team</th><th>Status</th><th style="text-align:right;">Actions</th></tr>
              </thead>
              <tbody>
                ${fixtures.length === 0
                  ? `<tr><td colspan="7" class="text-muted" style="text-align:center;padding:36px;">No match fixtures scheduled for ${esc(state.fixturesDate)}.</td></tr>`
                  : fixtures.map((m) => {
                    const isFin = m.match_status === 'Finished';
                    const hScore = Number(m.home_score || 0);
                    const aScore = Number(m.away_score || 0);
                    const homeWon = isFin && hScore > aScore;
                    const awayWon = isFin && aScore > hScore;
                    const homeL = isFin && hScore < aScore;
                    const awayL = isFin && aScore < hScore;
                    const rowClass = homeWon ? 'match-card-winner-home' : (awayWon ? 'match-card-winner-away' : '');

                    return `
                    <tr class="${rowClass}" data-fixture-row-id="${m.id}" style="cursor:pointer;" title="Click to view full match details">
                      <td class="text-dim" style="font-weight:600;">${formatTime(m.match_date)}</td>
                      <td class="text-gold" style="font-weight:700;">${esc(m.tournament_name)}</td>
                      <td>${teamNameHtml(m.home_team, m.home_logo, homeWon, homeL, 28)}</td>
                      <td style="text-align:center;font-weight:900;font-size:16px;" class="text-gold">
                        <div>${m.match_status === 'Scheduled' ? 'vs' : `${m.home_score} - ${m.away_score}`}</div>
                        ${formatLastH2HBadge(m)}
                      </td>
                      <td>${teamNameHtml(m.away_team, m.away_logo, awayWon, awayL, 28)}</td>
                      <td>${statusPill(m.match_status, m.match_date)}</td>
                      <td style="text-align:right;white-space:nowrap;">
                        <button class="btn btn-secondary btn-sm" data-view-fixture="${m.id}" title="View Details">
                          ${icon('eye', 12)}
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  `;
                  }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      document.getElementById('fixDateInput').onchange = (e) => {
        state.fixturesDate = e.target.value;
        renderFixtures();
      };

      document.querySelectorAll('[data-view-fixture]').forEach((b) => {
        const m = fixtures.find((x) => x.id === Number(b.dataset.viewFixture));
        if (m) b.onclick = (e) => {
          e.stopPropagation();
          openViewMatchModal(m);
        };
      });
      document.querySelectorAll('tr[data-fixture-row-id]').forEach((tr) => {
        const m = fixtures.find((x) => x.id === Number(tr.dataset.fixtureRowId));
        if (m) tr.onclick = (e) => {
          if (e.target.closest('button') || e.target.closest('a')) return;
          openViewMatchModal(m);
        };
      });

      const expDailyBtn = document.getElementById('exportDailyFixturesBtn');
      if (expDailyBtn) {
        expDailyBtn.onclick = () => {
          exportMatchesToCsv(fixtures, `Fixtures_${state.fixturesDate}.csv`);
        };
      }
    } catch (err) {
      showViewError(err.message);
    }
  }

  async function renderProfile() {
    renderShell(`<div class="card text-dim">Loading profile...</div>`);
    try {
      const clubsRes = await client.request('clubs');
      const clubs = clubsRes.clubs || [];
      const isVip = client.subscriptionTier === 'vip' || client.role === 'admin';

      document.getElementById('viewContent').innerHTML = `
        <div class="row-between">
          <div>
            <span class="pill pill-gold">${icon('user', 13)} Account Settings</span>
            <h1 class="heading-font" style="font-size:24px;font-weight:900;margin-top:8px;">My Profile & Preferences</h1>
            <p class="text-dim" style="font-size:12.5px;margin-top:4px;">Manage your personal profile, age generation, favorite club, and password.</p>
          </div>
        </div>

        <div class="card" style="margin-top:16px;border:1.5px solid ${isVip ? 'var(--gold)' : 'var(--border)'};background:${isVip ? 'rgba(253,112,33,0.06)' : 'var(--surface-card)'};padding:20px;">
          <div class="row-between" style="flex-wrap:wrap;gap:14px;">
            <div class="row-gap" style="gap:14px;">
              <div style="font-size:34px;">${isVip ? '👑' : '🛡️'}</div>
              <div>
                <div class="heading-font ${isVip ? 'gold-gradient-text' : ''}" style="font-size:18px;font-weight:900;">
                  ${isVip ? 'VIP Full Access Membership (Active)' : 'Free Viewer Account'}
                </div>
                <p class="text-dim" style="font-size:12px;margin-top:2px;">
                  ${isVip ? 'You have full unrestricted access to all 5 generations and all tournaments.' : 'Free accounts are limited to one chosen generation and up to 2 tournaments.'}
                </p>
              </div>
            </div>
            ${isVip ? '<span class="pill pill-gold" style="font-weight:900;">👑 VIP Active</span>' : `
              <button class="btn btn-gold btn-sm" id="profUpgradeVipBtn">
                ${icon('zap', 14)}
                <span>Upgrade to VIP (Instapay: 01118757333)</span>
              </button>
            `}
          </div>
        </div>

        <div class="card" style="margin-top:20px;padding:24px;">
          <form id="profileForm" class="stack" style="gap:18px;">
            <div class="grid-2" style="gap:16px;">
              <div class="field">
                <label class="label">Username</label>
                <input class="input" value="${esc(client.username)}" disabled style="opacity:0.65;cursor:not-allowed;">
              </div>
              <div class="field">
                <label class="label">Full Name</label>
                <input class="input" id="profFullName" value="${esc(client.fullName || client.username)}" required>
              </div>
            </div>

            <div class="grid-2" style="gap:16px;">
              <div class="field">
                <label class="label">Mobile Number</label>
                <input class="input" id="profPhone" value="${esc(client.phone || '')}" placeholder="01118757333">
              </div>
              <div class="field">
                <label class="label">User Role Type</label>
                <select class="select" id="profUserType">
                  <option value="fan" ${client.userType === 'fan' ? 'selected' : ''}>Fan (مشجع)</option>
                  <option value="player" ${client.userType === 'player' ? 'selected' : ''}>Player (لاعب)</option>
                  <option value="coach" ${client.userType === 'coach' ? 'selected' : ''}>Coach (مدرب)</option>
                  <option value="referee" ${client.userType === 'referee' ? 'selected' : ''}>Referee (حكم)</option>
                  <option value="parent" ${client.userType === 'parent' ? 'selected' : ''}>Parent (ولي أمر)</option>
                </select>
              </div>
            </div>

            <div class="grid-2" style="gap:16px;">
              <div class="field">
                <label class="label">Preferred Generation (Age Category)</label>
                <select class="select" id="profGen">
                  ${['1st Team', '2008', '2010', '2012', '2014'].map(g => `<option value="${g}" ${client.preferredGeneration === g ? 'selected' : ''}>Cat. ${g}</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label class="label">Preferred Division</label>
                <select class="select" id="profGender">
                  <option value="Boys" ${client.preferredGender === 'Boys' ? 'selected' : ''}>Boys (بنين)</option>
                  <option value="Girls" ${client.preferredGender === 'Girls' ? 'selected' : ''}>Girls (بنات)</option>
                </select>
              </div>
            </div>

            <div class="field">
              <label class="label">Favorite Club to Follow</label>
              <select class="select" id="profClub">
                <option value="">-- No Club Selected --</option>
                ${clubs.map(c => `<option value="${c.id}" data-cname="${esc(c.club_name)}" ${client.followedClubId === c.id ? 'selected' : ''}>${esc(c.club_name)}</option>`).join('')}
              </select>
            </div>

            <div style="border-top:1px solid var(--border);padding-top:16px;margin-top:8px;">
              <h3 style="font-size:14px;font-weight:800;margin-bottom:12px;">Change Account Password</h3>
              <div class="grid-2" style="gap:16px;">
                <div class="field">
                  <label class="label">New Password (leave empty to keep current)</label>
                  <input class="input" type="password" id="profPassword" placeholder="Enter new password">
                </div>
                <div class="field">
                  <label class="label">Confirm New Password</label>
                  <input class="input" type="password" id="profConfirmPassword" placeholder="Re-enter new password">
                </div>
              </div>
            </div>

            <div class="row-gap" style="justify-content:flex-end;margin-top:10px;">
              <button type="submit" class="btn btn-gold" style="padding:10px 24px;font-size:13px;">
                ${icon('check', 16)}
                <span>Save Profile Changes</span>
              </button>
            </div>
          </form>
        </div>
      `;

      const upBtn = document.getElementById('profUpgradeVipBtn');
      if (upBtn) upBtn.onclick = () => openVipModal();

      document.getElementById('profileForm').onsubmit = async (e) => {
        e.preventDefault();
        const p1 = document.getElementById('profPassword').value;
        const p2 = document.getElementById('profConfirmPassword').value;
        if (p1 && p1 !== p2) {
          toast('New passwords do not match!', 'error');
          return;
        }
        const selClub = document.getElementById('profClub');
        const clubId = selClub.value ? Number(selClub.value) : null;
        const clubName = selClub.selectedOptions[0]?.dataset?.cname || null;
        const fullName = document.getElementById('profFullName').value.trim();
        const phone = document.getElementById('profPhone').value.trim();
        const userType = document.getElementById('profUserType').value;
        const gen = document.getElementById('profGen').value;
        const gender = document.getElementById('profGender').value;

        try {
          await client.request('update_profile', {
            method: 'POST',
            body: {
              username: client.username,
              full_name: fullName,
              phone: phone,
              user_type: userType,
              preferred_generation: gen,
              preferred_gender: gender,
              followed_club_id: clubId,
              followed_club_name: clubName,
              password: p1
            }
          });
          client.fullName = fullName;
          client.phone = phone;
          client.userType = userType;
          client.preferredGeneration = gen;
          client.preferredGender = gender;
          client.followedClubId = clubId;
          client.followedClubName = clubName;
          client.saveSettings();
          toast('Profile and credentials updated successfully!');
          render();
        } catch (err) {
          toast(err.message, 'error');
        }
      };
    } catch (err) {
      showViewError(err.message);
    }
  }

  async function renderUsers() {
    if (client.role !== 'admin') {
      navigate('profile');
      return;
    }

    renderShell(`<div class="card text-dim">Loading user accounts...</div>`);
    try {
      const data = await client.request('users');
      const users = data.users || [];

      document.getElementById('viewContent').innerHTML = `
        <div class="row-between">
          <div>
            <span class="pill pill-gold">${icon('users', 13)} Access Control</span>
            <h1 class="heading-font" style="font-size:24px;font-weight:900;margin-top:8px;">User Accounts & Permissions</h1>
            <p class="text-dim" style="font-size:12.5px;margin-top:4px;">Manage user tiers (Free vs VIP), grant generations, clubs & tournaments, or remove users.</p>
          </div>
          <button class="btn btn-gold" id="addUserBtn">
            ${icon('plus', 16)}
            <span>+ Add New User</span>
          </button>
        </div>

        <div class="card" style="padding:0;overflow:hidden;margin-top:16px;">
          <div class="row-between" style="padding:20px 24px;border-bottom:1px solid var(--border);">
            <div class="row-gap" style="gap:10px;">
              ${icon('users', 18, 'text-gold')}
              <h3 style="font-size:13.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.5px;">Registered System Accounts</h3>
            </div>
            <span class="pill pill-muted">Total Accounts: ${users.length}</span>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Full Name / Phone</th>
                  <th>Role & Type</th>
                  <th>Membership Tier</th>
                  <th>Granted Access</th>
                  <th>Registered</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${users.length === 0
                  ? `<tr><td colspan="7" class="text-muted" style="text-align:center;padding:36px;">No users found.</td></tr>`
                  : users.map((u) => {
                    const isAdmin = u.role === 'admin';
                    const isVip = u.subscription_tier === 'vip' || isAdmin;
                    const isSelf = u.username === client.username;
                    const gens = Array.isArray(u.allowed_generations) && u.allowed_generations.length > 0
                      ? u.allowed_generations.join(', ')
                      : (u.preferred_generation || 'Default');
                    const clubsCount = Array.isArray(u.allowed_clubs) ? u.allowed_clubs.length : 0;
                    const tourneysCount = Array.isArray(u.allowed_tournaments) ? u.allowed_tournaments.length : 0;

                    return `
                      <tr>
                        <td>
                          <div class="row-gap" style="gap:10px;">
                            <div style="width:34px;height:34px;border-radius:10px;background:${isAdmin ? 'linear-gradient(135deg,var(--gold-bright),var(--gold-dark))' : 'linear-gradient(135deg,#64748b,#475569)'};color:#0b0d14;font-weight:900;font-size:14px;display:flex;align-items:center;justify-content:center;">
                              ${esc((u.username[0] || 'U').toUpperCase())}
                            </div>
                            <div>
                              <strong style="font-size:13.5px;display:block;">${esc(u.username)}</strong>
                              ${isSelf ? '<span class="pill pill-gold" style="font-size:9px;padding:2px 6px;">You</span>' : ''}
                            </div>
                          </div>
                        </td>
                        <td>
                          <strong style="display:block;">${esc(u.full_name || '—')}</strong>
                          <span class="text-dim" style="font-size:11.5px;">${esc(u.phone || 'No Phone')}</span>
                        </td>
                        <td>
                          <div class="stack" style="gap:4px;">
                            <span class="pill ${isAdmin ? 'pill-gold' : 'pill-muted'}" style="font-weight:800;font-size:11px;">
                              ${isAdmin ? '👑 Administrator' : '👁️ Viewer'}
                            </span>
                            <span class="text-dim" style="font-size:10.5px;text-transform:capitalize;">${esc(u.user_type || 'fan')}</span>
                          </div>
                        </td>
                        <td>
                          <span class="pill ${isVip ? 'pill-gold' : 'pill-muted'}" style="font-weight:900;font-size:11.5px;">
                            ${isVip ? '👑 VIP (All Access)' : '🛡️ Free Account'}
                          </span>
                        </td>
                        <td>
                          <div class="stack" style="gap:3px;font-size:11px;">
                            <span class="pill pill-gold" style="font-size:9.5px;padding:2px 6px;">Gens: ${esc(gens)}</span>
                            ${clubsCount > 0 ? `<span class="pill pill-muted" style="font-size:9.5px;padding:2px 6px;">${clubsCount} Clubs</span>` : ''}
                            ${tourneysCount > 0 ? `<span class="pill pill-muted" style="font-size:9.5px;padding:2px 6px;">${tourneysCount} Tournaments</span>` : ''}
                          </div>
                        </td>
                        <td class="text-dim" style="font-size:11.5px;">${esc(u.created_at || 'Recently')}</td>
                        <td style="text-align:right;">
                          <div class="row-gap" style="justify-content:flex-end;gap:6px;">
                            <button class="btn btn-secondary btn-sm" data-edit-user='${JSON.stringify(u)}' title="Edit User, Tier & Grants">
                              ${icon('edit', 12)}
                              <span>Edit & Grants</span>
                            </button>
                            <button class="btn btn-danger btn-sm" data-del-user="${u.id}" title="Delete User Account">
                              ${icon('trash', 12)}
                            </button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      const addBtn = document.getElementById('addUserBtn');
      if (addBtn) addBtn.onclick = () => openAddUserModal();

      document.querySelectorAll('[data-edit-user]').forEach((btn) => {
        btn.onclick = () => {
          const u = JSON.parse(btn.dataset.editUser);
          openEditUserModal(u);
        };
      });

      document.querySelectorAll('[data-del-user]').forEach((btn) => {
        btn.onclick = async () => {
          const uid = Number(btn.dataset.delUser);
          if (!confirm('Are you sure you want to permanently delete this user account?')) return;
          try {
            await client.request('delete_user', {
              method: 'POST',
              params: { id: uid, user_id: uid },
              body: { id: uid, user_id: uid }
            });
            toast('User deleted successfully.');
            renderUsers();
          } catch (err) {
            toast(err.message, 'error');
          }
        };
      });
    } catch (err) {
      showViewError(err.message);
    }
  }

  function openAddUserModal() {
    openModal('Create New User Account', `
      <form id="addUserForm" class="stack">
        <div class="field">
          <label class="label">Username</label>
          <input class="input" id="nuUsername" required placeholder="e.g. coach_john">
        </div>
        <div class="field">
          <label class="label">Full Name</label>
          <input class="input" id="nuFullName" placeholder="e.g. Coach John Doe">
        </div>
        <div class="grid-2" style="gap:12px;">
          <div class="field">
            <label class="label">Phone Number</label>
            <input class="input" id="nuPhone" placeholder="01012345678">
          </div>
          <div class="field">
            <label class="label">Role Type</label>
            <select class="select" id="nuUserType">
              <option value="fan">Fan (مشجع)</option>
              <option value="player">Player (لاعب)</option>
              <option value="coach">Coach (مدرب)</option>
              <option value="referee">Referee (حكم)</option>
              <option value="parent">Parent (ولي أمر)</option>
            </select>
          </div>
        </div>
        <div class="field">
          <label class="label">Password</label>
          <input class="input" type="password" id="nuPassword" required placeholder="••••••••">
        </div>
        <div class="grid-2" style="gap:12px;">
          <div class="field">
            <label class="label">System Role</label>
            <select class="select" id="nuRole">
              <option value="viewer">Viewer (Read-Only)</option>
              <option value="admin">Administrator (كامل الصلاحيات)</option>
            </select>
          </div>
          <div class="field">
            <label class="label">Subscription Tier</label>
            <select class="select" id="nuTier">
              <option value="free">Free Account (1 Gen, 2 Tourneys)</option>
              <option value="vip">VIP Full Access (All Access)</option>
            </select>
          </div>
        </div>
        <div class="row-gap" style="justify-content:flex-end;">
          <button type="button" class="btn btn-secondary" onclick="document.getElementById('closeModalBtn').click()">Cancel</button>
          <button type="submit" class="btn btn-gold">Create Account</button>
        </div>
      </form>
    `);

    document.getElementById('addUserForm').onsubmit = async (e) => {
      e.preventDefault();
      try {
        await client.request('add_user', {
          method: 'POST',
          body: {
            username: document.getElementById('nuUsername').value.trim(),
            full_name: document.getElementById('nuFullName').value.trim(),
            phone: document.getElementById('nuPhone').value.trim(),
            user_type: document.getElementById('nuUserType').value,
            password: document.getElementById('nuPassword').value,
            role: document.getElementById('nuRole').value,
            subscription_tier: document.getElementById('nuTier').value
          }
        });
        closeModal();
        toast('New user account registered successfully!');
        renderUsers();
      } catch (err) {
        toast(err.message, 'error');
      }
    };
  }

  async function openEditUserModal(u) {
    const isRoot = u.id === 1;
    let clubs = [];
    let tourneys = [];
    try {
      const cRes = await client.request('clubs');
      clubs = cRes.clubs || [];
      const tRes = await client.request('tournaments');
      tourneys = tRes.tournaments || [];
    } catch (_) {}

    const allGens = ['1st Team', '2008', '2010', '2012', '2014'];
    const userGens = Array.isArray(u.allowed_generations) && u.allowed_generations.length > 0
      ? u.allowed_generations
      : (u.preferred_generation ? [u.preferred_generation] : ['2014']);
    const userClubs = Array.isArray(u.allowed_clubs) ? u.allowed_clubs : (u.followed_club_id ? [u.followed_club_id] : []);
    const userTourneys = Array.isArray(u.allowed_tournaments) ? u.allowed_tournaments : [];

    openModal(`Edit User & Permissions: ${esc(u.username)}`, `
      <form id="editUserForm" class="stack" style="gap:16px;">
        <div class="field">
          <label class="label">Full Name</label>
          <input class="input" id="euFullName" value="${esc(u.full_name || '')}" required>
        </div>
        <div class="grid-2" style="gap:12px;">
          <div class="field">
            <label class="label">Mobile Number</label>
            <input class="input" id="euPhone" value="${esc(u.phone || '')}">
          </div>
          <div class="field">
            <label class="label">User Type</label>
            <select class="select" id="euUserType">
              <option value="fan" ${u.user_type === 'fan' ? 'selected' : ''}>Fan (مشجع)</option>
              <option value="player" ${u.user_type === 'player' ? 'selected' : ''}>Player (لاعب)</option>
              <option value="coach" ${u.user_type === 'coach' ? 'selected' : ''}>Coach (مدرب)</option>
              <option value="referee" ${u.user_type === 'referee' ? 'selected' : ''}>Referee (حكم)</option>
              <option value="parent" ${u.user_type === 'parent' ? 'selected' : ''}>Parent (ولي أمر)</option>
            </select>
          </div>
        </div>
        <div class="grid-2" style="gap:12px;">
          <div class="field">
            <label class="label">System Role</label>
            <select class="select" id="euRole" ${isRoot ? 'disabled' : ''}>
              <option value="viewer" ${u.role === 'viewer' ? 'selected' : ''}>Viewer (Read-Only)</option>
              <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Administrator (Full Edit)</option>
            </select>
          </div>
          <div class="field">
            <label class="label">Membership Tier</label>
            <select class="select" id="euTier">
              <option value="free" ${u.subscription_tier !== 'vip' ? 'selected' : ''}>Free Account (1 Gen, 2 Tourneys)</option>
              <option value="vip" ${u.subscription_tier === 'vip' ? 'selected' : ''}>👑 VIP Full Access (All Access)</option>
            </select>
          </div>
        </div>

        <!-- Admin Assigned Generations -->
        <div class="field" style="background:var(--surface);padding:14px;border-radius:10px;border:1px solid var(--border);">
          <label class="label" style="margin-bottom:8px;display:flex;align-items:center;justify-content:space-between;">
            <span><strong>Granted Generations (Age Categories)</strong></span>
            <span class="text-dim" style="font-size:11px;">Admin can add or remove generations</span>
          </label>
          <div class="row-gap" style="gap:10px;flex-wrap:wrap;">
            ${allGens.map(g => `
              <label class="row-gap" style="cursor:pointer;padding:6px 12px;border-radius:8px;border:1px solid var(--border);background:var(--bg);font-size:12px;">
                <input type="checkbox" name="euGens" value="${g}" ${userGens.includes(g) ? 'checked' : ''} style="accent-color:var(--gold);">
                <span>Cat. ${g}</span>
              </label>
            `).join('')}
          </div>
        </div>

        <!-- Admin Assigned Clubs -->
        <div class="field" style="background:var(--surface);padding:14px;border-radius:10px;border:1px solid var(--border);">
          <label class="label" style="margin-bottom:8px;display:flex;align-items:center;justify-content:space-between;">
            <span><strong>Assigned / Allowed Clubs</strong></span>
            <span class="text-dim" style="font-size:11px;">Admin can add or remove clubs</span>
          </label>
          <div style="max-height:140px;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill, minmax(180px, 1fr));gap:8px;padding-right:4px;">
            ${clubs.map(c => `
              <label class="row-gap" style="cursor:pointer;padding:5px 8px;border-radius:6px;border:1px solid var(--border);background:var(--bg);font-size:11.5px;">
                <input type="checkbox" name="euClubs" value="${c.id}" ${userClubs.includes(c.id) ? 'checked' : ''} style="accent-color:var(--gold);">
                <span class="text-ellipsis" title="${esc(c.club_name)}">${esc(c.club_name)}</span>
              </label>
            `).join('')}
          </div>
        </div>

        <!-- Admin Assigned Tournaments -->
        <div class="field" style="background:var(--surface);padding:14px;border-radius:10px;border:1px solid var(--border);">
          <label class="label" style="margin-bottom:8px;display:flex;align-items:center;justify-content:space-between;">
            <span><strong>Assigned / Unlocked Tournaments</strong></span>
            <span class="text-dim" style="font-size:11px;">Admin can add or remove tournaments</span>
          </label>
          <div style="max-height:140px;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill, minmax(220px, 1fr));gap:8px;padding-right:4px;">
            ${tourneys.map(t => `
              <label class="row-gap" style="cursor:pointer;padding:5px 8px;border-radius:6px;border:1px solid var(--border);background:var(--bg);font-size:11.5px;">
                <input type="checkbox" name="euTourneys" value="${t.id}" ${userTourneys.includes(t.id) ? 'checked' : ''} style="accent-color:var(--gold);">
                <span class="text-ellipsis" title="${esc(t.name)}">${esc(t.name)} (${esc(t.birth_year)})</span>
              </label>
            `).join('')}
          </div>
        </div>

        <div class="field">
          <label class="label">Reset Password (leave empty to keep current)</label>
          <input class="input" type="password" id="euPassword" placeholder="New password">
        </div>
        <div class="row-gap" style="justify-content:flex-end;">
          <button type="button" class="btn btn-secondary" onclick="document.getElementById('closeModalBtn').click()">Cancel</button>
          <button type="submit" class="btn btn-gold">Save Changes & Grants</button>
        </div>
      </form>
    `, { wide: true });

    document.getElementById('editUserForm').onsubmit = async (e) => {
      e.preventDefault();
      const selectedGens = Array.from(document.querySelectorAll('input[name="euGens"]:checked')).map(x => x.value);
      const selectedClubs = Array.from(document.querySelectorAll('input[name="euClubs"]:checked')).map(x => Number(x.value));
      const selectedTourneys = Array.from(document.querySelectorAll('input[name="euTourneys"]:checked')).map(x => Number(x.value));

      try {
        await client.request('edit_user', {
          method: 'POST',
          body: {
            id: u.id,
            full_name: document.getElementById('euFullName').value.trim(),
            phone: document.getElementById('euPhone').value.trim(),
            user_type: document.getElementById('euUserType').value,
            role: document.getElementById('euRole').value,
            subscription_tier: document.getElementById('euTier').value,
            password: document.getElementById('euPassword').value,
            allowed_generations: selectedGens,
            allowed_clubs: selectedClubs,
            allowed_tournaments: selectedTourneys
          }
        });
        if (u.username === client.username) {
          client.allowedGenerations = selectedGens;
          client.allowedClubs = selectedClubs;
          client.allowedTournaments = selectedTourneys;
          client.subscriptionTier = document.getElementById('euTier').value;
          client.saveSettings();
        }
        closeModal();
        toast('User details, access grants & membership updated successfully!');
        renderUsers();
      } catch (err) {
        toast(err.message, 'error');
      }
    };
  }

  function render() {
    if (!client.isLoggedIn || state.view === 'login') {
      renderLogin();
      return;
    }
    // Auto-filter by user's preferred generation when navigating
    if (client.preferredGeneration && !state._userGenApplied) {
      state.clubGen = client.preferredGeneration;
      state._userGenApplied = true;
    }
    switch (state.view) {
      case 'clubs':
        renderClubs();
        break;
      case 'club_profile':
        renderClubProfile();
        break;
      case 'tournaments':
        renderTournaments();
        break;
      case 'tournament_details':
        renderTournamentDetails();
        break;
      case 'fixtures':
        renderFixtures();
        break;
      case 'profile':
        renderProfile();
        break;
      case 'users':
        renderUsers();
        break;
      default:
        renderDashboard();
    }
  }

  render();
})();
