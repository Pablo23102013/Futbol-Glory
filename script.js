/* =========================================================
   FÚTBOL GLORY v7 - Motor del juego (2026/27)
   ========================================================= */

const SAVE_KEY = 'futbol_glory_v7';

/* ===== DATOS GLOBALES ===== */
let LEAGUES = [];
let AMISTAR_LEVELS = [];
let EUROPE_TEAMS = [];
let CLUB_COLORS = {};
let PROFILES = [];
let ATTR_NAMES = {};
let FIRST_NAMES = [];
let LAST_NAMES = [];
let POSITIONS = [];
let REGIONAL_NAMES = {};
let FORMATIONS = [];
let STYLES = [];
let VIDA_CATS = {};
let ACHIEVEMENTS = [];
let EVENT_TEXTS = {};
let STAFF_OPTIONS = [];
let SPONSOR_BRANDS = [];
let NICKNAMES = [];

/* ===== ESTADO GLOBAL ===== */
let game = null;
let selectedProfile = null;
let baseAttrs = {};
let extraPoints = 0;
let selectedDifficulty = 'normal';
let soundEnabled = false;
let audioCtx = null;

/* ===== UTILIDADES ===== */
function rand(min,max){ return Math.random()*(max-min)+min; }
function randInt(min,max){ return Math.floor(rand(min,max+1)); }
function pick(arr){ return arr[randInt(0,arr.length-1)]; }
function clamp(v,min,max){ return Math.max(min,Math.min(max,v)); }
function round1(v){ return Math.round(v*10)/10; }
function fmtMoney(v){
  if(Math.abs(v)>=1000000000) return (v/1000000000).toFixed(1)+'B€';
  if(Math.abs(v)>=1000000) return (v/1000000).toFixed(1)+'M€';
  if(Math.abs(v)>=1000) return (v/1000).toFixed(0)+'K€';
  return Math.round(v)+'€';
}
function randomName(){ return pick(FIRST_NAMES)+' '+pick(LAST_NAMES); }
function regionalName(region){
  const r = REGIONAL_NAMES[region];
  if(!r) return randomName();
  return pick(r.firstNames)+' '+pick(r.lastNames);
}

/* ===== NOTIFICACIONES ===== */
function notify(msg, type='success'){
  const n = document.createElement('div');
  n.className = 'notif '+type;
  n.textContent = msg;
  document.getElementById('notifications').appendChild(n);
  if(soundEnabled) playSound(type==='error'?'lose':type==='trophy'?'trophy':'notify');
  setTimeout(()=>{ n.style.opacity='0'; n.style.transform='translateX(40px)'; n.style.transition='all .3s'; }, 2800);
  setTimeout(()=>n.remove(), 3200);
}

/* ===== SONIDO ===== */
function toggleSound(){
  soundEnabled = !soundEnabled;
  const btn = document.getElementById('btnSound');
  btn.textContent = soundEnabled ? '🔊' : '🔇';
  btn.classList.toggle('active', soundEnabled);
  if(soundEnabled && !audioCtx){
    try{ audioCtx = new (window.AudioContext||window.webkitAudioContext)(); }catch(e){}
  }
  if(soundEnabled) playSound('notify');
  if(game) game.soundEnabled = soundEnabled;
}
function playSound(type){
  if(!soundEnabled || !audioCtx) return;
  const ctx = audioCtx;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain); gain.connect(ctx.destination);
  const now = ctx.currentTime;
  const configs = {
    notify:   { freq:660, dur:0.1, wave:'sine',   vol:0.05 },
    goal:     { freq:880, dur:0.3, wave:'square', vol:0.08 },
    win:      { freq:520, dur:0.5, wave:'sine',   vol:0.1,  up:true },
    lose:     { freq:220, dur:0.5, wave:'sawtooth',vol:0.08, down:true },
    trophy:   { freq:880, dur:0.8, wave:'triangle',vol:0.12, up:true },
    click:    { freq:440, dur:0.05, wave:'sine',  vol:0.03 }
  };
  const c = configs[type] || configs.notify;
  osc.frequency.setValueAtTime(c.freq, now);
  if(c.up) osc.frequency.linearRampToValueAtTime(c.freq*2, now+c.dur);
  if(c.down) osc.frequency.linearRampToValueAtTime(c.freq*0.5, now+c.dur);
  osc.type = c.wave;
  gain.gain.setValueAtTime(c.vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now+c.dur);
  osc.start(now); osc.stop(now+c.dur);
}

/* ===== CARGA DE DATOS ===== */
async function loadAllData(){
  try{
    const [clubs, amistar, europe, players, achievements, vida, events, tactics, staff] = await Promise.all([
      fetch('data/clubs.json').then(r=>r.json()),
      fetch('data/amistar.json').then(r=>r.json()),
      fetch('data/europe.json').then(r=>r.json()),
      fetch('data/players.json').then(r=>r.json()),
      fetch('data/achievements.json').then(r=>r.json()),
      fetch('data/vida.json').then(r=>r.json()),
      fetch('data/events.json').then(r=>r.json()),
      fetch('data/tactics.json').then(r=>r.json()),
      fetch('data/staff.json').then(r=>r.json())
    ]);
    LEAGUES = clubs.leagues;
    CLUB_COLORS = clubs.colors || {};
    AMISTAR_LEVELS = amistar;
    EUROPE_TEAMS = europe;
    FIRST_NAMES = players.firstNames;
    LAST_NAMES = players.lastNames;
    POSITIONS = players.positions;
    REGIONAL_NAMES = players.regionalNames;
    ACHIEVEMENTS = achievements;
    VIDA_CATS = vida;
    EVENT_TEXTS = events;
    FORMATIONS = tactics.formations;
    STYLES = tactics.styles;
    STAFF_OPTIONS = staff.staff;
    SPONSOR_BRANDS = staff.sponsors;
    NICKNAMES = players.nicknames || ['El Mago','El Profesor','El Lobo','El Arquitecto','El Motivador','El Ojeador','El Rey','El Sensei','El Toro','El Fenómeno'];
    ATTR_NAMES = { tactics:'Táctica', motivation:'Motivación', scouting:'Ojeo/Cantera', negotiation:'Negociación', finance:'Gestión Financiera' };
    PROFILES = [
      { id:'strategist', icon:'🧠', name:'EL ESTRATEGA', lore:'Pasas más tiempo estudiando vídeos que hablando.', strong:['tactics','scouting'], weak:['motivation','negotiation'] },
      { id:'leader', icon:'🗣️', name:'EL LÍDER', lore:'Carisma natural, pero la pizarra te cuesta.', strong:['motivation','negotiation'], weak:['tactics','finance'] },
      { id:'analyst', icon:'📊', name:'EL ANALISTA', lore:'Encuentras joyas ocultas por cero euros.', strong:['scouting','finance'], weak:['motivation','tactics'] },
      { id:'connected', icon:'🏢', name:'EL ENCHUFADO', lore:'Conoces a todo el mundo en el fútbol base.', strong:['finance','motivation'], weak:['tactics','scouting'] }
    ];
    initNicknames();
  }catch(e){
    console.error('Error cargando datos:', e);
    alert('Error cargando los datos del juego. Asegúrate de que la carpeta data/ existe y estás usando un servidor local (o Cloudflare Pages).');
  }
}

function initNicknames(){
  const sel = document.getElementById('inpNick');
  if(!sel) return;
  sel.innerHTML = '';
  NICKNAMES.forEach(n=>{
    const opt = document.createElement('option');
    opt.value = n; opt.textContent = n;
    sel.appendChild(opt);
  });
}

/* ===== NIVELES JERÁRQUICOS ===== */
function getLeagueLevel(leagueId){
  const l = LEAGUES.find(x=>x.id===leagueId);
  if(!l) return 1;
  return l.level || (6 - leagueId);
}
function getLeagueByLevel(level){
  return LEAGUES.find(l=>l.level===level) || LEAGUES[LEAGUES.length-1];
}
function getLowestLeague(){
  return LEAGUES.reduce((low,l)=> (l.level||6-l.id) < (low.level||6-low.id) ? l : low, LEAGUES[0]);
}
function getHighestLeague(){
  return LEAGUES.reduce((high,l)=> (l.level||6-l.id) > (high.level||6-high.id) ? l : high, LEAGUES[0]);
}

/* ===== GUARDADO ===== */
function saveGame(){
  if(!game) return;
  try{ localStorage.setItem(SAVE_KEY, JSON.stringify(game)); }catch(e){ console.warn('Save failed', e); }
}
function loadGame(){
  try{
    const s = localStorage.getItem(SAVE_KEY);
    if(!s) return null;
    return JSON.parse(s);
  }catch(e){ return null; }
}
function deleteSave(){ try{ localStorage.removeItem(SAVE_KEY); }catch(e){} }
function deleteCareer(){
  if(!confirm('¿Seguro que quieres borrar la partida? No se puede deshacer.')) return;
  deleteSave();
  game = null;
  document.getElementById('mainHeader').style.display='none';
  checkContinueButton();
  notify('Partida borrada','warn');
}
function continueCareer(){
  const loaded = loadGame();
  if(!loaded){ notify('No hay partida guardada','error'); return; }
  game = loaded;
  if(!game.consequences) game.consequences = [];
  document.getElementById('mainHeader').style.display='flex';
  soundEnabled = game.soundEnabled || false;
  const btn = document.getElementById('btnSound');
  btn.textContent = soundEnabled ? '🔊' : '🔇';
  btn.classList.toggle('active', soundEnabled);
  showScreen('career');
  notify('Partida cargada','success');
}
function checkContinueButton(){
  const loaded = loadGame();
  const btn = document.getElementById('btnContinue');
  const del = document.getElementById('btnDelete');
  if(loaded && loaded.club){ btn.style.display='inline-block'; del.style.display='inline-block'; }
  else { btn.style.display='none'; del.style.display='none'; }
}

function showScreen(id){
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  document.getElementById('screen-'+id).classList.add('active');
  window.scrollTo(0,0);
  if(id==='create') initCreateScreen();
  if(id==='offers') renderOffers();
  if(id==='career') { document.getElementById('mainHeader').style.display='flex'; renderCareer(); }
  if(id==='home') checkContinueButton();
}

/* ===== DIFICULTAD ===== */
function selectDifficulty(diff){
  selectedDifficulty = diff;
  document.querySelectorAll('.diff-option').forEach(el=>el.classList.remove('selected'));
  document.querySelector(`.diff-option[data-diff="${diff}"]`).classList.add('selected');
}
function getDifficultyMods(){
  const d = game ? game.difficulty : selectedDifficulty;
  return {
    salaryMult: d==='easy' ? 1.2 : d==='hard' ? 0.85 : 1.0,
    budgetMult: d==='easy' ? 1.5 : d==='hard' ? 0.7 : 1.0,
    injuryMult: d==='easy' ? 0.6 : d==='hard' ? 1.4 : 1.0,
    objectiveMult: d==='easy' ? 0.7 : d==='hard' ? 1.3 : 1.0,
    ovrMult: d==='easy' ? 1.15 : d==='hard' ? 0.85 : 1.0,
    marketMult: d==='easy' ? 0.8 : d==='hard' ? 1.3 : 1.0
  };
}

/* ===== CREACIÓN ===== */
function initCreateScreen(){
  const list = document.getElementById('profilesList');
  list.innerHTML = '';
  PROFILES.forEach(p=>{
    const div = document.createElement('div');
    div.className = 'profile';
    div.dataset.id = p.id;
    div.innerHTML = `
      <div class="pico">${p.icon}</div>
      <h4>${p.name}</h4>
      <div class="lore">${p.lore}</div>
      <div class="pstats">
        ${p.strong.map(a=>`<span><span class="strong">${ATTR_NAMES[a]}</span><span class="strong">23</span></span>`).join('')}
        ${p.weak.map(a=>`<span><span class="weak">${ATTR_NAMES[a]}</span><span class="weak">5</span></span>`).join('')}
      </div>`;
    div.onclick = ()=>selectProfile(p);
    list.appendChild(div);
  });
  document.getElementById('attrAllocation').style.display='none';
  document.getElementById('btnCreate').disabled = true;
  selectedProfile = null;
  selectDifficulty('normal');
}
function selectProfile(p){
  selectedProfile = p;
  document.querySelectorAll('.profile').forEach(el=>el.classList.remove('selected'));
  document.querySelector(`.profile[data-id="${p.id}"]`).classList.add('selected');
  baseAttrs = {};
  Object.keys(ATTR_NAMES).forEach(a=>{
    if(p.strong.includes(a)) baseAttrs[a]=23;
    else if(p.weak.includes(a)) baseAttrs[a]=5;
    else baseAttrs[a]=12;
  });
  extraPoints = 7;
  renderAttrAllocation();
  document.getElementById('attrAllocation').style.display='block';
  document.getElementById('btnCreate').disabled = false;
}
function renderAttrAllocation(){
  const list = document.getElementById('attrAllocList');
  list.innerHTML = '';
  Object.keys(ATTR_NAMES).forEach(a=>{
    const row = document.createElement('div');
    row.className = 'attr-row';
    row.innerHTML = `
      <div class="name">${ATTR_NAMES[a]}</div>
      <div class="bar"><div class="bar-fill" style="width:${baseAttrs[a]}%"></div></div>
      <div class="val" id="val-${a}">${baseAttrs[a]}</div>
      <div class="controls">
        <button onclick="changeAttr('${a}',-1)" ${baseAttrs[a]<=5?'disabled':''}>−</button>
        <button onclick="changeAttr('${a}',1)" ${extraPoints<=0?'disabled':''}>+</button>
      </div>`;
    list.appendChild(row);
  });
  document.getElementById('pointsLeft').textContent = extraPoints;
}
function changeAttr(a, delta){
  if(delta>0 && extraPoints<=0) return;
  if(delta<0 && baseAttrs[a]<=5) return;
  baseAttrs[a] += delta;
  extraPoints -= delta;
  renderAttrAllocation();
}
function createCoach(){
  try{
    const name = document.getElementById('inpName').value.trim() || 'Entrenador Anónimo';
    const nick = document.getElementById('inpNick').value;
    if(!selectedProfile){ notify('Elige un perfil','error'); return; }
    const avg = Object.values(baseAttrs).reduce((s,v)=>s+v,0)/5;
    const ovr = clamp(Math.round(avg), 10, 99);
    game = {
      name, nickname:nick, profileId:selectedProfile.id,
      difficulty: selectedDifficulty,
      ovr, age:20, season:1,
      attributes: {...baseAttrs},
      club:null, league:null, isYouth:false,
      stats:{ seasons:0, titles:0, promotions:0, matches:0, wins:0, draws:0, losses:0,
              goalsFor:0, goalsAgainst:0, salary:0, relegations:0, totalSalaryEarned:0,
              cups:0, doubles:0, totalDonated:0, presidentSeasons:0, europeanTitles:0, derbyWins:0, derbyStreak:0 },
      leagueTable:[], matchday:0, totalMatchdays:38,
      clubBudget:0, personalMoney:0, bank:0, clubShares:{},
      presidency:{},
      isPresident:false, presidentClub:null,
      lifestyleLevel:1, insurance:0,
      properties:[], mediaReputation:0,
      morale:60, reputation:10,
      teamSpirit:60, presidentRelation:60, fanHappiness:60,
      presidentMessage:null, activeChallenge:null, activeObjective:null,
      contractRemaining:1, contractTotal:1,
      seasonDecisions:{ start:false, winter:false, final:false, extra:false },
      seasonOvrGain:{ matches:0, decisions:0, objectives:0 },
      seasonStartOvr:ovr,
      lastMatchResult:null, lastNarration:null, lastJornadaSummary:null,
      log:[], history:[],
      pendingRenewal:false,
      trainingThisSeason:{},
      squad:[],
      rivalClub:null,
      trophies:[],
      achievements:[],
      externalOffer:null,
      pendingMarket:false,
      postcardPending:false,
      rivalMatchPlayed:false,
      amistarLevel:1, amistarGroup:null, amistarClubs:null,
      formation:'442', style:'balanced',
      cup:null, cupRound:0,
      europe:null, europeStage:0,
      presidentPanelTab:'stadium',
      clubStadium:{ level:1, capacity:5000, grass:1, store:0, museum:0 },
      sponsors:[], staff:[], youthProspects:[], playerOffers:[],
      pressConference:null, rumors:[], personalObjectives:[],
      scoutingMissions:[], agentOffers:null,
      weather:'sunny',
      lastTicketIncome:0, lastSponsorIncome:0, lastSalaryPaid:0,
      clubValues:{},
      eventQueue:[],
      electionPending:false,
      electionCampaign:0,
      electionRivalVotes:null,
      soundEnabled:false,
      leagueChampions: {},
      bourseHistory: {},
      consequences: [],
      midseasonPending: false,
      midseasonResolved: false
    };
    applyDifficulty();
    game.squad = generateSquad();
    generateYouthProspects();
    generatePersonalObjectives();
    applyDeveloperMode();
    addLog(`🎬 ${name} comienza su carrera. Apodo: ${nick}. Perfil: ${selectedProfile.name}. Dificultad: ${selectedDifficulty}`);
    saveGame();
    showScreen('offers');
  }catch(e){
    console.error('Error en createCoach:', e);
    notify('Error al crear el entrenador: ' + e.message, 'error');
  }
}
function applyDeveloperMode(){
  if(game && game.name && game.name.trim().toLowerCase() === 'aapompo'){
    game.personalMoney = 100_000_000_000_000;
    game.clubBudget = 100_000_000_000_000;
    game.reputation = 100;
    game.ovr = 99;
    game.attributes = { tactics:99, motivation:99, scouting:99, negotiation:99, finance:99 };
    game.achievements = ACHIEVEMENTS.map(a=>a.id);
    game.difficulty = 'easy';
    game.midseasonResolved = false;
    if(!game.consequences) game.consequences = [];
    notify('👑 MODO DESARROLLADOR ACTIVADO (aapompo) · 100 BILLONES','trophy');
    addLog('👑 Modo desarrollador activado');
  }
}
function applyDifficulty(){
  const d = game.difficulty;
  if(d==='easy'){
    game.personalMoney += 20000;
    game.clubBudget += 20000;
    game.presidentRelation = 70;
    game.fanHappiness = 70;
  } else if(d==='hard'){
    game.presidentRelation = 45;
    game.fanHappiness = 45;
    game.teamSpirit = 50;
  }
}

