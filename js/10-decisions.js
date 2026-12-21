/* =========================================================
   FÚTBOL GLORY v7 - 10 · Decisiones de temporada, consecuencias
   encadenadas y evento de mitad de temporada
   ========================================================= */

/* ===== CONSECUENCIAS ENCADENADAS ===== */
function addConsequence(type, data){
  if(!game.consequences) game.consequences = [];
  game.consequences.push({ type, ...data, season: game.season, resolved: false });
}
function getActiveConsequences(){
  if(!game.consequences) return [];
  return game.consequences.filter(c=>!c.resolved);
}
function applySeasonConsequences(){
  const active = getActiveConsequences();
  active.forEach(c=>{
    if(c.type === 'extra_income' && game.matchday === c.triggerMatchday){
      game.personalMoney += c.amount;
      game.clubBudget += c.amount;
      notify(`💼 Consecuencia: +${fmtMoney(c.amount)} por "${c.label}"`, 'money');
      addLog(`💼 Consecuencia: +${fmtMoney(c.amount)} (${c.label})`);
      c.resolved = true;
    }
    if(c.type === 'extra_cost' && game.matchday === c.triggerMatchday){
      game.clubBudget = Math.max(0, game.clubBudget - c.amount);
      notify(`💸 Consecuencia: −${fmtMoney(c.amount)} por "${c.label}"`, 'error');
      addLog(`💸 Consecuencia: −${fmtMoney(c.amount)} (${c.label})`);
      c.resolved = true;
    }
    if(c.type === 'fan_drop' && game.matchday === c.triggerMatchday){
      game.fanHappiness = clamp(game.fanHappiness - c.amount, 0, 100);
      notify(`👥 La afición protesta: −${c.amount} afición`, 'warn');
      c.resolved = true;
    }
    if(c.type === 'fan_boost' && game.matchday === c.triggerMatchday){
      game.fanHappiness = clamp(game.fanHappiness + c.amount, 0, 100);
      notify(`👥 La afición se ilusiona: +${c.amount} afición`, 'success');
      c.resolved = true;
    }
    if(c.type === 'player_injury_risk' && game.matchday === c.triggerMatchday){
      if(Math.random() < c.probability){
        const healthy = game.squad.filter(p=>p.injured===0 && p.suspended===0);
        if(healthy.length>0){
          const p = pick(healthy);
          p.injured = randInt(2,5);
          notify(`🤕 Consecuencia: ${p.name} se lesiona (${p.injured} jornadas)`, 'error');
          addLog(`🤕 Consecuencia: ${p.name} lesionado`);
        }
      }
      c.resolved = true;
    }
    if(c.type === 'player_mood' && game.matchday === c.triggerMatchday){
      game.squad.forEach(p=>{ p.mood = clamp(p.mood + c.amount, 0, 100); });
      notify(`💬 Moral del equipo: ${c.amount>0?'+':''}${c.amount}`, c.amount>0?'success':'warn');
      c.resolved = true;
    }
  });
}
function computeSuccess(atributo, base=50){
  const val = game.attributes[atributo] || 15;
  return clamp(base + (val - 15) * 2, 20, 95);
}

