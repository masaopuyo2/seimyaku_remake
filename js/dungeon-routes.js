// The Star Cave carries forward the first game's progression and boss scaling.
window.StarCaveData = (() => {
  'use strict';

  const {SPECIES}=BattleData;
  const routeId='star-cave';
  const sourceId=29;
  const lastFloor=100;
  const bossInterval=10;
  const level=65;
  const levelSpan=34;
  const midHp=Object.freeze([20000,24000,28000,32000,37000,42000,48000,55000,64000]);
  const unit=(id,tactic,moves)=>({id,tactic,moves});
  const mid=[
    ['反響の鉱門','結晶が石床に落ちるたび、奥から別の音が返る。大鋏が閉じ、三体が道を挟むように動いた。',
      '鉱門の反響が消えた。その奥へ続く古い道を記録した。',
      unit(826,'balanced',['signature826','shield','nx_rubble_ring']),
      [unit(796,'assault',['signature796','dawn']),unit(790,'trick',['signature790','poison']),
        unit(785,'support',['tide','healPlus'])]],
    ['帯電した落雷路','帆のような影が閃光を横切る。雷冠鳥が止まり木を離れると、道の左右で雷と胞子が同時に弾けた。',
      '雷が遠のいた。まだ湿った足場を渡ると、次の深層へ降りる道が見える。',
      unit(855,'assault',['signature855','nx_bell_arc','rush']),
      [unit(788,'trick',['signature788','paralyze']),unit(815,'balanced',['signature815','leaf'])]],
    ['月影の分かれ道','淡い月燈の影が足元まで伸びる。欠けた灯が揺れ、行き先を照らす光のすぐ隣で星路が途切れた。',
      '欠けた灯が戻り、奥へ通じる道の輪郭がはっきりと浮かんだ。',
      unit(831,'trick',['signature831','fin_signature831','nx_night_screen']),
      [unit(798,'support',['nx_ward_thread','signature798'])]],
    ['地殻の浅瀬','液体のような光を背負った大甲が、流れをせき止めている。四肢が動くたび、硬い潮目に細い継ぎ目が走った。',
      '聖甲が伏せると潮目がほどけ、今まで水の底だった道が現れた。',
      unit(1094,'balanced',['nx_dawn_charge','shield','nx_bastion_cut']),[]],
    ['狐火の石畳','石畳に九つの灯がともり、まだ誰も立っていない場所にも影が落ちる。狙いを定めた狐火の奥に、三つの異なる気配があった。',
      '狐火の色が石畳へ沈んだ。冷たくなった石の奥に階段が残っている。',
      unit(823,'assault',['signature823','fin_signature823','emberAll']),
      [unit(783,'assault',['signature783','rush']),unit(797,'trick',['signature797','nx_night_screen']),
        unit(835,'balanced',['signature835','shield'])]],
    ['翠環の根脈','根脈が細い洞を横切り、一足ごとに光る。巻き角を揺らす大羊の背後で、二体が水音と雷鳴を合わせた。',
      '根の光が穏やかになった。風が通る先へ手近な岩を伝って下りられる。',
      unit(856,'support',['signature856','leafAll','nx_mender_song']),
      [unit(812,'assault',['signature812','rush']),unit(791,'support',['signature791','tide'])]],
    ['白氷の堰','白い氷の堰が暗闇に浮かぶ。堰の向こうの炉火が、氷晶の大鋏と同じ拍でちらついた。',
      '氷と熱が引き、岩の中に閉じ込められていた光が下へ流れ出した。',
      unit(832,'trick',['signature832','fin_signature832','nx_ice_seam']),
      [unit(822,'assault',['signature822','nx_forge_split'])]],
    ['獄炉の洞門','巨影の胸から真っ赤な熱が舞い上がる。遠くの足音まで聞こえなくなるほど、炉の風が洞門を押した。',
      '炉の風が細くなり、洞門の奥で白い光だけが見えるようになった。',
      unit(1092,'assault',['magma','nx_furnace_arc','nx_forge_split','nx_fire_ring']),[]],
    ['幻環の関門','大環が一周すると、歩いてきた洞穴が別の向きに映る。映った風景の奥にだけ、最後の下り口があった。',
      '大環が止まり、最後の深層への道が一つだけ残った。',
      unit(1100,'trick',['nova','eclipse','nx_break_pattern','nx_lens_sweep']),[]]
  ];
  const zones=[
    {from:1,theme:'quartz',element:'dawn',artId:4},
    {from:21,theme:'water',element:'tide',artId:15},
    {from:41,theme:'night',element:'shade',artId:12},
    {from:61,theme:'ember',element:'ember',artId:13},
    {from:81,theme:'sky',element:'dawn',artId:19}
  ];
  const scenery=(floor)=>zones.findLast(zone=>zone.from<=floor);
  const floorLevel=floor=>level+Math.floor(levelSpan*(floor-1)/(lastFloor-1));
  const phases=mid.map(([title,approach,victory,head,escorts],index)=>{
    const depth=index+1;
    const floor=bossInterval*depth;
    const lv=Math.min(99,floorLevel(floor)+3);
    const enemy=(entry,lv,hp,scale)=>({species:entry.id,lv,hp,scale,moves:entry.moves,tactic:entry.tactic});
    return {
      phaseId:'star-cave-'+floor,routeId,sourceId,floor,title,approach,victory,
      ...scenery(floor),music:'sevenLights',
      enemies:[
        {...enemy(head,lv,midHp[index],1.20+depth*.022),mpMultiplier:2},
        ...escorts.map(entry=>enemy(entry,lv-2,9000+1000*depth,1.09))
      ]
    };
  });
  phases.push({
    phaseId:'star-cave-100',routeId,sourceId,floor:lastFloor,title:'夜明けの祭壇',
    approach:'白く染まった祭壇に、神狐アマテラスの尾がほどける。神巫女ノミコトは光の前に進み、静かに告げた。\n「ここまで辿り着いたのですね。あの方の光を受け止められるか、見届けさせてください。」',
    victory:'神狐アマテラスは尾を静かに伏せた。ノミコトが折った礼に応えるように、遠い谷から白い光が差し込む。\n「ここまでの歩みと、最後までともに戦った仲間たちを。どうかお忘れなきよう。」',
    ...scenery(lastFloor),music:'amaterasu',
    enemies:[
      {species:851,lv:99,hp:99999,scale:1.42,mpMultiplier:2,actions:[2,3],statusRateScale:.25,tactic:'assault',
        moves:['signature851','fin_signature851','dawnAll','rush']},
      {species:1101,lv:99,hp:33333,mp:33333,scale:1,tactic:'support',supportOnly:true,
        moves:['healPlus','nx_ward_thread','shield','might']}
    ]
  });

  const encounters=Object.fromEntries(phases.map(phase=>[phase.phaseId,phase]));
  const route={
    id:routeId,sourceId,name:'星明の洞穴',description:'遠い谷の白光に導かれ、十の関門を越えて黎明の祭壇へ。',
    floors:lastFloor,bossInterval,rankMin:5,rankMax:8,level,levelSpan,
    theme:'quartz',element:'dawn',artId:4,
    forms:['fox','eye','dragon','angel','ghost','golem','cat','crab','ram','bird','snail'],
    zones,encounters:Object.fromEntries(phases.map(phase=>[phase.floor,phase]))
  };
  for(const phase of phases) {
    const defs=phase.enemies.map(unit=>SPECIES[unit.species]);
    if(defs.some(def=>!def) || defs[0].rank!==9 || defs.slice(1).some(def=>def.rank!==8 || def.size!==1) ||
      defs.reduce((count,def)=>count+def.size,0)!==4)throw new Error('Invalid Star Cave formation '+phase.phaseId);
  }
  function freeze(value) {
    if (!value || typeof value!=='object')return value;
    Object.values(value).forEach(freeze);
    return Object.freeze(value);
  }
  return freeze({route,encounters});
})();


