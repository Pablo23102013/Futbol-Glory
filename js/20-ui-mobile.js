/* FÚTBOL GLORY v7.1 · 20 · Menú hamburguesa móvil */
const TABS_INFO=[
  {id:'dashboard',label:'Dashboard'},
  {id:'club',label:'Club'},
  {id:'squad',label:'Plantilla'},
  {id:'vida',label:'💼 Vida'},
  {id:'bourse',label:'📈 Bolsa'},
  {id:'company',label:'🏢 Empresa'},
  {id:'league',label:'Liga'},
  {id:'cup',label:'🏆 Copa'},
  {id:'europe',label:'🌍 Europa'},
  {id:'trophies',label:'🏅 Vitrina'},
  {id:'history',label:'Historial'},
  {id:'stats',label:'Estadísticas'}
];
function toggleMobileMenu(){
  const m=document.getElementById('mobileMenu'),o=document.getElementById('mobileMenuOverlay');
  if(!m||!o)return;
  const open=!m.classList.contains('open');
  m.classList.toggle('open',open);o.classList.toggle('open',open);
  if(open)refreshMobileMenu();
}
function closeMobileMenu(){
  document.getElementById('mobileMenu')?.classList.remove('open');
  document.getElementById('mobileMenuOverlay')?.classList.remove('open');
}
function refreshMobileMenu(){
  const c=document.getElementById('mobileMenuItems');if(!c)return;
  c.innerHTML=TABS_INFO.map(t=>`<button type="button" class="mobile-menu-item ${currentTab===t.id?'active':''}" onclick="switchTab('${t.id}')">${t.label}</button>`).join('');
}