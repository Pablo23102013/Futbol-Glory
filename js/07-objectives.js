/* FÚTBOL GLORY v7.1 · 07 · Objetivos */
function generateObjective(){
  const lv=getLeagueLevel(game.league.id),m=getDifficultyMods();let obj;
  if(game.isYouth)obj=pick([{text:'Top 3 Liga Amistar',type:'top3',bonus:1},{text:'Ganar Liga Amistar',type:'champion',bonus:2},{text:'Top 6',type:'top6',bonus:.5}]);
  else if(lv===5)obj=pick([{text:'Top 4 (Europa)',type:'top4',bonus:2},{text:'Top 6',type:'top6',bonus:1},{text:'Permanecer',type:'survive',bonus:.5}]);
  else if(lv===4)obj=pick([{text:'Ascender a 1ª División',type:'promote',bonus:2},{text:'Playoff ascenso',type:'playoff',bonus:1},{text:'Top 10',type:'top10',bonus:.5}]);
  else obj=pick([{text:'Ascender',type:'promote',bonus:2},{text:'Playoff',type:'playoff',bonus:1},{text:'Top 8',type:'top8',bonus:.5},{text:'Permanecer',type:'survive',bonus:.5}]);
  obj.bonus=round1(obj.bonus*m.objectiveMult);game.activeObjective={...obj,season:game.season,met:null};
  addLog(`🎯 Objetivo: ${obj.text}`);
}
function generatePersonalObjectives(){
  game.personalObjectives=[
    {text:'Ganar 50 partidos',type:'wins50',reward:{money:30000,rep:10},done:false},
    {text:'Alcanzar OVR 60',type:'ovr60',reward:{money:50000,rep:15},done:false},
    {text:'Ganar una liga',type:'title1',reward:{money:80000,rep:20},done:false},
    {text:'Ser presidente',type:'president',reward:{money:100000,rep:30},done:false}
  ];
}
function evaluateObjective(pos,total){
  if(!game.activeObjective)return;const o=game.activeObjective;let met=false;const t=o.type;
  if(t==='top3'&&pos<=3)met=true;if(t==='champion'&&pos===1)met=true;if(t==='top4'&&pos<=4)met=true;
  if(t==='top6'&&pos<=6)met=true;if(t==='top8'&&pos<=8)met=true;if(t==='top10'&&pos<=10)met=true;
  if(t==='survive'&&pos<total-2)met=true;if(t==='playoff'&&pos>=3&&pos<=6)met=true;o.met=met;
}