// Late-story routes share the campaign's world, party and settlement interfaces.
window.CampaignDungeons = (() => {
  'use strict';
  const {SPECIES, RANKS, SIZES}=BattleData;
  const layout=Mine.LOOT_LAYOUT;
  const surfaceId=20, finalId=28;
  const maxWildRank=RANKS.indexOf('SS');
  const wildName=OriginalMine.WILD_NAME;
  const usefulSpecies=Object.values(SPECIES).filter(species=>species.scout && species.rank<=maxWildRank &&
    species.size<SIZES.indexOf('X') && !species.boss && !species.specialOnly && !species.rewardOnly &&
    !species.trainingOnly && !Object.hasOwn(OriginalRoutesData.localScouts,species.id));
  const memoryFloor=new Map([
    [18,{title:'戻り水の刻み',text:'岩盤の溝を淡い光が上ってくる。天測台で読んだ明滅と同じ間隔だ。しかし、光の下を走る細い筋は、地上とは逆を指している。'}],
    [32,{title:'祭壇への送水路',text:'裂け目の向こうから、星盤を照らす光が漏れている。床に刻まれた矢印は祭壇へ向き、街へ伸びる溝だけが塞がれている。'}]
  ]);
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const artId=id=>'route-'+String(id).padStart(2,'0');
  const isSeed=seed=>typeof seed==='string' || Number.isFinite(seed);
  const seedState=(id,seed)=>{
    let result=2166136261;
    for(const character of JSON.stringify([id,seed]))result=Math.imul(result^character.charCodeAt(0),16777619);
    return result>>>0;
  };
  const at=(game,mark)=>game?.area==='mine' && mark && game.player.x===mark.x && game.player.y===mark.y;
  const atMineMark=(game,id)=>game?.room?.mineMark?.id===id && at(game,game.room.mineMark);

  const caveMilestones=Object.freeze([10,20,30,40,50,60,70,80,90,100]);
  const caveStarts=Object.freeze([1,11,21,31,41,51,61,71,81,91]);
  const starCaveOpen=story=>story?.reverseCleared===true && (story.endingViews?.reverse ?? 0)>0 &&
    story.amaterasuLead===true;

  function caveWins(story) {
    const saved=story?.starCaveWins;
    if(!Array.isArray(saved))return [];
    const firstMismatch=caveMilestones.findIndex((floor,index)=>saved[index]!==floor);
    return caveMilestones.slice(0,firstMismatch<0?caveMilestones.length:firstMismatch);
  }

  function starCaveStarts(story) {
    return starCaveOpen(story) ? caveStarts.slice(0,1+caveWins(story).length) : [];
  }

  function canStarCaveRetry(story) {
    return starCaveOpen(story) && story.starCaveSummitRetry===true && caveWins(story).includes(90);
  }

  function recordStarCaveLoss(story,battle) {
    if(!starCaveOpen(story) || !caveWins(story).includes(90) || battle?.outcome!=='lose' ||
        battle.floorNumber!==100)return false;
    const phase=phaseForBattle(battle);
    if(!phase || phase.phaseId!=='star-cave-100' || !Array.isArray(battle.enemies) ||
        !sameFormation(phase,battle.enemies))return false;
    story.starCaveSummitRetry=true;
    return true;
  }

  function restoreStarCave(raw,story) {
    const wins=starCaveOpen(story) ? caveWins(raw) : [];
    if(!wins.length)return {};
    return {starCaveWins:wins,...(wins.includes(100) ? {starCaveCleared:true} : {}),
      ...(wins.includes(90) && raw.starCaveSummitRetry===true ? {starCaveSummitRetry:true} : {})};
  }

  function awardStarCave(story,battle) {
    const wins=caveWins(story);
    const floor=battle.floorNumber;
    const first=!wins.includes(floor);
    if(story.orbState?.choice)return false;
    if(!starCaveOpen(story) || (first && floor!==caveMilestones[wins.length]))return false;
    if(first){
      story.starCaveWins=[...wins,floor];
      if(floor<100)battle.reward.push('次回からB'+(floor+1)+'に入室できます');
    }
    if(floor!==100)return true;
    story.starCaveCleared=true;
    delete story.starCaveSummitRetry;
    battle.reward.push('星明の洞穴 踏破');
    if(!first){
      (story.orbState??={v:1}).choice=true;
      battle.reward.push('帰還後に超越の秘薬か星昇の宝珠を1つ選べます');
    }else if((story.weapons.amanoMikoto??0)<9999){
      story.weapons.amanoMikoto=(story.weapons.amanoMikoto??0)+1;
      battle.reward.push(BattleData.WEAPONS.amanoMikoto.name+' ×1');
    }
    return true;
  }

  // R40-9 sealed the route on the fifth win. Keep its receipt intact,
  // including on a repeat visit, without crediting a fictitious sixth win.
  function migrateFinal(run,battle,story) {
    const route=get(run?.dungeonId);
    if(route?.sourceId!==finalId || !route.cleared(story) || !Array.isArray(run.campaignWins) ||
        run.campaignWins.length!==5 || !run.campaignWins.every((id,i)=>id===route.engine.sequence[i]) ||
        (battle && (battle.outcome!=='win' || phaseForBattle(battle)?.phaseId!=='end-5')))return;
    run.legacyFinalClear=true;
  }

  function runSequence(route,run) {
    if(route.sourceId===finalId && run.legacyFinalClear===true)return route.engine.sequence.slice(0,5);
    if(!route.starCave)return route.engine.sequence;
    return route.engine.sequence.slice(Math.floor((run.starCaveStart-1)/10));
  }

  function savedStartValid(route,run) {
    const {starCaveStart,starCaveSummitEntry}=run;
    if(!route.starCave)return starCaveStart===undefined && starCaveSummitEntry===undefined;
    if(starCaveStart===100)return starCaveSummitEntry===true;
    return caveStarts.includes(starCaveStart) && starCaveSummitEntry===undefined;
  }

  // Only this scripted pair may start at G + L. A previously rolled
  // four-member cave party also keeps all its original escorts.
  function extraSlot(phase){
    const ids=phase?.enemies.map(u=>u.species);
    return !!ids && (phase.sourceId===28 && phase.phaseId==='end-3' && ids.join(',')==='831,857' ||
      phase.sourceId===29 && ids[0]===857 && ids.length===4);
  }
  function firstPhaseStages(data) {
    const byFloor=new Map();
    for(const [number,head] of Object.entries(data.encounters)) {
      const phases=[];
      for(let phase=head;phase;phase=phase.next ? (EndgameData.encounters[phase.next] ?? StarCaveData.encounters[phase.next]) : undefined) {
        if(phases.some(entry=>entry.phaseId===phase.phaseId))throw new Error('Campaign phase cycle: '+phase.phaseId);
        const occupied=phase.enemies.map(unit=>Companions.speciesSlots(unit.species));
        if(!occupied.length || occupied.some(cost=>cost===null) ||
            (occupied.reduce((sum,cost)=>sum+cost,0)>Companions.CAPACITY && !extraSlot(phase)) ||
            !phase.enemies[phase.leadIndex ?? 0])throw new Error('Invalid campaign formation: '+phase.phaseId);
        if(phase.next && !(EndgameData.encounters[phase.next] ?? StarCaveData.encounters[phase.next]))throw new Error('Missing campaign phase: '+phase.next);
        phases.push(phase);
      }
      byFloor.set(Number(number),Object.freeze(phases));
    }
    return byFloor;
  }

  const routes=Object.freeze([...EndgameData.routes,StarCaveData.route].map(data=>{
    const stages=firstPhaseStages(data);
    const last=stages.get(data.floors)?.at(-1);
    if(!last)throw new Error('Missing campaign final battle: '+data.id);
    const route={
      id:data.id,sourceId:data.sourceId,name:data.name,description:data.description,
      campaign:true,secret:true,...(data.sourceId===29 ? {starCave:true} : {}),
      data,stages,introArt:artId(data.artId),backgroundId:artId(data.artId),
      wildMusic:'blade-and-whistle',wildEncounter:wildName,
      definition:{...data,id:data.artId,routeId:data.id,key:data.id,unlock:RANKS.indexOf('S'),
        deep:data.sourceId!==surfaceId,boss:last.enemies[last.leadIndex ?? 0].species},
      hint:data.sourceId===29 ? '全100階。10階ごとの守り手を倒すと次の出発階を選べる。' : data.sourceId===finalId ? '全5階・計6戦。最深部は連戦。撤退後の再挑戦はB1から。' :
        (data.sourceId===surfaceId ? '星盤の守り手を越え、B34の祭壇へ。' : '最深部の異変を止めよう。'),
      unlockHint:data.sourceId===29 ? '裏の物語を終え、波止場の灯台守から遠い白光の話を聞くと解放。' : data.sourceId===surfaceId ? '天測台踏破を報告した後、トアの調査結果を聞くと解放。' :
        (data.sourceId===finalId ? '七つの灯をつなぎ、王の試練に勝利すると解放。' : '城で異変の報告を聞くと解放。'),
      cleared:story=>data.sourceId===29 ? (starCaveOpen(story) && caveWins(story).includes(100)) :
        Boolean(story?.dungeonClears?.includes(data.sourceId)),
      unlocked:story=>{
        if(data.sourceId===29)return starCaveOpen(story);
        if(data.sourceId===surfaceId)return Boolean(CampaignStory.surfaceOpen(story));
        if(data.sourceId===finalId)return Boolean(CampaignStory.finalOpen(story));
        return Boolean(CampaignStory.deepOpen(story,data.sourceId-21));
      }
    };
    route.engine=makeEngine(route);
    return Object.freeze(route);
  }));
  const byId=new Map(routes.map(route=>[route.id,route]));
  const bySource=new Map(routes.map(route=>[route.sourceId,route]));
  const get=id=>byId.get(id) ?? null;
  const forBattleId=id=>bySource.get(id) ?? null;
  const hasWon=(run,phase)=>run?.campaignWins?.includes(phase.phaseId) === true;
  const stageAt=(route,number)=>route.stages.get(number) ?? [];
  const eligible=Object.values(SPECIES).filter(m=>!m.finalBook && !m.trainingOnly && m.id!==851 && m.id!==1101);
  const heads=eligible.filter(m=>m.rank===RANKS.indexOf('★')).map(m=>m.id);
  // Older caveRoll records can still contain the two streak prizes.
  const rollHeads=heads.filter(id=>id!==1102 && id!==1103);
  // Limit only fresh 50F draws. Previously saved formations remain valid.
  const xHeads=rollHeads.filter(id=>SPECIES[id].size===SIZES.indexOf('X'));
  const escorts=eligible.filter(m=>m.rank===maxWildRank && m.size===SIZES.indexOf('S')).map(m=>m.id);
  function rollCave(run,floor){
    const dice={rng:SessionRandom.fresh()};
    const pick=list=>list[Math.floor(BattleCore.randomDraw(dice)*list.length)];
    const ids=[pick(floor===50 ? xHeads : rollHeads)];
    while(ids.length<5-Companions.speciesSlots(ids[0]))ids.push(pick(escorts.filter(id=>!ids.includes(id))));
    return {version:1,floor,ids};
  }
  function validRoll(r,n){
    return r?.version===1 && r.floor===n && Number.isInteger(n) && n>=10 && n<=90 && n%10===0 &&
      Array.isArray(r.ids) && heads.includes(r.ids[0]) &&
      (r.ids.length===5-Companions.speciesSlots(r.ids[0]) || (r.ids[0]===857 && r.ids.length===4)) &&
      new Set(r.ids).size===r.ids.length && r.ids.slice(1).every(id=>escorts.includes(id));
  }
  const formations=new WeakMap();
  function resolved(base,roll){
    if(roll===undefined || !base)return base;
    if(base.routeId!=='star-cave'||!validRoll(roll,base.floor))return null;
    const key=roll.ids.join('/');
    const saved=formations.get(roll);
    if(saved?.key===key && saved.base===base)return saved.phase;
    const main=base.enemies[0],name=SPECIES[roll.ids[0]].name;
    const enemies=roll.ids.map((species,i)=>i?{species,lv:main.lv-2,hp:9000+100*base.floor,scale:1.09}:
      {species,lv:main.lv,hp:main.hp,scale:main.scale,mpMultiplier:2});
    const phase={...base,enemies,title:'B'+base.floor+'・'+name,
      approach:enemies.length===1?name+'がひとり、洞穴の奥へ続く道を塞いでいる。':
        name+'が振り向いた。岩陰から'+(enemies.length-1)+'体の魔物が飛び出し、行く手を塞ぐ。',
      victory:name+'を退けた。奥へ続く道に、星明かりが差し込んだ。'};
    formations.set(roll,{base,key,phase});
    return phase;
  }
  const pending=(route,run,number)=>run?.legacyFinalClear===true && route.sourceId===finalId ? null :
    resolved(stageAt(route,number).find(phase=>!hasWon(run,phase)),run?.caveRoll) ?? null;

  function scenery(route,phase,number) {
    const zone=route.data.zones?.findLast(zone=>zone.from<=number);
    return {
      id:phase?.artId ?? zone?.artId ?? route.data.artId,
      theme:phase?.theme ?? zone?.theme ?? route.data.theme,
      element:phase?.element ?? zone?.element ?? route.data.element
    };
  }

  function presentation(route,phase=null,number=1) {
    if(!route?.campaign)return route;
    const vista=scenery(route,phase,number);
    const definition={...route.definition,...vista, ...(phase ?
      {boss:phase.enemies[phase.leadIndex ?? 0].species} : {})};
    return {...route,definition,backgroundId:artId(vista.id),introArt:artId(vista.id),
      ...(phase ? {campaignPresentation:phase,campaignPhase:phase.phaseId} : {})};
  }

  function phaseForBattle(battle,run) {
    if(run && (run.caveRoll!==undefined || battle?.caveRoll!==undefined) &&
      (!validRoll(run.caveRoll,battle?.floorNumber)||!validRoll(battle?.caveRoll,battle.floorNumber)||
       run.caveRoll.ids.join('/')!==battle.caveRoll.ids.join('/')))return null;
    const route=forBattleId(battle?.dungeonId);
    return route && battle.kind==='boss' ?
      resolved(stageAt(route,battle.floorNumber).find(phase=>phase.phaseId===battle.campaignPhase),run?run.caveRoll:battle.caveRoll) ?? null : null;
  }

  function winOrder(route,run) {
    if(!Array.isArray(run?.campaignWins) || !savedStartValid(route,run))return false;
    if(run.legacyFinalClear!==undefined && (route.sourceId!==finalId || run.legacyFinalClear!==true ||
        run.campaignWins.length!==5))return false;
    const sequence=runSequence(route,run);
    return run.campaignWins.length<=sequence.length &&
      run.campaignWins.every((id,index)=>id===sequence[index]);
  }

  function recordWin(run,battle,story) {
    const route=get(run?.dungeonId), phase=phaseForBattle(battle,run);
    if(!route || !phase || phase!==pending(route,run,battle.floorNumber) ||
        battle.dungeonId!==route.sourceId || battle.outcome!=='win' || !winOrder(route,run) ||
        run.campaignWins.length!==runSequence(route,run).indexOf(phase.phaseId) ||
        !Array.isArray(battle.enemies) || !sameFormation(phase,battle.enemies))return false;
    if(route.starCave && !awardStarCave(story,battle))return false;
    run.campaignWins.push(phase.phaseId);
    if(!route.starCave && run.campaignWins.length===route.engine.sequence.length){
      const first=CampaignStory.win(story,route.sourceId);
      if(first&&phase.phaseId==='end-astnok')(story.orbState??={v:1}).king=true;
      battle.reward.push(route.name+' 踏破');
    }
    return true;
  }

  // This transition runs after the victory settlement and before the next
  // battle snapshot. Restoring that snapshot never enters this branch.
  const restoredAtAltar=new WeakSet();
  const preparedFinals=new WeakMap();
  function advance(run,game,story,battle) {
    const route=get(run?.dungeonId), phase=phaseForBattle(battle,run);
    if(!route || !phase || battle.outcome!=='win' || !hasWon(run,phase) ||
        (route.sourceId===finalId && run.campaignWins.at(-1)!==phase.phaseId) ||
        game.floorNumber!==battle.floorNumber || !route.engine.atGuardian(game))return null;
    const next=pending(route,run,battle.floorNumber);
    if(next){
      if(next.phaseId==='end-astnok' && preparedFinals.has(battle))return preparedFinals.get(battle);
      const encounter=route.engine.boss(run,game,story);
      const stage={kind:'stage',phase,encounter};
      if(next.phaseId==='end-astnok' && encounter)preparedFinals.set(battle,stage);
      if(phase.phaseId==='surface-wardens' && encounter?.campaignPhase==='surface-astria' &&
          !restoredAtAltar.has(battle)){
        restoredAtAltar.add(battle);
        const iron=story.difficultyId==='iron';
        for(const member of Companions.activeParty(story)){
          if(iron && !member.hp)continue;
          const stats=Companions.battleStats(member);
          member.hp=stats.hp;
          member.mp=stats.mp;
        }
        stage.recovery=iron ? '星盤の光が、生き残った出撃メンバーのHPとMPを全回復した。' :
          '星盤の光が、出撃メンバー全員のHPとMPを全回復した。';
      }
      return stage;
    }
    if(game.floorNumber===route.engine.FLOORS)return {kind:'clear',phase};
    const floor=game.floorNumber+1;
    game.loadCampaignDungeon(floor,route.engine);
    return {kind:'floor',phase,floor};
  }

  function heal(story) {
    for(const monster of story.roster) {
      const stats=Companions.battleStats(monster);
      monster.hp=stats.hp;
      monster.mp=stats.mp;
    }
  }

  function sameFormation(phase,enemies) {
    return enemies.length===phase.enemies.length && enemies.every((unit,index)=>
      unit.species===phase.enemies[index].species && unit.lv===phase.enemies[index].lv);
  }

  function validBattle(run,world,battle,story) {
    const route=get(run?.dungeonId);
    if(!route || !route.unlocked(story) || !route.engine.valid(run,world,story) || !battle ||
        battle.dungeonId!==route.sourceId || battle.floorNumber!==world.floorNumber ||
        !Array.isArray(battle.enemies) || !battle.enemies.length)return false;
    if(battle.kind==='boss'){
      const phase=phaseForBattle(battle,run);
      return Boolean(phase && sameFormation(phase,battle.enemies) &&
        (battle.outcome==='win' ? run.campaignWins.at(-1)===phase.phaseId :
          phase===pending(route,run,world.floorNumber)) &&
        (run.campaignWins.length!==runSequence(route,run).length || route.cleared(story)));
    }
    if(battle.kind!=='wild' || battle.campaignPhase!==undefined || stageAt(route,world.floorNumber).length)return false;
    if(battle.wildNebula)return BattleRewards.validWild(story,run,world,route,battle);
    const pool=route.engine.wildPool(world.floorNumber);
    const slots=battle.enemies.map(unit=>Companions.speciesSlots(unit.species));
    return slots.every(cost=>cost!==null) && slots.reduce((sum,cost)=>sum+cost,0)<=Companions.CAPACITY &&
      battle.enemies.every(unit=>pool.includes(unit.species));
  }

  function memory(run,game) {
    if(get(run?.dungeonId)?.sourceId!==surfaceId || !atMineMark(game,'campaignMemory'))return null;
    const content=memoryFloor.get(game.floorNumber);
    if(!content)return null;
    return {...content,read:run.campaignMemory?.includes(game.floorNumber) ?? false};
  }

  function readMemory(run,game) {
    const content=memory(run,game);
    if(!content)return false;
    if(!content.read)(run.campaignMemory ??= []).push(game.floorNumber);
    return true;
  }

  function makeEngine(route) {
    const {id,sourceId,data}=route;
    const sequence=Object.freeze([...route.stages.values()].flat().map(phase=>phase.phaseId));
    const holds=(run,world)=>run?.dungeonId===id && world?.area==='mine' && world.seed===run.seed;
    const current=(run,game)=>holds(run,game) && game.mapSystem===engine;
    const entryGate=game=>atMineMark(game,'mineExit') || at(game,game?.room?.campaignExit);
    const atGuardian=game=>atMineMark(game,'mineBoss');
    const canEnter=story=>Mine.canEnter(story) && route.unlocked(story) && Companions.activeParty(story).length>0;
    const rankValue=rank=>typeof rank==='string' ? RANKS.indexOf(rank) : rank;
    const minRank=rankValue(data.rankMin),maxRank=rankValue(data.rankMax);
    const pools=new Map();
    let guardianImages;

    const phase=(run,number)=>pending(route,run,number) ?? resolved(stageAt(route,number).at(-1),run?.caveRoll) ?? null;

    function wildPool(number) {
      if(!pools.has(number)){
        const vista=scenery(route,null,number);
        const ecotype=data.forms ?? [];
        const usable=usefulSpecies.filter(species=>species.rank>=minRank && species.rank<=maxRank);
        const picked=usable.filter(species=>species.element===vista.element || ecotype.includes(species.form));
        pools.set(number,(picked.length>=8 ? picked : usable).map(species=>species.id));
      }
      return pools.get(number);
    }

    function generate(seed,number,layoutId=layout,context=null) {
      const run=context?.run;
      if(route.starCave && run && context.resume===false){
        if(number<100 && number%10===0){
          if(run.caveRoll?.floor!==number)run.caveRoll=rollCave(run,number);
        }else delete run.caveRoll;
      }
      const entry=resolved(stageAt(route,number)[0],run?.caveRoll) ?? null;
      const definition=presentation(route,entry,number).definition;
      const floor=Dungeon.generate(id+'/'+seed,number,{
        variable:true,environment:definition.theme,finalFloor:Boolean(entry)
      });
      floor.kind='mine';
      for(const room of floor.rooms)room.campaignFloor=number;
      const start=floor.rooms[floor.startId];
      if(number===(route.starCave ? (context?.run?.starCaveStart ?? 1) : 1)) {
        if(entry)start.campaignExit={id:'mineExit',...floor.spawn};
        else start.mineMark={id:'mineExit',...floor.spawn};
      }
      if(entry){
        const room=floor.rooms[floor.stairRoomId], {x,y}=room.stairs;
        room.tiles[y][x]='.';
        room.mineMark={id:'mineBoss',x,y};
        if(run?.caveRoll){
          room.caveRoll=run.caveRoll;
          if(typeof Image!=='undefined'){
            const lead=entry.enemies[0].species;
            (guardianImages??=new Map()).set(lead,MonsterArt.guardian(lead));
          }
        }
      } else {
        Dungeon.placeNearbyStairs(floor);
        if(sourceId===surfaceId && memoryFloor.has(number)) {
          const {x,y}=floor.spawn;
          // The paved entry hub from Dungeon.generate is guaranteed walkable.
          const site=[[x+1,y],[x-1,y],[x,y-1],[x,y+1]]
            .find(([col,row])=>start.tiles[row]?.[col]==='.');
          if(site)start.mineMark={id:'campaignMemory',x:site[0],y:site[1]};
        }
      }
      // Sanctums reserve the arena and its exit for the encounter and transition.
      return entry ? floor : DungeonEvents.extendedFloor(floor,seed,definition,layout,context,route);
    }

    function prepareArt(onReady) {
      if(typeof Image==='undefined')return;
      if(!guardianImages)guardianImages=new Map();
      for(const item of route.stages.values()){
        const id=item[0].enemies[item[0].leadIndex ?? 0].species;
        if(guardianImages.has(id))continue;
        guardianImages.set(id,MonsterArt.guardian(id));
      }
      for(const image of guardianImages.values())if(!image.complete)image.addEventListener('load',onReady,{once:true});
    }

    function drawRoom(ctx,room,number) {
      const encounter=resolved(stageAt(route,number)[0],room.caveRoll) ?? null;
      RouteArt.drawRoom(ctx,room,number,presentation(route,encounter,number).definition);
      if(room.campaignExit || room.mineMark?.id==='mineExit'){
        const mark=room.campaignExit ?? room.mineMark;
        WorldArt.drawStairs(ctx,mark.x*16,mark.y*16,true);
      }
      if(room.mineMark?.id==='campaignMemory'){
        const {x,y}=room.mineMark;
        ctx.fillStyle='#314153';ctx.fillRect(x*16+4,y*16+3,9,11);
        ctx.fillStyle='#dbbd7d';ctx.fillRect(x*16+6,y*16+4,5,2);
        ctx.fillStyle='#97d4dc';ctx.fillRect(x*16+8,y*16+6,1,5);
      }
      if(room.mineMark?.id!=='mineBoss' || !encounter)return;
      const {x,y}=room.mineMark;
      ctx.fillStyle='#262437';ctx.fillRect(x*16-9,y*16+6,34,10);
      ctx.fillStyle='#ac8b62';ctx.fillRect(x*16-6,y*16+6,28,2);
      ctx.fillStyle='#e0c8a0';ctx.fillRect(x*16-4,y*16+8,24,1);
      ctx.fillStyle='#644b61';ctx.fillRect(x*16-6,y*16+10,28,4);
      const monster=encounter.enemies[encounter.leadIndex ?? 0].species;
      const guardian=guardianImages?.get(monster);
      if(guardian?.naturalWidth>0){
        const width=32+Math.min(16,(Companions.speciesSlots(monster)-1)*4);
        const height=Math.round(width*guardian.naturalHeight/guardian.naturalWidth);
        ctx.imageSmoothingEnabled=false;
        ctx.drawImage(guardian,x*16+(16-width)/2,(y+1)*16-height-4,width,height);
      }
    }

    function fieldAction(game) {
      const mark=game.room.campaignExit;
      return at(game,mark) ? {...mark,eventId:'mineExit',mode:'step'} : Mine.fieldAction(game);
    }

    function enter(game,story,seed,startFloor=1) {
      if(route.starCave&&story?.orbState?.choice)return null;
      if(!canEnter(story) || !DungeonRoutes.atGate(game) || !isSeed(seed) ||
          (route.starCave && !(startFloor===100 ? canStarCaveRetry(story) :
            starCaveStarts(story).includes(startFloor))))return null;
      const run={version:1,dungeonId:id,seed,rng:seedState(id,seed),steps:0,fights:0,lastStep:null,
        returnWorld:game.snapshot(),campaignWins:[],...(route.starCave ? {starCaveStart:startFloor} : {}),
        ...(route.starCave && startFloor===100 ? {starCaveSummitEntry:true} : {})};
      if(sourceId!==finalId && startFloor<data.floors)DungeonEvents.beginExtended(run,story);
      heal(story);
      game.startCampaignDungeon(seed,engine,{run,story});
      return run;
    }

    function valid(run,world,story) {
      if(run?.caveRoll!==undefined && (!route.starCave || !validRoll(run.caveRoll,world?.floorNumber??run.caveRoll?.floor)))return false;
      if(run?.dungeonId!==id || !DungeonEvents.extendedRun(run,route) || !winOrder(route,run) ||
          (run.legacyFinalClear && story && !route.cleared(story)) ||
          (route.starCave && story && (run.starCaveStart===100 ? !caveWins(story).includes(90) :
            !starCaveStarts(story).includes(run.starCaveStart))) ||
          !Mine.valid({...run,loot:undefined}) ||
          !FieldLoot.valid(run,world,data.floors))return false;
      if(run.campaignMemory!==undefined && (sourceId!==surfaceId || !Array.isArray(run.campaignMemory) ||
          new Set(run.campaignMemory).size!==run.campaignMemory.length ||
          !run.campaignMemory.every(floor=>memoryFloor.has(floor) && (!world || floor<=world.floorNumber))))return false;
      if(!world)return true;
      if(!holds(run,world) || world.gender!==run.returnWorld.gender || world.lootLayout!==layout ||
          !Number.isInteger(world.floorNumber) || world.floorNumber<(run.starCaveStart ?? 1) ||
          world.floorNumber>data.floors)return false;
      if(route.starCave && story && world.floorNumber>10*(caveWins(story).length+1))return false;
      const after=[...route.stages].filter(([n])=>n>world.floorNumber).flatMap(([,phases])=>phases);
      const before=[...route.stages].filter(([n])=>n>=(run.starCaveStart ?? 1) && n<world.floorNumber)
        .flatMap(([,phases])=>phases);
      return before.every(item=>hasWon(run,item)) && after.every(item=>!hasWon(run,item));
    }

    function habitat(game,depth){
      const favored=minRank+Math.round((maxRank-minRank)*depth);
      const rankWeights=RANKS.map((_,rank)=>rank<minRank || rank>maxRank ? 0 :
        Math.max(.4,8/3**Math.abs(rank-favored)));
      const vista=scenery(route,null,game.floorNumber);
      return {rankWeights,element:vista.element};
    }
    function frequencies(run,game){
      if(stageAt(route,game.floorNumber).length)return new Map();
      const depth=(game.floorNumber-1)/Math.max(1,data.floors-1);
      return EnemyFormation.chances(wildPool(game.floorNumber),habitat(game,depth));
    }
    function onStep(run,game) {
      if(!current(run,game) || game.script || game.motion || game.paused ||
          stageAt(route,game.floorNumber).length)return null;
      const {x,y}=game.player, position=[game.floorNumber,game.roomId,x,y].join('/');
      if(run.lastStep===position)return null;
      run.lastStep=position;
      if(run.steps<Number.MAX_SAFE_INTEGER)run.steps++;
      if(Mine.consumePurification(run) || game.room.tiles[y][x]==='>' || entryGate(game) ||
          atMineMark(game,'campaignMemory'))return null;
      const random=()=>BattleCore.randomDraw(run);
      if(random()>=Mine.RATE)return null;
      const depth=(game.floorNumber-1)/Math.max(1,data.floors-1);
      const lv=clamp(data.level+Math.floor(data.levelSpan*depth),1,99);
      const enemies=EnemyFormation.build(wildPool(game.floorNumber),random,habitat(game,depth))
        .map(species=>({species,lv:clamp(lv+Math.floor(random()*3)-1,1,99),scale:1.03}));
      if(!enemies.length)return null;
      if(run.fights<Number.MAX_SAFE_INTEGER)run.fights++;
      return {kind:'wild',name:wildName,dungeonId:sourceId,floorNumber:game.floorNumber,enemies,
        seed:Math.floor(random(run)*4294967296)};
    }

    function boss(run,game,story) {
      const encounter=pending(route,run,game.floorNumber);
      if(!encounter || !current(run,game) || !atGuardian(game))return null;
      return {kind:'boss',name:encounter.title,dungeonId:sourceId,floorNumber:game.floorNumber,
        firstClear:!route.cleared(story),campaignPhase:encounter.phaseId,...(run.caveRoll?{caveRoll:run.caveRoll}:{}),
        enemies:encounter.enemies.map(unit=>({...unit})),seed:Math.floor(BattleCore.randomDraw(run)*4294967296)};
    }

    function returnTown(game,run,story,reason) {
      const escapedFinal=reason==='final-escape' && sourceId===finalId && game.floorNumber===5 &&
        pending(route,run,5)?.phaseId==='end-astnok';
      if(!current(run,game) || (!escapedFinal && !['exit','stone','loss','clear'].includes(reason)) ||
          reason==='exit' && !entryGate(game) || reason==='stone' && !(story.bag.return>0) ||
          reason==='clear' && (run.campaignWins.length!==runSequence(route,run).length || !route.cleared(story)))return false;
      const target=reason==='exit' ? run.returnWorld : Mine.safeTown(game.snapshot(),run);
      if(!game.restore(target))return false;
      if(reason==='stone')story.bag.return--;
      heal(story);
      return true;
    }

    const engine=Object.freeze({
      NAME:route.name,FLOORS:data.floors,LOOT_LAYOUT:layout,RATE:Mine.RATE,
      floorLimit:()=>data.floors,contentFloor:number=>number,
      generate,prepareArt,drawRoom,fieldAction,valid,canEnter,enter,onStep,frequencies,boss,wildPool,memoryFloor:n=>sourceId===surfaceId && memoryFloor.has(n),
      phase,sequence,entryGate,atGuardian,returnTown,isWalkable:Mine.isWalkable,arrival:Mine.arrival,
      drawForeground:(ctx,room,x,y,left,top)=>RouteArt.drawForeground(ctx,room,x,y,left,top,
        presentation(route,null,room.campaignFloor ?? 1).definition)
    });
    return engine;
  }

  return Object.freeze({routes,get,forBattleId,phaseForBattle,extraSlot,presentation,recordWin,advance,validBattle,migrateFinal,
    memory,readMemory,starCaveStarts,restoreStarCave,canStarCaveRetry,recordStarCaveLoss});
})();


