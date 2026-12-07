// Each item covers a band of possible recipes. Its contents are resolved only when used.
window.RecipeClueItems = Object.freeze(Object.fromEntries([
  ['recipeClueLow','Ⅰ',0,3],
  ['recipeClueMid','Ⅱ',4,6],
  ['recipeClueHigh','Ⅲ',7,9],
].map(([id,grade,minRank,maxRank])=>{
  BattleData.ITEMS[id]=Object.freeze({
    name:'配合の手がかり'+grade,icon:'▤',kind:'recipeClue',
    desc:'手持ちの仲間を片親とする特殊配合を一つ調べ、既に確認した相手を手引きに記録する。'
  });
  return [id,Object.freeze({minRank,maxRank})];
})));

// A chart records the generated dungeon and its two first-clear rewards.
window.Fragments = (() => {
  'use strict';

  const {SPECIES, ITEMS, WEAPONS, RANKS, SIZES, RECIPES} = BattleData;
  const MAX_RANK = RANKS.indexOf('SS');
  const X_SIZE = SIZES.indexOf('X');
  const TUTORIAL_ID = 'fragment-tutorial';
  const STOCK_LIMIT = 9999;
  const UINT = 4294967296;
  const TYPES = Object.freeze([
    {id:'spark',name:'煌めく',element:'dawn',theme:'sky',artId:9,label:'星灯'},
    {id:'forest',name:'森',element:'leaf',theme:'moss',artId:10,label:'樹林'},
    {id:'tide',name:'水',element:'tide',theme:'water',artId:8,label:'水洞'},
    {id:'ember',name:'炎',element:'ember',theme:'ember',artId:13,label:'火床'},
    {id:'rock',name:'岩',element:'stone',theme:'quartz',artId:11,label:'岩窟'},
    {id:'mist',name:'霧',element:'shade',theme:'night',artId:12,label:'霧洞'},
    {id:'ruins',name:'遺跡',element:'dawn',theme:'quartz',artId:19,label:'遺跡'},
    {id:'storm',name:'雷',element:'volt',theme:'sky',artId:17,label:'雷廊'},
  ].map(Object.freeze));
  const TUNING = Object.freeze([
    {id:'fragmentTuning1',name:'調律Ⅰ',unlock:2,cost:850,upOne:15,upTwo:3},
    {id:'fragmentTuning2',name:'調律Ⅱ',unlock:5,cost:2600,upOne:23,upTwo:7},
    {id:'fragmentTuning3',name:'調律Ⅲ',upOne:32,upTwo:13},
    {id:'fragmentTuning4',name:'調律Ⅳ',upOne:40,upTwo:25},
  ].map(Object.freeze));
  const byType = new Map(TYPES.map(type=>[type.id,type]));
  const byTuning = new Map(TUNING.map(tuning=>[tuning.id,tuning]));
  const recipeChildren = new Set(RECIPES.map(([, ,child])=>child));
  const eligibleSpecies = mon => Boolean(mon && mon.rank<=MAX_RANK && mon.size!==X_SIZE &&
    !mon.rewardOnly && !mon.trainingOnly && !mon.boss);
  const candidates = Object.values(SPECIES).filter(eligibleSpecies);
  const special = mon=>recipeChildren.has(mon.id) || mon.specialOnly;
  const floorCounts = [3,3,4,4,5,5,6,7,8];
  const levels = [2,5,9,13,17,22,28,36,44];
  const eggRates = [12,13,16,20,24,29,34,39,45];
  const rareRates = [24,25,26,27,28,29,30,31,32];
  const range = (value,min,max=Number.MAX_SAFE_INTEGER)=>
    Number.isSafeInteger(value) && value>=min && value<=max;
  const rankOk = rank=>range(rank,0,MAX_RANK);
  const baseRank = (first,second)=>Math.max(first,second);
  const pick = (list,random)=>list[Math.floor(random()*list.length)];
  const key = (type,rank)=>type+':'+rank;
  const unlocked = story=>Boolean(story?.flags?.audienceComplete && (story.arenaWins ?? 0)>2);
  const fresh = ()=>({version:1,nextId:1,stock:{},routes:[],pending:[]});
  const state = story=>story.fragments ??= fresh();
  const find = (story,id)=>story?.fragments?.routes.find(record=>record.id===id) ?? null;
  const tutorialDone = story=>find(story,TUTORIAL_ID)?.claimed===true;

  // Management data is separate from the chart and its generation seed.
  const chartIndex = record=>record.tutorial ? 0 : Number(record.id.slice('fragment-'.length));
  const chartNumber = record=>'#'+String(chartIndex(record)).padStart(3,'0');
  const isFavorite = (story,id)=>story?.fragments?.management?.favorites[id]===true;
  const entryCount = (story,id)=>story?.fragments?.management?.entries[id] ?? null;
  const management = story=>story.fragments.management ??= {favorites:{},entries:{}};
  function toggleFavorite(story,id){
    if(!unlocked(story) || !find(story,id))return false;
    const {favorites}=management(story);
    if(favorites[id])delete favorites[id];
    else favorites[id]=true;
    return true;
  }
  function recordEntry(story,id){
    if(!unlocked(story) || !find(story,id))return;
    const {entries}=management(story), count=entries[id] ?? 0;
    if(count<Number.MAX_SAFE_INTEGER)entries[id]=count+1;
  }

  for(const tuning of TUNING){
    ITEMS[tuning.id]=Object.freeze({
      name:tuning.name,icon:'⌁',kind:'rare',
      desc:'断片を調律する。難易度が一段上がる確率は'+tuning.upOne+'%、二段は'+tuning.upTwo+'%。',
      ...(tuning.cost ? {cost:tuning.cost,unlock:tuning.unlock} : {})
    });
  }

  function readKey(value) {
    const match=typeof value==='string' && /^([a-z]+):([0-8])$/.exec(value);
    if(!match || !byType.has(match[1]))return null;
    return {key:value,type:match[1],rank:Number(match[2])};
  }

  function gain(story,type,rank,count=1) {
    if(!unlocked(story) || !byType.has(type) || !rankOk(rank) || !range(count,1))return false;
    const ledger=state(story).stock;
    const id=key(type,rank);
    const amount=(ledger[id] ?? 0)+count;
    if(!range(amount,1))return false;
    ledger[id]=amount;
    return true;
  }

  function stock(story) {
    return Object.entries(story?.fragments?.stock ?? {}).flatMap(([id,count])=>{
      const parsed=readKey(id);
      return parsed && count>0 ? [{...parsed,count,name:byType.get(parsed.type).name}] : [];
    }).sort((a,b)=>b.rank-a.rank || TYPES.indexOf(byType.get(a.type))-TYPES.indexOf(byType.get(b.type)));
  }

  function odds(tuningId) {
    const {upOne=10,upTwo=2}=byTuning.get(tuningId) ?? {};
    return [100-upOne-upTwo,upOne,upTwo];
  }

  function rollRank(base,tuningId,roll) {
    const [normal,one]=odds(tuningId);
    return Math.min(MAX_RANK,base+(roll<normal/100?0:roll<(normal+one)/100?1:2));
  }

  function rewardRank(route) {
    const rank=route?.record?.rank ?? route?.fragmentRank ?? route?.rank ?? route?.definition?.rank ??
      route?.definition?.unlock ?? route?.unlock ?? 0;
    return Math.min(MAX_RANK,Math.max(0,rank));
  }

  function dropType(theme,random=Math.random) {
    const favored=TYPES.filter(type=>type.theme===theme);
    if(favored.length && random()<.72)return pick(favored,random).id;
    return pick(TYPES,random).id;
  }

  function seeded(seed) {
    let state=seed>>>0;
    return ()=>{
      state=(state+0x6d2b79f5)>>>0;
      let mixed=Math.imul(state^(state>>>15),state|1);
      mixed^=mixed+Math.imul(mixed^(mixed>>>7),mixed|61);
      return ((mixed^(mixed>>>14))>>>0)/UINT;
    };
  }

  function sample(pool,limit,random) {
    const stack=[...pool], result=[];
    while(result.length<limit && stack.length){
      result.push(stack.splice(Math.floor(random()*stack.length),1)[0]);
    }
    return result;
  }

  function habitat(rank,elements,random) {
    const related=mon=>elements.includes(mon.element);
    const band=candidates.filter(mon=>mon.rank===rank || mon.rank===rank-1);
    const wildlife=band.filter(mon=>!special(mon) && related(mon));
    const specialists=band.filter(mon=>special(mon) && related(mon));
    const rankLeaders=candidates.filter(mon=>mon.rank===rank && related(mon));
    const reserve=band.filter(mon=>!special(mon) && !wildlife.includes(mon));
    const taken=sample(wildlife,7,random);
    taken.push(...sample(reserve,7-taken.length,random));
    const rare=specialists.length?specialists:band.filter(special);
    taken.push(...sample(rare,2,random));
    const large=rankLeaders.filter(mon=>mon.size>=2);
    const boss=pick(large.length?large:rankLeaders.length?rankLeaders:candidates.filter(mon=>mon.rank===rank),random);
    return {pool:taken.map(mon=>mon.id),boss:boss.id};
  }

  function commonReward(rank,random) {
    const items=rank>=6?['groupElixir','elixir','royalMeat','panacea','prime','return']:
      rank>=3?['elixir','greatSalve','steak','panacea','meat','tonic','return']:
      ['salve','tonic','meat','return','greatSalve','steak'];
    // Split only this existing roll so other reward draws retain their RNG sequence.
    const clueChance=.12;
    const roll=random();
    if(roll<clueChance){
      const id=rank<3?'recipeClueLow':rank<6?'recipeClueMid':'recipeClueHigh';
      return {kind:'item',id,count:1};
    }
    const index=Math.floor((roll-clueChance)/(1-clueChance)*items.length);
    return {kind:'item',id:items[index],count:1};
  }

  function rareReward(rank,theme,random) {
    const roll=random();
    if(roll<.45)return {kind:'fragment',type:dropType(theme,random),rank,count:1};
    if(roll<.65){
      const highest=rank>=7 && random()<(rank>=8?.45:.25);
      return {kind:'item',id:TUNING[highest?3:2].id,count:1};
    }
    if(roll<.85){
      const available=Object.keys(WEAPONS).filter(id=>{
        const weapon=WEAPONS[id];
        return !weapon.rewardOnly && weapon.tier<=rank;
      });
      if(available.length)return {kind:'weapon',id:pick(available,random),count:1};
    }
    const seeds=Array.from({length:6},(_,index)=>'statSeed'+index);
    const items=rank>=5?['mirror',...seeds]:seeds;
    return {kind:'item',id:pick(items,random),count:1};
  }

  function drawReward(rank,theme,random) {
    const roll=random();
    if(roll<eggRates[rank]/100){
      return {kind:'egg',result:Eggs.roll(Eggs.drawType(rank,random),random)};
    }
    if(roll<(eggRates[rank]+rareRates[rank])/100)return rareReward(rank,theme,random);
    return commonReward(rank,random);
  }

  function landscape(parts,id,rank,tuningId,seed,tutorial=false) {
    const random=seeded(seed);
    // The stronger fragment sets the landscape. Tied fragments use a stable
    // type order and seed so swapping their positions has no effect.
    const order=[...parts].sort((a,b)=>b.rank-a.rank ||
      TYPES.indexOf(byType.get(a.type))-TYPES.indexOf(byType.get(b.type)));
    const palette=byType.get((tutorial ? order.find(row=>row.type==='forest') :
      order[0].rank===order[1].rank ? order[Math.floor(random()*2)] : order[0]).type);
    const elements=[...new Set(order.map(row=>byType.get(row.type).element))];
    // The tutorial keeps its original residents and egg while new charts use
    // the expanded species and hatching tables.
    const {pool,boss}=tutorial ? {pool:[173,681,154,144,238,201,81,675,588],boss:182} :
      habitat(rank,elements,random);
    const types=order.map(row=>row.type);
    const name=tutorial ? 'きらめきの森' : byType.get(types[0]).name+'＋'+byType.get(types[1]).name+'の'+palette.label;
    const rewards=tutorial ?
      [{kind:'fragment',type:'forest',rank:2,count:2},
        {kind:'egg',result:{type:'monster',species:299,skill:'hatchShade'}}] :
      [drawReward(rank,palette.theme,random),drawReward(rank,palette.theme,random)];
    return {
      id,name,types,sources:order.map(row=>row.rank),baseRank:order[0].rank,rank,tuning:tuningId,
      theme:palette.theme,element:palette.element,artId:palette.artId,seed,
      floors:tutorial?3:floorCounts[rank],level:levels[rank],pool:pool.filter(id=>id!==boss),
      boss,rewards,claimed:false,tutorial
    };
  }

  function tutorial(story) {
    if(!unlocked(story))return null;
    const first=find(story,TUTORIAL_ID);
    if(first)return first;
    const record=landscape([
      {type:'spark',rank:2},{type:'forest',rank:2}
    ],TUTORIAL_ID,2,null,0x2257e022,true);
    if(!record.rewards.every(validReward))return null;
    state(story).routes.push(record);
    return record;
  }

  function create(story,firstKey,secondKey,tuningId=null,random=Math.random) {
    if(!unlocked(story) || !tutorialDone(story))return null;
    const first=readKey(firstKey), second=readKey(secondKey);
    if(!first || !second)return null;
    const data=state(story);
    const firstCount=data.stock[first.key] ?? 0;
    const secondCount=data.stock[second.key] ?? 0;
    if(firstCount<(first.key===second.key?2:1) || secondCount<1 ||
      !range(data.nextId+1,2) ||
      (tuningId!==null && (!byTuning.has(tuningId) || !(story.bag[tuningId]>0))))return null;
    const rank=rollRank(baseRank(first.rank,second.rank),tuningId,random());
    const seed=Math.floor(random()*UINT);
    const record=landscape([first,second],'fragment-'+data.nextId,rank,tuningId,seed);
    if(!record.rewards.every(validReward))return null;
    for(const ingredient of [first,second]) {
      if(--data.stock[ingredient.key]===0)delete data.stock[ingredient.key];
    }
    if(tuningId!==null)story.bag[tuningId]--;
    data.nextId++;
    data.routes.push(record);
    return record;
  }

  function rewardName(reward) {
    if(reward.kind==='egg')return Eggs.types[reward.result.type].name;
    const count=reward.count>1?' ×'+reward.count:'';
    if(reward.kind==='fragment')return '星脈の断片（'+byType.get(reward.type).name+'・'+RANKS[reward.rank]+'級）'+count;
    return (reward.kind==='item'?ITEMS:WEAPONS)[reward.id].name+count;
  }
  function rewardStatus(story,record) {
    if(!record.claimed)return '未受取';
    // Legacy pending rewards do not carry their source chart's ID.
    const key=reward=>JSON.stringify([reward.kind,reward.id,reward.count,reward.type,reward.rank,
      reward.result?.type,reward.result?.species,reward.result?.skill]);
    const expected=new Set(record.rewards.map(key));
    return story.fragments?.pending.some(reward=>expected.has(key(reward))) ? '付与処理済' : '受取済';
  }

  function receive(story,reward) {
    if(reward.kind==='egg')return Boolean(Eggs.add(story,reward.result));
    if(reward.kind==='fragment')return gain(story,reward.type,reward.rank,reward.count);
    const stock=reward.kind==='item'?story.bag:story.weapons;
    const amount=(stock[reward.id] ?? 0)+reward.count;
    if(amount>STOCK_LIMIT)return false;
    stock[reward.id]=amount;
    return true;
  }

  function claim(story,id) {
    const record=find(story,id);
    if(!unlocked(story) || !record || record.claimed)return [];
    record.claimed=true;
    return record.rewards.map(reward=>{
      const name=rewardName(reward);
      if(receive(story,reward))return name;
      state(story).pending.push(reward);
      return name+'（受取待ち）';
    });
  }

  function collect(story) {
    if(!unlocked(story) || !story.fragments?.pending?.length)return [];
    const received=[];
    const data=state(story);
    data.pending=data.pending.filter(reward=>{
      if(!receive(story,reward))return true;
      received.push(rewardName(reward));
      return false;
    });
    return received;
  }

  function playable(id,min,max) {
    const mon=range(id,1) && SPECIES[id];
    return eligibleSpecies(mon) && mon.rank>=min && mon.rank<=max;
  }
  function validReward(reward) {
    if(!reward || typeof reward!=='object' || Array.isArray(reward))return false;
    if(reward.kind==='egg')return Eggs.validResult(reward.result);
    if(!range(reward.count,1,STOCK_LIMIT))return false;
    if(reward.kind==='fragment')return byType.has(reward.type) && rankOk(reward.rank);
    if(reward.kind==='item')return typeof reward.id==='string' && Object.hasOwn(ITEMS,reward.id);
    return reward.kind==='weapon' && typeof reward.id==='string' && Object.hasOwn(WEAPONS,reward.id) && !WEAPONS[reward.id].rewardOnly;
  }

  function validRecord(record,nextId) {
    if(!record || typeof record!=='object' || Array.isArray(record))return false;
    const {id,name,types,sources,baseRank,rank,tuning,seed,theme,element,artId,floors,level,pool,boss,rewards,claimed,tutorial}=record;
    const numbered=typeof id==='string' && /^fragment-([1-9][0-9]*)$/.exec(id);
    if(typeof tutorial!=='boolean' || (tutorial?id!==TUTORIAL_ID:!numbered || !range(Number(numbered[1]),1,nextId-1)))return false;
    if(typeof name!=='string' || !name || name.length>64 ||
      !Array.isArray(types) || types.length!==2 || !types.every(type=>byType.has(type)) ||
      !Array.isArray(sources) || sources.length!==2 || !sources.every(rankOk) ||
      baseRank!==Math.max(...sources) || !rankOk(rank) || rank<baseRank || rank>baseRank+2 ||
      (tuning!==null && !byTuning.has(tuning)) ||
      !range(seed,0,UINT-1) || !range(floors,2,24) || !range(level,1,99) ||
      !types.some(id=>{const type=byType.get(id);return theme===type.theme && element===type.element && artId===type.artId;}) ||
      typeof claimed!=='boolean' || !Array.isArray(rewards) || rewards.length!==2 || !rewards.every(validReward) ||
      !Array.isArray(pool) || !range(pool.length,1,12) || new Set(pool).size!==pool.length || pool.includes(boss) ||
      !pool.every(id=>playable(id,Math.max(0,rank-1),rank)) || !playable(boss,rank,rank))return false;
    return !tutorial || (rank===2 && baseRank===2 && seed===0x2257e022 && floors===3 && boss===182 &&
      tuning===null && types.includes('spark') && types.includes('forest'));
  }

  function restore(rawStory) {
    if(!Object.hasOwn(rawStory,'fragments'))return {};
    const data=rawStory.fragments;
    if(!data || data.version!==1 || !range(data.nextId,1) ||
      !data.stock || typeof data.stock!=='object' || Array.isArray(data.stock) ||
      !Object.entries(data.stock).every(([id,count])=>readKey(id) && range(count,1)) ||
      !Array.isArray(data.routes) || !data.routes.every(record=>validRecord(record,data.nextId)) ||
      new Set(data.routes.map(record=>record.id)).size!==data.routes.length ||
      !Array.isArray(data.pending) || !data.pending.every(validReward))return null;
    if(!unlocked(rawStory) && (Object.keys(data.stock).length || data.routes.length || data.pending.length))return null;
    if(data.routes.some(record=>!record.tutorial) &&
      !data.routes.some(record=>record.id===TUTORIAL_ID && record.claimed))return null;
    const fragments=JSON.parse(JSON.stringify(data));
    if(Object.hasOwn(fragments,'management')){
      const ids=new Set(fragments.routes.map(record=>record.id));
      const clean=(raw,valid)=>Object.fromEntries(Object.entries(raw ?? {}).filter(([id,value])=>ids.has(id) && valid(value)));
      const favorites=clean(fragments.management?.favorites,value=>value===true);
      const entries=clean(fragments.management?.entries,value=>range(value,1));
      fragments.management={favorites,entries};
    }
    return {fragments};
  }

  return Object.freeze({TYPES,TUNING,TUTORIAL_ID,eggRates:Object.freeze(eggRates),rareRates:Object.freeze(rareRates),
    unlocked,state,find,tutorialDone,stock,gain,key,odds,baseRank,rollRank,rewardRank,dropType,
    eligibleSpecies,tutorial,create,rewardName,claim,collect,restore,
    chartIndex,chartNumber,isFavorite,toggleFavorite,entryCount,recordEntry,rewardStatus});
})();
