/* FÚTBOL GLORY v7.1 · 16 · Bolsa libre con slider, botón "Mis acciones" y empresa */
let bourseLeagueFilter='all';
let bourseBuyPct=1;
let bourseBuyClub=null;
let showMyShares=false;
let selectedCompanySector=null;

const COMPANY_SECTORS=[
  {id:'agencia',name:'Agencia de representación',ico:'🤝',cost:100000,income:12000,desc:'Representas jugadores y entrenadores.'},
  {id:'academia',name:'Academia de fútbol',ico:'⚽',cost:250000,income:30000,desc:'Formas jóvenes promesas.'},
  {id:'clinica',name:'Clínica deportiva',ico:'🏥',cost:400000,income:45000,desc:'Lesiones y rehabilitación.'},
  {id:'medios',name:'Canal de medios',ico:'📺',cost:600000,income:70000,desc:'Contenido deportivo y derechos.'},
  {id:'apuestas',name:'Casa de apuestas',ico:'🎰',cost:900000,income:110000,desc:'Alto riesgo, altos ingresos.'},
  {id:'inmobiliaria',name:'Inmobiliaria deportiva',ico:'🏗️',cost:1500000,income:160000,desc:'Estadios y campos.'}
];

function renderBourseTab(){
  const el=document.getElementById('tab-bourse');
  const clubs=[];
  LEAGUES.forEach(l=>{
    if(bourseLeagueFilter!=='all'&&l.id!==parseInt(bourseLeagueFilter))return;
    const cl=(l.teams_by_group&&l.groups[0]&&l.teams_by_group[l.groups[0]])?[...new Set(Object.values(l.teams_by_group).flat())]:l.clubs;
    cl.forEach(c=>{if(c!==game.club.name)clubs.push({name:c,league:l,value:getTeamValue(c),price:getSharePrice(c)})});
  });
  clubs.sort((a,b)=>b.value-a.value);

  const sel=`<div class="league-selector"><label>Liga:</label><select onchange="bourseLeagueFilter=this.value;renderBourseTab()"><option value="all" ${bourseLeagueFilter==='all'?'selected':''}>Todas</option>${LEAGUES.map(l=>`<option value="${l.id}" ${bourseLeagueFilter==l.id.toString()?'selected':''}>${l.name}</option>`).join('')}</select></div>`;

  const chosen=bourseBuyClub?clubs.find(c=>c.name===bourseBuyClub):null;
  const maxPct=chosen?100-(game.clubShares[chosen.name]||0):100;
  if(bourseBuyPct>maxPct)bourseBuyPct=Math.max(1,maxPct);
  const totalCost=chosen?Math.round(chosen.price*bourseBuyPct):0;

  const myList=Object.keys(game.clubShares).filter(k=>game.clubShares[k]>0);
  let myHtml='';
  if(showMyShares){
    myHtml=myList.length?`<div class="my-shares-panel">${myList.map(cn=>{const pct=game.clubShares[cn],ip=game.presidency[cn],pr=getSharePrice(cn);return `<div class="share-row"><div><div class="share-club">${cn} ${ip?'👑':''}</div><div class="muted" style="font-size:.7rem">1%: ${fmtMoney(pr)}</div></div><div class="share-actions"><span class="share-pct">${pct}%</span>${!ip?`<button class="btn tiny ghost" onclick="sellShare('${cn.replace(/'/g,"\\'")}')">Vender 1%</button>`:''}${pct>=51&&!ip?`<button class="btn tiny purple" onclick="claimPresidency('${cn.replace(/'/g,"\\'")}')">Presidente</button>`:''}</div></div>`}).join('')}</div>`:'<div class="my-shares-panel"><p class="muted">No tienes acciones.</p></div>';
  }

  let companyHtml;
  if(game.company){
    const s=COMPANY_SECTORS.find(x=>x.id===game.company.sectorId);
    companyHtml=`<div class="company-panel"><div class="co-title">🏢 TU EMPRESA</div><div class="company-owned"><div class="co-name">${s.ico} ${game.company.name}</div><div class="co-meta">Sector: ${s.name}</div><div class="co-income">+${fmtMoney(s.income)}/año</div></div><p class="muted" style="font-size:.75rem">Genera ingresos pasivos cada temporada.</p></div>`;
  }else{
    companyHtml=`<div class="company-panel"><div class="co-title">🏢 FUNDAR EMPRESA</div><div class="co-desc">Elige sector para generar ingresos pasivos:</div><div class="company-sectors">${COMPANY_SECTORS.map(s=>`<div class="company-sector ${selectedCompanySector===s.id?'selected':''}" onclick="selectedCompanySector='${s.id}';renderBourseTab()"><div class="cs-ico">${s.ico}</div><div class="cs-name">${s.name}</div><div class="cs-cost">${fmtMoney(s.cost)}</div><div class="cs-income">+${fmtMoney(s.income)}/año</div></div>`).join('')}</div>${selectedCompanySector?'<button class="btn full" onclick="foundCompany()">FUNDAR EMPRESA</button>':'<p class="muted" style="font-size:.75rem">Selecciona un sector.</p>'}</div>`;
  }

  let html=`<div class="card neon"><h2>📈 BOLSA DE CLUBES</h2><p class="muted" style="margin-bottom:12px">Compra % de cualquier club (sin restricción). Con 51% eres presidente. Si te destituyen, conservas acciones.</p>${sel}
    <div class="vida-header" style="margin-bottom:12px"><div class="vida-money" style="border-color:var(--yellow);padding:12px"><div class="vval" style="font-size:1.4rem">${fmtMoney(game.personalMoney)}</div><div class="vlbl">💼 Disponible</div></div><div class="vida-money" style="border-color:var(--purple);padding:12px"><div class="vval" style="font-size:1.4rem;color:var(--purple)">${myList.length}</div><div class="vlbl">🏦 Clubes con acciones</div></div></div>
    ${chosen?`<div class="bourse-slider-wrap"><label>Comprar de ${chosen.name}</label><input type="range" min="1" max="${maxPct}" value="${bourseBuyPct}" oninput="bourseBuyPct=parseInt(this.value);renderBourseTab()"><div class="bourse-slider-info"><span class="pct">${bourseBuyPct}%</span><span class="cost">${fmtMoney(totalCost)}</span></div><div class="bourse-slider-actions"><button class="btn tiny" ${game.personalMoney<totalCost?'disabled':''} onclick="buyShares('${chosen.name.replace(/'/g,"\\'")}',${bourseBuyPct})">COMPRAR ${bourseBuyPct}%</button><button class="btn tiny ghost" onclick="bourseBuyClub=null;renderBourseTab()">Cancelar</button></div></div>`:''}
    <div class="bourse-grid" style="margin-top:12px">${clubs.slice(0,50).map(c=>{const owned=game.clubShares[c.name]||0,ip=game.presidency[c.name],cls=ip?'majority':owned>0?'owned':'';return `<div class="bourse-item ${cls}"><div class="binfo"><div class="bname">${c.name} ${ip?'👑':''}</div><div class="bleague">${c.league.name}</div><div class="bvalue">Valor: ${fmtMoney(c.value)} · ${owned}%</div></div><div class="bactions"><button class="btn tiny" onclick="bourseBuyClub='${c.name.replace(/'/g,"\\'")}';bourseBuyPct=1;renderBourseTab()">Elegir</button></div></div>`}).join('')}</div>
    <button class="bourse-big-btn" onclick="showMyShares=!showMyShares;renderBourseTab()">${showMyShares?'▼':'▶'} MIS ACCIONES (${myList.length})</button>${myHtml}</div>${companyHtml}`;
  el.innerHTML=html;
}
function buyShares(clubName,pct){
  const per=getSharePrice(clubName),tot=Math.round(per*pct),owned=game.clubShares[clubName]||0;
  if(owned+pct>100){notify('No puedes superar 100%','warn');return}
  if(game.personalMoney<tot){notify('Sin dinero','error');return}
  game.personalMoney-=tot;game.clubShares[clubName]=owned+pct;
  addLog(`📈 Compraste ${pct}% de ${clubName} por ${fmtMoney(tot)}`);
  notify(`📈 +${pct}% de ${clubName} (${game.clubShares[clubName]}%)`,'money');
  if(game.clubShares[clubName]>=51&&!game.presidency[clubName])notify(`👑 ¡Tienes ${game.clubShares[clubName]}%! Puedes proclamarte presidente.`,'trophy');
  checkAchievements();bourseBuyClub=null;bourseBuyPct=1;renderCareer();
}
function buyShare(c){buyShares(c,1)}
function sellShare(c){
  const owned=game.clubShares[c]||0;if(owned<=0||game.presidency[c])return;
  const pr=Math.round(getSharePrice(c)*.95);game.personalMoney+=pr;game.clubShares[c]=owned-1;
  if(game.clubShares[c]===0)delete game.clubShares[c];
  notify(`📉 +${fmtMoney(pr)}`,'money');renderCareer();
}
function claimPresidency(c){
  if((game.clubShares[c]||0)<51){notify('Necesitas 51%','error');return}
  if(game.club&&game.club.name===c){notify('No puedes ser presidente del club que entrenas','error');return}
  game.presidency[c]=true;game.isPresident=true;game.presidentClub=c;game.reputation+=20;
  notify(`👑 Presidente de ${c}`,'trophy');checkAchievements();renderCareer();
}
function foundCompany(){
  if(!selectedCompanySector)return;
  const s=COMPANY_SECTORS.find(x=>x.id===selectedCompanySector);
  if(!s||game.personalMoney<s.cost){notify('Sin dinero','error');return}
  game.personalMoney-=s.cost;game.company={name:'Empresa de '+s.name,sectorId:s.id};
  notify(`🏢 ${game.company.name} fundada`,'money');selectedCompanySector=null;renderCareer();
}