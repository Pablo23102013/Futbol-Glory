/* FÚTBOL GLORY v7.1 · 10 · Consecuencias y decisiones */
function addConsequence(type,data){if(!game.consequences)game.consequences=[];game.consequences.push({type,...data,season:game.season,resolved:false})}
function getActiveConsequences(){return (game.consequences||[]).filter(c=>!c.resolved)}
function applySeasonConsequences(){
  getActiveConsequences().forEach(c=>{
    if(game.matchday<c.triggerMatchday)return;
    if(c.type==='extra_income'){game.personalMoney+=c.amount;game.clubBudget+=c.amount;notify(`💼 +${fmtMoney(c.amount)} (${c.label})`,'money');c.resolved=true}
    else if(c.type==='extra_cost'){game.clubBudget=Math.max(0,game.clubBudget-c.amount);notify(`💸 -${fmtMoney(c.amount)} (${c.label})`,'error');c.resolved=true}
    else if(c.type==='fan_drop'){game.fanHappiness=clamp(game.fanHappiness-c.amount,0,100);notify(`👥 -${c.amount} afición`,'warn');c.resolved=true}
    else if(c.type==='fan_boost'){game.fanHappiness=clamp(game.fanHappiness+c.amount,0,100);notify(`👥 +${c.amount} afición`,'success');c.resolved=true}
    else if(c.type==='player_injury_risk'){if(Math.random()<c.probability){const h=(game.squad||[]).filter(p=>!p.injured&&!p.suspended);if(h.length){const p=pick(h);p.injured=randInt(2,5);notify(`🤕 ${p.name} se lesiona`,'error')}}c.resolved=true}
    else if(c.type==='player_mood'){(game.squad||[]).forEach(p=>p.mood=clamp(p.mood+c.amount,0,100));notify(`💬 Moral ${c.amount>0?'+':''}${c.amount}`,'success');c.resolved=true}
  });
}
function computeSuccess(attr,base=50){const v=game.attributes?.[attr]||15;return clamp(base+(v-15)*2,20,95)}
function doStartDecision(type){
  game.seasonDecisions.start=true;const roll=Math.random()*100;let msg='',ok=true;
  if(type==='youth_focus'){if(roll<computeSuccess('scouting',60)){game.attributes.scouting+=4;game.attributes.motivation+=2;game.ovr+=.5;addConsequence('extra_income',{triggerMatchday:20,amount:15000,label:'juvenil'});msg='🌱 +4 Ojeo, +2 Motivación, +0.5 OVR.'}else{game.attributes.scouting+=2;game.teamSpirit=clamp(game.teamSpirit-2,0,100);msg='🌱 +2 Ojeo, -2 moral.';ok=false}}
  else if(type==='youth_tactics'){game.attributes.tactics+=4;game.attributes.finance+=2;game.ovr+=.5;game.fanHappiness=clamp(game.fanHappiness-2,0,100);msg='📋 +4 Táctica, +2 Finanzas, -2 afición.'}
  else if(type==='youth_physical'){if(roll<computeSuccess('motivation',55)){game.attributes.motivation+=4;game.attributes.negotiation+=2;game.ovr+=.5;addConsequence('player_injury_risk',{triggerMatchday:8,probability:.25,label:'sobrecarga'});msg='💪 +4 Motivación, +2 Negociación.'}else{game.teamSpirit=clamp(game.teamSpirit-5,0,100);addConsequence('player_injury_risk',{triggerMatchday:8,probability:.4,label:'sobrecarga'});msg='💪 -5 moral, riesgo lesión.';ok=false}}
  else if(type==='youth_rest'){game.attributes.finance+=5;msg='😴 +5 Finanzas.'}
  else if(type==='veteran'){if(roll<computeSuccess('negotiation',55)){game.attributes.negotiation+=2;game.ovr+=.5;game.clubBudget=Math.max(0,game.clubBudget-10000);addConsequence('extra_cost',{triggerMatchday:12,amount:12000,label:'salario'});game.teamSpirit=clamp(game.teamSpirit-3,0,100);msg='👴 +2 Negociación, +0.5 OVR. -12K€ en J12.'}else{game.clubBudget=Math.max(0,game.clubBudget-10000);game.teamSpirit=clamp(game.teamSpirit-3,0,100);msg='👴 -3 moral, -10K€.';ok=false}}
  else if(type==='facilities'){if(roll<computeSuccess('finance',55)){game.attributes.finance+=3;game.attributes.scouting+=2;game.ovr+=.5;game.clubBudget=Math.max(0,game.clubBudget-15000);game.teamSpirit=clamp(game.teamSpirit-2,0,100);addConsequence('fan_boost',{triggerMatchday:15,amount:2,label:'instalaciones'});msg='🏗️ +3 Finanzas, +2 Ojeo. +2 afición J15.'}else{game.clubBudget=Math.max(0,game.clubBudget-15000);msg='🏗️ Reforma retrasada. -15K€.';ok=false}}
  else if(type==='assistant'){const weakAttrs=Array.isArray(selectedProfile?.weak)?selectedProfile.weak:['tactics'];if(roll<computeSuccess('motivation',55)){weakAttrs.forEach(a=>game.attributes[a]=clamp((game.attributes[a]||15)+8,10,99));game.ovr+=.5;game.clubBudget=Math.max(0,game.clubBudget-10000);msg='🤝 Debilidades +8, +0.5 OVR.'}else{game.clubBudget=Math.max(0,game.clubBudget-10000);game.teamSpirit=clamp(game.teamSpirit-4,0,100);msg='🤝 -4 moral, -10K€.';ok=false}}
  else{game.attributes.finance+=5;addConsequence('fan_drop',{triggerMatchday:15,amount:3,label:'no invertir'});msg='💰 +5 Finanzas. -3 afición J15.'}
  game.seasonOvrGain.decisions+=ok?.5:.25;game.seasonOvrGain.decisions=clamp(game.seasonOvrGain.decisions,-99,2);
  addLog(msg);notify(msg,ok?'success':'warn');renderCareer();
}
function doWinterDecision(type){
  game.seasonDecisions.winter=true;let msg='';
  if(type==='reinforce'){game.ovr+=.5;game.clubBudget=Math.max(0,game.clubBudget-20000);game.fanHappiness=clamp(game.fanHappiness-2,0,100);msg='💪 +0.5 OVR, -2 afición.'}
  else if(type==='sell'){game.ovr-=.5;game.clubBudget+=30000;game.presidentRelation=clamp(game.presidentRelation-5,0,100);game.fanHappiness=clamp(game.fanHappiness-4,0,100);msg='💸 +30K€, -0.5 OVR, -5 pres, -4 afición.'}
  else{game.attributes.motivation+=3;game.ovr+=.25;msg='🧱 +3 Motivación, +0.25 OVR.'}
  game.seasonOvrGain.decisions+=type==='sell'?-.5:type==='keep'?.25:.5;game.seasonOvrGain.decisions=clamp(game.seasonOvrGain.decisions,-99,2);
  addLog(msg);notify(msg,'success');renderCareer();
}
function doExtraDecision(type){
  game.seasonDecisions.extra=true;let msg='';
  if(type==='risk'){if(Math.random()<.5+((game.attributes.tactics||15)-15)/200){game.ovr+=3;msg='🎲 ¡Éxito! +3 OVR.';notify(msg,'success')}else{game.ovr-=2;msg='🎲 Fallo... -2 OVR.';notify(msg,'error')}}
  else if(type==='conservative'){game.ovr+=1;msg='🛡️ +1 OVR.';notify(msg,'success')}
  else{game.attributes.motivation+=5;game.ovr+=1;msg='🔥 +5 Motivación, +1 OVR.';notify(msg,'success')}
  addLog(msg);renderCareer();
}
function doFinalDecision(type){
  game.seasonDecisions.final=true;let msg='';
  if(type==='stadium'){game.attributes.finance+=5;game.ovr+=.5;game.reputation+=5;game.clubBudget=Math.max(0,game.clubBudget-20000);msg='🏟️ Estadio mejorado.';game.seasonOvrGain.decisions+=.5}
  else if(type==='squad'){game.attributes.tactics+=3;game.ovr+=.5;game.clubBudget=Math.max(0,game.clubBudget-30000);msg='👥 Plantilla mejorada.';game.seasonOvrGain.decisions+=.5}
  else{Object.keys(game.attributes||{}).forEach(a=>game.attributes[a]=clamp((game.attributes[a]||15)+2,10,99));game.ovr+=1;game.clubBudget=Math.max(0,game.clubBudget-40000);msg='📚 Cuerpo técnico.';game.seasonOvrGain.decisions+=1}
  game.seasonOvrGain.decisions=clamp(game.seasonOvrGain.decisions,-99,2);
  addLog(msg);notify(msg,'success');renderCareer();
}
function handleMidseason(action){
  if(action==='face'){game.reputation+=3;game.presidentRelation=clamp(game.presidentRelation-2,0,100);notify('📰 Diste la cara','success')}
  else if(action==='blame'){game.fanHappiness=clamp(game.fanHappiness+2,0,100);game.presidentRelation=clamp(game.presidentRelation-5,0,100);notify('📰 Culpaste al arbitraje','warn')}
  else if(action==='silence')notify('📰 Silencio','warn');
  else if(action==='meeting'){game.teamSpirit=clamp(game.teamSpirit+5,0,100);game.clubBudget=Math.max(0,game.clubBudget-10000);notify('⚠️ Reunión de equipo','success')}
  else if(action==='fine'){game.teamSpirit=clamp(game.teamSpirit-3,0,100);game.presidentRelation=clamp(game.presidentRelation+2,0,100);notify('⚠️ Multados','warn')}
  else if(action==='ignore_crisis'){game.teamSpirit=clamp(game.teamSpirit-5,0,100);notify('⚠️ Ignorado','error')}
  else if(action==='accept'){game.clubBudget+=20000;game.reputation+=2;notify('🤝 Patrocinador aceptado','money')}
  else if(action==='reject'){game.presidentRelation=clamp(game.presidentRelation+3,0,100);notify('🤝 Rechazado','success')}
  else if(action==='meet'){game.fanHappiness=clamp(game.fanHappiness+5,0,100);game.clubBudget=Math.max(0,game.clubBudget-5000);notify('👥 Reunión con afición','success')}
  else if(action==='ignore_fan'){game.fanHappiness=clamp(game.fanHappiness-3,0,100);notify('👥 Ignorados','error')}
  game.midseasonResolved=true;game.midseasonPending=false;renderCareer();
}
function renderSeasonSummary(){
  const pos=getPlayerPosition(),total=game.leagueTable?.length||1,lv=typeof getLeagueLevel==='function'?getLeagueLevel(game.league?.id):1;
  let outcome='',bonus=0,promoted=false,relegated=false,champion=false;
  if(game.isYouth){if(pos===1){champion=true;bonus=5;outcome='🏆 ¡CAMPEÓN AMISTAR!'}else if(pos<=3){bonus=3;outcome='🥉 Podio'}else if(pos<=6){bonus=1;outcome='🎯 Top 6'}else{bonus=.5;outcome='✅ Temporada'}if(champion&&Array.isArray(AMISTAR_LEVELS)&&game.amistarLevel<AMISTAR_LEVELS.length){game.amistarLevel++;const nextLvl=AMISTAR_LEVELS[game.amistarLevel-1];if(nextLvl){game.league.name=nextLvl.name;game.league.id=nextLvl.id??game.amistarLevel}outcome+=` · Nivel ${game.amistarLevel}`}}
  else if(pos===1){champion=true;if(lv<5){bonus=5;outcome='🏆 ¡CAMPEÓN Y ASCENSO!';promoted=true}else{bonus=5;outcome='🏆 ¡CAMPEÓN DE LIGA!'}}
  else if(pos===2){if(lv<5){bonus=4;outcome='🥈 Ascenso directo';promoted=true}else{bonus=2;outcome='🥈 Subcampeón'}}
  else if(pos>=3&&pos<=6&&lv<5){bonus=1;outcome='🎯 Playoff';if(Math.random()<.35+((game.attributes?.tactics||15)-15)/200){bonus=3;promoted=true;outcome='🎉 ¡ASCENSO POR PLAYOFF!'}else outcome='❌ Eliminado playoff'}
  else if(pos>=total-1){bonus=-2;relegated=true;outcome='🔻 DESCENSO'}
  else{bonus=.5;outcome='✅ Permanencia'}
  evaluateObjective(pos,total);
  if(game.activeObjective){if(game.activeObjective.met){bonus+=game.activeObjective.bonus;outcome+=` · 🎯 Objetivo +${game.activeObjective.bonus}`}else{game.presidentRelation=clamp(game.presidentRelation-15,0,100);outcome+=' · ❌ Objetivo no cumplido'}}
  game.seasonOvrGain.objectives=bonus;
  let net=clamp(game.seasonOvrGain.matches+game.seasonOvrGain.decisions+game.seasonOvrGain.objectives,-10,10);
  const newOvr=clamp(game.ovr+net,10,99);
  game.stats.seasons++;if(champion)game.stats.titles++;if(promoted)game.stats.promotions++;if(relegated)game.stats.relegations++;
  if(champion&&game.stats.cups>0&&!game.stats._doubled){game.stats.doubles++;game.stats._doubled=true}
  if(champion){game.trophies.push({icon:'🏆',name:'Liga '+game.league.name,season:game.season,type:'gold'});notify('🏆 ¡Título conquistado!','trophy')}
  if(promoted)game.trophies.push({icon:'📈',name:'Ascenso',season:game.season,type:'silver'});
  addLog(`🏁 T${game.season}: ${outcome} (${pos}º). OVR +${round1(net)}`);
  game.history.push({season:game.season,club:game.club.name,league:game.league.name,position:pos,outcome,ovrBefore:game.seasonStartOvr,ovrAfter:newOvr,gain:round1(net)});
  game.ovr=newOvr;game.age++;const fs=game.season;game.season++;
  let div=0;Object.keys(game.clubShares||{}).forEach(c=>{if(game.clubShares[c]>0)div+=Math.round(getTeamValue(c)*(game.clubShares[c]/100)*.02)});
  if(div>0){game.personalMoney+=div;notify(`💹 Dividendos +${fmtMoney(div)}`,'money')}
  if(game.bank>0){const i=Math.round(game.bank*.02);game.personalMoney+=i;notify(`🏦 Interés +${fmtMoney(i)}`,'money')}
  if(game.company&&Array.isArray(COMPANY_SECTORS)){const sec=COMPANY_SECTORS.find(s=>s.id===game.company.sectorId);if(sec){game.personalMoney+=sec.income;notify(`🏢 ${game.company.name} +${fmtMoney(sec.income)}`,'money')}}
  if(game.activeChallenge){const t=game.activeChallenge.type;let ok=(t==='top2'&&pos<=2)||(t==='champion'&&pos===1)||(t==='survive'&&pos<total-2)||(t==='top10'&&pos<=10);if(ok){game.presidentRelation=clamp(game.presidentRelation+15,0,100);game.teamSpirit=clamp(game.teamSpirit+10,0,100)}else game.presidentRelation=clamp(game.presidentRelation-10,0,100);game.activeChallenge=null}
  if(champion)game.leagueChampions={...game.leagueChampions,[game.league.name]:game.club.name};
  if(!game.isYouth&&typeof getLeagueByLevel==='function'){if(promoted&&lv<5){const nl=getLeagueByLevel(lv+1);if(nl&&Array.isArray(nl.clubs)&&nl.clubs.length){game.league={id:nl.id,name:nl.name,group:nl.groups?.[0]||'Liga',isAmistar:false};game.club.name=pick(nl.clubs);game.club.color=CLUB_COLORS?.[game.club.name]||'#00ff88';game.reputation+=10;game.squad=generateSquad();game.sponsors=generateSponsors()}}else if(relegated&&lv>1){const pl=getLeagueByLevel(lv-1);if(pl&&Array.isArray(pl.clubs)&&pl.clubs.length){game.league={id:pl.id,name:pl.name,group:pl.groups?.[0]||'Liga',isAmistar:false};game.club.name=pick(pl.clubs);game.club.color=CLUB_COLORS?.[game.club.name]||'#00ff88';game.reputation=Math.max(0,game.reputation-10);game.squad=generateSquad();game.sponsors=generateSponsors()}}else game.reputation+=2}
  if(!game.isYouth&&lv===5&&pos<=4){generateEurope();notify('🌍 ¡Clasificado para la Champions Glory!','trophy')}
  game.contractRemaining--;if(game.contractRemaining<=0)game.pendingRenewal=true;
  if(game.isPresident&&game.season%4===0){game.electionPending=true;game.electionCampaign=0;game.electionRivalVotes=null}
  game.postcardPending=true;
  game.lastPostcard={season:fs,club:game.club.name,league:game.league.name,position:pos,outcome,ovrBefore:game.seasonStartOvr,ovrAfter:newOvr,gain:round1(net),quote:pick(EVENT_TEXTS?.postcardQuotes||['El trabajo duro da resultados.'])};
  game.stats._doubled=false;generateLeagueTable();generateCup();checkAchievements();saveGame();
  return renderPostcard();
}
function closePostcard(){game.postcardPending=false;renderCareer()}
function copyPostcard(){
  const p=game?.lastPostcard;if(!p)return;
  const t=`⚽ FÚTBOL GLORY - T${p.season}\n${p.club} (${p.league})\n${p.position}º · OVR ${p.ovrBefore}→${p.ovrAfter} (+${p.gain})\n${p.outcome}\n"${p.quote}"`;
  if(!navigator.clipboard?.writeText){notify('⚠️ Portapapeles no disponible','warn');return}
  navigator.clipboard.writeText(t).then(()=>notify('📋 Copiado','success')).catch(()=>notify('⚠️ No se pudo copiar','warn'));
}