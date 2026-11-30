(() => {
  const DEMO_KEY = 'challengers_demo_db_v3';
  const SETTINGS_KEY = 'challengers_app_settings_v1';

  function todayStr(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  function ensureDemoStandingRow(db, tournamentId, roundId, teamName) {
    let row = db.standings.find(
      (s) => s.tournament_id === tournamentId && Number(s.round_id || 0) === Number(roundId || 0) && s.team_name === teamName
    );
    if (!row) {
      row = {
        id: db.nextId++,
        tournament_id: tournamentId,
        round_id: Number(roundId || 0),
        team_name: teamName,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goals_for: 0,
        goals_against: 0,
        points: 0
      };
      db.standings.push(row);
    }
    return row;
  }

  function importRepublic2014IntoDemo(db, forceReplace = false) {
    const seed = window.REPUBLIC_2014_SEED;
    if (!seed) return null;
    if (!db.qualification_rules) db.qualification_rules = [];

    const existing = db.tournaments.find((t) => t.name === seed.tournament.name);
    if (existing && !forceReplace) return existing.id;

    if (existing && forceReplace) {
      const oldTid = existing.id;
      db.qualification_rules = db.qualification_rules.filter((r) => r.tournament_id !== oldTid);
      db.matches = db.matches.filter((m) => m.tournament_id !== oldTid);
      db.standings = db.standings.filter((s) => s.tournament_id !== oldTid);
      const oldGids = new Set(db.groups.filter((g) => g.tournament_id === oldTid).map((g) => g.id));
      db.group_teams = db.group_teams.filter((gt) => !oldGids.has(gt.group_id));
      db.groups = db.groups.filter((g) => g.tournament_id !== oldTid);
      db.rounds = db.rounds.filter((r) => r.tournament_id !== oldTid);
      db.tournaments = db.tournaments.filter((t) => t.id !== oldTid);
    }

    seed.clubs.forEach((clubName) => {
      const c = db.clubs.find((x) => x.club_name === clubName);
      if (!c) {
        db.clubs.push({
          id: db.nextId++,
          club_name: clubName,
          location: 'Cairo',
          gender: 'Boys',
          logo_url: '',
          generations: '2014'
        });
      } else if (!String(c.generations || '').includes('2014')) {
        c.generations = c.generations ? `${c.generations}, 2014` : '2014';
      }
    });

    const tid = db.nextId++;
    db.tournaments.push({
      id: tid,
      ...seed.tournament
    });

    const roundMap = {};
    seed.rounds.forEach((rnd) => {
      const roundId = db.nextId++;
      db.rounds.push({
        id: roundId,
        tournament_id: tid,
        round_name: rnd.round_name,
        group_count: rnd.groups.length
      });
      roundMap[rnd.round_name] = { id: roundId, groups: {} };

      rnd.groups.forEach((grp) => {
        const groupId = db.nextId++;
        db.groups.push({
          id: groupId,
          tournament_id: tid,
          round_id: roundId,
          group_name: grp.group_name
        });
        roundMap[rnd.round_name].groups[grp.group_index] = groupId;

        grp.teams.forEach((teamName, slotIdx) => {
          db.group_teams.push({
            id: db.nextId++,
            group_id: groupId,
            round_id: roundId,
            team_name: teamName,
            slot_index: slotIdx
          });
          ensureDemoStandingRow(db, tid, roundId, teamName);
        });

        grp.matches.forEach((m) => {
          db.matches.push({
            id: db.nextId++,
            tournament_id: tid,
            round_id: roundId,
            group_id: groupId,
            home_team: m.home_team,
            away_team: m.away_team,
            home_score: m.home_score,
            away_score: m.away_score,
            match_date: m.match_date,
            stage: m.stage,
            week_number: m.week_number,
            location: 'Cairo',
            match_status: m.match_status
          });
        });
      });
    });

    Object.entries(seed.qualification_rules || {}).forEach(([targetRoundName, ruleDef]) => {
      const srcRoundName = ruleDef.source_round;
      const tgtRoundId = roundMap[targetRoundName].id;
      const srcRoundId = roundMap[srcRoundName].id;
      ruleDef.groups.forEach((slots, tgtGroupIdx) => {
        const tgtGroupId = roundMap[targetRoundName].groups[tgtGroupIdx];
        slots.forEach(([srcGroupIdx, srcRank], slotIdx) => {
          const srcGroupId = roundMap[srcRoundName].groups[srcGroupIdx];
          db.qualification_rules.push({
            tournament_id: tid,
            target_round_id: tgtRoundId,
            target_group_id: tgtGroupId,
            slot_index: slotIdx,
            source_round_id: srcRoundId,
            source_group_id: srcGroupId,
            source_rank: srcRank
          });
        });
      });
    });

    resyncDemoStandings(db, tid);
    syncDemoQualificationRounds(db, tid);
    return tid;
  }

  function resyncDemoStandings(db, tid) {
    db.standings.forEach((s) => {
      if (s.tournament_id === tid) {
        s.played = s.won = s.drawn = s.lost = s.goals_for = s.goals_against = s.points = 0;
      }
    });
    db.matches
      .filter((m) => m.tournament_id === tid && m.match_status === 'Finished')
      .forEach((m) => applyMatchToStandings(db, tid, Number(m.round_id || 0), m.home_team, m.away_team, m.home_score, m.away_score, 1));
  }

  function syncDemoQualificationRounds(db, tid) {
    const rules = (db.qualification_rules || [])
      .filter((r) => r.tournament_id === tid)
      .sort((a, b) => (a.target_round_id - b.target_round_id) || (a.target_group_id - b.target_group_id) || (a.slot_index - b.slot_index));
    if (!rules.length) return 0;

    let updated = 0;
    const rankedCache = {};

    rules.forEach((rule) => {
      if (!rankedCache[rule.source_group_id]) {
        const rows = db.group_teams
          .filter((gt) => gt.group_id === rule.source_group_id)
          .map((gt, idx) => {
            const st = db.standings.find(
              (s) => s.tournament_id === tid && Number(s.round_id || 0) === rule.source_round_id && s.team_name === gt.team_name
            ) || { played: 0, won: 0, drawn: 0, lost: 0, goals_for: 0, goals_against: 0, points: 0 };
            return { team_name: gt.team_name, slot: Number(gt.slot_index ?? idx), ...st };
          })
          .sort((a, b) =>
            (b.points - a.points) ||
            ((b.goals_for - b.goals_against) - (a.goals_for - a.goals_against)) ||
            (b.goals_for - a.goals_for) ||
            (b.won - a.won) ||
            (a.slot - b.slot)
          );
        rankedCache[rule.source_group_id] = rows.map((r) => r.team_name);
      }

      const newTeam = rankedCache[rule.source_group_id][rule.source_rank];
      if (!newTeam) return;

      const slotEntry = db.group_teams.find(
        (gt) => gt.group_id === rule.target_group_id && Number(gt.slot_index ?? -1) === rule.slot_index
      );
      if (!slotEntry) {
        db.group_teams.push({
          id: db.nextId++,
          group_id: rule.target_group_id,
          round_id: rule.target_round_id,
          team_name: newTeam,
          slot_index: rule.slot_index
        });
        ensureDemoStandingRow(db, tid, rule.target_round_id, newTeam);
        updated++;
        delete rankedCache[rule.target_group_id];
        return;
      }

      const oldTeam = slotEntry.team_name;
      if (oldTeam !== newTeam) {
        slotEntry.team_name = newTeam;
        ensureDemoStandingRow(db, tid, rule.target_round_id, newTeam);
        db.matches.forEach((m) => {
          if (m.tournament_id === tid && m.group_id === rule.target_group_id && m.match_status === 'Scheduled') {
            if (m.home_team === oldTeam) m.home_team = newTeam;
            if (m.away_team === oldTeam) m.away_team = newTeam;
          }
        });
        updated++;
        delete rankedCache[rule.target_group_id];
      } else {
        ensureDemoStandingRow(db, tid, rule.target_round_id, newTeam);
      }
    });

    return updated;
  }

  function seedDemoDb() {
    const db = {
      nextId: 100,
      clubs: [],
      tournaments: [
        {
          id: 2,
          name: "Challenger's Elite Girls U16",
          division: 'Girls',
          birth_year: '2010',
          format_type: 'Group A & Group B',
          max_teams: 8,
          current_teams: 3,
          status: 'Active',
          description: 'Home and away group matches followed by grand final.'
        }
      ],
      rounds: [],
      groups: [],
      group_teams: [],
      standings: [],
      matches: [],
      qualification_rules: [],
      users: [
        { id: 1, username: 'admin', password: 'admin', full_name: 'Administrator', role: 'admin' },
        { id: 2, username: 'viewer', password: 'viewer', full_name: 'Guest Viewer', role: 'viewer' }
      ]
    };
    importRepublic2014IntoDemo(db, true);
    return db;
  }

  function loadDemoDb() {
    try {
      const raw = localStorage.getItem(DEMO_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (!parsed.qualification_rules) parsed.qualification_rules = [];
        return parsed;
      }
    } catch (_) {}
    const seeded = seedDemoDb();
    saveDemoDb(seeded);
    return seeded;
  }

  function saveDemoDb(db) {
    try {
      localStorage.setItem(DEMO_KEY, JSON.stringify(db));
    } catch (_) {}
  }

  function applyMatchToStandings(db, tournamentId, roundId, homeTeam, awayTeam, homeScore, awayScore, dir) {
    const d = dir >= 0 ? 1 : -1;
    const hw = homeScore > awayScore ? 1 : 0;
    const aw = awayScore > homeScore ? 1 : 0;
    const dr = homeScore === awayScore ? 1 : 0;
    const hl = homeScore < awayScore ? 1 : 0;
    const al = awayScore < homeScore ? 1 : 0;

    // Win = 3, Draw = 2, Loss = 1 (exact match to PHP logic)
    const hp = hw * 3 + dr * 2 + hl * 1;
    const ap = aw * 3 + dr * 2 + al * 1;

    const rId = Number(roundId || 0);
    const h = ensureDemoStandingRow(db, tournamentId, rId, homeTeam);
    h.played += d;
    h.won += hw * d;
    h.drawn += dr * d;
    h.lost += hl * d;
    h.goals_for += homeScore * d;
    h.goals_against += awayScore * d;
    h.points += hp * d;

    const a = ensureDemoStandingRow(db, tournamentId, rId, awayTeam);
    a.played += d;
    a.won += aw * d;
    a.drawn += dr * d;
    a.lost += al * d;
    a.goals_for += awayScore * d;
    a.goals_against += homeScore * d;
    a.points += ap * d;
  }

  class ChallengersClient {
    constructor() {
      const saved = this.loadSettings();
      const isEmbeddedFallback = window.location.hostname === '127.0.0.1' && !window.location.pathname.includes('/challengers/');
      this.mode = saved.mode || (isEmbeddedFallback ? 'demo' : 'api'); // 'api' | 'demo'
      let initialApi = saved.apiBaseUrl;
      if (!initialApi || initialApi === '../api.php' || initialApi.includes('localhost')) {
        initialApi = 'https://challengers-arena.rf.gd/api.php';
      }
      this.apiBaseUrl = initialApi;
      this.username = saved.username || 'Ahmad Darwish';
      this.role = saved.role || 'admin'; // 'admin' | 'viewer'
      this.subscriptionTier = saved.subscriptionTier || 'vip'; // 'free' | 'vip' (default admin is vip)
      this.phone = saved.phone || '';
      this.userType = saved.userType || 'fan'; // 'player' | 'coach' | 'referee' | 'parent' | 'fan'
      this.preferredGender = saved.preferredGender || 'Boys';
      this.isLoggedIn = Boolean(saved.isLoggedIn);
      this.preferredGeneration = saved.preferredGeneration || '2014';
      this.followedClubId = saved.followedClubId || null;
      this.followedClubName = saved.followedClubName || null;
      this.followedTournaments = Array.isArray(saved.followedTournaments) ? saved.followedTournaments : [];
      this.followedClubs = Array.isArray(saved.followedClubs) ? saved.followedClubs : [];
      this.allowedGenerations = Array.isArray(saved.allowedGenerations) ? saved.allowedGenerations : ['2014'];
      this.allowedTournaments = Array.isArray(saved.allowedTournaments) ? saved.allowedTournaments : [];
      this.allowedClubs = Array.isArray(saved.allowedClubs) ? saved.allowedClubs : [];
    }

    loadSettings() {
      try {
        return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
      } catch (_) {
        return {};
      }
    }

    saveSettings() {
      try {
        localStorage.setItem(
          SETTINGS_KEY,
          JSON.stringify({
            mode: this.mode,
            apiBaseUrl: this.apiBaseUrl,
            username: this.username,
            role: this.role,
            subscriptionTier: this.subscriptionTier,
            phone: this.phone,
            userType: this.userType,
            preferredGender: this.preferredGender,
            isLoggedIn: this.isLoggedIn,
            preferredGeneration: this.preferredGeneration,
            followedClubId: this.followedClubId,
            followedClubName: this.followedClubName,
            followedTournaments: this.followedTournaments,
            followedClubs: this.followedClubs,
            allowedGenerations: this.allowedGenerations,
            allowedTournaments: this.allowedTournaments,
            allowedClubs: this.allowedClubs
          })
        );
      } catch (_) {}
    }

    resolveLogo(logoUrl) {
      if (!logoUrl) return '';
      if (logoUrl.startsWith('http://') || logoUrl.startsWith('https://') || logoUrl.startsWith('data:')) {
        return logoUrl;
      }
      if (this.apiBaseUrl.startsWith('..')) {
        return `../${logoUrl}`;
      }
      try {
        const u = new URL(this.apiBaseUrl, window.location.href);
        const parts = u.pathname.split('/');
        parts.pop();
        u.pathname = `${parts.join('/')}/${logoUrl}`;
        u.search = '';
        return u.toString();
      } catch (_) {
        return `../${logoUrl}`;
      }
    }

    async request(action, { method = 'GET', params = {}, body = null } = {}) {
      if (this.mode === 'demo') {
        return this.demoRequest(action, params, body);
      }

      const url = new URL(this.apiBaseUrl, window.location.href);
      url.searchParams.set('action', action);
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') {
          url.searchParams.set(k, String(v));
        }
      });

      const opts = { method };
      if (body && method !== 'GET') {
        opts.headers = { 'Content-Type': 'application/json' };
        opts.body = JSON.stringify(body);
      }

      const res = await fetch(url.toString(), opts);
      let data;
      try {
        data = await res.json();
      } catch (_) {
        throw new Error(`Invalid response from API (${res.status})`);
      }
      if (!res.ok || data.success === false) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      return data;
    }

    demoRequest(action, params = {}, body = {}) {
      const db = loadDemoDb();
      const today = todayStr(0);

      switch (action) {
        case 'dashboard': {
          const fixturesCount = db.matches.filter((m) => String(m.match_date).startsWith(today)).length;
          return {
            success: true,
            clubs_count: db.clubs.length,
            tournaments_count: db.tournaments.length,
            fixtures_today_count: fixturesCount,
            server_date: new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })
          };
        }

        case 'clubs': {
          const clubs = [...db.clubs].sort((a, b) => a.club_name.localeCompare(b.club_name));
          return { success: true, clubs };
        }

        case 'add_club': {
          const name = String(body.club_name || '').trim();
          if (!name) throw new Error('Club name cannot be empty.');
          if (db.clubs.some((c) => c.club_name.toLowerCase() === name.toLowerCase())) {
            throw new Error('A club with this name already exists!');
          }
          const gens = Array.isArray(body.generations) ? body.generations.join(', ') : String(body.generations || '2014');
          const logoUrl = body.logo_base64 && body.logo_ext
            ? `data:image/${body.logo_ext};base64,${body.logo_base64}`
            : '';
          db.clubs.push({
            id: db.nextId++,
            club_name: name,
            location: String(body.location || '').trim(),
            gender: String(body.gender || 'Boys'),
            logo_url: logoUrl,
            generations: gens || '2014'
          });
          saveDemoDb(db);
          return { success: true, message: 'Club registered successfully!' };
        }

        case 'edit_club': {
          const id = Number(body.id);
          const club = db.clubs.find((c) => c.id === id);
          if (club) {
            club.club_name = String(body.club_name || club.club_name).trim();
            club.location = String(body.location || club.location).trim();
            club.gender = String(body.gender || club.gender);
            club.generations = Array.isArray(body.generations)
              ? body.generations.join(', ')
              : String(body.generations || club.generations);
            saveDemoDb(db);
          }
          return { success: true, message: 'Club updated successfully!' };
        }

        case 'delete_club': {
          const id = Number(params.id);
          db.clubs = db.clubs.filter((c) => c.id !== id);
          saveDemoDb(db);
          return { success: true };
        }

        case 'club_profile': {
          const id = Number(params.id);
          const club = db.clubs.find((c) => c.id === id);
          if (!club) throw new Error('Club not found.');
          const allowed = club.generations.split(',').map((s) => s.trim()).filter(Boolean);
          const selectedGen = params.generation && allowed.includes(params.generation) ? params.generation : (allowed[0] || '2014');
          const selectedDiv = params.division === 'Girls' ? 'Girls' : 'Boys';

          const tIds = new Set(
            db.tournaments
              .filter((t) => t.birth_year.toLowerCase() === selectedGen.toLowerCase() && (t.division === selectedDiv || t.division === 'Boys & Girls'))
              .map((t) => t.id)
          );

          const logoMap = Object.fromEntries(db.clubs.map((c) => [c.club_name, c.logo_url]));
          const matches = db.matches
            .filter((m) => tIds.has(m.tournament_id) && (m.home_team === club.club_name || m.away_team === club.club_name))
            .map((m) => ({ ...m, home_logo: logoMap[m.home_team] || '', away_logo: logoMap[m.away_team] || '' }))
            .sort((a, b) => String(b.match_date).localeCompare(String(a.match_date)));

          const groupTeams = new Set([club.club_name]);
          matches.forEach((m) => {
            groupTeams.add(m.home_team);
            groupTeams.add(m.away_team);
          });

          const standingsMap = {};
          db.standings
            .filter((s) => tIds.has(s.tournament_id) && groupTeams.has(s.team_name))
            .forEach((s) => {
              if (!standingsMap[s.team_name]) {
                standingsMap[s.team_name] = {
                  team_name: s.team_name,
                  tournament_id: s.tournament_id,
                  played: 0,
                  won: 0,
                  drawn: 0,
                  lost: 0,
                  goals_for: 0,
                  goals_against: 0,
                  points: 0,
                  logo_url: logoMap[s.team_name] || ''
                };
              }
              const agg = standingsMap[s.team_name];
              agg.played += Number(s.played || 0);
              agg.won += Number(s.won || 0);
              agg.drawn += Number(s.drawn || 0);
              agg.lost += Number(s.lost || 0);
              agg.goals_for += Number(s.goals_for || 0);
              agg.goals_against += Number(s.goals_against || 0);
              agg.points += Number(s.points || 0);
            });

          const standings = Object.values(standingsMap)
            .sort((a, b) => (b.points - a.points) || ((b.goals_for - b.goals_against) - (a.goals_for - a.goals_against)));

          return {
            success: true,
            club,
            allowed_generations: allowed,
            selected_generation: selectedGen,
            selected_division: selectedDiv,
            standings,
            matches
          };
        }

        case 'tournaments': {
          const div = params.division || 'Boys';
          const q = String(params.search || '').trim().toLowerCase();
          const tournaments = db.tournaments
            .filter((t) => t.division === div && (!q || t.name.toLowerCase().includes(q) || t.birth_year.toLowerCase().includes(q) || t.format_type.toLowerCase().includes(q)))
            .sort((a, b) => b.id - a.id);
          return { success: true, tournaments };
        }

        case 'add_tournament': {
          db.tournaments.push({
            id: db.nextId++,
            name: String(body.name || '').trim(),
            division: String(body.division || 'Boys'),
            birth_year: String(body.birth_year || '2014'),
            format_type: String(body.format_type || 'Group Stage & Knockouts'),
            max_teams: Number(body.max_teams || 8),
            current_teams: 0,
            status: 'Active',
            description: String(body.description || '').trim()
          });
          saveDemoDb(db);
          return { success: true };
        }

        case 'edit_tournament': {
          const id = Number(body.id);
          const t = db.tournaments.find((x) => x.id === id);
          if (t) {
            t.name = String(body.name || t.name).trim();
            t.division = String(body.division || t.division);
            t.birth_year = String(body.birth_year || t.birth_year);
            t.format_type = String(body.format_type || t.format_type);
            t.max_teams = Number(body.max_teams || t.max_teams);
            t.status = String(body.status || t.status);
            t.description = String(body.description || '').trim();
            saveDemoDb(db);
          }
          return { success: true };
        }

        case 'delete_tournament': {
          const id = Number(params.id);
          db.tournaments = db.tournaments.filter((t) => t.id !== id);
          saveDemoDb(db);
          return { success: true };
        }

        case 'tournament_details': {
          const tid = Number(params.id);
          const tournament = db.tournaments.find((t) => t.id === tid);
          if (!tournament) throw new Error('Tournament not found.');

          const clubMap = Object.fromEntries(db.clubs.map((c) => [c.club_name, c]));
          const assignedTeamNames = new Set(
            db.group_teams
              .filter((gt) => {
                const grp = db.groups.find((g) => g.id === gt.group_id);
                return grp && grp.tournament_id === tid;
              })
              .map((gt) => gt.team_name)
          );

          const rounds = db.rounds
            .filter((r) => r.tournament_id === tid)
            .map((r) => {
              const hasAutoRules = (db.qualification_rules || []).some(
                (qr) => qr.tournament_id === tid && qr.target_round_id === r.id
              );
              const hasRoundStandings = db.standings.some(
                (s) => s.tournament_id === tid && Number(s.round_id || 0) === r.id
              );
              const standRoundId = hasRoundStandings ? r.id : 0;
              const maxTeamsPerGrp = Number(r.max_teams_per_group || 6);
              const qualifiedCount = Number(r.qualified_count || 2);

              const groups = db.groups
                .filter((g) => g.round_id === r.id)
                .map((g) => {
                  const maxTeams = Number(g.max_teams || maxTeamsPerGrp);
                  const grpQual = Number(g.qualified_count || qualifiedCount);
                  const grpTeamsInG = db.group_teams.filter((gt) => gt.group_id === g.id);
                  const grpTeamNamesSet = new Set(grpTeamsInG.map((gt) => gt.team_name));
                  const teams = grpTeamsInG
                    .map((gt, idx) => {
                      const tName = gt.team_name;
                      // Calculate directly from finished matches in this group
                      const grpMatches = db.matches.filter(
                        (m) => m.tournament_id === tid && m.match_status === 'Finished' &&
                          ((Number(m.group_id) === Number(g.id)) || (grpTeamNamesSet.has(m.home_team) && grpTeamNamesSet.has(m.away_team))) &&
                          (m.home_team === tName || m.away_team === tName)
                      );
                      let played = 0, won = 0, drawn = 0, lost = 0, goals_for = 0, goals_against = 0;
                      if (grpMatches.length > 0) {
                        played = grpMatches.length;
                        grpMatches.forEach((m) => {
                          const isHome = m.home_team === tName;
                          const myScore = isHome ? Number(m.home_score || 0) : Number(m.away_score || 0);
                          const oppScore = isHome ? Number(m.away_score || 0) : Number(m.home_score || 0);
                          goals_for += myScore;
                          goals_against += oppScore;
                          if (myScore > oppScore) won++;
                          else if (myScore === oppScore) drawn++;
                          else lost++;
                        });
                        const points = (won * 3) + (drawn * 2) + (lost * 1);
                        const c = clubMap[tName];
                        return {
                          team_name: tName,
                          logo_url: c?.logo_url || '',
                          location: c?.location || 'Home Ground',
                          _slot: Number(gt.slot_index ?? idx),
                          played, won, drawn, lost, goals_for, goals_against, points
                        };
                      }

                      // Fallback to demo standings row if no matches in this group
                      const st = db.standings.find(
                        (s) => s.tournament_id === tid && Number(s.round_id || 0) === standRoundId && s.team_name === gt.team_name
                      ) || {
                        played: 0, won: 0, drawn: 0, lost: 0, goals_for: 0, goals_against: 0, points: 0
                      };
                      const c = clubMap[gt.team_name];
                      return {
                        team_name: gt.team_name,
                        logo_url: c?.logo_url || '',
                        location: c?.location || 'Home Ground',
                        _slot: Number(gt.slot_index ?? idx),
                        ...st
                      };
                    })
                    .sort((a, b) =>
                      (b.points - a.points) ||
                      ((b.goals_for - b.goals_against) - (a.goals_for - a.goals_against)) ||
                      (b.goals_for - a.goals_for) ||
                      (b.won - a.won) ||
                      (a._slot - b._slot)
                    );
                  return { ...g, max_teams: maxTeams, qualified_count: grpQual, teams };
                });
              return { ...r, max_teams_per_group: maxTeamsPerGrp, qualified_count: qualifiedCount, has_auto_rules: hasAutoRules, groups };
            });

          const matches = db.matches
            .filter((m) => m.tournament_id === tid)
            .map((m) => ({
              ...m,
              week_number: Number(m.week_number || 1),
              home_logo: clubMap[m.home_team]?.logo_url || '',
              away_logo: clubMap[m.away_team]?.logo_url || ''
            }))
            .sort((a, b) => (a.week_number - b.week_number) || String(a.match_date).localeCompare(String(b.match_date)));

          const genLower = tournament.birth_year.toLowerCase();
          const available_clubs = db.clubs
            .filter(
              (c) => c.generations.toLowerCase().includes(genLower) && (c.gender.includes(tournament.division) || c.gender === 'Boys & Girls')
            )
            .map((c) => ({
              ...c,
              already_assigned: assignedTeamNames.has(c.club_name)
            }));

          return { success: true, tournament, rounds, matches, available_clubs, assigned_clubs: [...assignedTeamNames] };
        }

        case 'create_round_groups': {
          const tid = Number(body.tournament_id);
          const count = Number(body.group_count);
          const teamsPerGroup = Number(body.teams_per_group || body.max_teams_per_group || 6);
          const qualifiedCount = Number(body.qualified_count || 2);
          const roundId = db.nextId++;
          db.rounds.push({
            id: roundId,
            tournament_id: tid,
            round_name: String(body.round_name).trim(),
            group_count: count,
            max_teams_per_group: teamsPerGroup,
            qualified_count: qualifiedCount
          });
          for (let i = 1; i <= count; i++) {
            const label = count <= 26 ? `Group ${String.fromCharCode(64 + i)}` : `Group ${i}`;
            db.groups.push({
              id: db.nextId++,
              tournament_id: tid,
              round_id: roundId,
              group_name: label,
              max_teams: teamsPerGroup,
              qualified_count: qualifiedCount
            });
          }
          saveDemoDb(db);
          return { success: true };
        }

        case 'edit_round': {
          const r = db.rounds.find((x) => x.id === Number(body.round_id));
          if (r) {
            r.round_name = String(body.round_name).trim();
            if (body.qualified_count) {
              const q = Number(body.qualified_count);
              r.qualified_count = q;
              db.groups.filter((g) => g.round_id === r.id).forEach((g) => { g.qualified_count = q; });
            }
          }
          saveDemoDb(db);
          return { success: true };
        }

        case 'delete_round': {
          const rid = Number(params.round_id);
          const gIds = new Set(db.groups.filter((g) => g.round_id === rid).map((g) => g.id));
          db.group_teams = db.group_teams.filter((gt) => !gIds.has(gt.group_id));
          db.groups = db.groups.filter((g) => g.round_id !== rid);
          db.rounds = db.rounds.filter((r) => r.id !== rid);
          saveDemoDb(db);
          return { success: true };
        }

        case 'edit_group': {
          const g = db.groups.find((x) => x.id === Number(body.group_id));
          if (g) {
            g.group_name = String(body.group_name).trim();
            if (body.max_teams) g.max_teams = Number(body.max_teams);
            if (body.qualified_count) g.qualified_count = Number(body.qualified_count);
          }
          saveDemoDb(db);
          return { success: true };
        }

        case 'delete_group': {
          const gid = Number(params.group_id);
          db.group_teams = db.group_teams.filter((gt) => gt.group_id !== gid);
          db.groups = db.groups.filter((g) => g.id !== gid);
          saveDemoDb(db);
          return { success: true };
        }

        case 'add_team_to_group': {
          const tid = Number(body.tournament_id);
          const gid = Number(body.group_id);
          const grp = db.groups.find((g) => g.id === gid);
          if (!grp) throw new Error('Group not found.');

          let teamNames = [];
          if (Array.isArray(body.team_names)) {
            teamNames = body.team_names.map((t) => String(t).trim()).filter(Boolean);
          } else if (body.team_name) {
            teamNames = [String(body.team_name).trim()];
          }
          if (teamNames.length === 0) throw new Error('No team names provided.');

          const currentCount = db.group_teams.filter((gt) => gt.group_id === gid).length;
          const maxLimit = Number(grp.max_teams || 6);
          if (maxLimit > 0 && (currentCount + teamNames.length) > maxLimit) {
            const avail = Math.max(0, maxLimit - currentCount);
            throw new Error(`Cannot add ${teamNames.length} teams! Group capacity is ${maxLimit} (${avail} slots available).`);
          }

          let added = 0;
          teamNames.forEach((team) => {
            const existingAssigned = db.group_teams.some((gt) => {
              const g = db.groups.find((x) => x.id === gt.group_id);
              return g && g.tournament_id === tid && gt.team_name === team;
            });
            if (existingAssigned) return;

            db.group_teams.push({ group_id: gid, round_id: grp.round_id, team_name: team, slot_index: 99 });
            ensureDemoStandingRow(db, tid, grp.round_id, team);
            added++;
          });

          saveDemoDb(db);
          return { success: true, added };
        }

        case 'generate_round_fixtures': {
          const tid = Number(body.tournament_id);
          const rid = Number(body.round_id);
          const startWeek = Math.max(1, Number(body.start_week || 1));
          const baseDate = body.start_date ? new Date(`${body.start_date}T16:00:00`) : new Date(Date.now() + 86400000);
          const validBase = Number.isNaN(baseDate.getTime()) ? new Date(Date.now() + 86400000) : baseDate;

          function fmtWeekDate(weeksAhead) {
            const d = new Date(validBase.getTime() + weeksAhead * 7 * 86400000);
            const yyyy = d.getFullYear();
            const mm = String(d.getMonth() + 1).padStart(2, '0');
            const dd = String(d.getDate()).padStart(2, '0');
            return `${yyyy}-${mm}-${dd} 16:00:00`;
          }

          const rnd = db.rounds.find((r) => r.id === rid);
          if (!rnd) throw new Error('Round not found.');
          const clubLoc = Object.fromEntries(db.clubs.map((c) => [c.club_name, c.location]));
          let created = 0;

          db.groups.filter((g) => g.round_id === rid).forEach((grp) => {
            const teams = db.group_teams.filter((gt) => gt.group_id === grp.id).map((gt) => gt.team_name);
            if (teams.length < 2) return;

            const pool = [...teams];
            if (pool.length % 2 !== 0) pool.push(null);
            const m = pool.length;
            const weeksPerLeg = m - 1;
            const rotating = pool.slice(1);

            for (let w = 0; w < weeksPerLeg; w++) {
              const order = [pool[0], ...rotating];
              for (let i = 0; i < m / 2; i++) {
                const t1 = order[i];
                const t2 = order[m - 1 - i];
                if (!t1 || !t2) continue;

                const leg1Home = (i === 0 && w % 2 === 1) ? t2 : t1;
                const leg1Away = (i === 0 && w % 2 === 1) ? t1 : t2;

                const week1 = startWeek + w;
                db.matches.push({
                  id: db.nextId++,
                  tournament_id: tid,
                  round_id: rid,
                  group_id: grp.id,
                  home_team: leg1Home,
                  away_team: leg1Away,
                  home_score: 0,
                  away_score: 0,
                  match_date: fmtWeekDate(w),
                  stage: `${rnd.round_name} - ${grp.group_name} - Week ${week1} (Leg 1)`,
                  week_number: week1,
                  location: clubLoc[leg1Home] || 'Home Ground',
                  match_status: 'Scheduled'
                });
                created++;

                const week2 = startWeek + weeksPerLeg + w;
                db.matches.push({
                  id: db.nextId++,
                  tournament_id: tid,
                  round_id: rid,
                  group_id: grp.id,
                  home_team: leg1Away,
                  away_team: leg1Home,
                  home_score: 0,
                  away_score: 0,
                  match_date: fmtWeekDate(weeksPerLeg + w),
                  stage: `${rnd.round_name} - ${grp.group_name} - Week ${week2} (Leg 2)`,
                  week_number: week2,
                  location: clubLoc[leg1Away] || 'Home Ground',
                  match_status: 'Scheduled'
                });
                created++;
              }
              rotating.unshift(rotating.pop());
            }
          });
          saveDemoDb(db);
          return { success: true, created };
        }

        case 'add_match': {
          const gid = Number(body.group_id || 0);
          const grp = gid ? db.groups.find((g) => g.id === gid) : null;
          db.matches.push({
            id: db.nextId++,
            tournament_id: Number(body.tournament_id),
            round_id: Number(body.round_id || grp?.round_id || 0),
            group_id: gid,
            home_team: String(body.home_team),
            away_team: String(body.away_team),
            home_score: 0,
            away_score: 0,
            match_date: String(body.match_date).replace('T', ' '),
            stage: String(body.stage || ''),
            week_number: Math.max(1, Number(body.week_number || 1)),
            location: String(body.location || 'Home Ground'),
            match_status: 'Scheduled'
          });
          saveDemoDb(db);
          return { success: true };
        }

        case 'edit_match': {
          const m = db.matches.find((x) => x.id === Number(body.match_id));
          if (m) {
            m.home_team = String(body.home_team);
            m.away_team = String(body.away_team);
            m.match_date = String(body.match_date).replace('T', ' ');
            m.stage = String(body.stage);
            m.week_number = Math.max(1, Number(body.week_number || m.week_number || 1));
            m.location = String(body.location);
            saveDemoDb(db);
          }
          return { success: true };
        }

        case 'delete_match': {
          const mid = Number(params.match_id);
          const m = db.matches.find((x) => x.id === mid);
          if (m && m.match_status === 'Finished') {
            applyMatchToStandings(db, m.tournament_id, Number(m.round_id || 0), m.home_team, m.away_team, m.home_score, m.away_score, -1);
          }
          db.matches = db.matches.filter((x) => x.id !== mid);
          if (m) syncDemoQualificationRounds(db, m.tournament_id);
          saveDemoDb(db);
          return { success: true };
        }

        case 'update_score': {
          const mid = Number(body.match_id);
          const m = db.matches.find((x) => x.id === mid);
          if (!m) throw new Error('Match not found.');
          const rId = Number(m.round_id || 0);
          if (m.match_status === 'Finished') {
            applyMatchToStandings(db, m.tournament_id, rId, m.home_team, m.away_team, m.home_score, m.away_score, -1);
          }
          m.home_score = Number(body.home_score || 0);
          m.away_score = Number(body.away_score || 0);
          m.match_status = String(body.match_status || 'Scheduled');
          if (m.match_status === 'Finished') {
            applyMatchToStandings(db, m.tournament_id, rId, m.home_team, m.away_team, m.home_score, m.away_score, 1);
          }
          const autoUpdated = syncDemoQualificationRounds(db, m.tournament_id);
          saveDemoDb(db);
          return { success: true, auto_updated_slots: autoUpdated };
        }

        case 'resync_standings': {
          const tid = Number(params.tournament_id);
          resyncDemoStandings(db, tid);
          const autoUpdated = syncDemoQualificationRounds(db, tid);
          saveDemoDb(db);
          return { success: true, auto_updated_slots: autoUpdated };
        }

        case 'sync_qualification': {
          const tid = Number(params.tournament_id);
          const autoUpdated = syncDemoQualificationRounds(db, tid);
          saveDemoDb(db);
          return { success: true, auto_updated_slots: autoUpdated };
        }

        case 'import_republic_2014': {
          const tid = importRepublic2014IntoDemo(db, true);
          saveDemoDb(db);
          return { success: true, tournament_id: tid };
        }

        case 'login': {
          const u = String(body.username || '').trim();
          const p = String(body.password || '').trim();
          if (!db.users) {
            db.users = [
              { id: 1, username: 'admin', password: 'admin', full_name: 'Administrator', phone: '01000000001', user_type: 'coach', role: 'admin', subscription_tier: 'vip', preferred_generation: '2014', preferred_gender: 'Boys', followed_tournaments: [], followed_clubs: [] },
              { id: 2, username: 'viewer', password: 'viewer', full_name: 'Guest Viewer', phone: '01000000002', user_type: 'fan', role: 'viewer', subscription_tier: 'free', preferred_generation: '2014', preferred_gender: 'Boys', followed_tournaments: [], followed_clubs: [] }
            ];
          }
          const user = db.users.find((x) => x.username.toLowerCase() === u.toLowerCase() && x.password === p);
          if (!user) throw new Error('Invalid username or password.');
          return {
            success: true,
            user: {
              id: user.id,
              username: user.username,
              full_name: user.full_name,
              phone: user.phone || '',
              user_type: user.user_type || 'fan',
              role: user.role,
              subscription_tier: user.subscription_tier || 'free',
              preferred_generation: user.preferred_generation || '2014',
              preferred_gender: user.preferred_gender || 'Boys',
              followed_club_id: user.followed_club_id || null,
              followed_club_name: user.followed_club_name || null,
              followed_tournaments: user.followed_tournaments || [],
              followed_clubs: user.followed_clubs || []
            }
          };
        }

        case 'signup': {
          const u = String(body.username || '').trim();
          const p = String(body.password || '').trim();
          const fn = String(body.full_name || u).trim();
          const phone = String(body.phone || '').trim();
          const userType = String(body.user_type || 'fan').trim();
          const gen = String(body.preferred_generation || '2014');
          const gender = String(body.preferred_gender || 'Boys');
          const tier = String(body.subscription_tier || 'free');
          const fcId = body.followed_club_id ? Number(body.followed_club_id) : null;
          const fcName = body.followed_club_name || null;
          const fTourneys = Array.isArray(body.followed_tournaments) ? body.followed_tournaments : [];
          const fClubs = Array.isArray(body.followed_clubs) ? body.followed_clubs : (fcId ? [fcId] : []);

          if (!u || !p) throw new Error('Username and password are required.');
          if (!db.users) {
            db.users = [
              { id: 1, username: 'admin', password: 'admin', full_name: 'Administrator', phone: '01000000001', user_type: 'coach', role: 'admin', subscription_tier: 'vip', preferred_generation: '2014', preferred_gender: 'Boys', followed_tournaments: [], followed_clubs: [] },
              { id: 2, username: 'viewer', password: 'viewer', full_name: 'Guest Viewer', phone: '01000000002', user_type: 'fan', role: 'viewer', subscription_tier: 'free', preferred_generation: '2014', preferred_gender: 'Boys', followed_tournaments: [], followed_clubs: [] }
            ];
          }
          if (db.users.some((x) => x.username.toLowerCase() === u.toLowerCase())) {
            throw new Error('Username already taken. Please choose another.');
          }
          const newUser = {
            id: db.nextId++,
            username: u,
            password: p,
            full_name: fn,
            phone: phone,
            user_type: userType,
            role: 'viewer',
            subscription_tier: tier,
            preferred_generation: gen,
            preferred_gender: gender,
            followed_club_id: fcId,
            followed_club_name: fcName,
            followed_tournaments: fTourneys,
            followed_clubs: fClubs
          };
          db.users.push(newUser);
          saveDemoDb(db);
          return {
            success: true,
            user: {
              id: newUser.id,
              username: u,
              full_name: fn,
              phone: phone,
              user_type: userType,
              role: 'viewer',
              subscription_tier: tier,
              preferred_generation: gen,
              preferred_gender: gender,
              followed_club_id: fcId,
              followed_club_name: fcName,
              followed_tournaments: fTourneys,
              followed_clubs: fClubs
            },
            message: 'Account created successfully!'
          };
        }

        case 'update_preferences': {
          const u = String(body.username || '').trim();
          if (db.users) {
            const user = db.users.find((x) => x.username.toLowerCase() === u.toLowerCase());
            if (user) {
              if (body.preferred_generation) user.preferred_generation = body.preferred_generation;
              if (body.followed_club_id !== undefined) user.followed_club_id = body.followed_club_id;
              if (body.followed_club_name !== undefined) user.followed_club_name = body.followed_club_name;
              if (Array.isArray(body.followed_tournaments)) user.followed_tournaments = body.followed_tournaments;
              if (Array.isArray(body.followed_clubs)) user.followed_clubs = body.followed_clubs;
              saveDemoDb(db);
            }
          }
          return { success: true, message: 'Preferences updated!' };
        }

        case 'toggle_follow': {
          const targetType = body.type; // 'tournament' or 'club'
          const targetId = Number(body.id);
          const u = String(body.username || '').trim();
          let isFollowed = false;
          let fTourneys = [];
          let fClubs = [];

          if (db.users) {
            const user = db.users.find((x) => x.username.toLowerCase() === u.toLowerCase());
            if (user) {
              user.followed_tournaments = user.followed_tournaments || [];
              user.followed_clubs = user.followed_clubs || [];

              if (targetType === 'tournament') {
                const idx = user.followed_tournaments.indexOf(targetId);
                if (idx !== -1) {
                  user.followed_tournaments.splice(idx, 1);
                  isFollowed = false;
                } else {
                  user.followed_tournaments.push(targetId);
                  isFollowed = true;
                }
              } else if (targetType === 'club') {
                const idx = user.followed_clubs.indexOf(targetId);
                if (idx !== -1) {
                  user.followed_clubs.splice(idx, 1);
                  isFollowed = false;
                } else {
                  user.followed_clubs.push(targetId);
                  isFollowed = true;
                }
              }
              fTourneys = user.followed_tournaments;
              fClubs = user.followed_clubs;
              saveDemoDb(db);
            }
          }
          return {
            success: true,
            is_followed: isFollowed,
            followed_tournaments: fTourneys,
            followed_clubs: fClubs,
            message: isFollowed ? 'Added to following!' : 'Removed from following!'
          };
        }

        case 'notifications': {
          // Generate realistic live notifications based on user's followed tournaments, clubs, and generation
          const notifs = [];
          const now = new Date();
          
          (db.tournaments || []).forEach((t) => {
            notifs.push({
              id: t.id * 100 + 1,
              tournament_id: t.id,
              tournament_name: t.name,
              generation: t.birth_year,
              type: 'tournament',
              title: `Tournament Update: ${t.name}`,
              message: `New stage updates & standings available for Category ${t.birth_year} (${t.division}).`,
              time: 'Just now'
            });
          });

          (db.matches || []).slice(0, 5).forEach((m, idx) => {
            notifs.push({
              id: 5000 + idx,
              tournament_id: m.tournament_id,
              club_name: m.home_team,
              generation: '2014',
              type: 'match',
              title: `Match Scheduled: ${m.home_team} vs ${m.away_team}`,
              message: `Fixture on ${m.match_date || 'Upcoming'} at ${m.location || 'Stadium Arena'}.`,
              time: '1 hour ago'
            });
          });

          return { success: true, notifications: notifs };
        }

        case 'users': {
          if (!db.users) {
            db.users = [
              { id: 1, username: 'admin', password: 'admin', full_name: 'Administrator', phone: '01000000001', user_type: 'coach', role: 'admin', subscription_tier: 'vip', preferred_generation: '2014', preferred_gender: 'Boys', allowed_generations: ['1st Team', '2008', '2010', '2012', '2014'], allowed_tournaments: [], allowed_clubs: [], followed_tournaments: [], followed_clubs: [] },
              { id: 2, username: 'viewer', password: 'viewer', full_name: 'Guest Viewer', phone: '01000000002', user_type: 'fan', role: 'viewer', subscription_tier: 'free', preferred_generation: '2014', preferred_gender: 'Boys', allowed_generations: ['2014'], allowed_tournaments: [], allowed_clubs: [], followed_tournaments: [], followed_clubs: [] }
            ];
          }
          return {
            success: true,
            users: db.users.map((x) => ({
              id: x.id,
              username: x.username,
              full_name: x.full_name,
              phone: x.phone || '',
              user_type: x.user_type || 'fan',
              role: x.role,
              subscription_tier: x.subscription_tier || 'free',
              preferred_generation: x.preferred_generation || '2014',
              preferred_gender: x.preferred_gender || 'Boys',
              allowed_generations: x.allowed_generations || [x.preferred_generation || '2014'],
              allowed_tournaments: x.allowed_tournaments || [],
              allowed_clubs: x.allowed_clubs || []
            }))
          };
        }

        case 'add_user': {
          const u = String(body.username || '').trim();
          const p = String(body.password || '').trim();
          const fn = String(body.full_name || u).trim();
          const phone = String(body.phone || '').trim();
          const userType = String(body.user_type || 'fan').trim();
          const role = body.role === 'admin' ? 'admin' : 'viewer';
          const tier = body.subscription_tier === 'vip' ? 'vip' : 'free';

          if (!u || !p) throw new Error('Username and password are required.');
          if (!db.users) {
            db.users = [
              { id: 1, username: 'admin', password: 'admin', full_name: 'Administrator', phone: '01000000001', user_type: 'coach', role: 'admin', subscription_tier: 'vip', preferred_generation: '2014', preferred_gender: 'Boys', allowed_generations: ['1st Team', '2008', '2010', '2012', '2014'], allowed_tournaments: [], allowed_clubs: [], followed_tournaments: [], followed_clubs: [] },
              { id: 2, username: 'viewer', password: 'viewer', full_name: 'Guest Viewer', phone: '01000000002', user_type: 'fan', role: 'viewer', subscription_tier: 'free', preferred_generation: '2014', preferred_gender: 'Boys', allowed_generations: ['2014'], allowed_tournaments: [], allowed_clubs: [], followed_tournaments: [], followed_clubs: [] }
            ];
          }
          if (db.users.some((x) => x.username.toLowerCase() === u.toLowerCase())) {
            throw new Error('Username already exists.');
          }
          db.users.push({
            id: db.nextId++,
            username: u,
            password: p,
            full_name: fn,
            phone: phone,
            user_type: userType,
            role,
            subscription_tier: tier,
            preferred_generation: '2014',
            preferred_gender: 'Boys',
            allowed_generations: Array.isArray(body.allowed_generations) ? body.allowed_generations : ['2014'],
            allowed_tournaments: Array.isArray(body.allowed_tournaments) ? body.allowed_tournaments : [],
            allowed_clubs: Array.isArray(body.allowed_clubs) ? body.allowed_clubs : []
          });
          saveDemoDb(db);
          return { success: true, message: `User '${u}' created successfully!` };
        }

        case 'edit_user': {
          const id = Number(body.id);
          const u = db.users?.find((x) => x.id === id);
          if (!u) throw new Error('User not found.');
          if (body.full_name) u.full_name = String(body.full_name).trim();
          if (body.phone !== undefined) u.phone = String(body.phone).trim();
          if (body.user_type) u.user_type = String(body.user_type).trim();
          if (body.role) u.role = body.role;
          if (body.subscription_tier) u.subscription_tier = body.subscription_tier;
          if (body.password) u.password = String(body.password);
          if (Array.isArray(body.allowed_generations)) u.allowed_generations = body.allowed_generations;
          if (Array.isArray(body.allowed_tournaments)) u.allowed_tournaments = body.allowed_tournaments;
          if (Array.isArray(body.allowed_clubs)) u.allowed_clubs = body.allowed_clubs;
          saveDemoDb(db);
          return { success: true, message: 'User updated successfully!' };
        }

        case 'update_profile': {
          const u = String(body.username || '').trim();
          const user = db.users?.find((x) => x.username.toLowerCase() === u.toLowerCase());
          if (!user) throw new Error('User not found.');
          if (body.full_name) user.full_name = String(body.full_name).trim();
          if (body.phone !== undefined) user.phone = String(body.phone).trim();
          if (body.user_type) user.user_type = String(body.user_type).trim();
          if (body.preferred_generation) user.preferred_generation = String(body.preferred_generation).trim();
          if (body.preferred_gender) user.preferred_gender = String(body.preferred_gender).trim();
          if (body.followed_club_id !== undefined) user.followed_club_id = body.followed_club_id;
          if (body.followed_club_name !== undefined) user.followed_club_name = body.followed_club_name;
          if (body.password) user.password = String(body.password).trim();
          saveDemoDb(db);
          return { success: true, message: 'Profile updated successfully!' };
        }

        case 'delete_user': {
          const id = Number(params.id || params.user_id || body?.id || body?.user_id);
          if (id <= 0) throw new Error('Valid user ID required.');
          if (db.users) {
            db.users = db.users.filter((x) => x.id !== id);
            saveDemoDb(db);
          }
          return { success: true, message: 'User deleted successfully.' };
        }

        case 'fixtures_today': {
          const targetDate = params.date || today;
          const clubMap = Object.fromEntries(db.clubs.map((c) => [c.club_name, c.logo_url]));
          const tourneyMap = Object.fromEntries(db.tournaments.map((t) => [t.id, t.name]));
          const fixtures = db.matches
            .filter((m) => String(m.match_date).startsWith(targetDate))
            .map((m) => {
              const hTeam = m.home_team;
              const aTeam = m.away_team;
              const past = db.matches
                .filter((x) => x.match_status === 'Finished' && x.id !== m.id && ((x.home_team === hTeam && x.away_team === aTeam) || (x.home_team === aTeam && x.away_team === hTeam)))
                .sort((a, b) => new Date(b.match_date) - new Date(a.match_date));
              const last_h2h = past[0] ? {
                id: past[0].id,
                home_team: past[0].home_team,
                away_team: past[0].away_team,
                home_score: past[0].home_score,
                away_score: past[0].away_score,
                match_date: past[0].match_date,
                tournament_name: tourneyMap[past[0].tournament_id] || ''
              } : null;

              return {
                ...m,
                tournament_name: tourneyMap[m.tournament_id] || 'Tournament',
                home_logo: clubMap[m.home_team] || '',
                away_logo: clubMap[m.away_team] || '',
                last_h2h
              };
            })
            .sort((a, b) => String(a.match_date).localeCompare(String(b.match_date)));
          return { success: true, date: targetDate, fixtures };
        }

        default:
          throw new Error('Unknown action');
      }
    }
  }

  window.ChallengersClient = ChallengersClient;
})();
