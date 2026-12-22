/* FÚTBOL GLORY v7.1 · 08 · Liga, Copa, Europa */

function getLeagueClubsSafe(leagueObj, groupName) {
  if (!leagueObj) return [];
  if (leagueObj.teams_by_group && groupName && Array.isArray(leagueObj.teams_by_group[groupName])) {
    return leagueObj.teams_by_group[groupName];
  }
  return Array.isArray(leagueObj.clubs) ? leagueObj.clubs : [];
}

function generateLeagueTable() {
  if (!game?.club) return;
  const teams = [{ name: game.club.name, isPlayer: true, color: game.club.color }];
  let others = [];

  if (game.isYouth) {
    const idx = clamp((Number(game.amistarLevel) || 1) - 1, 0, (AMISTAR_LEVELS?.length || 1) - 1);
    const l = AMISTAR_LEVELS?.[idx];
    const pool = Array.isArray(game.amistarClubs) ? game.amistarClubs : (l?.clubs || []);
    others = pool.filter((c) => c !== game.club.name);
  } else {
    const ld = (Array.isArray(LEAGUES) ? LEAGUES : []).find((l) => l.id === game.league?.id);
    others = getLeagueClubsSafe(ld, game.league?.group).filter((c) => c !== game.club.name);
  }

  const n = Math.min(18, others.length + 1);
  const sh = [...others].sort(() => Math.random() - 0.5);
  const fallbackColors = ['#4488ff', '#ff8800', '#aa44ff', '#ff4488', '#44ffaa'];

  for (let i = 0; i < n - 1; i++) {
    const name = sh[i];
    teams.push({
      name,
      isPlayer: false,
      color: (typeof CLUB_COLORS !== 'undefined' && CLUB_COLORS[name]) || pick(fallbackColors)
    });
  }

  game.leagueTable = teams.map((t) => ({
    name: t.name,
    isPlayer: t.isPlayer,
    color: t.color,
    pj: 0, pg: 0, pe: 0, pp: 0, gf: 0, gc: 0, pts: 0
  }));

  Object.assign(game, {
    matchday: 0,
    totalMatchdays: 38,
    seasonDecisions: { start: false, winter: false, final: false, extra: false },
    seasonOvrGain: { matches: 0, decisions: 0, objectives: 0 },
    seasonStartOvr: game.ovr,
    lastMatchResult: null,
    lastNarration: null,
    lastJornadaSummary: null,
    activeChallenge: null,
    trainingThisSeason: {},
    rivalMatchPlayed: false,
    weather: pick(['sunny', 'rainy', 'cold', 'hot']),
    eventQueue: [],
    midseasonPending: false,
    midseasonResolved: false
  });
}

function generateCup() {
  if (!game?.club) return;
  const teams = [{ name: game.club.name, isPlayer: true, eliminated: false }];
  const ld = (Array.isArray(LEAGUES) ? LEAGUES : []).find((l) => l.id === game.league?.id);
  let others = getLeagueClubsSafe(ld, game.league?.group)
    .filter((c) => c !== game.club.name && !String(c).includes(' B'));

  [...others]
    .sort(() => Math.random() - 0.5)
    .slice(0, 15)
    .forEach((c) => teams.push({ name: c, isPlayer: false, eliminated: false }));

  game.cup = { teams, round: 1, matches: [], champion: null };
  game.cupRound = 1;
}

function playCupRound() {
  if (!game?.cup || game.cup.champion) return;
  const act = game.cup.teams.filter((t) => !t.eliminated);
  if (act.length < 2) return;

  const sh = [...act].sort(() => Math.random() - 0.5);
  const ms = [];

  for (let i = 0; i < sh.length - 1; i += 2) {
    const a = sh[i];
    const b = sh[i + 1];
    const ga = randInt(0, 3);
    const gb = randInt(0, 3);
    const w = ga > gb ? a : gb > ga ? b : (Math.random() < 0.5 ? a : b);
    const l = w === a ? b : a;
    l.eliminated = true;
    ms.push({ a: a.name, b: b.name, ga, gb, winner: w.name });

    if (l.isPlayer) {
      notify(`❌ Eliminado de la Copa (ronda ${game.cup.round})`, 'error');
      addLog('🏆 Eliminado de la Copa');
    }
    if (w.isPlayer) {
      notify('✅ Pasas de ronda en Copa', 'success');
      addLog('🏆 Copa: pasas de ronda');
    }
  }

  game.cup.matches = ms;
  game.cup.round++;

  const rem = game.cup.teams.filter((t) => !t.eliminated);
  if (rem.length === 1) {
    game.cup.champion = rem[0].name;
    if (rem[0].isPlayer) {
      game.stats.cups++;
      game.trophies.push({ icon: '🏆', name: 'Copa del Rey', season: game.season, type: 'gold' });
      game.reputation += 30;
      game.personalMoney += 100000;
      notify('🏆 ¡CAMPEÓN DE COPA! +30 rep +100K€', 'trophy');
      addLog('🏆 ¡Campeón de la Copa!');
    }
  }
}

