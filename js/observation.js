// A sighting records an encounter. Only acquisition identifies the species.
window.Observation = (() => {
  'use strict';
  const {SPECIES,RANKS,SIZES,ELEMENTS,TRAITS,SKILLS}=BattleData;
  const star=RANKS.indexOf('★');
  const streakPrizes=new Set([1102,1103]);
  const stats=['hp','mp','atk','def','spd','wis'];
  const statNames=['HP','MP','攻撃力','守備力','素早さ','賢さ'];
  const validIds=ids=>Array.isArray(ids)?ids.filter(id=>Number.isSafeInteger(id) && Object.hasOwn(SPECIES,id)):[];

  function evidence(story) {
    const owned=new Set(validIds(story?.owned));
    const held=new Set(validIds(story?.roster?.map(mon=>mon.species)));
    for(const id of held)owned.add(id);
    const observed=new Set([...validIds(story?.observed),...owned]);
    // No preview or imported sighting may identify an unclaimed trophy.
    for(const id of streakPrizes)if(!owned.has(id))observed.delete(id);
    const ranks=new Set([...owned].map(id=>SPECIES[id].rank));
    return {owned,held,observed,ranks};
  }

  function restoreSightings(raw,party) {
    if(!Array.isArray(raw.observationSightings))return {};
    const recorded=new Set(party.observed);
    return {observationSightings:[...new Set(validIds(raw.observationSightings).filter(id=>recorded.has(id)))]};
  }

  function isOrdinaryBattle(battle) {
    return battle?.kind==='wild' && battle.name==='野生の魔物' && battle.observationHidden!==true;
  }

  function restoreHabitats(raw,party,fragmentState) {
    const source=raw.observationHabitats;
    if(!source || typeof source!=='object' || Array.isArray(source))return {};
    const habitats={};
    for(const id of party.observed){
      if(!Array.isArray(source[id]))continue;
      const routes=[...new Set(source[id].filter(key=>typeof key==='string' && (window.DungeonRoutes?.get(key,fragmentState)||fragmentState?.fragments?.routes?.some(r=>r.id===key))))];
      if(routes.length)habitats[id]=routes;
    }
    return Object.keys(habitats).length?{observationHabitats:habitats}:{};
  }

  function recordHabitat(story,battle,routeId) {
    if(!story || !window.DungeonRoutes?.get(routeId,story) || !(isOrdinaryBattle(battle) || battle.kind==='boss'))return;
    const habitats=story.observationHabitats ??= {};
    for(const {species:id} of battle.enemies){
      const places=habitats[id] ??= [];
      if(!places.includes(routeId))places.push(routeId);
    }
  }

  function habitatNames(story,id) {
    return (story?.observationHabitats?.[id] ?? []).flatMap(key=>{
      const route=window.DungeonRoutes?.get(key,story);
      const chart=story?.fragments?.routes.find(r=>r.id===key);
      if(chart)return [Fragments.chartNumber(chart)+' '+Fragments.displayName(chart)+(Retune.gone(story,key)?'（分解済み）':'')];
      return route && (route.unlocked(story) || route.cleared(story))?[route.name]:[];
    });
  }

  function encounter(story,battle) {
    if(!story)return;
    const ordinary=isOrdinaryBattle(battle);
    if(!ordinary && !Array.isArray(story.observationSightings)){
      const old=evidence(story).observed;
      if(battle.enemies.some(unit=>!old.has(unit.species)))story.observationSightings=[...old];
    }
    for(const {species:id} of battle.enemies){
      Companions.observe(story,id);
      if(ordinary && Array.isArray(story.observationSightings) && !story.observationSightings.includes(id)){
        story.observationSightings.push(id);
      }
    }
  }

  function row(def,data) {
    const owned=data.owned.has(def.id);
    const record={id:def.id,name:def.name,rank:null,rankIndex:null,owned,held:data.held.has(def.id)};
    if(!owned)return record;
    return {...record,family:def.family,size:SIZES[def.size],sizeIndex:def.size,
      element:ELEMENTS[def.element].name,elementId:def.element,rank:RANKS[def.rank],rankIndex:def.rank};
  }

  function entries(story) {
    const data=evidence(story);
    return [...data.observed].map(id=>row(SPECIES[id],data));
  }

  function detail(story,id) {
    const data=evidence(story);
    if(!data.observed.has(id))return null;
    const def=SPECIES[id],result={...row(def,data),habitats:habitatNames(story,id)};
    if(!result.owned)return result;
    return {...result,description:def.desc,
      stats:Object.fromEntries(stats.map((key,index)=>[key,def.base[index]])),
      traits:def.traits.map(id=>TRAITS[id]).filter(Boolean).map(trait=>({name:trait.name,description:trait.desc})),
      aptitude:def.specialties.map(index=>statNames[index]),
      resistance:def.resistance?ELEMENTS[def.resistance]?.name:null,
      initialSkills:BattleData.Signatures.startingSchools(id).map(id=>SKILLS[id]?.name).filter(Boolean),
      acquisition:streakPrizes.has(def.id)?'勝ち抜き初回報酬':def.id===1101?'専用卵':def.rewardOnly?'観測帖報酬':
        (def.specialOnly || def.rank===star) ? (def.id>1103 && !BattleData.RECIPES.some(row=>row[2]===def.id)?'入手方法未設定':'特殊配合'):
        def.scout?'勧誘可能':'配合で獲得'};
  }

  function progress(story) {
    const data=evidence(story);
    return {seen:data.observed.size,owned:data.owned.size};
  }

  const isRankVisible=(story,rank)=>evidence(story).ranks.has(rank);
  const visibleRanks=story=>{
    const {ranks}=evidence(story);
    return RANKS.filter((_,rank)=>ranks.has(rank));
  };
  const skillCategory=(story,category)=>category?.startsWith('★') && !isRankVisible(story,star)
    ? '固有スキル' : category;
  return Object.freeze({entries,detail,progress,restoreSightings,restoreHabitats,recordHabitat,encounter,isOrdinaryBattle,
    isRankVisible,rankIsVisible:isRankVisible,visibleRanks,skillCategory,
    hasOwned:(story,id)=>evidence(story).owned.has(id)});
})();

