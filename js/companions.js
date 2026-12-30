(() => {
  'use strict';

  const { SPECIES: species, ELEMENTS: elements, TRAITS: traits, TACTICS: tactics, ACTIONS: actions,
    SKILLS: skillTrees, ITEMS: items, WEAPONS: weapons, CAPS: caps, RANKS: ranks, SIZES: sizeNames } = window.BattleData;
  const statKeys = ['hp', 'mp', 'atk', 'def', 'spd', 'wis'];
  const statNames = ['HP', 'MP', '攻撃力', '守備力', '素早さ', '賢さ'];
  const rankXPPercent = [85, 95, 100, 110, 125, 140, 150, 160, 180, 200];
  const supply = Object.freeze({ meat: 4, salve: 4, tonic: 2, return: 2 });
  const safeInt = (value, min = 0, max = Number.MAX_SAFE_INTEGER) =>
    Number.isSafeInteger(value) && value >= min && value <= max;
  const CAPACITY = 4;
  const skillSlotsBySize = Object.freeze([null, 4, 5, 6, 7]);
  const skillVersion = 1;
  const spGrowthVersion = 1;
  const maxGrowthPlus = 99;
  const skillCapacity = size => skillSlotsBySize[slotCost(size)] ?? null;

  function slotCost(size) {
    const slots = typeof size === 'string' ? sizeNames.indexOf(size) : size;
    return safeInt(slots, 1, CAPACITY) ? slots : null;
  }
  const speciesSlots = id => slotCost(species[id]?.size);

  // Preserve formation order. A legacy over-capacity save may have only one
  // conscious member behind a full front row of fallen units. Retain that
  // survivor so loading a settled turn cannot change the battle's outcome.
  function fitFormation(units, costOf = unit => speciesSlots(unit.species)) {
    const fitted = [];
    let remaining = CAPACITY;
    for (const unit of units) {
      const cost = costOf(unit);
      if (cost !== null && cost <= remaining) {
        fitted.push(unit);
        remaining -= cost;
      }
    }
    if (fitted.length === units.length || fitted.some(unit => unit.hp > 0)) return fitted;
    const survivor = units.find(unit => unit.hp > 0 && costOf(unit) !== null);
    if (!survivor) return fitted;
    remaining = CAPACITY - costOf(survivor);
    return units.filter(unit => {
      if (unit === survivor) return true;
      const cost = costOf(unit);
      if (cost === null || cost > remaining) return false;
      remaining -= cost;
      return true;
    });
  }

  // Only battle snapshots carry traits. A pre-R46-21 participant finishes
  // that encounter at its saved cost. The roster always uses the current cost.
  const formerS = u => u?.species===857 && u.traits?.[2]==='small';
  const battleSlots = u => formerS(u) ? 1 : speciesSlots(u.species);
  const fitBattle = team => fitFormation(team,battleSlots);
  function battleTraits(mon,unit){
    const result=traitsOf(mon,unit?.starRules!==24);
    if(mon.species===857 && formerS(unit))result[2]='small';
    return result;
  }
  function activeParty(story, uids = story?.party) {
    if (!Array.isArray(story?.roster) || !Array.isArray(uids)) return [];
    const byUid = new Map(story.roster.map(mon => [mon.uid, mon]));
    return fitFormation([...new Set(uids)].map(uid => byUid.get(uid)).filter(Boolean));
  }
  function partySlots(story) {
    return activeParty(story).reduce((sum, mon) => sum + speciesSlots(mon.species), 0);
  }
  const partyLocations = new WeakMap();
  function bindPartyLocation(story, canChangeHere) {
    if (!story || typeof story!=='object' || typeof canChangeHere!=='function' || partyLocations.has(story)) return false;
    partyLocations.set(story, canChangeHere);
    return true;
  }
  function canArrangeParty(story) {
    if (!Array.isArray(story?.roster)) return false;
    // Only a live campaign has a world; detached previews and test teams do not.
    const canChangeHere = partyLocations.get(story);
    return !canChangeHere || canChangeHere()===true;
  }
  function assignParty(story, uids) {
    if (!Array.isArray(story?.roster) || !Array.isArray(uids) || activeParty(story, uids).length !== uids.length) return false;
    story.party = [...uids];
    return true;
  }
  function setParty(story, uids) {
    return Array.isArray(uids) && uids.length > 0 && canArrangeParty(story) && assignParty(story, uids);
  }
  const starters = Object.freeze([species[1], species[2], species[3]].map(def => Object.freeze({
    id: def.id, name: def.name, label: def.name, elementId: def.element,
    element: elements[def.element].name, description: def.desc,
  })));

  const maxLevel=caps.at(-1)[1];
  const canAllocate=s=>safeInt(s?.nextUid,1) && Number.isSafeInteger(s.nextUid+1);
  const safeStats=stats=>statKeys.every(key=>safeInt(stats?.[key],1));
  function newMonster(uid, id, lv = 1, plus = 0) {
    if (speciesSlots(id) === null || !safeInt(uid) || !safeInt(lv, 1, maxLevel) || !safeInt(plus)) return null;
    const def = species[id];
    const mon = {
      uid, species: def.id, lv, plus, xp: 0, sp: 4, birth: null, swap: null,
      parents: [], origin: null, weapon: null, tactic: def.tactic,
      skills: [...new Set(uid>0 ? BattleData.Signatures.startingSchools(id,def.skills) : def.skills)].map((skillId, index) => ({ id: skillId, points: index ? 0 : 3 })),
    };
    if (uid > 0) {
      mon.favorite = false;
      mon.breedProtected = false;
      mon.sp = cumulativeSP(mon);
      mon.spGrowthVersion = spGrowthVersion;
    }
    const stats = battleStats(mon);
    mon.hp = stats.hp; mon.mp = stats.mp;
    return mon;
  }

  // Only a successful recruitment opts into the new schools. Enemies,
  // gifts, eggs, starters and existing individuals retain their own rules.
  function newRecruit(uid,id,lv=1,plus=0) {
    const mon = newMonster(uid,id,lv,plus);
    if (!mon) return null;
    mon.skills = BattleData.Signatures.startingSchools(id).map((id, i) => ({id, points:i===0 ? 3 : 0}));
    mon.sp = cumulativeSP(mon);
    const stats = battleStats(mon);
    mon.hp = stats.hp; mon.mp = stats.mp;
    return mon;
  }

  function newStarter(id, uid = 1) {
    if (!starters.some(row => row.id === id)) return null;
    const mon = newMonster(uid, id);
    mon.skills[1].points = 4;
    mon.origin = 'audience';
    return mon;
  }

  function enemyMonster(id, lv) {
    const mon = newMonster(0, id, lv);
    if (!mon) return null;
    if (species[id].specialSkill) {
      if (lv <= 7) {
        mon.skills.shift();
        mon.skills[0].points = 3;
      } else {
        mon.skills = [mon.skills[0], mon.skills.at(-1)];
      }
    }
    const enemySP = 4 + (lv - 1) * 2;
    mon.skills.forEach((row, index) => {
      row.points = Math.min(skillTrees[row.id].legacyMax, row.points + Math.floor(enemySP * (index === 0 ? .61 : .39)));
      if (lv <= 7) row.points = Math.min(row.points, 8);
    });
    mon.sp = 0;
    const stats = battleStats(mon);
    mon.hp = stats.hp; mon.mp = stats.mp;
    return mon;
  }

  function perksOf(mon) {
    const perks = new Set(mon.skills.flatMap(row => skillTrees[row.id].tiers
      .filter(tier => tier.points <= row.points).map(tier => tier.id)));
    const perk = weapons[mon.weapon]?.perk;
    if (perk) perks.add(perk);
    return perks;
  }

  // Ally-only defaults. An AI trait stays in its original slot, so a mirror
  // replacing that slot wins. An extra default never becomes a donor trait.
  const actionDefaults={
    802:'ai12',823:'ai12',825:'ai12',828:'ai12',830:'ai12',839:'ai2',840:'ai12',1229:'ai12',
    854:'ai2',855:'ai23',856:'ai2',857:'ai3',1104:'ai2',1106:'ai2',1107:'ai23',1109:'ai23',
    1110:'ai23',1111:'ai3',1112:'ai23',1113:'ai2',
    782:'ai23',800:'ai23',827:'ai23',832:'ai3',833:'ai23',844:'ai3',1231:'ai23',
    1091:'ai34',1094:'ai3',1095:'ai3',1096:'ai3'
  };
  const ranges={ai4:[4,4],ai34:[3,4],ai3:[3,3],ai23:[2,3],ai2:[2,2],ai13:[1,3],ai12:[1,2]};
  const actionKeys=Object.keys(ranges);
  const aiSlot=id=>species[id].traits.findIndex(t=>Object.hasOwn(ranges,t));
  function allyActions(id,ids=traitsOf({species:id})){
    const extra=aiSlot(id)<0 && actionDefaults[id];
    const key=species[id].size===4 ? actionDefaults[id]||species[id].traits[aiSlot(id)] :
      actionKeys.slice(2).find(k=>extra===k||ids.includes(k));
    const [min,max]=ranges[key]||[1,1];
    return {key,min,max,name:traits[key]?.name||'1回行動'};
  }
  function traitsOf(mon,legacy=false) {
    const result = [...species[mon.species].traits];
    const swap = mon.swap;
    if(!legacy && mon.uid!==0){
      const id=mon.species;
      if(actionDefaults[id] && aiSlot(id)>=0)result[aiSlot(id)]=actionDefaults[id];
      if(id===825 && ![swap?.slot===1 && swap.trait,mon.awakened?.trait].some(t=>t==='feral'||t==='r6_rage'))
        result[0]='feral';
    }
    if (swap && [0, 1].includes(swap.slot) && Object.hasOwn(traits, swap.trait) &&
        !traits[swap.trait].size && !traits[swap.trait].owner && !traits[swap.trait].fixed) {
      result[swap.slot] = swap.trait;
      if (result[3] === swap.trait) result[3] = BattleData.summitTrait(species[mon.species].form, result);
    }
    if(mon.awakened)result.push(mon.awakened.trait);
    return result;
  }

  function growthRatio(level) {
    const steps = level - 1;
    // The existing steps * (.60 + .40 * steps / (steps + 16)).
    return [steps * (5 * steps + 48), 5 * (steps + 16)];
  }

  function plusGrowthCurve(mon) {
    if (mon.uid <= 0 || mon.plusGrowthFrom === undefined) return null;
    const plus = Math.min(mon.plus,maxGrowthPlus);
    const [current, currentDenominator] = growthRatio(mon.lv);
    const [start, startDenominator] = growthRatio(mon.plusGrowthFrom);
    const normal = current * startDenominator;
    const earned = normal - start * currentDenominator;
    // 0.002 = 1/500. Only the curve traversed after the saved start level
    // receives the multiplier. Floor once, keeping fractions between levels.
    return [normal * 500 + earned * plus, currentDenominator * startDenominator * 500];
  }

  function inheritedStats(mon, trial) {
    const boost = typeof trial==='number' ? trial : mon.awakened && mon.uid>0 ? StarOrb.factor(mon.species) : 1;
    const def = species[mon.species], birth = mon.birth || def.base;
    const adjusted = plusGrowthCurve(mon);
    if (adjusted) {
      const [curveNumerator, curveDenominator] = adjusted;
      // The monster growth coefficients use hundredths, as does the rank factor.
      return birth.map((value, i) => value + (mon.seedStats?.[i] ?? 0) +
        Math.floor(Math.round(def.growth[i] * 100) * (100 + def.rank) * curveNumerator /
          (10000 * curveDenominator)*boost));
    }
    const levels = mon.lv - 1;
    const growthSteps = levels * (.60 + .40 * levels / (levels + 16));
    const growthBonus = mon.uid > 0 ? 1 + def.rank / 100 : 1;
    return birth.map((value, i) => value + (mon.seedStats?.[i] ?? 0) + Math.floor(def.growth[i] * growthSteps * growthBonus * boost));
  }
  // Awakening promotes only the X combat bonuses, never the species or its rank.
  const xRanks = ['A','S','SS'].map(rank=>ranks.indexOf(rank));
  function xTier(id,awakened=false) {
    if (speciesSlots(id)!==4) return 0;
    if (awakened) return 3;
    const rank=species[id].rank;
    return rank>=xRanks[2]?3:rank>=xRanks[1]?2:rank>=xRanks[0]?1:0;
  }
  // A resumed battle uses the rules it started with, even after the roster is upgraded.
  const xBattleTier=unit=>unit.xRanked===true ? xTier(unit.species,unit.xAwakened===true) : 0;
  const allyText={
    star801:'HP半分以下のほかの味方のHPを回復すると結界を張る。すでに結界中か結界付き回復なら、そのターン防御も付く。',
    star830:'ターン終了時、HP半分以下で残り割合が最低の味方を最大HPの6%回復（最大90）。同じ対象には重ならない。',
    star839:'HP回復技で異常を治すと対象のMPを6回復。毎ターン初回は自分のMPも4回復。',
    r6_star1228:'麻痺した相手への雷ダメージ＋18%。毎ターン初めて麻痺させると、加速中の味方全員の加速を1ターン延長（最大3）。',
    star857:'影魔法は結界の軽減を半分無視。戦闘中一度、直撃でHPが減って半分以下で耐えると次のターン終了まで結界。',
    r6_star1104:'結界中は全体直撃を18%軽減。結界中のほかの味方も10%軽減。強化解除技を除き、同じ効果は重ならない。',
    r6_star1114:'結界か攻撃上昇中の相手への単体攻撃＋16%。毎ターン1回、命中後にその強化を1つ奪う（結界優先）。解除技を除く。',
    star829:'物理を受けて耐えるとMPを2回復。毎ターン1回、そのターンの次の火属性の物理ダメージ＋15%。',
    star831:'異常や能力低下を与えたか、ターン終了時に敵に残っていれば、自分のMPを6回復（毎ターン1回）。',
    r6_star1230:'HPが75%以上の相手に物理ダメージ＋12%。三首の断罪は初撃時の判定が全段に続く。',
    r6_star1091:'HP回復技の回復量＋30%。ターン終了時、自分の凍結・麻痺・毒・ひるみを順に1種治す。',
    r6_star1094:'戦闘開始時に2ターン結界。結界中は物理直撃を30%軽減（結界解除技を除く）。',
    r6_star1095:'生存中、敵の攻撃上昇・結界・加速・異常予防・防御の付与と延長を無効化。毎ターン最初の1つを奪う（味方全体で1回）。',
    r6_star1096:'守備低下を無効化。ターン終了時、最大HPの5%（最大150）と最大MPの3%（最大15）を回復。',
    r6_star1099:'毎ターン最初に攻撃が命中した主対象から、相手の最大MPの10%を吸収（最大50）。',
    r6_star1100:'消費後のMPが半分以上なら光ダメージ＋15%。MP半分未満なら魔法直撃を20%軽減。'
  };
  function traitText(id,trait,awakened=false) {
    if(Object.hasOwn(allyText,trait))return allyText[trait];
    const tier=trait==='colossal'?xTier(id,awakened):0;
    if(!tier)return traits[trait]?.desc;
    return (awakened&&xTier(id)<3?'星昇覚醒で★相当のサイズ特性を発揮。':'')+
      '通常サイズの行動後に動く。攻撃は敵全体に直撃し、実際に与えた平均ダメージの20％で全体に追撃。'+
      (tier>=2?'最大HPが20％、攻撃力と賢さが10％上がる。':'')+
      (tier>=3?'属性ダメージと状態異常を受ける確率を半減。':'');
  }
  // Input is the final unboosted stat line, including gear, skills and encounter scaling.
  function xStats(id,stats,fixedHP=false,awakened=false) {
    if(xTier(id,awakened)<2)return stats;
    return {...stats,hp:fixedHP?stats.hp:stats.hp+Math.floor(stats.hp/5),
      atk:stats.atk+Math.floor(stats.atk/10),wis:stats.wis+Math.floor(stats.wis/10)};
  }
  function battleStats(mon, scale = 1, ranked = true) {
    const values = inheritedStats(mon);
    const perks = perksOf(mon), gear = weapons[mon.weapon]?.stats || {};
    const bonuses = {hp:0, mp:0, atk:0, def:0, spd:0, wis:0};
    // Training has its own limit. It never consumes the legacy skill allowance
    // and it is not included in inheritedStats or the child's birth stats.
    let training;
    for (const row of mon.skills) {
      const tree = skillTrees[row.id];
      const pool = tree.training ? (training ??= {hp:0,mp:0,atk:0,def:0,spd:0,wis:0}) : bonuses;
      for (const tier of tree.tiers) {
        if (tier.points > row.points) break;
        if (tier.origin === 'new' && tier.kind === 'stat') pool[tier.key] += tier.amount;
      }
    }
    const stats = Object.fromEntries(statKeys.map((id, i) => {
      const passive = perks.has(id) ? [18, 12, 8, 8, 8, 8][i] : 0;
      const extra = Math.min(BattleData.SKILL_STAT_CAPS[id], bonuses[id]) +
        (training ? Math.min(BattleData.R7.trainingCaps[id], training[id]) : 0);
      return [id, Math.max(1, Math.floor((values[i] + passive + extra + (gear[id] || 0)) * scale))];
    }));
    return ranked ? xStats(mon.species,stats,false,mon.uid>0&&mon.awakened) : stats;
  }
  function xpRequired(mon) {
    const lv = mon.lv;
    const base = 38 + 7 * lv + Math.floor(lv * lv * .065);
    const growth = 1 + Math.min(.4, Math.max(0, lv - 5) * .04);
    const late = 1 + Math.min(1.2, Math.max(0, lv - 10) * .022 + Math.max(0, lv - 20) * .017);
    return Math.floor(Math.floor(base * growth * late) * rankXPPercent[species[mon.species].rank] / 100);
  }
  function levelCap(mon) {
    let cap = 20;
    for (const [plus, max] of caps) if (mon.plus >= plus) cap = max;
    return Math.max(cap, mon.caughtLevel || 0);
  }
  function cumulativeSP(mon, level = mon.lv) {
    const steps = Math.min(level,caps.at(-1)[1]) - 1;
    const decades = Math.floor(steps / 10);
    // The sum of 3 + floor((level - 1) / 10) over levels 2 through level.
    const growth = 3 * steps + 5 * decades * (decades - 1) + decades * (steps % 10 + 1);
    const schools = Math.min(skillSlotsBySize.at(-1),mon.skills.length + (mon.reserveSkills?.length ?? 0));
    const rank = species[mon.species].rank;
    const plus = Math.min(mon.plus,caps.at(-1)[0]);
    return 4 + growth + Math.trunc(steps * (schools - 4) / 4) +
      Math.floor(steps * rank / 100) + Math.floor(steps * plus / 230);
  }
  function migrateGrowthSP(mon) {
    if (mon.spGrowthVersion === spGrowthVersion) return;
    const assigned = [...mon.skills, ...(mon.reserveSkills ?? [])].reduce((sum, row) => sum + row.points,0);
    const recorded = mon.sp + assigned;
    // A bred child starts at level one with 4 base SP and separate parental
    // grants. Its previous training can be reconstructed without treating those
    // grants as training. For recruits, the actual ledger accounts for joins at
    // higher levels, including the missed five-level bonuses before recruitment.
    const oldTrainingBudget = 4 + 2 * (mon.lv - 1) + Math.floor(mon.lv / 5);
    const innate = mon.origin === 'audience' ? 7 : 3;
    const earned = mon.origin === 'breed' || mon.parents.length
      ? Math.min(recorded,oldTrainingBudget) : Math.max(0,recorded - innate);
    const extra = Math.max(0,cumulativeSP(mon) - earned);
    mon.sp += Math.min(extra, Number.MAX_SAFE_INTEGER - mon.sp);
    mon.spGrowthVersion = spGrowthVersion;
  }
  function gainXP(mon, amount, ranked = true) {
    if (!safeInt(amount) || !mon) return 0;
    const target=mon;
    mon={...target};
    const oldLevel = mon.lv, old = battleStats(mon,1,ranked), cap = levelCap(mon);
    if(!safeStats(old) || !safeInt(cap,1,maxLevel))return 0;
    mon.xp += Math.min(amount,Number.MAX_SAFE_INTEGER-mon.xp);
    while (mon.lv < cap && mon.xp >= xpRequired(mon)) {
      mon.xp -= xpRequired(mon);
      const previousLevel = mon.lv;
      mon.lv++;
      mon.sp += Math.min(cumulativeSP(mon) - cumulativeSP(mon,previousLevel), Number.MAX_SAFE_INTEGER - mon.sp);
    }
    if (mon.lv >= cap) mon.xp = 0;
    if (mon.lv !== oldLevel) {
      if (mon.uid > 0 && mon.plus > 0) mon.plusGrowthFrom ??= oldLevel;
      const after = battleStats(mon,1,ranked);
      if(!safeStats(after))return 0;
      if(mon.hp || xTier(mon.species,mon.awakened)<2)mon.hp = Math.min(after.hp, mon.hp + (after.hp - old.hp));
      mon.mp = Math.min(after.mp, mon.mp + (after.mp - old.mp));
    }
    Object.assign(target,mon);
    return mon.lv - oldLevel;
  }

  function spendSP(story, uid, skillId, amount = 1) {
    const mon = story?.roster.find(row => row.uid === uid);
    const skill = mon?.skills.find(row => row.id === skillId);
    if (!skill || !safeInt(amount, 1) || mon.sp < amount || amount > skillTrees[skillId].max - skill.points) return false;
    const before = battleStats(mon);
    if(!safeStats(battleStats({...mon,skills:mon.skills.map(row=>row===skill?{...row,points:row.points+amount}:row)})))return false;
    skill.points += amount;
    mon.sp -= amount;
    if (mon.hp > 0) {
      const after = battleStats(mon);
      mon.hp += after.hp - before.hp;
      mon.mp += after.mp - before.mp;
    }
    return true;
  }

  // Explicit opt-in only. Opening a prior save never changes the roster.
  function availableSignature(mon) {
    const id=BattleData.Signatures.natives[mon?.species];
    return id && !mon.skills.some(s=>s.id===id) && !mon.reserveSkills?.some(s=>s.id===id) ? id : null;
  }
  function addSignature(story,uid) {
    const mon=story?.roster.find(m=>m.uid===uid),id=availableSignature(mon);
    if(!mon || !id)return false;
    const full=mon.skills.length>=skillCapacity(species[mon.species].size);
    const dest=full?(mon.reserveSkills??=[]):mon.skills;
    dest.push({id,points:0});
    return full?'reserve':'active';
  }
  function swapReserveSkill(story, uid, activeId, reserveId) {
    const mon = story?.roster.find(member => member.uid === uid);
    if (!mon || !Array.isArray(mon.reserveSkills) || activeId === reserveId) return false;
    const ai = mon.skills.findIndex(skill => skill.id === activeId);
    const ri = mon.reserveSkills.findIndex(skill => skill.id === reserveId);
    if (ai < 0 || ri < 0) return false;
    [mon.skills[ai], mon.reserveSkills[ri]] = [mon.reserveSkills[ri], mon.skills[ai]];
    const stats = battleStats(mon);
    if(!safeStats(stats)){
      [mon.skills[ai], mon.reserveSkills[ri]] = [mon.reserveSkills[ri], mon.skills[ai]];
      return false;
    }
    // Changing schools is free; cycling HP/MP passives must not refill either gauge.
    mon.hp = Math.min(mon.hp, stats.hp);
    mon.mp = Math.min(mon.mp, stats.mp);
    return true;
  }

  const xDirect=a=>!a.all && (a.kind==='physical'||a.kind==='magic');
  // The base technique keeps its single-target command. Only the direct hits spread.
  function xFocusEffect(a){
    const remove=a.purge||a.cleanMight||a.shieldOff||a.breakGuard;
    const drain=a.drain||a.drainBuff24||a.drainWall28||a.drainPoison35||a.stealMP;
    if((remove&&drain)||a.steal||a.depleteMp||a.effect||a.book46Dual||a.roar||a.selfMight)return '追加効果';
    return remove?'解除':drain?'吸収':'';
  }
  function xMoveText(a,spread){
    if(!spread)return a.desc;
    const text=(a.desc||'').replace(/敵(?:1体|単体)/g,'敵全体');
    const effect=xFocusEffect(a);
    return (text.includes('敵全体')?'':'敵全体。')+text+(effect?effect+'は選んだ1体のみ。':'');
  }
  function memberMoveText(mon,a){
    return xMoveText(a,xTier(mon?.species,mon?.awakened)>0&&xDirect(a));
  }
  function moveView(id, source,mon) {
    const action = BattleData.moveFor(mon,id);
    return {id, source, name: action.name, description: memberMoveText(mon,action), mp: action.mp, kind: action.kind};
  }

  const specificWardDescriptions = {
    weak:'守備低下を受けにくくなる。', poison:'毒にかかりにくくなる。',
    stun:'ひるみにくくなる。', paralysis:'麻痺しにくくなる。', freeze:'凍結しにくくなる。'
  };
  function passiveView(tier, tree) {
    const [id, key] = tier.id.split(':');
    if (tier.kind === 'element_resist') {
      const element = elements[key].name;
      const stronger = id === 'elemWard' && tree.tiers.some(node => node.id === 'res:' + key);
      return {
        name: stronger ? element + '耐性強化' : tier.label,
        description: element + '属性の攻撃を' + (stronger ? 'さらに' : id === 'elemWard' ? '少し' : '') + '軽減する。'
      };
    }
    if (tier.kind === 'status_resist') {
      return {name:tier.label, description:id === 'statusRes'
        ? '毒や麻痺などの状態異常にかかりにくくなる。' : specificWardDescriptions[key]};
    }
    return {name:tier.label, description:tier.label};
  }

  function skillView(row,mon) {
    const tree = skillTrees[row.id];
    const tiers = tree.tiers.map(tier => {
      const action = tier.kind === 'action' ? BattleData.moveFor(mon,tier.id) : null;
      const text = action ? {name:action.name, description:memberMoveText(mon,action)} : passiveView(tier,tree);
      return {id: tier.id, kind: tier.kind, points: tier.points, learned: row.points >= tier.points,
        ...text, mp: action?.mp ?? null, source: tree.name};
    });
    return {id: row.id, name: tree.name, category: tree.category, unique: tree.unique, points: row.points, max: tree.max, tiers};
  }
  function details(mon) {
    if (!mon || !Object.hasOwn(species, mon.species)) return null;
    const def = species[mon.species];
    const stats = battleStats(mon), required = xpRequired(mon), cap = levelCap(mon);
    const tactic = tactics[mon.tactic], skills = mon.skills.map(row=>skillView(row,mon));
    const moves = [moveView('hit', '基本行動',mon)];
    for (const tree of skills) {
      for (const tier of tree.tiers) {
        if (tier.learned && tier.kind === 'action' && !moves.some(move => move.id === tier.id)) {
          moves.push(moveView(tier.id, tree.name,mon));
        }
      }
    }
    moves.push(moveView('guard', '基本行動',mon));
    return {
      ...(mon.awakened?{awakened:true}:{}),
      availableSignature:availableSignature(mon), uid: mon.uid, speciesId: def.id, name: mon.nickname || def.name, speciesName: def.name,
      description: def.desc, rank: ranks[def.rank], family: def.family, size: sizeNames[def.size],
      slots: speciesSlots(def.id), element: elements[def.element].name, elementId: def.element, level: mon.lv, levelCap: cap,
      plus: mon.plus, xp: mon.xp, xpRequired: required, xpRemaining: mon.lv < cap ? Math.max(0, required - mon.xp) : 0,
      hp: mon.hp, maxHp: stats.hp, mp: mon.mp, maxMp: stats.mp, stats,
      tactic: {id: mon.tactic, name: tactic.name, description: tactic.desc},
      actionName:allyActions(mon.species,traitsOf(mon)).name,
      traits: traitsOf(mon).map(id => ({id, name: traits[id].name, description: traitText(mon.species,id,mon.awakened),
        kind: mon.awakened?.trait===id?'継承':traits[id].owner ? '固有特性' : traits[id].size ? 'サイズ特性' : traits[id].fixed ? '固定特性' : '通常特性'})),
      skills, skillCapacity: skillCapacity(def.size), reserveSkills: (mon.reserveSkills || []).map(row=>skillView(row,mon)), moves, sp: mon.sp, weapon: mon.weapon ? { id: mon.weapon, name: weapons[mon.weapon].name,
        description: weapons[mon.weapon].effect || Object.entries(weapons[mon.weapon].stats).map(([key, value]) =>
          statNames[statKeys.indexOf(key)] + ' +' + value).join(' ／ ') } : null, parents: [...mon.parents],
      growthSpecialties: def.specialties.map(index => statNames[index]),
    };
  }

  function preview(id) {
    return Object.hasOwn(species, id) ? details(newStarter(id)) : null;
  }
  function members(story) {
    return activeParty(story).map(details);
  }
  function inventory(story) {
    return Object.entries(items).filter(([id]) => (story?.bag[id] || 0) > 0).map(([id, item]) => ({
      id, name: item.name, description: item.desc, icon: item.icon, count: story.bag[id], kind: item.kind,
    }));
  }

  function emptyParty() {
    return { skillVersion, roster: [], party: [], nextUid: 1, weapons: {}, losses: [], starterLost: false,
      starterUid: null, breedingHistory: [], observed: [], owned: [] };
  }
  function observe(story, speciesId, acquired = false) {
    const observed = story.observed ??= [];
    if (!observed.includes(speciesId)) observed.push(speciesId);
    if (acquired) {
      const owned = story.owned ??= [];
      if (!owned.includes(speciesId)) owned.push(speciesId);
    }
  }
  function grant(story, id) {
    if (!canAllocate(story) || story.starterId !== null || story.roster.some(mon => mon.origin === 'audience')) return false;
    const mon = newStarter(id, story.nextUid);
    if (!mon) return false;
    const bag = { ...story.bag };
    for (const [item, count] of Object.entries(supply)) bag[item] = Math.min(9999, (bag[item] || 0) + count);
    const party = activeParty(story).map(member => member.uid);
    Object.assign(story, { starterId: id, starterUid: mon.uid, bag, nextUid: mon.uid + 1, roster: [...story.roster, mon], party });
    observe(story, id, true);
    assignParty(story, [...party, mon.uid]);
    return true;
  }

  function lose(story, uid, place = '苔灯りの坑道') {
    if (story.difficultyId !== 'iron') return false;
    const mon = story.roster.find(member => member.uid === uid);
    if (!mon) return false;
    const record = { uid, species: mon.species, place, origin: mon.origin };
    if (mon.nickname) record.nickname = mon.nickname;
    story.roster = story.roster.filter(member => member !== mon);
    story.party = activeParty(story).map(member => member.uid);
    story.losses = [...(story.losses || []), record].slice(-60);
    if (mon.origin === 'audience') story.starterLost = true;
    return true;
  }

  function rescue(story) {
    if (!story?.starterId || story.roster.length || !canAllocate(story)) return null;
    const mon = newMonster(story.nextUid, 4, 1);
    mon.origin = 'lighthouse';
    story.nextUid++;
    story.roster.push(mon);
    observe(story, mon.species, true);
    assignParty(story, [mon.uid]);
    story.bag.return = Math.min(9999, (story.bag.return || 0) + 1);
    story.bag.salve = Math.min(9999, (story.bag.salve || 0) + 2);
    return mon;
  }

  function validMember(mon, legacy) {
    if (!mon || !safeInt(mon.uid, 1) || !safeInt(mon.species, 1) || speciesSlots(mon.species) === null) return false;
    if (mon.awakened!==undefined && !StarOrb.valid(mon)) return false;
    if ((mon.favorite !== undefined && typeof mon.favorite !== 'boolean') ||
        (mon.breedProtected !== undefined && typeof mon.breedProtected !== 'boolean')) return false;
    if (mon.caughtLevel!==undefined && !safeInt(mon.caughtLevel,1,maxLevel))return false;
    if (!safeInt(mon.plus) || !safeInt(mon.lv, 1, levelCap(mon)) || !safeInt(mon.xp) || !safeInt(mon.sp)) return false;
    if (mon.spGrowthVersion !== undefined && mon.spGrowthVersion !== spGrowthVersion) return false;
    if (mon.plusGrowthFrom !== undefined && (mon.plus === 0 || !safeInt(mon.plusGrowthFrom, 1, mon.lv - 1))) return false;
    if (!Object.hasOwn(tactics, mon.tactic) || !Array.isArray(mon.skills) || !mon.skills.length) return false;
    const reserve = mon.reserveSkills ?? [];
    const capacity = skillCapacity(species[mon.species].size);
    if (!Array.isArray(reserve) || (legacy ? reserve.length > 0 : mon.skills.length > capacity)) return false;
    const rows = mon.skills.concat(reserve);
    if (new Set(rows.map(row => row?.id)).size !== rows.length || !rows.every(row =>
      row && typeof row.id === 'string' && Object.hasOwn(skillTrees, row.id) &&
      safeInt(row.points, 0, legacy ? skillTrees[row.id].legacyMax : skillTrees[row.id].max))) return false;
    const sixStats = list => Array.isArray(list) && list.length === 6 && list.every(value => safeInt(value));
    if ((mon.birth != null && !sixStats(mon.birth)) || (mon.seedStats != null && !sixStats(mon.seedStats))) return false;
    const stats = battleStats(mon);
    return safeStats(stats) && safeInt(mon.hp, 0, stats.hp) && safeInt(mon.mp, 0, stats.mp) &&
      Array.isArray(mon.parents) && mon.parents.every(uid => safeInt(uid, 1)) && (mon.weapon === null || Object.hasOwn(weapons, mon.weapon));
  }
  function restoreSkillTransfer(transfer, record) {
    const native = transfer?.native;
    // History is immutable even after the child is consumed. Match the
    // recorded rules of its birth instead of re-deriving them on load.
    const version=transfer?.version, id=record.child.species;
    const schools = version===1 ? species[id].skills : version===2 ? BattleData.R7.roster[id] :
      version===3 && BattleData.Signatures.natives[id] ? BattleData.Signatures.startingSchools(id) : null;
    if (!schools || !native || native.id !== schools[0] ||
        !safeInt(native.minimum, 0, skillTrees[native.id].max) ||
        !Array.isArray(transfer.from) || transfer.from.length !== 2) return null;
    for (const [index, grant] of transfer.from.entries()) {
      if (grant === null) continue;
      if (!grant || grant.parentUid !== record.parents[index].uid || !Object.hasOwn(skillTrees, grant.id) ||
          !skillTrees[grant.id].unique || !safeInt(grant.parentSP, 0, skillTrees[grant.id].max) ||
          !safeInt(grant.ratePercent, 0, 100)) return null;
    }
    if (transfer.request !== undefined && (typeof transfer.request !== 'string' || transfer.request.length > 2048)) return null;
    return {version, ...(transfer.request !== undefined ? {request:transfer.request} : {}),
      native: {id: native.id, minimum: native.minimum},
      from: transfer.from.map(grant => grant && ({parentUid: grant.parentUid, id: grant.id,
        parentSP: grant.parentSP, ratePercent: grant.ratePercent}))};
  }
  function restoreBreedingHistory(raw, nextUid) {
    const valid = row => row && safeInt(row.uid, 1, nextUid - 1) && safeInt(row.species, 1) &&
      Object.hasOwn(species, row.species) && safeInt(row.lv, 1, 99) && safeInt(row.plus);
    const snapshot = row => ({uid: row.uid, species: row.species, lv: row.lv, plus: row.plus,
      ...(typeof row.nickname === 'string' && row.nickname ? {nickname: row.nickname} : {})});
    const result = [], recorded = new Set();
    const routeTags = ['rank1', 'rank2', 'body', 'special', 'orb'];
    for (const row of Array.isArray(raw) ? raw : []) {
      if (!valid(row?.child) || row.child.lv !== 1 || recorded.has(row.child.uid) ||
          !Array.isArray(row.parents) || row.parents.length !== 2 || !row.parents.every(valid)) continue;
      const [a, b] = row.parents;
      if (a.uid === b.uid || a.uid >= row.child.uid || b.uid >= row.child.uid) continue;
      const record = {child: snapshot(row.child), parents: row.parents.map(snapshot), special: row.special === true};
      // Earlier saves stored only the original special flag. Preserve the
      // actual route labels, when recorded, without inferring other routes.
      if (Array.isArray(row.tags)) {
        const tags = routeTags.filter(tag => row.tags.includes(tag));
        if (tags.length) record.tags = tags;
      }
      if (routeTags.includes(row.source) && (!record.tags || record.tags.includes(row.source))) record.source = row.source;
      if (row.skillTransfer !== undefined) {
        record.skillTransfer = restoreSkillTransfer(row.skillTransfer, record);
        if (!record.skillTransfer) return null;
      }
      result.push(record);
      recorded.add(row.child.uid);
    }
    return result;
  }
  function restoreParty(story) {
    if (story.version === 1 && !Object.hasOwn(story, 'roster')) {
      // Phase two saved the receipt and bag but didn't have a roster. Rebuild
      // the already received individual without paying the reward a second time.
      const party = emptyParty();
      if (story.starterId !== null) {
        const starter = newStarter(story.starterId);
        party.roster = [starter]; party.party = [starter.uid]; party.nextUid = starter.uid + 1;
        party.starterUid = starter.uid;
        observe(party, starter.species, true);
      }
      return party;
    }
    const legacy = story.skillVersion === undefined;
    if (!legacy && story.skillVersion !== skillVersion) return null;
    if (!Array.isArray(story.roster) || !story.roster.every(mon => validMember(mon, legacy)) || !Array.isArray(story.party) ||
        !safeInt(story.nextUid, 1) || !story.weapons || typeof story.weapons !== 'object' || Array.isArray(story.weapons)) return null;
    const ids = new Set(story.roster.map(mon => mon.uid));
    if (ids.size !== story.roster.length || story.roster.some(mon => mon.uid >= story.nextUid) ||
        new Set(story.party).size !== story.party.length || !story.party.every(id => ids.has(id))) return null;
    if (!Object.entries(story.weapons).every(([id, count]) => Object.hasOwn(weapons, id) && safeInt(count, 0, 9999))) return null;
    const losses = story.losses ?? [];
    if (!Array.isArray(losses) || losses.length > 60 ||
        !losses.every(row => row && safeInt(row.uid, 1, story.nextUid - 1) && !ids.has(row.uid) &&
          Object.hasOwn(species, row.species) && typeof row.place === 'string') ||
        (story.difficultyId !== 'iron' && losses.length)) return null;
    const starterLost = story.starterLost ?? false;
    if (typeof starterLost !== 'boolean' || (starterLost && (story.difficultyId !== 'iron' || !story.starterId))) return null;
    const gifts = story.roster.filter(mon => mon.origin === 'audience');
    const breedingHistory = restoreBreedingHistory(story.breedingHistory, story.nextUid);
    if (!breedingHistory) return null;
    const crystals=new Map(breedingHistory.filter(r=>r.source==='orb').map(r=>[r.child.uid,r]));
    for(const mon of story.roster){
      const r=crystals.get(mon.uid);
      if(!r&&!mon.awakened)continue;
      if(!r||!mon.awakened||r.child.species!==mon.species||mon.parents.length!==2||
        !r.parents.every((p,i)=>p.uid===mon.parents[i])||
        !r.parents.some((p,i)=>p.species===mon.species&&r.parents[1-i].species===mon.awakened.donor))return null;
    }
    const starterUid = story.starterUid ?? gifts[0]?.uid ?? losses.find(row => row.origin === 'audience')?.uid ??
      (story.starterId === null ? null : 1);
    if (story.starterId === null ? starterUid !== null : !safeInt(starterUid, 1, story.nextUid - 1)) return null;
    const starterBred = breedingHistory.some(row => row.parents.some(parent =>
      parent.uid === starterUid && parent.species === story.starterId));
    if (story.starterId === null || starterLost || starterBred) {
      if (gifts.length) return null;
    } else if (gifts.length !== 1 || gifts[0].species !== story.starterId || gifts[0].uid !== starterUid) return null;
    // Older saves recorded individuals and iron-mode losses, but no discovery lists.
    // Recover documented ownership only, including parents no longer in the roster.
    const validIds = ids => Array.isArray(ids) ? ids.filter(id => safeInt(id, 1) && Object.hasOwn(species, id)) : [];
    const owned = new Set(validIds(story.owned));
    if (story.starterId !== null) owned.add(story.starterId);
    for (const mon of [...story.roster, ...losses]) owned.add(mon.species);
    for (const row of breedingHistory) {
      for (const parent of row.parents) owned.add(parent.species);
      owned.add(row.child.species);
    }
    const roster = JSON.parse(JSON.stringify(story.roster));
    if (legacy) {
      for (const mon of roster) {
        const capacity = skillCapacity(species[mon.species].size);
        if (mon.skills.length <= capacity) continue;
        mon.reserveSkills = mon.skills.splice(capacity);
        const stats = battleStats(mon);
        mon.hp = Math.min(mon.hp, stats.hp);
        mon.mp = Math.min(mon.mp, stats.mp);
      }
    }
    for (const mon of roster) {
      // Individual flags are never looked up by species or inherited.
      mon.favorite ??= false;
      mon.breedProtected ??= false;
      migrateGrowthSP(mon);
    }
    return { skillVersion, roster, party: activeParty(story).map(mon => mon.uid), nextUid: story.nextUid,
      weapons: { ...story.weapons }, losses: losses.map(row => ({...row})), starterLost, starterUid, breedingHistory,
      owned: [...owned], observed: [...new Set([...validIds(story.observed), ...owned])] };
  }

  window.Companions = Object.freeze({ CAPACITY, maxLevel, canAllocate, safeStats, slotCost, speciesSlots, xTier, xBattleTier, xStats, traitText, xDirect, xFocusEffect, xMoveText, skillCapacity, addSignature, swapReserveSkill, fitFormation, fitBattle, battleSlots, battleTraits, formerS, activeParty, partySlots, setParty,
    bindPartyLocation, canArrangeParty,
    starters, starterBag: supply, preview, skillView, details, members, inventory,
    emptyParty, restoreParty, observe, grant, newMonster, newRecruit, enemyMonster, inheritedStats, statsOf: battleStats, battleStats,
    perksOf, traitsOf, allyActions, xpRequired, levelCap, cumulativeSP, gainXP, spendSP, lose, rescue });
})();
