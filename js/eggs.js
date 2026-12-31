// Eggs belong to the campaign rather than the capped item bag. Their result is
// chosen before they enter the inventory so steps and openings cannot reroll it.
window.Eggs = (() => {
  'use strict';
  const {SPECIES,RANKS,SIZES,RECIPES,SKILLS}=BattleData;
  const xSize=SIZES.indexOf('X');
  const ordinary=Object.freeze({
    monster:Object.freeze({name:'魔物の卵',steps:300,min:0,max:3,tiers:Object.freeze([90,10,0,0])}),
    giant:Object.freeze({name:'巨大な卵',steps:600,min:2,max:5,tiers:Object.freeze([30,60,10,0])}),
    calamity:Object.freeze({name:'厄災の卵',steps:1000,min:4,max:7,tiers:Object.freeze([10,30,55,5])}),
    mystic:Object.freeze({name:'神秘の卵',steps:1500,min:6,max:8,tiers:Object.freeze([0,10,40,50])}),
  });
  // The medal egg never enters an ordinary roll or a chart reward.
  const typeIds=Object.freeze(Object.keys(ordinary));
  const types=Object.freeze({...ordinary,chaos:Object.freeze({name:'混沌の卵',steps:Retune.config.steps,tiers:[0,10,40,50]}),mystery:Object.freeze({name:'？？？？の卵',steps:3000})});
  const mystery=Object.freeze({type:'mystery',species:1101,skill:null});
  // Permille within the egg category, from G through SS.
  const typeWeights=Object.freeze([
    [829,150,20,1], [799,170,30,1], [759,200,40,1], [696,240,60,4],
    [630,280,80,10], [520,320,140,20], [420,330,210,40], [310,350,270,70],
    [230,350,320,100],
  ].map(Object.freeze));
  const specialChildren=new Set(RECIPES.map(([, , child])=>child));
  const pool=Object.values(SPECIES).filter(def=>def.rank<RANKS.indexOf('★') && def.size!==xSize &&
    !def.rewardOnly && !def.trainingOnly && (specialChildren.has(def.id) || (def.scout && !def.boss)));
  const legacyPools=Object.fromEntries(Object.entries(ordinary).map(([type,def])=>[
    type,pool.filter(species=>species.rank>=def.min && species.rank<=def.max).map(species=>species.id),
  ]));
  // Preserve the ordered pre-update tables for signed inventories already on disk.
  // Retune.pool also drives encounters. Never filter it in place.
  legacyPools.chaos=Retune.pool.slice();
  const rewardChildren=new Set([848,849,850]);
  const restricted=new Set([778,779,780,808,809,845,846,847,844,851,1101,1102,1103,1235,1236,1237,1238,1239,1240,1241]);
  const eligible=id=>{
    const m=SPECIES[id];
    return m&&!m.finalBook&&!m.rewardOnly&&!m.trainingOnly&&!restricted.has(id)&&!rewardChildren.has(id);
  };
  const pools=Object.fromEntries(Object.entries(legacyPools).map(([type,list])=>[type,list.filter(eligible)]));
  const extra=Object.values(SPECIES).filter(m=>m.size===xSize&&!m.boss&&eligible(m.id)&&
    (specialChildren.has(m.id)||(m.scout&&!m.specialOnly))).map(m=>m.id).sort((a,b)=>a-b);
  pools.chaos=[...new Set([...pools.chaos,...extra])];
  // A result stored in an egg, notice, chart, pending reward or stall is final.
  // Only the two historical tables that actually contained these IDs can accept them.
  const membership=Object.fromEntries(Object.entries(pools).map(([type,list])=>{
    const ids=new Set(list);
    if(type==='mystic'||type==='chaos'){
      for(const id of rewardChildren)if(legacyPools[type].includes(id))ids.add(id);
    }
    return [type,ids];
  }));
  const empty=()=>({walking:[],waiting:[],notices:[]});
  const state=story=>story.eggs ??= empty();
  const entries=list=>Array.isArray(list)?list:[];
  const hasType=type=>typeof type==='string' && Object.hasOwn(pools,type);
  const eliteSpecies=row=>Object.hasOwn(Retune.config.eliteEggs,row.type) && pools[row.type]?.includes(row.species);
  const stepCount=value=>Number.isSafeInteger(value) && value>=0;

  function weightedIndex(weights,divisor,random) {
    let roll=Math.min(divisor-1,Math.max(0,Math.floor(random()*divisor)));
    for(let index=0;index<weights.length;index++){
      roll-=weights[index];
      if(roll<0)return index;
    }
    return 0;
  }
  const pick=(list,random)=>list[Math.min(list.length-1,Math.max(0,Math.floor(random()*list.length)))];
  function drawType(difficulty,random=Math.random) {
    const rank=typeof difficulty==='string'?RANKS.indexOf(difficulty):difficulty;
    const index=Number.isSafeInteger(rank)?Math.max(0,Math.min(rank,typeWeights.length-1)):0;
    return typeIds[weightedIndex(typeWeights[index],1000,random)];
  }
  function validResult(row) {
    if(!row || !hasType(row.type) || !membership[row.type].has(row.species) || typeof row.skill!=='string')return false;
    if(row.denPlus!==undefined&&(!['chaos','mystic'].includes(row.type)||!Number.isInteger(row.denPlus)||row.denPlus<3||row.denPlus>30))return false;
    if(row.elitePlus!==undefined&&(row.denPlus!==undefined || !Number.isInteger(row.elitePlus) ||
       row.elitePlus<3 || row.elitePlus>30 || !eliteSpecies(row)))return false;
    const tier=SKILLS[row.skill]?.eggTier;
    return Number.isSafeInteger(tier) && types[row.type].tiers[tier]>0 &&
      BattleData.EGG_SKILLS?.[tier]?.includes(row.skill)===true;
  }
  // Elite rewards are new. A previously legal species from an old egg table
  // can still hatch from that egg, but cannot arrive in this reward slot.
  const validElite=row=>validResult(row) && row.denPlus===undefined && eliteSpecies(row);
  const resultFields=({type,species,skill,denPlus,elitePlus})=>({type,species,skill,
    ...(denPlus?{denPlus}:{}),...(elitePlus?{elitePlus}:{})});

  function draw(table,type,random) {
    if(!hasType(type) || !table[type].length)return null;
    const species=pick(table[type],random);
    const tier=weightedIndex(types[type].tiers,100,random);
    const skills=BattleData.EGG_SKILLS?.[tier];
    if(!skills?.length)return null;
    return {type,species,skill:pick(skills,random)};
  }
  const roll=(type,random=Math.random)=>draw(pools,type,random);
  // Only used when reproducing an unversioned merchant offer for validation.
  function replayOldOffer(type,random){
    return (type==='mystic'||type==='chaos')&&typeof random==='function'?draw(legacyPools,type,random):null;
  }
  function add(story,result) {
    if(!story || !validResult(result))return null;
    const egg={...resultFields(result),steps:0};
    state(story).walking.push(egg);
    return egg;
  }
  const grant=(story,type,random=Math.random)=>add(story,roll(type,random));

  function grantMystery(story) {
    if(!story || story.streak?.purchased?.mystery || !SPECIES[mystery.species])return null;
    const egg={...mystery,steps:0};
    state(story).walking.push(egg);
    return egg;
  }

  function freeSpace(story) {
    return Array.isArray(story.roster) && Number.isSafeInteger(story.nextUid+1) &&
      story.roster.length<TownEconomy.capacity(story);
  }
  function admit(story,result) {
    if(!freeSpace(story))return false;
    const mon=Companions.newMonster(story.nextUid,result.species,1,result.elitePlus??result.denPlus??0);
    if(!mon)return false;
    mon.origin='egg';
    // Keep the species' native tree first. A full set moves the last school
    // into the existing reserve so the egg school remains active and usable.
    // The sealed egg hatches with the companion's own schools.
    if(result.type!=='mystery')mon.skills.splice(1,0,{id:result.skill,points:0});
    const extra=mon.skills.splice(Companions.skillCapacity(SPECIES[mon.species].size));
    if(extra.length)mon.reserveSkills=extra;
    const stats=Companions.battleStats(mon);
    mon.hp=stats.hp;
    mon.mp=stats.mp;
    story.roster.push(mon);
    story.nextUid++;
    Companions.observe(story,mon.species,true);
    return true;
  }

  function collect(story) {
    if(!story?.eggs?.waiting?.length)return [];
    const data=story.eggs, notices=[];
    let claimed=0;
    while(claimed<data.waiting.length && admit(story,data.waiting[claimed])){
      const result=data.waiting[claimed++];
      notices.push({...result,phase:'claimed'});
    }
    if(claimed){
      data.waiting=data.waiting.slice(claimed);
      for(const notice of notices)data.notices.push(notice);
    }
    return notices;
  }
  function advance(story,steps=1) {
    if(!story?.eggs?.walking?.length || !stepCount(steps) || steps===0)return [];
    const data=story.eggs, walking=[], hatched=[];
    for(const egg of data.walking){
      const remaining=types[egg.type].steps-egg.steps;
      if(steps<remaining){
        egg.steps+=steps;
        walking.push(egg);
        continue;
      }
      const result=resultFields(egg), joined=admit(story,result);
      if(!joined)data.waiting.push(result);
      hatched.push({...result,phase:joined?'joined':'waiting'});
    }
    data.walking=walking;
    for(const notice of hatched)data.notices.push(notice);
    return hatched;
  }
  const notifications=story=>story?.eggs?.notices ?? [];
  function acknowledge(story,count=notifications(story).length) {
    if(!story?.eggs || !stepCount(count))return false;
    story.eggs.notices.splice(0,count);
    return true;
  }
  function restore(raw) {
    const data=raw?.eggs;
    if(!data)return {};
    const sealed=row=>row?.type==='mystery';
    const records=['walking','waiting','notices'].flatMap(key=>entries(data[key]));
    if(records.some(row=>row?.elitePlus!==undefined&&!validResult(row)))return null;
    const special=records.filter(sealed);
    if(special.length && (!raw.streak?.purchased?.mystery ||
      special.some(row=>row.species!==mystery.species || row.skill!==null) ||
      entries(data.walking).filter(sealed).length+entries(data.waiting).filter(sealed).length>1 ||
      entries(data.walking).some(row=>sealed(row) && (!stepCount(row.steps) || row.steps>=types.mystery.steps))))return null;
    const valid=row=>sealed(row)||validResult(row);
    const walking=entries(data.walking).filter(row=>valid(row) &&
      stepCount(row.steps) && row.steps<types[row.type].steps
    ).map(row=>({...resultFields(row),steps:row.steps}));
    const waiting=entries(data.waiting).filter(valid).map(resultFields);
    const notices=entries(data.notices).filter(row=>valid(row) &&
      ['joined','waiting','claimed'].includes(row.phase)
    ).map(row=>({...resultFields(row),phase:row.phase}));
    return walking.length || waiting.length || notices.length ? {eggs:{walking,waiting,notices}} : {};
  }
  return Object.freeze({types,typeIds,typeWeights,drawType,validResult,validElite,roll,replayOldOffer,add,grant,grantMystery,advance,collect,notifications,acknowledge,restore});
})();
