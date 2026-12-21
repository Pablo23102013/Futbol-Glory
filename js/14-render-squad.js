/* =========================================================
   FÚTBOL GLORY v7 - 14 · Pestaña Plantilla + modal de jugador
   ========================================================= */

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