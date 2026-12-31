// Each item covers a band of possible recipes. Its contents are resolved only when used.
window.RecipeClueItems = Object.freeze(Object.fromEntries([
  ['recipeClueLow','Ⅰ',0,3],
  ['recipeClueMid','Ⅱ',4,6],
  ['recipeClueHigh','Ⅲ',7,9],
].map(([id,grade,minRank,maxRank])=>{
  const ranks=BattleData.RANKS[minRank]+'〜'+BattleData.RANKS[maxRank];
  BattleData.ITEMS[id]=Object.freeze({
    name:'配合の手がかり'+grade,icon:'▤',kind:'recipeClue',
    desc:'完成先が'+ranks+'の特殊配合。出撃中か控えの仲間を片親に、相方の名前だけを1組分記録する。未遭遇でも使える。'
  });
  return [id,Object.freeze({minRank,maxRank})];
})));

// A chart records the generated dungeon and its two first-clear rewards.
window.Fragments = (() => {
  'use strict';

  const {SPECIES, ITEMS, WEAPONS, RANKS, SIZES} = BattleData;
  const points=FragmentPoints;
  const MAX_RANK = RANKS.indexOf('SS');
  const X_SIZE = SIZES.indexOf('X');
  const TUTORIAL_ID = 'fragment-tutorial';
  const STOCK_LIMIT = 9999;
  const UINT = 4294967296;
  const TYPES = Object.freeze([
    {id:'spark',name:'煌めく',element:'dawn',theme:'sky',artId:9,label:'星灯'},
    {id:'forest',name:'森',element:'leaf',theme:'moss',artId:10,label:'樹林'},
    {id:'tide',name:'水',element:'tide',theme:'water',artId:1,label:'水洞'},
    {id:'ember',name:'炎',element:'ember',theme:'ember',artId:13,label:'火床'},
    {id:'rock',name:'岩',element:'stone',theme:'quartz',artId:11,label:'岩窟'},
    {id:'mist',name:'霧',element:'shade',theme:'night',artId:12,label:'霧洞'},
    {id:'ruins',name:'遺跡',element:'dawn',theme:'quartz',artId:19,label:'遺跡'},
    {id:'storm',name:'雷',element:'volt',theme:'sky',artId:17,label:'雷廊'},
    ...[
      ['beast','獣','狐獣 煤猫 砂獣',14,'night','爪痕の洞'],
      ['dragon','竜','角竜 硝鱗',2,'ember','竜鱗の谷'],
      ['tundra','雪原','綿羊 雪毛',8,'water','白雪の原'],
      ['sky','天空','雫鳥 音翼',5,'sky','浮雲の径'],
      ['insect','蟲','殻虫 綴糸',4,'quartz','甲殻の巣'],
      ['abyss','深海','潮獣 潮甲',15,'water','深海の淵'],
      ['wildwood','樹海','芽球 灯茸 灯草',0,'moss','芽吹きの樹海'],
      ['mineral','鉱石','層岩 走晶',7,'quartz','鉱晶の脈'],
      ['darkness','暗闇','帆蝠 星眼',6,'night','夜眼の洞'],
      ['phantom','幽玄','貝霊 流霊',3,'water','幽明の浜'],
      ['sacred','神秘','天使族 炎霊族',16,'sky','天火の庭'],
      ['infernal','魔界','星魔',18,'night','魔星の門'],
    ].map(([id,name,list,artId,theme,label])=>({id,name,families:list.split(' '),artId,theme,label,element:'dawn'})),
    ...[['mugen','無窮','果てなき螺旋回廊',9,'sky'],['senya','波乱','時忘れの戦野',13,'ember'],['seiki','系譜','始祖の聖域',10,'moss']]
      .map(([id,name,label,artId,theme])=>({id,name,label,artId,theme,special:true,element:'dawn'}))
    ,{id:'eldora',name:'黄金',label:'黄金郷エルドラ',artId:17,theme:'sky',element:'dawn',special:true}
  ].map(Object.freeze));
  const NORMAL=TYPES.slice(0,8), FAMILY=TYPES.slice(8,20), SPECIAL=TYPES.slice(20,23);
  const TUNING = Object.freeze([
    {id:'fragmentTuning1',name:'調律Ⅰ',unlock:2,cost:850,upOne:15,upTwo:3},
    {id:'fragmentTuning2',name:'調律Ⅱ',unlock:5,cost:2600,upOne:23,upTwo:7},
    {id:'fragmentTuning3',name:'調律Ⅲ',upOne:32,upTwo:13},
    {id:'fragmentTuning4',name:'調律Ⅳ',upOne:40,upTwo:25},
    {id:'fragmentTuning5',name:'調律Ⅴ'},
  ].map(Object.freeze));
  const byType = new Map(TYPES.map(type=>[type.id,type]));
  const pieceName=id=>byType.get(id).name+(id==='spark'?'断片':'の断片');
  const byTuning = new Map(TUNING.map(tuning=>[tuning.id,tuning]));
  const eligibleSpecies = mon => Boolean(mon && mon.rank<=MAX_RANK && mon.size!==X_SIZE &&
    !mon.rewardOnly && !mon.trainingOnly && !mon.boss);
  const candidates = Object.values(SPECIES).filter(eligibleSpecies);
  const wildEligible=mon=>eligibleSpecies(mon) && mon.scout && !mon.specialOnly &&
    !Object.hasOwn(window.OriginalRoutesData?.localScouts ?? {},mon.id);
  const wildlife=candidates.filter(wildEligible);
  // Keep original route IDs valid, including generation 2 records.
  const originalStarBosses=[823,826,827,828,830,831,832,839,840,854,855,856,857];
  const addedStarBosses=new Set([
    800,1230,1105,   // fire
    1229,1110,       // leaf
    1231,1111,1112,  // stone
    1108,1228,       // lightning
    1109,1232,       // water
    801,1104,1113,   // light
    834,1106,1114    // shadow
  ]);
  const starBosses=[...originalStarBosses,...addedStarBosses];
  const hasAddedStarBoss=record=>record?.rank===9 && addedStarBosses.has(record.boss);
  const floorCounts = [3,3,4,4,5,5,6,7,8,9];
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
  const fresh = ()=>({version:2,nextId:1,nextPieceId:1,pieces:[],routes:[],pending:[]});
  const state = story=>story.fragments ??= fresh();
  const find = (story,id)=>Retune.gone(story,id)?null:story?.fragments?.routes.find(record=>record.id===id) ?? null;
  const tutorialDone = story=>find(story,TUTORIAL_ID)?.claimed===true;

  // Management data is separate from the chart and its generation seed.
  const chartIndex = record=>record.tutorial ? 0 : Number(record.id.slice('fragment-'.length));
  const chartNumber = record=>'#'+String(chartIndex(record)).padStart(3,'0');
  function displayName(record) {
    if(record.tutorial)return record.name;
    const materials=record.types.map(type=>byType.get(type));
    const formerPrefix=materials.map(type=>type.name).join('＋')+'の';
    return materials.some(type=>record.name===formerPrefix+type.label)
      ? FragmentNames.choose(record.types,record.seed,record.id) : record.name;
  }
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
    if(ChartStar.read(story,find(story,id)).pt>=110)story.fragments.anomalyEntered=true;
    const {entries}=management(story), count=entries[id] ?? 0;
    const m=management(story);m.history=[id,...(m.history||[]).filter(v=>v!==id)];
    if(count<Number.MAX_SAFE_INTEGER)entries[id]=count+1;
  }

  for(const tuning of TUNING){
    ITEMS[tuning.id]=Object.freeze({
      name:tuning.name,icon:'⌁',kind:'rare',
      desc:'断片の合計に '+points.adjustment(tuning.id).filter((value,index,band)=>index===0 || value!==band[0]).join('〜')+' ptを加える。',
      ...(tuning.cost ? {cost:tuning.cost,unlock:tuning.unlock} : {})
    });
  }

  const gifts=s=>s?.arenaWins>=5 && s.frontStoryRead?.includes('c-tide') && s.frontStoryRead.includes('c-dragon');
  const available=(s,id)=>NORMAL.includes(byType.get(id))||!!(FAMILY.includes(byType.get(id))?gifts(s):byType.get(id)?.special&&Retune.canRetune(s));
  const descriptions={
    eldora:'黄金郷へ通じる。稼ぐほど呪いが強まる',
    spark:'光属性・宝箱が増える',forest:'葉属性・回復の泉が増える',tide:'水属性・卵が手に入りやすい',
    ember:'火属性・獲得経験値が増える',rock:'岩属性・獲得金が増える',mist:'影属性・魔物の巣が増える',
    storm:'雷属性・希少な魔物に出会いやすい',ruins:'全属性・マスターが訪れる',
    mugen:'階数が倍になる',senya:'出来事が増え、古戦場や巨大な魔物に遭遇することもある',
    seiki:'特殊配合で生まれる魔物、配合の発見と手がかりを優遇'
  };
  const desc=id=>descriptions[id]??('道中と巣の対象　'+byType.get(id).families.join('・'));
  const count=(types,id)=>types.filter(t=>t===id).length;
  function effects(r){
    if(r?.generation!==3)return {};
    const ids=r.types, fx={};
    for(const t of ids)fx[t]=(fx[t]||0)+1;
    fx.rare=(fx.storm||0)+Number(ids[0]===ids[1]&&!!byType.get(ids[0]).families);
    return fx;
  }
  function paletteFor(chart){
    const list=chart.ordered.map(row=>byType.get(row.type)),special=list.filter(t=>t.special);
    if(list.includes(byType.get('eldora')))return byType.get('eldora');
    if(special.length===1)return special[0];
    return list[chart.ordered[0].points===chart.ordered[1].points?Math.floor(seeded(chart.seed)()*2):0];
  }
  window.R45FragmentArtKey=r=>{
    if(r?.generation!==3)return null;
    const t=paletteFor({ordered:r.materials,seed:r.seed});
    return t.special?t.id:null;
  };
  function depth(types,p){
    const base=p<120000?floorCounts[points.rank(p)]:10+Math.floor((p-120000)/10000);
    return base*2**count(types,'mugen');
  }
  const summary=types=>[...new Set(types)].map(id=>desc(id)+(types[0]!==types[1]?'':id==='eldora'?'':byType.get(id).families?'・希少個体を優遇':id==='mugen'?'（計４倍）':'（重ねて強化）'));
  const specialChildren=new Set(BattleData.RECIPES.map(row=>row[2]));
  function affinity(types,mon){
    const n=types.filter(id=>NORMAL.includes(byType.get(id))&&id!=='ruins'&&byType.get(id).element===mon.element).length;
    return (1+1.25*n)*(specialChildren.has(mon.id)?1+2*count(types,'seiki'):1);
  }
  function permitted(types,rank,mon){
    const families=types.flatMap(t=>byType.get(t).families||[]);
    return families.length?families.includes(mon.family)&&mon.rank<=rank:!!points.weights(rank)[mon.rank];
  }
  function population(types,rank,boss,random){
    const pool=wildlife.filter(m=>m.id!==boss&&permitted(types,rank,m));
    const result=[];
    const family=types.some(id=>byType.get(id).families);
    const ranks=Object.keys(points.weights(rank)).map(Number).filter(r=>!family||r<=rank);
    if(family&&!pool.some(m=>ranks.includes(m.rank)))ranks.push(Math.max(...pool.map(m=>m.rank)));
    for(const r of ranks)for(const size of [1,2,3]){
      const rows=pool.filter(m=>m.rank===r&&m.size===size);
      const limit=size===1?6:3;
      for(let n=0;n<limit&&rows.length;n++){
        const weights=rows.map(m=>affinity(types,m));
        let roll=random()*weights.reduce((a,b)=>a+b,0);
        const index=weights.findIndex(w=>(roll-=w)<0);
        result.push(rows.splice(index,1)[0].id);
      }
    }
    return result;
  }
  const bandIndex=(p,values)=>values.filter(k=>p>=k*1000).length;
  const richBands=[[44,52],[46,55],[48,60],[50,65],[55,70],[60,75],[65,80]];
  function qualityBand(profile,upper){
    const p=profile.fragmentPoints;
    if(p>=100000)return richBands[bandIndex(p,[110,120,140,160,180,200])];
    return points.dropBand(dropGrade(profile),upper);
  }
  function dropType(theme,random=Math.random,story=null,p=0,legacy=false,excludeSpecial=false){
    if(story){
      const special=Retune.canRetune(story)?[0,2,4,6,8,10,12,16,20][bandIndex(p,[50,80,100,110,130,150,170,190])]:0;
      // Condition the same weighted draw on a non-special result.
      const roll=excludeSpecial?special+random()*(100-special):random()*100;
      if(roll<special)return pick(SPECIAL,random).id;
      if(roll<50&&gifts(story))return pick(FAMILY,random).id;
    }
    const favored=NORMAL.filter(type=>type.theme===theme);
    if(favored.length&&random()<(legacy?.72:.30))return pick(favored,random).id;
    return pick(NORMAL,random).id;
  }
  function settleBoss(s,route,b,random=()=>BattleCore.randomDraw(b)){
    if(!route?.fragment||b.kind!=='boss'||b.outcome!=='win'||b.dungeonEvent||b.shadowChart||b.fragmentPaid||
      b.dungeonId!==route.sourceId||b.floorNumber!==route.record.floors||b.enemies[0]?.species!==route.record.boss)return [];
    b.fragmentPaid=true;
    if(random()>=.10)return [];
    const profile={...route.definition,fragmentPoints:route.power};
    const type=dropType(profile.theme,random,s,route.power),[a,z]=qualityBand(profile,false);
    const reward={kind:'fragment',type,rank:rewardRank(profile),count:1,points:a*1000+Math.floor(random()*((z-a)*1000+1))};
    return [deliver(s,reward)];
  }
  const nestTable=[[0,0,0],[10,1,5],[20,3,8],[30,5,10],[40,8,15],[50,10,20],[60,15,25],[75,20,30]];
  function nestPlus(p,kind,random){
    if(kind==='nest'){
      const [rate,a,b]=nestTable[bandIndex(p,[80,100,110,130,150,170,190])];
      return rate&&random()*100<rate?a+Math.floor(random()*(b-a+1)):0;
    }
    const k=Retune.tier(p);
    if(k<0)return 0;
    const [a,b]=(kind==='den'?[[5,10],[8,15],[10,20],[15,25],[20,30],[25,40]]:Retune.config.eggPlusRanges)[k];
    return a+Math.floor(random()*(b-a+1));
  }

  function readKey(value) {
    const match=typeof value==='string' && /^([a-z]+):([0-8])$/.exec(value);
    if(!match || !byType.has(match[1]))return null;
    return {key:value,type:match[1],rank:Number(match[2])};
  }

  function createPiece(id,type,rank,band,origin) {
    const seed=points.seedFor(id,origin);
    return {id,seed,type,rank,points:points.quality(seed,band)};
  }

  function gain(story,type,rank,count=1,options={}) {
    if(!unlocked(story) || !byType.has(type) || !rankOk(rank) || !range(count,1))return false;
    if(!available(story,type)&&!(options.gift&&type==='dragon'&&story.arenaWins>=5&&story.frontStoryRead?.includes('c-tide')))return false;
    const data=state(story);
    if(!range(data.nextPieceId+count,2))return false;
    const first=data.pieces.length;
    const band=options.band ?? points.legacyBand(rank);
    for(let i=0;i<count;i++){
      const id=data.nextPieceId++;
      data.pieces.push(createPiece(id,type,rank,band,options.origin ?? ['reward',type,rank,id]));
    }
    return data.pieces[first];
  }

  function stock(story) {
    return story?.fragments?.pieces ?? [];
  }

  function rewardRank(route) {
    const rank=route?.record?.rank ?? route?.fragmentRank ?? route?.rank ?? route?.definition?.rank ??
      route?.definition?.unlock ?? route?.unlock ?? 0;
    return Math.min(MAX_RANK,Math.max(0,rank));
  }
  const dropGrade=profile=>profile.fragmentPoints>=100000 ? 9 : rewardRank(profile);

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
    const leaders=rank===9 ? starBosses.map(id=>SPECIES[id]) : candidates.filter(mon=>mon.rank===rank);
    const allied=leaders.filter(related);
    const boss=pick(allied.length ? allied : leaders,random);
    const pool=[];
    for(const grade of Object.keys(points.weights(rank)).map(Number)){
      for(const size of [1,2,3]){
        const available=wildlife.filter(mon=>mon.rank===grade && mon.size===size && mon!==boss);
        const local=sample(available.filter(related),size===1?4:2,random);
        const remote=available.filter(mon=>!local.includes(mon));
        pool.push(...local,...sample(remote,(size===1?6:3)-local.length,random));
      }
    }
    return {pool:pool.map(mon=>mon.id),boss:boss.id};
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

  function drawReward(rank,theme,total,random,water) {
    const position=Math.max(0,Math.min(8,(points.display(total)-5)/10));
    const lower=Math.floor(position), next=Math.min(8,lower+1);
    const interpolate=table=>table[lower]+(table[next]-table[lower])*(position-lower);
    const egg=interpolate(eggRates)+5*water, rare=interpolate(rareRates);
    const roll=random();
    if(roll<egg/100){
      return {kind:'egg',result:Eggs.roll(Eggs.drawType(rank,random),random)};
    }
    if(roll<(egg+rare)/100)return rareReward(rank,theme,random);
    return commonReward(rank,random);
  }

  function chartRewards(rank,theme,total,random,water) {
    const grade=Math.min(rank,MAX_RANK);
    const main=drawReward(grade,theme,total,random,water);
    let other;
    if(rank===9){
      const roll=random();
      other=roll<.28 ? {kind:'fragment',type:dropType(theme,random),rank:8,count:1} :
        roll<.48 ? {kind:'item',id:'fragmentTuning4',count:1} :
        roll<.68 ? {kind:'egg',result:Eggs.roll(Eggs.drawType(8,random),random)} :
        roll<.84 ? {kind:'item',id:'recipeClueHigh',count:1} :
        {kind:'item',id:pick(['royalMeat','groupElixir','panacea','mirror'],random),count:2};
    }else other=drawReward(grade,theme,total,random,water);
    return [main,other].map(reward=>{
      if(reward.kind!=='fragment')return reward;
      const [min,max]=rank===9 ? [48,52] : points.dropBand(grade,true);
      return {...reward,points:min*points.unit+Math.floor(random()*((max-min)*points.unit+1))};
    });
  }

  function landscape(parts,id,rank,tuningId,seed,tutorial=false,chart=null) {
    const random=seeded(seed);
    // The stronger fragment sets the landscape. Tied fragments use a stable
    // type order and seed so swapping their positions has no effect.
    const order=chart?.ordered ?? [...parts].sort((a,b)=>b.rank-a.rank ||
      TYPES.indexOf(byType.get(a.type))-TYPES.indexOf(byType.get(b.type)));
    const palette=chart ? paletteFor(chart) : byType.get((tutorial ? order.find(row=>row.type==='forest') :
      (chart ? order[0].points===order[1].points : order[0].rank===order[1].rank) ?
        order[Math.floor(random()*2)] : order[0]).type);
    const elements=[...new Set(order.map(row=>byType.get(row.type).element))];
    // The tutorial keeps its original residents and egg while new charts use
    // the expanded species and hatching tables.
    let {pool,boss}=tutorial ? {pool:[173,681,154,144,238,201,81,675,588],boss:182} :
      habitat(rank,elements,random);
    const types=order.map(row=>row.type);
    const sources=order.map(row=>row.rank);
    const escorts=pool;
    if(chart){
      pool=population(types,rank,boss,random);
      if(!pool.length&&rank<9){
        const other=candidates.find(m=>m.rank===rank&&m.id!==boss&&!permitted(types,rank,m)&&!escorts.includes(m.id));
        if(other){boss=other.id;pool=population(types,rank,boss,random)}
      }
    }
    const name=tutorial ? 'きらめきの森' : palette.special?palette.label:types.some(t=>byType.get(t).families)?(types[0]===types[1]?palette.label:byType.get(types.find(t=>t!==palette.id)).name+'の'+palette.label):FragmentNames.choose(types,seed,id);
    const rewards=tutorial ?
      [{kind:'fragment',type:'forest',rank:2,count:2},
        {kind:'egg',result:{type:'monster',species:299,skill:'hatchShade'}}] :
      chartRewards(rank,palette.theme,chart.points,random,count(types,"tide"));
    return {
      id,name,types,sources,baseRank:baseRank(...sources),rank,tuning:tuningId,
      theme:palette.theme,element:palette.element,artId:palette.artId,seed,
      floors:tutorial?3:depth(types,chart.points),level:chart?Math.floor(points.strength(chart.points).level):levels[rank],pool:pool.filter(id=>id!==boss),
      ...(chart ? {generation:3,escorts,points:chart.points,materials:order.map(row=>({...row})),bonus:chart.bonus,spread:chart.spread} : {}),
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
    if(!record.rewards.every(r=>validReward(r)))return null;
    state(story).routes.push(record);
    return record;
  }

  function create(story,firstId,secondId,tuningId=null) {
    if(!unlocked(story) || !tutorialDone(story))return null;
    const data=state(story);
    const first=data.pieces.find(row=>row.id===firstId), second=data.pieces.find(row=>row.id===secondId);
    if(!first || !second || first===second || !range(data.nextId+1,2,Number.MAX_SAFE_INTEGER-1000) ||
      (tuningId!==null && (!byTuning.has(tuningId) || !(story.bag[tuningId]>0))))return null;
    if(![first,second].every(row=>available(story,row.type) && points.validPiece(row) && byType.has(row.type) && row.id<data.nextPieceId))return null;
    const id='fragment-'+data.nextId;
    if(find(story,id))return null;
    const chart=points.combine(first,second,tuningId);
    const record=landscape([first,second],id,chart.rank,tuningId,chart.seed,false,chart);
    if(!validRecord(record,data.nextId+1))return null;
    if(data.management?.locked?.[firstId]||data.management?.locked?.[secondId])return null;
    if(tuningId==='fragmentTuning5')management(story).tune5=true;
    data.pieces=data.pieces.filter(row=>row!==first && row!==second);
    if(tuningId!==null)story.bag[tuningId]--;
    data.nextId++;
    data.routes.push(record);
    return record;
  }

  function rewardName(reward) {
    if(reward.kind==='egg')return (reward.result.denPlus?'巣窟産・':'')+Eggs.types[reward.result.type].name;
    const count=reward.count>1?' ×'+reward.count:'';
    if(reward.kind==='fragment')return pieceName(reward.type)+'（'+
      (reward.points===undefined ? RANKS[reward.rank]+'級' : points.display(reward.points)+' pt')+'）'+count;
    return (reward.kind==='item'?ITEMS:WEAPONS)[reward.id].name+count;
  }
  function rewardStatus(story,record) {
    if(!record.claimed)return '未受取';
    // Legacy pending rewards do not carry their source chart's ID.
    const key=reward=>JSON.stringify([reward.kind,reward.id,reward.count,reward.type,reward.rank,reward.points,
      reward.result?.type,reward.result?.species,reward.result?.skill,reward.elite,reward.result?.elitePlus]);
    const expected=new Set(record.rewards.map(key));
    return story.fragments?.pending.some(reward=>expected.has(key(reward))) ? '付与処理済' : '受取済';
  }

  function receive(story,reward) {
    if(reward.kind==='egg'){
      // An elite egg can wait at the altar, with its hatch already fixed.
      // Older sources may still hatch into the existing unclaimed queue.
      if(reward.elite && story.roster.length+(story.eggs?.walking?.length??0)+(story.eggs?.waiting?.length??0)>=TownEconomy.capacity(story))return false;
      return Boolean(Eggs.add(story,reward.result));
    }
    if(reward.kind==='fragment'){
      if(reward.points!==undefined){
        const data=state(story);
        if(!range(data.nextPieceId+1,2))return false;
        const id=data.nextPieceId++;
        data.pieces.push({id,seed:points.seedFor(id,['chartReward',reward.type,reward.points]),
          type:reward.type,rank:reward.rank,points:reward.points});
        return true;
      }
      return gain(story,reward.type,reward.rank,reward.count);
    }
    const stock=reward.kind==='item'?story.bag:story.weapons;
    const amount=(stock[reward.id] ?? 0)+reward.count;
    if(amount>STOCK_LIMIT)return false;
    if(reward.kind==='item'&&reward.id==='fragmentTuning5')management(story).tune5=true;
    stock[reward.id]=amount;
    return true;
  }

  function deliver(story,reward){
    if(receive(story,reward))return rewardName(reward);
    state(story).pending.push(reward);
    return reward.id==='fragmentTuning5'?'特別な報酬（受取待ち）':rewardName(reward)+'（受取待ち）';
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
  function validReward(reward,waiting=false) {
    if(!reward || typeof reward!=='object' || Array.isArray(reward))return false;
    if(reward.elite!==undefined || reward.result?.elitePlus!==undefined){
      return waiting && reward.elite===true && reward.kind==='egg' && Eggs.validElite(reward.result);
    }
    if(reward.kind==='egg')return Eggs.validResult(reward.result);
    if(!range(reward.count,1,STOCK_LIMIT))return false;
    if(reward.kind==='fragment')return byType.has(reward.type) && rankOk(reward.rank) &&
      (reward.points===undefined || reward.count===1 && range(reward.points,0,points.maxPiece));
    if(reward.kind==='item')return typeof reward.id==='string' && Object.hasOwn(ITEMS,reward.id);
    return reward.kind==='weapon' && typeof reward.id==='string' && Object.hasOwn(WEAPONS,reward.id) && !WEAPONS[reward.id].rewardOnly;
  }

  // R37 through R38.1 could export the grade of the first (point-sorted)
  // material here. Only normalize that historical shape, then validate the
  // entire chart against the same rules as a newly generated one.
  function normalizeChart(record) {
    if(record?.generation!==2 || record.materials?.length!==2 || !Array.isArray(record.materials) ||
        !Array.isArray(record.sources) || record.sources.length!==2)return record;
    const [first,second]=record.materials;
    if(!points.validPiece(first) || !points.validPiece(second) || first.id===second.id ||
        first.rank!==record.sources[0] || second.rank!==record.sources[1] ||
        record.baseRank!==first.rank || first.rank>=second.rank ||
        !(first.points>second.points || first.points===second.points && first.id<second.id))return record;
    return {...record,baseRank:second.rank};
  }

  function validRecord(record,nextId) {
    if(!record || typeof record!=='object' || Array.isArray(record))return false;
    const {id,name,types,sources,baseRank,rank,tuning,seed,theme,element,artId,floors,level,pool,boss,rewards,claimed,tutorial}=record;
    const freshChart=record.generation===3,modern=freshChart||record.generation===2;
    const numbered=typeof id==='string' && /^fragment-([1-9][0-9]*)$/.exec(id);
    if(typeof tutorial!=='boolean' || (tutorial?id!==TUTORIAL_ID:!numbered || !range(Number(numbered[1]),1,nextId-1)))return false;
    if(typeof name!=='string' || !name || name.length>64 ||
      !Array.isArray(types) || types.length!==2 || !types.every(type=>byType.has(type)&&(freshChart||NORMAL.includes(byType.get(type)))) ||
      !Array.isArray(sources) || sources.length!==2 || !sources.every(rankOk) ||
      baseRank!==Math.max(...sources) || !range(rank,0,modern?9:MAX_RANK) ||
      (!modern && (record.generation!==undefined || rank<baseRank || rank>baseRank+2)) ||
      (tuning!==null && !byTuning.has(tuning)) ||
      !range(seed,0,UINT-1) || !range(floors,2,freshChart?68:24) || !range(level,1,99) ||
      !types.some(id=>{const type=byType.get(id);return theme===type.theme && element===type.element && (artId===type.artId||!freshChart&&id==='tide'&&artId===8);}) ||
      typeof claimed!=='boolean' || !Array.isArray(rewards) || rewards.length!==2 || !rewards.every(r=>validReward(r)) ||
      !Array.isArray(pool) || !range(pool.length,1,modern?36:12) || new Set(pool).size!==pool.length || pool.includes(boss))return false;
    if(modern){
      const pieces=record.materials;
      if(tutorial || !Array.isArray(pieces) || pieces.length!==2 || pieces[0]?.id===pieces[1]?.id ||
        !pieces.every((row,i)=>points.validPiece(row) && row.type===types[i] && row.rank===sources[i]))return false;
      const expected=points.combine(pieces[0],pieces[1],tuning);
      const weights=points.weights(rank);
      if(freshChart){
        if(!Array.isArray(record.escorts)||!range(record.escorts.length,1,36)||
           new Set(record.escorts).size!==record.escorts.length||
           record.escorts.some(id=>id===boss||!wildEligible(SPECIES[id])||!weights[SPECIES[id].rank]))return false;
      }
      return expected.points===record.points && expected.rank===rank && expected.seed===seed &&
        expected.bonus===record.bonus && expected.spread===record.spread &&
        (!freshChart||paletteFor(expected).artId===artId&&expected.ordered.every((row,i)=>row===pieces[i])) &&
        floors===(freshChart?depth(types,record.points):floorCounts[rank]) && level===Math.floor(points.strength(record.points).level) &&
        (rank===9 ? (freshChart?starBosses:originalStarBosses).includes(boss) && (freshChart||pool.some(id=>SPECIES[id]?.rank===8)) : playable(boss,rank,rank)) &&
        pool.every(id=>wildEligible(SPECIES[id]) && (freshChart?permitted(types,rank,SPECIES[id]):weights[SPECIES[id].rank]>0));
    }
    if(!pool.every(id=>playable(id,Math.max(0,rank-1),rank)) || !playable(boss,rank,rank))return false;
    return !tutorial || (rank===2 && baseRank===2 && seed===0x2257e022 && floors===3 && boss===182 &&
      tuning===null && types.includes('spark') && types.includes('forest'));
  }

  function restore(rawStory) {
    if(!Object.hasOwn(rawStory,'fragments'))return {};
    const data=rawStory.fragments;
    if(!data || ![1,2].includes(data.version) || !range(data.nextId,1) ||
      !Array.isArray(data.routes) ||
      !Array.isArray(data.pending) || !data.pending.every(r=>validReward(r,true)))return null;
    const routes=data.routes.map(normalizeChart);
    if(!routes.every(record=>validRecord(record,data.nextId)) ||
      new Set(routes.map(record=>record.id)).size!==routes.length)return null;
    const legacy=data.version===1;
    const stacks=legacy && data.stock && typeof data.stock==='object' && !Array.isArray(data.stock) ? Object.entries(data.stock).sort() : null;
    if(legacy){
      if(!stacks || !stacks.every(([id,count])=>readKey(id) && range(count,1)) ||
        !Number.isSafeInteger(1+stacks.reduce((sum,[,count])=>sum+count,0)))return null;
    }else if(!range(data.nextPieceId,1) || !Array.isArray(data.pieces) ||
      !data.pieces.every(row=>points.validPiece(row) && byType.has(row.type) && row.id<data.nextPieceId) ||
      new Set(data.pieces.map(row=>row.id)).size!==data.pieces.length ||
      data.routes.some(row=>[2,3].includes(row.generation) && row.materials.some(material=>material.id>=data.nextPieceId)))return null;
    if(data.anomalyEntered!==undefined&&data.anomalyEntered!==true)return null;
    if(!unlocked(rawStory)){
      if((legacy ? stacks.length : data.pieces.length) || data.routes.length)return null;
      // Only single master prizes can wait here between G clear and E clear.
      if(data.pending.length && (legacy || !rawStory.flags?.audienceComplete || !(rawStory.arenaWins>=1) ||
        !data.pending.every(r=>r.master===true && r.count===1 && (
          r.kind==='fragment' && r.rank<=1 && r.points>=points.dropBand(r.rank,false)[0]*points.unit &&
            r.points<=points.dropBand(r.rank,false)[1]*points.unit ||
          r.kind==='weapon' && WEAPONS[r.id].tier===0 && WEAPONS[r.id].perk ||
          r.kind==='item' && ['salve','tonic','meat','return','greatSalve','steak','groupSalve',
            'fragmentTuning3','fragmentTuning4','recipeClueLow','recipeAncient'].includes(r.id)
        ))))return null;
    }
    if(data.routes.some(record=>!record.tutorial) &&
      !data.routes.some(record=>record.id===TUTORIAL_ID && record.claimed))return null;
    const fragments=JSON.parse(JSON.stringify({...data,routes}));
    if(legacy){
      fragments.version=2;
      fragments.pieces=[];
      fragments.nextPieceId=1;
      for(const [key,count] of stacks){
        const {type,rank}=readKey(key);
        const band=points.legacyBand(rank);
        for(let index=0;index<count;index++)
          fragments.pieces.push(createPiece(fragments.nextPieceId++,type,rank,band,['legacy',key,index]));
      }
      delete fragments.stock;
    }
    if(Object.hasOwn(fragments,'management')){
      const ids=new Set(fragments.routes.map(record=>record.id));
      const clean=(raw,valid)=>Object.fromEntries(Object.entries(raw ?? {}).filter(([id,value])=>ids.has(id) && valid(value)));
      const favorites=clean(fragments.management?.favorites,value=>value===true);
      const entries=clean(fragments.management?.entries,value=>range(value,1));
      const m=fragments.management;
      fragments.management={favorites,entries};
      for(const k of ['crystals','locked','removed','boost','history','tune5'])if(m?.[k]!==undefined)fragments.management[k]=m[k];
      if(!Retune.restore(fragments))return null;
    }
    return {fragments};
  }

  return Object.freeze({TYPES,NORMAL,FAMILY,SPECIAL,available,desc,summary,depth,effects,affinity,qualityBand,settleBoss,nestPlus,TUNING,TUTORIAL_ID,eggRates:Object.freeze(eggRates),rareRates:Object.freeze(rareRates),
    unlocked,state,find,tutorialDone,stock,gain,key,rewardRank,dropGrade,dropType,
    eligibleSpecies,wildEligible,hasAddedStarBoss,starBosses:Object.freeze(starBosses),tutorial,create,rewardName,deliver,claim,collect,restore,normalizeChart,
    chartIndex,chartNumber,displayName,pieceName,isFavorite,toggleFavorite,entryCount,recordEntry,rewardStatus});
})();
