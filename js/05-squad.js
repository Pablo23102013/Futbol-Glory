/* FÚTBOL GLORY v7.1 · 05 · Plantilla, cantera y valores realistas */
function getTeamValue(clubName){
  let h=0;for(let i=0;i<clubName.length;i++)h=((h<<5)-h)+clubName.charCodeAt(i);h=Math.abs(h);
  let lv=1;for(const l of LEAGUES){const all=l.teams_by_group?Object.values(l.teams_by_group).flat():l.clubs;if(all.includes(clubName)){lv=l.level||(6-l.id);break}}
  const r={1:{min:2e6,max:8e6},2:{min:8e6,max:25e6},3:{min:25e6,max:60e6},4:{min:60e6,max:200e6},5:{min:200e6,max:1.5e9}}[lv]||{min:2e6,max:8e6};
  const f=(h%1000)/1000;let v=Math.round(r.min+(r.max-r.min)*Math.pow(f,1.5));
  const hist=game&&game.bourseHistory&&game.bourseHistory[clubName];
  return Math.round(v*(hist?1+hist*0.03:1));
}
function getSharePrice(c){return Math.round(getTeamValue(c)*0.01)}
function getPlayerValue(ovr,age){
  if(ovr<40)return Math.round(ovr*5000);
  const base=Math.pow(ovr-40,2.2)*3000;
  const af=age<=22?1.6:age<=27?1.2:age<=30?1:age<=33?.6:.25;
  return Math.round(base*af);
}
function generateSquad(){
  const sq=[],used=new Set(),lv=game.league?getLeagueLevel(game.league.id):1,y=game.isYouth||false;
  for(let i=0;i<23;i++){
    let n,g=0;do{n=randomName();g++}while(used.has(n)&&g<20);used.add(n);
    const pos=POSITIONS[i]||'MC';let ovr=y?30+randInt(-5,10):40+(lv*6)+randInt(-8,12);
    ovr=clamp(ovr,25,95);const age=randInt(17,34);
    sq.push({name:n,pos,age,ovr,goals:0,assists:0,injured:0,injuryType:null,suspended:0,mood:70,contractYears:randInt(1,4),value:getPlayerValue(ovr,age)});
  }
  return sq;
}
function generateYouthProspects(){
  const pr=[],used=new Set(),regs=Object.keys(REGIONAL_NAMES);
  for(let i=0;i<3;i++){
    let n,g=0;do{n=regionalName(pick(regs));g++}while(used.has(n)&&g<20);used.add(n);
    const pos=pick(['POR','DFC','LI','LD','MC','MP','EI','ED','DC']);
    const ovr=clamp(35+randInt(0,25),30,70);
    pr.push({name:n,pos,age:randInt(15,18),ovr,potential:clamp(ovr+randInt(5,25),40,90)});
  }
  game.youthProspects=pr;
}
function getSquadStrength(){
  if(!game.squad||!game.squad.length)return 50;
  let t=0,c=0;game.squad.forEach(p=>{if(p.injured>0||p.suspended>0)return;t+=p.ovr*(0.85+(p.mood/100)*0.3);c++});
  return c?t/c:40;
}