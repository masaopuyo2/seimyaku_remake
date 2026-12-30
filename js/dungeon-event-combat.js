/* Original species and combat rules, with separate encounter selection for R18 floor events. */
window.DungeonEventCombat = (() => {
  'use strict';
  const {SPECIES,RANKS,SIZES}=window.BattleData;
  const ssRank=RANKS.indexOf('SS');
  const xSize=SIZES.indexOf('X');
  const eRank=RANKS.indexOf('E'), dRank=RANKS.indexOf('D');
  const kinds=new Set(['nest','master','ancient','giant','elite','den']);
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
    if(Object.hasOwn(value,'tuningRev')){
      if(!Retune.special(value.kind) || value.tuningRev!==2 ||
         value.set!==undefined || value.wave!==undefined)return null;
      return {kind:value.kind,seed:value.seed,tuningRev:2};
    }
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

  function validBattle(value,battle,layout,story,chosen) {
    const meta=readMeta(value);
    if(!meta || !battle || battle.kind!=='wild')return false;
    if(Retune.special(meta.kind)){
      const chart=FragmentDungeon.forBattleId(story,battle.dungeonId);
      const route=FragmentDungeon.forRecord(chart,story);
      if(!route||!DungeonEvents.eligible(route,battle.floorNumber,story,route.engine.LOOT_LAYOUT))return false;
      const expected=Retune.encounter(route,battle.floorNumber,meta,meta.tuningRev??1,Companions.formerS(battle.enemies?.[0]))?.enemies;
      return !!expected && expected.length===battle.enemies?.length &&
        expected.every((row,i)=>row.species===battle.enemies[i]?.species&&row.lv===battle.enemies[i]?.lv);
    }
    const extended=window.CampaignDungeons?.forBattleId(battle.dungeonId) ??
      chosen ?? window.ObservationRoutes?.forBattleId(battle.dungeonId);
    if(extended){
      const n=battle.floorNumber,rows=battle.enemies;
      if(!DungeonEvents.eligible(extended,n,story,extended.engine.LOOT_LAYOUT) ||
         !Array.isArray(rows) || !rows.length || rows.length>Companions.CAPACITY ||
         !rows.every(row=>row && regular(SPECIES[row.species]) && SPECIES[row.species].scout))return false;
      const slots=rows.reduce((sum,row)=>sum+SPECIES[row.species].size,0);
      if(slots>Companions.CAPACITY || (meta.kind==='master' && slots!==Companions.CAPACITY))return false;
      // The campaign save also checks that the chosen gate matches this party.
      if(extended.observation)return meta.kind==='nest' && (chosen?.door?[chosen.pools[chosen.door.index]]:[...extended.pools,...ObservationRoutes.oldRoutes[extended.sourceId-100].pools]).some(pool=>
        rows.every(row=>pool.wild.includes(row.species)));
      if(meta.kind==='giant' && (rows.length!==1 || ![2,3].includes(slots)))return false;
      const wild=extended.engine.wildPool(n);
      return rows.every(row=>wild.includes(row.species));
    }
    const chart=window.FragmentDungeon?.forBattleId(story,battle.dungeonId);
    if(chart){
      const route=FragmentDungeon.forRecord(chart,story);
      if(meta.kind!=='nest'){
        if(!fragmentAllowed(route,battle.floorNumber,meta,story))return false;
        const rows=battle.enemies;
        if(!rows?.length||!rows.every(u=>eventSpecies.some(m=>m.id===u.species)))return false;
        const size=rows.reduce((n,u)=>n+SPECIES[u.species].size,0);
        if(size>4)return false;
        if(meta.kind==='giant')return rows.length===1&&[2,3].includes(size)&&SPECIES[rows[0].species].scout;
        return meta.kind==='ancient'||size===4;
      }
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

  // Keep the former rank and rare-lead rules. Only choose a size that
  // leaves enough room for a complete team from this habitat.
  function masterTeam(def,habitat,rank,random){
    const {viable,forms}=habitat;
    const normal=viable.filter(row=>row.scout);
    const possible=[true];
    for(let n=1;n<=Companions.CAPACITY;n++)
      possible[n]=normal.some(row=>row.size<=n && possible[n-row.size]);
    const selected=[],seen=new Set();
    let free=Companions.CAPACITY;
    while(free){
      const fits=row=>row.size<=free && possible[free-row.size];
      const rare=selected.length?[]:viable.filter(row=>row.rank===rank && specialScout(row.id) && fits(row));
      let pool=rare.length && random()<.31 ? rare : normal.filter(row=>row.rank===rank && fits(row));
      if(!pool.length){
        const eligible=normal.filter(fits);
        if(!eligible.length)return [];
        const nearest=Math.min(...eligible.map(row=>Math.abs(row.rank-rank)));
        pool=eligible.filter(row=>Math.abs(row.rank-rank)===nearest);
      }
      const chosen=chooseSpecies(pool,def,forms,seen,random);
      selected.push(chosen);seen.add(chosen.id);free-=chosen.size;
    }
    return selected;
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
    const traits=Companions.traitsOf(mon,true);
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
    const rank=habitat.favored ?? clamp(Math.floor(def.id/4)+Number(meta.wave===3),0,ssRank);
    const rows=pack(def,habitat,rank,party.slots===1?1:2+Number(meta.wave===3),random,0);
    const level=clamp(Math.round(Math.max(party.level,habitat.level*.58)),1,99);
    const levels=rows.map(()=>clamp(level+Math.floor(random()*3)-1,1,99));
    const natural=rows.reduce((sum,row,i)=>sum+combatPower(Companions.enemyMonster(row.id,levels[i])),0);
    const threat=[.70,.98,1.36][meta.set-1]+.09*(meta.wave-1);
    const scale=clamp(party.power*threat/Math.max(1,natural),.08,64);
    // A few enemies can inherit a whole party's speed and damage budget.
    // Preserve the formation and its durability budget, then cap individual
    // stats relative to the living party. No extra random draws.
    const allies=Companions.activeParty(story).filter(mon=>mon.hp>0).map(mon=>Companions.battleStats(mon));
    const mean=key=>allies.reduce((sum,stats)=>sum+stats[key],0)/allies.length;
    const cap=factors=>factors[meta.set-1]+.04*(meta.wave-1);
    const offense=Math.max(mean('atk'),mean('wis'))*cap([.95,1.11,1.22]);
    const speed=mean('spd')*cap([.87,.98,1.08]);
    const defense=mean('def')*cap([1.05,1.24,1.34]);
    return rows.map((row,i)=>{
      const mon=Companions.enemyMonster(row.id,levels[i]);
      const stats=Companions.battleStats(mon,scale);
      const actions=typicalActions(Companions.traitsOf(mon,true));
      const limit=offense*(actions>=2.5?.82:actions>1?.90:1);
      return {species:row.id,lv:levels[i],scale,statMultipliers:{
        atk:Math.min(1,limit/stats.atk),wis:Math.min(1,limit/stats.wis),
        spd:Math.min(1,speed/stats.spd),def:Math.min(1,defense/stats.def)
      }};
    });
  }

  function giant(def,habitat,random) {
    const {forms,viable,level,hpScale}=habitat;
    const rank=Math.min(ssRank,tier(def)+Math.floor(random()*3));
    const size=random()<.5?2:3;
    let pool=viable.filter(row=>row.rank===rank&&row.scout&&[2,3].includes(row.size));
    if(!pool.length&&def.fx)pool=viable.filter(row=>row.scout&&[2,3].includes(row.size)&&row.rank<=rank);
    const matching=pool.filter(row=>row.size===size);
    const row=chooseSpecies(matching.length?matching:pool,def,forms,new Set(),random);
    return row?[{species:row.id,lv:clamp(level+2,1,99),scale:1,statMultipliers:{hp:hpScale*(row.size===2?3:5)}}]:[];
  }

  function nestOrMaster(def,habitat,meta,story,random) {
    const master=meta.kind==='master';
    const rank=clamp(Math.floor(def.id/4)+1,0,ssRank);
    const count=master ? 0 :
      1+Number(Companions.activeParty(story).filter(mon=>mon.hp>0).length>1&&random()<(.40+def.id*.012));
    const rows=master?masterTeam(def,habitat,rank,random):pack(def,habitat,rank,count,random,.24);
    const scale=def.id<2?.68:.94+def.id*.003;
    return rows.map(row=>({species:row.id,lv:clamp(habitat.level+2+Math.floor(random()*3)-1,1,99),scale,
      statMultipliers:{hp:habitat.hpScale}}));
  }

  function extendedEnemies(route,floor,meta,story,random){
    const def=route.definition,road=route.observation;
    const start=road?2:1,depth=(floor-start)/(def.floors-start);
    const level=def.level+Math.floor(def.levelSpan*depth);
    const favored=def.rankMin+Math.round((def.rankMax-def.rankMin)*depth);
    const pool=road?route.pools[route.door.index].wild:route.engine.wildPool(floor);
    const viable=pool.map(id=>SPECIES[id]).filter(row=>regular(row) && row.scout);
    const habitat={viable,forms:def.forms??[],level,favored};
    if(meta.kind==='ancient')return ancient(def,habitat,story,meta,random);
    const scale=road?.94+def.balanceId*.003:1.03;
    const hp=road?OriginalRoutesData.enemyHpScale[def.unlock]:1;
    const target=Math.min(def.rankMax,favored+1);
    if(meta.kind==='giant'){
      const big=viable.filter(row=>[2,3].includes(row.size));
      const row=weighted(big,row=>1/(1+Math.abs(row.rank-target)),random);
      return row?[{species:row.id,lv:clamp(level+2,1,99),scale,statMultipliers:{hp:row.size===2?3:5}}]:[];
    }
    const count=meta.kind==='nest' && Companions.activeParty(story).filter(mon=>mon.hp>0).length>1 && random()<.6?2:1;
    const rows=meta.kind==='master'?masterTeam(def,habitat,target,random):pack(def,habitat,target,count,random,0);
    if(!rows.length && viable.length && meta.kind==='nest')rows.push(pick(viable,random));
    return rows.map(row=>({species:row.id,lv:clamp(level+1+Math.floor(random()*3),1,99),scale,
      statMultipliers:{hp}}));
  }

  function fragmentAllowed(route,n,meta,s){
    if(!route||route.record.generation!==3||!DungeonEvents.eligible(route,n,s,route.engine.LOOT_LAYOUT))return false;
    const {fx,unlock}=route.definition;
    return meta.kind==='master'?!!(fx.senya||fx.ruins):!!fx.senya&&
      (meta.kind==='giant'&&unlock>=eRank||meta.kind==='ancient'&&unlock>=dRank);
  }
  function encounter(story,route,floor,event,layout=window.Mine?.LEGACY_LAYOUT ?? 4) {
    const meta=readMeta(event);
    if(Retune.special(meta?.kind)){
      if(!route?.fragment||!DungeonEvents.eligible(route,floor,story,route.engine.LOOT_LAYOUT))return null;
      return Retune.encounter(route,floor,meta);
    }
    if(route?.fragment){
      if(meta&&fragmentAllowed(route,floor,meta,story)){
        const rank=Math.min(ssRank,route.rank),def={...route.definition,unlock:rank,id:Math.max(0,(rank-1)*4)};
        const habitat={forms:[],viable:eventSpecies,level:Math.min(99,def.level+floor-1),favored:rank,hpScale:OriginalRoutesData.enemyHpScale[rank]||1};
        const random=FragmentPoints.random(meta.seed^Math.imul(meta.wave||0,0x9e3779b9));
        const enemies=meta.kind==='ancient'?ancient(def,habitat,story,meta,random):meta.kind==='giant'?giant(def,habitat,random):nestOrMaster(def,habitat,meta,story,random);
        const result={kind:'wild',name:DungeonEvents.label(meta.kind)+(meta.wave?'　'+meta.set+'組目・'+meta.wave+'戦目':''),observationHidden:true,
          dungeonId:route.sourceId,floorNumber:floor,enemies,seed:Math.floor(random()*4294967296),dungeonEvent:meta};
        return validBattle(meta,result,layout,story)?result:null;
      }
      if(meta?.kind!=='nest' || !DungeonEvents.eligible(route,floor,story,route.engine.LOOT_LAYOUT))return null;
      return route.engine.nestEncounter(floor,meta);
    }
    const def=OriginalRoutesData.dungeons[route?.sourceId];
    const extended=route?.campaign || route?.observation;
    if(!meta)return null;
    if(extended){
      if(!DungeonEvents.eligible(route,floor,story,route.engine.LOOT_LAYOUT) ||
         (route.observation && (!route.door || meta.kind!=='nest')))return null;
    }else if(!eventAllowed(def,floor,meta.kind,layout))return null;
    const depth=route.engine?.contentFloor?.(floor,layout) ?? floor;
    const habitat=extended?null:dataFor(def,depth);
    const stream={rng:(meta.seed ^ Math.imul(meta.wave??0,0x9e3779b9))>>>0};
    const random=()=>BattleCore.randomDraw(stream);
    const name=meta.kind==='ancient'?'古戦場　'+meta.set+'組目・'+meta.wave+'戦目':
      {nest:'魔物の巣',master:'モンスターマスター',giant:'巨大モンスター'}[meta.kind];
    const enemies=extended?extendedEnemies(route,floor,meta,story,random):meta.kind==='giant'?giant(def,habitat,random):
      meta.kind==='ancient'?ancient(def,habitat,story,meta,random):nestOrMaster(def,habitat,meta,story,random);
    const result={kind:'wild',name,observationHidden:true,dungeonId:route.sourceId,floorNumber:floor,enemies,
      seed:Math.floor(random()*4294967296),dungeonEvent:meta};
    return validBattle(meta,result,layout,story)?result:null;
  }

  return Object.freeze({encounter,profile,combatPower,specialScout,readMeta,validBattle});
})();
