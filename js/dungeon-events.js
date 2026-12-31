// Each expedition and floor has its own event stream, independent of
// ordinary monster encounters, floor geometry and item rolls.
window.DungeonEvents = (() => {
  'use strict';

  const definitions = Object.freeze([
    Object.freeze({kind:'treasure',weight:3,label:'宝物庫'}),
    Object.freeze({kind:'nest',weight:10,label:'魔物の巣'}),
    Object.freeze({kind:'spring',weight:10,label:'回復の泉'}),
    Object.freeze({kind:'master',weight:5,label:'モンスターマスター'}),
    Object.freeze({kind:'ancient',weight:3,minRank:'D',label:'古戦場'}),
    Object.freeze({kind:'giant',weight:3,minRank:'E',label:'巨大モンスター'}),
    Object.freeze({kind:'lucky',weight:10}),
  ]);
  const directions = Object.freeze({up:[0,-1],right:[1,0],down:[0,1],left:[-1,0]});
  const back = Object.freeze({up:'down',right:'left',down:'up',left:'right'});
  const around = [
    [-1,-1,'right'],[0,-1,'right'],[1,-1,'down'],[1,0,'down'],
    [1,1,'left'],[0,1,'left'],[-1,1,'up'],[-1,0,'up']
  ];
  const stages = new Set(['ready','active','done']);
  const EVENT_RATE = .10;
  const EVEN_EVENT_RATE = .25;
  const R37_POLICY = 2;
  const R40_POLICY = 3;
  const CURRENT_POLICY = 4;
  // Opt in at the entrance only. Runs saved before R40-6 never change maps.
  const EXTENDED_POLICY = 5;
  function beginExtended(run,story){
    if(story.arenaWins>=1){run.eventPolicy=EXTENDED_POLICY;run.floorEvents={};}
  }
  const policies = [R37_POLICY,R40_POLICY,CURRENT_POLICY];
  const LEGACY_LAYOUT = 4;

  function rng(parts) {
    let state=2166136261;
    for (const char of JSON.stringify(parts)) state=Math.imul(state^char.charCodeAt(0),16777619);
    return ()=>{
      state=(state+0x6d2b79f5)>>>0;
      let mixed=Math.imul(state^(state>>>15),state|1);
      mixed^=mixed+Math.imul(mixed^(mixed>>>7),mixed|61);
      return ((mixed^(mixed>>>14))>>>0)/4294967296;
    };
  }
  const floors=(route,layout)=>route?.engine?.floorLimit?.(layout) ?? route?.engine?.FLOORS ?? route?.definition?.floors;
  const routeRank=route=>route?.definition?.unlock ?? -1;
  const rankOf=name=>BattleData.RANKS.indexOf(name);

  function eligible(route,number,story,layout=LEGACY_LAYOUT) {
    if ((story?.arenaWins ?? 0)<1 || !Number.isInteger(number) || !(number>=2 && number<floors(route,layout))) return false;
    if(route?.campaign && (route.stages.has(number) || route.engine.memoryFloor(number)))return false;
    // Compact routes retain 3F, 7F, … as additional chances.
    return number%2===0 || (layout>LEGACY_LAYOUT && number%4===3);
  }
  function choices(route) {
    if(route?.fragment || route?.observation)return definitions.filter(def=>def.kind==='nest'||def.kind==='spring');
    return definitions.filter(def=>!def.minRank || routeRank(route)>=rankOf(def.minRank));
  }
  function roll(route,number,story,random=Math.random,layout=LEGACY_LAYOUT,policy) {
    if (!eligible(route,number,story,layout))return 'none';
    let rate=EVENT_RATE;
    if(number%2===0){
      // Older expeditions keep their floor layout and event checkpoints.
      if(policy===R37_POLICY)rate=1;
      if(policy===R40_POLICY || policy===CURRENT_POLICY || policy===EXTENDED_POLICY)rate=EVEN_EVENT_RATE;
    }
    if(route.fragment || route.observation){
      // Same eligible floors and event budget. Only the 12.5:10 pair is available.
      if(policy!==(route.observation?EXTENDED_POLICY:CURRENT_POLICY))return 'none';
      const spot=random();
      if(route.record?.generation===3){
        const f=route.definition.fx;
        const draw=rows=>{
          let v=random()*rows.reduce((a,[,w])=>a+w,0);
          return rows.find(([,w])=>(v-=w)<0)?.[0]??rows[0][0];
        };
        const base=[['nest',5+5*(f.mist||0)],['spring',4+4*(f.forest||0)],['master',3*(f.ruins||0)]];
        if(spot<rate)return draw(base);
        const extra=Retune.extraKind(route.power,spot-rate);
        if(extra!=='none')return extra;
        if(f.senya&&random()<.2*f.senya){
          const w=f.senya===2?8:3;
          return draw([...base,['master',3],['ancient',routeRank(route)>=rankOf('D')?w:0],['giant',routeRank(route)>=rankOf('E')?w:0]]);
        }
        const add=[['nest',.04*(f.mist||0)],['spring',.04*(f.forest||0)],['master',.04*(f.ruins||0)]];
        if(Retune.high(route.power))add.push(['den',.035*(f.mist||0)],['elite',.035*(f.ruins||0)]);
        return random()<add.reduce((a,[,w])=>a+w,0)?draw(add):'none';
      }
      if(spot>=rate)return route.fragment?Retune.extraKind(route.power,spot-rate):'none';
      return random()<5/9?'nest':'spring';
    }
    const draw=random(), pool=choices(route);
    const total=pool.reduce((sum,def)=>sum+def.weight,0);
    // Take the extra quarter of the nest probability only from empty floors.
    // In particular, preserve earlier expedition rolls when validating saves.
    if(draw>=rate){
      const extra=rate*pool.find(def=>def.kind==='nest').weight*.25/total;
      return (policy===CURRENT_POLICY || policy===EXTENDED_POLICY) && draw<rate+extra?'nest':'none';
    }
    let value=random()*total;
    for (const def of pool) {
      value-=def.weight;
      if (value<0) return def.kind;
    }
    return pool.at(-1).kind;
  }
  const eventKey=(run,route)=>route.fragment?[run.seed,run.expeditionSeed]:route.observation?(route.modern?[run.seed,2,run.observationGate]:[run.seed,run.observationGate]):run.seed;
  function floorRoll(run,route,number,story,layout) {
    const kind=roll(route,number,story,rng(['exploration-event',route.id,eventKey(run,route),number]),layout,run.eventPolicy);
    return kind==='spring'&&run.eldora?'none':kind;
  }
  function eventSeed(run,route,number,kind) {
    return Math.floor(rng(['exploration-event-run',route.id,eventKey(run,route),number,kind])()*4294967296);
  }
  const get=(run,number)=>run?.floorEvents?.[number] ?? null;

  function enterFloor(run,route,number,story,{resume=false,layout=LEGACY_LAYOUT}={}) {
    if (!run || (story?.arenaWins ?? 0)<1 || !Number.isInteger(number) ||
        number<1 || number>floors(route,layout)) return null;
    const prior=get(run,number);
    if (prior) return prior;
    // An imported pre-R18 floor already has an established room and receipts.
    if (resume) return null;
    if(number===1 && run.floorEvents===undefined)run.eventPolicy=CURRENT_POLICY;
    const kind=floorRoll(run,route,number,story,layout);
    const state=kind==='none'?{kind,status:'done',upper:true}:
      {kind,status:'ready',upper:true,seed:eventSeed(run,route,number,kind)};
    if (kind==='ancient') Object.assign(state,{set:1,wave:1,rewarded:0});
    (run.floorEvents ??= {})[number]=state;
    return state;
  }

  function extendedFloor(floor,seed,profile,layout,context,route){
    const {run,story,resume}=context || {};
    let mapped=floor;
    if(run?.eventPolicy===EXTENDED_POLICY && floor.floorNumber!==(run.starCaveStart??1) &&
        eligible(route,floor.floorNumber,story,layout)){
      enterFloor(run,route,floor.floorNumber,story,{resume,layout});
      mapped=apply(floor,run,route,layout);
      if(route.campaign)for(const room of mapped.rooms)room.campaignFloor=floor.floorNumber;
    }
    FieldLoot.decorate(mapped,seed,profile,layout,{upper:true,variant:mapped.event?.kind,reserved});
    return afterLoot(mapped,run,route,layout,story);
  }
  function extendedRun(run,route){
    if(run.eventPolicy===undefined)return run.floorEvents===undefined;
    return run.eventPolicy===EXTENDED_POLICY && route.id!=='star-vein-end' &&
      !!run.floorEvents && typeof run.floorEvents==='object' && !Array.isArray(run.floorEvents);
  }
  function valid(run,world,route,story) {
    if(run?.grandMarket!==undefined&&(run.grandMarket!==1||!route.fragment||run.bookVoyage!==1))return false;
    if(run?.bookVoyage!==undefined && run.bookVoyage!==1)return false;
    if(run?.rewardRule!==undefined && (run.rewardRule!==1 || run.bookVoyage!==1))return false;
    const records=run?.floorEvents;
    const extended=route.campaign || route.observation;
    if(extended){
      if(!extendedRun(run,route))return false;
      if(run.eventPolicy===undefined)return true;
      if(!(story?.arenaWins>=1))return false;
      const start=run.starCaveStart??1;
      if(world){
        if(!Number.isInteger(world.floorNumber) || world.floorNumber>floors(route,world.lootLayout))return false;
        for(let n=start+1;n<=world.floorNumber;n++){
          if(eligible(route,n,story,world.lootLayout) && !records[n])return false;
        }
      }
    }else if(run?.eventPolicy!==undefined && !policies.includes(run.eventPolicy))return false;
    if(route.fragment){
      if(run.eventPolicy===undefined)return records===undefined;
      if(run.eventPolicy!==CURRENT_POLICY || !Number.isInteger(run.expeditionSeed) ||
        !records?.[1] || (world && !records[world.floorNumber]))return false;
    }
    if (records===undefined) return true;
    if (!records || typeof records!=='object' || Array.isArray(records)) return false;
    const layout=world?.lootLayout ?? (extended?route.engine.LOOT_LAYOUT:LEGACY_LAYOUT);
    return Object.entries(records).every(([key,state])=>{
      const number=Number(key);
      if (String(number)!==key || !Number.isInteger(number) || number<1 ||
          number>floors(route,layout) || (story?.arenaWins ?? 0)<1 ||
          (world && number>world.floorNumber) || !state ||
          !stages.has(state.status) || typeof state.kind!=='string' || state.upper!==true) return false;
      if(extended && (number<=(run.starCaveStart??1) || !eligible(route,number,story,layout) ||
          (state.status==='active' && world && number!==world.floorNumber)))return false;
      const kind=state.kind;
      if (kind!==floorRoll(run,route,number,story,layout)) return false;
      if(state.stall!==undefined && (!marketSpot(run,route,number,story,layout) ||
          state.stall?.v!==marketKind(run,route,number)||!BookVoyage.validStock(state.stall,story,route,run,number)))return false;
      if (kind==='none') return state.status==='done';
      if (state.seed!==eventSeed(run,route,number,kind)) return false;
      if (kind==='ancient') {
        return [1,2,3].includes(state.set) && [1,2,3].includes(state.wave) &&
          [0,1,2,3].includes(state.rewarded) && state.rewarded<=state.set &&
          state.rewarded>=state.set-1;
      }
      if (kind==='treasure' || kind==='lucky') return state.status==='ready';
      return kind!=='spring' || state.status!=='active';
    });
  }

  const same=(point,x,y)=>point?.x===x && point?.y===y;
  function protectedTiles(floor,room) {
    const anchors=[room.mineMark,room.stairs];
    if (room.id===floor.startId) anchors.push(floor.spawn);
    for (const side of Object.keys(room.exits)) {
      const arrival=Dungeon.arrival(room,back[side]);
      anchors.push(arrival);
      if (arrival) {
        const [dx,dy]=directions[side];
        anchors.push({x:arrival.x-dx,y:arrival.y-dy});
      }
    }
    return anchors.filter(Boolean);
  }
  function sites(floor,allowFallback,keepLoot) {
    const clear=[], fallback=[];
    for (const room of floor.rooms) {
      const protectedPoints=protectedTiles(floor,room);
      if(keepLoot){
        const {ground,chests}=FieldLoot.contents(room);
        protectedPoints.push(...ground,...chests);
      }
      for (let y=3;y<room.h-3;y++) for (let x=3;x<room.w-3;x++) {
        if (protectedPoints.some(point=>Math.max(Math.abs(point.x-x),Math.abs(point.y-y))<=2)) continue;
        const point={room,x,y};
        let free=true;
        for (let row=y-2;row<=y+2;row++) for (let column=x-2;column<=x+2;column++) {
          if (!['.',','].includes(room.tiles[row][column])) free=false;
        }
        if (free) clear.push(point);
        else if (allowFallback) fallback.push(point);
      }
    }
    return clear.length?{options:clear,clear:true}:{options:fallback,clear:false};
  }
  function prepareSite(floor,kind,random,layout,guaranteed=false,keepLoot=false) {
    const {options,clear}=sites(floor,layout<=LEGACY_LAYOUT || guaranteed,keepLoot);
    if (!options.length) return null;
    const {room,x,y}=options[Math.floor(random()*options.length)];
    if (!clear) {
      // Keep the full walkable perimeter so every pre-existing connection
      // through this square remains connected once a solid spring is placed.
      for (let row=y-2;row<=y+2;row++) for (let column=x-2;column<=x+2;column++) {
        room.tiles[row][column]='.';
      }
    }
    if (kind==='spring') {
      for (let row=y-1;row<=y+1;row++) for (let column=x-1;column<=x+1;column++) {
        room.tiles[row][column]='~';
      }
    }
    if (kind==='giant') room.tiles[y][x]='O';
    const radius=1;
    const event={kind,roomId:room.id,x,y,radius};
    if(kind==='master'||kind==='elite') event.path=around.map(([dx,dy,dir])=>({x:x+dx,y:y+dy,dir}));
    room.event=event;
    return event;
  }
  function specialFloor(floor,kind,random) {
    const w=19,h=13,x=9,stairs={x,y:2},spawn={x,y:10,dir:'up'};
    const tiles=Array.from({length:h},(_,row)=>Array.from({length:w},(_,col)=>
      row===0 || row===h-1 || col===0 || col===w-1?'#':'.'));
    tiles[stairs.y][stairs.x]='>';
    const event={kind,roomId:0,x,y:5,radius:0};
    if (kind==='ancient') tiles[event.y][event.x]='O';
    const room={id:0,gx:0,gy:0,w,h,exits:{},theme:'shrine',seed:Math.floor(random()*4294967296),stairs,tiles,event};
    return {...floor,rooms:[room],startId:0,stairRoomId:0,spawn,event};
  }
  function apply(floor,run,route,layout=LEGACY_LAYOUT) {
    const kind=get(run,floor.floorNumber)?.kind;
    if (!kind || kind==='none') return floor;
    const random=rng(['exploration-event-site',route.id,eventKey(run,route),floor.floorNumber]);
    if (kind==='treasure' || kind==='ancient') return specialFloor(floor,kind,random);
    const useFallback=route.record?.generation===3||run.eventPolicy===EXTENDED_POLICY || (!route.fragment && policies.includes(run.eventPolicy) && floor.floorNumber%2===0);
    let event=kind==='lucky'?{kind}:prepareSite(floor,kind,random,layout,useFallback,route.fragment);
    if(!event&&(Retune.special(kind)||route.record?.generation===3)){
      // A compact chart can lack a clear 5x5. Place a stationary actor on existing ground only.
      for(const room of floor.rooms){
        const loot=FieldLoot.contents(room),points=[...protectedTiles(floor,room),...loot.ground,...loot.chests,floor.spawn];
        for(let y=1;y<room.h-1&&!event;y++)for(let x=1;x<room.w-1;x++){
          if(!['.',','].includes(room.tiles[y][x])||points.some(p=>same(p,x,y)))continue;
          if(!Object.values(directions).some(([dx,dy])=>['.',','].includes(room.tiles[y+dy]?.[x+dx])))continue;
          event=room.event={kind,roomId:room.id,x,y,radius:0,path:[{x,y,dir:'down'}]};break;
        }
        if(event)break;
      }
    }
    if (event) floor.event=event;
    else if(useFallback){
      // A compact floor with no safe placement still gets the rolled event.
      const replacement=specialFloor(floor,kind,random);
      delete replacement.rooms[0].event;
      replacement.rooms[0].tiles[5][9]='.';
      replacement.event=prepareSite(replacement,kind,random,layout,true);
      return replacement;
    }
    return floor;
  }

  // Overlay a stationary actor only after all normal geometry and loot are final.
  // Never use the topology-changing event fallbacks for this visitor.
  function marketKind(run,route,n){
    return GrandMarket.classify(rng(['route-stall',route.id,eventKey(run,route),n])(),GrandMarket.rate(run,route))
  }
  function marketSpot(run,route,number,story,layout){
    return run?.bookVoyage===1 && get(run,number)?.kind==='none' &&
      eligible(route,number,story,layout) &&
      marketKind(run,route,number)>0;
  }
  function afterLoot(floor,run,route,layout,story){
    const n=floor.floorNumber;
    if(floor.event || !marketSpot(run,route,n,story,layout))return floor;
    const places=[];
    for(const room of floor.rooms){
      if(room.event || room.starHall || room.mineMark || room.campaignExit)continue;
      const loot=FieldLoot.contents(room);
      const anchors=[...protectedTiles(floor,room),...loot.chests,...loot.ground];
      for(let y=2;y<room.h-2;y++)for(let x=2;x<room.w-2;x++){
        if(!['.',','].includes(room.tiles[y][x]) ||
          anchors.some(p=>Math.max(Math.abs(p.x-x),Math.abs(p.y-y))<=1))continue;
        // The entire ring remains walkable so the visitor cannot close a passage.
        if(around.every(([dx,dy])=>['.',','].includes(room.tiles[y+dy][x+dx])))places.push({room,x,y});
      }
    }
    if(places.length){
      const random=rng(['route-stall-site',route.id,eventKey(run,route),n]);
      const {room,x,y}=places[Math.floor(random()*places.length)];
      floor.event=room.event={kind:'merchant',...(marketKind(run,route,n)===2?{grand:true}:{}),roomId:room.id,x,y,radius:0};
    }
    return floor;
  }
  function reserved(room,x,y) {
    const event=room.event;
    return Boolean(event && !['treasure','lucky'].includes(event.kind) &&
      Math.max(Math.abs(event.x-x),Math.abs(event.y-y))<=event.radius);
  }
  function masterActor(room,run,number,tick=run?.steps ?? 0,avoid=null) {
    if(room?.event?.kind==='merchant' && run?.bookVoyage===1 && get(run,number)?.kind==='none'){
      const {x,y}=room.event;
      return {id:'dungeonEvent',kind:'merchant',role:room.event.grand?'grandMerchant':'merchant',x,y,dir:'down'};
    }
    if (!['master','elite'].includes(room?.event?.kind) || get(run,number)?.kind!==room.event.kind) return null;
    const path=room.event.path;
    const index=(Math.max(0,Math.floor(tick)) || 0)%path.length;
    const point=same(avoid,path[index].x,path[index].y)?path[(index+path.length-1)%path.length]:path[index];
    return {id:'dungeonEvent',kind:room.event.kind,role:'eventMaster',...point};
  }
  function interaction(game,run,tick=run?.steps ?? 0) {
    const event=game?.room?.event;
    if (!event || game.area!=='mine' || game.motion || game.script ||
        !['spring','master','elite','giant','ancient','merchant'].includes(event.kind)) return null;
    const {x,y,dir}=game.player;
    const [dx,dy]=directions[dir] ?? [0,0];
    const faceX=x+dx,faceY=y+dy;
    const center=['master','elite'].includes(event.kind)?masterActor(game.room,run,game.floorNumber,tick,game.player):event;
    const radius=event.kind==='spring'?1:0;
    if (!center || Math.max(Math.abs(faceX-center.x),Math.abs(faceY-center.y))>radius) return null;
    return {id:'dungeonEvent',kind:event.kind,roomId:event.roomId,x:center.x,y:center.y,mode:'face'};
  }
  function stepped(game,run) {
    const site=game?.room?.event;
    if (game?.area!=='mine' || !['nest','den'].includes(site?.kind) || !same(site,game.player.x,game.player.y) ||
        get(run,game.floorNumber)?.status!=='ready') return null;
    return {id:'dungeonEvent',kind:site.kind,roomId:site.roomId,x:site.x,y:site.y,mode:'step'};
  }
  const label=kind=>kind==='merchant'?'旅商人':kind==='den'?'魔物の魔窟':kind==='elite'?'エリートマスター':definitions.find(def=>def.kind===kind)?.label ?? '';

  return Object.freeze({marketKind,definitions,beginExtended,extendedFloor,extendedRun,eligible,choices,roll,rng,get,enterFloor,valid,apply,afterLoot,reserved,masterActor,interaction,stepped,label});
})();
