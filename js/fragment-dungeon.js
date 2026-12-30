// The chart seed fixes the terrain and ecology. Each expedition stores its
// own seed for loot and the advancing state for encounter and battle draws.
window.FragmentDungeon = (() => {
  'use strict';
  const layout = 6;
  const firstSourceId = 1000;
  const uintRange = 4294967296;
  const isUint32 = value => Number.isInteger(value) && value >= 0 && value < uintRange;
  const routes = new WeakMap();
  const {SPECIES, RANKS, FIRST_R23_SPECIES} = BattleData;
  const scenery = {
    moss:['moss',10], leaf:['moss',10], forest:['moss',10], water:['water',1], tide:['water',1],
    fire:['ember',2], ember:['ember',2], rock:['quartz',11], stone:['quartz',11], quartz:['quartz',11],
    ruin:['quartz',18], ruins:['quartz',18], night:['night',6], shade:['night',6], shadow:['night',6],
    mist:['night',12], fog:['night',12], ice:['water',8], sky:['sky',5], wind:['sky',5],
    volt:['sky',17], storm:['sky',17], light:['sky',19], dawn:['sky',19], shrine:['sky',9],
    sparkling:['sky',19], sparkle:['sky',19], crystal:['quartz',4]
  };

  function sourceId(id) {
    if(id==='fragment-tutorial')return firstSourceId;
    const number=typeof id==='string' && /^fragment-([1-9]\d*)$/.exec(id);
    return number && Number.isSafeInteger(Number(number[1])+firstSourceId) ? Number(number[1])+firstSourceId : null;
  }

  function forBattleId(story,id) {
    if(!Number.isSafeInteger(id) || id<firstSourceId)return null;
    const key=id===firstSourceId ? 'fragment-tutorial' : 'fragment-'+(id-firstSourceId);
    return window.Fragments?.find(story,key) ?? null;
  }

  function seedState(id, seed) {
    let state=2166136261;
    for(const char of id+'/'+seed)state=Math.imul(state^char.charCodeAt(0),16777619);
    return state>>>0;
  }

  function heal(story) {
    for(const monster of story.roster) {
      const stats=Companions.battleStats(monster);
      monster.hp=stats.hp;
      monster.mp=stats.mp;
    }
  }

  const atMark=(game,id)=>game?.area==='mine' && game.room?.mineMark?.id===id &&
    game.player.x===game.room.mineMark.x && game.player.y===game.room.mineMark.y;

  function isWildSpecies(record,id) {
    const species=SPECIES[id];
    return (record.generation>=2?Fragments.wildEligible(species):Fragments.eligibleSpecies(species)) &&
      record.pool.includes(id);
  }

  function guardianPool(record,pool) {
    const residents=pool.filter(species=>species!==record.boss);
    if(record.generation>=2)return residents;
    const options={anchors:[record.boss]};
    if(EnemyFormation.build(residents,()=>0,options).length>1)return residents;

    // If a chart rolled only large residents, fill the last slot beside a G
    // boss from the original fallback list so older charts keep their team.
    const elements=new Set(Fragments.TYPES.filter(type=>record.types.includes(type.id)).map(type=>type.element));
    const extras=Object.values(SPECIES).filter(species=>species.id<FIRST_R23_SPECIES && species.id!==record.boss &&
      !residents.includes(species.id) && species.size===1 && species.scout && !species.boss &&
      !species.rewardOnly && !species.trainingOnly && elements.has(species.element) &&
      species.rank<=record.rank && species.rank>=record.rank-1);
    return [...residents,...extras.map(species=>species.id)];
  }

  // Compatibility charts predate tuning points. Use the original level anchors
  // for those charts without adding a derived value to the save.
  const legacyPoints=[5,15,25,35,45,55,65,75,90];
  const hpCurve=[[0,90],[5,135],[15,225],[25,360],[35,600],[45,950],[55,1575],
    [65,2700],[75,4500],[81,6200],[87,9000],[95,15000],[100,20000]];
  function guardianMinimum(value) {
    // Interpolate in stored units so rounding down never loses a boundary HP.
    const unit=FragmentPoints.unit;
    if(value>=100*unit)return Retune.config.minHp+(value-Retune.config.hpAnchor);
    const i=hpCurve.findIndex(([x])=>value<=x*unit);
    if(i===0)return hpCurve[0][1];
    const [a,low]=hpCurve[i-1], [b,high]=hpCurve[i];
    return low+Math.floor((value-a*unit)*(high-low)/((b-a)*unit));
  }

  function forRecord(record,story,legacy=false) {
    if(!record)return null;
    if(Retune.gone(story,record.id))return null;
    const effective=legacy?Retune.base(record):Retune.value(story,record);
    const cacheKey=legacy?-1:effective;
    if(routes.get(record)?.has(cacheKey))return routes.get(record).get(cacheKey);
    const id=record.id, numericId=sourceId(id);
    if(numericId===null)return null;
    const name=Fragments.displayName(record);
    const [environment,fallbackArtId]=scenery[record.theme] ?? scenery[record.element] ?? scenery.moss;
    const artId=record.artId ?? fallbackArtId;
    // Resolve only the visual variant. Never change record.artId or definition.id.
    const selected=window.R45FragmentArtKey?.(record);
    const fragmentArt=["mugen","senya","seiki"].includes(selected)?selected:null;
    const gold=selected==='eldora';
    const art=gold?'eldora':fragmentArt?'r45-'+fragmentArt:'route-'+String(artId).padStart(2,'0');
    const modern=record.generation>=2;
    const pointValue=effective,scaled=modern||effective!==Retune.base(record);
    const strength=legacy?FragmentPoints.strength(pointValue):Retune.strength(pointValue);
    const level=scaled?Math.floor(strength.level):record.level;
    const points=pointValue/FragmentPoints.unit;
    const minimum=record.tutorial ? 0 : guardianMinimum(pointValue);
    const rankWeights=modern ? FragmentPoints.weights(record.rank) : null;
    const fx=Fragments.effects(record);
    const bias=record.generation===3?id=>Fragments.affinity(record.types,SPECIES[id]):record.element;
    if(record.generation===3)for(const id of record.pool){
      const k=SPECIES[id].rank;
      rankWeights[k]??=5;
      if(fx.rare&&record.rank<7){
        if(k>record.rank)rankWeights[k]=5+5*fx.rare;
        if(k===record.rank&&record.types.some(id=>Fragments.FAMILY.some(t=>t.id===id)))rankWeights[k]=70+25*fx.rare;
      }
    }
    const definition={fx,
      id:artId,routeId:id,key:id,name,theme:record.theme,element:record.element,
      fragmentRank:record.rank,fragmentTutorial:record.tutorial,
      ...(gold?{fragmentArt:'eldora'}:fragmentArt?{fragmentArt}:{}),
      ...(scaled?{fragmentPoints:pointValue}:{}),
      level,levelSpan:record.floors-1,boss:record.boss,floors:record.floors,
      unlock:record.rank,deep:record.rank>=RANKS.indexOf('B')
    };
    const pool=record.pool.filter(species=>isWildSpecies(record,species));
    // Roll once per encounter. Habitat generation, guardians and recruitment
    // continue to use the original residents and eligibility rules.
    const rare=record.rank>=7 ? pool.filter(id=>SPECIES[id].rank===8) : [];
    const common=rare.length ? pool.filter(id=>SPECIES[id].rank<8) : pool;
    const rareChance=(fx.rare||0)*.05+(record.rank===9 ? .20 : record.rank===8 ?
      .10+.05*Math.min(1,Math.max(0,(Retune.base(record)/1000-81)/18)) : .05);
    const rareWeight=id=>!modern||record.rank===9&&record.generation!==3?1:EnemyFormation.affinity(id,bias);
    function pickRare(random) {
      if(!modern || record.rank===9&&record.generation!==3)return rare[Math.floor(random()*rare.length)];
      const weight=rareWeight;
      let roll=random()*rare.reduce((total,id)=>total+weight(id),0);
      return rare.find(id=>(roll-=weight(id))<0) ?? rare.at(-1);
    }
    function wildCandidates() {
      if(!rare.length)return EnemyFormation.candidates(pool,{rankWeights});
      const ids=new Set(EnemyFormation.candidates(common,{rankWeights}));
      for(const id of rare) {
        for(const candidate of EnemyFormation.candidates(common,{anchors:[id],rankWeights}))ids.add(candidate);
      }
      return pool.filter(id=>ids.has(id));
    }
    const escortPool=record.generation===3?record.escorts:guardianPool(record,pool);
    const guardianEscort=species=>escortPool.includes(species);
    const cleared=story=>Boolean(Fragments.find(story,id)?.claimed);
    const unlocked=story=>(story?.arenaWins ?? 0)>=3 && Boolean(Fragments.find(story,id));
    const canEnter=story=>Mine.canEnter(story) && unlocked(story);
    const entryGate=game=>atMark(game,'mineExit');
    const atGuardian=game=>atMark(game,'mineBoss');
    const matches=(run,world)=>run?.dungeonId===id && run.seed===record.seed &&
      world?.area==='mine' && world.seed===record.seed;
    const isCurrent=(run,game)=>matches(run,game) && game.mapSystem===engine;
    const floorLimit=()=>record.floors;
    let guardian;

    function generate(seed,number,_layout,context) {
      const finalFloor=number===record.floors;
      const floor=Dungeon.generate(id+'/'+seed,number,{variable:true,environment,finalFloor});
      floor.kind='mine';
      if(number===1)floor.rooms[floor.startId].mineMark={id:'mineExit',...floor.spawn};
      if(finalFloor) {
        const room=floor.rooms[floor.stairRoomId],{x,y}=room.stairs;
        room.tiles[y][x]='.';
        room.mineMark={id:'mineBoss',x,y};
      } else Dungeon.placeNearbyStairs(floor);
      // Older in-progress expeditions must retain the sites they already visited.
      const lootSeed=context?.run?.expeditionSeed ?? seed;
      FieldLoot.decorate(floor,lootSeed,definition,layout,{upper:true});
      // Decorate the fixed chart last. Never replace rooms or move existing loot.
      const run=context?.run,events=window.DungeonEvents;
      if(!run || !events || (run.eventPolicy===undefined && (number!==1 || context.resume)))return floor;
      events.enterFloor(run,route,number,context.story,{layout,resume:context.resume});
      const decorated=events.apply(floor,run,route,layout);
      if(decorated!==floor&&decorated.event?.kind==='ancient')
        FieldLoot.decorate(decorated,lootSeed,definition,layout,{upper:true,variant:'ancient'});
      return events.afterLoot(decorated,run,route,layout,context.story);
    }

    function prepareArt(onReady) {
      if(typeof Image==='undefined')return;
      guardian=MonsterArt.guardian(record.boss);
      if(!guardian.complete)guardian.addEventListener('load',onReady,{once:true});
    }

    function drawRoom(ctx,room,number) {
      RouteArt.drawRoom(ctx,room,number,definition);
      if(room.mineMark?.id==='mineBoss' && guardian?.naturalWidth>0) {
        const {x,y}=room.mineMark,width=32;
        const height=Math.round(width*guardian.naturalHeight/guardian.naturalWidth);
        ctx.imageSmoothingEnabled=false;
        ctx.drawImage(guardian,x*16-8,(y+1)*16-height-2,width,height);
      }
    }

    function enter(game,story,expeditionSeed) {
      if(!canEnter(story) || !DungeonRoutes.atFragmentGate(game))return null;
      if(!isUint32(expeditionSeed)){
        expeditionSeed=SessionRandom.fresh();
      }
      const seed=record.seed;
      const run={version:1,grandMarket:1,...(gold?{eldora:Eldora.fresh()}:{}),loot45:true,dungeonId:id,seed,fragmentPower:effective,expeditionSeed,rng:seedState(id+'/encounters',expeditionSeed),
        steps:0,fights:0,lastStep:null,
        returnWorld:game.snapshot()};
      heal(story);
      game.startCampaignDungeon(seed,engine,{run,story});
      return run;
    }

    function onStep(run,game,story) {
      if(!isCurrent(run,game) || game.script || game.motion || game.paused)return null;
      const {x,y}=game.player;
      const position=[game.floorNumber,game.roomId,x,y].join('/');
      if(run.lastStep===position)return null;
      run.lastStep=position;
      if(run.steps<Number.MAX_SAFE_INTEGER)run.steps++;
      if(Mine.consumePurification(run) || game.floorNumber===record.floors ||
          game.room.tiles[y][x]==='>' || entryGate(game))return null;
      const random=()=>BattleCore.randomDraw(run);
      if(random()>=Mine.RATE)return null;
      const encounter=wildEncounter(game.floorNumber,random,run.expeditionSeed!==undefined);
      if(encounter)if(run.fights<Number.MAX_SAFE_INTEGER)run.fights++;
      return encounter;
    }

    function frequencies(run,game){
      if(game.floorNumber===record.floors)return new Map();
      const options={rankWeights,element:modern?bias:null};
      if(!rare.length)return EnemyFormation.chances(pool,options);
      const chance=common.length?rareChance:1;
      const sum=rare.reduce((n,id)=>n+rareWeight(id),0);
      return EnemyFormation.mix([[1-chance,EnemyFormation.chances(common,options)],
        ...rare.map(id=>[chance*rareWeight(id)/sum,EnemyFormation.chances(common,{...options,anchors:[id]})])]);
    }
    function wildEncounter(number,random,vary) {
      const lv=Math.min(99,level+number-1);
      const scale=scaled ? strength.scale : 1+record.rank*.024;
      let formation;
      if(rare.length){
        // Some imported charts have no alternative residents. Keep one valid
        // encounter rather than silently failing or introducing a new species.
        const anchors=(!common.length || random()<rareChance) ? [pickRare(random)] : [];
        formation=EnemyFormation.build(common,random,{anchors,rankWeights,element:modern?bias:null});
      }else{
        formation=EnemyFormation.build(pool,random,modern?{rankWeights,element:bias}:undefined);
      }
      const enemies=formation.map(species=>({species,lv,scale}));
      if(!enemies.length)return null;
      return {kind:'wild',name:'野生の魔物',dungeonId:numericId,floorNumber:number,enemies,
        ...(vary ? {varyAttackChoices:true} : {}),
        seed:Math.floor(random()*uintRange)};
    }

    function nestEncounter(number,meta) {
      const stream={rng:meta.seed};
      const encounter=wildEncounter(number,()=>BattleCore.randomDraw(stream),false);
      return encounter && {...encounter,name:'魔物の巣',observationHidden:true,dungeonEvent:meta};
    }

    const bossLevel=Math.min(99,level+record.floors+1);
    const bossScale=scaled ? strength.bossScale : 1.18+record.rank*.027;
    function shadowEnemy(species) {
      // Old optional battles always use the chart's original level, even after retuning.
      if(record.rank<RANKS.indexOf('SS'))return {species,lv:record.level,scale:1};
      // The upper tiers follow this expedition's guardian curve. The standard
      // X bonus is applied once by BattleCore after the HP override.
      return {species,lv:bossLevel,scale:bossScale,hp:Math.ceil(minimum*.5)};
    }

    function boss(run,game,story) {
      if(!isCurrent(run,game) || game.floorNumber!==record.floors || !atGuardian(game))return null;
      const species=record.boss,lv=bossLevel;
      const monster=Companions.enemyMonster(species,lv);
      const scale=bossScale;
      const stats=Companions.battleStats(monster,scale,false);
      const hp=Math.max(minimum,Math.floor(stats.hp*(scaled ? strength.hpScale : 1.35+record.rank*.13)));
      const seed=Math.floor(BattleCore.randomDraw(run)*uintRange);
      const stream={rng:(seed^0x6f73516d)>>>0};
      const formation=EnemyFormation.build(escortPool,()=>BattleCore.randomDraw(stream),{
        anchors:[species],element:record.element
      });
      const escortLevel=Math.max(1,lv-(record.tutorial?4:3));
      const escortScale=scaled ? strength.scale*.92 : record.tutorial?.66:.82;
      const enemies=[{species,lv,scale,hp},...formation.slice(1).map(species=>({species,lv:escortLevel,scale:escortScale}))];
      if(record.rank===9 || !legacy&&Retune.high(effective)) {
        for(const entry of enemies.slice(1)) {
          const escort=Companions.enemyMonster(entry.species,entry.lv);
          entry.hp=Math.max(!legacy&&Retune.high(effective)?Math.ceil(hp*Retune.config.escort):10000,Companions.battleStats(escort,entry.scale,false).hp);
        }
      }
      return {kind:'boss',name:SPECIES[species].name,dungeonId:numericId,floorNumber:game.floorNumber,
        firstClear:!cleared(story),enemies,seed};
    }

    function returnTown(game,run,story,reason,firstClear=false) {
      if(!isCurrent(run,game) || !['exit','stone','clear','loss'].includes(reason))return false;
      if(reason==='exit' && !entryGate(game) || reason==='clear' && !atGuardian(game) ||
        reason==='stone' && !(story.bag.return>0))return false;
      // Meet the teacher back at the very stone the player used to depart.
      const lesson=firstClear&&reason==='clear'&&record.tutorial&&story.r47&&!story.r47.seen['tune-return'];
      const destination=reason==='exit'||lesson ? run.returnWorld : Mine.safeTown(game.snapshot(),run);
      if(gold&&!Eldora.valid(run,story.gold))return false;
      if(!game.restore(destination))return false;
      if(gold)Eldora.settle(story,run.eldora,reason);
      if(reason==='stone')story.bag.return--;
      heal(story);
      return true;
    }

    function valid(run,world) {
      if(gold ? !Eldora.valid(run,story?.gold) : run?.eldora!==undefined)return false;
      return Boolean((legacy?run?.fragmentPower===undefined:run?.fragmentPower===effective) && run?.dungeonId===id && run.seed===record.seed && (run.floorEvents===undefined || run.eventPolicy!==undefined) &&
        (run.expeditionSeed===undefined || isUint32(run.expeditionSeed)) &&
        Mine.valid({...run,loot:undefined}) && FieldLoot.valid(run,world,record.floors) &&
        (!world || (matches(run,world) && world.gender===run.returnWorld.gender && world.lootLayout===layout &&
          Number.isInteger(world.floorNumber) && world.floorNumber>=1 && world.floorNumber<=record.floors)));
    }

    const engine=Object.freeze({
      NAME:name,FLOORS:record.floors,LOOT_LAYOUT:layout,RATE:Mine.RATE,floorLimit,generate,
      prepareArt,drawRoom,isWalkable:Mine.isWalkable,arrival:Mine.arrival,fieldAction:Mine.fieldAction,
      drawForeground:(ctx,room,x,y,left,top)=>RouteArt.drawForeground(ctx,room,x,y,left,top,definition),
      enter,canEnter,entryGate,atGuardian,onStep,boss,guardianEscort,returnTown,valid,
      wildCandidates,frequencies,nestEncounter,shadowEnemy,
      trap(run,n,site){
        const r=DungeonEvents.rng(['treasury',run.expeditionSeed,site.id]);
        const encounter=wildEncounter(n,r,true);
        if(!encounter)return null;
        encounter.eldoraTrap=site.id;encounter.name='呪われた宝箱';
        for(const unit of encounter.enemies)unit.scale*=1.25;
        return encounter
      }
    });
    const route=Object.freeze({
      id,sourceId:numericId,fragment:true,power:legacy?null:effective,record,rank:record.rank,definition,engine,canEnter,
      name,description:record.generation===3?Fragments.summary(record.types).join('。')+'。最奥にヌシが待つ。':'二つの断片を調律して開いた星路。最奥にヌシが待つ。',
      hint:'最奥　星路のヌシ',introArt:art,backgroundId:art,wildMusic:'blade-and-whistle',
      wildEncounter:'野生の魔物',unlocked,cleared,unlockHint:'E級格闘場で優勝して解放。'
    });
    if(!routes.has(record))routes.set(record,new Map());
    routes.get(record).set(cacheKey,route);
    return route;
  }

  return Object.freeze({forRecord,forBattleId,isWildSpecies});
})();
