// Portable campaign and exploration saves, independent of the presenting UI.
(() => {
  'use strict';
  const keys = Object.freeze({
    campaign:'seimyaku2.campaign.v2', trial:'seimyaku2.exploration.v1',
    manualCampaign:'seimyaku2.manual.story.v1', manualTrial:'seimyaku2.manual.trial.v1'
  });
  const labels = {campaign:'本編オート',trial:'探索試作オート',manualCampaign:'本編手動',manualTrial:'探索試作手動'};
  const format = 'seimyaku2.save-transfer';
  const journalKey = 'seimyaku2.transfer.pending.v1';
  const record = value => Boolean(value && typeof value === 'object' && !Array.isArray(value));
  const copy = value => JSON.parse(JSON.stringify(value));

  function validWorld(w, area) {
    return w?.version === 1 && (w.area ?? 'dungeon') === area && ['male','female'].includes(w.gender) &&
      (typeof w.seed === 'string' || Number.isFinite(w.seed)) && Number.isSafeInteger(w.floorNumber) && w.floorNumber > 0 &&
      Number.isSafeInteger(w.player?.x) && w.player.x >= 0 && Number.isSafeInteger(w.player.y) && w.player.y >= 0 &&
      Number.isSafeInteger(w.roomId) && w.roomId >= 0 &&
      (w.visited == null || (Array.isArray(w.visited) && w.visited.every(id => Number.isSafeInteger(id) && id >= 0)));
  }
  // The exploration loader can relocate a malformed position to the spawn.
  // Validate file imports against the actual room layout before replacing saves.
  function importableWorld(world, area, dungeonEngine, context, requireGuardian=false) {
    if (!validWorld(world,area) || (area === 'town' && world.floorNumber !== 1) ||
        (area === 'mine' && (!dungeonEngine || world.floorNumber > dungeonEngine.floorLimit(world.lootLayout ?? 1)))) return false;
    const maps = area === 'town' ? FixedMaps : area === 'mine' ? dungeonEngine : Dungeon;
    const floor = area === 'town' ? maps.create() : maps.generate(world.seed,world.floorNumber,world.lootLayout ?? 1,context);
    const room = floor.rooms[world.roomId];
    if (requireGuardian && !dungeonEngine?.atGuardian?.({area,room,player:world.player})) return false;
    const position = area === 'town' ? FixedMaps.restorePosition(room,world.player) : world.player;
    return Boolean(room && maps.isWalkable(room,position.x,position.y) &&
      (!world.visited || world.visited.every(id => Boolean(floor.rooms[id]))));
  }
  function ownsBattleParty(story, allies) {
    const roster = new Map(story.roster.map(mon => [mon.uid,mon.species]));
    const losses = new Map(story.losses.map(mon => [mon.uid,mon.species]));
    return allies.every(unit => unit && (roster.get(unit.uid) === unit.species ||
      (story.difficultyId === 'iron' && unit.hp === 0 && losses.get(unit.uid) === unit.species)));
  }
  function restoreBattle(raw,story) {
    if (!Array.isArray(raw?.allies) || !ownsBattleParty(story,raw.allies)) return null;
    return BattleCore.restore(raw,story);
  }
  function normalizeCampaign(value) {
    if (!record(value) || value.version !== 2) return null;
    const area = value.world?.area;
    if (!['town','mine'].includes(area)) return null;
    const story = Story.restore(copy(value.story ?? null));
    if (!story) return null;
    // Only migrate a pre-R41 campaign, before validating the 5/6 phase checkpoint.
    if(value.story.royalRevision===undefined){
      value=copy(value);
      CampaignDungeons.migrateFinal(value.mine,value.battle,story);
    }
    if(value.battle?.royal!==undefined && (area!=='town' ||
       FixedMaps.create().rooms[value.world.roomId]?.key!=='arenaInterior'))return null;
    const engine=DungeonRoutes.forRun(value.mine,story)?.engine;
    if (area === 'town' ? value.mine != null :
        !DungeonRoutes.validRun(value.mine,value.world,story) || !importableWorld(value.mine.returnWorld,'town') ||
        !DungeonRoutes.validEventCheckpoint(value.mine,value.world,value.battle)) return null;
    const shadow=value.battle?.shadowChart!==undefined;
    if (!importableWorld(value.world,area,engine,{run:value.mine,story,resume:true},area==='mine' && shadow)) return null;
    if(Boolean(story.streak?.run)!==(value.battle?.streak!==undefined))return null;
    if(story.streak?.run && (area!=='town' || FixedMaps.create().rooms[value.world.roomId]?.key!=='arenaInterior' ||
       value.battle.kind!=='arena' || value.battle.arena!==undefined || !Streak.valid(story,value.battle)))return null;
    const result = {...copy(value),story};
    if (value.battle != null) {
      if(!RecipeDiscovery.validCheckpoint(value,story))return null;
      const townBattle=(shadow && value.battle.dungeonId===undefined) || value.battle.kind==='arena' ||
        value.battle.kind==='training' && window.TrainingGround?.atWorld(value.world);
      if ((area === 'town') !== Boolean(townBattle)) return null;
      if(area==='mine' && !DungeonRoutes.validBattle(value.mine,value.world,value.battle,story))return null;
      result.battle = restoreBattle(value.battle,story);
      if (!result.battle) return null;
    }
    return result;
  }
  function normalizedRecords(records, campaignValidator=normalizeCampaign) {
    if (!record(records) || Object.keys(records).some(id => !Object.hasOwn(keys,id)))
      throw Error('この形式のセーブ枠を読み込めません。');
    const normalized = {};
    for (const [id,value] of Object.entries(records)) {
      const isManual = id === 'manualCampaign' || id === 'manualTrial';
      let entry = null;
      if (!isManual || (record(value) && value.version === 1 &&
          Number.isFinite(value.time) && value.time > 0 && value.time <= 8640000000000000 &&
          (value.location == null || typeof value.location === 'string'))) {
        const data = isManual ? value.data : value;
        if (id === 'campaign' || id === 'manualCampaign') entry = campaignValidator(data);
        else if (importableWorld(data,'dungeon')) entry = copy(data);
        if (entry && isManual) entry = {...copy(value),data:entry};
      }
      if (!entry) throw Error(labels[id]+'のセーブを復元できません。');
      normalized[id] = entry;
    }
    if (!Object.keys(normalized).length) throw Error('受け渡すセーブがありません。');
    return normalized;
  }

  function clockOf(source){
    return Number.isSafeInteger(source?.playMs)&&source.playMs>=0&&typeof source.legacyTime==='boolean'
      ? {playMs:source.playMs,legacyTime:source.legacyTime} : {playMs:0,legacyTime:true};
  }
  function pack(records,times={}) {
    // Optional slots not present on this device are omitted from the transfer.
    const present = Object.fromEntries(Object.entries(records).filter(([,v]) => v != null));
    const validRecords=normalizedRecords(present);
    const version=Math.max(...Object.values(validRecords).map(slot=>RecipeDiscovery.saveFormat(slot.data??slot)));
    return JSON.stringify({format,version,records:validRecords,times:Object.fromEntries(Object.keys(validRecords).map(k=>[k,clockOf(times[k])]))});
  }
  function parse(text, campaignValidator) {
    if (typeof text !== 'string') throw Error('セーブファイルを読み込めません。');
    let data;
    try {data = JSON.parse(text.replace(/^\uFEFF/,''));}
    catch {throw Error('JSON形式のセーブファイルを選んでください。');}
    if (!record(data)) throw Error('星脈2のセーブ形式を確認してください。');
    if (Object.hasOwn(data,'format')) {
      if (data.format !== format || ![1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16].includes(data.version)) throw Error('未対応のセーブファイル形式です。');
      const records=data.records;
      if(!record(records) || Object.keys(records).some(id=>!Object.hasOwn(keys,id)))throw Error('この形式のセーブ枠を読み込めません。');
      const main=Object.fromEntries(Object.entries(records).filter(([id])=>id==='campaign'||id==='manualCampaign'));
      if(!Object.keys(main).length)throw Error('このJSONには本編セーブが含まれていません。');
      return {times:Object.fromEntries(Object.keys(main).map(k=>[k,clockOf(data.times?.[k])])),...normalizedRecords(main,campaignValidator),...(Object.hasOwn(records,'trial')?{trial:true}:{}),
        ...(Object.hasOwn(records,'manualTrial')?{manualTrial:true}:{})};
    }
    if (data.version === 2 && Object.hasOwn(data,'story')) return normalizedRecords({campaign:data},campaignValidator);
    if (data.version === 1 && Object.hasOwn(data,'data')) {
      if(data.data?.version === 2)return normalizedRecords({manualCampaign:data},campaignValidator);
    }
    throw Error(Object.hasOwn(data,'story')?'未対応の本編セーブ形式です。':'このJSONには本編セーブが含まれていません。');
  }
  window.SaveTransfer = Object.freeze({keys,journalKey,validWorld,normalizeCampaign,restoreBattle,pack,parse});
})();
