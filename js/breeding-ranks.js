// Two deterministic ordinary candidates. Species IDs identify save records;
// their numeric order no longer needs to track rank or access difficulty.
(() => {
  'use strict';
  const {SPECIES, RANKS} = window.BattleData;
  const ceiling = RANKS.indexOf('S');
  const withinCeiling = id => SPECIES[id]?.rank <= ceiling;
  const xSize = window.BattleData.SIZES.indexOf('X');
  const advancement = [11, 10, 8, 6, 5, 4, 3, 3];
  // Pool length is part of both deterministic choices. Retain the full
  // R40-6 mapping when neither parent belongs to the expanded roster.
  const legacyMax = 1103;
  function buildPools(maxId) {
    const pools = RANKS.slice(0, ceiling + 1).map(() => ({all: [], byFamily: new Map()}));
    for (const def of Object.values(SPECIES)) {
      if (def.id > maxId || def.rank > ceiling || def.size === xSize || def.specialOnly || def.ordinaryBreeding === false) continue;
      const pool = pools[def.rank];
      pool.all.push(def.id);
      if (!pool.byFamily.has(def.family)) pool.byFamily.set(def.family, []);
      pool.byFamily.get(def.family).push(def.id);
    }
    return pools;
  }
  const legacyPools = buildPools(legacyMax), expandedPools = buildPools(Infinity);

  function candidate(pool, family, key, focus) {
    const line = focus ? pool.byFamily.get(family) : null;
    const ids = line?.length ? line : pool.all;
    return ids[key % ids.length];
  }

  function fromIds(a, b) {
    const lowerId = Math.min(a, b), upperId = Math.max(a, b);
    const pools = upperId <= legacyMax ? legacyPools : expandedPools;
    const left = SPECIES[lowerId], right = SPECIES[upperId];
    const highest = Math.min(ceiling, Math.max(left.rank, right.rank));
    const gap = Math.abs(left.rank - right.rank);
    const limit = gap <= 1 ? Math.min(ceiling, highest + 1) : highest;

    // Fix one of the original 20 offsets (7–26) per unordered species pair.
    // Growth still affects eligibility and inheritance in breeding.js.
    const pair = Math.imul(lowerId, 0x9e3779b1) ^ Math.imul(upperId, 0x85ebca6b);
    const offset = 7 + (pair >>> 0) % 20;
    const key = ((pair ^ pair >>> 16) + offset) >>> 0;
    const lottery = key % 24;
    const threshold = (advancement[highest] ?? 0) - (gap > 0 ? 2 : 0);
    const firstRank = highest < limit && lottery < threshold ? limit : highest;
    const secondRank = highest < limit && firstRank === highest && lottery === threshold ? limit :
      gap > 1 && key % 4 === 0 ? Math.min(ceiling, Math.floor((left.rank + right.rank) / 2)) : highest;

    const firstPool = pools[firstRank], secondPool = pools[secondRank];
    const firstParent = key % 2 ? left : right;
    const secondParent = firstParent === left ? right : left;
    const primary = candidate(firstPool, firstParent.family, key >>> 4, key % 5 < 2);
    const secondKey = (Math.imul(key, 0x7feb352d) >>> 0) + offset;
    const second = candidate(secondPool, secondParent.family, secondKey, key % 5 < 2);
    return {first: primary, second: second === primary ?
      secondPool.all[(secondPool.all.indexOf(second) + 1) % secondPool.all.length] : second};
  }

  function resolve(a, b) {
    return fromIds(a.species, b.species);
  }
  const first = (a, b) => fromIds(a, b).first;
  window.BreedingRanks = Object.freeze({first, resolve, withinCeiling});
})();
