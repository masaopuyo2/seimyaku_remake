(() => {
  'use strict';
  const {SPECIES, ITEMS, RANKS, SIZES} = window.BattleData;
  // Seimyaku_Remaster_777: scoutChance, Game.scoutRate and Game.scoutTarget.
  const baseRates = [.05, .045, .04, .035, .01, .005, .001, .001, .001, 0];
  const nestBases = {C: .03, B: .025, A: .02};
  // Meat only, by enemy rank (G through ★). Body size is independent.
  const rankMultiplier = [2, 1.3, .8, .7, .6, .5, .4, .1, .05, 0];
  const sizeMultiplier = [0, 1, .75, .5];
  const fullnessRate = [0, .25, .15, .10];
  const fullReason = '満腹のため、これ以上肉を与えられません。';
  const habitats = {323: {dungeon: 13, floor: 4}, 357: {dungeon: 12, floor: 10}};
  // An old encounter has no snapshot. Its original cap and throws remain unchanged.
  const maxRate = (battle,story) => window.WhistleStory?.lesson(story,battle)?1:SkillBooks.shop.odds(battle.hunt).cap;
  function validHunt(battle, story) {
    if (battle.hunt === undefined) return true;
    if (!battle.hunt || battle.kind!=='wild' || Array.isArray(battle.hunt)) return false;
    const {id,upper}=SkillBooks.shop;
    return [[id,battle.hunt.lowerSP],[upper,battle.hunt.upperSP]].every(([skill,points])=>{
      const tree=BattleData.SKILLS[skill];
      if(!Number.isSafeInteger(points) || points<0 || points>tree.max) return false;
      if(points===0) return true;
      // A fallen iron-mode bearer may no longer be in the roster. Its deployed
      // abilities stay on the battle unit until the encounter is closed.
      return battle.allies.some(unit=>{
        const owner=story?.roster.find(mon=>mon.uid===unit.uid);
        if(owner && !owner.skills.some(row=>row.id===skill && row.points===points))return false;
        if(!owner && story && !(story.difficultyId==='iron' && unit.hp===0))return false;
        return tree.tiers.every(t=>t.points>points || unit.perks.includes(t.id));
      });
    });
  }
  const defaultRosterCap = 50;
  const star = RANKS.indexOf('★');
  const xSize = SIZES.indexOf('X');
  const scoutKind = battle => battle.dungeonEvent?.kind ?? battle.kind;

  function inHabitat(battle, species) {
    const habitat = habitats[species];
    return !habitat || battle.starCave === true || battle.collectionGates === true ||
      ((battle.dungeonId ?? 0) === habitat.dungeon && battle.floorNumber >= habitat.floor);
  }

  function allowedSpecies(battle, species, story) {
    if (battle.wildNebula) return false;
    if ([848,849,850].includes(species)) return false;
    const def = SPECIES[species];
    const eventKind = battle.dungeonEvent?.kind;
    if (eventKind==='elite' || eventKind==='den') {
      const eligible = (def?.rank===RANKS.indexOf('SS') && Retune.support.includes(species)) ||
        (eventKind==='elite' && def?.rank===star && Retune.stars.includes(species));
      return eligible &&
        battle.enemies?.some(x=>x.species===species) &&
        DungeonEventCombat.validBattle(battle.dungeonEvent,battle,undefined,story);
    }
    if (!def || def.rank>=star || def.size===xSize) return false;
    const fragment=window.FragmentDungeon?.forBattleId(story,battle.dungeonId);
    if(fragment&&['master','giant'].includes(eventKind)){
      return !def.boss&&!def.rewardOnly&&!def.trainingOnly&&!def.specialOnly&&
        (def.scout||eventKind==='master'&&DungeonEventCombat.specialScout(species))&&
        DungeonEventCombat.validBattle(battle.dungeonEvent,battle,undefined,story);
    }
    if(fragment)return battle.kind==='wild' && (!battle.dungeonEvent || battle.dungeonEvent.kind==='nest') &&
      window.FragmentDungeon.isWildSpecies(fragment,species);
    if(!inHabitat(battle,species))return false;
    const kind = scoutKind(battle);
    if (!battle.dungeonEvent) return ['wild','master','nest'].includes(kind) && def.scout;
    if (battle.kind!=='wild' || !['nest','master','giant'].includes(kind) || def.boss ||
        def.rewardOnly || def.trainingOnly || def.specialOnly) return false;
    return def.scout || (kind!=='giant' && Boolean(window.DungeonEventCombat?.specialScout(species)));
  }

  function eligibilityError(story, battle, enemy) {
    if (!enemy || !battle.enemies.includes(enemy)) return '対象の魔物を選び直してください。';
    if (!allowedSpecies(battle,enemy.species,story)) return 'この魔物は勧誘できません。';
    if (!Companions.canAllocate(story))return '新しい仲間の番号を確保できません。';
    if (story.roster.length >= (story.cap ?? defaultRosterCap)) return '仲間の預かり枠がいっぱいです。';
    return '';
  }

  function targetError(story, battle, enemy) {
    const reason = eligibilityError(story, battle, enemy);
    if (reason) return reason;
    if (enemy.hp <= 0 || enemy.fled) return 'すでに戦場を離れた魔物には肉を渡せません。';
    if (battle.fullBelly?.[enemy.key] === true) return fullReason;
    if (battle.feedRates?.[enemy.key] >= maxRate(battle,story)) return '勧誘率は上限の'+formatRate(maxRate(battle,story))+'です。';
    return '';
  }

  function scoutRate(story, battle, enemy, feed) {
    if(feed>0&&window.WhistleStory?.lesson(story,battle))return 1;
    const def = SPECIES[enemy.species];
    if(def.rank===star)return scoutKind(battle)==='elite' && allowedSpecies(battle,def.id,story)
      ? Math.min(maxRate(battle),feed/ITEMS.royalMeat.value*Retune.config.royalRate*Retune.config.meatSize[def.size]):0;
    const duplicates = story.roster.reduce((sum, mon) => sum + Number(mon.species === def.id), 0);
    const master = scoutKind(battle) === 'master';
    const nest = scoutKind(battle) === 'nest';
    const restricted = nest && battle.dungeonEvent && !def.scout;
    const originalNest = nest && !battle.dungeonEvent;
    const base = master ? .001 : restricted ? baseRates[def.rank]/3 :
      (originalNest ? nestBases[RANKS[def.rank]] : undefined) ?? baseRates[def.rank];
    const multiplier = rankMultiplier[def.rank] * sizeMultiplier[def.size] *
      (master ? (battle.dungeonEvent ? 1/3 : .2) : 1);
    const bonus = feed * multiplier + (originalNest && def.rank < RANKS.indexOf('S') ? .02 : 0);
    return Math.min(maxRate(battle), base / 2 ** duplicates + bonus);
  }

  // Check the raw probability first. Round only the label, in hundredths of a percent.
  function formatRate(rate) {
    if (rate > 0 && rate < .0001) return '0.01%未満';
    const hundredths = Number((rate * 10000).toPrecision(15));
    return Math.round(hundredths) / 100 + '%';
  }

  function prepare(story, battle, enemy, id) {
    if (ITEMS[id]?.kind !== 'meat' || targetError(story, battle, enemy)) return null;
    const previousFeed = battle.feed?.[enemy.key] ?? 0;
    const feed = previousFeed + ITEMS[id].value * SkillBooks.shop.odds(battle.hunt).meat;
    const previousRate = battle.feedRates?.[enemy.key] ?? scoutRate(story, battle, enemy, previousFeed);
    const rate = scoutRate(story, battle, enemy, feed);
    return {feed, previousRate, rate, previousLabel: formatRate(previousRate), rateLabel: formatRate(rate)};
  }

  function commitFeed(battle, key, prepared, random = () => window.BattleCore.randomDraw(battle)) {
    if (battle.wildNebula) return false;
    const enemy = battle.enemies.find(unit => unit.key === key);
    const baseChance = fullnessRate[SPECIES[enemy?.species]?.size];
    const prior = battle.feed?.[key] ?? 0;
    if (!baseChance || !prepared || battle.outcome || battle.fullBelly?.[key] === true ||
        !(prepared.feed > prior)) return false;
    const {chance} = SkillBooks.shop.throwFactors(battle.hunt,prior,baseChance,0);
    (battle.feed ??= {})[key] = prepared.feed;
    // The displayed chance must survive a reload or a permanent loss of a
    // same-species ally later in the turn. Unfed enemies retain natural rolls.
    (battle.feedRates ??= {})[key] = prepared.rate;
    battle.preferred = key;
    // Roll once after crediting this throw, including one that reaches the cap.
    if (random() >= chance) return false;
    (battle.fullBelly ??= {})[key] = true;
    return true;
  }

  // These receipts describe individuals already in the roster. Reading or
  // acknowledging them never grants a monster or advances the battle RNG.
  function pendingJoins(story, battle) {
    if (battle.wildNebula || battle.outcome !== 'win' || !Array.isArray(battle.pendingRecruitUids)) return [];
    const results = [];
    for (const uid of new Set(battle.pendingRecruitUids)) {
      const mon = story.roster.find(member => member.uid === uid && member.origin === 'scout');
      if (!mon) continue;
      const def = SPECIES[mon.species];
      results.push({uid, species: mon.species, name: mon.nickname || def.name, rank: RANKS[def.rank],
        size: SIZES[def.size], level: mon.lv, destination: story.party.includes(uid) ? 'パーティー' : '控え'});
    }
    return results;
  }

  function acknowledgeJoin(battle, uid) {
    if (battle.outcome !== 'win' || !Number.isSafeInteger(uid) || battle.pendingRecruitUids?.[0] !== uid) return false;
    battle.pendingRecruitUids = battle.pendingRecruitUids.filter(pending => pending !== uid);
    return true;
  }

  function normalizeBattle(battle, story) {
    const food = {}, rates = {}, full = {};
    for (const enemy of battle.enemies) {
      const key = enemy.key, feed = battle.feed?.[key], rate = battle.feedRates?.[key];
      if ((!battle.dungeonEvent || allowedSpecies(battle,enemy.species,story)) &&
          Number.isFinite(feed) && feed > 0 && Number.isFinite(rate) && rate > 0 && rate <= maxRate(battle,story)) {
        food[key] = feed;
        rates[key] = SPECIES[enemy.species]?.rank===star?scoutRate(story,battle,enemy,feed):rate;
        if (!battle.outcome && battle.fullBelly?.[key] === true &&
            allowedSpecies(battle,enemy.species,story)) full[key] = true;
      }
    }
    if (Object.keys(food).length) {
      battle.feed = food;
      battle.feedRates = rates;
    } else {
      delete battle.feed;
      delete battle.feedRates;
    }
    if (Object.keys(full).length) battle.fullBelly = full;
    else delete battle.fullBelly;
    if (!Object.hasOwn(food, battle.preferred)) delete battle.preferred;
    if (battle.outcome === 'win') battle.scoutSettled = true;
    else delete battle.scoutSettled;
    if (battle.outcome !== 'win') {
      delete battle.pendingRecruitUids;
    } else if (story) {
      if (Object.hasOwn(battle, 'pendingRecruitUids')) {
        battle.pendingRecruitUids = pendingJoins(story, battle).map(member => member.uid);
      } else if (battle.caught) {
        // MeatScout R1 stored only the species. Its most recently allocated
        // UID belongs to this victory's recruit, even with earlier duplicates.
        const recent = story.roster.find(mon => mon.uid === story.nextUid - 1 &&
          mon.species === battle.caught && mon.origin === 'scout');
        if (recent) battle.pendingRecruitUids = [recent.uid];
      }
    }
  }

  function settle(story, battle, random) {
    if (battle.outcome !== 'win' || battle.scoutSettled) return;
    battle.scoutSettled = true;
    if (battle.wildNebula) return;
    // In special encounters only fed SS may join. Keep ordinary wild rolls unchanged.
    const special = Retune.special(battle.dungeonEvent?.kind);
    const candidates = battle.enemies.filter(enemy =>
      (!special || SPECIES[enemy.species]?.rank!==RANKS.indexOf('SS') || battle.feed?.[enemy.key]>0) &&
      !eligibilityError(story, battle, enemy));
    if (!candidates.length) return;
    const rateOf = enemy => battle.feedRates?.[enemy.key] ?? scoutRate(story, battle, enemy, 0);
    const target = candidates.find(enemy => enemy.key === battle.preferred) ||
      candidates.reduce((best, enemy) => rateOf(enemy) > rateOf(best) ? enemy : best);
    // Exactly one roll, after the ordinary drop, including unfed victories.
    const success = random() < rateOf(target);
    let text;
    if (success) {
      const baseCap = window.Companions.levelCap({plus: 0});
      const level = Math.min(target.lv, 99);
      const mon = window.Companions.newRecruit(story.nextUid,target.species,level,target.nestPlus||0);
      if (level > baseCap) mon.caughtLevel = level;
      mon.origin = 'scout';
      story.roster.push(mon);
      window.WhistleStory?.recordScout(story,mon);
      window.Companions.observe(story, mon.species, true);
      story.nextUid++;
      battle.caught = mon.species;
      (battle.pendingRecruitUids ??= []).push(mon.uid);
      text = target.name + (mon.plus?'＋'+mon.plus:'') + 'が仲間になった！ Lv.' + mon.lv + '・控えに加入。';
      battle.reward.push(text);
    } else {
      // Even the victory log must not disclose a percentage for an unfed enemy.
      text = target.name + 'は仲間にならなかった。';
    }
    battle.log.push({text, tone: success ? 'good' : 'note', turn: battle.turn});
    if (battle.log.length > 64) battle.log.shift();
  }

  window.Recruitment = Object.freeze({targetError, fullReason, prepare, commitFeed, settle, normalizeBattle, formatRate,
    pendingJoins, acknowledgeJoin, maxRate, validHunt});
})();
