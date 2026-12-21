/* =========================================================
   FÚTBOL GLORY v7 - 11 · Rueda de prensa, rumores, ofertas
   externas, cola de eventos y acciones de juego
   ========================================================= */

function enqueueEvent(event){
  if(!game.eventQueue) game.eventQueue = [];
  game.eventQueue.push(event);
}
function maybeGenerateRandomEvent(){
  if(game.eventQueue.length >= 2) return;
  if(Math.random() > 0.15) return;
  const types = ['press', 'rumor'];
  const type = pick(types);
  if(type === 'press' && !game.pressConference && game.matchday > 5 && game.matchday < 35){
    game.pressConference = { question: pick(EVENT_TEXTS.pressQuestions || ['¿Cómo afronta el próximo partido?']) };
  } else if(type === 'rumor' && game.rumors.length < 2){
    const rumors = EVENT_TEXTS.rumors || ['El Madrid sigue a tu delantero'];
    game.rumors.push({ text: pick(rumors), resolved:false });
  }
}
function maybeTriggerExternalOffer(){
  if(game.externalOffer) return;
  if(game.matchday < 10 || game.matchday > 35) return;
  if(Math.random() > 0.04) return;
  const ovr = game.ovr;
  const rep = game.reputation;
  if(ovr < 30 || rep < 20) return;
  const currentLevel = getLeagueLevel(game.league.id);
  let targetLevel;
  if(ovr >= 70) targetLevel = 4;
  else if(ovr >= 50) targetLevel = 3;
  else if(ovr >= 35) targetLevel = 2;
  else targetLevel = 1;
  if(targetLevel <= currentLevel) return;
  const targetLeague = getLeagueByLevel(targetLevel);
  if(!targetLeague) return;
  if(!canTrainLeague(targetLeague.id)) return;
  const club = pick(targetLeague.clubs.filter(c=>c!==game.club.name && !game.presidency[c]));
  if(!club) return;
  const mods = getDifficultyMods();
  const salaryMult = (1.15 + rand(0,0.3)) * mods.salaryMult;
  let salary = Math.round(game.stats.salary * salaryMult);
  const maxSal = getMaxSalaryForClub(club);
  if(salary > maxSal) salary = maxSal;
  game.externalOffer = {
    club, league:targetLeague, salary,
    duration:2, role:'Primer Entrenador',
    desc:`Un club de ${targetLeague.name} quiere contar contigo.`
  };
  notify('📩 ¡Oferta externa recibida!','warn');
  addLog(`📩 Oferta externa de ${club} (${targetLeague.name})`);
}
function acceptExternalOffer(){
  const o = game.externalOffer;
  if(!canTrainLeague(o.league.id)){
    notify('No puedes aceptar esa oferta por la restricción de entrenador','error');
    game.externalOffer = null;
    renderCareer();
    return;
  }
  game.club = { name:o.club, color:CLUB_COLORS[o.club]||'#00ff88', role:o.role };
  game.league = { id:o.league.id, name:o.league.name, group:pick(o.league.groups), isAmistar:false };
  game.isYouth = false;
  game.stats.salary = o.salary;
  game.contractRemaining = o.duration;
  game.contractTotal = o.duration;
  game.rivalClub = o.league.clubs.find(c=>c!==o.club);
  game.squad = generateSquad();
  game.sponsors = generateSponsors();
  game.externalOffer = null;
  game.pendingRenewal = false;
  addLog(`📩 Aceptaste oferta de ${o.club} (${o.league.name})`);
  notify(`¡Nuevo club: ${o.club}!`,'success');
  generateLeagueTable();
  generateCup();
  generateObjective();
  renderCareer();
}
function rejectExternalOffer(){
  game.externalOffer = null;
  game.presidentRelation = clamp(game.presidentRelation + 8, 0, 100);
  addLog('📩 Rechazaste oferta externa. Relación con presidente +8');
  notify('Oferta rechazada. Relación con presidente +8','success');
  renderCareer();
}
function answerPress(type){
  if(type==='confident'){
    game.teamSpirit = clamp(game.teamSpirit + 5, 0, 100);
    game.presidentRelation = clamp(game.presidentRelation - 2, 0, 100);
    notify('💪 "Vamos a por todas"','success');
  } else if(type==='humble'){
    game.presidentRelation = clamp(game.presidentRelation + 3, 0, 100);
    game.fanHappiness = clamp(game.fanHappiness + 2, 0, 100);
    notify('🙏 "Respetamos al rival"','success');
  }
  game.pressConference = null;
  addLog('📰 Rueda de prensa respondida');
  renderCareer();
}
function resolveRumor(confirm){
  const rumor = game.rumors.find(r=>!r.resolved);
  if(!rumor) return;
  if(confirm){
    game.reputation += 3;
    game.squad.forEach(p=>{ p.mood = clamp(p.mood - 2, 0, 100); });
    notify('📰 Rumor confirmado','success');
  } else {
    game.presidentRelation = clamp(game.presidentRelation + 2, 0, 100);
    notify('📰 Rumor desmentido','success');
  }
  rumor.resolved = true;
  game.rumors = game.rumors.filter(r=>!r.resolved);
  renderCareer();
}
function resolveEvent(){
  game.eventQueue.shift();
  renderCareer();
}