/* ===== VALOR REALISTA DE CLUBES Y JUGADORES ===== */
function getTeamValue(clubName){
  let hash = 0;
  for(let i=0;i<clubName.length;i++) hash = ((hash<<5)-hash)+clubName.charCodeAt(i);
  hash = Math.abs(hash);
  let level = 1;
  for(const l of LEAGUES){
    const allClubs = l.teams_by_group ? Object.values(l.teams_by_group).flat() : l.clubs;
    if(allClubs.includes(clubName)){
      level = l.level || (6 - l.id);
      break;
    }
  }
  const ranges = {
    1: { min: 2_000_000, max: 8_000_000 },
    2: { min: 8_000_000, max: 25_000_000 },
    3: { min: 25_000_000, max: 60_000_000 },
    4: { min: 60_000_000, max: 200_000_000 },
    5: { min: 200_000_000, max: 1_500_000_000 }
  };
  const r = ranges[level] || ranges[1];
  const factor = (hash % 1000) / 1000;
  const value = Math.round(r.min + (r.max - r.min) * Math.pow(factor, 1.5));
  const history = game && game.bourseHistory && game.bourseHistory[clubName];
  const histFactor = history ? 1 + (history * 0.03) : 1;
  return Math.round(value * histFactor);
}
function getSharePrice(clubName){
  return Math.round(getTeamValue(clubName) * 0.01);
}
function getPlayerValue(ovr, age){
  if(ovr < 40) return Math.round(ovr * 5_000);
  const base = Math.pow(ovr - 40, 2.2) * 3_000;
  const ageFactor = age <= 22 ? 1.6 : age <= 27 ? 1.2 : age <= 30 ? 1.0 : age <= 33 ? 0.6 : 0.25;
  return Math.round(base * ageFactor);
}

/* ===== PLANTILLA ===== */
function generateSquad(){
  const squad = [];
  const usedNames = new Set();
  const level = game.league ? getLeagueLevel(game.league.id) : 1;
  const isYouth = game.isYouth || false;
  for(let i=0;i<23;i++){
    let name;
    let guard = 0;
    do { name = randomName(); guard++; } while(usedNames.has(name) && guard < 20);
    usedNames.add(name);
    const pos = POSITIONS[i] || 'MC';
    let baseOvr;
    if(isYouth) baseOvr = 30 + randInt(-5,10);
    else baseOvr = 40 + (level * 6) + randInt(-8,12);
    baseOvr = clamp(baseOvr, 25, 95);
    const age = randInt(17,34);
    squad.push({
      name, pos, age, ovr: baseOvr,
      goals:0, assists:0, injured:0, injuryType:null, suspended:0,
      mood: 70, contractYears: randInt(1,4), value: getPlayerValue(baseOvr, age)
    });
  }
  return squad;
}
function generateYouthProspects(){
  const prospects = [];
  const usedNames = new Set();
  const regions = Object.keys(REGIONAL_NAMES);
  for(let i=0;i<3;i++){
    let name;
    let guard = 0;
    do {
      const r = pick(regions);
      name = regionalName(r);
      guard++;
    } while(usedNames.has(name) && guard<20);
    usedNames.add(name);
    const pos = pick(['POR','DFC','LI','LD','MC','MP','EI','ED','DC']);
    const ovr = clamp(35 + randInt(0,25), 30, 70);
    prospects.push({ name, pos, age:randInt(15,18), ovr, potential: clamp(ovr + randInt(5,25), 40, 90) });
  }
  game.youthProspects = prospects;
}
function getSquadStrength(){
  if(!game.squad || game.squad.length===0) return 50;
  let total = 0, count = 0;
  game.squad.forEach(p=>{
    if(p.injured>0 || p.suspended>0) return;
    const moodFactor = 0.85 + (p.mood/100)*0.3;
    total += p.ovr * moodFactor; count++;
  });
  return count > 0 ? total / count : 40;
}

/* ===== RESTRICCIÓN DE ENTRENADOR ===== */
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

/* ===== OFERTAS ===== */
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

/* ===== SISTEMA DE CONSECUENCIAS ===== */
function addConsequence(type, data){
  if(!game.consequences) game.consequences = [];
  game.consequences.push({ type, ...data, season: game.season, resolved: false });
}
function getActiveConsequences(){
  if(!game.consequences) return [];
  return game.consequences.filter(c=>!c.resolved);
}
function applySeasonConsequences(){
  const active = getActiveConsequences();
  active.forEach(c=>{
    if(c.type === 'extra_income' && game.matchday === c.triggerMatchday){
      game.personalMoney += c.amount;
      game.clubBudget += c.amount;
      notify(`💼 Consecuencia: +${fmtMoney(c.amount)} por "${c.label}"`, 'money');
      addLog(`💼 Consecuencia: +${fmtMoney(c.amount)} (${c.label})`);
      c.resolved = true;
    }
    if(c.type === 'extra_cost' && game.matchday === c.triggerMatchday){
      game.clubBudget = Math.max(0, game.clubBudget - c.amount);
      notify(`💸 Consecuencia: −${fmtMoney(c.amount)} por "${c.label}"`, 'error');
      addLog(`💸 Consecuencia: −${fmtMoney(c.amount)} (${c.label})`);
      c.resolved = true;
    }
    if(c.type === 'fan_drop' && game.matchday === c.triggerMatchday){
      game.fanHappiness = clamp(game.fanHappiness - c.amount, 0, 100);
      notify(`👥 La afición protesta: −${c.amount} afición`, 'warn');
      c.resolved = true;
    }
    if(c.type === 'fan_boost' && game.matchday === c.triggerMatchday){
      game.fanHappiness = clamp(game.fanHappiness + c.amount, 0, 100);
      notify(`👥 La afición se ilusiona: +${c.amount} afición`, 'success');
      c.resolved = true;
    }
    if(c.type === 'player_injury_risk' && game.matchday === c.triggerMatchday){
      if(Math.random() < c.probability){
        const healthy = game.squad.filter(p=>p.injured===0 && p.suspended===0);
        if(healthy.length>0){
          const p = pick(healthy);
          p.injured = randInt(2,5);
          notify(`🤕 Consecuencia: ${p.name} se lesiona (${p.injured} jornadas)`, 'error');
          addLog(`🤕 Consecuencia: ${p.name} lesionado`);
        }
      }
      c.resolved = true;
    }
    if(c.type === 'player_mood' && game.matchday === c.triggerMatchday){
      game.squad.forEach(p=>{ p.mood = clamp(p.mood + c.amount, 0, 100); });
      notify(`💬 Moral del equipo: ${c.amount>0?'+':''}${c.amount}`, c.amount>0?'success':'warn');
      c.resolved = true;
    }
  });
}
function computeSuccess(atributo, base=50){
  const val = game.attributes[atributo] || 15;
  return clamp(base + (val - 15) * 2, 20, 95);
}

/* ===== OBJETIVOS ===== */
function generateObjective(){
  const level = getLeagueLevel(game.league.id);
  const mods = getDifficultyMods();
  let obj;
  if(game.isYouth){
    obj = pick([
      { text:'Acabar entre los 3 primeros de la Liga Amistar', type:'top3', bonus:1 },
      { text:'Ganar la Liga Amistar', type:'champion', bonus:2 },
      { text:'Acabar entre los 6 primeros', type:'top6', bonus:0.5 }
    ]);
  } else {
    if(level === 5){
      obj = pick([
        { text:'Acabar entre los 4 primeros (Europa)', type:'top4', bonus:2 },
        { text:'Acabar entre los 6 primeros', type:'top6', bonus:1 },
        { text:'Mantener la categoría', type:'survive', bonus:0.5 }
      ]);
    } else if(level === 4){
      obj = pick([
        { text:'Ascender a 1ª División', type:'promote', bonus:2 },
        { text:'Clasificarse para playoff de ascenso', type:'playoff', bonus:1 },
        { text:'Acabar entre los 10 primeros', type:'top10', bonus:0.5 }
      ]);
    } else {
      obj = pick([
        { text:'Ascender de categoría', type:'promote', bonus:2 },
        { text:'Clasificarse para playoff', type:'playoff', bonus:1 },
        { text:'Acabar entre los 8 primeros', type:'top8', bonus:0.5 },
        { text:'Mantener la categoría', type:'survive', bonus:0.5 }
      ]);
    }
  }
  obj.bonus = round1(obj.bonus * mods.objectiveMult);
  game.activeObjective = { ...obj, season:game.season, met:null };
  addLog(`🎯 Objetivo de la directiva: ${obj.text}`);
}
function generatePersonalObjectives(){
  const objs = [
    { text:'Ganar 50 partidos como entrenador', type:'wins50', reward:{money:30000,rep:10}, done:false },
    { text:'Alcanzar OVR 60', type:'ovr60', reward:{money:50000,rep:15}, done:false },
    { text:'Ganar un título de liga', type:'title1', reward:{money:80000,rep:20}, done:false },
    { text:'Ser presidente de un club', type:'president', reward:{money:100000,rep:30}, done:false }
  ];
  game.personalObjectives = objs;
}
function evaluateObjective(pos, total){
  if(!game.activeObjective) return;
  const obj = game.activeObjective;
  let met = false;
  const type = obj.type;
  if(type==='top3' && pos<=3) met=true;
  if(type==='champion' && pos===1) met=true;
  if(type==='top4' && pos<=4) met=true;
  if(type==='top6' && pos<=6) met=true;
  if(type==='top8' && pos<=8) met=true;
  if(type==='top10' && pos<=10) met=true;
  if(type==='survive' && pos < total-2) met=true;
  if(type==='playoff' && pos>=3 && pos<=6) met=true;
  obj.met = met;
}

/* ===== TABLA DE LIGA ===== */
function generateLeagueTable(){
  const teams = [];
  teams.push({ name:game.club.name, isPlayer:true, color:game.club.color });
  let otherClubs;
  if(game.isYouth){
    const lvl = AMISTAR_LEVELS[game.amistarLevel-1];
    const clubs = game.amistarClubs || lvl.clubs;
    otherClubs = clubs.filter(c=>c!==game.club.name);
  } else {
    const leagueData = LEAGUES.find(l=>l.id===game.league.id);
    if(leagueData.teams_by_group && game.league.group && leagueData.teams_by_group[game.league.group]){
      otherClubs = leagueData.teams_by_group[game.league.group].filter(c=>c!==game.club.name);
    } else {
      otherClubs = leagueData.clubs.filter(c=>c!==game.club.name);
    }
  }
  const numTeams = Math.min(18, otherClubs.length+1);
  const shuffled = [...otherClubs].sort(()=>Math.random()-.5);
  for(let i=0;i<numTeams-1;i++){
    teams.push({ name:shuffled[i], isPlayer:false, color:CLUB_COLORS[shuffled[i]]||pick(['#4488ff','#ff8800','#aa44ff','#ff4488','#44ffaa']) });
  }
  game.leagueTable = teams.map(t=>({
    name:t.name, isPlayer:t.isPlayer, color:t.color,
    pj:0, pg:0, pe:0, pp:0, gf:0, gc:0, pts:0
  }));
  game.matchday = 0;
  game.totalMatchdays = 38;
  game.seasonDecisions = { start:false, winter:false, final:false, extra:false };
  game.seasonOvrGain = { matches:0, decisions:0, objectives:0 };
  game.seasonStartOvr = game.ovr;
  game.lastMatchResult = null;
  game.lastNarration = null;
  game.lastJornadaSummary = null;
  game.activeChallenge = null;
  game.trainingThisSeason = {};
  game.rivalMatchPlayed = false;
  game.weather = pick(['sunny','rainy','cold','hot']);
  game.eventQueue = [];
  game.midseasonPending = false;
  game.midseasonResolved = false;
}

/* ===== COPA ===== */
function generateCup(){
  const teams = [];
  teams.push({ name:game.club.name, isPlayer:true, eliminated:false });
  const leagueData = LEAGUES.find(l=>l.id===game.league.id);
  let others = [];
  if(leagueData){
    if(leagueData.teams_by_group && game.league.group && leagueData.teams_by_group[game.league.group]){
      others = leagueData.teams_by_group[game.league.group];
    } else {
      others = leagueData.clubs;
    }
  }
  others = others.filter(c=>c!==game.club.name && !c.includes(' B'));
  const shuffled = [...others].sort(()=>Math.random()-.5).slice(0,15);
  shuffled.forEach(c=>teams.push({ name:c, isPlayer:false, eliminated:false }));
  game.cup = { teams, round:1, matches:[], champion:null };
  game.cupRound = 1;
}
function playCupRound(){
  if(!game.cup || game.cup.champion) return;
  const active = game.cup.teams.filter(t=>!t.eliminated);
  if(active.length < 2) return;
  const shuffled = [...active].sort(()=>Math.random()-.5);
  const matches = [];
  for(let i=0;i<shuffled.length-1;i+=2){
    const a = shuffled[i], b = shuffled[i+1];
    const ga = randInt(0,3), gb = randInt(0,3);
    let winner;
    if(ga>gb) winner = a;
    else if(gb>ga) winner = b;
    else winner = Math.random()<0.5?a:b;
    const loser = winner===a?b:a;
    loser.eliminated = true;
    matches.push({ a:a.name, b:b.name, ga, gb, winner:winner.name });
    if(loser.isPlayer){
      notify(`❌ Eliminado de la Copa en ronda ${game.cup.round}`,'error');
      addLog(`🏆 Eliminado de la Copa del Rey en ronda ${game.cup.round}`);
    }
    if(winner.isPlayer){
      notify(`✅ Pasas de ronda en la Copa`,'success');
      addLog(`🏆 Copa: pasas a la siguiente ronda`);
    }
  }
  game.cup.matches = matches;
  game.cup.round++;
  const remaining = game.cup.teams.filter(t=>!t.eliminated);
  if(remaining.length === 1){
    game.cup.champion = remaining[0].name;
    if(remaining[0].isPlayer){
      game.stats.cups++;
      game.trophies.push({ icon:'🏆', name:'Copa del Rey', season:game.season, type:'gold' });
      game.reputation += 30;
      game.personalMoney += 100000;
      notify('🏆 ¡CAMPEÓN DE LA COPA DEL REY! +30 reputación +100K€','trophy');
      addLog('🏆 ¡Campeón de la Copa del Rey!');
    } else {
      addLog(`🏆 Copa: campeón ${remaining[0].name}`);
    }
  }
}

/* ===== EUROPA ===== */
function generateEurope(){
  if(game.isYouth || getLeagueLevel(game.league.id) !== 5) return;
  const teams = [];
  teams.push({ name:game.club.name, isPlayer:true, eliminated:false, points:0, gf:0, gc:0 });
  const shuffled = [...EUROPE_TEAMS].sort(()=>Math.random()-.5).slice(0,7);
  shuffled.forEach(t=>teams.push({ name:t, isPlayer:false, eliminated:false, points:0, gf:0, gc:0 }));
  game.europe = { teams, stage:1, matches:[], champion:null };
  game.europeStage = 1;
}
function playEuropeRound(){
  if(!game.europe || game.europe.champion) return;
  if(game.europeStage <= 7){
    const active = game.europe.teams.filter(t=>!t.eliminated);
    const shuffled = [...active].sort(()=>Math.random()-.5);
    const matches = [];
    for(let i=0;i<shuffled.length-1;i+=2){
      const a = shuffled[i], b = shuffled[i+1];
      const ga = randInt(0,4), gb = randInt(0,4);
      a.gf+=ga; a.gc+=gb; b.gf+=gb; b.gc+=ga;
      if(ga>gb){ a.points+=3; } else if(gb>ga){ b.points+=3; } else { a.points++; b.points++; }
      matches.push({ a:a.name, b:b.name, ga, gb, winner:ga>gb?a.name:gb>ga?b.name:'draw' });
    }
    game.europe.matches = matches;
    game.europeStage++;
    if(game.europeStage > 7){
      const sorted = [...game.europe.teams].sort((a,b)=>b.points-a.points);
      const qualified = sorted.slice(0,4);
      game.europe.teams.forEach(t=>{ if(!qualified.includes(t)) t.eliminated = true; });
      notify(`🌍 Europa: ${qualified.length} equipos clasificados para eliminatorias`,'warn');
    }
  } else {
    const active = game.europe.teams.filter(t=>!t.eliminated);
    if(active.length < 2){ game.europe.champion = active[0]?.name || 'Ninguno'; return; }
    const shuffled = [...active].sort(()=>Math.random()-.5);
    const matches = [];
    for(let i=0;i<shuffled.length-1;i+=2){
      const a = shuffled[i], b = shuffled[i+1];
      const ga = randInt(0,3), gb = randInt(0,3);
      let winner;
      if(ga>gb) winner = a;
      else if(gb>ga) winner = b;
      else winner = Math.random()<0.5?a:b;
      const loser = winner===a?b:a;
      loser.eliminated = true;
      matches.push({ a:a.name, b:b.name, ga, gb, winner:winner.name });
      if(loser.isPlayer){
        notify(`❌ Eliminado de Europa`,'error');
        addLog(`🌍 Eliminado de Europa`);
      }
      if(winner.isPlayer){
        notify(`✅ Pasas de ronda en Europa`,'success');
        addLog(`🌍 Europa: pasas a la siguiente ronda`);
      }
    }
    game.europe.matches = matches;
    const remaining = game.europe.teams.filter(t=>!t.eliminated);
    if(remaining.length === 1){
      game.europe.champion = remaining[0].name;
      if(remaining[0].isPlayer){
        game.stats.europeanTitles++;
        game.trophies.push({ icon:'🌍', name:'Champions Glory', season:game.season, type:'gold' });
        game.reputation += 50;
        game.personalMoney += 500000;
        notify('🌍 ¡CAMPEÓN DE LA CHAMPIONS GLORY! +50 reputación +500K€','trophy');
        addLog('🌍 ¡Campeón de la Champions Glory!');
      } else {
        addLog(`🌍 Europa: campeón ${remaining[0].name}`);
      }
    }
  }
}

