/* FÚTBOL GLORY v7.1 · 03 · Jerarquía de ligas */
function getLeagueLevel(id){const l=LEAGUES.find(x=>x.id===id);return l?(l.level||(6-l.id)):1}
function getLeagueByLevel(lv){return LEAGUES.find(l=>l.level===lv)||LEAGUES[LEAGUES.length-1]}
function getLowestLeague(){return LEAGUES.reduce((lo,l)=>(l.level||6-l.id)<(lo.level||6-lo.id)?l:lo,LEAGUES[0])}
function getHighestLeague(){return LEAGUES.reduce((hi,l)=>(l.level||6-l.id)>(hi.level||6-hi.id)?l:hi,LEAGUES[0])}