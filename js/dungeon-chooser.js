window.ObservationRoutes = (() => {
  'use strict';

  const {SPECIES,RANKS,SIZES,ITEMS}=BattleData;
  const layout=Mine.LOOT_LAYOUT;
  const uintRange=4294967296;
  const stages=[
    [100,'G','D',8,4,5,210],
    [200,'F','C',10,7,10,420],
    [300,'E','B',12,11,15,800],
    [400,'D','A',14,13,20,1400],
    [500,'C','S',16,15,24,2400],
    [600,'B','SS',22,23,42,7000]
  ];
  // v152's nine gates, in the same reading order and with the same affinities.
  const doors=Object.freeze([
    [['devil','angel'],'night','dawn',18,'#f1d88c'],
    [['cat','beetle'],'quartz','shade',4,'#bb96ed'],
    [['dragon','bird'],'sky','tide',5,'#86d3e8'],
    [['golem','ifrit'],'ember','ember',13,'#ffa46c'],
    [['snail','seed'],'moss','leaf',10,'#acc974'],
    [['fox','ghost'],'night','shade',12,'#cba8d6'],
    [['eye','fish'],'water','dawn',8,'#b7dce8'],
    [['bat','mush'],'ember','ember',2,'#ec9d82'],
    [['ram','crab'],'quartz','volt',11,'#e7ca69']
  ].map(([forms,theme,element,artId,color],index)=>Object.freeze({
    index,forms:Object.freeze(forms),theme,element,artId,color,
    name:forms.map(form=>Object.values(SPECIES).find(species=>species.form===form).family).join(' × ')
  })));
  const eligible=Object.values(SPECIES).filter(species=>species.scout &&
    !species.boss && !species.specialOnly && !species.rewardOnly && !species.trainingOnly &&
    species.rank<RANKS.indexOf('★') && species.size<SIZES.indexOf('X') &&
    !Object.hasOwn(OriginalRoutesData.localScouts,species.id));
  const thresholds=stages.map(row=>row[0]);
  // Keep the seeded guardian roster from R40-6. Mid-battle saves and the
  // victory receipt both derive its ID from the door, seed and pool length.
  const lastOriginalGuardian=1103;
  const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
  const badges=['第1星路','第2星路','第3星路','第4星路','第5星路','第6星路'];
  const doorDigits=['010110010010111','111001111100111','111001111001111',
    '101101111001001','111100111001111','111100111101111',
    '111001010010010','111101111101111','111101111001111'];
  const wildName=OriginalMine.WILD_NAME;
  const baseRoutes=stages.map(([threshold,min,max,floors,balanceId,level,guardianHp],index)=>{
    const name='観測の星路・'+badges[index];
    const rankMin=RANKS.indexOf(min),rankMax=RANKS.indexOf(max);
    const definition=Object.freeze({
      id:4,balanceId,routeId:'observation-'+threshold,key:'observation-'+threshold,name,
      theme:'quartz',element:'dawn',floors,rankMin,rankMax,level,levelSpan:Math.floor(level/10)+2,
      unlock:balanceId===23 ? 7 : OriginalRoutesData.dungeons[balanceId].unlock,
      guardianHp,deep:threshold===600
    });
    const depthPools=doors.map(({forms})=>{
      const wild=eligible.filter(species=>forms.includes(species.form) && species.rank>=rankMin && species.rank<=rankMax);
      if(!wild.length || !wild.some(species=>species.rank===rankMax))throw Error(name+' の扉に候補がありません');
      return Object.freeze({
        wild:Object.freeze(wild.map(species=>species.id)),
        guardians:Object.freeze(wild.filter(species=>species.rank===rankMax && species.id<=lastOriginalGuardian).map(species=>species.id))
      });
    });
    const route={
      id:definition.routeId,sourceId:100+index,observation:true,threshold,badge:badges[index],name,
      rankRange:min+'〜'+max,definition,introArt:'route-04',backgroundId:'route-04',
      description:threshold+'種登録で解放。'+min+'〜'+max+'ランク。全'+floors+'階。',
      hint:'B1の九つの扉から、探したい2種族の入口を選ぶ。',
      unlockHint:'一度でも仲間にした魔物を'+threshold+'種登録すると解放。',
      unlocked:(story,owned=Observation.progress(story).owned)=>owned>=threshold,
      cleared:story=>Boolean(story?.observationClears?.includes(threshold)),
      pools:Object.freeze(depthPools)
    };
    route.engine=makeEngine(route);
    return Object.freeze(route);
  });
  const byId=new Map(baseRoutes.map(route=>[route.id,route]));
  const bySourceId=new Map(baseRoutes.map(route=>[route.sourceId,route]));
  const selected=new WeakMap();
  const get=id=>byId.get(id) ?? null;
  const forBattleId=id=>bySourceId.get(id) ?? null;
  const pools=(route,index)=>route?.pools?.[index] ?? null;

  function seedState(...values) {
    let result=2166136261;
    for(const character of JSON.stringify(values))result=Math.imul(result^character.charCodeAt(0),16777619);
    return result>>>0;
  }

  function forRun(run) {
    const base=get(run?.dungeonId);
    if(!base || run.observationGate===undefined)return base;
    if(!Number.isInteger(run.observationGate))return null;
    const door=doors[run.observationGate], pool=pools(base,run.observationGate);
    if(!door || !pool)return null;
    const cached=selected.get(run);
    if(cached?.index===door.index && cached.seed===run.seed)return cached.route;
    const stream={rng:seedState(base.id,run.seed,door.index,'guardian')};
    const boss=pool.guardians[Math.floor(BattleCore.randomDraw(stream)*pool.guardians.length)];
    const backgroundId='route-'+String(door.artId).padStart(2,'0');
    const definition=Object.freeze({...base.definition,id:door.artId,theme:door.theme,element:door.element,boss});
    const route={...base,definition,door,backgroundId,introArt:backgroundId};
    route.engine=makeEngine(route);
    selected.set(run,{index:door.index,seed:run.seed,route:Object.freeze(route)});
    return route;
  }

  function options(story) {
    const owned=Observation.progress(story).owned;
    return baseRoutes.map(route=>{
      const unlocked=route.unlocked(story,owned),cleared=route.cleared(story),canEnter=route.engine.canEnter(story,owned);
      const reason=!unlocked ? route.unlockHint : canEnter ? '' : '職人通りの預かり所で出撃する仲間を選ぼう。';
      return {route,unlocked,cleared,canEnter,reason};
    });
  }

  function restore(raw,ownedStory=raw) {
    if(!Array.isArray(raw?.observationClears) && !Array.isArray(raw?.observationNotices))return {};
    const owned=Observation.progress(ownedStory).owned;
    const keep=key=>Array.isArray(raw[key]) ? thresholds.filter(step=>step<=owned && raw[key].includes(step)) : [];
    const observationClears=keep('observationClears'),observationNotices=keep('observationNotices');
    return {
      ...(observationClears.length ? {observationClears} : {}),
      ...(observationNotices.length ? {observationNotices} : {})
    };
  }

  function notifyNew(story) {
    if (!story?.flags?.audienceComplete || story.observationNotices?.length===baseRoutes.length)return [];
    const owned=Observation.progress(story).owned;
    const opened=baseRoutes.filter(route=>route.unlocked(story,owned) && !story.observationNotices?.includes(route.threshold));
    if(opened.length)(story.observationNotices ??= []).push(...opened.map(route=>route.threshold));
    return opened;
  }

  function atEntrance(game) {
    return game?.area==='town' && game.room?.key==='trail' && game.interaction()?.id==='observationGate';
  }

  function hall(seed) {
    const w=19,h=13,spawn={x:9,y:10};
    const tiles=Array.from({length:h},(_,y)=>Array.from({length:w},(_,x)=>x===0 || y===0 || x===w-1 || y===h-1 ? '#' : '.'));
    const observationDoors=doors.map(door=>({
      id:'observationDoor',eventId:'observationDoor',mode:'step',gate:door.index,
      x:4+(door.index%3)*5,y:2+Math.floor(door.index/3)*3
    }));
    const room={
      id:0,gx:0,gy:0,w,h,tiles,theme:'shrine',exits:{},seed:seedState(seed,'hall'),
      name:'九つの扉',observationDoors,mineMark:{id:'mineExit',...spawn}
    };
    return {seed,floorNumber:1,kind:'mine',rooms:[room],startId:0,stairRoomId:0,spawn,observationDoors};
  }

  function drawDoors(ctx,room) {
    ctx.save();
    for(const mark of room.observationDoors ?? []) {
      const x=mark.x*16,y=mark.y*16;
      ctx.fillStyle='#1c2532';
      ctx.fillRect(x+1,y+4,14,11);
      ctx.fillRect(x+3,y+1,10,3);
      ctx.fillStyle='#6b7781';
      ctx.fillRect(x+1,y+4,2,10);
      ctx.fillRect(x+13,y+4,2,10);
      ctx.fillRect(x+3,y+1,10,1);
      ctx.fillStyle=doors[mark.gate].color;
      for(const [j,px] of [...doorDigits[mark.gate]].entries()) {
        if(px==='1')ctx.fillRect(x+5+(j%3)*2,y+4+Math.floor(j/3)*2,2,2);
      }
    }
    ctx.restore();
  }

  function chooseDoor(run,game,story,index) {
    const route=get(run?.dungeonId);
    if(!route || !route.unlocked(story) || run.observationGate!==undefined ||
        game?.area!=='mine' || game.mapSystem!==route.engine || game.seed!==run.seed ||
        game.floorNumber!==1 || !Number.isInteger(index) || !doors[index])return false;
    run.observationGate=index;
    const chosen=forRun(run);
    game.loadCampaignDungeon(2,chosen.engine);
    return true;
  }

  function heal(story) {
    for(const monster of story.roster) {
      const stats=Companions.battleStats(monster);
      monster.hp=stats.hp;
      monster.mp=stats.mp;
    }
  }

  function partyFits(units) {
    return units.every(unit=>unit && Companions.speciesSlots(unit.species)!==null) &&
      units.reduce((total,unit)=>total+Companions.speciesSlots(unit.species),0)<=Companions.CAPACITY;
  }

  function validBattle(run,world,battle,story) {
    const route=forRun(run);
    if(!route?.door || !world || !route.unlocked(story) ||
        battle?.dungeonId!==route.sourceId || battle?.floorNumber!==world?.floorNumber ||
        world.floorNumber<2 || world.floorNumber>route.definition.floors ||
        !Array.isArray(battle.enemies) || !battle.enemies.length || !partyFits(battle.enemies))return false;
    const {wild}=pools(route,route.door.index);
    if(!battle.enemies.every(unit=>wild.includes(unit.species)))return false;
    return battle.kind==='boss'
      ? world.floorNumber===route.definition.floors && battle.enemies[0].species===route.definition.boss &&
        Boolean(run.observationRewarded)===(battle.outcome==='win')
      : battle.kind==='wild' && !run.observationRewarded;
  }

  function claim(story,run,battle) {
    const route=forRun(run);
    if(!route?.door || !route.unlocked(story) || battle?.kind!=='boss' || battle?.outcome!=='win' ||
       battle.dungeonId!==route.sourceId || battle.floorNumber!==route.definition.floors ||
       battle.enemies?.[0]?.species!==route.definition.boss || run.observationRewarded)return [];
    const first=!route.cleared(story);
    if(first)(story.observationClears ??= []).push(route.threshold);
    run.observationRewarded=true;
    const prize={return:1};
    if(first)prize.elixir=2;
    if(BattleCore.randomDraw(battle)<.015)prize.mirror=1;
    return Object.entries(prize).flatMap(([id,count])=>{
      const previous=story.bag[id] ?? 0, gained=Math.max(0,Math.min(count,9999-previous));
      if(!gained)return [];
      story.bag[id]=previous+gained;
      return [ITEMS[id].name+' ×'+gained];
    });
  }

  function makeEngine(route) {
    const {id,definition,door,sourceId}=route;
    const {floors,rankMin,rankMax,level,levelSpan,guardianHp}=definition;
    const wild=door ? pools(route,door.index).wild : [];
    const balanceId=stages[sourceId-100][4];
    const atMark=(game,id)=>game?.area==='mine' && game.room?.mineMark?.id===id &&
      game.player.x===game.room.mineMark.x && game.player.y===game.room.mineMark.y;
    const entryGate=game=>atMark(game,'mineExit'),atGuardian=game=>atMark(game,'mineBoss');
    const matches=(run,world)=>run?.dungeonId===id && run.seed===world?.seed && world?.area==='mine';
    const isCurrent=(run,game)=>matches(run,game) && game.mapSystem===engine;
    const canEnter=(story,owned)=>route.unlocked(story,owned) && Mine.canEnter(story) &&
      Companions.activeParty(story).length>0;
    const depth=number=>clamp((number-2)/(floors-2),0,1);
    const levelAt=number=>level+Math.floor(levelSpan*depth(number));
    let guardianImage;

    function generate(seed,number,_layout,context) {
      if(number===1)return hall(seed);
      const finalFloor=number===floors;
      const floor=Dungeon.generate(id+'/'+door.index+'/'+seed,number,{
        variable:true,environment:door.theme,finalFloor
      });
      floor.kind='mine';
      if(finalFloor) {
        const room=floor.rooms[floor.stairRoomId],{x,y}=room.stairs;
        room.tiles[y][x]='.';
        room.mineMark={id:'mineBoss',x,y};
      } else Dungeon.placeNearbyStairs(floor);
      return DungeonEvents.extendedFloor(floor,seed,definition,layout,context,route);
    }

    function prepareArt(onReady) {
      if(!door || typeof Image==='undefined')return;
      guardianImage=MonsterArt.guardian(definition.boss);
      if(!guardianImage.complete)guardianImage.addEventListener('load',onReady,{once:true});
    }

    function drawRoom(ctx,room,number) {
      RouteArt.drawRoom(ctx,room,number,definition);
      if(number===1)drawDoors(ctx,room);
      if(room.mineMark?.id==='mineBoss' && guardianImage?.naturalWidth>0) {
        const {x,y}=room.mineMark,width=32;
        const height=Math.round(width*guardianImage.naturalHeight/guardianImage.naturalWidth);
        ctx.imageSmoothingEnabled=false;
        ctx.drawImage(guardianImage,x*16-8,(y+1)*16-height-2,width,height);
      }
    }

    function fieldAction(game) {
      const {x,y}=game.player;
      return game.room.observationDoors?.find(mark=>mark.x===x && mark.y===y) ?? Mine.fieldAction(game);
    }

    function valid(run,world) {
      if(run?.dungeonId!==id || !DungeonEvents.extendedRun(run,route) || !Mine.valid({...run,loot:undefined}) ||
         !FieldLoot.valid(run,world,floors) || (run.observationRewarded!==undefined && run.observationRewarded!==true))return false;
      if(!world)return true;
      return matches(run,world) && world.gender===run.returnWorld.gender && world.lootLayout===layout &&
        Number.isInteger(world.floorNumber) && world.floorNumber>=1 && world.floorNumber<=floors &&
        Boolean(door)===(world.floorNumber>1) && (!run.observationRewarded || world.floorNumber===floors);
    }

    function enter(game,story,seed) {
      if(!canEnter(story) || !atEntrance(game) || (typeof seed!=='string' && !Number.isFinite(seed)))return null;
      const run={version:1,dungeonId:id,seed,rng:seedState(id,seed),steps:0,fights:0,lastStep:null,
        returnWorld:game.snapshot()};
      DungeonEvents.beginExtended(run,story);
      heal(story);
      game.startCampaignDungeon(seed,engine,{run,story});
      return run;
    }

    function habitat(game){
      const favored=rankMin+Math.round(depth(game.floorNumber)*(rankMax-rankMin));
      const rankWeights=RANKS.map((_,rank)=>rank<rankMin || rank>rankMax ? 0 : Math.max(.4,8/3**Math.abs(rank-favored)));
      return {rankWeights};
    }
    function frequencies(run,game){
      return door && game.floorNumber>=2 ? EnemyFormation.chances(wild,habitat(game)) : new Map();
    }
    function onStep(run,game) {
      if(!door || game.floorNumber<2 || !isCurrent(run,game) || game.script || game.motion || game.paused)return null;
      const {x,y}=game.player, position=[game.floorNumber,game.roomId,x,y].join('/');
      if(run.lastStep===position)return null;
      run.lastStep=position;
      if(run.steps<Number.MAX_SAFE_INTEGER)run.steps++;
      if(Mine.consumePurification(run) || game.room.tiles[y]?.[x]==='>' || atGuardian(game))return null;
      const random=()=>BattleCore.randomDraw(run);
      if(random()>=Mine.RATE)return null;
      const enemies=EnemyFormation.build(wild,random,habitat(game)).map(species=>({
        species,lv:clamp(levelAt(game.floorNumber)+Math.floor(random()*3)-1,1,99),
        scale:.94+balanceId*.003,statMultipliers:{hp:OriginalRoutesData.enemyHpScale[definition.unlock]}
      }));
      if(!enemies.length)return null;
      if(run.fights<Number.MAX_SAFE_INTEGER)run.fights++;
      return {kind:'wild',name:wildName,dungeonId:sourceId,floorNumber:game.floorNumber,enemies,
        seed:Math.floor(random()*uintRange)};
    }

    function boss(run,game,story) {
      if(!door || !isCurrent(run,game) || game.floorNumber!==floors || !atGuardian(game) || run.observationRewarded)return null;
      const species=definition.boss,lv=clamp(levelAt(floors)+3,1,99),scale=1.12+balanceId*.009;
      const stats=Companions.battleStats(Companions.enemyMonster(species,lv),scale);
      const seed=Math.floor(BattleCore.randomDraw(run)*uintRange),stream={rng:seed^0x6f73516d};
      const formation=EnemyFormation.build(wild.filter(id=>id!==species),()=>BattleCore.randomDraw(stream),{anchors:[species]});
      const enemies=[
        {species,lv,scale,hp:Math.max(stats.hp,guardianHp)},
        ...formation.slice(1).map(species=>({species,lv:Math.max(1,lv-3),scale:.82}))
      ];
      return {kind:'boss',name:SPECIES[species].name,dungeonId:sourceId,floorNumber:floors,enemies,
        firstClear:!route.cleared(story),seed};
    }

    function returnTown(game,run,story,reason) {
      if(!isCurrent(run,game) || !['exit','stone','clear','loss'].includes(reason))return false;
      if(reason==='exit' && !entryGate(game) || reason==='clear' && (!atGuardian(game) || !run.observationRewarded) ||
        reason==='stone' && !(story.bag.return>0))return false;
      const destination=reason==='exit' ? run.returnWorld : Mine.safeTown(game.snapshot(),run);
      if(!game.restore(destination))return false;
      if(reason==='stone')story.bag.return--;
      heal(story);
      return true;
    }

    const engine=Object.freeze({
      NAME:route.name,FLOORS:floors,LOOT_LAYOUT:layout,RATE:Mine.RATE,floorLimit:()=>floors,contentFloor:number=>number,
      generate,prepareArt,drawRoom,drawForeground:(ctx,room,x,y,left,top)=>RouteArt.drawForeground(ctx,room,x,y,left,top,definition),
      isWalkable:Mine.isWalkable,arrival:Mine.arrival,fieldAction,enter,canEnter,entryGate,atGuardian,valid,onStep,frequencies,boss,returnTown
    });
    return engine;
  }

  return Object.freeze({doors,get,forRun,forBattleId,pools,options,restore,notifyNew,atEntrance,chooseDoor,validBattle,claim});
})();


