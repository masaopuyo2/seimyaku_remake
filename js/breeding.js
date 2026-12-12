// School and SP transfer use the two actual parents regardless of the selected route.
(() => {
  'use strict';
  const {SPECIES, RECIPES, SKILLS, HIDDEN, TRAITS, RANKS, SIZES} = window.BattleData;
  const {CAPACITY, speciesSlots, inheritedStats, traitsOf, newMonster, battleStats, observe} = window.Companions;
  const starRank = RANKS.indexOf('★'), xSize = SIZES.indexOf('X');
  const actionTraits = new Set(['ai12','ai13','ai2','ai23','ai3','ai34','ai4']);
  const pairKey = (a, b) => a < b ? a + ':' + b : b + ':' + a;
  const recipeByPair = new Map(RECIPES.map(([a, b, child]) => [pairKey(a, b), child]));
  const specialChild = (a, b) => recipeByPair.get(pairKey(a.species, b.species)) ?? null;

  // Old callers use the special route (when valid), or ordinary candidate one.
  function offspringOf(a, b) {
    const child = specialChild(a, b);
    if (child !== null) return {species: child, special: true};
    return {species: window.BreedingRanks.resolve(a, b).first, special: false};
  }

  function breedingPlan(a, b) {
    const {species, special} = offspringOf(a, b);
    return inheritance(a, b, species, special);
  }

  const SP_RULES = Object.freeze({
    byLevel: Object.freeze([Object.freeze([10,50])]),
    // Free points and points invested in unselected schools retain their
    // existing separate refunds and caps.
    initial: 4, freeDivisor: 10, freeCap: 30, unselectedDivisor: 10, unselectedCap: 12,
    native: 3, specialHeir: 6, specialSignature: 8,
  });
  const rateFor = level => SP_RULES.byLevel.find(([min]) => level >= min)?.[1] || 0;
  const none = () => [null, null];

  // New recipes use fully trained active schools. Two identical sources
  // require one from each parent. Existing six secrets use their old cutoffs.
  const evolution = Object.entries(window.BattleData.R7.recipes);
  function addEvolutions(parents, unlocked) {
    const mastered = new Set();
    for (const parent of parents) {
      for (const [id,points] of parent.active) if (points===SKILLS[id].max) mastered.add(id);
    }
    if (!mastered.size) return;
    for (const [id,[left,right]] of evolution) {
      if (!mastered.has(left) || !mastered.has(right)) continue;
      if (left===right && !parents.every(p=>p.active.get(left)===SKILLS[left].max)) continue;
      unlocked.push(id);
    }
  }

  function inheritance(a, b, species, special) {
    const totalLevel = a.lv + b.lv;
    const increment = 1 + [30, 50, 80, 120, 160].filter(threshold => totalLevel >= threshold).length;
    const plus = Math.max(a.plus, b.plus) + increment;
    const second = inheritedStats(b);
    const birth = inheritedStats(a).map((stat, i) => Math.floor((stat + second[i]) * .25));
    const schools=window.BattleData.R7.roster[species];
    const def = SPECIES[species], native = schools[0], capacity = Companions.skillCapacity(def.size);
    const nativeMinimum = !def.specialSkill ? 0 : !special ? SP_RULES.native :
      SKILLS[native].owner ? SP_RULES.specialSignature : SP_RULES.specialHeir;
    // Mon.skills contains only active rows. Archived schools never supply points, rights or hidden recipes.
    const parents = [a,b].map(mon => ({
      uid: mon.uid, rate: rateFor(mon.lv), free: mon.sp,
      active: new Map(mon.skills.map(row => [row.id, row.points])),
      uniqueIds: mon.skills.filter(row => SKILLS[row.id].unique).map(row => row.id),
    }));
    const unlocked = Object.keys(HIDDEN).filter(id => HIDDEN[id].every(required =>
      parents.some(parent => parent.active.get(required) >= SKILLS[required].legacyMax)));
    addEvolutions(parents,unlocked);
    const candidates = [...new Set([native, ...unlocked, ...a.skills.map(row => row.id),
      ...b.skills.map(row => row.id), ...schools])].filter(id => id === native || !SKILLS[id].unique);
    const options = candidates.map(id => {
      const amount = SKILLS[id].unique ? 0 : parents.reduce((sum, p) => sum + (p.active.get(id) || 0) * p.rate, 0);
      return {id, points: Math.max(Math.floor(amount / 100), id === native ? nativeMinimum : 0), newly: unlocked.includes(id)};
    });
    const defaults = [...options].sort((x, y) => Number(y.id === native) - Number(x.id === native) ||
      Number(y.newly) - Number(x.newly) || y.points - x.points).slice(0, capacity).map(row => row.id);
    return {species, special, increment, plus, birth, native, nativeMinimum, capacity, options, defaults, unlocked, parents};
  }

  // Optional schools include the mandatory native ID. Unique contributions are separately signed by A and B.
  // An over-cap review can be rendered with its counts; execution rejects it.
  function transfer(plan, selected = plan.defaults, from = none()) {
    if (!Array.isArray(selected) || !selected.includes(plan.native) || new Set(selected).size !== selected.length ||
        !Array.from(selected).every(id => plan.options.some(row => row.id === id))) return null;
    if (!Array.isArray(from) || from.length !== 2 || ![0,1].every(i =>
      from[i] === null || plan.parents[i].uniqueIds.includes(from[i]))) return null;
    const ids = [...new Set([plan.native, ...from.filter(Boolean), ...selected])];
    const rows = ids.map(id => {
      const sources = id === plan.native ? ['先天'] : [];
      let weighted = 0;
      plan.parents.forEach((parent, i) => {
        if (!parent.active.has(id) || (SKILLS[id].unique && from[i] !== id)) return;
        sources.push(i ? '親B' : '親A');
        weighted += parent.active.get(id) * parent.rate;
      });
      const minimum = id === plan.native ? plan.nativeMinimum : 0;
      return {id, points: Math.min(SKILLS[id].max, Math.max(minimum, Math.floor(weighted / 100))), sources};
    });
    let unselected = 0;
    for (const parent of plan.parents) for (const [id, points] of parent.active) {
      if (!SKILLS[id].unique && !ids.includes(id)) unselected += points;
    }
    const freeCarry = Math.min(SP_RULES.freeCap, Math.floor((plan.parents[0].free + plan.parents[1].free) / SP_RULES.freeDivisor));
    const unusedCarry = Math.min(SP_RULES.unselectedCap, Math.floor(unselected / SP_RULES.unselectedDivisor));
    const free = SP_RULES.initial + freeCarry + unusedCarry;
    // The innate minimum and D carry are different resources. Neither contains an unchosen unique's SP.
    return {rows, free, freeCarry, unusedCarry, valid: ids.length <= plan.capacity,
      sources: from.map((id, i) => id === null ? null : ({parentUid: plan.parents[i].uid, id,
        parentSP: plan.parents[i].active.get(id), ratePercent: plan.parents[i].rate}))};
  }

  function unlocked(story) {
    return (story?.arenaWins ?? 0) > 0;
  }

  function parentsFor(story, uidA, uidB) {
    if (!unlocked(story) || uidA === uidB || !Array.isArray(story.roster)) return null;
    const first = story.roster.find(mon => mon.uid === uidA);
    const second = story.roster.find(mon => mon.uid === uidB);
    if (![first, second].every(mon => mon && Number.isSafeInteger(mon.lv) && mon.lv <= 99 && rateFor(mon.lv) && Number.isSafeInteger(mon.sp) && mon.sp >= 0 &&
        Array.isArray(mon.skills) && mon.skills.length > 0 && mon.skills.length <= Companions.skillCapacity(SPECIES[mon.species]?.size) &&
        new Set(mon.skills.map(row => row?.id)).size === mon.skills.length &&
        Array.from(mon.skills).every(row => row && Object.hasOwn(SKILLS,row.id) && Number.isSafeInteger(row.points) &&
          row.points >= 0 && row.points <= SKILLS[row.id].max))) return null;
    return [first, second];
  }

  function bodyOf(parent) {
    const def = SPECIES[parent.species];
    return def.rank === starRank || def.size === xSize ? null : def.id;
  }

  function candidateList(a, b, side) {
    if (side !== 'A' && side !== 'B') return null;
    const {first, second} = window.BreedingRanks.resolve(a, b);
    const bodies = [bodyOf(a), bodyOf(b)];
    const body = bodies[side === 'A' ? 0 : 1], special = specialChild(a, b);
    const cards = [];
    for (const [tag, id] of [['rank1', first], ['rank2', second], ['body', body], ['special', special]]) {
      if (id == null) continue;
      const card = cards.find(row => row.id === id);
      if (card) card.tags.push(tag);
      else cards.push({id, tags: [tag]});
    }
    return {first, second, body, bodies, special, cards};
  }

  // The workshop resolves an actual pair of owned individuals. Previewing
  // any of the cards leaves the party, discoveries, bag and history untouched.
  function candidates(story, uidA, uidB, body = 'A') {
    const parents = parentsFor(story, uidA, uidB);
    return parents && candidateList(...parents, body);
  }

  function canMakeSpecial(story, uidA, uidB, child) {
    const parents = parentsFor(story, uidA, uidB);
    const result = parents && specialChild(...parents);
    return result !== null && result === child;
  }

  function preview(story, uidA, uidB, selection) {
    const parents = parentsFor(story, uidA, uidB);
    if (!parents) return null;
    const [first, second] = parents;
    let plan;
    if (selection === undefined) {
      plan = breedingPlan(first, second);
    } else {
      const card = selection && candidateList(first, second, selection.body)?.cards.find(row => row.id === selection.id);
      if (!card) return null;
      const special = card.tags.includes('special');
      plan = {...inheritance(first, second, card.id, special), tags: card.tags, source: special ? 'special' : card.tags[0]};
    }
    const def = SPECIES[plan.species];
    const mirrorTraits = [...new Set([...traitsOf(first), ...traitsOf(second)])].filter(id =>
      Object.hasOwn(TRAITS, id) && !TRAITS[id].owner && !TRAITS[id].size && !TRAITS[id].fixed && !def.traits.includes(id) &&
      (def.size !== xSize || !actionTraits.has(id)));
    const party = window.Companions.activeParty(story);
    const slots = party.reduce((sum, mon) => sum + (mon.uid === uidA || mon.uid === uidB ? 0 : speciesSlots(mon.species)), 0);
    const replacesParent = party.some(mon => mon.uid === uidA || mon.uid === uidB);
    return {...plan, mirrorTraits, destination: replacesParent && slots + def.size <= CAPACITY ? 'パーティー' : '控え'};
  }

  function quote(plan, output) {
    return JSON.stringify([plan.species, plan.plus, plan.birth, plan.special, plan.destination,
      plan.parents.map(p=>[p.uid,p.rate]), output.rows.map(row=>[row.id,row.points]), output.free, output.sources]);
  }

  function snapshot({uid, species, lv, plus, nickname}) {
    return {uid, species, lv, plus, ...(nickname ? {nickname} : {})};
  }

  // Re-read the two actual UIDs on confirmation. The replacement is a single
  // synchronous update, so toggling choices, backing out, or confirming twice
  // cannot consume parents or a mirror more than once.
  function execute(story, uidA, uidB, {skills, from = none(), swap, selection, expectedChildUid, expectedQuote} = {}) {
    let request;
    if (expectedChildUid !== undefined) {
      if (!Number.isSafeInteger(expectedChildUid) || expectedChildUid < 1) return null;
      request = JSON.stringify([uidA, uidB, selection?.id ?? null, selection?.body ?? null,
        skills ?? null, from, swap?.slot ?? null, swap?.trait ?? null, expectedQuote ?? null]);
      if (request.length > 2048) return null;
      if (expectedChildUid !== story.nextUid) {
        const record = story.breedingHistory.find(row => row.child.uid === expectedChildUid);
        return record?.skillTransfer?.request === request ? story.roster.find(mon => mon.uid === expectedChildUid) || null : null;
      }
    }
    const plan = preview(story, uidA, uidB, selection);
    if (!plan || !Number.isSafeInteger(story.nextUid + 1) || !Number.isSafeInteger(plan.plus)) return null;
    if (!plan.special && plan.source !== 'body' && !window.BreedingRanks.withinCeiling(plan.species)) return null;
    if (swap && (!(story.bag.mirror > 0) || ![0, 1].includes(swap.slot) || !plan.mirrorTraits.includes(swap.trait))) return null;
    const output = transfer(plan, skills, from);
    if (!output?.valid || (expectedQuote !== undefined && expectedQuote !== quote(plan, output))) return null;
    const child = newMonster(story.nextUid, plan.species, 1, plan.plus);
    if (!child) return null;
    child.birth = plan.birth;
    child.skills = output.rows.map(({id, points}) => ({id, points}));
    child.sp = output.free;
    if (swap) child.swap = {slot: swap.slot, trait: swap.trait};
    child.origin = 'breed';
    child.parents = [uidA, uidB];
    const stats = battleStats(child);
    child.hp = stats.hp;
    child.mp = stats.mp;

    const parents = child.parents.map(uid => snapshot(story.roster.find(mon => mon.uid === uid)));
    const record = {child: snapshot(child), parents, special: plan.special, skillTransfer: {
      version: 2, native: {id: plan.native, minimum: plan.nativeMinimum}, from: output.sources,
      ...(request ? {request} : {}),
    }};
    if (selection !== undefined) {
      record.tags = [...plan.tags];
      record.source = plan.source;
    }
    const roster = story.roster.filter(mon => !child.parents.includes(mon.uid));
    const party = window.Companions.activeParty(story).map(mon => mon.uid).filter(uid => !child.parents.includes(uid));
    roster.push(child);
    if (plan.destination === 'パーティー') party.push(child.uid);
    const discovered = {observed: [...story.observed], owned: [...story.owned]};
    observe(discovered, child.species, true);
    Object.assign(story, {
      nextUid: child.uid + 1, roster, party, ...discovered,
      breedingHistory: [...story.breedingHistory, record],
      ...(swap ? {bag: {...story.bag, mirror: story.bag.mirror - 1}} : {})
    });
    return child;
  }
  window.Breeding = Object.freeze({unlocked, offspringOf, breedingPlan, candidates, canMakeSpecial, preview, execute, transfer, quote, SP_RULES});
})();
