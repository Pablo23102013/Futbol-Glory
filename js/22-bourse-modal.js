/* FÚTBOL GLORY v7.2 · 22 · Modal de compra de acciones tipo reloj */

let bourseModalClub = null;
let bourseModalPct = 1;
let bourseDialCleanup = null;

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* Se llama cuando el usuario pulsa "Comprar" en un club de la bolsa */
function openBourseModal(clubName) {
  if (!clubName || !game) return;
  bourseModalClub = clubName;
  bourseModalPct = 1;
  renderBourseModal();
}

/* Cierra el modal y limpia listeners globales */
function closeBourseModal() {
  if (typeof bourseDialCleanup === 'function') {
    bourseDialCleanup();
    bourseDialCleanup = null;
  }
  bourseModalClub = null;
  const m = document.getElementById('bourseModalBackdrop');
  if (m) m.remove();
}

/* Actualiza solo el estado visual del dial/coste sin recrear todo el modal */
function syncBourseModalVisuals() {
  if (!bourseModalClub || !game) return;
  const owned = game.clubShares?.[bourseModalClub] || 0;
  const maxPct = Math.max(0, 100 - owned);
  if (maxPct === 0) {
    bourseModalPct = 0;
  } else {
    bourseModalPct = clamp(bourseModalPct, 1, maxPct);
  }

  const price = typeof getSharePrice === 'function' ? getSharePrice(bourseModalClub) : 0;
  const cost = Math.round(price * bourseModalPct);
  const canAfford = maxPct > 0 && game.personalMoney >= cost;

  const R = 90;
  const CIRC = 2 * Math.PI * R;
  const offset = CIRC * (1 - bourseModalPct / 100);

  const pctEl = document.querySelector('#bourseModalBackdrop .bm-dial-pct');
  const fillEl = document.querySelector('#bourseModalBackdrop .bm-dial-fill');
  const costEl = document.querySelector('#bourseModalBackdrop .bm-cost');
  const ownedEl = document.querySelector('#bourseModalBackdrop .bm-owned');
  const btn = document.querySelector('#bourseModalBackdrop .bm-actions .btn');

  if (pctEl) pctEl.textContent = `${bourseModalPct}%`;
  if (fillEl) fillEl.setAttribute('stroke-dashoffset', String(offset));
  if (costEl) costEl.textContent = fmtMoney(cost);
  if (ownedEl) ownedEl.textContent = `Tienes ${owned}% · Máx. ${maxPct}%`;
  if (btn) {
    btn.disabled = !canAfford;
    btn.textContent = maxPct === 0
      ? '100% COMPRADO'
      : (canAfford ? `COMPRAR ${bourseModalPct}%` : 'SIN DINERO');
  }
}

