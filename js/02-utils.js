/* =========================================================
   FÚTBOL GLORY v7 - 02 · Utilidades, notificaciones, sonido,
   carga de datos y guardado
   ========================================================= */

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
  if(btn){ btn.textContent = soundEnabled ? '🔊' : '🔇'; btn.classList.toggle('active', soundEnabled); }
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
    alert('Error cargando los datos del juego. Asegúrate de que la carpeta data/ existe y estás usando un servidor local (o GitHub Pages).');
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
  if(btn){ btn.textContent = soundEnabled ? '🔊' : '🔇'; btn.classList.toggle('active', soundEnabled); }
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