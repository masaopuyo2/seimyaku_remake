/* Read the existing level-up results. Presentation receipts are independent of save data. */
window.BattleGrowth = (() => {
  'use strict';

  const statKeys = ['hp','mp','atk','def','spd','wis'];
  const storageKey = 'seimyaku2.battleGrowth.session.v1';
  const receiptLimit = 3;

  function snapshot(story) {
    if (!Array.isArray(story?.roster)) return [];
    return Companions.activeParty(story).map(mon => ({
      uid:mon.uid, species:mon.species, lv:mon.lv, sp:mon.sp, weapon:mon.weapon,
      plus:mon.plus, plusGrowthFrom:mon.plusGrowthFrom,
      ...(mon.awakened && Companions.xTier(mon.species)>=2 ? {awakened:mon.awakened} : {}),
      birth:mon.birth?.slice() ?? null, seedStats:mon.seedStats?.slice(),
      skills:mon.skills.map(({id,points}) => ({id,points}))
    }));
  }

  function changes(before, story, battle) {
    const after = new Map(story.roster.map(mon => [mon.uid,mon]));
    const rows = [];
    for (const previous of before) {
      const mon = after.get(previous.uid);
      if (!mon || mon.species !== previous.species || mon.lv <= previous.lv) continue;
      const unit=battle?.allies.find(u=>u.uid===mon.uid);
      const ranked=!unit || Companions.speciesSlots(unit.species)!==4 || unit.xRanked===true;
      const startingStats = Companions.battleStats(previous,1,ranked);
      const endingStats = Companions.battleStats(mon,1,ranked);
      const startingPerks = Companions.perksOf(previous);
      const skills = [...Companions.perksOf(mon)]
        .filter(id => Object.hasOwn(BattleData.ACTIONS,id) && !startingPerks.has(id))
        .map(id => BattleData.ACTIONS[id].name);
      rows.push({
        uid:mon.uid, species:mon.species, name:mon.nickname || BattleData.SPECIES[mon.species].name,
        from:previous.lv, to:mon.lv, atCap:mon.lv>=Companions.levelCap(mon),
        stats:Object.fromEntries(statKeys.map(key => [key,endingStats[key] - startingStats[key]])),
        sp:mon.sp - previous.sp, skills
      });
    }
    return rows;
  }

  function identity(battle, story, scope) {
    if (battle?.outcome !== 'win' || !scope || !Array.isArray(story?.roster)) return null;
    const location = [scope.seed,scope.room,scope.floor,scope.x,scope.y];
    const scopeValid = (typeof scope.seed === 'string' || Number.isFinite(scope.seed)) &&
      location.slice(1).every(Number.isSafeInteger);
    if (!scopeValid) return null;
    const unit = ({uid,species,lv,hp,mp}) => [uid,species,lv,hp,mp];
    // Exact, serialized identity rather than a hash. Keep the receipt specific
    // to this encounter and the resulting playthrough, even after a save import.
    return JSON.stringify([
      location, story.difficultyId, story.nextUid, story.gold,
      battle.kind, battle.dungeonId, battle.floorNumber, battle.name, battle.turn, battle.rng,
      battle.dungeonEvent, battle.arena, battle.allies.map(unit), battle.enemies.map(unit), battle.reward, battle.log,
      story.roster.map(mon => [
        mon.uid,mon.species,mon.nickname ?? '',mon.lv,mon.xp,mon.sp,mon.weapon,mon.birth,mon.seedStats,
        mon.skills.map(({id,points}) => [id,points]),
        ...(mon.plusGrowthFrom === undefined ? [] : [mon.plus,mon.plusGrowthFrom])
      ])
    ]);
  }

  function read() {
    try {
      const rows = JSON.parse(window.sessionStorage.getItem(storageKey));
      return Array.isArray(rows) ? rows.slice(0,receiptLimit) : [];
    } catch {
      return [];
    }
  }

  function write(entries) {
    try {
      window.sessionStorage.setItem(storageKey,JSON.stringify(entries.slice(0,receiptLimit)));
    } catch {
      // Local-file or private browsing can disallow presentation storage.
    }
  }

  function remember(battle, story, rows, scope) {
    if (!rows.length) return;
    const key = identity(battle,story,scope);
    if (key !== null) write([{key,rows,viewed:false},...read().filter(entry => entry?.key !== key)]);
  }

  function recalled(battle, story, scope) {
    const key = identity(battle,story,scope);
    if (key === null) return null;
    const entry = read().find(receipt => receipt?.key === key);
    if (!Array.isArray(entry?.rows) || entry.rows.length > story.roster.length) return null;
    // A receipt from an older version may include levels gained in reserve.
    const deployed = new Set(battle.allies.map(unit => unit.uid));
    const rows = entry.rows.filter(row => deployed.has(row?.uid));
    if (!rows.length) return null;
    const members = new Map(story.roster.map(mon => [mon.uid,mon]));
    const ids = new Set();
    for (const row of rows) {
      const mon = members.get(row?.uid);
      if (!mon || ids.has(row.uid) || row.species !== mon.species || row.to !== mon.lv ||
          row.name !== (mon.nickname || BattleData.SPECIES[mon.species].name) ||
          !Number.isSafeInteger(row.from) || row.from < 1 || row.from >= row.to ||
          !Number.isSafeInteger(row.sp) || row.sp < 0 || row.sp > mon.sp ||
          !statKeys.every(stat => Number.isSafeInteger(row.stats?.[stat])) ||
          !Array.isArray(row.skills) || !row.skills.every(name => typeof name === 'string')) return null;
      ids.add(row.uid);
    }
    return {rows:rows.map(row=>({...row,atCap:row.to>=Companions.levelCap(members.get(row.uid))})),viewed:entry.viewed === true};
  }

  function acknowledge(battle, story, scope) {
    const key = identity(battle,story,scope);
    if (key === null) return;
    const entries = read();
    const entry = entries.find(receipt => receipt?.key === key);
    if (entry && !entry.viewed) {
      entry.viewed = true;
      write(entries);
    }
  }

  return Object.freeze({snapshot,changes,remember,recalled,acknowledge});
})();