window.ObservationRewards = (() => {
  'use strict';
  const {SPECIES,ITEMS,WEAPONS}=BattleData;
  const seeds=count=>Object.fromEntries(Array.from({length:6},(_,i)=>['statSeed'+i,count]));
  // Seimyaku v152: the two rewards involving the retired kin orb retain their
  // other contents. The species are already in II's unchanged catalogue.
  const table={
    10:{items:{meat:5}}, 30:{species:778}, 50:{items:{steak:5}}, 70:{species:779},
    100:{items:{prime:5,mirror:1}}, 150:{species:780}, 200:{species:808},
    250:{items:seeds(3)}, 300:{species:809}, 350:{species:845},
    400:{items:seeds(10),weapons:{guardianBlade:1}}, 500:{species:846},
    550:{items:{transcendentElixir:1}}, 600:{species:847},
    650:{items:{transcendentElixir:3},weapons:{stardustGreatsword:1}}
  };
  const steps=Object.keys(table).map(Number);
  const blocked=Object.freeze({claimed:'受け取り済みです。',locked:'まだ条件を満たしていません。',
    rosterFull:'預かり所の収容枠に空きがありません。',bagFull:'道具か武器が所持上限に達します。',
    notInTown:'街で受け取れます。'});

  function restoreClaims(raw) {
    const valid=Array.isArray(raw.observationClaims)?steps.filter(step=>raw.observationClaims.includes(step)):[];
    return valid.length?{observationClaims:valid}:{};
  }

  function status(story,count,canClaim,owned) {
    if(!Number.isSafeInteger(count) || !Object.hasOwn(table,count) || !story)return 'locked';
    if(story.observationClaims?.includes(count))return 'claimed';
    if(owned<count)return 'locked';
    if(!canClaim || !story.flags?.audienceComplete)return 'notInTown';
    const prize=table[count];
    if(prize.species && (story.roster.length>=TownEconomy.capacity(story) ||
      !Number.isSafeInteger(story.nextUid+1)))return 'rosterFull';
    for(const [id,amount] of Object.entries(prize.items ?? {}))if((story.bag[id] ?? 0)+amount>9999)return 'bagFull';
    for(const [id,amount] of Object.entries(prize.weapons ?? {}))if((story.weapons[id] ?? 0)+amount>9999)return 'bagFull';
    return 'ready';
  }

  function list(story,canClaim=false) {
    const owned=Observation.progress(story).owned,next=steps.find(step=>step>owned);
    return steps.filter(step=>step<=owned || step===next || story?.observationClaims?.includes(step)).map(count=>{
      const state=status(story,count,canClaim,owned),prize=table[count];
      const concealed=count>owned || (prize.species &&
        (state!=='claimed' || !Observation.hasOwned(story,prize.species)));
      const contents=concealed?[]:[
        ...(prize.species?[SPECIES[prize.species].name]:[]),
        ...Object.entries(prize.items ?? {}).map(([id,amount])=>ITEMS[id].name+' ×'+amount),
        ...Object.entries(prize.weapons ?? {}).map(([id,amount])=>WEAPONS[id].name+' ×'+amount)
      ];
      return {count,state,name:contents.join(' ／ ') || '報酬未公開',description:blocked[state] ?? ''};
    });
  }

  function claim(story,count,canClaim=false) {
    const state=status(story,count,canClaim,Observation.progress(story).owned);
    if(state!=='ready')return {ok:false,message:blocked[state]};
    const prize=table[count];
    const mon=prize.species?Companions.newMonster(story.nextUid,prize.species):null;
    if(prize.species && !mon)return {ok:false,message:'報酬の仲間を追加できませんでした。'};
    for(const [id,amount] of Object.entries(prize.items ?? {}))story.bag[id]=(story.bag[id] ?? 0)+amount;
    for(const [id,amount] of Object.entries(prize.weapons ?? {}))story.weapons[id]=(story.weapons[id] ?? 0)+amount;
    if(mon){
      mon.origin='observation';
      story.nextUid++;
      story.roster.push(mon);
      Companions.observe(story,mon.species,true);
    }
    (story.observationClaims ??= []).push(count);
    return {ok:true,message:mon?SPECIES[mon.species].name+'が預かり所に加わった！':count+'種の観測報酬を受け取った！'};
  }

  return Object.freeze({list,claim,restoreClaims});
})();
