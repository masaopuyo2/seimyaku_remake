// Read the configured pools and records without opening an expedition.
window.DungeonDetailData = (() => {
  'use strict';

  const {SPECIES, RANKS, ITEMS, WEAPONS, mine}=BattleData;
  const speciesIds=Object.values(SPECIES).map(species=>species.id);
  const distinct=ids=>[...new Set(ids)].sort((a,b)=>a-b);
  const depthLabel=(start,end)=>'B'+start+(start===end?'':'〜B'+end);

  function groupFloors(floors,lookup,kind) {
    const groups=[];
    for(let floor=1;floor<=floors;floor++){
      const ids=distinct(lookup(floor));
      if(!ids.length)continue;
      const last=groups.at(-1);
      const key=ids.join(',');
      if(last?.end===floor-1 && last.key===key)last.end=floor;
      else groups.push({start:floor,end:floor,key,ids});
    }
    return groups.map(({start,end,ids})=>({label:depthLabel(start,end)+' '+kind,ids}));
  }

  function mossCandidates(depth) {
    const [normal,intro]=depth<3?[mine.shallow,mine.firstShallow]:[mine.deep,mine.firstDeep];
    return [...normal,...intro].filter(id=>SPECIES[id].rank<=RANKS.indexOf('A'));
  }

  function regularCandidates(route,story,depth) {
    if(route.sourceId===0)return mossCandidates(depth);
    const {definition}=route;
    const {species,firstWild,localLead,weights}=OriginalRoutesData.wildProfile(definition,depth);
    const pool=species.flat();
    if(definition.unlock<0 || (story.arenaWins ?? 0)<1)
      return [...pool,...(definition.id<2?firstWild:[]),...(localLead?[localLead]:[])];
    const open=EnemyFormation.candidates(pool,{rankWeights:weights});
    const led=localLead?EnemyFormation.candidates(pool,{anchors:[localLead],rankWeights:weights}):[];
    return [...open,...led];
  }

  function guardianCandidates(route,story) {
    const {definition,engine}=route;
    const boss=definition?.boss ?? mine.boss;
    if(!route.fragment && !(definition?.unlock>=1 && story.arenaWins>=2))return [boss];
    const pool=speciesIds.filter(engine.guardianEscort);
    const rankWeights=route.fragment?null:
      OriginalRoutesData.wildProfile(definition,engine.LEGACY_FLOORS,false,false).weights;
    return EnemyFormation.candidates(pool,{anchors:[boss],rankWeights});
  }

  function observationEncounters(route,floors) {
    const doors=route.door?[route.door]:route.gateList;
    return doors.flatMap(door=>{
      const pool=ObservationRoutes.pools(route,door.index);
      if(!pool)return [];
      const guardians=route.door?[route.definition.boss]:pool.guardians;
      const escorts=guardians.flatMap(boss=>EnemyFormation.candidates(
        pool.wild.filter(id=>id!==boss),{anchors:[boss]}));
      return [
        {label:depthLabel(2,floors)+' '+door.name,ids:distinct(EnemyFormation.candidates(pool.wild))},
        {label:depthLabel(floors,floors)+' '+door.name+' 守り手',ids:distinct(escorts)}
      ];
    });
  }

  function encounters(route,story,floors,cleared) {
    if(route.campaign) {
      const wild=groupFloors(floors,floor=>route.stages.has(floor)?[]:
        EnemyFormation.candidates(route.engine.wildPool(floor)),'通常出現');
      const bosses=[...route.stages].filter(([floor])=>!route.starCave||floor===100).map(([floor,phases])=>{
        const label=depthLabel(floor,floor)+' 決戦';
        if(!cleared)return {label,sealed:true,ids:[]};
        return {label,ids:distinct(phases.flatMap(phase=>phase.enemies.map(enemy=>enemy.species)))};
      });
      return [...wild,...bosses];
    }
    if(route.observation)return observationEncounters(route,floors);
    if(route.fragment) {
      const wild=route.engine.wildCandidates();
      return [
        ...(floors>1 && wild.length?[{label:depthLabel(1,floors-1)+' 通常出現',ids:distinct(wild)}]:[]),
        {label:depthLabel(floors,floors)+' ヌシ戦',ids:distinct(guardianCandidates(route,story))}
      ];
    }
    return [
      ...groupFloors(floors,floor=>regularCandidates(route,story,route.engine.contentFloor(floor)),'通常出現'),
      {label:depthLabel(floors,floors)+' ヌシ戦',ids:distinct(guardianCandidates(route,story))}
    ];
  }

  function itemLabels(items) {
    return Object.entries(items).map(([id,count])=>ITEMS[id].name+' ×'+count);
  }

  function firstReward(route,story,cleared) {
    if(route.fragment) {
      const {record}=route;
      const status=Fragments.rewardStatus(story,record);
      const tier=Retune.tier(Retune.value(story,record));
      const items=record.rewards.map(Fragments.rewardName);
      if(!record.claimed&&tier>=0){
        items.push((tier?'混沌の卵':'神秘の卵')+' ×'+Retune.config.fixed[tier]+'（強化分）');
        if(Retune.config.slots[tier]>2)items.push('追加抽選 '+(Retune.config.slots[tier]-2)+'枠');
      }
      return {items,claimed:record.claimed,status,repeat:tier>=0,
        visits:Fragments.entryCount(story,record.id),
        ...(status==='付与処理済'?{note:'保留中の報酬がある場合は、調律台で受け取れます。'}:{})};
    }
    const items=route.starCave?[WEAPONS.amanoMikoto.name+' ×1']:
      route.observation?itemLabels({return:1,elixir:2}):
      itemLabels(OriginalRoutesData.guardians[route.sourceId]?.firstItems ?? {});
    if(!items.length)return {items,claimed:null,visits:null,note:'固定の初回限定報酬は設定されていません。'};
    return {items,claimed:cleared,visits:null,status:cleared?'踏破時に付与処理済み':'未受取',
      note:'初回報酬の状況は踏破記録に基づきます。個別の受け取り履歴はありません。'};
  }

  function describe(story,{route,record}={}) {
    if(!story)return null;
    route=route?.route ?? route;
    const chartId=record?.id ?? (route?.fragment?route.id:null);
    if(chartId)route=FragmentDungeon.forRecord(Fragments.find(story,chartId),story);
    if(!route)return null;
    const cleared=Boolean(route.cleared(story));
    const unlocked=cleared || Boolean(route.unlocked(story));
    if(!unlocked) {
      if(route.secret)return null;
      const conditions=typeof route.unlockHint==='function'?route.unlockHint(story):route.unlockHint;
      return {name:route.name,unlocked,cleared,conditions,encounters:[],reward:{items:[],claimed:null,visits:null}};
    }
    const floors=route.engine.floorLimit();
    const chart=route.record;
    return {
      name:route.name,unlocked,cleared,floors,art:route.introArt,description:route.description,
      ...(chart?{chartStar:ChartStar.read(story,chart),identifier:Fragments.chartNumber(chart),rank:RANKS[chart.rank],
        materials:chart.types.map((type,i)=>Fragments.TYPES.find(row=>row.id===type).name+
          (chart.materials ? ' '+FragmentPoints.display(chart.materials[i].points)+' pt' : '')),
        points:(chart.generation>=2?'':'換算 ')+FragmentPoints.display(Retune.value(story,chart))}:{}),
      ...(route.observation?{rank:route.rankRange,hint:route.hint}:{}),
      ...(!chart && !route.campaign && !route.observation?
        {encounterNote:'通常出現とヌシ戦の候補です。探索中の特別な遭遇は現地で確認できます。'}:{}),
      ...(route.starCave?{encounterNote:'B10〜B90の守り手は、挑戦ごとに編成が変わります。'}:{}),
      encounters:encounters(route,story,floors,cleared),reward:firstReward(route,story,cleared)
    };
  }

  function localWild(story,route,n) {
    if(!route||route.sourceId<0||route.sourceId>=20||n<1||n>route.engine.floorLimit())return [];
    return distinct(regularCandidates(route,story,route.engine.contentFloor(n)));
  }
  return Object.freeze({describe,localWild,firstReward});
})();
