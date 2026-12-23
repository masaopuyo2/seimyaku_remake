// Original route data runs through the same room, input and save interfaces as the Moss Mine.
window.OriginalMine = (() => {
  'use strict';

  const UINT_RANGE = 4294967296;
  const WILD_NAME = '野生の魔物';

  function initialRng(routeId,seed) {
    let result = 2166136261;
    for (const part of JSON.stringify([routeId,seed])) result = Math.imul(result^part.charCodeAt(0),16777619);
    return result>>>0;
  }

  function heal(story) {
    for (const mon of story.roster) {
      const stats = Companions.battleStats(mon);
      mon.hp = stats.hp;
      mon.mp = stats.mp;
    }
  }

  function markAt(game,id) {
    const mark = game?.room?.mineMark;
    return game?.area==='mine' && mark?.id===id && mark.x===game.player.x && mark.y===game.player.y;
  }

  function forDungeon(definition, routeId, newFloors=definition.floors) {
    const NAME = definition.name;
    const LEGACY_FLOORS = definition.floors;
    const FLOORS = newFloors;
    const RATE = Mine.RATE;
    const LOOT_LAYOUT = Mine.LOOT_LAYOUT;
    const floorLimit = (layout=LOOT_LAYOUT) => layout>=Mine.COMPACT_LAYOUT ? FLOORS : LEGACY_FLOORS;
    const scoutAnchor=Object.values(OriginalRoutesData.localScouts)
      .find(location=>location.dungeon===definition.id)?.fromFloor ?? 1;
    const contentFloor = (number,layout=LOOT_LAYOUT) => Mine.profileFloor(number,layout,FLOORS,LEGACY_FLOORS,scoutAnchor);
    const profile = {...definition,key:routeId,routeId};
    const hpFactor = OriginalRoutesData.enemyHpScale[Math.max(0,definition.unlock)];
    const escortProfile=definition.unlock>=1 ? OriginalRoutesData.wildProfile(definition,LEGACY_FLOORS,false,false) : null;
    const escortPool=escortProfile?.species.flat().filter(species=>species!==definition.boss &&
      BattleData.SPECIES[species].rank<=BattleData.SPECIES[definition.boss].rank &&
      OriginalRoutesData.scoutHabitatMatches(species,definition,LEGACY_FLOORS)) ?? [];
    const guardianEscort=species=>escortPool.includes(species);
    let guardian;

    function generate(seed, number, layout=LOOT_LAYOUT, context) {
      const finalFloor=number===floorLimit(layout);
      const geometry=layout>=Mine.COMPACT_LAYOUT ? {variable:true,environment:definition.theme,finalFloor} : undefined;
      const floor=Dungeon.generate(`${routeId}/${seed}`,number,geometry);
      floor.kind = 'mine';
      if (number===1) floor.rooms[floor.startId].mineMark = {id:'mineExit',...floor.spawn};
      if (finalFloor) {
        const room = floor.rooms[floor.stairRoomId];
        const {x,y} = room.stairs;
        room.tiles[y][x] = '.';
        room.mineMark = {id:'mineBoss',x,y};
      }
      return DungeonRoutes.decorateFloor(floor,seed,profile,layout,context);
    }

    function prepareArt(onReady) {
      if (typeof Image==='undefined') return;
      guardian=MonsterArt.guardian(definition.boss);
      if (!guardian.complete) guardian.addEventListener('load',onReady,{once:true});
    }

    function drawRoom(ctx,room,number) {
      RouteArt.drawRoom(ctx,room,number,definition);
      if (room.mineMark?.id!=='mineBoss') return;
      const {x,y} = room.mineMark;
      if (guardian?.naturalWidth>0) {
        const width = 28;
        const height = Math.round(width*guardian.naturalHeight/guardian.naturalWidth);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(guardian,x*16-6,(y+1)*16-height-2,width,height);
      }
    }

    const entryGate = game => markAt(game,'mineExit');
    const atGuardian = game => markAt(game,'mineBoss');
    const matches = (run,game) => run?.dungeonId===routeId && game?.area==='mine' && game.seed===run.seed;
    const isCurrent = (run,game) => matches(run,game) && game.mapSystem===engine;
    const cleared = story => story.dungeonClears?.includes(definition.id) ?? false;
    const unlocked = story => cleared(story) || (story.arenaWins ?? 0)>definition.unlock;
    const canEnter = story => Mine.canEnter(story) && unlocked(story);

    function valid(run,world) {
      const limit=floorLimit(world?.lootLayout ?? Mine.LEGACY_LAYOUT);
      return run?.dungeonId===routeId && Mine.valid({...run,loot:undefined}) && FieldLoot.valid(run,world,limit) &&
        (!world || (matches(run,world) && world.gender===run.returnWorld.gender &&
          Number.isInteger(world.floorNumber) && world.floorNumber>=1 && world.floorNumber<=limit &&
          Number.isInteger(world.lootLayout) && world.lootLayout>=4 && world.lootLayout<=LOOT_LAYOUT));
    }

    function enter(game,story,seed) {
      if (!canEnter(story) || game.area!=='town' || game.room?.key!=='trail' || !DungeonRoutes.atGate(game) ||
          (typeof seed!=='string' && !Number.isFinite(seed))) return null;
      const run = {version:1,dungeonId:routeId,seed,rng:initialRng(routeId,seed),steps:0,fights:0,lastStep:null,
        returnWorld:game.snapshot()};
      heal(story);
      game.startCampaignDungeon(seed,engine,{run,story});
      return run;
    }

    function encounterEnemies(run,story,number,random) {
      if(definition.unlock<0 || (story.arenaWins ?? 0)<1){
        const living=Companions.activeParty(story).filter(mon=>mon.hp>0).length;
        return OriginalRoutesData.wildEnemies(definition,number,false,run.fights,living,random)
          .map(enemy=>({...enemy,statMultipliers:{hp:hpFactor}}));
      }
      const {weights,species,localLead,level}=OriginalRoutesData.wildProfile(definition,number);
      const anchors=localLead && random()<.16 ? [localLead] : [];
      const scale=.94+definition.id*.003;
      return EnemyFormation.build(species.flat(),random,{anchors,rankWeights:weights,element:definition.element})
        .map(species=>({species,lv:Math.max(1,Math.min(99,level+Math.floor(random()*3)-1)),scale,
          statMultipliers:{hp:hpFactor}}));
    }

    function frequencies(run,game,story){
      const floor=contentFloor(game.floorNumber,game.lootLayout ?? Mine.LEGACY_LAYOUT);
      const {weights,species,localLead,firstWild}=OriginalRoutesData.wildProfile(definition,floor);
      const id=definition.id,early=id<2,lead=localLead?.16:0;
      const pool=species.flat(),opts={rankWeights:weights,element:definition.element};
      const withLead=fn=>EnemyFormation.mix([[1-lead,fn([])],...(lead?[[lead,fn([localLead])]]:[])]);
      if(definition.unlock>=0 && (story.arenaWins??0)>=1)
        return withLead(anchors=>EnemyFormation.chances(pool,{...opts,anchors}));
      if(early&&!run.fights&&firstWild.length)return new Map(firstWild.map(id=>[id,1/firstWild.length]));
      const living=Companions.activeParty(story).filter(m=>m.hp>0).length;
      const a=early?(living>1&&run.fights?Math.min(1,.26+floor*.07):0):Math.min(1,.54+id*.014);
      const b=id>7?.30:0,sizeOf=id=>BattleData.SPECIES[id].size;
      return withLead(anchors=>EnemyFormation.mix([(1-a)*(1-b),a*(1-b)+b*(1-a),a*b].map((p,i)=>
        [p,p?EnemyFormation.draws(pool,{...opts,anchors,sizeOf,count:1+i-anchors.length,slots:3-(anchors.length?sizeOf(localLead):0)}):[]])));
    }
    function onStep(run,game,story) {
      if (!isCurrent(run,game) || game.script || game.motion || game.paused) return null;
      const position = [game.floorNumber,game.roomId,game.player.x,game.player.y].join('/');
      if (run.lastStep===position) return null;
      run.lastStep = position;
      if(run.steps<Number.MAX_SAFE_INTEGER)run.steps++;
      if (Mine.consumePurification(run) || game.room.tiles[game.player.y][game.player.x]==='>' || atGuardian(game)) return null;
      const random = ()=>BattleCore.randomDraw(run);
      if (random()>=RATE) return null;
      const enemies=encounterEnemies(run,story,contentFloor(game.floorNumber,game.lootLayout ?? Mine.LEGACY_LAYOUT),random);
      if (!enemies.length) return null;
      if(run.fights<Number.MAX_SAFE_INTEGER)run.fights++;
      return {kind:'wild',name:WILD_NAME,dungeonId:definition.id,floorNumber:game.floorNumber,enemies,
        seed:Math.floor(random()*UINT_RANGE)};
    }

    function boss(run,game,story) {
      if (!isCurrent(run,game) || game.floorNumber!==floorLimit(game.lootLayout ?? Mine.LEGACY_LAYOUT) || !atGuardian(game)) return null;
      const {species,lv,scale,hpFloor} = OriginalRoutesData.guardian(definition);
      const stats = Companions.battleStats(Companions.enemyMonster(species,lv),scale,false);
      const enemies=[{species,lv,scale,hp:Math.max(stats.hp,hpFloor)}];
      const seed=Math.floor(BattleCore.randomDraw(run)*UINT_RANGE);
      if(escortPool.length && (story.arenaWins ?? 0)>=2) {
        const stream={rng:(seed^0x6f73516d)>>>0};
        const formation=EnemyFormation.build(escortPool,()=>BattleCore.randomDraw(stream),{
          anchors:[species],rankWeights:escortProfile.weights,element:definition.element
        });
        enemies.push(...formation.slice(1).map(species=>({species,lv:escortProfile.level,scale:.82})));
      }
      return {kind:'boss',name:BattleData.SPECIES[species].name,dungeonId:definition.id,floorNumber:game.floorNumber,
        firstClear:!cleared(story),enemies,seed};
    }

    function returnTown(game,run,story,reason) {
      if (!isCurrent(run,game) || !['exit','stone','clear','loss'].includes(reason)) return false;
      if (reason==='exit' && !entryGate(game)) return false;
      if (reason==='clear' && !atGuardian(game)) return false;
      if (reason==='stone' && !(story.bag.return>0)) return false;
      const destination = reason==='exit' ? run.returnWorld : Mine.safeTown(game.snapshot(),run);
      if (!game.restore(destination)) return false;
      if (reason==='stone') story.bag.return--;
      if (reason==='clear' && !cleared(story)) (story.dungeonClears ??= []).push(definition.id);
      heal(story);
      return true;
    }

    const engine = Object.freeze({NAME,FLOORS,LEGACY_FLOORS,RATE,LOOT_LAYOUT,floorLimit,contentFloor,generate,prepareArt,drawRoom,
      isWalkable:Mine.isWalkable,arrival:Mine.arrival,
      drawForeground:(ctx,room,x,y,left,top)=>RouteArt.drawForeground(ctx,room,x,y,left,top,definition),
      enter,canEnter,entryGate,atGuardian,fieldAction:Mine.fieldAction,valid,onStep,frequencies,boss,guardianEscort,returnTown});
    return engine;
  }

  return Object.freeze({forDungeon,WILD_NAME});
})();
