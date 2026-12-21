/* =========================================================
   FÚTBOL GLORY v7 - 05 · Plantilla, cantera, valores realistas
   ========================================================= */

function getTeamValue(clubName){
  let hash = 0;
  for(let i=0;i<clubName.length;i++) hash = ((hash<<5)-hash)+clubName.charCodeAt(i);
  hash = Math.abs(hash);
  let level = 1;
  for(const l of LEAGUES){
    const allClubs = l.teams_by_group ? Object.values(l.teams_by_group).flat() : l.clubs;
    if(allClubs.includes(clubName)){
      level = l.level || (6 - l.id);
      break;
    }
  }
  const ranges = {
    1: { min: 2_000_000, max: 8_000_000 },
    2: { min: 8_000_000, max: 25_000_000 },
    3: { min: 25_000_000, max: 60_000_000 },
    4: { min: 60_000_000, max: 200_000_000 },
    5: { min: 200_000_000, max: 1_500_000_000 }
  };
  const r = ranges[level] || ranges[1];
  const factor = (hash % 1000) / 1000;
  const value = Math.round(r.min + (r.max - r.min) * Math.pow(factor, 1.5));
  const history = game && game.bourseHistory && game.bourseHistory[clubName];
  const histFactor = history ? 1 + (history * 0.03) : 1;
  return Math.round(value * histFactor);
}
function getSharePrice(clubName){
  return Math.round(getTeamValue(clubName) * 0.01);
}
function getPlayerValue(ovr, age){
  if(ovr < 40) return Math.round(ovr * 5_000);
  const base = Math.pow(ovr - 40, 2.2) * 3_000;
  const ageFactor = age <= 22 ? 1.6 : age <= 27 ? 1.2 : age <= 30 ? 1.0 : age <= 33 ? 0.6 : 0.25;
  return Math.round(base * ageFactor);
}

function generateSquad(){
  const squad = [];
  const usedNames = new Set();
  const level = game.league ? getLeagueLevel(game.league.id) : 1;
  const isYouth = game.isYouth || false;
  for(let i=0;i<23;i++){
    let name;
    let guard = 0;
    do { name = randomName(); guard++; } while(usedNames.has(name) && guard < 20);
    usedNames.add(name);
    const pos = POSITIONS[i] || 'MC';
    let baseOvr;
    if(isYouth) baseOvr = 30 + randInt(-5,10);
    else baseOvr = 40 + (level * 6) + randInt(-8,12);
    baseOvr = clamp(baseOvr, 25, 95);
    const age = randInt(17,34);
    squad.push({
      name, pos, age, ovr: baseOvr,
      goals:0, assists:0, injured:0, injuryType:null, suspended:0,
      mood: 70, contractYears: randInt(1,4), value: getPlayerValue(baseOvr, age)
    });
  }
  return squad;
}
function generateYouthProspects(){
  const prospects = [];
  const usedNames = new Set();
  const regions = Object.keys(REGIONAL_NAMES);
  for(let i=0;i<3;i++){
    let name;
    let guard = 0;
    do {
      const r = pick(regions);
      name = regionalName(r);
      guard++;
    } while(usedNames.has(name) && guard<20);
    usedNames.add(name);
    const pos = pick(['POR','DFC','LI','LD','MC','MP','EI','ED','DC']);
    const ovr = clamp(35 + randInt(0,25), 30, 70);
    prospects.push({ name, pos, age:randInt(15,18), ovr, potential: clamp(ovr + randInt(5,25), 40, 90) });
  }
  game.youthProspects = prospects;
}
function getSquadStrength(){
  if(!game.squad || game.squad.length===0) return 50;
  let total = 0, count = 0;
  game.squad.forEach(p=>{
    if(p.injured>0 || p.suspended>0) return;
    const moodFactor = 0.85 + (p.mood/100)*0.3;
    total += p.ovr * moodFactor; count++;
  });
  return count > 0 ? total / count : 40;
}