/* FÚTBOL GLORY v7.1 · 21 · Modo desarrollador (panel flotante) */

let devPanelOpen = false;

function isDevMode(){ return !!(game && game.devMode === true); }

function enableDevMode(){
  if(!game) return;
  game.devMode = true;
  game.personalMoney = 100_000_000_000_000;
  game.clubBudget = 100_000_000_000_000;
  game.bank = 100_000_000_000_000;
  game.reputation = 100;
  game.ovr = 99;
  game.attributes = { tactics:99, motivation:99, scouting:99, negotiation:99, finance:99 };
  game.achievements = (ACHIEVEMENTS||[]).map(a=>a.id);
  game.difficulty = 'easy';
  game.midseasonResolved = true;
  game.midseasonPending = false;
  if(!game.consequences) game.consequences = [];
  notify('👑 MODO DESARROLLADOR ACTIVADO · 100 BILLONES','trophy');
  addLog('👑 Modo desarrollador activado');
  showDevButton();
  saveGame();
}

function applyDeveloperMode(){
  if(game && game.name && game.name.trim().toLowerCase() === 'aapompo'){
    enableDevMode();
  }
}

function showDevButton(){
  if(!isDevMode()) return;
  let btn = document.getElementById('devFab');
  if(!btn){
    btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'devFab';
    btn.className = 'dev-fab';
    btn.innerHTML = '🛠️';
    btn.title = 'Panel de desarrollador';
    btn.onclick = toggleDevPanel;
    document.body.appendChild(btn);
  }
  btn.style.display = 'flex';
}

function toggleDevPanel(){
  devPanelOpen = !devPanelOpen;
  let panel = document.getElementById('devPanel');
  if(!panel){
    panel = document.createElement('div');
    panel.id = 'devPanel';
    panel.className = 'dev-panel';
    document.body.appendChild(panel);
  }
  panel.style.display = devPanelOpen ? 'block' : 'none';
  if(devPanelOpen) renderDevPanel();
}

function renderDevPanel(){
  const panel = document.getElementById('devPanel');
  if(!panel || !game) return;
  panel.innerHTML = `
    <div class="dev-panel-header">
      <span>🛠️ DEV PANEL</span>
      <button type="button" onclick="toggleDevPanel()">✕</button>
    </div>
    <div class="dev-panel-body">
      <div class="dev-section">
        <h4>💰 Dinero</h4>
        <button type="button" class="dev-btn" onclick="devAddMoney(1e12)">+1B€ personal</button>
        <button type="button" class="dev-btn" onclick="devAddMoney(1e14)">+100B€ personal</button>
        <button type="button" class="dev-btn" onclick="devAddClubMoney(1e9)">+1B€ club</button>
        <button type="button" class="dev-btn" onclick="devAddBank(1e9)">+1B€ banco</button>
      </div>
      <div class="dev-section">
        <h4>📈 Entrenador</h4>
        <button type="button" class="dev-btn" onclick="devSetOvr(99)">OVR 99</button>
        <button type="button" class="dev-btn" onclick="devAddOvr(5)">OVR +5</button>
        <button type="button" class="dev-btn" onclick="devMaxAttrs()">Atributos 99</button>
        <button type="button" class="dev-btn" onclick="devAddReputation(20)">+20 reputación</button>
      </div>
      <div class="dev-section">
        <h4>⚽ Temporada</h4>
        <button type="button" class="dev-btn" onclick="devPlayJornadas(1)">Jugar 1 jornada</button>
        <button type="button" class="dev-btn" onclick="devPlayJornadas(5)">Jugar 5 jornadas</button>
        <button type="button" class="dev-btn" onclick="devSkipToSeasonEnd()">Saltar fin temporada</button>
        <button type="button" class="dev-btn" onclick="devResetSeasonDecisions()">Reset decisiones</button>
      </div>
      <div class="dev-section">
        <h4>🏆 Títulos y logros</h4>
        <button type="button" class="dev-btn" onclick="devAddTrophy('🏆','Liga', 'gold')">+1 Liga</button>
        <button type="button" class="dev-btn" onclick="devAddTrophy('🏆','Copa del Rey', 'gold')">+1 Copa</button>
        <button type="button" class="dev-btn" onclick="devAddTrophy('🌍','Champions Glory', 'gold')">+1 Europa</button>
        <button type="button" class="dev-btn" onclick="devUnlockAllAchievements()">Desbloquear logros</button>
      </div>
      <div class="dev-section">
        <h4>🏦 Acciones</h4>
        <button type="button" class="dev-btn" onclick="devAddSharesAll(10)">+10% a todos</button>
        <button type="button" class="dev-btn" onclick="devBecomePresidentRandom()">Presidente aleatorio</button>
        <button type="button" class="dev-btn" onclick="devClearShares()">Borrar acciones</button>
      </div>
      <div class="dev-section">
        <h4>🌱 Cantera</h4>
        <button type="button" class="dev-btn" onclick="devAddYouth()">+3 juveniles (pot. 90)</button>
        <button type="button" class="dev-btn" onclick="devClearYouth()">Vaciar cantera</button>
      </div>
      <div class="dev-section">
        <h4>🌍 Competiciones</h4>
        <button type="button" class="dev-btn" onclick="devGenerateEurope()">Generar Europa</button>
        <button type="button" class="dev-btn" onclick="devGenerateCup()">Generar Copa</button>
      </div>
      <div class="dev-section">
        <h4>🎯 Objetivos</h4>
        <button type="button" class="dev-btn" onclick="devCompleteObjective()">Cumplir objetivo</button>
        <button type="button" class="dev-btn" onclick="devCompleteChallenge()">Cumplir reto</button>
      </div>
      <div class="dev-section">
        <h4>💥 Peligro</h4>
        <button type="button" class="dev-btn danger" onclick="devDisable()">Desactivar modo dev</button>
        <button type="button" class="dev-btn danger" onclick="devResetGame()">Borrar partida</button>
      </div>
    </div>
  `;
}

