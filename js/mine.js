// The campaign mine has its own run record. Battle and character records are
// committed by the application at the same time as the last settled world tile.
(() => {
  'use strict';
  const FLOORS = 4, LEGACY_FLOORS = 5, RATE = .025, NAME = '苔灯りの坑道';
  const LEGACY_LAYOUT = 4, COMPACT_LAYOUT = 5, STAIR_LAYOUT = 6;
  const LOOT_LAYOUT = STAIR_LAYOUT;
  const safeCount = n => Number.isSafeInteger(n) && n >= 0;
  const uint = n => safeCount(n) && n <= 4294967295;
  const validSeed = s => typeof s === 'string' || Number.isFinite(s);
  const floorLimit = (layout=LOOT_LAYOUT) => layout>=COMPACT_LAYOUT ? FLOORS : LEGACY_FLOORS;
  // The first and last floors retain their original ecological tiers. A local
  // scout gate, when present, fixes an intermediate depth at its old number.
  function profileFloor(number,layout,current,legacy,anchor=1) {
    if(layout<COMPACT_LAYOUT || number<=anchor || current===legacy)return number;
    return anchor+Math.round((number-anchor)*(legacy-anchor)/(current-anchor));
  }
  const contentFloor = (number,layout=LOOT_LAYOUT) => profileFloor(number,layout,FLOORS,LEGACY_FLOORS);
  function seedState(seed) {
    let result=2166136261;
    for (const c of NAME+String(seed)) result=Math.imul(result^c.charCodeAt(0),16777619);
    return result>>>0;
  }
  function random(run) {
    run.rng=(SessionRandom.take(run)+0x6d2b79f5)>>>0;
    let t=Math.imul(run.rng^(run.rng>>>15),run.rng|1);
    t^=t+Math.imul(t^(t>>>7),t|61);
    return ((t^(t>>>14))>>>0)/4294967296;
  }

  function generate(seed, floorNumber, lootLayout=LOOT_LAYOUT, context) {
    const finalFloor=floorNumber===floorLimit(lootLayout);
    const geometry=lootLayout>=COMPACT_LAYOUT ? {variable:true,environment:'moss',finalFloor} : undefined;
    const floor=Dungeon.generate('moss/'+String(seed),floorNumber,geometry);
    floor.kind='mine';
    if (floorNumber===1) {
      floor.rooms[floor.startId].mineMark={id:'mineExit',...floor.spawn};
    }
    if (finalFloor) {
      const room=floor.rooms[floor.stairRoomId];
      const {x,y}=room.stairs;
      room.tiles[y][x]='.';
      room.mineMark={id:'mineBoss',x,y};
    }
    return window.DungeonRoutes?.decorateFloor(floor,seed,undefined,lootLayout,context) ??
      window.FieldLoot?.decorate(floor,seed,undefined,lootLayout) ?? floor;
  }
  const markerRows = {
    mineBoss: [
      '....ddddd.......','..ddlllllddd....','.dllmmmmmmllld..','.dlmmmmpmmmmmd..',
      '.dlmmpmmmmpmmd..','.dlmpppmmpmmmd..','.dlmmpmmppmMmd..','.dlmmmpppmmpmd..',
      '.dlmmpppppmmmd..','.dlmmpppppmmmd..','.dlmmmpmpmmmmd..','.dllmmmmmmmlld..',
      '.ddlllllllllld..','..dsssssssssd...','...ddddddddd....','................'
    ]
  };
  const markerColors = {
    mineBoss:{d:'#232d34',l:'#b19a6f',m:'#655846',s:'#423f39',p:'#f8c881',M:'#c49663'}
  };
  let guardianImage;
  function prepareArt(onReady) {
    if(typeof Image === 'undefined' || !window.BattleData) return;
    guardianImage=MonsterArt.guardian(BattleData.mine.boss);
    if(!guardianImage.complete)guardianImage.addEventListener('load',onReady,{once:true});
  }
  function drawRoom(ctx,room,floorNumber) {
    const painted=window.DungeonRemaster?.room(ctx,room,floorNumber,0);
    if(!painted){
      WorldArt.drawRoom(ctx,room,floorNumber);
      window.RouteArt?.enrichMine(ctx,room);
    }
    const mark=room.mineMark;
    if (!mark) return;
    if (mark.id==='mineExit') {
      if(!painted)WorldArt.drawStairs(ctx,mark.x*16,mark.y*16,true);
      return;
    }
    const pixels=markerRows[mark.id],palette=markerColors[mark.id];
    for(let i=0;i<pixels.length;i++){
      for(let j=0;j<pixels[i].length;j++){
        const color=palette[pixels[i][j]];
        if(color){ctx.fillStyle=color;ctx.fillRect(mark.x*16+j,mark.y*16+i,1,1);}
      }
    }
    if(mark.id==='mineBoss' && guardianImage?.naturalWidth>0) {
      const width=28, height=Math.round(width*guardianImage.naturalHeight/guardianImage.naturalWidth);
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(guardianImage,mark.x*16-6,(mark.y+1)*16-height-2,width,height);
    }
  }
  function markAt(g) {
    if (g?.area!=='mine') return null;
    const m=g.room.mineMark;
    return m&&m.x===g.player.x&&m.y===g.player.y?m:null;
  }
  const entryGate = g => markAt(g)?.id==='mineExit';
  const atGuardian = g => markAt(g)?.id==='mineBoss';
  function fieldAction(g) {
    const mark=markAt(g);
    if(mark)return {...mark,eventId:mark.id,mode:'step'};
    const chest=window.FieldLoot?.chestAt(g);
    return chest ? {...chest,id:'dungeonChest',eventId:'dungeonChest',mode:'face'} : null;
  }
  function canEnter(story) {
    if(!story?.flags?.audienceComplete || !story.starterId) return false;
    return Companions.members(story).length>0;
  }
  function heal(story) {
    for(const mon of story.roster) {
      const stats=Companions.details(mon).stats;
      mon.hp=stats.hp; mon.mp=stats.mp;
    }
  }
  function entrySnapshot(w) {
    return w?.version===1&&w.area==='town'&&['male','female'].includes(w.gender)&&
      validSeed(w.seed)&&w.floorNumber===1&&Number.isInteger(w.roomId)&&
      Number.isInteger(w.player?.x)&&Number.isInteger(w.player?.y)&&Array.isArray(w.visited);
  }
  function safeTown(world,run) {
    const fixed=FixedMaps.create(), source=entrySnapshot(run?.returnWorld)?run.returnWorld:world;
    const visited=new Set([fixed.startId]);
    if(source?.area==='town') {
      for(const id of Array.isArray(source.visited)?source.visited:[]) if(Number.isInteger(id)&&fixed.rooms[id]) visited.add(id);
    }
    return {version:1,area:'town',seed:0,floorNumber:1,
      gender:source?.gender==='female'?'female':'male',roomId:fixed.startId,
      player:{...fixed.spawn},visited:[...visited]};
  }
  function valid(run,world) {
    const limit=floorLimit(world?.lootLayout ?? 1);
    if (!run || run.version!==1 || !validSeed(run.seed) || !uint(run.rng) ||
        !safeCount(run.steps) || !safeCount(run.fights) || !entrySnapshot(run.returnWorld) ||
        (run.purifySteps!==undefined && (!Number.isSafeInteger(run.purifySteps) || run.purifySteps<1 || run.purifySteps>100)) ||
        (window.FieldLoot && !FieldLoot.valid(run,world,limit)) ||
        (run.lastStep!==null && typeof run.lastStep!=='string')) return false;
    if (world && (world.area!=='mine' || world.seed!==run.seed ||
        world.gender!==run.returnWorld.gender || (world.lootLayout!==undefined &&
          (!Number.isInteger(world.lootLayout) || world.lootLayout<1 || world.lootLayout>LOOT_LAYOUT)) ||
        !Number.isInteger(world.floorNumber) ||
        world.floorNumber<1 || world.floorNumber>limit)) return false;
    return true;
  }
  function enter(g,story,seed) {
    if (!canEnter(story) || g.area!=='town' || g.room?.key!=='trail' || !validSeed(seed))return null;
    const run={version:1,seed,rng:seedState(seed),steps:0,fights:0,lastStep:null,returnWorld:g.snapshot()};
    heal(story);
    g.startMine(seed,{run,story});
    return run;
  }

  function pickSpecies(pool,chosen,run) {
    const weights=pool.map(id=>{
      const affinity=BattleData.SPECIES[id].element===BattleData.mine.element?2.25:1;
      return affinity * (chosen.some(e=>e.species===id) ? .24 : 1);
    });
    let value=random(run)*weights.reduce((sum,weight)=>sum+weight,0);
    for(let i=0;i<weights.length;i++){value-=weights[i];if(value<0)return pool[i];}
    return pool[pool.length-1];
  }
  function consumePurification(run) {
    if (!(run.purifySteps>0)) return false;
    if (--run.purifySteps===0) delete run.purifySteps;
    return true;
  }
  function frequencies(run,g,story){
    const data=BattleData.mine,floor=contentFloor(g.floorNumber,g.lootLayout ?? LEGACY_LAYOUT);
    const ordinary=id=>BattleData.SPECIES[id].rank<=BattleData.RANKS.indexOf('A');
    const pool=(run.fights===0?(floor<3?data.firstShallow:data.firstDeep):(floor<3?data.shallow:data.deep)).filter(ordinary);
    const guide=window.WhistleStory?.matchups(story);
    if(guide&&!run.fights)return new Map([[guide,1]]);
    if(run.fights===0)return new Map(pool.map(id=>[id,1/pool.length]));
    const p=Companions.activeParty(story).filter(m=>m.hp>0).length>1?Math.min(1,.26+floor*.07):0;
    const draw=count=>EnemyFormation.draws(pool,{count,slots:Companions.CAPACITY,element:data.element});
    return EnemyFormation.mix([[1-p,draw(1)],[p,draw(2)]]);
  }
  function onStep(run,g,story) {
    if(g.area!=='mine' || !run || g.script || g.motion || g.paused) return null;
    const pos=[g.floorNumber,g.roomId,g.player.x,g.player.y].join('/');
    if(run.lastStep===pos)return null;
    run.lastStep=pos;if(run.steps<Number.MAX_SAFE_INTEGER)run.steps++;
    if(consumePurification(run) || g.room.tiles[g.player.y][g.player.x]==='>' || atGuardian(g))return null;
    // Every eligible settled step uses one independent encounter roll.
    if(random(run)>=RATE) return null;
    const data=BattleData.mine, floor=contentFloor(g.floorNumber,g.lootLayout ?? LEGACY_LAYOUT), first=run.fights===0;
    const base=1+Math.floor((floor-1)/2);
    const rankCap=BattleData.RANKS.indexOf('A');
    const isOrdinary=id=>BattleData.SPECIES[id].rank<=rankCap;
    const pool=(floor<3?data.shallow:data.deep).filter(isOrdinary);
    const enemies=[];
    if(first) {
      const intro=(floor<3?data.firstShallow:data.firstDeep).filter(isOrdinary);
      if(!intro.length)return null;
      enemies.push({species:intro[Math.floor(random(run)*intro.length)],lv:base,scale:.58});
    } else {
      const living=Companions.activeParty(story).filter(mon=>mon.hp>0).length;
      const count=1+Number(living>1 && random(run)<.26+floor*.07);
      let freeSlots=Companions.CAPACITY;
      for(let i=0;i<count;i++){
        const eligible=pool.filter(id=>{
          const cost=Companions.speciesSlots(id);
          return cost!==null && cost<=freeSlots;
        });
        if(!eligible.length)break;
        const species=pickSpecies(eligible,enemies,run);
        const lv=Math.max(1,base+Math.floor(random(run)*3)-1);
        enemies.push({species,lv,scale:.68});
        freeSlots-=Companions.speciesSlots(species);
      }
    }
    // One invitation at the start of the trip. Let the ordinary habitat
    // resume if the player chooses to pass it by.
    const guide=window.WhistleStory?.matchups(story);
    if(guide&&!run.fights)enemies.splice(0,enemies.length,{species:guide,lv:base,scale:.58});
    if(run.fights<Number.MAX_SAFE_INTEGER)run.fights++;
    return {kind:'wild',name:'野生の魔物',...(guide&&first?{r47Guide:1}:{}),floorNumber:g.floorNumber,enemies,seed:Math.floor(random(run)*4294967296)};
  }
  function boss(run,g,story) {
    if(!run || !atGuardian(g))return null;
    const species=BattleData.mine.boss;
    return {kind:'boss',name:BattleData.SPECIES[species].name,floorNumber:g.floorNumber,firstClear:!story.mineCleared,
      enemies:[{species,lv:4,scale:.78}],seed:Math.floor(random(run)*4294967296)};
  }
  function returnTown(g,run,story,reason) {
    if (!run || g.area!=='mine' || !['exit','stone','clear','loss'].includes(reason))return false;
    if (reason==='exit' && !entryGate(g))return false;
    if (reason==='clear' && !atGuardian(g))return false;
    if (reason==='stone' && !(story.bag.return>0))return false;
    const destination=reason==='exit'&&entrySnapshot(run.returnWorld)?run.returnWorld:safeTown(g.snapshot(),run);
    if (reason==='stone')story.bag.return--;
    if (reason==='clear')story.mineCleared=true;
    heal(story);
    return g.restore(destination);
  }
  window.Mine=Object.freeze({NAME,FLOORS,LEGACY_FLOORS,RATE,LOOT_LAYOUT,LEGACY_LAYOUT,COMPACT_LAYOUT,STAIR_LAYOUT,floorLimit,contentFloor,profileFloor,
    generate,consumePurification,isWalkable:(r,x,y)=>Dungeon.isWalkable(r,x,y),
    arrival:(r,dir)=>Dungeon.arrival(r,dir),prepareArt,drawRoom,drawForeground:(...args)=>window.DungeonRemaster?.front(...args)||WorldArt.drawForeground(...args),
    enter,canEnter,entryGate,atGuardian,fieldAction,safeTown,valid,onStep,frequencies,boss,returnTown});
})();
