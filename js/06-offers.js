/* =========================================================
   FÚTBOL GLORY v7 - 06 · Ofertas y restricción de entrenador
   ========================================================= */

function getMajorityClubLevels(){
  const levels = [];
  Object.keys(game.clubShares || {}).forEach(clubName=>{
    if((game.clubShares[clubName]||0) >= 51){
      for(const l of LEAGUES){
        if(l.clubs.includes(clubName)){
          levels.push({ club:clubName, level: getLeagueLevel(l.id), leagueName:l.name, leagueId:l.id });
          break;
        }
      }
    }
  });
  return levels;
}
function getMinTrainableLeagueLevel(){
  const majorities = getMajorityClubLevels();
  if(majorities.length === 0) return 1;
  const minLevel = Math.min(...majorities.map(m=>m.level));
  return Math.max(1, minLevel - 2);
}
function canTrainLeague(leagueId){
  const level = getLeagueLevel(leagueId);
  return level >= getMinTrainableLeagueLevel();
}
function getMaxSalaryForClub(clubName){
  const value = getTeamValue(clubName);
  return Math.round(value * 0.20);
}

function generateOffers(){
  const ovr = game.ovr;
  const offers = [];
  const mods = getDifficultyMods();
  const salaryMult = mods.salaryMult;
  const budgetMult = mods.budgetMult;
  const lowest = getLowestLeague();
  const div2 = LEAGUES.find(l=>l.id===2);
  const div1 = LEAGUES.find(l=>l.id===1);
  const rfef1 = LEAGUES.find(l=>l.id===3);
  const rfef2 = LEAGUES.find(l=>l.id===4);

  offers.push({
    id:'A', club:pick(lowest.clubs), league:lowest, group:pick(lowest.groups),
    role:'Primer Entrenador', budget:0, salary:Math.round(12000*salaryMult), duration:1,
    desc:'Jefe absoluto. Presupuesto cero y presión máxima.',
    pros:['Control total','Ascenso rápido'], cons:['Presupuesto 0','Presión máxima'], difficulty:'Alta'
  });
  offers.push({
    id:'B', club:pick(rfef2.clubs), league:rfef2, group:'Liga Amistar',
    role:'Entrenador Infantil A', budget:Math.round(50000*budgetMult), salary:Math.round(18000*salaryMult), duration:4,
    desc:'Instalaciones top y 4 años para demostrar.',
    pros:['Instalaciones top','4 años'], cons:['Poco protagonismo','Liga Amistar'], difficulty:'Baja',
    isYouth:true, amistarLevel:1
  });
  offers.push({
    id:'C', club:pick(rfef2.clubs), league:rfef2, group:pick(rfef2.groups),
    role:'Segundo Entrenador', budget:Math.round(20000*budgetMult), salary:Math.round(15000*salaryMult), duration:2,
    desc:'Aprendes rápido junto a un veterano.',
    pros:['Aprendizaje rápido'], cons:['Sin control total'], difficulty:'Media'
  });
  if(ovr>=25){
    offers.push({
      id:'D', club:pick(rfef2.clubs), league:rfef2, group:pick(rfef2.groups),
      role:'Primer Entrenador', budget:Math.round(30000*budgetMult), salary:Math.round(22000*salaryMult), duration:2,
      desc:'Primer entrenador en 2ª RFEF.',
      pros:['Control total','Liga nacional'], cons:['Presupuesto ajustado'], difficulty:'Media'
    });
  }
  if(ovr>=40){
    offers.push({
      id:'E', club:pick(rfef1.clubs), league:rfef1, group:pick(rfef1.groups),
      role:'Primer Entrenador', budget:Math.round(80000*budgetMult), salary:Math.round(35000*salaryMult), duration:2,
      desc:'1ª RFEF. El salto a categoría nacional.',
      pros:['Categoría nacional'], cons:['Exigencia alta'], difficulty:'Alta'
    });
  }
  if(ovr>=55){
    offers.push({
      id:'F', club:pick(div2.clubs), league:div2, group:'Liga',
      role:'Primer Entrenador', budget:Math.round(150000*budgetMult), salary:Math.round(55000*salaryMult), duration:3,
      desc:'2ª División. Fútbol profesional.',
      pros:['Fútbol profesional'], cons:['Presión alta'], difficulty:'Alta'
    });
  }
  if(ovr>=70){
    offers.push({
      id:'G', club:pick(div2.clubs), league:div2, group:'Liga',
      role:'Primer Entrenador', budget:Math.round(500000*budgetMult), salary:Math.round(120000*salaryMult), duration:3,
      desc:'2ª División. Un club histórico busca entrenador.',
      pros:['Segunda División'], cons:['Presión máxima'], difficulty:'Muy alta'
    });
  }
  if(ovr>=85){
    offers.push({
      id:'H', club:pick(div1.clubs), league:div1, group:'Liga',
      role:'Primer Entrenador', budget:Math.round(2000000*budgetMult), salary:Math.round(300000*salaryMult), duration:3,
      desc:'1ª División. El sueño de cualquier entrenador.',
      pros:['Primera División'], cons:['Presión extrema'], difficulty:'Extrema'
    });
  }
  return offers.filter(o=>{
    if(game.presidency[o.club]) return false;
    if(!canTrainLeague(o.league.id)) return false;
    const maxSal = getMaxSalaryForClub(o.club);
    if(o.salary > maxSal) o.salary = maxSal;
    return true;
  });
}
function renderOffers(){
  const list = document.getElementById('offersList');
  list.innerHTML = '';
  const offers = generateOffers();
  if(offers.length===0){
    const majorities = getMajorityClubLevels();
    const minLevel = getMinTrainableLeagueLevel();
    list.innerHTML = `<p class="muted">No hay ofertas disponibles ahora mismo.${majorities.length>0?` Tienes mayoría en ${majorities.map(m=>m.club+' ('+m.leagueName+')').join(', ')} y solo puedes entrenar clubes de nivel ${minLevel} o superior.`:''}</p>`;
    return;
  }
  offers.forEach((o,i)=>{
    const div = document.createElement('div');
    div.className = 'offer';
    div.style.animationDelay = (i*0.1)+'s';
    const color = CLUB_COLORS[o.club] || '#00ff88';
    div.innerHTML = `
      <div class="ohead">
        <div>
          <div class="oclub" style="color:${color}">${o.club}</div>
          <div class="oleague">${o.league.name} · ${o.group}</div>
          <div class="orole">${o.role}</div>
        </div>
        <div class="obadge">${o.difficulty}</div>
      </div>
      <div class="odesc">${o.desc}</div>
      <div class="opros">
        ${o.pros.map(p=>`<span>+ ${p}</span>`).join('')}
        ${o.cons.map(c=>`<span style="color:var(--red)">− ${c}</span>`).join('')}
      </div>
      <div class="contract-info">
        <div class="contract-chip">📄 ${o.duration} temporada${o.duration>1?'s':''}</div>
        <div class="contract-chip">💰 ${fmtMoney(o.salary)}/año</div>
        <div class="contract-chip">🏦 ${fmtMoney(o.budget)}</div>
      </div>`;
    div.onclick = ()=>{
      document.querySelectorAll('.offer').forEach(el=>el.classList.remove('selected'));
      div.classList.add('selected');
      setTimeout(()=>acceptOffer(o), 300);
    };
    list.appendChild(div);
  });
}
function acceptOffer(o){
  if(!canTrainLeague(o.league.id)){
    const majorities = getMajorityClubLevels();
    const highest = [...majorities].sort((a,b)=>b.level-a.level)[0];
    notify(`No puedes entrenar en ${o.league.name}: tienes mayoría en ${highest.club} (${highest.leagueName}). Solo puedes entrenar hasta 2 categorías por debajo.`,'error');
    return;
  }
  game.club = { name:o.club, color:CLUB_COLORS[o.club]||'#00ff88', role:o.role };
  game.league = { id:o.league.id, name:o.league.name, group:o.group, isAmistar:!!o.isYouth };
  game.isYouth = !!o.isYouth;
  game.stats.salary = o.salary;
  game.clubBudget = o.budget;
  game.contractRemaining = o.duration;
  game.contractTotal = o.duration;
  game.pendingRenewal = false;
  game.midseasonResolved = false;
  game.midseasonPending = false;

  if(o.isYouth){
    game.amistarLevel = o.amistarLevel || 1;
    game.league.name = AMISTAR_LEVELS[game.amistarLevel-1].name;
    game.league.group = 'Liga Amistar';
    game.league.id = game.amistarLevel;
    const amistar = AMISTAR_LEVELS[game.amistarLevel-1];
    if(amistar.groups && amistar.groups.length > 0){
      const grp = pick(amistar.groups);
      game.amistarGroup = grp.name;
      game.amistarClubs = grp.clubs;
    } else {
      game.amistarGroup = null;
      game.amistarClubs = amistar.clubs;
    }
  } else {
    if(o.league.groups.length > 1 && o.league.teams_by_group){
      if(!o.league.teams_by_group[o.group]){
        game.league.group = pick(o.league.groups);
      }
    }
  }

  const leagueClubs = game.isYouth
    ? (game.amistarClubs || AMISTAR_LEVELS[game.amistarLevel-1].clubs)
    : (LEAGUES.find(l=>l.id===game.league.id).teams_by_group && LEAGUES.find(l=>l.id===game.league.id).teams_by_group[game.league.group])
      || LEAGUES.find(l=>l.id===game.league.id).clubs;

  game.rivalClub = leagueClubs.find(c=>c!==game.club.name) || null;
  game.squad = generateSquad();
  game.sponsors = generateSponsors();
  game.staff = [];
  game.clubStadium = { level:1, capacity:5000, grass:1, store:0, museum:0 };
  addLog(`📩 Aceptada oferta como ${o.role} en ${o.club} (${game.league.name}). Contrato ${o.duration} temporada(s).`);
  notify(`¡Fichado por ${o.club}!`,'success');
  generateLeagueTable();
  generateCup();
  generateObjective();
  saveGame();
  showScreen('career');
}
function skipOffers(){
  if(!game.club){ notify('Debes aceptar una oferta primero','error'); return; }
  game.contractRemaining--;
  if(game.contractRemaining <= 0) game.pendingRenewal = true;
  generateLeagueTable();
  generateCup();
  generateObjective();
  saveGame();
  showScreen('career');
}
function generateSponsors(){
  const sponsors = [];
  const num = randInt(2,4);
  for(let i=0;i<num;i++){
    const brand = pick(SPONSOR_BRANDS);
    const income = randInt(20000, 200000);
    sponsors.push({ name:brand, income, years:randInt(1,3), signed:true });
  }
  return sponsors;
}