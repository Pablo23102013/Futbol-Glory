/* =========================================================
   FÚTBOL GLORY v7 - 12 · Render principal, header, dashboard
   ========================================================= */

function renderCareer(){
  updateHeader();
  renderDashboard();
  renderClubTab();
  renderSquadTab();
  renderVidaTab();
  renderBourseTab();
  renderLeagueTab();
  renderCupTab();
  renderEuropeTab();
  renderTrophiesTab();
  renderHistoryTab();
  renderStatsTab();
  saveGame();
}
function updateHeader(){
  document.getElementById('hOvr').textContent = Math.round(game.ovr*10)/10;
  document.getElementById('hSeason').textContent = game.season;
  document.getElementById('hAge').textContent = game.age;
  document.getElementById('hLeague').textContent = game.league ? game.league.name.split('·')[0].trim() : '-';
  document.getElementById('hMoney').textContent = fmtMoney(game.personalMoney);
  document.getElementById('hAch').textContent = game.achievements.length+'/'+ACHIEVEMENTS.length;
}
function switchTab(id){
  document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(t=>t.classList.remove('active'));
  event.target.classList.add('active');
  document.getElementById('tab-'+id).classList.add('active');
  if(id==='league') renderLeagueTab();
  if(id==='bourse') renderBourseTab();
  if(id==='europe') renderEuropeTab();
}

