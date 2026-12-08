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
  function importableWorld(world, area, dungeonEngine, context) {
    if (!validWorld(world,area) || (area === 'town' && world.floorNumber !== 1) ||
        (area === 'mine' && (!dungeonEngine || world.floorNumber > dungeonEngine.floorLimit(world.lootLayout ?? 1)))) return false;
    const maps = area === 'town' ? FixedMaps : area === 'mine' ? dungeonEngine : Dungeon;
    const floor = area === 'town' ? maps.create() : maps.generate(world.seed,world.floorNumber,world.lootLayout ?? 1,context);
    const room = floor.rooms[world.roomId];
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
    const engine=DungeonRoutes.forRun(value.mine,story)?.engine;
    if (area === 'town' ? value.mine != null :
        !DungeonRoutes.validRun(value.mine,value.world,story) || !importableWorld(value.mine.returnWorld,'town') ||
        !DungeonRoutes.validEventCheckpoint(value.mine,value.world,value.battle)) return null;
    if (!importableWorld(value.world,area,engine,{run:value.mine,story,resume:true})) return null;
    const result = {...copy(value),story};
    if (value.battle != null) {
      const townBattle=value.battle.kind==='arena' || value.battle.kind==='training' && window.TrainingGround?.atWorld(value.world);
      if ((area === 'town') !== Boolean(townBattle)) return null;
      if(area==='mine' && !DungeonRoutes.validBattle(value.mine,value.world,value.battle,story))return null;
      result.battle = restoreBattle(value.battle,story);
      if (!result.battle) return null;
    }
    return result;
  }
  function normalizedRecords(records) {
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
        if (id === 'campaign' || id === 'manualCampaign') entry = normalizeCampaign(data);
        else if (importableWorld(data,'dungeon')) entry = copy(data);
        if (entry && isManual) entry = {...copy(value),data:entry};
      }
      if (!entry) throw Error(labels[id]+'のセーブを復元できません。');
      normalized[id] = entry;
    }
    if (!Object.keys(normalized).length) throw Error('受け渡すセーブがありません。');
    return normalized;
  }

  function pack(records) {
    // Optional slots not present on this device are omitted from the transfer.
    const present = Object.fromEntries(Object.entries(records).filter(([,v]) => v != null));
    return JSON.stringify({format,version:1,records:normalizedRecords(present)});
  }
  function parse(text) {
    if (typeof text !== 'string') throw Error('セーブファイルを読み込めません。');
    let data;
    try {data = JSON.parse(text.replace(/^\uFEFF/,''));}
    catch {throw Error('JSON形式のセーブファイルを選んでください。');}
    if (!record(data)) throw Error('星脈2のセーブ形式を確認してください。');
    if (Object.hasOwn(data,'format')) {
      if (data.format !== format || data.version !== 1) throw Error('未対応のセーブファイル形式です。');
      return normalizedRecords(data.records);
    }
    if (data.version === 2 && Object.hasOwn(data,'story')) return normalizedRecords({campaign:data});
    if (data.version === 1 && Object.hasOwn(data,'data')) {
      const id = data.data?.version === 2 ? 'manualCampaign' : 'manualTrial';
      return normalizedRecords({[id]:data});
    }
    return normalizedRecords({trial:data});
  }

  // Removing the undo journal is the commit point. If the tab closes halfway
  // through the writes, recover() runs before any game slot is read on startup.
  function restorePrevious(storage, previous) {
    const changed = Object.entries(previous).filter(([id,raw]) => storage.getItem(keys[id]) !== raw);
    // Release space first so a quota limit cannot stop recovery of larger old slots.
    for (const [id] of changed) storage.removeItem(keys[id]);
    for (const [id,raw] of changed) if (raw !== null) storage.setItem(keys[id],raw);
    storage.removeItem(journalKey);
  }
  function recover(storage) {
    const raw = storage.getItem(journalKey);
    if (raw === null) return;
    const journal = JSON.parse(raw);
    if (journal?.version !== 1 || !record(journal.previous) ||
        Object.entries(journal.previous).some(([id,v]) => !Object.hasOwn(keys,id) || (v !== null && typeof v !== 'string'))) {
      throw Error('取込の復元情報を確認できません。');
    }
    restorePrevious(storage,journal.previous);
  }
  function commit(storage, records) {
    const normalized = normalizedRecords(records);
    recover(storage);
    const changes = Object.entries(normalized).map(([id,data]) => ({id,raw:JSON.stringify(data),old:storage.getItem(keys[id])}))
      .filter(row => row.old !== row.raw);
    if (!changes.length) return normalized;
    const previous = Object.fromEntries(changes.map(row => [row.id,row.old]));
    // If staging the full backup fails, the four live keys have not been written.
    try {storage.setItem(journalKey,JSON.stringify({version:1,previous}));}
    catch {throw Error('取込用の一時保存ができません。端末の空き容量と保存設定を確認してください。');}
    try {
      changes.sort((a,b) => (a.raw.length-(a.old?.length || 0)) - (b.raw.length-(b.old?.length || 0)));
      for (const row of changes) storage.setItem(keys[row.id],row.raw);
      storage.removeItem(journalKey);
    } catch {
      try {restorePrevious(storage,previous);}
      catch {throw Error('保存領域を使用できません。次の起動時に取込前の記録を復元します。');}
      throw Error('取込を保存できません。取込前の記録を復元しました。');
    }
    return normalized;
  }
  window.SaveTransfer = Object.freeze({keys,validWorld,normalizeCampaign,restoreBattle,pack,parse,commit,recover});
})();