/* ===== DECISIONES ===== */
function doStartDecision(type){
  game.seasonDecisions.start = true;
  const roll = Math.random()*100;
  let msg = '', success = true;
  if(type==='youth_focus'){
    if(roll < computeSuccess('scouting', 60)){
      game.attributes.scouting += 4; game.attributes.motivation += 2; game.ovr += 0.5;
      addConsequence('extra_income', { triggerMatchday: 20, amount: 15000, label: 'juvenil prometedor' });
      msg = '🌱 Un juvenil brilla en pretemporada. +4 Ojeo, +2 Motivación, +0.5 OVR. +15K€ extra en jornada 20.';
    } else {
      game.attributes.scouting += 2;
      game.teamSpirit = clamp(game.teamSpirit - 2, 0, 100);
      msg = '🌱 La cantera no da frutos. +2 Ojeo, −2 moral.';
      success = false;
    }
  } else if(type==='youth_tactics'){
    game.attributes.tactics += 4; game.attributes.finance += 2; game.ovr += 0.5;
    game.fanHappiness = clamp(game.fanHappiness - 2, 0, 100);
    msg = '📋 Enfoque táctico. +4 Táctica, +2 Finanzas, +0.5 OVR, −2 afición.';
  } else if(type==='youth_physical'){
    if(roll < computeSuccess('motivation', 55)){
      game.attributes.motivation += 4; game.attributes.negotiation += 2; game.ovr += 0.5;
      addConsequence('player_injury_risk', { triggerMatchday: 8, probability: 0.25, label: 'sobrecarga física' });
      msg = '💪 Preparación física perfecta. +4 Motivación, +2 Negociación, +0.5 OVR. Riesgo de lesión en jornada 8.';
    } else {
      game.teamSpirit = clamp(game.teamSpirit - 5, 0, 100);
      addConsequence('player_injury_risk', { triggerMatchday: 8, probability: 0.4, label: 'sobrecarga física' });
      msg = '💪 Sobrecarga muscular en el equipo. −5 moral y riesgo de lesión.';
      success = false;
    }
  } else if(type==='youth_rest'){
    game.attributes.finance += 5;
    msg = '😴 Ahorraste esfuerzos. +5 Finanzas.';
  } else if(type==='veteran'){
    if(roll < computeSuccess('negotiation', 55)){
      game.attributes.negotiation += 2; game.ovr += 0.5; game.clubBudget = Math.max(0, game.clubBudget - 10000);
      addConsequence('extra_cost', { triggerMatchday: 12, amount: 12000, label: 'salario veterano' });
      game.teamSpirit = clamp(game.teamSpirit - 3, 0, 100);
      msg = '👴 Fichaste un veterano que encaja perfecto. +2 Negociación, +0.5 OVR. −12K€ extra en jornada 12, −3 moral juvenil.';
    } else {
      game.clubBudget = Math.max(0, game.clubBudget - 10000);
      game.teamSpirit = clamp(game.teamSpirit - 3, 0, 100);
      msg = '👴 El veterano no se adapta. −3 moral, −10K€.';
      success = false;
    }
  } else if(type==='facilities'){
    if(roll < computeSuccess('finance', 55)){
      game.attributes.finance += 3; game.attributes.scouting += 2; game.ovr += 0.5; game.clubBudget = Math.max(0, game.clubBudget - 15000);
      game.teamSpirit = clamp(game.teamSpirit - 2, 0, 100);
      addConsequence('fan_boost', { triggerMatchday: 15, amount: 2, label: 'instalaciones' });
      msg = '🏗️ Instalaciones renovadas. +3 Finanzas, +2 Ojeo, +0.5 OVR. +2 afición en jornada 15.';
    } else {
      game.clubBudget = Math.max(0, game.clubBudget - 15000);
      msg = '🏗️ La reforma se retrasa. Solo −15K€.';
      success = false;
    }
  } else if(type==='assistant'){
    if(roll < computeSuccess('motivation', 55)){
      selectedProfile.weak.forEach(a=>{ game.attributes[a] = clamp(game.attributes[a]+8,10,99); });
      game.ovr += 0.5; game.clubBudget = Math.max(0, game.clubBudget - 10000);
      msg = '🤝 El asistente encaja perfecto. Debilidades +8, +0.5 OVR.';
    } else {
      game.clubBudget = Math.max(0, game.clubBudget - 10000);
      game.teamSpirit = clamp(game.teamSpirit - 4, 0, 100);
      msg = '🤝 El asistente no conecta con el vestuario. −4 moral, −10K€.';
      success = false;
    }
  } else {
    game.attributes.finance += 5;
    addConsequence('fan_drop', { triggerMatchday: 15, amount: 3, label: 'no invertir' });
    msg = '💰 Ahorraste todo. +5 Finanzas. −3 afición en jornada 15 si el equipo no está arriba.';
  }
  game.seasonOvrGain.decisions += success ? 0.5 : 0.25;
  game.seasonOvrGain.decisions = clamp(game.seasonOvrGain.decisions, -99, 2);
  addLog(msg);
  notify(msg, success ? 'success' : 'warn');
  renderCareer();
}
function doWinterDecision(type){
  game.seasonDecisions.winter = true;
  let msg = '';
  if(type==='reinforce'){
    game.ovr += 0.5; game.clubBudget = Math.max(0, game.clubBudget - 20000);
    game.fanHappiness = clamp(game.fanHappiness - 2, 0, 100);
    msg='💪 Reforzaste la plantilla. +0.5 OVR, −2 afición.';
  } else if(type==='sell'){
    game.ovr -= 0.5; game.clubBudget += 30000;
    game.presidentRelation = clamp(game.presidentRelation - 5, 0, 100);
    game.fanHappiness = clamp(game.fanHappiness - 4, 0, 100);
    msg='💸 Vendiste a tu mejor jugador. +30K€, −0.5 OVR, −5 presidente, −4 afición.';
  } else {
    game.attributes.motivation += 3; game.ovr += 0.25;
    msg='🧱 Mantuviste el bloque. +3 Motivación, +0.25 OVR.';
  }
  game.seasonOvrGain.decisions += type==='sell' ? -0.5 : type==='keep' ? 0.25 : 0.5;
  game.seasonOvrGain.decisions = clamp(game.seasonOvrGain.decisions, -99, 2);
  addLog(msg); notify(msg,'success'); renderCareer();
}
function doExtraDecision(type){
  game.seasonDecisions.extra = true;
  let msg = '';
  if(type==='risk'){
    if(Math.random() < 0.5 + (game.attributes.tactics-15)/200){ game.ovr += 3; msg='🎲 ¡Arriesgaste y salió bien! +3 OVR.'; notify(msg,'success'); }
    else { game.ovr -= 2; msg='🎲 Arriesgaste y salió mal... −2 OVR.'; notify(msg,'error'); }
  } else if(type==='conservative'){ game.ovr += 1; msg='🛡️ Jugaste conservador. +1 OVR.'; notify(msg,'success'); }
  else { game.attributes.motivation += 5; game.ovr += 1; msg='🔥 Charla épica. +5 Motivación, +1 OVR.'; notify(msg,'success'); }
  addLog(msg); renderCareer();
}
function doFinalDecision(type){
  game.seasonDecisions.final = true;
  let msg = '';
  if(type==='stadium'){ game.attributes.finance += 5; game.ovr += 0.5; game.reputation += 5; game.clubBudget = Math.max(0, game.clubBudget - 20000); msg='🏟️ Mejoraste el estadio.'; game.seasonOvrGain.decisions += 0.5; }
  else if(type==='squad'){ game.attributes.tactics += 3; game.ovr += 0.5; game.clubBudget = Math.max(0, game.clubBudget - 30000); msg='👥 Mejoraste la plantilla.'; game.seasonOvrGain.decisions += 0.5; }
  else { Object.keys(game.attributes).forEach(a=>game.attributes[a]=clamp(game.attributes[a]+2,10,99)); game.ovr += 1; game.clubBudget = Math.max(0, game.clubBudget - 40000); msg='📚 Formación del cuerpo técnico.'; game.seasonOvrGain.decisions += 1; }
  game.seasonOvrGain.decisions = clamp(game.seasonOvrGain.decisions, -99, 2);
  addLog(msg); notify(msg,'success'); renderCareer();
}

