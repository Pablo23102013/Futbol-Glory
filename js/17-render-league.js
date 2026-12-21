/* =========================================================
   FÚTBOL GLORY v7 - 17 · Liga, Copa, Europa y Vitrina
   ========================================================= */

let leagueViewFilter = 'all';
function renderLeagueTab(){
  const el = document.getElementById('tab-league');
  const currentLevel = getLeagueLevel(game.league.id);
  let selector = `<div class="league-selector">
    <label>Ver clasificación de:</label>
    <select id="leagueViewSelect" onchange="leagueViewFilter=this.value;renderLeagueTab()">
      <option value="all" ${leagueViewFilter==='all'?'selected':''}>Todas las ligas</option>
      ${LEAGUES.filter(l=>getLeagueLevel(l.id) >= Math.max(1,currentLevel-2) && getLeagueLevel(l.id) <= currentLevel+2).map(l=>`<option value="${l.id}" ${leagueViewFilter==l.id.toString()?'selected':''}>${l.name}${l.id===game.league.id?' (tu liga)':''}</option>`).join('')}
    </select>
  </div>`;
  let html = selector;
  const leaguesToShow = (leagueViewFilter === 'all')
    ? LEAGUES.filter(l=>getLeagueLevel(l.id) >= Math.max(1,currentLevel-2) && getLeagueLevel(l.id) <= currentLevel+2)
    : LEAGUES.filter(l=>l.id === parseInt(leagueViewFilter));
  leaguesToShow.forEach(league=>{
    const isCurrent = league.id === game.league.id;
    let sorted;
    if(isCurrent){
      sorted = [...game.leagueTable].sort((a,b)=>{
        if(b.pts!==a.pts) return b.pts-a.pts;
        const dgA = a.gf-a.gc, dgB = b.gf-b.gc;
        if(dgB!==dgA) return dgB-dgA;
        return b.gf-a.gf;
      });
    } else {
      const clubList = (league.teams_by_group && league.groups[0] && league.teams_by_group[league.groups[0]])
        ? [...new Set(Object.values(league.teams_by_group).flat())]
        : league.clubs;
      const teams = clubList.slice(0,18).map((c,idx)=>({
        name:c, isPlayer:false,
        color:CLUB_COLORS[c]||'#4488ff',
        pj:38, pg:randInt(8,25), pe:randInt(5,12), pp:0, gf:randInt(30,70), gc:randInt(20,60), pts:0
      }));
      teams.forEach(t=>{ t.pp = t.pj - t.pg - t.pe; t.pts = t.pg*3 + t.pe; });
      sorted = teams.sort((a,b)=>{
        if(b.pts!==a.pts) return b.pts-a.pts;
        const dgA = a.gf-a.gc, dgB = b.gf-b.gc;
        if(dgB!==dgA) return dgB-dgA;
        return b.gf-a.gf;
      });
    }
    const total = sorted.length;
    html += `
      <div class="card ${isCurrent?'league-current':''}">
        <h2 class="league-title">${isCurrent?'⭐ ':''}${league.name} ${isCurrent?'(tu liga)':''}</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>#</th><th style="text-align:left">Equipo</th><th>PJ</th><th>PG</th><th>PE</th><th>PP</th><th>GF</th><th>GC</th><th>PTS</th></tr></thead>
            <tbody>
              ${sorted.map((t,i)=>{
                let cls = '';
                if(t.isPlayer) cls = 'player-row';
                else if(i >= total-2) cls = 'relegation';
                else if(i < 2) cls = 'promotion';
                return `<tr class="${cls}">
                  <td>${i+1}</td>
                  <td class="team"><span class="team-dot" style="background:${t.color}"></span>${t.name} ${t.name===game.rivalClub?'⚔️':''}</td>
                  <td>${t.pj}</td><td>${t.pg}</td><td>${t.pe}</td><td>${t.pp}</td>
                  <td>${t.gf}</td><td>${t.gc}</td><td><strong>${t.pts}</strong></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
        ${isCurrent ? `<p class="muted" style="margin-top:8px;font-size:.75rem">
          ${game.isYouth ? '🟢 Campeón asciende de nivel Amistar · 🟡 Top 3 podio' : '🟢 Ascenso directo (1º-2º) · 🟡 Playoff (3º-6º) · 🔴 Descenso (últimos 2)'} · ⚔️ Rival
        </p>` : '<p class="muted" style="margin-top:8px;font-size:.75rem">Tabla ficticia (solo orientativa)</p>'}
      </div>`;
  });
  el.innerHTML = html;
}

function renderCupTab(){
  const el = document.getElementById('tab-cup');
  if(!game.cup){
    el.innerHTML = '<div class="card"><h2>🏆 COPA DEL REY</h2><p class="muted">La Copa comienza cuando empiezas una temporada.</p></div>';
    return;
  }
  const active = game.cup.teams.filter(t=>!t.eliminated);
  let html = `
    <div class="card">
      <h2>🏆 COPA DEL REY · Ronda ${game.cup.round}</h2>
      <p class="muted" style="margin-bottom:8px">Los equipos B no juegan la Copa. Se juega entre jornadas.</p>
      ${game.cup.champion ? `<p style="color:var(--yellow);font-weight:800;margin-bottom:8px">🏆 Campeón: ${game.cup.champion}</p>` : ''}
      <div class="cup-bracket">
        ${game.cup.matches.map(m=>{
          const isPlayer = m.a===game.club.name || m.b===game.club.name;
          const won = m.winner===game.club.name;
          return `<div class="cup-match ${isPlayer?(won?'win':'loss'):''}">
            <span class="cteams">${m.a} vs ${m.b}</span>
            <span class="cscore">${m.ga}-${m.gb} (${m.winner})</span>
          </div>`;
        }).join('')}
      </div>
      ${active.length > 1 ? `<p class="muted" style="margin-top:8px">Equipos restantes: ${active.length}</p>` : ''}
    </div>`;
  el.innerHTML = html;
}

function renderEuropeTab(){
  const el = document.getElementById('tab-europe');
  if(!game.europe){
    el.innerHTML = '<div class="card"><h2>🌍 CHAMPIONS GLORY</h2><p class="muted">Solo los 4 primeros de 1ª División se clasifican para Europa. La competición empieza la próxima temporada.</p></div>';
    return;
  }
  const active = game.europe.teams.filter(t=>!t.eliminated);
  const sorted = [...game.europe.teams].sort((a,b)=>b.points-a.points);
  let html = `
    <div class="card">
      <h2>🌍 CHAMPIONS GLORY · Fase ${game.europeStage > 7 ? 'Eliminatorias' : 'Grupos (J'+game.europeStage+')'}</h2>
      ${game.europe.champion ? `<p style="color:var(--yellow);font-weight:800;margin-bottom:8px">🏆 Campeón: ${game.europe.champion}</p>` : ''}
      ${game.europeStage <= 7 ? `
        <div class="europe-group">
          <h4>Grupo</h4>
          ${sorted.map(t=>`<div class="europe-team ${t.isPlayer?'player':''}">
            <span>${t.name} ${t.eliminated?'❌':''}</span>
            <span>${t.points} pts</span>
          </div>`).join('')}
        </div>` : `
        <div class="cup-bracket">
          ${game.europe.matches.map(m=>{
            const isPlayer = m.a===game.club.name || m.b===game.club.name;
            const won = m.winner===game.club.name;
            return `<div class="cup-match ${isPlayer?(won?'win':'loss'):''}">
              <span class="cteams">${m.a} vs ${m.b}</span>
              <span class="cscore">${m.ga}-${m.gb} (${m.winner})</span>
            </div>`;
          }).join('')}
        </div>`}
      ${active.length > 1 ? `<p class="muted" style="margin-top:8px">Equipos restantes: ${active.length}</p>` : ''}
    </div>`;
  el.innerHTML = html;
}

function renderTrophiesTab(){
  const el = document.getElementById('tab-trophies');
  let html = `<div class="card"><h2>🏆 VITRINA DE TROFEOS</h2>`;
  if(game.trophies.length === 0){
    html += `<p class="muted">Aún no has ganado ningún trofeo.</p>`;
  } else {
    html += `<div class="trophy-grid">`;
    game.trophies.forEach(t=>{
      html += `<div class="trophy-item ${t.type||'gold'}">
        <div class="tico">${t.icon}</div>
        <div class="tname">${t.name}</div>
        <div class="tseason">T${t.season}</div>
      </div>`;
    });
    html += `</div>`;
  }
  html += `</div>`;
  if(game.leagueChampions && Object.keys(game.leagueChampions).length > 0){
    html += `<div class="card"><h2>📜 CAMPEONES HISTÓRICOS</h2>`;
    Object.keys(game.leagueChampions).forEach(leagueName=>{
      html += `<div class="history-league">
        <div class="hl-title">${leagueName}</div>
        <div class="hl-row"><span class="hl-champ">🏆 ${game.leagueChampions[leagueName]}</span></div>
      </div>`;
    });
    html += `</div>`;
  }
  el.innerHTML = html;
}