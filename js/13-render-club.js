/* =========================================================
   FÚTBOL GLORY v7 - 13 · Pestaña Club y panel de presidente
   ========================================================= */

function renderClubTab(){
  const el = document.getElementById('tab-club');
  const attrs = game.attributes;
  const getFill = v => v >= 65 ? 'fill-good' : v >= 40 ? 'fill-mid' : 'fill-bad';
  const getLabel = v => v >= 65 ? 'Bien' : v >= 40 ? 'Regular' : 'Mal';
  let html = `
    <div class="card">
      <div class="club-header">
        <div class="club-crest" style="background:${game.club.color}">${game.club.name.substring(0,2).toUpperCase()}</div>
        <div class="club-info">
          <h2>${game.club.name} ${game.isPresident?'👑':''}</h2>
          <div class="league">${game.league.name} · ${game.league.group}</div>
          <div class="role">${game.isPresident?'Presidente (no entrenador)':game.club.role} · ${game.nickname}</div>
        </div>
      </div>
      <div class="stats-grid" style="margin-top:12px">
        <div class="stat-box club"><div class="sval">${fmtMoney(game.clubBudget)}</div><div class="slbl">Presupuesto club</div></div>
        <div class="stat-box personal"><div class="sval">${fmtMoney(game.stats.salary)}</div><div class="slbl">Salario anual</div></div>
        <div class="stat-box"><div class="sval">${game.contractRemaining}</div><div class="slbl">Años contrato</div></div>
        <div class="stat-box"><div class="sval">${game.clubStadium.capacity}</div><div class="slbl">Capacidad estadio</div></div>
      </div>
      <div class="contract-info">
        <div class="contract-chip">🏦 Banco: <strong>${fmtMoney(game.bank)}</strong></div>
        <div class="contract-chip">🛡️ Seguro: <strong>${game.insurance===0?'Ninguno':game.insurance===1?'Básico':'Premium'}</strong></div>
      </div>
    </div>
    <div class="card">
      <h2>📈 ESTADO DEL CLUB</h2>
      <div class="status-graph">
        <div class="status-row">
          <div class="sheader"><span>💪 Ánimo del equipo</span><span class="sval">${game.teamSpirit}% · ${getLabel(game.teamSpirit)}</span></div>
          <div class="sbar"><div class="sfill ${getFill(game.teamSpirit)}" style="width:${game.teamSpirit}%"></div></div>
        </div>
        <div class="status-row">
          <div class="sheader"><span>🏛️ Relación con el Presidente</span><span class="sval">${game.presidentRelation}% · ${getLabel(game.presidentRelation)}</span></div>
          <div class="sbar"><div class="sfill ${getFill(game.presidentRelation)}" style="width:${game.presidentRelation}%"></div></div>
        </div>
        <div class="status-row">
          <div class="sheader"><span>👥 Afición</span><span class="sval">${game.fanHappiness}% · ${getLabel(game.fanHappiness)}</span></div>
          <div class="sbar"><div class="sfill ${getFill(game.fanHappiness)}" style="width:${game.fanHappiness}%"></div></div>
        </div>
      </div>
      ${game.rivalClub ? `<p class="muted" style="margin-top:12px;font-size:.75rem">⚔️ Rival histórico: <strong>${game.rivalClub}</strong> · Derbis ganados: ${game.stats.derbyWins||0}</p>` : ''}
    </div>
    <div class="card">
      <h2>📊 ATRIBUTOS</h2>
      <div class="attr-alloc">
        ${Object.keys(ATTR_NAMES).map(a=>`
          <div class="attr-row">
            <div class="name">${ATTR_NAMES[a]}</div>
            <div class="bar"><div class="bar-fill" style="width:${attrs[a]}%"></div></div>
            <div class="val">${attrs[a]}</div>
          </div>`).join('')}
      </div>
    </div>`;
  if(game.isPresident && game.presidentClub === game.club.name){
    html += renderPresidentPanel();
  }
  Object.keys(game.presidency || {}).forEach(clubName=>{
    if(game.presidency[clubName] && clubName !== game.club.name){
      html += `<div class="card" style="border-color:var(--purple)">
        <h2 style="color:var(--purple)">👑 Presidente de ${clubName}</h2>
        <p class="muted">Gestiona este club desde la pestaña Bolsa.</p>
        <button class="btn purple full" onclick="openPresidentPanel('${clubName.replace(/'/g,"\\'")}')">Abrir panel de ${clubName}</button>
      </div>`;
    }
  });
  el.innerHTML = html;
}
function renderPresidentPanel(){
  const tab = game.presidentPanelTab;
  let html = `<div class="card" style="border-color:var(--purple);background:linear-gradient(135deg,rgba(170,68,255,.08),rgba(68,136,255,.04))">
    <h2 style="color:var(--purple)">👑 PANEL DE PRESIDENTE · ${game.presidentClub}</h2>
    <div class="tabs" style="margin-bottom:12px">
      <div class="tab ${tab==='stadium'?'active':''}" onclick="setPresTab('stadium')">🏟️ Estadio</div>
      <div class="tab ${tab==='budget'?'active':''}" onclick="setPresTab('budget')">💼 Presupuesto</div>
      <div class="tab ${tab==='sponsors'?'active':''}" onclick="setPresTab('sponsors')">🤝 Patrocinadores</div>
      <div class="tab ${tab==='staff'?'active':''}" onclick="setPresTab('staff')">👔 Empleados</div>
      <div class="tab ${tab==='offers'?'active':''}" onclick="setPresTab('offers')">📨 Ofertas</div>
    </div>`;
  if(tab==='stadium'){
    html += `<div class="pres-panel">
      <div class="pres-section">
        <h3>🏟️ Estadio</h3>
        <p class="muted">Nivel ${game.clubStadium.level} · Capacidad ${game.clubStadium.capacity} · Césped nivel ${game.clubStadium.grass} · Tienda nivel ${game.clubStadium.store} · Museo nivel ${game.clubStadium.museum}</p>
        <div class="pres-actions">
          <button class="btn tiny" ${game.clubBudget<50000?'disabled':''} onclick="upgradeStadium('capacity')">Ampliar capacidad (50K€)</button>
          <button class="btn tiny" ${game.clubBudget<20000?'disabled':''} onclick="upgradeStadium('grass')">Mejorar césped (20K€)</button>
          <button class="btn tiny" ${game.clubBudget<40000?'disabled':''} onclick="upgradeStadium('store')">Construir tienda (40K€)</button>
          <button class="btn tiny" ${game.clubBudget<80000?'disabled':''} onclick="upgradeStadium('museum')">Construir museo (80K€)</button>
        </div>
      </div>
    </div>`;
  } else if(tab==='budget'){
    html += `<div class="pres-panel">
      <div class="pres-section">
        <h3>💼 Presupuesto</h3>
        <p class="muted">Presupuesto actual: <strong style="color:var(--blue)">${fmtMoney(game.clubBudget)}</strong></p>
        <p class="muted">Ingresos por jornada: Taquilla ${fmtMoney(game.lastTicketIncome||0)} + Patrocinadores ${fmtMoney(game.lastSponsorIncome||0)}</p>
        <div class="pres-actions">
          <button class="btn tiny" onclick="injectBudget()">Inyectar 50K€ de tu dinero personal</button>
        </div>
      </div>
    </div>`;
  } else if(tab==='sponsors'){
    html += `<div class="pres-panel">
      <div class="pres-section">
        <h3>🤝 Patrocinadores</h3>
        ${game.sponsors.length === 0 ? '<p class="muted">Sin patrocinadores.</p>' : ''}
        ${game.sponsors.map((s,i)=>`<div class="property-item">
          <span class="pname">${s.name}</span>
          <span class="pval">${fmtMoney(s.income)}/año (${s.years} años)</span>
        </div>`).join('')}
        <div class="pres-actions">
          <button class="btn tiny" onclick="signSponsor()">Firmar nuevo patrocinador</button>
        </div>
      </div>
    </div>`;
  } else if(tab==='staff'){
    html += `<div class="pres-panel">
      <div class="pres-section">
        <h3>👔 Empleados</h3>
        <p class="muted">Empleados actuales: ${game.staff.length === 0 ? 'Ninguno' : game.staff.map(s=>s.name).join(', ')}</p>
        <div class="pres-actions">
          ${STAFF_OPTIONS.map(s=>`<button class="btn tiny" ${game.clubBudget<s.cost?'disabled':''} onclick="hireStaff('${s.id}')">${s.name} (${fmtMoney(s.cost)})</button>`).join('')}
        </div>
      </div>
    </div>`;
  } else if(tab==='offers'){
    html += `<div class="pres-panel">
      <div class="pres-section">
        <h3>📨 Ofertas por jugadores</h3>
        ${game.playerOffers.length === 0 ? '<p class="muted">No hay ofertas pendientes.</p>' : ''}
        ${game.playerOffers.map((o,i)=>`<div class="market-item">
          <div class="minfo"><div class="mname">${o.player}</div><div class="mdetail">${o.buyer} ofrece ${fmtMoney(o.amount)}</div></div>
          <div class="mprice">${fmtMoney(o.amount)}</div>
          <button class="btn tiny" onclick="acceptPlayerOffer(${i})">Aceptar</button>
          <button class="btn tiny ghost" onclick="rejectPlayerOffer(${i})">Rechazar</button>
        </div>`).join('')}
      </div>
    </div>`;
  }
  html += '</div>';
  return html;
}
function setPresTab(id){ game.presidentPanelTab = id; renderCareer(); }
function upgradeStadium(type){
  const costs = { capacity:50000, grass:20000, store:40000, museum:80000 };
  const cost = costs[type];
  if(game.clubBudget < cost){ notify('Sin presupuesto','error'); return; }
  game.clubBudget -= cost;
  if(type==='capacity') game.clubStadium.capacity += 2000;
  else if(type==='grass') game.clubStadium.grass++;
  else if(type==='store') game.clubStadium.store++;
  else if(type==='museum') game.clubStadium.museum++;
  addLog(`🏟️ Mejora de estadio: ${type}`);
  notify(`🏟️ Estadio mejorado: ${type}`,'success');
  renderCareer();
}
function injectBudget(){
  if(game.personalMoney < 50000){ notify('No tienes 50K€ personales','error'); return; }
  game.personalMoney -= 50000;
  game.clubBudget += 50000;
  addLog('💼 Inyectaste 50K€ al club');
  notify('💼 +50K€ al presupuesto del club','money');
  renderCareer();
}
function signSponsor(){
  const brand = pick(SPONSOR_BRANDS.filter(b=>!game.sponsors.some(s=>s.name===b)));
  if(!brand){ notify('No hay patrocinadores disponibles','warn'); return; }
  const income = randInt(30000, 250000);
  game.sponsors.push({ name:brand, income, years:randInt(1,3), signed:true });
  addLog(`🤝 Nuevo patrocinador: ${brand} (${fmtMoney(income)}/año)`);
  notify(`🤝 ${brand} patrocina al club`,'success');
  renderCareer();
}
function hireStaff(id){
  const s = STAFF_OPTIONS.find(x=>x.id===id);
  if(!s) return;
  if(game.clubBudget < s.cost){ notify('Sin presupuesto','error'); return; }
  if(game.staff.some(x=>x.id===id)){ notify('Ya tienes ese empleado','warn'); return; }
  game.clubBudget -= s.cost;
  game.staff.push({ id, name:s.name });
  if(id==='director'){ game.attributes.scouting += 5; game.attributes.negotiation += 3; }
  else if(id==='scout'){ game.attributes.scouting += 8; }
  else if(id==='fitness'){ game.attributes.motivation += 5; game.attributes.tactics += 3; }
  addLog(`👔 Contratado: ${s.name}`);
  notify(`👔 ${s.name} contratado`,'success');
  renderCareer();
}
function acceptPlayerOffer(i){
  const o = game.playerOffers[i];
  if(!o) return;
  game.clubBudget += o.amount;
  const idx = game.squad.findIndex(p=>p.name===o.player);
  if(idx>=0) game.squad.splice(idx,1);
  game.playerOffers.splice(i,1);
  addLog(`💸 Vendido ${o.player} a ${o.buyer} por ${fmtMoney(o.amount)}`);
  notify(`💸 ${o.player} vendido`,'money');
  renderCareer();
}
function rejectPlayerOffer(i){
  game.playerOffers.splice(i,1);
  notify('Oferta rechazada','warn');
  renderCareer();
}
function openPresidentPanel(clubName){
  game.presidentClub = clubName;
  game.isPresident = true;
  game.presidentPanelTab = 'stadium';
  renderCareer();
}