/* ===== NARRACIÓN ===== */
function generateNarration(playerTeam, opponent, gf, gc, isHome){
  const events = [];
  const totalGoals = gf + gc;
  const minutes = [];
  for(let i=0;i<totalGoals;i++){
    let m;
    let guard = 0;
    do { m = randInt(1,90); guard++; } while(minutes.includes(m) && guard<30);
    minutes.push(m);
  }
  minutes.sort((a,b)=>a-b);
  let gfLeft = gf, gcLeft = gc;
  const scorers = game.squad.filter(p=>p.injured===0 && p.suspended===0 && p.pos!=='POR');
  const opponentScorers = EVENT_TEXTS.opponentScorers || ['delantero rival','extremo rival','centrocampista rival','defensa rival'];
  minutes.forEach(m=>{
    const isPlayerGoal = Math.random() < (gfLeft / (gfLeft + gcLeft || 1));
    if(isPlayerGoal && gfLeft>0){
      gfLeft--;
      const scorer = scorers.length>0 ? pick(scorers) : null;
      const txt = pick(EVENT_TEXTS.goalTemplates || ['Gol de {player} al {min}\'']).replace('{player}', scorer?scorer.name:'tu equipo').replace('{min}', m);
      events.push({ min:m, icon:'⚽', text:txt });
    } else if(gcLeft>0){
      gcLeft--;
      events.push({ min:m, icon:'⚽', text:`Gol de ${pick(opponentScorers)} (${opponent})` });
    }
  });
  if(Math.random() < 0.15) events.push({ min:randInt(20,80), icon:'🟨', text:pick(EVENT_TEXTS.yellowTemplates || ['Amarilla para un jugador de tu equipo']) });
  if(Math.random() < 0.08) events.push({ min:randInt(50,85), icon:'🟥', text:pick(EVENT_TEXTS.redTemplates || ['¡Roja directa! Tu equipo juega con 10']) });
  if(Math.random() < 0.10) events.push({ min:randInt(30,75), icon:'🧤', text:pick(EVENT_TEXTS.saveTemplates || ['Paradón del portero']) });
  if(Math.random() < 0.06) events.push({ min:randInt(60,90), icon:'🤕', text:pick(EVENT_TEXTS.injuryTemplates || ['Un jugador tuyo se retira lesionado']) });
  events.sort((a,b)=>a.min-b.min);
  return events;
}
function assignGoalsToPlayers(gf){
  if(gf <= 0 || !game.squad) return;
  const scorers = game.squad.filter(p=>p.injured===0 && p.suspended===0 && p.pos!=='POR');
  if(scorers.length===0) return;
  for(let i=0;i<gf;i++){
    const scorer = pick(scorers);
    scorer.goals = (scorer.goals||0) + 1;
  }
}

/* ===== SIMULACIÓN ===== */
function getTacticModifiers(){
  const formation = FORMATIONS.find(f=>f.id===game.formation) || FORMATIONS[0];
  const style = STYLES.find(s=>s.id===game.style) || STYLES[1];
  let atk = formation.atk, def = formation.def;
  if(style.id==='offensive'){ atk *= 1.10; def *= 0.90; }
  else if(style.id==='defensive'){ atk *= 0.90; def *= 1.10; }
  return { atk, def };
}
function simulateMatchday(){
  if(game.matchday >= game.totalMatchdays) return null;
  game.matchday++;
  const table = game.leagueTable;
  const playerTeam = table.find(t=>t.isPlayer);
  const indices = table.map((_,i)=>i).sort(()=>Math.random()-.5);
  const results = [];
  const tactics = getTacticModifiers();
  for(let i=0;i<indices.length-1;i+=2){
    const a = table[indices[i]], b = table[indices[i+1]];
    let ga, gb;
    if(a.isPlayer || b.isPlayer){
      const squadStr = getSquadStrength();
      const bonus = (squadStr - 50) / 10;
      const weatherMod = game.weather==='rainy'?-1:game.weather==='hot'?-1:0;
      if(a.isPlayer){
        ga = randInt(0, Math.max(0,Math.round((3+bonus)*tactics.atk + weatherMod)));
        gb = randInt(0, Math.max(0,Math.round(3*tactics.def)));
      } else {
        gb = randInt(0, Math.max(0,Math.round((3+bonus)*tactics.atk + weatherMod)));
        ga = randInt(0, Math.max(0,Math.round(3*tactics.def)));
      }
    } else {
      ga = randInt(0,4); gb = randInt(0,4);
    }
    applyMatchResult(a,b,ga,gb);
    results.push({a:a.name,b:b.name,ga,gb});
  }
  const playerResult = results.find(r=>r.a===playerTeam.name || r.b===playerTeam.name);
  if(playerResult){
    const isHome = playerResult.a === playerTeam.name;
    const gf = isHome ? playerResult.ga : playerResult.gb;
    const gc = isHome ? playerResult.gb : playerResult.ga;
    game.stats.matches++;
    game.stats.goalsFor += gf;
    game.stats.goalsAgainst += gc;
    let res;
    const mods = getDifficultyMods();
    if(gf>gc){ game.stats.wins++; res='win'; game.seasonOvrGain.matches += 0.10 * mods.ovrMult; }
    else if(gf===gc){ game.stats.draws++; res='draw'; game.seasonOvrGain.matches += 0.025 * mods.ovrMult; }
    else { game.stats.losses++; res='loss'; game.seasonOvrGain.matches -= 0.05 * mods.ovrMult; }
    game.seasonOvrGain.matches = clamp(game.seasonOvrGain.matches, -99, 3);
    assignGoalsToPlayers(gf);
    const narration = generateNarration(playerTeam.name, isHome?playerResult.b:playerResult.a, gf, gc, isHome);
    game.lastNarration = { gf, gc, res, opponent: isHome ? playerResult.b : playerResult.a, isHome, events:narration };
    updateClubMood(res, isHome, gf, gc);
    const opponentName = isHome ? playerResult.b : playerResult.a;
    if(opponentName === game.rivalClub){
      game.rivalMatchPlayed = true;
      if(res==='win'){
        game.teamSpirit = clamp(game.teamSpirit + 8, 0, 100);
        game.fanHappiness = clamp(game.fanHappiness + 8, 0, 100);
        game.stats.derbyWins++;
        game.stats.derbyStreak++;
        notify('🔥 ¡Victoria en el derbi! +8 Moral y Afición','success');
        addLog('🔥 Victoria en el derbi.');
        if(game.stats.derbyStreak >= 3){
          notify('🏆 ¡3 derbis seguidos ganados! Logro desbloqueado','trophy');
        }
      } else if(res==='loss'){
        game.teamSpirit = clamp(game.teamSpirit - 5, 0, 100);
        game.fanHappiness = clamp(game.fanHappiness - 5, 0, 100);
        game.stats.derbyStreak = 0;
        notify('😞 Derrota en el derbi','error');
      }
    }
    rollInjuriesAndSuspensions();
    game.lastJornadaSummary = {
      matchday: game.matchday,
      result: res,
      gf, gc,
      opponent: opponentName,
      isHome,
      position: getPlayerPosition(),
      goals: narration.filter(e=>e.icon==='⚽').length
    };
    return { gf, gc, res, opponent: opponentName, isHome };
  }
  return null;
}
function rollInjuriesAndSuspensions(){
  const mods = getDifficultyMods();
  if(Math.random() < 0.10 * mods.injuryMult){
    const healthy = game.squad.filter(p=>p.injured===0 && p.suspended===0);
    if(healthy.length>0){
      const p = pick(healthy);
      const r = Math.random();
      let type, weeks;
      if(r<0.6){ type='leve'; weeks=randInt(1,2); }
      else if(r<0.9){ type='grave'; weeks=randInt(3,5); }
      else { type='gravísima'; weeks=randInt(6,10); }
      p.injured = weeks; p.injuryType = type;
      notify(`🤕 ${p.name} se lesiona (${type}, ${weeks} jornadas)`,'error');
      addLog(`🤕 ${p.name} lesionado ${type} (${weeks} jornadas)`);
    }
  }
  if(Math.random() < 0.08 * mods.injuryMult){
    const healthy = game.squad.filter(p=>p.injured===0 && p.suspended===0);
    if(healthy.length>0){
      const p = pick(healthy);
      p.suspended = randInt(1,2);
      notify(`🟥 ${p.name} sancionado (${p.suspended} jornadas)`,'warn');
      addLog(`🟥 ${p.name} sancionado ${p.suspended} jornadas`);
    }
  }
  game.squad.forEach(p=>{
    if(p.injured>0) p.injured--;
    if(p.suspended>0) p.suspended--;
    p.mood = clamp(p.mood - 1, 0, 100);
  });
}
function updateClubMood(res, isHome, gf, gc){
  if(res==='win'){
    game.teamSpirit = clamp(game.teamSpirit + 3, 0, 100);
    game.fanHappiness = clamp(game.fanHappiness + 2, 0, 100);
    game.presidentRelation = clamp(game.presidentRelation + 1, 0, 100);
    game.squad.forEach(p=>{ p.mood = clamp(p.mood + 4, 0, 100); });
  } else if(res==='draw'){
    game.teamSpirit = clamp(game.teamSpirit + 1, 0, 100);
    game.squad.forEach(p=>{ p.mood = clamp(p.mood + 1, 0, 100); });
  } else {
    game.teamSpirit = clamp(game.teamSpirit - 3, 0, 100);
    game.fanHappiness = clamp(game.fanHappiness - 2, 0, 100);
    game.presidentRelation = clamp(game.presidentRelation - 2, 0, 100);
    game.squad.forEach(p=>{ p.mood = clamp(p.mood - 4, 0, 100); });
  }
  if(Math.random() < 0.08 && !game.presidentMessage){
    triggerPresidentEvent();
  }
}
function triggerPresidentEvent(){
  const rel = game.presidentRelation;
  const pos = getPlayerPosition();
  const total = game.leagueTable.length;
  const positive = EVENT_TEXTS.presidentPositive || ['Muy bien, sigue así.'];
  const negative = EVENT_TEXTS.presidentNegative || ['Muy mal, si no mejoras estás fuera.'];
  if(rel >= 70 || pos <= 3){
    const text = pick(positive);
    game.presidentMessage = { text, positive:true };
    game.activeChallenge = { text, type:'top2', season:game.season };
    addLog(`🏛️ Presidente: "${text}"`);
    notify('🏛️ El presidente te lanza un reto','warn');
  } else if(rel <= 35 || pos >= total-3){
    const text = pick(negative);
    game.presidentMessage = { text, positive:false };
    game.activeChallenge = { text, type:'survive', season:game.season };
    addLog(`🏛️ Presidente: "${text}"`);
    notify('🏛️ El presidente está descontento','error');
  }
}
function applyMatchResult(a,b,ga,gb){
  a.pj++; b.pj++;
  a.gf+=ga; a.gc+=gb; b.gf+=gb; b.gc+=ga;
  if(ga>gb){ a.pg++; a.pts+=3; b.pp++; }
  else if(ga<gb){ b.pg++; b.pts+=3; a.pp++; }
  else { a.pe++; b.pe++; a.pts++; b.pts++; }
}

/* ===== EVENTOS ===== */
function enqueueEvent(event){
  if(!game.eventQueue) game.eventQueue = [];
  game.eventQueue.push(event);
}
function maybeGenerateRandomEvent(){
  if(game.eventQueue.length >= 2) return;
  if(Math.random() > 0.15) return;
  const types = ['press', 'rumor'];
  const type = pick(types);
  if(type === 'press' && !game.pressConference && game.matchday > 5 && game.matchday < 35){
    game.pressConference = { question: pick(EVENT_TEXTS.pressQuestions || ['¿Cómo afronta el próximo partido?']) };
  } else if(type === 'rumor' && game.rumors.length < 2){
    const rumors = EVENT_TEXTS.rumors || ['El Madrid sigue a tu delantero'];
    game.rumors.push({ text: pick(rumors), resolved:false });
  }
}

/* ===== OFERTA EXTERNA ===== */
function maybeTriggerExternalOffer(){
  if(game.externalOffer) return;
  if(game.matchday < 10 || game.matchday > 35) return;
  if(Math.random() > 0.04) return;
  const ovr = game.ovr;
  const rep = game.reputation;
  if(ovr < 30 || rep < 20) return;
  const currentLevel = getLeagueLevel(game.league.id);
  let targetLevel;
  if(ovr >= 70) targetLevel = 4;
  else if(ovr >= 50) targetLevel = 3;
  else if(ovr >= 35) targetLevel = 2;
  else targetLevel = 1;
  if(targetLevel <= currentLevel) return;
  const targetLeague = getLeagueByLevel(targetLevel);
  if(!targetLeague) return;
  if(!canTrainLeague(targetLeague.id)) return;
  const club = pick(targetLeague.clubs.filter(c=>c!==game.club.name && !game.presidency[c]));
  if(!club) return;
  const mods = getDifficultyMods();
  const salaryMult = (1.15 + rand(0,0.3)) * mods.salaryMult;
  let salary = Math.round(game.stats.salary * salaryMult);
  const maxSal = getMaxSalaryForClub(club);
  if(salary > maxSal) salary = maxSal;
  game.externalOffer = {
    club, league:targetLeague, salary,
    duration:2, role:'Primer Entrenador',
    desc:`Un club de ${targetLeague.name} quiere contar contigo.`
  };
  notify('📩 ¡Oferta externa recibida!','warn');
  addLog(`📩 Oferta externa de ${club} (${targetLeague.name})`);
}
function acceptExternalOffer(){
  const o = game.externalOffer;
  if(!canTrainLeague(o.league.id)){
    notify('No puedes aceptar esa oferta por la restricción de entrenador','error');
    game.externalOffer = null;
    renderCareer();
    return;
  }
  game.club = { name:o.club, color:CLUB_COLORS[o.club]||'#00ff88', role:o.role };
  game.league = { id:o.league.id, name:o.league.name, group:pick(o.league.groups), isAmistar:false };
  game.isYouth = false;
  game.stats.salary = o.salary;
  game.contractRemaining = o.duration;
  game.contractTotal = o.duration;
  game.rivalClub = o.league.clubs.find(c=>c!==o.club);
  game.squad = generateSquad();
  game.sponsors = generateSponsors();
  game.externalOffer = null;
  game.pendingRenewal = false;
  addLog(`📩 Aceptaste oferta de ${o.club} (${o.league.name})`);
  notify(`¡Nuevo club: ${o.club}!`,'success');
  generateLeagueTable();
  generateCup();
  generateObjective();
  renderCareer();
}
function rejectExternalOffer(){
  game.externalOffer = null;
  game.presidentRelation = clamp(game.presidentRelation + 8, 0, 100);
  addLog('📩 Rechazaste oferta externa. Relación con presidente +8');
  notify('Oferta rechazada. Relación con presidente +8','success');
  renderCareer();
}
function getPlayerPosition(){
  const sorted = [...game.leagueTable].sort((a,b)=>{
    if(b.pts!==a.pts) return b.pts-a.pts;
    const dgA = a.gf-a.gc, dgB = b.gf-b.gc;
    if(dgB!==dgA) return dgB-dgA;
    return b.gf-a.gf;
  });
  const idx = sorted.findIndex(t=>t.isPlayer);
  return idx+1;
}

/* ===== JUGAR ===== */
function playMatchday(){
  if(game.eventQueue.length > 0){ renderCareer(); return; }
  if(game.rumors.length > 0 && !game.rumors[0].resolved){ renderCareer(); return; }
  // Evento de mitad de temporada (jornada 10)
  if(game.matchday === 10 && !game.midseasonResolved && !game.midseasonPending){
    game.midseasonPending = true;
    renderCareer();
    return;
  }
  if(!game.pressConference && Math.random() < 0.15 && game.matchday > 5 && game.matchday < 35){
    const questions = EVENT_TEXTS.pressQuestions || [
      '¿Cómo afronta el próximo partido?',
      '¿Hay presión por los resultados?'
    ];
    game.pressConference = { question: pick(questions) };
    renderCareer();
    return;
  }
  const res = simulateMatchday();
  if(res){
    game.lastMatchResult = res;
    addLog(`⚽ Jornada ${game.matchday}: ${res.isHome?game.club.name+' '+res.gf+'-'+res.gc+' '+res.opponent:res.opponent+' '+res.gc+'-'+res.gf+' '+game.club.name} (${res.res==='win'?'Victoria':res.res==='draw'?'Empate':'Derrota'})`);
    const salJornada = Math.round(game.stats.salary/38);
    game.personalMoney += salJornada;
    game.stats.totalSalaryEarned += salJornada;
    let passive = 0;
    game.properties.forEach(p=>{ passive += Math.round(p.income/38); });
    if(passive > 0) game.personalMoney += passive;
    let sponsorIncome = 0;
    game.sponsors.forEach(s=>{ if(s.signed) sponsorIncome += Math.round(s.income/38); });
    game.lastSponsorIncome = sponsorIncome;
    game.clubBudget += sponsorIncome;
    const ticketIncome = Math.round(game.clubStadium.capacity * 10 * (game.fanHappiness/100));
    game.lastTicketIncome = ticketIncome;
    game.clubBudget += ticketIncome;
    if(game.bank > 0){
      const interest = Math.round(game.bank * 0.02 / 38);
      game.personalMoney += interest;
    }
    if(game.club) updateBourseHistory(res.res === 'win' ? 1 : res.res === 'loss' ? -1 : 0);
    applySeasonConsequences();
    maybeTriggerExternalOffer();
    maybeGenerateRandomEvent();
    if(game.presidentMessage){ notify(`🏛️ Presidente: "${game.presidentMessage.text}"`, game.presidentMessage.positive?'success':'error'); game.presidentMessage = null; }
    checkAchievements();
    renderCareer();
  }
}
function simulateUntilEvent(){
  let guard = 0;
  while(game.matchday < game.totalMatchdays && guard < 100){
    guard++;
    if(game.matchday === 0 && !game.seasonDecisions.start) break;
    if(game.matchday === 10 && !game.midseasonResolved && !game.midseasonPending) break;
    if(game.matchday === 19 && !game.seasonDecisions.winter) break;
    if(game.matchday >= 34 && game.matchday < 38 && !game.seasonDecisions.extra){
      const pos = getPlayerPosition();
      const total = game.leagueTable.length;
      if(pos <= 2 || pos >= total-2) break;
    }
    if(game.matchday >= game.totalMatchdays) break;
    if(game.externalOffer) break;
    if(game.pressConference) break;
    if(game.eventQueue.length > 0) break;
    if(game.rumors.some(r=>!r.resolved)) break;
    const res = simulateMatchday();
    if(res){
      game.lastMatchResult = res;
      const salJornada = Math.round(game.stats.salary/38);
      game.personalMoney += salJornada;
      game.stats.totalSalaryEarned += salJornada;
      let passive = 0;
      game.properties.forEach(p=>{ passive += Math.round(p.income/38); });
      if(passive > 0) game.personalMoney += passive;
      let sponsorIncome = 0;
      game.sponsors.forEach(s=>{ if(s.signed) sponsorIncome += Math.round(s.income/38); });
      game.clubBudget += sponsorIncome;
      const ticketIncome = Math.round(game.clubStadium.capacity * 10 * (game.fanHappiness/100));
      game.clubBudget += ticketIncome;
      if(game.bank > 0){
        const interest = Math.round(game.bank * 0.02 / 38);
        game.personalMoney += interest;
      }
      if(game.club) updateBourseHistory(res.res === 'win' ? 1 : res.res === 'loss' ? -1 : 0);
      applySeasonConsequences();
      maybeTriggerExternalOffer();
      maybeGenerateRandomEvent();
    }
  }
  checkAchievements();
  renderCareer();
}
function updateBourseHistory(delta){
  if(!game.bourseHistory) game.bourseHistory = {};
  const club = game.club.name;
  game.bourseHistory[club] = clamp((game.bourseHistory[club]||0) + delta, -5, 10);
}

