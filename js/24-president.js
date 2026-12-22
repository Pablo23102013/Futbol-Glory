/* FÚTBOL GLORY v7.2 · 24 · Gestión de presidente */

function renderPresidentFullPanel(){
  const club = game.presidentClub;
  if(!club) return '<p class="muted">No eres presidente de ningún club.</p>';

  const budget = (game.presidencyBudget && game.presidencyBudget[club]) || Math.round(getTeamValue(club) * 0.10);
  const stadium = (game.presidencyStadium && game.presidencyStadium[club]) || { level:1, capacity:15000, grass:1, store:0, museum:0 };
  const sponsors = (game.presidencySponsors && game.presidencySponsors[club]) || [
    { name: pick(SPONSOR_BRANDS), income: randInt(50000, 150000), years: 3, signed: true }
  ];
  const staff = (game.presidencyStaff && game.presidencyStaff[club]) || [];
  const isAlsoCoach = game.club && game.club.name === club;

  return `
    <div class="card" style="border-color:var(--purple);background:linear-gradient(135deg,rgba(170,68,255,.10),rgba(68,136,255,.04))">
      <h2 style="color:var(--purple)">👑 PRESIDENCIA · ${club}</h2>
      <p class="muted">${isAlsoCoach ? 'Eres presidente y entrenador del mismo club.' : 'Diriges el club desde el despacho. Puedes dejar de entrenar para centrarte en la gestión.'}</p>

      <div class="stats-grid" style="margin:12px 0">
        <div class="stat-box club"><div class="sval">${fmtMoney(budget)}</div><div class="slbl">Presupuesto club</div></div>
        <div class="stat-box"><div class="sval">${stadium.capacity}</div><div class="slbl">Capacidad estadio</div></div>
        <div class="stat-box"><div class="sval">${stadium.level}</div><div class="slbl">Nivel estadio</div></div>
        <div class="stat-box"><div class="sval">${sponsors.length}</div><div class="slbl">Patrocinadores</div></div>
      </div>

      <div class="tabs" style="margin-bottom:12px">
        <div class="tab ${presidentSubtab==='stadium'?'active':''}" onclick="switchPresidentSubtab('stadium')">🏟️ Estadio</div>
        <div class="tab ${presidentSubtab==='budget'?'active':''}" onclick="switchPresidentSubtab('budget')">💼 Presupuesto</div>
        <div class="tab ${presidentSubtab==='sponsors'?'active':''}" onclick="switchPresidentSubtab('sponsors')">🤝 Patrocinadores</div>
        <div class="tab ${presidentSubtab==='staff'?'active':''}" onclick="switchPresidentSubtab('staff')">👔 Empleados</div>
        <div class="tab ${presidentSubtab==='coach'?'active':''}" onclick="switchPresidentSubtab('coach')">🧑‍🏫 Entrenador</div>
      </div>
      <div id="presSubtabContent">
        ${renderPresidentSubtab(presidentSubtab, club, budget, stadium, sponsors, staff)}
      </div>

      ${!isAlsoCoach ? `<button type="button" class="btn purple full" style="margin-top:12px" onclick="leaveCoachToPreside()">DEJAR DE ENTRENAR Y GESTIONAR SOLO</button>` : ''}
    </div>
  `;
}

let presidentSubtab = 'stadium';
function switchPresidentSubtab(t){
  presidentSubtab = t;
  const c = document.getElementById('presSubtabContent');
  if(!c) return;
  const club = game.presidentClub;
  const budget = (game.presidencyBudget && game.presidencyBudget[club]) || Math.round(getTeamValue(club) * 0.10);
  const stadium = (game.presidencyStadium && game.presidencyStadium[club]) || { level:1, capacity:15000, grass:1, store:0, museum:0 };
  const sponsors = (game.presidencySponsors && game.presidencySponsors[club]) || [];
  const staff = (game.presidencyStaff && game.presidencyStaff[club]) || [];
  c.innerHTML = renderPresidentSubtab(t, club, budget, stadium, sponsors, staff);
}

