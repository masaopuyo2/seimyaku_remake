// The first game's training tables, mapped to the same species IDs in II.
window.TrainingGround = (() => {
  'use strict';
  const enemies = {
    841:{xp:500,hp:74,defense:2.5,flee:.20},
    842:{xp:2500,hp:105,defense:2.8,flee:.20},
    843:{xp:100},
    852:{xp:10000,hp:1000,defense:2.8,flee:.20},
    853:{xp:300,hp:1000}
  };
  const rooms = Object.freeze({
    standard:{name:'星脈の修練場',fee:3000,min:27,max:36,backgroundId:'route-04',weights:[[841,55],[842,10],[843,35]]},
    advanced:{name:'真・修練場',fee:10000,min:47,max:57,backgroundId:'route-02',weights:[[841,10],[842,45],[843,5],[852,25],[853,15]]}
  });
  const fights=10;
  const B=BattleData.RANKS.indexOf('B');
  const unlocked=(story,key)=>Boolean(story?.flags?.audienceComplete && (key==='standard' ? story.arenaWins>B :
    key==='advanced' && CampaignStory.finalOpen(story)));
  const announced=(story,key)=>story?.trainingRead?.includes(key)===true;
  const available=(story,key)=>unlocked(story,key) && announced(story,key);
  const sceneKeys={trainingStandard:'standard',trainingAdvanced:'advanced'};
  const pending=story=>Object.keys(sceneKeys).find(scene=>unlocked(story,sceneKeys[scene]) && !announced(story,sceneKeys[scene]));

  function complete(story,scene) {
    const key=sceneKeys[scene];
    if(key && unlocked(story,key) && !announced(story,key))(story.trainingRead ??= []).push(key);
  }
  function restore(raw,story) {
    if(Array.isArray(raw.trainingRead)){
      const read=Object.keys(rooms).filter(key=>unlocked(story,key) && raw.trainingRead.includes(key));
      if(read.length)story.trainingRead=read;
    }
  }

  function pick(rows,random) {
    let value=random()*rows.reduce((sum,[,weight])=>sum+weight,0);
    for(const [id,weight] of rows){
      value-=weight;
      if(value<0)return id;
    }
    return rows.at(-1)[0];
  }
  function formation(key,random) {
    const room=rooms[key],monsters=[];
    const count=pick([[1,60],[2,30],[3,10]],random);
    let slots=4;
    while(monsters.length<count && slots>0){
      const species=pick(room.weights.filter(([id])=>Companions.speciesSlots(id)<=slots),random);
      slots-=Companions.speciesSlots(species);
      monsters.push(species);
    }
    return monsters.map(species=>{
      const {hp,defense,flee}=enemies[species];
      return {species,lv:room.min+Math.floor(random()*(room.max-room.min+1)),
        ...(hp ? {hp} : {}),...(defense ? {statMultipliers:{def:defense}} : {}),...(flee ? {fleeRate:flee} : {})};
    });
  }
  function wave(story,key,index,seed) {
    const stream={rng:seed>>>0};
    const monsters=formation(key,()=>BattleCore.randomDraw(stream));
    return BattleCore.create(story,{kind:'training',name:rooms[key].name+' ・ '+index+'/'+fights+'戦',
      training:{key,wave:index},enemies:monsters},stream.rng);
  }
  function canStart(story,key) {
    return available(story,key) && story.gold>=rooms[key].fee && Companions.activeParty(story).length>0;
  }
  function start(story,key,seed) {
    if(!canStart(story,key))return null;
    const battle=wave(story,key,1,seed);
    if(battle)story.gold-=rooms[key].fee;
    return battle;
  }
  function continuing(battle) {
    return battle.kind==='training' && battle.training.wave<fights && ['win','enemy-fled','escape'].includes(battle.outcome);
  }
  function next(story,battle) {
    return continuing(battle) ? wave(story,battle.training.key,battle.training.wave+1,SessionRandom.take(battle)) : null;
  }
  function valid(meta,story,units) {
    const room=Object.hasOwn(rooms,meta?.key)?rooms[meta.key]:null;
    return Boolean(room && available(story,meta.key) && Number.isInteger(meta.wave) && meta.wave>=1 && meta.wave<=fights &&
      units.length>=1 && units.length<=3 && units.every(unit=>room.weights.some(([id])=>id===unit.species) &&
        unit.lv>=room.min && unit.lv<=room.max));
  }
  function atWorld(world) {
    return world?.area==='town' && FixedMaps.create().rooms[world.roomId]?.key==='trainingCourt';
  }
  const experience=units=>units.reduce((sum,unit)=>sum+(!unit.hp && !unit.fled ? enemies[unit.species].xp : 0),0);
  return Object.freeze({rooms,fights,unlocked,available,pending,complete,restore,formation,canStart,start,continuing,next,valid,atWorld,experience});
})();