/* ===== JUGAR JORNADA ===== */
function playMatchday(){
  if(game.eventQueue.length > 0){ renderCareer(); return; }
  if(game.rumors.length > 0 && !game.rumors[0].resolved){ renderCareer(); return; }
  if(game.matchday === 10 && !game.midseasonResolved && !game.midseasonPending){
    game.midseasonPending = true;
    renderCareer();
    return;
  }
  if(!game.pressConference && Math.random() < 0.15 && game.matchday > 5 && game.matchday < 35){
    const questions = EVENT_TEXTS.pressQuestions || [
      '¿Cómo afronta el próximo partido?',
      '¿Hay presión por los resultados?'
    ];
    game.pressConference = { question: pick(questions) };
    renderCareer();
    return;
  }
  const res = simulateMatchday();
  if(res){
    game.lastMatchResult = res;
    addLog(`⚽ Jornada ${game.matchday}: ${res.isHome?game.club.name+' '+res.gf+'-'+res.gc+' '+res.opponent:res.opponent+' '+res.gc+'-'+res.gf+' '+game.club.name} (${res.res==='win'?'Victoria':res.res==='draw'?'Empate':'Derrota'})`);
    const salJornada = Math.round(game.stats.salary/38);
    game.personalMoney += salJornada;
    game.stats.totalSalaryEarned += salJornada;
    let passive = 0;
    game.properties.forEach(p=>{ passive += Math.round(p.income/38); });
    if(passive > 0) game.personalMoney += passive;
    let sponsorIncome = 0;
    game.sponsors.forEach(s=>{ if(s.signed) sponsorIncome += Math.round(s.income/38); });
    game.lastSponsorIncome = sponsorIncome;
    game.clubBudget += sponsorIncome;
    const ticketIncome = Math.round(game.clubStadium.capacity * 10 * (game.fanHappiness/100));
    game.lastTicketIncome = ticketIncome;
    game.clubBudget += ticketIncome;
    if(game.bank > 0){
      const interest = Math.round(game.bank * 0.02 / 38);
      game.personalMoney += interest;
    }
    if(game.club) updateBourseHistory(res.res === 'win' ? 1 : res.res === 'loss' ? -1 : 0);
    applySeasonConsequences();
    maybeTriggerExternalOffer();
    maybeGenerateRandomEvent();
    if(game.presidentMessage){ notify(`🏛️ Presidente: "${game.presidentMessage.text}"`, game.presidentMessage.positive?'success':'error'); game.presidentMessage = null; }
    checkAchievements();
    renderCareer();
  }
}
function simulateUntilEvent(){
  let guard = 0;
  while(game.matchday < game.totalMatchdays && guard < 100){
    guard++;
    if(game.matchday === 0 && !game.seasonDecisions.start) break;
    if(game.matchday === 10 && !game.midseasonResolved && !game.midseasonPending) break;
    if(game.matchday === 19 && !game.seasonDecisions.winter) break;
    if(game.matchday >= 34 && game.matchday < 38 && !game.seasonDecisions.extra){
      const pos = getPlayerPosition();
      const total = game.leagueTable.length;
      if(pos <= 2 || pos >= total-2) break;
    }
    if(game.matchday >= game.totalMatchdays) break;
    if(game.externalOffer) break;
    if(game.pressConference) break;
    if(game.eventQueue.length > 0) break;
    if(game.rumors.some(r=>!r.resolved)) break;
    const res = simulateMatchday();
    if(res){
      game.lastMatchResult = res;
      const salJornada = Math.round(game.stats.salary/38);
      game.personalMoney += salJornada;
      game.stats.totalSalaryEarned += salJornada;
      let passive = 0;
      game.properties.forEach(p=>{ passive += Math.round(p.income/38); });
      if(passive > 0) game.personalMoney += passive;
      let sponsorIncome = 0;
      game.sponsors.forEach(s=>{ if(s.signed) sponsorIncome += Math.round(s.income/38); });
      game.clubBudget += sponsorIncome;
      const ticketIncome = Math.round(game.clubStadium.capacity * 10 * (game.fanHappiness/100));
      game.clubBudget += ticketIncome;
      if(game.bank > 0){
        const interest = Math.round(game.bank * 0.02 / 38);
        game.personalMoney += interest;
      }
      if(game.club) updateBourseHistory(res.res === 'win' ? 1 : res.res === 'loss' ? -1 : 0);
      applySeasonConsequences();
      maybeTriggerExternalOffer();
      maybeGenerateRandomEvent();
    }
  }
  checkAchievements();
  renderCareer();
}
function updateBourseHistory(delta){
  if(!game.bourseHistory) game.bourseHistory = {};
  const club = game.club.name;
  game.bourseHistory[club] = clamp((game.bourseHistory[club]||0) + delta, -5, 10);
}