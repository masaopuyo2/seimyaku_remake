/* One small additive save section. Engine flags, gifts, ranks, training, dungeon
 * clears and court rewards are still issued by their original authorities.
 * Nothing in the replay player receives a reference capable of committing them. */
window.WhistleStory=(()=>{
  'use strict';
  const S=WhistleScript;
  const ranks=['rank-g','rank-f','rank-e','rank-d','rank-c','rank-b','rank-a','rank-s'];
  const deepIn=['root','shell','frost','tablet','fall','furnace','garden'];
  const deepOut=['fruit','echo','path','shapes','shadow','needle','twin'];
  const has=(s,id)=>Object.hasOwn(s?.r47?.seen||{},id);
  const clear=(s,id)=>!!s.dungeonClears?.includes(id);
  const read=(s,id)=>!!s.frontStoryRead?.includes(id);
  const campaign=(s,id)=>!!s.campaignRead?.includes(id);
  const pending=s=>s?.r47?.queue?.[0];
  const starters=['',5,9,14];
  const tips=['join','guardian','workshop','shop','armory','ranch','fragments','training','arena','bookshop','inn','shops','waystone'];
  const signals=['one','two','long'];
  const validId=id=>typeof id==='string'&&!!S.get(id);
  const need=(s,id)=>s?.r47&&!has(s,id);
  const matchups=s=>s?.r47&&!s.r47.legacy&&!s.r47.friend&&!s.mira?.skip&&!s.mineCleared&&
      s.flags.audienceComplete&&s.roster.some(m=>m.uid===s.starterUid)&&!s.roster.some(m=>m.origin==='scout')?starters[s.starterId]:0;
  function lesson(s,b){
    if(!s?.r47||b?.kind!=='wild'||b.r47Guide!==1||b.dungeonEvent||b.dungeonId||b.enemies?.length!==1)return false;
    return matchups(s)===b.enemies[0].species;
  }
  const fresh=(legacy=false)=>({v:1,legacy,seen:{},queue:[],page:0,topics:[]});
  const sceneKeys=['few','ready','f','iron','book','orb','waiting','tuneHeld'];
  const validFlags=new Set([...sceneKeys,...S.all.map(e=>e.id)]);
  const partyScenes=new Set(['workshop','chime','royal','report','astoria','fruit','answer','reverse']);
  function capture(s,allies){
    const live=allies||Companions.activeParty(s);
    return live.filter(mon=>mon&&BattleData.SPECIES[mon.species]&&
      (s.difficultyId!=='iron'||(mon.hp>0&&s.roster.some(a=>a.uid===mon.uid))))
      .slice(0,4).map(mon=>({species:mon.species,uid:mon.uid,mode:MonsterArt.mode(mon.uid,s)}));
  }
  function keepParty(s,allies){
    if(!s?.r47||s.r47.finalParty)return;
    s.r47.finalParty=capture(s,allies);
  }
  function recordScout(s,mon){
    if(!s?.r47||s.r47.friend||!mon||mon.uid===s.starterUid||mon.origin!=='scout')return;
    s.r47.friend=mon.species;
    // A legacy conversion can supply a species for the reader, but cannot
    // establish which individual first followed the player out of the mine.
    if(!s.r47.legacy)s.r47.friendUid=mon.uid;
  }
  function partners(s){
    const r=s.r47;
    if(!r?.friendUid||r.legacy||r.friend!==starters[s.starterId]||s.starterUid===r.friendUid)return [];
    const pair=[s.roster.find(m=>m.uid===s.starterUid&&m.species===s.starterId),
      s.roster.find(m=>m.uid===r.friendUid&&m.origin==='scout'&&m.species===r.friend)];
    return pair.every(m=>m&&!m.breedProtected&&(s.difficultyId!=='iron'||m.hp>0))?pair:[];
  }
  const readyPair=pair=>pair.length===2&&pair.every(m=>m.lv>=10);
  function workshopPair(s){
    const pair=partners(s),memo=s.r47?.seen.workshop;
    if(!readyPair(pair)||!pair.every((m,i)=>memo?.party?.[i]?.uid===m.uid))return null;
    return pair.map(m=>m.uid);
  }
  const firstTuning=s=>s.fragments?.routes?.find(r=>r.tutorial);
  const tuningHeld=s=>!!s.fragments?.pending?.length&&!!firstTuning(s)?.claimed&&
    Fragments.rewardStatus(s,firstTuning(s))==='付与処理済';
  function context(s,id){
    const r=s.r47, scene=S.get(id);
    const pair=id==='workshop'||id==='chime'?partners(s):[];
    const flags={...Object.fromEntries(Object.keys(r.seen).map(k=>[k,true])),
      ready:readyPair(pair),few:!pair.length,f:s.arenaWins>=2,iron:s.difficultyId==='iron',book:has(s,'moon')};
    // Freeze only the branches used by this particular scene. Late side trips
    // must never appear retroactively in a memory from an earlier visit.
    if(id==='reverse-home'&&s.orbState?.king)flags[(s.bag.starOrb||0)>=StarOrb.settings.limit?'waiting':'orb']=true;
    if(id==='tune-return')flags.tuneHeld=tuningHeld(s);
    const keys=new Set(scene.pages.flatMap(p=>p.when.split('&').map(k=>k.replace(/^!/,''))));
    if(id==='shore')keys.add('book');
    const memo={flags:[...keys].filter(k=>k&&flags[k])};
    if(partyScenes.has(id)){
      if(id==='reverse')memo.party=r.finalParty||[];
      else if(id==='workshop'||id==='chime')memo.party=capture(s,pair);
      else memo.party=capture(s);
    }
    if(r.signal && ['sea','astoria','answer','disc2','nebula','reverse'].includes(id))memo.signal=r.signal;
    return memo;
  }
  function props(s,id,gender,replay=false){
    const r=s.r47;
    const data=replay?r.seen[id]:(r.current??=context(s,id));
    const flags=Object.fromEntries((data?.flags||[]).map(k=>[k,true]));
    // The last page of an older notebook didn't store its own copy of the signal.
    const echo=id==='reverse'&&(r.seen.sea?.signal||r.signal||s.whistleReading?.signal);
    return {id,gender,flags,signal:data?.signal||echo||'one',party:data?.party||[],replay,
      starter:s.starterId||1,friend:r.friend||starters[s.starterId]||5,
      mode:s.monsterArt||'remaster',page:replay?0:r.page,locked:!!data?.signal};
  }
  // The bookmark is optional, independent of r47.seen and the live event
  // queue. Opening a pre-R47 book must never opt it into new gameplay.
  function readBookmark(value){
    if(value?.v!==1||!Array.isArray(value.read))return null;
    const b={v:1,read:[...new Set(value.read.filter(validId))]};
    if(validId(value.id)&&Number.isInteger(value.page)&&value.page>=0&&value.page<S.get(value.id).pages.length){
      b.id=value.id;b.page=value.page;
    }
    if(signals.includes(value.signal))b.signal=value.signal;
    return b;
  }
  // In play, Nagi visits before the return to the workshop.
  const chapterOrder=S.all.map(row=>row.id).filter(id=>id!=='chime');
  chapterOrder.splice(chapterOrder.indexOf('glass')+1,0,'chime');
  function chapters(s,trip={}){
    const ids=new Set(Object.keys(s.r47?.seen||{}));
    // Old books have no scene log. Reconstruct only completed milestones,
    // never a global prefix ending at the highest rank (side trips are optional).
    if(!s.r47||s.r47.legacy){
      const grant=(condition,...keys)=>{if(condition)for(const id of keys)ids.add(id);};
      const won=key=>trip.wins?.includes(key);
      const a=s.arenaWins||0;
      grant(s.dialogue?.scene!=='opening','dawn','crate');
      grant(s.flags.guardCleared,'gate');
      grant(s.starterId||s.dialogue?.scene==='audience'&&s.dialogue.page>=3,'hand');
      grant(s.flags.audienceComplete&&s.starterId,'partner');
      grant(s.flags.audienceComplete&&(s.r47?.friend||s.roster.some(m=>m.origin==='scout')),'join');
      grant(s.mineCleared,'mineguard','yurane');
      grant(a,...ranks.slice(0,a));
      grant(a&&s.breedingHistory?.length,'workshop','glass','chime');
      grant(clear(s,5),'sail');
      grant(clear(s,6),'cave');
      grant((clear(s,5)||clear(s,6))&&read(s,'f-echo'),'sand');
      grant(clear(s,11),'fault');
      grant(read(s,'c-tide'),'sailor');
      grant(read(s,'c-dragon'),'scale');
      grant(clear(s,12),'pond');
      grant(clear(s,15),'sea');
      grant(clear(s,17),'reeva','tower');
      grant(clear(s,19),'nebula','memory');
      grant(read(s,'observatory-report'),'report');
      grant(campaign(s,'charted-finale'),'atlas');
      const surface=clear(s,20),inFinale=trip.route===20;
      grant(surface||inFinale,'below');
      for(const [n,floor] of [10,21,30].entries()){
        grant(surface||inFinale&&won('surface-'+floor),'disc'+(n+1));
      }
      grant(surface||inFinale&&trip.floor>=18,'upstream');
      grant(surface||inFinale&&trip.floor>=32,'drain');
      grant(surface,'guardians','astoria','rest');
      grant(campaign(s,'surface-return'),'surface-home');
      grant(s.endingViews?.surface,'surface');
      grant(s.endingViews?.surface&&campaign(s,'reverse-brief'),'again','reverse-brief');
      for(let n=0;n<7;n++){
        grant(clear(s,21+n),deepIn[n],deepOut[n]);
        const report='deep-report-'+(n+1);
        grant(campaign(s,report),report);
      }
      grant(campaign(s,'royal-audience'),'royal-audience');
      grant(s.royalWon,'royal','thanks');
      for(let n=1;n<=4;n++)grant(clear(s,28)||trip.route===28&&won('end-'+n),'gate'+n,'pass'+n);
      grant(clear(s,28),'gate5','answer','reunion','weave');
      grant(campaign(s,'reverse-return'),'reverse-home');
      grant(s.endingViews?.reverse,'reverse');
    }
    // Earlier books may have a practice route but no illustrated lesson.
    // These entries are for reading only. Never replay a creation or payout.
    const trial=firstTuning(s);
    if(trial)ids.add('tune');
    if(trial?.claimed)ids.add('tune-return');
    const list=chapterOrder.filter(id=>ids.has(id)&&!s.r47?.queue.includes(id));
    const done=new Set(s.whistleReading?.read||[]);
    const next=list.find(id=>!done.has(id));
    return {list,done,next,page:next&&s.whistleReading?.id===next?s.whistleReading.page:0};
  }
  function readingProps(s,id,gender,list){
    if(has(s,id))return props(s,id,gender,true);
    const previous=list.slice(0,list.indexOf(id));
    const flags=Object.fromEntries(previous.map(key=>[key,true]));
    const friend=s.r47?.friend||s.roster.find(m=>m.origin==='scout')?.species||starters[s.starterId]||5;
    const mode=s.monsterArt||'remaster';
    Object.assign(flags,{book:!!flags.moon,ready:!!flags.glass,f:!!flags['rank-f'],iron:s.difficultyId==='iron',
      few:s.roster.length<2,orb:!!s.orbState?.king});
    if(id==='tune-return')flags.tuneHeld=tuningHeld(s);
    const workshop=id==='workshop'||id==='chime';
    if(workshop){flags.few=true;flags.ready=false;}
    const party=partyScenes.has(id)&&!workshop?capture(s):[];
    const remembered=s.whistleReading?.signal;
    return {id,gender,flags,replay:true,mode,party,starter:s.starterId||1,friend,page:0,
      signal:s.r47?.signal||remembered||'one',locked:!!s.r47?.signal||!!(remembered&&s.whistleReading.read.includes('sea'))};
  }
  function restore(raw,s){
    const bookmark=readBookmark(raw.whistleReading);
    if(bookmark)s.whistleReading=bookmark;
    const input=raw.r47;
    if(input===undefined)return true;
    if(input?.v!==1||!Array.isArray(input.queue)||!Array.isArray(input.topics)||!input.seen ||
       typeof input.seen!=='object'||Array.isArray(input.seen)||!Number.isSafeInteger(input.page)||input.page<0)return false;
    const r=s.r47=fresh(input.legacy===true);
    const party=arr=>Array.isArray(arr)&&arr.length<=4&&arr.every(a=>Number.isSafeInteger(a?.uid)&&a.uid>0&&
      Number.isInteger(a?.species)&&!!BattleData.SPECIES[a.species]&&['classic','remaster'].includes(a.mode))
        ?arr.map(a=>({species:a.species,uid:a.uid,mode:a.mode})):null;
    function memo(m){
      if(!m||!Array.isArray(m.flags)||m.flags.some(k=>!validFlags.has(k)))return null;
      const v={flags:[...new Set(m.flags)]};
      if('party' in m){v.party=party(m.party);if(!v.party)return null;}
      if('signal' in m){if(!signals.includes(m.signal))return null;v.signal=m.signal;}
      return v;
    }
    for(const [id,m] of Object.entries(input.seen)){
      if(!validId(id)||!(r.seen[id]=memo(m)))return false;
    }
    if(input.queue.length>8||input.queue.some(k=>!validId(k)||has(s,k)))return false;
    r.queue=[...new Set(input.queue)];
    r.topics=[...new Set(input.topics.filter(t=>tips.includes(t)))];
    if(input.friend!==undefined){
      if(!Number.isInteger(input.friend)||!BattleData.SPECIES[input.friend])return false;
      r.friend=input.friend;
      if(!r.legacy&&Number.isSafeInteger(input.friendUid)&&input.friendUid>0&&input.friendUid!==s.starterUid&&
         (s.nextUid===undefined||input.friendUid<s.nextUid))r.friendUid=input.friendUid;
    }
    if(input.signal!==undefined){if(!signals.includes(input.signal))return false;r.signal=input.signal;}
    if(input.finalParty!==undefined&&!(r.finalParty=party(input.finalParty)))return false;
    if(input.current!==undefined){
      if(!r.queue.length||!(r.current=memo(input.current)))return false;
      const flags=Object.fromEntries(r.current.flags.map(k=>[k,true]));
      const page=S.pages(r.queue[0],flags)[input.page];
      if(!page)return false;
      r.page=input.page;
    }else if(input.page!==0)return false;
    return true;
  }
  function enqueue(s,...ids){
    if(!s?.r47)return false;
    let added=false;
    for(const id of ids.flat()){
      if(!validId(id)||has(s,id)||s.r47.queue.includes(id))continue;
      s.r47.queue.push(id);added=true;
    }
    return added;
  }
  function signal(s,value){
    if(pending(s)!=='sea'||!signals.includes(value)||!s.r47.current)return;
    s.r47.signal=s.r47.current.signal=value;
  }
  function finish(s,id,action){
    if(pending(s)!==id || !s.r47.current)return false;
    const r=s.r47;
    const m=r.current;
    if(id==='sea'&&!m.signal)return false;
    if(id==='tune'&&!r.topics.includes('fragments'))r.topics.push('fragments');
    // Leaving the water is deliberately repeatable, with no false "solved" entry.
    if(id!=='shore')r.seen[id]=m;
    r.queue.shift();r.page=0;delete r.current;
    if(id==='shore'&&action==='stone'&&has(s,'moon'))enqueue(s,'stone');
    if(id==='join'&&s.mira){
      s.mira.stage='done';
      if(!s.mira.seen.includes('farewell'))s.mira.seen.push('farewell');
    }
    if(id==='rank-b'&&s.arenaWins>=6)window.TrainingGround?.complete(s,'trainingStandard');
    if(id==='deep-report-7'&&!campaign(s,id)&&s.dialogue?.scene==='campaign:royal-audience')CampaignStory.complete(s,id);
    if((id==='surface'||id==='reverse')&&CampaignStory.pendingEnding(s)===id)CampaignStory.finishEnding(s,id);
    return true;
  }
  function dialogue(s){
    if(!s?.r47||!s.dialogue)return null;
    const {scene,page}=s.dialogue;
    if(scene==='opening')return ['dawn','crate'];
    if(scene==='gateFirst')return ['gate'];
    if(scene==='audience')return page===3?null:page<3?['hand']:['partner'];
    if(scene==='front:c-tide')return ['sailor'];
    if(scene==='front:c-dragon'&&page===0)return ['scale'];
    if(scene==='front:observatory-report')return ['report'];
    if(!scene.startsWith('campaign:'))return null;
    const id=scene.slice(9);
    if(id==='royal-audience'&&!campaign(s,'deep-report-7')&&clear(s,27))return ['deep-report-7',id];
    if(id==='reverse-brief'&&!s.r47.legacy)return ['again','reverse-brief'];
    const alt={'charted-finale':'atlas','surface-return':'surface-home','reverse-return':'reverse-home'}[id]||id;
    return S.get(alt)?[alt]:null;
  }
  function finishDialogue(s){
    const list=dialogue(s);
    if(!list||list.some(id=>!has(s,id)))return false;
    const key=s.dialogue.scene;
    // Keep the decorated receipt in the town's existing dialogue. Its own
    // confirm action owns the one-time dragon fragment and the unlock.
    if(key==='front:c-dragon'){
      const row=Story.current(s);
      for(let i=row.page+1;i<row.count;i++)Story.advance(s);
      return true;
    }
    for(let i=0;i<24&&s.dialogue&&s.dialogue.scene===key&&!Story.current(s)?.choices;i++)Story.advance(s);
    if(!s.dialogue)Mira.advance(s,key);
    return true;
  }
  // Only the watchman at the gate can issue the old single dragon fragment.
  const replaced=new Set(['mine-first-report','g-departure','g-hall-report','g-square-word','f-lights','f-echo','e-keepers','d-chart',
    'fault-return','b-reversal','ice-return','a-watch','a-town-watch','s-observatory','observatory-log','observatory-light','observatory-bell']);
  const introductionDue=s=>need(s,'workshop')&&(!s.r47.legacy||has(s,'rank-g'))&&!s.breedingHistory?.length;
  function extra(s,person){
    if(!s?.r47||!s.flags.audienceComplete||s.dialogue)return [];
    if(person==='synthesis' && s.arenaWins){
      if(introductionDue(s))return ['workshop','glass'];
      if(!s.r47.seen.workshop?.flags.includes('ready')&&need(s,'chime')&&workshopPair(s))return ['chime'];
    }
    if(person==='scribe'){
      if(CampaignStory.pending(s,person))return [];
      if(has(s,'stone')&&need(s,'chart')&&(has(s,'fault')||read(s,'c-tide')))return ['chart'];
      if(s.arenaWins>=5&&need(s,'moon')&&need(s,'shelf')&&(read(s,'c-tide')||has(s,'pond')))return ['shelf'];
      if((has(s,'sail')||has(s,'cave'))&&need(s,'sand'))return ['sand'];
    }
    if(person==='harborKing'&&need(s,'loan')&&has(s,'sea')&&s.arenaWins<8)return ['loan'];
    if(person==='librarian'&&clear(s,17)&&need(s,'shutters'))return has(s,'tower')?['shutters']:['tower','shutters'];
    return [];
  }
  function victory(s,route,number){
    if(route?.fragment&&route.record?.tutorial&&route.record.claimed)return ['tune-return'];
    if(!route||route.fragment||route.observation||route.starCave)return [];
    const id=route.id==='moss-mine'?0:route.sourceId??Number(route.id.slice(6));
    const no=number??route.campaignPresentation?.floor;
    if(id===20)return no===34?['rest']:[];
    if(id>=21&&id<=27)return [deepOut[id-21]];
    if(id===28)return no===5?['reunion','weave']:['pass'+no];
    return ({0:['yurane'],5:['sail'],6:['cave'],11:['fault'],12:['pond','shore'],15:['sea'],17:['tower'],19:['memory']})[id]||[];
  }
  function challenge(s,route,floor){
    if(!route||route.starCave||route.observation||route.fragment)return [];
    const id=route.id==='moss-mine'?0:route.sourceId??Number(route.id.slice(6));
    if(id===20)return ({10:['disc1'],21:['disc2'],30:['disc3'],34:['guardians']})[floor]||[];
    if(id>=21&&id<=27)return [deepIn[id-21]];
    if(id===28)return ['gate'+floor];
    return ({0:['mineguard'],17:['reeva'],19:['nebula']})[id]||[];
  }
  function clue(s){
    if(!s?.r47||!s.flags.audienceComplete)return '';
    const a=s.arenaWins;
    if(CampaignStory.objectiveStep(s))return '';
    if(a===0)return s.mineCleared?'仲間を育てるなら、坑道か水鏡の空洞へ':'苔の奥にいるユラネを探そう';
    if(a===1)return introductionDue(s)?'継晶の工房で職人の話を聞く':'仲間を育てて、Ｆランクに挑もう';
    if(a===2){
      if(!has(s,'sail')&&!has(s,'cave'))return '灰帆の隠れ道か夜玻璃洞を調べよう';
      if(!has(s,'sand'))return '東回廊のトアに、見つけた光のことを話す';
    }
    if(a===3){
      const trial=firstTuning(s);
      if(!trial)return '職人通りを北へ。金色の星の右下に調律台';
      if(!trial.claimed)return '調律台から、きらめきの森の３階へ';
      return '拾った断片を二つ合わせて、新しい星脈へ';
    }
    if(a===4&&!has(s,'fault'))return '星を割る断層で、魔物たちの足跡を追う';
    if(a===5){
      if(!read(s,'c-tide'))return '波止場の船乗りに二つの月の話を聞く';
      if(!has(s,'moon'))return has(s,'shelf')?'王立図書館の奥、右手の「手記」の棚へ':'東回廊のトアに二つの月の話を聞く';
      if(!has(s,'stone'))return clear(s,12)?'物語の手帖から沼のほとりへ戻れる':'月映しの沼で手記の話を確かめよう';
      if(!has(s,'chart'))return '東回廊のトアに沼の出来事を報告する';
      if(!read(s,'c-dragon'))return '城門のミラから伝言がある';
    }
    if(a===6)return !has(s,'sea')?'凍れる海底で潮が止まった理由を探る':!has(s,'loan')?'波止場のリーヴェに報告する':'';
    if(a===7){
      if(!clear(s,17))return '灯の消えた雷綿の高塔へ';
      if(!has(s,'shutters'))return '王立図書館の司書に、塔の「瞼」を尋ねる';
      if(!has(s,'decode'))return 'もう一度、雷綿の高塔を登ろう';
    }
    return '';
  }
  function goal(s){
    if(!s?.r47||!s.flags.audienceComplete)return null;
    if(s.arenaWins===1&&introductionDue(s))return {text:'職人通りの継晶の工房で職人の話を聞こう',room:'shops',point:'synthesis'};
    if(s.arenaWins!==8||!clear(s,19))return null;
    if(!read(s,'observatory-report'))return {text:'謁見の間でリーヴェに天測台のことを報告する',room:'throne',point:'lord'};
    if(!campaign(s,'charted-finale'))return {text:'東回廊のトアに、極星眼の居場所を聞こう',room:'corridor',point:'scribe'};
    if(s.endingViews?.surface&&!campaign(s,'reverse-brief'))return !s.r47.legacy&&!has(s,'again')?
      {text:'波止場の倉へ。ミラとあの子を追おう',room:'harbor',point:'harborKeeper'}:
      {text:'東回廊でトアに昨夜の記録を聞こう',room:'corridor',point:'scribe'};
    return null;
  }
  return Object.freeze({fresh,restore,chapters,readingProps,ranks,enqueue,pending,finish,signal,has,need,props,keepParty,recordScout,matchups,lesson,
    challenge,victory,dialogue,finishDialogue,extra,replaced,goal,clue,clear,read,campaign,workshopPair});
})();