function generateEurope() {
  if (!game?.club || game.isYouth || typeof getLeagueLevel !== 'function') return;
  if (getLeagueLevel(game.league?.id) !== 5) return;

  const pool = Array.isArray(EUROPE_TEAMS) ? EUROPE_TEAMS : [];
  const teams = [{ name: game.club.name, isPlayer: true, eliminated: false, points: 0, gf: 0, gc: 0 }];
  [...pool]
    .sort(() => Math.random() - 0.5)
    .slice(0, 7)
    .forEach((t) => teams.push({ name: t, isPlayer: false, eliminated: false, points: 0, gf: 0, gc: 0 }));

  game.europe = { teams, stage: 1, matches: [], champion: null };
  game.europeStage = 1;
}

function playEuropeRound() {
  if (!game?.europe || game.europe.champion) return;

  if (game.europeStage <= 7) {
    const act = game.europe.teams.filter((t) => !t.eliminated);
    const sh = [...act].sort(() => Math.random() - 0.5);
    const ms = [];

    for (let i = 0; i < sh.length - 1; i += 2) {
      const a = sh[i];
      const b = sh[i + 1];
      const ga = randInt(0, 4);
      const gb = randInt(0, 4);
      a.gf += ga;
      a.gc += gb;
      b.gf += gb;
      b.gc += ga;
      if (ga > gb) a.points += 3;
      else if (gb > ga) b.points += 3;
      else {
        a.points++;
        b.points++;
      }
      ms.push({ a: a.name, b: b.name, ga, gb, winner: ga > gb ? a.name : gb > ga ? b.name : 'draw' });
    }

    game.europe.matches = ms;
    game.europeStage++;

    if (game.europeStage > 7) {
      const q = [...game.europe.teams].sort((a, b) => b.points - a.points).slice(0, 4);
      game.europe.teams.forEach((t) => {
        if (!q.includes(t)) t.eliminated = true;
      });
      notify(`🌍 Europa: ${q.length} clasificados`, 'warn');
    }
  } else {
    const act = game.europe.teams.filter((t) => !t.eliminated);
    if (act.length < 2) {
      game.europe.champion = act[0]?.name || 'Ninguno';
      return;
    }

    const sh = [...act].sort(() => Math.random() - 0.5);
    const ms = [];

    for (let i = 0; i < sh.length - 1; i += 2) {
      const a = sh[i];
      const b = sh[i + 1];
      const ga = randInt(0, 3);
      const gb = randInt(0, 3);
      const w = ga > gb ? a : gb > ga ? b : (Math.random() < 0.5 ? a : b);
      const l = w === a ? b : a;
      l.eliminated = true;
      ms.push({ a: a.name, b: b.name, ga, gb, winner: w.name });

      if (l.isPlayer) {
        notify('❌ Eliminado de Europa', 'error');
        addLog('🌍 Eliminado de Europa');
      }
      if (w.isPlayer) {
        notify('✅ Pasas de ronda en Europa', 'success');
        addLog('🌍 Europa: pasas de ronda');
      }
    }

    game.europe.matches = ms;
    const rem = game.europe.teams.filter((t) => !t.eliminated);
    if (rem.length === 1) {
      game.europe.champion = rem[0].name;
      if (rem[0].isPlayer) {
        game.stats.europeanTitles++;
        game.trophies.push({ icon: '🌍', name: 'Champions Glory', season: game.season, type: 'gold' });
        game.reputation += 50;
        game.personalMoney += 500000;
        notify('🌍 ¡CAMPEÓN DE LA CHAMPIONS GLORY!', 'trophy');
        addLog('🌍 ¡Campeón de Europa!');
      }
    }
  }
}