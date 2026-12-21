/* FÚTBOL GLORY v7.1 · 06 · Ofertas */
function getMaxSalaryForClub(c){return Math.round(getTeamValue(c)*0.20)}
function generateOffers(){
  const ovr=game.ovr,m=getDifficultyMods(),sm=m.salaryMult,bm=m.budgetMult;
  const low=getLowestLeague(),d2=LEAGUES.find(l=>l.id===2),d1=LEAGUES.find(l=>l.id===1),rf1=LEAGUES.find(l=>l.id===3),rf2=LEAGUES.find(l=>l.id===4);
  const offers=[
    {id:'A',club:pick(low.clubs),league:low,group:pick(low.groups),role:'Primer Entrenador',budget:0,salary:Math.round(12000*sm),duration:1,desc:'Jefe absoluto. Presupuesto cero y presión máxima.',pros:['Control total','Ascenso rápido'],cons:['Presupuesto 0','Presión máxima'],difficulty:'Alta'},
    {id:'B',club:pick(rf2.clubs),league:rf2,group:'Liga Amistar',role:'Entrenador Infantil A',budget:Math.round(50000*bm),salary:Math.round(18000*sm),duration:4,desc:'Instalaciones top y 4 años.',pros:['Instalaciones top','4 años'],cons:['Poco protagonismo','Liga Amistar'],difficulty:'Baja',isYouth:true,amistarLevel:1},
    {id:'C',club:pick(rf2.clubs),league:rf2,group:pick(rf2.groups),role:'Segundo Entrenador',budget:Math.round(20000*bm),salary:Math.round(15000*sm),duration:2,desc:'Aprendes rápido junto a un veterano.',pros:['Aprendizaje rápido'],cons:['Sin control total'],difficulty:'Media'}
  ];
  if(ovr>=25)offers.push({id:'D',club:pick(rf2.clubs),league:rf2,group:pick(rf2.groups),role:'Primer Entrenador',budget:Math.round(30000*bm),salary:Math.round(22000*sm),duration:2,desc:'Primer entrenador en 2ª RFEF.',pros:['Control total','Liga nacional'],cons:['Presupuesto ajustado'],difficulty:'Media'});
  if(ovr>=40)offers.push({id:'E',club:pick(rf1.clubs),league:rf1,group:pick(rf1.groups),role:'Primer Entrenador',budget:Math.round(80000*bm),salary:Math.round(35000*sm),duration:2,desc:'1ª RFEF.',pros:['Categoría nacional'],cons:['Exigencia alta'],difficulty:'Alta'});
  if(ovr>=55)offers.push({id:'F',club:pick(d2.clubs),league:d2,group:'Liga',role:'Primer Entrenador',budget:Math.round(150000*bm),salary:Math.round(55000*sm),duration:3,desc:'2ª División.',pros:['Fútbol profesional'],cons:['Presión alta'],difficulty:'Alta'});
  if(ovr>=70)offers.push({id:'G',club:pick(d2.clubs),league:d2,group:'Liga',role:'Primer Entrenador',budget:Math.round(500000*bm),salary:Math.round(120000*sm),duration:3,desc:'2ª División histórica.',pros:['Segunda División'],cons:['Presión máxima'],difficulty:'Muy alta'});
  if(ovr>=85)offers.push({id:'H',club:pick(d1.clubs),league:d1,group:'Liga',role:'Primer Entrenador',budget:Math.round(2000000*bm),salary:Math.round(300000*sm),duration:3,desc:'1ª División.',pros:['Primera División'],cons:['Presión extrema'],difficulty:'Extrema'});
  return offers.filter(o=>!game.presidency[o.club]).map(o=>{const ms=getMaxSalaryForClub(o.club);if(o.salary>ms)o.salary=ms;return o});
}
function renderOffers(){
  const list=document.getElementById('offersList');list.innerHTML='';
  const offers=generateOffers();
  if(!offers.length){list.innerHTML='<p class="muted">No hay ofertas disponibles.</p>';return}
  offers.forEach((o,i)=>{
    const d=document.createElement('div');d.className='offer';d.style.animationDelay=(i*.1)+'s';
    const col=CLUB_COLORS[o.club]||'#00ff88';
    d.innerHTML=`<div class="ohead"><div><div class="oclub" style="color:${col}">${o.club}</div><div class="oleague">${o.league.name} · ${o.group}</div><div class="orole">${o.role}</div></div><div class="obadge">${o.difficulty}</div></div><div class="odesc">${o.desc}</div><div class="opros">${o.pros.map(p=>`<span>+ ${p}</span>`).join('')}${o.cons.map(c=>`<span style="color:var(--red)">− ${c}</span>`).join('')}</div><div class="contract-info"><div class="contract-chip">📄 ${o.duration}t</div><div class="contract-chip">💰 ${fmtMoney(o.salary)}/año</div><div class="contract-chip">🏦 ${fmtMoney(o.budget)}</div></div>`;
    d.onclick=()=>{document.querySelectorAll('.offer').forEach(e=>e.classList.remove('selected'));d.classList.add('selected');setTimeout(()=>acceptOffer(o),250)};
    list.appendChild(d);
  });
}
function acceptOffer(o){
  game.club={name:o.club,color:CLUB_COLORS[o.club]||'#00ff88',role:o.role};
  game.league={id:o.league.id,name:o.league.name,group:o.group,isAmistar:!!o.isYouth};
  game.isYouth=!!o.isYouth;game.stats.salary=o.salary;game.clubBudget=o.budget;
  game.contractRemaining=o.duration;game.contractTotal=o.duration;game.pendingRenewal=false;
  game.midseasonResolved=false;game.midseasonPending=false;
  if(o.isYouth){
    game.amistarLevel=o.amistarLevel||1;game.league.name=AMISTAR_LEVELS[game.amistarLevel-1].name;
    game.league.group='Liga Amistar';game.league.id=game.amistarLevel;
    const a=AMISTAR_LEVELS[game.amistarLevel-1];
    if(a.groups&&a.groups.length){const g=pick(a.groups);game.amistarGroup=g.name;game.amistarClubs=g.clubs}
    else{game.amistarGroup=null;game.amistarClubs=a.clubs}
  }else if(o.league.groups.length>1&&o.league.teams_by_group&&!o.league.teams_by_group[o.group])game.league.group=pick(o.league.groups);
  const lc=game.isYouth?(game.amistarClubs||AMISTAR_LEVELS[game.amistarLevel-1].clubs):((LEAGUES.find(l=>l.id===game.league.id).teams_by_group||{})[game.league.group]||LEAGUES.find(l=>l.id===game.league.id).clubs);
  game.rivalClub=lc.find(c=>c!==game.club.name)||null;
  game.squad=generateSquad();game.sponsors=generateSponsors();game.staff=[];
  game.clubStadium={level:1,capacity:5000,grass:1,store:0,museum:0};
  addLog(`📩 Fichado por ${o.club} (${game.league.name}).`);notify(`¡Fichado por ${o.club}!`,'success');
  generateLeagueTable();generateCup();generateObjective();saveGame();showScreen('career');
}
function skipOffers(){
  if(!game.club){notify('Acepta una oferta primero','error');return}
  game.contractRemaining--;if(game.contractRemaining<=0)game.pendingRenewal=true;
  generateLeagueTable();generateCup();generateObjective();saveGame();showScreen('career');
}
function generateSponsors(){
  const sp=[];for(let i=0;i<randInt(2,4);i++)sp.push({name:pick(SPONSOR_BRANDS),income:randInt(20000,200000),years:randInt(1,3),signed:true});
  return sp;
}