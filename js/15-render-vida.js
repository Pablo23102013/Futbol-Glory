/* =========================================================
   FÚTBOL GLORY v7 - 15 · Pestaña Vida
   ========================================================= */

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