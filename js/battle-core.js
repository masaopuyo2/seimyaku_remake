// Turn resolution follows the first game's initiative, AI and damage formulas.
// Only committed game state carries the random stream; animation cues are returned separately.
(() => {
  'use strict';
  const { SPECIES, ACTIONS, AILMENTS, ELEMENTS, ITEMS, WEAPONS } = window.BattleData;
  const { battleStats, enemyMonster, traitsOf, perksOf, gainXP, lose, activeParty, speciesSlots, fitFormation } = window.Companions;
  const HELPFUL = new Set(['heal', 'shield', 'might', 'guard', 'revive']);
  const HARMFUL_EFFECTS = Object.keys(AILMENTS);
  const HELPFUL_EFFECTS = ['shield', 'might', 'guard', 'veil', 'haste'];
  // Boss-only variants. The base moves and all other users remain intact.
  const astriaMoves = {
    signature782:{...ACTIONS.signature782, keepGuard:true},
    dawn:{...ACTIONS.dawn, mp:4, breakGuard:true}
  };
  const purgeExceptGuard=HELPFUL_EFFECTS.filter(key=>key!=='guard');
  function turnWarning(battle,turn=battle.turn) {
    const lead=window.CampaignDungeons?.phaseForBattle(battle)?.enemies[0];
    if(lead?.burst && !battle.outcome && turn%lead.burst.cycle===0)return lead.burst.warning;
    const script=lead?.scripted;
    return script?.warning && !battle.outcome && turn%script.cycle===0 &&
      battle.enemies[0]?.mp>=ACTIONS[script.move].mp ? script.warning : '';
  }
  const BATTLE_ITEMS = new Set(['heal', 'mp', 'mix', 'cure', 'revive', 'meat', 'blast', 'buff']);
  const buffLabels = {might:'与ダメージ上昇', shield:'被ダメージ軽減', haste:'素早さ上昇'};
  const allItemTargets = item => Boolean(item.all || item.kind==='blast');
  // A prepared throw belongs to one live turn. Only its committed result is saved.
  const preparedThrows = new WeakMap();
  const canTargetAlly = action => HELPFUL.has(action.kind);
  const fraction = unit => unit.hp / unit.stats.hp;
  const alive = units => units.filter(unit => unit.hp > 0);
  const has = (unit, trait) => unit.traits.includes(trait);
  // Trait changes are keyed to the saved ally snapshot, including orb slots.
  const current=u=>u.starRules===24 && u.uid>0;
  const active=(u,id)=>current(u)&&has(u,id);
  const buffNames={might:'攻撃上昇',shield:'結界',haste:'加速',veil:'異常予防',guard:'防御'};
  const openingBuffs=['might','shield','veil'];
  const castleOwner=team=>team.find(u=>u.hp&&active(u,'r6_star1095'));
  const dispels=a=>a.purge||a.shieldOff||a.cleanMight||a.steal||a.selfMight;
  const warded=team=>team.some(u=>u.hp && u.effects.shield && active(u,'r6_star1104'));
  const isColossal = unit => speciesSlots(unit.species) === 4;
  // R46-6 introduced xRanked. Only upgraded allies need the R46-8 marker.
  const xLevel = Companions.xBattleTier;
  const orbUpgrade = (unit,orb) => !!orb && isColossal(unit) && Companions.xTier(unit.species)<3;
  const xSpread = (unit,action) => xLevel(unit)>0 && Companions.xDirect(action);
  // Keep the original move's single-target power and trait conditions. Only the
  // primary target can lose its buffs or have its shield ignored by a purge.
  function strikeAction(action,secondary) {
    return secondary && (action.purge || action.breakGuard)
      ? {...action,purge:false,breakGuard:false} : action;
  }
  function directTargets(allocation,primary,action,spread) {
    return action.all ? allocation : spread
      ? [primary,...allocation.filter(other=>other!==primary)] : [primary];
  }
  const techniques = unit => ['hit', ...unit.perks.filter(id => Object.hasOwn(ACTIONS,id)), 'guard'];
  const effectiveSpeed = unit => unit.stats.spd * (has(unit, 'lead') ? 1.15 : 1) *
    (unit.effects.paralysis ? .5 : 1) * (unit.effects.haste ? 1.5 : 1);
  const statNames = ['hp','mp','atk','def','spd','wis'];
  const fragmentForBattle = (story,id) => window.FragmentDungeon?.forBattleId(story,id);
  const validDungeonId = (id,story) => Number.isInteger(id) &&
    (id===0 || window.OriginalRoutesData?.dungeons?.[id]?.id===id || Boolean(fragmentForBattle(story,id)) ||
      Boolean(window.ObservationRoutes?.forBattleId(id)?.unlocked(story)) ||
      Boolean(window.CampaignDungeons?.forBattleId(id)?.unlocked(story)));


  const duelPhase='star-cave-100';
  const duelBoss=851, priestess=1101, priestessVitals=33333;
  const duelThreshold=25000;
  const transitionLine='あなたたちの実力を見誤っておりました。ここからは本気で行きましょう。';
  const isDuel=battle=>battle.campaignPhase===duelPhase && battle.kind==='boss';
  const foxFor=battle=>battle.enemies.find(unit=>unit.species===duelBoss);
  const priestessFor=battle=>battle.enemies.find(unit=>unit.species===priestess);
  const dueForAccord=battle=>{
    if(!isDuel(battle) || battle.amaterasuPhase2)return false;
    const fox=foxFor(battle);
    return fox.hp>0 && fox.hp<duelThreshold;
  };

  function triggerAccord(battle,events) {
    if(!dueForAccord(battle))return false;
    const fox=foxFor(battle), attendant=priestessFor(battle);
    const previous=attendant.hp;
    attendant.hp=priestessVitals;
    if(!previous)attendant.effects={};
    fox.mp=fox.stats.mp;
    fox.actionRange=[3,3];
    battle.amaterasuPhase2=true;
    battle.amaterasuSpeechPending=true;
    const speaker=SPECIES[priestess].name;
    logEvent(battle,speaker+'「'+transitionLine+'」','good');
    events.push({type:'amaterasu-phase',speaker,text:transitionLine,revived:previous===0,
      priestess:{key:attendant.key,hp:attendant.hp,mp:attendant.mp,effects:{...attendant.effects}},
      fox:{key:fox.key,hp:fox.hp,mp:fox.mp}});
    return true;
  }

  function acknowledgePhase(battle) {
    if(!battle || !isDuel(battle) || !battle.amaterasuPhase2 || !battle.amaterasuSpeechPending)return false;
    delete battle.amaterasuSpeechPending;
    return true;
  }

  function supportForFox(unit,fox,turn) {
    const needsWard=HARMFUL_EFFECTS.some(key=>fox.effects[key]);
    const healingCycle=turn%3===0 && fox.stats.hp-fox.hp>=3333;
    const choices=[needsWard && 'nx_ward_thread',healingCycle && 'healPlus',
      !fox.effects.shield && 'shield',!fox.effects.might && 'might'];
    const action=choices.find(id=>id && unit.mp>=ACTIONS[id].mp);
    return action ? {action,target:fox.key} : null;
  }

  function randomDraw(battle) {
    battle.rng = (SessionRandom.take(battle) + 0x6D2B79F5) >>> 0;
    let x = battle.rng;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  }

  function logEvent(battle, text, tone = '', group) {
    battle.log.push({text, tone, turn:battle.turn,...group});
    if (battle.log.length > 64) battle.log.shift();
  }

  function unitFrom(mon, key, scale = 1) {
    // Enemies receive the bonus after encounter-specific scaling in create().
    const stats = battleStats(mon, scale, mon.uid>0);
    const recovery = WEAPONS?.[mon.weapon]?.recovery;
    return {
      ...(mon.uid>0?{starRules:24}:{}),
      ...(isColossal(mon)?{xRanked:true}:{}),
      ...(mon.uid>0 && orbUpgrade(mon,mon.awakened)?{xAwakened:true}:{}),
      key, uid:mon.uid, species:mon.species, lv:mon.lv, name:mon.nickname || SPECIES[mon.species].name,
      ...(mon.awakened?{orbTrait:mon.awakened.trait}:{}), traits:[...traitsOf(mon)], perks:[...perksOf(mon)], tactic:mon.tactic, stats,
      hp:mon.uid > 0 ? Math.min(stats.hp,mon.hp ?? stats.hp) : stats.hp,
      mp:mon.uid > 0 ? Math.min(stats.mp,mon.mp ?? stats.mp) : stats.mp,
      effects:{}, ...(WEAPONS[mon.weapon]?.grand?{grandWeapon:mon.weapon}:{}), ...(recovery ? {recovery} : {}),
      ...(WEAPONS?.[mon.weapon]?.opening ? {openingWeapon:mon.weapon} : {})
    };
  }

  // The same species also visits the two training halls. Only a tagged
  // replacement of an ordinary encounter has the wild shell and fixed HP.
  function nebulaFight(b) {
    return b.wildNebula===true && b.rewardRule===1 && b.kind==='wild' &&
      b.enemies.length===1 && Object.hasOwn(BattleRewards.nebula,b.enemies[0].species) &&
      b.dungeonEvent===undefined && b.campaignPhase===undefined && b.shadowChart===undefined &&
      b.r47Guide===undefined && b.eldoraTrap===undefined && b.training===undefined &&
      b.eldora?.trap===undefined && b.eldora?.curse===undefined;
  }

  function nebulaUnit(species,lv,scale,power) {
    const unit=unitFrom(enemyMonster(species,lv),'e0',scale);
    for(const k of ['atk','def','spd','wis','mp'])
      unit.stats[k]=Math.max(1,Math.floor(unit.stats[k]*power));
    unit.stats.def*=BattleRewards.defense;
    unit.stats.hp=unit.hp=BattleRewards.nebula[species].hp;
    unit.mp=unit.stats.mp;
    unit.wildNebula=true;
    unit.nebulaScale=scale;
    unit.fleeRate=BattleRewards.flee;
    return unit;
  }

  // The first R47-11 build has no encounter revision. Keep its exact
  // maximum and remaining HP until that fight ends, including on reload.
  const oldNebulaHP=Object.freeze({841:74,842:105,852:500});
  function validNebulaSave(b) {
    const marked=u=>u.wildNebula!==undefined || u.nebulaScale!==undefined;
    if(b.allies.some(marked))return false;
    if(b.wildNebula===undefined)return b.nebulaRevision===undefined && !b.enemies.some(marked);
    if(b.nebulaRevision!==undefined && b.nebulaRevision!==2)return false;
    if(!nebulaFight(b) || b.observationHidden!==true || b.hunt!==undefined ||
       b.pendingRecruitUids!==undefined || b.caught!==undefined || b.feed!==undefined ||
       b.feedRates!==undefined || b.fullBelly!==undefined || b.preferred!==undefined ||
       ITEMS[b.pendingItem?.id]?.kind==='meat')return false;
    const u=b.enemies[0];
    if(u.wildNebula!==true || u.key!=='e0' || u.lv>99 ||
       !validNebulaScale(u.nebulaScale) || u.golden!==undefined ||
       u.actionRange!==undefined || u.statusRateScale!==undefined ||
       (b.outcome==='enemy-fled' ? u.fled!==true || u.hp!==0 || b.reward.length!==0 : u.fled!==undefined))return false;
    if(b.eldora!==undefined && !(Number.isSafeInteger(b.eldora?.opened)&&b.eldora.opened>=0))return false;
    const power=b.eldora?Eldora.tier(b.eldora.opened)[1]:1;
    // Compare an independent, fresh stat line. Never multiply the saved
    // unit a second time or refill its current HP, MP or active effects.
    const model=nebulaUnit(u.species,u.lv,u.nebulaScale,power);
    if(b.nebulaRevision===undefined)model.stats.hp=oldNebulaHP[u.species];
    return u.fleeRate===model.fleeRate && u.tactic===model.tactic &&
      statNames.every(k=>u.stats[k]===model.stats[k]) &&
      ['traits','perks'].every(k=>u[k].length===model[k].length && u[k].every((v,i)=>v===model[k][i]));
  }

  const validNebulaScale=n=>Number.isFinite(n) && n>0 && n<=2;

  function create(story, encounter, seed = encounter?.seed ?? 1, previousArenaTeam) {
    if (!story || !encounter || !Array.isArray(encounter.enemies) || !encounter.enemies.length) return null;
    const dungeonEvent = encounter.dungeonEvent === undefined ? null : window.DungeonEventCombat?.readMeta(encounter.dungeonEvent);
    if (encounter.dungeonEvent !== undefined && (!dungeonEvent || !(story.arenaWins>=1) ||
        !window.DungeonEventCombat.validBattle(dungeonEvent,encounter,undefined,story))) return null;
    const kind = ['boss','arena','training'].includes(encounter.kind) ? encounter.kind : 'wild';
    const phase = window.CampaignDungeons?.phaseForBattle({...encounter,kind});
    if (!encounter.enemies.every(entry => entry && speciesSlots(entry.species) !== null && !SPECIES[entry.species]?.finalBook &&
        Number.isSafeInteger(entry.lv) && entry.lv >= 1 && entry.lv <= 99) ||
        (fitFormation(encounter.enemies).length !== encounter.enemies.length && !window.CampaignDungeons?.extraSlot(phase))) return null;
    if(encounter.rewardRule!==undefined && encounter.rewardRule!==1)return null;
    const nebula=encounter.wildNebula===true;
    if(encounter.wildNebula!==undefined) {
      const entry=encounter.enemies[0];
      if(!nebulaFight(encounter) || !validNebulaScale(entry.scale ?? 1) ||
         Object.keys(entry.statMultipliers || {}).some(k=>k!=='hp') ||
         (encounter.nebulaPower!==undefined && encounter.nebulaPower!==1 &&
          !window.Eldora?.config.tiers.some(t=>t[1]===encounter.nebulaPower)))return null;
    }
    const training=kind==='training' ? encounter.training : null;
    if(kind==='training' && !window.TrainingGround?.valid(training,story,encounter.enemies))return null;
    const { dungeonId, campaignPhase } = encounter;
    if ((campaignPhase !== undefined || (kind==='boss' && window.CampaignDungeons?.forBattleId(dungeonId))) &&
        (!phase || kind!=='boss' || phase.enemies.length!==encounter.enemies.length ||
         phase.enemies.some((entry,i)=>entry.species!==encounter.enemies[i].species)))return null;
    if (dungeonId !== undefined && (kind === 'arena' || training || !validDungeonId(dungeonId,story))) return null;
    const deployed = activeParty(story);
    const allies = kind === 'arena' && previousArenaTeam
      ? previousArenaTeam.map(({fruit,bladeSpent,...unit}) => {
          const mon=story.roster.find(m=>m.uid===unit.uid);
          if(mon)unit.traits=Companions.battleTraits(mon,{...unit,starRules:24});
          unit.starRules=24;
          if(isColossal(unit)) {
            const previous=xLevel(unit);
            unit.xRanked=true;
            if(orbUpgrade(unit,unit.orbTrait))unit.xAwakened=true;
            // Cross the stat threshold once. S already had it in R46-6/7.
            if(previous<2 && xLevel(unit)>=2){
              const oldHP=unit.stats.hp;
              unit.stats=Companions.xStats(unit.species,unit.stats,false,unit.xAwakened);
              if(unit.hp>0)unit.hp+=unit.stats.hp-oldHP;
            }
          }
          return {...unit,effects:{}};
        })
      : deployed.map(mon => {
        const unit = unitFrom(mon,'a'+mon.uid);
        if (kind === 'arena' || training?.wave===1) { unit.hp = unit.stats.hp; unit.mp = unit.stats.mp; }
        return unit;
      });
    if (!alive(allies).length || allies.some(unit=>!Companions.safeStats(unit.stats))) return null;
    const enemies = encounter.enemies.map((entry,i) => {
      if(nebula)return nebulaUnit(entry.species,entry.lv,entry.scale??1,encounter.nebulaPower??1);
      const unit = unitFrom(enemyMonster(entry.species,entry.lv),'e'+i,entry.scale ?? 1);
      if (kind === 'boss' || training) unit.stats.hp = entry.hp ?? unit.stats.hp;
      for (const [stat, factor] of Object.entries(entry.statMultipliers || {})) {
        if (statNames.includes(stat)) unit.stats[stat] = Math.max(1,(training?Math.round:Math.floor)(unit.stats[stat]*factor));
      }
      if (kind==='boss' && phase?.routeId==='star-cave'){
        const spec=phase.enemies[i];
        unit.stats.mp=spec.mp ?? unit.stats.mp*(spec.mpMultiplier ?? 1);
      }else if (kind === 'boss') unit.stats.mp = phase?.enemies[i].finalMP ?? unit.stats.mp*2;
      const fixedHP=phase?.routeId==='star-cave' && entry.hp!=null;
      unit.stats=Companions.xStats(unit.species,unit.stats,fixedHP);
      unit.hp = unit.stats.hp; unit.mp = unit.stats.mp;
      if (entry.actions) unit.actionRange = [...entry.actions];
      if (phase) applyCampaignLoadout(unit,phase.enemies[i]);
      // Teach only the rolled cave leader's native move at battle start.
      // Keep the tree's original healing rotation and saved battles' move lists.
      if (i===0 && phase?.routeId==='star-cave' && encounter.caveRoll && unit.species!==1098) {
        const move=BattleData.Signatures.natives[unit.species];
        if (move && Object.hasOwn(ACTIONS,move) && !unit.perks.includes(move)) unit.perks.push(move);
      }
      if (entry.statusRateScale != null) unit.statusRateScale = entry.statusRateScale;
      if (story.r47 && phase?.phaseId==='end-5' && unit.species===801)unit.name='白翼の影';
      if (entry.fleeRate) unit.fleeRate = entry.fleeRate;
      return unit;
    });
    const battle = {version:1, starRules:24, kind, ...(dungeonId === undefined ? {} : {dungeonId}),
      ...(encounter.rewardRule===1 ? {rewardRule:1} : {}),
      ...(nebula ? {wildNebula:true,nebulaRevision:2,observationHidden:true} : {}),
      ...(encounter.r47Guide===1&&window.WhistleStory?.lesson(story,encounter)?{r47Guide:1}:{}),
      ...(training ? {training:{...training},observationHidden:true} : {}),
      ...(dungeonEvent ? {dungeonEvent,observationHidden:true} : {}),
      ...(encounter.varyAttackChoices===true && kind==='wild' && !dungeonEvent && fragmentForBattle(story,dungeonId)
        ? {varyAttackChoices:true} : {}),
      ...(phase ? {campaignPhase} : {}),
      // Keep the original move pool when continuing an older fight.
      ...(phase?.phaseId==='end-astnok' ? {astnokBurst:1} : {}),
      ...(phase && encounter.caveRoll ? {caveRoll:encounter.caveRoll} : {}),
      ...(campaignPhase===duelPhase ? {amaterasuPhase2:false} : {}),
      name:encounter.name || (kind === 'boss'?'坑道の主':'野生の魔物'),
      floorNumber:encounter.floorNumber ?? 1, firstClear:encounter.firstClear !== false, rng:seed>>>0,
      turn:1, itemTurn:0, allies, enemies, log:[], reward:[], outcome:null};
    if (kind==='wild' && !nebula) {
      const hunt=SkillBooks.shop.snapshot(deployed);
      if (hunt.lowerSP || hunt.upperSP) battle.hunt=hunt;
    }
    if(['nest','den'].includes(dungeonEvent?.kind)){
      const c=fragmentForBattle(story,dungeonId);
      if(c)enemies.forEach((unit,i)=>{
        if(!Fragments.wildEligible(SPECIES[unit.species])&&!(dungeonEvent.kind==='den'&&Retune.support.includes(unit.species)))return;
        const plus=Fragments.nestPlus(Retune.value(story,c),dungeonEvent.kind,FragmentPoints.random(FragmentPoints.hash(['nest+',dungeonEvent.seed,i])));
        if(plus)unit.nestPlus=plus;
      });
    }
    if (kind === 'arena' && encounter.streak) {
      battle.streak={...encounter.streak};
      battle.observationHidden=true;
    } else if (window.Observation) {
      if (kind==='wild' && (encounter.kind!=='wild' || encounter.observationHidden===true))battle.observationHidden=true;
      window.Observation.encounter(story,battle);
    } else for (const unit of enemies) window.Companions.observe(story, unit.species);
    logEvent(battle,enemies.map(unit => unit.name).join('、')+'が現れた。','note');
    // Initial buffs belong to this match, not to an action or a reload.
    // Restored battles retain the exact effects and traits they recorded.
    // One-turn trait grants are a single opening group. Equipment remains
    // outside combat. Preserve the used turn-one transfer across a reload.
    const ruler=castleOwner(allies);
    let first=null;
    for (const unit of [...allies,...enemies]) {
      if (unit.hp <= 0) continue;
      for (const key of openingBuffs) {
        const id = 'r6_' + key;
        if (!has(unit,id)) continue;
        if(ruler && unit.uid===0){
          if(!first||openingBuffs.indexOf(key)<openingBuffs.indexOf(first))first=key;
          logEvent(battle,'幽宮の支配者が'+unit.name+'の'+buffNames[key]+'を無効化。','note');
          continue;
        }
        unit.effects[key] = 1;
        logEvent(battle,unit.name+'の'+window.BattleData.TRAITS[id].name+'！','note');
      }
      if(active(unit,'r6_star1094')){
        unit.effects.shield=Math.max(2,unit.effects.shield||0);
        logEvent(battle,unit.name+'の不落の聖甲！','good');
      }
      const blade=WEAPONS[unit.openingWeapon];
      if(blade?.opening){
        for(const key of blade.opening)unit.effects[key]=Math.max(2,unit.effects[key] ?? 0);
        logEvent(battle,unit.name+'の'+blade.name+'が輝いた！','good');
      }
    }
    if(first){
      ruler.effects[first]=Math.max(ruler.effects[first]||0,1);
      battle.openingTaken=true;
      logEvent(battle,ruler.name+'が'+buffNames[first]+'を奪った。','good');
    }
    return battle;
  }

  function applyCampaignLoadout(unit,enemy) {
    if(enemy.moves)unit.perks=[
      ...unit.perks.filter(id=>!Object.hasOwn(ACTIONS,id) && id!=='statusImmune'),
      ...enemy.moves.filter(id=>Object.hasOwn(ACTIONS,id))
    ];
    if(enemy.tactic)unit.tactic=enemy.tactic;
  }

  function eligibleTargets(action, unit, friends, foes, difficulty) {
    if (action.kind === 'guard') return unit.hp > 0 ? [unit] : [];
    if (action.kind === 'revive') {
      return difficulty === 'iron' ? [] : friends.filter(friend => friend.hp === 0 && !friend.fled);
    }
    return alive(canTargetAlly(action) ? friends : foes);
  }

  function targets(battle, unit, id, story) {
    if (!battle || battle.outcome || !unit || !Object.hasOwn(ACTIONS,id)) return [];
    const allied = battle.allies.some(friend => friend.key === unit.key);
    const friends = allied ? battle.allies : battle.enemies;
    return eligibleTargets(ACTIONS[id], unit, friends, allied ? battle.enemies : battle.allies, story?.difficultyId)
      .map(target => target.key);
  }

  function actions(unit, battle, story) {
    return techniques(unit).map(id => {
      const action = BattleData.moveFor(unit,id);
      return {...action, id, all:Boolean(action.all), targetSide:canTargetAlly(action)?'ally':'enemy',
        usable:unit.hp > 0 && unit.mp >= action.mp && (!battle || targets(battle,unit,id,story).length > 0)};
    });
  }

  function itemTargetError(item, unit, difficulty) {
    if (!unit) return '対象の仲間を選び直してください。';
    if (item.kind === 'revive') {
      if (difficulty === 'iron') return '人生縛りでは仲間を復活させられません。';
      return unit.hp === 0 ? '' : '復活の対象は戦闘不能の仲間です。';
    }
    if (unit.hp === 0) return '戦闘不能の仲間には使えません。';
    if (item.kind === 'cure') {
      return item.effects.some(effect => unit.effects[effect]) ? '' : '治療できる状態異常がありません。';
    }
    if (item.kind === 'heal' && unit.hp === unit.stats.hp) return 'HPはすでに満タンです。';
    if (item.kind === 'mp' && unit.mp === unit.stats.mp) return 'MPはすでに満タンです。';
    if (item.kind === 'mix' && unit.hp === unit.stats.hp && unit.mp === unit.stats.mp) return 'HPもMPも満タンです。';
    return '';
  }

  function itemUseError(story, battle, id) {
    if (!story || !battle || battle.outcome) return '戦闘は終了しています。';
    if (battle.kind === 'arena' && !battle.royal) return '格闘場では道具と肉を使えません。';
    if (battle.royal && ITEMS[id]?.kind==='meat') return '王の試練では勧誘できません。';
    if (battle.itemTurn === battle.turn) return 'このターンの道具は使用済みです。';
    if (typeof id !== 'string' || !BATTLE_ITEMS.has(ITEMS[id]?.kind)) return 'この道具は戦闘中に使えません。';
    if (!(story.bag[id] > 0)) return ITEMS[id].name + 'の残りは0個です。';
    return '';
  }

  function items(story, battle) {
    return Object.entries(story.bag).filter(([id]) => BATTLE_ITEMS.has(ITEMS[id]?.kind))
      .map(([id,count]) => {
        const item = ITEMS[id];
        const meat = item.kind === 'meat', blast = item.kind === 'blast';
        const hostile=meat || blast;
        const team = hostile ? battle.enemies : battle.allies;
        const targetError = unit => meat ? window.Recruitment.targetError(story, battle, unit) :
          blast ? (unit?.hp>0 ? '' : '爆弾を使える敵がいません。') : itemTargetError(item, unit, story.difficultyId);
        const targets = team.filter(unit => !targetError(unit)).map(unit => unit.key);
        const reason = itemUseError(story, battle, id) ||
          (targets.length ? '' : targetError(team.find(unit => unit.hp > 0) || team[0]));
        const description=meat && battle.wildNebula ? reason : id==='divineMeat' && battle.kind==='wild'
          ? '星皇肉の10倍の効果。今回の勧誘上限は'+Recruitment.formatRate(Recruitment.maxRate(battle,story))+'。'
          : item.desc;
        return {id,name:item.name,description,count,kind:item.kind,targetSide:hostile?'enemy':'ally',all:allItemTargets(item),
          usable:!reason,reason,targets};
      });
  }
  const elementRates=Object.freeze({strong:1.43,weak:.76,match:1.13});
  function baseAffinity(attack,defense) {
    if(!attack)return 1;
    if(ELEMENTS[attack].strong===defense)return elementRates.strong;
    if(ELEMENTS[defense].strong===attack || attack===defense)return elementRates.weak;
    return 1;
  }
  function affinityLabel(factor) {
    return factor>=1.3?'weak':factor<=.79?'resist':'neutral';
  }
  function elementFactor(action, target) {
    if (!action.el) return 1;
    const def = SPECIES[target.species];
    let factor = baseAffinity(action.el,def.element);
    if(xLevel(target)===3)factor *= .5;
    if (def.resistance === action.el) factor *= .78;
    if (target.perks.includes('res:' + action.el)) factor *= .72;
    if (target.perks.includes('elemWard:' + action.el)) factor *= .90;
    return factor;
  }

  function conditionMet(condition, unit, target, turn=0) {
    switch (condition) {
      case 'opener': return turn===1;
      case 'full': return target.hp===target.stats.hp;
      case 'faster': {
        const speed=u=>effectiveSpeed(u)*(turn===1 && has(u,'r6_first') ? 1.2 : 1);
        return speed(unit)>speed(target);
      }
      case 'mp50': return target.mp*2<=target.stats.mp;
      case 'sound': return !unit.effects.weak;
      case 'actorWeak': return !!unit.effects.weak;
      case 'buff': return !!(target.effects.shield||target.effects.might);
      case 'actor:hp<=1/3': return unit.hp * 3 <= unit.stats.hp;
      case 'actor:hp<=1/2': return unit.hp * 2 <= unit.stats.hp;
      case 'actor:mp<=1/3': return unit.mp * 3 <= unit.stats.mp;
      case 'actor:shield': return Boolean(unit.effects.shield);
      case 'target:hp<=1/3': return target.hp * 3 <= target.stats.hp;
      case 'target:hp<=1/2': return target.hp * 2 <= target.stats.hp;
      case 'target:hp>=3/4': return target.hp * 4 >= target.stats.hp * 3;
      case 'target:mp<=1/3': return target.mp * 3 <= target.stats.mp;
      case 'target:helpful>=1': return HELPFUL_EFFECTS.some(key => target.effects[key]);
      case 'target:harmful>=1': return HARMFUL_EFFECTS.some(key => target.effects[key]);
      case 'target:harmful>=2': return HARMFUL_EFFECTS.filter(key => target.effects[key]).length >= 2;
      default: return condition.startsWith('target:') && Boolean(target.effects[condition.slice(7)]);
    }
  }

  function powerFor(unit, target, action, turn=0) {
    return action.conditional && conditionMet(action.conditional.when, unit, target, turn)
      ? action.conditional.power : action.power;
  }

  function statusResistance(target, effect) {
    let factor = target.statusRateScale ?? (SPECIES[target.species].statusRes ? .73 : 1);
    if (target.perks.includes('statusRes')) factor *= .66;
    if (target.perks.includes('statusWard:' + effect)) factor *= .85;
    if (has(target, 'anchor')) factor *= .5;
    if (xLevel(target)===3) factor *= .5;
    if (has(target, 'r6_res_'+effect)) factor *= .65;
    return target.wildNebula ? factor*BattleRewards.status : factor;
  }

  // 星晶の外殻 applies only to the noncritical branch of direct physical
  // and magical hits. Both forecasts and actual hits start from uncut damage.
  const shellApplies=(target,action)=>target.wildNebula && (action.kind==='physical' || action.kind==='magic');
  function normalHit(amount,shell) {
    const hit=Math.max(1,Math.round(amount));
    return shell ? Math.max(1,Math.round(hit*BattleRewards.shell)) : hit;
  }

  function starAttackFactor(unit, target, action) {
    if(!unit.orbTrait)return starEffect(unit.traits[3],unit,target,action);
    return unit.traits.reduce((v,id)=>v*starEffect(id,unit,target,action),1);
  }
  function starEffect(id,unit,target,action){
    const physical = action.kind === 'physical';
    switch (id) {
      case 'star782': return action.kind === 'magic' && fraction(target) >= .75 ? 1.14 : 1;
      case 'star800': return action.el === 'ember' && fraction(target) <= .60 ? 1.18 : 1;
      case 'star802': return fraction(target) <= .35 ? 1.18 : 1;
      case 'star823': return action.el === 'ember' && action.all ? 1.12 : 1;
      case 'star828': return action.el === 'volt' && target.effects.paralysis ? 1.22 : 1;
      case 'star844': return action.el === 'shade' && HARMFUL_EFFECTS.some(key => target.effects[key]) ? 1.14 : 1;
      case 'star851': return physical && fraction(target) > .50 ? 1.20 : 1;
      case 'star855': return physical && !action.all && effectiveSpeed(unit) > effectiveSpeed(target) ? 1.16 : 1;
      default: return 1;
    }
  }

  // One bound trait at most per species. Read the snapshot, never the current
  // roster. The last slot is distinct from both mirror slots and the X action.
  function bound(unit) {
    const key = unit.traits.at(unit.orbTrait?-2:-1);
    return key?.startsWith('r6_') ? key : '';
  }

  function boundAttack(unit, target, action) {
    return boundAttackBy(bound(unit),unit, target, action)*(unit.orbTrait?boundAttackBy(unit.orbTrait,unit, target, action):1);
  }
  function boundAttackBy(id,unit, target, action){
    if (!id) return 1;
    const single = !action.all, magic = action.kind === 'magic';
    if (action.el && id === 'r6_edge_'+action.el) return 1.08;
    if (id.startsWith('r6_hunt_') && single && target.effects[id.slice(8)]) return 1.10;
    switch (id) {
      case 'r6_rage': return action.kind === 'physical' ? 1.12 : 1;
      case 'r6_mana': return magic ? 1.12 : 1;
      case 'r6_risk': return single && action.kind === 'physical' && fraction(unit)<=.5 ? 1.14 : 1;
      case 'r6_cinder': return magic && unit.effects.poison && action.el==='ember' ? 1.15 : 1;
      case 'r6_star1092': return single && action.el==='ember' && fraction(unit)>=.75 ? 1.12 : 1;
      case 'r6_star1093': return action.el==='shade' && target.effects.weak ? 1.16 : 1;
      case 'r6_star1097': return single && action.el==='volt' && target.mp*2<=target.stats.mp ? 1.12 : 1;
      case 'r6_star1102': return single && action.kind==='physical' && fraction(unit)>=.5 ? 1.15 : 1;
      case 'r6_star1103': return action.el==='dawn' && action.all ? 1.14 : 1;
      case 'r6_star1100': return action.el==='dawn' && unit.mp*2>=unit.stats.mp ? (current(unit)?1.15:1.08) : 1;
      case 'r6_star1105': return action.el==='ember' && fraction(unit)>=.5 ? 1.12 : 1;
      case 'r6_star1106': return !action.purge && action.el==='shade' && target.effects.shield ? 1.2 : 1;
      case 'r6_star1107': return action.el==='ember' && fraction(target)<=.5 ? 1.16 : 1;
      case 'r6_star1108': return single && action.el==='volt' && effectiveSpeed(unit)>effectiveSpeed(target) ? 1.14 : 1;
      case 'r6_star1110': return action.kind==='physical' && target.effects.poison ? 1.16 : 1;
      case 'r6_star1112': return action.el==='stone' && target.effects.weak ? 1.18 : 1;
      case 'r6_star1114': return single && !action.purge && (target.effects.might || target.effects.shield) ? 1.16 : 1;
      case 'r6_star1228': return action.el==='volt' && target.effects.paralysis ? 1.18 : 1;
      case 'r6_star1230': return action.kind==='physical' && (action.high??(fraction(target)>=.75)) ? 1.12 : 1;
      case 'r6_star1232': return action.el==='tide' && fraction(target)>=.5 ? 1.12 : 1;
      case 'r6_star1234': return action.el==='shade' && fraction(unit)<=.5 ? 1.18 : 1;
      default: return 1;
    }
  }

  function boundDefense(target, action, turn) {
    return boundDefenseBy(bound(target),target, action, turn)*(target.orbTrait?boundDefenseBy(target.orbTrait,target, action, turn):1);
  }
  function boundDefenseBy(id,target, action, turn){
    if (!id) return 1;
    const physical = action.kind==='physical';
    if (action.el && id === 'r6_ward_'+action.el) return .88;
    switch (id) {
      case 'r6_dusk': return turn===1 && action.all ? .8 : 1;
      case 'r6_rage': return physical ? 1.1 : 1;
      case 'r6_mana': return physical ? 1.12 : 1;
      case 'r6_steel': return physical ? .9 : 1;
      case 'r6_star1094': return physical && !action.purge && !action.shieldOff && target.effects.shield && current(target) ? .70 :
        physical && !action.all && !action.purge && target.effects.shield && !current(target) ? .85 : 1;
      case 'r6_star1103': return turn===1 ? .85 : 1;
      case 'r6_star1100': return action.kind==='magic' && target.mp*2<target.stats.mp ? (current(target)?.80:.90) : 1;
      case 'r6_star1104': return action.all && !(current(target)?dispels(action):action.purge) && target.effects.shield ? .82 : 1;
      case 'r6_star1111': return action.kind==='magic' && fraction(target)>=.5 ? .84 : 1;
      case 'r6_star1229': return !action.all && fraction(target)<=.5 ? .84 : 1;
      case 'r6_star1231': return physical && action.all && !target.effects.weak ? .80 : 1;
      default: return 1;
    }
  }

  function damageEstimate(unit, target, action, power, turn = 0, protection=false, heat=false, critical=false) {
    power ??= powerFor(unit,target,action,turn);
    const physical = action.kind === 'physical';
    const attack = physical ? unit.stats.atk : unit.stats.wis;
    // Only wild Nebula critical hits bypass DEF. Resistances, guard and
    // other modifiers still apply and no defense stat is mutated.
    const defense = critical && target.wildNebula ? 0 : target.stats.def * (target.effects.weak ? .62 : 1) * (1 - (action.pierce ?? 0));
    let incoming = Math.max(attack * .24, attack * power - defense * (physical ? .49 : .38));
    incoming *= elementFactor(action, target);
    if(action.el && WEAPONS[unit.grandWeapon]?.attribute===action.el)incoming*=1.15;
    if(physical&&target.grandWeapon==='voyager9')incoming*=.90;
    if (action.el === SPECIES[unit.species].element) incoming *= elementRates.match;
    if (physical && has(unit, 'feral')) incoming *= 1.12;
    if (!physical && has(unit, 'conduct')) incoming *= 1.16;
    if (physical && has(target, 'shell')) incoming *= .85;
    if (!physical && has(target, 'ward')) incoming *= .8;
    incoming *= starAttackFactor(unit, target, action);
    incoming *= boundAttack(unit, target, action) * boundDefense(target, action, turn);
    if(heat)incoming*=1.15;
    if(protection && action.all && !dispels(action) && target.effects.shield && !has(target,'r6_star1104'))incoming*=.90;
    if (has(target, 'star826') && physical && !action.all && fraction(target) >= .5) incoming *= .82;
    if (has(target, 'star832') && action.all) incoming *= .82;
    if (has(unit, 'fury') && fraction(unit) <= 1 / 3) incoming *= 1.25;
    // A cast or rally has a longer duration and supersedes the opening bonus.
    if (unit.effects.might) incoming *= turn===1 && unit.effects.might===1 && has(unit,'r6_might') ? 1.1 : 1.3;
    if (target.effects.shield && !action.purge) {
      incoming *= has(unit, 'star857') && !physical && action.el === 'shade' ? .84 : .68;
    }
    if (target.effects.guard && (!action.purge || action.keepGuard) && !action.breakGuard) incoming *= .5;
    return incoming * .70 * (unit.effects.damp?.75:1);
  }

  function healingEstimate(unit, action, target, power = powerFor(unit,target,action), wasAfflicted) {
    let amount = (unit.stats.wis * power + 8) * (has(unit, 'calm') ? 1.25 : 1);
    if(unit.grandWeapon==='voyager7'&&action.kind==='heal')amount*=1.15;
    if (has(target, 'r6_risk')) amount *= .80;
    if (has(unit, 'star827') && target.effects.shield) amount *= 1.2;
    if (has(unit, 'star856') && fraction(target) <= .5) amount *= 1.22;
    if (has(unit, 'r6_star1109') && (wasAfflicted ?? HARMFUL_EFFECTS.some(key=>target.effects[key]))) amount *= 1.2;
    if (has(unit, 'r6_star1113') && fraction(target)>=.5) amount *= 1.15;
    if (has(unit, 'r6_star1233') && target.key===unit.key && fraction(target)<=.5) amount *= 1.18;
    if(action.kind==='heal' && active(unit,'r6_star1091'))amount*=1.30;
    return Math.floor(amount);
  }

  function chooseAction(unit, friends, foes, turn, history, difficulty, randomAttack=null, astria=false,bonus=null,extraMoves=null,heated=null) {
    const allies = alive(friends);
    const enemies = alive(foes);
    const {side, usedAttacks, consecutiveHits} = history;
    const conserve = side === 0 && unit.tactic === 'conserve';
    // Check the MP available for this action, even after a drain or a refund.
    const blockHit = conserve && consecutiveHits >= 2 && unit.mp > 0;
    const attacks = [];
    const support = [];
    let shortOnMp = unit.mp === 0;
    const options=techniques(unit);
    if(extraMoves)options.push(...extraMoves);
    for (const id of options) {
      if (id === 'guard' || (astria && id==='signature782')) continue;
      const action = astria && id==='dawn' ? astriaMoves.dawn : BattleData.moveFor(unit,id);
      if (id === 'hit' && blockHit) continue;
      if(action.limit && usedAttacks.has('major-healing'))continue;
      // AI conservation only. A manual first action always remains legal.
      if(id==='signature1224' && enemies.length<2)continue;
      if(id==='signature1228' && allies.every(u=>u.effects.haste) &&
          (enemies.length===1 || enemies.every(e=>e.effects.paralysis)))continue;
      if(id==='fin_signature1229' && fraction(unit)>.5 &&
          (unit.tactic==='support'||unit.tactic==='conserve'))continue;
      if((id==='signature1093'||id==='fin_signature1093') &&
          enemies.every(e=>elementFactor(action,e)<.8))continue;
      if (unit.mp < action.mp) {
        shortOnMp = true;
        continue;
      }
      if (canTargetAlly(action)) support.push([id, action]);
      else if (!usedAttacks.has(id) || (conserve && id === 'hit')) attacks.push([id, action]);
    }
    // Prefer a single-target thaw when a frozen teammate can still be helped,
    // including at full HP. Keep the normal revival priority.
    const thaw = has(unit,'r6_thaw') && allies.find(friend=>friend!==unit && friend.effects.freeze);
    if (thaw && !friends.some(friend=>!friend.hp && !friend.fled && difficulty!=='iron' &&
        support.some(([,a])=>a.kind==='revive'))) {
      const best = support.filter(([,a])=>a.kind==='heal' && !a.all)
        .sort((a,b)=>a[1].mp-b[1].mp)[0];
      if (best) return {action:best[0],target:thaw.key};
    }
    const tactic = unit.tactic;
    const threshold = { support: .79, holdFire: .79, assault: .32, balanced: .60, trick: .51, conserve: .34 }[tactic];
    // New recovery skills evaluate the effect on the individual receiving it.
    // Parties that only know the original techniques keep their R3 decisions.
    if (support.some(([,action]) => action.expanded)) {
      const down = friends.filter(friend => friend.hp === 0 && !friend.fled);
      const revivals = support.filter(([,action]) => action.kind === 'revive');
      if (difficulty !== 'iron' && down.length && revivals.length) {
        let best;
        for (const [id,action] of revivals) for (const ally of down) {
          const value = Math.max(1,Math.floor(ally.stats.hp * action.reviveRatio)) - action.mp;
          if (!best || value > best.score) best = {action:id,target:ally.key,score:value};
        }
        return best;
      }
      const choice = supportChoice(unit, support, allies, enemies, turn, threshold);
      if (choice) return choice;
    } else {
      const choice = classicSupportChoice(unit, support, allies, enemies, turn, threshold);
      if (choice) return choice;

    }

    // Each AI opportunity first tries an ally-only move. Never fall through
    // to the out-of-MP or colossal basic-attack fallback on this tactic.
    if (tactic === 'holdFire') return {action:'guard',target:unit.key};
    if (!attacks.length) {
      // X can still spend its remaining opportunities on basic attacks after trying its distinct skills.
      return !blockHit && (shortOnMp || isColossal(unit)) ? {action:'hit',target:enemies[0].key} : {action:'guard',target:unit.key};
    }
    let best = { action: 'hit', target: enemies[0].key, score: -Infinity };
    const scoredAttacks = randomAttack ? [] : null;
    const compareLethalHits = attacks.some(([,move]) => move.hits === 2);
    for (const [id, action] of attacks) {
      const spread=xSpread(unit,action);
      for (const target of action.all ? [enemies[0]] : enemies) {
        const affected = directTargets(enemies,target,action,spread);
        const effectTargets = spread ? [target] : affected;
        let primaryDamage=0;
        let score = affected.reduce((sum, enemy) => {
          const attacker = has(unit,'r6_star1100') ? {...unit,mp:unit.mp-action.mp} : unit;
          const estimateAction=strikeAction(action,spread && target!==enemy);
          const power=bonus?powerFor(attacker,enemy,action,turn)*bonus(action):undefined;
          const protection=warded(enemies),heat=heated?.(action);
          const potential=damageEstimate(attacker,enemy,estimateAction,power,turn,protection,heat);
          const sure = !!action.sure || action === ACTIONS.hit && has(unit,'r6_aim');
          const shell=shellApplies(enemy,estimateAction);
          if(spread && enemy===target)primaryDamage=Math.min(enemy.hp,(shell?normalHit(potential,true):potential)*(action.hits||1));
          const knockoutValue = 7 + enemy.stats.hp * .16;
          if (enemy.wildNebula || sure || action.hits >= 2 || (compareLethalHits && potential * 1.7 >= enemy.hp)) {
            const critBase=enemy.wildNebula && !sure ?
              damageEstimate(attacker,enemy,estimateAction,power,turn,protection,heat,true) : potential;
            const baseScore=attackOpportunity(unit,enemy,potential,action.hits || 1,knockoutValue,sure,shell,critBase);
            if(!action.thirdHitChance)return sum+baseScore;
            const extraScore=attackOpportunity(unit,enemy,potential,3,knockoutValue,sure,shell,critBase);
            return sum + baseScore*(1-action.thirdHitChance) + extraScore*action.thirdHitChance;
          }
          return sum + Math.min(potential, enemy.hp) + (potential >= enemy.hp ? knockoutValue : 0);
        }, 0);
        if (action.drain) score += Math.min(unit.stats.hp - unit.hp, (spread?primaryDamage:score) * drainRate(unit, action)) * .5;
        if (action.depleteMp) score += effectTargets.reduce((sum,enemy)=>
          sum + Math.min(enemy.mp,action.depleteMp) * (tactic==='trick'?2:.75),0);
        if (action.purge) score += effectTargets.filter(enemy => HELPFUL_EFFECTS.some(key => enemy.effects[key])).length * 6;
        if (action.selfBarrierWhen && !unit.effects.shield && conditionMet(action.selfBarrierWhen,unit,target)) score += 6;
        if(action.effect || action.book46Dual) for (const ally of action.expanded ? effectTargets : [target]) {
          if (ally.hp <= ally.stats.hp * .29) continue;
          for(const effect of action.book46Dual ? ['paralysis','poison'] : [action.effect]){
            if (ally.effects[effect]) continue;
            const value = { poison: ally.stats.hp * .19, stun: ally.stats.atk * .36,
              paralysis: ally.stats.atk * .52, freeze: ally.stats.atk * .7, weak: ally.stats.def * .42 }[effect];
            const resistance = (effect==='weak' && active(ally,'r6_star1096')) || (ally.effects.veil && !action.purge) ? 0 :
              ally.wildNebula || action.expanded || has(ally,'r6_res_'+effect) || xLevel(ally)===3 ?
                (ally.perks.includes('statusImmune') ? 0 : statusResistance(ally,effect)) : 1;
            score += value * (action.book46Dual ? .30 : action.rate) * resistance * (tactic === 'trick' ? 2.4 : .85);
          }
        }
        score -= action.mp * ({ assault: .32, trick: .85, support: 1.6, balanced: 1.0, conserve: 3.9 })[tactic];
        if (tactic === 'conserve' && action.mp) score -= unit.stats.atk * .27;
        const choice = { action: id, target: target.key, score };
        if (score > best.score) best = choice;
        if (scoredAttacks) scoredAttacks.push(choice);
      }
    }
    if (scoredAttacks) {
      // Only near-equivalent attacks compete. Support, feasibility, and clear
      // tactical advantages continue to use the original decision rules.
      const cutoff = best.score - Math.max(1, Math.abs(best.score) * .05);
      const suitable = scoredAttacks.filter(choice=>choice.score >= cutoff);
      if (suitable.length > 1) return suitable[Math.floor(randomAttack()*suitable.length)];
    }
    return best;
  }

  function classicSupportChoice(unit, support, allies, enemies, turn, threshold) {
    const tactic = unit.tactic;
    const injured = [...allies].sort((a, b) => fraction(a) - fraction(b));
    const weak = injured[0];
    const cleanse = support.find(([, action]) => action.cleanse);
    if (cleanse) {
      const conditions = allies.flatMap(ally => HARMFUL_EFFECTS.filter(key => ally.effects[key]));
      if (conditions.includes('freeze') || conditions.includes('paralysis') || conditions.length >= 2) {
        return { action: cleanse[0], target: weak.key };
      }
    }
    if (fraction(weak) < threshold) {
      const needs = injured.filter(ally => fraction(ally) < .79);
      const heal = support.filter(([, action]) => action.kind === 'heal')
        .sort((a, b) => scoreHeal(b[1]) - scoreHeal(a[1]))[0];
      if (heal) return { action: heal[0], target: weak.key };
      function scoreHeal(action) {
        const affected = action.all ? needs : [weak];
        const value = affected.reduce((sum, ally) =>
          sum + Math.min(ally.stats.hp - ally.hp, healingEstimate(unit, action, ally)), 0);
        return value - action.mp * (tactic === 'conserve' ? 2.2 : 1.1);
      }
    }

    const battleWard = support.find(([, action]) => action.kind === 'shield' && (action.cleanse || action.rally));
    if (battleWard && tactic !== 'conserve' && fraction(weak) < .66 && !weak.effects.shield) {
      return { action: battleWard[0], target: weak.key };
    }
    if (['support','trick','holdFire'].includes(tactic) && turn < 7) {
      const tank = injured.at(-1);
      const shield = support.find(([, action]) => action.kind === 'shield' && action.all === (allies.length >= 2)) ??
        support.find(([, action]) => action.kind === 'shield');
      if (shield && !weak.effects.shield && fraction(weak) < .68 &&
        enemies.some(enemy => enemy.stats.atk > weak.stats.def * .8)) return { action: shield[0], target: weak.key };
      const boost = support.find(([, action]) => action.kind === 'might' && action.all === (allies.length >= 2)) ??
        support.find(([, action]) => action.kind === 'might');
      if (boost && enemies.length > 1 && turn === 1 && !tank.effects.might && unit.mp >= boost[1].mp * 2) {
        return { action: boost[0], target: tank.key };
      }
    }
    return null;
  }

  function supportChoice(unit, support, allies, enemies, turn, threshold) {
    let best = null;
    for (const [id, action] of support) {
      if (action.kind === 'revive') continue;
      if(action.weakest&&(allies.every(f=>f.effects.shield) ||
         (allies.some(f=>fraction(f)<=.50)&&support.some(([,a])=>a.kind==='heal'&&!a.barrier))))continue;
      for (const target of action.all ? [allies[0]] : allies) {
        let score=0;
        if(action.weakest){
          const exposed=allies.filter(f=>!f.effects.shield);
          if(exposed.length>=2 && allies.every(f=>fraction(f)>.50) && enemies.some(e=>e.stats.atk>0))
            score+=Math.min(180,Math.max(...enemies.map(e=>e.stats.atk))*.4);
          const bud=exposed.filter(f=>fraction(f)<=.85).sort((a,b)=>fraction(a)-fraction(b))[0];
          if(bud)score+=Math.floor(bud.stats.hp*.12);
        }
        for (const friend of action.all ? allies : [target]) {
          const ailments = HARMFUL_EFFECTS.filter(key => friend.effects[key]);
          const wound = fraction(friend);
          if (action.kind === 'heal' && wound < threshold) {
            score += Math.min(friend.stats.hp - friend.hp, healingEstimate(unit, action, friend));
          }
          if(action.partial)score+=action.partial.filter(key=>friend.effects[key])
            .reduce((v,key)=>v+(key==='freeze'||key==='paralysis'?30:11),0);
          // These two cave techniques otherwise lose to cheaper generic support.
          // Value the poison tick prevented or the guard added when renewing an expiring shield.
          if (unit.uid===0 && id==='signature1109' && friend.effects.poison) score+=friend.stats.hp*.05;
          if (unit.uid===0 && id==='signature1104' && friend.effects.shield===1 && !friend.effects.guard && wound<.68)
            score+=friend.stats.hp*.12;
          if (action.cleanse && ailments.length) {
            score += ailments.reduce((value,key) => value +
              (key === 'freeze' || key === 'paralysis' ? 30 : 11), 0);
            score += Math.min(action.restoreMpOnCleanse || 0,friend.stats.mp - friend.mp);
          }
          if (action.restoreMp && friend !== unit) {
            score += Math.min(action.restoreMp,friend.stats.mp - friend.mp) * 1.5;
          }
          if ((action.kind === 'shield' || action.barrier) && !friend.effects.shield && wound < .68) {
            score += Math.min(friend.stats.hp * .2, Math.max(...enemies.map(enemy => enemy.stats.atk)) * .5);
          }
          if (action.guardWhen && !friend.effects.guard && conditionMet(action.guardWhen,unit,friend)) score += friend.stats.hp * .12;
          if ((action.kind === 'might' || action.rally) && !friend.effects.might && enemies.length > 1 &&
              turn < 7 && ['support','trick','holdFire'].includes(unit.tactic)) score += Math.max(14,friend.stats.atk * .28);
        }
        score -= action.mp * (unit.tactic === 'conserve' ? 2.2 : 1.1);
        if (score > 0 && (!best || score > best.score)) best = {action:id,target:target.key,score};
      }
    }
    return best;
  }

  const evasionOf = unit => .025 + (unit.grandWeapon==='voyager8'?.05:0) + (has(unit,'small') ? .05 : 0) + (has(unit,'nimble') ? .08 : 0);

  // Compare single and double attacks against the same hit/miss/critical
  // outcomes. Limit the damage to actual HP and pay the KO premium only once.
  function attackOpportunity(unit, target, base, hits, knockoutValue, sure = false, shell = false, critBase = base) {
    const miss = sure ? 0 : evasionOf(target), crit = sure ? 0 : .045 + (has(unit,'keen') ? .1 : 0);
    const normal = normalHit(base,shell), critical = Math.max(1, Math.round(critBase * 1.52));
    const outcomes = [[0,miss],[normal,(1-miss)*(1-crit)],[critical,(1-miss)*crit]];
    let score = 0;
    const value = damage => Math.min(damage,target.hp) + (damage >= target.hp ? knockoutValue : 0);
    if(hits>2){
      // At most four direct hits. Count criticals, misses and the KO bonus
      // in the expectation, without consuming combat randomness.
      const estimate=(left,damage)=>{
        if(!left || damage>=target.hp)return value(damage);
        return outcomes.reduce((s,[d,p])=>s+p*estimate(left-1,damage+d),0);
      };
      return estimate(hits,0);
    }
    for (const [first, prob] of outcomes) {
      if (hits === 1 || first >= target.hp) score += prob * value(first);
      else for (const [second, chance] of outcomes) score += prob * chance * value(first + second);
    }
    return score;
  }

  function drainRate(unit, action) {
    return Math.min(1, action.drain + (has(unit, 'star833') ? .12 : 0));
  }

  const EFFECT_TURNS = { weak: 3, poison: 3, stun: 1, paralysis: 3, freeze: 1 };

  function clearEffects(unit, keys) {
    const present = keys.filter(key => unit.effects[key]);
    for (const key of present) delete unit.effects[key];
    return present.length > 0;
  }

  const colossalActions = {ai2:[2,2], ai23:[2,3], ai3:[3,3], ai34:[3,4], ai4:[4,4]};

  function actionCount(unit, random, colossal) {
    if(current(unit)){
      const {min,max}=Companions.allyActions(unit.species,unit.traits);
      return min===max?min:min+Math.floor(random()*(max-min+1));
    }
    if (colossal) {
      const trait = SPECIES[unit.species].traits.find(id => Object.hasOwn(colossalActions,id));
      const [min, max] = colossalActions[trait] ?? colossalActions.ai2;
      return min === max ? min : min + Math.floor(random() * (max - min + 1));
    }
    if (unit.actionRange) {
      const [min, max] = unit.actionRange;
      return min + Math.floor(random() * (max - min + 1));
    }
    // Multiple action traits cannot add together; the strongest one applies.
    if (has(unit, 'ai3')) return 3;
    if (has(unit, 'ai23')) return 2 + Math.floor(random() * 2);
    if (has(unit, 'ai2')) return 2;
    if (has(unit, 'ai13')) return 1 + Math.floor(random() * 3);
    if (has(unit, 'ai12')) return 1 + Math.floor(random() * 2);
    return 1;
  }

  function resolveRound(battle, orders, random, events, onFaint, fleeing = false, difficulty = 'normal') {
    if (battle.outcome) return;
    const teams = [battle.allies, battle.enemies];
    const duel=isDuel(battle), fox=duel ? foxFor(battle) : null;
    const interrupt=()=>duel && (!fox.hp || battle.amaterasuSpeechPending===true);
    const campaignPhase=window.CampaignDungeons?.phaseForBattle(battle);
    // Turn one was prepared on entry. Later rounds refresh before actions,
    // never while resolving a purge or restoring a checkpoint.
    if(battle.turn>1)for(const unit of battle.allies){
      if(unit.hp>0 && WEAPONS[unit.openingWeapon]?.turnShield)
        unit.effects.shield=Math.max(2,unit.effects.shield ?? 0);
    }
    const opportunities = teams.flatMap((team, side) => alive(team).flatMap(unit => {
      const colossal = isColossal(unit);
      const burst=side && campaignPhase?.enemies[team.indexOf(unit)]?.burst;
      const bursting = burst && battle.turn%burst.cycle===0;
      const count = bursting ? burst.count : actionCount(unit, random, colossal);
      const extraMoves = bursting && battle.astnokBurst===1 ? burst.extraMoves : null;
      const openingSpeed = !colossal && battle.turn === 1 && has(unit, 'star825') ? 1.25 : 1;
      const speedFactor = unit.orbTrait ? (has(unit,'r6_first')&&battle.turn===1?1.2:1)*(has(unit,'r6_steel')?.88:1)*(has(unit,'r6_tide')&&unit.effects.weak?1.2:1) : has(unit,'r6_first') && battle.turn===1 ? 1.20 :
        has(unit,'r6_steel') ? .88 : has(unit,'r6_tide') && unit.effects.weak ? 1.20 : 1;
      const speed = effectiveSpeed(unit) * openingSpeed * speedFactor * (.92 + random() * .16);
      const moves = Array.from({ length: count }, (_, actionIndex) => {
        const request = side || actionIndex ? null : orders[unit.key];
        const priority = colossal ? 0 : (request?.action === 'guard' ? 10000000000 : ACTIONS[request?.action]?.priority ?? 0);
        const rush=battle.eldora?.first&&battle.turn===1&&!colossal;
        const initiative = speed * (1 - actionIndex * .08) + priority+(rush?(priority>0?2000000:side?1000000:0):0);
        return { unit, request, side, initiative, actionIndex, count, colossal, extraMoves };
      });
      // A triple belongs to one action opportunity in this edition. Initiative
      // and manual priority belong to its opening move; later decisions stay AI.
      if (count === 3 || colossal) return [{colossal,initiative:moves[0].initiative,moves}];
      return moves.map(move => ({colossal,initiative:move.initiative,moves:[move]}));
    }));
    const participants = opportunities.sort((a,b)=>(a.colossal-b.colossal) || b.initiative-a.initiative)
      .flatMap(slot=>slot.moves);

    const ongoing = () => !interrupt() && teams.every(team => team.some(unit => unit.hp > 0));
    let actorKey, skillId, moveKind, group;
    function note(text,tone='') { logEvent(battle,text,tone,group); }
    function cue(type, target, extra = {}) {
      events.push({type, actor:actorKey, skill:skillId, kind:moveKind,...group,
        ...(target ? {target:target.key, hp:target.hp, mp:target.mp} : {}), ...extra});
    }
    function damageUnit(target, amount, extra = {}) {
      if (!target.hp) return;
      const before = target.hp;
      target.hp = Math.max(0, before-amount);
      cue('damage',target,{amount:before-target.hp, rolled:amount, ...extra});
      if (!target.hp) {
        delete target.fruit;
        cue('faint',target);
        onFaint(target);
        note(target.name+'は倒れた。','danger');
      }
      if(duel && target===fox)triggerAccord(battle,events);
    }

    // This set is local to one atomic round. Multi-action and area attacks
    // cannot repeat a once-per-turn effect. No timers survive a save.
    const spent = new Set();
    const gifts=new Map(), charged=new Set(), afflicted=new Set(), rested=new Set();
    const fireReady=(u,a)=>charged.has(u)&&a.el==='ember'&&a.kind==='physical';
    // Only improvements are intercepted. No transient enemy state, even inside
    // the same action. Transfer once after all its targets have resolved.
    const priority=['might','shield','haste','veil','guard'];
    const labels=buffNames;
    const castle=()=>castleOwner(battle.allies);
    let stolen=!!battle.openingTaken,blocked=null;
    delete battle.openingTaken;
    function grant(target,key,turns){
      if((target.effects[key]||0)>=turns)return !!target.uid || !castle();
      if(!target.uid && castle()){
        const index=priority.indexOf(key)*battle.enemies.length+battle.enemies.indexOf(target);
        if(!blocked||index<blocked.index)blocked={index,key,turns};
        note('幽宮の支配者が'+target.name+'の'+labels[key]+'を無効化。','note');
        return false;
      }
      target.effects[key]=turns;
      return true;
    }
    function transfer(){
      if(!blocked)return;
      const {key,turns}=blocked,owner=castle();
      blocked=null;
      if(stolen||!owner)return;
      stolen=true;
      grant(owner,key,turns);
      cue('state',owner,{actor:owner.key,status:key,effects:{...owner.effects}});
      note(owner.name+'が'+labels[key]+'を奪った。','good');
    }
    const lowest=team=>team.reduce((best,u)=>!best||fraction(u)<fraction(best)?u:best,null);
    function strengthen(target,status,turns){
      if(!target?.hp || (target.effects[status]||0)>=turns || !grant(target,status,turns))return;
      cue('state',target,{status,effects:{...target.effects}});
      const label=status==='haste'?'素早さ上昇':labels[status];
      note(target.name+'に'+label+'。','good');
    }
    function removeEffects(target,keys,hostile=false){
      if(!target||!clearEffects(target,keys))return false;
      cue('state',target,{cleared:true,effects:{...target.effects},fxType:hostile?'purge':'cleanse'});
      note(target.name+(hostile?'の強化を打ち消した。':'の状態異常を解除した。'),hostile?'note':'good');
      return true;
    }
    function once(holder,id) {
      const key=holder.key+'|'+id;
      if (spent.has(key)) return false;
      spent.add(key);
      return true;
    }
    function clearWithTrait(holder, target, effects,id) {
      if (!clearEffects(target,effects)) return;
      cue('state',target,{actor:holder.key,cleared:true,effects:{...target.effects}});
      note(holder.name+'の'+window.BattleData.TRAITS[id].name+'！　'+target.name+'の状態が変わった。','note');
    }
    function cutMp(holder,target,value,id) {
      const lost = Math.min(value,target.mp);
      if (!lost) return;
      target.mp -= lost;
      cue('mp',target,{amount:-lost});
      note(holder.name+'の'+window.BattleData.TRAITS[id].name+'！　'+target.name+'のMPが '+lost+' 減った。','note');
    }
    // These counters live for one atomic round. No stack survives a checkpoint.
    const charges=new Map(),protectedBy=new Map(),lances=new Set(),woven=new Set(),kills=new Map(),taken=new Map(),dawnFruit=new Set();
    function powerBonus(u,a){
      if(a.kind!=='physical')return 1;
      if(has(u,'final1236'))return 1+.2*(charges.get(u)||0);
      if(has(u,'final1240')&&!lances.has(u)&&!a.all&&(a.hits||1)===1)return 1.5;
      return 1;
    }
    function recover(u,hp,mp,skill){
      if(!u.hp)return;
      const h=Math.min(u.stats.hp-u.hp,hp),m=Math.min(u.stats.mp-u.mp,mp);
      if(h){u.hp+=h;cue('heal',u,{actor:u.key,amount:h,skill})}
      if(m){u.mp+=m;cue('mp',u,{actor:u.key,amount:m,skill})}
    }
    function afterTheft(friend,value){
      const possible=Math.min(friend.stats.hp-friend.hp,value);
      const ruler=teams[teams[0].includes(friend)?1:0].find(u=>u.hp&&has(u,'final1241'));
      if(!ruler||possible<2)return possible;
      const cut=Math.floor(possible/2),paid=taken.get(ruler)||0;
      const gain=Math.min(cut,Math.floor(.15*ruler.stats.hp)-paid,ruler.stats.hp-ruler.hp);
      taken.set(ruler,paid+gain);
      recover(ruler,gain,0,'final1241');
      note(ruler.name+'が回復を '+cut+' 奪った。','good');
      return possible-cut;
    }
    function reflectThorns(actor,enemy,damage){
      damageUnit(actor,Math.max(1,Math.floor(damage*.12)),{actor:enemy.key,skill:'thorn',kind:'physical'});
      note(actor.name+'に棘返し。','note');
    }
    function devour(u,enemy){
      if(enemy.hp||!has(u,'final1237')||(kills.get(u)||0)>=2)return;
      kills.set(u,(kills.get(u)||0)+1);
      recover(u,Math.ceil(u.stats.hp/20),Math.ceil(u.stats.mp/10),'final1237');
    }
    for(const team of teams)for(const owner of alive(team)){
      if(!has(owner,'final1235'))continue;
      for(const ally of alive(team)){
        const hp=Math.floor(ally.stats.hp/5);
        if(ally===owner||hp<=(ally.fruit?.hp||0))continue;
        ally.fruit={hp,expires:battle.turn};dawnFruit.add(ally.fruit);
        cue('fruit',ally,{actor:owner.key,skill:'final1235',amount:hp});
      }
    }
    const stunned = new Set();
    // Per combatant, discarded at the end of this round. Skipped turns and
    // other combatants' actions must not break a run of basic attacks.
    const histories = new Map(teams.flatMap((team, side) => team.map(unit =>
      [unit, {side, usedAttacks: new Set(), consecutiveHits: 0}])));
    moves: for (const { unit, request, side, actionIndex, count, colossal, extraMoves } of participants) {
      actorKey = unit.key;
      group={opportunity:battle.turn+':'+unit.key, actionIndex:actionIndex+1, actionCount:count, actor:unit.key};
      skillId = 'hit';
      moveKind = 'physical';
      if (!ongoing()) break;
      if (!unit.hp) continue;
      if(actionIndex===0&&has(unit,'final1241'))removeEffects(unit,HARMFUL_EFFECTS);
      if (stunned.has(unit)) continue;
      if (unit.effects.freeze) {
        stunned.add(unit);
        cue('state',unit,{status:'freeze',blocked:true});
        note(unit.name + 'は凍結して動けない。', 'note');
        continue;
      }
      if (unit.effects.stun) {
        delete unit.effects.stun;
        stunned.add(unit);
        cue('state',unit,{status:'stun',blocked:true});
        note(unit.name + 'はひるんで動けない。', 'note');
        continue;
      }
      if (fleeing && side === 0) continue;
      if (unit.effects.paralysis && random() < .33) {
        cue('state',unit,{status:'paralysis',blocked:true});
        note(unit.name + 'は麻痺して動けない。', 'note');
        continue;
      }
      if (side && actionIndex === 0 && unit.fleeRate && random() < unit.fleeRate) {
        unit.fled = true;
        unit.hp = 0;
        note(unit.name + 'は逃げ去った！', 'note');
        continue;
      }
      const friends = teams[side];
      const opponents = teams[1 - side];
      const knownRequest = request && techniques(unit).includes(request.action);
      const directive=side && campaignPhase?.enemies[teams[1].indexOf(unit)]?.scripted;
      const astria=side && campaignPhase?.phaseId==='surface-astria' && unit.species===782;
      const scheduled=directive && actionIndex===0 && battle.turn%directive.cycle===0 &&
        Object.hasOwn(ACTIONS,directive.move) && unit.mp>=ACTIONS[directive.move].mp;
      const foxAttendant=duel && side===1 && unit.species===priestess;
      const history = histories.get(unit);
      const order = foxAttendant ? supportForFox(unit,fox,battle.turn) :
        scheduled ? {action:directive.move,target:alive(opponents)[0]?.key} :
        knownRequest && (unit.mp >= ACTIONS[request.action].mp || ACTIONS[request.action].kind === 'revive') ?
        request : chooseAction(unit, friends, opponents, battle.turn, history, difficulty,
          side && battle.varyAttackChoices===true ? random : null, astria, a=>powerBonus(unit,a), extraMoves, a=>fireReady(unit,a));
      if(!order)continue;
      const action = (astria && astriaMoves[order.action]) || BattleData.moveFor(unit,order.action);
      skillId = order.action;
      if(action.limit)history.usedAttacks.add('major-healing');
      moveKind = action.kind;
      const actionName = (action.special ? '◆ ' : '') + (scheduled ? directive.name : action.name);
      const allocation = foxAttendant ? [fox] : eligibleTargets(action,unit,friends,opponents,difficulty);
      if (action.kind === 'revive') {
        const ally = allocation.find(candidate => candidate.key === order.target);
        if (!ally || unit.mp < action.mp) {
          const text = difficulty === 'iron' ? '人生縛りでは復活できない。' : unit.mp < action.mp ?
            'MPが足りない。' : '復活できる対象がいない。すでに復帰した仲間には使えない。';
          note(unit.name+'の'+actionName+'。'+text,'note');
          cue('unavailable',null,{text});
          continue;
        }
        unit.mp -= action.mp;
        history.consecutiveHits = 0;
        cue('action',ally,{targets:[ally.key],actorMp:unit.mp,text:unit.name+'の'+actionName+'。'});
        ally.effects = {};
        ally.hp = Math.max(1,Math.floor(ally.stats.hp * action.reviveRatio));
        cue('heal',ally,{amount:ally.hp,revived:true,effects:{}});
        note(unit.name+'の'+actionName+'。'+ally.name+'はHP '+ally.hp+'で復活した。','good');
        continue;
      }
      const target = action.kind === 'guard' ? unit : allocation.find(candidate => candidate.key === order.target) ?? allocation[0];
      const spread=xSpread(unit,action);
      const affected=directTargets(allocation,target,action,spread);
      unit.mp -= action.mp;
      // Count the committed action once, before rolling hits, misses or targets.
      history.consecutiveHits = order.action === 'hit' ? history.consecutiveHits + 1 : 0;
      // One roll per paid cast, before selecting any hit or resolving any target.
      const hitCount=action.thirdHitChance ? (random()<action.thirdHitChance?3:2) : (action.hits??1);
      const countLabel=action.thirdHitChance ? '（'+hitCount+'連撃）' : '';
      cue('action',target,{targets:affected.map(target => target.key), actorMp:unit.mp,
        ...(action.thirdHitChance?{hitCount}:{}),text:unit.name+'の'+actionName+countLabel+'。'});

      if (action.kind === 'guard') {
        const defended=grant(unit,'guard',1);
        if(defended)cue('state',unit,{status:'guard'});
        if (has(unit, 'star854')||has(unit,'final1235')) {
          // Effects tick at round end, including the round they are applied.
          for (const friend of alive(friends)) {
            if (friend !== unit) grant(friend,'shield',2);
          }
        }
        if(defended)note(unit.name + 'は身を守った。');
        transfer();
        continue;
      }
      const healing = action.kind === 'heal';
      if (canTargetAlly(action)) {
        const guardOne=action.weakest&&lowest(affected.filter(f=>!f.effects.shield&&fraction(f)<=.5));
        const bud=action.weakest&&lowest(affected.filter(f=>!f.effects.shield&&fraction(f)<=.85));
        const extraOne=action.extra&&affected.length>=2&&lowest(affected);
        for (const friend of affected) {
          const power = powerFor(unit,friend,action,battle.turn);
          // The pearl tests the same pre-cleanse state as the AI's estimate.
          const wasAfflicted = healing && has(unit,'r6_star1109') && HARMFUL_EFFECTS.some(key=>friend.effects[key]);
          if((action.guardShield&&friend.effects.shield)||friend===guardOne)strengthen(friend,'guard',1);
          const hadShield=!!friend.effects.shield;
          let cured=action.partial && removeEffects(friend,action.partial);
          if (action.cleanse && clearEffects(friend, HARMFUL_EFFECTS)) {
            note(friend.name + 'の状態異常が解除された。', 'good');
            if (action.expanded||action.special) cue('state',friend,{cleared:true,effects:{...friend.effects}});
            cured=true;
            if (healing && !current(unit) && has(unit, 'star839')) friend.mp = Math.min(friend.stats.mp, friend.mp + 3);
            if (action.restoreMpOnCleanse) {
              const amount = Math.min(friend.stats.mp - friend.mp,action.restoreMpOnCleanse);
              friend.mp += amount;
              if (amount) {
                cue('mp',friend,{amount});
                note(friend.name+'のMPが '+amount+' 回復。','good');
              }
            }
          }
          if (healing) {
            if (has(unit,'r6_thaw') && friend!==unit && !action.all && friend.effects.freeze)
              clearWithTrait(unit,friend,['freeze'],'r6_thaw');
            if(healing && active(unit,'star839') && has(unit,'r6_thaw') && friend!==unit && !action.all && friend.effects.freeze)cured=true;
            if(cured && active(unit,'star839')){
              recover(friend,0,6,'star839');
              if(once(unit,'star839'))recover(unit,0,4,'star839');
              note(unit.name+'の白潮の清め！','good');
            }
            if (!current(unit) && has(unit,'r6_star1091') && friend===unit)
              clearWithTrait(unit,unit,['poison','paralysis'],'r6_star1091');
            // Only an existing shield increases the healing from this move.
            const healingPower=foxAttendant ? 3333 : healingEstimate(unit, action, friend, power, wasAfflicted);
            const surplus=Math.max(0,healingPower-(friend.stats.hp-friend.hp));
            const amount = afterTheft(friend,healingPower);
            if (amount > 0) {
              if (has(unit, 'star801') && friend !== unit && fraction(friend) <= .5) {
                if(current(unit)){
                  strengthen(friend,'shield',3);
                  if(hadShield||action.barrier)strengthen(friend,'guard',1);
                }else grant(friend,'shield',3);
              }
              if (friend!==unit && !action.all && has(unit,'r6_knot') && unit.effects.weak)
                clearWithTrait(unit,unit,['weak'],'r6_knot');
              friend.hp += amount;
              cue('heal',friend,{amount});
              // Stored fruit is ally-only in battle saves. The cave boss still heals and cleanses.
              if(action.fruit && unit.uid>0 && has(unit,'r6_star1113')){
                const hp=Math.min(Math.floor(friend.stats.hp/5),Math.floor(surplus/2));
                if(hp>0 && hp>=(friend.fruit?.hp||0)){
                  friend.fruit={hp,expires:battle.turn+1};
                  cue('fruit',friend,{amount:hp});
                  note(friend.name+'に金の実が実った。次の直撃を最大'+hp+'軽減。','good');
                }
              }
              if (has(unit, 'star824')) friend.mp = Math.min(friend.stats.mp, friend.mp + 2);
            }
          }
          if(friend===bud){
            const amount=Math.min(friend.stats.hp-friend.hp,Math.floor(friend.stats.hp*.12));
            if(amount>0){
              friend.hp+=amount;
              cue('heal',friend,{amount,fxType:'extra'});
              note(friend.name+'のHPが芽吹きで '+amount+' 回復。','good');
            }
          }
          if(friend===extraOne){
            const amount=afterTheft(friend,healingEstimate(unit,action,friend,.55,wasAfflicted));
            if(amount>0){
              friend.hp+=amount;
              cue('heal',friend,{amount,fxType:'extra'});
              note(friend.name+'のHPがさらに '+amount+' 回復。','good');
            }
          }
          if(action.send && friend!==unit){
            const sent=gifts.get(unit)||0;
            const amount=Math.min(10-sent,unit.mp,friend.stats.mp-friend.mp);
            if(amount>0){
              unit.mp-=amount;friend.mp+=amount;gifts.set(unit,sent+amount);
              cue('mp',unit,{amount:-amount,fxType:'payment'});
              cue('mp',friend,{amount,fxType:'gift'});
              note(unit.name+'が'+friend.name+'にMPを '+amount+' 渡した。','good');
            }
          }
          if(action.wardAll)strengthen(friend,'veil',3);
          const barrier=action.barrier && grant(friend,'shield',3);
          const rally=action.rally && grant(friend,'might',4);
          // Healing can grant buffs even at full HP, when there is no heal event.
          if ((healing || action.expanded) && (barrier || rally)) {
            cue('state',friend,{status:barrier?'shield':'might',effects:{...friend.effects}});
            if (action.expanded) note(friend.name + (barrier?'を結界で包んだ。':'の攻撃力が上がった。'),'good');
          }
          if (action.guardWhen && conditionMet(action.guardWhen,unit,friend) && grant(friend,'guard',1)) {
            cue('state',friend,{status:'guard'});
            note(friend.name+'は結界の内に身を守った。','good');
          }
          if (action.restoreMp && friend !== unit) {
            const amount = Math.min(action.restoreMp,friend.stats.mp - friend.mp);
            friend.mp += amount;
            if (amount) {
              cue('mp',friend,{amount});
              note(friend.name+'のMPが '+amount+' 回復。','good');
            }
          }
        }
      }
      if (healing) {
        transfer();
        if (has(unit, 'warm')) unit.mp = Math.min(unit.stats.mp, unit.mp + 1);
        note(unit.name + 'の' + actionName + '。' + (action.all ? '味方全体' : target.name) + 'が回復。', side ? '' : 'good');
        continue;
      }
      if (action.kind === 'shield' || action.kind === 'might') {
        let granted=false;
        for (const friend of affected) {
          if(!grant(friend,action.kind,action.kind==='shield'?3:4))continue;
          granted=true;
          // Legacy dual buffs share one impact. Capture both before the next action.
          const state={status:action.kind};
          if (!action.expanded && (action.rally || action.barrier)) state.effects={...friend.effects};
          cue('state',friend,state);
        }
        if(granted)note(unit.name + 'の' + actionName + '。' + (action.all ? '味方全体' : target.name) + 'を強化。');
        transfer();
        continue;
      }

      const heat=fireReady(unit,action),protection=warded(opponents);
      if(heat){charged.delete(unit);note(unit.name+'の炉心の蓄熱！','good')}
      let paralyzed=false;
      const multiplier=powerBonus(unit,action),strike={};
      if(action.kind==='physical'){
        charges.delete(unit);
        if(!action.all&&(action.hits||1)===1)lances.add(unit);
      }
      // Resolve every new direct target even if the first one can reflect a lethal hit.
      const thorns=spread && affected.length>1 && action.kind==='physical' ? [] : null;
      let directLoss=0,rebated=false;
      let landed = false;
      let colossalDamage = 0, colossalTargets = 0;
      history.usedAttacks.add(order.action);
      note(unit.name + 'の' + actionName + countLabel + '。', side ? '' : 'action');
      for (const enemy of affected) {
        if (!unit.hp || !enemy.hp) continue;
        const primary=!spread || enemy===target;
        const direct=strikeAction(action,!primary);
        const affinity = affinityLabel(elementFactor(action, enemy));
        const power = powerFor(unit,enemy,action,battle.turn)*multiplier;
        const selfBarrier = primary && action.selfBarrierWhen && conditionMet(action.selfBarrierWhen,unit,enemy);
        const sure = !!action.sure || action === ACTIONS.hit && has(unit,'r6_aim');
        let damage=0,applied=0,contacts=0;
        const hadWall=!!enemy.effects.shield,hadMight=!!enemy.effects.might,hadBuff=hadWall||hadMight;
        const three=order.action==='fin_signature1230'&&active(unit,'r6_star1230');
        const high=enemy.hp*4>=enemy.stats.hp*3;
        for (let hitIndex = 1; hitIndex <= hitCount && enemy.hp > 0; hitIndex++) {
          const hitLabel=action.thirdHitChance ? hitIndex+'撃目　' : '';
          const hit = hitCount > 1 ? {hitIndex,hitCount} : {};
          if (random() < evasionOf(enemy) && !sure) {
            cue('miss',enemy,{...hit,text:enemy.name+'はかわした。'});
            note(hitLabel+enemy.name + 'はかわした。');
            continue;
          }
          if (direct.breakGuard && clearEffects(enemy,['guard'])) {
            note(enemy.name+'の防御を崩した。','note');
            cue('state',enemy,{cleared:true,effects:{...enemy.effects}});
          }
          const purgeNow=direct.purge&&(!action.thirdHitChance||!contacts);
          if(purgeNow&&dawnFruit.has(enemy.fruit)){delete enemy.fruit;cue('expire',enemy,action.thirdHitChance?{beat:hitIndex}:{})}
          if (purgeNow && clearEffects(enemy, action.keepGuard ? purgeExceptGuard : HELPFUL_EFFECTS)) {
            note(enemy.name + 'の強化を打ち消した。', 'note');
            if (action.expanded || action.keepGuard || action.special) cue('state',enemy,{cleared:true,effects:{...enemy.effects},...(action.thirdHitChance?{beat:hitIndex}:{})});
          }
          const critical = random() < (.045 + (has(unit, 'keen') ? .1 : 0)) && !sure;
          contacts++;
          if(has(enemy,'final1236'))charges.set(enemy,Math.min(3,(charges.get(enemy)||0)+1));
          if(has(enemy,'final1239')&&!protectedBy.has(enemy))protectedBy.set(enemy,strike);
          const half=protectedBy.get(enemy)===strike ? .5 : 1;
          // Lock only the guardian multiplier. Other HP thresholds stay live.
          const strikeMove=three?{...direct,high}:direct;
          let rolled = normalHit(half*damageEstimate(unit,enemy,strikeMove,power,battle.turn,protection,heat,critical) *
            (.9 + random() * .2) * (critical ? 1.52 : 1), !critical && shellApplies(enemy,strikeMove));
          if(enemy.fruit){
            const amount=Math.min(rolled,enemy.fruit.hp);
            rolled-=amount;
            delete enemy.fruit;
            cue('absorb',enemy,{amount,...hit});
            note(enemy.name+'の金の実が直撃を '+amount+' 軽減した。','good');
          }
          if(primary)directLoss+=Math.min(enemy.hp,rolled);
          applied += Math.min(enemy.hp,rolled);
          const drain=unit.grandWeapon==='voyager11'?Math.floor(Math.min(enemy.hp,rolled)*.05):0;
          damage += rolled;
          damageUnit(enemy,rolled,{critical,...hit,affinity});
          if(rolled>0 && enemy.hp && enemy.hp*2<=enemy.stats.hp && active(enemy,'star857') && !enemy.bladeSpent){
            enemy.bladeSpent=true;
            note(enemy.name+'の砕輪の魔刃！','good');
            strengthen(enemy,'shield',2);
          }
          if(drain)recover(unit,drain,0,'voyager11');
          devour(unit,enemy);
          if(action.rebate&&!rebated&&directLoss>0){rebated=true;recover(unit,0,action.rebate,'final1241')}
          note(hitLabel+enemy.name + 'に ' + rolled.toLocaleString('ja') + ' ダメージ' +
            (critical ? '・会心！' : affinity === 'weak' ? '・弱点！' : affinity === 'resist' ? '・耐性' : '。'), side ? 'damage' : 'hit');
          if(interrupt())break moves;
        }
        if(!contacts)continue;
        if(primary && action.shieldOff)removeEffects(enemy,['shield'],true);
        if(primary && (action.cleanMight || (action.selfMight&&fraction(unit)<=.5)))removeEffects(enemy,['might'],true);
        if(primary && action.steal&&removeEffects(enemy,['might'],true))strengthen(unit,'might',2);
        if(colossal && applied>0) {
          colossalDamage += applied;
          colossalTargets++;
        }
        // Follow-up traits trigger once for the completed move. Original
        // single strikes use rolled damage; double strikes use actual HP loss.
        if (hitCount > 1) damage = applied;
        landed = true;
        if (enemy.hp && action.kind === 'physical' && has(enemy, 'star829')) {
          if(current(enemy)){
            recover(enemy,0,2,'star829');
            if(once(enemy,'star829'))charged.add(enemy);
          }else enemy.mp = Math.min(enemy.stats.mp, enemy.mp + 2);
        }
        if (enemy.hp && action.el==='ember' && has(enemy,'r6_hearth') && once(enemy,'r6_hearth')) {
          const amount = Math.min(2,enemy.stats.mp-enemy.mp);
          if (amount>0) {
            enemy.mp+=amount;
            cue('mp',enemy,{actor:enemy.key,amount});
            note(enemy.name+'の火渡り！　MPが '+amount+' 回復。','good');
          }
        }
        if (primary && enemy.hp && action===ACTIONS.hit && enemy.effects.shield && has(unit,'r6_siphon') && once(unit,'r6_siphon'))
          cutMp(unit,enemy,2,'r6_siphon');
        if(enemy===target && active(unit,'r6_star1099') && once(unit,'r6_star1099')){
          const drain=Math.min(50,enemy.mp,Math.floor(enemy.stats.mp/10));
          cutMp(unit,enemy,drain,'r6_star1099');
          recover(unit,0,drain,'r6_star1099');
        }
        if (!current(unit) && primary && enemy.hp && !action.all && action.el==='stone' && has(unit,'r6_star1099') && once(unit,'r6_star1099'))
          cutMp(unit,enemy,3,'r6_star1099');
        if (primary && enemy.hp && !action.all && action.kind==='magic' && action.el==='shade' &&
            enemy.effects.might && !current(unit) && has(unit,'r6_star1095') && once(unit,'r6_star1095'))
          clearWithTrait(unit,enemy,['might'],'r6_star1095');
        if (action.el==='tide' && unit.effects.weak && !current(unit) && has(unit,'r6_star1096') && once(unit,'r6_star1096'))
          clearWithTrait(unit,unit,['weak'],'r6_star1096');
        if (action.el==='leaf' && unit.effects.poison && has(unit,'r6_star1098') && once(unit,'r6_star1098'))
          clearWithTrait(unit,unit,['poison'],'r6_star1098');
        const conditionalDrain=action.drainWall28&&hadWall ? .28 :
          action.drainBuff24&&hadBuff ? .24 : action.drainPoison35&&enemy.effects.poison ? .35 : 0;
        if (primary && (action.drain||conditionalDrain)) {
          const rate=drainRate(unit,conditionalDrain?{drain:conditionalDrain}:action);
          const healed=Math.min(unit.stats.hp-unit.hp,Math.floor(applied*rate),
            action.cap10?Math.floor(unit.stats.hp/10):Infinity);
          unit.hp += healed;
          if (healed) cue('heal',unit,{amount:healed});
          if (healed > 0) note(unit.name + 'がHPを ' + healed + ' 吸収した。', 'good');
        }
        if(enemy===target && unit.hp && active(unit,'r6_star1114') && !action.all &&
            !dispels(action)){
          const key=hadWall&&enemy.effects.shield?'shield':hadMight&&enemy.effects.might?'might':null;
          if(key && once(unit,'r6_star1114')){
            const duration=enemy.effects[key];
            removeEffects(enemy,[key],true);
            strengthen(unit,key,duration);
            note(unit.name+'の宝箱の奇襲！　'+labels[key]+'を奪った。','good');
          }
        }
        if(action===ACTIONS.fin_signature1229 && unit.hp*2<=unit.stats.hp)strengthen(unit,'guard',1);
        if(primary && action.stealMP&&enemy.hp){
          const stolen=Math.min(enemy.mp,action.stealMP);
          enemy.mp-=stolen;
          if(stolen)cue('mp',enemy,{amount:-stolen});
          recover(unit,0,stolen,skillId);
        }
        if (primary && action.depleteMp && enemy.hp) {
          const amount = Math.min(enemy.mp,action.depleteMp);
          enemy.mp -= amount;
          if (amount) {
            cue('mp',enemy,{amount:-amount});
            note(enemy.name+'はMPを '+amount+' 失った。','note');
          }
        }
        if (primary && action.book46Dual && enemy.hp) {
          const applied=SkillBooks.rules.dual(random,key=>statusResistance(enemy,key),
            enemy.perks.includes('statusImmune'),enemy.effects.veil);
          for(const status of ['paralysis','poison']){
            const success=applied.includes(status);
            if(success){
              if(status==='paralysis'&&!enemy.effects[status])paralyzed=true;
              afflicted.add(unit);
              enemy.effects[status]=Math.max(EFFECT_TURNS[status],enemy.effects[status]||0);
              note(enemy.name+'に'+AILMENTS[status]+'。','note');
            }else note(enemy.name+'には'+AILMENTS[status]+'が効かなかった。','note');
            cue('state',enemy,{status,success});
          }
        }
        if (primary && action.effect && enemy.hp && !(enemy.effects.paralysis && (action===ACTIONS.signature1054||action===ACTIONS.signature1228))) {
          const resistance = action.effect==='weak'&&active(enemy,'r6_star1096')?0:statusResistance(enemy,action.effect);
          const success=!enemy.perks.includes('statusImmune') && random() < action.rate * resistance && !enemy.effects.veil;
          if (success) {
            if(action.effect==='paralysis'&&!enemy.effects.paralysis)paralyzed=true;
            afflicted.add(unit);
            const duration = EFFECT_TURNS[action.effect] + (action.effect === 'weak' && has(unit, 'star834') ? 1 : 0);
            enemy.effects[action.effect] = Math.max(enemy.effects[action.effect] ?? 0, duration);
            note(enemy.name + 'に' + AILMENTS[action.effect] + '。', 'note');
          } else {
            note(enemy.name+'には'+AILMENTS[action.effect]+'が効かなかった。','note');
          }
          cue('state',enemy,{status:action.effect,success});
        }
        if(primary && action.roar&&enemy.hp){
          const success=!enemy.perks.includes('statusImmune')&&!enemy.effects.veil&&random()<.75*statusResistance(enemy,'weak');
          if(success){afflicted.add(unit);enemy.effects.damp=2;note(enemy.name+'の与ダメージが下がった。','note')}
          cue('state',enemy,{status:'damp',success,effects:{...enemy.effects}});
        }
        if (damage>0 && action.kind === 'physical' && has(enemy, 'thorn')) {
          if(thorns)thorns.push([enemy,damage]);
          else reflectThorns(unit,enemy,damage);
          if(interrupt())break moves;
        }
        if (selfBarrier && unit.hp > 0 && grant(unit,'shield',3)) {
          cue('state',unit,{status:'shield'});
          note(unit.name+'の周囲に結界ができた。','good');
        }
        if (!unit.hp || !damage || action.all || colossal) continue;
        if (has(unit, 'large') && enemy.hp && random() < .2) {
          const repeat = Math.max(1, Math.floor(damage * .45));
          damageUnit(enemy, repeat,action.special?{pursuit:true,echo:'双衝'}:{});
          note('双衝の追撃で ' + repeat + ' ダメージ。', 'hit');
          if(interrupt())break moves;
        }
        if (has(unit, 'giant')) {
          for (const other of alive(opponents).filter(candidate => candidate !== enemy)) {
            damageUnit(other, Math.max(1, Math.floor(damage * .25)),action.special?{pursuit:true,echo:'巨威'}:{});
            if(interrupt())break moves;
          }
          if (opponents.length > 1) note('巨威の衝撃が敵に波及した。', 'hit');
        }
      }
      if(thorns)for(const [enemy,damage] of thorns){
        if(!unit.hp)break;
        reflectThorns(unit,enemy,damage);
        if(interrupt())break moves;
      }
      if(directLoss&&unit.hp&&action.kind==='magic'&&has(unit,'final1238')&&!woven.has(unit)){
        woven.add(unit);
        recover(unit,Math.floor(Math.min(directLoss/4,unit.stats.hp*.12)),20,'final1238');
      }
      if(landed&&unit.hp){
        if(action.speed)strengthen(unit,'haste',2);
        if(action.selfWeak)removeEffects(unit,['weak']);
        if(action.selfPoison)removeEffects(unit,['poison']);
        if(action.oneWeak)removeEffects(lowest(alive(friends)),['weak']);
        if(action.alliesSpeed)for(const f of alive(friends))if(!f.effects.haste)strengthen(f,'haste',2);
        if(paralyzed && active(unit,'r6_star1228') && once(unit,'r6_star1228')){
          for(const f of alive(friends))if(f.effects.haste)strengthen(f,'haste',Math.min(3,f.effects.haste+1));
          note(unit.name+'の鳴管の残響！','good');
        }
        if(action.alliesMight)for(const f of alive(friends))strengthen(f,'might',2);
        if(action.shieldLow&&unit.mp*2<unit.stats.mp)strengthen(unit,'shield',3);
      }
      if (landed && unit.hp && action.el === 'ember' && has(unit, 'star840')) {
        unit.mp = Math.min(unit.stats.mp, unit.mp + 3);
      }
      const pursuitTargets = colossalTargets ? alive(opponents) : [];
      if (pursuitTargets.length) {
        // Average actual HP lost by struck targets, including all direct hits on each.
        const damage = Math.max(1, Math.floor(colossalDamage / (5 * colossalTargets)));
        for (const enemy of pursuitTargets){
          damageUnit(enemy,damage,{pursuit:true});devour(unit,enemy);
          if(interrupt())break moves;
        }
        const text = unit.name + 'の余震！　敵全体に ' + damage.toLocaleString('ja') + ' ダメージ。';
        note(text, side ? 'damage' : 'hit');
        cue('pursuit',null,{text});
      }
      transfer();
    }
    transfer();
    group = null;
    if (ongoing()) {
      for (const unit of new Set(participants.map(row => row.unit))) {
        if (!unit.hp) continue;
        actorKey = unit.key; skillId = 'poison'; moveKind = 'status';
        if (unit.effects.poison) {
          const poison = Math.max(1, Math.ceil(unit.stats.hp * (has(unit,'r6_cinder') ? .06 : .05)));
          damageUnit(unit, poison);
          note(unit.name + 'に毒で ' + poison + ' ダメージ。', 'note');
          if(interrupt())break;
        }
        if (!unit.hp) continue;
        if(active(unit,'r6_star1091')){
          const key=['freeze','paralysis','poison','stun'].find(k=>unit.effects[k]);
          if(key)clearWithTrait(unit,unit,[key],'r6_star1091');
        }
        if(active(unit,'r6_star1096')){
          const hp=afterTheft(unit,Math.min(150,Math.ceil(unit.stats.hp/20)));
          recover(unit,hp,Math.min(15,Math.ceil(unit.stats.mp*3/100)),'r6_star1096');
          note(unit.name+'の大海の揺り籠！','good');
        }
        if(ongoing()&&has(unit,'final1239'))recover(unit,afterTheft(unit,Math.ceil(unit.stats.hp*.08)),0,'final1239');
        if(ongoing()&&has(unit,'final1241'))recover(unit,afterTheft(unit,Math.ceil(unit.stats.hp/10)),Math.ceil(unit.stats.mp/20),'final1241');
        if (has(unit, 'vigor') || (duel && unit===fox)) {
          const before = unit.hp;
          unit.hp += afterTheft(unit,Math.ceil(unit.stats.hp*.03));
          if (unit.hp>before) cue('heal',unit,{skill:'vigor',amount:unit.hp-before});
        }
        if (has(unit, 'renew')) unit.mp = Math.min(unit.stats.mp, unit.mp + 1);
        for (const key of Object.keys(unit.effects)) {
          if (key === 'stun') continue;
          if (key === 'freeze') {
            if (random() < .25) {
              delete unit.effects.freeze;
              cue('state',unit,{status:'freeze',cleared:true});
              note(unit.name + 'の凍結が解けた。', 'good');
            }
            continue;
          }
          if (--unit.effects[key] <= 0) delete unit.effects[key];
        }
      }
    }
    if (ongoing()) {
      for (const [side, team] of teams.entries()) {
        const friends = alive(team);
        const afflictedFoe = teams[1 - side].some(foe =>
          foe.hp > 0 && HARMFUL_EFFECTS.some(effect => foe.effects[effect]));
        for (const owner of friends) {
          if(active(owner,'star831') && (afflicted.has(owner)||afflictedFoe)){
            recover(owner,0,6,'star831');
            note(owner.name+'の欠月の灯芯！','good');
          }
          if (!current(owner) && afflictedFoe && has(owner, 'star831')) owner.mp = Math.min(owner.stats.mp, owner.mp + 3);
          if (!has(owner, 'star830')) continue;
          const target=lowest(current(owner)?friends.filter(u=>!rested.has(u)):friends);
          if (!target || fraction(target) > .5) continue;
          if(current(owner))rested.add(target);
          const amount = afterTheft(target,current(owner)?Math.min(90,Math.ceil(target.stats.hp*6/100)):Math.min(35,Math.ceil(owner.stats.hp*.04)));
          target.hp += amount;
          cue('heal',target,{actor:owner.key,skill:'star830',amount});
          note(owner.name + 'の森灯の休息で' + target.name + 'のHPが ' + amount + ' 回復。', side ? '' : 'good');
        }
      }
    }
    if (ongoing()) for (const team of teams) {
      // Evaluate transfers before changing any MP. At most one donor per recipient.
      const friends = alive(team);
      const donors = friends.filter(u=>(gifts.get(u)||0)<10 && has(u,'r6_share') && u.mp>=2 && u.mp*2>=u.stats.mp);
      if (!donors.length) continue;
      const receivers = friends.filter(u=>u.mp*4<=u.stats.mp)
        .sort((a,b)=>a.mp*b.stats.mp-b.mp*a.stats.mp);
      for (const donor of donors) {
        const target = receivers.shift();
        if (!target) break;
        donor.mp--; target.mp++;
        actorKey = donor.key; skillId='r6_share'; moveKind='status';
        cue('mp',donor,{amount:-1});
        cue('mp',target,{amount:1});
        note(donor.name+'の灯分け！　'+target.name+'にMPを1渡した。','good');
      }
    }
    const recoveryTeam = battle.kind === 'duel' ? teams.flat() : battle.allies;
    for (const unit of interrupt() ? [] : alive(recoveryTeam)) {
      if(unit.grandWeapon==='voyager10')recover(unit,0,Math.ceil(unit.stats.mp*.03),'voyager10');
      if (!unit.recovery) continue;
      unit.hp += afterTheft(unit,Math.ceil(unit.stats.hp * unit.recovery));
      unit.mp = Math.min(unit.stats.mp, unit.mp + Math.ceil(unit.stats.mp * unit.recovery));
    }
    for(const u of teams.flat())if(u.fruit&&(u.hp<=0||u.fruit.expires<=battle.turn)){
      delete u.fruit;
      actorKey=u.key;skillId='r6_star1113';moveKind='status';
      cue('expire',u);
      note(u.name+'の金の実が消えた。','note');
    }
    if (!alive(battle.allies).length) battle.outcome = 'lose';
    else if (duel && !fox.hp) battle.outcome='win';
    else if (!alive(battle.enemies).length) battle.outcome = battle.enemies.every(unit => unit.fled) ? 'enemy-fled' : 'win';
    else {
      const warning=campaignPhase && turnWarning(battle,battle.turn+1);
      if(warning)logEvent(battle,warning,'danger');
      battle.turn++;
    }
  }

  function syncMembers(story, battle) {
    for (const unit of battle.allies) {
      const mon = story.roster.find(member => member.uid === unit.uid);
      if (mon) {
        const maximum = battleStats(mon);
        mon.hp = Math.min(unit.hp,maximum.hp);
        mon.mp = Math.min(unit.mp,maximum.mp);
      }
    }
  }

  const fragmentBonus=(s,b,id)=>b.shadowChart?0:Fragments.effects(fragmentForBattle(s,b.dungeonId))[id]||0;
  // Percentages. Turning off eventXP leaves size scaling and the original boss rate intact.
  const rewardTuning={
    eventXP:true,
    slots:{1:100,2:130,3:160,4:200},
    events:{nest:120,master:120,den:150,elite:200,ancient:120},
    boss:215,goldSpread:10
  };
  const revisedRewards=b=>b.rewardRule===1 && (b.kind==='wild'||b.kind==='boss') && !b.shadowChart;
  function combatExperience(story,battle){
    const boss=battle.kind==='boss', ember=fragmentBonus(story,battle,'ember');
    if(revisedRewards(battle)){
      const {eventXP,events,slots}=rewardTuning;
      const kind=battle.dungeonEvent?.kind;
      const factor=boss?rewardTuning.boss:(eventXP?events[kind]??100:100);
      // Preserve the original all-S expression (including floating point order).
      // For a multiplier change use tenths of an EXP and integer percentages
      // until the final floor, so exact boundaries cannot lose a point.
      if(factor!==(boss?215:100) || battle.enemies.some(e=>Companions.battleSlots(e)!==1)){
        const sum=battle.enemies.reduce((n,e)=>n+
          (110+28*e.lv+40*SPECIES[e.species].rank)*slots[Companions.battleSlots(e)],0);
        return Math.floor(sum*factor*(100+20*ember)/(10*100*100*100));
      }
    }
    return Math.floor(battle.enemies.reduce((sum,enemy)=>
      sum+11+enemy.lv*2.8+SPECIES[enemy.species].rank*4,0)*(boss?2.15:1)*(1+.20*ember));
  }
  function varyGold(base){
    const d=Math.floor(base*rewardTuning.goldSpread/100);
    // A separate draw on settlement never advances combat, drop or recruitment RNG.
    return d ? base+Math.floor(BattleRewards.draw()*(2*d+1))-d : base;
  }
  // Presentation only. Keep the actual per-unit awards out of the save and reward log.
  const xpReceipts=new WeakMap();
  function applyExperience(story, battle, shadowXP=null) {
    const enemyLevel = Math.max(...battle.enemies.map(unit => unit.lv));
    const training=battle.kind==='training';
    const fixed=shadowXP ?? (battle.wildNebula ? BattleRewards.nebula[battle.enemies[0].species].exp : null);
    const xp=fixed ?? SkillBooks.rules.rewards(battle,training ?
      TrainingGround.experience(battle.enemies,battle.training) : combatExperience(story,battle),0).xp;
    const adjust = (amount,lv) => training || battle.wildNebula ? amount : Math.floor(amount*Math.max(.60,1-Math.max(0,enemyLevel-lv-8)*.016));
    const survivors = alive(battle.allies);
    const slots = survivors.reduce((sum,unit)=>sum+Companions.battleSlots(unit),0);
    const share = Math.floor(xp/Math.max(1,slots));
    const shares=survivors.map(unit=>adjust(share,unit.lv));
    const low=Math.min(...shares), high=Math.max(...shares);
    if(low!==high || (slots<=1 && shares.length && low!==xp)){
      xpReceipts.set(battle,{total:xp,rows:survivors.map((unit,i)=>({name:unit.name,amount:shares[i]}))});
    }
    // The live tooltip is ephemeral; keep both totals in the receipt after reload.
    const simple=slots<=1 && shadowXP===null && (!revisedRewards(battle) || low===xp);
    battle.reward.push(simple ? (shares[0] ?? xp)+' EXP' :
      '計'+xp+' EXP・'+(low===high?'各'+high:'配分'+low+'〜'+high)+' EXP');
    for (const [i,unit] of survivors.entries()) {
      const mon=story.roster.find(member => member.uid===unit.uid);
      const ranked=xLevel(unit)>=2;
      if (mon && gainXP(mon,shares[i],ranked)) {
        const previous=unit.stats;
        unit.stats = battleStats(mon,1,ranked);
        // An arena team is detached from the town roster. Carry its deficits
        // across a level-up rather than reading healed town vitals into it.
        unit.hp=battle.streak ? unit.hp+(unit.stats.hp-previous.hp) : mon.hp;
        unit.mp=battle.streak ? unit.mp+(unit.stats.mp-previous.mp) : mon.mp;
        unit.lv=mon.lv;
        const text=unit.name+'がLv.'+mon.lv+'に上がった。';
        logEvent(battle,text,'good');
        battle.reward.push(text);
      }
    }
    const reserve=Math.floor(xp/10), deployed=new Set(battle.allies.map(unit=>unit.uid));
    if (reserve) for (const mon of story.roster) {
      if (!deployed.has(mon.uid)) gainXP(mon,adjust(reserve,mon.lv));
    }
  }

  function payItem(story,battle,id,count) {
    const owned=story.bag[id]||0;
    const received=Math.max(0,Math.min(count,9999-owned));
    if(!received)return;
    story.bag[id]=owned+received;
    battle.reward.push(ITEMS[id].name+' ×'+received);
  }

  function awardGold(story,battle,ledger,gold) {
    const received=ledger?Eldora.add(story,ledger,gold):Math.min(gold,Number.MAX_SAFE_INTEGER-story.gold);
    if(!ledger)story.gold+=received;
    battle.reward.push(received+' G'+(received<gold?'（所持上限）':''));
  }

  function settle(story,battle,random,ledger) {
    if (battle.outcome) delete battle.fullBelly;
    // The optional challenge uses a detached party, like an exhibition match.
    if(battle.shadowChart){
      // step rejects finished turns. Only the live win pays, before the same
      // command commits its item/book receipts. Never sync the detached party.
      if(battle.outcome==='win' && !battle.recipeSettled && RecipeDiscovery.validShadow(story,battle)){
        const foe=battle.enemies[0];
        if(foe.hp===0 && !foe.fled){
          applyExperience(story,battle,Math.floor(11+foe.lv*2.8+SPECIES[foe.species].rank*4)*25);
          awardGold(story,battle,ledger,Math.floor((13+foe.lv*2.8)*.5)*30);
        }
      }
      return;
    }
    if (battle.kind !== 'arena') syncMembers(story,battle);
    // In an old iron run a loss can free a slot for a displaced survivor.
    // Keep the deployed roster in sync with the surviving participants.
    if(battle.allies.some(Companions.formerS) && (story.difficultyId==='iron' ||
       (battle.kind!=='arena' && !activeParty(story).some(m=>m.hp>0)))){
      const byId=new Map(story.roster.map(m=>[m.uid,m]));
      const team=battle.allies.map(u=>byId.get(u.uid)).filter(Boolean);
      if(team.some(u=>u.hp>0))story.party=fitFormation(team).map(u=>u.uid);
    }
    if (battle.outcome==='lose') {
      if (battle.kind==='arena' && story.difficultyId!=='iron') {
        battle.reward.push(battle.royal?'使った道具以外の損失はありません。':battle.streak?'敗退による損失はありません。':'参加費以外の損失はありません。');
        return;
      }
      if(ledger){
        battle.reward.push('今回の稼ぎ −'+ledger.pending.toLocaleString('ja')+' G');ledger.pending=0
      }else{
        const before=story.gold;
        story.gold=Math.floor(before/2);
        battle.reward.push('所持金 −'+(before-story.gold).toLocaleString('ja')+' G');
      }
      if (story.difficultyId!=='normal') {
        for (const id of Object.keys(story.bag)) if (ITEMS[id]?.kind!=='key') delete story.bag[id];
        battle.reward.push('重要品以外の道具を喪失');
      }
    } else if (battle.outcome==='win') {
      if (battle.streak) {
        applyExperience(story,battle);
        Streak.win(story,battle);
        return;
      }
      if (battle.kind === 'arena') { Arena.win(story,battle,random); return; }
      if (battle.wildNebula && (battle.enemies[0].hp || battle.enemies[0].fled)) return;
      applyExperience(story,battle);
      if (battle.kind === 'training') return;
      const baseGold=Math.floor(battle.enemies.reduce((sum,enemy)=>sum+13+enemy.lv*2.8,0)*
        (battle.kind==='boss'?3.9:.5)*(1+.25*fragmentBonus(story,battle,'rock')));
      const gold=battle.eldora?.trap?Eldora.config.bounty:Math.floor(SkillBooks.rules.rewards(battle,0,baseGold).gold*(battle.eldora?.rate||1));
      awardGold(story,battle,ledger,revisedRewards(battle)&&!battle.eldora?.trap?varyGold(gold):gold);
      if (battle.kind==='boss') {
        const guardian=window.OriginalRoutesData?.guardians?.[battle.dungeonId];
        if (guardian && battle.dungeonId>0) {
          const { firstItems, rematchItems, mirrorChance } = guardian;
          const items = battle.firstClear ? firstItems : rematchItems;
          for (const [id, count] of Object.entries(items)) payItem(story,battle,id,count);
          if (!items.mirror && mirrorChance && random()<mirrorChance) payItem(story,battle,'mirror',1);
        } else if(!fragmentForBattle(story,battle.dungeonId) &&
            !window.ObservationRoutes?.forBattleId(battle.dungeonId) &&
            !window.CampaignDungeons?.forBattleId(battle.dungeonId)) {
          payItem(story,battle,'return',1);
          if (battle.firstClear) payItem(story,battle,'salve',2);
        }
      } else if (!['master','ancient'].includes(battle.dungeonEvent?.kind) && random()<.10) {
        const drops=['meat','salve','tonic'];
        payItem(story,battle,drops[Math.floor(random()*drops.length)],1);
      }
      if (battle.kind === 'wild' && !battle.wildNebula) window.Recruitment.settle(story, battle, random);
    } else if (battle.kind==='training' && battle.outcome==='enemy-fled') battle.reward.push('獲得EXPなし');
  }

  function itemEffect(id, unit) {
    const item = ITEMS[id], kind = item.kind;
    let hp = unit.hp, mp = unit.mp, result;
    const effects = {...unit.effects};
    const cleared = [];
    if (kind === 'buff') {
      // The item resolves before initiative. The first tick is at this round's end.
      effects[item.effect] = Math.max(3, effects[item.effect] ?? 0);
      result = buffLabels[item.effect]+'（3ターン）。';
    } else if (kind === 'revive') {
      hp = item.reviveRatio ? Math.max(1,Math.floor(unit.stats.hp * item.reviveRatio)) : 1;
      for (const key of Object.keys(effects)) delete effects[key];
      result = 'HP'+hp+'で復活した。';
    } else if (kind === 'cure') {
      for (const key of item.effects) {
        if (!effects[key]) continue;
        cleared.push(key);
        delete effects[key];
      }
      result = cleared.map(key => AILMENTS[key]).join('・') + 'が治った。';
    } else {
      if (kind !== 'mp') hp = Math.min(unit.stats.hp, hp + Math.ceil(unit.stats.hp * item.value) + (kind === 'heal' ? item.bonus ?? 8 : 0));
      if (kind !== 'heal') mp = Math.min(unit.stats.mp, mp + Math.ceil(unit.stats.mp * item.value) + (kind === 'mp' ? 4 : 0));
      const amounts = [];
      if (hp > unit.hp) amounts.push('HP +' + (hp - unit.hp));
      if (mp > unit.mp) amounts.push('MP +' + (mp - unit.mp));
      result = amounts.join(' ／ ') + '。';
    }
    return {type:'item', target:unit.key, skill:id, kind, hp, mp, effects, cleared,
      amount:hp-unit.hp, mpDelta:mp-unit.mp, text:item.name+'を'+unit.name+'に使った。'+result};
  }

  // The command picker may call this on every redraw. Feeding odds are
  // intentionally not evaluated until the player starts the turn.
  function previewItem(story, battle, reservation = battle?.pendingItem) {
    const id = reservation?.id, target = reservation?.target;
    const reason = itemUseError(story, battle, id);
    if (reason) return {ok:false, reason};
    const item = ITEMS[id];
    if (item.kind === 'meat') {
      const enemy = battle.enemies.find(unit => unit.key === target);
      const error = window.Recruitment.targetError(story, battle, enemy);
      return error ? {ok:false, reason:error} : {ok:true,id,kind:'meat',targets:[target],events:[]};
    }
    if(item.kind==='blast'){
      if(target!=null)return {ok:false,reason:'爆弾は敵全体に使います。'};
      const enemies=alive(battle.enemies);
      if(!enemies.length)return {ok:false,reason:'爆弾を使える敵がいません。'};
      return {ok:true,id,kind:item.kind,targets:enemies.map(unit=>unit.key),events:enemies.map(unit=>{
        const damage=Math.min(unit.hp,item.value);
        return {type:'item',target:unit.key,skill:id,kind:'blast',hp:unit.hp-damage,mp:unit.mp,
          effects:{...unit.effects},amount:-damage,mpDelta:0,text:unit.name+'に爆弾で '+damage+' ダメージ。'};
      })};
    }
    const selected = battle.allies.find(unit => unit.key === target);
    let units;
    if (item.all) {
      if (target != null && !selected) return {ok:false, reason:'対象の仲間を選び直してください。'};
      units = battle.allies.filter(unit => !itemTargetError(item, unit, story.difficultyId));
      if (!units.length) return {ok:false, reason:'この道具を使える仲間がいません。'};
    } else {
      const error = itemTargetError(item, selected, story.difficultyId);
      if (error) return {ok:false, reason:error};
      units = [selected];
    }
    return {ok:true, id, kind:item.kind, targets:units.map(unit => unit.key),
      events:units.map(unit => itemEffect(id, unit))};
  }

  function prepareItem(story, battle, reservation = battle?.pendingItem) {
    const preview = previewItem(story, battle, reservation);
    if (!preview.ok || preview.kind !== 'meat') return preview;
    const draft = battle.pendingItem;
    if (draft?.id !== reservation.id || draft.target !== reservation.target) {
      return {ok:false, reason:'使用する肉と対象を先に予約してください。'};
    }
    const target = battle.enemies.find(unit => unit.key === reservation.target);
    const feed = window.Recruitment.prepare(story, battle, target, preview.id);
    const odds = {chance:100 * feed.rate, previousChance:100 * feed.previousRate,
      chanceLabel:feed.rateLabel, previousChanceLabel:feed.previousLabel};
    const event = Object.freeze({type:'item', kind:'meat', skill:preview.id, target:target.key, ...odds,
      text:target.name+'に'+ITEMS[preview.id].name+'を与えた。勧誘率 '+odds.previousChanceLabel+' → '+odds.chanceLabel+'。'});
    const prepared = {...preview, ...odds, events:[event]};
    preparedThrows.set(prepared, {story, battle, turn:battle.turn, draft, target:target.key, feed, event});
    return prepared;
  }

  function applyReservedItem(story, battle, preview, events) {
    for (const event of preview.events) {
      if (event.kind !== 'meat') {
        const team=event.kind==='blast'?battle.enemies:battle.allies;
        const target = team.find(unit => unit.key === event.target);
        target.hp = event.hp;
        target.mp = event.mp;
        target.effects = {...event.effects};
      }
      events.push(event);
      logEvent(battle, event.text, event.kind==='blast'?'hit':'good');
      if (event.kind==='meat' && event.fullBelly) logEvent(battle,event.fullText,'note');
      if(event.kind==='blast' && event.hp===0){
        logEvent(battle,battle.enemies.find(unit=>unit.key===event.target).name+'は倒れた。','danger');
      }
    }
    if(preview.kind==='blast'){
      if(isDuel(battle)){
        if(!foxFor(battle).hp)battle.outcome='win';
        else triggerAccord(battle,events);
      }else if(!alive(battle.enemies).length)battle.outcome='win';
    }
    story.bag[preview.id]--;
    battle.itemTurn = battle.turn;
    delete battle.pendingItem;
  }

  function step(story,battle,command={type:'round'},ledger=null) {
    if(command.type==='escape'&&Eldora.locked(battle))return {ok:false,advanced:false,events:[],reason:'黄金の呪いで逃げられない。'};
    if(battle?.eldora&&!ledger)return {ok:false,advanced:false,events:[],reason:'探索の記録を確認してください。'};
    const events=[];
    if (!battle || !story || battle.outcome) return {ok:false,advanced:false,events,reason:'戦闘は終了しています。'};
    if (battle.amaterasuSpeechPending)return {ok:false,advanced:false,events,reason:'神巫女の言葉を聞いてください。'};
    if (battle.streak && (command.type!=='round' || Object.keys(command.orders ?? {}).length ||
        battle.pendingItem || !Streak.isCurrent(story,battle))) {
      return {ok:false,advanced:false,events,reason:'勝ち抜きでは現在の試合を作戦に任せて進めます。'};
    }
    if (battle.royal && command.type==='escape')return {ok:false,advanced:false,events,reason:'王の試練からは逃げられません。'};
    if (command.turn !== undefined && command.turn !== battle.turn) {
      return {ok:false,advanced:false,events,reason:'このターンの行動は確定済みです。'};
    }
    if (command.type==='item') {
      const preview = previewItem(story, battle, command);
      if (!preview.ok) return {ok:false,advanced:false,events,reason:preview.reason};
      battle.pendingItem = {id:command.id, target:allItemTargets(ITEMS[command.id]) ? null : command.target};
      return {ok:true,advanced:false,events};
    }
    if (command.type==='cancel-item') {
      delete battle.pendingItem;
      return {ok:true,advanced:false,events};
    }
    if (!['round','escape'].includes(command.type)) return {ok:false,advanced:false,events,reason:'この行動は選べません。'};
    if(!Number.isSafeInteger(battle.turn+1))return {ok:false,advanced:false,events,reason:'ターン数が上限に達しました。以前の記録を確認してください。'};
    if(triggerAccord(battle,events)){
      battle.turn++;
      settle(story,battle,()=>randomDraw(battle),ledger);
      return {ok:true,advanced:true,events};
    }
    const reserved = battle.pendingItem;
    if (Object.hasOwn(command, 'item') && (command.item?.id !== reserved?.id || command.item?.target !== reserved?.target)) {
      return {ok:false,advanced:false,events,reason:'道具の予約が変更されました。もう一度確認してください。'};
    }
    if (reserved) {
      let preview = previewItem(story, battle, reserved);
      if (!preview.ok) return {ok:false,advanced:false,events,reason:preview.reason};
      if (preview.kind === 'meat') {
        const token = command.preparedItem ?? prepareItem(story, battle, reserved);
        const throwData = preparedThrows.get(token);
        if (!throwData || throwData.story !== story || throwData.battle !== battle ||
            throwData.turn !== battle.turn || throwData.draft !== reserved) {
          return {ok:false,advanced:false,events,reason:'肉の予約を選び直してください。'};
        }
        const enemy = battle.enemies.find(unit => unit.key === reserved.target);
        const current = window.Recruitment.prepare(story,battle,enemy,reserved.id);
        if (throwData.target !== reserved.target || throwData.event.skill !== reserved.id ||
            !current || current.feed !== throwData.feed.feed || current.rate !== throwData.feed.rate)
          return {ok:false,advanced:false,events,reason:'肉の予約を選び直してください。'};
        const full = window.Recruitment.commitFeed(battle, reserved.target, current);
        preparedThrows.delete(token);
        const event = full ? {...throwData.event,fullBelly:true,fullText:enemy.name+'はお腹がいっぱいになった！'} : throwData.event;
        preview = {...preview, events:[event]};
      }
      logEvent(battle, battle.turn + 'ターン目', 'round');
      applyReservedItem(story, battle, preview, events);
    }
    const random=()=>randomDraw(battle);
    if (battle.outcome==='win' || battle.amaterasuSpeechPending){
      if(battle.amaterasuSpeechPending)battle.turn++;
      settle(story,battle,random,ledger);
      return {ok:true,advanced:true,events};
    }
    if (command.type==='escape') {
      if (random()<.5) {
        battle.outcome='escape';
        delete battle.fullBelly;
        const lost=!battle.shadowChart && random()<.2?Math.floor((ledger?ledger.pending:story.gold)/10):0;
        if(ledger)ledger.pending-=lost;else story.gold-=lost;
        const text=lost?'逃げる途中で '+lost.toLocaleString('ja')+' G を落とした。':'無事に逃げ切った。';
        if (lost) battle.reward.push((ledger?'今回の稼ぎ −':'所持金 −')+lost.toLocaleString('ja')+' G');
        logEvent(battle,text,lost?'note':'good'); events.push({type:'escape',success:true,text});
        if (!battle.shadowChart && battle.kind !== 'arena') syncMembers(story,battle);
        return {ok:true,advanced:true,events};
      }
      const text='逃げ切れなかった！';
      logEvent(battle,text,'note'); events.push({type:'escape',success:false,text});
    }
    const faint = unit => {
      if (unit.uid && !battle.shadowChart && story.difficultyId==='iron') {
        lose(story,unit.uid,battle.name);
        logEvent(battle,'人生縛り：'+unit.name+'を永久に失った。','danger');
      }
    };
    if (!reserved) logEvent(battle, battle.turn + 'ターン目', 'round');
    const orders = battle.kind === 'arena' && !battle.royal ? {} : command.orders || {};
    resolveRound(battle,orders,random,events,faint,command.type==='escape',story.difficultyId);
    settle(story,battle,random,ledger);
    return {ok:true,advanced:true,events};
  }

  function validUnit(unit,isAlly) {
    if (!unit || typeof unit.name!=='string' || !Number.isInteger(unit.species) || speciesSlots(unit.species) === null ||
        !Number.isInteger(unit.lv) || unit.lv<1 || !Number.isSafeInteger(unit.uid) ||
        (isAlly ? unit.uid<1 || unit.key!=='a'+unit.uid : unit.uid!==0 || !/^e\d+$/.test(unit.key)) ||
        !statNames.every(s=>Number.isSafeInteger(unit.stats?.[s]) && unit.stats[s]>0) ||
        !Number.isInteger(unit.hp) || unit.hp<0 || unit.hp>unit.stats.hp ||
        !Number.isInteger(unit.mp) || unit.mp<0 || unit.mp>unit.stats.mp ||
        !Array.isArray(unit.traits) || !unit.traits.every(s=>typeof s==='string') ||
        !Array.isArray(unit.perks) || !unit.perks.every(s=>typeof s==='string') ||
        !unit.effects || Array.isArray(unit.effects) || typeof unit.effects!=='object' ||
        !Object.values(unit.effects).every(n=>Number.isSafeInteger(n)&&n>0) ||
        typeof unit.tactic!=='string' || !Object.hasOwn(window.BattleData.TACTICS,unit.tactic) ||
        (!isAlly && unit.tactic==='holdFire')) return false;
    if(unit.grandWeapon!==undefined&&(!isAlly||!WEAPONS[unit.grandWeapon]?.grand))return false;
    if(unit.openingWeapon!==undefined && (!isAlly || typeof unit.openingWeapon!=='string' ||
        !WEAPONS[unit.openingWeapon]?.opening))return false;
    if(unit.xRanked!==undefined && (unit.xRanked!==true || !isColossal(unit)))return false;
    if(unit.xAwakened!==undefined && (!isAlly || unit.xAwakened!==true ||
        unit.xRanked!==true || !orbUpgrade(unit,unit.orbTrait)))return false;
    const range=unit.actionRange;
    if (range!=null && !(Array.isArray(range) && range.length===2 && range.every(n=>Number.isInteger(n)&&n>=1&&n<=6) && range[1]>=range[0]))return false;
    return true;
  }

  function restore(raw, story) {
    if (!raw || raw.version!==1 || !['wild','boss','arena','training'].includes(raw.kind) ||
        (raw.dungeonId !== undefined && (['arena','training'].includes(raw.kind) || !validDungeonId(raw.dungeonId,story))) ||
        (raw.royal!==undefined && !Arena.validRoyal(story,raw)) ||
        (raw.streak!==undefined ? !window.Streak?.valid(story,raw) :
          (story?.streak?.run || (raw.kind==='arena' && !raw.royal && !Arena.valid(raw.arena,story)))) ||
        typeof raw.name!=='string' ||
        !Number.isSafeInteger(raw.rng) || raw.rng<0 || raw.rng>0xffffffff ||
        !Number.isSafeInteger(raw.turn) || raw.turn<1 || !Number.isInteger(raw.itemTurn) || raw.itemTurn<0 || raw.itemTurn>raw.turn ||
        !Array.isArray(raw.allies) || !raw.allies.length || !raw.allies.every(u=>validUnit(u,true)) ||
        !Array.isArray(raw.enemies) || !raw.enemies.length || !raw.enemies.every(u=>validUnit(u,false)) ||
        !Array.isArray(raw.log) || !raw.log.every(row=>row && typeof row.text==='string' && typeof row.tone==='string' && Number.isInteger(row.turn)) ||
        !Array.isArray(raw.reward) || !raw.reward.every(text=>typeof text==='string') ||
        ![null,'win','lose','escape','enemy-fled'].includes(raw.outcome)) return null;
    if((raw.rewardRule!==undefined && raw.rewardRule!==1) || !validNebulaSave(raw))return null;
    if((raw.starRules!==undefined && raw.starRules!==24) ||
       raw.enemies.some(u=>u.starRules!==undefined || u.bladeSpent!==undefined) ||
       raw.allies.some(u=>u.starRules!==raw.starRules || (u.bladeSpent!==undefined &&
         (u.bladeSpent!==true || !active(u,'star857')))))return null;
    if(raw.openingTaken!==undefined && (raw.openingTaken!==true || raw.turn!==1 ||
       !castleOwner(raw.allies) || !raw.enemies.some(u=>openingBuffs.some(k=>has(u,'r6_'+k)))))return null;
    const giants=[...raw.allies,...raw.enemies].filter(isColossal);
    if(giants.some(u=>u.xRanked) && giants.some(u=>!u.xRanked))return null;
    if(raw.enemies.some(u=>SPECIES[u.species].finalBook) || !Recruitment.validHunt(raw,story))return null;
    for(const u of [...raw.allies,...raw.enemies]){
      if(u.effects.damp!==undefined && u.effects.damp>2)return null;
      if(u.traits.some(t=>/^final12/.test(t)&&BattleData.TRAITS[t]?.owner!==u.species))return null;
      if(SPECIES[u.species].finalBook&&!u.traits.includes('final'+u.species))return null;
    }
    if(raw.enemies.some(u=>u.orbTrait!==undefined||u.fruit!==undefined))return null;
    // Only between-round state may persist. A round is resolved atomically.
    for(const u of raw.allies)if(u.fruit!==undefined){
      const f=u.fruit;
      if(!f||u.hp<=0||!Number.isSafeInteger(f.hp)||f.hp<1||f.hp>Math.floor(u.stats.hp/5)||
          !Number.isSafeInteger(f.expires)||!(f.expires===raw.turn || (raw.outcome&&f.expires===raw.turn+1)))return null;
    }
    for(const u of raw.allies){
      const own=story?.roster?.find(m=>m.uid===u.uid);
      if(u.orbTrait!==undefined&&!Object.hasOwn(BattleData.TRAITS,u.orbTrait))return null;
      if(own&&(u.orbTrait!==own.awakened?.trait||((u.orbTrait||current(u))&&JSON.stringify(u.traits)!==JSON.stringify(Companions.battleTraits(own,u)))))return null;
    }
    if (raw.kind==='training' ? !window.TrainingGround?.valid(raw.training,story,raw.enemies) ||
        fitFormation(raw.enemies).length!==raw.enemies.length : raw.training!==undefined)return null;
    const dungeonEvent = raw.dungeonEvent === undefined ? null : window.DungeonEventCombat?.readMeta(raw.dungeonEvent);
    if (raw.varyAttackChoices!==undefined && (raw.varyAttackChoices!==true || raw.kind!=='wild' ||
        raw.dungeonEvent!==undefined || !fragmentForBattle(story,raw.dungeonId))) return null;
    if (raw.dungeonEvent !== undefined && (!dungeonEvent || !(story?.arenaWins>=1) ||
        !window.DungeonEventCombat.validBattle(dungeonEvent,raw,undefined,story) ||
        Companions.fitBattle(raw.enemies).length!==raw.enemies.length)) return null;
    if(raw.enemies.some((u,i)=>{
      if(u.nestPlus===undefined)return false;
      const c=fragmentForBattle(story,raw.dungeonId);
      return !c||!['nest','den'].includes(dungeonEvent?.kind)||!Number.isInteger(u.nestPlus)||u.nestPlus<1||
        u.nestPlus!==Fragments.nestPlus(Retune.value(story,c),dungeonEvent.kind,FragmentPoints.random(FragmentPoints.hash(['nest+',dungeonEvent.seed,i])));
    }))return null;
    const units=[...raw.allies,...raw.enemies];
    if (new Set(units.map(u=>u.key)).size!==units.length) return null;
    const liveAllies=alive(raw.allies).length, liveEnemies=alive(raw.enemies).length;
    if (raw.outcome==='lose' ? liveAllies : !liveAllies) return null;
    if(isDuel(raw)){
      const fox=foxFor(raw), attendant=priestessFor(raw);
      if(!fox || !attendant || raw.enemies.length!==2 || fox.stats.hp!==99999 ||
          attendant.stats.hp!==priestessVitals || attendant.stats.mp!==priestessVitals ||
          typeof raw.amaterasuPhase2!=='boolean' || (raw.amaterasuSpeechPending!==undefined &&
            (raw.amaterasuSpeechPending!==true || !raw.amaterasuPhase2 || raw.outcome!==null)) ||
          raw.outcome==='enemy-fled' || (raw.outcome==='win' ? fox.hp!==0 : fox.hp===0) ||
          (raw.outcome===null && !raw.amaterasuPhase2 && fox.hp<duelThreshold))return null;
    }else if(raw.amaterasuPhase2!==undefined || raw.amaterasuSpeechPending!==undefined ||
      (['win','enemy-fled'].includes(raw.outcome) ? liveEnemies : raw.outcome!=='lose' && !liveEnemies))return null;
    const restored = JSON.parse(JSON.stringify(raw));
    if (dungeonEvent) Object.assign(restored,{dungeonEvent,observationHidden:true});
    // A suspended legacy fight keeps an independent copy of the learned moves.
    // Only migrate an exact legacy loadout. Other trees can also confer Pulse.
    for(const u of restored.allies){
      if(!u.perks.includes('r7nmPulse')||u.perks.includes('r7u03Rebirth'))continue;
      const mon=story?.roster?.find(m=>m.uid===u.uid);
      if(!mon?.skills.some(s=>s.id==='r7u03'&&s.points>=196))continue;
      const current=[...perksOf(mon)];
      const legacy=new Set(current.map(k=>k==='r7u03Rebirth'?'r7nmPulse':k));
      if(legacy.size===u.perks.length && new Set(u.perks).size===legacy.size && u.perks.every(k=>legacy.has(k)))u.perks=current;
    }
    const fitted = Companions.fitBattle(restored.allies);
    if (story?.difficultyId === 'iron' && fitted.length !== restored.allies.length) {
      // Fallen iron-mode members leave the roster immediately. In an old
      // overfilled formation their memorials must not displace the survivors
      // who are still in the campaign's restored party.
      const party = new Set(activeParty(story).map(mon => mon.uid));
      const survivors = restored.allies.filter(unit => party.has(unit.uid) && unit.hp > 0);
      const fallen = restored.allies.filter(unit => unit.hp === 0);
      const retained = survivors.length ? new Set(fitFormation([...survivors, ...fallen])) : new Set(fitted);
      restored.allies = restored.allies.filter(unit => retained.has(unit));
    } else {
      restored.allies = fitted;
    }
    const phase=window.CampaignDungeons?.phaseForBattle(restored);
    if(!window.CampaignDungeons?.extraSlot(phase))restored.enemies=Companions.fitBattle(restored.enemies);
    if((restored.campaignPhase!==undefined || (restored.kind==='boss' &&
        window.CampaignDungeons?.forBattleId(restored.dungeonId))) &&
        (!phase || phase.enemies.length!==restored.enemies.length ||
         phase.enemies.some((entry,i)=>entry.species!==restored.enemies[i].species)))return null;
    if(restored.astnokBurst!==undefined &&
        (restored.astnokBurst!==1 || phase?.phaseId!=='end-astnok'))return null;
    if(phase)restored.enemies.forEach((enemy,i)=>applyCampaignLoadout(enemy,phase.enemies[i]));
    if(isDuel(restored)){
      const fox=foxFor(restored);
      fox.actionRange=restored.amaterasuPhase2 ? [3,3] : [2,3];
      fox.statusRateScale=.25;
    }
    if(restored.campaignInterlude!==true || !phase || restored.outcome || restored.turn!==1)
      delete restored.campaignInterlude;
    if(restored.streak){delete restored.fullBelly;return restored;}
    window.Recruitment.normalizeBattle(restored, story);
    // Old saves have no draft. An obsolete draft may reference a party member
    // omitted by formation migration; drop just the draft in that case.
    const pending = restored.pendingItem;
    delete restored.pendingItem;
    if ((restored.kind !== 'arena' || restored.royal) && !restored.outcome && restored.itemTurn !== restored.turn && typeof pending?.id === 'string' && BATTLE_ITEMS.has(ITEMS[pending.id]?.kind)) {
      const group = allItemTargets(ITEMS[pending.id]);
      const meat = ITEMS[pending.id].kind === 'meat';
      const team = meat ? restored.enemies : restored.allies;
      const target = team.find(unit => unit.key === pending.target);
      if (group ? pending.target === null : target && (!meat || !window.Recruitment.targetError(story, restored, target))) {
        restored.pendingItem = {id:pending.id,target:pending.target};
      }
    }
    if (window.Observation) window.Observation.encounter(story,restored);
    else if (story) for (const unit of restored.enemies) window.Companions.observe(story, unit.species);
    return restored;
  }

  // Temporary units only. No battle, rolls, items or turn effects.
  window.FieldHealing=(()=>{
    function team(story){
      const rows=activeParty(story).map((m,i)=>{
        const u=unitFrom(m,'a'+m.uid);
        const ids=new Set(m.skills.flatMap(s=>BattleData.SKILLS[s.id].tiers.filter(t=>t.points<=s.points).map(t=>t.id)));
        const spells=[...ids].filter(id=>{
          const a=ACTIONS[id];
          if((id==='r7u03Rebirth'||id==='r7nmPulse')&&story.difficultyId==='iron')return false;
          return a&&(a.kind==='heal'||a.kind==='revive'||(canTargetAlly(a)&&(a.cleanse||a.partial)));
        });
        return {...u,spells,index:i};
      });
      for(const u of rows)u.label=u.name+(rows.filter(x=>x.name===u.name).length>1?'（'+(u.index+1)+'）':'');
      return rows;
    }
    function eligible(a,t){return a.kind==='revive'?t.hp===0:a.kind==='heal'&&t.hp>0&&t.hp<t.stats.hp}
    function reason(rows,u,a){
      if(!u.hp)return '戦闘不能です。';
      if(!['heal','revive'].includes(a.kind))return '道中で治せる状態異常がありません。';
      if(!rows.some(t=>eligible(a,t)))return a.kind==='revive'?'戦闘不能の仲間がいません。':'回復が必要な仲間がいません。';
      return u.mp<a.mp?'MPが足りません。':'';
    }
    function cast(rows,u,a,target){
      const affected=a.all?rows.filter(t=>t.hp>0):[target];
      const extra=a.extra&&affected.length>=2?affected.reduce((x,y)=>fraction(x)<=fraction(y)?x:y):null;
      u.mp-=a.mp;
      for(const t of affected){
        if(a.kind==='revive')t.hp=Math.max(1,Math.floor(t.stats.hp*a.reviveRatio));
        else{
          t.hp=Math.min(t.stats.hp,t.hp+healingEstimate(u,a,t));
          if(t===extra)t.hp=Math.min(t.stats.hp,t.hp+healingEstimate(u,a,t,.55));
        }
      }
    }
    const goal=(t,full)=>full?t.stats.hp:Math.ceil(t.stats.hp*9/10);
    const lack=(t,full)=>t.hp>0?Math.max(0,goal(t,full)-t.hp):0;
    const missing=(rows,full)=>rows.reduce((n,t)=>n+lack(t,full),0);
    const copy=rows=>rows.map(u=>({...u}));
    // Compare deterministic plans, including cheap finishing casts and rescue of the weakest.
    function plan(start,full,style){
      let rows=copy(start),cost=0;
      while(true){
        const need=rows.filter(t=>lack(t,full)).sort((x,y)=>fraction(x)-fraction(y));
        if(!need.length)break;
        const deficit=missing(rows,full);
        let best=null;
        for(const u of rows)if(u.hp)for(const id of u.spells){
          const a=ACTIONS[id];
          if(a.kind!=='heal'||a.mp>u.mp)continue;
          for(const t of a.all?[need[0]]:need){
            if(style===2&&t!==need[0])continue;
            const next=copy(rows);
            cast(next,next[u.index],a,next[t.index]);
            const gain=deficit-missing(next,full);
            if(gain<=0)continue;
            const value=gain/Math.max(.001,a.mp),risk=fraction(t);
            const score=style===1&&gain===deficit?1e10-a.mp:value;
            if(!best||score>best.score||score===best.score&&risk<best.risk)best={score,risk,next,mp:a.mp};
          }
        }
        if(!best)break;
        cost+=best.mp;rows=best.next;
      }
      return {rows,cost,left:missing(rows,full)};
    }
    function apply(story,{full=false,uid,id,target}={}){
      const before=team(story),alive=before.filter(u=>u.hp);
      const fail=message=>({ok:false,message});
      const none='回復できる仲間がいません。';
      if(!alive.length)return fail(none);
      let after,warning='';
      if(id){
        after=copy(before);
        const u=after.find(x=>x.uid===uid),a=ACTIONS[id],t=after.find(x=>x.uid===target);
        if(!u?.spells.includes(id))return fail(none);
        const why=reason(after,u,a);
        if(why)return fail(why);
        if(!a.all&&(!t||!eligible(a,t)))return fail('この仲間には使えません。');
        cast(after,u,a,t);
      }else{
        const need=missing(before,full);
        if(!need)return fail('すでに十分なHPがあります。');
        if(!alive.some(u=>u.spells.some(k=>ACTIONS[k].kind==='heal')))return fail(none);
        const plans=[0,1,2].map(style=>plan(before,full,style));
        const best=plans.filter(p=>!p.left).sort((x,y)=>x.cost-y.cost)[0]||plans[2];
        after=best.rows;
        if(best.left){
          const short=after.some(u=>u.hp&&u.spells.some(k=>ACTIONS[k].kind==='heal'&&u.mp<ACTIONS[k].mp));
          if(best.left===need)return fail(short?'MPが足りません。':none);
          warning=short?'MPが足りず、全員を回復しきれませんでした。':'全員を回復しきれませんでした。';
        }
      }
      if(!after.some((t,i)=>t.hp>before[i].hp))return fail(none);
      const lines=[warning||(ACTIONS[id]?.kind==='revive'?'仲間を蘇生しました！':'仲間のHPを回復しました！')];
      const party=activeParty(story);
      for(const [i,u] of after.entries()){
        if(u.mp!==before[i].mp)lines.push(u.label+'　MP '+before[i].mp+' → '+u.mp);
        if(u.hp!==before[i].hp)party[i].hp=u.hp;
        if(u.mp!==before[i].mp)party[i].mp=u.mp;
      }
      return {ok:true,message:lines.join('\n')};
    }
    return Object.freeze({team,apply,reason,eligible});
  })();
  window.BattleCore=Object.freeze({xSpread,experienceReceipt:battle=>xpReceipts.get(battle),elementRates,baseAffinity,elementFactor,affinityLabel,create,step,restore,actions,targets,items,previewItem,prepareItem,randomDraw,acknowledgePhase,turnWarning});
})();