window.DungeonChooser = (() => {
  'use strict';

  function node(tag,text,style) {
    const element=document.createElement(tag);
    if (text) element.textContent=text;
    if (style) element.className=style;
    return element;
  }

  function create(options,enter) {
    const list=node('ul','','dungeon-destinations');
    list.id='dungeonDestinations';
    for (const {route,unlocked,cleared,canEnter,reason} of options) {
      const row=node('li','','dungeon-destination');
      const picture=window.DungeonIntro?.illustration(route.introArt);
      if (picture) {
        picture.loading='lazy';
        picture.className='dungeon-destination-art';
        picture.addEventListener('error',()=>picture.remove(),{once:true});
        row.append(picture);
      }

      const body=node('div','','dungeon-destination-text');
      const head=node('div','','dungeon-destination-head');
      const name=node('h3',route.name);
      const badge=node('span',cleared?'踏破済み':unlocked?'解放済み':'未解放','dungeon-destination-status');
      badge.dataset.available=String(unlocked);
      head.append(name,badge);
      const summary=[];
      if (route.engine.FLOORS) summary.push('全'+route.engine.FLOORS+'階');
      if (route.observation) summary.push(route.threshold+'種登録で解放',route.rankRange+'ランク');
      if (route.definition) summary.push('敵 Lv.'+route.definition.level+'前後');
      if (route.recommendedRank) summary.push('推奨 '+route.recommendedRank);
      if (unlocked && route.hint) summary.push(route.hint);
      body.append(head);
      if (summary.length) body.append(node('p',summary.join('　／　'),'dungeon-destination-details'));
      if (!route.observation) body.append(node('p',route.description,'dungeon-destination-description'));
      if (reason) body.append(node('p',reason,'dungeon-destination-requirement'));

      const button=node('button',canEnter?'入室する':'入室できない',canEnter?'primary dungeon-enter':'sub-action dungeon-enter');
      button.type='button';
      button.dataset.dungeonEnter=route.id;
      button.disabled=!canEnter;
      button.setAttribute('aria-label',route.name+'に'+(canEnter?'入室する':'入室できない'));
      button.addEventListener('click',()=>enter(route.id));
      body.append(button);
      row.append(body);
      list.append(row);
    }
    if (!list.children.length) list.append(node('li','行けるダンジョンはまだありません。','dungeon-destination'));
    return list;
  }

  const status=option=>option.cleared ? 'cleared' : option.unlocked ? 'open' : 'locked';
  const filterLabels=[['all','すべて'],['open','未踏破'],['cleared','踏破済み'],['locked','未解放']];
  const pageSize=6;

  function objective(story, options=DungeonRoutes.options(story)) {
    const step=Story.objectiveStep(story);
    return step.point==='dungeonGate' && options.some(option=>option.route.id===step.routeId && option.unlocked && !option.cleared)
      ? step.routeId : null;
  }

  function control(label, className, onClick) {
    const button=node('button',label,className);
    button.type='button';
    button.onclick=onClick;
    return button;
  }

  function restoreDirectory(page,state={}) {
    const scroller=page.closest('#dialogBody');
    const focus=[...page.querySelectorAll('[data-directory-focus]')].find(button=>button.dataset.directoryFocus===state.focus);
    (focus ?? page.querySelector('.dungeon-directory-filters [aria-pressed="true"]'))?.focus({preventScroll:true});
    if(scroller)scroller.scrollTop=state.scroll ?? 0;
  }

  function createDirectory(options,{enter,inspect,goalId=null,state={},story}) {
    const ordered=options.filter(option=>option.unlocked || !option.route.secret);
    const last=ordered.findIndex(o=>o.unlocked&&o.route.id===story?.lastTrip);
    if(last>0)ordered.unshift(ordered.splice(last,1)[0]);
    const chapter=r=>r.starCave?'洞穴':r.observation?'観測':r.sourceId<20?'通常':r.sourceId===20?'表最終':'裏';
    const goalIndex=ordered.findIndex(option=>option.unlocked && option.route.id===goalId);
    if(goalIndex>0)ordered.unshift(ordered.splice(goalIndex,1)[0]);
    const page=node('div','','dungeon-directory');
    const tools=node('div','','dungeon-directory-tools');
    const filters=node('div','','dungeon-directory-filters');
    filters.setAttribute('role','group');
    filters.setAttribute('aria-label','ダンジョンを絞り込む');
    const visibleFilters=filterLabels.filter(([value])=>value==='all'||ordered.some(option=>status(option)===value));
    if(!visibleFilters.some(([value])=>value===state.filter))state.filter='all';
    if(!Number.isInteger(state.page))state.page=0;
    const nav=node('div','','dungeon-directory-pager');
    nav.setAttribute('role','group');
    nav.setAttribute('aria-label','ダンジョン一覧のページ');
    const previous=control('前へ','',()=>movePage(-1));
    const next=control('次へ','',()=>movePage(1));
    previous.dataset.directoryPage='prev';
    next.dataset.directoryPage='next';
    const counter=node('span');
    counter.setAttribute('aria-live','polite');
    nav.append(previous,counter,next);
    const list=node('ul','','dungeon-directory-list');
    list.id='dungeonDestinations';
    page.append(tools,list);
    const query=RUI.search('星路名で検索',state.q||'',v=>{state.q=v;state.page=0;render()});
    const chapters=RUI.choice(['全章',...new Set(ordered.map(o=>chapter(o.route)))].map(x=>[x,x]),state.chapter||'全章',v=>{state.chapter=v;state.page=0;render()});
    tools.append(query,chapters,filters,nav);

    function capture(button){
      state.scroll=page.closest('#dialogBody')?.scrollTop ?? 0;
      state.focus=button.dataset.directoryFocus;
    }

    function card(option){
      const {route,unlocked,cleared,canEnter,reason}=option;
      const row=node('li','','dungeon-directory-card');
      row.dataset.status=status(option);
      if(unlocked && route.id===goalId)row.dataset.objective='true';
      const detail=control('','dungeon-directory-detail',()=>{
        if(!detail.isConnected)return;
        capture(detail);
        inspect(option);
      });
      detail.dataset.directoryFocus='detail:'+route.id;
      detail.dataset.dungeonInspect=route.id;
      detail.setAttribute('aria-label',route.name+'の詳細');
      const information=node('span','','dungeon-directory-meta');
      information.append(node('span',cleared?'踏破済み':unlocked?'未踏破':'未解放','dungeon-directory-status'));
      if(row.dataset.objective)information.append(node('span','現在の目的地','dungeon-directory-goal'));
      if(unlocked&&route.id===story?.lastTrip)information.append(node('span','前回','dungeon-directory-goal'));
      if(unlocked){
        const floors=route.engine.floorLimit(),start=route.starCave?CampaignDungeons.starCaveStarts(story).at(-1):1;
        const prize=DungeonDetailData.firstReward(route,story,cleared);
        information.append(node('small','全'+floors+'階・B'+start+'から'+(prize.items.length?(cleared?'・初回済':'・初回報酬あり'):'・初回なし')));
      }
      detail.append(node('strong',route.name,'dungeon-directory-name'),information);
      row.append(detail);
      if(unlocked){
        const depart=control(canEnter?'出発':'出発不可','dungeon-directory-depart',()=>{
          if(!depart.isConnected)return;
          capture(depart);
          enter(route.id);
        });
        depart.dataset.directoryFocus='depart:'+route.id;
        depart.dataset.dungeonEnter=route.id;
        depart.disabled=!canEnter;
        depart.setAttribute('aria-label',route.name+'に'+(canEnter?'出発する':'出発できない'));
        if(reason&&!canEnter)detail.append(node('small',reason,'r-warn'));
        row.append(depart);
      }
      return row;
    }

    function render(){
      const matches=ordered.filter(o=>(state.filter==='all'||status(o)===state.filter)&&
        (!state.chapter||state.chapter==='全章'||chapter(o.route)===state.chapter)&&RUI.norm(o.route.name).includes(RUI.norm(state.q)));
      const pages=Math.max(1,Math.ceil(matches.length/pageSize));
      state.page=Math.max(0,Math.min(state.page,pages-1));
      const start=state.page*pageSize;
      nav.hidden=pages===1;
      counter.textContent=(state.page+1)+' / '+pages+'ページ';
      previous.disabled=state.page===0;
      next.disabled=state.page===pages-1;
      list.replaceChildren(...matches.slice(start,start+pageSize).map(card));
      if(!list.childElementCount)list.append(node('li','行けるダンジョンはまだありません。','dungeon-directory-empty'));
    }

    function movePage(delta){
      state.page+=delta;
      state.scroll=0;
      state.focus=null;
      render();
      page.closest('#dialogBody')?.scrollTo(0,0);
      if(document.activeElement?.disabled)(delta>0?previous:next).focus({preventScroll:true});
    }

    for(const [value,label] of visibleFilters){
      const filter=control(label,'',()=>{
        state.filter=value;
        state.page=0;
        state.scroll=0;
        state.focus=null;
        for(const choice of filters.children)choice.setAttribute('aria-pressed',String(choice===filter));
        render();
        page.closest('#dialogBody')?.scrollTo(0,0);
      });
      filter.dataset.dungeonFilter=value;
      filter.setAttribute('aria-pressed',String(state.filter===value));
      filters.append(filter);
    }
    render();
    return page;
  }

  return Object.freeze({create,createDirectory,objective,restoreDirectory});
})();
