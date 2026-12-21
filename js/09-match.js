/* =========================================================
   FÚTBOL GLORY v7 - 09 · Narración y simulación de partidos
   ========================================================= */

function generateNarration(playerTeam, opponent, gf, gc, isHome){
  const events = [];
  const totalGoals = gf + gc;
  const minutes = [];
  for(let i=0;i<totalGoals;i++){
    let m;
    let guard = 0;
    do { m = randInt(1,90); guard++; } while(minutes.includes(m) && guard<30);
    minutes.push(m);
  }
  minutes.sort((a,b)=>a-b);
  let gfLeft = gf, gcLeft = gc;
  const scorers = game.squad.filter(p=>p.injured===0 && p.suspended===0 && p.pos!=='POR');
  const opponentScorers = EVENT_TEXTS.opponentScorers || ['delantero rival','extremo rival','centrocampista rival','defensa rival'];
  minutes.forEach(m=>{
    const isPlayerGoal = Math.random() < (gfLeft / (gfLeft + gcLeft || 1));
    if(isPlayerGoal && gfLeft>0){
      gfLeft--;
      const scorer = scorers.length>0 ? pick(scorers) : null;
      const txt = pick(EVENT_TEXTS.goalTemplates || ['Gol de {player} al {min}\'']).replace('{player}', scorer?scorer.name:'tu equipo').replace('{min}', m);
      events.push({ min:m, icon:'⚽', text:txt });
    } else if(gcLeft>0){
      gcLeft--;
      events.push({ min:m, icon:'⚽', text:`Gol de ${pick(opponentScorers)} (${opponent})` });
    }
  });
  if(Math.random() < 0.15) events.push({ min:randInt(20,80), icon:'🟨', text:pick(EVENT_TEXTS.yellowTemplates || ['Amarilla para un jugador de tu equipo']) });
  if(Math.random() < 0.08) events.push({ min:randInt(50,85), icon:'🟥', text:pick(EVENT_TEXTS.redTemplates || ['¡Roja directa! Tu equipo juega con 10']) });
  if(Math.random() < 0.10) events.push({ min:randInt(30,75), icon:'🧤', text:pick(EVENT_TEXTS.saveTemplates || ['Paradón del portero']) });
  if(Math.random() < 0.06) events.push({ min:randInt(60,90), icon:'🤕', text:pick(EVENT_TEXTS.injuryTemplates || ['Un jugador tuyo se retira lesionado']) });
  events.sort((a,b)=>a.min-b.min);
  return events;
}
function assignGoalsToPlayers(gf){
  if(gf <= 0 || !game.squad) return;
  const scorers = game.squad.filter(p=>p.injured===0 && p.suspended===0 && p.pos!=='POR');
  if(scorers.length===0) return;
  for(let i=0;i<gf;i++){
    const scorer = pick(scorers);
    scorer.goals = (scorer.goals||0) + 1;
  }
}

