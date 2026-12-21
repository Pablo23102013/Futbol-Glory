/* FÚTBOL GLORY v7.1 · 04 · Creación del entrenador */
function initCreateScreen(){
  const list=document.getElementById('profilesList');list.innerHTML='';
  PROFILES.forEach(p=>{
    const d=document.createElement('div');d.className='profile';d.dataset.id=p.id;
    d.innerHTML=`<div class="pico">${p.icon}</div><h4>${p.name}</h4><div class="lore">${p.lore}</div><div class="pstats">${p.strong.map(a=>`<span><span class="strong">${ATTR_NAMES[a]}</span><span class="strong">23</span></span>`).join('')}${p.weak.map(a=>`<span><span class="weak">${ATTR_NAMES[a]}</span><span class="weak">5</span></span>`).join('')}</div>`;
    d.onclick=()=>selectProfile(p);list.appendChild(d);
  });
  document.getElementById('attrAllocation').style.display='none';
  document.getElementById('btnCreate').disabled=true;selectedProfile=null;selectDifficulty('normal');
}
function selectProfile(p){
  selectedProfile=p;document.querySelectorAll('.profile').forEach(e=>e.classList.remove('selected'));
  document.querySelector(`.profile[data-id="${p.id}"]`).classList.add('selected');
  baseAttrs={};Object.keys(ATTR_NAMES).forEach(a=>{baseAttrs[a]=p.strong.includes(a)?23:p.weak.includes(a)?5:12});
  extraPoints=7;renderAttrAllocation();document.getElementById('attrAllocation').style.display='block';
  document.getElementById('btnCreate').disabled=false;
}
function renderAttrAllocation(){
  const list=document.getElementById('attrAllocList');list.innerHTML='';
  Object.keys(ATTR_NAMES).forEach(a=>{
    const r=document.createElement('div');r.className='attr-row';
    r.innerHTML=`<div class="name">${ATTR_NAMES[a]}</div><div class="bar"><div class="bar-fill" style="width:${baseAttrs[a]}%"></div></div><div class="val">${baseAttrs[a]}</div><div class="controls"><button onclick="changeAttr('${a}',-1)" ${baseAttrs[a]<=5?'disabled':''}>−</button><button onclick="changeAttr('${a}',1)" ${extraPoints<=0?'disabled':''}>+</button></div>`;
    list.appendChild(r);
  });
  document.getElementById('pointsLeft').textContent=extraPoints;
}
function changeAttr(a,d){if(d>0&&extraPoints<=0)return;if(d<0&&baseAttrs[a]<=5)return;baseAttrs[a]+=d;extraPoints-=d;renderAttrAllocation()}
function createCoach(){
  try{
    const name=document.getElementById('inpName').value.trim()||'Entrenador Anónimo';
    const nick=document.getElementById('inpNick').value;
    if(!selectedProfile){notify('Elige un perfil','error');return}
    const avg=Object.values(baseAttrs).reduce((s,v)=>s+v,0)/5;
    const ovr=clamp(Math.round(avg),10,99);
    game={
      name,nickname:nick,profileId:selectedProfile.id,difficulty:selectedDifficulty,ovr,age:20,season:1,
      attributes:{...baseAttrs},club:null,league:null,isYouth:false,
      stats:{seasons:0,titles:0,promotions:0,matches:0,wins:0,draws:0,losses:0,goalsFor:0,goalsAgainst:0,salary:0,relegations:0,totalSalaryEarned:0,cups:0,doubles:0,totalDonated:0,europeanTitles:0,derbyWins:0,derbyStreak:0},
      leagueTable:[],matchday:0,totalMatchdays:38,clubBudget:0,personalMoney:0,bank:0,clubShares:{},presidency:{},
      isPresident:false,presidentClub:null,lifestyleLevel:1,insurance:0,properties:[],mediaReputation:0,
      morale:60,reputation:10,teamSpirit:60,presidentRelation:60,fanHappiness:60,
      presidentMessage:null,activeChallenge:null,activeObjective:null,contractRemaining:1,contractTotal:1,
      seasonDecisions:{start:false,winter:false,final:false,extra:false},
      seasonOvrGain:{matches:0,decisions:0,objectives:0},seasonStartOvr:ovr,
      lastMatchResult:null,lastNarration:null,lastJornadaSummary:null,log:[],history:[],
      pendingRenewal:false,trainingThisSeason:{},squad:[],rivalClub:null,trophies:[],achievements:[],
      externalOffer:null,pendingMarket:false,postcardPending:false,rivalMatchPlayed:false,
      amistarLevel:1,amistarGroup:null,amistarClubs:null,formation:'442',style:'balanced',
      cup:null,cupRound:0,europe:null,europeStage:0,presidentPanelTab:'stadium',
      clubStadium:{level:1,capacity:5000,grass:1,store:0,museum:0},
      sponsors:[],staff:[],youthProspects:[],playerOffers:[],pressConference:null,rumors:[],
      personalObjectives:[],scoutingMissions:[],agentOffers:null,weather:'sunny',
      lastTicketIncome:0,lastSponsorIncome:0,lastSalaryPaid:0,eventQueue:[],electionPending:false,
      electionCampaign:0,electionRivalVotes:null,soundEnabled:false,leagueChampions:{},bourseHistory:{},
      consequences:[],midseasonPending:false,midseasonResolved:false,company:null
    };
    applyDifficulty();game.squad=generateSquad();generateYouthProspects();generatePersonalObjectives();
    applyDeveloperMode();
    addLog(`🎬 ${name} comienza su carrera. Apodo: ${nick}. Perfil: ${selectedProfile.name}.`);
    saveGame();showScreen('offers');
  }catch(e){console.error(e);notify('Error: '+e.message,'error')}
}
function applyDeveloperMode(){
  if(game&&game.name&&game.name.trim().toLowerCase()==='aapompo'){
    game.personalMoney=1e14;game.clubBudget=1e14;game.reputation=100;game.ovr=99;
    game.attributes={tactics:99,motivation:99,scouting:99,negotiation:99,finance:99};
    game.achievements=ACHIEVEMENTS.map(a=>a.id);game.difficulty='easy';
    notify('👑 MODO DESARROLLADOR · 100 BILLONES','trophy');addLog('👑 Modo desarrollador activado');
  }
}
function applyDifficulty(){
  const d=game.difficulty;
  if(d==='easy'){game.personalMoney+=20000;game.clubBudget+=20000;game.presidentRelation=70;game.fanHappiness=70}
  else if(d==='hard'){game.presidentRelation=45;game.fanHappiness=45;game.teamSpirit=50}
}