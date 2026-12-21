/* =========================================================
   FÚTBOL GLORY v7 - 18 · Historial, Estadísticas, logros y log
   ========================================================= */

function renderHistoryTab(){
  const el = document.getElementById('tab-history');
  const log = [...game.log].reverse();
  let html = `<div class="card"><h2>📜 HISTORIAL</h2>`;
  if(log.length === 0) html += '<p class="muted">Sin eventos.</p>';
  log.forEach(entry=>{
    html += `<div class="log-entry"><div class="log-icon">${entry.icon||'📌'}</div><div class="log-text">${entry.text}</div><div class="log-season">${entry.season? 'T'+entry.season : ''}</div></div>`;
  });
  html += '</div>';
  el.innerHTML = html;
}

function renderStatsTab(){
  const el = document.getElementById('tab-stats');
  const s = game.stats;
  let html = `
    <div class="card">
      <h2>📊 ESTADÍSTICAS GLOBALES</h2>
      <div class="stats-grid">
        <div class="stat-box"><div class="sval">${s.seasons}</div><div class="slbl">Temporadas</div></div>
        <div class="stat-box"><div class="sval">${s.titles}</div><div class="slbl">Títulos</div></div>
        <div class="stat-box"><div class="sval">${s.cups}</div><div class="slbl">Copas</div></div>
        <div class="stat-box"><div class="sval">${s.promotions}</div><div class="slbl">Ascensos</div></div>
        <div class="stat-box"><div class="sval">${s.relegations}</div><div class="slbl">Descensos</div></div>
        <div class="stat-box"><div class="sval">${s.matches}</div><div class="slbl">Partidos</div></div>
        <div class="stat-box"><div class="sval">${s.wins}</div><div class="slbl">Victorias</div></div>
        <div class="stat-box"><div class="sval">${s.draws}</div><div class="slbl">Empates</div></div>
        <div class="stat-box"><div class="sval">${s.losses}</div><div class="slbl">Derrotas</div></div>
        <div class="stat-box"><div class="sval">${s.goalsFor}</div><div class="slbl">Goles a favor</div></div>
        <div class="stat-box"><div class="sval">${s.goalsAgainst}</div><div class="slbl">Goles en contra</div></div>
        <div class="stat-box personal"><div class="sval">${fmtMoney(s.totalSalaryEarned)}</div><div class="slbl">Salario total</div></div>
        <div class="stat-box personal"><div class="sval">${fmtMoney(game.personalMoney)}</div><div class="slbl">Dinero personal</div></div>
      </div>
    </div>
    <div class="card">
      <h2>💼 PATRIMONIO</h2>
      <div class="stats-grid">
        <div class="stat-box personal"><div class="sval">${fmtMoney(game.bank)}</div><div class="slbl">Banco</div></div>
        <div class="stat-box personal"><div class="sval">${fmtMoney(game.properties.reduce((s,p)=>s+p.income,0))}</div><div class="slbl">Renta anual</div></div>
        <div class="stat-box"><div class="sval">${Object.keys(game.clubShares).filter(k=>game.clubShares[k]>0).length}</div><div class="slbl">Clubes con acciones</div></div>
        <div class="stat-box"><div class="sval">${game.lifestyleLevel}</div><div class="slbl">Nivel de vida</div></div>
      </div>
    </div>
    <div class="card">
      <h2>🏅 LOGROS (${game.achievements.length}/${ACHIEVEMENTS.length})</h2>
      <div class="achievements-list">
        ${ACHIEVEMENTS.map(a=>{
          const unlocked = game.achievements.includes(a.id);
          return `<div class="achievement ${unlocked?'unlocked':'locked'}">
            <div class="aico">${unlocked?a.icon:'🔒'}</div>
            <div class="ainfo">
              <div class="aname">${a.name}</div>
              <div class="adesc">${a.desc}</div>
              ${a.reward ? `<div class="areward">Recompensa: ${a.reward.money>0?fmtMoney(a.reward.money)+' + ':''}${a.reward.rep>0?'+'+a.reward.rep+' reputación':''}</div>` : ''}
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>`;
  if(game.history.length > 0){
    html += `<div class="card"><h2>📅 HISTORIAL DE TEMPORADAS</h2>`;
    game.history.forEach(h=>{
      html += `<div class="log-entry">
        <div class="log-icon">${h.gain>0?'📈':'📉'}</div>
        <div class="log-text"><strong>T${h.season}</strong> · ${h.club} (${h.league}) · ${h.position}º · ${h.outcome}</div>
        <div class="log-season">OVR ${h.ovrBefore}→${h.ovrAfter}</div>
      </div>`;
    });
    html += `</div>`;
  }
  el.innerHTML = html;
}

function checkAchievements(){
  ACHIEVEMENTS.forEach(a=>{
    if(!game.achievements.includes(a.id)){
      const checks = getAchievementChecks();
      const checkFn = checks[a.id];
      if(checkFn && checkFn(game)){
        game.achievements.push(a.id);
        if(a.reward){
          if(a.reward.money>0) game.personalMoney += a.reward.money;
          if(a.reward.rep>0) game.reputation += a.reward.rep;
          if(a.reward.unique){
            if(a.reward.unique === 'ovr_plus_1'){ game.ovr = clamp(game.ovr+1, 10, 99); notify('🎁 Carta de recomendación: +1 OVR','trophy'); }
            if(a.reward.unique === 'secret_club'){ notify('🎁 Acceso a club secreto desbloqueado','trophy'); }
          }
          notify(`🏅 Logro: ${a.name} · +${fmtMoney(a.reward.money||0)} +${a.reward.rep||0} rep`,'trophy');
        } else {
          notify(`🏅 Logro: ${a.name}`,'trophy');
        }
        addLog(`🏅 Logro desbloqueado: ${a.name}`);
      }
    }
  });
}
function getAchievementChecks(){
  return {
    first_season: g => g.stats.seasons >= 1,
    first_title: g => g.stats.titles >= 1,
    first_promotion: g => g.stats.promotions >= 1,
    three_promotions: g => g.stats.promotions >= 3,
    five_titles: g => g.stats.titles >= 5,
    hundred_wins: g => g.stats.wins >= 100,
    elite_coach: g => g.ovr >= 85,
    president: g => g.isPresident,
    millionaire: g => g.personalMoney >= 1000000,
    world_class: g => g.ovr >= 99,
    first_division: g => g.league && getLeagueLevel(g.league.id) === 5,
    ten_seasons: g => g.stats.seasons >= 10,
    cup_winner: g => g.stats.cups >= 1,
    bourse_master: g => Object.keys(g.clubShares||{}).filter(k=>g.clubShares[k]>0).length >= 5,
    dual_president: g => Object.values(g.presidency||{}).filter(v=>v).length >= 2,
    cameo_season: g => g.stats.doubles >= 1,
    charity: g => g.stats.totalDonated >= 100000,
    european_champion: g => g.stats.europeanTitles >= 1,
    derby_king: g => g.stats.derbyStreak >= 3,
    youth_master: g => g.youthProspects.length >= 5
  };
}

function addLog(text){
  const icons = {'🏆':'🏆','⚽':'⚽','📩':'📩','🏁':'🏁','💰':'💰','🎬':'🎬','📚':'📚','👥':'👥','🏟️':'🏟️','💪':'💪','💸':'💸','🧱':'🧱','🎲':'🎲','🛡️':'🛡️','🔥':'🔥','👴':'👴','🏗️':'🏗️','🤝':'🤝','📈':'📈','📉':'📉','🌱':'🌱','📋':'📋','😴':'😴','🏛️':'🏛️','📄':'📄','🎓':'🎓','🏦':'🏦','🏠':'🏠','❤️':'❤️','📺':'📺','🏡':'🏡','👑':'👑','🛒':'🛒','🤕':'🤕','🟥':'🟥','🎯':'🎯','🏅':'🏅','🗳️':'🗳️','📰':'📰','🔍':'🔍','💼':'💼','💹':'💹','👔':'👔','🌍':'🌍','📢':'📢','💬':'💬'};
  let icon = '📌';
  for(const k in icons){ if(text.startsWith(k)){ icon = k; break; } }
  game.log.push({ text, icon, season:game.season });
}