/* FÚTBOL GLORY v7.2 · 16 · Bolsa con modal reloj y botón Mis acciones */
let bourseLeagueFilter = 'all';
let showMyShares = false;

function renderBourseTab(){
  const el = document.getElementById('tab-bourse');
  if(!el) return;
  const clubs = [];
  LEAGUES.forEach(l=>{
    if(bourseLeagueFilter!=='all' && l.id!==parseInt(bourseLeagueFilter)) return;
    const cl = (l.teams_by_group && l.groups[0] && l.teams_by_group[l.groups[0]])
      ? [...new Set(Object.values(l.teams_by_group).flat())]
      : l.clubs;
    cl.forEach(c=>{ if(c!==game.club.name) clubs.push({name:c, league:l, value:getTeamValue(c), price:getSharePrice(c)}); });
  });
  clubs.sort((a,b)=>b.value-a.value);

  const sel = `<div class="league-selector">
    <label>Liga:</label>
    <select onchange="bourseLeagueFilter=this.value;renderBourseTab()">
      <option value="all" ${bourseLeagueFilter==='all'?'selected':''}>Todas</option>
      ${LEAGUES.map(l=>`<option value="${l.id}" ${bourseLeagueFilter==l.id.toString()?'selected':''}>${l.name}</option>`).join('')}
    </select>
  </div>`;

  const myList = Object.keys(game.clubShares).filter(k=>game.clubShares[k]>0);
  let myHtml = '';
  if(showMyShares){
    myHtml = myList.length
      ? `<div class="my-shares-panel">${myList.map(cn=>{
          const pct = game.clubShares[cn], ip = game.presidency[cn], pr = getSharePrice(cn);
          return `<div class="share-row">
            <div>
              <div class="share-club">${cn} ${ip?'👑':''}</div>
              <div class="muted" style="font-size:.7rem">1%: ${fmtMoney(pr)}</div>
            </div>
            <div class="share-actions">
              <span class="share-pct">${pct}%</span>
              ${!ip ? `<button class="btn tiny ghost" onclick="sellShare('${cn.replace(/'/g,"\\'")}')">Vender 1%</button>` : ''}
              ${pct>=51 && !ip ? `<button class="btn tiny purple" onclick="claimPresidency('${cn.replace(/'/g,"\\'")}')">Presidente</button>` : ''}
              ${ip ? `<button class="btn tiny purple" onclick="openPresidentPanel('${cn.replace(/'/g,"\\'")}')">Gestionar</button>` : ''}
            </div>
          </div>`;
        }).join('')}</div>`
      : '<div class="my-shares-panel"><p class="muted">No tienes acciones.</p></div>';
  }

  let presHtml = '';
  if(game.isPresident && game.presidentClub){
    presHtml = `<div class="president-banner">
      <div class="pb-info">
        <div class="pb-title">👑 Eres presidente de ${game.presidentClub}</div>
        <div class="pb-sub">Gestiona estadio, presupuesto, patrocinadores y empleados.</div>
      </div>
      <div class="pb-actions">
        <button class="btn small purple" onclick="openPresidentPanel('${game.presidentClub.replace(/'/g,"\\'")}')">GESTIONAR CLUB</button>
      </div>
    </div>`;
  }

  el.innerHTML = `
    ${presHtml}
    <div class="card neon">
      <h2>📈 BOLSA DE CLUBES</h2>
      <p class="muted" style="margin-bottom:12px">Compra % de cualquier club con el <strong>dial circular</strong>. Con 51% eres presidente. Si te destituyen, conservas acciones.</p>
      ${sel}
      <div class="vida-header" style="margin-bottom:12px">
        <div class="vida-money" style="border-color:var(--yellow);padding:12px"><div class="vval" style="font-size:1.4rem">${fmtMoney(game.personalMoney)}</div><div class="vlbl">💼 Disponible</div></div>
        <div class="vida-money" style="border-color:var(--purple);padding:12px"><div class="vval" style="font-size:1.4rem;color:var(--purple)">${myList.length}</div><div class="vlbl">🏦 Clubes con acciones</div></div>
      </div>
      <div class="bourse-grid">
        ${clubs.slice(0,60).map(c=>{
          const owned = game.clubShares[c.name]||0, ip = game.presidency[c.name];
          const cls = ip ? 'majority' : owned>0 ? 'owned' : '';
          return `<div class="bourse-item ${cls}">
            <div class="binfo">
              <div class="bname">${c.name} ${ip?'👑':''}</div>
              <div class="bleague">${c.league.name}</div>
              <div class="bvalue">Valor: ${fmtMoney(c.value)} · ${owned}% tuyo</div>
            </div>
            <div class="bactions">
              <button class="btn tiny" onclick="openBourseModal('${c.name.replace(/'/g,"\\'")}')">Comprar %</button>
            </div>
          </div>`;
        }).join('')}
      </div>
      <button class="bourse-big-btn" onclick="showMyShares=!showMyShares;renderBourseTab()">
        ${showMyShares?'▼':'▶'} MIS ACCIONES (${myList.length})
      </button>
      ${myHtml}
    </div>
  `;
}

/* Comprar N% (llamado desde el modal) */
function buyShares(clubName, pct){
  const per = getSharePrice(clubName);
  const tot = Math.round(per * pct);
  const owned = game.clubShares[clubName] || 0;
  if(owned + pct > 100){ notify('No puedes superar 100%','warn'); return; }
  if(game.personalMoney < tot){ notify('Sin dinero','error'); return; }
  game.personalMoney -= tot;
  game.clubShares[clubName] = owned + pct;
  addLog(`📈 Compraste ${pct}% de ${clubName} por ${fmtMoney(tot)}`);
  notify(`📈 +${pct}% de ${clubName} (${game.clubShares[clubName]}%)`,'money');
  if(game.clubShares[clubName] >= 51 && !game.presidency[clubName]){
    notify(`👑 ¡Tienes ${game.clubShares[clubName]}%! Puedes proclamarte presidente.`,'trophy');
  }
  checkAchievements();
  renderCareer();
}
function sellShare(c){
  const owned = game.clubShares[c] || 0;
  if(owned <= 0 || game.presidency[c]) return;
  const pr = Math.round(getSharePrice(c) * .95);
  game.personalMoney += pr;
  game.clubShares[c] = owned - 1;
  if(game.clubShares[c] === 0) delete game.clubShares[c];
  notify(`📉 +${fmtMoney(pr)}`,'money');
  renderCareer();
}
function claimPresidency(c){
  if((game.clubShares[c]||0) < 51){ notify('Necesitas 51%','error'); return; }
  if(game.club && game.club.name === c){ notify('No puedes ser presidente del club que entrenas','error'); return; }
  game.presidency[c] = true;
  game.isPresident = true;
  game.presidentClub = c;
  game.reputation += 20;
  notify(`👑 Presidente de ${c}`,'trophy');
  checkAchievements();
  renderCareer();
}