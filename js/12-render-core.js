/* FÚTBOL GLORY v7.1 · 12 · Render principal y dashboard */
let _saveTimer = null;
function scheduleSaveGame(delay = 250) {
  if (typeof saveGame !== 'function') return;
  clearTimeout(_saveTimer);
  _saveTimer = setTimeout(() => {
    _saveTimer = null;
    saveGame();
  }, delay);
}
function renderTabById(id) {
  const map = {
    dashboard: renderDashboard,
    club: renderClubTab,
    squad: renderSquadTab,
    vida: renderVidaTab,
    bourse: renderBourseTab,
    company: renderCompanyTab,
    league: renderLeagueTab,
    cup: renderCupTab,
    europe: renderEuropeTab,
    trophies: renderTrophiesTab,
    history: renderHistoryTab,
    stats: renderStatsTab
  };
  const fn = map[id];
  if (typeof fn === 'function') fn();
}
function renderCareer(opts = {}) {
  if (!game) return;
  const { full = false, save = true } = opts;
  updateHeader();
  if (full) {
    renderDashboard();renderClubTab();renderSquadTab();renderVidaTab();
    renderBourseTab();renderCompanyTab();renderLeagueTab();renderCupTab();renderEuropeTab();
    renderTrophiesTab();renderHistoryTab();renderStatsTab();
  } else {
    renderDashboard();
    renderTabById(currentTab || 'dashboard');
  }
  if (save) scheduleSaveGame(full ? 0 : 300);
  if(typeof refreshMobileMenu==='function')refreshMobileMenu();
}
function updateHeader(){
  if(!game)return;
  const setText=(id,val)=>{const el=document.getElementById(id);if(el)el.textContent=val;};
  setText('hOvr',Math.round((Number(game.ovr)||0)*10)/10);
  setText('hSeason',game.season??'-');
  setText('hAge',game.age??'-');
  setText('hLeague',game.league?.name?game.league.name.split('·')[0].trim():'-');
  setText('hMoney',fmtMoney(game.personalMoney||0));
  const achCount=Array.isArray(game.achievements)?game.achievements.length:0;
  const achTotal=Array.isArray(ACHIEVEMENTS)?ACHIEVEMENTS.length:0;
  setText('hAch',`${achCount}/${achTotal}`);
}
function switchTab(id){
  const target=document.getElementById('tab-'+id);
  if(!target)return;
  currentTab=id;
  document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(t=>t.classList.remove('active'));
  document.querySelector(`.tab[data-tab="${id}"]`)?.classList.add('active');
  target.classList.add('active');
  renderTabById(id);
  if(typeof closeMobileMenu==='function')closeMobileMenu();
  if(typeof refreshMobileMenu==='function')refreshMobileMenu();
}
function renderDashboard(){
  const el=document.getElementById('tab-dashboard');
  if(!el||!game)return;
  if(game.pendingRenewal){el.innerHTML=renderRenewal();return}
  if(game.postcardPending){el.innerHTML=renderPostcard();return}
  if(game.electionPending){el.innerHTML=renderElection();return}
  if(game.externalOffer){el.innerHTML=renderExternalOffer();return}
  if(game.pressConference){el.innerHTML=renderPressConference();return}
  if(game.rumors?.some(r=>!r.resolved)){el.innerHTML=renderRumor();return}
  if(game.eventQueue?.length){el.innerHTML=renderEventQueue();return}
  if(game.midseasonPending&&!game.midseasonResolved){el.innerHTML=renderMidseasonEvent();return}
  if(game.matchday>=game.totalMatchdays){el.innerHTML=renderSeasonEnd();return}
  let html='';
  if(game.activeObjective)html+=`<div class="objective-card"><div class="otitle">🎯 Objetivo de la directiva</div><div class="odesc">${game.activeObjective.text} <span class="muted">(Bonus: +${game.activeObjective.bonus} OVR)</span></div></div>`;
  if(game.activeChallenge)html+=`<div class="challenge-banner"><div class="ctitle">🏛️ RETO DEL PRESIDENTE</div><div>${game.activeChallenge.text}</div></div>`;
  if(game.isPresident)html+=`<div class="challenge-banner" style="border-color:var(--purple);background:linear-gradient(135deg,rgba(170,68,255,.15),rgba(68,136,255,.08))"><div class="ctitle" style="color:var(--purple)">👑 PRESIDENTE DE ${game.presidentClub}</div><div>Gestiona tu club desde la pestaña Club.</div></div>`;
  const ac=getActiveConsequences();
  if(ac.length)html+=`<div class="consequences-banner"><div class="cb-title">⚡ Consecuencias activas</div>${ac.map(c=>`<div class="cb-item">• ${c.label||c.type}: jornada ${c.triggerMatchday}</div>`).join('')}</div>`;
  if(game.matchday===0&&!game.seasonDecisions.start)html+=game.isYouth?renderStartDecisionYouth():renderStartDecision();
  if(game.matchday===19&&!game.seasonDecisions.winter)html+=renderWinterEvent();
  if(game.matchday>=34&&game.matchday<38&&!game.seasonDecisions.extra){const pos=getPlayerPosition(),tot=game.leagueTable?.length||1;if(pos<=2||pos>=tot-2)html+=renderCriticalDecision()}
  html+=renderTacticsSelector();
  const blocked=(game.matchday===0&&!game.seasonDecisions.start)||(game.matchday===10&&!game.midseasonResolved)||(game.matchday===19&&!game.seasonDecisions.winter)||(game.matchday>=34&&game.matchday<38&&!game.seasonDecisions.extra&&(getPlayerPosition()<=2||(game.leagueTable?.length||1)-2<=getPlayerPosition()));
  if(!blocked){
    const cupEv=game.matchday>0&&game.matchday<game.totalMatchdays&&game.matchday%5===0&&game.cup&&!game.cup.champion&&game.cup.teams?.find(t=>t.isPlayer&&!t.eliminated);
    const euEv=game.europe&&!game.europe.champion&&game.europeStage>0&&game.matchday%4===0;
    html+=`<div class="card"><h2>📅 JORNADA ${game.matchday+1}/${game.totalMatchdays}</h2><p class="muted" style="margin-bottom:12px">${game.club.name} · Puesto <strong style="color:var(--neon)">${getPlayerPosition()}º</strong> · Fuerza ${Math.round(getSquadStrength())} · Clima: ${game.weather==='sunny'?'☀️':game.weather==='rainy'?'🌧️':game.weather==='cold'?'❄️':'🔥'}</p>${cupEv?'<button type="button" class="btn orange full" onclick="playCupRound()">🏆 JUGAR COPA</button><br><br>':''}${euEv?'<button type="button" class="btn blue full" onclick="playEuropeRound()">🌍 JUGAR EUROPA</button><br><br>':''}<button type="button" class="btn full" onclick="playMatchday()">⚽ JUGAR JORNADA</button><button type="button" class="btn ghost full" style="margin-top:8px" onclick="simulateUntilEvent()">⏩ Simular hasta evento</button></div>`;
  }
  if(game.lastJornadaSummary){const s=game.lastJornadaSummary,cls=s.result==='win'?'good':s.result==='loss'?'bad':'';html+=`<div class="jornada-summary"><div class="jtitle">📋 Resumen J${s.matchday}</div><div class="jrow"><span class="jlabel">Resultado</span><span class="jvalue ${cls}">${s.isHome?game.club.name+' '+s.gf+'-'+s.gc+' '+s.opponent:s.opponent+' '+s.gc+'-'+s.gf+' '+game.club.name}</span></div><div class="jrow"><span class="jlabel">Posición</span><span class="jvalue">${s.position}º</span></div><div class="jrow"><span class="jlabel">Taquilla</span><span class="jvalue money">+${fmtMoney(game.lastTicketIncome||0)}</span></div><div class="jrow"><span class="jlabel">Patrocinadores</span><span class="jvalue money">+${fmtMoney(game.lastSponsorIncome||0)}</span></div></div>`}
  if(game.lastNarration){const n=game.lastNarration,cls=n.res==='win'?'win':n.res==='draw'?'draw':'loss';html+=`<div class="match-narration ${cls}"><div class="mhead"><div class="mteams">${n.isHome?game.club.name+' vs '+n.opponent:n.opponent+' vs '+game.club.name}</div><div class="mscore">${n.isHome?n.gf+'-'+n.gc:n.gc+'-'+n.gf}</div></div>${n.events.map(e=>`<div class="mevent"><span class="mmin">${e.min}'</span><span class="mico">${e.icon}</span><span class="mtxt">${e.text}</span></div>`).join('')}</div>`}
  el.innerHTML=html;
}
function renderStartDecision(){
  const sNeg=computeSuccess('negotiation',55),sFin=computeSuccess('finance',55),sMot=computeSuccess('motivation',55);
  const cVet=game.clubBudget<10000,cFac=game.clubBudget<15000,cAss=game.clubBudget<10000;
  return `<div class="event-card critical"><div class="etitle">🏁 PRETEMPORADA · T${game.season}</div><div class="edesc">Cada decisión tiene coste oculto, riesgo y consecuencias.</div><div class="decision-cards">
    <div class="decision-card ${cVet?'disabled':''}" onclick="doStartDecision('veteran')"><div class="dc-success">${sNeg}%</div><div class="dc-ico">👴</div><div class="dc-name">Fichar un veterano</div><div class="dc-desc">Experiencia para el vestuario.</div><div class="dc-effects"><span class="good">+2 Negociación</span><span class="good">+0.5 OVR</span><span class="bad">−10K€</span><span class="hidden-cost">Coste: −3 moral juvenil y +12K€ en J12</span></div><div class="dc-risk ${sNeg<40?'high':sNeg>70?'low':''}">Riesgo: ${sNeg}% éxito</div></div>
    <div class="decision-card ${cFac?'disabled':''}" onclick="doStartDecision('facilities')"><div class="dc-success">${sFin}%</div><div class="dc-ico">🏗️</div><div class="dc-name">Invertir instalaciones</div><div class="dc-desc">Mejora a futuro.</div><div class="dc-effects"><span class="good">+3 Finanzas</span><span class="good">+2 Ojeo</span><span class="bad">−15K€</span><span class="hidden-cost">+2 afición en J15</span></div><div class="dc-risk ${sFin<40?'high':sFin>70?'low':''}">Riesgo: ${sFin}% éxito</div></div>
    <div class="decision-card ${cAss?'disabled':''}" onclick="doStartDecision('assistant')"><div class="dc-success">${sMot}%</div><div class="dc-ico">🤝</div><div class="dc-name">Contratar asistente</div><div class="dc-desc">Cubre tus debilidades.</div><div class="dc-effects"><span class="good">+8 Debilidades</span><span class="good">+0.5 OVR</span><span class="bad">−10K€</span><span class="hidden-cost">−4 moral si falla</span></div><div class="dc-risk ${sMot<40?'high':sMot>70?'low':''}">Riesgo: ${sMot}% éxito</div></div>
    <div class="decision-card" onclick="doStartDecision('save')"><div class="dc-ico">💰</div><div class="dc-name">Ahorrar todo</div><div class="dc-desc">No gastas nada.</div><div class="dc-effects"><span class="good">+5 Finanzas</span><span class="neutral">+0 OVR</span><span class="hidden-cost">−3 afición en J15 si no vas arriba</span></div></div>
  </div></div>`;
}
function renderStartDecisionYouth(){
  const sSco=computeSuccess('scouting',55),sMot=computeSuccess('motivation',55);
  return `<div class="event-card critical"><div class="etitle">🏁 PRETEMPORADA · AMISTAR</div><div class="edesc">Elige enfoque para juveniles.</div><div class="decision-cards">
    <div class="decision-card" onclick="doStartDecision('youth_focus')"><div class="dc-success">${sSco}%</div><div class="dc-ico">🌱</div><div class="dc-name">Cantera</div><div class="dc-desc">Trabajar juveniles.</div><div class="dc-effects"><span class="good">+4 Ojeo</span><span class="good">+2 Motivación</span><span class="good">+0.5 OVR</span></div><div class="dc-risk ${sSco<40?'high':sSco>70?'low':''}">Riesgo: ${sSco}%</div></div>
    <div class="decision-card" onclick="doStartDecision('youth_tactics')"><div class="dc-ico">📋</div><div class="dc-name">Táctico</div><div class="dc-desc">Formación en tu idea.</div><div class="dc-effects"><span class="good">+4 Táctica</span><span class="good">+2 Finanzas</span><span class="good">+0.5 OVR</span></div></div>
    <div class="decision-card" onclick="doStartDecision('youth_physical')"><div class="dc-success">${sMot}%</div><div class="dc-ico">💪</div><div class="dc-name">Físico</div><div class="dc-desc">Preparación intensa.</div><div class="dc-effects"><span class="good">+4 Motivación</span><span class="good">+2 Negociación</span><span class="good">+0.5 OVR</span></div><div class="dc-risk ${sMot<40?'high':sMot>70?'low':''}">Riesgo: ${sMot}%</div></div>
    <div class="decision-card" onclick="doStartDecision('youth_rest')"><div class="dc-ico">😴</div><div class="dc-name">Descanso</div><div class="dc-desc">Ahorro.</div><div class="dc-effects"><span class="good">+5 Finanzas</span></div></div>
  </div></div>`;
}
function renderCriticalDecision(){
  return `<div class="event-card critical"><div class="etitle">⚡ DECISIÓN CRÍTICA</div><div class="edesc">¡Últimas jornadas y en la pelea!</div><div class="decision-cards">
    <div class="decision-card" onclick="doExtraDecision('risk')"><div class="dc-ico">🎲</div><div class="dc-name">Arriesgar</div><div class="dc-effects"><span class="good">OVR +3</span><span class="bad">o −2</span></div></div>
    <div class="decision-card" onclick="doExtraDecision('conservative')"><div class="dc-ico">🛡️</div><div class="dc-name">Conservador</div><div class="dc-effects"><span class="good">OVR +1</span></div></div>
    <div class="decision-card" onclick="doExtraDecision('speech')"><div class="dc-ico">🔥</div><div class="dc-name">Charla épica</div><div class="dc-effects"><span class="good">Motivación +5</span><span class="good">OVR +1</span></div></div>
  </div></div>`;
}
function renderTacticsSelector(){
  const pm={'442':'⚪⚪\n⚪⚪⚪⚪\n⚪⚪⚪⚪\n  ⚪⚪','433':'⚪⚪⚪\n⚪⚪⚪\n⚪⚪⚪⚪\n  ⚪','352':'⚪⚪\n⚪⚪⚪⚪⚪\n⚪⚪⚪\n ⚪⚪','541':'  ⚪\n⚪⚪⚪⚪⚪\n⚪⚪⚪⚪\n ⚪⚪'};
  return `<div class="card"><h2>⚙️ TÁCTICA</h2><div class="tactics-grid">${FORMATIONS.map(f=>{const a=Math.round((f.atk-1)*100),d=Math.round((f.def-1)*100);return `<div class="tactic-card ${game.formation===f.id?'selected':''}" onclick="setFormation('${f.id}')"><div class="tactic-pitch">${(pm[f.id]||'').replace(/\n/g,'<br>')}</div><div class="tactic-name">${f.name}</div><div class="tactic-stats"><span class="atk">ATK ${a>=0?'+':''}${a}%</span><span class="def">DEF ${d>=0?'+':''}${d}%</span></div></div>`}).join('')}</div><h3 style="margin-top:14px;font-size:.85rem;color:var(--muted);text-transform:uppercase">Estilo</h3><div class="style-pills">${STYLES.map(s=>`<div class="style-pill ${game.style===s.id?'selected':''}" onclick="setStyle('${s.id}')"><div class="sp-name">${s.name}</div><div class="sp-desc">${s.desc}</div></div>`).join('')}</div></div>`;
}
function setFormation(id){game.formation=id;notify(`Formación: ${FORMATIONS.find(f=>f.id===id)?.name||id}`,'success');renderCareer()}
function setStyle(id){game.style=id;notify(`Estilo: ${STYLES.find(s=>s.id===id)?.name||id}`,'success');renderCareer()}
function renderPressConference(){const pc=game.pressConference;if(!pc)return '';return `<div class="press-conf"><div class="pctitle">📰 RUEDA DE PRENSA</div><div class="pcquestion">"${pc.question}"</div><div class="decisions"><button type="button" class="decision" onclick="answerPress('confident')"><div class="dname">💪 Confiado</div><div class="deffect"><span class="good">+5 Motivación</span> · <span class="bad">−2 Presidente</span></div></button><button type="button" class="decision" onclick="answerPress('humble')"><div class="dname">🙏 Humilde</div><div class="deffect"><span class="good">+3 Presidente</span> · <span class="good">+2 Afición</span></div></button><button type="button" class="decision" onclick="answerPress('deflect')"><div class="dname">🤐 Esquivar</div><div class="deffect">Sin efectos</div></button></div></div>`}
function renderRumor(){const r=game.rumors?.find(x=>!x.resolved);if(!r)return '';return `<div class="rumor-card"><div class="rtitle">📰 RUMOR</div><div class="rtext">"${r.text}"</div><div class="decisions"><button type="button" class="decision" onclick="resolveRumor(true)"><div class="dname">✅ Confirmar</div><div class="deffect"><span class="good">+3 Reputación</span> · <span class="bad">−2 Moral</span></div></button><button type="button" class="decision" onclick="resolveRumor(false)"><div class="dname">❌ Desmentir</div><div class="deffect"><span class="good">+2 Presidente</span></div></button></div></div>`}
function renderEventQueue(){const ev=game.eventQueue?.[0];if(!ev)return '';return ev.type==='challenge'?`<div class="event-card critical"><div class="etitle">🏛️ RETO</div><div class="edesc">${ev.text}</div><button type="button" class="btn full" onclick="resolveEvent()">Aceptar</button></div>`:`<div class="event-card"><div class="etitle">${ev.title||'📢 Evento'}</div><div class="edesc">${ev.text}</div><button type="button" class="btn full" onclick="resolveEvent()">Aceptar</button></div>`}
function renderMidseasonEvent(){
  const evs=[
    {ico:'📰',title:'Crisis en la prensa',desc:'Tu puesto peligra según la prensa.',choices:[{n:'Dar la cara',e:'+3 reputación, −2 presidente',h:"handleMidseason('face')"},{n:'Culpar al arbitraje',e:'+2 afición, −5 presidente',h:"handleMidseason('blame')"},{n:'Guardar silencio',e:'Sin efectos',h:"handleMidseason('silence')"}]},
    {ico:'⚠️',title:'Crisis en el vestuario',desc:'Dos jugadores han discutido.',choices:[{n:'Reunión de equipo',e:'+5 moral, −10K€',h:"handleMidseason('meeting')"},{n:'Multar a los dos',e:'+2 disciplina, −3 moral',h:"handleMidseason('fine')"},{n:'Ignorarlo',e:'−5 moral',h:"handleMidseason('ignore_crisis')"}]},
    {ico:'🤝',title:'Oferta de patrocinador',desc:'Una marca local quiere patrocinar.',choices:[{n:'Aceptar',e:'+20K€, +2 reputación',h:"handleMidseason('accept')"},{n:'Rechazar',e:'+3 presidente',h:"handleMidseason('reject')"}]},
    {ico:'👥',title:'Protesta de la afición',desc:'Pancartas contra tu gestión.',choices:[{n:'Reunirte',e:'+5 afición, −5K€',h:"handleMidseason('meet')"},{n:'Ignorarlos',e:'−3 afición',h:"handleMidseason('ignore_fan')"}]}
  ];
  const ev=evs[game.matchday%evs.length];
  return `<div class="midseason-event"><div class="me-title">${ev.ico} ${ev.title}</div><div class="me-desc">${ev.desc}</div><div class="decision-cards">${ev.choices.map(c=>`<div class="decision-card" onclick="${c.h}"><div class="dc-name">${c.n}</div><div class="dc-effects"><span class="neutral">${c.e}</span></div></div>`).join('')}</div></div>`;
}
function renderWinterEvent(){
  if(!game.pendingMarket){
    if(game.isYouth)return `<div class="event-card critical"><div class="etitle">❄️ MERCADO CANTERA</div><div class="decision-cards"><div class="decision-card" onclick="doWinterDecision('reinforce')"><div class="dc-ico">🌱</div><div class="dc-name">Promocionar juveniles</div><div class="dc-effects"><span class="good">+2 OVR</span><span class="bad">−2 afición</span></div></div><div class="decision-card" onclick="doWinterDecision('sell')"><div class="dc-ico">💸</div><div class="dc-name">Vender promesa</div><div class="dc-effects"><span class="good">+30K€</span><span class="bad">−1 OVR</span></div></div><div class="decision-card" onclick="doWinterDecision('keep')"><div class="dc-ico">🧱</div><div class="dc-name">Mantener bloque</div><div class="dc-effects"><span class="good">+3 Motivación</span></div></div></div></div>`;
    return `<div class="event-card critical"><div class="etitle">❄️ MERCADO DE INVIERNO</div><div class="decision-cards"><div class="decision-card" onclick="openMarket()"><div class="dc-ico">🛒</div><div class="dc-name">Abrir mercado</div><div class="dc-effects"><span class="good">Fichajes</span></div></div><div class="decision-card" onclick="doWinterDecision('reinforce')"><div class="dc-ico">💪</div><div class="dc-name">Reforzar</div><div class="dc-effects"><span class="good">+0.5 OVR</span><span class="bad">−20K€</span></div></div><div class="decision-card" onclick="doWinterDecision('sell')"><div class="dc-ico">💸</div><div class="dc-name">Vender mejor jugador</div><div class="dc-effects"><span class="good">+30K€</span><span class="bad">−0.5 OVR</span><span class="hidden-cost">−5 pres, −4 afición</span></div></div><div class="decision-card" onclick="doWinterDecision('keep')"><div class="dc-ico">🧱</div><div class="dc-name">Mantener bloque</div><div class="dc-effects"><span class="good">+3 Motivación</span></div></div></div></div>`;
  }
  return renderMarket();
}
function openMarket(){game.pendingMarket=true;renderCareer()}
function generateMarketPlayers(){
  const ps=[],used=new Set(),lv=game.league?getLeagueLevel(game.league.id):1,m=getDifficultyMods();
  for(let i=0;i<5;i++){let n,g=0;do{n=randomName();g++}while(used.has(n)&&g<20);used.add(n);const pos=pick(['POR','DFC','LI','LD','MC','MP','EI','ED','DC']);const ovr=clamp(50+lv*5+randInt(-8,15),35,90);const age=randInt(19,32);ps.push({name:n,pos,age,ovr,price:Math.round(getPlayerValue(ovr,age)*m.marketMult)})}
  return ps;
}
function renderMarket(){
  if(!game.marketPlayers)game.marketPlayers=generateMarketPlayers();
  const b=game.clubBudget;
  return `<div class="event-card critical"><div class="etitle">🛒 MERCADO</div><div class="edesc">Presupuesto: <strong style="color:var(--blue)">${fmtMoney(b)}</strong></div><div class="market-list">${game.marketPlayers.map((p,i)=>{const ok=b>=p.price;return `<div class="market-item"><div class="minfo"><div class="mname">${p.name} <span class="muted">(${p.pos}, ${p.age}a)</span></div><div class="mdetail">OVR ${p.ovr}</div></div><div class="mprice">${fmtMoney(p.price)}<small>${ok?'Disponible':'Sin presupuesto'}</small></div><button type="button" class="btn tiny" ${!ok?'disabled':''} onclick="signPlayer(${i})">Fichar</button></div>`}).join('')}</div><div style="margin-top:12px"><button type="button" class="btn ghost full" onclick="closeMarket()">Cerrar</button></div></div>`;
}
function signPlayer(i){
  const p=game.marketPlayers?.[i];if(!p||game.clubBudget<p.price)return;
  game.clubBudget-=p.price;game.squad.push({name:p.name,pos:p.pos,age:p.age,ovr:p.ovr,goals:0,assists:0,injured:0,injuryType:null,suspended:0,mood:70,contractYears:3,value:getPlayerValue(p.ovr,p.age)});
  game.ovr=clamp(game.ovr+.3,10,99);addLog(`🛒 Fichado ${p.name}`);notify(`🛒 ${p.name} fichado`,'success');game.marketPlayers.splice(i,1);renderCareer();
}
function closeMarket(){game.pendingMarket=false;game.seasonDecisions.winter=true;game.marketPlayers=null;renderCareer()}
function renderExternalOffer(){const o=game.externalOffer;if(!o)return '';return `<div class="external-offer"><div class="eotitle">📩 OFERTA EXTERNA</div><div class="eoclub">${o.club}</div><div class="eoleague">${o.league.name}</div><div class="eodesc">${o.desc}</div><div class="contract-info"><div class="contract-chip">📄 ${o.duration}t</div><div class="contract-chip">💰 ${fmtMoney(o.salary)}/año</div></div><div class="eobuttons"><button type="button" class="btn" style="flex:1" onclick="acceptExternalOffer()">ACEPTAR</button><button type="button" class="btn ghost" style="flex:1" onclick="rejectExternalOffer()">RECHAZAR</button></div></div>`}
function renderSeasonEnd(){if(!game.seasonDecisions.final)return `<div class="event-card critical"><div class="etitle">🏁 FIN DE TEMPORADA</div><div class="decision-cards"><div class="decision-card" onclick="doFinalDecision('stadium')"><div class="dc-ico">🏟️</div><div class="dc-name">Mejorar estadio</div><div class="dc-effects"><span class="good">+5 Finanzas</span><span class="good">+5 Reputación</span><span class="bad">−20K€</span></div></div><div class="decision-card" onclick="doFinalDecision('squad')"><div class="dc-ico">👥</div><div class="dc-name">Mejorar plantilla</div><div class="dc-effects"><span class="good">+3 Táctica</span><span class="good">+0.5 OVR</span><span class="bad">−30K€</span></div></div><div class="decision-card" onclick="doFinalDecision('staff')"><div class="dc-ico">📚</div><div class="dc-name">Cuerpo técnico</div><div class="dc-effects"><span class="good">+2 atributos</span><span class="good">+1 OVR</span><span class="bad">−40K€</span></div></div></div></div>`;return renderSeasonSummary()}
function renderPostcard(){const p=game.lastPostcard;if(!p)return '';return `<div class="season-postcard"><div class="pc-header"><div class="pc-title">📸 POSTAL</div><div class="pc-season">T${p.season} · ${p.club}</div></div><div class="pc-club">${p.club}</div><div class="pc-league">${p.league}</div><div class="pc-stats"><div class="pc-stat"><div class="v">${p.position}º</div><div class="l">Posición</div></div><div class="pc-stat"><div class="v">${p.ovrBefore}</div><div class="l">OVR inicio</div></div><div class="pc-stat"><div class="v">${p.ovrAfter}</div><div class="l">OVR final</div></div><div class="pc-stat"><div class="v">+${p.gain}</div><div class="l">Subida</div></div></div><div class="pc-quote">"${p.quote}"</div><div style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn" style="flex:1" onclick="closePostcard()">CONTINUAR</button><button type="button" class="btn ghost" style="flex:1" onclick="copyPostcard()">COPIAR</button></div></div><div class="event-card"><div class="etitle">🏁 RESUMEN T${p.season}</div><div style="text-align:center"><div style="font-size:1.1rem;font-weight:800;color:var(--neon);margin-bottom:8px">${p.outcome}</div><div class="muted">Posición final: ${p.position}º</div></div></div>`}
function renderElection(){
  const mc=game.presidentClub,ms=game.clubShares?.[mc]||0,camp=game.electionCampaign||0;
  const bonus=(game.presidentRelation>50?10:0)+(game.fanHappiness>50?10:0)+(game.activeObjective?.met?15:0);
  const mv=ms+camp+bonus;if(!game.electionRivalVotes)game.electionRivalVotes=randInt(25,55);
  const rv=game.electionRivalVotes,tot=Math.max(1,mv+rv),mp=Math.round(mv/tot*100);
  return `<div class="election-panel"><div class="etitle" style="color:var(--blue);text-align:center;font-weight:900;font-size:1.05rem;margin-bottom:6px">🗳️ ELECCIONES · ${mc}</div><p class="muted" style="text-align:center;margin-bottom:12px">1 acción = 1 voto. Tienes ${ms}%.</p><div class="election-bars"><div class="election-bar-row"><div class="eb-head"><span style="color:var(--neon)">Tú (${mv})</span><span style="color:var(--red)">Rival (${rv})</span></div><div class="eb-track"><div class="eb-you" style="width:${mp}%"></div><div class="eb-rival" style="width:${100-mp}%"></div></div></div></div><div class="campaign-cards"><div class="campaign-card" onclick="investCampaign(10000)"><div class="cc-ico">📢</div><div class="cc-name">Pequeña</div><div class="cc-cost">10K€</div><div class="cc-votes">+5 votos</div></div><div class="campaign-card" onclick="investCampaign(30000)"><div class="cc-ico">📣</div><div class="cc-name">Mediana</div><div class="cc-cost">30K€</div><div class="cc-votes">+15 votos</div></div><div class="campaign-card" onclick="investCampaign(60000)"><div class="cc-ico">📺</div><div class="cc-name">Grande</div><div class="cc-cost">60K€</div><div class="cc-votes">+30 votos</div></div></div><button type="button" class="btn full" onclick="resolveElection()">🗳️ IR A LAS URNAS (${mv} vs ${rv})</button></div>`;
}
function investCampaign(c){if(game.personalMoney<c){notify('Sin dinero','error');return}game.personalMoney-=c;const v=c/2000;game.electionCampaign=(game.electionCampaign||0)+v;notify(`📢 +${v} votos`,'money');renderCareer()}
function resolveElection(){
  const mc=game.presidentClub,ms=game.clubShares?.[mc]||0,camp=game.electionCampaign||0;
  let bonus=(game.presidentRelation>50?10:0)+(game.fanHappiness>50?10:0)+(game.activeObjective?.met?15:0);
  const mv=ms+camp+bonus,rv=game.electionRivalVotes||randInt(25,55);
  if(mv>=rv){notify(`🗳️ ¡Ganas ${mv} vs ${rv}!`,'success');addLog(`🗳️ Elecciones ganadas`)}
  else{game.presidency[mc]=false;game.isPresident=false;game.presidentClub=null;notify(`🗳️ Pierdes ${mv} vs ${rv}`,'error');addLog(`🗳️ Elecciones perdidas`)}
  game.electionPending=false;game.electionCampaign=0;game.electionRivalVotes=null;renderCareer();
}
function renderRenewal(){
  if(game.isPresident){game.pendingRenewal=false;return `<div class="renewal-card" style="border-color:var(--purple)"><div class="rtitle" style="color:var(--purple)">👑 PRESIDENTE</div><button type="button" class="btn purple full" onclick="continueAsPresident()">CONTINUAR</button></div>`}
  const pos=getPlayerPosition(),tot=game.leagueTable?.length||1;
  const perf=pos===1?100:pos<=3?80:pos<=6?60:pos<=tot-3?40:20;
  const score=perf*.5+game.presidentRelation*.3+game.teamSpirit*.2;
  const renew=score>=45,offerBetter=score>=70;
  if(!renew){game.pendingRenewal=false;const sev=calculateSeverance();return `<div class="renewal-card" style="border-color:var(--red)"><div class="rtitle" style="color:var(--red)">📄 NO TE RENUEVAN</div><div class="rdesc">El ${game.club.name} no renueva.${sev>0?`<br>💼 Indemnización: ${fmtMoney(sev)}`:''}</div><button type="button" class="btn full" onclick="goToOffers()">BUSCAR NUEVO CLUB</button></div>`}
  const lb=game.lifestyleLevel>=3?(game.lifestyleLevel===3?.05:.10):0;
  let sal=Math.round(game.stats.salary*(offerBetter?1.3:1)*(1+lb));
  sal=Math.min(sal,getMaxSalaryForClub(game.club.name));
  const dur=offerBetter?3:2;
  return `<div class="renewal-card"><div class="rtitle">📄 OFERTA DE RENOVACIÓN</div><div class="rdesc">El ${game.club.name} está ${offerBetter?'encantado':'satisfecho'}.</div><div class="contract-info" style="justify-content:center;margin-bottom:16px"><div class="contract-chip">📄 ${dur} temporadas</div><div class="contract-chip">💰 ${fmtMoney(sal)}/año</div></div><div style="display:flex;gap:8px"><button type="button" class="btn" style="flex:1" onclick="acceptRenewal(${sal},${dur})">ACEPTAR</button><button type="button" class="btn ghost" style="flex:1" onclick="goToOffers()">VER OFERTAS</button></div></div>`;
}
function calculateSeverance(){let b=0;if(game.insurance===1)b=game.stats.salary;else if(game.insurance===2)b=game.stats.salary*2;return b}
function acceptRenewal(s,d){game.stats.salary=s;game.contractRemaining=d;game.contractTotal=d;game.pendingRenewal=false;notify('¡Renovación aceptada!','success');renderCareer()}
function goToOffers(){const sev=calculateSeverance();if(sev>0){game.personalMoney+=sev;notify(`💼 Indemnización ${fmtMoney(sev)}`,'money')}game.pendingRenewal=false;showScreen('offers')}
function continueAsPresident(){game.pendingRenewal=false;renderCareer()}