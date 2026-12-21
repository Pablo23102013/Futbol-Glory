/* =========================================================
   FÚTBOL GLORY v7 - 16 · Pestaña Bolsa
   ========================================================= */

let bourseLeagueFilter = 'all';
function renderBourseTab(){
  const el = document.getElementById('tab-bourse');
  const currentLevel = getLeagueLevel(game.league.id);
  let selector = `<div class="league-selector">
    <label>Filtrar por liga:</label>
    <select id="bourseLeagueSelect" onchange="bourseLeagueFilter=this.value;renderBourseTab()">
      <option value="all" ${bourseLeagueFilter==='all'?'selected':''}>Todas las ligas</option>
      ${LEAGUES.filter(l=>getLeagueLevel(l.id) >= 1 && getLeagueLevel(l.id) <= currentLevel + 2).map(l=>`<option value="${l.id}" ${bourseLeagueFilter==l.id.toString()?'selected':''}>${l.name}</option>`).join('')}
    </select>
  </div>`;
  const clubs = [];
  LEAGUES.forEach(l=>{
    const lv = getLeagueLevel(l.id);
    if(lv >= 1 && lv <= currentLevel + 2){
      if(bourseLeagueFilter !== 'all' && l.id !== parseInt(bourseLeagueFilter)) return;
      const clubList = (l.teams_by_group && l.groups[0] && l.teams_by_group[l.groups[0]])
        ? [...new Set(Object.values(l.teams_by_group).flat())]
        : l.clubs;
      clubList.forEach(c=>{
        if(c !== game.club.name){
          clubs.push({ name:c, league:l, value:getTeamValue(c), price:getSharePrice(c) });
        }
      });
    }
  });
  clubs.sort((a,b)=>b.value-a.value);
  const minTrainLevel = getMinTrainableLeagueLevel();
  const majorityLevels = getMajorityClubLevels();
  const restrictionActive = majorityLevels.length > 0;
  let html = `
    <div class="card neon">
      <h2>📈 BOLSA DE CLUBES</h2>
      <p class="muted" style="margin-bottom:12px">Compra acciones de cualquier club. Con el 51% te conviertes en presidente. Si te destituyen, conservas las acciones.</p>
      ${restrictionActive ? `
        <div class="challenge-banner" style="border-color:var(--orange);background:linear-gradient(135deg,rgba(255,136,0,.15),rgba(255,170,0,.08));margin-bottom:12px">
          <div class="ctitle">⚠️ RESTRICCIÓN DE ENTRENADOR</div>
          <div>Tienes acciones mayoritarias en ${majorityLevels.map(m=>`${m.club} (${m.leagueName})`).join(', ')}. Como entrenador solo puedes aceptar clubes de nivel ${minTrainLevel} o superior (hasta 2 categorías por debajo).</div>
        </div>` : ''}
      ${selector}
      <div class="vida-header" style="margin-bottom:12px">
        <div class="vida-money" style="border-color:var(--yellow);padding:12px">
          <div class="vval" style="font-size:1.4rem">${fmtMoney(game.personalMoney)}</div>
          <div class="vlbl">💼 Disponible</div>
        </div>
        <div class="vida-money" style="border-color:var(--purple);background:linear-gradient(135deg,rgba(170,68,255,.15),rgba(68,136,255,.05));padding:12px">
          <div class="vval" style="font-size:1.4rem;color:var(--purple)">${Object.keys(game.clubShares).filter(k=>game.clubShares[k]>0).length}</div>
          <div class="vlbl">🏦 Clubes con acciones</div>
        </div>
      </div>
      <div class="bourse-grid">
        ${clubs.slice(0,50).map((c,i)=>{
          const owned = game.clubShares[c.name] || 0;
          const isPres = game.presidency[c.name];
          const cls = isPres ? 'majority' : owned>0 ? 'owned' : '';
          const canBuy = game.personalMoney >= c.price;
          const canSell = owned > 0 && !isPres;
          return `<div class="bourse-item ${cls}">
            <div class="binfo">
              <div class="bname">${c.name} ${isPres?'👑':''}</div>
              <div class="bleague">${c.league.name}</div>
              <div class="bvalue">Valor: ${fmtMoney(c.value)} · ${owned}% tuyo</div>
            </div>
            <div class="bactions">
              <button class="btn tiny" ${!canBuy?'disabled':''} onclick="buyShare('${c.name.replace(/'/g,"\\'")}')">Comprar 1% (${fmtMoney(c.price)})</button>
              <button class="btn tiny ghost" ${!canSell?'disabled':''} onclick="sellShare('${c.name.replace(/'/g,"\\'")}')">Vender</button>
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>
    <div class="card">
      <h2>📊 MIS ACCIONES</h2>
      ${Object.keys(game.clubShares).filter(k=>game.clubShares[k]>0).length===0 ? '<p class="muted">No tienes acciones todavía.</p>' : ''}
      ${Object.keys(game.clubShares).filter(k=>game.clubShares[k]>0).map(clubName=>{
        const pct = game.clubShares[clubName];
        const isPres = game.presidency[clubName];
        return `<div class="property-item">
          <span class="pname">${clubName} ${isPres?'👑 PRESIDENTE':''}</span>
          <span class="pval">${pct}%</span>
          ${pct >= 51 && !isPres ? `<button class="btn tiny purple" onclick="claimPresidency('${clubName.replace(/'/g,"\\'")}')">Proclamar presidente</button>` : ''}
        </div>`;
      }).join('')}
    </div>`;
  el.innerHTML = html;
}
function buyShare(clubName){
  const price = getSharePrice(clubName);
  if(game.personalMoney < price){ notify('No tienes dinero suficiente','error'); return; }
  if((game.clubShares[clubName]||0) >= 100){ notify('Ya tienes el 100%','warn'); return; }
  game.personalMoney -= price;
  game.clubShares[clubName] = (game.clubShares[clubName]||0) + 1;
  addLog(`📈 Compraste 1% de ${clubName}. Total: ${game.clubShares[clubName]}%`);
  notify(`📈 +1% de ${clubName} (${game.clubShares[clubName]}%)`,'money');
  if(game.clubShares[clubName] >= 51 && !game.presidency[clubName]){
    notify(`👑 ¡Tienes ${game.clubShares[clubName]}% de ${clubName}! Puedes proclamarte presidente.`,'trophy');
  }
  checkAchievements();
  renderCareer();
}
function sellShare(clubName){
  const owned = game.clubShares[clubName] || 0;
  if(owned <= 0){ notify('No tienes acciones de ese club','warn'); return; }
  if(game.presidency[clubName]){
    notify('No puedes vender acciones mientras seas presidente','warn');
    return;
  }
  const price = Math.round(getSharePrice(clubName) * 0.95);
  game.personalMoney += price;
  game.clubShares[clubName] = owned - 1;
  if(game.clubShares[clubName] === 0) delete game.clubShares[clubName];
  addLog(`📉 Vendiste 1% de ${clubName} por ${fmtMoney(price)}`);
  notify(`📉 +${fmtMoney(price)}`,'money');
  renderCareer();
}
function claimPresidency(clubName){
  if((game.clubShares[clubName]||0) < 51){ notify('Necesitas al menos 51%','error'); return; }
  if(game.club && game.club.name === clubName){
    notify('No puedes ser presidente del club que entrenas. Renuncia primero.','error');
    return;
  }
  game.presidency[clubName] = true;
  game.isPresident = true;
  game.presidentClub = clubName;
  game.reputation += 20;
  addLog(`👑 ¡Proclamado presidente de ${clubName}!`);
  notify(`👑 ¡Presidente de ${clubName}!`,'trophy');
  checkAchievements();
  renderCareer();
}