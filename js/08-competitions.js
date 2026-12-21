/* FÚTBOL GLORY v7.1 · 08 · Liga, Copa, Europa */
function generateLeagueTable(){
  const teams=[{name:game.club.name,isPlayer:true,color:game.club.color}];let others;
  if(game.isYouth){const l=AMISTAR_LEVELS[game.amistarLevel-1];others=(game.amistarClubs||l.clubs).filter(c=>c!==game.club.name)}
  else{const ld=LEAGUES.find(l=>l.id===game.league.id);others=(ld.teams_by_group&&game.league.group&&ld.teams_by_group[game.league.group])?ld.teams_by_group[game.league.group].filter(c=>c!==game.club.name):ld.clubs.filter(c=>c!==game.club.name)}
  const n=Math.min(18,others.length+1),sh=[...others].sort(()=>Math.random()-.5);
  for(let i=0;i<n-1;i++)teams.push({name:sh[i],isPlayer:false,color:CLUB_COLORS[sh[i]]||pick(['#4488ff','#ff8800','#aa44ff','#ff4488','#44ffaa'])});
  game.leagueTable=teams.map(t=>({name:t.name,isPlayer:t.isPlayer,color:t.color,pj:0,pg:0,pe:0,pp:0,gf:0,gc:0,pts:0}));
  Object.assign(game,{matchday:0,totalMatchdays:38,seasonDecisions:{start:false,winter:false,final:false,extra:false},seasonOvrGain:{matches:0,decisions:0,objectives:0},seasonStartOvr:game.ovr,lastMatchResult:null,lastNarration:null,lastJornadaSummary:null,activeChallenge:null,trainingThisSeason:{},rivalMatchPlayed:false,weather:pick(['sunny','rainy','cold','hot']),eventQueue:[],midseasonPending:false,midseasonResolved:false});
}
function generateCup(){
  const teams=[{name:game.club.name,isPlayer:true,eliminated:false}];
  const ld=LEAGUES.find(l=>l.id===game.league.id);let others=[];
  if(ld)others=(ld.teams_by_group&&game.league.group&&ld.teams_by_group[game.league.group])?ld.teams_by_group[game.league.group]:ld.clubs;
  others=others.filter(c=>c!==game.club.name&&!c.includes(' B'));
  [...others].sort(()=>Math.random()-.5).slice(0,15).forEach(c=>teams.push({name:c,isPlayer:false,eliminated:false}));
  game.cup={teams,round:1,matches:[],champion:null};game.cupRound=1;
}
function playCupRound(){
  if(!game.cup||game.cup.champion)return;
  const act=game.cup.teams.filter(t=>!t.eliminated);if(act.length<2)return;
  const sh=[...act].sort(()=>Math.random()-.5),ms=[];
  for(let i=0;i<sh.length-1;i+=2){
    const a=sh[i],b=sh[i+1],ga=randInt(0,3),gb=randInt(0,3);
    let w=ga>gb?a:gb>ga?b:Math.random()<.5?a:b;const l=w===a?b:a;l.eliminated=true;
    ms.push({a:a.name,b:b.name,ga,gb,winner:w.name});
    if(l.isPlayer){notify(`❌ Eliminado de la Copa (ronda ${game.cup.round})`,'error');addLog(`🏆 Eliminado de la Copa`)}
    if(w.isPlayer){notify('✅ Pasas de ronda en Copa','success');addLog('🏆 Copa: pasas de ronda')}
  }
  game.cup.matches=ms;game.cup.round++;
  const rem=game.cup.teams.filter(t=>!t.eliminated);
  if(rem.length===1){game.cup.champion=rem[0].name;if(rem[0].isPlayer){game.stats.cups++;game.trophies.push({icon:'🏆',name:'Copa del Rey',season:game.season,type:'gold'});game.reputation+=30;game.personalMoney+=100000;notify('🏆 ¡CAMPEÓN DE COPA! +30 rep +100K€','trophy');addLog('🏆 ¡Campeón de la Copa!')}}
}
function generateEurope(){
  if(game.isYouth||getLeagueLevel(game.league.id)!==5)return;
  const teams=[{name:game.club.name,isPlayer:true,eliminated:false,points:0,gf:0,gc:0}];
  [...EUROPE_TEAMS].sort(()=>Math.random()-.5).slice(0,7).forEach(t=>teams.push({name:t,isPlayer:false,eliminated:false,points:0,gf:0,gc:0}));
  game.europe={teams,stage:1,matches:[],champion:null};game.europeStage=1;
}
function playEuropeRound(){
  if(!game.europe||game.europe.champion)return;
  if(game.europeStage<=7){
    const act=game.europe.teams.filter(t=>!t.eliminated),sh=[...act].sort(()=>Math.random()-.5),ms=[];
    for(let i=0;i<sh.length-1;i+=2){const a=sh[i],b=sh[i+1],ga=randInt(0,4),gb=randInt(0,4);a.gf+=ga;a.gc+=gb;b.gf+=gb;b.gc+=ga;if(ga>gb)a.points+=3;else if(gb>ga)b.points+=3;else{a.points++;b.points++}ms.push({a:a.name,b:b.name,ga,gb,winner:ga>gb?a.name:gb>ga?b.name:'draw'})}
    game.europe.matches=ms;game.europeStage++;
    if(game.europeStage>7){const q=[...game.europe.teams].sort((a,b)=>b.points-a.points).slice(0,4);game.europe.teams.forEach(t=>{if(!q.includes(t))t.eliminated=true});notify(`🌍 Europa: ${q.length} clasificados`,'warn')}
  }else{
    const act=game.europe.teams.filter(t=>!t.eliminated);if(act.length<2){game.europe.champion=act[0]?.name||'Ninguno';return}
    const sh=[...act].sort(()=>Math.random()-.5),ms=[];
    for(let i=0;i<sh.length-1;i+=2){const a=sh[i],b=sh[i+1],ga=randInt(0,3),gb=randInt(0,3);let w=ga>gb?a:gb>ga?b:Math.random()<.5?a:b;const l=w===a?b:a;l.eliminated=true;ms.push({a:a.name,b:b.name,ga,gb,winner:w.name});if(l.isPlayer){notify('❌ Eliminado de Europa','error');addLog('🌍 Eliminado de Europa')}if(w.isPlayer){notify('✅ Pasas de ronda en Europa','success');addLog('🌍 Europa: pasas de ronda')}}
    game.europe.matches=ms;const rem=game.europe.teams.filter(t=>!t.eliminated);
    if(rem.length===1){game.europe.champion=rem[0].name;if(rem[0].isPlayer){game.stats.europeanTitles++;game.trophies.push({icon:'🌍',name:'Champions Glory',season:game.season,type:'gold'});game.reputation+=50;game.personalMoney+=500000;notify('🌍 ¡CAMPEÓN DE LA CHAMPIONS GLORY!','trophy');addLog('🌍 ¡Campeón de Europa!')}}
  }
}