/* =========================================================
   FÚTBOL GLORY v7 - 08 · Tabla de liga, Copa del Rey y Europa
   ========================================================= */

function generateLeagueTable(){
  const teams = [];
  teams.push({ name:game.club.name, isPlayer:true, color:game.club.color });
  let otherClubs;
  if(game.isYouth){
    const lvl = AMISTAR_LEVELS[game.amistarLevel-1];
    const clubs = game.amistarClubs || lvl.clubs;
    otherClubs = clubs.filter(c=>c!==game.club.name);
  } else {
    const leagueData = LEAGUES.find(l=>l.id===game.league.id);
    if(leagueData.teams_by_group && game.league.group && leagueData.teams_by_group[game.league.group]){
      otherClubs = leagueData.teams_by_group[game.league.group].filter(c=>c!==game.club.name);
    } else {
      otherClubs = leagueData.clubs.filter(c=>c!==game.club.name);
    }
  }
  const numTeams = Math.min(18, otherClubs.length+1);
  const shuffled = [...otherClubs].sort(()=>Math.random()-.5);
  for(let i=0;i<numTeams-1;i++){
    teams.push({ name:shuffled[i], isPlayer:false, color:CLUB_COLORS[shuffled[i]]||pick(['#4488ff','#ff8800','#aa44ff','#ff4488','#44ffaa']) });
  }
  game.leagueTable = teams.map(t=>({
    name:t.name, isPlayer:t.isPlayer, color:t.color,
    pj:0, pg:0, pe:0, pp:0, gf:0, gc:0, pts:0
  }));
  game.matchday = 0;
  game.totalMatchdays = 38;
  game.seasonDecisions = { start:false, winter:false, final:false, extra:false };
  game.seasonOvrGain = { matches:0, decisions:0, objectives:0 };
  game.seasonStartOvr = game.ovr;
  game.lastMatchResult = null;
  game.lastNarration = null;
  game.lastJornadaSummary = null;
  game.activeChallenge = null;
  game.trainingThisSeason = {};
  game.rivalMatchPlayed = false;
  game.weather = pick(['sunny','rainy','cold','hot']);
  game.eventQueue = [];
  game.midseasonPending = false;
  game.midseasonResolved = false;
}

/* ===== COPA ===== */
function generateCup(){
  const teams = [];
  teams.push({ name:game.club.name, isPlayer:true, eliminated:false });
  const leagueData = LEAGUES.find(l=>l.id===game.league.id);
  let others = [];
  if(leagueData){
    if(leagueData.teams_by_group && game.league.group && leagueData.teams_by_group[game.league.group]){
      others = leagueData.teams_by_group[game.league.group];
    } else {
      others = leagueData.clubs;
    }
  }
  others = others.filter(c=>c!==game.club.name && !c.includes(' B'));
  const shuffled = [...others].sort(()=>Math.random()-.5).slice(0,15);
  shuffled.forEach(c=>teams.push({ name:c, isPlayer:false, eliminated:false }));
  game.cup = { teams, round:1, matches:[], champion:null };
  game.cupRound = 1;
}
function playCupRound(){
  if(!game.cup || game.cup.champion) return;
  const active = game.cup.teams.filter(t=>!t.eliminated);
  if(active.length < 2) return;
  const shuffled = [...active].sort(()=>Math.random()-.5);
  const matches = [];
  for(let i=0;i<shuffled.length-1;i+=2){
    const a = shuffled[i], b = shuffled[i+1];
    const ga = randInt(0,3), gb = randInt(0,3);
    let winner;
    if(ga>gb) winner = a;
    else if(gb>ga) winner = b;
    else winner = Math.random()<0.5?a:b;
    const loser = winner===a?b:a;
    loser.eliminated = true;
    matches.push({ a:a.name, b:b.name, ga, gb, winner:winner.name });
    if(loser.isPlayer){
      notify(`❌ Eliminado de la Copa en ronda ${game.cup.round}`,'error');
      addLog(`🏆 Eliminado de la Copa del Rey en ronda ${game.cup.round}`);
    }
    if(winner.isPlayer){
      notify(`✅ Pasas de ronda en la Copa`,'success');
      addLog(`🏆 Copa: pasas a la siguiente ronda`);
    }
  }
  game.cup.matches = matches;
  game.cup.round++;
  const remaining = game.cup.teams.filter(t=>!t.eliminated);
  if(remaining.length === 1){
    game.cup.champion = remaining[0].name;
    if(remaining[0].isPlayer){
      game.stats.cups++;
      game.trophies.push({ icon:'🏆', name:'Copa del Rey', season:game.season, type:'gold' });
      game.reputation += 30;
      game.personalMoney += 100000;
      notify('🏆 ¡CAMPEÓN DE LA COPA DEL REY! +30 reputación +100K€','trophy');
      addLog('🏆 ¡Campeón de la Copa del Rey!');
    } else {
      addLog(`🏆 Copa: campeón ${remaining[0].name}`);
    }
  }
}