/* ===== DASHBOARD ===== */
function renderDashboard(){
  const el = document.getElementById('tab-dashboard');
  if(game.pendingRenewal){ el.innerHTML = renderRenewal(); return; }
  if(game.postcardPending){ el.innerHTML = renderPostcard(); return; }
  if(game.electionPending){ el.innerHTML = renderElection(); return; }
  if(game.externalOffer){ el.innerHTML = renderExternalOffer(); return; }
  if(game.pressConference){ el.innerHTML = renderPressConference(); return; }
  if(game.rumors.some(r=>!r.resolved)){ el.innerHTML = renderRumor(); return; }
  if(game.eventQueue.length > 0){ el.innerHTML = renderEventQueue(); return; }
  if(game.midseasonPending && !game.midseasonResolved){ el.innerHTML = renderMidseasonEvent(); return; }
  if(game.matchday >= game.totalMatchdays){ el.innerHTML = renderSeasonEnd(); return; }

  let html = '';

  if(game.activeObjective){
    html += `<div class="objective-card">
      <div class="otitle">🎯 Objetivo de la directiva</div>
      <div class="odesc">${game.activeObjective.text} <span class="muted">(Bonus: +${game.activeObjective.bonus} OVR)</span></div>
    </div>`;
  }

  if(game.activeChallenge){
    html += `<div class="challenge-banner">
      <div class="ctitle">🏛️ RETO DEL PRESIDENTE</div>
      <div>${game.activeChallenge.text}</div>
    </div>`;
  }

  if(game.isPresident){
    html += `<div class="challenge-banner" style="border-color:var(--purple);background:linear-gradient(135deg,rgba(170,68,255,.15),rgba(68,136,255,.08))">
      <div class="ctitle" style="color:var(--purple)">👑 ERES PRESIDENTE DE ${game.presidentClub}</div>
      <div>Gestiona tu club desde la pestaña Club.</div>
    </div>`;
  }

  const activeCons = getActiveConsequences();
  if(activeCons.length > 0){
    html += `<div class="consequences-banner">
      <div class="cb-title">⚡ Consecuencias activas</div>
      ${activeCons.map(c=>`<div class="cb-item">• ${c.label || c.type}: efecto en jornada ${c.triggerMatchday}</div>`).join('')}
    </div>`;
  }

  if(game.matchday === 0 && !game.seasonDecisions.start){
    if(game.isYouth){ html += renderStartDecisionYouth(); }
    else { html += renderStartDecision(); }
  }

  if(game.matchday === 19 && !game.seasonDecisions.winter){
    html += renderWinterEvent();
  }

  if(game.matchday >= 34 && game.matchday < 38 && !game.seasonDecisions.extra){
    const pos = getPlayerPosition();
    const total = game.leagueTable.length;
    if(pos <= 2 || pos >= total-2){
      html += `
        <div class="event-card critical">
          <div class="etitle">⚡ DECISIÓN CRÍTICA</div>
          <div class="edesc">¡Últimas jornadas y estás en la pelea! (Puesto ${pos} de ${total}).</div>
          <div class="decision-cards">
            <div class="decision-card" onclick="doExtraDecision('risk')">
              <div class="dc-ico">🎲</div>
              <div class="dc-name">Arriesgar tácticamente</div>
              <div class="dc-desc">Cambio de sistema radical para sorprender al rival.</div>
              <div class="dc-effects"><span class="good">OVR +3 si sale bien</span><span class="bad">OVR −2 si sale mal</span></div>
              <div class="dc-risk">Riesgo: 50% + bonus de táctica</div>
            </div>
            <div class="decision-card" onclick="doExtraDecision('conservative')">
              <div class="dc-ico">🛡️</div>
              <div class="dc-name">Jugar conservador</div>
              <div class="dc-desc">Mantener el bloque y asegurar.</div>
              <div class="dc-effects"><span class="good">OVR +1</span><span class="neutral">Sin riesgo</span></div>
            </div>
            <div class="decision-card" onclick="doExtraDecision('speech')">
              <div class="dc-ico">🔥</div>
              <div class="dc-name">Charla motivacional épica</div>
              <div class="dc-desc">Un discurso que ponga los pelos de punta.</div>
              <div class="dc-effects"><span class="good">Motivación +5</span><span class="good">OVR +1</span></div>
            </div>
          </div>
        </div>`;
    }
  }

  html += renderTacticsSelector();

  const blocked = (game.matchday === 0 && !game.seasonDecisions.start) ||
                  (game.matchday === 10 && !game.midseasonResolved) ||
                  (game.matchday === 19 && !game.seasonDecisions.winter) ||
                  (game.matchday >= 34 && game.matchday < 38 && !game.seasonDecisions.extra && (getPlayerPosition()<=2 || getPlayerPosition()>=game.leagueTable.length-2));
  if(!blocked){
    const cupEvent = (game.matchday > 0 && game.matchday < game.totalMatchdays && game.matchday % 5 === 0 && game.cup && !game.cup.champion && game.cup.teams.find(t=>t.isPlayer && !t.eliminated));
    const europeEvent = (game.europe && !game.europe.champion && game.europeStage > 0 && game.matchday % 4 === 0);
    html += `
      <div class="card">
        <h2>📅 JORNADA ${game.matchday+1} / ${game.totalMatchdays}</h2>
        <p class="muted" style="margin-bottom:12px">${game.club.name} · Puesto <strong style="color:var(--neon)">${getPlayerPosition()}º</strong> · Fuerza ${Math.round(getSquadStrength())} · Clima: ${game.weather==='sunny'?'☀️':game.weather==='rainy'?'🌧️':game.weather==='cold'?'❄️':'🔥'}</p>
        ${cupEvent ? `<button class="btn orange full" onclick="playCupRound()">🏆 JUGAR RONDA DE COPA</button><br><br>` : ''}
        ${europeEvent ? `<button class="btn blue full" onclick="playEuropeRound()">🌍 JUGAR RONDA DE EUROPA</button><br><br>` : ''}
        <button class="btn full" onclick="playMatchday()">⚽ JUGAR JORNADA</button>
        <button class="btn ghost full" style="margin-top:8px" onclick="simulateUntilEvent()">⏩ Simular hasta próximo evento</button>
      </div>`;
  }

  if(game.lastJornadaSummary){
    const s = game.lastJornadaSummary;
    const cls = s.result==='win'?'good':s.result==='loss'?'bad':'';
    html += `
      <div class="jornada-summary">
        <div class="jtitle">📋 Resumen jornada ${s.matchday}</div>
        <div class="jrow"><span class="jlabel">Resultado</span><span class="jvalue ${cls}">${s.isHome?game.club.name+' '+s.gf+'-'+s.gc+' '+s.opponent:s.opponent+' '+s.gc+'-'+s.gf+' '+game.club.name}</span></div>
        <div class="jrow"><span class="jlabel">Posición</span><span class="jvalue">${s.position}º</span></div>
        <div class="jrow"><span class="jlabel">Goles</span><span class="jvalue">${s.gf}</span></div>
        <div class="jrow"><span class="jlabel">Ingresos taquilla</span><span class="jvalue money">+${fmtMoney(game.lastTicketIncome||0)}</span></div>
        <div class="jrow"><span class="jlabel">Patrocinadores</span><span class="jvalue money">+${fmtMoney(game.lastSponsorIncome||0)}</span></div>
      </div>`;
  }

  if(game.lastNarration){
    const n = game.lastNarration;
    const cls = n.res === 'win' ? 'win' : n.res === 'draw' ? 'draw' : 'loss';
    html += `
      <div class="match-narration ${cls}">
        <div class="mhead">
          <div class="mteams">${n.isHome ? game.club.name+' vs '+n.opponent : n.opponent+' vs '+game.club.name}</div>
          <div class="mscore">${n.isHome ? n.gf+'-'+n.gc : n.gc+'-'+n.gf}</div>
        </div>
        ${n.events.map(e=>`<div class="mevent"><span class="mmin">${e.min}'</span><span class="mico">${e.icon}</span><span class="mtxt">${e.text}</span></div>`).join('')}
      </div>`;
  }

  el.innerHTML = html;
}

function renderStartDecision(){
  const sNeg = computeSuccess('negotiation', 55);
  const sFin = computeSuccess('finance', 55);
  const sMot = computeSuccess('motivation', 55);
  const cannotVeteran = game.clubBudget < 10000;
  const cannotFacilities = game.clubBudget < 15000;
  const cannotAssistant = game.clubBudget < 10000;
  return `
    <div class="event-card critical">
      <div class="etitle">🏁 PRETEMPORADA · TEMPORADA ${game.season}</div>
      <div class="edesc">El presidente te cita en su despacho. Cada decisión tiene un coste oculto, un riesgo y consecuencias que se verán durante la temporada o en las próximas.</div>
      <div class="decision-cards">
        <div class="decision-card ${cannotVeteran?'disabled':''}" onclick="doStartDecision('veteran')">
          <div class="dc-success">${sNeg}%</div>
          <div class="dc-ico">👴</div>
          <div class="dc-name">Fichar un veterano</div>
          <div class="dc-desc">Un jugador experimentado que puede dar equilibrio al vestuario. Su experiencia puede marcar la diferencia, pero su salario pesa.</div>
          <div class="dc-effects">
            <span class="good">+2 Negociación</span>
            <span class="good">+0.5 OVR</span>
            <span class="bad">−10K€ presupuesto</span>
            <span class="hidden-cost">Coste oculto: −3 moral juvenil y +12K€ de gasto extra en jornada 12</span>
          </div>
          <div class="dc-risk ${sNeg<40?'high':sNeg>70?'low':''}">Riesgo: ${sNeg}% éxito. Si falla, −10K€ y −3 moral</div>
        </div>
        <div class="decision-card ${cannotFacilities?'disabled':''}" onclick="doStartDecision('facilities')">
          <div class="dc-success">${sFin}%</div>
          <div class="dc-ico">🏗️</div>
          <div class="dc-name">Invertir en instalaciones</div>
          <div class="dc-desc">Mejorar el césped y el gimnasio. La mejora se notará a partir de la próxima temporada, no en esta.</div>
          <div class="dc-effects">
            <span class="good">+3 Finanzas</span>
            <span class="good">+2 Ojeo</span>
            <span class="bad">−15K€ presupuesto</span>
            <span class="hidden-cost">Coste oculto: −2 motivación esta temporada, +2 afición en jornada 15</span>
          </div>
          <div class="dc-risk ${sFin<40?'high':sFin>70?'low':''}">Riesgo: ${sFin}% éxito. Si falla, la reforma se retrasa</div>
        </div>
        <div class="decision-card ${cannotAssistant?'disabled':''}" onclick="doStartDecision('assistant')">
          <div class="dc-success">${sMot}%</div>
          <div class="dc-ico">🤝</div>
          <div class="dc-name">Contratar un asistente</div>
          <div class="dc-desc">Un segundo entrenador te cubrirá las espaldas en tus puntos débiles.</div>
          <div class="dc-effects">
            <span class="good">+8 Debilidades</span>
            <span class="good">+0.5 OVR</span>
            <span class="bad">−10K€ presupuesto</span>
            <span class="hidden-cost">Coste oculto: si no se adapta, −4 moral esta temporada</span>
          </div>
          <div class="dc-risk ${sMot<40?'high':sMot>70?'low':''}">Riesgo: ${sMot}% éxito. Si falla, −10K€ y −4 moral</div>
        </div>
        <div class="decision-card" onclick="doStartDecision('save')">
          <div class="dc-ico">💰</div>
          <div class="dc-name">Ahorrar todo</div>
          <div class="dc-desc">No gastas nada. La temporada empieza con el mismo equipo. Si los resultados no llegan, la afición protestará.</div>
          <div class="dc-effects">
            <span class="good">+5 Finanzas</span>
            <span class="neutral">+0 OVR</span>
            <span class="hidden-cost">Coste oculto: −3 afición en jornada 15 si el equipo no está en mitad alta</span>
          </div>
        </div>
      </div>
    </div>`;
}
function renderStartDecisionYouth(){
  const sSco = computeSuccess('scouting', 55);
  const sMot = computeSuccess('motivation', 55);
  return `
    <div class="event-card critical">
      <div class="etitle">🏁 PRETEMPORADA · LIGA AMISTAR</div>
      <div class="edesc">En la Liga Amistar no se fichan veteranos. Elige cómo preparar a los más jóvenes. Cada decisión tiene consecuencias.</div>
      <div class="decision-cards">
        <div class="decision-card" onclick="doStartDecision('youth_focus')">
          <div class="dc-success">${sSco}%</div>
          <div class="dc-ico">🌱</div>
          <div class="dc-name">Enfoque en cantera</div>
          <div class="dc-desc">Trabajar con los juveniles. Puede salir un crack.</div>
          <div class="dc-effects">
            <span class="good">+4 Ojeo</span>
            <span class="good">+2 Motivación</span>
            <span class="good">+0.5 OVR</span>
            <span class="hidden-cost">Coste oculto: +1 juvenil de calidad extra el próximo verano si sale bien</span>
          </div>
          <div class="dc-risk ${sSco<40?'high':sSco>70?'low':''}">Riesgo: ${sSco}% éxito. Si falla, +2 Ojeo y −2 moral</div>
        </div>
        <div class="decision-card" onclick="doStartDecision('youth_tactics')">
          <div class="dc-ico">📋</div>
          <div class="dc-name">Enfoque táctico</div>
          <div class="dc-desc">Pizarra y más pizarra. Formar a los jóvenes en tu idea.</div>
          <div class="dc-effects">
            <span class="good">+4 Táctica</span>
            <span class="good">+2 Finanzas</span>
            <span class="good">+0.5 OVR</span>
            <span class="hidden-cost">Coste oculto: −2 afición hasta jornada 10</span>
          </div>
        </div>
        <div class="decision-card" onclick="doStartDecision('youth_physical')">
          <div class="dc-success">${sMot}%</div>
          <div class="dc-ico">💪</div>
          <div class="dc-name">Enfoque físico</div>
          <div class="dc-desc">Preparación física intensa. A veces demasiado intensa.</div>
          <div class="dc-effects">
            <span class="good">+4 Motivación</span>
            <span class="good">+2 Negociación</span>
            <span class="good">+0.5 OVR</span>
            <span class="hidden-cost">Coste oculto: 25% de lesionar un juvenil en jornada 8</span>
          </div>
          <div class="dc-risk ${sMot<40?'high':sMot>70?'low':''}">Riesgo: ${sMot}% éxito. Si falla, −5 moral y lesión</div>
        </div>
        <div class="decision-card" onclick="doStartDecision('youth_rest')">
          <div class="dc-ico">😴</div>
          <div class="dc-name">Ahorrar esfuerzos</div>
          <div class="dc-desc">Temporada tranquila. Los juveniles juegan sin presión.</div>
          <div class="dc-effects">
            <span class="good">+5 Finanzas</span>
            <span class="neutral">+0 OVR</span>
            <span class="hidden-cost">Coste oculto: −2 OVR juvenil en el próximo mercado</span>
          </div>
        </div>
      </div>
    </div>`;
}
function renderTacticsSelector(){
  const pitchMap = {
    '442': '⚪⚪\n⚪⚪⚪⚪\n⚪⚪⚪⚪\n  ⚪⚪',
    '433': '⚪⚪⚪\n⚪⚪⚪\n⚪⚪⚪⚪\n  ⚪',
    '352': '⚪⚪\n⚪⚪⚪⚪⚪\n⚪⚪⚪\n ⚪⚪',
    '541': '  ⚪\n⚪⚪⚪⚪⚪\n⚪⚪⚪⚪\n ⚪⚪'
  };
  return `<div class="card">
    <h2>⚙️ TÁCTICA</h2>
    <p class="muted" style="margin-bottom:8px">Elige formación y estilo antes de cada partido.</p>
    <div class="tactics-grid">
      ${FORMATIONS.map(f=>{
        const atk = Math.round((f.atk-1)*100);
        const def = Math.round((f.def-1)*100);
        return `<div class="tactic-card ${game.formation===f.id?'selected':''}" onclick="setFormation('${f.id}')">
          <div class="tactic-pitch">${(pitchMap[f.id]||'').replace(/\n/g,'<br>')}</div>
          <div class="tactic-name">${f.name}</div>
          <div class="tactic-stats">
            <span class="atk">ATK ${atk>=0?'+':''}${atk}%</span>
            <span class="def">DEF ${def>=0?'+':''}${def}%</span>
          </div>
        </div>`;
      }).join('')}
    </div>
    <h3 style="margin-top:14px;font-size:.85rem;color:var(--muted);text-transform:uppercase">Estilo de juego</h3>
    <div class="style-pills">
      ${STYLES.map(s=>`<div class="style-pill ${game.style===s.id?'selected':''}" onclick="setStyle('${s.id}')">
        <div class="sp-name">${s.name}</div>
        <div class="sp-desc">${s.desc}</div>
      </div>`).join('')}
    </div>
  </div>`;
}
function setFormation(id){ game.formation = id; notify(`Formación cambiada a ${FORMATIONS.find(f=>f.id===id).name}`,'success'); renderCareer(); }
function setStyle(id){ game.style = id; notify(`Estilo cambiado a ${STYLES.find(s=>s.id===id).name}`,'success'); renderCareer(); }

function renderPressConference(){
  const pc = game.pressConference;
  if(!pc) return '';
  return `
    <div class="press-conf">
      <div class="pctitle">📰 RUEDA DE PRENSA</div>
      <div class="pcquestion">"${pc.question}"</div>
      <div class="decisions">
        <button class="decision" onclick="answerPress('confident')">
          <div class="dname">💪 Confiado: "Vamos a por todas"</div>
          <div class="deffect"><span class="good">+5 Motivación equipo</span> · <span class="bad">−2 Relación presidente</span></div>
        </button>
        <button class="decision" onclick="answerPress('humble')">
          <div class="dname">🙏 Humilde: "Respetamos al rival"</div>
          <div class="deffect"><span class="good">+3 Relación presidente</span> · <span class="good">+2 Afición</span></div>
        </button>
        <button class="decision" onclick="answerPress('deflect')">
          <div class="dname">🤐 Esquivar: "No voy a entrar"</div>
          <div class="deffect"><span class="good">Sin efectos</span></div>
        </button>
      </div>
    </div>`;
}
function renderRumor(){
  const rumor = game.rumors.find(r=>!r.resolved);
  if(!rumor) return '';
  return `
    <div class="rumor-card">
      <div class="rtitle">📰 RUMOR DE PRENSA</div>
      <div class="rtext">"${rumor.text}"</div>
      <div class="decisions">
        <button class="decision" onclick="resolveRumor(true)">
          <div class="dname">✅ Confirmar el rumor</div>
          <div class="deffect"><span class="good">+3 Reputación</span> · <span class="bad">−2 Moral equipo</span></div>
        </button>
        <button class="decision" onclick="resolveRumor(false)">
          <div class="dname">❌ Desmentir el rumor</div>
          <div class="deffect"><span class="good">+2 Relación presidente</span></div>
        </button>
      </div>
    </div>`;
}
function renderEventQueue(){
  const ev = game.eventQueue[0];
  if(!ev) return '';
  let body = '';
  if(ev.type === 'message'){
    body = `<div class="event-card">
      <div class="etitle">${ev.title || '📢 Evento'}</div>
      <div class="edesc">${ev.text}</div>
      <button class="btn full" onclick="resolveEvent()">Aceptar</button>
    </div>`;
  } else if(ev.type === 'challenge'){
    body = `<div class="event-card critical">
      <div class="etitle">🏛️ RETO</div>
      <div class="edesc">${ev.text}</div>
      <button class="btn full" onclick="resolveEvent()">Aceptar reto</button>
    </div>`;
  }
  return body;
}
function renderMidseasonEvent(){
  const events = [
    { id:'press', ico:'📰', title:'Crisis en la prensa', desc:'La prensa nacional publica que tu puesto peligra. El presidente te pide explicaciones.', choices:[
      { name:'Dar la cara', effect:'+3 reputación, −2 presidente', handler:"handleMidseason('face')" },
      { name:'Culpar al arbitraje', effect:'+2 afición, −5 presidente', handler:"handleMidseason('blame')" },
      { name:'Guardar silencio', effect:'Sin efectos', handler:"handleMidseason('silence')" }
    ]},
    { id:'crisis', ico:'⚠️', title:'Crisis en el vestuario', desc:'Dos jugadores importantes han discutido en el entrenamiento. El equipo está dividido.', choices:[
      { name:'Reunión de equipo', effect:'+5 moral, −10K€', handler:"handleMidseason('meeting')" },
      { name:'Multar a los dos', effect:'+2 disciplina, −3 moral', handler:"handleMidseason('fine')" },
      { name:'Ignorarlo', effect:'−5 moral', handler:"handleMidseason('ignore_crisis')" }
    ]},
    { id:'sponsor', ico:'🤝', title:'Oferta de patrocinador', desc:'Una marca local quiere patrocinar al club hasta final de temporada. El presidente te consulta.', choices:[
      { name:'Aceptar', effect:'+20K€, +2 reputación', handler:"handleMidseason('accept')" },
      { name:'Rechazar', effect:'+3 presidente', handler:"handleMidseason('reject')" }
    ]},
    { id:'fan', ico:'👥', title:'Protesta de la afición', desc:'Los ultras han colgado pancartas contra tu gestión. La afición está dividida.', choices:[
      { name:'Reunirte con ellos', effect:'+5 afición, −5K€', handler:"handleMidseason('meet')" },
      { name:'Ignorarlos', effect:'−3 afición', handler:"handleMidseason('ignore_fan')" }
    ]}
  ];
  const ev = events[game.matchday % events.length];
  return `
    <div class="midseason-event">
      <div class="me-title">${ev.ico} ${ev.title}</div>
      <div class="me-desc">${ev.desc}</div>
      <div class="decision-cards">
        ${ev.choices.map(c=>`<div class="decision-card" onclick="${c.handler}">
          <div class="dc-name">${c.name}</div>
          <div class="dc-effects"><span class="neutral">${c.effect}</span></div>
        </div>`).join('')}
      </div>
    </div>`;
}
function renderWinterEvent(){
  if(!game.pendingMarket){
    if(game.isYouth){
      return `
        <div class="event-card critical">
          <div class="etitle">❄️ MERCADO DE INVIERNO · CANTERA</div>
          <div class="edesc">Mitad de temporada. Los juveniles piden minutos.</div>
          <div class="decision-cards">
            <div class="decision-card" onclick="doWinterDecision('reinforce')">
              <div class="dc-ico">🌱</div>
              <div class="dc-name">Promocionar juveniles</div>
              <div class="dc-desc">Sube a 2 juveniles al primer equipo.</div>
              <div class="dc-effects"><span class="good">+2 OVR</span><span class="bad">−2 afición</span></div>
            </div>
            <div class="decision-card" onclick="doWinterDecision('sell')">
              <div class="dc-ico">💸</div>
              <div class="dc-name">Vender una promesa</div>
              <div class="dc-desc">Un club ofrece dinero por un juvenil.</div>
              <div class="dc-effects"><span class="good">+30K€</span><span class="bad">−1 OVR</span></div>
            </div>
            <div class="decision-card" onclick="doWinterDecision('keep')">
              <div class="dc-ico">🧱</div>
              <div class="dc-name">Mantener el bloque</div>
              <div class="dc-desc">No tocar nada.</div>
              <div class="dc-effects"><span class="good">+3 Motivación</span></div>
            </div>
          </div>
        </div>`;
    }
    return `
      <div class="event-card critical">
        <div class="etitle">❄️ MERCADO DE INVIERNO</div>
        <div class="edesc">Mitad de temporada. El mercado está abierto y hay decisiones que tomar.</div>
        <div class="decision-cards">
          <div class="decision-card" onclick="openMarket()">
            <div class="dc-ico">🛒</div>
            <div class="dc-name">Abrir mercado</div>
            <div class="dc-desc">Fichar jugadores reales con presupuesto del club.</div>
            <div class="dc-effects"><span class="good">Fichajes</span><span class="bad">Gasta presupuesto</span></div>
          </div>
          <div class="decision-card" onclick="doWinterDecision('reinforce')">
            <div class="dc-ico">💪</div>
            <div class="dc-name">Reforzar plantilla</div>
            <div class="dc-desc">Fichaje abstracto para subir OVR.</div>
            <div class="dc-effects"><span class="good">+0.5 OVR</span><span class="bad">−20K€</span><span class="hidden-cost">−2 afición si no juega</span></div>
          </div>
          <div class="decision-card" onclick="doWinterDecision('sell')">
            <div class="dc-ico">💸</div>
            <div class="dc-name">Vender mejor jugador</div>
            <div class="dc-desc">Sacar dinero fresco a cambio de perder calidad.</div>
            <div class="dc-effects"><span class="good">+30K€</span><span class="bad">−0.5 OVR</span><span class="hidden-cost">−5 presidente, −4 afición</span></div>
          </div>
          <div class="decision-card" onclick="doWinterDecision('keep')">
            <div class="dc-ico">🧱</div>
            <div class="dc-name">Mantener bloque</div>
            <div class="dc-desc">Confiar en lo que hay.</div>
            <div class="dc-effects"><span class="good">+3 Motivación</span><span class="good">+0.25 OVR</span></div>
          </div>
        </div>
      </div>`;
  }
  return renderMarket();
}
function openMarket(){ game.pendingMarket = true; renderCareer(); }
function generateMarketPlayers(){
  const players = [];
  const usedNames = new Set();
  const level = game.league ? getLeagueLevel(game.league.id) : 1;
  const mods = getDifficultyMods();
  for(let i=0;i<5;i++){
    let name;
    let guard = 0;
    do { name = randomName(); guard++; } while(usedNames.has(name) && guard<20);
    usedNames.add(name);
    const pos = pick(['POR','DFC','LI','LD','MC','MP','EI','ED','DC']);
    const ovr = clamp(50 + (level*5) + randInt(-8,15), 35, 90);
    const age = randInt(19,32);
    const price = Math.round(getPlayerValue(ovr, age) * mods.marketMult);
    players.push({ name, pos, age, ovr, price });
  }
  return players;
}
function renderMarket(){
  if(!game.marketPlayers){ game.marketPlayers = generateMarketPlayers(); }
  const budget = game.clubBudget;
  let html = `
    <div class="event-card critical">
      <div class="etitle">🛒 MERCADO DE FICHAJES</div>
      <div class="edesc">Presupuesto del club: <strong style="color:var(--blue)">${fmtMoney(budget)}</strong>.</div>
      <div class="market-list">
        ${game.marketPlayers.map((p,i)=>{
          const canAfford = budget >= p.price;
          return `<div class="market-item">
            <div class="minfo">
              <div class="mname">${p.name} <span class="muted" style="font-weight:400">(${p.pos}, ${p.age} años)</span></div>
              <div class="mdetail">OVR ${p.ovr}</div>
            </div>
            <div class="mprice">${fmtMoney(p.price)}<small>${canAfford?'Disponible':'Sin presupuesto'}</small></div>
            <button class="btn tiny" ${!canAfford?'disabled':''} onclick="signPlayer(${i})">Fichar</button>
          </div>`;
        }).join('')}
      </div>
      <div style="margin-top:12px">
        <button class="btn ghost full" onclick="closeMarket()">Cerrar mercado</button>
      </div>
    </div>`;
  return html;
}
function signPlayer(idx){
  const p = game.marketPlayers[idx];
  if(!p) return;
  if(game.clubBudget < p.price){ notify('Sin presupuesto','error'); return; }
  game.clubBudget -= p.price;
  game.squad.push({ name:p.name, pos:p.pos, age:p.age, ovr:p.ovr, goals:0, assists:0, injured:0, injuryType:null, suspended:0, mood:70, contractYears:3, value:getPlayerValue(p.ovr, p.age) });
  game.ovr = clamp(game.ovr + 0.3, 10, 99);
  addLog(`🛒 Fichaste a ${p.name} (${p.pos}, OVR ${p.ovr}) por ${fmtMoney(p.price)}`);
  notify(`🛒 ${p.name} fichado`,'success');
  game.marketPlayers.splice(idx,1);
  renderCareer();
}
function closeMarket(){
  game.pendingMarket = false;
  game.seasonDecisions.winter = true;
  game.marketPlayers = null;
  addLog('🛒 Mercado de invierno cerrado');
  notify('Mercado cerrado','success');
  renderCareer();
}
function renderExternalOffer(){
  const o = game.externalOffer;
  return `
    <div class="external-offer">
      <div class="eotitle">📩 OFERTA EXTERNA</div>
      <div class="eoclub">${o.club}</div>
      <div class="eoleague">${o.league.name}</div>
      <div class="eodesc">${o.desc}</div>
      <div class="contract-info" style="margin-bottom:12px">
        <div class="contract-chip">📄 ${o.duration} temporadas</div>
        <div class="contract-chip">💰 ${fmtMoney(o.salary)}/año</div>
      </div>
      <div class="eobuttons">
        <button class="btn" style="flex:1" onclick="acceptExternalOffer()">ACEPTAR</button>
        <button class="btn ghost" style="flex:1" onclick="rejectExternalOffer()">RECHAZAR</button>
      </div>
    </div>`;
}
function renderSeasonEnd(){
  if(!game.seasonDecisions.final){
    return `
      <div class="event-card critical">
        <div class="etitle">🏁 FIN DE TEMPORADA</div>
        <div class="edesc">Temporada ${game.season} terminada. Puesto: ${getPlayerPosition()}º. Elige cómo cerrar el año. Cada decisión afecta a la próxima temporada.</div>
        <div class="decision-cards">
          <div class="decision-card" onclick="doFinalDecision('stadium')">
            <div class="dc-ico">🏟️</div>
            <div class="dc-name">Mejorar estadio</div>
            <div class="dc-desc">La afición lo notará desde el próximo partido en casa.</div>
            <div class="dc-effects"><span class="good">+5 Finanzas</span><span class="good">+5 Reputación</span><span class="bad">−20K€</span><span class="hidden-cost">+3 afición la próxima temporada</span></div>
          </div>
          <div class="decision-card" onclick="doFinalDecision('squad')">
            <div class="dc-ico">👥</div>
            <div class="dc-name">Mejorar plantilla</div>
            <div class="dc-desc">Reforzar el equipo de cara al verano.</div>
            <div class="dc-effects"><span class="good">+3 Táctica</span><span class="good">+0.5 OVR</span><span class="bad">−30K€</span></div>
          </div>
          <div class="decision-card" onclick="doFinalDecision('staff')">
            <div class="dc-ico">📚</div>
            <div class="dc-name">Formación cuerpo técnico</div>
            <div class="dc-desc">Mejorar los atributos de cara a la próxima temporada.</div>
            <div class="dc-effects"><span class="good">+2 a todos los atributos</span><span class="good">+1 OVR</span><span class="bad">−40K€</span><span class="hidden-cost">+1 afición la próxima temporada</span></div>
          </div>
        </div>
      </div>`;
  }
  return renderSeasonSummary();
}
function renderPostcard(){
  const p = game.lastPostcard;
  if(!p) return '';
  return `
    <div class="season-postcard">
      <div class="pc-header">
        <div class="pc-title">📸 POSTAL DE TEMPORADA</div>
        <div class="pc-season">T${p.season} · ${p.club}</div>
      </div>
      <div class="pc-club">${p.club}</div>
      <div class="pc-league">${p.league}</div>
      <div class="pc-stats">
        <div class="pc-stat"><div class="v">${p.position}º</div><div class="l">Posición</div></div>
        <div class="pc-stat"><div class="v">${p.ovrBefore}</div><div class="l">OVR inicio</div></div>
        <div class="pc-stat"><div class="v">${p.ovrAfter}</div><div class="l">OVR final</div></div>
        <div class="pc-stat"><div class="v">+${p.gain}</div><div class="l">Subida</div></div>
      </div>
      <div class="pc-quote">"${p.quote}"</div>
      <div style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn" style="flex:1" onclick="closePostcard()">CONTINUAR</button>
        <button class="btn ghost" style="flex:1" onclick="copyPostcard()">COPIAR RESUMEN</button>
      </div>
    </div>
    <div class="event-card" style="border-color:${p.gain>0?'var(--neon)':'var(--orange)'}">
      <div class="etitle">🏁 RESUMEN TEMPORADA ${p.season}</div>
      <div style="text-align:center;margin:12px 0">
        <div style="font-size:1.1rem;font-weight:800;color:var(--neon);margin-bottom:8px">${p.outcome}</div>
        <div class="muted">Posición final: ${p.position}º</div>
      </div>
    </div>`;
}
function renderElection(){
  const myClub = game.presidentClub;
  const myShares = game.clubShares[myClub] || 0;
  const campaign = game.electionCampaign || 0;
  const bonus = (game.presidentRelation>50?10:0) + (game.fanHappiness>50?10:0) + (game.activeObjective?.met?15:0);
  const myVotes = myShares + campaign + bonus;
  if(!game.electionRivalVotes) game.electionRivalVotes = randInt(25, 55);
  const rivalVotes = game.electionRivalVotes;
  const totalVotes = Math.max(1, myVotes + rivalVotes);
  const myPct = Math.round((myVotes / totalVotes) * 100);
  const rivalPct = 100 - myPct;
  return `
    <div class="election-panel">
      <div class="etitle" style="color:var(--blue);text-align:center;font-weight:900;font-size:1.05rem;margin-bottom:6px">🗳️ ELECCIONES · ${myClub}</div>
      <p class="muted" style="text-align:center;margin-bottom:12px">1 acción = 1 voto. Tienes ${myShares}% de acciones. Invierte en campaña para convencer a los accionistas.</p>
      <div class="election-bars">
        <div class="election-bar-row">
          <div class="eb-head"><span style="color:var(--neon)">Tú (${myVotes} votos)</span><span style="color:var(--red)">Rival (${rivalVotes} votos)</span></div>
          <div class="eb-track">
            <div class="eb-you" style="width:${myPct}%"></div>
            <div class="eb-rival" style="width:${rivalPct}%"></div>
          </div>
        </div>
      </div>
      <div class="campaign-cards">
        <div class="campaign-card" onclick="investCampaign(10000)">
          <div class="cc-ico">📢</div>
          <div class="cc-name">Campaña pequeña</div>
          <div class="cc-cost">10K€</div>
          <div class="cc-votes">+5 votos</div>
        </div>
        <div class="campaign-card" onclick="investCampaign(30000)">
          <div class="cc-ico">📣</div>
          <div class="cc-name">Campaña mediana</div>
          <div class="cc-cost">30K€</div>
          <div class="cc-votes">+15 votos</div>
        </div>
        <div class="campaign-card" onclick="investCampaign(60000)">
          <div class="cc-ico">📺</div>
          <div class="cc-name">Campaña grande</div>
          <div class="cc-cost">60K€</div>
          <div class="cc-votes">+30 votos</div>
        </div>
      </div>
      <button class="btn full" onclick="resolveElection()">🗳️ IR A LAS URNAS (${myVotes} vs ${rivalVotes})</button>
    </div>`;
}
function investCampaign(cost){
  if(game.personalMoney < cost){ notify('Sin dinero','error'); return; }
  game.personalMoney -= cost;
  const votes = cost/2000;
  game.electionCampaign = (game.electionCampaign||0) + votes;
  notify(`📢 +${votes} votos de campaña`,'money');
  renderCareer();
}
function resolveElection(){
  const myClub = game.presidentClub;
  const myShares = game.clubShares[myClub] || 0;
  const campaign = game.electionCampaign || 0;
  let bonus = 0;
  if(game.presidentRelation > 50) bonus += 10;
  if(game.fanHappiness > 50) bonus += 10;
  if(game.activeObjective && game.activeObjective.met) bonus += 15;
  const totalMyVotes = myShares + campaign + bonus;
  const rivalVotes = game.electionRivalVotes || randInt(25, 55);
  if(totalMyVotes >= rivalVotes){
    notify(`🗳️ ¡Ganas las elecciones con ${totalMyVotes} votos vs ${rivalVotes}!`,'success');
    addLog(`🗳️ Elecciones: ganas ${totalMyVotes} vs ${rivalVotes}`);
  } else {
    game.presidency[myClub] = false;
    game.isPresident = false;
    game.presidentClub = null;
    notify(`🗳️ Pierdes las elecciones (${totalMyVotes} vs ${rivalVotes}). Conservas tus acciones.`,'error');
    addLog(`🗳️ Elecciones: pierdes ${totalMyVotes} vs ${rivalVotes}. Conservas acciones.`);
  }
  game.electionPending = false;
  game.electionCampaign = 0;
  game.electionRivalVotes = null;
  renderCareer();
}
function renderRenewal(){
  if(game.isPresident){
    game.pendingRenewal = false;
    return `<div class="renewal-card" style="border-color:var(--purple)">
      <div class="rtitle" style="color:var(--purple)">👑 ERES EL PRESIDENTE</div>
      <div class="rdesc">Como presidente no necesitas renovar. Tú decides quién entrena.</div>
      <button class="btn purple full" onclick="continueAsPresident()">CONTINUAR</button>
    </div>`;
  }
  const pos = getPlayerPosition();
  const total = game.leagueTable.length;
  const performance = (pos === 1 ? 100 : pos <= 3 ? 80 : pos <= 6 ? 60 : pos <= total-3 ? 40 : 20);
  const score = (performance * 0.5) + (game.presidentRelation * 0.3) + (game.teamSpirit * 0.2);
  const renew = score >= 45;
  const offerBetter = score >= 70;
  if(!renew){
    game.pendingRenewal = false;
    const severance = calculateSeverance();
    return `
      <div class="renewal-card" style="border-color:var(--red)">
        <div class="rtitle" style="color:var(--red)">📄 EL CLUB NO TE RENUEVA</div>
        <div class="rdesc">
          El ${game.club.name} no renueva tu contrato.<br>
          ${severance > 0 ? `💼 Indemnización: <strong style="color:var(--yellow)">${fmtMoney(severance)}</strong>` : ''}
        </div>
        <button class="btn full" onclick="goToOffers()">BUSCAR NUEVO CLUB</button>
      </div>`;
  }
  const lifestyleBonus = game.lifestyleLevel >= 3 ? (game.lifestyleLevel === 3 ? 0.05 : 0.10) : 0;
  let salaryOffer = Math.round(game.stats.salary * (offerBetter ? 1.3 : 1.0) * (1 + lifestyleBonus));
  const maxSal = getMaxSalaryForClub(game.club.name);
  if(salaryOffer > maxSal) salaryOffer = maxSal;
  const durationOffer = offerBetter ? 3 : 2;
  return `
    <div class="renewal-card">
      <div class="rtitle">📄 EL CLUB TE OFRECE RENOVAR</div>
      <div class="rdesc">El ${game.club.name} está ${offerBetter?'encantado':'satisfecho'}.</div>
      <div class="contract-info" style="justify-content:center;margin-bottom:16px">
        <div class="contract-chip">📄 ${durationOffer} temporadas</div>
        <div class="contract-chip">💰 ${fmtMoney(salaryOffer)}/año</div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn" style="flex:1" onclick="acceptRenewal(${salaryOffer},${durationOffer})">ACEPTAR</button>
        <button class="btn ghost" style="flex:1" onclick="goToOffers()">VER OTRAS OFERTAS</button>
      </div>
    </div>`;
}
function calculateSeverance(){
  let base = 0;
  if(game.insurance === 1) base = game.stats.salary;
  else if(game.insurance === 2) base = game.stats.salary * 2;
  return base;
}
function acceptRenewal(salary, duration){
  game.stats.salary = salary;
  game.contractRemaining = duration;
  game.contractTotal = duration;
  game.pendingRenewal = false;
  addLog(`📄 Renovaste con ${game.club.name} por ${duration} temporada(s), salario ${fmtMoney(salary)}/año`);
  notify('¡Renovación aceptada!','success');
  renderCareer();
}
function goToOffers(){
  const severance = calculateSeverance();
  if(severance > 0){ game.personalMoney += severance; addLog(`💼 Indemnización: ${fmtMoney(severance)}`); notify(`💼 Indemnización: ${fmtMoney(severance)}`,'money'); }
  game.pendingRenewal = false;
  showScreen('offers');
}
function continueAsPresident(){ game.pendingRenewal = false; renderCareer(); }