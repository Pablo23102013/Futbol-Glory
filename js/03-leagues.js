/* =========================================================
   FÚTBOL GLORY v7 - 03 · Niveles jerárquicos de liga
   ========================================================= */

function getLeagueLevel(leagueId){
  const l = LEAGUES.find(x=>x.id===leagueId);
  if(!l) return 1;
  return l.level || (6 - leagueId);
}
function getLeagueByLevel(level){
  return LEAGUES.find(l=>l.level===level) || LEAGUES[LEAGUES.length-1];
}
function getLowestLeague(){
  return LEAGUES.reduce((low,l)=> (l.level||6-l.id) < (low.level||6-low.id) ? l : low, LEAGUES[0]);
}
function getHighestLeague(){
  return LEAGUES.reduce((high,l)=> (l.level||6-l.id) > (high.level||6-high.id) ? l : high, LEAGUES[0]);
}