function devAddMoney(n){ game.personalMoney+=n; notify(`💰 +${fmtMoney(n)} personal`,'money'); renderCareer(); renderDevPanel(); }
function devAddClubMoney(n){ game.clubBudget+=n; notify(`🏦 +${fmtMoney(n)} club`,'money'); renderCareer(); renderDevPanel(); }
function devAddBank(n){ game.bank+=n; notify(`🏦 +${fmtMoney(n)} banco`,'money'); renderCareer(); renderDevPanel(); }
function devSetOvr(v){ game.ovr=v; notify(`📈 OVR = ${v}`,'success'); renderCareer(); renderDevPanel(); }
function devAddOvr(n){ game.ovr=clamp(game.ovr+n,10,99); notify(`📈 OVR +${n} (${game.ovr})`,'success'); renderCareer(); renderDevPanel(); }
function devMaxAttrs(){ Object.keys(game.attributes||{}).forEach(a=>game.attributes[a]=99); notify('📊 Atributos al 99','success'); renderCareer(); renderDevPanel(); }
function devAddReputation(n){ game.reputation+=n; notify(`⭐ +${n} reputación`,'success'); renderCareer(); renderDevPanel(); }
function devPlayJornadas(n){
  let done=0;
  while(done<n&&game.matchday<game.totalMatchdays){
    const res=simulateMatchday();
    if(res){
      game.lastMatchResult=res;
      if(typeof applyMatchdayEconomy==='function')applyMatchdayEconomy(res);
      if(typeof applySeasonConsequences==='function')applySeasonConsequences();
      done++;
    }else break;
  }
  notify(`⚽ ${done} jornada(s) simulada(s)`,'success');
  renderCareer();renderDevPanel();
}
function devSkipToSeasonEnd(){
  let g=0;
  while(game.matchday<game.totalMatchdays&&g<100){
    g++;
    const res=simulateMatchday();
    if(res){
      game.lastMatchResult=res;
      if(typeof applyMatchdayEconomy==='function')applyMatchdayEconomy(res);
      if(typeof applySeasonConsequences==='function')applySeasonConsequences();
    }
  }
  game.seasonDecisions={start:true,winter:true,final:false,extra:true};
  game.midseasonResolved=true;
  game.midseasonPending=false;
  notify('📅 Saltado al fin de temporada','success');
  renderCareer();renderDevPanel();
}
function devResetSeasonDecisions(){ game.seasonDecisions={start:false,winter:false,final:false,extra:false}; game.midseasonResolved=false; game.midseasonPending=false; notify('🔄 Decisiones reseteadas','warn'); renderCareer(); renderDevPanel(); }
function devAddTrophy(icon,name,type){ game.trophies.push({icon,name,season:game.season,type}); game.stats.titles++; notify(`🏆 Trofeo añadido: ${name}`,'trophy'); renderCareer(); renderDevPanel(); }
function devUnlockAllAchievements(){ game.achievements=(ACHIEVEMENTS||[]).map(a=>a.id); notify('🏅 Todos los logros desbloqueados','trophy'); renderCareer(); renderDevPanel(); }
function devAddSharesAll(pct){ (LEAGUES||[]).forEach(l=>{const clubs=l.teams_by_group?Object.values(l.teams_by_group).flat():(l.clubs||[]);clubs.forEach(c=>{game.clubShares[c]=Math.min(100,(game.clubShares[c]||0)+pct)})}); notify(`🏦 +${pct}% en todos los clubes`,'money'); renderCareer(); renderDevPanel(); }
function devBecomePresidentRandom(){ const allClubs=(LEAGUES||[]).flatMap(l=>l.teams_by_group?Object.values(l.teams_by_group).flat():(l.clubs||[])); if(!allClubs.length)return; const club=pick(allClubs); game.clubShares[club]=100; game.presidency[club]=true; game.isPresident=true; game.presidentClub=club; notify(`👑 Presidente de ${club}`,'trophy'); renderCareer(); renderDevPanel(); }
function devClearShares(){ game.clubShares={}; game.presidency={}; game.isPresident=false; game.presidentClub=null; notify('🏦 Acciones borradas','warn'); renderCareer(); renderDevPanel(); }
function devAddYouth(){ const regs=Object.keys(REGIONAL_NAMES||{}); for(let i=0;i<3;i++){const name=regs.length?regionalName(pick(regs)):randomName(); const pos=pick(['POR','DFC','LI','LD','MC','MP','EI','ED','DC']); game.youthProspects.push({name,pos,age:randInt(15,18),ovr:80,potential:90+randInt(0,9)})} notify('🌱 +3 juveniles de élite','success'); renderCareer(); renderDevPanel(); }
function devClearYouth(){ game.youthProspects=[]; notify('🌱 Cantera vaciada','warn'); renderCareer(); renderDevPanel(); }
function devGenerateEurope(){ generateEurope(); notify('🌍 Europa generada','success'); renderCareer(); renderDevPanel(); }
function devGenerateCup(){ generateCup(); notify('🏆 Copa generada','success'); renderCareer(); renderDevPanel(); }
function devCompleteObjective(){ if(game.activeObjective){game.activeObjective.met=true;notify('🎯 Objetivo marcado como cumplido','success')} renderCareer(); renderDevPanel(); }
function devCompleteChallenge(){ if(game.activeChallenge){game.activeChallenge.done=true;notify('🏛️ Reto marcado como cumplido','success')} renderCareer(); renderDevPanel(); }
function devDisable(){ game.devMode=false; document.getElementById('devFab')?.style&&(document.getElementById('devFab').style.display='none'); closeDevPanel(); notify('🛠️ Modo desarrollador desactivado','warn'); renderCareer(); }
function devResetGame(){
  if(!confirm('¿Borrar partida?'))return;
  deleteSave();
  game=null;
  const header=document.getElementById('mainHeader');
  if(header)header.style.display='none';
  document.getElementById('devFab')?.remove();
  closeDevPanel();
  checkContinueButton();
  showScreen('home');
}
function closeDevPanel(){ devPanelOpen=false; const panel=document.getElementById('devPanel'); if(panel)panel.style.display='none'; }