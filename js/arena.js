// Seimyaku_Remaster_777: ARENA, arenaWave, pack, and the rank rewards in victorious.
// The battle record owns the run and the campaign stores its rank and attempts.
(() => {
  'use strict';
  const { ITEMS, RANKS } = window.BattleData;

  function wave(story, rank, attempt, stage, seed, previousTeam) {
    const stream = { rng: seed >>> 0 };
    const enemies = window.OriginalRoutesData.arenaEnemies(rank, stage, attempt, () => BattleCore.randomDraw(stream));
    const name = '格闘場 ' + RANKS[rank] + ' · ' + stage + '/3';
    const battle = BattleCore.create(story, {kind:'arena', name, enemies}, stream.rng, previousTeam);
    if (battle) battle.arena = {rank, wave:stage, attempt};
    return battle;
  }

  function canStart(story, rank) {
    if (!Number.isInteger(rank) || rank < 0) return false;
    const contest = window.OriginalRoutesData.arena[rank];
    const attempt = story?.arenaAttempts?.[rank];
    return Boolean(contest && rank <= story?.arenaWins && story.gold >= contest.fee &&
      Number.isSafeInteger(attempt) && attempt >= 0 && attempt < Number.MAX_SAFE_INTEGER &&
      Companions.activeParty(story).length);
  }

  function start(story, seed, rank = 0) {
    if (!canStart(story, rank)) return null;
    const attempt = story.arenaAttempts[rank] + 1;
    const battle = wave(story, rank, attempt, 1, seed);
    if (battle) {
      story.gold -= window.OriginalRoutesData.arena[rank].fee;
      story.arenaAttempts[rank] = attempt;
    }
    return battle;
  }

  function valid(progress, story) {
    const rank = progress?.rank;
    return Number.isInteger(rank) && rank >= 0 && rank < window.OriginalRoutesData.arena.length &&
      Number.isSafeInteger(progress.wave) && progress.wave >= 1 && progress.wave <= 3 &&
      Number.isSafeInteger(progress.attempt) && progress.attempt > 0 &&
      (!story || (rank <= story.arenaWins && story.arenaAttempts?.[rank] === progress.attempt));
  }

  function next(story, battle) {
    if (battle?.kind !== 'arena' || battle.outcome !== 'win' || !valid(battle.arena, story) || battle.arena.wave === 3) return null;
    const { rank, attempt, wave: stage } = battle.arena;
    return wave(story, rank, attempt, stage + 1, SessionRandom.take(battle), battle.allies);
  }

  function returnAfterDefeat(story, battle, game) {
    if (battle.kind!=='arena' || battle.outcome!=='lose' || story.difficultyId!=='iron') return false;
    if (!game.restore(Mine.safeTown(game.snapshot()))) return false;
    // As on a dungeon wipe, only the surviving members can recover in town.
    for (const mon of story.roster) {
      const stats = Companions.battleStats(mon);
      mon.hp = stats.hp;
      mon.mp = stats.mp;
    }
    return true;
  }

  function payRepeatItem(story, battle, id, count) {
    const owned = story.bag[id] || 0;
    const received = Math.max(0, Math.min(count, 9999 - owned));
    if (!received) return;
    story.bag[id] = owned + received;
    battle.reward.push(ITEMS[id].name + ' ×' + received);
  }

  function win(story, battle, random) {
    if (battle.arena.wave < 3) return;
    const { rank } = battle.arena;
    const { arenaRewards, seedIds } = window.OriginalRoutesData;
    const { firstItems, rematchItems, seedChance } = arenaRewards[rank];
    const first = story.arenaWins <= rank;
    if (first) {
      story.arenaWins = rank + 1;
      battle.reward.push('初優勝');
      for (const [permit, count] of Object.entries(firstItems)) {
        story.bag[permit] = count;
        battle.reward.push(ITEMS[permit].name + ' ×' + count);
      }
      if (rank === 0) battle.reward.push('配合の工房が解禁');
    } else {
      for (const [id, count] of Object.entries(rematchItems)) payRepeatItem(story, battle, id, count);
      const difficulty = ['normal', 'hard', 'iron'].indexOf(story.difficultyId);
      if (random() < seedChance[difficulty]) {
        const seed = seedIds[Math.floor(random() * seedIds.length)];
        if (rank === 0) {
          story.bag[seed] = Math.min(9999, (story.bag[seed] || 0) + 1);
          battle.reward.push(ITEMS[seed].name + ' ×1');
        } else payRepeatItem(story, battle, seed, 1);
      }
      battle.reward.push('再優勝');
    }
  }

  window.Arena = Object.freeze({get title(){return window.OriginalRoutesData.arena[0].title;},
    get contests(){return window.OriginalRoutesData.arena;}, canStart, start, next, returnAfterDefeat, valid, win});
})();