function renderPresidentSubtab(t, club, budget, stadium, sponsors, staff){
  if(t==='stadium'){
    return `<div class="pres-panel"><div class="pres-section">
      <h3>🏟️ Estadio</h3>
      <p class="muted">Nivel ${stadium.level} · Capacidad ${stadium.capacity} · Césped ${stadium.grass} · Tienda ${stadium.store} · Museo ${stadium.museum}</p>
      <div class="pres-actions">
        <button type="button" class="btn tiny" ${budget<80000?'disabled':''} onclick="presUpgradeStadium('capacity')">Ampliar capacidad (80K€)</button>
        <button type="button" class="btn tiny" ${budget<30000?'disabled':''} onclick="presUpgradeStadium('grass')">Mejorar césped (30K€)</button>
        <button type="button" class="btn tiny" ${budget<60000?'disabled':''} onclick="presUpgradeStadium('store')">Construir tienda (60K€)</button>
        <button type="button" class="btn tiny" ${budget<120000?'disabled':''} onclick="presUpgradeStadium('museum')">Construir museo (120K€)</button>
      </div>
    </div></div>`;
  }
  if(t==='budget'){
    return `<div class="pres-panel"><div class="pres-section">
      <h3>💼 Presupuesto</h3>
      <p class="muted">Actual: <strong style="color:var(--blue)">${fmtMoney(budget)}</strong></p>
      <div class="pres-actions">
        <button type="button" class="btn tiny" onclick="presInjectBudget(100000)">Inyectar 100K€</button>
        <button type="button" class="btn tiny" onclick="presInjectBudget(1000000)">Inyectar 1M€</button>
      </div>
    </div></div>`;
  }
  if(t==='sponsors'){
    return `<div class="pres-panel"><div class="pres-section">
      <h3>🤝 Patrocinadores</h3>
      ${sponsors.length ? sponsors.map(s=>`<div class="property-item"><span class="pname">${s.name}</span><span class="pval">${fmtMoney(s.income)}/año (${s.years}a)</span></div>`).join('') : '<p class="muted">Sin patrocinadores.</p>'}
      <div class="pres-actions">
        <button type="button" class="btn tiny" onclick="presSignSponsor()">Firmar nuevo patrocinador</button>
      </div>
    </div></div>`;
  }
  if(t==='staff'){
    return `<div class="pres-panel"><div class="pres-section">
      <h3>👔 Empleados</h3>
      <p class="muted">${staff.length ? staff.map(s=>s.name).join(', ') : 'Ninguno'}</p>
      <div class="pres-actions">
        ${STAFF_OPTIONS.map(s=>`<button type="button" class="btn tiny" ${budget<s.cost?'disabled':''} onclick="presHireStaff('${s.id}')">${s.name} (${fmtMoney(s.cost)})</button>`).join('')}
      </div>
    </div></div>`;
  }
  if(t==='coach'){
    const isAlso = game.club && game.club.name === club;
    const hired = game.presidencyCoach?.[club];
    return `<div class="pres-panel"><div class="pres-section">
      <h3>🧑‍🏫 Entrenador</h3>
      <p class="muted">${isAlso ? 'Tú mismo eres el entrenador del club.' : (hired ? `Entrenador actual: ${hired}` : 'Como presidente, decides quién entrena.')}</p>
      ${!isAlso ? `<div class="pres-actions"><button type="button" class="btn tiny" onclick="presHireCoach()">Contratar entrenador</button></div>` : ''}
    </div></div>`;
  }
  return '';
}