function getTacticModifiers(){
  const formation = FORMATIONS.find(f=>f.id===game.formation) || FORMATIONS[0];
  const style = STYLES.find(s=>s.id===game.style) || STYLES[1];
  let atk = formation.atk, def = formation.def;
  if(style.id==='offensive'){ atk *= 1.10; def *= 0.90; }
  else if(style.id==='defensive'){ atk *= 0.90; def *= 1.10; }
  return { atk, def };
}
function simulateMatchday(){
  if(game.matchday >= game.totalMatchdays) return null;
  game.matchday++;
  const table = game.leagueTable;
  const playerTeam = table.find(t=>t.isPlayer);
  const indices = table.map((_,i)=>i).sort(()=>Math.random()-.5);
  const results = [];
  const tactics = getTacticModifiers();
  for(let i=0;i<indices.length-1;i+=2){
    const a = table[indices[i]], b = table[indices[i+1]];
    let ga, gb;
    if(a.isPlayer || b.isPlayer){
      const squadStr = getSquadStrength();
      const bonus = (squadStr - 50) / 10;
      const weatherMod = game.weather==='rainy'?-1:game.weather==='hot'?-1:0;
      if(a.isPlayer){
        ga = randInt(0, Math.max(0,Math.round((3+bonus)*tactics.atk + weatherMod)));
        gb = randInt(0, Math.max(0,Math.round(3*tactics.def)));
      } else {
        gb = randInt(0, Math.max(0,Math.round((3+bonus)*tactics.atk + weatherMod)));
        ga = randInt(0, Math.max(0,Math.round(3*tactics.def)));
      }
    } else {
      ga = randInt(0,4); gb = randInt(0,4);
    }
    applyMatchResult(a,b,ga,gb);
    results.push({a:a.name,b:b.name,ga,gb});
  }
  const playerResult = results.find(r=>r.a===playerTeam.name || r.b===playerTeam.name);
  if(playerResult){
    const isHome = playerResult.a === playerTeam.name;
    const gf = isHome ? playerResult.ga : playerResult.gb;
    const gc = isHome ? playerResult.gb : playerResult.ga;
    game.stats.matches++;
    game.stats.goalsFor += gf;
    game.stats.goalsAgainst += gc;
    let res;
    const mods = getDifficultyMods();
    if(gf>gc){ game.stats.wins++; res='win'; game.seasonOvrGain.matches += 0.10 * mods.ovrMult; }
    else if(gf===gc){ game.stats.draws++; res='draw'; game.seasonOvrGain.matches += 0.025 * mods.ovrMult; }
    else { game.stats.losses++; res='loss'; game.seasonOvrGain.matches -= 0.05 * mods.ovrMult; }
    game.seasonOvrGain.matches = clamp(game.seasonOvrGain.matches, -99, 3);
    assignGoalsToPlayers(gf);
    const narration = generateNarration(playerTeam.name, isHome?playerResult.b:playerResult.a, gf, gc, isHome);
    game.lastNarration = { gf, gc, res, opponent: isHome ? playerResult.b : playerResult.a, isHome, events:narration };
    updateClubMood(res, isHome, gf, gc);
    const opponentName = isHome ? playerResult.b : playerResult.a;
    if(opponentName === game.rivalClub){
      game.rivalMatchPlayed = true;
      if(res==='win'){
        game.teamSpirit = clamp(game.teamSpirit + 8, 0, 100);
        game.fanHappiness = clamp(game.fanHappiness + 8, 0, 100);
        game.stats.derbyWins++;
        game.stats.derbyStreak++;
        notify('🔥 ¡Victoria en el derbi! +8 Moral y Afición','success');
        addLog('🔥 Victoria en el derbi.');
        if(game.stats.derbyStreak >= 3){
          notify('🏆 ¡3 derbis seguidos ganados! Logro desbloqueado','trophy');
        }
      } else if(res==='loss'){
        game.teamSpirit = clamp(game.teamSpirit - 5, 0, 100);
        game.fanHappiness = clamp(game.fanHappiness - 5, 0, 100);
        game.stats.derbyStreak = 0;
        notify('😞 Derrota en el derbi','error');
      }
    }
    rollInjuriesAndSuspensions();
    game.lastJornadaSummary = {
      matchday: game.matchday,
      result: res,
      gf, gc,
      opponent: opponentName,
      isHome,
      position: getPlayerPosition(),
      goals: narration.filter(e=>e.icon==='⚽').length
    };
    return { gf, gc, res, opponent: opponentName, isHome };
  }
  return null;
}
function rollInjuriesAndSuspensions(){
  const mods = getDifficultyMods();
  if(Math.random() < 0.10 * mods.injuryMult){
    const healthy = game.squad.filter(p=>p.injured===0 && p.suspended===0);
    if(healthy.length>0){
      const p = pick(healthy);
      const r = Math.random();
      let type, weeks;
      if(r<0.6){ type='leve'; weeks=randInt(1,2); }
      else if(r<0.9){ type='grave'; weeks=randInt(3,5); }
      else { type='gravísima'; weeks=randInt(6,10); }
      p.injured = weeks; p.injuryType = type;
      notify(`🤕 ${p.name} se lesiona (${type}, ${weeks} jornadas)`,'error');
      addLog(`🤕 ${p.name} lesionado ${type} (${weeks} jornadas)`);
    }
  }
  if(Math.random() < 0.08 * mods.injuryMult){
    const healthy = game.squad.filter(p=>p.injured===0 && p.suspended===0);
    if(healthy.length>0){
      const p = pick(healthy);
      p.suspended = randInt(1,2);
      notify(`🟥 ${p.name} sancionado (${p.suspended} jornadas)`,'warn');
      addLog(`🟥 ${p.name} sancionado ${p.suspended} jornadas`);
    }
  }
  game.squad.forEach(p=>{
    if(p.injured>0) p.injured--;
    if(p.suspended>0) p.suspended--;
    p.mood = clamp(p.mood - 1, 0, 100);
  });
}
function updateClubMood(res, isHome, gf, gc){
  if(res==='win'){
    game.teamSpirit = clamp(game.teamSpirit + 3, 0, 100);
    game.fanHappiness = clamp(game.fanHappiness + 2, 0, 100);
    game.presidentRelation = clamp(game.presidentRelation + 1, 0, 100);
    game.squad.forEach(p=>{ p.mood = clamp(p.mood + 4, 0, 100); });
  } else if(res==='draw'){
    game.teamSpirit = clamp(game.teamSpirit + 1, 0, 100);
    game.squad.forEach(p=>{ p.mood = clamp(p.mood + 1, 0, 100); });
  } else {
    game.teamSpirit = clamp(game.teamSpirit - 3, 0, 100);
    game.fanHappiness = clamp(game.fanHappiness - 2, 0, 100);
    game.presidentRelation = clamp(game.presidentRelation - 2, 0, 100);
    game.squad.forEach(p=>{ p.mood = clamp(p.mood - 4, 0, 100); });
  }
  if(Math.random() < 0.08 && !game.presidentMessage){
    triggerPresidentEvent();
  }
}
function triggerPresidentEvent(){
  const rel = game.presidentRelation;
  const pos = getPlayerPosition();
  const total = game.leagueTable.length;
  const positive = EVENT_TEXTS.presidentPositive || ['Muy bien, sigue así.'];
  const negative = EVENT_TEXTS.presidentNegative || ['Muy mal, si no mejoras estás fuera.'];
  if(rel >= 70 || pos <= 3){
    const text = pick(positive);
    game.presidentMessage = { text, positive:true };
    game.activeChallenge = { text, type:'top2', season:game.season };
    addLog(`🏛️ Presidente: "${text}"`);
    notify('🏛️ El presidente te lanza un reto','warn');
  } else if(rel <= 35 || pos >= total-3){
    const text = pick(negative);
    game.presidentMessage = { text, positive:false };
    game.activeChallenge = { text, type:'survive', season:game.season };
    addLog(`🏛️ Presidente: "${text}"`);
    notify('🏛️ El presidente está descontento','error');
  }
}
function applyMatchResult(a,b,ga,gb){
  a.pj++; b.pj++;
  a.gf+=ga; a.gc+=gb; b.gf+=gb; b.gc+=ga;
  if(ga>gb){ a.pg++; a.pts+=3; b.pp++; }
  else if(ga<gb){ b.pg++; b.pts+=3; a.pp++; }
  else { a.pe++; b.pe++; a.pts++; b.pts++; }
}
function getPlayerPosition(){
  const sorted = [...game.leagueTable].sort((a,b)=>{
    if(b.pts!==a.pts) return b.pts-a.pts;
    const dgA = a.gf-a.gc, dgB = b.gf-b.gc;
    if(dgB!==dgA) return dgB-dgA;
    return b.gf-a.gf;
  });
  const idx = sorted.findIndex(t=>t.isPlayer);
  return idx+1;
}