/* ===== RENDER ===== */
function renderCareer(){
  updateHeader();
  renderDashboard();
  renderClubTab();
  renderSquadTab();
  renderVidaTab();
  renderBourseTab();
  renderLeagueTab();
  renderCupTab();
  renderEuropeTab();
  renderTrophiesTab();
  renderHistoryTab();
  renderStatsTab();
  saveGame();
}
function updateHeader(){
  document.getElementById('hOvr').textContent = Math.round(game.ovr*10)/10;
  document.getElementById('hSeason').textContent = game.season;
  document.getElementById('hAge').textContent = game.age;
  document.getElementById('hLeague').textContent = game.league ? game.league.name.split('·')[0].trim() : '-';
  document.getElementById('hMoney').textContent = fmtMoney(game.personalMoney);
  document.getElementById('hAch').textContent = game.achievements.length+'/'+ACHIEVEMENTS.length;
}
function switchTab(id){
  document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(t=>t.classList.remove('active'));
  event.target.classList.add('active');
  document.getElementById('tab-'+id).classList.add('active');
  if(id==='league') renderLeagueTab();
  if(id==='bourse') renderBourseTab();
  if(id==='europe') renderEuropeTab();
}

/* ===== DASHBOARD ===== */
function renderDashboard(){
  const el = document.getElementById('tab-dashboard');
  if(game.pendingRenewal){ el.innerHTML = renderRenewal(); return; }
  if(game.postcardPending){ el.innerHTML = renderPostcard(); return; }
  if(game.electionPending){ el.innerHTML = renderElection(); return; }
  if(game.externalOffer){ el.innerHTML = renderExternalOffer(); return; }
  if(game.pressConference){ el.innerHTML = renderPressConference(); return; }
  if(game.rumors.some(r=>!r.resolved)){ el.innerHTML = renderRumor(); return; }
  if(game.eventQueue.length > 0){ el.innerHTML = renderEventQueue(); return; }
  if(game.midseasonPending && !game.midseasonResolved){ el.innerHTML = renderMidseasonEvent(); return; }
  if(game.matchday >= game.totalMatchdays){ el.innerHTML = renderSeasonEnd(); return; }

  let html = '';

  if(game.activeObjective){
    html += `<div class="objective-card">
      <div class="otitle">🎯 Objetivo de la directiva</div>
      <div class="odesc">${game.activeObjective.text} <span class="muted">(Bonus: +${game.activeObjective.bonus} OVR)</span></div>
    </div>`;
  }

  if(game.activeChallenge){
    html += `<div class="challenge-banner">
      <div class="ctitle">🏛️ RETO DEL PRESIDENTE</div>
      <div>${game.activeChallenge.text}</div>
    </div>`;
  }

  if(game.isPresident){
    html += `<div class="challenge-banner" style="border-color:var(--purple);background:linear-gradient(135deg,rgba(170,68,255,.15),rgba(68,136,255,.08))">
      <div class="ctitle" style="color:var(--purple)">👑 ERES PRESIDENTE DE ${game.presidentClub}</div>
      <div>Gestiona tu club desde la pestaña Club.</div>
    </div>`;
  }

  // Consecuencias activas
  const activeCons = getActiveConsequences();
  if(activeCons.length > 0){
    html += `<div class="consequences-banner">
      <div class="cb-title">⚡ Consecuencias activas</div>
      ${activeCons.map(c=>`<div class="cb-item">• ${c.label || c.type}: efecto en jornada ${c.triggerMatchday}</div>`).join('')}
    </div>`;
  }

  if(game.matchday === 0 && !game.seasonDecisions.start){
    if(game.isYouth){
      html += renderStartDecisionYouth();
    } else {
      html += renderStartDecision();
    }
  }

  if(game.matchday === 19 && !game.seasonDecisions.winter){
    html += renderWinterEvent();
  }

  if(game.matchday >= 34 && game.matchday < 38 && !game.seasonDecisions.extra){
    const pos = getPlayerPosition();
    const total = game.leagueTable.length;
    if(pos <= 2 || pos >= total-2){
      html += `
        <div class="event-card critical">
          <div class="etitle">⚡ DECISIÓN CRÍTICA</div>
          <div class="edesc">¡Últimas jornadas y estás en la pelea! (Puesto ${pos} de ${total}).</div>
          <div class="decision-cards">
            <div class="decision-card" onclick="doExtraDecision('risk')">
              <div class="dc-ico">🎲</div>
              <div class="dc-name">Arriesgar tácticamente</div>
              <div class="dc-desc">Cambio de sistema radical para sorprender al rival.</div>
              <div class="dc-effects"><span class="good">OVR +3 si sale bien</span><span class="bad">OVR −2 si sale mal</span></div>
              <div class="dc-risk">Riesgo: 50% + bonus de táctica</div>
            </div>
            <div class="decision-card" onclick="doExtraDecision('conservative')">
              <div class="dc-ico">🛡️</div>
              <div class="dc-name">Jugar conservador</div>
              <div class="dc-desc">Mantener el bloque y asegurar.</div>
              <div class="dc-effects"><span class="good">OVR +1</span><span class="neutral">Sin riesgo</span></div>
            </div>
            <div class="decision-card" onclick="doExtraDecision('speech')">
              <div class="dc-ico">🔥</div>
              <div class="dc-name">Charla motivacional épica</div>
              <div class="dc-desc">Un discurso que ponga los pelos de punta.</div>
              <div class="dc-effects"><span class="good">Motivación +5</span><span class="good">OVR +1</span></div>
            </div>
          </div>
        </div>`;
    }
  }

  html += renderTacticsSelector();

  const blocked = (game.matchday === 0 && !game.seasonDecisions.start) ||
                  (game.matchday === 10 && !game.midseasonResolved) ||
                  (game.matchday === 19 && !game.seasonDecisions.winter) ||
                  (game.matchday >= 34 && game.matchday < 38 && !game.seasonDecisions.extra && (getPlayerPosition()<=2 || getPlayerPosition()>=game.leagueTable.length-2));
  if(!blocked){
    const cupEvent = (game.matchday > 0 && game.matchday < game.totalMatchdays && game.matchday % 5 === 0 && game.cup && !game.cup.champion && game.cup.teams.find(t=>t.isPlayer && !t.eliminated));
    const europeEvent = (game.europe && !game.europe.champion && game.europeStage > 0 && game.matchday % 4 === 0);
    html += `
      <div class="card">
        <h2>📅 JORNADA ${game.matchday+1} / ${game.totalMatchdays}</h2>
        <p class="muted" style="margin-bottom:12px">${game.club.name} · Puesto <strong style="color:var(--neon)">${getPlayerPosition()}º</strong> · Fuerza ${Math.round(getSquadStrength())} · Clima: ${game.weather==='sunny'?'☀️':game.weather==='rainy'?'🌧️':game.weather==='cold'?'❄️':'🔥'}</p>
        ${cupEvent ? `<button class="btn orange full" onclick="playCupRound()">🏆 JUGAR RONDA DE COPA</button><br><br>` : ''}
        ${europeEvent ? `<button class="btn blue full" onclick="playEuropeRound()">🌍 JUGAR RONDA DE EUROPA</button><br><br>` : ''}
        <button class="btn full" onclick="playMatchday()">⚽ JUGAR JORNADA</button>
        <button class="btn ghost full" style="margin-top:8px" onclick="simulateUntilEvent()">⏩ Simular hasta próximo evento</button>
      </div>`;
  }

  if(game.lastJornadaSummary){
    const s = game.lastJornadaSummary;
    const cls = s.result==='win'?'good':s.result==='loss'?'bad':'';
    html += `
      <div class="jornada-summary">
        <div class="jtitle">📋 Resumen jornada ${s.matchday}</div>
        <div class="jrow"><span class="jlabel">Resultado</span><span class="jvalue ${cls}">${s.isHome?game.club.name+' '+s.gf+'-'+s.gc+' '+s.opponent:s.opponent+' '+s.gc+'-'+s.gf+' '+game.club.name}</span></div>
        <div class="jrow"><span class="jlabel">Posición</span><span class="jvalue">${s.position}º</span></div>
        <div class="jrow"><span class="jlabel">Goles</span><span class="jvalue">${s.gf}</span></div>
        <div class="jrow"><span class="jlabel">Ingresos taquilla</span><span class="jvalue money">+${fmtMoney(game.lastTicketIncome||0)}</span></div>
        <div class="jrow"><span class="jlabel">Patrocinadores</span><span class="jvalue money">+${fmtMoney(game.lastSponsorIncome||0)}</span></div>
      </div>`;
  }

  if(game.lastNarration){
    const n = game.lastNarration;
    const cls = n.res === 'win' ? 'win' : n.res === 'draw' ? 'draw' : 'loss';
    html += `
      <div class="match-narration ${cls}">
        <div class="mhead">
          <div class="mteams">${n.isHome ? game.club.name+' vs '+n.opponent : n.opponent+' vs '+game.club.name}</div>
          <div class="mscore">${n.isHome ? n.gf+'-'+n.gc : n.gc+'-'+n.gf}</div>
        </div>
        ${n.events.map(e=>`<div class="mevent"><span class="mmin">${e.min}'</span><span class="mico">${e.icon}</span><span class="mtxt">${e.text}</span></div>`).join('')}
      </div>`;
  }

  el.innerHTML = html;
}
function renderStartDecision(){
  const sNeg = computeSuccess('negotiation', 55);
  const sFin = computeSuccess('finance', 55);
  const sMot = computeSuccess('motivation', 55);
  const cannotVeteran = game.clubBudget < 10000;
  const cannotFacilities = game.clubBudget < 15000;
  const cannotAssistant = game.clubBudget < 10000;
  return `
    <div class="event-card critical">
      <div class="etitle">🏁 PRETEMPORADA · TEMPORADA ${game.season}</div>
      <div class="edesc">El presidente te cita en su despacho. Cada decisión tiene un coste oculto, un riesgo y consecuencias que se verán durante la temporada o en las próximas.</div>
      <div class="decision-cards">
        <div class="decision-card ${cannotVeteran?'disabled':''}" onclick="doStartDecision('veteran')">
          <div class="dc-success">${sNeg}%</div>
          <div class="dc-ico">👴</div>
          <div class="dc-name">Fichar un veterano</div>
          <div class="dc-desc">Un jugador experimentado que puede dar equilibrio al vestuario. Su experiencia puede marcar la diferencia, pero su salario pesa.</div>
          <div class="dc-effects">
            <span class="good">+2 Negociación</span>
            <span class="good">+0.5 OVR</span>
            <span class="bad">−10K€ presupuesto</span>
            <span class="hidden-cost">Coste oculto: −3 moral juvenil y +12K€ de gasto extra en jornada 12</span>
          </div>
          <div class="dc-risk ${sNeg<40?'high':sNeg>70?'low':''}">Riesgo: ${sNeg}% éxito. Si falla, −10K€ y −3 moral</div>
        </div>
        <div class="decision-card ${cannotFacilities?'disabled':''}" onclick="doStartDecision('facilities')">
          <div class="dc-success">${sFin}%</div>
          <div class="dc-ico">🏗️</div>
          <div class="dc-name">Invertir en instalaciones</div>
          <div class="dc-desc">Mejorar el césped y el gimnasio. La mejora se notará a partir de la próxima temporada, no en esta.</div>
          <div class="dc-effects">
            <span class="good">+3 Finanzas</span>
            <span class="good">+2 Ojeo</span>
            <span class="bad">−15K€ presupuesto</span>
            <span class="hidden-cost">Coste oculto: −2 motivación esta temporada, +2 afición en jornada 15</span>
          </div>
          <div class="dc-risk ${sFin<40?'high':sFin>70?'low':''}">Riesgo: ${sFin}% éxito. Si falla, la reforma se retrasa</div>
        </div>
        <div class="decision-card ${cannotAssistant?'disabled':''}" onclick="doStartDecision('assistant')">
          <div class="dc-success">${sMot}%</div>
          <div class="dc-ico">🤝</div>
          <div class="dc-name">Contratar un asistente</div>
          <div class="dc-desc">Un segundo entrenador te cubrirá las espaldas en tus puntos débiles.</div>
          <div class="dc-effects">
            <span class="good">+8 Debilidades</span>
            <span class="good">+0.5 OVR</span>
            <span class="bad">−10K€ presupuesto</span>
            <span class="hidden-cost">Coste oculto: si no se adapta, −4 moral esta temporada</span>
          </div>
          <div class="dc-risk ${sMot<40?'high':sMot>70?'low':''}">Riesgo: ${sMot}% éxito. Si falla, −10K€ y −4 moral</div>
        </div>
        <div class="decision-card" onclick="doStartDecision('save')">
          <div class="dc-ico">💰</div>
          <div class="dc-name">Ahorrar todo</div>
          <div class="dc-desc">No gastas nada. La temporada empieza con el mismo equipo. Si los resultados no llegan, la afición protestará.</div>
          <div class="dc-effects">
            <span class="good">+5 Finanzas</span>
            <span class="neutral">+0 OVR</span>
            <span class="hidden-cost">Coste oculto: −3 afición en jornada 15 si el equipo no está en mitad alta</span>
          </div>
        </div>
      </div>
    </div>`;
}
function renderStartDecisionYouth(){
  const sSco = computeSuccess('scouting', 55);
  const sMot = computeSuccess('motivation', 55);
  return `
    <div class="event-card critical">
      <div class="etitle">🏁 PRETEMPORADA · LIGA AMISTAR</div>
      <div class="edesc">En la Liga Amistar no se fichan veteranos. Elige cómo preparar a los más jóvenes. Cada decisión tiene consecuencias.</div>
      <div class="decision-cards">
        <div class="decision-card" onclick="doStartDecision('youth_focus')">
          <div class="dc-success">${sSco}%</div>
          <div class="dc-ico">🌱</div>
          <div class="dc-name">Enfoque en cantera</div>
          <div class="dc-desc">Trabajar con los juveniles. Puede salir un crack.</div>
          <div class="dc-effects">
            <span class="good">+4 Ojeo</span>
            <span class="good">+2 Motivación</span>
            <span class="good">+0.5 OVR</span>
            <span class="hidden-cost">Coste oculto: +1 juvenil de calidad extra el próximo verano si sale bien</span>
          </div>
          <div class="dc-risk ${sSco<40?'high':sSco>70?'low':''}">Riesgo: ${sSco}% éxito. Si falla, +2 Ojeo y −2 moral</div>
        </div>
        <div class="decision-card" onclick="doStartDecision('youth_tactics')">
          <div class="dc-ico">📋</div>
          <div class="dc-name">Enfoque táctico</div>
          <div class="dc-desc">Pizarra y más pizarra. Formar a los jóvenes en tu idea.</div>
          <div class="dc-effects">
            <span class="good">+4 Táctica</span>
            <span class="good">+2 Finanzas</span>
            <span class="good">+0.5 OVR</span>
            <span class="hidden-cost">Coste oculto: −2 afición hasta jornada 10</span>
          </div>
        </div>
        <div class="decision-card" onclick="doStartDecision('youth_physical')">
          <div class="dc-success">${sMot}%</div>
          <div class="dc-ico">💪</div>
          <div class="dc-name">Enfoque físico</div>
          <div class="dc-desc">Preparación física intensa. A veces demasiado intensa.</div>
          <div class="dc-effects">
            <span class="good">+4 Motivación</span>
            <span class="good">+2 Negociación</span>
            <span class="good">+0.5 OVR</span>
            <span class="hidden-cost">Coste oculto: 25% de lesionar un juvenil en jornada 8</span>
          </div>
          <div class="dc-risk ${sMot<40?'high':sMot>70?'low':''}">Riesgo: ${sMot}% éxito. Si falla, −5 moral y lesión</div>
        </div>
        <div class="decision-card" onclick="doStartDecision('youth_rest')">
          <div class="dc-ico">😴</div>
          <div class="dc-name">Ahorrar esfuerzos</div>
          <div class="dc-desc">Temporada tranquila. Los juveniles juegan sin presión.</div>
          <div class="dc-effects">
            <span class="good">+5 Finanzas</span>
            <span class="neutral">+0 OVR</span>
            <span class="hidden-cost">Coste oculto: −2 OVR juvenil en el próximo mercado</span>
          </div>
        </div>
      </div>
    </div>`;
}
function renderTacticsSelector(){
  const pitchMap = {
    '442': '⚪⚪\n⚪⚪⚪⚪\n⚪⚪⚪⚪\n  ⚪⚪',
    '433': '⚪⚪⚪\n⚪⚪⚪\n⚪⚪⚪⚪\n  ⚪',
    '352': '⚪⚪\n⚪⚪⚪⚪⚪\n⚪⚪⚪\n ⚪⚪',
    '541': '  ⚪\n⚪⚪⚪⚪⚪\n⚪⚪⚪⚪\n ⚪⚪'
  };
  return `<div class="card">
    <h2>⚙️ TÁCTICA</h2>
    <p class="muted" style="margin-bottom:8px">Elige formación y estilo antes de cada partido.</p>
    <div class="tactics-grid">
      ${FORMATIONS.map(f=>{
        const atk = Math.round((f.atk-1)*100);
        const def = Math.round((f.def-1)*100);
        return `<div class="tactic-card ${game.formation===f.id?'selected':''}" onclick="setFormation('${f.id}')">
          <div class="tactic-pitch">${(pitchMap[f.id]||'').replace(/\n/g,'<br>')}</div>
          <div class="tactic-name">${f.name}</div>
          <div class="tactic-stats">
            <span class="atk">ATK ${atk>=0?'+':''}${atk}%</span>
            <span class="def">DEF ${def>=0?'+':''}${def}%</span>
          </div>
        </div>`;
      }).join('')}
    </div>
    <h3 style="margin-top:14px;font-size:.85rem;color:var(--muted);text-transform:uppercase">Estilo de juego</h3>
    <div class="style-pills">
      ${STYLES.map(s=>`<div class="style-pill ${game.style===s.id?'selected':''}" onclick="setStyle('${s.id}')">
        <div class="sp-name">${s.name}</div>
        <div class="sp-desc">${s.desc}</div>
      </div>`).join('')}
    </div>
  </div>`;
}
function setFormation(id){ game.formation = id; notify(`Formación cambiada a ${FORMATIONS.find(f=>f.id===id).name}`,'success'); renderCareer(); }
function setStyle(id){ game.style = id; notify(`Estilo cambiado a ${STYLES.find(s=>s.id===id).name}`,'success'); renderCareer(); }

/* ===== RUEDA DE PRENSA ===== */
function renderPressConference(){
  const pc = game.pressConference;
  if(!pc) return '';
  return `
    <div class="press-conf">
      <div class="pctitle">📰 RUEDA DE PRENSA</div>
      <div class="pcquestion">"${pc.question}"</div>
      <div class="decisions">
        <button class="decision" onclick="answerPress('confident')">
          <div class="dname">💪 Confiado: "Vamos a por todas"</div>
          <div class="deffect"><span class="good">+5 Motivación equipo</span> · <span class="bad">−2 Relación presidente</span></div>
        </button>
        <button class="decision" onclick="answerPress('humble')">
          <div class="dname">🙏 Humilde: "Respetamos al rival"</div>
          <div class="deffect"><span class="good">+3 Relación presidente</span> · <span class="good">+2 Afición</span></div>
        </button>
        <button class="decision" onclick="answerPress('deflect')">
          <div class="dname">🤐 Esquivar: "No voy a entrar"</div>
          <div class="deffect"><span class="good">Sin efectos</span></div>
        </button>
      </div>
    </div>`;
}
function answerPress(type){
  if(type==='confident'){
    game.teamSpirit = clamp(game.teamSpirit + 5, 0, 100);
    game.presidentRelation = clamp(game.presidentRelation - 2, 0, 100);
    notify('💪 "Vamos a por todas"','success');
  } else if(type==='humble'){
    game.presidentRelation = clamp(game.presidentRelation + 3, 0, 100);
    game.fanHappiness = clamp(game.fanHappiness + 2, 0, 100);
    notify('🙏 "Respetamos al rival"','success');
  }
  game.pressConference = null;
  addLog('📰 Rueda de prensa respondida');
  renderCareer();
}

/* ===== RUMORES ===== */
function renderRumor(){
  const rumor = game.rumors.find(r=>!r.resolved);
  if(!rumor) return '';
  return `
    <div class="rumor-card">
      <div class="rtitle">📰 RUMOR DE PRENSA</div>
      <div class="rtext">"${rumor.text}"</div>
      <div class="decisions">
        <button class="decision" onclick="resolveRumor(true)">
          <div class="dname">✅ Confirmar el rumor</div>
          <div class="deffect"><span class="good">+3 Reputación</span> · <span class="bad">−2 Moral equipo</span></div>
        </button>
        <button class="decision" onclick="resolveRumor(false)">
          <div class="dname">❌ Desmentir el rumor</div>
          <div class="deffect"><span class="good">+2 Relación presidente</span></div>
        </button>
      </div>
    </div>`;
}
function resolveRumor(confirm){
  const rumor = game.rumors.find(r=>!r.resolved);
  if(!rumor) return;
  if(confirm){
    game.reputation += 3;
    game.squad.forEach(p=>{ p.mood = clamp(p.mood - 2, 0, 100); });
    notify('📰 Rumor confirmado','success');
  } else {
    game.presidentRelation = clamp(game.presidentRelation + 2, 0, 100);
    notify('📰 Rumor desmentido','success');
  }
  rumor.resolved = true;
  game.rumors = game.rumors.filter(r=>!r.resolved);
  renderCareer();
}

/* ===== EVENTO DE MITAD DE TEMPORADA ===== */
function renderMidseasonEvent(){
  const events = [
    { id:'press', ico:'📰', title:'Crisis en la prensa', desc:'La prensa nacional publica que tu puesto peligra. El presidente te pide explicaciones.', choices:[
      { name:'Dar la cara', effect:'+3 reputación, −2 presidente', handler:"handleMidseason('face')" },
      { name:'Culpar al arbitraje', effect:'+2 afición, −5 presidente', handler:"handleMidseason('blame')" },
      { name:'Guardar silencio', effect:'Sin efectos', handler:"handleMidseason('silence')" }
    ]},
    { id:'crisis', ico:'⚠️', title:'Crisis en el vestuario', desc:'Dos jugadores importantes han discutido en el entrenamiento. El equipo está dividido.', choices:[
      { name:'Reunión de equipo', effect:'+5 moral, −10K€', handler:"handleMidseason('meeting')" },
      { name:'Multar a los dos', effect:'+2 disciplina, −3 moral', handler:"handleMidseason('fine')" },
      { name:'Ignorarlo', effect:'−5 moral', handler:"handleMidseason('ignore_crisis')" }
    ]},
    { id:'sponsor', ico:'🤝', title:'Oferta de patrocinador', desc:'Una marca local quiere patrocinar al club hasta final de temporada. El presidente te consulta.', choices:[
      { name:'Aceptar', effect:'+20K€, +2 reputación', handler:"handleMidseason('accept')" },
      { name:'Rechazar', effect:'+3 presidente', handler:"handleMidseason('reject')" }
    ]},
    { id:'fan', ico:'👥', title:'Protesta de la afición', desc:'Los ultras han colgado pancartas contra tu gestión. La afición está dividida.', choices:[
      { name:'Reunirte con ellos', effect:'+5 afición, −5K€', handler:"handleMidseason('meet')" },
      { name:'Ignorarlos', effect:'−3 afición', handler:"handleMidseason('ignore_fan')" }
    ]}
  ];
  const ev = events[game.matchday % events.length];
  return `
    <div class="midseason-event">
      <div class="me-title">${ev.ico} ${ev.title}</div>
      <div class="me-desc">${ev.desc}</div>
      <div class="decision-cards">
        ${ev.choices.map(c=>`<div class="decision-card" onclick="${c.handler}">
          <div class="dc-name">${c.name}</div>
          <div class="dc-effects"><span class="neutral">${c.effect}</span></div>
        </div>`).join('')}
      </div>
    </div>`;
}
function handleMidseason(action){
  if(action==='face'){ game.reputation += 3; game.presidentRelation = clamp(game.presidentRelation - 2, 0, 100); notify('📰 Diste la cara','success'); }
  else if(action==='blame'){ game.fanHappiness = clamp(game.fanHappiness + 2, 0, 100); game.presidentRelation = clamp(game.presidentRelation - 5, 0, 100); notify('📰 Culpaste al arbitraje','warn'); }
  else if(action==='silence'){ notify('📰 Guardaste silencio','warn'); }
  else if(action==='meeting'){ game.teamSpirit = clamp(game.teamSpirit + 5, 0, 100); game.clubBudget = Math.max(0, game.clubBudget - 10000); notify('⚠️ Reunión de equipo','success'); }
  else if(action==='fine'){ game.teamSpirit = clamp(game.teamSpirit - 3, 0, 100); game.presidentRelation = clamp(game.presidentRelation + 2, 0, 100); notify('⚠️ Multaste a los dos','warn'); }
  else if(action==='ignore_crisis'){ game.teamSpirit = clamp(game.teamSpirit - 5, 0, 100); notify('⚠️ Ignoraste el conflicto','error'); }
  else if(action==='accept'){ game.clubBudget += 20000; game.reputation += 2; notify('🤝 Patrocinador aceptado','money'); }
  else if(action==='reject'){ game.presidentRelation = clamp(game.presidentRelation + 3, 0, 100); notify('🤝 Rechazaste al patrocinador','success'); }
  else if(action==='meet'){ game.fanHappiness = clamp(game.fanHappiness + 5, 0, 100); game.clubBudget = Math.max(0, game.clubBudget - 5000); notify('👥 Te reuniste con la afición','success'); }
  else if(action==='ignore_fan'){ game.fanHappiness = clamp(game.fanHappiness - 3, 0, 100); notify('👥 Ignoraste a la afición','error'); }
  game.midseasonResolved = true;
  game.midseasonPending = false;
  renderCareer();
}

/* ===== EVENTOS EN COLA ===== */
function renderEventQueue(){
  const ev = game.eventQueue[0];
  if(!ev) return '';
  let body = '';
  if(ev.type === 'message'){
    body = `<div class="event-card">
      <div class="etitle">${ev.title || '📢 Evento'}</div>
      <div class="edesc">${ev.text}</div>
      <button class="btn full" onclick="resolveEvent()">Aceptar</button>
    </div>`;
  } else if(ev.type === 'challenge'){
    body = `<div class="event-card critical">
      <div class="etitle">🏛️ RETO</div>
      <div class="edesc">${ev.text}</div>
      <button class="btn full" onclick="resolveEvent()">Aceptar reto</button>
    </div>`;
  }
  return body;
}
function resolveEvent(){
  game.eventQueue.shift();
  renderCareer();
}

/* ===== MERCADO INVIERNO ===== */
function renderWinterEvent(){
  if(!game.pendingMarket){
    if(game.isYouth){
      return `
        <div class="event-card critical">
          <div class="etitle">❄️ MERCADO DE INVIERNO · CANTERA</div>
          <div class="edesc">Mitad de temporada. Los juveniles piden minutos.</div>
          <div class="decision-cards">
            <div class="decision-card" onclick="doWinterDecision('reinforce')">
              <div class="dc-ico">🌱</div>
              <div class="dc-name">Promocionar juveniles</div>
              <div class="dc-desc">Sube a 2 juveniles al primer equipo.</div>
              <div class="dc-effects"><span class="good">+2 OVR</span><span class="bad">−2 afición</span></div>
            </div>
            <div class="decision-card" onclick="doWinterDecision('sell')">
              <div class="dc-ico">💸</div>
              <div class="dc-name">Vender una promesa</div>
              <div class="dc-desc">Un club ofrece dinero por un juvenil.</div>
              <div class="dc-effects"><span class="good">+30K€</span><span class="bad">−1 OVR</span></div>
            </div>
            <div class="decision-card" onclick="doWinterDecision('keep')">
              <div class="dc-ico">🧱</div>
              <div class="dc-name">Mantener el bloque</div>
              <div class="dc-desc">No tocar nada.</div>
              <div class="dc-effects"><span class="good">+3 Motivación</span></div>
            </div>
          </div>
        </div>`;
    }
    return `
      <div class="event-card critical">
        <div class="etitle">❄️ MERCADO DE INVIERNO</div>
        <div class="edesc">Mitad de temporada. El mercado está abierto y hay decisiones que tomar.</div>
        <div class="decision-cards">
          <div class="decision-card" onclick="openMarket()">
            <div class="dc-ico">🛒</div>
            <div class="dc-name">Abrir mercado</div>
            <div class="dc-desc">Fichar jugadores reales con presupuesto del club.</div>
            <div class="dc-effects"><span class="good">Fichajes</span><span class="bad">Gasta presupuesto</span></div>
          </div>
          <div class="decision-card" onclick="doWinterDecision('reinforce')">
            <div class="dc-ico">💪</div>
            <div class="dc-name">Reforzar plantilla</div>
            <div class="dc-desc">Fichaje abstracto para subir OVR.</div>
            <div class="dc-effects"><span class="good">+0.5 OVR</span><span class="bad">−20K€</span><span class="hidden-cost">−2 afición si no juega</span></div>
          </div>
          <div class="decision-card" onclick="doWinterDecision('sell')">
            <div class="dc-ico">💸</div>
            <div class="dc-name">Vender mejor jugador</div>
            <div class="dc-desc">Sacar dinero fresco a cambio de perder calidad.</div>
            <div class="dc-effects"><span class="good">+30K€</span><span class="bad">−0.5 OVR</span><span class="hidden-cost">−5 presidente, −4 afición</span></div>
          </div>
          <div class="decision-card" onclick="doWinterDecision('keep')">
            <div class="dc-ico">🧱</div>
            <div class="dc-name">Mantener bloque</div>
            <div class="dc-desc">Confiar en lo que hay.</div>
            <div class="dc-effects"><span class="good">+3 Motivación</span><span class="good">+0.25 OVR</span></div>
          </div>
        </div>
      </div>`;
  }
  return renderMarket();
}
function openMarket(){ game.pendingMarket = true; renderCareer(); }
function generateMarketPlayers(){
  const players = [];
  const usedNames = new Set();
  const level = game.league ? getLeagueLevel(game.league.id) : 1;
  const mods = getDifficultyMods();
  for(let i=0;i<5;i++){
    let name;
    let guard = 0;
    do { name = randomName(); guard++; } while(usedNames.has(name) && guard<20);
    usedNames.add(name);
    const pos = pick(['POR','DFC','LI','LD','MC','MP','EI','ED','DC']);
    const ovr = clamp(50 + (level*5) + randInt(-8,15), 35, 90);
    const age = randInt(19,32);
    const price = Math.round(getPlayerValue(ovr, age) * mods.marketMult);
    players.push({ name, pos, age, ovr, price });
  }
  return players;
}
function renderMarket(){
  if(!game.marketPlayers){ game.marketPlayers = generateMarketPlayers(); }
  const budget = game.clubBudget;
  let html = `
    <div class="event-card critical">
      <div class="etitle">🛒 MERCADO DE FICHAJES</div>
      <div class="edesc">Presupuesto del club: <strong style="color:var(--blue)">${fmtMoney(budget)}</strong>.</div>
      <div class="market-list">
        ${game.marketPlayers.map((p,i)=>{
          const canAfford = budget >= p.price;
          return `<div class="market-item">
            <div class="minfo">
              <div class="mname">${p.name} <span class="muted" style="font-weight:400">(${p.pos}, ${p.age} años)</span></div>
              <div class="mdetail">OVR ${p.ovr}</div>
            </div>
            <div class="mprice">${fmtMoney(p.price)}<small>${canAfford?'Disponible':'Sin presupuesto'}</small></div>
            <button class="btn tiny" ${!canAfford?'disabled':''} onclick="signPlayer(${i})">Fichar</button>
          </div>`;
        }).join('')}
      </div>
      <div style="margin-top:12px">
        <button class="btn ghost full" onclick="closeMarket()">Cerrar mercado</button>
      </div>
    </div>`;
  return html;
}
function signPlayer(idx){
  const p = game.marketPlayers[idx];
  if(!p) return;
  if(game.clubBudget < p.price){ notify('Sin presupuesto','error'); return; }
  game.clubBudget -= p.price;
  game.squad.push({ name:p.name, pos:p.pos, age:p.age, ovr:p.ovr, goals:0, assists:0, injured:0, injuryType:null, suspended:0, mood:70, contractYears:3, value:getPlayerValue(p.ovr, p.age) });
  game.ovr = clamp(game.ovr + 0.3, 10, 99);
  addLog(`🛒 Fichaste a ${p.name} (${p.pos}, OVR ${p.ovr}) por ${fmtMoney(p.price)}`);
  notify(`🛒 ${p.name} fichado`,'success');
  game.marketPlayers.splice(idx,1);
  renderCareer();
}
function closeMarket(){
  game.pendingMarket = false;
  game.seasonDecisions.winter = true;
  game.marketPlayers = null;
  addLog('🛒 Mercado de invierno cerrado');
  notify('Mercado cerrado','success');
  renderCareer();
}

/* ===== DECISIONES ===== */
function doStartDecision(type){
  game.seasonDecisions.start = true;
  const roll = Math.random()*100;
  let msg = '', success = true;
  if(type==='youth_focus'){
    if(roll < computeSuccess('scouting', 60)){
      game.attributes.scouting += 4; game.attributes.motivation += 2; game.ovr += 0.5;
      addConsequence('extra_income', { triggerMatchday: 20, amount: 15000, label: 'juvenil prometedor' });
      msg = '🌱 Un juvenil brilla en pretemporada. +4 Ojeo, +2 Motivación, +0.5 OVR. +15K€ extra en jornada 20.';
    } else {
      game.attributes.scouting += 2;
      game.teamSpirit = clamp(game.teamSpirit - 2, 0, 100);
      msg = '🌱 La cantera no da frutos. +2 Ojeo, −2 moral.';
      success = false;
    }
  } else if(type==='youth_tactics'){
    game.attributes.tactics += 4; game.attributes.finance += 2; game.ovr += 0.5;
    game.fanHappiness = clamp(game.fanHappiness - 2, 0, 100);
    msg = '📋 Enfoque táctico. +4 Táctica, +2 Finanzas, +0.5 OVR, −2 afición.';
  } else if(type==='youth_physical'){
    if(roll < computeSuccess('motivation', 55)){
      game.attributes.motivation += 4; game.attributes.negotiation += 2; game.ovr += 0.5;
      addConsequence('player_injury_risk', { triggerMatchday: 8, probability: 0.25, label: 'sobrecarga física' });
      msg = '💪 Preparación física perfecta. +4 Motivación, +2 Negociación, +0.5 OVR. Riesgo de lesión en jornada 8.';
    } else {
      game.teamSpirit = clamp(game.teamSpirit - 5, 0, 100);
      addConsequence('player_injury_risk', { triggerMatchday: 8, probability: 0.4, label: 'sobrecarga física' });
      msg = '💪 Sobrecarga muscular en el equipo. −5 moral y riesgo de lesión.';
      success = false;
    }
  } else if(type==='youth_rest'){
    game.attributes.finance += 5;
    msg = '😴 Ahorraste esfuerzos. +5 Finanzas.';
  } else if(type==='veteran'){
    if(roll < computeSuccess('negotiation', 55)){
      game.attributes.negotiation += 2; game.ovr += 0.5; game.clubBudget = Math.max(0, game.clubBudget - 10000);
      addConsequence('extra_cost', { triggerMatchday: 12, amount: 12000, label: 'salario veterano' });
      game.teamSpirit = clamp(game.teamSpirit - 3, 0, 100);
      msg = '👴 Fichaste un veterano que encaja perfecto. +2 Negociación, +0.5 OVR. −12K€ extra en jornada 12, −3 moral juvenil.';
    } else {
      game.clubBudget = Math.max(0, game.clubBudget - 10000);
      game.teamSpirit = clamp(game.teamSpirit - 3, 0, 100);
      msg = '👴 El veterano no se adapta. −3 moral, −10K€.';
      success = false;
    }
  } else if(type==='facilities'){
    if(roll < computeSuccess('finance', 55)){
      game.attributes.finance += 3; game.attributes.scouting += 2; game.ovr += 0.5; game.clubBudget = Math.max(0, game.clubBudget - 15000);
      game.teamSpirit = clamp(game.teamSpirit - 2, 0, 100);
      addConsequence('fan_boost', { triggerMatchday: 15, amount: 2, label: 'instalaciones' });
      msg = '🏗️ Instalaciones renovadas. +3 Finanzas, +2 Ojeo, +0.5 OVR. +2 afición en jornada 15.';
    } else {
      game.clubBudget = Math.max(0, game.clubBudget - 15000);
      msg = '🏗️ La reforma se retrasa. Solo −15K€.';
      success = false;
    }
  } else if(type==='assistant'){
    if(roll < computeSuccess('motivation', 55)){
      selectedProfile.weak.forEach(a=>{ game.attributes[a] = clamp(game.attributes[a]+8,10,99); });
      game.ovr += 0.5; game.clubBudget = Math.max(0, game.clubBudget - 10000);
      msg = '🤝 El asistente encaja perfecto. Debilidades +8, +0.5 OVR.';
    } else {
      game.clubBudget = Math.max(0, game.clubBudget - 10000);
      game.teamSpirit = clamp(game.teamSpirit - 4, 0, 100);
      msg = '🤝 El asistente no conecta con el vestuario. −4 moral, −10K€.';
      success = false;
    }
  } else {
    game.attributes.finance += 5;
    addConsequence('fan_drop', { triggerMatchday: 15, amount: 3, label: 'no invertir' });
    msg = '💰 Ahorraste todo. +5 Finanzas. −3 afición en jornada 15 si el equipo no está arriba.';
  }
  game.seasonOvrGain.decisions += success ? 0.5 : 0.25;
  game.seasonOvrGain.decisions = clamp(game.seasonOvrGain.decisions, -99, 2);
  addLog(msg);
  notify(msg, success ? 'success' : 'warn');
  renderCareer();
}
function doWinterDecision(type){
  game.seasonDecisions.winter = true;
  let msg = '';
  if(type==='reinforce'){
    game.ovr += 0.5; game.clubBudget = Math.max(0, game.clubBudget - 20000);
    game.fanHappiness = clamp(game.fanHappiness - 2, 0, 100);
    msg='💪 Reforzaste la plantilla. +0.5 OVR, −2 afición.';
  } else if(type==='sell'){
    game.ovr -= 0.5; game.clubBudget += 30000;
    game.presidentRelation = clamp(game.presidentRelation - 5, 0, 100);
    game.fanHappiness = clamp(game.fanHappiness - 4, 0, 100);
    msg='💸 Vendiste a tu mejor jugador. +30K€, −0.5 OVR, −5 presidente, −4 afición.';
  } else {
    game.attributes.motivation += 3; game.ovr += 0.25;
    msg='🧱 Mantuviste el bloque. +3 Motivación, +0.25 OVR.';
  }
  game.seasonOvrGain.decisions += type==='sell' ? -0.5 : type==='keep' ? 0.25 : 0.5;
  game.seasonOvrGain.decisions = clamp(game.seasonOvrGain.decisions, -99, 2);
  addLog(msg); notify(msg,'success'); renderCareer();
}
function doExtraDecision(type){
  game.seasonDecisions.extra = true;
  let msg = '';
  if(type==='risk'){
    if(Math.random() < 0.5 + (game.attributes.tactics-15)/200){ game.ovr += 3; msg='🎲 ¡Arriesgaste y salió bien! +3 OVR.'; notify(msg,'success'); }
    else { game.ovr -= 2; msg='🎲 Arriesgaste y salió mal... −2 OVR.'; notify(msg,'error'); }
  } else if(type==='conservative'){ game.ovr += 1; msg='🛡️ Jugaste conservador. +1 OVR.'; notify(msg,'success'); }
  else { game.attributes.motivation += 5; game.ovr += 1; msg='🔥 Charla épica. +5 Motivación, +1 OVR.'; notify(msg,'success'); }
  addLog(msg); renderCareer();
}

/* ===== OFERTA EXTERNA ===== */
function renderExternalOffer(){
  const o = game.externalOffer;
  return `
    <div class="external-offer">
      <div class="eotitle">📩 OFERTA EXTERNA</div>
      <div class="eoclub">${o.club}</div>
      <div class="eoleague">${o.league.name}</div>
      <div class="eodesc">${o.desc}</div>
      <div class="contract-info" style="margin-bottom:12px">
        <div class="contract-chip">📄 ${o.duration} temporadas</div>
        <div class="contract-chip">💰 ${fmtMoney(o.salary)}/año</div>
      </div>
      <div class="eobuttons">
        <button class="btn" style="flex:1" onclick="acceptExternalOffer()">ACEPTAR</button>
        <button class="btn ghost" style="flex:1" onclick="rejectExternalOffer()">RECHAZAR</button>
      </div>
    </div>`;
}

/* ===== FIN TEMPORADA ===== */
function renderSeasonEnd(){
  if(!game.seasonDecisions.final){
    return `
      <div class="event-card critical">
        <div class="etitle">🏁 FIN DE TEMPORADA</div>
        <div class="edesc">Temporada ${game.season} terminada. Puesto: ${getPlayerPosition()}º. Elige cómo cerrar el año. Cada decisión afecta a la próxima temporada.</div>
        <div class="decision-cards">
          <div class="decision-card" onclick="doFinalDecision('stadium')">
            <div class="dc-ico">🏟️</div>
            <div class="dc-name">Mejorar estadio</div>
            <div class="dc-desc">La afición lo notará desde el próximo partido en casa.</div>
            <div class="dc-effects"><span class="good">+5 Finanzas</span><span class="good">+5 Reputación</span><span class="bad">−20K€</span><span class="hidden-cost">+3 afición la próxima temporada</span></div>
          </div>
          <div class="decision-card" onclick="doFinalDecision('squad')">
            <div class="dc-ico">👥</div>
            <div class="dc-name">Mejorar plantilla</div>
            <div class="dc-desc">Reforzar el equipo de cara al verano.</div>
            <div class="dc-effects"><span class="good">+3 Táctica</span><span class="good">+0.5 OVR</span><span class="bad">−30K€</span></div>
          </div>
          <div class="decision-card" onclick="doFinalDecision('staff')">
            <div class="dc-ico">📚</div>
            <div class="dc-name">Formación cuerpo técnico</div>
            <div class="dc-desc">Mejorar los atributos de cara a la próxima temporada.</div>
            <div class="dc-effects"><span class="good">+2 a todos los atributos</span><span class="good">+1 OVR</span><span class="bad">−40K€</span><span class="hidden-cost">+1 afición la próxima temporada</span></div>
          </div>
        </div>
      </div>`;
  }
  return renderSeasonSummary();
}
function doFinalDecision(type){
  game.seasonDecisions.final = true;
  let msg = '';
  if(type==='stadium'){ game.attributes.finance += 5; game.ovr += 0.5; game.reputation += 5; game.clubBudget = Math.max(0, game.clubBudget - 20000); msg='🏟️ Mejoraste el estadio.'; game.seasonOvrGain.decisions += 0.5; }
  else if(type==='squad'){ game.attributes.tactics += 3; game.ovr += 0.5; game.clubBudget = Math.max(0, game.clubBudget - 30000); msg='👥 Mejoraste la plantilla.'; game.seasonOvrGain.decisions += 0.5; }
  else { Object.keys(game.attributes).forEach(a=>game.attributes[a]=clamp(game.attributes[a]+2,10,99)); game.ovr += 1; game.clubBudget = Math.max(0, game.clubBudget - 40000); msg='📚 Formación del cuerpo técnico.'; game.seasonOvrGain.decisions += 1; }
  game.seasonOvrGain.decisions = clamp(game.seasonOvrGain.decisions, -99, 2);
  addLog(msg); notify(msg,'success'); renderCareer();
}
function renderSeasonSummary(){
  const pos = getPlayerPosition();
  const total = game.leagueTable.length;
  const level = getLeagueLevel(game.league.id);
  let outcome = '', bonusOvr = 0, promoted = false, relegated = false, champion = false;
  if(game.isYouth){
    if(pos === 1){ champion = true; bonusOvr = 5; outcome = '🏆 ¡CAMPEÓN DE LA LIGA AMISTAR!'; }
    else if(pos <= 3){ bonusOvr = 3; outcome = '🥉 Podio'; }
    else if(pos <= 6){ bonusOvr = 1; outcome = '🎯 Top 6'; }
    else { bonusOvr = 0.5; outcome = '✅ Temporada completada'; }
    if(champion && game.amistarLevel < 5){
      game.amistarLevel++;
      game.league.name = AMISTAR_LEVELS[game.amistarLevel-1].name;
      game.league.id = game.amistarLevel;
      outcome += ' · ¡Subes al nivel ' + game.amistarLevel + '!';
    }
  } else {
    if(pos === 1){
      champion = true;
      if(level < 5){ bonusOvr = 5; outcome = '🏆 ¡CAMPEÓN Y ASCENSO DIRECTO!'; promoted = true; }
      else { bonusOvr = 5; outcome = '🏆 ¡CAMPEÓN DE LIGA!'; }
    } else if(pos === 2){
      if(level < 5){ bonusOvr = 4; outcome = '🥈 Subcampeón y ascenso directo'; promoted = true; }
      else { bonusOvr = 2; outcome = '🥈 Subcampeón sin ascenso'; }
    } else if(pos >= 3 && pos <= 6 && level < 5){
      bonusOvr = 1; outcome = '🎯 Clasificado para playoff';
      if(Math.random() < 0.35 + (game.attributes.tactics-15)/200){ bonusOvr = 3; promoted = true; outcome = '🎉 ¡ASCENSO MEDIANTE PLAYOFF!'; }
      else { outcome = '❌ Eliminado en playoff'; }
    } else if(pos >= total-1){ bonusOvr = -2; relegated = true; outcome = '🔻 DESCENSO'; }
    else { bonusOvr = 0.5; outcome = '✅ Permanencia conseguida'; }
  }
  evaluateObjective(pos, total);
  if(game.activeObjective && game.activeObjective.met === true){
    bonusOvr += game.activeObjective.bonus;
    outcome += ` · 🎯 Objetivo cumplido (+${game.activeObjective.bonus} OVR)`;
  } else if(game.activeObjective && game.activeObjective.met === false){
    game.presidentRelation = clamp(game.presidentRelation - 15, 0, 100);
    outcome += ' · ❌ Objetivo NO cumplido';
  }
  game.seasonOvrGain.objectives = bonusOvr;
  let netGain = game.seasonOvrGain.matches + game.seasonOvrGain.decisions + game.seasonOvrGain.objectives;
  netGain = clamp(netGain, -10, 10);
  const newOvr = clamp(game.ovr + netGain, 10, 99);
  game.stats.seasons++;
  if(champion) game.stats.titles++;
  if(promoted) game.stats.promotions++;
  if(relegated) game.stats.relegations++;
  if(champion && game.stats.cups > 0 && !game.stats._doubledThisSeason){
    game.stats.doubles++;
    game.stats._doubledThisSeason = true;
  }
  if(champion){
    game.trophies.push({ icon:'🏆', name:'Liga '+game.league.name, season:game.season, type:'gold' });
    notify('🏆 ¡Título conquistado!','trophy');
  }
  if(promoted){
    let nextLevel = level + 1;
    const nextLeague = getLeagueByLevel(nextLevel);
    game.trophies.push({ icon:'📈', name:'Ascenso a '+(nextLeague?.name||'categoría superior'), season:game.season, type:'silver' });
  }
  addLog(`🏁 Fin temporada ${game.season}: ${outcome} (${pos}º). Subida OVR: +${round1(netGain)}`);
  game.history.push({
    season:game.season, club:game.club.name, league:game.league.name,
    position:pos, outcome, ovrBefore:game.seasonStartOvr, ovrAfter:newOvr, gain:round1(netGain)
  });
  game.ovr = newOvr;
  game.age++;
  const finishedSeason = game.season;
  game.season++;
  let dividends = 0;
  Object.keys(game.clubShares || {}).forEach(clubName=>{
    const pct = game.clubShares[clubName];
    if(pct > 0){
      const value = getTeamValue(clubName);
      dividends += Math.round(value * (pct/100) * 0.02);
    }
  });
  if(dividends > 0){
    game.personalMoney += dividends;
    addLog(`💹 Dividendos de acciones: +${fmtMoney(dividends)}`);
    notify(`💹 Dividendos: +${fmtMoney(dividends)}`,'money');
  }
  if(game.bank > 0){
    const interest = Math.round(game.bank * 0.02);
    game.personalMoney += interest;
    addLog(`🏦 Interés banco: +${fmtMoney(interest)}`);
    notify(`🏦 Interés banco: +${fmtMoney(interest)}`,'money');
  }
  if(game.activeChallenge){
    let challengeMet = false;
    const type = game.activeChallenge.type;
    if(type === 'top2' && pos <= 2) challengeMet = true;
    if(type === 'champion' && pos === 1) challengeMet = true;
    if(type === 'survive' && pos < total-2) challengeMet = true;
    if(type === 'top10' && pos <= 10) challengeMet = true;
    if(challengeMet){ game.presidentRelation = clamp(game.presidentRelation + 15, 0, 100); game.teamSpirit = clamp(game.teamSpirit + 10, 0, 100); }
    else { game.presidentRelation = clamp(game.presidentRelation - 10, 0, 100); }
    game.activeChallenge = null;
  }
  if(champion && game.league && game.league.name){
    if(!game.leagueChampions) game.leagueChampions = {};
    game.leagueChampions[game.league.name] = game.club.name;
  }
  if(!game.isYouth){
    if(promoted && level < 5){
      const nextLevel = level + 1;
      const nextLeague = getLeagueByLevel(nextLevel);
      game.league = { id:nextLeague.id, name:nextLeague.name, group:nextLeague.groups[0], isAmistar:false };
      game.club.name = pick(nextLeague.clubs);
      game.club.color = CLUB_COLORS[game.club.name]||'#00ff88';
      game.club.role = 'Primer Entrenador';
      game.reputation += 10;
      game.squad = generateSquad();
      game.sponsors = generateSponsors();
    } else if(relegated && level > 1){
      const prevLevel = level - 1;
      const prevLeague = getLeagueByLevel(prevLevel);
      game.league = { id:prevLeague.id, name:prevLeague.name, group:prevLeague.groups[0], isAmistar:false };
      game.club.name = pick(prevLeague.clubs);
      game.club.color = CLUB_COLORS[game.club.name]||'#00ff88';
      game.reputation = Math.max(0, game.reputation-10);
      game.squad = generateSquad();
      game.sponsors = generateSponsors();
    } else {
      game.reputation += 2;
    }
  }
  if(!game.isYouth && level === 5 && pos <= 4){
    generateEurope();
    notify('🌍 ¡Clasificado para la Champions Glory!','trophy');
    addLog('🌍 Clasificado para la Champions Glory');
  }
  game.contractRemaining--;
  if(game.contractRemaining <= 0) game.pendingRenewal = true;
  if(game.isPresident && game.season % 4 === 0){
    game.electionPending = true;
    game.electionCampaign = 0;
    game.electionRivalVotes = null;
  }
  game.postcardPending = true;
  const quotes = EVENT_TEXTS.postcardQuotes || ['El trabajo duro siempre da resultados.'];
  game.lastPostcard = {
    season:finishedSeason, club:game.club.name, league:game.league.name,
    position:pos, outcome, ovrBefore:game.seasonStartOvr, ovrAfter:newOvr, gain:round1(netGain),
    quote: pick(quotes)
  };
  game.stats._doubledThisSeason = false;
  generateLeagueTable();
  generateCup();
  checkAchievements();
  saveGame();
  return renderPostcard();
}
function renderPostcard(){
  const p = game.lastPostcard;
  if(!p) return '';
  return `
    <div class="season-postcard">
      <div class="pc-header">
        <div class="pc-title">📸 POSTAL DE TEMPORADA</div>
        <div class="pc-season">T${p.season} · ${p.club}</div>
      </div>
      <div class="pc-club">${p.club}</div>
      <div class="pc-league">${p.league}</div>
      <div class="pc-stats">
        <div class="pc-stat"><div class="v">${p.position}º</div><div class="l">Posición</div></div>
        <div class="pc-stat"><div class="v">${p.ovrBefore}</div><div class="l">OVR inicio</div></div>
        <div class="pc-stat"><div class="v">${p.ovrAfter}</div><div class="l">OVR final</div></div>
        <div class="pc-stat"><div class="v">+${p.gain}</div><div class="l">Subida</div></div>
      </div>
      <div class="pc-quote">"${p.quote}"</div>
      <div style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn" style="flex:1" onclick="closePostcard()">CONTINUAR</button>
        <button class="btn ghost" style="flex:1" onclick="copyPostcard()">COPIAR RESUMEN</button>
      </div>
    </div>
    <div class="event-card" style="border-color:${p.gain>0?'var(--neon)':'var(--orange)'}">
      <div class="etitle">🏁 RESUMEN TEMPORADA ${p.season}</div>
      <div style="text-align:center;margin:12px 0">
        <div style="font-size:1.1rem;font-weight:800;color:var(--neon);margin-bottom:8px">${p.outcome}</div>
        <div class="muted">Posición final: ${p.position}º</div>
      </div>
    </div>`;
}
function closePostcard(){ game.postcardPending = false; renderCareer(); }
function copyPostcard(){
  const p = game.lastPostcard;
  const text = `⚽ FÚTBOL GLORY - Temporada ${p.season}\n${p.club} (${p.league})\n${p.position}º · OVR ${p.ovrBefore}→${p.ovrAfter} (+${p.gain})\n${p.outcome}\n"${p.quote}"`;
  try{ navigator.clipboard.writeText(text); notify('📋 Resumen copiado','success'); }
  catch(e){ notify('No se pudo copiar','error'); }
}

/* ===== ELECCIONES ===== */
function renderElection(){
  const myClub = game.presidentClub;
  const myShares = game.clubShares[myClub] || 0;
  const campaign = game.electionCampaign || 0;
  const bonus = (game.presidentRelation>50?10:0) + (game.fanHappiness>50?10:0) + (game.activeObjective?.met?15:0);
  const myVotes = myShares + campaign + bonus;
  if(!game.electionRivalVotes) game.electionRivalVotes = randInt(25, 55);
  const rivalVotes = game.electionRivalVotes;
  const totalVotes = Math.max(1, myVotes + rivalVotes);
  const myPct = Math.round((myVotes / totalVotes) * 100);
  const rivalPct = 100 - myPct;
  return `
    <div class="election-panel">
      <div class="etitle" style="color:var(--blue);text-align:center;font-weight:900;font-size:1.05rem;margin-bottom:6px">🗳️ ELECCIONES · ${myClub}</div>
      <p class="muted" style="text-align:center;margin-bottom:12px">1 acción = 1 voto. Tienes ${myShares}% de acciones. Invierte en campaña para convencer a los accionistas.</p>
      <div class="election-bars">
        <div class="election-bar-row">
          <div class="eb-head"><span style="color:var(--neon)">Tú (${myVotes} votos)</span><span style="color:var(--red)">Rival (${rivalVotes} votos)</span></div>
          <div class="eb-track">
            <div class="eb-you" style="width:${myPct}%"></div>
            <div class="eb-rival" style="width:${rivalPct}%"></div>
          </div>
        </div>
      </div>
      <div class="campaign-cards">
        <div class="campaign-card" onclick="investCampaign(10000)">
          <div class="cc-ico">📢</div>
          <div class="cc-name">Campaña pequeña</div>
          <div class="cc-cost">10K€</div>
          <div class="cc-votes">+5 votos</div>
        </div>
        <div class="campaign-card" onclick="investCampaign(30000)">
          <div class="cc-ico">📣</div>
          <div class="cc-name">Campaña mediana</div>
          <div class="cc-cost">30K€</div>
          <div class="cc-votes">+15 votos</div>
        </div>
        <div class="campaign-card" onclick="investCampaign(60000)">
          <div class="cc-ico">📺</div>
          <div class="cc-name">Campaña grande</div>
          <div class="cc-cost">60K€</div>
          <div class="cc-votes">+30 votos</div>
        </div>
      </div>
      <button class="btn full" onclick="resolveElection()">🗳️ IR A LAS URNAS (${myVotes} vs ${rivalVotes})</button>
    </div>`;
}
function investCampaign(cost){
  if(game.personalMoney < cost){ notify('Sin dinero','error'); return; }
  game.personalMoney -= cost;
  const votes = cost/2000;
  game.electionCampaign = (game.electionCampaign||0) + votes;
  notify(`📢 +${votes} votos de campaña`,'money');
  renderCareer();
}
function resolveElection(){
  const myClub = game.presidentClub;
  const myShares = game.clubShares[myClub] || 0;
  const campaign = game.electionCampaign || 0;
  let bonus = 0;
  if(game.presidentRelation > 50) bonus += 10;
  if(game.fanHappiness > 50) bonus += 10;
  if(game.activeObjective && game.activeObjective.met) bonus += 15;
  const totalMyVotes = myShares + campaign + bonus;
  const rivalVotes = game.electionRivalVotes || randInt(25, 55);
  if(totalMyVotes >= rivalVotes){
    notify(`🗳️ ¡Ganas las elecciones con ${totalMyVotes} votos vs ${rivalVotes}!`,'success');
    addLog(`🗳️ Elecciones: ganas ${totalMyVotes} vs ${rivalVotes}`);
  } else {
    game.presidency[myClub] = false;
    game.isPresident = false;
    game.presidentClub = null;
    notify(`🗳️ Pierdes las elecciones (${totalMyVotes} vs ${rivalVotes}). Conservas tus acciones.`,'error');
    addLog(`🗳️ Elecciones: pierdes ${totalMyVotes} vs ${rivalVotes}. Conservas acciones.`);
  }
  game.electionPending = false;
  game.electionCampaign = 0;
  game.electionRivalVotes = null;
  renderCareer();
}

/* ===== RENOVACIÓN ===== */
function renderRenewal(){
  if(game.isPresident){
    game.pendingRenewal = false;
    return `<div class="renewal-card" style="border-color:var(--purple)">
      <div class="rtitle" style="color:var(--purple)">👑 ERES EL PRESIDENTE</div>
      <div class="rdesc">Como presidente no necesitas renovar. Tú decides quién entrena.</div>
      <button class="btn purple full" onclick="continueAsPresident()">CONTINUAR</button>
    </div>`;
  }
  const pos = getPlayerPosition();
  const total = game.leagueTable.length;
  const performance = (pos === 1 ? 100 : pos <= 3 ? 80 : pos <= 6 ? 60 : pos <= total-3 ? 40 : 20);
  const score = (performance * 0.5) + (game.presidentRelation * 0.3) + (game.teamSpirit * 0.2);
  const renew = score >= 45;
  const offerBetter = score >= 70;
  if(!renew){
    game.pendingRenewal = false;
    const severance = calculateSeverance();
    return `
      <div class="renewal-card" style="border-color:var(--red)">
        <div class="rtitle" style="color:var(--red)">📄 EL CLUB NO TE RENUEVA</div>
        <div class="rdesc">
          El ${game.club.name} no renueva tu contrato.<br>
          ${severance > 0 ? `💼 Indemnización: <strong style="color:var(--yellow)">${fmtMoney(severance)}</strong>` : ''}
        </div>
        <button class="btn full" onclick="goToOffers()">BUSCAR NUEVO CLUB</button>
      </div>`;
  }
  const lifestyleBonus = game.lifestyleLevel >= 3 ? (game.lifestyleLevel === 3 ? 0.05 : 0.10) : 0;
  let salaryOffer = Math.round(game.stats.salary * (offerBetter ? 1.3 : 1.0) * (1 + lifestyleBonus));
  const maxSal = getMaxSalaryForClub(game.club.name);
  if(salaryOffer > maxSal) salaryOffer = maxSal;
  const durationOffer = offerBetter ? 3 : 2;
  return `
    <div class="renewal-card">
      <div class="rtitle">📄 EL CLUB TE OFRECE RENOVAR</div>
      <div class="rdesc">El ${game.club.name} está ${offerBetter?'encantado':'satisfecho'}.</div>
      <div class="contract-info" style="justify-content:center;margin-bottom:16px">
        <div class="contract-chip">📄 ${durationOffer} temporadas</div>
        <div class="contract-chip">💰 ${fmtMoney(salaryOffer)}/año</div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn" style="flex:1" onclick="acceptRenewal(${salaryOffer},${durationOffer})">ACEPTAR</button>
        <button class="btn ghost" style="flex:1" onclick="goToOffers()">VER OTRAS OFERTAS</button>
      </div>
    </div>`;
}
function calculateSeverance(){
  let base = 0;
  if(game.insurance === 1) base = game.stats.salary;
  else if(game.insurance === 2) base = game.stats.salary * 2;
  return base;
}
function acceptRenewal(salary, duration){
  game.stats.salary = salary;
  game.contractRemaining = duration;
  game.contractTotal = duration;
  game.pendingRenewal = false;
  addLog(`📄 Renovaste con ${game.club.name} por ${duration} temporada(s), salario ${fmtMoney(salary)}/año`);
  notify('¡Renovación aceptada!','success');
  renderCareer();
}
function goToOffers(){
  const severance = calculateSeverance();
  if(severance > 0){ game.personalMoney += severance; addLog(`💼 Indemnización: ${fmtMoney(severance)}`); notify(`💼 Indemnización: ${fmtMoney(severance)}`,'money'); }
  game.pendingRenewal = false;
  showScreen('offers');
}
function continueAsPresident(){ game.pendingRenewal = false; renderCareer(); }

/* ===== PESTAÑA CLUB ===== */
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

/* ===== PANEL PRESIDENTE ===== */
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

/* ===== PESTAÑA PLANTILLA ===== */
let squadSort = 'ovr';
function renderSquadTab(){
  const el = document.getElementById('tab-squad');
  const squad = game.squad || [];
  let sorted = [...squad];
  if(squadSort==='ovr') sorted.sort((a,b)=>b.ovr-a.ovr);
  if(squadSort==='goals') sorted.sort((a,b)=>(b.goals||0)-(a.goals||0));
  if(squadSort==='age') sorted.sort((a,b)=>a.age-b.age);
  if(squadSort==='mood') sorted.sort((a,b)=>b.mood-a.mood);
  if(squadSort==='pos') sorted.sort((a,b)=>a.pos.localeCompare(b.pos));
  const totalGoals = squad.reduce((s,p)=>s+(p.goals||0),0);
  const topScorer = [...squad].sort((a,b)=>(b.goals||0)-(a.goals||0))[0];
  let html = `
    <div class="card">
      <h2>👥 PLANTILLA (${squad.length} jugadores)</h2>
      <div class="stats-grid" style="margin-bottom:12px">
        <div class="stat-box"><div class="sval">${Math.round(getSquadStrength())}</div><div class="slbl">Fuerza media</div></div>
        <div class="stat-box"><div class="sval">${totalGoals}</div><div class="slbl">Goles equipo</div></div>
        <div class="stat-box"><div class="sval">${topScorer?topScorer.goals:0}</div><div class="slbl">Máximo goleador</div></div>
        <div class="stat-box"><div class="sval">${squad.filter(p=>p.injured>0).length}</div><div class="slbl">Lesionados</div></div>
      </div>
      <div class="squad-sort-bar">
        ${[['ovr','⭐ OVR'],['goals','⚽ Goles'],['age','🎂 Edad'],['mood','😊 Moral'],['pos','📍 Posición']].map(([id,label])=>
          `<button class="sort-btn ${squadSort===id?'active':''}" onclick="squadSort='${id}';renderSquadTab()">${label}</button>`
        ).join('')}
      </div>
      <div class="squad-list">
        ${sorted.map((p)=>{
          const idx = squad.indexOf(p);
          const status = p.injured>0 ? '🤕' : p.suspended>0 ? '🟥' : '';
          const moodIcon = p.mood>=70?'😊':p.mood>=40?'😐':'😞';
          const contractBadge = p.contractYears <= 1 ? `<span class="contract-badge expiring">${p.contractYears}a</span>` : `<span class="contract-badge">${p.contractYears}a</span>`;
          return `<div class="squad-item ${p.injured>0?'injured':''}" onclick="openPlayerModal(${idx})" style="cursor:pointer">
            <div class="spos">${p.pos}</div>
            <div class="sname">${p.name} ${status} ${contractBadge}</div>
            <div class="sage">${p.age}</div>
            <div class="sstats">⚽${p.goals||0}</div>
            <div class="mood">${moodIcon}${p.mood}</div>
            <div class="sovr">${p.ovr}</div>
          </div>`;
        }).join('')}
      </div>
    </div>
    <div class="card">
      <h2>🌱 CANTERA · JUVENILES</h2>
      ${game.youthProspects.length === 0 ? '<p class="muted">Sin juveniles destacados.</p>' : ''}
      <div class="squad-list">
        ${game.youthProspects.map((p,i)=>`<div class="squad-item">
          <div class="spos">${p.pos}</div>
          <div class="sname">${p.name} (potencial ${p.potential})</div>
          <div class="sage">${p.age}</div>
          <div class="sovr">${p.ovr}</div>
          <button class="btn tiny" onclick="promoteYouth(${i})">Promocionar</button>
          <button class="btn tiny ghost" onclick="sellYouth(${i})">Vender</button>
        </div>`).join('')}
      </div>
    </div>
    <div class="card">
      <h2>🏃 OJEO ACTIVO</h2>
      <p class="muted">Envía ojeadores a buscar juveniles. Tardan 5 jornadas.</p>
      <button class="btn tiny" onclick="sendScout()">Enviar ojeador</button>
      ${game.scoutingMissions.length>0 ? `<p class="muted" style="margin-top:8px">Misiones activas: ${game.scoutingMissions.length}</p>` : ''}
    </div>`;
  el.innerHTML = html;
}
function openPlayerModal(idx){
  const p = game.squad[idx];
  if(!p) return;
  document.querySelectorAll('.player-modal-backdrop').forEach(el=>el.remove());
  const moodIcon = p.mood>=70?'😊':p.mood>=40?'😐':'😞';
  const backdrop = document.createElement('div');
  backdrop.className = 'player-modal-backdrop';
  backdrop.innerHTML = `
    <div class="player-modal">
      <div class="pm-head">
        <div class="pm-name">${p.name}</div>
        <button class="pm-close" onclick="closePlayerDetail()">✕</button>
      </div>
      <div class="pm-stats">
        <div class="pm-stat"><span>Posición</span><strong>${p.pos}</strong></div>
        <div class="pm-stat"><span>Edad</span><strong>${p.age}</strong></div>
        <div class="pm-stat"><span>OVR</span><strong style="color:var(--neon)">${p.ovr}</strong></div>
        <div class="pm-stat"><span>Goles</span><strong>${p.goals||0}</strong></div>
        <div class="pm-stat"><span>Moral</span><strong>${moodIcon} ${p.mood}</strong></div>
        <div class="pm-stat"><span>Contrato</span><strong>${p.contractYears} años</strong></div>
      </div>
      <div class="pm-actions">
        <button class="btn tiny" onclick="trainPlayer(${idx})">🎓 Entrenar (+1 OVR, 15K€)</button>
        <button class="btn tiny" onclick="talkPlayer(${idx})">💬 Hablar (+5 moral)</button>
        <button class="btn tiny" onclick="renewPlayer(${idx})">📄 Renovar (+2 años, 20K€)</button>
        <button class="btn tiny ghost" onclick="sellPlayer(${idx})">💰 Vender (${fmtMoney(Math.round(p.value*0.8))})</button>
        <button class="btn tiny ghost" onclick="loanPlayer(${idx})">↩️ Ceder</button>
      </div>
    </div>`;
  backdrop.addEventListener('click', (e)=>{ if(e.target===backdrop) closePlayerDetail(); });
  document.body.appendChild(backdrop);
}
function closePlayerDetail(){
  document.querySelectorAll('.player-modal-backdrop').forEach(el=>el.remove());
}
function trainPlayer(idx){
  const p = game.squad[idx]; if(!p) return;
  if(game.clubBudget < 15000){ notify('Sin presupuesto','error'); return; }
  if(p.ovr >= 99){ notify('Ya está en el máximo','warn'); return; }
  game.clubBudget -= 15000;
  p.ovr = clamp(p.ovr + 1, 25, 99);
  p.value = getPlayerValue(p.ovr, p.age);
  addLog(`🎓 ${p.name} entrenado: OVR ${p.ovr}`);
  notify(`🎓 ${p.name} +1 OVR`,'success');
  renderCareer();
  setTimeout(()=>openPlayerModal(idx), 50);
}
function talkPlayer(idx){
  const p = game.squad[idx]; if(!p) return;
  p.mood = clamp(p.mood + 5, 0, 100);
  addLog(`💬 Hablaste con ${p.name}: +5 moral`);
  notify(`💬 ${p.name} +5 moral`,'success');
  renderCareer();
  setTimeout(()=>openPlayerModal(idx), 50);
}
function renewPlayer(idx){
  const p = game.squad[idx]; if(!p) return;
  if(game.clubBudget < 20000){ notify('Sin presupuesto','error'); return; }
  game.clubBudget -= 20000;
  p.contractYears += 2;
  addLog(`📄 Renovaste a ${p.name}: +2 años`);
  notify(`📄 ${p.name} renovado`,'success');
  renderCareer();
  setTimeout(()=>openPlayerModal(idx), 50);
}
function sellPlayer(idx){
  const p = game.squad[idx]; if(!p) return;
  if(game.squad.length <= 11){ notify('No puedes vender, plantilla muy corta','warn'); return; }
  const price = Math.round(p.value * 0.8);
  game.clubBudget += price;
  game.squad.splice(idx,1);
  addLog(`💰 Vendiste a ${p.name} por ${fmtMoney(price)}`);
  notify(`💰 +${fmtMoney(price)}`,'money');
  closePlayerDetail();
  renderCareer();
}
function loanPlayer(idx){
  const p = game.squad[idx]; if(!p) return;
  if(game.squad.length <= 11){ notify('No puedes ceder, plantilla muy corta','warn'); return; }
  game.squad.splice(idx,1);
  addLog(`↩️ Cediste a ${p.name} (volverá la próxima temporada)`);
  notify(`↩️ ${p.name} cedido`,'success');
  closePlayerDetail();
  renderCareer();
}
function promoteYouth(i){
  const y = game.youthProspects[i];
  if(!y) return;
  if(game.squad.length >= 23){ notify('Plantilla llena (23)','warn'); return; }
  game.squad.push({ name:y.name, pos:y.pos, age:y.age, ovr:y.ovr, goals:0, assists:0, injured:0, injuryType:null, suspended:0, mood:80, contractYears:3, value:getPlayerValue(y.ovr, y.age) });
  game.youthProspects.splice(i,1);
  addLog(`🌱 Promocionado juvenil ${y.name}`);
  notify(`🌱 ${y.name} promocionado`,'success');
  renderCareer();
}
function sellYouth(i){
  const y = game.youthProspects[i];
  if(!y) return;
  const price = Math.round(y.potential * 1000);
  game.clubBudget += price;
  game.youthProspects.splice(i,1);
  addLog(`💸 Vendido juvenil ${y.name} por ${fmtMoney(price)}`);
  notify(`💸 +${fmtMoney(price)}`,'money');
  renderCareer();
}
function sendScout(){
  const cost = 5000;
  if(game.clubBudget < cost){ notify('Sin presupuesto','error'); return; }
  game.clubBudget -= cost;
  game.scoutingMissions.push({ daysLeft:5 });
  addLog('🔍 Ojeador enviado');
  notify('🔍 Ojeador enviado (5 jornadas)','success');
  renderCareer();
}

/* ===== PESTAÑA VIDA ===== */
function renderVidaTab(){
  const el = document.getElementById('tab-vida');
  const g = game;
  const trainingDone = g.trainingThisSeason || {};
  const insuranceBasicCost = 20000;
  const insurancePremiumCost = 60000;
  let html = `
    <div class="vida-header">
      <div class="vida-money">
        <div class="vval">${fmtMoney(g.personalMoney)}</div>
        <div class="vlbl">💼 Dinero personal</div>
      </div>
    </div>
    <div class="card">
      <h2>💼 VIDA PERSONAL</h2>
      <div class="vida-cats">
        <div class="vida-cat">
          <h3>🎓 Formación personal</h3>
          <div class="cat-desc">${VIDA_CATS.training.desc}</div>
          <div class="vida-options">
            ${VIDA_CATS.training.options.map(o=>{
              const done = trainingDone[o.id];
              const canAfford = g.personalMoney >= o.cost;
              return `<div class="vida-option">
                <div style="flex:1"><div class="vname">${o.name} ${done?'✅':''}</div><div class="vdesc">${o.desc}</div><div class="veffect">${o.effect}</div></div>
                <div style="text-align:right"><div class="vprice">${fmtMoney(o.cost)}</div>
                <button class="btn tiny ${done?'ghost':''}" ${done||!canAfford?'disabled':''} onclick="buyTraining('${o.id}')">${done?'Hecho':'Comprar'}</button></div>
              </div>`;
            }).join('')}
          </div>
        </div>
        <div class="vida-cat">
          <h3>🏠 Estilo de vida <span class="lifestyle-badge">Nivel ${g.lifestyleLevel}</span></h3>
          <div class="cat-desc">${VIDA_CATS.lifestyle.desc}</div>
          <div class="vida-options">
            ${VIDA_CATS.lifestyle.options.map(o=>{
              const current = g.lifestyleLevel === o.level;
              const canAfford = o.level <= g.lifestyleLevel || g.personalMoney >= o.cost;
              return `<div class="vida-option" ${current?'style="border-color:var(--neon)"':''}>
                <div style="flex:1"><div class="vname">${o.name} ${current?'✅':''}</div><div class="vdesc">${o.desc}</div><div class="veffect">${o.effect}</div></div>
                <div style="text-align:right"><div class="vprice ${current?'cant':''}">${current?'Actual':fmtMoney(o.cost)}</div>
                ${!current?`<button class="btn tiny" ${!canAfford?'disabled':''} onclick="setLifestyle(${o.level},${o.cost})">Elegir</button>`:''}</div>
              </div>`;
            }).join('')}
          </div>
        </div>
        <div class="vida-cat">
          <h3>🏦 Banco</h3>
          <div class="cat-desc">${VIDA_CATS.savings.desc}</div>
          <div class="vida-options">
            <div class="vida-option">
              <div style="flex:1"><div class="vname">Saldo en banco</div><div class="vdesc">Genera 2% anual de interés.</div><div class="veffect">💼 ${fmtMoney(g.bank)} · Interés anual: ${fmtMoney(Math.round(g.bank*0.02))}</div></div>
              <div style="text-align:right"><div class="vprice">${fmtMoney(g.bank)}</div>
              <button class="btn tiny" ${g.personalMoney<10000?'disabled':''} onclick="depositBank(10000)">+10K€</button></div>
            </div>
            <div class="vida-option">
              <div style="flex:1"><div class="vname">Retirar del banco</div><div class="vdesc">Saca todo el dinero del banco.</div><div class="veffect">Recuperas ${fmtMoney(g.bank)}</div></div>
              <div style="text-align:right"><div class="vprice">${fmtMoney(g.bank)}</div>
              <button class="btn tiny ghost" ${g.bank<=0?'disabled':''} onclick="withdrawBank()">Retirar</button></div>
            </div>
          </div>
        </div>
        <div class="vida-cat">
          <h3>❤️ Donaciones y causas locales</h3>
          <div class="cat-desc">${VIDA_CATS.donations.desc}</div>
          <div class="vida-options">
            ${VIDA_CATS.donations.options.map(o=>{
              const canAfford = g.personalMoney >= o.cost;
              return `<div class="vida-option">
                <div style="flex:1"><div class="vname">${o.name}</div><div class="vdesc">${o.desc}</div><div class="veffect">${o.effect}</div></div>
                <div style="text-align:right"><div class="vprice">${fmtMoney(o.cost)}</div>
                <button class="btn tiny" ${!canAfford?'disabled':''} onclick="doDonation('${o.id}')">Donar</button></div>
              </div>`;
            }).join('')}
          </div>
        </div>
        <div class="vida-cat">
          <h3>📺 Medios y prensa</h3>
          <div class="cat-desc">${VIDA_CATS.media.desc}</div>
          <div class="vida-options">
            ${VIDA_CATS.media.options.map(o=>{
              const canAfford = g.personalMoney >= o.cost;
              return `<div class="vida-option">
                <div style="flex:1"><div class="vname">${o.name}</div><div class="vdesc">${o.desc}</div><div class="veffect">${o.effect}</div></div>
                <div style="text-align:right"><div class="vprice">${fmtMoney(o.cost)}</div>
                <button class="btn tiny" ${!canAfford?'disabled':''} onclick="doMedia('${o.id}')">Comprar</button></div>
              </div>`;
            }).join('')}
          </div>
        </div>
        <div class="vida-cat">
          <h3>🏡 Propiedades e inversiones</h3>
          <div class="cat-desc">${VIDA_CATS.property.desc}</div>
          ${g.properties.length > 0 ? `<div class="property-list" style="margin-bottom:10px">
              ${g.properties.map(p=>`<div class="property-item"><span class="pname">${p.name}</span><span class="pval">+${fmtMoney(p.income)}/año</span></div>`).join('')}
            </div>` : ''}
          <div class="vida-options">
            ${VIDA_CATS.property.options.map(o=>{
              const owned = g.properties.some(p=>p.id===o.id);
              const canAfford = g.personalMoney >= o.cost;
              return `<div class="vida-option">
                <div style="flex:1"><div class="vname">${o.name} ${owned?'✅':''}</div><div class="vdesc">${o.desc}</div><div class="veffect">+${fmtMoney(o.income)}/año</div></div>
                <div style="text-align:right"><div class="vprice">${fmtMoney(o.cost)}</div>
                <button class="btn tiny ${owned?'ghost':''}" ${owned||!canAfford?'disabled':''} onclick="buyProperty('${o.id}')">${owned?'Comprado':'Comprar'}</button></div>
              </div>`;
            }).join('')}
          </div>
        </div>
        <div class="vida-cat">
          <h3>🛡️ Seguro de despido</h3>
          <div class="cat-desc">${VIDA_CATS.insurance.desc}</div>
          <div class="insurance-info">Seguro actual: <strong>${g.insurance===0?'Ninguno':g.insurance===1?'Básico (1 año)':'Premium (2 años)'}</strong></div>
          <div class="vida-options" style="margin-top:10px">
            <div class="vida-option">
              <div style="flex:1"><div class="vname">Seguro básico</div><div class="vdesc">Cubre 1 año de salario.</div><div class="veffect">Indemnización: ${fmtMoney(g.stats.salary)}</div></div>
              <div style="text-align:right"><div class="vprice">${fmtMoney(insuranceBasicCost)}</div>
              <button class="btn tiny" ${g.insurance>=1 || g.personalMoney<insuranceBasicCost?'disabled':''} onclick="buyInsurance(1,${insuranceBasicCost})">${g.insurance>=1?'Activo':'Comprar'}</button></div>
            </div>
            <div class="vida-option">
              <div style="flex:1"><div class="vname">Seguro premium</div><div class="vdesc">Cubre 2 años de salario.</div><div class="veffect">Indemnización: ${fmtMoney(g.stats.salary*2)}</div></div>
              <div style="text-align:right"><div class="vprice">${fmtMoney(insurancePremiumCost)}</div>
              <button class="btn tiny" ${g.insurance>=2 || g.personalMoney<insurancePremiumCost?'disabled':''} onclick="buyInsurance(2,${insurancePremiumCost})">${g.insurance>=2?'Activo':'Comprar'}</button></div>
            </div>
          </div>
        </div>
      </div>
    </div>`;
  el.innerHTML = html;
}
function buyTraining(optId){
  const opt = VIDA_CATS.training.options.find(o=>o.id===optId);
  if(!opt) return;
  if(game.trainingThisSeason[optId]){ notify('Ya entrenaste este atributo esta temporada','warn'); return; }
  if(game.personalMoney < opt.cost){ notify('No tienes dinero suficiente','error'); return; }
  game.personalMoney -= opt.cost;
  game.attributes[opt.attr] = clamp(game.attributes[opt.attr] + opt.gain, 10, 99);
  game.trainingThisSeason[optId] = true;
  game.ovr = clamp(game.ovr + 0.2, 10, 99);
  addLog(`🎓 ${opt.name}: ${opt.effect}. Coste ${fmtMoney(opt.cost)}`);
  notify(`🎓 ${opt.name} completado`,'success');
  checkAchievements();
  renderCareer();
}
function setLifestyle(level, cost){
  if(level < game.lifestyleLevel){ notify('No puedes bajar de nivel','warn'); return; }
  if(game.personalMoney < cost){ notify('No tienes dinero suficiente','error'); return; }
  game.personalMoney -= cost;
  const old = game.lifestyleLevel;
  game.lifestyleLevel = level;
  const effects = { 1:{mot:0,rep:0}, 2:{mot:2,rep:1}, 3:{mot:5,rep:3}, 4:{mot:8,rep:6} };
  const e = effects[level];
  const oldE = effects[old] || effects[1];
  game.attributes.motivation = clamp(game.attributes.motivation + (e.mot - oldE.mot), 10, 99);
  game.reputation += (e.rep - oldE.rep);
  addLog(`🏠 Nivel de vida: ${level}`);
  notify(`🏠 Nivel de vida ${level}`,'success');
  renderCareer();
}
function depositBank(amount){
  if(game.personalMoney < amount){ notify('No tienes dinero','error'); return; }
  game.personalMoney -= amount;
  game.bank += amount;
  addLog(`🏦 Depositaste ${fmtMoney(amount)} en el banco`);
  notify(`🏦 Banco: ${fmtMoney(game.bank)}`,'money');
  renderCareer();
}
function withdrawBank(){
  if(game.bank <= 0){ notify('No tienes dinero en el banco','warn'); return; }
  game.personalMoney += game.bank;
  addLog(`🏦 Retiraste ${fmtMoney(game.bank)} del banco`);
  notify(`🏦 Retirado: ${fmtMoney(game.bank)}`,'money');
  game.bank = 0;
  renderCareer();
}
function doDonation(optId){
  const opt = VIDA_CATS.donations.options.find(o=>o.id===optId);
  if(!opt) return;
  if(game.personalMoney < opt.cost){ notify('Sin dinero','error'); return; }
  game.personalMoney -= opt.cost;
  const effects = { donate_small:{rep:3,fan:3,pres:0}, donate_medium:{rep:6,fan:6,pres:0}, donate_large:{rep:12,fan:12,pres:3} };
  const e = effects[optId];
  game.reputation += e.rep;
  game.fanHappiness = clamp(game.fanHappiness + e.fan, 0, 100);
  game.presidentRelation = clamp(game.presidentRelation + e.pres, 0, 100);
  game.stats.totalDonated += opt.cost;
  addLog(`❤️ ${opt.name}`);
  notify(`❤️ Donación realizada`,'success');
  checkAchievements();
  renderCareer();
}
function doMedia(optId){
  const opt = VIDA_CATS.media.options.find(o=>o.id===optId);
  if(!opt) return;
  if(game.personalMoney < opt.cost){ notify('Sin dinero','error'); return; }
  game.personalMoney -= opt.cost;
  const effects = { media_small:3, media_medium:7, media_large:15 };
  game.reputation += effects[optId];
  addLog(`📺 ${opt.name}: +${effects[optId]} Reputación`);
  notify(`📺 +${effects[optId]} Reputación`,'success');
  renderCareer();
}
function buyProperty(propId){
  const opt = VIDA_CATS.property.options.find(o=>o.id===propId);
  if(!opt) return;
  if(game.personalMoney < opt.cost){ notify('Sin dinero','error'); return; }
  game.personalMoney -= opt.cost;
  game.properties.push({ id:opt.id, name:opt.name, income:opt.income });
  addLog(`🏡 Compraste ${opt.name}`);
  notify(`🏡 ${opt.name} comprado`,'money');
  renderCareer();
}
function buyInsurance(level, cost){
  if(game.personalMoney < cost){ notify('Sin dinero','error'); return; }
  game.personalMoney -= cost;
  game.insurance = level;
  addLog(`🛡️ Seguro ${level===1?'básico':'premium'} contratado`);
  notify(`🛡️ Seguro ${level===1?'básico':'premium'}`,'success');
  renderCareer();
}

/* ===== PESTAÑA BOLSA ===== */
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

/* ===== PESTAÑA LIGA ===== */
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

/* ===== PESTAÑA COPA ===== */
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

/* ===== PESTAÑA EUROPA ===== */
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

/* ===== PESTAÑA VITRINA ===== */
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

/* ===== PESTAÑA HISTORIAL ===== */
function renderHistoryTab(){
  const el = document.getElementById('tab-history');
  const log = [...game.log].reverse();
  let html = `<div class="card"><h2>📜 HISTORIAL</h2>`;
  if(log.length === 0) html += '<p class="muted">Sin eventos.</p>';
  log.forEach(entry=>{
    html += `<div class="log-entry"><div class="log-icon">${entry.icon||'📌'}</div><div class="log-text">${entry.text}</div><div class="log-season">${entry.season? 'T'+entry.season : ''}</div></div>`;
  });
  html += '</div>';
  el.innerHTML = html;
}

/* ===== PESTAÑA ESTADÍSTICAS ===== */
function renderStatsTab(){
  const el = document.getElementById('tab-stats');
  const s = game.stats;
  let html = `
    <div class="card">
      <h2>📊 ESTADÍSTICAS GLOBALES</h2>
      <div class="stats-grid">
        <div class="stat-box"><div class="sval">${s.seasons}</div><div class="slbl">Temporadas</div></div>
        <div class="stat-box"><div class="sval">${s.titles}</div><div class="slbl">Títulos</div></div>
        <div class="stat-box"><div class="sval">${s.cups}</div><div class="slbl">Copas</div></div>
        <div class="stat-box"><div class="sval">${s.promotions}</div><div class="slbl">Ascensos</div></div>
        <div class="stat-box"><div class="sval">${s.relegations}</div><div class="slbl">Descensos</div></div>
        <div class="stat-box"><div class="sval">${s.matches}</div><div class="slbl">Partidos</div></div>
        <div class="stat-box"><div class="sval">${s.wins}</div><div class="slbl">Victorias</div></div>
        <div class="stat-box"><div class="sval">${s.draws}</div><div class="slbl">Empates</div></div>
        <div class="stat-box"><div class="sval">${s.losses}</div><div class="slbl">Derrotas</div></div>
        <div class="stat-box"><div class="sval">${s.goalsFor}</div><div class="slbl">Goles a favor</div></div>
        <div class="stat-box"><div class="sval">${s.goalsAgainst}</div><div class="slbl">Goles en contra</div></div>
        <div class="stat-box personal"><div class="sval">${fmtMoney(s.totalSalaryEarned)}</div><div class="slbl">Salario total</div></div>
        <div class="stat-box personal"><div class="sval">${fmtMoney(game.personalMoney)}</div><div class="slbl">Dinero personal</div></div>
      </div>
    </div>
    <div class="card">
      <h2>💼 PATRIMONIO</h2>
      <div class="stats-grid">
        <div class="stat-box personal"><div class="sval">${fmtMoney(game.bank)}</div><div class="slbl">Banco</div></div>
        <div class="stat-box personal"><div class="sval">${fmtMoney(game.properties.reduce((s,p)=>s+p.income,0))}</div><div class="slbl">Renta anual</div></div>
        <div class="stat-box"><div class="sval">${Object.keys(game.clubShares).filter(k=>game.clubShares[k]>0).length}</div><div class="slbl">Clubes con acciones</div></div>
        <div class="stat-box"><div class="sval">${game.lifestyleLevel}</div><div class="slbl">Nivel de vida</div></div>
      </div>
    </div>
    <div class="card">
      <h2>🏅 LOGROS (${game.achievements.length}/${ACHIEVEMENTS.length})</h2>
      <div class="achievements-list">
        ${ACHIEVEMENTS.map(a=>{
          const unlocked = game.achievements.includes(a.id);
          return `<div class="achievement ${unlocked?'unlocked':'locked'}">
            <div class="aico">${unlocked?a.icon:'🔒'}</div>
            <div class="ainfo">
              <div class="aname">${a.name}</div>
              <div class="adesc">${a.desc}</div>
              ${a.reward ? `<div class="areward">Recompensa: ${a.reward.money>0?fmtMoney(a.reward.money)+' + ':''}${a.reward.rep>0?'+'+a.reward.rep+' reputación':''}</div>` : ''}
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>`;
  if(game.history.length > 0){
    html += `<div class="card"><h2>📅 HISTORIAL DE TEMPORADAS</h2>`;
    game.history.forEach(h=>{
      html += `<div class="log-entry">
        <div class="log-icon">${h.gain>0?'📈':'📉'}</div>
        <div class="log-text"><strong>T${h.season}</strong> · ${h.club} (${h.league}) · ${h.position}º · ${h.outcome}</div>
        <div class="log-season">OVR ${h.ovrBefore}→${h.ovrAfter}</div>
      </div>`;
    });
    html += `</div>`;
  }
  el.innerHTML = html;
}

/* ===== LOGROS ===== */
function checkAchievements(){
  ACHIEVEMENTS.forEach(a=>{
    if(!game.achievements.includes(a.id)){
      const checks = getAchievementChecks();
      const checkFn = checks[a.id];
      if(checkFn && checkFn(game)){
        game.achievements.push(a.id);
        if(a.reward){
          if(a.reward.money>0) game.personalMoney += a.reward.money;
          if(a.reward.rep>0) game.reputation += a.reward.rep;
          if(a.reward.unique){
            if(a.reward.unique === 'ovr_plus_1'){ game.ovr = clamp(game.ovr+1, 10, 99); notify('🎁 Carta de recomendación: +1 OVR','trophy'); }
            if(a.reward.unique === 'secret_club'){ notify('🎁 Acceso a club secreto desbloqueado','trophy'); }
          }
          notify(`🏅 Logro: ${a.name} · +${fmtMoney(a.reward.money||0)} +${a.reward.rep||0} rep`,'trophy');
        } else {
          notify(`🏅 Logro: ${a.name}`,'trophy');
        }
        addLog(`🏅 Logro desbloqueado: ${a.name}`);
      }
    }
  });
}
function getAchievementChecks(){
  return {
    first_season: g => g.stats.seasons >= 1,
    first_title: g => g.stats.titles >= 1,
    first_promotion: g => g.stats.promotions >= 1,
    three_promotions: g => g.stats.promotions >= 3,
    five_titles: g => g.stats.titles >= 5,
    hundred_wins: g => g.stats.wins >= 100,
    elite_coach: g => g.ovr >= 85,
    president: g => g.isPresident,
    millionaire: g => g.personalMoney >= 1000000,
    world_class: g => g.ovr >= 99,
    first_division: g => g.league && getLeagueLevel(g.league.id) === 5,
    ten_seasons: g => g.stats.seasons >= 10,
    cup_winner: g => g.stats.cups >= 1,
    bourse_master: g => Object.keys(g.clubShares||{}).filter(k=>g.clubShares[k]>0).length >= 5,
    dual_president: g => Object.values(g.presidency||{}).filter(v=>v).length >= 2,
    cameo_season: g => g.stats.doubles >= 1,
    charity: g => g.stats.totalDonated >= 100000,
    european_champion: g => g.stats.europeanTitles >= 1,
    derby_king: g => g.stats.derbyStreak >= 3,
    youth_master: g => g.youthProspects.length >= 5
  };
}

/* ===== LOG ===== */
function addLog(text){
  const icons = {'🏆':'🏆','⚽':'⚽','📩':'📩','🏁':'🏁','💰':'💰','🎬':'🎬','📚':'📚','👥':'👥','🏟️':'🏟️','💪':'💪','💸':'💸','🧱':'🧱','🎲':'🎲','🛡️':'🛡️','🔥':'🔥','👴':'👴','🏗️':'🏗️','🤝':'🤝','📈':'📈','📉':'📉','🌱':'🌱','📋':'📋','😴':'😴','🏛️':'🏛️','📄':'📄','🎓':'🎓','🏦':'🏦','🏠':'🏠','❤️':'❤️','📺':'📺','🏡':'🏡','👑':'👑','🛒':'🛒','🤕':'🤕','🟥':'🟥','🎯':'🎯','🏅':'🏅','🗳️':'🗳️','📰':'📰','🔍':'🔍','💼':'💼','💹':'💹','👔':'👔','🌍':'🌍','📢':'📢','💬':'💬'};
  let icon = '📌';
  for(const k in icons){ if(text.startsWith(k)){ icon = k; break; } }
  game.log.push({ text, icon, season:game.season });
}

/* ===== INICIALIZACIÓN ===== */
window.addEventListener('DOMContentLoaded', async ()=>{
  await loadAllData();
  checkContinueButton();
});