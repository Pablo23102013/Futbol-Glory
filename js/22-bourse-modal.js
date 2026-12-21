/* FÚTBOL GLORY v7.2 · 22 · Modal de compra de acciones tipo reloj */

let bourseModalClub = null;
let bourseModalPct = 1;

/* Se llama cuando el usuario pulsa "Comprar" en un club de la bolsa */
function openBourseModal(clubName){
  bourseModalClub = clubName;
  bourseModalPct = 1;
  renderBourseModal();
}

/* Cierra el modal */
function closeBourseModal(){
  bourseModalClub = null;
  const m = document.getElementById('bourseModalBackdrop');
  if(m) m.remove();
}

/* Renderiza el modal con el dial circular */
function renderBourseModal(){
  if(!bourseModalClub) return;
  let bd = document.getElementById('bourseModalBackdrop');
  if(!bd){
    bd = document.createElement('div');
    bd.id = 'bourseModalBackdrop';
    bd.className = 'bourse-modal-backdrop';
    bd.addEventListener('click', (e)=>{ if(e.target===bd) closeBourseModal(); });
    document.body.appendChild(bd);
  }
  const price = getSharePrice(bourseModalClub);
  const owned = game.clubShares[bourseModalClub] || 0;
  const maxPct = 100 - owned;
  if(bourseModalPct > maxPct) bourseModalPct = Math.max(1, maxPct);
  const cost = Math.round(price * bourseModalPct);
  const canAfford = game.personalMoney >= cost;
  const clubColor = CLUB_COLORS[bourseModalClub] || '#00ff88';

  // SVG dial: radio 90, circunferencia = 2*pi*90 ≈ 565.48
  const R = 90;
  const CIRC = 2 * Math.PI * R;
  const offset = CIRC * (1 - bourseModalPct / 100);

  bd.innerHTML = `
    <div class="bourse-modal">
      <div class="bm-head">
        <div class="bm-title">📈 COMPRAR ACCIONES</div>
        <button class="bm-close" onclick="closeBourseModal()">✕</button>
      </div>
      <div class="bm-club" style="color:${clubColor}">${bourseModalClub}</div>
      <div class="bm-league">${LEAGUES.find(l=>{
        const all = l.teams_by_group ? Object.values(l.teams_by_group).flat() : l.clubs;
        return all.includes(bourseModalClub);
      })?.name || ''}</div>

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
        <button onclick="setBoursePct(1)">1%</button>
        <button onclick="setBoursePct(5)">5%</button>
        <button onclick="setBoursePct(10)">10%</button>
        <button onclick="setBoursePct(25)">25%</button>
        <button onclick="setBoursePct(50)">50%</button>
        <button onclick="setBoursePct(${maxPct})">MÁX ${maxPct}%</button>
      </div>

      <div class="bm-cost">${fmtMoney(cost)}</div>
      <div class="bm-owned">Tienes ${owned}% · Máx. ${maxPct}%</div>

      <div class="bm-actions">
        <button class="btn" ${!canAfford?'disabled':''} onclick="confirmBourseBuy()">
          ${canAfford ? 'COMPRAR '+bourseModalPct+'%' : 'SIN DINERO'}
        </button>
        <button class="btn ghost" onclick="closeBourseModal()">CANCELAR</button>
      </div>
    </div>
  `;

  // Arrastrar con ratón o dedo
  const wrap = document.getElementById('bourseDialWrap');
  if(wrap) attachDialEvents(wrap, maxPct);
}

function setBoursePct(pct){
  bourseModalPct = clamp(pct, 1, 100);
  renderBourseModal();
}

function confirmBourseBuy(){
  if(!bourseModalClub) return;
  buyShares(bourseModalClub, bourseModalPct);
  closeBourseModal();
}

/* Interacción con el dial circular */
function attachDialEvents(wrap, maxPct){
  let dragging = false;
  const update = (clientX, clientY) => {
    const rect = wrap.getBoundingClientRect();
    const cx = rect.left + rect.width/2;
    const cy = rect.top + rect.height/2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    // Ángulo desde arriba (12 en punto = 0%, recorrido horario)
    let ang = Math.atan2(dy, dx) * 180 / Math.PI + 90;
    if(ang < 0) ang += 360;
    const pct = Math.round((ang / 360) * 100);
    bourseModalPct = clamp(pct, 1, maxPct);
    // Solo actualizar visualmente sin reconstruir todo
    const pctEl = wrap.querySelector('.bm-dial-pct');
    const fillEl = wrap.querySelector('.bm-dial-fill');
    const costEl = document.querySelector('.bm-cost');
    const ownedEl = document.querySelector('.bm-owned');
    const btn = document.querySelector('.bm-actions .btn');
    const price = getSharePrice(bourseModalClub);
    const cost = Math.round(price * bourseModalPct);
    if(pctEl) pctEl.textContent = bourseModalPct+'%';
    if(fillEl) fillEl.setAttribute('stroke-dashoffset', 2*Math.PI*90*(1-bourseModalPct/100));
    if(costEl) costEl.textContent = fmtMoney(cost);
    const owned = game.clubShares[bourseModalClub]||0;
    if(ownedEl) ownedEl.textContent = `Tienes ${owned}% · Máx. ${maxPct}%`;
    if(btn){
      btn.disabled = game.personalMoney < cost;
      btn.textContent = game.personalMoney>=cost ? 'COMPRAR '+bourseModalPct+'%' : 'SIN DINERO';
    }
  };
  const start = (e) => {
    dragging = true;
    const t = e.touches ? e.touches[0] : e;
    update(t.clientX, t.clientY);
  };
  const move = (e) => {
    if(!dragging) return;
    const t = e.touches ? e.touches[0] : e;
    update(t.clientX, t.clientY);
    e.preventDefault();
  };
  const end = () => { dragging = false; };

  wrap.addEventListener('mousedown', start);
  wrap.addEventListener('touchstart', start, {passive:false});
  document.addEventListener('mousemove', move);
  document.addEventListener('touchmove', move, {passive:false});
  document.addEventListener('mouseup', end);
  document.addEventListener('touchend', end);
}