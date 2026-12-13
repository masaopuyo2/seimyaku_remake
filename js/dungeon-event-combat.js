/* Original species and combat rules, with separate encounter selection for R18 floor events. */
window.DungeonEventCombat = (() => {
  'use strict';
  const {SPECIES,RANKS,SIZES}=window.BattleData;
  const ssRank=RANKS.indexOf('SS');
  const xSize=SIZES.indexOf('X');
  const eRank=RANKS.indexOf('E'), dRank=RANKS.indexOf('D');
  const kinds=new Set(['nest','master','ancient','giant']);
  const guardianIds=new Set(OriginalRoutesData.guardians.map(row=>row.species));
  const statWeights=Object.freeze({hp:.42,mp:.18,atk:.92,def:.80,spd:.56,wis:.82});
  const traitWeights=Object.freeze({vigor:.13,ward:.075,shell:.075,nimble:.07,keen:.06,
    conduct:.06,feral:.06,anchor:.08,lead:.045,renew:.035,giant:.10,large:.06,small:.04});
  // Explicitly selected regular variants. Guardians, prize, training and special
  // fusion lineages also have a hard exclusion in case the catalogue evolves.
  const licensed=new Set([
    17,34,51,68,102,119,136,170,187,204,221,238,255,272,289,306,
    340,374,391,408,425,442,459,476,493,510,527,544
  ]);
  const clamp=(value,lo,hi)=>Math.min(hi,Math.max(lo,value));
  const pick=(items,random)=>items[Math.floor(random()*items.length)];
  const validSeed=seed=>Number.isInteger(seed)&&seed>=0&&seed<=0xffffffff;
  const validStage=value=>Number.isInteger(value)&&value>=1&&value<=3;
  const regular=def=>Boolean(def && def.rank<=ssRank && def.size!==xSize && !def.boss && !def.rewardOnly && !def.trainingOnly &&
    !def.specialOnly && !guardianIds.has(def.id));
  const specialScout=id=>licensed.has(id) && regular(SPECIES[id]) && !SPECIES[id].scout;
  const eventSpecies=Object.values(SPECIES).filter(row=>regular(row)&&(row.scout||specialScout(row.id)));
  const tier=def=>Math.max(0,def.unlock);

  function readMeta(value) {
    if(!value || !kinds.has(value.kind) || !validSeed(value.seed))return null;
    if(value.kind==='ancient'){
      if(!validStage(value.set) || !validStage(value.wave))return null;
      return {kind:value.kind,seed:value.seed,set:value.set,wave:value.wave};
    }
    return value.set===undefined&&value.wave===undefined?{kind:value.kind,seed:value.seed}:null;
  }

  function eventAllowed(def,floor,kind,layout) {
    if(!def || !kinds.has(kind) || tier(def)<(kind==='ancient'?dRank:kind==='giant'?eRank:0))return false;
    const legacy=Number.isInteger(floor) && floor>=2 && floor%2===0 && floor<def.floors;
    const mine=window.Mine;
    if(layout!==undefined && layout<(mine?.COMPACT_LAYOUT ?? 5))return legacy;
    if(layout===undefined && legacy)return true;
    const route=window.DungeonRoutes?.forSource(def.id);
    return Boolean(route && window.DungeonEvents?.eligible(route,floor,{arenaWins:1},layout ?? mine.LOOT_LAYOUT));
  }

  function validBattle(value,battle,layout,story) {
    const meta=readMeta(value);
    if(!meta || !battle || battle.kind!=='wild')return false;
    const chart=window.FragmentDungeon?.forBattleId(story,battle.dungeonId);
    if(chart){
      const route=FragmentDungeon.forRecord(chart);
      if(meta.kind!=='nest' || !DungeonEvents.eligible(route,battle.floorNumber,story,route.engine.LOOT_LAYOUT))return false;
      const expected=route.engine.nestEncounter(battle.floorNumber,meta)?.enemies;
      return !!expected && expected.length===battle.enemies?.length &&
        expected.every((row,i)=>row.species===battle.enemies[i]?.species && FragmentDungeon.isWildSpecies(chart,row.species));
    }
    const def=OriginalRoutesData.dungeons[battle.dungeonId];
    if(!eventAllowed(def,battle.floorNumber,meta.kind,layout) || !battle.enemies?.length)return false;
    if(!battle.enemies.every(unit=>{
      const species=SPECIES[unit.species];
      return regular(species) && (species.scout || specialScout(unit.species)) &&
        OriginalRoutesData.scoutHabitatMatches(unit.species,def,battle.floorNumber);
    }))return false;
    if(meta.kind==='giant'){
      const spec=SPECIES[battle.enemies[0].species];
      if(battle.enemies.length!==1 || !spec.scout || ![2,3].includes(spec.size) ||
          spec.rank<tier(def) || spec.rank>Math.min(ssRank,tier(def)+2))return false;
    }
    return true;
  }

  function weighted(items,weight,random) {
    if(!items.length)return null;
    const weights=items.map(weight);
    let roll=random()*weights.reduce((sum,item)=>sum+item,0);
    return items.find((_,i)=>(roll-=weights[i])<0) ?? items.at(-1);
  }

  function dataFor(def,floor) {
    const [deep,shallowForms,deepForms]=OriginalRoutesData.frontHabitats[def.id];
    const forms=floor<deep?shallowForms:deepForms;
    const viable=eventSpecies.filter(row=>OriginalRoutesData.scoutHabitatMatches(row.id,def,floor));
    return {forms,viable,level:OriginalRoutesData.floorLevel(def,floor),hpScale:OriginalRoutesData.enemyHpScale[tier(def)]};
  }

  function chooseSpecies(rows,def,forms,already,random) {
    return weighted(rows,row=>(forms.includes(row.form)?3:1)*(row.element===def.element?2:1)*
      (already.has(row.id)?.24:1),random);
  }

  function pack(def,habitat,rank,count,random,firstSpecialRate) {
    const {forms,viable}=habitat;
    const already=new Set(), packed=[];
    let free=3;
    for(let index=0;index<count&&free;index++){
      const pool=viable.filter(row=>row.size<=free);
      const restricted=pool.filter(row=>row.rank===rank&&specialScout(row.id));
      let candidates=index===0 && restricted.length && random()<firstSpecialRate?restricted:
        pool.filter(row=>row.rank===rank&&row.scout);
      if(!candidates.length)candidates=pool.filter(row=>row.rank===Math.max(0,rank-1)&&row.scout);
      const row=chooseSpecies(candidates,def,forms,already,random);
      if(!row)break;
      free-=row.size;
      already.add(row.id);
      packed.push(row);
    }
    return packed;
  }

  function typicalActions(traits) {
    if(traits.includes('ai4'))return 4;
    if(traits.includes('ai34'))return 3.5;
    if(traits.includes('ai3'))return 3;
    if(traits.includes('ai23'))return 2.5;
    if(traits.includes('ai2')||traits.includes('ai13'))return 2;
    if(traits.includes('ai12'))return 1.5;
    return 1;
  }

  function combatPower(mon) {
    const stats=Companions.battleStats(mon);
    const traits=Companions.traitsOf(mon);
    const statsPower=Object.entries(statWeights).reduce((total,[stat,weight])=>total+stats[stat]*weight,0);
    const traitsPower=traits.reduce((total,trait)=>total+(traitWeights[trait]??(/^(ai|r6_)/.test(trait)?0:.045)),0);
    return statsPower*(1+traitsPower)*(1+(typicalActions(traits)-1)*.55)*
      (1+(SPECIES[mon.species].size-1)*.11);
  }

  function profile(story) {
    const party=Companions.activeParty(story).filter(mon=>mon.hp>0);
    const slots=party.reduce((sum,mon)=>sum+SPECIES[mon.species].size,0);
    const level=party.reduce((sum,mon)=>sum+mon.lv*SPECIES[mon.species].size,0)/Math.max(1,slots);
    return {power:party.reduce((sum,mon)=>sum+combatPower(mon),0),level,slots};
  }

  function ancient(def,habitat,story,meta,random) {
    const party=profile(story);
    if(!party.power)return [];
    // The same wave keeps its lineup across the three sets. The threat budget
    // rises within each set and across sets even for an unchanged party.
    const rank=clamp(Math.floor(def.id/4)+Number(meta.wave===3),0,ssRank);
    const rows=pack(def,habitat,rank,party.slots===1?1:2+Number(meta.wave===3),random,0);
    const level=clamp(Math.round(Math.max(party.level,habitat.level*.58)),1,99);
    const levels=rows.map(()=>clamp(level+Math.floor(random()*3)-1,1,99));
    const natural=rows.reduce((sum,row,i)=>sum+combatPower(Companions.enemyMonster(row.id,levels[i])),0);
    const threat=[.70,.98,1.36][meta.set-1]+.09*(meta.wave-1);
    const scale=clamp(party.power*threat/Math.max(1,natural),.08,64);
    return rows.map((row,i)=>({species:row.id,lv:levels[i],scale}));
  }

  function giant(def,habitat,random) {
    const {forms,viable,level,hpScale}=habitat;
    const rank=Math.min(ssRank,tier(def)+Math.floor(random()*3));
    const size=random()<.5?2:3;
    const pool=viable.filter(row=>row.rank===rank&&row.scout&&[2,3].includes(row.size));
    const matching=pool.filter(row=>row.size===size);
    const row=chooseSpecies(matching.length?matching:pool,def,forms,new Set(),random);
    return row?[{species:row.id,lv:clamp(level+2,1,99),scale:1,statMultipliers:{hp:hpScale*(row.size===2?3:5)}}]:[];
  }

  function nestOrMaster(def,habitat,meta,story,random) {
    const master=meta.kind==='master';
    const rank=clamp(Math.floor(def.id/4)+1,0,ssRank);
    const count=master ? 2+Number(def.id>=8&&random()<.37) :
      1+Number(Companions.activeParty(story).filter(mon=>mon.hp>0).length>1&&random()<(.40+def.id*.012));
    const rows=pack(def,habitat,rank,count,random,master?.31:.24);
    const scale=def.id<2?.68:.94+def.id*.003;
    return rows.map(row=>({species:row.id,lv:clamp(habitat.level+2+Math.floor(random()*3)-1,1,99),scale,
      statMultipliers:{hp:habitat.hpScale}}));
  }

  function encounter(story,route,floor,event,layout=window.Mine?.LEGACY_LAYOUT ?? 4) {
    const meta=readMeta(event);
    if(route?.fragment){
      if(meta?.kind!=='nest' || !DungeonEvents.eligible(route,floor,story,route.engine.LOOT_LAYOUT))return null;
      return route.engine.nestEncounter(floor,meta);
    }
    const def=OriginalRoutesData.dungeons[route?.sourceId];
    if(!meta || !eventAllowed(def,floor,meta.kind,layout))return null;
    const depth=route.engine?.contentFloor?.(floor,layout) ?? floor;
    const habitat=dataFor(def,depth);
    const stream={rng:(meta.seed ^ Math.imul(meta.wave??0,0x9e3779b9))>>>0};
    const random=()=>BattleCore.randomDraw(stream);
    const name=meta.kind==='ancient'?'古戦場　'+meta.set+'組目・'+meta.wave+'戦目':
      {nest:'魔物の巣',master:'モンスターマスター',giant:'巨大モンスター'}[meta.kind];
    const enemies=meta.kind==='giant'?giant(def,habitat,random):
      meta.kind==='ancient'?ancient(def,habitat,story,meta,random):nestOrMaster(def,habitat,meta,story,random);
    const result={kind:'wild',name,observationHidden:true,dungeonId:def.id,floorNumber:floor,enemies,
      seed:Math.floor(random()*4294967296),dungeonEvent:meta};
    return validBattle(meta,result,layout)?result:null;
  }

  return Object.freeze({encounter,profile,combatPower,specialScout,readMeta,validBattle});
})();