/* ===== EUROPA ===== */
function generateEurope(){
  if(game.isYouth || getLeagueLevel(game.league.id) !== 5) return;
  const teams = [];
  teams.push({ name:game.club.name, isPlayer:true, eliminated:false, points:0, gf:0, gc:0 });
  const shuffled = [...EUROPE_TEAMS].sort(()=>Math.random()-.5).slice(0,7);
  shuffled.forEach(t=>teams.push({ name:t, isPlayer:false, eliminated:false, points:0, gf:0, gc:0 }));
  game.europe = { teams, stage:1, matches:[], champion:null };
  game.europeStage = 1;
}
function playEuropeRound(){
  if(!game.europe || game.europe.champion) return;
  if(game.europeStage <= 7){
    const active = game.europe.teams.filter(t=>!t.eliminated);
    const shuffled = [...active].sort(()=>Math.random()-.5);
    const matches = [];
    for(let i=0;i<shuffled.length-1;i+=2){
      const a = shuffled[i], b = shuffled[i+1];
      const ga = randInt(0,4), gb = randInt(0,4);
      a.gf+=ga; a.gc+=gb; b.gf+=gb; b.gc+=ga;
      if(ga>gb){ a.points+=3; } else if(gb>ga){ b.points+=3; } else { a.points++; b.points++; }
      matches.push({ a:a.name, b:b.name, ga, gb, winner:ga>gb?a.name:gb>ga?b.name:'draw' });
    }
    game.europe.matches = matches;
    game.europeStage++;
    if(game.europeStage > 7){
      const sorted = [...game.europe.teams].sort((a,b)=>b.points-a.points);
      const qualified = sorted.slice(0,4);
      game.europe.teams.forEach(t=>{ if(!qualified.includes(t)) t.eliminated = true; });
      notify(`🌍 Europa: ${qualified.length} equipos clasificados para eliminatorias`,'warn');
    }
  } else {
    const active = game.europe.teams.filter(t=>!t.eliminated);
    if(active.length < 2){ game.europe.champion = active[0]?.name || 'Ninguno'; return; }
    const shuffled = [...active].sort(()=>Math.random()-.5);
    const matches = [];
    for(let i=0;i<shuffled.length-1;i+=2){
      const a = shuffled[i], b = shuffled[i+1];
      const ga = randInt(0,3), gb = randInt(0,3);
      let winner;
      if(ga>gb) winner = a;
      else if(gb>ga) winner = b;
      else winner = Math.random()<0.5?a:b;
      const loser = winner===a?b:a;
      loser.eliminated = true;
      matches.push({ a:a.name, b:b.name, ga, gb, winner:winner.name });
      if(loser.isPlayer){
        notify(`❌ Eliminado de Europa`,'error');
        addLog(`🌍 Eliminado de Europa`);
      }
      if(winner.isPlayer){
        notify(`✅ Pasas de ronda en Europa`,'success');
        addLog(`🌍 Europa: pasas a la siguiente ronda`);
      }
    }
    game.europe.matches = matches;
    const remaining = game.europe.teams.filter(t=>!t.eliminated);
    if(remaining.length === 1){
      game.europe.champion = remaining[0].name;
      if(remaining[0].isPlayer){
        game.stats.europeanTitles++;
        game.trophies.push({ icon:'🌍', name:'Champions Glory', season:game.season, type:'gold' });
        game.reputation += 50;
        game.personalMoney += 500000;
        notify('🌍 ¡CAMPEÓN DE LA CHAMPIONS GLORY! +50 reputación +500K€','trophy');
        addLog('🌍 ¡Campeón de la Champions Glory!');
      } else {
        addLog(`🌍 Europa: campeón ${remaining[0].name}`);
      }
    }
  }
}