/* FÚTBOL GLORY v7.2 · 23 · Pestaña Empresa */

let selectedCompanySector = null;

const COMPANY_SECTORS = [
  {id:'agencia',     name:'Agencia de representación', ico:'🤝', cost:100000,  income:12000,  desc:'Representas jugadores y entrenadores.'},
  {id:'academia',    name:'Academia de fútbol',         ico:'⚽', cost:250000,  income:30000,  desc:'Formas jóvenes promesas y vendes talento.'},
  {id:'clinica',     name:'Clínica deportiva',          ico:'🏥', cost:400000,  income:45000,  desc:'Lesiones, fisios y rehabilitación de élite.'},
  {id:'medios',      name:'Canal de medios deportivos', ico:'📺', cost:600000,  income:70000,  desc:'Contenido, podcasts y derechos de imagen.'},
  {id:'apuestas',    name:'Casa de apuestas',           ico:'🎰', cost:900000,  income:110000, desc:'Alto riesgo, altos ingresos. Legal en tu país.'},
  {id:'inmobiliaria',name:'Inmobiliaria deportiva',     ico:'🏗️', cost:1500000, income:160000, desc:'Estadios, campos y centros de entrenamiento.'}
];

function renderCompanyTab(){
  const el = document.getElementById('tab-company');
  if(!el) return;

  if(game.company){
    const sector = COMPANY_SECTORS.find(s=>s.id===game.company.sectorId);
    const level = game.company.level || 1;
    const upgradeCost = sector.cost * level; // duplicar al siguiente nivel
    const income = sector.income * level;
    el.innerHTML = `
      <div class="company-hero">
        <div class="ch-icon">${sector.ico}</div>
        <div class="ch-name">${game.company.name}</div>
        <div class="ch-sector">${sector.name} · Nivel ${level}</div>
        <div class="ch-income">+${fmtMoney(income)}</div>
        <div class="ch-income-lbl">ingresos anuales</div>
      </div>
      <div class="card">
        <h2>🏢 GESTIÓN DE TU EMPRESA</h2>
        <p class="muted">${sector.desc}</p>
        <div class="company-actions">
          <div class="company-action-card">
            <div class="ca-ico">📈</div>
            <div class="ca-name">Ampliar negocio</div>
            <div class="ca-desc">Sube al siguiente nivel y duplica ingresos.</div>
            <div class="ca-cost">${fmtMoney(upgradeCost)}</div>
            <button class="btn tiny" ${game.personalMoney<upgradeCost?'disabled':''} onclick="upgradeCompany()">AMPLIAR</button>
          </div>
          <div class="company-action-card">
            <div class="ca-ico">💸</div>
            <div class="ca-name">Vender empresa</div>
            <div class="ca-desc">Recuperas inversión + 50% de beneficio.</div>
            <div class="ca-cost">${fmtMoney(sector.cost*level*1.5)}</div>
            <button class="btn tiny ghost" onclick="sellCompany()">VENDER</button>
          </div>
          <div class="company-action-card">
            <div class="ca-ico">📊</div>
            <div class="ca-name">Balance</div>
            <div class="ca-desc">Ingresos este año +${fmtMoney(income)}</div>
            <button class="btn tiny ghost" onclick="notify('📊 Balance anual: +'+fmtMoney(income),'money')">VER</button>
          </div>
        </div>
      </div>
    `;
    return;
  }

  // No hay empresa → selector
  el.innerHTML = `
    <div class="card neon">
      <h2>🏢 FUNDAR EMPRESA</h2>
      <p class="muted" style="margin-bottom:12px">Elige un sector para fundar tu empresa. Genera ingresos pasivos cada temporada.</p>
      <div class="company-sectors">
        ${COMPANY_SECTORS.map(s=>`
          <div class="company-sector ${selectedCompanySector===s.id?'selected':''}" onclick="selectedCompanySector='${s.id}';renderCompanyTab()">
            <div class="cs-ico">${s.ico}</div>
            <div class="cs-name">${s.name}</div>
            <div class="cs-cost">${fmtMoney(s.cost)}</div>
            <div class="cs-income">+${fmtMoney(s.income)}/año</div>
          </div>
        `).join('')}
      </div>
      ${selectedCompanySector
        ? (() => {
            const s = COMPANY_SECTORS.find(x=>x.id===selectedCompanySector);
            return `<button class="btn full" ${game.personalMoney<s.cost?'disabled':''} onclick="foundCompany()">
              ${game.personalMoney<s.cost?'SIN DINERO':'FUNDAR '+s.name}
            </button>`;
          })()
        : '<p class="muted" style="text-align:center;font-size:.8rem">Selecciona un sector arriba</p>'}
    </div>
  `;
}

function foundCompany(){
  if(!selectedCompanySector) return;
  const s = COMPANY_SECTORS.find(x=>x.id===selectedCompanySector);
  if(!s || game.personalMoney < s.cost){ notify('Sin dinero','error'); return; }
  game.personalMoney -= s.cost;
  game.company = { name: 'Empresa de ' + s.name, sectorId: s.id, level: 1 };
  notify(`🏢 ${game.company.name} fundada`, 'money');
  addLog(`🏢 Empresa fundada: ${game.company.name}`);
  selectedCompanySector = null;
  renderCareer();
}

function upgradeCompany(){
  if(!game.company) return;
  const sector = COMPANY_SECTORS.find(s=>s.id===game.company.sectorId);
  const level = game.company.level || 1;
  const cost = sector.cost * level;
  if(game.personalMoney < cost){ notify('Sin dinero','error'); return; }
  game.personalMoney -= cost;
  game.company.level = level + 1;
  notify(`📈 Empresa nivel ${game.company.level}`, 'money');
  addLog(`📈 Empresa ampliada a nivel ${game.company.level}`);
  renderCareer();
}

function sellCompany(){
  if(!game.company) return;
  const sector = COMPANY_SECTORS.find(s=>s.id===game.company.sectorId);
  const level = game.company.level || 1;
  const price = Math.round(sector.cost * level * 1.5);
  game.personalMoney += price;
  notify(`💸 Empresa vendida por ${fmtMoney(price)}`, 'money');
  addLog(`💸 Empresa vendida por ${fmtMoney(price)}`);
  game.company = null;
  renderCareer();
}