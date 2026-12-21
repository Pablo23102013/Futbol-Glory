/* FÚTBOL GLORY v7.1 · 11 · Eventos, prensa, mercado y jornada */
function enqueueEvent(ev){if(!game.eventQueue)game.eventQueue=[];game.eventQueue.push(ev)}
function maybeGenerateRandomEvent(){
  if(game.eventQueue.length>=2||Math.random()>.15)return;
  if(Math.random()<.5&&!game.pressConference&&game.matchday>5&&game.matchday<35)game.pressConference={question:pick(EVENT_TEXTS.pressQuestions||['¿Cómo afronta el próximo partido?'])};
  else if(game.rumors.length<2)game.rumors.push({text:pick(EVENT_TEXTS.rumors||['El Madrid sigue a tu delantero']),resolved:false});
}
function maybeTriggerExternalOffer(){
  if(game.externalOffer||game.matchday<10||game.matchday>35||Math.random()>.04)return;
  const ovr=game.ovr,rep=game.reputation;if(ovr<30||rep<20)return;
  const cur=getLeagueLevel(game.league.id);let target=ovr>=70?4:ovr>=50?3:ovr>=35?2:1;
  if(target<=cur)return;const tl=getLeagueByLevel(target);if(!tl)return;
  const club=pick(tl.clubs.filter(c=>c!==game.club.name&&!game.presidency[c]));if(!club)return;
  const m=getDifficultyMods();let sal=Math.round(game.stats.salary*(1.15+rand(0,.3))*m.salaryMult);
  sal=Math.min(sal,getMaxSalaryForClub(club));
  game.externalOffer={club,league:tl,salary:sal,duration:2,role:'Primer Entrenador',desc:`Un club de ${tl.name} quiere contar contigo.`};
  notify('📩 ¡Oferta externa recibida!','warn');addLog(`📩 Oferta externa de ${club}`);
}
function acceptExternalOffer(){
  const o=game.externalOffer;game.club={name:o.club,color:CLUB_COLORS[o.club]||'#00ff88',role:o.role};
  game.league={id:o.league.id,name:o.league.name,group:pick(o.league.groups),isAmistar:false};game.isYouth=false;
  game.stats.salary=o.salary;game.contractRemaining=o.duration;game.contractTotal=o.duration;
  game.rivalClub=o.league.clubs.find(c=>c!==o.club);game.squad=generateSquad();game.sponsors=generateSponsors();
  game.externalOffer=null;game.pendingRenewal=false;notify(`¡Nuevo club: ${o.club}!`,'success');
  generateLeagueTable();generateCup();generateObjective();renderCareer();
}
function rejectExternalOffer(){game.externalOffer=null;game.presidentRelation=clamp(game.presidentRelation+8,0,100);notify('Oferta rechazada. +8 presidente','success');renderCareer()}
function answerPress(type){
  if(type==='confident'){game.teamSpirit=clamp(game.teamSpirit+5,0,100);game.presidentRelation=clamp(game.presidentRelation-2,0,100);notify('💪 Confiado','success')}
  else if(type==='humble'){game.presidentRelation=clamp(game.presidentRelation+3,0,100);game.fanHappiness=clamp(game.fanHappiness+2,0,100);notify('🙏 Humilde','success')}
  game.pressConference=null;addLog('📰 Rueda de prensa');renderCareer();
}
function resolveRumor(confirm){
  const r=game.rumors.find(x=>!x.resolved);if(!r)return;
  if(confirm){game.reputation+=3;game.squad.forEach(p=>p.mood=clamp(p.mood-2,0,100));notify('📰 Confirmado','success')}
  else{game.presidentRelation=clamp(game.presidentRelation+2,0,100);notify('📰 Desmentido','success')}
  r.resolved=true;game.rumors=game.rumors.filter(x=>!x.resolved);renderCareer();
}
function resolveEvent(){game.eventQueue.shift();renderCareer()}
function playMatchday(){
  if(game.eventQueue.length){renderCareer();return}
  if(game.rumors.some(r=>!r.resolved)){renderCareer();return}
  if(game.matchday===10&&!game.midseasonResolved&&!game.midseasonPending){game.midseasonPending=true;renderCareer();return}
  if(!game.pressConference&&Math.random()<.15&&game.matchday>5&&game.matchday<35){game.pressConference={question:pick(EVENT_TEXTS.pressQuestions||['¿Cómo afronta el próximo partido?'])};renderCareer();return}
  const res=simulateMatchday();
  if(res){
    game.lastMatchResult=res;addLog(`⚽ J${game.matchday}: ${res.isHome?game.club.name+' '+res.gf+'-'+res.gc+' '+res.opponent:res.opponent+' '+res.gc+'-'+res.gf+' '+game.club.name}`);
    const sal=Math.round(game.stats.salary/38);game.personalMoney+=sal;game.stats.totalSalaryEarned+=sal;
    let pas=0;game.properties.forEach(p=>pas+=Math.round(p.income/38));if(pas>0)game.personalMoney+=pas;
    let sp=0;game.sponsors.forEach(s=>{if(s.signed)sp+=Math.round(s.income/38)});game.lastSponsorIncome=sp;game.clubBudget+=sp;
    const tk=Math.round(game.clubStadium.capacity*10*(game.fanHappiness/100));game.lastTicketIncome=tk;game.clubBudget+=tk;
    if(game.bank>0)game.personalMoney+=Math.round(game.bank*.02/38);
    if(game.company){const sec=COMPANY_SECTORS.find(s=>s.id===game.company.sectorId);if(sec)game.personalMoney+=Math.round(sec.income/38)}
    if(game.club)updateBourseHistory(res.res==='win'?1:res.res==='loss'?-1:0);
    applySeasonConsequences();maybeTriggerExternalOffer();maybeGenerateRandomEvent();
    if(game.presidentMessage){notify(`🏛️ Presidente: "${game.presidentMessage.text}"`,game.presidentMessage.positive?'success':'error');game.presidentMessage=null}
    checkAchievements();renderCareer();
  }
}
function simulateUntilEvent(){
  let g=0;while(game.matchday<game.totalMatchdays&&g<100){
    g++;
    if(game.matchday===0&&!game.seasonDecisions.start)break;
    if(game.matchday===10&&!game.midseasonResolved&&!game.midseasonPending)break;
    if(game.matchday===19&&!game.seasonDecisions.winter)break;
    if(game.matchday>=34&&game.matchday<38&&!game.seasonDecisions.extra){const pos=getPlayerPosition(),tot=game.leagueTable.length;if(pos<=2||pos>=tot-2)break}
    if(game.matchday>=game.totalMatchdays||game.externalOffer||game.pressConference||game.eventQueue.length||game.rumors.some(r=>!r.resolved))break;
    const res=simulateMatchday();
    if(res){game.lastMatchResult=res;const sal=Math.round(game.stats.salary/38);game.personalMoney+=sal;game.stats.totalSalaryEarned+=sal;let pas=0;game.properties.forEach(p=>pas+=Math.round(p.income/38));if(pas>0)game.personalMoney+=pas;let sp=0;game.sponsors.forEach(s=>{if(s.signed)sp+=Math.round(s.income/38)});game.clubBudget+=sp;game.clubBudget+=Math.round(game.clubStadium.capacity*10*(game.fanHappiness/100));if(game.bank>0)game.personalMoney+=Math.round(game.bank*.02/38);if(game.club)updateBourseHistory(res.res==='win'?1:res.res==='loss'?-1:0);applySeasonConsequences();maybeTriggerExternalOffer();maybeGenerateRandomEvent()}
  }
  checkAchievements();renderCareer();
}
function updateBourseHistory(d){if(!game.bourseHistory)game.bourseHistory={};game.bourseHistory[game.club.name]=clamp((game.bourseHistory[game.club.name]||0)+d,-5,10)}