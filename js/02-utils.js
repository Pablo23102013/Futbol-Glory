/* FÚTBOL GLORY v7.1 · 02 · Utilidades, datos, sonido, guardado */
function rand(min,max){return Math.random()*(max-min)+min}
function randInt(min,max){return Math.floor(rand(min,max+1))}
function pick(arr){return arr[randInt(0,arr.length-1)]}
function clamp(v,min,max){return Math.max(min,Math.min(max,v))}
function round1(v){return Math.round(v*10)/10}
function fmtMoney(v){
  const a=Math.abs(v);
  if(a>=1e12) return (v/1e12).toFixed(1)+'T€';
  if(a>=1e9) return (v/1e9).toFixed(1)+'B€';
  if(a>=1e6) return (v/1e6).toFixed(1)+'M€';
  if(a>=1e3) return (v/1e3).toFixed(0)+'K€';
  return Math.round(v)+'€';
}
function randomName(){return pick(FIRST_NAMES)+' '+pick(LAST_NAMES)}
function regionalName(r){const reg=REGIONAL_NAMES[r];return reg?pick(reg.firstNames)+' '+pick(reg.lastNames):randomName()}
function notify(msg,type='success'){
  const n=document.createElement('div');n.className='notif '+type;n.textContent=msg;
  document.getElementById('notifications').appendChild(n);
  if(soundEnabled)playSound(type==='error'?'lose':type==='trophy'?'trophy':'notify');
  setTimeout(()=>{n.style.opacity='0';n.style.transform='translateX(40px)';n.style.transition='all .3s'},2800);
  setTimeout(()=>n.remove(),3200);
}
function toggleSound(){
  soundEnabled=!soundEnabled;const btn=document.getElementById('btnSound');
  if(btn){btn.textContent=soundEnabled?'🔊':'🔇';btn.classList.toggle('active',soundEnabled)}
  if(soundEnabled&&!audioCtx){try{audioCtx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}
  if(soundEnabled)playSound('notify');
  if(game)game.soundEnabled=soundEnabled;
}
function playSound(type){
  if(!soundEnabled||!audioCtx)return;const c=audioCtx,o=c.createOscillator(),g=c.createGain();
  o.connect(g);g.connect(c.destination);const now=c.currentTime;
  const cfg={notify:{f:660,d:.1,w:'sine',v:.05},goal:{f:880,d:.3,w:'square',v:.08},win:{f:520,d:.5,w:'sine',v:.1,u:1},lose:{f:220,d:.5,w:'sawtooth',v:.08,dn:1},trophy:{f:880,d:.8,w:'triangle',v:.12,u:1}}[type]||{f:660,d:.1,w:'sine',v:.05};
  o.frequency.setValueAtTime(cfg.f,now);
  if(cfg.u)o.frequency.linearRampToValueAtTime(cfg.f*2,now+cfg.d);
  if(cfg.dn)o.frequency.linearRampToValueAtTime(cfg.f*.5,now+cfg.d);
  o.type=cfg.w;g.gain.setValueAtTime(cfg.v,now);g.gain.exponentialRampToValueAtTime(.001,now+cfg.d);
  o.start(now);o.stop(now+cfg.d);
}
async function loadAllData(){
  try{
    const [clubs,amistar,europe,players,achievements,vida,events,tactics,staff]=await Promise.all([
      fetch('data/clubs.json').then(r=>r.json()),fetch('data/amistar.json').then(r=>r.json()),
      fetch('data/europe.json').then(r=>r.json()),fetch('data/players.json').then(r=>r.json()),
      fetch('data/achievements.json').then(r=>r.json()),fetch('data/vida.json').then(r=>r.json()),
      fetch('data/events.json').then(r=>r.json()),fetch('data/tactics.json').then(r=>r.json()),
      fetch('data/staff.json').then(r=>r.json())
    ]);
    LEAGUES=clubs.leagues;CLUB_COLORS=clubs.colors||{};AMISTAR_LEVELS=amistar;EUROPE_TEAMS=europe;
    FIRST_NAMES=players.firstNames;LAST_NAMES=players.lastNames;POSITIONS=players.positions;REGIONAL_NAMES=players.regionalNames;
    ACHIEVEMENTS=achievements;VIDA_CATS=vida;EVENT_TEXTS=events;FORMATIONS=tactics.formations;STYLES=tactics.styles;
    STAFF_OPTIONS=staff.staff;SPONSOR_BRANDS=staff.sponsors;
    NICKNAMES=players.nicknames||['El Mago','El Profesor','El Lobo','El Arquitecto','El Motivador','El Ojeador','El Rey','El Sensei','El Toro','El Fenómeno'];
    ATTR_NAMES={tactics:'Táctica',motivation:'Motivación',scouting:'Ojeo/Cantera',negotiation:'Negociación',finance:'Gestión Financiera'};
    PROFILES=[
      {id:'strategist',icon:'🧠',name:'EL ESTRATEGA',lore:'Pasas más tiempo estudiando vídeos que hablando.',strong:['tactics','scouting'],weak:['motivation','negotiation']},
      {id:'leader',icon:'🗣️',name:'EL LÍDER',lore:'Carisma natural, pero la pizarra te cuesta.',strong:['motivation','negotiation'],weak:['tactics','finance']},
      {id:'analyst',icon:'📊',name:'EL ANALISTA',lore:'Encuentras joyas ocultas por cero euros.',strong:['scouting','finance'],weak:['motivation','tactics']},
      {id:'connected',icon:'🏢',name:'EL ENCHUFADO',lore:'Conoces a todo el mundo en el fútbol base.',strong:['finance','motivation'],weak:['tactics','scouting']}
    ];
    initNicknames();
  }catch(e){
    console.error('Error cargando datos:',e);
    alert('Error cargando los datos. Comprueba la carpeta data/ y que usas un servidor (o GitHub Pages).');
  }
}
function initNicknames(){
  const sel=document.getElementById('inpNick');if(!sel)return;sel.innerHTML='';
  NICKNAMES.forEach(n=>{const o=document.createElement('option');o.value=n;o.textContent=n;sel.appendChild(o)});
}
function saveGame(){if(!game)return;try{localStorage.setItem(SAVE_KEY,JSON.stringify(game))}catch(e){}}
function loadGame(){try{const s=localStorage.getItem(SAVE_KEY);return s?JSON.parse(s):null}catch(e){return null}}
function deleteSave(){try{localStorage.removeItem(SAVE_KEY)}catch(e){}}
function deleteCareer(){
  if(!confirm('¿Borrar partida?'))return;deleteSave();game=null;
  document.getElementById('mainHeader').style.display='none';checkContinueButton();notify('Partida borrada','warn');
}
function continueCareer(){
  const l=loadGame();if(!l){notify('No hay partida','error');return}
  game=l;if(!game.consequences)game.consequences=[];if(!game.company)game.company=null;
  document.getElementById('mainHeader').style.display='flex';
  soundEnabled=game.soundEnabled||false;
  const b=document.getElementById('btnSound');if(b){b.textContent=soundEnabled?'🔊':'🔇';b.classList.toggle('active',soundEnabled)}
  showScreen('career');notify('Partida cargada','success');
}
function checkContinueButton(){
  const l=loadGame(),btn=document.getElementById('btnContinue'),del=document.getElementById('btnDelete');
  if(l&&l.club){btn.style.display='inline-block';del.style.display='inline-block'}
  else{btn.style.display='none';del.style.display='none'}
}
function showScreen(id){
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  document.getElementById('screen-'+id).classList.add('active');window.scrollTo(0,0);
  if(id==='create')initCreateScreen();
  if(id==='offers')renderOffers();
  if(id==='career'){document.getElementById('mainHeader').style.display='flex';renderCareer()}
  if(id==='home')checkContinueButton();
}
function selectDifficulty(d){selectedDifficulty=d;document.querySelectorAll('.diff-option').forEach(e=>e.classList.remove('selected'));document.querySelector(`.diff-option[data-diff="${d}"]`)?.classList.add('selected')}
function getDifficultyMods(){
  const d=game?game.difficulty:selectedDifficulty;
  return{salaryMult:d==='easy'?1.2:d==='hard'?.85:1,budgetMult:d==='easy'?1.5:d==='hard'?.7:1,injuryMult:d==='easy'?.6:d==='hard'?1.4:1,objectiveMult:d==='easy'?.7:d==='hard'?1.3:1,ovrMult:d==='easy'?1.15:d==='hard'?.85:1,marketMult:d==='easy'?.8:d==='hard'?1.3:1};
}