/* Renderiza el modal con el dial circular */
function renderBourseModal() {
  if (!bourseModalClub || !game) return;

  if (typeof bourseDialCleanup === 'function') {
    bourseDialCleanup();
    bourseDialCleanup = null;
  }

  let bd = document.getElementById('bourseModalBackdrop');
  if (!bd) {
    bd = document.createElement('div');
    bd.id = 'bourseModalBackdrop';
    bd.className = 'bourse-modal-backdrop';
    bd.addEventListener('click', (e) => {
      if (e.target === bd) closeBourseModal();
    });
    document.body.appendChild(bd);
  }

  const owned = game.clubShares?.[bourseModalClub] || 0;
  const maxPct = Math.max(0, 100 - owned);
  bourseModalPct = maxPct === 0 ? 0 : clamp(bourseModalPct, 1, maxPct);

  const price = typeof getSharePrice === 'function' ? getSharePrice(bourseModalClub) : 0;
  const cost = Math.round(price * bourseModalPct);
  const canAfford = maxPct > 0 && game.personalMoney >= cost;
  const clubColor = (typeof CLUB_COLORS !== 'undefined' && CLUB_COLORS[bourseModalClub]) || '#00ff88';
  const leagueName = (Array.isArray(LEAGUES) ? LEAGUES : []).find((l) => {
    const all = l.teams_by_group ? Object.values(l.teams_by_group).flat() : (l.clubs || []);
    return all.includes(bourseModalClub);
  })?.name || '';

  const R = 90;
  const CIRC = 2 * Math.PI * R;
  const offset = CIRC * (1 - bourseModalPct / 100);

  bd.innerHTML = `
    <div class="bourse-modal">
      <div class="bm-head">
        <div class="bm-title">📈 COMPRAR ACCIONES</div>
        <button type="button" class="bm-close" onclick="closeBourseModal()">✕</button>
      </div>
      <div class="bm-club" style="color:${escapeHtml(clubColor)}">${escapeHtml(bourseModalClub)}</div>
      <div class="bm-league">${escapeHtml(leagueName)}</div>

      <div class="bm-dial-wrap" id="bourseDialWrap">
        <svg class="bm-dial" viewBox="0 0 220 220">
          <circle class="bm-dial-track" cx="110" cy="110" r="${R}"/>
          <circle class="bm-dial-fill" cx="110" cy="110" r="${R}"
            stroke-dasharray="${CIRC}"
            stroke-dashoffset="${offset}"/>
        </svg>
        <div class="bm-dial-center">
          <div class="bm-dial-pct">${bourseModalPct}%</div>
          <div class="bm-dial-lbl">a comprar</div>
        </div>
      </div>

      <div class="bm-quick">
        <button type="button" onclick="setBoursePct(1)">1%</button>
        <button type="button" onclick="setBoursePct(5)">5%</button>
        <button type="button" onclick="setBoursePct(10)">10%</button>
        <button type="button" onclick="setBoursePct(25)">25%</button>
        <button type="button" onclick="setBoursePct(50)">50%</button>
        <button type="button" onclick="setBoursePct(${maxPct})">MÁX ${maxPct}%</button>
      </div>

      <div class="bm-cost">${fmtMoney(cost)}</div>
      <div class="bm-owned">Tienes ${owned}% · Máx. ${maxPct}%</div>

      <div class="bm-actions">
        <button type="button" class="btn" ${!canAfford ? 'disabled' : ''} onclick="confirmBourseBuy()">
          ${maxPct === 0 ? '100% COMPRADO' : (canAfford ? `COMPRAR ${bourseModalPct}%` : 'SIN DINERO')}
        </button>
        <button type="button" class="btn ghost" onclick="closeBourseModal()">CANCELAR</button>
      </div>
    </div>
  `;

  const wrap = document.getElementById('bourseDialWrap');
  if (wrap && maxPct > 0) {
    bourseDialCleanup = attachDialEvents(wrap, maxPct);
  }
}

function setBoursePct(pct) {
  const owned = game?.clubShares?.[bourseModalClub] || 0;
  const maxPct = Math.max(0, 100 - owned);
  bourseModalPct = maxPct === 0 ? 0 : clamp(pct, 1, maxPct);
  syncBourseModalVisuals();
}

function confirmBourseBuy() {
  if (!bourseModalClub || bourseModalPct <= 0) return;
  buyShares(bourseModalClub, bourseModalPct);
  closeBourseModal();
}

/* Interacción con el dial circular; devuelve función de limpieza */
function attachDialEvents(wrap, maxPct) {
  let dragging = false;

  const update = (clientX, clientY) => {
    const rect = wrap.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    let ang = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (ang < 0) ang += 360;
    const pct = Math.round((ang / 360) * 100);
    bourseModalPct = clamp(pct, 1, maxPct);
    syncBourseModalVisuals();
  };

  const start = (e) => {
    dragging = true;
    const t = e.touches ? e.touches[0] : e;
    if (t) update(t.clientX, t.clientY);
  };

  const move = (e) => {
    if (!dragging) return;
    const t = e.touches ? e.touches[0] : e;
    if (t) update(t.clientX, t.clientY);
    if (e.cancelable) e.preventDefault();
  };

  const end = () => {
    dragging = false;
  };

  wrap.addEventListener('mousedown', start);
  wrap.addEventListener('touchstart', start, { passive: true });
  document.addEventListener('mousemove', move);
  document.addEventListener('touchmove', move, { passive: false });
  document.addEventListener('mouseup', end);
  document.addEventListener('touchend', end);

  return () => {
    dragging = false;
    wrap.removeEventListener('mousedown', start);
    wrap.removeEventListener('touchstart', start);
    document.removeEventListener('mousemove', move);
    document.removeEventListener('touchmove', move);
    document.removeEventListener('mouseup', end);
    document.removeEventListener('touchend', end);
  };
}