/* ===== EVENTO DE MITAD DE TEMPORADA ===== */
function handleMidseason(action){
  if(action==='face'){ game.reputation += 3; game.presidentRelation = clamp(game.presidentRelation - 2, 0, 100); notify('📰 Diste la cara','success'); }
  else if(action==='blame'){ game.fanHappiness = clamp(game.fanHappiness + 2, 0, 100); game.presidentRelation = clamp(game.presidentRelation - 5, 0, 100); notify('📰 Culpaste al arbitraje','warn'); }
  else if(action==='silence'){ notify('📰 Guardaste silencio','warn'); }
  else if(action==='meeting'){ game.teamSpirit = clamp(game.teamSpirit + 5, 0, 100); game.clubBudget = Math.max(0, game.clubBudget - 10000); notify('⚠️ Reunión de equipo','success'); }
  else if(action==='fine'){ game.teamSpirit = clamp(game.teamSpirit - 3, 0, 100); game.presidentRelation = clamp(game.presidentRelation + 2, 0, 100); notify('⚠️ Multaste a los dos','warn'); }
  else if(action==='ignore_crisis'){ game.teamSpirit = clamp(game.teamSpirit - 5, 0, 100); notify('⚠️ Ignoraste el conflicto','error'); }
  else if(action==='accept'){ game.clubBudget += 20000; game.reputation += 2; notify('🤝 Patrocinador aceptado','money'); }
  else if(action==='reject'){ game.presidentRelation = clamp(game.presidentRelation + 3, 0, 100); notify('🤝 Rechazaste al patrocinador','success'); }
  else if(action==='meet'){ game.fanHappiness = clamp(game.fanHappiness + 5, 0, 100); game.clubBudget = Math.max(0, game.clubBudget - 5000); notify('👥 Te reuniste con la afición','success'); }
  else if(action==='ignore_fan'){ game.fanHappiness = clamp(game.fanHappiness - 3, 0, 100); notify('👥 Ignoraste a la afición','error'); }
  game.midseasonResolved = true;
  game.midseasonPending = false;
  renderCareer();
}

