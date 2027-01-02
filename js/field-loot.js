// Dungeon room dressing and its receipts. Loot is seeded independently of the map,
// combat and encounter generators. The original item/weapon stock remains the ledger.
window.FieldLoot = (() => {
  'use strict';

  const CAP=9999, TILE=16, GROUND_RATE=.003;
  const UPPER_RATE=.02, VAULT_UPPER_RATE=.05;
  const EARLIER_GROUND_RATES=Object.freeze({1:.02,2:.002,3:.002});
  const FRAGMENT_RATES=Object.freeze({
    ordinary:Object.freeze({ground:.005,chest:.02,upperGround:.10,upperChest:.25}),
    fragment:Object.freeze({ground:.01,chest:.05,upperGround:.10,upperChest:.25})
  });
  const TUNING_RATES=Object.freeze({ordinary:.01,fragment:.05});
  const mossMine=Object.freeze({
    id:0, key:'moss-mine', level:1, levelSpan:2, unlock:-1, floors:5, rich:false, deep:false
  });
  const groundBase=[['salve',45],['tonic',30],['meat',20],['return',5]];
  const chestBase=[['salve',13],['tonic',9],['meat',8],['return',5],['steak',28],['elixir',25],['prime',12]];
  const vaultBase=[['salve',5],['tonic',4],['meat',4],['return',4],['steak',30],['elixir',30],['prime',23]];
  const groundUpgrades=[
    ['greatSalve',16,5],['steak',16,5],['groupSalve',8,8],['elixir',14,11],
    ['panacea',10,14],['prime',16,18],['groupElixir',16,23]
  ];
  const chestUpgrades=[
    ['greatSalve',3,5],['steak',7,5],['prime',12,5],['elixir',8,8],['panacea',4,14],['groupElixir',15,23]
  ];
  const seeds=Array.from({length:6},(_,i)=>'statSeed'+i);
  const roomContents=new WeakMap();
  const roomProfiles=new WeakMap();
  const floorProfiles=new WeakMap();
  const empty=Object.freeze({chests:Object.freeze([]),ground:Object.freeze([])});
  const contents=room=>roomContents.get(room) || empty;

  function rng(parts) {
    let state=2166136261;
    // A serialized tuple keeps string seeds with embedded separators unambiguous.
    for (const unit of JSON.stringify(parts)) state=Math.imul(state^unit.charCodeAt(0),16777619);
    return ()=>{
      state=(state+0x6d2b79f5)>>>0;
      let mixed=Math.imul(state^(state>>>15),state|1);
      mixed^=mixed+Math.imul(mixed^(mixed>>>7),mixed|61);
      return ((mixed^(mixed>>>14))>>>0)/4294967296;
    };
  }
  const pick=(array,random)=>array[Math.floor(random()*array.length)];

  function supplies(base,upgrades,level,extras=[]) {
    return [...base,...upgrades.filter(([, ,from])=>level>=from).map(([id,weight,from])=>[id,weight*(level-from+1)/16]),
      ...extras.filter(([id,weight])=>Object.hasOwn(BattleData.ITEMS,id) && Number.isFinite(weight) && weight>0)];
  }
  function weighted(table,random) {
    let threshold=random()*table.reduce((sum,[,weight])=>sum+weight,0);
    for(const [id,weight] of table){
      threshold-=weight;
      if(threshold<0)return id;
    }
    return table.at(-1)[0];
  }
  function groundReward(profile,random) {
    const roll=profile.unlock>=BattleData.RANKS.indexOf('C') || profile.deep ? random() : 1;
    if(roll<.05)return pick(seeds,random);
    if(profile.unlock>=BattleData.RANKS.indexOf('B') && roll<.06)return 'royalMeat';
    if(profile.deep && roll>=.06 && roll<.07)return 'grandRevivalStone';
    return weighted(supplies(groundBase,groundUpgrades,profile.level,profile.groundExtras),random);
  }
  function makeSite(floor,room,x,y,kind,item=null) {
    return {id:[floor.floorNumber,room.id,x,y].join('/'),floorNumber:floor.floorNumber,roomId:room.id,x,y,kind,item};
  }

  const same=(point,x,y)=>point?.x===x && point?.y===y;
  function upperChest(profile,seed,site,vault=false) {
    return rng(['chest-grade',profile.key,String(seed),site.id])()<(vault ? VAULT_UPPER_RATE : UPPER_RATE);
  }

  function decorate(floor,seed,profile=mossMine,layout=4,{variant=null,upper=false,reserved=null}={}) {
    const random=rng(['floor',profile.key,String(seed),floor.floorNumber]);
    const positions=[];
    const chestChoices=[];
    for(const room of floor.rooms) {
      roomContents.set(room,{chests:[],ground:[]});
      roomProfiles.set(room,profile);
      const arrivals=Object.keys(room.exits).map(side=>window.Dungeon.arrival(room, opposite[side]));
      for(let y=1;y<room.h-1;y++)for(let x=1;x<room.w-1;x++){
        const tile=room.tiles[y][x];
        const start=room.id===floor.startId;
        if((tile!=='.' && tile!==',') || (start && same(floor.spawn,x,y)) ||
          same(room.mineMark,x,y) || reserved?.(room,x,y))continue;
        const candidate={room,x,y};
        positions.push(candidate);
        if(!arrivals.some(p=>same(p,x,y)) && (!start || Math.abs(floor.spawn.x-x)+Math.abs(floor.spawn.y-y)>=2)){
          chestChoices.push(candidate);
        }
      }
    }
    // Keep the first chest's draw independent of the extra chest roll.
    const vault=variant==='treasure', lucky=variant==='lucky', ancient=variant==='ancient';
    let chestCount=1;
    if(vault)chestCount=3;
    else if(lucky)chestCount=2;
    else if(profile.rich)chestCount=3;
    else if(layout===1)chestCount=1+Number((profile.balanceId ?? profile.id)>=4 && random()<.2);
    else {
      const roll=rng(['chest-count',profile.key,String(seed),floor.floorNumber])();
      chestCount=layout===2 ? 1+Number(roll<.5) : Number(roll>=.5)+Number(roll>=.9);
    }
    if(profile.fx?.spark&&rng(['spark',seed,floor.floorNumber])()<.35*profile.fx.spark)chestCount=Math.min(3,chestCount+1);
    if(profile.fx?.eldora)chestCount*=Eldora.config.chests;
    if(ancient)chestCount=0;
    const groundRate=vault || ancient ? 0 : lucky ? GROUND_RATE*2 : EARLIER_GROUND_RATES[layout] ?? GROUND_RATE;
    // Keep all legacy floor draws and receipt coordinates. Among tiles left
    // empty by the item roll, P(bag | empty) = p/(1-p), hence P(bag) = p.
    const bagRate=groundRate/(1-groundRate);
    const bagRoll=rng(['gold-sites',profile.key,String(seed),floor.floorNumber]);
    const stoneRoll=rng(['stone-sites',profile.key,String(seed),floor.floorNumber]);
    const used=new Set();
    for(let i=0;i<chestCount && chestChoices.length;i++){
      const displayIndex=vault ? chestChoices.findIndex(point=>point.room.id===floor.startId &&
        point.y===5 && point.x===5+4*i) : -1;
      const [point]=chestChoices.splice(displayIndex>=0 ? displayIndex : Math.floor(random()*chestChoices.length),1);
      used.add(point);
      const site=makeSite(floor,point.room,point.x,point.y,'chest');
      if(vault || upper){
        if(upperChest(profile,seed,site,vault))site.upper=true;
        if(vault)site.vault=true;
      }
      contents(point.room).chests.push(Object.freeze(site));
    }
    for(const point of positions){
      if(used.has(point))continue;
      if(random()>=groundRate){
        if(groundRate && bagRoll()<bagRate){
          const bag=makeSite(floor,point.room,point.x,point.y,'gold');
          contents(point.room).ground.push(Object.freeze(bag));
        }
        continue;
      }
      const item=groundReward(profile,random);
      const site=makeSite(floor,point.room,point.x,point.y,'ground',item);
      // The existing high-grade ground results have no separate placement flag.
      if(seeds.includes(item) || item==='royalMeat' || item==='grandRevivalStone')site.upper=true;
      else if(stoneRoll()<.01)site.item='revivalStone';
      contents(point.room).ground.push(Object.freeze(site));
    }
    for(const room of floor.rooms){
      const {chests,ground}=contents(room);
      Object.freeze(chests);Object.freeze(ground);Object.freeze(contents(room));
    }
    floorProfiles.set(floor,profile);
    return floor;
  }

  const opposite={up:'down',right:'left',down:'up',left:'right'};
  const offsets={up:[0,-1],right:[1,0],down:[0,1],left:[-1,0]};
  function playerHere(game) {
    return game?.area==='mine' && !game.motion && !game.script && Boolean(game.room && game.player);
  }
  function chestAt(game) {
    if(!playerHere(game))return null;
    const {x,y,dir}=game.player;
    const [dx,dy]=offsets[dir] || [0,0];
    const {chests}=contents(game.room);
    const foot=chests.find(site=>same(site,x,y));
    if(foot && !hasReceipt(game.campaignContext?.run,foot,'opened'))return foot;
    return chests.find(site=>same(site,x+dx,y+dy)) || foot || null;
  }
  function hasReceipt(run,site,key) {
    return Boolean(site && run?.loot?.[key]?.includes(site.id));
  }
  function state(run) {
    return run.loot ??= {version:1,opened:[],picked:[]};
  }
  function matchesProfile(run,profile) {
    return profile && (profile.routeId===undefined || run.dungeonId===profile.routeId);
  }
  const lootSeed=(run,profile)=>Number.isInteger(profile.fragmentRank) ? run.expeditionSeed ?? run.seed : run.seed;

  function awardItem(story,id) {
    if(!Object.hasOwn(BattleData.ITEMS,id))return null;
    const count=story.bag[id] ?? 0;
    const amount=Number(count<CAP);
    if(amount)story.bag[id]=count+amount;
    const name=BattleData.ITEMS[id].name;
    return {kind:'item',id,amount,name,capped:!amount};
  }
  function weaponPool(tier) {
    return Object.keys(BattleData.WEAPONS).filter(id=>{
      const weapon=BattleData.WEAPONS[id];
      return weapon.perk && !weapon.rewardOnly && weapon.tier<=tier;
    });
  }
  function availableWeapon(story,profile,floor,random) {
    const level=profile.level+Math.floor((profile.levelSpan ?? 0)*(floor-1)/Math.max(1,profile.floors-1));
    const levelTier=level>=34 ? 7 : level>=23 ? 5 : level>=11 ? 2 : 0;
    const candidates=weaponPool(Math.max(levelTier,profile.unlock)).filter(id=>(story.weapons[id] ?? 0)<CAP);
    return candidates.length ? pick(candidates,random) : null;
  }

  function chestSupplies(profile) {
    return supplies(profile.rich ? vaultBase : chestBase,chestUpgrades,profile.level,profile.chestExtras);
  }
  // Only the chest gets the multiplier. A purse pays the old base amount.
  function baseGold(profile,floor,random) {
    return Math.floor(20+15*random()+profile.level*1.7+5*floor);
  }
  function contentDepth(game,site) {
    return game.mapSystem?.contentFloor?.(site.floorNumber,game.lootLayout ?? Mine.LEGACY_LAYOUT) ?? site.floorNumber;
  }
  function drawChest(story,profile,floor,random) {
    const roll=random();
    if(roll<.33)return {kind:'gold',gain:5*baseGold(profile,floor,random)};
    const lanternChance=profile.rich ? .006 : .001;
    const mirrorChance=profile.rich ? .005 : .0015;
    const itemRoll=roll-.33;
    let item;
    if(profile.unlock>=BattleData.RANKS.indexOf('B') && roll>=.50 && roll<.52)item='royalMeat';
    else if(profile.deep && roll>=.52 && roll<.54)item='grandRevivalStone';
    else if(!story.bag.lantern && itemRoll<lanternChance)item='lantern';
    else if(profile.id>=3 && itemRoll>=lanternChance && itemRoll<lanternChance+mirrorChance)item='mirror';
    else if(roll>=(profile.rich ? .83 : .97)){
      const id=availableWeapon(story,profile,floor,random);
      if(id)return {kind:'weapon',id};
    }
    if(!item && profile.unlock>=BattleData.RANKS.indexOf('C') && roll>=.40 && roll<.50)item=pick(seeds,random);
    if(!item){
      // Consume the original supply draw even for the new 2% slot. A
      // multi-draw chest must keep its subsequent rare candidates.
      const supply=weighted(chestSupplies(profile),random);
      item=roll>=.54 && roll<.56 ? 'revivalStone' : supply;
    }
    return {kind:'item',id:item};
  }
  function receiveReward(story,outcome,ledger,multiplier=1) {
    if(outcome.kind==='gold'){
      if(ledger)return {kind:'gold',amount:Eldora.add(story,ledger,outcome.gain*multiplier),name:'G'};
      const amount=Math.min(outcome.gain,Number.MAX_SAFE_INTEGER-story.gold);
      story.gold+=amount;
      return {kind:'gold',amount,name:'G'};
    }
    if(outcome.kind==='weapon'){
      const {id}=outcome, count=story.weapons[id] ?? 0;
      if(count>=CAP)return {kind:'weapon',id,amount:0,name:BattleData.WEAPONS[id].name,capped:true};
      story.weapons[id]=count+1;
      return {kind:'weapon',id,amount:1,name:BattleData.WEAPONS[id].name};
    }
    return awardItem(story,outcome.id);
  }

  function fourthTuningRate(rank,fragment) {
    const ranks=BattleData.RANKS;
    const high=rank>=ranks.indexOf('S');
    if(fragment)return high ? .05 : 0;
    if(high)return .02;
    return rank>=ranks.indexOf('D') ? .01 : 0;
  }

  function fragmentBonus(story,profile,seed,site,current=true) {
    const system=window.Fragments;
    if(profile.fragmentTutorial || !system?.unlocked(story))return null;
    const family=Number.isInteger(profile.fragmentRank)?'fragment':'ordinary';
    const source=site.upper ? (site.kind==='chest'?'upperChest':'upperGround') : site.kind;
    const random=rng(['fragment-bonus',profile.key,String(seed),site.id]);
    if(random()>=FRAGMENT_RATES[family][source])return null;
    const availableRank=system.rewardRank(profile);
    // Both upper slots keep the route's grade. Regular finds can be one or
    // two ranks lower, with no roll exceeding the original progression ceiling.
    const rank=site.upper ? availableRank : Math.max(0,availableRank-pick([0,0,1,2],random));
    return {rank,type:system.dropType(profile.theme ?? 'moss',random,current?story:null,profile.fragmentPoints,!current),
      band:current&&source==="upperChest"?system.qualityBand(profile,true):FragmentPoints.dropBand(system.dropGrade(profile),site.upper)};
  }

  function extraDrops(story,profile,seed,site,current) {
    if(profile.fragmentTutorial || !window.Fragments?.unlocked(story))return [];
    const family=Number.isInteger(profile.fragmentRank)?'fragment':'ordinary';
    const awards=[];
    const material=fragmentBonus(story,profile,seed,site,current);
    const piece=material && Fragments.gain(story,material.type,material.rank,1,
      {band:material.band,origin:['drop',profile.key,seed,site.id]});
    if(piece){
      const {type,rank}=material;
      const name=Fragments.pieceName(type)+'（'+FragmentPoints.display(piece.points)+' pt）';
      awards.push({kind:'fragment',id:type,rank,points:piece.points,amount:1,name,text:name+' ×1'});
    }
    if(site.kind==='chest'){
      const roll=rng(['tuning-bonus',profile.key,String(seed),site.id])();
      const rate=TUNING_RATES[family];
      if(roll<rate){
        const fragment=family==='fragment';
        const fourth=site.upper ? fourthTuningRate(Fragments.rewardRank(profile),fragment) : 0;
        const third=fragment ? .16 : .08;
        const id=roll/rate<fourth/(fourth+third)?'fragmentTuning4':'fragmentTuning3';
        const receipt=awardItem(story,id);
        if(receipt.amount)awards.push({...receipt,text:receipt.name+' ×'+receipt.amount});
      }
    }
    return awards;
  }

  function withExtras(text,extras) {
    return extras.length?text+' 追加で '+extras.map(award=>award.text).join('、')+' を獲得。':text;
  }

  const itemQuality=Object.freeze({
    salve:1,tonic:1,meat:1,return:1.5,steak:2,greatSalve:2,groupSalve:2.5,
    elixir:3,panacea:3,groupElixir:4,prime:4,royalMeat:5,revivalStone:3.5,grandRevivalStone:6,mirror:7,lantern:8
  });
  function quality(outcome) {
    if(outcome.kind==='gold')return 0;
    if(outcome.kind==='weapon')return 4.5+BattleData.WEAPONS[outcome.id].tier/20;
    if(seeds.includes(outcome.id))return 5.5;
    return itemQuality[outcome.id] ?? 2;
  }
  function sampleChest(story,profile,floor,random,{upper=false,vault=false}={}) {
    // Draw from the same eligible table, then rank the candidates. Only the
    // selected receipt changes inventory. Ordinary chests retain one draw.
    const draws=upper ? (vault ? 12 : 10) : vault ? 2 : 1;
    let result=drawChest(story,profile,floor,random);
    for(let i=1;i<draws;i++){
      const candidate=drawChest(story,profile,floor,random);
      if(quality(candidate)>quality(result))result=candidate;
    }
    return result;
  }
  // Three draws with replacement. The route, never the player's current
  // story progress, determines the prize band and bonus medal entitlement.
  const ancientRates=[
    [['fragment',15],['egg',10],['tuning',10],['seed',15],['prime',15],['royalMeat',5],['supply',30]],
    [['fragment',20],['egg',15],['tuning',15],['seed',15],['prime',10],['royalMeat',10],['supply',15]],
    [['fragment',25],['egg',20],['tuning',20],['seed',15],['prime',5],['royalMeat',10],['supply',5]]
  ];
  function ancientRewards(story,route,profile,floor,seed,stage,random){
    if(![1,2,3].includes(stage) || (route.fragment&&!profile.fx?.senya) || route.observation ||
       route.id==='star-vein-end' || profile.unlock<BattleData.RANKS.indexOf('D'))return [];
    const cave=route.starCave===true;
    const reverse=Boolean(route.campaign && profile.deep);
    const grade=Math.min(8,Fragments.rewardRank(profile)+stage-1+Number(reverse));
    const band=grade>=7?2:grade>=5?1:0;
    const medals=cave?[2,3,5][stage-1]:reverse?stage:0;
    const better=(stage-1)*.20+band*.10+(cave?.10:0);
    const potions=['mightPotion','shieldPotion','hastePotion','mightElixir','shieldElixir'].filter(id=>{
      const item=BattleData.ITEMS[id];
      return item?.kind==='buff' && story.arenaWins>item.unlock;
    });
    const award=(category,id)=>{
      const item=awardItem(story,id);
      if(item.capped)Fragments.state(story).pending.push({kind:'item',id,count:1});
      return {...item,category,text:item.name+(item.capped?' ×1（調律台で受取待ち）':' ×1')};
    };
    const receipts=Array.from({length:3},(_,slot)=>{
      const category=weighted(ancientRates[band],random);
      if(category==='fragment' && Fragments.unlocked(story)){
        const type=Fragments.dropType(profile.theme??'moss',random,profile.fx&&profile.currentLoot?story:null,profile.fragmentPoints,!profile.currentLoot);
        const piece=Fragments.gain(story,type,grade,1,{
          band:FragmentPoints.dropBand(grade,random()<better),
          origin:['ancient',profile.key,floor,seed,stage,slot]
        });
        if(piece)return {kind:category,category,type,rank:grade,points:piece.points,
          text:Fragments.rewardName({kind:'fragment',...piece})+' ×1'};
      }
      if(category==='egg'){
        const first=Eggs.drawType(grade,random);
        const second=random()<better?Eggs.drawType(grade,random):first;
        const type=Eggs.typeIds.indexOf(first)>=Eggs.typeIds.indexOf(second)?first:second;
        if(Eggs.grant(story,type,random))return {kind:category,category,type,text:Eggs.types[type].name+' ×1'};
      }
      if(category==='tuning'){
        const tier=Math.min(4,1+band+Number(random()<.25+better));
        return award(category,'fragmentTuning'+tier);
      }
      if(category==='seed')return award(category,pick(seeds,random));
      if(category==='prime'||category==='royalMeat')return award(category,category);
      // No empty slot when the requested item isn't available.
      if(potions.length && random()<.50)return award('supply',pick(potions,random));
      return award('supply',pick([['tonic','greatSalve'],['elixir','groupSalve'],['panacea','groupElixir']][band],random));
    });
    if(medals && StreakRewards.unlocked(story)){
      const wallet=StreakRewards.ensure(story);
      const amount=Math.min(medals,Number.MAX_SAFE_INTEGER-wallet.medals);
      wallet.medals+=amount;
      receipts.push({kind:'medal',amount,text:'勝ち抜きメダル ＋'+amount+'枚'+(amount<medals?'（所持上限）':'')});
    }
    return receipts;
  }
  // One category per victory. Only the contents depend on the dungeon.
  function masterReward(story,profile,floor,seed,random,drawBook) {
    const grade=profile.deep ? 8 : Fragments.rewardRank(profile);
    const roll=Math.floor(random()*100);
    function store(category,id,kind='item'){
      const receipt=receiveReward(story,{kind,id});
      if(receipt.capped)Fragments.state(story).pending.push({kind,id,count:1,master:true});
      return {...receipt,category,text:receipt.name+(receipt.capped?' ×1（調律台で受取待ち）':' ×1')};
    }
    const prize=drawBook?.({source:'master',grade,masterRoll:roll});
    if(prize)return prize;
    if(roll<30)return store('ground',groundReward(profile,random));
    if(roll<50){
      const pool=weaponPool(grade);
      const tier=Math.max(...pool.map(id=>BattleData.WEAPONS[id].tier));
      const best=pool.filter(id=>BattleData.WEAPONS[id].tier===tier);
      const available=best.filter(id=>(story.weapons[id]??0)<CAP);
      return store('weapon',pick(available.length?available:best,random),'weapon');
    }
    if(roll<65){
      const type=Fragments.dropType(profile.theme??'moss',random,profile.fx&&profile.currentLoot?story:null,profile.fragmentPoints,!profile.currentLoot);
      const origin=['master',profile.key,seed,floor];
      const band=FragmentPoints.dropBand(grade,false);
      const piece=Fragments.gain(story,type,grade,1,{band,origin});
      // Before the altar opens, retain the exact roll instead of drawing again later.
      const points=piece?piece.points:FragmentPoints.quality(FragmentPoints.seedFor(1,origin),band);
      if(!piece)Fragments.state(story).pending.push({kind:'fragment',type,rank:grade,points,count:1,master:true});
      const name=Fragments.pieceName(type)+'（'+FragmentPoints.display(points)+' pt）';
      return {category:'fragment',kind:'fragment',type,rank:grade,points,text:name+(piece?' ×1':' ×1（調律台で受取待ち）')};
    }
    if(roll<80)return store('tuning',random()<.5?'fragmentTuning3':'fragmentTuning4');
    if(roll<90){
      const clue=Object.keys(RecipeClueItems).find(id=>grade>=RecipeClueItems[id].minRank && grade<=RecipeClueItems[id].maxRank);
      const book=grade>=BattleData.RANKS.indexOf('S')?'recipeSecret':'recipeAncient';
      return store('manual',random()<.5?clue:book);
    }
    const type=Eggs.drawType(grade,random);
    Eggs.grant(story,type,random);
    return {category:'egg',kind:'egg',type,text:Eggs.types[type].name+' ×1'};
  }
  function eventRewards(story,route,floor,kind,seed,stage=0,layout=window.Mine?.LEGACY_LAYOUT ?? 4,currentLoot=true,drawBook=null) {
    const profile=route?.sourceId===0 ? mossMine : route?.definition ? {...route.definition,key:route.id,currentLoot} : null;
    if(!story?.bag || !story.weapons || !profile || !Number.isInteger(floor) ||
      floor<1 || floor>profile.floors || !['master','ancient','nest'].includes(kind))return [];
    const random=rng(['event-payout',profile.key,String(seed),floor,kind,stage]);
    if(kind==='nest'){
      if(random()>=.25+.10*(profile.fx?.tide||0))return [];
      const rank=profile.unlock;
      const type=rank<BattleData.RANKS.indexOf('C')?'monster':
        rank<BattleData.RANKS.indexOf('A')?(random()<.30?'giant':'monster'):
        (random()<.30?'calamity':'giant');
      const egg=Eggs.grant(story,type,random);
      return egg?[{kind:'egg',type,text:Eggs.types[type].name+' ×1'}]:[];
    }
    if(kind==='master')return [masterReward(story,profile,floor,seed,random,drawBook)];
    const bundle=ancientRewards(story,route,profile,floor,seed,stage,random);
    if(bundle.length && drawBook){
      const grade=Math.min(8,Fragments.rewardRank(profile)+stage-1+Number(Boolean(route.campaign && profile.deep)));
      const prize=drawBook({source:'ancient',stage,grade});
      if(prize)bundle.push(prize);
    }
    return bundle;
  }
  function open(run,game,story,confirmed=null) {
    if(!story?.bag || !story.weapons || !run || game?.seed!==run.seed || game.paused)return null;
    const site=chestAt(game);
    const profile=floorProfiles.get(game.floor);
    if(!site || !matchesProfile(run,profile) || hasReceipt(run,site,'opened'))return null;
    const seed=lootSeed(run,profile);
    const roll=rng(['chest',profile.key,String(seed),site.id]);
    const depth=contentDepth(game,site);
    const d=run.eldora;
    if(d){
      const trap=Eldora.chest(run,site),boundary=Eldora.tier(d.opened)!==Eldora.tier(d.opened+1);
      if((trap||boundary||Eldora.room(story,d)<1000000)&&confirmed!==site.id)return {confirm:true,site,trap,text:Eldora.chestText(story,run,site)};
      if(trap){
        const encounter=Eldora.ambush(run,site)?game.mapSystem.trap(run,game.floorNumber,site):null;
        const battle=encounter&&BattleCore.create(story,encounter,encounter.seed);
        if(encounter&&!battle)return null;
        state(run).opened.push(site.id);d.opened++;
        if(battle)return {battle:Eldora.prepare(battle,run,encounter),site};
        const amount=Eldora.add(story,d,Eldora.config.coins);
        return {kind:'gold',amount,site,text:'宝箱の奥から '+amount.toLocaleString('ja-JP')+' G！　帰還時に受取'}
      }
    }
    const reward=receiveReward(story,sampleChest(story,profile,depth,roll,site),d,d?Eldora.tier(d.opened+1)[2]:1);
    if(!reward)return null;
    state(run).opened.push(site.id);
    if(d)d.opened++;
    const label=site.upper ? '上位宝箱' : '宝箱';
    const text=reward.kind==='gold' ? label+'から '+reward.amount.toLocaleString('ja-JP')+' G を手に入れた！'
      : reward.capped ? '「'+reward.name+'」は所持上限で入手できなかった。'
        : label+'から「'+reward.name+'」を手に入れた！';
    const extras=extraDrops(story,profile,seed,site,!!run.loot45);
    if(d){
      const draw=rng(['eldora-bonus',seed,site.id]);
      if(draw()<Eldora.config.seed){
        const gift=awardItem(story,pick(seeds,draw));
        if(gift.amount)extras.push({...gift,text:gift.name+' ×1'})
      }
      if(draw()<Eldora.config.piece){
        const [lo,hi]=Fragments.qualityBand(profile,site.upper);
        const type=pick(Fragments.NORMAL,draw),rank=Fragments.rewardRank(profile);
        const piece=Fragments.gain(story,type.id,Math.min(8,rank),1,{band:[Math.ceil((lo+hi)/2),hi],origin:['eldora',seed,site.id]});
        if(piece)extras.push({kind:'fragment',id:type.id,rank:piece.rank,amount:1,points:piece.points,name:Fragments.pieceName(type.id),text:Fragments.pieceName(type.id)+' '+FragmentPoints.display(piece.points)+' pt'})
      }
    }
    const manual=RecipeDiscovery.chest(story,profile,!!site.upper);
    return {...reward,site,text:withExtras(text,extras)+(manual?'　'+manual:''),...(extras.length?{extras}:{})};
  }
  function pickup(run,game,story) {
    if(!story?.bag || !run || game?.seed!==run.seed || game.paused || !playerHere(game))return null;
    const profile=floorProfiles.get(game.floor);
    if(!matchesProfile(run,profile))return null;
    const site=contents(game.room).ground.find(site=>same(site,game.player.x,game.player.y));
    if(!site || hasReceipt(run,site,'picked'))return null;
    if(site.kind==='gold'){
      const roll=rng(['gold-bag',profile.key,String(lootSeed(run,profile)),site.id]);
      const reward=receiveReward(story,{kind:'gold',gain:baseGold(profile,contentDepth(game,site),roll)},run.eldora);
      if(!reward.amount)return {...reward,site,text:'所持金の上限で金袋をその場に残した。'};
      state(run).picked.push(site.id);
      return {...reward,site,text:'金袋を拾った！ '+reward.amount.toLocaleString('ja-JP')+' G を手に入れた。'};
    }
    const reward=awardItem(story,site.item);
    if(!reward)return null;
    if(!reward.amount)return {...reward,site,text:'「'+reward.name+'」は所持上限。その場に残した。'};
    state(run).picked.push(site.id);
    const extras=extraDrops(story,profile,lootSeed(run,profile),site,!!run.loot45);
    return {...reward,site,text:withExtras('落とし物「'+reward.name+'」を拾った！',extras),...(extras.length?{extras}:{})};
  }

  function valid(run,world,maxFloors=mossMine.floors) {
    if(run?.loot===undefined)return true;
    const loot=run.loot;
    if(!loot || loot.version!==1)return false;
    const deepest=world?.floorNumber ?? maxFloors;
    const validIds=(ids,limit)=>Array.isArray(ids) && ids.length<=limit && new Set(ids).size===ids.length && ids.every(id=>{
      if(typeof id!=='string' || !/^([1-9]\d{0,2})\/(0|[1-9]\d{0,2})\/[1-9]\d{0,2}\/[1-9]\d{0,2}$/.test(id))return false;
      const floor=Number(id.split('/',1)[0]);
      return floor<=maxFloors && floor<=deepest;
    });
    return validIds(loot.opened,maxFloors*3*(run.eldora?Eldora.config.chests:1)) && validIds(loot.picked,maxFloors*4096) &&
      (loot.guideFloor===undefined || (Number.isSafeInteger(loot.guideFloor) && loot.guideFloor>=1 &&
        loot.guideFloor<maxFloors && loot.guideFloor<=deepest));
  }

  function guideRooms(game) {
    const target=game.floor.stairRoomId;
    const reached=new Map([[game.roomId,null]]);
    const queue=[game.roomId];
    for(let i=0;i<queue.length && !reached.has(target);i++){
      for(const room of Object.values(game.floor.rooms[queue[i]].exits)){
        if(reached.has(room))continue;
        reached.set(room,queue[i]);
        queue.push(room);
      }
    }
    const route=new Set();
    if(reached.has(target))for(let room=target;room!==null;room=reached.get(room))route.add(room);
    return route;
  }
  function guide(run,game,story) {
    if(!run || !story?.bag?.guideBranch || !playerHere(game) || game.seed!==run.seed ||
        !matchesProfile(run,floorProfiles.get(game.floor)) ||
        run.loot?.guideFloor===game.floorNumber || game.floor.rooms[game.floor.stairRoomId]?.mineMark?.id==='mineBoss' ||
        !guideRooms(game).size)return false;
    story.bag.guideBranch--;
    state(run).guideFloor=game.floorNumber;
    return true;
  }
  // Read placed sites only. A room's theme or a floor-wide bonus has no marker.
  function lanternEvent(room,run,number,hasChest) {
    if(room.mineMark?.id==='campaignMemory' && !run.campaignMemory?.includes(number))return 'memory';
    const site=room.event;
    if(!site)return null;
    // A travelling merchant is placed after loot on an otherwise uneventful floor.
    if(site.kind==='merchant')return DungeonEvents.masterActor(room,run,number)?.role ?? null;
    const record=DungeonEvents.get(run,number);
    if(record?.kind!==site.kind || record.status!=='ready')return null;
    if(site.kind==='treasure' && !hasChest)return null;
    return site.kind;
  }
  function hints(game,run,story) {
    const lantern=Boolean(story?.bag?.lantern && run && game?.area==='mine');
    const guiding=Boolean(game?.area==='mine' && run?.loot?.guideFloor===game.floorNumber);
    const chestRooms=new Set(),eventRooms=new Map();
    if(lantern)for(const room of game.floor.rooms){
      if(contents(room).chests.some(site=>!hasReceipt(run,site,'opened')))chestRooms.add(room.id);
      const kind=lanternEvent(room,run,game.floorNumber,chestRooms.has(room.id));
      if(kind)eventRooms.set(room.id,kind);
    }
    const goalRoom=lantern || guiding ? game.floor.stairRoomId : null;
    const goal=goalRoom===null ? null : game.floor.rooms[goalRoom]?.mineMark?.id==='mineBoss' ? 'boss' : 'stairs';
    return {lantern,guideRooms:guiding ? guideRooms(game) : new Set(),chestRooms,eventRooms,goalRoom,goal};
  }

  const closed=[
    '................','................','................','....dddddddd....','...daaaaaaaad...',
    '..dahhhhhhaaad..','..dahaaaaadaa.d.','..daaaaaaaadadd.','..ddddgddddddd..','..dbbgHgddbbd...',
    '..dbbbbbHdbbd...','..dbcbbcbbdbd...','..dcdddcddddd...','...ddddddddd....','....sssssssss...','................'
  ];
  const opened=[
    '................','................','....dddddddd....','...daaaaaaadd...',
    '..dhddaaaaaaad..','..daddddaaaad...','..dddddddddd....','..ddsssssddddd..',
    '..ddssssssddbd..','..ddsssssddbd...','..dbbdbddbbbd...','..dbcbbcbbdbd...',
    '..dcdddcddddd...','...ddddddddd....','....sssssssss...','................'
  ];
  const purse=[
    '................','.....dd..dd.....','....dahddhad....','.....dahhad.....',
    '......dddd......','.....dggggdd....','.....daahad.....','....dahhhhad....',
    '...dahhHHhhad...','...dhhHggHhad...','..dahhHggHhaad..','..dahhhHHhaabd..',
    '..dbahhhhaabbd..','...dbbaaaabbd...','....dddddddd....','.....ssssssss...'
  ];
  const tones={d:'#29262b',a:'#976142',b:'#795039',c:'#b68145',h:'#d5a45e',H:'#ffdc91',g:'#eec26a',s:'#283c38'};
  function sprite(ctx,pixels,x,y) {
    for(let j=0;j<pixels.length;j++)for(let i=0;i<pixels[j].length;i++){
      const color=tones[pixels[j][i]];
      if(color){ctx.fillStyle=color;ctx.fillRect(x+i,y+j,1,1);}
    }
  }

  const gold={d:'#261e25',g:'#c78336',G:'#f5c361',H:'#ffe4a1',W:'#fff9df'};
  const blue={d:'#132037',g:'#4785be',G:'#86d3f4',H:'#c0efff',W:'#f5fcff'};
  const phaseMs=250;
  const burstMs=55;
  const bursts=new WeakMap();

  // All frames have a shared anchor. Adding a dark one-dot keyline keeps the
  // four arms legible even against bright ice or the gold of nearby chests.
  function outlinedStar(body) {
    const at=(x,y)=>body[y]?.[x] ?? '.';
    return Array.from({length:13},(_,y)=>Array.from({length:13},(_,x)=>{
      const u=x-1,v=y-1;
      const pixel=at(u,v);
      if(pixel!=='.')return pixel;
      return at(u-1,v)!=='.' || at(u+1,v)!=='.' || at(u,v-1)!=='.' || at(u,v+1)!=='.' ? 'd' : '.';
    }).join(''));
  }
  const stars=[
    [
      '...........','.....g.....','.....G.....','.....H.....','....GHG....','.gGgHWHgGg.',
      '....GHG....','.....G.....','.....g.....','...........','...........'
    ],
    [
      '.....g.....','.....G.....','.....G.....','....GHG....','....HHH....','.gGGHWHGGg.',
      '....GHG....','....gGg....','.....G.....','.....g.....','...........'
    ],
    [
      '.....G.....','.....H.....','.....H.....','....GHG....','...GHHHG...','gGHHHWWHHGg',
      '...GHWHG...','....GHG....','.....G.....','.....G.....','.....g.....'
    ],
    [
      '...........','.....G.....','.....H.....','....GHG....','....HHH....','.gGGHWHGGg.',
      '....GHG....','.....G.....','.....G.....','.....g.....','...........'
    ]
  ].map(outlinedStar);

  function paintStar(ctx,pixels,x,y,palette=gold) {
    for(let row=0;row<pixels.length;row++)for(let col=0;col<pixels[row].length;col++){
      const color=palette[pixels[row][col]];
      if(color){ctx.fillStyle=color;ctx.fillRect(x-6+col,y-6+row,1,1);}
    }
  }
  const starFrame=time=>Math.floor(time/phaseMs)%stars.length;
  const burstFrame=(burst,time)=>burst.started===null ? 0 : Math.max(0,Math.floor((time-burst.started)/burstMs));

  function spark(room,site,time=null) {
    const current=bursts.get(room) ?? [];
    current.push({x:site.x,y:site.y,started:time});
    bursts.set(room,current);
  }

  function animationStamp(room,run,time=performance.now()) {
    const {ground,chests}=contents(room);
    const glowing=ground.some(site=>!hasReceipt(run,site,'picked')) ||
      chests.some(site=>site.upper && !hasReceipt(run,site,'opened'));
    const glow=glowing ? starFrame(time)+1 : 0;
    const pending=bursts.get(room);
    if(!pending)return glow;
    while(pending.length && burstFrame(pending[0],time)>=stars.length)pending.shift();
    if(!pending.length){bursts.delete(room);return glow;}
    return pending.reduce((stamp,burst)=>stamp*5+burstFrame(burst,time)+1,1)*5+glow;
  }

  function drawEffects(ctx,room,offsetX=0,offsetY=0,time=performance.now()) {
    for(const burst of bursts.get(room) ?? []){
      // Start when the field is visible, including a return from an encounter
      // that began on the same step as the pickup.
      burst.started ??= time;
      const frame=burstFrame(burst,time);
      if(frame>=stars.length)continue;
      const x=offsetX+burst.x*TILE+8,y=offsetY+burst.y*TILE+9;
      if(frame===0){paintStar(ctx,stars[2],x,y);continue;}
      const distance=3+frame*2;
      for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
        const px=x+dx*distance,py=y+dy*distance;
        ctx.fillStyle=gold.d;ctx.fillRect(px-1,py-1,3,3);
        ctx.fillStyle=frame===1 ? gold.W : frame===2 ? gold.G : gold.g;
        ctx.fillRect(px,py,1,1);
        if(frame<3){
          ctx.fillStyle=gold.H;ctx.fillRect(px-dx,py-dy,1,1);
        }
      }
      if(frame===1){
        ctx.fillStyle=gold.G;
        ctx.fillRect(x-3,y-3,1,1);ctx.fillRect(x+3,y+3,1,1);
      }
    }
  }

  function draw(ctx,room,floorNumber,run,story,offsetX=0,offsetY=0,time=performance.now()) {
    const items=contents(room);
    const profile=roomProfiles.get(room);
    for(const site of items.chests){
      const openedAlready=site.floorNumber===floorNumber && hasReceipt(run,site,'opened');
      const x=offsetX+site.x*TILE,y=offsetY+site.y*TILE;
      if(run?.eldora&&!openedAlready&&Eldora.chest(run,site)&&Eldora.box.naturalWidth){ctx.drawImage(Eldora.box,x,y,16,16);continue}
      if(window.DungeonRemaster?.item(ctx,room,site.upper?'upperChest':'chest',x,y,time,openedAlready))continue;
      if(site.upper && window.DungeonEventArt?.drawUpperChest)DungeonEventArt.drawUpperChest(ctx,x,y,openedAlready,time);
      else sprite(ctx,openedAlready ? opened : closed,x,y);
    }
    for(const site of items.ground){
      if(hasReceipt(run,site,'picked'))continue;
      if(site.kind==='gold'){
        const x=offsetX+site.x*TILE,y=offsetY+site.y*TILE;
        if(window.DungeonRemaster?.item(ctx,room,'gold',x,y,time,false))continue;
        sprite(ctx,purse,x,y);
        if(starFrame(time)===2){
          ctx.fillStyle=gold.W;
          ctx.fillRect(x+12,y+2,1,5);ctx.fillRect(x+10,y+4,5,1);
        }
        continue;
      }
      const fragment=run && profile && fragmentBonus(story,profile,lootSeed(run,profile),site,!!run.loot45);
      if(window.DungeonRemaster?.item(ctx,room,fragment?'fragment':'ground',offsetX+site.x*TILE,offsetY+site.y*TILE,time,false))continue;
      paintStar(ctx,stars[starFrame(time)],offsetX+site.x*TILE+8,offsetY+site.y*TILE+9,fragment ? blue : gold);
    }
  }

  return Object.freeze({mossMine,decorate,contents,chestAt,open,pickup,valid,guide,hints,draw,spark,animationStamp,drawEffects,
    upperChest,sampleChest,eventRewards,
    opened:(run,site)=>hasReceipt(run,site,'opened')});
})();