function ensurePresidencyData(club){
  if(!game.presidencyBudget) game.presidencyBudget = {};
  if(!game.presidencyStadium) game.presidencyStadium = {};
  if(!game.presidencySponsors) game.presidencySponsors = {};
  if(!game.presidencyStaff) game.presidencyStaff = {};
  if(!game.presidencyOffers) game.presidencyOffers = {};
  if(!game.presidencyCoach) game.presidencyCoach = {};
  if(!game.presidencyBudget[club]) game.presidencyBudget[club] = Math.round(getTeamValue(club) * 0.10);
  if(!game.presidencyStadium[club]) game.presidencyStadium[club] = { level:1, capacity:15000, grass:1, store:0, museum:0 };
  if(!game.presidencySponsors[club]) game.presidencySponsors[club] = [{ name: pick(SPONSOR_BRANDS), income: randInt(50000, 150000), years: 3, signed: true }];
  if(!game.presidencyStaff[club]) game.presidencyStaff[club] = [];
  if(!game.presidencyOffers[club]) game.presidencyOffers[club] = [];
}
function presUpgradeStadium(type){
  const club = game.presidentClub; ensurePresidencyData(club);
  const costs = { capacity:80000, grass:30000, store:60000, museum:120000 };
  const cost = costs[type];
  if(game.presidencyBudget[club] < cost){ notify('Sin presupuesto','error'); return; }
  game.presidencyBudget[club] -= cost;
  const s = game.presidencyStadium[club];
  if(type==='capacity') s.capacity += 5000;
  else s[type]++;
  notify('🏟️ Estadio mejorado','success');
  switchPresidentSubtab('stadium');
}
function presInjectBudget(amount){
  if(game.personalMoney < amount){ notify('Sin dinero','error'); return; }
  const club = game.presidentClub; ensurePresidencyData(club);
  game.personalMoney -= amount;
  game.presidencyBudget[club] += amount;
  notify(`💼 +${fmtMoney(amount)} al club`,'money');
  switchPresidentSubtab('budget');
}
function presSignSponsor(){
  const club = game.presidentClub; ensurePresidencyData(club);
  const b = pick(SPONSOR_BRANDS.filter(x=>!game.presidencySponsors[club].some(s=>s.name===x)));
  if(!b){ notify('Sin patrocinadores disponibles','warn'); return; }
  game.presidencySponsors[club].push({ name:b, income: randInt(40000, 200000), years: randInt(1,3), signed:true });
  notify(`🤝 ${b} patrocina`,'success');
  switchPresidentSubtab('sponsors');
}
function presHireStaff(id){
  const club = game.presidentClub; ensurePresidencyData(club);
  const s = STAFF_OPTIONS.find(x=>x.id===id);
  if(!s || game.presidencyBudget[club] < s.cost){ notify('Sin presupuesto','error'); return; }
  game.presidencyBudget[club] -= s.cost;
  game.presidencyStaff[club].push({ id, name:s.name });
  notify(`👔 ${s.name} contratado`,'success');
  switchPresidentSubtab('staff');
}
function presHireCoach(){
  const club = game.presidentClub; ensurePresidencyData(club);
  const name = randomName();
  game.presidencyCoach[club] = name;
  notify(`🧑‍🏫 Nuevo entrenador: ${name}`,'success');
  addLog(`🧑‍🏫 Presidente de ${club} contrató a ${name}`);
  switchPresidentSubtab('coach');
}
function leaveCoachToPreside(){
  if(!game.isPresident || !game.presidentClub) return;
  if(!confirm('¿Dejar de entrenar y gestionar solo tu club presidido?')) return;
  game.club = { name: game.presidentClub, color: CLUB_COLORS?.[game.presidentClub] || '#00ff88', role: 'Presidente' };
  game.isYouth = false;
  game.league = { id: 1, name: 'Liga', group: 'Liga', isAmistar: false };
  for(const l of (LEAGUES||[])){
    const all = l.teams_by_group ? Object.values(l.teams_by_group).flat() : (l.clubs||[]);
    if(all.includes(game.presidentClub)){
      game.league = { id:l.id, name:l.name, group: (l.groups?.[0]||'Liga'), isAmistar:false };
      break;
    }
  }
  game.squad = generateSquad();
  game.contractRemaining = 1;
  notify('👑 Ahora gestionas tu club como presidente','trophy');
  addLog('👑 Dejaste de entrenar para presidir');
  renderCareer({full:true});
}