/* ===== TEMPORADA COMPLETA ===== */
function renderSeasonSummary(){
  const pos = getPlayerPosition();
  const total = game.leagueTable.length;
  const level = getLeagueLevel(game.league.id);
  let outcome = '', bonusOvr = 0, promoted = false, relegated = false, champion = false;
  if(game.isYouth){
    if(pos === 1){ champion = true; bonusOvr = 5; outcome = '🏆 ¡CAMPEÓN DE LA LIGA AMISTAR!'; }
    else if(pos <= 3){ bonusOvr = 3; outcome = '🥉 Podio'; }
    else if(pos <= 6){ bonusOvr = 1; outcome = '🎯 Top 6'; }
    else { bonusOvr = 0.5; outcome = '✅ Temporada completada'; }
    if(champion && game.amistarLevel < 5){
      game.amistarLevel++;
      game.league.name = AMISTAR_LEVELS[game.amistarLevel-1].name;
      game.league.id = game.amistarLevel;
      outcome += ' · ¡Subes al nivel ' + game.amistarLevel + '!';
    }
  } else {
    if(pos === 1){
      champion = true;
      if(level < 5){ bonusOvr = 5; outcome = '🏆 ¡CAMPEÓN Y ASCENSO DIRECTO!'; promoted = true; }
      else { bonusOvr = 5; outcome = '🏆 ¡CAMPEÓN DE LIGA!'; }
    } else if(pos === 2){
      if(level < 5){ bonusOvr = 4; outcome = '🥈 Subcampeón y ascenso directo'; promoted = true; }
      else { bonusOvr = 2; outcome = '🥈 Subcampeón sin ascenso'; }
    } else if(pos >= 3 && pos <= 6 && level < 5){
      bonusOvr = 1; outcome = '🎯 Clasificado para playoff';
      if(Math.random() < 0.35 + (game.attributes.tactics-15)/200){ bonusOvr = 3; promoted = true; outcome = '🎉 ¡ASCENSO MEDIANTE PLAYOFF!'; }
      else { outcome = '❌ Eliminado en playoff'; }
    } else if(pos >= total-1){ bonusOvr = -2; relegated = true; outcome = '🔻 DESCENSO'; }
    else { bonusOvr = 0.5; outcome = '✅ Permanencia conseguida'; }
  }
  evaluateObjective(pos, total);
  if(game.activeObjective && game.activeObjective.met === true){
    bonusOvr += game.activeObjective.bonus;
    outcome += ` · 🎯 Objetivo cumplido (+${game.activeObjective.bonus} OVR)`;
  } else if(game.activeObjective && game.activeObjective.met === false){
    game.presidentRelation = clamp(game.presidentRelation - 15, 0, 100);
    outcome += ' · ❌ Objetivo NO cumplido';
  }
  game.seasonOvrGain.objectives = bonusOvr;
  let netGain = game.seasonOvrGain.matches + game.seasonOvrGain.decisions + game.seasonOvrGain.objectives;
  netGain = clamp(netGain, -10, 10);
  const newOvr = clamp(game.ovr + netGain, 10, 99);
  game.stats.seasons++;
  if(champion) game.stats.titles++;
  if(promoted) game.stats.promotions++;
  if(relegated) game.stats.relegations++;
  if(champion && game.stats.cups > 0 && !game.stats._doubledThisSeason){
    game.stats.doubles++;
    game.stats._doubledThisSeason = true;
  }
  if(champion){
    game.trophies.push({ icon:'🏆', name:'Liga '+game.league.name, season:game.season, type:'gold' });
    notify('🏆 ¡Título conquistado!','trophy');
  }
  if(promoted){
    let nextLevel = level + 1;
    const nextLeague = getLeagueByLevel(nextLevel);
    game.trophies.push({ icon:'📈', name:'Ascenso a '+(nextLeague?.name||'categoría superior'), season:game.season, type:'silver' });
  }
  addLog(`🏁 Fin temporada ${game.season}: ${outcome} (${pos}º). Subida OVR: +${round1(netGain)}`);
  game.history.push({
    season:game.season, club:game.club.name, league:game.league.name,
    position:pos, outcome, ovrBefore:game.seasonStartOvr, ovrAfter:newOvr, gain:round1(netGain)
  });
  game.ovr = newOvr;
  game.age++;
  const finishedSeason = game.season;
  game.season++;
  let dividends = 0;
  Object.keys(game.clubShares || {}).forEach(clubName=>{
    const pct = game.clubShares[clubName];
    if(pct > 0){
      const value = getTeamValue(clubName);
      dividends += Math.round(value * (pct/100) * 0.02);
    }
  });
  if(dividends > 0){
    game.personalMoney += dividends;
    addLog(`💹 Dividendos de acciones: +${fmtMoney(dividends)}`);
    notify(`💹 Dividendos: +${fmtMoney(dividends)}`,'money');
  }
  if(game.bank > 0){
    const interest = Math.round(game.bank * 0.02);
    game.personalMoney += interest;
    addLog(`🏦 Interés banco: +${fmtMoney(interest)}`);
    notify(`🏦 Interés banco: +${fmtMoney(interest)}`,'money');
  }
  if(game.activeChallenge){
    let challengeMet = false;
    const type = game.activeChallenge.type;
    if(type === 'top2' && pos <= 2) challengeMet = true;
    if(type === 'champion' && pos === 1) challengeMet = true;
    if(type === 'survive' && pos < total-2) challengeMet = true;
    if(type === 'top10' && pos <= 10) challengeMet = true;
    if(challengeMet){ game.presidentRelation = clamp(game.presidentRelation + 15, 0, 100); game.teamSpirit = clamp(game.teamSpirit + 10, 0, 100); }
    else { game.presidentRelation = clamp(game.presidentRelation - 10, 0, 100); }
    game.activeChallenge = null;
  }
  if(champion && game.league && game.league.name){
    if(!game.leagueChampions) game.leagueChampions = {};
    game.leagueChampions[game.league.name] = game.club.name;
  }
  if(!game.isYouth){
    if(promoted && level < 5){
      const nextLevel = level + 1;
      const nextLeague = getLeagueByLevel(nextLevel);
      game.league = { id:nextLeague.id, name:nextLeague.name, group:nextLeague.groups[0], isAmistar:false };
      game.club.name = pick(nextLeague.clubs);
      game.club.color = CLUB_COLORS[game.club.name]||'#00ff88';
      game.club.role = 'Primer Entrenador';
      game.reputation += 10;
      game.squad = generateSquad();
      game.sponsors = generateSponsors();
    } else if(relegated && level > 1){
      const prevLevel = level - 1;
      const prevLeague = getLeagueByLevel(prevLevel);
      game.league = { id:prevLeague.id, name:prevLeague.name, group:prevLeague.groups[0], isAmistar:false };
      game.club.name = pick(prevLeague.clubs);
      game.club.color = CLUB_COLORS[game.club.name]||'#00ff88';
      game.reputation = Math.max(0, game.reputation-10);
      game.squad = generateSquad();
      game.sponsors = generateSponsors();
    } else {
      game.reputation += 2;
    }
  }
  if(!game.isYouth && level === 5 && pos <= 4){
    generateEurope();
    notify('🌍 ¡Clasificado para la Champions Glory!','trophy');
    addLog('🌍 Clasificado para la Champions Glory');
  }
  game.contractRemaining--;
  if(game.contractRemaining <= 0) game.pendingRenewal = true;
  if(game.isPresident && game.season % 4 === 0){
    game.electionPending = true;
    game.electionCampaign = 0;
    game.electionRivalVotes = null;
  }
  game.postcardPending = true;
  const quotes = EVENT_TEXTS.postcardQuotes || ['El trabajo duro siempre da resultados.'];
  game.lastPostcard = {
    season:finishedSeason, club:game.club.name, league:game.league.name,
    position:pos, outcome, ovrBefore:game.seasonStartOvr, ovrAfter:newOvr, gain:round1(netGain),
    quote: pick(quotes)
  };
  game.stats._doubledThisSeason = false;
  generateLeagueTable();
  generateCup();
  checkAchievements();
  saveGame();
  return renderPostcard();
}
function closePostcard(){ game.postcardPending = false; renderCareer(); }
function copyPostcard(){
  const p = game.lastPostcard;
  const text = `⚽ FÚTBOL GLORY - Temporada ${p.season}\n${p.club} (${p.league})\n${p.position}º · OVR ${p.ovrBefore}→${p.ovrAfter} (+${p.gain})\n${p.outcome}\n"${p.quote}"`;
  try{ navigator.clipboard.writeText(text); notify('📋 Resumen copiado','success'); }
  catch(e){ notify('No se pudo copiar','error'); }
}