/* FÚTBOL GLORY v7.1 · 09 · Simulación y narración */
function generateNarration(pt,opp,gf,gc,home){
  const ev=[],tot=gf+gc,mins=[];for(let i=0;i<tot;i++){let m,g=0;do{m=randInt(1,90);g++}while(mins.includes(m)&&g<30);mins.push(m)}mins.sort((a,b)=>a-b);
  let gfl=gf,gcl=gc;const sc=game.squad.filter(p=>!p.injured&&!p.suspended&&p.pos!=='POR');const os=EVENT_TEXTS.opponentScorers||['delantero rival','extremo rival','centrocampista rival','defensa rival'];
  mins.forEach(m=>{const pg=Math.random()<(gfl/(gfl+gcl||1));if(pg&&gfl>0){gfl--;const s=sc.length?pick(sc):null;ev.push({min:m,icon:'⚽',text:pick(EVENT_TEXTS.goalTemplates||['Gol de {player} al {min}\'']).replace('{player}',s?s.name:'tu equipo').replace('{min}',m)})}else if(gcl>0){gcl--;ev.push({min:m,icon:'⚽',text:`Gol de ${pick(os)} (${opp})`})}});
  if(Math.random()<.15)ev.push({min:randInt(20,80),icon:'🟨',text:pick(EVENT_TEXTS.yellowTemplates||['Amarilla'])});
  if(Math.random()<.08)ev.push({min:randInt(50,85),icon:'🟥',text:pick(EVENT_TEXTS.redTemplates||['Roja directa'])});
  if(Math.random()<.10)ev.push({min:randInt(30,75),icon:'🧤',text:pick(EVENT_TEXTS.saveTemplates||['Paradón'])});
  if(Math.random()<.06)ev.push({min:randInt(60,90),icon:'🤕',text:pick(EVENT_TEXTS.injuryTemplates||['Lesión'])});
  ev.sort((a,b)=>a.min-b.min);return ev;
}
function assignGoalsToPlayers(gf){if(gf<=0||!game.squad)return;const sc=game.squad.filter(p=>!p.injured&&!p.suspended&&p.pos!=='POR');for(let i=0;i<gf;i++){const s=pick(sc);if(s)s.goals=(s.goals||0)+1}}
function getTacticModifiers(){const f=FORMATIONS.find(x=>x.id===game.formation)||FORMATIONS[0],s=STYLES.find(x=>x.id===game.style)||STYLES[1];let a=f.atk,d=f.def;if(s.id==='offensive'){a*=1.1;d*=.9}else if(s.id==='defensive'){a*=.9;d*=1.1}return{atk:a,def:d}}
function simulateMatchday(){
  if(game.matchday>=game.totalMatchdays)return null;game.matchday++;
  const tb=game.leagueTable,pt=tb.find(t=>t.isPlayer),idx=tb.map((_,i)=>i).sort(()=>Math.random()-.5),res=[],tac=getTacticModifiers();
  for(let i=0;i<idx.length-1;i+=2){
    const a=tb[idx[i]],b=tb[idx[i+1]];let ga,gb;
    if(a.isPlayer||b.isPlayer){const ss=getSquadStrength(),bo=(ss-50)/10,wm=game.weather==='rainy'?-1:game.weather==='hot'?-1:0;if(a.isPlayer){ga=randInt(0,Math.max(0,Math.round((3+bo)*tac.atk+wm)));gb=randInt(0,Math.max(0,Math.round(3*tac.def)))}else{gb=randInt(0,Math.max(0,Math.round((3+bo)*tac.atk+wm)));ga=randInt(0,Math.max(0,Math.round(3*tac.def)))}}
    else{ga=randInt(0,4);gb=randInt(0,4)}
    applyMatchResult(a,b,ga,gb);res.push({a:a.name,b:b.name,ga,gb});
  }
  const pr=res.find(r=>r.a===pt.name||r.b===pt.name);
  if(pr){
    const home=pr.a===pt.name,gf=home?pr.ga:pr.gb,gc=home?pr.gb:pr.ga;
    game.stats.matches++;game.stats.goalsFor+=gf;game.stats.goalsAgainst+=gc;
    let r;const m=getDifficultyMods();
    if(gf>gc){game.stats.wins++;r='win';game.seasonOvrGain.matches+=.10*m.ovrMult}
    else if(gf===gc){game.stats.draws++;r='draw';game.seasonOvrGain.matches+=.025*m.ovrMult}
    else{game.stats.losses++;r='loss';game.seasonOvrGain.matches-=.05*m.ovrMult}
    game.seasonOvrGain.matches=clamp(game.seasonOvrGain.matches,-99,3);
    assignGoalsToPlayers(gf);
    const nar=generateNarration(pt.name,home?pr.b:pr.a,gf,gc,home);
    game.lastNarration={gf,gc,res:r,opponent:home?pr.b:pr.a,isHome:home,events:nar};
    updateClubMood(r,home,gf,gc);
    const oppN=home?pr.b:pr.a;
    if(oppN===game.rivalClub){game.rivalMatchPlayed=true;if(r==='win'){game.teamSpirit=clamp(game.teamSpirit+8,0,100);game.fanHappiness=clamp(game.fanHappiness+8,0,100);game.stats.derbyWins++;game.stats.derbyStreak++;notify('🔥 ¡Victoria en el derbi!','success');addLog('🔥 Victoria en el derbi.')}else if(r==='loss'){game.teamSpirit=clamp(game.teamSpirit-5,0,100);game.fanHappiness=clamp(game.fanHappiness-5,0,100);game.stats.derbyStreak=0;notify('😞 Derrota en el derbi','error')}}
    rollInjuriesAndSuspensions();
    game.lastJornadaSummary={matchday:game.matchday,result:r,gf,gc,opponent:oppN,isHome:home,position:getPlayerPosition(),goals:nar.filter(e=>e.icon==='⚽').length};
    return{gf,gc,res:r,opponent:oppN,isHome:home};
  }
  return null;
}
function rollInjuriesAndSuspensions(){
  const m=getDifficultyMods();
  if(Math.random()<.10*m.injuryMult){const h=game.squad.filter(p=>!p.injured&&!p.suspended);if(h.length){const p=pick(h),r=Math.random();let t,w;if(r<.6){t='leve';w=randInt(1,2)}else if(r<.9){t='grave';w=randInt(3,5)}else{t='gravísima';w=randInt(6,10)}p.injured=w;p.injuryType=t;notify(`🤕 ${p.name} se lesiona (${t}, ${w}j)`,'error');addLog(`🤕 ${p.name} lesionado ${t}`)}}
  if(Math.random()<.08*m.injuryMult){const h=game.squad.filter(p=>!p.injured&&!p.suspended);if(h.length){const p=pick(h);p.suspended=randInt(1,2);notify(`🟥 ${p.name} sancionado (${p.suspended}j)`,'warn');addLog(`🟥 ${p.name} sancionado`) }}
  game.squad.forEach(p=>{if(p.injured>0)p.injured--;if(p.suspended>0)p.suspended--;p.mood=clamp(p.mood-1,0,100)});
}
function updateClubMood(res,home,gf,gc){
  if(res==='win'){game.teamSpirit=clamp(game.teamSpirit+3,0,100);game.fanHappiness=clamp(game.fanHappiness+2,0,100);game.presidentRelation=clamp(game.presidentRelation+1,0,100);game.squad.forEach(p=>p.mood=clamp(p.mood+4,0,100))}
  else if(res==='draw'){game.teamSpirit=clamp(game.teamSpirit+1,0,100);game.squad.forEach(p=>p.mood=clamp(p.mood+1,0,100))}
  else{game.teamSpirit=clamp(game.teamSpirit-3,0,100);game.fanHappiness=clamp(game.fanHappiness-2,0,100);game.presidentRelation=clamp(game.presidentRelation-2,0,100);game.squad.forEach(p=>p.mood=clamp(p.mood-4,0,100))}
  if(Math.random()<.08&&!game.presidentMessage)triggerPresidentEvent();
}
function triggerPresidentEvent(){
  const rel=game.presidentRelation,pos=getPlayerPosition(),tot=game.leagueTable.length;
  const posMsgs=EVENT_TEXTS.presidentPositive||['Muy bien, sigue así.'];const negMsgs=EVENT_TEXTS.presidentNegative||['Muy mal, si no mejoras estás fuera.'];
  if(rel>=70||pos<=3){const t=pick(posMsgs);game.presidentMessage={text:t,positive:true};game.activeChallenge={text:t,type:'top2',season:game.season};addLog(`🏛️ Presidente: "${t}"`);notify('🏛️ El presidente te lanza un reto','warn')}
  else if(rel<=35||pos>=tot-3){const t=pick(negMsgs);game.presidentMessage={text:t,positive:false};game.activeChallenge={text:t,type:'survive',season:game.season};addLog(`🏛️ Presidente: "${t}"`);notify('🏛️ El presidente está descontento','error')}
}
function applyMatchResult(a,b,ga,gb){a.pj++;b.pj++;a.gf+=ga;a.gc+=gb;b.gf+=gb;b.gc+=ga;if(ga>gb){a.pg++;a.pts+=3;b.pp++}else if(ga<gb){b.pg++;b.pts+=3;a.pp++}else{a.pe++;b.pe++;a.pts++;b.pts++}}
function getPlayerPosition(){const s=[...game.leagueTable].sort((a,b)=>{if(b.pts!==a.pts)return b.pts-a.pts;const da=a.gf-a.gc,db=b.gf-b.gc;if(db!==da)return db-da;return b.gf-a.gf});return s.findIndex(t=>t.isPlayer)+1}