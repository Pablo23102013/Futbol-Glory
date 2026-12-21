/* FÚTBOL GLORY v7.1 · 14 · Plantilla + modal jugador */
let squadSort='ovr';
function renderSquadTab(){
  const el=document.getElementById('tab-squad'),squad=game.squad||[];
  let sorted=[...squad];
  if(squadSort==='ovr')sorted.sort((a,b)=>b.ovr-a.ovr);
  if(squadSort==='goals')sorted.sort((a,b)=>(b.goals||0)-(a.goals||0));
  if(squadSort==='age')sorted.sort((a,b)=>a.age-b.age);
  if(squadSort==='mood')sorted.sort((a,b)=>b.mood-a.mood);
  if(squadSort==='pos')sorted.sort((a,b)=>a.pos.localeCompare(b.pos));
  const totalGoals=squad.reduce((s,p)=>s+(p.goals||0),0);
  const topScorer=[...squad].sort((a,b)=>(b.goals||0)-(a.goals||0))[0];
  let html=`
    <div class="card"><h2>👥 PLANTILLA (${squad.length})</h2>
    <div class="stats-grid" style="margin-bottom:12px"><div class="stat-box"><div class="sval">${Math.round(getSquadStrength())}</div><div class="slbl">Fuerza</div></div><div class="stat-box"><div class="sval">${totalGoals}</div><div class="slbl">Goles</div></div><div class="stat-box"><div class="sval">${topScorer?topScorer.goals:0}</div><div class="slbl">Máx. goleador</div></div><div class="stat-box"><div class="sval">${squad.filter(p=>p.injured>0).length}</div><div class="slbl">Lesionados</div></div></div>
    <div class="squad-sort-bar">${[['ovr','⭐ OVR'],['goals','⚽ Goles'],['age','🎂 Edad'],['mood','😊 Moral'],['pos','📍 Pos.']].map(([id,l])=>`<button class="sort-btn ${squadSort===id?'active':''}" onclick="squadSort='${id}';renderSquadTab()">${l}</button>`).join('')}</div>
    <div class="squad-list">${sorted.map(p=>{const idx=squad.indexOf(p),st=p.injured>0?'🤕':p.suspended>0?'🟥':'',mi=p.mood>=70?'😊':p.mood>=40?'😐':'😞',cb=p.contractYears<=1?`<span class="contract-badge expiring">${p.contractYears}a</span>`:`<span class="contract-badge">${p.contractYears}a</span>`;return `<div class="squad-item ${p.injured>0?'injured':''}" onclick="openPlayerModal(${idx})" style="cursor:pointer"><div class="spos">${p.pos}</div><div class="sname">${p.name} ${st} ${cb}</div><div class="sage">${p.age}</div><div class="sstats">⚽${p.goals||0}</div><div class="mood">${mi}${p.mood}</div><div class="sovr">${p.ovr}</div></div>`}).join('')}</div></div>
    <div class="card"><h2>🌱 CANTERA</h2>${game.youthProspects.length?game.youthProspects.map((p,i)=>`<div class="squad-item"><div class="spos">${p.pos}</div><div class="sname">${p.name} (pot. ${p.potential})</div><div class="sage">${p.age}</div><div class="sovr">${p.ovr}</div><button class="btn tiny" onclick="promoteYouth(${i})">Promocionar</button><button class="btn tiny ghost" onclick="sellYouth(${i})">Vender</button></div>`).join(''):'<p class="muted">Sin juveniles destacados.</p>'}</div>
    <div class="card"><h2>🏃 OJEO</h2><p class="muted">Envía ojeadores (5 jornadas).</p><button class="btn tiny" onclick="sendScout()">Enviar ojeador</button></div>`;
  el.innerHTML=html;
}
function openPlayerModal(idx){
  const p=game.squad[idx];if(!p)return;
  document.querySelectorAll('.player-modal-backdrop').forEach(e=>e.remove());
  const mi=p.mood>=70?'😊':p.mood>=40?'😐':'😞';
  const bd=document.createElement('div');bd.className='player-modal-backdrop';
  bd.innerHTML=`<div class="player-modal"><div class="pm-head"><div class="pm-name">${p.name}</div><button class="pm-close" onclick="closePlayerDetail()">✕</button></div><div class="pm-stats"><div class="pm-stat"><span>Posición</span><strong>${p.pos}</strong></div><div class="pm-stat"><span>Edad</span><strong>${p.age}</strong></div><div class="pm-stat"><span>OVR</span><strong style="color:var(--neon)">${p.ovr}</strong></div><div class="pm-stat"><span>Goles</span><strong>${p.goals||0}</strong></div><div class="pm-stat"><span>Moral</span><strong>${mi} ${p.mood}</strong></div><div class="pm-stat"><span>Contrato</span><strong>${p.contractYears} años</strong></div></div><div class="pm-actions"><button class="btn tiny" onclick="trainPlayer(${idx})">🎓 Entrenar (+1 OVR, 15K€)</button><button class="btn tiny" onclick="talkPlayer(${idx})">💬 Hablar (+5 moral)</button><button class="btn tiny" onclick="renewPlayer(${idx})">📄 Renovar (+2 años, 20K€)</button><button class="btn tiny ghost" onclick="sellPlayer(${idx})">💰 Vender (${fmtMoney(Math.round(p.value*0.8))})</button><button class="btn tiny ghost" onclick="loanPlayer(${idx})">↩️ Ceder</button></div></div>`;
  bd.addEventListener('click',e=>{if(e.target===bd)closePlayerDetail()});
  document.body.appendChild(bd);
}
function closePlayerDetail(){document.querySelectorAll('.player-modal-backdrop').forEach(e=>e.remove())}
function trainPlayer(idx){const p=game.squad[idx];if(!p||game.clubBudget<15000||p.ovr>=99)return;game.clubBudget-=15000;p.ovr=clamp(p.ovr+1,25,99);p.value=getPlayerValue(p.ovr,p.age);notify(`🎓 ${p.name} +1 OVR`,'success');renderCareer();setTimeout(()=>openPlayerModal(idx),50)}
function talkPlayer(idx){const p=game.squad[idx];if(!p)return;p.mood=clamp(p.mood+5,0,100);notify(`💬 ${p.name} +5 moral`,'success');renderCareer();setTimeout(()=>openPlayerModal(idx),50)}
function renewPlayer(idx){const p=game.squad[idx];if(!p||game.clubBudget<20000)return;game.clubBudget-=20000;p.contractYears+=2;notify(`📄 ${p.name} renovado`,'success');renderCareer();setTimeout(()=>openPlayerModal(idx),50)}
function sellPlayer(idx){const p=game.squad[idx];if(!p||game.squad.length<=11)return;const pr=Math.round(p.value*.8);game.clubBudget+=pr;game.squad.splice(idx,1);notify(`💰 +${fmtMoney(pr)}`,'money');closePlayerDetail();renderCareer()}
function loanPlayer(idx){const p=game.squad[idx];if(!p||game.squad.length<=11)return;game.squad.splice(idx,1);notify(`↩️ ${p.name} cedido`,'success');closePlayerDetail();renderCareer()}
function promoteYouth(i){const y=game.youthProspects[i];if(!y||game.squad.length>=23)return;game.squad.push({name:y.name,pos:y.pos,age:y.age,ovr:y.ovr,goals:0,assists:0,injured:0,injuryType:null,suspended:0,mood:80,contractYears:3,value:getPlayerValue(y.ovr,y.age)});game.youthProspects.splice(i,1);notify(`🌱 ${y.name} promocionado`,'success');renderCareer()}
function sellYouth(i){const y=game.youthProspects[i];if(!y)return;const pr=Math.round(y.potential*1000);game.clubBudget+=pr;game.youthProspects.splice(i,1);notify(`💸 +${fmtMoney(pr)}`,'money');renderCareer()}
function sendScout(){if(game.clubBudget<5000)return;game.clubBudget-=5000;game.scoutingMissions.push({daysLeft:5});notify('🔍 Ojeador enviado','success');renderCareer()}