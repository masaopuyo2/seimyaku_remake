// Adopt the reward revision at the entrance. No random draw runs on restore.
// XP・獲得Gの係数と種別補正切替は battle-core.js の rewardTuning。
window.BattleRewards=(()=>{
  'use strict';
  const nebula=Object.freeze({
    841:Object.freeze({hp:10,exp:2000}),
    842:Object.freeze({hp:30,exp:10000}),
    852:Object.freeze({hp:500,exp:40000})
  });
  const chance=.01, defense=3, flee=.5, shell=.1, status=.1;
  // Slots are silver, gold, crimson. Only the latest unlocked row applies.
  const bands=[
    [100,0,0], [85,15,0], [70,30,0], [50,45,5], [20,60,20], [10,50,40]
  ];
  const band=s=>s.reverseCleared?5:s.surfaceCleared?4:
    s.arenaWins>=7?3:s.arenaWins>=5?2:s.arenaWins>=3?1:0;
  const species=[841,842,852];
  // Separate entropy for reward and replacement draws. Never advance an
  // expedition, terrain, combat, scouting, book or orb random stream here.
  const draw=()=>SessionRandom.fresh()/4294967296;
  function choose(s,r) {
    const [silver,gold]=bands[band(s)], ticket=Math.floor(r()*100);
    return species[ticket<silver?0:ticket<silver+gold?1:2];
  }
  function lesson(s,run,enc){
    if(enc.r47Guide===1 || run.dungeonId==='fragment-tutorial')return true;
    const m=s.mira;
    if(!m || m.skip || !['stone','mine'].includes(m.stage))return false;
    const seen=k=>m.seen?.includes(k);
    return (!enc.dungeonId && !seen('won')) ||
      (!seen('meat') && seen(s.r47?'fight':'farewell') && enc.enemies.some(u=>BattleData.SPECIES[u.species]?.scout));
  }
  // Mark only battles on normal payout paths. Facility battles and the
  // detached post-guardian challenge never come through these entry points.
  function mark(run,enc){
    return run?.rewardRule===1 && enc && enc.rewardRule!==1 ? {...enc,rewardRule:1} : enc;
  }
  // Called exclusively with the successful return of the active engine's
  // onStep, after the normal roster and local level have already been rolled.
  function onEncounter(story,run,raw,r=draw){
    const enc=mark(run,raw);
    if(!enc || run?.rewardRule!==1 || enc.kind!=='wild'||enc.name!=='野生の魔物'||
       !enc.enemies?.length||enc.dungeonEvent||enc.eldoraTrap!=null||enc.campaignPhase||
       enc.shadowChart||enc.observationHidden||enc.wildNebula||lesson(story,run,enc)||
       (run.eldora && Eldora.wildRoll(run,enc).cursed) || r()>=chance)return enc;
    const {lv,scale}=enc.enemies[0];
    return {...enc,wildNebula:true,observationHidden:true,
      ...(run.eldora?{nebulaPower:Eldora.tier(run.eldora.opened)[1]}:{}),
      enemies:[{species:choose(story,r),lv,scale:scale??1}]};
  }
  // A rare guest is not a member of a map's species pool. Check the
  // saved local level/scale envelope instead of expanding any habitat.
  function validWild(s,run,world,route,b){
    const unit=b.enemies?.[0], n=world?.floorNumber, def=route.definition;
    if(run.rewardRule!==1 || b.rewardRule!==1 || b.wildNebula!==true ||
       b.kind!=='wild' || b.name!=='野生の魔物' || !unit || b.enemies.length!==1 ||
       unit.wildNebula!==true || !bands[band(s)][species.indexOf(unit.species)] ||
       b.dungeonEvent || b.eldora?.trap || b.eldora?.curse || b.r47Guide || b.shadowChart ||
       !(run.fights>0) || n!==b.floorNumber || (b.dungeonId??0)!==route.sourceId ||
       (b.outcome==='enemy-fled' && b.reward?.length))return false;
    const first=run.fights===1, fit=(base,scale,range=1)=>
      unit.nebulaScale===scale && Math.abs(unit.lv-base)<=range;
    if(route.fragment){
      const scaled=def.fragmentPoints!==undefined;
      return !route.record.tutorial && n<def.floors && run.expeditionSeed!==undefined &&
        fit(Math.min(99,def.level+n-1),scaled?Retune.strength(route.power).scale:1+route.rank*.024,0);
    }
    if(route.observation){
      if(n<2 || n>def.floors)return false;
      const depth=(n-2)/(def.floors-2);
      return fit(def.level+Math.floor(def.levelSpan*depth),.94+def.balanceId*.003);
    }
    if(route.campaign){
      const depth=(n-1)/Math.max(1,def.floors-1);
      return !route.stages.has(n) && fit(Math.max(1,Math.min(99,def.level+Math.floor(def.levelSpan*depth))),1.03);
    }
    const floor=route.engine.contentFloor(n,world.lootLayout);
    if(route.sourceId===0)return fit(1+Math.floor((floor-1)/2),first?.58:.68,first?0:1);
    const early=def.id<2 && (def.unlock<0 || !(s.arenaWins>=1));
    const base=OriginalRoutesData.floorLevel(def,floor);
    if(early && first && OriginalRoutesData.wildProfile(def,floor).firstWild.length)return fit(base,.58,0);
    return fit(base,early?.68:.94+def.id*.003);
  }
  return Object.freeze({nebula,chance,defense,flee,shell,status,draw,mark,onEncounter,validWild});
})();
