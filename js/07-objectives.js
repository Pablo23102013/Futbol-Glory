/* =========================================================
   FÚTBOL GLORY v7 - 07 · Objetivos de directiva y personales
   ========================================================= */

function generateObjective(){
  const level = getLeagueLevel(game.league.id);
  const mods = getDifficultyMods();
  let obj;
  if(game.isYouth){
    obj = pick([
      { text:'Acabar entre los 3 primeros de la Liga Amistar', type:'top3', bonus:1 },
      { text:'Ganar la Liga Amistar', type:'champion', bonus:2 },
      { text:'Acabar entre los 6 primeros', type:'top6', bonus:0.5 }
    ]);
  } else {
    if(level === 5){
      obj = pick([
        { text:'Acabar entre los 4 primeros (Europa)', type:'top4', bonus:2 },
        { text:'Acabar entre los 6 primeros', type:'top6', bonus:1 },
        { text:'Mantener la categoría', type:'survive', bonus:0.5 }
      ]);
    } else if(level === 4){
      obj = pick([
        { text:'Ascender a 1ª División', type:'promote', bonus:2 },
        { text:'Clasificarse para playoff de ascenso', type:'playoff', bonus:1 },
        { text:'Acabar entre los 10 primeros', type:'top10', bonus:0.5 }
      ]);
    } else {
      obj = pick([
        { text:'Ascender de categoría', type:'promote', bonus:2 },
        { text:'Clasificarse para playoff', type:'playoff', bonus:1 },
        { text:'Acabar entre los 8 primeros', type:'top8', bonus:0.5 },
        { text:'Mantener la categoría', type:'survive', bonus:0.5 }
      ]);
    }
  }
  obj.bonus = round1(obj.bonus * mods.objectiveMult);
  game.activeObjective = { ...obj, season:game.season, met:null };
  addLog(`🎯 Objetivo de la directiva: ${obj.text}`);
}
function generatePersonalObjectives(){
  const objs = [
    { text:'Ganar 50 partidos como entrenador', type:'wins50', reward:{money:30000,rep:10}, done:false },
    { text:'Alcanzar OVR 60', type:'ovr60', reward:{money:50000,rep:15}, done:false },
    { text:'Ganar un título de liga', type:'title1', reward:{money:80000,rep:20}, done:false },
    { text:'Ser presidente de un club', type:'president', reward:{money:100000,rep:30}, done:false }
  ];
  game.personalObjectives = objs;
}
function evaluateObjective(pos, total){
  if(!game.activeObjective) return;
  const obj = game.activeObjective;
  let met = false;
  const type = obj.type;
  if(type==='top3' && pos<=3) met=true;
  if(type==='champion' && pos===1) met=true;
  if(type==='top4' && pos<=4) met=true;
  if(type==='top6' && pos<=6) met=true;
  if(type==='top8' && pos<=8) met=true;
  if(type==='top10' && pos<=10) met=true;
  if(type==='survive' && pos < total-2) met=true;
  if(type==='playoff' && pos>=3 && pos<=6) met=true;
  obj.met = met;
}