// Campaign destinations pair the existing dungeon engine with its story conditions
// and presentation. Each engine owns its run, floors, monster tables and rewards.
window.DungeonRoutes = (() => {
  'use strict';

  const legacyId = 'moss-mine';
  const onAssignment=story=>Boolean(story?.flags?.audienceComplete && story.starterId);
  // The tutorial keeps enough space for both habitats. The observatory retains
  // the longest climb, and the early pairs step up without a second long route.
  const compactFloors=[Mine.FLOORS,4,6,5,6,7,7,8,9,9,10,11,12,13,15,16,17,19,20,22];
  const routes = [
    {
      id:legacyId,
      sourceId:0,
      name:Mine.NAME,
      description:'淡い苔の光を頼りに古い坑道を下り、最深部にいる守護獣を探そう。',
      hint:'最深部　苔角のユラネ',
      engine:Mine,
      introArt:'moss-mine',
      wildMusic:'blade-and-whistle',
      wildEncounter:'野生の魔物',
      unlockHint:'星灯城で謁見し、最初の仲間を迎えると解放。',
      unlocked:onAssignment,
      cleared:story=>Boolean(story?.mineCleared)
    },
    ...(window.OriginalRoutesData?.dungeons || []).filter(def=>def.id!==0).map(def=>{
      const suffix=String(def.id).padStart(2,'0');
      const id='route-'+suffix;
      const boss=BattleData.SPECIES[def.boss];
      return {
        id,sourceId:def.id,name:def.name,description:def.desc,definition:def,
        hint:'最深部　'+boss.name,engine:OriginalMine.forDungeon(def,id,compactFloors[def.id]),
        introArt:id,wildMusic:'blade-and-whistle',wildEncounter:'野生の魔物',
        unlockHint:story=>!onAssignment(story) ? '星灯城で謁見し、最初の仲間を迎えると解放。'
          : '格闘場の'+BattleData.RANKS[def.unlock]+'ランク優勝で解放。',
        unlocked:story=>onAssignment(story) && (story?.arenaWins ?? 0)>def.unlock,
        cleared:story=>Boolean(story?.dungeonClears?.includes(def.id))
      };
    }),
    ...CampaignDungeons.routes
  ].map(Object.freeze);
  const byId = new Map(routes.map(route=>[route.id,route]));
  const bySource = new Map(routes.map(route=>[route.sourceId,route]));
  const get = (id,story) => byId.get(id) ?? window.ObservationRoutes?.get(id) ??
    (story && typeof id==='string' && id.startsWith('fragment-')
      ? window.FragmentDungeon?.forRecord(window.Fragments?.find(story,id),story) : null) ?? null;
  const forSource = id => bySource.get(id) ?? null;

  function forRun(run,story) {
    if (!run || typeof run!=='object') return null;
    // R6 and earlier stored only the mine run. An explicit unknown ID must
    // never read that save as the old mine or generate the wrong floors.
    if(typeof run.dungeonId==='string'&&run.dungeonId.startsWith('fragment-')&&run.fragmentPower===undefined){
      const c=Fragments.find(story,run.dungeonId);
      if(!c||Retune.value(story,c)!==Retune.base(c))return null;
      return FragmentDungeon.forRecord(c,story,true);
    }
    const observation=window.ObservationRoutes?.forRun(run);
    if(observation)return observation;
    const route=get(Object.hasOwn(run,'dungeonId') ? run.dungeonId : legacyId,story);
    return route?.observation ? null : route;
  }

  function status(route,story) {
    const cleared = route.cleared(story);
    const unlocked = cleared || route.unlocked(story);
    const canEnter = unlocked && route.engine.canEnter(story);
    const reason = !unlocked ? (typeof route.unlockHint==='function' ? route.unlockHint(story) : route.unlockHint)
      : canEnter ? '' : story.roster?.length
        ? '職人通りの預かり所で出撃する仲間を選ぼう。'
        : '波止場の灯台守に相談して、出撃する仲間を迎えよう。';
    return {route,unlocked,cleared,canEnter,reason};
  }

  function options(story) {
    // Mark a destination secret until its persistent story condition is met.
    return routes.map(route=>status(route,story)).filter(option=>!option.route.secret || option.unlocked);
  }

  function atGate(game) {
    return game?.area==='town' && game.room?.key==='trail' && game.interaction()?.id==='dungeonGate';
  }

  function atFragmentGate(game) {
    return game?.area==='town' && game.room?.key==='trail' &&
      game.interaction()?.id==='fragmentAltar';
  }

  function enter(id,game,story,seed,startFloor=1) {
    const route = get(id,story);
    if(!route || !status(route,story).canEnter)return null;
    // Adopt the new optional layer once at the gateway. Existing runs never opt in on resume.
    const fresh=run=>{if(run){run.bookVoyage=1;run.rewardRule=1;}return run;};
    if(route.observation)return ObservationRoutes.atEntrance(game) ? fresh(route.engine.enter(game,story,seed)) : null;
    if(route.fragment)return atFragmentGate(game) ? fresh(route.engine.enter(game,story,seed)) : null;
    if((typeof seed!=='string' && !Number.isFinite(seed)) || !atGate(game))return null;
    const run = route.engine.enter(game,story,seed,startFloor);
    if (!run) return null;
    // Ship the original run shape for the mine. A new engine can store its
    // own data and use an explicit ID in the same campaign run slot.
    return fresh(run);
  }

  function decorateFloor(floor, seed, profile, layout, context) {
    const events=window.DungeonEvents;
    const {run,story,resume=false}=context ?? {};
    const route=forRun(run,story);
    const record=route && (resume ? events?.get(run,floor.floorNumber) :
      events?.enterFloor(run,route,floor.floorNumber,story,{layout}));
    if (layout>=Mine.STAIR_LAYOUT && (!record || record.kind==='none')) Dungeon.placeNearbyStairs(floor);
    if (!record) return FieldLoot.decorate(floor,seed,profile,layout);
    const mapped=events.apply(floor,run,route,layout);
    FieldLoot.decorate(mapped,seed,profile,layout,{
      variant:mapped.event?.kind,upper:record.upper===true,reserved:events.reserved
    });
    return events.afterLoot(mapped,run,route,layout,story);
  }

  function validRun(run,world,story) {
    const route = forRun(run,story);
    return Boolean(route && (route.unlocked(story) || route.cleared(story)) && route.engine.valid(run,world,story) &&
      (window.DungeonEvents?.valid(run,world,route,story) ?? true));
  }

  function validGuardianTeam(route,enemies,story) {
    const guardian=route.definition?.boss ?? BattleData.mine.boss;
    if(!Array.isArray(enemies) || enemies[0]?.species!==guardian)return false;
    // A checkpoint from before escorts were added still owns its original team.
    if(enemies.length===1)return true;
    const escortsAllowed=route.fragment || (route.definition?.unlock>=1 && (story?.arenaWins ?? 0)>=2);
    if(!escortsAllowed || enemies.length>Companions.CAPACITY ||
       !enemies.slice(1).every(unit=>route.engine.guardianEscort?.(unit?.species)))return false;
    return enemies.reduce((slots,unit)=>slots+(Companions.battleSlots(unit) ?? 0),0)===Companions.CAPACITY;
  }

  function validBattle(run,world,battle,story) {
    const route=forRun(run,story);
    if(!route || !battle || battle.kind==='arena'||!Eldora.validFight(run,battle))return false;
    // Chest ambushes and the detached giant keep their own reward contract.
    const expected=battle.shadowChart!==undefined || battle.eldora?.trap ? undefined : run.rewardRule;
    if(battle.rewardRule!==expected)return false;
    if(expected===1 && battle.kind==="wild" && !battle.dungeonEvent && !battle.wildNebula &&
       (!Array.isArray(battle.enemies) || battle.enemies.some(u=>BattleData.SPECIES[u?.species]?.trainingOnly)))return false;
    if(battle.wildNebula!==undefined && !BattleRewards.validWild(story,run,world,route,battle))return false;
    if((route.campaign || route.observation) && battle.dungeonEvent){
      const event=battle.dungeonEvent,state=window.DungeonEvents?.get(run,world.floorNumber);
      if(!state || state.status!=='active' || state.kind!==event.kind || state.seed!==event.seed ||
         (event.kind==='ancient' && (event.wave!==state.wave || event.set!==state.set)) ||
         !DungeonEventCombat.validBattle(event,battle,world.lootLayout,story,route))return false;
    }
    if(route.observation)return ObservationRoutes.validBattle(run,world,battle,story);
    if(route.campaign)return CampaignDungeons.validBattle(run,world,battle,story);
    const layout=world.lootLayout ?? 1;
    const event=battle.dungeonEvent;
    if(battle.varyAttackChoices!==undefined && (!route.fragment || battle.kind!=='wild' ||
        run.expeditionSeed===undefined || battle.varyAttackChoices!==true))return false;
    if(route.fragment) {
      if(event){
        const state=window.DungeonEvents?.get(run,world.floorNumber);
        if(state?.status!=='active' || state.kind!==event.kind || !['nest','elite','den','master','giant','ancient'].includes(event.kind) ||
          (event.kind==='ancient'&&(state.set!==event.set||state.wave!==event.wave)) ||
          event.seed!==state.seed || battle.shadowChart!==undefined ||
          !window.DungeonEventCombat?.validBattle(event,battle,layout,story))return false;
      }
      if(battle.dungeonId!==route.sourceId || battle.floorNumber!==world.floorNumber ||
          !Array.isArray(battle.enemies) || !battle.enemies.length)return false;
      const finalFloor=world.floorNumber===route.engine.floorLimit();
      if(battle.shadowChart!==undefined)
        return finalFloor && battle.shadowChart===route.id && RecipeDiscovery.validShadow(story,battle);
      return battle.kind==='boss' ? finalFloor && validGuardianTeam(route,battle.enemies,story) :
        battle.kind==='wild' && (!finalFloor||!!battle.eldora?.trap) &&
        (battle.wildNebula || event&&event.kind!=="nest" || battle.enemies.every(unit=>FragmentDungeon.isWildSpecies(route.record,unit?.species)));
    }
    if (event) {
      const state=window.DungeonEvents?.get(run,world.floorNumber);
      if (!state || state.status!=='active' || state.kind!==event.kind || state.seed!==event.seed ||
          battle.dungeonId!==route.sourceId || battle.floorNumber!==world.floorNumber ||
          (event.kind==='ancient' && (state.set!==event.set || state.wave!==event.wave)) ||
          !window.DungeonEventCombat?.validBattle(event,battle,layout)) return false;
    }
    if(route.id===legacyId){
      if(battle.dungeonId!==undefined && battle.dungeonId!==0)return false;
      if(layout<Mine.COMPACT_LAYOUT)return true;
      return battle.floorNumber===world.floorNumber && (battle.kind!=='boss' ||
        (world.floorNumber===route.engine.floorLimit(layout) && validGuardianTeam(route,battle.enemies,story)));
    }
    return battle.dungeonId===route.sourceId && battle.floorNumber===world.floorNumber &&
      (battle.kind!=='boss' || (world.floorNumber===route.engine.floorLimit(layout) &&
        validGuardianTeam(route,battle.enemies,story)));
  }

  function validEventCheckpoint(run,world,battle) {
    const state=window.DungeonEvents?.get(run,world.floorNumber);
    if ((state?.status==='active') !== Boolean(battle?.dungeonEvent)) return false;
    if (state?.status==='active' && state.kind==='ancient') {
      const paid=state.wave===3 && battle.outcome==='win';
      return state.rewarded === state.set-Number(!paid);
    }
    return true;
  }

  return Object.freeze({get,forSource,forRun,options,atGate,atFragmentGate,enter,decorateFloor,validRun,validBattle,validEventCheckpoint});
})();
