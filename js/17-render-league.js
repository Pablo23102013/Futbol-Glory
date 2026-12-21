/* FÚTBOL GLORY v7.1 · 17 · Liga, Copa, Europa, Vitrina */
let leagueViewFilter='all';
function renderLeagueTab(){
  const el=document.getElementById('tab-league'),cur=getLeagueLevel(game.league.id);
  let sel=`<div class="league-selector"><label>Ver:</label><select onchange="leagueViewFilter=this.value;renderLeagueTab()"><option value="all" ${leagueViewFilter==='all'?'selected':''}>Todas</option>${LEAGUES.filter(l=>getLeagueLevel(l.id)>=Math.max(1,cur-2)&&getLeagueLevel(l.id)<=cur+2).map(l=>`<option value="${l.id}" ${leagueViewFilter==l.id.toString()?'selected':''}>${l.name}${l.id===game.league.id?' (tu liga)':''}</option>`).join('')}</select></div>`;
  let html=sel;
  const list=leagueViewFilter==='all'?LEAGUES.filter(l=>getLeagueLevel(l.id)>=Math.max(1,cur-2)&&getLeagueLevel(l.id)<=cur+2):LEAGUES.filter(l=>l.id===parseInt(leagueViewFilter));
  list.forEach(league=>{
    const isCur=league.id===game.league.id;let sorted;
    if(isCur)sorted=[...game.leagueTable].sort((a,b)=>{if(b.pts!==a.pts)return b.pts-a.pts;const da=a.gf-a.gc,db=b.gf-b.gc;if(db!==da)return db-da;return b.gf-a.gf});
    else{
      const cl=(league.teams_by_group&&league.groups[0]&&league.teams_by_group[league.groups[0]])?[...new Set(Object.values(league.teams_by_group).flat())]:league.clubs;
      sorted=cl.slice(0,18).map(c=>({name:c,isPlayer:false,color:CLUB_COLORS[c]||'#4488ff',pj:38,pg:randInt(8,25),pe:randInt(5,12),gf:randInt(30,70),gc:randInt(20,60)})).map(t=>{t.pp=t.pj-t.pg-t.pe;t.pts=t.pg*3+t.pe;return t}).sort((a,b)=>{if(b.pts!==a.pts)return b.pts-a.pts;const da=a.gf-a.gc,db=b.gf-b.gc;if(db!==da)return db-da;return b.gf-a.gf});
    }
    const tot=sorted.length;
    html+=`<div class="card ${isCur?'league-current':''}"><h2 class="league-title">${isCur?'⭐ ':''}${league.name}${isCur?' (tu liga)':''}</h2><div class="table-wrap"><table><thead><tr><th>#</th><th style="text-align:left">Equipo</th><th>PJ</th><th>PG</th><th>PE</th><th>PP</th><th>GF</th><th>GC</th><th>PTS</th></tr></thead><tbody>${sorted.map((t,i)=>{let cls='';if(t.isPlayer)cls='player-row';else if(i>=tot-2)cls='relegation';else if(i<2)cls='promotion';return `<tr class="${cls}"><td>${i+1}</td><td class="team"><span class="team-dot" style="background:${t.color}"></span>${t.name} ${t.name===game.rivalClub?'⚔️':''}</td><td>${t.pj}</td><td>${t.pg}</td><td>${t.pe}</td><td>${t.pp}</td><td>${t.gf}</td><td>${t.gc}</td><td><strong>${t.pts}</strong></td></tr>`}).join('')}</tbody></table></div>${isCur?`<p class="muted" style="margin-top:8px;font-size:.75rem">🟢 Ascenso 1º-2º · 🟡 Playoff 3º-6º · 🔴 Descenso últimos 2</p>`:'<p class="muted" style="margin-top:8px;font-size:.75rem">Tabla ficticia orientativa</p>'}</div>`;
  });
  el.innerHTML=html;
}
function renderCupTab(){
  const el=document.getElementById('tab-cup');
  if(!game.cup){el.innerHTML='<div class="card"><h2>🏆 COPA DEL REY</h2><p class="muted">Empieza al iniciar temporada.</p></div>';return}
  const act=game.cup.teams.filter(t=>!t.eliminated);
  el.innerHTML=`<div class="card"><h2>🏆 COPA · Ronda ${game.cup.round}</h2><p class="muted" style="margin-bottom:8px">Los equipos B no juegan.</p>${game.cup.champion?`<p style="color:var(--yellow);font-weight:800;margin-bottom:8px">🏆 Campeón: ${game.cup.champion}</p>`:''}<div class="cup-bracket">${game.cup.matches.map(m=>{const ip=m.a===game.club.name||m.b===game.club.name,w=m.winner===game.club.name;return `<div class="cup-match ${ip?(w?'win':'loss'):''}"><span class="cteams">${m.a} vs ${m.b}</span><span class="cscore">${m.ga}-${m.gb} (${m.winner})</span></div>`}).join('')}</div>${act.length>1?`<p class="muted" style="margin-top:8px">Equipos restantes: ${act.length}</p>`:''}</div>`;
}
function renderEuropeTab(){
  const el=document.getElementById('tab-europe');
  if(!game.europe){el.innerHTML='<div class="card"><h2>🌍 CHAMPIONS GLORY</h2><p class="muted">Solo los 4 primeros de 1ª División se clasifican.</p></div>';return}
  const act=game.europe.teams.filter(t=>!t.eliminated),sorted=[...game.europe.teams].sort((a,b)=>b.points-a.points);
  el.innerHTML=`<div class="card"><h2>🌍 CHAMPIONS GLORY · ${game.europeStage>7?'Eliminatorias':'Grupos J'+game.europeStage}</h2>${game.europe.champion?`<p style="color:var(--yellow);font-weight:800;margin-bottom:8px">🏆 Campeón: ${game.europe.champion}</p>`:''}${game.europeStage<=7?`<div class="europe-group"><h4>Grupo</h4>${sorted.map(t=>`<div class="europe-team ${t.isPlayer?'player':''}"><span>${t.name} ${t.eliminated?'❌':''}</span><span>${t.points} pts</span></div>`).join('')}</div>`:`<div class="cup-bracket">${game.europe.matches.map(m=>{const ip=m.a===game.club.name||m.b===game.club.name,w=m.winner===game.club.name;return `<div class="cup-match ${ip?(w?'win':'loss'):''}"><span class="cteams">${m.a} vs ${m.b}</span><span class="cscore">${m.ga}-${m.gb} (${m.winner})</span></div>`}).join('')}</div>`}${act.length>1?`<p class="muted" style="margin-top:8px">Restantes: ${act.length}</p>`:''}</div>`;
}
function renderTrophiesTab(){
  const el=document.getElementById('tab-trophies');
  let html=`<div class="card"><h2>🏆 VITRINA</h2>`;
  html+=game.trophies.length?`<div class="trophy-grid">${game.trophies.map(t=>`<div class="trophy-item ${t.type||'gold'}"><div class="tico">${t.icon}</div><div class="tname">${t.name}</div><div class="tseason">T${t.season}</div></div>`).join('')}</div>`:'<p class="muted">Sin trofeos aún.</p>';
  html+='</div>';
  if(game.leagueChampions&&Object.keys(game.leagueChampions).length){
    html+='<div class="card"><h2>📜 CAMPEONES HISTÓRICOS</h2>';
    Object.keys(game.leagueChampions).forEach(l=>{html+=`<div class="history-league"><div class="hl-title">${l}</div><div class="hl-row"><span class="hl-champ">🏆 ${game.leagueChampions[l]}</span></div></div>`});
    html+='</div>';
  }
  el.innerHTML=html;
}