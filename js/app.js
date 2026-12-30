/* The UI coordinates the independent story state and exploration snapshots. */
(() => {
  'use strict';
  // A partial PWA update must never touch the save vault.
  if (window.seimyakuLoadFailed) return;
  const el = id => document.getElementById(id);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const screens = ['startScreen','difficultyScreen','heroScreen','gameScreen','battleScreen'];
  const campaignKey = CampaignVault.name;
  const keymap = {ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'};
  const modal = el('modal');
  const healKey='seimyaku2.field-heal.v1';
  let fullHeal=false,hold=null,healBusy=false,healTimer;
  try{fullHeal=localStorage.getItem(healKey)==='full';}catch{}
  const floorButton=textNode('button','','field-shortcut');
  floorButton.type='button';floorButton.id='heal-shortcut';floorButton.hidden=true;
  el('skill-shortcut').after(floorButton);
  const healToast=textNode('div','','heal-toast');
  healToast.setAttribute('role','status');healToast.hidden=true;
  function healNotice(message){
    clearTimeout(healTimer);
    (modal.open?modal:el('floorToast').parentNode).append(healToast);
    healToast.textContent=message;healToast.hidden=false;
    healTimer=setTimeout(()=>healToast.hidden=true,3100);
  }
  const modeName=full=>full?'まんたん':'ほぼまんたん';
  function healLabel(){
    floorButton.replaceChildren(textNode('span','♥','heal-heart'),textNode('span',modeName(fullHeal)),textNode('small','長押しで\n'+modeName(!fullHeal)));
    floorButton.title=modeName(fullHeal)+'（長押しで'+modeName(!fullHeal)+'）';
  }
  healLabel();
  function healOptions(){
    const box=textNode('fieldset','','jr-fx-options');
    box.id='fieldHealMode';
    box.append(textNode('legend','道中の回復'));
    for(const full of [false,true]){
      const btn=RUI.button(modeName(full)+(full?'　100％':'　90％以上'),()=>{
        if(!modal.open||modal.dataset.panel!=='settings')return;
        fullHeal=full;healLabel();
        for(const b of box.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===btn));
        try{localStorage.setItem(healKey,full?'full':'almost');}catch{healNotice('この環境では設定を保存できません。');}
      },'jr-fx-option');
      btn.setAttribute('aria-pressed',String(full===fullHeal));box.append(btn);
    }
    box.append(textNode('small','右下のハートを長押しすると、今回だけもう一方の回復を使います。'));
    return box;
  }
  function inDungeon(){return !!(story&&mine&&isPlaying()&&game.area==='mine'&&!battle);}
  function canHeal(){return inDungeon()&&!document.hidden&&!cinematic&&!loading&&!game.script&&!finalePhase&&!stopped&&!current();}
  function cancelHeal(){if(hold)clearTimeout(hold.timer);hold=null;}
  function syncFloorButton(){
    floorButton.hidden=!inDungeon();
    floorButton.disabled=modal.open||!canHeal();
    if(floorButton.disabled)cancelHeal();
  }
  function useHeal(options){
    if(healBusy||!canHeal()||(options.id?!canCommitJournal('healUse'):modal.open))return;
    if(!saveReady||!vault||staleDisk(campaignKey)){healNotice(saveBlocked||'保存処理中です。');return;}
    healBusy=true;
    try{
      const result=FieldHealing.apply(story,options);
      if(result.ok){
        hud();persist();
        HealingSound.play(BattleData.ACTIONS[options.id]?.kind==='revive'?'revive':options.id&&!BattleData.ACTIONS[options.id].all?'hp':'group');
      }
      healNotice(result.message);
      return result.ok;
    }finally{healBusy=false;}
  }
  function insideHeal(e){
    const r=floorButton.getBoundingClientRect();
    return e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom;
  }
  floorButton.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary||hold||!canHeal()||modal.open)return;
    floorButton.setPointerCapture(e.pointerId);
    const h=hold={id:e.pointerId,owner:story,run:mine,floor:game.floorNumber,room:game.roomId};
    h.timer=setTimeout(()=>{
      if(hold!==h)return;
      cancelHeal();
      if(h.owner===story&&h.run===mine&&h.floor===game.floorNumber&&h.room===game.roomId)useHeal({full:!fullHeal});
    },500);
  };
  floorButton.onpointermove=e=>{if(hold?.id===e.pointerId&&!insideHeal(e))cancelHeal();};
  floorButton.onpointerup=e=>{
    const h=hold;if(h?.id!==e.pointerId)return;
    cancelHeal();
    if(insideHeal(e)&&h.owner===story&&h.run===mine&&h.floor===game.floorNumber&&h.room===game.roomId)useHeal({full:fullHeal});
  };
  floorButton.onpointercancel=floorButton.onlostpointercapture=cancelHeal;
  floorButton.oncontextmenu=e=>e.preventDefault();
  floorButton.onclick=e=>{if(e.detail===0&&!hold)useHeal({full:fullHeal});};
  floorButton.onkeydown=e=>{if(e.repeat&&['Enter',' '].includes(e.key))e.preventDefault();};
  window.addEventListener('blur',cancelHeal);
  document.addEventListener('visibilitychange',cancelHeal);
  function floorList(){
    if(!inDungeon()||modal.dataset.panel!=='menu')return;
    const route=activeDungeon();if(!route)return;
    const rates=route.engine.frequencies(mine,game,story);
    const back=()=>{menu();el('menuFloorWild')?.focus({preventScroll:true});};
    sheet('floorWild',route.name+'　'+floorLabel(game.floorNumber,route),'出現モンスター',
      [DungeonDetail.floorViewer(story,rates)],[backButton(back)],back);
  }
  const fieldShortcuts = [el('inventory-shortcut'),el('skill-shortcut')];
  let screen = 'startScreen', difficulty = null, gender = 'male', story = null;
  let mine = null, battle = null, combatView = null;
  const stepNotices = [];
  let cinematic = false, sceneToken = 0, loading = false, goodStorage = true, choiceIndex = 0;
  let finalePhase = null, finaleChallengeRun = null, starCaveFinaleMusic = false;
  let mapSignature = '', toastTimer, frame = null, lastTime = null, redraw = true;
  let lootFrame = 0, sceneryFrame = 0;
  let modalConfirm = null, modalBack = null, campaignPanelClose = null;
  const autoTimes = new Map();
  const held = new Map();
  const activeDungeon = () => DungeonRoutes.forRun(mine,story);
  const inObservationHall = () => activeDungeon()?.observation === true && game.floorNumber===1;
  const lootActive = () => Boolean(activeDungeon()) && !inObservationHall();
  const lootHints = () => lootActive() ? FieldLoot.hints(game,mine,story) : null;
  const atFinalFloor = (g,route) => route && g.floorNumber === route.engine.floorLimit(g.lootLayout);
  function read(key) { try {return JSON.parse(localStorage.getItem(key));} catch {return null;} }
  let vault, legacy, head, protectedManual, campaign=null, saveReady=false, saveAction=false;
  let saveBlocked='', pendingSave=null, saveTask=null, readOnly=false;
  const rescueNotice='保護コピーを作成できないため、読み取り専用です。引き継ぎから記録を書き出せます。';
  const readFailure='保存領域を読み取れません。記録を消さず、端末の設定を確認して開き直してください。';
  let playMs=0, legacyTime=false, playTick=null, saveChannel=null;
  const sameData=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  function validateCampaign(raw,report=null) {
    const value=JSON.parse(raw);
    if(value?.version!==2) return null;
    const data=SaveTransfer.normalizeCampaign(value,report);
    if(!data)return null;
    if((value.story.royalWon && !data.story.royalWon) ||
       (value.story.legacyFinalOpen && !data.story.legacyFinalOpen) ||
       (value.story.dungeonClears?.includes(28) && !data.story.dungeonClears?.includes(28)))return null;
    const oldFragments=value.story.fragments, nextFragments=data.story.fragments;
    if(oldFragments?.version===2 && (!sameData(oldFragments.pieces,nextFragments?.pieces) ||
        oldFragments.nextPieceId!==nextFragments?.nextPieceId || !sameData(oldFragments.routes.map(Fragments.normalizeChart),nextFragments?.routes) ||
        !sameData(oldFragments.pending,nextFragments?.pending) ||
        oldFragments.management && (!sameData(oldFragments.management.favorites??{},nextFragments?.management?.favorites) ||
          !sameData(oldFragments.management.entries??{},nextFragments?.management?.entries))))return null;
    if(oldFragments?.version===1 && (Object.values(oldFragments.stock).reduce((a,b)=>a+b,0)!==nextFragments?.pieces.length ||
        !sameData(oldFragments.routes,nextFragments?.routes)))return null;
    return data;
  }
  function describeSave(data) {
    const {world,story:record,mine:run}=data;
    const route=world.area==='mine'?DungeonRoutes.forRun(run,record):null;
    return {place:route?`${route.name}・${floorLabel(world.floorNumber,route)}`:FixedMaps.create().rooms[world.roomId]?.name,
      progress:Story.objective(record),owned:record.roster.length};
  }
  function staleDisk(key) {return key===campaignKey && Boolean(saveBlocked || saveAction);}
  function saveWarning(message,locked=false) {
    diag.note('save-rejected',Number(locked));
    goodStorage=false;
    combatView?.stopAuto?.();
    if(locked){saveBlocked=message;pendingSave=null;}
    el('saveStatus').textContent='保存停止';
    const warning=el('saveWarning');
    warning.hidden=false;warning.textContent=message;
    if(screen==='startScreen')setScreen('startScreen');
  }
  function elapsedLabel(entry){
    const min=Math.floor((entry?.playMs??0)/60000);
    return (entry?.legacyTime?'更新後の計測 ':'プレイ時間 ')+Math.floor(min/60)+'時間'+String(min%60).padStart(2,'0')+'分';
  }
  function tickPlay() {
    const now=performance.now();
    if(playTick!==null)playMs+=Math.max(0,Math.floor(now-playTick));
    playTick=story && !document.hidden && (isPlaying() || screen==='battleScreen')?now:null;
  }
  function saved(entry) {
    head=entry;
    if(saveBlocked)return;
    goodStorage=true;el('saveWarning').hidden=true;
    autoTimes.set('town',entry.time);el('saveStatus').textContent='オートセーブ';
    try{saveChannel?.postMessage(vault.book);}catch{}
  }
  // A write finishing does not imply that the newest queued snapshot was committed.
  function saveState(){
    if(saveBlocked===CampaignVault.stale)return 'conflict';
    if(saveBlocked)return 'invalid';
    if(!goodStorage || pendingSave || saveTask)return 'failed';
    return 'committed';
  }
  function flushSave() {
    if(saveTask)return saveTask;
    if(!pendingSave || saveBlocked)return Promise.resolve(saveState()==='committed'?'unchanged':saveState());
    saveTask=(async()=>{
      while(pendingSave && !saveBlocked){
        const job=pendingSave;
        pendingSave=null;
        try {
          const begun=performance.now();diag.note('save-start');
          const entry=await vault.save(job.raw,job.data,head,job.elapsed,legacyTime);
          campaign=JSON.parse(job.raw);saved(entry);
          if(job.owner===story&&job.notices.length)announceObservationUnlocks(job.notices);
          diag.note('save-end',performance.now()-begun);
        } catch(error){
          diag.fault('save-error',error,10);
          const message=saveMessage(error);
          if(!saveBlocked)saveWarning(message,message!==CampaignVault.storageError);
          break;
        }
      }
    })().finally(()=>{saveTask=null;}).then(saveState);
    return saveTask;
  }
  // Freeze user input while saving the live adventure. Re-serialize once for
  // comparison, without replaying any operation, roll, item use or reward.
  function liveRaw(){
    return JSON.stringify({version:2,world:game.snapshot(),story,mine,battle});
  }
  function stillSaved(){
    try{return saveState()==='committed' && head && liveRaw()===head.raw;}catch{return false;}
  }
  async function protectAdventure(){
    if(!isPlaying() && screen!=='battleScreen')return true;
    if(!story || !vault || loading || saveBlocked || saveAction || stopped || !saveReady)return false;
    const owner=story,scene=sceneToken,work=persist();
    saveAction=true;
    const wasInert=modal.inert;modal.inert=true;
    try {
      await work;
      // A concurrent autosave could have superseded the one we waited for.
      return owner===story && sceneToken===scene && stillSaved();
    } finally {modal.inert=wasInert;saveAction=false;}
  }
  function unsaved(){
    const back=()=>modal.close();
    const actions=[];
    if(!saveBlocked)actions.push({id:'retrySave',label:'保存を再試行',stay:true,run:leave});
    actions.push({id:'keepAdventure',label:'冒険に戻る',primary:true,run:null});
    actions.push({id:'discardToTitle',label:'未保存分を破棄してタイトルへ',stay:true,run:()=>{
      if(saveAction || saveTask)return;
      sheet('discard-confirm','未保存分を破棄しますか？','SAVE',
        [textNode('p','保存できていない移動・入手・発見などが失われます。端末に保存済みの記録は変更しません。')],
        [backButton(unsaved),{id:'confirmDiscard',label:'未保存分を破棄する',stay:true,run:()=>{
          if(saveAction || saveTask)return;
          pendingSave=null;
          closeThen(()=>finishLeave(true));
        }}],unsaved);
      el('journalBack').focus({preventScroll:true});
    }});
    sheet('unsaved','保存できていません','SAVE',[
      textNode('p',saveBlocked||CampaignVault.storageError,'save-feedback'),
      textNode('p','今の冒険は画面に残っています。アプリを終了すると未保存分が失われます。','kbd-note')
    ],actions,back);
    el('keepAdventure').focus({preventScroll:true});
  }
  async function leave(){
    if(saveAction || !isPlaying() || !modal.open)return;
    if(!await protectAdventure()){if(modal.open)unsaved();return;}
    if(modal.open)closeThen(()=>finishLeave(false));
  }
  function finishLeave(discard){
    if(!discard && !stillSaved()){unsaved();return;}
    if(discard){
      pendingSave=null;
      if(!saveBlocked){goodStorage=true;el('saveWarning').hidden=true;}
    }
    MonsterArt.use(null);resetInputs();sceneToken++;cinematic=false;finalePhase=null;starCaveFinaleMusic=false;
    DungeonFinale.dismiss();game.setPaused(true);if(frame!=null)cancelAnimationFrame(frame);frame=null;
    story=null;mine=null;battle=null;playMs=head?.playMs??0;playTick=null;
    setScreen('startScreen');el('resume').focus({preventScroll:true});
  }
  function nonRegressing(value) {
    const before=campaign?.story, next=value.story;
    if(before?.skillBooks?.found?.some(id=>!next.skillBooks?.found?.includes(id)))return false;
    if(before?.skillBooks?.acquired?.some(id=>!next.skillBooks?.acquired?.includes(id)))return false;
    const old=before?.streak,current=next.streak;
    if(old && (!current || old.serial>current.serial || old.best>current.best ||
      old.transactions>current.transactions ||
      Object.keys(old.purchased).some(key=>!current.purchased[key]) ||
      Object.entries(old.first).some(([n,row])=>!current.first[n] ||
        Object.keys(row).some(key=>current.first[n][key]!==row[key]))))return false;
    return !before || (!before.starterId || before.starterId===next.starterId) &&
      (!before.royalWon || next.royalWon) && (!before.legacyFinalOpen || next.legacyFinalOpen) &&
      (!CampaignStory.royalOpen(before) || CampaignStory.royalOpen(next)) &&
      (!before.dungeonClears?.includes(28) || next.dungeonClears?.includes(28)) &&
      (!before.flags.guardCleared || next.flags.guardCleared) && (!before.flags.audienceComplete || next.flags.audienceComplete) &&
      (before.nextUid??0)<=(next.nextUid??0) && (before.arenaWins??0)<=(next.arenaWins??0) &&
      (before.fragments?.nextId??0)<=(next.fragments?.nextId??0) &&
      (before.fragments?.nextPieceId??0)<=(next.fragments?.nextPieceId??0);
  }
  function persist() {
    if (stopped || (!isPlaying() && screen !== 'battleScreen') || loading || !game.floor || !saveReady || saveAction || saveBlocked || !vault)return;
    tickPlay();
    try {
      const world=game.snapshot();
      if(!story || !['town','mine'].includes(world.area)){saveWarning(CampaignVault.corrupt,true);return;}
      if(MasterNotes.resolve(story))showToast('マスターのメモの謎が解けた！');
      Story.pruneArt(story);
      const value={version:2,world,story,mine,battle};
      const opened=isPlaying()&&!battle&&!cinematic?ObservationRoutes.notifyNew(story):[];
      const raw=JSON.stringify(value);
      if(!pendingSave && !saveTask && head?.raw===raw && playMs-(head?.playMs??0)<60000 && goodStorage)return Promise.resolve('unchanged');
      const data=validateCampaign(raw);
      if(!nonRegressing(value) || !data){saveWarning(CampaignVault.corrupt,true);return;}
      const notices=pendingSave?.owner===story?pendingSave.notices.concat(opened):opened;
      pendingSave={raw,data,elapsed:playMs,owner:story,notices};
      return flushSave();
    } catch(error) {diag.fault('save-error',error,10);saveWarning(CampaignVault.corrupt,true);}
  }
  function labelSound() {
    const b = el('sound'), on = GameSound.enabled;
    b.querySelector('use').setAttribute('href',on?'#i-sound':'#i-mute');
    b.setAttribute('aria-label',on?'すべての音をミュート':'ミュートを解除'); b.setAttribute('aria-pressed',String(on));
  }
  el('sound').onclick=()=>GameSound.toggle();
  window.addEventListener('seimyaku-audio-settings',labelSound);
  labelSound();
  const say = kind => GameSound.play(kind);
  function lootSound(receipt) {
    // A mixed chest plays one cue. A capped prize left on the ground plays none.
    if(receipt.kind==='gold' && receipt.amount>0)say('gold');
    else if(receipt.amount>0 || receipt.extras?.some(extra=>extra.amount>0))say('select');
  }
  function textNode(tag,txt,cls) {const n=document.createElement(tag);if(cls)n.className=cls;n.textContent=txt;return n;}
  function starterImage(id,uid) { return MonsterArt.image(id,uid); }
  function setScreen(id) {
    cancelHeal();healToast.hidden=true;
    diag.note('transition',screens.indexOf(id));
    tickPlay();screen = id;tickPlay();for(const s of screens) el(s).hidden=s!==id;
    document.body.classList.toggle('playing',isPlaying()); window.scrollTo(0,0);
    syncMusic();
    if(id==='startScreen') {
      checkTitleJson();
      for(const key of ['resume','newGame','titleSaveRecovery','titleSaveTransfer'])el(key).disabled=!saveReady||!library;
      const summary=el('saveSummary');summary.hidden=saveReady && !!library;
      summary.textContent=saveReady?saveBlocked:'本編の保存記録を検証しています…';
    }
  }
  function syncMusic() {
    if(loading)return;
    let track=null;
    if(screen==='gameScreen' || screen==='battleScreen') {
      const enteringDungeon=game.area==='mine' && isPlaying() && cinematic && !finalePhase;
      const route=game.area==='mine' && !enteringDungeon ? activeDungeon() : null;
      track=game.area==='town' || enteringDungeon ? 'town' : route?.fragment ? 'fragment' :
        route?.campaign && route.definition?.deep ? 'deepDungeon' : 'dungeon';
      const chapterBoss=battle && CampaignDungeons.phaseForBattle(battle);
      if(starCaveFinaleMusic || (chapterBoss && battle.dungeonId===29 &&
         battle.floorNumber===100 && battle.outcome!=='lose'))track='amaterasu';
      else if(chapterBoss && battle.outcome!=='lose')track=chapterBoss.music || (battle.dungeonId===20 && battle.floorNumber===34 ? 'finalBoss' : 'boss');
      else if(screen==='battleScreen' && battle) {
        if(battle.kind==='arena')track=battle.royal?'royal':'arena';
        else if(!battle.outcome)track=battle.kind==='boss' || battle.encounter?.kind==='boss' ? 'boss' : 'battle';
        else if(battle.outcome==='lose')track='town';
      }
    }
    window.AdventureMusic?.setScene(track);
  }
  // R47. The scene player owns input only while a frame is on screen. World
  // transitions still pass through the existing story, guide and battle APIs.
  const tale=window.WhistleStory;
  function fieldAfterTale(last,after) {
    cinematic=false;
    resetInputs();
    if(battle){
      const interlude=battle.campaignInterlude;
      if(interlude)delete battle.campaignInterlude;
      mountCombat({resumed:!interlude&&last!=='royal'});
      return;
    }
    syncMusic();syncDialogue();persist();schedule();
    if(cinematic)return;
    if(after){after();return;}
    // Recover the non-combat continuation from the completed scene, even
    // after restoring a book. Replays never enter fieldAfterTale.
    if(last==='join'&&mine){topic('join');return;}
    if(game.area==='town'&&!current()){
      if(last==='tune'&&DungeonRoutes.atFragmentGate(game)){
        openFragments();return;
      }
      if((last==='glass'||last==='chime')&&game.room.key==='shops'&&game.interaction()?.id==='synthesis'){
        topic('workshop',workshopSuggestion);return;
      }
      if(last==='moon'&&game.room.key==='library'){
        libraryEvent({id:'bookshelf',shelf:'F'});return;
      }
    }
    // No function is stored in a save. A reloaded pre-boss frame can only
    // start the encounter physically present at the saved guardian.
    const route=activeDungeon();
    if(route&&mine&&tale.challenge(story,route,game.floorNumber).includes(last)&&route.engine.atGuardian(game)){
      startEncounter(route.engine.boss(mine,game,story));return;
    }
    if(!current()&&resumeMira())return;
    if(!current())maybePlayEnding();
    if(!cinematic&&!modal.open)el('gameCanvas').focus({preventScroll:true});
  }
  function reel(ids=[],after=null){
    if(!story?.r47||!isPlaying()||WhistlePlayer.active||cinematic||modal.open)return false;
    tale.enqueue(story,ids);
    if(!tale.pending(story))return false;
    const owner=story,token=sceneToken;
    const active=()=>owner===story && isPlaying() && token===sceneToken && !stopped;
    resetInputs();cinematic=true;game.setPaused(true);el('dialogue').hidden=true;
    el('floorToast').classList.remove('show');
    for(const b of fieldShortcuts)b.disabled=true;
    function step(){
      if(!active())return;
      const id=tale.pending(owner);
      const data=tale.props(owner,id,game.gender);
      const battleNext=['royal','astoria','answer','mineguard','reeva','nebula','guardians','disc1','disc2','disc3',
        'root','shell','frost','tablet','fall','furnace','garden','gate1','gate2','gate3','gate4','gate5'].includes(id);
      WhistlePlayer.play(data,{
        // Only the last illustration before returning to play gets a closing beat.
        linger:action=>id!=='tune'&&owner.r47.queue.length===1&&!(id==='shore'&&action==='stone'&&tale.has(owner,'moon')),
        last:battleNext?'戦いへ':id==='tune'?'調律してみる':id==='tune-return'?'話を終える':id==='scale'?'受け取る':id==='reverse'?'街へ戻る':id==='hand'?'相棒を選ぶ':id==='reunion'?'見届ける':'進む　▸',
        page(n){if(active()){owner.r47.page=n;persist();}},
        choose(key,value){if(active()&&key==='signal')tale.signal(owner,value);},
        finish(action){
          if(!active())return;
          if(!tale.finish(owner,id,action)){step();return;}
          if(tale.pending(owner)){step();return;}
          tale.finishDialogue(owner);
          fieldAfterTale(id,after);
        }
      });
    }
    step();return true;
  }
  function replayTale(id){
    if(!tale.has(story,id)||!isPlaying()||cinematic||battle||modal.open)return;
    const owner=story;
    resetInputs();cinematic=true;game.setPaused(true);
    WhistlePlayer.play(tale.props(owner,id,game.gender,true),{linger:()=>true,finish(){
      if(story!==owner)return;
      cinematic=false;syncMusic();syncPause();schedule();taleIndex(id);
    }});
  }
  function readingList(){
    return tale.chapters(story,mine?{route:activeDungeon()?.sourceId,floor:game.floorNumber,wins:mine.campaignWins}:{});
  }
  function startsChapter(list,index){
    return index>0&&index<list.length&&WhistleScript.get(list[index]).part!==WhistleScript.get(list[index-1]).part;
  }
  function readTogether(first,resume=false){
    if(!story||!isPlaying()||battle||cinematic||modal.open||WhistlePlayer.active)return;
    const owner=story,token=sceneToken;
    const active=()=>owner===story&&token===sceneToken&&!stopped&&isPlaying();
    const {list,done,next,page}=readingList();
    if(!list.includes(first)||(!done.has(first)&&first!==next))return;
    const mark=owner.whistleReading??={v:1,read:[]};
    resetInputs();cinematic=true;game.setPaused(true);
    function back(){
      cinematic=false;syncMusic();syncPause();schedule();taleIndex();
    }
    function open(index,at=0){
      if(!active())return;
      const id=list[index],more=index+1<list.length;
      const data=tale.readingProps(owner,id,game.gender,list);
      const firstRead=!done.has(id);
      const rows=WhistleScript.pages(id,data.flags);
      // A newly earned optional scene can change a reconstructed branch.
      // Never resume past an unanswered choice on that branch.
      if(!rows[at])at=0;
      if(id==='sea'&&!mark.signal&&!data.locked&&at>1)at=1;
      const started=WhistlePlayer.play({...data,serial:true,firstRead,page:at},{
        last:!more?'手帖に戻る':startsChapter(list,index+1)?'次の章を読む　▸':'次の話へ　▸',
        linger:()=>!more,
        page(n){
          if(!active()||!firstRead)return;
          mark.id=id;mark.page=n;persist();
        },
        choose(key,value){
          if(active()&&key==='signal'&&firstRead)mark.signal=value;
        },
        finish(action){
          if(!active())return;
          if(action==='exit'){back();return;}
          if(firstRead){
            done.add(id);mark.read.push(id);
            delete mark.id;delete mark.page;persist();
          }
          if(more)open(index+1);else back();
        }
      });
      if(!started)back();
    }
    open(list.indexOf(first),resume&&first===next?page:0);
  }
  function readingCard(body,plan){
    const {list,done,next,page}=plan;
    if(!list.length)return;
    const count=list.filter(id=>done.has(id)).length;
    const card=textNode('section','','ws-reading');
    const top=textNode('div','','ws-reading-top');
    const id=next||list[0],scene=WhistleScript.get(id);
    const thumb=WhistleArt.thumbnail(tale.readingProps(story,id,game.gender,list));
    if(thumb){thumb.querySelector('img').loading='eager';top.append(thumb);}
    const label=textNode('div','');
    const part=/^[A-GS]$/.test(scene.part)?scene.part+'ランク':scene.part;
    label.append(textNode('small',next?part+(page?'　しおり '+(page+1)+'頁':''):count+'話読了'),
      textNode('strong',next?scene.title:'旅に追いついた！'));
    top.append(label);card.append(top);
    const note=next?'一話読み終えると、次の話が開きます。途中で閉じても、続きから読めます。':
      done.has('reverse')?'最後まで読んでくれて、ありがとう。':'旅が進むと、新しい話がここに届きます。';
    card.append(textNode('p',note));
    const controls=textNode('div','','ws-reading-controls');
    const fromStart=()=>closeThen(()=>readTogether(list[0]));
    const continuing=next&&(count||page);
    const resumeLabel=page?'しおりの続きから':startsChapter(list,list.indexOf(next))?'次の章を読む':'次の話を読む';
    const main=RUI.button(continuing?resumeLabel:'最初から読む',
      continuing?()=>closeThen(()=>readTogether(next,true)):fromStart,'primary');
    main.id='readStory';controls.append(main);
    if(continuing)controls.append(RUI.button('最初から読む',fromStart,'sub-action'));
    card.append(controls);body.append(card);
  }
  function taleIndex(focusId){
    if(!story||battle||cinematic)return;
    const keeper=story,body=textNode('div','','jr-page ws-album');
    const plan=readingList();
    readingCard(body,plan);
    const add=(label,fn,cls='')=>{const b=RUI.button(label,fn,'jr-row-button '+cls);body.append(b);return b;};
    if(!story.r47){
      body.append(textNode('p','旧版のままでも読めます。切り替え後の保存にはR47以降が必要です。旧版の記録を残すなら、先に「セーブ引き継ぎ」で書き出してください。','ws-note'));
      if(game.area==='town'&&!current())add('この先をＲ４７で遊ぶ',()=>{
        if(keeper!==story||staleDisk(campaignKey)||keeper.r47)return;
        keeper.r47=tale.fresh(true);
        const scout=keeper.roster.find(m=>m.origin==='scout');
        if(scout)tale.recordScout(keeper,scout);
        persist();hud();taleIndex();
      });
      if(CampaignStory.availableEndings(story).length)add('これまでのエンディング',openEndingArchive);
    }
    const clue=tale.clue(story);
    if(clue)body.append(textNode('p','手がかり　'+clue,'ws-note'));
    const go=(id,ids,txt)=>{const b=add(txt,()=>closeThen(()=>reel(ids)),'ws-unread');b.dataset.tale=id;};
    const s=story;
    if(s.r47&&game.area==='town'){
      if(tale.clear(s,12)&&!tale.has(s,'stone'))go('shore',tale.has(s,'pond')?['shore']:['pond','shore'],'月映しの沼のほとりへ　再戦なし');
      if(tale.has(s,'pond')&&!tale.has(s,'moon'))body.append(textNode('p','星灯城の正面広間から西へ。図書館奥の右の棚で、冒険者の手記を探そう。','ws-note'));
      if(tale.read(s,'c-tide')&&!tale.read(s,'c-dragon'))body.append(textNode('p','伝言　城門のミラが呼んでいる。','ws-note'));
      if(tale.has(s,'sea')&&s.arenaWins<8&&!tale.has(s,'loan'))body.append(textNode('p','波止場で見張りをしている王様に合図を報告できる。','ws-note'));
      if(tale.clear(s,17)&&!tale.has(s,'decode'))body.append(textNode('p',tale.has(s,'shutters')?'もう一度、雷綿の高塔を最初から登ろう。':'王立図書館の司書に塔の「瞼」を尋ねよう。','ws-note'));
      if(s.endingViews?.surface&&!tale.campaign(s,'reverse-brief')&&!tale.has(s,'again'))go('again',['again'],'波止場の倉に向かう');
      if(s.r47.legacy){
        for(const [no,id] of [[11,'fault'],[15,'sea'],[17,'tower']]){
          if(tale.clear(s,no)&&!tale.has(s,id)&&!(no===15&&s.endingViews?.surface))
            go(id,[id],'調査する　'+WhistleScript.get(id).title);
        }
        if(CampaignStory.availableEndings(s).some(k=>!tale.has(s,k)))add('旧版のエンディング',openEndingArchive);
      }
    }
    const known=plan.list.filter(id=>tale.has(s,id)||plan.done.has(id)).map(id=>WhistleScript.get(id));
    const list=textNode('div','','ws-index');
    const bar=textNode('div','','ws-jump');
    const pick=textNode('select','','ws-go');
    pick.dataset.r42='1';pick.setAttribute('aria-label','読んだ章に移動');
    pick.append(new Option('章を選ぶ',''),new Option('手帖の先頭','top'));
    bar.append(textNode('strong','回想　'+known.length+'場面'),pick);
    const headers=new Map();
    let target;
    for(const row of known){
      if(!headers.has(row.part)){
        const label=/^[A-GS]$/.test(row.part)?row.part+'ランク':row.part;
        const heading=textNode('h3',label,'ws-chapter');
        headers.set(row.part,heading);
        list.append(heading);pick.append(new Option(label,row.part));
      }
      const b=RUI.button(row.title,()=>closeThen(()=>tale.has(s,row.id)?replayTale(row.id):readTogether(row.id)),'jr-row-button');
      const thumb=WhistleArt.thumbnail(tale.readingProps(s,row.id,game.gender,plan.list));
      if(thumb)b.prepend(thumb);
      b.dataset.recall=row.id;
      if(row.id===focusId)target=b;
      list.append(b);
    }
    pick.onchange=()=>{
      const anchor=headers.get(pick.value);
      if(pick.value==='top')el('dialogBody').scrollTop=0;
      else if(anchor){
        anchor.scrollIntoView({block:'start'});
        anchor.nextElementSibling?.focus({preventScroll:true});
      }
      pick.value='';
    };
    if(!plan.list.length)list.append(textNode('p','旅を進めると、ここに物語が記録されます。','ws-note'));
    if(known.length)body.append(bar,textNode('p','読み返しても、旅の進行や持ち物は変わりません。','ws-note'));
    body.append(list);
    sheet('r47Index','二度の口笛','物語の手帖',[body],[backButton(menu)],menu);
    if(target){target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'});}
  }
  function workshopSuggestion(){
    const owner=story,ids=tale.workshopPair(owner);
    if(!ids){workshop();return;}
    const pair=textNode('div','','ws-pair');
    for(const uid of ids){
      const mon=owner.roster.find(m=>m.uid===uid);
      const cell=textNode('div',''),image=starterImage(mon.species,uid);
      if(image)cell.append(image);
      cell.append(textNode('b',mon.nickname||BattleData.SPECIES[mon.species].name),
        textNode('span','#'+uid+'　Lv.'+mon.lv));
      pair.append(cell);
    }
    sheet('r47Pair','継晶の工房','三つ目の音',[pair,
      textNode('p','この二匹から生まれる子を見てみる？　候補を見るだけなら、二匹は手元に残るよ。','ws-note')],[
      {id:'pairLater',label:'また今度'},
      {id:'pairPreview',label:'見てみる',primary:true,run:()=>{
        if(owner===story)workshop(null,null,tale.workshopPair(owner));
      }}
    ]);
    el('pairLater').focus({preventScroll:true});
  }
  const topics={
    join:['新しい仲間','勧誘した仲間は控えに入るよ。職人通りの預かり所で出撃メンバーと入れ替えよう。','party'],
    guardian:['初めての守護獣','野生の魔物よりずっと手ごわいよ。肉で誘うことはできないから、回復と作戦を忘れずに。','combat'],
    workshop:['継晶の工房','Ｇ優勝後、Lv.10以上の二匹で子の候補を比べよう。配合すると親二匹は手元を離れるよ。残したい子には預かり所で「配合保護」を。','breed'],
    ranch:['預かり所','控えの子を選んで、出撃の四枠に迎えよう。枠が足りなければ「交換へ」。配合の親にしたくない子は「配合保護」で守れるよ。','party'],
    fragments:['星脈の調律台','職人通りから北へ。金色の星の右下が調律台だよ。最初は借りた断片で「きらめきの森」を開いて、３階のヌシを倒そう。そのあとは手持ちの断片を２個使うよ。作った星脈には何度でも行けるからね。','mine'],
    armory:['武器屋','装備できる仲間を見てから選ぼう。能力の変化も忘れずに。','town'],
    shop:['道具屋','帰灯石と野草薬を忘れずに。仲間を増やしたいなら、香草肉も持っていこう。','town'],
    arena:['格闘場','職人通りを東に抜けて、前庭の北の建物に入ろう。左の受付でＧランクに挑めるよ。三回戦を勝ち抜くと、新たな星路が開くよ。','arena'],
    bookshop:['継技の書房','広場の右上、本の看板が目印だよ。店の前で「調べる」を押してみて。買った書を１冊使うと、仲間１匹に新しいスキルを教えられるよ。','skill'],
    shops:['職人通りの四つの店','お店の前で「調べる」を押してね。仲間が増えたら左下の預かり所へ。','town'],
    waystone:['結晶の道標','金色の星の下で、上を向いてね。「調べる」を押したら、まずは「苔灯りの坑道」へ行ってみよう。','mine'],
    training:['修練場','仲間を育てるための連戦だよ。受付で条件を確かめよう。','combat'],
    inn:['三日月亭','休みたいときは店主へ。お客さんから魔物たちの話も聞けるよ。','town']
  };
  const topicMaps={bookshop:'bookshop',shops:'shops',waystone:'trail',shop:'shop',armory:'weapon',ranch:'ranch',
    workshop:'workshop',arena:'arenaExterior',inn:'inn'};
  const townStops=['bookshop','shops','waystone'];
  function topicIndex(){
    const list=textNode('div','','ws-topic-list');
    const entries=new Set([...Object.keys(topicMaps),...story.r47.topics]);
    for(const id of entries){
      const btn=RUI.button(id==='shops'?'職人通り':topics[id][0],()=>topicView(id,null,topicIndex),'jr-row-button');
      btn.dataset.topic=id;list.append(btn);
    }
    sheet('r47Topics','ミラの街案内','TOPIC',[list],[backButton(menu)],menu);
  }
  function topicView(id,done,back){
    const [title,copy,chapter]=topics[id],body=[];
    const map=topicMaps[id],index=townStops.indexOf(id);
    if(map)body.push(StarterGuide.townMap(map,game.gender));
    if(id==='shops'){
      const key=textNode('div','','ws-shop-key');
      for(const [shop,job] of [['道具屋','薬と勧誘用の肉'],['武器屋','武器の購入・装備'],['預かり所','出撃と控えの交代'],['継晶の工房','Ｇランク優勝で配合']]){
        const row=textNode('div','');row.append(textNode('b',shop),textNode('span',job));key.append(row);
      }
      body.push(key);
    }
    body.push(textNode('p',copy,'ws-note'));
    const heading=!back&&cinematic&&index>=0?'TOPIC　ミラの街案内　'+(index+1)+' / 3':'TOPIC';
    sheet('r47Tip',title,heading,body,[
      {id:'topicDetail',label:'詳しく見る',stay:true,run:()=>StarterGuide.open({sheet,state:{gender:game.gender},back:()=>topicView(id,done,back),chapter})},
      {id:'topicNext',label:back?'一覧に戻る':'続ける',primary:true,stay:!!back,run:back||done}
    ],back);
    el('topicNext').focus({preventScroll:true});
  }
  let topicReturn=null;
  function topic(id,after,tour=false){
    if(!story?.r47||story.mira?.skip||story.r47.legacy||story.r47.topics.includes(id)||!topics[id]){
      after?.();return;
    }
    const owner=story;
    const mark=()=>{owner.r47.topics.push(id);persist();};
    // Reloading an unread tour stop should still show its directions.
    if(!tour)mark();
    const done=()=>{
      if(topicReturn!==done)return;
      topicReturn=null;
      if(owner!==story)return;
      if(tour)mark();
      after?.();
    };
    topicReturn=done;
    topicView(id,done);
  }
  function storyAt(g,event){
    const id=event.id;
    if(!story?.r47||!story.flags.audienceComplete||g.area!=='town')return false;
    if(id==='harborKeeper'&&!story.roster.length)return false;
    if((id==='harborKeeper'||id==='sailor')&&story.endingViews?.surface&&!tale.campaign(story,'reverse-brief')&&
        !story.r47.legacy&&!tale.has(story,'again'))return reel(['again']);
    const extra=tale.extra(story,id);
    if(extra.length)return reel(extra);
    if(id==='bookshelf'&&game.room.key==='library'&&event.shelf==='F'&&story.arenaWins>=5){
      // Catalogue stays accessible, including before meeting the scribe.
      return false;
    }
    const tip=({arena:'arena',ranch:'ranch',shop:'shop',armory:'armory',trainingHall:'training',
      bookshop:'bookshop',inn:'inn'})[id];
    if(!tip||story.mira?.skip||story.r47.legacy||story.r47.topics.includes(tip))return false;
    topic(tip,()=>onInteraction(g,event));return true;
  }
  function afterInterlude(prepared,scene){
    if(!story?.r47||!['answer','astoria'].includes(scene))return false;
    if(reel([scene]))return true;
    // A retry resumes the next fight, never its first half or its recovery.
    if(prepared===battle){delete prepared.campaignInterlude;mountCombat();}
    return true;
  }

  function isPlaying(){return screen==='gameScreen';}
  function current(){return game.area==='town' && story ? Story.current(story) : null;}
  function locked(){return !isPlaying() || modal.open || cinematic || Boolean(current());}
  function genderChoice(v) {
    gender=v;for(const b of all('.choice')) {const selected=b.dataset.gender===v;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected));}
  }
  for(const d of Story.difficulties) {
    const b=document.createElement('button');b.className='mode-row';b.dataset.difficulty=d.id;b.setAttribute('aria-pressed','false');
    const sigil=textNode('span',({normal:'✧',hard:'◆',iron:'◇'})[d.id],'mode-sigil'), desc=document.createElement('span');
    desc.append(textNode('b',d.name),textNode('small',d.desc));b.append(sigil,desc);
    b.onclick=()=>{difficulty=d.id;for(const o of all('.mode-row'))o.setAttribute('aria-pressed',String(o===b));el('difficultyNext').disabled=false;say('select');};
    el('difficulties').append(b);
  }
  for(const b of all('.choice')) {const g=b.dataset.gender;b.onclick=()=>{genderChoice(g);say('select');};}
  function chooseMode() {difficulty=null;el('difficultyNext').disabled=true;all('.mode-row').forEach(b=>b.setAttribute('aria-pressed','false'));genderChoice('male');setScreen('difficultyScreen');say('select');}
  el('difficultyBack').onclick=()=>setScreen('startScreen');el('heroBack').onclick=()=>setScreen('difficultyScreen');
  el('difficultyNext').onclick=()=>{if(!difficulty)return;el('selectedMode').textContent=`難易度　${Story.getDifficulty(difficulty).name}`;setScreen('heroScreen');say('select');};

  function showHeld(dir) {for(const b of all('.pad [data-dir]'))b.classList.toggle('held',b.dataset.dir===dir);}
  function resetInputs(){cancelHeal();held.clear();game.clearInput();showHeld(null);}
  function syncPause(){
    syncFloorButton();
    const talking=Boolean(current());
    game.setPaused(!isPlaying() || modal.open || Boolean(finalePhase) || (!cinematic && talking));
    for(const button of fieldShortcuts)button.disabled=!story || !isPlaying() || cinematic || talking;
  }
  function faceToward(actor,p) {const dx=p.x-actor.x,dy=p.y-actor.y;if(!dx&&!dy)return actor.dir;return Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');}
  function people(g,r) {
    let list=r.npcs||[];
    if(!story)return list;
    if(r.key==='harbor'&&tale.extra(story,'harborKing').length)
      list=[...list,{id:'harborKing',role:'lieve',x:10,y:6,dir:'down'}];
    if(r.key==='trail' && Fragments.unlocked(story))list=[...list,{id:'fragmentKeeper',role:'keeper',x:11,y:7,dir:'left'}];
    const scene=Story.current(story);
    if(r.key==='square' && scene?.scene==='opening') list=[...list,{id:'gateGuard',role:'mira',x:9,y:8,dir:'down'}];
    if(scene?.actor && r.id===g.roomId && g.player) list=list.map(n=>n.id===scene.actor?{...n,dir:faceToward(n,g.player)}:n);
    return Mira.people(story,g,r,list);
  }
function libraryMove(key,x=9,y=11,dir='up'){
    const token=sceneToken,owner=story;
    resetInputs();cinematic=true;game.setPaused(true);
    const shade=textNode('div','','libraryShade');document.body.append(shade);
    setTimeout(()=>{
      if(token!==sceneToken||story!==owner||!isPlaying()){shade.remove();return;}
      game.finishScript(false);game.motion=null;game.stride=0;
      game.roomId=game.floor.byKey[key];game.visited.add(game.roomId);
      game.player={x,y,dir};game.invalidatePaint();resetInputs();mapSignature='';
      cinematic=false;syncPause();redraw=true;game.emit('onChange');schedule();
      shade.classList.add('lift');setTimeout(()=>shade.remove(),180);
    },155);
  }
  function libraryEvent(event){
    const owner=story,room=game.room.key,L=RoyalLibrary;
    const exit=()=>modal.close();
    function note(title,msg,back=exit){
      sheet('libraryNote',title,game.room.name,[textNode('p',msg,'libraryNote')],[backButton(back)],back);
    }
    function failed(){
      note('記録できませんでした',saveBlocked||CampaignVault.storageError);
    }
    async function record(change){
      const ok=await commitTown(owner,d=>{change(d.library);return true;});
      if(!ok && modal.open && story===owner)failed();
      return ok;
    }
    if(!L.inside(game.room))return false;
    if(event.id==='libraryOut'){
      libraryMove('library',9,4,'down');
      return true;
    }
    if(event.id==='celestial'){
      if(L.rank(owner)<5)note('天球儀','天球儀の台座に、小さな継ぎ目がある。耳を寄せると、足元から風の音がした。');
      else if(owner.library.vaultOpened)libraryMove('vault');
      else{
        sheet('libraryUnlock','天球儀','王立図書館',[textNode('p','天球儀に刻まれた星々が、呼応するように輝き始めた。……カチリ。足元に、地下へ続く階段が現れた！','libraryNote'),textNode('p','地下へ降りますか？')],
          [{label:'降りる',primary:true,run:()=>libraryMove('vault')},{label:'今はやめる'}]);
        record(s=>s.vaultOpened=true).then(ok=>{if(ok){redraw=true;hud();schedule();}});
      }
      return true;
    }
    if(event.id!=='bookshelf')return false;
    const shelf=event.shelf,final=room==='vault' && shelf==='E';
    const title=L.names[room][shelf.charCodeAt(0)-65];
    const list=L.books.filter(b=>b.room===room&&b.shelf===shelf);
    let offset=0,last=0;
    function catalog(){
      const box=textNode('div','','libraryScroll libraryList');
      if(room==='library'&&shelf==='F'&&owner.r47&&owner.arenaWins>=5){
        const item=textNode('button','');
        const known=tale.has(owner,'moon');
        item.append(textNode('span','月を釣る男'),textNode('small',known?'既読':'未読'));
        item.classList.toggle('fresh',!known);item.dataset.book='moon';
        item.onclick=()=>closeThen(()=>known?replayTale('moon'):reel(['moon']));
        box.append(item);
      }
      list.forEach((b,i)=>{
        const can=L.available(owner,b),read=owner.library.readIds.includes(b.id);
        const item=textNode('button','');
        item.append(textNode('span',can?b.title:'封じられた本'),textNode('small',can?read?'既読':'未読':'封印'));
        item.classList.toggle('sealed',!can);item.classList.toggle('fresh',can&&!read);
        item.onclick=()=>{offset=box.scrollTop;last=[...box.children].indexOf(item);readBook(b);};
        box.append(item);
      });
      sheet('libraryShelf',list.some(b=>L.available(owner,b))?title:'封じられた書架',game.room.name,[box],[{label:'棚を離れる'}]);
      box.children[last].focus({preventScroll:true});box.scrollTop=offset;
    }
    function readBook(b){
      const back=final?exit:catalog;
      if(!L.available(owner,b)){
        note(final?'中央の禁書台':'封じられた本',final?'金の鎖が、赤い本を固く封じている。':'ずいぶんと難しい内容だ。今の自分には、まだ理解できそうにない。',back);
        return;
      }
      const showDoor=final&&!owner.library.unbound&&!owner.library.readIds.includes(b.id);
      const parts=b.sections.filter(s=>s.heading!=='扉');
      let chapterOffset=0;
      function page(end=false){
        const article=textNode('article','','libraryScroll libraryText');
        article.tabIndex=0;
        const sections=final?(end?parts.slice(-1):parts.slice(0,-1)):parts;
        for(const section of sections){
          if(section.heading)article.append(textNode('h3',section.heading));
          for(const p of section.paragraphs)article.append(textNode('p',p));
        }
        const status=textNode('small',owner.library.readIds.includes(b.id)?'既読':'','libraryStamp');
        const actions=[backButton(end?()=>page(false):back)];
        if(final&&!end)actions.push({label:'最後の頁へ',primary:true,stay:true,run:()=>{chapterOffset=article.scrollTop;page(true);}});
        sheet('libraryRead',b.title,title,[article,status],actions,end?()=>page(false):back);
        article.focus({preventScroll:true});
        if(!end)article.scrollTop=chapterOffset;
        const next=el('modalBtns').lastElementChild;
        if(final&&!end)next.disabled=true;
        let busy=false;
        const reached=async()=>{
          if(!article.isConnected||!modal.open||!article.clientHeight||article.scrollHeight-article.scrollTop-article.clientHeight>2)return;
          if(final&&!end){next.disabled=false;return;}
          if(busy||owner.library.readIds.includes(b.id))return;
          busy=true;
          if(await record(s=>s.readIds.push(b.id)))status.textContent='既読';
        };
        article.onscroll=reached;requestAnimationFrame(reached);
        article.onkeydown=e=>{
          if(e.key!=='Enter'&&e.key!==' ')return;
          e.preventDefault();if(e.repeat)return;
          if(article.scrollTop+article.clientHeight<article.scrollHeight-2)article.scrollBy(0,article.clientHeight-32);
          else if(final&&!end&&!next.disabled)next.click();
        };
      }
      if(showDoor){
        const intro=textNode('div','','libraryNote unbinding');
        for(const p of b.sections[0].paragraphs)intro.append(textNode('p',p));
        sheet('libraryDoor',b.title,'中央の禁書台',[intro],[{label:'読み進める',primary:true,stay:true,run:()=>page()}]);
        record(s=>s.unbound=true);
      }else page();
    }
    if(final)readBook(list[0]);else catalog();
    return true;
  }

  function onInteraction(g,event) {
    if(!story || cinematic || modal.open || current())return false;
    if(g.area==='mine'){
      if(event.id==='observationDoor' && inObservationHall()){openObservationDoors(event.gate);return true;}
      if(event.id==='campaignMemory'){
        const memory=CampaignDungeons.memory(mine,g);
        if(memory && !staleDisk(campaignKey)){
          CampaignDungeons.readMemory(mine,g);
          persist();
          showCampaignScene({title:memory.title,lines:[memory.text]});
        }
        return true;
      }
      if(event.id==='dungeonEvent')return interactDungeonEvent(event);
      if(event.id==='mineExit' && activeDungeon()?.engine.entryGate(g)){askWithdrawal('exit');return true;}
      if(event.id==='dungeonChest' && lootActive()){
        if(staleDisk(campaignKey)){showToast(saveBlocked||'保存処理中です。');return true;}
        const trip=mine;
        function chest(confirmed){
          if(trip!==mine||battle||staleDisk(campaignKey)||confirmed&&FieldLoot.chestAt(g)?.id!==confirmed)return;
          const reward=FieldLoot.open(mine,g,story,confirmed);
          if(reward?.confirm){
            sheet('goldChest',reward.trap?'呪われた宝箱':'宝箱を開ける前に','黄金郷エルドラ',
              [textNode('p',reward.text,'r-note')],[{label:'立ち去る'},{label:'開ける',primary:true,run:()=>chest(reward.site.id)}]);
          }else if(reward?.battle){battle=reward.battle;mountCombat()}
          else if(reward){mapSignature='';hud();persist();lootSound(reward);showToast(reward.text)}
          else if(FieldLoot.opened(mine,FieldLoot.chestAt(g)))showToast('この宝箱は開けたあとだ');
        }
        chest();
        return true;
      }
      return false;
    }
    if(storyAt(g,event))return true;
    if(event.id==='observationGate' && ObservationRoutes.atEntrance(g)){
      openObservationRoutes();
      return true;
    }
    if(event.id==='dungeonGate' && DungeonRoutes.atGate(g)){
      askDungeonEntry();
      return true;
    }
    if(event.id==='fragmentAltar' && DungeonRoutes.atFragmentGate(g)){
      openFragments();
      return true;
    }
    if(event.id==='trainingHall' && g.room?.key==='trainingCourt'){
      trainingHall();
      return true;
    }
    if(event.id==='fragmentKeeper' && g.area==='town' && g.room?.key==='trail'){
      say('talk');
      const guide=textNode('div','','jr-page fr-page');
      guide.append(
        textNode('p','私の南にある石台が調律台です。断片を2個組み合わせて星脈を作り、調律台から出発できます。','fr-hint'),
        textNode('p','通常の星路へ向かうなら、中央の金色の星を調べてください。','fr-hint')
      );
      const trial=Fragments.find(story,Fragments.TUTORIAL_ID);
      const advice=trial?.claimed?'旅先で手に入れた断片を二つ、合わせてみてください。同じ種類でも大丈夫。使った断片はなくなりますが、作った星脈には何度でも行けますよ。':
        trial?'「はじめての調律を続ける」から、きらめきの森へ。３階にいるヌシを倒したら、またここでお会いしましょう。':
        '最初の二つは私のをお貸しします。石の台を調べてくださいね。';
      guide.append(textNode('p',advice,'fr-hint'));
      sheet('fragment-guide','調律師','星路の入口',[guide],[{label:'閉じる',primary:true}]);
      return true;
    }
    if(g.area==='town' && event.id==='record'){
      openObservation(null,observationRewardReady(g,g.room));
      return true;
    }
    if(g.area==='town' && libraryEvent(event))return true;
    if(g.area==='town' && (g.room.key==='tavern'||event.id==='inn')){
      if(!story.flags.audienceComplete){showToast('星灯城で謁見したあとに利用できる');return true;}
      if(event.id==='inn'||event.id==='tavernOut'){
        resetInputs();
        if(TavernFacility.transport(g,event.id==='inn')){
          redraw=true;g.emit('onChange');schedule();
        }
        return true;
      }
      const talk=MoonInn.talk(story,event);
      if(talk){
        say('talk');tavernTalk(talk,event);
      }else if(event.id==='tavernHost'){
        openFacility('inn',()=>game.room.key==='tavern' && game.interaction()?.id==='tavernHost' && !MoonInn.talk(story,game.interaction()));
      }
      return true;
    }
    if(g.area==='town' && event.id==='bookshop'){
      if(!story.flags.audienceComplete){showToast('継技の書房は星灯城で謁見したあとに利用できる');return true;}
      say('talk');
      BookshopUI.open(story,bookControls(story,true));
      return true;
    }
    if(g.area==='town' && ['shop','armory','ranch'].includes(event.id)){
      if(story.flags.audienceComplete){
        const here=()=>game.interaction()?.id===event.id;
        openFacility(event.id,here);
        return true;
      }

    }
    if(g.area==='town' && event.id==='synthesis' && Breeding.unlocked(story)){
      workshop();
      return true;
    }
    if(g.area==='town' && event.id==='arena' && g.room.key==='arenaInterior' && story.flags.audienceComplete){
      arenaDesk();return true;
    }
    const view=Story.interact(story,event); if(!view)return false;
    resetInputs();choiceIndex=0; say('talk');
    if(view.scene==='audience' && view.page===0) {performApproach();} else {syncDialogue();}
    persist();return true;
  }
  function workshop(initialSpecies=null,exit=null,initialPair=null){
    if(!story||!isPlaying()||game.area!=='town'||game.room?.key!=='shops'||game.interaction()?.id!=='synthesis'||!Breeding.unlocked(story))return;
      const owner=story;
      const isHere=()=>story===owner && isPlaying() && game.area==='town' && game.room?.key==='shops' &&
        game.interaction()?.id==='synthesis' && Breeding.unlocked(owner);
      say('talk');
      BreedingWorkshop.open(owner,{
        show:(id,title,body,buttons,back)=>sheet(id,title,'SYNTHESIS',[body],buttons,back),
        image:starterImage,save:persist,canCommit:()=>!staleDisk(campaignKey),
        commit:fn=>commitTown(owner,draft=>isHere()&&fn(draft),true),
        isHere,notes:notesPage,initialSpecies,exit,initialPair,
        visitRanch:uid=>{
          if(!isHere()||!canUseTownShortcuts()||owner.party.includes(uid)||!owner.roster.some(m=>m.uid===uid))return;
          useTownShortcut(shortcutSites.find(site=>site.id==='ranch'),owner);
          const here=()=>game.room?.key==='shops'&&game.interaction()?.id==='ranch';
          if(!here())return;
          persist();
          topic('ranch',()=>openFacility('ranch',here,uid));
        },
        trainParent:(uid,back)=>{
          if(typeof back!=='function' || !isHere() || !canCommitJournal('breed'))return;
          if(!owner.roster.some(mon=>mon.uid===uid && mon.lv>=10))return;
          skillTraining(uid,null,{back,isHere});
        }
      });
  }
  function openFacility(kind,atCounter=()=>true,uid,back,direct=false) {
    const owner=story, area=game.area;
    const readOnly=kind==='equipment' && area==='mine';
    const isHere=()=>owner && owner===story && isPlaying() && game.area===area && (area==='town'||readOnly) && atCounter();
    if(!isHere())return;
    say('talk');
    TownFacilities.open(kind,owner,{
      show:(id,title,body,buttons,goBack)=>sheet(id,title,readOnly?'装備':'灯台街ルノ',[body],buttons,goBack),
      image:starterImage, save:persist, canCommit:()=>!readOnly&&isHere()&&!staleDisk(campaignKey),
      commitGear:change=>commitTown(owner,draft=>!readOnly&&isHere()&&change(draft),true),
      commit:change=>commitTown(owner,draft=>{
        if(readOnly||kind!=='ranch'||!isHere()||!Companions.canArrangeParty(owner))return false;
        Companions.bindPartyLocation(draft,()=>isHere()&&Companions.canArrangeParty(owner));
        return change(draft);
      },true),
      isHere,uid,back,readOnly,direct,rename:editNickname
    });
  }
  function performApproach() {
    const token=++sceneToken; cinematic=true; el('dialogue').hidden=true; resetInputs();syncPause();
    game.walkTo(9,5,'up').then(()=>{if(token!==sceneToken || !isPlaying())return; cinematic=false;syncDialogue();persist();});
  }
  function floorLabel(number,route=activeDungeon()) {
    return !route || route.id==='moss-mine' ? `地下 ${number} 階` : `${number} 階`;
  }
  const eventState=()=>DungeonEvents.get(mine,game.floorNumber);
  const eventSite=()=>game.floor?.event;
  const patrolTick=()=>game.eventTick+(mine?.steps ?? 0);

  function dungeonEventIntro(kind,after) {
    const token=++sceneToken;
    cinematic=true;
    resetInputs();
    game.setPaused(true);
    DungeonIntro.show('event-'+kind,DungeonEvents.label(kind)).then(()=>{
      if(token!==sceneToken || !isPlaying())return;
      cinematic=false;
      resetInputs();syncPause();persist();
      after?.();
      if(isPlaying() && !modal.open)el('gameCanvas').focus({preventScroll:true});
    });
  }

  function showFinale(route,phase,after,detail='') {
    const token=++sceneToken;
    const intermediate=phase==='victory'&&game.area==='mine';
    const completed=phase==='clear'||(phase==='victory'&&!intermediate);
    const completion=completed?route.name+'を踏破した！':'';
    if(completion){
      clearTimeout(toastTimer);
      el('floorToast').classList.remove('show');
      rememberNotice([completion,detail].filter(Boolean).join('　'));
    }
    cinematic=true;
    finalePhase=phase;
    starCaveFinaleMusic=route?.starCave === true && route.campaignPresentation?.floor===100;
    resetInputs();
    syncPause();
    if(starCaveFinaleMusic)syncMusic();
    function finish() {
      if(token!==sceneToken || !isPlaying())return;
      finalePhase=null;
      const hadStarCaveMusic=starCaveFinaleMusic;
      starCaveFinaleMusic=false;
      cinematic=false;
      resetInputs();
      syncPause();
      after?.();
      if(hadStarCaveMusic)syncMusic();
      if(isPlaying())el('gameCanvas').focus({preventScroll:true});
    }
    DungeonFinale.show(route,phase,{completion,detail,intermediate}).then(finish,finish);
  }

  function dungeonStairs(g) {
    resetInputs();
    const route=activeDungeon();
    if(showStarCaveArrival(route))return;
    if(story?.r47&&route?.campaign&&!route.starCave){
      const cut=route.sourceId===20?({18:'upstream',32:'drain'})[g.floorNumber]:null;
      if(cut&&reel([cut]))return;
      if(route.engine.phase(mine,g.floorNumber)){showStepNotices(floorLabel(g.floorNumber,route)+'　守り手の気配がする');return;}
    }else if(route?.campaign){
      const level=CampaignStory.fieldScene(route.id,g.floorNumber,'level');
      if(level){showCampaignScene(level);return;}
      const gate=route.engine.phase(mine,g.floorNumber);
      if(gate){showStepNotices(floorLabel(g.floorNumber,route)+'　'+gate.title);return;}
    }
    if(atFinalFloor(g,route) && !route.cleared(story) &&
      !(story?.r47&&(tale.challenge(story,route,g.floorNumber).length||tale.victory(story,route).length))){
      showFinale(route,'arrival');
      return;
    }
    const site=eventSite(), label=floorLabel(g.floorNumber);
    if(site?.kind==='ancient'){
      dungeonEventIntro('ancient',()=>offerDungeonBattle(eventState()));
      return;
    }
    const notice=DungeonEvents.label(site?.kind);
    showStepNotices(notice ? label+'　'+notice+'を見つけた！' : label);
  }

  function interactDungeonEvent(point) {
    if(point.kind==='merchant' && eventSite()?.kind==='merchant' && mine?.bookVoyage===1 && !battle && !locked()){
      if(staleDisk(campaignKey)){showToast(saveBlocked||'保存処理中です。');return true;}
      const owner=story,trip=mine,floor=game.floorNumber;
      BookVoyage.visit({story,run:mine,route:activeDungeon(),floor,sheet,say,
        current:()=>owner===story && mine===trip && game.floorNumber===floor && game.interaction()?.kind==='merchant',
        commit:change=>commitSkills(owner,change)});
      return true;
    }
    const state=eventState();
    if (!state || state.kind!==point.kind || locked() || battle) return false;
    if (state.status!=='ready') {
      showToast(state.kind==='spring'?'泉の光はもう消えている。':'この場所での挑戦は終わった。');
      return true;
    }
    if (staleDisk(campaignKey)) {showToast(saveBlocked||'保存処理中です。');return true;}
    if (state.kind==='spring') {
      const party=Companions.activeParty(story);
      if (!party.length) return false;
      for (const member of party) {
        const stats=Companions.battleStats(member);
        if (member.hp>0) member.hp=stats.hp;
        member.mp=stats.mp;
      }
      state.status='done';
      say('reward');hud();persist();showToast('泉の光で、探索隊のHP・MPが回復した。');
      return true;
    }
    offerDungeonBattle(state);
    return true;
  }

  function offerDungeonBattle(state) {
    if (!state || state.status!=='ready' || state!==eventState() || locked() || battle) return;
    const kind=state.kind, title=DungeonEvents.label(kind);
    const follow=kind==='ancient' && state.set>1;
    const prompt=kind==='den'?'赤く光る巣から強大な気配がする。戦う？':kind==='elite'?'「私の精鋭と勝負だ。星を宿す魔物がいたら、肉を渡してみるといい」':kind==='master'?'「探索隊か。よければ私の仲間と腕試しをしないか？」':kind==='giant'?
      '足音が止まり、巨大な影がこちらを向いた。挑戦する？':follow?
        '報酬を手に入れた。さらに強い相手との3連戦に挑む？':
        '石の闘技場に古い刻印が残っている。3連戦ごとに報酬を3つ獲得。さらに強い相手に挑むかは、その都度選べる。';
    const closeLabel=follow?'撤退する':'いまは進まない';
    sheet('dungeonEvent',title,'探索イベント',[
      textNode('p',prompt),
      ...(kind==='ancient'?[textNode('p','第 '+state.set+' セット / 最大3セット','kbd-note')]:[])
    ],[
      {id:'dungeonEventFight',label:follow?'次のセットへ':kind==='ancient'?'挑戦する':'戦う',primary:true,run:()=>{
        if (state!==eventState() || locked() || battle || state.status!=='ready') return;
        if (staleDisk(campaignKey)) {showToast(saveBlocked||'保存処理中です。');return;}
        if (kind==='giant') dungeonEventIntro('giant',()=>startDungeonBattle(state));
        else startDungeonBattle(state);
      }},
      {id:follow?'dungeonEventRetreat':'dungeonEventBack',label:closeLabel,run:follow?()=>{
        if (state===eventState() && state.status==='ready' && !staleDisk(campaignKey)) {
          state.status='done';persist();showToast('古戦場から退いた。出口から探索へ戻れる。');
        }
      }:undefined}
    ]);
    el(follow?'dungeonEventRetreat':'dungeonEventBack').focus({preventScroll:true});
  }

  function startDungeonBattle(state,nextWave=false,rounds,continueAuto=false) {
    if (!state || state!==eventState() || battle || !mine ||
        state.status!==(nextWave?'active':'ready') || staleDisk(campaignKey)) return false;
    const encounter=DungeonEventCombat.encounter(story,activeDungeon(),game.floorNumber,state,game.lootLayout);
    // Keep the event roster and receipts deterministic, not the turns.
    const opening=encounter && BattleCore.create(story,encounter,SessionRandom.fresh());
    if (!opening) {
      if (!nextWave) showToast('戦える仲間がいない。出撃隊を確認しよう。');
      return false;
    }
    state.status='active';
    if(rounds)opening.recipeRounds=rounds;
    battle=Eldora.prepare(opening,mine,encounter);
    mountCombat({continueAuto});
    return true;
  }

  // Called only on the turn that settles a win, before saving both the item and receipt.
  function grantGuardianFragment(owner,route) {
    if(owner.kind!=='boss' || !route || route.fragment || route.observation || route.campaign ||
       owner.shadowChart || owner.dungeonEvent || !atFinalFloor(game,route) ||
       owner.floorNumber!==game.floorNumber || (owner.dungeonId ?? 0)!==route.sourceId ||
       !Fragments.unlocked(story))return;
    const profile=OriginalRoutesData.dungeons[route.sourceId];
    if(!profile || owner.enemies[0]?.species!==profile.boss)return;
    const random=()=>BattleCore.randomDraw(owner);
    if(random()>=.20)return;
    const piece=Fragments.gain(story,Fragments.dropType(profile.theme,random,mine.loot45?story:null,0,!mine.loot45),Fragments.rewardRank(profile),1,{
      band:FragmentPoints.dropBand(Fragments.dropGrade(profile),false),
      origin:['guardian',route.id,mine.seed,owner.rng]
    });
    if(piece)owner.reward.push(Fragments.rewardName({kind:'fragment',...piece})+' ×1');
  }

  function grantDungeonBattlePrize(owner) {
    const event=owner.dungeonEvent, state=eventState();
    if (!event || !state || state.status!=='active' || owner.outcome!=='win' || owner.bookChecked) return;
    const ancientSet=event.kind==='ancient' && state.wave===3 && event.wave===3 &&
      event.set===state.set && state.rewarded===state.set-1;
    if (event.kind!==state.kind || event.seed!==state.seed) return;
    if(event.kind==='den'){
      if(!owner.denPaid){
        owner.denPaid=true;
        const prize=Retune.denPrize(activeDungeon().power,FragmentPoints.random(state.seed^0x3764ac58));
        if(prize)owner.reward.push(Fragments.deliver(story,prize));
      }
      return;
    }
    const orb=StarOrb.extra(story,owner,state);if(orb)owner.reward.push(orb);
    const drawBook=mine?.bookVoyage===1 ? args=>BookVoyage.drop(story,mine,owner,args) : null;
    if(event.kind==='elite' && drawBook){
      const prize=drawBook({source:'elite',grade:Fragments.rewardRank(activeDungeon())});
      if(prize)owner.reward.push(prize.text);
      return;
    }
    if (event.kind!=='master' && event.kind!=='nest' && !ancientSet) return;
    const rewards=FieldLoot.eventRewards(story,activeDungeon(),game.floorNumber,event.kind,state.seed,state.set ?? 0,game.lootLayout,!!mine.loot45,drawBook);
    if (ancientSet) state.rewarded=state.set;
    for (const entry of rewards) owner.reward.push(entry.text);
  }

  function finishDungeonBattle(owner,continueAuto) {
    const state=eventState(), event=owner.dungeonEvent;
    if (!state || state.kind!==event.kind || state.status!=='active') {
      returnToField();
      return;
    }
    if (owner.outcome==='lose') {
      state.status='done';
      withdraw('loss');returnToField('灯台広場に帰還した');
      return;
    }
    if (event.kind==='ancient' && owner.outcome==='win') {
      if (state.wave<3) {
        state.wave++;
        if (startDungeonBattle(state,true,owner.recipeRounds,continueAuto)) return;
      } else if (state.set<3) {
        state.set++;state.wave=1;state.status='ready';
        returnToField('古戦場の報酬を受け取った。');
        offerDungeonBattle(state);
        return;
      }
    }
    state.status='done';
    returnToField(owner.outcome==='escape'?['逃げきった！',...owner.reward].join('　'):
      event.kind==='ancient'?'古戦場を制覇した！':DungeonEvents.label(event.kind)+'での戦いが終わった。');
  }

  function countQuietStep(g) {
    const position=[g.floorNumber,g.roomId,g.player.x,g.player.y].join('/');
    if (mine.lastStep===position) return;
    mine.lastStep=position;
    mine.steps++;
    Mine.consumePurification(mine);
  }

  function canClaimObservation(owner, g=game, room=g.room) {
    return owner===story && isPlaying() && !battle && !cinematic &&
      g.area==='town' && Boolean(room) && room.key!=='trail' && Boolean(owner?.flags.audienceComplete);
  }
  function observationRewardReady(g, room) {
    return canClaimObservation(story,g,room) && ObservationRewards.list(story,true).some(row=>row.state==='ready');
  }
  function eventContact(event) {
    return [FrontStory.location(event.person),event.lines[0].speaker].filter(Boolean).join('・');
  }
  function hud() {
    syncFloorButton();
    window.HeroArt?.setCrown?.(Boolean(story?.streak?.crown));
    if(!game.room || !isPlaying())return;
    syncMusic();
    const town=game.area==='town', r=game.room;
    const route=activeDungeon();
    el('region').textContent=town?r.region:route?.name || '星灯城跡';
    el('roomName').textContent=town?r.name.replace(/^星灯城・/,''):floorLabel(game.floorNumber,route);
    const site=town?null:eventSite();
    const view=current(), interaction=game.interaction();
    const canDescend=interaction?.id==='dungeonStairs';
    const observationHall=inObservationHall();
    el('observationDoorMenu').hidden=!observationHall;
    if(observationHall)el('observationDoorMenu').textContent=route.modern?'八星門':'9つの扉を見る';
    const campaignPhase=route?.campaign ? route.engine.phase(mine,game.floorNumber) : null;
    const objective=town ? Story.objectiveStep(story) : null;
    el('objective').textContent=town?objective.text:
      battle?.campaignInterlude && battle.campaignPhase==='end-astnok' ? '終星魔王アストノクとの決戦に挑む' :
      campaignPhase && !mine?.campaignWins?.includes(campaignPhase.phaseId) ?
        campaignPhase.title+'へ進み、目印を調べよう':observationHall?(route.modern?(interaction?.id==='observationDoor'?route.gateList[interaction.gate].name+'　調べて行き先を確認':interaction?.id==='mineExit'?'南階段から観測碑へ戻る':'菱形を調べるか、八星門から選ぼう'):'9つの扉から探したい種族を選ぼう'):site?.kind==='treasure'?'宝箱を調べ、奥の出口から次の階へ':
      site?.kind==='den'&&eventState()?.status==='ready'?'危険！ 赤い巣に入ると魔窟の強敵が襲ってくる':
      site?.kind==='merchant'?(site.grand?'星渡りの大商人に話しかけよう':'旅商人に話しかけると、品物を見られる'):
      site?.kind==='elite'&&eventState()?.status==='ready'?'エリートマスターに話しかけて挑戦できる':
      site?.kind==='ancient'?'古戦場に挑戦するか、奥の出口から次の階へ':
      atFinalFloor(game,route)?'最奥の守護獣に近づこう':canDescend?'「降りる」で次のフロアへ':'下り階段を探して、次のフロアへ';
    if(mine?.eldora){
      const d=mine.eldora,[,power,multiple]=Eldora.tier(d.opened);
      el('objective').textContent='今回 '+d.earned.toLocaleString('ja')+' G　箱 '+d.opened+'　敵×'+power+'　金×'+multiple+(Eldora.room(story,d)<1000000?'　上限注意':'')
    }
    const mira=town&&FrontStory.pending(story,'gateGuard');
    const report=town&&story.arenaWins>=5&&FrontStory.pending(story,'sailor');
    const lead=mira?.id==='c-dragon'?mira:report?.id==='c-tide'?report:town && !CampaignStory.objective(story)?FrontStory.next(story):null;
    const direction=town ? Story.guidance(story,game.floor,r,objective) : '';
    const clue=town&&tale.clue(story);
    const leadText=[town&&r.key==='hall'?'← 王立図書館':'',clue?'物語　'+clue:direction,clue?'':lead ? eventContact(lead)+'に話す' : ''].filter(Boolean).join(' ／ ');
    el('storyLead').hidden=!leadText;
    const hint=el('storyLeadText');
    if(town && (r.key==='hall'||r.key==='library')){
      // Size the HUD for the longer of both labels before crossing, even on narrow screens.
      const other=game.floor.rooms[game.floor.byKey[r.key==='hall'?'library':'hall']];
      const alternate=[other.key==='hall'?'← 王立図書館':'',Story.guidance(story,game.floor,other,objective),lead?eventContact(lead)+'に話す':''].filter(Boolean).join(' ／ ');
      if(hint.dataset.other!==alternate||hint.textContent!==leadText){
        hint.dataset.other=alternate;
        hint.replaceChildren(textNode('span',leadText));
      }
    }else{
      delete hint.dataset.other;
      hint.textContent=leadText;
    }
    el('mapName').textContent=town?'周辺地図':`${!route || route.id==='moss-mine'?'B':''}${game.floorNumber}F${mine?.purifySteps ? ' · 浄化 '+mine.purifySteps+'歩' : ''}`;
    const sig=[game.area,game.seed,game.floorNumber,game.roomId,game.visited.size].join('/');
    if(sig!==mapSignature){mapSignature=sig;el('miniMap').replaceChildren(Atlas.render(game,false,lootHints()));}
    el('actionLabel').textContent=view?(view.choices?'選ぶ':'決定'):interaction?.id==='mineExit'?'戻る':
      canDescend?'降りる':interaction?.id==='observationDoor'?(route?.modern?'調べる':'扉を選ぶ'):
      interaction?.id==='dungeonGate'?'星路':interaction?.id==='fragmentAltar'?'調律台':
      interaction?.id==='bookshelf'?'読む':
      interaction?.id==='celestial'&&story.library.vaultOpened&&RoyalLibrary.rank(story)>=5?'降りる':
      interaction?.id==='trainingHall'?'修練場':
      interaction?.id==='dungeonChest'?'宝箱':interaction?.id==='record'&&observationRewardReady(game,r)?'観測報酬':
      interaction?.kind==='sign'?'読む':
      interaction?.id==='inn'?'入る':interaction?.id==='tavernOut'?'出る':
      ['hearth','bayWindow'].includes(interaction?.id)?'調べる':
      interaction?.id==='tavernHost'&&!MoonInn.talk(story,interaction)?'休む':interaction?.role || (r.key==='tavern'&&interaction)?'話す':'調べる';
    Mira.field(story,game,route,interaction,view,cinematic);
    el('action').setAttribute('aria-label',canDescend?'下の階へ降りる':
      !view && interaction?.id==='dungeonGate'?'通常の星路を開く':
      !view && interaction?.id==='fragmentAltar'?'調律台を調べる':
      !view && interaction?.kind==='sign'?'看板を読む':'調べる・話す・決定');
    el('action').classList.toggle('ready',Boolean(view || interaction));
    redraw=true;
  }
  const notices=[];
  function rememberNotice(txt) {
    if(txt){notices.unshift(String(txt));notices.splice(40);}
  }
  function showToast(txt) {
    rememberNotice(txt);
    clearTimeout(toastTimer);
    const b=el('floorToast'),discovery=/特殊配合レシピを発見|配合の(?:手引き|手がかり|古文書|秘伝書)/.test(txt);
    b.classList.toggle('has-recipe',discovery);
    b.textContent=txt;FragmentUI.decorate(b,txt);b.classList.add('show');
    toastTimer=setTimeout(()=>b.classList.remove('show'),discovery?4500:1350);
  }
  let observationNoticeTimer;
  function announceObservationUnlocks(routes) {
    if(!routes.length)return;
    let notice=el('observationUnlockNotice');
    if(!notice){
      notice=textNode('output','','observation-unlock-notice');
      notice.id='observationUnlockNotice';
      notice.setAttribute('role','status');
      document.body.append(notice);
    }
    clearTimeout(observationNoticeTimer);
    notice.hidden=false;
    notice.textContent=routes.length===1
      ? routes[0].name+'が解放されました。星路の入口の観測碑から入れます。'
      : '観測の星路が'+routes.length+'つ解放されました。星路の入口の観測碑から入れます。';
    observationNoticeTimer=setTimeout(()=>{notice.hidden=true;},4400);
  }

  function showStepNotices(extra) {
    if(extra)stepNotices.push(extra);
    if(stepNotices.length)showToast(stepNotices.splice(0).join('　'));
  }
  function atArenaDesk() {
    return game.area==='town' && game.room?.key==='arenaInterior' && game.interaction()?.id==='arena';
  }
  function arenaDesk() {
    window.BattleBackgrounds?.prepareArena?.();
    window.AdventureMusic?.prepareArena?.();
    const owner=story;
    const list=textNode('div','','arena-rank-list');
    list.setAttribute('role','group');list.setAttribute('aria-label','格闘場ランク');
    for(const [rank,contest] of Arena.contests.entries()){
      const name=BattleData.RANKS[rank],unlocked=rank<=owner.arenaWins,cleared=rank<owner.arenaWins;
      const button=textNode('button','','arena-rank');button.type='button';button.dataset.arenaRank=rank;button.disabled=!unlocked;
      const info=textNode('span','','arena-rank-copy');
      info.append(textNode('b',contest.title),textNode('small',contest.fee===0?'参加無料':contest.fee.toLocaleString('ja-JP')+' G'));
      button.append(textNode('span',name,'arena-rank-chip'),info,textNode('span',cleared?'優勝済み':unlocked?'挑戦可能':
        BattleData.RANKS[rank-1]+'優勝で解放','arena-rank-status'));
      button.onclick=()=>{if(modal.open && modal.dataset.panel==='arenaRanks' && owner===story && atArenaDesk() && unlocked)arenaContest(rank);};
      list.append(button);
    }
    if(StreakRewards.unlocked(owner)){
      const desk=textNode('button','','arena-rank');
      desk.id='streakDesk';desk.type='button';
      const info=textNode('span','','arena-rank-copy');
      info.append(textNode('b','無限勝ち抜きバトル'),textNode('small','参加無料　メダル交換所'));
      desk.append(textNode('span','∞','arena-rank-chip'),info,
        textNode('span','最高 '+(owner.streak?.best??0)+' 連勝','arena-rank-status'));
      desk.onclick=()=>{if(modal.open && modal.dataset.panel==='arenaRanks' && owner===story && atArenaDesk())openStreak();};
      list.prepend(desk);
    }
    if(CampaignStory.royalOpen(owner)){
      const button=textNode('button','','arena-rank');
      button.id='royalDesk';button.type='button';
      const copy=textNode('span','','arena-rank-copy');
      copy.append(textNode('b','王の試練'),textNode('small','国王リーヴェと対戦'));
      button.append(textNode('span','王','arena-rank-chip'),copy,
        textNode('span',owner.royalWon?'勝利済み':owner.legacyFinalOpen?'任意挑戦':'挑戦可能','arena-rank-status'));
      button.onclick=()=>{if(modal.open && modal.dataset.panel==='arenaRanks' && owner===story && atArenaDesk())royalContest();};
      list.prepend(button);
    }
    sheet('arenaRanks','格闘場','格闘場受付',[
      textNode('p',CampaignStory.royalOpen(owner)?'挑戦する試合を選んでください。':'挑戦するランクを選んでください。'),
      list
    ],[{id:'arenaBack',label:'戻る'}]);
    (list.querySelector('#royalDesk')||list.querySelector('#streakDesk')||list.querySelector('[data-arena-rank="'+Math.min(owner.arenaWins,Arena.contests.length-1)+'"]:not(:disabled)')||
      el('arenaBack')).focus();
  }
  // Streak rewards and each battle checkpoint are committed together. On a
  // failed write the same immutable raw payload is retried, never the roll.
  function streakRecovery(message,retry) {
    return new Promise(resolve=>{
      const box=document.createElement('dialog');
      box.className='streak-recovery';
      box.append(textNode('h2','勝ち抜きの記録'),textNode('p',message));
      if(retry){
        const again=textNode('button','同じ内容で保存を再試行','primary');
        again.id='streakRetry';
        again.onclick=()=>{box.close();box.remove();resolve();};
        box.append(again);
      }
      const reload=textNode('button','保存済みの記録から開き直す','sub-action');
      reload.onclick=()=>location.reload();
      box.append(reload);box.oncancel=e=>e.preventDefault();
      document.body.append(box);box.showModal();
    });
  }
  // Publish only after the existing revision-checked IndexedDB transaction succeeds.
  // Both SP allocation and skill books must work with a live dungeon run.
  const commitSkills=(owner,change)=>commitTown(owner,change,true,null,true);
  async function commitTown(owner,change,whole=false,renameUid=null,skills=false,seed=null){
    if(owner!==story||!modal.open||!isPlaying()||(mine&&renameUid===null&&!skills&&!seed)||battle||saveAction||saveBlocked||!vault)return false;
    const panel=modal.dataset.panel;
    saveAction=true;modal.inert=true;
    try{
      await flushSave();
      // A failed draft did not alter the live story. Retry from that story with
      // a fresh identity check and the original IndexedDB compare-and-set.
      if(!modal.open||panel!==modal.dataset.panel||owner!==story||saveBlocked||pendingSave)return false;
      const run=skills&&mine?structuredClone(mine):mine;
      const draft=structuredClone(story),ok=skills?change(draft,run):change(draft);
      if(!ok)return false;
      const opened=whole?ObservationRoutes.notifyNew(draft):[];
      if(whole)Story.pruneArt(draft);
      tickPlay();
      const value={version:2,world:game.snapshot(),story:draft,mine:run,battle:null};
      const raw=JSON.stringify(value),data=validateCampaign(raw);
      // Commit only the one stack and the one member. Preserve live dungeon references.
      const grown=seed&&draft.roster.find(m=>m.uid===seed.uid);
      const target=seed&&owner.roster.find(m=>m.uid===seed.uid);
      if(seed){
        const restored=data?.story.roster.find(m=>m.uid===seed.uid);
        if(!grown||!target||!restored||data.story.bag[seed.id]!==draft.bag[seed.id]||
          !sameData(grown.seedStats,restored.seedStats)||grown.hp!==restored.hp||grown.mp!==restored.mp)
          throw Error(CampaignVault.corrupt);
      }
      if(!data || !nonRegressing(value)|| !sameData(draft.masterNotes,data.story.masterNotes) ||
          skills && (!sameData(draft.skillBooks,data.story.skillBooks)||!sameData(run,data.mine)||
           !sameData(draft.roster.map(m=>[m.skills,m.reserveSkills]),data.story.roster.map(m=>[m.skills,m.reserveSkills]))))throw Error(CampaignVault.corrupt);
      const entry=await vault.save(raw,data,head,playMs,legacyTime);
      if(seed){
        owner.bag[seed.id]=draft.bag[seed.id];
        target.seedStats=grown.seedStats;target.hp=grown.hp;target.mp=grown.mp;
      }else if(renameUid!==null){
        const mon=owner.roster.find(m=>m.uid===renameUid);
        const savedName=draft.roster.find(m=>m.uid===renameUid).nickname;
        if(savedName)mon.nickname=savedName;
        else delete mon.nickname;
      }else if(whole){
        if(skills&&mine){
          Object.assign(mine,run);
          // FragmentDungeon caches the live engine by chart identity. Keep the
          // unchanged charts so visits, purchases and lessons cannot detach it.
          if(activeDungeon()?.fragment && sameData(story.fragments.routes,draft.fragments.routes))
            draft.fragments.routes=story.fragments.routes;
        }
        Object.assign(story,draft);
        if(!draft.artPins)delete story.artPins;
        MonsterArt.use(story);
      }else       for(const k of ['bag','weapons','gold','fragments','eggs','masterNotes','library'])if(Object.hasOwn(draft,k))story[k]=draft[k];
      campaign=JSON.parse(raw);saved(entry);if(opened.length)announceObservationUnlocks(opened);return true;
    }catch(error){
      const locked=error.message===CampaignVault.stale || error.message===CampaignVault.incompatible;
      saveWarning(locked || error.message===CampaignVault.corrupt?error.message:CampaignVault.storageError,locked);return false;
    }finally{modal.inert=false;saveAction=false;}
  }
  async function streakWrite(mutate,accepted=Boolean) {
    if(saveAction || !story || !saveReady || !vault || stopped)return null;
    saveAction=true;
    const curtain=modal.open?modal:el(screen);
    curtain.inert=true;
    try {
      await flushSave();
      if(saveBlocked)return await streakRecovery(saveBlocked,false);
      const result=mutate();
      if(!accepted(result))return result;
      tickPlay();
      Story.pruneArt(story);
      const value={version:2,world:game.snapshot(),story,mine,battle};
      const raw=JSON.stringify(value),data=validateCampaign(raw);
      if(!data || !nonRegressing(value) || !sameData(story.streak,data.story.streak) ||
          !sameData(battle?.streak,data.battle?.streak))throw Error(CampaignVault.corrupt);
      const expected=head;
      for(;;){
        if(saveBlocked)return await streakRecovery(saveBlocked,false);
        try {
          const entry=await vault.save(raw,data,expected,playMs,legacyTime);
          campaign=JSON.parse(raw);saved(entry);return result;
        } catch(error){
          const locked=error.message===CampaignVault.stale || error.message===CampaignVault.incompatible;
          const message=locked?error.message:CampaignVault.storageError;
          saveWarning(message,locked);
          await streakRecovery(message,!locked);
        }
      }
    } catch(error){
      diag.fault('save-error',error,10);
      saveWarning(CampaignVault.corrupt,true);
      return await streakRecovery(CampaignVault.corrupt,false);
    } finally {
      curtain.inert=false;saveAction=false;
    }
  }
  function openStreak(summary=null){
    const owner=story;
    const here=()=>owner===story && isPlaying() && !battle && atArenaDesk() && StreakRewards.unlocked(owner);
    if(!here())return;
    StreakUI.open(owner,{
      show:(id,title,body,buttons,back)=>sheet(id,title,'無限勝ち抜きバトル',[body],buttons,back),
      back:arenaDesk,
      start:async()=>{
        if(!here() || owner.streak?.run || saveAction)return;
        const started=await streakWrite(()=>battle=Streak.start(owner,SessionRandom.fresh()));
        if(started)mountCombat();
        else {openStreak();showToast('出場できる仲間を編成してください');}
      },
      commit:async(mutate,success)=>{
        const allowed=()=>here() && !owner.streak?.run && modal.open && modal.dataset.panel?.startsWith('streak-');
        if(!allowed() || saveAction)return false;
        const result=await streakWrite(()=>allowed() && mutate(),x=>Boolean(x) && x.ok!==false);
        if(!result || result.ok===false)return false;
        hud();redraw=true;
        if(allowed())success(result);
        return true;
      }
    },summary);
  }
  async function streakDecision(owner,action,auto=false,stillActive=()=>true) {
    if(!owner.streak || battle!==owner || saveAction || !story?.streak?.run)return false;
    const advance=action==='next';
    const result=await streakWrite(()=>{
      if(owner!==battle)return null;
      if(advance){
        const next=Streak.next(story,owner);
        if(next)battle=next;
        return next;
      }
      const summary=Streak.settle(story,owner);
      if(!summary)return null;
      battle=null;
      Arena.returnAfterDefeat(story,owner,game);
      return summary;
    });
    if(!result)return false;
    const continueAuto=auto && stillActive();
    combatView?.destroy();combatView=null;
    if(advance){mountCombat({continueAuto});return true;}
    returnToField();
    if(atArenaDesk())openStreak(result);
    else sheet('streak-lost','勝ち抜きの記録','灯台広場',[
      textNode('p',result.wins+' 連勝　最高 '+result.best+' 連勝'),
      textNode('p','通常メダル ＋'+result.medals+' 枚　所持 '+result.total+' 枚'),
      textNode('p','敗退しても、獲得した初回報酬は格闘場の受付で確認できます。','kbd-note')
    ],[{label:'街へ戻る',primary:true}]);
    return true;
  }
  function royalContest() {
    const owner=story;
    const begin=()=>{
      if(!isPlaying() || story!==owner || !atArenaDesk() || battle || saveAction || saveBlocked)return;
      if(staleDisk(campaignKey)){showToast(saveBlocked||'保存処理中です。');return;}
      const opening=Arena.royal(story,SessionRandom.fresh());
      if(!opening){showToast('出場できる仲間を編成してください');return;}
      battle=opening;
      if(!story.royalWon&&reel(['royal']))return;
      mountCombat();
    };
    sheet('royalContest','王の試練','格闘場受付',[
      textNode('p',CampaignStory.finalOpen(owner)?'リーヴェ「腕試しといこうか。何度でも受けて立つぞ。」':
        'リーヴェ「わしと相棒たちを越えてみせよ。終焉の星脈へ通じる門を開こう。」'),
      textNode('p','無料の一戦。HP・MP全快で開始。命令と道具は使用可。肉と逃走は不可。勝敗による賞金・経験値はありません。','kbd-note'),
      textNode('p',owner.difficultyId==='iron'?'人生縛りでは倒れた仲間を永久に失います。全滅時は所持金の半分と重要品以外の道具を失います。':
        '敗北しても使った道具以外は失いません。何度でも再挑戦できます。','kbd-note')
    ],[{id:'royalStart',label:'国王に挑む',primary:true,run:begin},
       {id:'royalBack',label:'戻る',stay:true,run:arenaDesk}],arenaDesk);
  }
  function arenaContest(rank) {
    const owner=story,contest=Arena.contests[rank],name=BattleData.RANKS[rank];
    if(!contest || rank>owner.arenaWins || !atArenaDesk())return;
    const begin=()=>{
      if(!isPlaying() || story!==owner || !atArenaDesk() || battle || rank>story.arenaWins)return;
      if(staleDisk(campaignKey)){showToast(saveBlocked||'保存処理中です。');return;}
      if(!Arena.canStart(story,rank)){arenaContest(rank);return;}
      const seed=SessionRandom.fresh();
      const opening=Arena.start(story,seed,rank);
      if(!opening){showToast('出場できる仲間を編成してください');return;}
      battle=opening;mountCombat();
    };
    const fee=contest.fee===0?'参加費は無料です。':'参加費は'+contest.fee.toLocaleString('ja-JP')+' Gです。';
    const body=[
      textNode('p',contest.title+'は3連戦。'+fee),
      textNode('p','試合の間はHP・MPを引き継ぎ、道具は使えません。','kbd-note'),
      textNode('p',owner.difficultyId==='iron'?'倒れた仲間は永久に失われ、全滅時は所持金の半分と重要品以外の道具を失います。':
        '敗北時に失うのは入場時の参加費のみです。','kbd-note')
    ];
    if(rank===0 && !owner.arenaWins)body.push(textNode('p','初優勝で配合の工房と新しい星路が開きます。','kbd-note'));
    const buttons=[];
    if(Arena.canStart(owner,rank))buttons.push({id:rank===0?'arenaGStart':'arenaStart',label:name+'ランクに出場する',primary:true,run:begin});
    else body.push(textNode('p',owner.gold<contest.fee?'参加費が足りません。':'出場できる仲間を編成してください。','kbd-note'));
    buttons.push({id:'arenaGBack',label:'戻る',stay:true,run:arenaDesk});
    sheet(rank===0?'arenaG':'arenaContest','格闘場・'+name+'ランク','格闘場受付',body,buttons,arenaDesk);
  }
  function trainingHall() {
    const owner=story;
    const body=[textNode('p','各'+TrainingGround.fights+'戦。戦闘の間はHP・MPを引き継ぎ、倒した敵に応じて経験値を獲得します。')];
    const buttons=[];
    for(const [key,room] of Object.entries(TrainingGround.rooms)){
      const usable=TrainingGround.available(owner,key);
      const fee=room.fee.toLocaleString('ja-JP')+' G';
      const condition=key==='standard'?'B級優勝後に城主リーヴェから案内を受ける':'七つの観測地点を踏破して城主リーヴェに報告する';
      body.push(textNode('p',room.name+'　'+(usable ? fee+' ・ Lv.'+room.min+'〜'+room.max : condition)));
      if(usable && TrainingGround.canStart(owner,key)){
        buttons.push({id:'training-'+key,label:room.name+'へ入場（'+fee+'）',primary:true,run:()=>{
          if(story!==owner || !isPlaying() || battle || game.room?.key!=='trainingCourt' ||
              game.interaction()?.id!=='trainingHall' || staleDisk(campaignKey))return;
          const seed=SessionRandom.fresh();
          const opening=TrainingGround.start(owner,key,seed);
          if(opening){battle=opening;mountCombat();}
        }});
      }else if(usable){
        body.push(textNode('p',owner.gold<room.fee?'入場料が足りません。':'出撃する仲間を編成してください。','kbd-note'));
      }
    }
    buttons.push({label:'閉じる'});
    sheet('trainingHall','修練場','灯台街ルノ',body,buttons);
  }
  function openObservationRoutes() {
    if(!isPlaying() || cinematic || mine || battle || modal.open || current() || !ObservationRoutes.atEntrance(game))return;
    const owner=story;
    const list=DungeonChooser.create(ObservationRoutes.options(owner),id=>{
      if(owner===story && modal.open && modal.dataset.panel==='observationRoutes')
        closeThen(()=>enterDungeonRoute(id,owner));
    });
    for(const button of list.querySelectorAll('button[data-dungeon-enter]')){
      button.classList.add('observation-route-enter');
      button.dataset.observationRoute=button.dataset.dungeonEnter;
    }
    say('talk');
    sheet('observationRoutes','観測の星路','星路の入口・観測碑',[list],
      [{id:'observationRouteBack',label:'戻る'}]);
    (list.querySelector('button:not(:disabled)') || el('observationRouteBack')).focus({preventScroll:true});
  }

  function openGates(owner,run,near){
    const route=activeDungeon(),slot=campaignKey,book=vault?.book?.uid;
    const valid=()=>owner===story&&run===mine&&slot===campaignKey&&book===vault?.book?.uid&&activeDungeon()===route&&inObservationHall()&&isPlaying()&&!battle&&!cinematic;
    const progress=(i,k)=>ObservationRoutes.progress(route,held,i,k);
    let held;
    function card(g,tag){
      const item=textNode(tag,'','gate-card');
      item.style.setProperty('--glow',g.light);
      const icon=document.createElement('canvas');icon.className='gate-icon';ObservationRoutes.crest(icon,g);
      icon.setAttribute('aria-hidden','true');
      const title=textNode('strong',g.title);title.prepend(icon);
      item.append(title,textNode('span',g.families.join('・'),'gate-family'),textNode('b',progress(g.index),'star-progress'));
      return item;
    }
    function list(focus){
      if(!valid())return;
      held=Observation.ownedIds(owner);
      const grid=textNode('div','','star-gates');
      for(const g of route.gateList){
        const b=card(g,'button');b.type='button';b.dataset.observationDoor=g.index;
        b.onclick=()=>{if(valid()&&grid.isConnected)detail(g.index,true)};grid.append(b);
      }
      sheet('observationDoors','八星門',route.badge+'　'+route.rankRange+'　仲間 '+progress(),[grid],[{label:'広間に戻る'}]);
      if(focus!=null)grid.children[focus]?.focus();
    }
    function detail(i,fromList){
      if(!valid())return;
      held=Observation.ownedIds(owner);
      const g=route.gateList[i],box=card(g,'section'),back=fromList?()=>list(i):null;
      for(let k=route.definition.rankMin;k<=route.definition.rankMax;k++){
        const row=textNode('div','','gate-rank');
        row.append(textNode('strong',BattleData.RANKS[k]),textNode('span',progress(i,k)));box.append(row);
      }
      const move=()=>{
        if(!valid()||staleDisk(slot)){showToast(saveBlocked||'保存処理中です。');return}
        loading=true;let ok;
        try{ok=ObservationRoutes.chooseDoor(run,game,story,i)}finally{loading=false}
        if(!ok)return;
        const notice=DungeonEvents.label(eventSite()?.kind);
        returnToField(g.name+'から地下2階へ'+(notice?'　'+notice+'を見つけた！':''));
      };
      sheet('observationGateDetail',g.name,route.badge+'　'+route.rankRange+'　仲間にした種',[box],
        [{label:'星路へ進む',id:'gateConfirm',primary:true,run:move},{label:'戻る',stay:!!back,run:back}],back);
    }
    say('talk');if(near==null)list();else detail(near,false);
  }

  function openObservationDoors(near=null) {
    if(!isPlaying() || cinematic || battle || modal.open || !inObservationHall())return;
    const owner=story, run=mine;
    if(activeDungeon().modern)return openGates(owner,run,near);
    const grid=textNode('div','','observation-door-grid');
    grid.id='observationDoors';
    const info=textNode('p','扉を選ぶと地下2階へ進み、選んだ2種族が出現します。','kbd-note');
    const families=textNode('p','扉は初代からの種族区分です。観測帖で系統名が異なる魔物もいます。','kbd-note');
    for(const [gate,door] of ObservationRoutes.doors.entries()){
      const button=textNode('button','','sub-action');
      button.type='button';
      button.dataset.observationDoor=String(gate);
      const known=[...new Set(owner.owned.map(id=>BattleData.SPECIES[id]).filter(m=>m&&door.forms.includes(m.form)).map(m=>m.family))].slice(0,2);
      const caption=textNode('span',door.name);
      if(known.length)caption.append(document.createElement('br'),textNode('small','例　'+known.join('・')));
      button.append(textNode('span',String(gate+1),'observation-door-number'),caption);
      button.setAttribute('aria-label',(gate+1)+'番の扉 '+door.name);
      button.onclick=()=>{
        if(!modal.open || modal.dataset.panel!=='observationDoors' || !grid.isConnected)return;
        closeThen(()=>{
          if(owner!==story || run!==mine || !inObservationHall() || !isPlaying() || battle || cinematic)return;
          if(staleDisk(campaignKey)){showToast(saveBlocked||'保存処理中です。');return;}
          loading=true;
          let chosen;
          try{chosen=ObservationRoutes.chooseDoor(run,game,story,gate);}finally{loading=false;}
          if(!chosen)return;
          const notice=DungeonEvents.label(eventSite()?.kind);
          returnToField(door.name+'の扉から地下2階へ'+(notice?'　'+notice+'を見つけた！':''));
        });
      };
      grid.append(button);
    }
    say('talk');
    sheet('observationDoors','9つの扉','観測の星路・地下1階',[info,grid,families],[{label:'広間に戻る'}]);
    (near===null ? grid.firstElementChild : grid.children[near])?.focus({preventScroll:true});
  }

  function cavePrize(held=false){
    const owner=story;
    if(!owner||!isPlaying()||mine||battle||game.area!=='town'||current()||cinematic||
        !(held?owner.orbState?.held:owner.orbState?.choice))return;
    const options=held?['starOrb']:['transcendentElixir','starOrb'];
    const desc=textNode('p',held?'預けた星昇の宝珠を1個受け取ります。':'どちらか1つを選んでください。閉じても街のメニューから選び直せます。受け取るまで次の洞穴探索はお休みです。','r-note');
    const ids=options.map(id=>{
      const item=BattleData.ITEMS[id],n=owner.bag[id]||0,full=n>=StarOrb.settings.limit;
      const button=textNode('button','','orb-choice');
      button.type='button';button.dataset.orbPrize=id;button.disabled=full;
      button.append(textNode('strong',item.name+' ×1'),textNode('small',item.desc),textNode('small',full?'持ち物がいっぱいです':'所持 '+n+' → '+(n+1)));
      button.onclick=async()=>{
        if(!button.isConnected||owner!==story||saveAction)return;
        const saved=await commitTown(owner,d=>StarOrb.receive(d,id,held),true);
        if(!saved){desc.textContent='受け取れませんでした。持ち物と保存状態を確認してください。報酬は選び直せます。';return}
        closeThen(()=>{hud();showToast(item.name+'を受け取った！')});
      };
      return button;
    });
    sheet('cavePrize',held?'預けた宝珠':'星明の洞穴の報酬','星灯の贈り物',[desc,...ids],[{label:'あとで選ぶ'}]);
  }
  function askStarCaveStart(owner=story,back=()=>askDungeonEntry(true)) {
    const route=DungeonRoutes.get('star-cave',owner);
    if(owner!==story || !isPlaying() || cinematic || mine || battle || current() ||
       !DungeonRoutes.atGate(game) || !route?.unlocked(owner))return;
    if(owner.orbState?.choice){cavePrize();return}
    const panel=textNode('div','','star-cave-starts');
    const levels=CampaignDungeons.starCaveStarts(owner).slice().reverse();
    for(const floor of levels){
      const button=textNode('button','','sub-action');
      button.type='button';
      button.dataset.starCaveStart=String(floor);
      button.append(textNode('b',floor+'階から'),textNode('small',floor===1?'入口':(floor-1)+'階の守り手を撃破済み'));
      button.onclick=()=>{
        if(owner!==story || !modal.open || modal.dataset.panel!=='starCaveStart')return;
        closeThen(()=>enterDungeonRoute(route.id,owner,floor));
      };
      panel.append(button);
    }
    const copy='開始階を選んでください。10階ごとの守り手を倒すと、その次の階から出発できるようになります。';
    const body=[textNode('p',copy,'kbd-note'),panel];
    if(CampaignDungeons.canStarCaveRetry(owner)){
      const retry=textNode('button','最終決戦に再挑戦','sub-action star-cave-retry');
      retry.type='button';
      retry.dataset.starCaveRetry='';
      retry.onclick=()=>{
        if(owner!==story || !modal.open || modal.dataset.panel!=='starCaveStart')return;
        closeThen(()=>enterDungeonRoute(route.id,owner,100));
      };
      body.push(retry);
    }
    sheet('starCaveStart',route.name,'星路の分岐点',body,
      [backButton(back)],back);
    panel.querySelector('button:last-child')?.focus({preventScroll:true});
  }

  function showStarCaveArrival(route) {
    if(!route?.starCave || game.floorNumber!==100 || StarCaveStory.viewed(story,'arrival'))return false;
    const phase=route.engine.phase(mine,100);
    if(!phase)return false;
    showFinale(CampaignDungeons.presentation(route,phase,100),'arrival',()=>{
      StarCaveStory.mark(story,'arrival');
      persist();
    });
    return true;
  }

  function showStarCaveVictory(route,phase) {
    StarCaveStory.beginReturn(story);
    showFinale(CampaignDungeons.presentation(route,phase,100),'victory',()=>{
      StarCaveStory.mark(story,'defeat');
      hud();persist();
      if(story.orbState?.choice)cavePrize();
    });
  }

  function recoverStarCaveScene() {
    if(!story || current() || cinematic || modal.open || battle)return;
    if(game.area==='mine'){
      showStarCaveArrival(activeDungeon());
      return;
    }
    const route=DungeonRoutes.get('star-cave',story);
    if(game.area==='town' && route?.cleared(story) && !StarCaveStory.viewed(story,'defeat')){
      const phase=route.stages.get(100)?.[0];
      if(phase)showStarCaveVictory(route,phase);
    }
  }

  function askDungeonEntry(alreadyOpen=false) {
    if(!isPlaying() || cinematic || mine || battle || (modal.open && !alreadyOpen) || current() || !DungeonRoutes.atGate(game))return;
    const owner=story;
    const options=DungeonRoutes.options(owner);
    const goalId=DungeonChooser.objective(owner,options);
    const state={};
    const show=(id,title,body,buttons,back)=>sheet(id,title,'星路の分岐点',[body],buttons,back);
    function enter(id,back){
      if(owner!==story || !modal.open || !['dungeonRoutes','dungeon-detail'].includes(modal.dataset.panel))return;
      if(DungeonRoutes.get(id,owner)?.starCave)askStarCaveStart(owner,back);
      else closeThen(()=>enterDungeonRoute(id,owner));
    }
    function detail(option){
      DungeonDetail.open(owner,{
        route:option.route,show,back:directory,enter:()=>enter(option.route.id,()=>detail(option)),
        canEnter:option.canEnter,reason:option.reason,
        objective:goalId===option.route.id?'現在の目的地':''
      });
    }
    function directory(){
      const list=DungeonChooser.createDirectory(options,{enter:id=>enter(id,directory),inspect:detail,goalId,state,story:owner});
      show('dungeonRoutes','星路の分岐点',list,[{id:'dungeonBack',label:'戻る'}]);
      Mira.directory(owner,list);
      DungeonChooser.restoreDirectory(list,state);
    }
    say('talk');
    directory();
  }
  function openFragments() {
    const owner=story;
    const atDesk=()=>isPlaying() && !cinematic && !current() && !mine && !battle &&
      DungeonRoutes.atFragmentGate(game);
    if(!atDesk())return;
    const practice=Fragments.unlocked(owner)&&!Fragments.find(owner,Fragments.TUTORIAL_ID);
    if(practice&&owner.r47&&tale.need(owner,'tune')&&reel(['tune']))return;
    const canCommit=()=>owner===story && atDesk() && Fragments.unlocked(owner) && modal.open &&
      modal.dataset.panel?.startsWith('fragment-') && !staleDisk(campaignKey);
    say('talk');
    FragmentUI.open(owner,{
      show:(id,title,body,buttons,goBack)=>sheet(id,title,'星路の入口',[body],buttons,goBack),
      practice,canCommit,commit:fn=>commitTown(owner,fn),eggs:goBack=>openEggs(goBack),image:starterImage,
      routeStatus:record=>{
        const route=DungeonRoutes.get(record.id,owner);
        const canEnter=Boolean(route?.engine.canEnter(owner));
        return {canEnter,reason:canEnter?'':'職人通りの預かり所で出撃する仲間を選ぼう。'};
      },
      launch:record=>{if(canCommit())closeThen(()=>enterDungeonRoute(record.id,owner));}
    });
  }
  function openEggs(back=menu) {
    if(!story || !isPlaying() || cinematic || battle || current())return;
    const owner=story;
    EggPresentation.open(owner,{
      show:(id,title,body,buttons,goBack)=>sheet(id,title,'星脈の卵',[body],buttons,goBack),
      save:persist,back,image:starterImage,canCommit:()=>owner===story && !staleDisk(campaignKey)
    });
  }
  function maybeShowHatch() {
    if(!story || locked() || loading || battle || game.motion || !Eggs.notifications(story).length || staleDisk(campaignKey))return;
    const owner=story;
    say('reward');
    EggPresentation.hatch(owner,{
      show:(id,title,body,buttons,goBack)=>sheet(id,title,'星脈の卵',[body],buttons,goBack),
      save:persist,image:starterImage,canCommit:()=>owner===story && !staleDisk(campaignKey)
    });
  }
  function enterDungeonRoute(id,owner,startFloor=1) {
    if(story!==owner || mine || battle || cinematic || !isPlaying() || current())return;
    if(staleDisk(campaignKey)){showToast(saveBlocked||'保存処理中です。');return;}
    const seed=SessionRandom.fresh();
    loading=true;
    try{mine=DungeonRoutes.enter(id,game,story,seed,startFloor);}finally{loading=false;}
    if(!mine){
      if(ObservationRoutes.atEntrance(game))openObservationRoutes();
      else if(DungeonRoutes.atFragmentGate(game))openFragments();
      else askDungeonEntry();
      return;
    }
    const route=activeDungeon();
    if(mine)mine.loot45=true;
    if(route?.fragment)Fragments.recordEntry(owner,route.id);
    else if(route && !route.observation)owner.lastTrip=route.id;
    finaleChallengeRun=null;
    const token=++sceneToken;
    cinematic=true;
    const intro=DungeonIntro.show(route.introArt,route.name);
    returnToField();
    game.setPaused(true);
    intro.then(()=>{
      if(token!==sceneToken || !isPlaying())return;
      cinematic=false;
      resetInputs();syncPause();syncMusic();hud();persist();
      el('gameCanvas').focus({preventScroll:true});
      if(route.starCave){
        if(!showStarCaveArrival(route))showStepNotices(route.name+'・'+startFloor+'階から探索を始めた');
      }
      else if(route.campaign){
        if(owner.r47){if(route.sourceId===20)reel(['below']);}
        else showCampaignScene(CampaignStory.fieldScene(route.id,1,'arrival'));
      }
    });
  }
  function askWithdrawal(reason,back=null) {
    if(!activeDungeon() || battle)return;
    const stone=reason==='stone';
    const returnPoint=activeDungeon().fragment?'星路の入口':'星路の分岐点';
    sheet('withdrawal',stone?'帰灯石を使う？':activeDungeon().name+'を出る？','RETURN',[
      textNode('p',stone?'帰灯石を1つ使って灯台広場へ帰還します。':returnPoint+'まで引き返します。'),
      textNode('p',activeDungeon().starCave ?
        '仲間の経験値、戦利品、解放済みの開始階を引き継ぎます。' :
        '仲間の経験値と戦利品を持ち帰れます。次は地下1階からの探索です。','kbd-note')],[
        {id:'confirmWithdrawal',label:stone?'帰還する':'星路に戻る',primary:true,run:()=>{
          if(stone && staleDisk(campaignKey)){back();itemFeedback(saveBlocked||'保存処理中です。');return;}
          if(withdraw(reason))returnToField(stone?'灯台広場に帰還した':returnPoint+'に戻った');
        }},
        back?backButton(back):{label:'戻る'}],back);
    if(stone)el('confirmWithdrawal').focus({preventScroll:true});
  }
  function withdraw(reason,firstClear=false) {
    loading=true;
    try {
      if(!activeDungeon()?.engine.returnTown(game,mine,story,reason,firstClear))return false;
      story.tavernTrip=((story.tavernTrip||0)+1)%1000000000;
      mine=null;
    } finally { loading=false; }
    return true;
  }
  function returnToField(notice) {
    setScreen('gameScreen');
    lastTime=null;redraw=true;mapSignature='';
    resetInputs();syncDialogue();viewport();paintField();persist();schedule();
    showStepNotices(notice);
    el('gameCanvas').focus({preventScroll:true});
  }
  function showCampaignScene(scene,after) {
    if(!scene){after?.();return;}
    const owner=story;
    const article=textNode('article','','endgame-scene');
    if(scene.awakening)article.classList.add('astnok-reveal');
    if(scene.species){
      const portrait=starterImage(scene.species);
      portrait.classList.add('endgame-phase-portrait');
      article.append(portrait);
    }
    for(const line of scene.lines ?? [])article.append(textNode('p',line));
    campaignPanelClose=()=>{
      if(owner!==story || !isPlaying())return;
      if(after)after();
      else el('gameCanvas').focus({preventScroll:true});
    };
    sheet('endgameTransition',scene.title,scene.awakening?'終焉の星脈　B5':'星脈の記録',[article],[
      {id:'endgameContinue',label:scene.button ?? '続ける',primary:true}
    ],scene.awakening?()=>{}:null);
    el('endgameContinue').focus({preventScroll:true});
  }

  function moveToCourt(sourceId) {
    if(![20,28].includes(sourceId) || !CampaignStory.beginReturn(story,sourceId))return;
    const world=game.snapshot(), roomId=game.floor.byKey?.throne;
    if(Number.isInteger(roomId)){
      game.restore({...world,roomId,player:{x:9,y:6,dir:'up'}});
    }
  }

  function presentCampaignInterlude(route,prepared,recovery) {
    const phase=CampaignDungeons.phaseForBattle(prepared);
    const scene=CampaignStory.fieldScene(route.id,game.floorNumber,'phase') ?? {
      title:phase?.title ?? '祭壇の光',lines:['祭壇が再び光を放った。']
    };
    const awakening=phase?.phaseId==='end-astnok';
    if(!route.starCave&&afterInterlude(prepared,awakening?'answer':phase?.phaseId==='surface-astria'?'astoria':''))return;
    showCampaignScene({...scene,awakening,lines:recovery ? [...scene.lines,recovery] : scene.lines,
      species:phase?.enemies[phase.leadIndex ?? 0]?.species,button:awakening?'終星魔王アストノクに挑む':'決戦を続ける'},
      ()=>{
        if(battle!==prepared)return;
        delete prepared.campaignInterlude;
        mountCombat();
      });
  }

  function finishCampaignBattle(route,owner,phase) {
    let next;
    loading=true;
    try {
      next=CampaignDungeons.advance(mine,game,story,owner);
    }finally {loading=false;}
    if(!next){returnToField();return;}

    if(next.kind==='stage'){
      const prepared=BattleCore.create(story,next.encounter,next.encounter?.seed);
      if(!prepared){returnToField('次の決戦を始めるには、もう一度祭壇を調べよう');return;}
      battle=prepared;
      prepared.campaignInterlude=true;
      returnToField();
      presentCampaignInterlude(route,prepared,next.recovery);
      return;
    }

    const defeated=CampaignDungeons.presentation(route,mine?.legacyFinalClear ?
      {...phase,victory:'イリュゼの杖から月影が離れ、光と影がそれぞれの溝を下っていく。波止場へ向かっていた逆流は、ここで途切れた。'} :
      phase,owner.floorNumber);
    if(next.kind==='floor'){
      if(story.r47&&!route.starCave){
        const ids=tale.victory(story,defeated,owner.floorNumber);
        if(route.sourceId===20&&[18,32].includes(game.floorNumber))ids.push(game.floorNumber===18?'upstream':'drain');
        tale.enqueue(story,ids);
        returnToField();
        if(!reel()&&eventSite())dungeonStairs(game);
        return;
      }
      returnToField();
      showFinale(defeated,'victory',()=>{
        const level=CampaignStory.fieldScene(route.id,game.floorNumber,'level');
        if(level)showCampaignScene(level);
        else if(eventSite())dungeonStairs(game);
        else showStepNotices(floorLabel(game.floorNumber,route)+'に進んだ');
      });
      return;
    }

    const returned=withdraw('clear');
    if(!returned){returnToField();return;}
    if(route.starCave){
      returnToField();
      showStarCaveVictory(route,phase);
      return;
    }
    loading=true;
    try {
      moveToCourt(route.sourceId);
    }finally {loading=false;}
    if(story.r47){
      tale.enqueue(story,tale.victory(story,defeated,owner.floorNumber));
      returnToField();
      if(!reel()&&!cinematic&&!current())maybePlayEnding();
      return;
    }
    returnToField();
    showFinale(defeated,'victory',()=>{
      syncDialogue();
      if(!current())maybePlayEnding();
    });
  }

  function openEndingArchive() {
    const endings=CampaignStory.availableEndings(story);
    const list=textNode('div','','endgame-archive');
    for(const id of endings){
      const button=textNode('button',CampaignStory.endings[id].title,'sub-action');
      button.type='button';
      button.dataset.endingId=id;
      button.onclick=()=>openCampaignEnding(id,true);
      list.append(button);
    }
    sheet('endgameArchive','物語を振り返る','星灯城の記録',[list],[backButton(menu)],menu);
    list.querySelector('button')?.focus({preventScroll:true});
  }

  function openCampaignEnding(id,replay=false) {
    const owner=story, end=CampaignStory.endings[id];
    if(!end || !isPlaying() || game.area!=='town' || battle || current() || staleDisk(campaignKey) ||
      !(replay ? CampaignStory.availableEndings(owner).includes(id) : CampaignStory.pendingEnding(owner)===id))return;
    let page=0;

    function render() {
      const entry=end.pages[page];
      const article=textNode('article','','endgame-scene');
      article.dataset.ending=id;
      const illustration=DungeonIntro.illustration(id==='surface'?'route-06':'route-19');
      if(illustration){
        illustration.alt='';
        illustration.addEventListener('error',()=>illustration.remove(),{once:true});
        article.append(illustration);
      }
      const frame=textNode('section','','endgame-scene-copy');
      if(entry.speaker)frame.append(textNode('strong',entry.speaker));
      frame.append(textNode('p',entry.text));
      article.append(frame,textNode('p',(page+1)+' / '+end.pages.length,'endgame-scene-page'));
      const last=page===end.pages.length-1;
      campaignPanelClose=()=>{
        if(owner!==story || !isPlaying() || staleDisk(campaignKey))return;
        CampaignStory.finishEnding(story,id);
        hud();
        persist();
        el('gameCanvas').focus({preventScroll:true});
      };
      sheet('endgameEnding',end.title,replay?'星灯城の記録':'星脈の継ぎ手 Ⅱ',[article],[
        {id:'endgameSkip',label:'スキップ'},
        {id:'endgameNext',label:last?'町へ戻る':'次へ',stay:!last,primary:true,run:()=>{page++;render();}}
      ]);
      el('endgameNext').focus({preventScroll:true});
    }
    render();
  }

  function maybePlayEnding() {
    if(!story || game.area!=='town' || !isPlaying() || current() || cinematic || modal.open)return;
    const id=CampaignStory.pendingEnding(story);
    if(id&&story.r47&&reel([id]))return;
    if(id)openCampaignEnding(id);
  }

  function startEncounter(encounter) {
    if(!encounter || battle || !mine)return;
    battle=Eldora.prepare(BattleCore.create(story,encounter,encounter.seed),mine,encounter);
    if(!battle)return;
    mountCombat();
  }
  // Keep the winning battle alive until the player decides. A reload keeps the same offer.
  let leaveShadowPrompt=null;
  function offerShadow(owner,route){
    function decide(accept){
      if(battle!==owner)return;
      const chart=Fragments.find(story,route.id);
      combatView?.destroy();combatView=null;battle=null;
      // Returning to town heals the roster. Stay at the guardian until the challenge ends.
      if(accept && !staleDisk(campaignKey) && route.engine.atGuardian(game)){
        battle=RecipeDiscovery.openShadow(story,chart,owner.shadowOffer);
        if(battle){mountCombat();return;}
      }
      const returned=withdraw('clear');
      returnToField();
      if(returned)showFinale(route,'clear');
    }
    leaveShadowPrompt=()=>decide(false);
    sheet('shadowPrompt','謎の巨大な気配','星脈の断片',[
      textNode('p','……！　星脈の奥から、とてつもなく巨大な気配を感じる。気配の正体を確かめますか？'),
      textNode('p','踏破報酬は受け取り済みです。挑戦中に使用した道具は消費されます。','kbd-note')
    ],[{id:'shadowAccept',label:'挑戦する',primary:true,run:()=>decide(true)},
       {id:'shadowLeave',label:'帰還する',run:()=>decide(false)}]);
  }
  function mountCombat({resumed=false,continueAuto=false}={}) {
    resetInputs();game.setPaused(true);
    if(frame!=null)cancelAnimationFrame(frame);frame=null;
    setScreen('battleScreen');
    const owner=battle,route=activeDungeon();
    let discoveryNotice=""; 
    const guide=Mira.combat(story,owner,route);
    const chapterBoss=route?.campaign ? CampaignDungeons.phaseForBattle(owner) : null;
    // R39-2 already returned to town before saving this battle. Recover its scenery only.
    const painted=owner.shadowChart && !route ? FragmentDungeon.forRecord(Fragments.find(story,owner.shadowChart)) :
      route?.campaign ? CampaignDungeons.presentation(route,chapterBoss,game.floorNumber) : route;
    if(route && !owner.shadowChart){
      Observation.recordHabitat(story,battle,route.id);
      if(MasterNotes.resolve(story,route,game.floorNumber,battle))showToast('生息地のメモを解明した！');
    }
    persist();
    combatView=BattleUI.mount(el('battleHost'),{
      story,battle,resumed,continueAuto,guide,shadowLedger:owner.shadowChart?mine?.eldora:null,legacyFinalClear:mine?.legacyFinalClear===true,
      onStreak:owner.streak?(action,auto,active)=>streakDecision(owner,action,auto,active):null,
      autoReady:async()=>{
        await flushSave();
        return battle===owner && !stopped && goodStorage && !saveAction && !saveBlocked && !pendingSave;
      },
      discoveryNotice:()=>discoveryNotice,label:battle.kind==='arena'||!route||chapterBoss||owner.shadowChart?battle.name:
        `${route.name}・${floorLabel(game.floorNumber,route)}`,mode:'field',fxMode:()=>BattleSettings.mode,
      background:{route:painted,area:game.area,room:game.room?.key,
        backgroundId:TrainingGround.rooms[battle.training?.key]?.backgroundId},
      growthScope:{seed:game.seed,room:game.roomId,floor:game.floorNumber,x:game.player.x,y:game.player.y},
      onCommit:command=>{
        if(battle!==owner || battle.outcome)return {ok:false};
        if(owner.streak){
          return streakWrite(()=>BattleCore.step(story,owner,command),result=>result?.ok).then(
            result=>result||{ok:false,reason:'勝ち抜きの記録を確認してください。'});
        }
        // Eldora credits a temporary purse. Announce it here, not a second time on return.
        const ledger=mine?.eldora, before=ledger?.pending ?? story.gold;
        const result=BattleCore.step(story,battle,command,ledger);
        if(result.ok){
          if((ledger?.pending ?? story.gold)>before)result.earnedGold=true;
          if(result.advanced)guide?.turn();
          grantDungeonBattlePrize(owner);
          if(owner.outcome==='win' && !owner.royal){
            const wave=owner.kind==='arena'?owner.arena.wave:
              owner.dungeonEvent?.kind==='ancient'?owner.dungeonEvent.wave:0;
            discoveryNotice=RecipeDiscovery.victory(story,owner,wave,undefined,mine);
            if(owner.shadowChart && discoveryNotice){
              owner.reward.push(discoveryNotice);
              discoveryNotice='';
            }
            grantGuardianFragment(owner,route);
          }
          if(route?.fragment && !owner.shadowChart && owner.kind==='boss' && owner.outcome==='win'){
            const chart=Fragments.find(story,route.id);
            const first=!chart?.claimed;
            if(chart?.claimed)discoveryNotice=RecipeDiscovery.repeat(story,owner,chart);
            owner.reward.push(...Fragments.claim(story,route.id));
            owner.reward.push(...Fragments.settleBoss(story,route,owner));
            owner.reward.push(...Retune.extras(story,route,owner,first));
          }
          if(route?.observation && owner.kind==='boss' && owner.outcome==='win'){
            owner.reward.push(...ObservationRoutes.claim(story,mine,owner));
          }
          if(chapterBoss && owner.outcome==='win'){
            const recorded=CampaignDungeons.recordWin(mine,owner,story);
            if(recorded&&chapterBoss.phaseId==='end-astnok')tale.keepParty(story,owner.allies);
          }
          if(route?.starCave && owner.outcome==='lose')CampaignDungeons.recordStarCaveLoss(story,owner);
          persist();
        }
        return result;
      },
      onTactic:(ally,tactic)=>{
        if(battle!==owner || owner.outcome || !owner.allies.includes(ally) ||
          !Object.hasOwn(BattleData.TACTICS,tactic))return false;
        if(staleDisk(campaignKey))return saveBlocked||'保存処理中です。';
        const member=story.roster.find(mon=>mon.uid===ally.uid);
        if(!member)return false;
        ally.tactic=member.tactic=tactic;
        persist();
        return true;
      },
      onOutcome:()=>{if(battle===owner)syncMusic();},
      onRecruitAcknowledged:()=>{if(battle===owner)persist();},
      onPhaseAcknowledged:()=>{
        if(battle===owner){
          StarCaveStory.mark(story,'phase');
          persist();
        }
      },
      onFinish:(_outcome,continueAuto=false)=>{
        if(battle!==owner || !owner.outcome)return;
        guide?.finish();
        if(owner.streak){streakDecision(owner,owner.outcome==='win'?'next':'settle',false);return;}
        if(owner.shadowOffer && route?.fragment && owner.outcome==='win'){offerShadow(owner,route);return;}
        combatView?.destroy();combatView=null;battle=null;
        if(owner.shadowChart){
          const returned=route?.fragment&&withdraw('clear');
          const detail=owner.outcome==='win'?'巨大な気配が静まった。':'星脈から離れた。';
          returnToField(returned?'':detail);
          if(returned)showFinale(route,'clear',null,detail);
          return;
        }
        if(chapterBoss && owner.outcome==='win'){
          finishCampaignBattle(route,owner,chapterBoss);return;
        }
        if(chapterBoss?.phaseId==='end-astnok' && owner.outcome==='escape' && withdraw('final-escape')){
          returnToField('決戦から逃れ、灯台広場へ帰還した');return;
        }
        if(owner.dungeonEvent){finishDungeonBattle(owner,continueAuto);return;}
        if(owner.kind==='training'){
          battle=TrainingGround.next(story,owner);
          if(battle){mountCombat({continueAuto});return;}
          if(owner.outcome==='lose')game.restore(Mine.safeTown(game.snapshot()));
          for(const mon of story.roster){
            const stats=Companions.battleStats(mon);
            mon.hp=stats.hp;mon.mp=stats.mp;
          }
          returnToField(owner.outcome==='lose'?'全滅し、灯台広場へ帰還した':TrainingGround.total(owner.training)+'戦の修練を終えた');
          return;
        }
        if(owner.royal){
          if(Arena.returnAfterDefeat(story,owner,game)){returnToField('灯台広場に帰還した');return;}
          if(owner.outcome==='win'&&tale.has(story,'royal'))tale.enqueue(story,'thanks');
          returnToField(owner.outcome==='win'?'王の試練に勝利した！':'格闘場の受付に戻った');
          reel();
          return;
        }
        if(owner.kind==='arena'){
          battle=Arena.next(story,owner);
          if(battle&&owner.recipeRounds)battle.recipeRounds=owner.recipeRounds;
          if(battle){mountCombat({continueAuto});return;}
          if(Arena.returnAfterDefeat(story,owner,game)){
            returnToField('灯台広場に帰還した');
            return;
          }
          const won=owner.outcome==='win';
          const rank=owner.arena.rank,name=BattleData.RANKS[rank];
          const first=won && owner.reward.includes('初優勝');
          const unlock=rank===0?'　配合の工房を利用できます':
        first && rank===2?'　星路の入口の調律台が使えるようになりました':first?'　星路の解放条件が進みました':'';
          if(first)tale.enqueue(story,tale.ranks[rank]);
          const contact=first && FrontStory.next(story,rank+1);
          returnToField(won?name+'ランク優勝！'+unlock+(contact?'　'+eventContact(contact)+'に「！」':''):
            '格闘場の受付に戻った');
          reel();return;
        }
        const boss=owner.kind==='boss' || owner.encounter?.kind==='boss';
        let message='';
        if(owner.outcome==='lose'){withdraw('loss');message='灯台広場に帰還した';}
        if(boss && owner.outcome==='win' && route){
          const first=route.fragment || route.observation ? owner.firstClear : !route.cleared(story);
          const returned=withdraw('clear',first);
          if(returned){
            const film=first&&story.r47&&tale.enqueue(story,tale.victory(story,route));
            returnToField();
            if(film)reel([],()=>showFinale(route,'clear'));
            else showFinale(route,first?'victory':'clear');
            return;
          }
        }
        if(owner.outcome==='escape')message=['逃げきった！',...owner.reward].join('　');
        const firstScout=story.r47?.friendUid===story.nextUid-1&&owner.outcome==='win'&&owner.caught&&!story.r47.legacy&&
          !story.mira?.skip&&!story.r47.topics.includes('join')&&!tale.has(story,'join');
        const joined=firstScout&&owner.caught===story.r47.friend&&route?.id==='moss-mine'&&
          !story.mineCleared&&tale.enqueue(story,'join');
        if(firstScout&&!joined&&story.mira)story.mira.stage='done';
        returnToField(message);
        if(joined)reel();
        else if(firstScout)topic('join');
      }
    });
  }
  const game=new Exploration(el('gameCanvas'),{
    canExit:(g,dir,gate)=>Story.canExit(story,gate),npcList:people,onInteract:onInteraction,
    npcMarker:(g,npc)=>g.area==='town' && story && !npc.leading ?
      Story.marker(story,npc.id) ?? (Story.objectiveStep(story).point===npc.id?'guide':null) : null,
    deskRewardReady:observationRewardReady,
    pointMarker:(g,point,room)=>{
      if(point.id==='celestial'&&story)return RoyalLibrary.rank(story)<5?'bubble':story.library.vaultOpened?'descend':'unlock';
      if(point.kind==='sign')return 'sign';
      if(point.id==='record' && observationRewardReady(g,room))return 'journal';
      if(point.id==='observationGate' && ObservationRoutes.get('observation-100').unlocked(story))return 'event';
      if(story && ['dungeonGate','synthesis'].includes(point.id) && Story.objectiveStep(story).point===point.id)return 'guide';
      return null;
    },
    onArtReady:()=>{redraw=true;schedule();},
    onRoom:g=>{if(inFrame)stage=5;showHeld(g.held);},onStairs:dungeonStairs,
    dungeonNpc:(g,room)=>{
      const actor=DungeonEvents.masterActor(room,mine,g.floorNumber,patrolTick(),g.player);
      return actor && {...actor,frame:patrolTick()%3};
    },
    dungeonInteraction:g=>DungeonEvents.interaction(g,mine,patrolTick()),
    onDungeonPatrol:()=>{if(inFrame)stage=9;hud();},
    drawDungeonRoom:(g,ctx,room)=>{
      if(g.area!=='mine')return false;
      if(room.mineMark?.id==='mineBoss'){
        g.art.drawRoom(ctx,room,g.floorNumber);
        const route=activeDungeon();
        const phase=route?.campaign ? route.engine.phase(mine,g.floorNumber) : null;
        DungeonFinale.chamber(ctx,room,phase ? CampaignDungeons.presentation(route,phase,g.floorNumber) : route);
        return true;
      }
      if(window.DungeonRemaster?.special(ctx,room,g.floorNumber))return true;
      return DungeonEventArt.drawRoom(ctx,room,g.floorNumber,room.event?.kind);
    },
    onStep:g=>{
      if(inFrame)stage=6;
      if(!mine || !isPlaying() || loading || locked())return;
      if(!staleDisk(campaignKey))Eggs.advance(story);
      if(inObservationHall())return;
      const lastPurifiedStep=mine.purifySteps===1;
      if(inFrame)stage=7;
      const found=lootActive() && !staleDisk(campaignKey) ? FieldLoot.pickup(mine,g,story) : null;
      const trap=DungeonEvents.stepped(g,mine);
      const quiet=trap || ['treasure','ancient'].includes(eventSite()?.kind);
      if(quiet)countQuietStep(g);
      if(inFrame)stage=8;
      const encounter=quiet?null:activeDungeon()?.engine.onStep(mine,g,story);
      if(found){
        if(found.amount)FieldLoot.spark(g.room,found.site);
        mapSignature='';lootSound(found);
        stepNotices.push(found.text);
      }
      if(lastPurifiedStep && !mine.purifySteps)stepNotices.push('浄化の粉の効果が切れた。');
      if(trap){startDungeonBattle(eventState());return;}
      startEncounter(encounter);
    },
    drawLoot:(g,ctx,layer)=>{
      if(g.area==='mine')window.DungeonRemaster?.atmosphere(ctx,layer.room,layer.x,layer.y);
      if(g.area==='mine' && layer.room.event && ['nest','spring','giant','den'].includes(layer.room.event.kind)){
        const site=layer.room.event, state=eventState();
        const x=layer.x+site.x*16,y=layer.y+site.y*16,used=state?.status==='done';
        const kind=site.kind==='den'?'nest':site.kind;
        if(!window.DungeonRemaster?.item(ctx,layer.room,kind,x,y,performance.now(),used))
          DungeonEventArt.drawSite(ctx,kind,x+8,y+8,used);
        if(!used && site.kind==='den'){
          ctx.save();ctx.fillStyle='#d5274b';ctx.fillRect(x-3,y-10,22,3);ctx.fillRect(x-3,y+20,22,3);
          ctx.fillStyle='#ffdf88';for(const dx of [1,7,13]){ctx.fillRect(x+dx,y-16,3,5);ctx.fillRect(x+dx,y-9,3,2)}ctx.restore();
        }
      }
      if(lootActive())FieldLoot.draw(ctx,layer.room,g.floorNumber,mine,story,layer.x,layer.y);
    },
    drawLootFX:(g,ctx,layer)=>{if(isPlaying())FieldLoot.drawEffects(ctx,layer.room,layer.x,layer.y);},
    onMineBoss:g=>{
      const route=activeDungeon();
      if(route && !loading && !locked() && !battle && route.engine.atGuardian(g)){
        const run=mine;
        const challenge=()=>{
          if(mine===run && !battle)startEncounter(route.engine.boss(run,g,story));
        };
        if(story.r47&&route.sourceId===17&&route.cleared(story)&&tale.has(story,'shutters')&&!tale.has(story,'decode')){
          if(withdraw('clear')){tale.enqueue(story,'decode');returnToField();reel();}
          return;
        }
        if(story.r47&&!route.starCave&&!route.fragment&&!route.observation){
          const ids=tale.challenge(story,route,g.floorNumber);
          const begin=()=>{if(!reel(ids,challenge))challenge();};
          if(route.id==='moss-mine'&&!story.mineCleared){topic('guardian',begin);return;}
          if(ids.length||route.campaign||tale.victory(story,route).length){begin();return;}
        }
        if(route.campaign){
          const phase=route.engine.phase(run,g.floorNumber);
          if(phase)showFinale(CampaignDungeons.presentation(route,phase,g.floorNumber),'challenge',challenge);
        }else if(!route.cleared(story) && finaleChallengeRun!==run){
          finaleChallengeRun=run;
          showFinale(route,'challenge',challenge);
        }else challenge();
      }
      if(isPlaying())showStepNotices();
    },
    onChange:()=>{if(inFrame)stage=9;if(!loading){if(isPlaying())showStepNotices();hud();persist();}}
  });
  window.seimyakuGame=game;window.SeimyakuSession=Object.freeze({get story(){return story;},get battle(){return battle;},get mine(){return mine;}});
  // Only request the next frame in one place. No catch-up movement on resume.
  let away=false, lost=false, stopped=false, inFrame=false, retryPaint=false;
  let spriteCheckAt=0;
  let stage=0, faultCount=0, faultStart=0, cacheBurst=0, cacheStart=0, cachePending=false, emptySize=false;
  const diag=window.startFieldDiagnostics?.(()=>({
    screen,hidden:document.hidden,away,framePending:frame!==null,inFrame,
    motion:['slide','walk'].includes(game.motion?.kind)?game.motion.kind:null,script:!!game.script,pressed:!!game.held,
    paused:game.paused,modal:modal.open,cinematic,loading,locked:locked(),stopped,
    exploring:game.area==='mine',inBattle:!!battle,stage,
    saving:!!saveTask||saveAction,queued:!!pendingSave,saveBlocked:!!saveBlocked,
    width:game.canvas.width,height:game.canvas.height,
    boxWidth:game.canvas.clientWidth,boxHeight:game.canvas.clientHeight,
    lost:lost||!!game.ctx?.isContextLost?.(),redraw
  })) || {note(){},fault(){},frame(){},painted(){},snapshot(){return null;}};
  function downloadDiagnostics(){
    try {
      const data=diag.snapshot();
      if(!data)throw Error();
      exportFile(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'Seimyaku2-diagnostics-'+Date.now()+'.json');
    } catch {
      const button=el('downloadDiagnostics');
      if(button)button.textContent='診断記録を保存できませんでした';
    }
  }
  const diagnosticsButton=()=>({id:'downloadDiagnostics',label:'診断記録を保存',stay:true,run:downloadDiagnostics});
  function stopFrame(){
    if(frame!==null)cancelAnimationFrame(frame);
    frame=null;lastTime=null;
  }
  function schedule(){
    if(frame===null && !inFrame && isPlaying() && !stopped && !lost && !away && !document.hidden)
      frame=requestAnimationFrame(animate);
  }
  function stopField(error,phase){
    if(stopped)return;
    stopped=true;
    stopFrame();resetInputs();game.setPaused(true);
    diag.fault('safe-stop',error,phase);
    // Never commit or automatically repeat an interrupted step.
    sheet('fieldRecovery','探索を中断しました','SYSTEM',[
      textNode('p','処理中にエラーが発生しました。以降の自動保存を止めています。開き直すと、最後に保存できた記録から再開できます。'),
      textNode('p','診断記録にはセーブデータを含みません。自動送信はありません。','kbd-note')
    ],[diagnosticsButton(),{id:'reopenGame',label:'ゲームを開き直す',primary:true,stay:true,run:()=>location.reload()}]);
    el('modalX').hidden=true;
  }
  function allowRecovery(){
    const now=performance.now();
    if(!faultCount || now-faultStart>10000){faultStart=now;faultCount=0;}
    return ++faultCount<=2;
  }
  function reportFieldError(error){
    if(typeof window.reportError==='function')window.reportError(error);
    else console.error(error);
  }
  function paintField(fromFrame=false){
    if(stopped || lost || !game.floor || (retryPaint && !fromFrame))return;
    try {
      if(game.ctx?.isContextLost?.()){surfaceLost();return;}
      if(retryPaint){
        game.invalidatePaint();
        game.canvas.width=game.canvas.width;
      }
      cachePending=false;
      game.draw();
      diag.painted();
      if(retryPaint)showToast('マップの描画エラーから復帰しました。');
      retryPaint=false;
    } catch(error) {
      diag.fault('paint-fault',error,3);
      redraw=retryPaint=true;lastTime=null;
      if(!allowRecovery())stopField(error,3);
      else schedule();
      reportFieldError(error);
    }
  }
  function viewport(){
    if(!isPlaying() || stopped || lost)return;
    const box=game.canvas.parentElement.getBoundingClientRect();
    if(box.width<4 || box.height<4)return;
    const compact=window.matchMedia('(max-width:720px) and (orientation:portrait)').matches;
    const scale=Math.max(box.width/(compact?192:272),box.height/(compact?207:192));
    const c=game.canvas,w=Math.max(48,Math.round(box.width/scale)),h=Math.max(40,Math.round(box.height/scale));
    if(c.width!==w || c.height!==h){c.width=w;c.height=h;redraw=true;diag.note('canvas-size');}
    paintField();
  }
  const observer=new ResizeObserver(viewport);observer.observe(game.canvas.parentElement);
  function animate(t){
    frame=null;
    if(!isPlaying() || document.hidden || away || stopped || lost)return;
    inFrame=true;
    let player,x,y,idle=false;
    try {
      const motion=game.motion;
      player=game.player;x=player.x;y=player.y;
      idle=!motion && !game.held && !game.pending && !game.script && !cinematic;
      if(!game.canvas.width || !game.canvas.height){
        if(!emptySize){emptySize=true;viewport();}
        if(!game.canvas.width || !game.canvas.height || stopped || lost){lastTime=null;return;}
      }
      emptySize=false;
      const dt=lastTime==null?0:t-lastTime;
      if(dt>1500)diag.note('frame-gap',dt);
      lastTime=t;
      // Retry the paint alone. A completed step must never be executed twice.
      if(!retryPaint){
        stage=1;maybeShowHatch();
        // Keep the first step of a guided walk visible after an illustration.
        stage=2;if(!WhistlePlayer.revealing)game.update(dt);
      }
      if(!isPlaying() || away || document.hidden)return;
      stage=4;
      if(!retryPaint && t>=spriteCheckAt){
        spriteCheckAt=t+1500;
        if(FieldSprites.check(game.canvas))redraw=true;
      }
      const next=lootActive()?FieldLoot.animationStamp(game.room,mine,t):0;
      const scenery=game.area==='mine' && !modal.open && !battle ? (window.DungeonRemaster?.stamp(game.room,t) ?? 0) : 0;
      if(redraw || motion || game.motion || next!==lootFrame || scenery!==sceneryFrame || retryPaint){
        stage=3;redraw=false;paintField(true);
      }
      lootFrame=next;sceneryFrame=scenery;
      if(!retryPaint && !lost && !stopped)diag.frame();
    } catch(error) {
      diag.fault('update-fault',error,stage);
      lastTime=null;redraw=true;
      // Known read-only work, or a failed idle tick before any arrival hook.
      const safe=stage===4 || (stage===2 && idle && game.player===player &&
        player.x===x && player.y===y && !game.motion && !game.script && !battle && isPlaying());
      if(!safe || !allowRecovery())stopField(error,stage);
      else showToast('探索の更新でエラーが発生しました。再試行します。');
      reportFieldError(error);
    } finally {
      stage=0;inFrame=false;schedule();
    }
  }
  function surfaceLost(){
    if(lost)return;
    lost=true;redraw=true;stopFrame();resetInputs();
    diag.note('canvas-lost');
    if(isPlaying())showToast('マップの描画が中断されました。復帰を待っています。');
  }
  function restoreField(){
    if(stopped || away || document.hidden)return;
    if(game.ctx?.isContextLost?.()){surfaceLost();return;}
    lost=false;lastTime=null;redraw=true;
    game.invalidatePaint();
    if(isPlaying()){viewport();schedule();}
  }
  game.canvas.addEventListener('contextlost',surfaceLost);
  game.canvas.addEventListener('contextrestored',()=>{diag.note('canvas-restored');restoreField();});
  game.canvas.addEventListener('seimyaku-redraw',()=>{
    if(!isPlaying() || stopped || document.hidden || lost || away || cachePending)return;
    cachePending=true;
    diag.note('cache-lost');
    const now=performance.now();
    if(now-cacheStart>2000){cacheStart=now;cacheBurst=0;}
    if(++cacheBurst>12){stopField(Error('Repeated surface loss'),3);return;}
    redraw=true;schedule();
  });
  function suspendField(){
    stopFrame();resetInputs();persist();
  }
  window.addEventListener('pagehide',()=>{away=true;diag.note('pagehide');suspendField();});
  window.addEventListener('pageshow',e=>{
    away=false;diag.note('pageshow',Number(e.persisted));restoreField();
  });
  document.addEventListener('visibilitychange',()=>{
    tickPlay();diag.note(document.hidden?'hidden':'visible');
    if(document.hidden)suspendField();else restoreField();
  });

  function syncDialogue() {
    if(!cinematic&&!modal.open&&!battle&&story?.r47&&story.dialogue){
      const ids=tale.dialogue(story);
      if(ids){
        if(tale.pending(story)){if(reel())return;}
        if(reel(ids))return;
        tale.finishDialogue(story);
      }
    }
    const view=current();el('dialogue').hidden=!view||cinematic; syncPause();hud();
    if(!view || cinematic){paintField();return;}
    el('floorToast').classList.remove('show');el('speaker').textContent=view.speaker;el('pageNumber').textContent=`${view.page+1} / ${view.count}`;el('dialogText').textContent=view.text;
    if(view.scene.endsWith('c-dragon'))FragmentUI.decorate(el('dialogText'),view.text);
    el('starterChoices').hidden=!view.choices;el('nextGlyph').hidden=Boolean(view.choices);
    const list=el('starterChoices');list.replaceChildren();
    if(view.choices) view.choices.forEach((s,i)=>{
      const b=document.createElement('button');b.className='starter-choice';b.dataset.starter=s.id;b.setAttribute('aria-pressed',String(i===choiceIndex));
      const desc=document.createElement('span');desc.append(textNode('b',s.name),textNode('small',`${s.element}属性`));b.title=s.description;b.setAttribute('aria-label',`${s.name}、${s.element}属性。${s.description}`);b.append(starterImage(s.id),desc);
      b.onfocus=()=>highlightChoice(i);
      b.onclick=e=>{e.stopPropagation();selectStarter(s.id);};list.append(b);
    });paintField();
  }
  function highlightChoice(index) {
    choiceIndex=index;
    all('.starter-choice').forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
  }
  function changeChoice(dir) {
    const choices=current()?.choices;
    if(!choices)return;
    const step=dir==='up'||dir==='left'?-1:1;
    highlightChoice((choiceIndex+step+choices.length)%choices.length);
    if(document.activeElement?.matches('.starter-choice')) {
      all('.starter-choice')[choiceIndex].focus({preventScroll:true});
    }
    say('select');
  }
  function selectStarter(id) {
    const view = current();
    if (modal.open || !view?.choices) return;
    const index = view.choices.findIndex(candidate => candidate.id === id);
    if (index < 0) return;
    choiceIndex = index;
    const owner = story;
    const candidate = Companions.preview(id);
    syncDialogue();
    say('select');
    sheet('starter','最初の仲間','COMPANION',[Journal.starter(candidate,starterImage)],[
      {id:'starterYes',label:'はい',primary:true,run:() => {
        if (story !== owner || !current()?.choices || story.starterId !== null) return;
        Story.choose(story,id);
        persist();
        say('reward');
        syncDialogue();
        el('gameCanvas').focus({preventScroll:true});
      }},
      {id:'starterNo',label:'いいえ'}
    ]);
    // Holding the confirm key to open the preview must not accept a companion.
    el('starterNo').focus({preventScroll:true});
  }
  function resumeMira(){
    if(!story?.mira || !isPlaying() || game.area!=='town'||battle||mine||modal.open||current()||cinematic||stopped)return false;
    return Mira.resume(story,game,{
      sheet,save:persist,ready:resumeMira,
      guideTopic:id=>new Promise(resolve=>topic(id,resolve,true)),
      start(){cinematic=true;resetInputs();syncPause();hud();schedule()},
      end(){cinematic=false;resetInputs();syncDialogue();persist();schedule()},
      manual(){cinematic=false;resetInputs();syncDialogue();persist();schedule();showToast('案内を中断した。現在の目的を確認しよう。')},
      active:()=>isPlaying()&&story===SeimyakuSession.story&&!loading&&!stopped,
      talk(id){onInteraction(game,{id,mode:'face'})}
    })
  }
  function act() {
    if(stopped || lost)return;
    if(!isPlaying()||modal.open||cinematic)return;
    const view=current();
    if(view){if(view.choices){selectStarter(view.choices[choiceIndex].id);return;}
      Story.advance(story);choiceIndex=0;say('talk');
      if(!current())Mira.advance(story,view.scene);
      syncDialogue();persist();
      if(!current()&&resumeMira())return;
      if(['trailEarly','trailAfter'].includes(view.scene) && !current())askDungeonEntry();
      if(view.scene==='audience' && story.flags.audienceComplete && !current())showToast('はじめの任を受けた');
      if(!current())maybePlayEnding();
      return;
    }
    if(game.motion)return;
    if(!game.interact())showToast(game.area==='town'?'調べたい相手や看板の方を向こう':
      atFinalFloor(game,activeDungeon())?'目印の前まで進もう':
      '階段に乗ると次の階へ');
  }
  el('dialogue').onclick=e=>{if(e.target.closest('.starter-choice') || current()?.choices)return;act();};el('action').onclick=act;
  function play(save) {
    Mira.stop();
    notices.length=0;
    if(frame!=null)cancelAnimationFrame(frame);frame=null;sceneToken++;cinematic=false;loading=true;mapSignature='';choiceIndex=0;
    finalePhase=null;finaleChallengeRun=null;
    DungeonFinale.dismiss();
    el('floorToast').classList.remove('show');el('dialogue').hidden=true;
    if(combatView){combatView.destroy();combatView=null;}
    mine=null;battle=null;stepNotices.length=0;
    setScreen('gameScreen');resetInputs();
    story=Story.restore(save.story);tickPlay();
    MonsterArt.use(story);
    mine=save.mine?JSON.parse(JSON.stringify(save.mine)):null;
    battle=save.battle?SaveTransfer.restoreBattle(save.battle,story):null;
    if(!story || (save.battle && !battle) || !game.restore(save.world,activeDungeon()?.engine,{run:mine,story})){
      loading=false;story=null;MonsterArt.use(null);mine=null;battle=null;
      saveWarning(CampaignVault.corrupt,true);setScreen('startScreen');return;
    }
    if(!battle?.streak)SessionRandom.resume(mine,battle);
    if(story){
      const owner=story;
      Companions.bindPartyLocation(owner,()=>owner===story && owner.flags.audienceComplete &&
        isPlaying() && !loading && !battle && !cinematic && !current() &&
        game.area==='town' && game.room?.key==='shops' && game.interaction()?.id==='ranch');
    }
    loading=false;
    if(tale.pending(story)&&(!battle||battle.campaignInterlude||battle.royal)){
      viewport();hud();schedule();
      if(reel())return;
    }
    if(battle?.campaignInterlude===true){
      const route=activeDungeon();
      returnToField();
      presentCampaignInterlude(route,battle);
      return;
    }
    if(battle){mountCombat({resumed:true});return;}
    if(mine?.dungeonId==='star-vein-end' && mine.legacyFinalClear && withdraw('clear')){
      moveToCourt(28);returnToField();
      if(!cinematic)showFinale({name:'終焉の星脈'},'clear');
      return;
    }
    viewport();hud();syncDialogue();persist();schedule();say('start');
    if(!current()&&resumeMira())return;
    if(!current()){
      maybePlayEnding();
      recoverStarCaveScene();
      if(!modal.open&&story?.orbState?.choice)cavePrize();
    }
    if(current()?.scene==='audience' && current().page===0 && (game.player.x!==9||game.player.y!==5))performApproach();
    el('gameCanvas').focus({preventScroll:true});
  }

  function movementKey(e){if(keymap[e.key]&&e.key.startsWith('Arrow'))return e.key;if(keymap[e.code])return e.code;return {w:'KeyW',s:'KeyS',a:'KeyA',d:'KeyD'}[(e.key||'').toLowerCase()];}
  function updateHeld(){const a=[...held.values()];game.setDirection(a.at(-1)||null);showHeld(game.held);redraw=true;}
  function press(id,dir){if(lost || stopped || locked()||held.get(id)===dir)return;held.delete(id);held.set(id,dir);updateHeld();}
  function release(id){if(held.delete(id)&&isPlaying())updateHeld();}
  window.addEventListener('keydown',e=>{
    if(finalePhase||WhistlePlayer.active)return;
    if(modal.open && e.repeat && ['Enter',' ','Spacebar'].includes(e.key)){e.preventDefault();return;}
    if(!isPlaying()||modal.open||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key==='Escape'){e.preventDefault();if(!e.repeat&&!cinematic)menu();return;}
    if(['Enter',' ','Spacebar'].includes(e.key)){
      if(e.target.closest?.('#menuButton,#mapButton,#help,#sound,#inventory-shortcut,#skill-shortcut,#heal-shortcut,#observationDoorMenu'))return;
      e.preventDefault();if(!e.repeat){const chosen=e.target.closest?.('.starter-choice');if(chosen&&current()?.choices)selectStarter(+chosen.dataset.starter);else act();}return;
    }
    const id=movementKey(e);if(!id)return;e.preventDefault();if(e.repeat)return;
    if(current()?.choices)changeChoice(keymap[id]);
    else if(!locked()){el('gameCanvas').focus({preventScroll:true});press(id,keymap[id]);}
  });window.addEventListener('keyup',e=>release(movementKey(e)));
  const pad=document.querySelector('.pad');
  pad.addEventListener('pointerdown',e=>{if(e.button!==0||modal.open||cinematic||e.target.closest('#action'))return;const b=e.target.closest('[data-dir]');if(!b)return;
    e.preventDefault();if(current()?.choices){changeChoice(b.dataset.dir);return;}if(current())return;pad.setPointerCapture(e.pointerId);press(e.pointerId,b.dataset.dir);});
  pad.addEventListener('pointermove',e=>{if(!pad.hasPointerCapture(e.pointerId))return;const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-dir]');if(b&&pad.contains(b))press(e.pointerId,b.dataset.dir);else release(e.pointerId);});
  for(const name of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(name,e=>release(e.pointerId));
  pad.addEventListener('touchstart',e=>{if(e.target.closest('[data-dir]'))e.preventDefault();},{passive:false});
  for(const name of ['contextmenu','selectstart','dragstart'])el('gameScreen').addEventListener(name,e=>e.preventDefault());
  for(const b of all('.pad [data-dir]')) b.onclick=e=>{if(e.detail!==0)return;if(current()?.choices)changeChoice(b.dataset.dir);else if(!lost&&!stopped&&!locked()){game.tapDirection(b.dataset.dir);redraw=true;}};
  window.addEventListener('blur',resetInputs);
  setInterval(()=>{if(!document.hidden)persist();},60000);
  function sheet(id,title,kicker,body,buttons=[],back=null) {
    if(stopped && id!=='fieldRecovery')return;
    const wasOpen=modal.open;
    if(wasOpen && modal.dataset.panel==='sound') SoundSettings.close();
    modal.dataset.panel=id;modalConfirm=null;modalBack=back;if(isPlaying()){resetInputs();game.setPaused(true);}
    el('dialogTitle').textContent=title;el('dialogKicker').textContent=kicker;
    el('dialogBody').replaceChildren(...body);RUI.upgrade(el('dialogBody'));const actions=el('modalBtns');actions.replaceChildren();
    for(const item of buttons){const b=textNode('button',item.label,item.primary?'primary':'sub-action');if(item.id)b.id=item.id;
      b.onclick=()=>{if(!modal.open || b.parentElement!==actions)return;if(item.stay){item.run();return;}modalConfirm=item.run||null;modal.close();};actions.append(b);}
    if(!wasOpen)modal.showModal();
    el('dialogBody').scrollTop=0;modal.scrollTop=0;
    if(wasOpen)el('modalX').focus({preventScroll:true});
    if(id==='town-shop'||id==='town-armory')fitStore();
    redraw=true;
  }
  function closeThen(fn) { modalConfirm=fn;modal.close(); }
  function backButton(run) { return {id:'journalBack',label:'戻る',stay:true,run}; }
  function locationName() { return game.area==='town' ? game.room.name : `${activeDungeon()?.name || '星灯城跡'}・${floorLabel(game.floorNumber)}`; }
  function difficultyName() { return story ? Story.getDifficulty(story.difficultyId).name : '探索試作'; }

  const shortcutSites=[
    {id:'lord',name:'星灯城・謁見の間',room:'throne',icon:'pin',at:[9,5]},
    {id:'tavernHost',name:'酒場・三日月亭',room:'tavern',icon:'pin',at:[9,4]},
    {id:'trainingHall',name:'修練場',room:'trainingCourt',icon:'arena',at:[7,8]},
    {id:'record',name:'観測帖・正面広間',room:'hall',icon:'pin',at:[3,11]},
    {id:'arena',name:'格闘場',room:'arenaInterior',icon:'arena'},
    {id:'armory',name:'武器屋',room:'shops',icon:'equipment'},
    {id:'shop',name:'道具屋',room:'shops',icon:'items'},
    {id:'bookshop',name:'継技の書房',room:'square',icon:'record'},
    {id:'ranch',name:'預かり所',room:'shops',icon:'party'},
    {id:'dungeonGate',name:'通常の星路',room:'trail',icon:'pin'},
    {id:'fragmentAltar',name:'星脈の調律台',room:'trail',icon:'pin'},
    {id:'observationGate',name:'観測の星路',room:'trail',icon:'pin'},
    {id:'synthesis',name:'継晶の工房',room:'shops',icon:'skills'}
  ];
  // The remaining map labels have no shortcut in the original facility list.
  // Land inside the room, never on a transition or a story trigger.
  const mapLandings=[
    {room:'harbor',at:[15,5]}, {room:'gate',at:[9,7]}, {room:'corridor',at:[12,7]},
    {room:'arenaExterior',at:[9,6]}, {room:'arenaFloor',at:[9,9]},
    {room:'library',at:[4,8]}, {room:'vault',at:[9,11]}
  ];
  function canUseTownShortcuts() {
    return isPlaying() && game.area==='town' && Boolean(game.room) &&
      story?.flags.audienceComplete && !loading && !battle && !cinematic && !current() &&
      !game.script && !['intro','gate','court','audience','offer','trail'].includes(story.mira?.stage);
  }
  function shortcutPosition(site) {
    const room=game.floor.rooms.find(r=>r.key===site.room);
    const counter=room?.interactions.find(point=>point.id===site.id && point.mode==='face');
    if(!room||(!site.at&&!counter))return null;
    const [x,y]=site.at??[counter.x,counter.y+1];
    const player={x,y,dir:'up'};
    const probe=Object.assign(Object.create(game),{roomId:room.id,player,motion:null});
    if(site.id&&probe.interaction()?.id!==site.id)return null;
    if(!game.isWalkable(room,player.x,player.y) || room.interactions.some(point=>
      point.mode==='step' && point.x===player.x && point.y===player.y))return null;
    return {roomId:room.id,player};
  }
  function shortcutUnavailable(site,position=shortcutPosition(site)) {
    if(site.room==='vault'&&(!story.library?.vaultOpened||RoyalLibrary.rank(story)<5))return '未解放';
    if(site.id==='synthesis' && !Breeding.unlocked(story))return '格闘場Gランク優勝後';
    return position ? '' : '移動できません';
  }
  function useTownShortcut(site,owner) {
    if(story!==owner || modal.open || !canUseTownShortcuts())return;
    const position=shortcutPosition(site);
    if(shortcutUnavailable(site,position))return;
    if(staleDisk(campaignKey)){showToast(saveBlocked||'保存処理中です。');return;}
    resetInputs();
    if(game.restore({...game.snapshot(),...position})){
      el('gameCanvas').focus({preventScroll:true});
    }
  }
  function mapSheet(back=null) {
    if(!isPlaying()||cinematic)return;
    const hints=lootHints();
    const box=textNode('div','','big-atlas');
    const chart=textNode('div','','jr-map-chart');
    const body=[chart];
    let travel=null;
    if(canUseTownShortcuts()){
      chart.classList.add('jr-travel');
      const owner=story;
      const valid=()=>owner===story&&modal.open&&modal.dataset.panel==='map'&&chart.isConnected&&canUseTownShortcuts();
      const move=site=>{
        if(valid()&&site&&!shortcutUnavailable(site))closeThen(()=>useTownShortcut(site,owner));
      };
      const sites=shortcutSites.map(site=>({...site,reason:shortcutUnavailable(site)}));
      travel=new Map();
      for(const room of game.floor.rooms){
        const choices=sites.filter(site=>site.room===room.key);
        const landing=mapLandings.find(site=>site.room===room.key);
        if(!choices.length&&landing)choices.push({...landing,name:room.name,reason:shortcutUnavailable(landing)});
        if(!choices.length)continue;
        travel.set(room.key,{sites:choices,select:trigger=>{
          if(!valid()||!trigger.isConnected||modal.querySelector('#mapDestinations'))return;
          if(choices.length===1)move(choices[0]);
          else Journal.chooseFacility(trigger,room,choices,move);
        }});
      }
      chart.append(textNode('p','地名を押して移動。施設も選べます。','jr-travel-help'));
      body.push(Journal.townShortcuts(sites,dest=>move(sites.find(row=>row.id===dest))));
    }
    box.append(Atlas.render(game,true,hints,travel));
    chart.append(box,Atlas.legend(game,hints));
    sheet('map',game.area==='town'?'灯台街と星灯城':locationName(),'AREA MAP',body,
      back?[backButton(back)]:[{label:'地図を閉じる',primary:true}],back);
  }
  function notesPage(back=menu,pick=null){
    const state={};let y=0;
    const draw=()=>{
      const atWorkshop=game.area==='town'&&game.room?.key==='shops'&&game.interaction()?.id==='synthesis'&&Breeding.unlocked(story);
      const choose=atWorkshop?id=>{y=el('dialogBody').scrollTop;if(pick)pick(id,draw);else workshop(id,draw)}:null;
      const page=MasterNotes.render(story,state,id=>{y=el('dialogBody').scrollTop;openObservation(draw,false,id)},choose);
      sheet('notes','マスターのメモ','三日月亭',[page],[backButton(back)],back);
      el('dialogBody').scrollTop=y;
    };
    draw();
  }
  function tavernTalk(talk,event){
    const [name,line]=talk,owner=story,v=MasterNotes.sellers.findIndex(x=>x[0]===name);
    const page=RUI.el('div',null,'r-page'),again=()=>tavernTalk(talk,event);
    page.append(textNode('p',line));
    if(v>=0){
      const [,price,kind]=MasterNotes.sellers[v],hint=MasterNotes.offer(owner,v);
      if(!hint)page.append(textNode('p','今、譲れる新しい情報はないよ。','r-note'));
      else{
        const fee=(v===6?'お友達料':'情報料')+' '+price.toLocaleString()+' G';
        const info=textNode('p',kind+'の話　'+fee+'　所持金 '+owner.gold.toLocaleString()+' G','r-note');
        const yes=RUI.button('詳しく聞く',()=>{
          const prompt=textNode('p',kind+'の話を購入してメモに記録しますか？　所持金 '+owner.gold.toLocaleString()+' G　'+fee+'　残り '+(owner.gold-price).toLocaleString()+' G');
          let busy=false;
          sheet('tavern-pay',name,'三日月亭',[prompt],[backButton(again),{label:'支払う',primary:true,stay:true,run:async()=>{
            if(busy||owner!==story)return;
            busy=true;
            const ok=await commitTown(owner,d=>game.room?.key==='tavern'&&MoonInn.talk(d,game.interaction())?.[0]===name&&MasterNotes.buy(d,v,hint.id));
            if(!modal.open||modal.dataset.panel!=='tavern-pay')return;
            if(!ok){prompt.textContent='保存できませんでした。代金は受け取っていません。戻って記録を確認してください。';return}
            hud();say('reward');
            sheet('tavern-read',name,'マスターのメモ',[textNode('p',MasterNotes.describe(owner.masterNotes.at(-1))),textNode('small','メモに残した。所持金 '+owner.gold.toLocaleString()+' G')],[{label:'メモを開く',stay:true,run:()=>notesPage(again)},{label:'閉じる',primary:true}]);
          }}],again);
        },'r-btn r-gold');
        yes.disabled=owner.gold<price;if(yes.disabled)info.append('　所持金が足りない。');
        page.append(info,yes);
      }
      page.append(RUI.button('メモを読み返す',()=>notesPage(again)));
    }
    sheet('tavern',name,'三日月亭',[page],[{label:'閉じる',primary:true}]);
  }
  function menu() {
    if(!isPlaying()||cinematic)return;
    const town=Boolean(story);
    const page=Journal.home({member:town?Companions.members(story)[0]:null,gold:town?story.gold:null,
      difficulty:difficultyName(),location:locationName(),starterImage,trialMode:!town,showFloor:inDungeon(),open:openJournal,
      showEggs:Fragments.unlocked(story) || Boolean(story.eggs?.walking?.length || story.eggs?.waiting?.length)});
    if(story){
      tickPlay();
      const tools=textNode('div','','sg-tools');
      tools.append(textNode('div',elapsedLabel({playMs,legacyTime}),'r-time'),StarterGuide.menuLink(()=>starterGuide(true)));
      page.prepend(tools);
      const diary=RUI.button('物語の手帖　　二度の口笛',()=>taleIndex(),'jr-row-button');
      if(!story.r47||story.r47.legacy){
        const plan=readingList();
        if(plan.next)diary.append(textNode('small',story.whistleReading?.read.length||plan.page?'続きが読めます':'序章から読めます','ws-diary-hint'));
      }
      diary.id='whistleBook';tools.after(diary);
      if(story.r47){
        const tips=RUI.button('TOPIC　ミラの街案内',topicIndex,'jr-row-button');
        tips.id='topicBook';diary.after(tips);
      }
      page.append(RUI.button('マスターのメモ　'+(story.masterNotes?.length||0)+'件',()=>notesPage(menu),'jr-row-button'));
    }
    if(mine?.eldora){const note=textNode('div',Eldora.info(story,mine.eldora),'r-panel');note.style.whiteSpace='pre-line';page.prepend(note)}
    if(town)page.append(RUI.button('お知らせ履歴　'+notices.length,()=>sheet('news','お知らせ履歴','JOURNAL',
     (notices.length?notices:['冒険中に表示された通知を、ここで読み返せます。']).map(line=>textNode('p',line,'r-panel')),[backButton(menu)],menu),'jr-row-button'));
    if(town&&game.area==='town'){
      if(story.orbState?.choice)page.prepend(RUI.button('星明の洞穴の報酬を受け取る',()=>cavePrize(),'jr-row-button'));
      if(story.orbState?.held)page.prepend(RUI.button('預けた宝珠を受け取る　残り '+story.orbState.held+'個',()=>cavePrize(true),'jr-row-button'));
    }
    const endings=town && game.area==='town' ? CampaignStory.availableEndings(story) : [];
    sheet('menu','冒険メニュー','JOURNAL',[page],story?.r47&&game.area==='town'?
      [{id:'endgameArchive',label:'物語を振り返る',stay:true,run:()=>taleIndex()}] : endings.length ?
      [{id:'endgameArchive',label:'物語を振り返る',stay:true,run:openEndingArchive}] : []);
  }
  function canCommitJournal(panel) {
    if(!isPlaying() || battle || !modal.open || modal.dataset.panel!==panel)return false;
    if(!staleDisk(campaignKey))return true;
    if(!el('partySaveConflict')){
      const notice=textNode('p',saveBlocked||'保存処理中です。少し待ってから操作してください。','save-feedback');
      notice.id='partySaveConflict';notice.setAttribute('role','status');
      el('dialogBody').prepend(notice);
      notice.scrollIntoView({block:'nearest'});
    }
    return false;
  }
  function memberNav(active,uid,select){
    const index=active.findIndex(m=>m.uid===uid),owner=story;
    const nav=textNode('nav','','jr-member-nav');
    nav.setAttribute('aria-label','出撃中の仲間を切り替える');
    function arrow(delta,label,title){
      const target=active[(index+delta+active.length)%active.length].uid;
      const btn=RUI.button(label,()=>{
        if(nav.isConnected && modal.open && owner===story &&
            Companions.activeParty(owner).some(m=>m.uid===target))select(target);
      },'jr-row-button');
      btn.setAttribute('aria-label',title);
      return btn;
    }
    nav.append(arrow(-1,'≪','前の仲間'),textNode('span','出撃 '+(index+1)+' / '+active.length),arrow(1,'≫','次の仲間'));
    return nav;
  }
  function openJournal(route,selectedUid,focusUid=null) {
    const town=Boolean(story);
    if(route==='floorWild')return floorList();
    if(route==='map')return mapSheet(menu);
    if(route==='record')return recordPage();
    if(route==='observation')return openObservation(menu);
    if(route==='eggs')return openEggs(menu);
    if(route==='elements'){
      const back=()=>{menu();el('menuElements')?.focus({preventScroll:true});};
      return sheet('elements','属性相関表','ELEMENTS',[Journal.elements()],[backButton(back)],back);
    }
    if(route==='settings')return settingsPage();
    if(route==='sound')return soundPage(menu);
    if(route==='skills')return skillRoster(()=>{menu();el('menuSkills')?.focus({preventScroll:true});});
    if(route==='items')return openInventory(menu);
    const active=town?Companions.activeParty(story):[];
    const selected=active.find(mon=>mon.uid===selectedUid)||active[0];
    const multiple=active.length>1;
    if(route==='equipment' && town)return openFacility('equipment',()=>true,undefined,menu);

    const choose=()=>openJournal(route,undefined,selected?.uid);
    const back=multiple && selectedUid!=null ? choose : menu;
    const party=route==='party';
    const body=[];
    if(party && town && story.roster.length){
      const row=textNode('div','','jr-party-heading');
      const counts=textNode('div','','jr-party-counts');
      const deployed=textNode('b','出撃中 '+active.length+'体');deployed.dataset.partyCount='active';
      const reserveCount=story.roster.length-active.length;
      const reserve=textNode('span','控え '+reserveCount+'体','jr-party-reserve');reserve.dataset.partyCount='reserve';
      counts.append(deployed,reserve,textNode('small','出撃枠 '+Companions.partySlots(story)+' / '+Companions.CAPACITY));
      row.append(counts);
      body.push(row);
      body.push(textNode('p','控えの確認・編成変更は街の預かり所でできます。','jr-party-guide'));
    }
    if(multiple && selectedUid==null){
      body.push(Journal.memberPicker(active,story.party,starterImage,uid=>openJournal(route,uid)));
    }else if(party && town && story.roster.length && !selected){
      body.push(textNode('p','出撃中の仲間がいません。','jr-party-guide'));
    }else{
      const member=selected?Companions.details(selected):null;
      if(party && member){
        if(multiple)body.push(memberNav(active,selected.uid,uid=>openJournal(route,uid)));
        const tactics=textNode('button','','jr-current-tactic');
        tactics.type='button';
        tactics.id='partyTactics';
        tactics.append(textNode('strong','作戦を変える'),textNode('span','現在　'+member.tactic.name));
        tactics.onclick=()=>openPartyTactics(selected.uid);
        body.push(tactics);
        if(town&&!battle&&game.area==='town'){
          const gear=textNode('button','装備を変更','jr-rename');
          gear.type='button';gear.id='partyGear';
          gear.onclick=()=>{
            if(!gear.isConnected||!canCommitJournal('party'))return;
            const scroll=gear.closest('.jr-party-scroll')?.scrollTop||0;
            openFacility('equipment',()=>true,selected.uid,()=>{
              openJournal('party',selected.uid);
              const pane=el('partyGear')?.closest('.jr-party-scroll');
              if(pane)pane.scrollTop=scroll;
              el('partyGear')?.focus({preventScroll:true});
            },true);
          };
          body.push(gear);
        }
        if(!battle){
          const nameButton=textNode('button',selected.nickname?'名前を変える':'名前をつける','jr-rename');
          nameButton.type='button';nameButton.id='partyRename';
          nameButton.onclick=()=>{
            if(nameButton.isConnected&&story===owner&&Companions.activeParty(owner).includes(selected))
              editNickname(selected,()=>openJournal('party',selected.uid));
          };
          body.push(nameButton);
        }
      }
      const owner=story;
      body.push(party ? Journal.party(member,starterImage,!town,owner,{
        canCommit:()=>owner===story && canCommitJournal('party') &&
          Companions.activeParty(owner).includes(selected),save:persist
      }) : Journal.equipment(member,starterImage,!town,story?.weapons));
    }
    const tacticsIndex=party ? body.findIndex(node=>node.id==='partyTactics') : -1;
    if(tacticsIndex>=0){
      const scroll=textNode('div','','jr-party-scroll');
      scroll.append(...body.splice(tacticsIndex));
      body.push(scroll);
    }
    sheet(route,party?'仲間':'装備',party?'COMPANION':'EQUIPMENT',body,[backButton(back)],back);
    const first=el('dialogBody').querySelector('[data-member-uid="'+focusUid+'"]') ||
      el('dialogBody').querySelector('[data-member-uid]:not(:disabled)');
    if(first)first.focus({preventScroll:focusUid===null});
  }
  // On Android the keyboard can shrink the visual viewport without changing dvh.
  function fitStore(){
    const v=window.visualViewport;
    if(!v || !modal.open || !modal.querySelector('.town-store'))return;
    const compact=v.height+8<innerHeight && v.scale===1;
    modal.classList.toggle('store-compact',compact);
    if(!compact)return;
    modal.style.setProperty('--store-top',Math.round(v.offsetTop+4)+'px');
    modal.style.setProperty('--store-room',Math.floor(v.height-8)+'px');
    if(document.activeElement?.id==='townQuantity'){
      document.activeElement.closest('.town-order')?.scrollIntoView({block:'nearest'});
    }
  }
  window.visualViewport?.addEventListener('resize',fitStore);
  window.visualViewport?.addEventListener('scroll',fitStore);
  function fitNickname(){
    if(!modal.open||modal.dataset.panel!=='nickname')return;
    const v=window.visualViewport,h=v?.height||innerHeight;
    modal.classList.toggle('nick-compact',h<440);
    modal.style.setProperty('--nick-room',Math.floor(h-8)+'px');
    modal.style.setProperty('--nick-top',Math.round((v?.offsetTop||0)+Math.max(4,(h-modal.offsetHeight)/2))+'px');
    if(document.activeElement===el('nicknameInput'))el('nicknameInput').scrollIntoView({block:'nearest'});
  }
  window.visualViewport?.addEventListener('resize',fitNickname);
  window.visualViewport?.addEventListener('scroll',fitNickname);
  function editNickname(mon,back){
    const owner=story,uid=mon.uid,previous=mon.nickname,kind=mon.species;
    const live=()=>story===owner&&isPlaying()&&!battle&&owner.roster.find(m=>m.uid===uid)===mon&&
      mon.species===kind&&mon.nickname===previous;
    if(!live()||!modal.open||!['party','town-ranch-detail'].includes(modal.dataset.panel))return;
    const title=previous?'名前を変える':'名前をつける',species=BattleData.SPECIES[kind].name;
    const form=textNode('div','','jr-nickname');
    const label=textNode('label','愛称（1〜10文字）');
    const input=textNode('textarea',''),status=textNode('small','');
    input.id='nicknameInput';label.htmlFor=input.id;input.rows=1;input.value=previous||'';
    input.autocomplete='off';input.spellcheck=false;input.enterKeyHint='done';
    status.setAttribute('role','status');
    form.append(textNode('strong',species+'　No. '+uid),textNode('span','現在の愛称　'+(previous||'なし')),label,input,status);
    const split=typeof Intl.Segmenter==='function'?new Intl.Segmenter('ja',{granularity:'grapheme'}):null;
    let composing=false,pending=false;
    function validate(){
      const name=input.value.trim(),n=split?[...split.segment(name)].length:Array.from(name).length;
      const error=/[\p{Cc}\u2028\u2029\u202a-\u202e\u2066-\u2069]/u.test(input.value)?'改行や制御文字は使えません':
        !name.replace(/[\p{Cf}\p{Z}\p{M}]/gu,'')?'愛称を入力してください':n>10?'10文字以内で入力してください':'';
      status.textContent=error||n+' / 10文字';
      input.setAttribute('aria-invalid',String(!!error));
      el('nicknameOK').disabled=!!error||pending||composing;
      return error?null:name;
    }
    async function apply(reset){
      if(composing||pending||!form.isConnected||!canCommitJournal('nickname'))return;
      const name=reset?'':validate();
      if(name===null)return;
      if(!live()){status.textContent='仲間の情報が変わりました。選び直してください。';return;}
      if(name===(previous||''))return back();
      pending=true;
      const ok=await commitTown(owner,draft=>{
        const target=draft.roster.find(m=>m.uid===uid);
        if(!live()||!form.isConnected||!target||target.species!==kind||target.nickname!==previous)return false;
        if(name)target.nickname=name;else delete target.nickname;
        return true;
      },false,uid);
      pending=false;
      if(!form.isConnected||owner!==story)return;
      if(ok)back();else {validate();status.textContent=saveBlocked||'保存できませんでした。入力を残しました。もう一度決定できます。';}
    }
    input.oninput=validate;
    input.addEventListener('compositionstart',()=>{composing=true;validate();});
    input.addEventListener('compositionend',()=>{composing=false;validate();});
    input.onkeydown=e=>{
      e.stopPropagation();
      if(e.isComposing||composing||e.keyCode===229)return;
      if(e.key==='Enter'){e.preventDefault();if(!e.repeat)apply(false);}
      if(e.key==='Escape'){e.preventDefault();if(!pending)back();}
    };
    sheet('nickname',title,'COMPANION',[form],[
      {id:'nicknameOK',label:'決定',primary:true,stay:true,run:()=>apply(false)},
      {id:'nicknameReset',label:'元の名前に戻す',stay:true,run:()=>apply(true)},
      {id:'nicknameCancel',label:'キャンセル',stay:true,run:back}
    ],back);
    el('nicknameReset').disabled=!previous;
    validate();fitNickname();input.focus();input.select();
  }
  function openPartyTactics(uid) {
    const owner=story;
    const find=()=>owner && Companions.activeParty(owner).find(mon=>mon.uid===uid);
    const member=find();
    const back=()=>{
      openJournal('party',uid);
      el('partyTactics')?.focus({preventScroll:true});
    };
    if(!member)return back();
    const page=RUI.tactics(Companions.activeParty(owner),uid,(current,id)=>{
      if(owner!==story||!page.isConnected||!canCommitJournal('party-tactics')||!Companions.activeParty(owner).includes(current))return false;
      current.tactic=id;persist();return true;
    });
    sheet('party-tactics',Companions.details(member).name+'の作戦','COMPANION',[page],[backButton(back)],back);
    page.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
  }
  function openObservation(back=null,startAtRewards=false,startId=null) {
    const owner=story;
    if(!owner || !isPlaying() || battle || cinematic || current())return;
    const show=(id,title,body,buttons,goBack)=>sheet(id,title,'OBSERVATION',[body],buttons,goBack);
    ObservationBook.open(owner,{
      show,image:starterImage,back,startAtRewards,startId,
      receive:async count=>{
        let receipt;
        const ok=await commitTown(owner,draft=>canClaimObservation(owner)&&(receipt=ObservationRewards.claim(draft,count,true)).ok,true);
        if(ok)hud();
        return ok?receipt:{ok:false,message:receipt?.ok?'保存できなかった。報酬は未受領のままです。':receipt?.message||'受領条件を確認してください。'};
      },
      save:()=>{
        const saved=persist();
        if(game.area==='town' && game.room?.key==='hall')hud();
        return saved;
      },
      canCommit:()=>story===owner && canCommitJournal('observation-rewards'),
      canClaim:()=>canClaimObservation(owner),
      guide:goBack=>window.BreedingGuide?.open(owner,{show,image:starterImage,back:goBack})
    });
  }
  function skillTabs(back,training){
    const tabs=textNode('div','','heal-tabs');
    for(const train of [false,true]){
      const b=RUI.button(train?'育成':'使う',()=>{if(train)skillRoster(back,null,true);else healUse(back);},'jr-fx-option');
      b.setAttribute('aria-pressed',String(train===training));tabs.append(b);
    }
    return tabs;
  }
  function healUse(exit,uid,id){
    if(!canHeal())return;
    const owner=story,run=mine,rows=FieldHealing.team(owner),u=rows.find(t=>t.uid===uid);
    const a=u?.spells.includes(id)?BattleData.ACTIONS[id]:null;
    const body=textNode('div','','jr-page heal-page');
    body.append(skillTabs(exit,false));
    const add=(label,action,reason='')=>{
      const b=RUI.button(label+(reason?'　'+reason:''),()=>{
        if(body.isConnected&&story===owner&&mine===run&&modal.dataset.panel==='healUse'&&canHeal())action();
      },'jr-row-button');
      b.disabled=!!reason;body.append(b);
    };
    const info=t=>t.label+'　MP '+t.mp+'／'+t.stats.mp;
    const hp=t=>t.label+'　HP '+t.hp+'／'+t.stats.hp;
    const cost=x=>x.name+'　消費MP '+x.mp+'　'+(x.all?'全体':x.kind==='revive'?'単体蘇生':'単体');
    const back=a?()=>healUse(exit,uid):u?()=>healUse(exit):exit;
    if(!u){
      for(const t of rows)add(info(t),()=>healUse(exit,t.uid),!t.hp?'戦闘不能':!t.spells.length?'回復技なし':'');
    }else if(!a){
      body.append(textNode('strong',info(u)));
      for(const k of u.spells){
        const x=BattleData.ACTIONS[k];
        add(cost(x),()=>healUse(exit,uid,k),FieldHealing.reason(rows,u,x));
      }
    }else{
      body.append(textNode('strong',info(u)),textNode('span',cost(a)));
      const cast=target=>{if(useHeal({uid,id,target}))healUse(exit,uid,id);};
      const reason=FieldHealing.reason(rows,u,a);
      if(a.all){
        for(const t of rows)body.append(textNode('span',hp(t)));
        add('生存中の仲間全員に使う',()=>cast(),reason);
      }else for(const t of rows)add(hp(t),()=>cast(t.uid),reason||(!FieldHealing.eligible(a,t)?'対象外':''));
    }
    body.append(textNode('small','道中ではHP回復と蘇生のみ。守護や強化、MP回復など戦闘中の追加効果は発動しません。'));
    sheet('healUse',a?'対象を選ぶ':u?'技を選ぶ':'技を使う仲間','SKILLS',[body],back?[backButton(back)]:[{id:'journalBack',label:'閉じる'}],back);
  }
  function skillRoster(back=null,focusUid=null,train=false) {
    if(inDungeon()&&!train&&focusUid===null)return healUse(back);
    if(!story || !isPlaying() || cinematic)return;
    const owner=story;
    const page=Journal.skillRoster(Companions.activeParty(owner),starterImage,uid=>{
      if(owner===story && page.isConnected && modal.open && modal.dataset.panel==='skillRoster')skillTraining(uid,back);
    },focusUid);
    if(inDungeon())page.prepend(skillTabs(back,true));
    sheet('skillRoster','スキルを育てる仲間','SKILLS',[page],
      back?[backButton(back)]:[{id:'journalBack',label:'閉じる',primary:true}],back);
    const card=page.querySelector('[data-member-uid="'+focusUid+'"]') || page.querySelector('[data-member-uid]');
    (card || el('journalBack')).focus({preventScroll:focusUid===null});
  }
  function skillTraining(uid,exitRoster,workshop=null) {
    const owner=story,run=mine;
    const show=(id,title,body,buttons,prev)=>sheet(id,title,'SKILLS',[body],buttons,prev);
    if(workshop){
      WhistleRoster.training(owner,uid,workshop.back,show,
        change=>canCommitJournal('breed-training')&&commitTown(owner,draft=>workshop.isHere()&&change(draft),true));
      return;
    }
    async function commit(change,current){
      if(owner!==story||mine!==run||!canCommitJournal('skillTraining'))return false;
      let solved=false;
      const saved=await commitSkills(owner,draft=>{
        if(mine!==run||!Companions.activeParty(draft).some(m=>m.uid===current)||!change(draft))return false;
        solved=MasterNotes.resolve(draft);
        return true;
      });
      if(saved&&solved)showToast('マスターのメモの謎が解けた！');
      return saved;
    }
    WhistleRoster.training(owner,uid,current=>skillRoster(exitRoster,current,true),show,commit,{party:true});
  }
  const fieldRecovery=new Set(['heal','mp','mix','revive']);
  const fieldKinds=new Set([...fieldRecovery,'seed','levelMax']);
  const fieldFailure=text=>({ok:false,text});
  function itemTargetStatus(id,mon){
    const status=fieldItem(id,mon.uid,true);
    if(status.ok || status.text!=='この道具を使える仲間がいません。')return status;
    const {kind}=BattleData.ITEMS[id];
    if(kind==='revive'){
      if(story.difficultyId==='iron')return fieldFailure('人生縛りでは蘇生できません。');
      return fieldFailure(mon.hp>0?'戦闘不能ではありません。':'坑道の探索中に使えます。');
    }
    if(kind==='levelMax')return fieldFailure(game.area!=='town'?'灯台街で使えます。':'レベルが上限です。');
    if(mon.hp===0)return fieldFailure('戦闘不能です。');
    if(kind==='heal' || kind==='mp' || kind==='mix'){
      return fieldFailure(kind==='heal'?'HPが満タンです。':kind==='mp'?'MPが満タンです。':'HP・MPが満タンです。');
    }
    return status;
  }

  function itemPool(kind){
    return kind==='levelMax'?story.roster:Companions.activeParty(story);
  }
  function itemStatus(id){
    const item=BattleData.ITEMS[id];
    if(!item || !story?.bag[id] || !isPlaying() || battle)return fieldFailure('いまは使えません。');
    if(staleDisk(campaignKey))return fieldFailure(saveBlocked||'保存処理中です。');
    if(id==='return')return lootActive()?{ok:true}:fieldFailure('ダンジョンの探索中に使えます。');
    if(item.kind==='guide' || item.kind==='purify' || item.kind==='recipeClue' || item.kind==='recipeManual')
      return fieldItem(id,undefined,true);
    if(!fieldKinds.has(item.kind)){
      if(['meat','blast','cure','buff'].includes(item.kind))return fieldFailure('戦闘中の道具から選べます。');
      if(id==='mirror')return fieldFailure('配合の継承画面で使えます。');
      if(id==='lantern')return fieldFailure('持っている間は坑道の地図に目印が出ます。');
      if(Fragments.TUNING.some(option=>option.id===id))return fieldFailure('星路の入口の調律台で使えます。');
      return fieldFailure('冒険の進行に使う重要品です。');
    }
    if(fieldRecovery.has(item.kind) && game.area!=='mine')return fieldFailure('坑道の探索中や戦闘中に使えます。');
    if(item.kind==='levelMax' && game.area!=='town')return fieldFailure('灯台街で使えます。');
    if(item.kind==='revive' && story.difficultyId==='iron')return fieldFailure('人生縛りでは蘇生できません。');
    if(item.all)return fieldItem(id,undefined,true);
    const pool=itemPool(item.kind);
    if(pool.some(mon=>itemTargetStatus(id,mon).ok))return {ok:true};
    if(pool.length===1)return itemTargetStatus(id,pool[0]);
    return fieldFailure('この道具を使える仲間がいません。');
  }

  function itemFeedback(text){
    if(!text)return;
    const notice=textNode('p',text,'kbd-note');
    notice.id='itemUseResult';notice.setAttribute('role','status');
    el('dialogBody').prepend(notice);
  }

  function bookControls(owner,shop=false,back=null){
    const area=game.area;
    const here=()=>story===owner&&isPlaying()&&!battle&&area===game.area&&
      (!shop||(area==='town'&&game.room.key==='square'&&game.interaction()?.id==='bookshop'&&owner.flags.audienceComplete));
    return {
      shop,back,here,field:area==='mine',
      show:(id,title,body,buttons,goBack)=>sheet('book-'+id,title,
        (shop?'灯台広場':'道具')+(id==='list'?'':shop?'　継技の書房':'　スキルの書'),[body],buttons,goBack),
      commit:change=>here()&&commitSkills(owner,(draft,run)=>here()&&change(draft,run))
    };
  }

  let inventoryCategory='all';
  function openInventory(exit=null,focusId=null){
    const owner=story;
    if(focusId===null)inventoryCategory='all';
    const rows=owner?Companions.inventory(owner):[];
    const list=Journal.items(rows,!owner,itemStatus,id=>{
      if(owner===story && list.isConnected && modal.open && modal.dataset.panel==='items')selectFieldItem(id,exit);
    },{category:inventoryCategory,selectCategory:id=>{inventoryCategory=id;}});
    const books=owner?ObservationRewards.list(owner,false).filter(r=>r.book&&r.state==='claimed'):[];
    if(books.length){
      const panel=textNode('details','','book-case');panel.append(textNode('summary','重要品　解禁の書（'+books.length+'冊）'));
      for(const b of books){const line=textNode('p',b.name),img=new Image();img.src=b.book.icon;img.alt='';line.prepend(img);panel.append(line)}
      list.prepend(panel);
    }
    if(owner && SkillBooks.acquired(owner).size){
      const button=BookshopUI.inventoryButton(owner,()=>{
        if(owner!==story||!list.isConnected||!modal.open||modal.dataset.panel!=='items')return;
        BookshopUI.open(owner,bookControls(owner,false,()=>openInventory(exit,'skillBooks')));
      });
      if(!rows.length){
        list.replaceChildren(...list.querySelectorAll('.book-case'));
        list.classList.replace('jr-empty','jr-inventory');
      }
      list.prepend(button);
    }
    sheet('items','道具','INVENTORY',[list],
      exit?[backButton(exit)]:[{id:'journalBack',label:'閉じる',primary:true}],exit);
    const buttons=[...list.querySelectorAll('[data-field-item]:not(:disabled)')].filter(button=>!button.closest('[hidden]'));
    const last=buttons.find(button=>button.dataset.fieldItem===focusId);
    if(focusId==='skillBooks'&&list.querySelector('#inventoryBooks'))list.querySelector('#inventoryBooks').focus();
    else if(last)last.focus();
    else (buttons[0]||el('journalBack')).focus({preventScroll:true});
  }

  function selectFieldItem(id,exit){
    const status=itemStatus(id),back=()=>openInventory(exit,id);
    if(!status.ok){back();itemFeedback(status.text);return;}
    if(id==='return'){askWithdrawal('stone',back);return;}
    const def=BattleData.ITEMS[id];
    if(def.kind==='recipeManual'){
      const owner=story;
      sheet('recipeManual',def.name,'INVENTORY',[
        textNode('p',def.name+'を1冊使って、特殊配合を1組発見しますか？'),
        textNode('p','所持数　'+owner.bag[id]+'冊','kbd-note')
      ],[{id:'useRecipeManual',label:'使う',primary:true,stay:true,run:()=>{
        if(story===owner && modal.dataset.panel==='recipeManual')applyFieldSelection(id,undefined,exit);
      }},backButton(back)],back);
      return;
    }
    if(def.all || !fieldKinds.has(def.kind)){
      applyFieldSelection(id,undefined,exit);
      return;
    }
    showItemTargets(id,exit);
  }

  function showItemTargets(id,exit,focusUid,feedback){
    const owner=story,back=()=>openInventory(exit,id);
    const item=Companions.inventory(owner).find(row=>row.id===id),def=BattleData.ITEMS[id];
    if(def.kind==='levelMax'){
      const state={};
      function pick(){
        const panel=RUI.grid(owner,owner.roster,state,m=>{
          const count=owner.bag[id],cap=Companions.levelCap(m);
          const verify=textNode('p',(m.nickname||BattleData.SPECIES[m.species].name)+' #'+m.uid+'　Lv.'+m.lv+' → '+cap+'\n'+def.name+'　'+count+'個 → '+(count-1)+'個','r-note');
          let done=false;
          sheet('elixir-check','この仲間に使いますか？','INVENTORY',[verify],[backButton(pick),{label:'1個使う',primary:true,stay:true,run:()=>{
            if(done||!verify.isConnected||story!==owner||!owner.roster.includes(m)||count!==owner.bag[id]||!canCommitJournal('elixir-check')||!itemTargetStatus(id,m).ok)return;
            done=true;applyFieldSelection(id,m.uid,exit);
          }}],pick);
        },'使用前に確認',m=>m.lv>=Companions.levelCap(m)?'レベル上限です。':'');
        sheet('itemTargets',def.name+' ×'+owner.bag[id],'INVENTORY',[panel],[backButton(back)],back)
      }
      return pick()
    }
    const targets=itemPool(def.kind).map(mon=>({member:MenuCards.companion(mon),status:itemTargetStatus(id,mon)}));
    const page=Journal.itemTargets(item,targets,starterImage,uid=>{
      if(owner!==story || !page.isConnected || !modal.open || modal.dataset.panel!=='itemTargets')return;
      if(!targets.some(row=>row.member.uid===uid && row.status.ok))return;
      if(def.kind==='seed')return chooseSeedCount(id,uid,exit);
      applyFieldSelection(id,uid,exit);
    },feedback);
    const body=el('dialogBody'),scroll=feedback&&def.kind!=='seed'?body.scrollTop:0;
    sheet('itemTargets','使う仲間を選ぶ','INVENTORY',[page],[backButton(back)],back);
    body.scrollTop=scroll;
    const cards=[...page.querySelectorAll('[data-member-uid]:not(:disabled)')];
    (cards.find(card=>Number(card.dataset.memberUid)===focusUid)||cards[0]||el('journalBack'))
      .focus({preventScroll:focusUid===undefined});
  }

  function fitSeedCount(){
    const v=window.visualViewport;
    if(!v||!modal.open||modal.dataset.panel!=='seed-quantity')return;
    const compact=v.scale===1 && v.height+8<innerHeight;
    modal.classList.toggle('seed-compact',compact);
    if(!compact)return;
    modal.style.setProperty('--seed-top',Math.round(v.offsetTop+4)+'px');
    modal.style.setProperty('--seed-room',Math.floor(v.height-8)+'px');
    if(document.activeElement===el('seedQuantity'))document.activeElement.scrollIntoView({block:'nearest'});
  }
  window.visualViewport?.addEventListener('resize',fitSeedCount);
  window.visualViewport?.addEventListener('scroll',fitSeedCount);

  function chooseSeedCount(id,uid,exit){
    const owner=story,area=game.area,run=mine,def=BattleData.ITEMS[id];
    const mon=Companions.activeParty(owner).find(m=>m.uid===uid);
    const count=owner.bag[id],panel='seed-quantity';
    const back=()=>owner===story&&owner.bag[id]?showItemTargets(id,exit,uid):openInventory(exit,id);
    if(!mon||def?.kind!=='seed'||!Number.isSafeInteger(count)||count<1||!itemTargetStatus(id,mon).ok)return back();
    const member=MenuCards.companion(mon);
    const key=['hp','mp','atk','def','spd','wis'][def.stat];
    const label=['最大HP','最大MP','攻撃力','守備力','素早さ','賢さ'][def.stat];
    const before=Companions.battleStats(mon)[key];
    let busy=false,chosen=0;
    const form=Journal.seedQuantity(member,starterImage,count,label,before,n=>{
      chosen=n;
      const use=el('useSeeds');
      use.disabled=busy||!n;
      use.textContent=n?n.toLocaleString('ja-JP')+'個使う':'個数を確認';
    });
    const here=()=>owner===story&&form.node.isConnected&&modal.open&&modal.dataset.panel===panel&&
      isPlaying()&&!battle&&area===game.area&&run===mine;
    const changed='所持数か仲間が変わりました。戻って選び直してください。';
    async function use(){
      if(busy||!here()||!canCommitJournal(panel))return;
      const n=form.quantity();
      if(!n||n!==chosen){form.update();return;}
      if(owner.bag[id]!==count||!Companions.activeParty(owner).includes(mon)||!itemTargetStatus(id,mon).ok){
        form.warn(changed);return;
      }
      busy=true;el('useSeeds').disabled=true;
      let result;
      const ok=await commitTown(owner,draft=>{
        if(!here()||draft.bag[id]!==count||n>count||!Companions.activeParty(owner).includes(mon)||
           !Companions.activeParty(draft).some(m=>m.uid===uid))return false;
        result=TownEconomy.useGrowth(draft,id,uid,n,Math.random,area);
        return result.ok&&draft.bag[id]===count-n;
      },false,null,false,{id,uid});
      if(!here())return;
      if(!ok){
        busy=false;form.update();
        form.warn(saveBlocked||(!result?changed:!result.ok?result.message:'保存できなかったため、種は使っていません。'));
        return;
      }
      const after=Companions.battleStats(mon)[key];
      const text=member.name+' #'+uid+' に'+def.name+'を'+n+'個使った。'+label+' '+before+' → '+after+
        '（＋'+(after-before)+'）　残り '+owner.bag[id]+'個';
      hud();say('select');
      if(owner.bag[id])return showItemTargets(id,exit,uid,text);
      openInventory(exit,id);itemFeedback(text);
      const notice=el('itemUseResult');notice.tabIndex=-1;notice.focus({preventScroll:true});el('dialogBody').scrollTop=0;
    }
    sheet(panel,def.name,'INVENTORY',[form.node],[backButton(back),
      {id:'useSeeds',label:'1個使う',primary:true,stay:true,run:use}],back);
    form.update();fitSeedCount();el('journalBack').focus({preventScroll:true});
  }

  function applyFieldSelection(id,uid,exit){
    const used=fieldItem(id,uid);
    if(!used.ok){openInventory(exit,id);itemFeedback(used.text);return;}
    if(used.showMap){mapSheet(()=>openInventory(exit,id));return;}
    if(fieldRecovery.has(BattleData.ITEMS[id].kind)){
      if(!itemStatus(id).ok){
        closeThen(()=>{
          showToast(used.message);
          el('gameCanvas').focus({preventScroll:true});
        });
        return;
      }
      if(uid!==undefined){showItemTargets(id,exit,uid,used.message);return;}
    }
    openInventory(exit,id);
    itemFeedback(used.message);
    if(['recipeManual','recipeClue'].includes(BattleData.ITEMS[id].kind)){
      // Returning focus to the last book can leave the result above the visible list.
      const receipt=el('itemUseResult');
      receipt.tabIndex=-1;
      receipt.focus({preventScroll:true});
      el('dialogBody').scrollTop=0;
    }
  }

  function fieldItem(id,uid,preview=false){
    const kind=BattleData.ITEMS[id]?.kind;
    const fail=text=>({ok:false,text});
    if(!story?.bag[id] || !isPlaying() || battle)return fail('いまは使えません。');
    if(staleDisk(campaignKey))return fail(saveBlocked||'保存処理中です。');
    let used;
    if(kind==='recipeManual'){
      const result=RecipeDiscovery.readManual(story,id,preview);
      if(!result.ok)return fail(result.message);
      if(preview)return {ok:true,text:'特殊配合を1組発見する'};
      used=result;
    }else if(kind==='recipeClue'){
      const result=preview?BreedingGuide.clueStatus(story,id):BreedingGuide.useClue(story,id);
      if(!result.ok)return fail(result.message);
      if(preview)return {ok:true,text:'特殊配合の手引きに手がかりを記録する'};
      used=result;
    }else if(kind==='guide' || kind==='purify'){
      if(!lootActive())return fail('ダンジョンの探索中に使えます。');
      if(kind==='guide'){
        if(atFinalFloor(game,activeDungeon()))return fail('この階に下り階段はありません。');
        if(mine.loot?.guideFloor===game.floorNumber)return fail('この階の道は地図に表示済みです。');
        if(preview)return {ok:true,text:'地図に階段までの道を示す'};
        if(!FieldLoot.guide(mine,game,story))return fail('ここでは道を示せません。');
        mapSignature='';hud();persist();say('select');
        return {ok:true,showMap:true};
      }
      if(preview)return {ok:true,text:'100歩の間、野生の魔物が出現しない'};
      mine.purifySteps=BattleData.ITEMS[id].value;story.bag[id]--;
      used={ok:true,message:'浄化の粉を使った。100歩の間、野生の魔物が出現しない。'};
    }else{
      if(preview){
        const status=TownEconomy.fieldUseStatus(story,id,uid,game.area);
        return {ok:status.ok,text:status.ok ? '使う' : status.message};
      }
      used=TownEconomy.useFieldItem(story,id,uid,game.area);
      if(!used?.ok)return fail(used?.message || 'いまは使えません。');
    }
    hud();persist();
    const recovery={heal:'hp',mp:'regen',mix:'hp',revive:'revive'}[kind];
    if(recovery)HealingSound.play(BattleData.ITEMS[id].all?'group':recovery);else say('select');
    return used;
  }
  // A map style switch changes only the painted layers of this floor.
  function refreshDungeonArt(){
    if(game.area!=='mine')return;
    game.invalidatePaint();redraw=true;schedule();
  }
  // The guardian portrait is baked into its room. Other rooms are independent.
  function refreshGuardianArt(){
    if(game.area!=='mine')return;
    const floor=game.floor,mode=MonsterArt.mode();
    const bosses=floor.rooms.filter(r=>r.mineMark?.id==='mineBoss');
    if(!bosses.length)return;
    function repaint(){
      if(game.floor!==floor || game.area!=='mine' || MonsterArt.mode()!==mode)return;
      for(const r of bosses)game.roomImages.delete(r.id);
      if(bosses.includes(game.room)){redraw=true;schedule();}
    }
    repaint();
    game.mapSystem.prepareArt?.(repaint);
  }
  function settingsPage() {
    const owner=story;
    const options={canCommit:()=>owner===story && canCommitJournal('settings'),save:persist};
    const page=Journal.settings({difficulty:difficultyName(),fxPreference:BattleSettings.selector,
      art:Journal.artOptions(owner,{...options,refresh:refreshGuardianArt}),
      townArt:Journal.artOptions(owner,{...options,scope:'town',refresh:()=>{
        if(game.area==='town'){game.roomImages.clear();redraw=true;schedule();}
      }}),
      dungeonArt:Journal.artOptions(owner,{...options,scope:'dungeon',refresh:refreshDungeonArt}),
      audio:()=>soundPage(settingsPage),
      help:()=>help(true),
      title:leave});
    page.querySelector('.jr-fx-options').before(healOptions());
    const recovery=textNode('button','セーブ復元','jr-row-button');
    recovery.type='button';recovery.onclick=()=>recoveryPage(settingsPage);
    if(story.streak?.first?.[100]){
      const crown=textNode('button','王冠を表示　'+(story.streak.crown?'ON':'OFF'),'jr-row-button');
      crown.id='streakCrown';crown.type='button';crown.setAttribute('aria-pressed',String(story.streak.crown));
      crown.onclick=async()=>{
        if(!modal.open || !crown.isConnected || staleDisk(campaignKey))return;
        if(await streakWrite(()=>{story.streak.crown=!story.streak.crown;return true;})){
          hud();redraw=true;
          if(crown.isConnected)settingsPage();
        }
      };
      page.append(crown);
    }
    sheet('settings','設定','SETTINGS',[page,recovery],[backButton(menu)],menu);
  }
  function soundPage(back=null) {
    sheet('sound','サウンド設定','SOUND',[SoundSettings.create()],
      back?[backButton(back)]:[{label:'閉じる',primary:true}],back);
  }
  el('titleSoundSettings').onclick=()=>soundPage();
  const clock = new Intl.DateTimeFormat('ja-JP',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'});
  function manualSlot() {
    const slot=vault?.decode(protectedManual)?vault.parseManual(protectedManual.slot):null;
    return slot && JSON.stringify(slot.data)===protectedManual.raw && slot.time===protectedManual.time?slot:null;
  }
  function slotLabel(slot) {
    const location=slot.location || (game.area==='town'?'灯台街ルノ':'星灯城跡');
    return `${location}　·　${clock.format(slot.time)}`;
  }
  function recordPage(feedback='') {
    const expected=protectedManual,slot=manualSlot(),last=autoTimes.get('town');
    const contents=[Journal.record({location:locationName(),difficulty:difficultyName(),objective:el('objective').textContent,
      savedAt:last?clock.format(last):'',goodStorage,hasManual:Boolean(slot),manualLabel:slot?slotLabel(slot):'',
      save:()=>requestSave(slot,expected),load:()=>requestLoad(slot),transfer:openSaveTransfer})];
    tickPlay();
    contents.unshift(textNode('div','現在　'+elapsedLabel({playMs,legacyTime})+(head?'\n自動　'+elapsedLabel(head):'')+(slot?'\n手動　'+elapsedLabel(protectedManual):''),'r-time'));
    if(feedback){const message=textNode('p',feedback,'save-feedback');message.setAttribute('role','status');contents.unshift(message);}
    contents.push(RUI.button('保護記録からセーブを復元',()=>recoveryPage(()=>recordPage()),'jr-row-button'));
    sheet('record','冒険記録・セーブ','ADVENTURE LOG',contents,[backButton(menu)],menu);
  }
  async function writeCheckpoint(expected) {
    if(saveAction)return;
    if(saveBlocked){recordPage(saveBlocked);return;}
    if(expected && !manualSlot()){recordPage('手動記録を確認できません。セーブ復元で内容を確認してください。');return;}
    if(!await protectAdventure()){recordPage(saveBlocked||CampaignVault.storageError);return;}
    saveAction=true;modal.inert=true;diag.note('manual-start');
    try {
      await flushSave();
      if(!stillSaved())throw Error(saveBlocked || CampaignVault.storageError);
      const manualSlot=JSON.stringify({version:1,time:Date.now(),location:locationName(),data:JSON.parse(head.raw)});
      const result=await vault.replace({expected:head,expectedManual:expected,manualSlot,playMs,legacyTime});
      protectedManual=result.manual;head=result.head;diag.note('manual-end');
      say('select');recordPage('手動セーブを記録しました。');
    } catch(error){diag.fault('manual-error',error,11);recordPage(saveMessage(error));}
    finally{modal.inert=false;saveAction=false;}
  }
  function requestSave(slot,expected) {
    const save=()=>writeCheckpoint(expected);
    if(!slot){save();return;}
    sheet('replaceSave','手動セーブを上書きする？','SAVE',
      [textNode('p',slotLabel(slot)),textNode('p','この記録を、現在の冒険で上書きします。','kbd-note')],[
        {id:'saveYes',label:'上書きする',primary:true,stay:true,run:save},
        {id:'saveNo',label:'戻る',stay:true,run:recordPage}],recordPage);
    el('saveNo').focus({preventScroll:true});
  }
  function requestLoad(slot) {
    if(!slot || saveAction)return;
    confirmRecovery(protectedManual,recordPage);
  }
  const saveMessage=error=>['保護中の冒険の書には取り込めません。',CampaignVault.jsonExpired,CampaignVault.jsonUsed,CampaignVault.corrupt,CampaignVault.stale,CampaignVault.incompatible,readFailure,rescueNotice].includes(error.message)?error.message:CampaignVault.storageError;
  const recoveryLabels={head:'現在のオートセーブ',startup:'起動時',anchor:'初回の保護記録',lastGood:'最終正常・予備',before:'復元／置換前の退避',manual:'手動セーブ',manualBefore:'前回の手動セーブ',legacyManual:'旧版の手動セーブ',legacyAuto:'旧版のオートセーブ'};
  const recoveryType=entry=>recoveryLabels[entry.id] || '定期バックアップ';
  const fullClock=new Intl.DateTimeFormat('ja-JP',{dateStyle:'medium',timeStyle:'medium'});
  function recoveryInfo(entry) {
    const minutes=Math.floor((entry.playMs??0)/60000),prefix=entry.legacyTime?'更新後の計測 ':'';
    const elapsed=(!Number.isSafeInteger(entry.playMs) || entry.legacyTime && !minutes)?'以前のプレイ時間は未記録':`${prefix}${Math.floor(minutes/60)}時間${minutes%60}分`;
    return `${entry.time?fullClock.format(entry.time):'日時未記録'}　·　${entry.release}　·　${elapsed}`;
  }
  async function applyReplacement(options) {
    if(!vault || readOnly || saveAction)return false;
    if(saveBlocked===CampaignVault.stale || saveBlocked===CampaignVault.incompatible)throw Error(saveBlocked);
    if(!await protectAdventure())throw Error(saveBlocked || CampaignVault.storageError);
    if(saveAction)return false;
    saveAction=true;modal.inert=true;diag.note('restore-start');
    try {
      await flushSave();
      if(isPlaying() && !stillSaved())throw Error(saveBlocked || CampaignVault.storageError);
      const output=await vault.replace({expected:head,expectedManual:protectedManual,checkBoth:true,legacyRaw:legacy?.migrated?null:legacy?.campaign,...options});
      protectedManual=output.manual;head=output.head;
      if(output.data){
        pendingSave=null;
        saveBlocked='';playMs=output.head.playMs;legacyTime=output.head.legacyTime;playTick=null;
        campaign=output.data;saved(output.head);
      }
      diag.note('restore-end');return output;
    } catch(error){diag.fault('restore-error',error,12);throw error;}
    finally {modal.inert=false;saveAction=false;}
  }
  function recoveryError(error,back) {
    sheet('recovery-error','セーブを復元できませんでした','SAVE',
      [textNode('p',saveMessage(error)),textNode('p','復元前の記録を保持しています。','kbd-note')],[backButton(back)],back);
  }
  function confirmRecovery(entry,back) {
    const data=vault?.decode(entry);
    if(!data || entry.quarantined){recoveryError(Error(CampaignVault.corrupt),back);return;}
    const first=()=>{
      sheet('recovery-confirm','この記録から再開しますか？','SAVE',
        [textNode('p',recoveryType(entry)),textNode('p',recoveryInfo(entry)),textNode('p',entry.info?.place || ''),
          textNode('p','現在の本編記録を別枠に退避したうえで、選んだ記録を読み込みます。','kbd-note')],
        [backButton(back),{id:'recoveryNext',label:'復元の確認へ',stay:true,run:second}],back);
      el('journalBack').focus({preventScroll:true});
    };
    const second=()=>{
      sheet('recovery-apply','復元を実行しますか？','SAVE',
        [textNode('p','選んだ時点の冒険が「冒険の書」→「ひらく」の記録になります。手動セーブは保持されます。')],
        [backButton(first),{id:'recoveryExecute',label:'この記録を復元する',primary:true,stay:true,run:async()=>{
          try {
            if(saveAction)return;
            if(entry.id.startsWith('legacy')){
              const current=CampaignVault.fromLegacy(localStorage);
              if(entry.id==='legacyManual'?current.manualCampaign!==legacy.manualCampaign:current.campaign!==entry.raw)throw Error(CampaignVault.stale);
            }
            const result=await applyReplacement({raw:entry.raw,historyAction:{kind:'restore',from:entry.id},candidate:entry.id.startsWith('legacy')?null:entry,
              playMs:entry.playMs,legacyTime:entry.legacyTime});
            if(result)closeThen(()=>play(result.data));
          } catch(error){recoveryError(error,back);}
        }}],first);
      el('journalBack').focus({preventScroll:true});
    };
    first();
  }
  async function recoveryPage(back=()=>modal.close()) {
    if(saveAction)return;
    const page=textNode('div','','recovery-list');
    const feedback=textNode('p','復元候補を検証しています…','save-feedback');
    feedback.setAttribute('role','status');page.append(feedback);
    sheet('recovery','セーブ復元','SAVE',[page],[backButton(back)],back);
    try {
      if(!vault)throw Error(readFailure);
      const records=await vault.list();
      if(!page.isConnected || !modal.open)return;
      const manual=!legacy?.error && vault.parseManual(legacy?.manualCampaign);
      function legacyRow(id,raw,time){
        if(typeof raw!=='string')return;
        const row={id,raw,time,history:SaveHistory.local(id),checksum:CampaignVault.checksum(raw),format:1,playMs:0,legacyTime:true,release:'旧版'};
        const data=legacy.error?null:vault.decode(row);
        if(data)row.info=describeSave(data);else row.quarantined=true;
        records.push(row);
      }
      if(manual)legacyRow('legacyManual',JSON.stringify(manual.data),manual.time);
      else if(legacy?.manualCampaign)records.push({id:'legacyManual',raw:legacy.manualCampaign,time:0,quarantined:true});
      legacyRow('legacyAuto',legacy?.campaign,0);
      const rescueOnly=readOnly || saveBlocked===CampaignVault.stale || saveBlocked===CampaignVault.incompatible;
      feedback.textContent=rescueOnly?(saveBlocked||rescueNotice)+'　検証できた記録を個別に書き出せます。':
        records.length?'復元する時点を選んでください。個別の再開用 .sav は、取り込むとオートセーブに入ります。':'この保存領域には復元候補がありません。セーブ引き継ぎからファイルを取り込めます。';
      for(const row of records.sort((a,b)=>b.time-a.time)){
        const valid=Boolean(!row.quarantined && vault.decode(row));
        const types=[recoveryType(row)];
        const card=textNode('section','','recovery-card');
        const date=Number.isFinite(row.time)&&row.time>0&&row.time<=8640000000000000?recoveryInfo(row):'保存日時を確認できません';
        card.append(textNode('b',types.join('／')),textNode('small',date),
          textNode('small',row.info?.place || ''),textNode('small',row.info?.progress || ''),
          textNode('small',valid?`検証済み　·　所持 ${row.info?.owned??'不明'}体`:'整合性を確認できません'));
        if(valid && !rescueOnly){
          const pick=textNode('button','この記録を選ぶ','jr-row-button');
          pick.type='button';pick.onclick=()=>confirmRecovery(row,()=>recoveryPage(back));card.append(pick);
        }
        if(valid){
          const download=textNode('button','再開用 .sav を保存（取込先はオート）','jr-row-button');
          download.type='button';download.onclick=()=>protectedDownload(download,()=>{
            const data=vault.decode(row);
            if(!data)throw Error(CampaignVault.corrupt);
            return {kind:'recovery',text:SaveTransfer.pack({campaign:data},{campaign:row}),origin:saveOrigin(row)};
          },'Seimyaku2_Recovery.sav');
          card.append(download);
        }else if(typeof row.raw==='string'){
          const download=textNode('button','調査用に退避（復元用ではありません）','jr-row-button');
          download.type='button';download.onclick=()=>protectedDownload(download,()=>({
            kind:'quarantine',text:JSON.stringify({diagnostic:true,entry:row})
          }),'Seimyaku2_Unverified.sav');
          card.append(download);
        }
        page.append(card);
      }
    } catch(error){if(page.isConnected)feedback.textContent=saveMessage(error);}
  }

  const saveOrigin=row=>({id:row.id,time:row.time,release:row.release,history:SaveHistory.read(row.history)});
  async function protectedDownload(button,make,name){
    if(button.disabled)return;
    const live=()=>button.isConnected && modal.open;
    const original=button.textContent;
    button.disabled=true;
    try{
      const blob=await SaveArchive.protect(make(),live);
      if(blob && live())exportFile(blob,name);
    }catch(error){
      if(live()){
        const msg=textNode('p',SaveArchive.message(error),'save-feedback');
        msg.setAttribute('role','status');button.after(msg);
        button.onclick=()=>{msg.remove();button.textContent=original;protectedDownload(button,make,name);};
        button.textContent='書き出しを再試行';msg.scrollIntoView({block:'nearest'});
      }
    }finally{button.disabled=false;}
  }
  function exportFile(blob,name) {
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  function samePair(a,b){
    return CampaignVault.samePoint(a.head,b.head) && CampaignVault.samePoint(a.manual,b.manual);
  }
  const transferSlots=[['head','campaign','オート'],['manual','manualCampaign','手動']];
  function inspectPair(pair){
    const records={},times={},lines=[];
    let partial=false;
    for(const [id,key,label] of transferSlots){
      const {row,value,state}=vault.inspect(pair[id]);
      if(state==='ok'){
        records[key]=value;times[key]=row;
        const place=describeSave(id==='head'?value:value.data).place;
        lines.push([label+'　'+(place||''),pointLabel(row),row]);
      }else if(state==='absent'){
        lines.push([label,'記録なし']);
      }else{
        partial=true;
        lines.push([label+'　対象外',state==='future'?'新しい版の記録です':'記録を検証できません']);
      }
    }
    return {pair,records,times,lines,partial};
  }
  function pointLabel(row){
    const time=row.time?fullClock.format(row.time)+' ｜ ':'';
    return time+((!Number.isSafeInteger(row.playMs) || row.legacyTime && row.playMs===0)?'プレイ時間未記録':elapsedLabel(row));
  }
  const historySource=h=>({json:'旧JSONから引き継ぎ',new:'新しい冒険から開始',local:'旧版の端末記録',unknown:'開始時の履歴なし'})[h?.source] || '開始時の履歴なし';
  function auditLabel(a,archived=false){
    return textNode('small',(archived?'旧JSON取込時　':'旧JSON検査　')+LegacyAudit.description(a),'audit-label audit-'+a.result);
  }
  function auditReport(label,check){
    const card=textNode('section','','audit-report audit-'+check.result);
    const title={block:'取り込み不可',review:'要確認',clear:'検査範囲で矛盾なし'}[check.result];
    card.append(textNode('b',label+'　'+title));
    for(const why of check.reasons){
      const item=textNode('div',why.message,'audit-reason');
      if(why.block)item.classList.add('audit-stop');
      card.append(item);
    }
    return card;
  }
  function balanceReport({auto,manual}){
    const card=auditReport('旧JSON内の照合',{result:'block',reasons:[
      {message:'オートと手動で所持金だけが異なります。',block:false}
    ]});
    card.classList.add('audit-pair');
    const amounts=textNode('div','','import-values');
    for(const [label,n] of [['オート',auto],['手動',manual]])
      amounts.append(textNode('div',label+'　'+n.toLocaleString('ja-JP')+' G','audit-stop'));
    card.append(amounts);
    return card;
  }
  function historyDetails(row){
    const h=SaveHistory.read(row.history);
    if(!h)return textNode('small','引き継ぎ履歴なし','history-none');
    const panel=textNode('details','','save-history');
    panel.append(textNode('summary','履歴　'+historySource(h)));
    const detail=textNode('div','','history-body');
    const place=id=>({head:'オート',manual:'手動',legacyAuto:'旧オート',legacyManual:'旧手動',
      beforeSkills:'移行前',unknown:'以前の記録'})[id] || recoveryLabels[id] || '定期バックアップ';
    if(h.at)detail.append(textNode('small',fullClock.format(h.at)+'　'+place(h.from)));
    if(h.source==='json')detail.append(textNode('small',h.sha256?'元ファイル　'+h.sha256.slice(0,12)+'…':'元ファイルの照合値なし'));
    detail.append(textNode('small','旧JSON '+h.json+'回 ／ .sav '+h.sav+'回 ／ 復元 '+h.restores+'回'));
    if(h.audit)detail.append(auditLabel(h.audit,true));
    if(h.recent.length){
      const log=textNode('ol','','history-log');
      const types={json:'旧JSON',transfer:'.sav',recovery:'再開用',legacy:'旧記録',restore:'復元'};
      for(const e of h.recent.slice().reverse()){
        const origin=e.from===e.to?'':place(e.from)+' → ';
        log.append(textNode('li',fullClock.format(e.at)+'　'+types[e.kind]+'　'+origin+place(e.to)));
      }
      if(h.json+h.sav+h.restores>h.recent.length)detail.append(textNode('small','直近の'+h.recent.length+'件を表示'));
      detail.append(log);
    }
    panel.append(detail);
    return panel;
  }
  function fileReference(uploaded,view,op){
    const status=textNode('div','','import-hash');
    const refs=new Set();
    for(const [id,key] of transferSlots){
      if(!uploaded[key])continue;
      const old=SaveHistory.read(view.times[key]?.history);
      if(old?.source==='json' && old.from===id && old.sha256)refs.add(old.sha256);
    }
    const verdict=!op.sha256?'照合値なし':!refs.size?'比較できる履歴なし':
      refs.has(op.sha256)?(refs.size===1?'引き継ぎ元のファイルと一致':'一部の枠の元ファイルと一致'):'引き継ぎ元のファイルと異なります';
    status.append(textNode('span',verdict),textNode('small',op.sha256?'ファイル全体　'+op.sha256.slice(0,12)+'…':'この端末では照合できません'));
    return status;
  }
  // The preview and JSON inspection must refer to the same validated slot.
  function deviceCampaign(view,id,key){
    const record=view.records[key];
    return id==='manual'?record?.data:record;
  }
  function importCard(id,key,label,data,clock,view,op){
    const card=textNode('section','','import-point');
    card.append(textNode('b',label+'　'+(describeSave(data).place||'')),textNode('small',pointLabel(clock)));
    if(op.kind==='json'){
      const prior=deviceCampaign(view,id,key);
      const money=n=>n.toLocaleString('ja-JP')+' G';
      const line=(a,b,fmt)=>a===undefined || a===b?fmt(b):fmt(a)+' → '+fmt(b);
      const values=textNode('div','','import-values');
      for(const [title,a,b,fmt] of [['所持金',prior?.story.gold,data.story.gold,money],
          ['仲間',prior?.story.roster.length,data.story.roster.length,n=>n+'体']]){
        const item=textNode('div',title+'　'+line(a,b,fmt));
        if(a!==undefined && a!==b)item.className='import-changed';
        values.append(item);
      }
      if(op.checks?.[id])card.append(auditLabel(op.checks[id]));
      card.append(values);
      if(prior){
        const equal=prior.story.gold===data.story.gold && LegacyAudit.sameAdventure(prior,data);
        card.append(textNode('small',equal?'端末の冒険内容と一致':'端末の冒険内容と異なります',equal?'import-reference':'import-changed'));
      }else card.append(textNode('small','比較できる端末の記録がありません'));
    }else if(op[id]?.source==='json'){
      card.append(textNode('small','旧JSONから引き継いだ記録です。'));
      if(op[id].audit)card.append(auditLabel(op[id].audit,true));
    }
    return card;
  }
  // Title advice is informational only. The vault checks again at commit.
  let titleJsonUsed=null,titleJsonTimer,titleJsonSeq=0;
  function paintTitleJson(){
    clearTimeout(titleJsonTimer);
    if(screen!=='startScreen')return;
    const button=el('titleJsonInfo'),line=el('titleJsonLine');
    button.disabled=!saveReady||stopped;
    const expired=!!CampaignVault.jsonReason(false);
    const state=expired?'expired':titleJsonUsed===true?'used':titleJsonUsed===false?'open':'unknown';
    button.dataset.state=state;
    const summary={
      open:'旧JSONは2026年12月31日まで・1回限り',
      used:'旧JSONは引き継ぎ済みのため受付終了',
      expired:'旧JSONは2026年12月31日で受付終了',
      unknown:'旧JSONの受付期限と回数について'
    };
    if(line.textContent!==summary[state])line.textContent=summary[state];
    if(modal.open && modal.dataset.panel==='jsonInfo')showJsonDetails(state);
    if(saveReady&&!expired&&!document.hidden)
      titleJsonTimer=setTimeout(paintTitleJson,Math.min(86400000,Math.max(1,CampaignVault.jsonCutoff-Date.now())));
  }
  async function checkTitleJson(){
    const seq=++titleJsonSeq;
    paintTitleJson();
    if(screen!=='startScreen'||!saveReady||document.hidden||!vault||titleJsonUsed||CampaignVault.jsonReason(false))return;
    let used;
    try{used=await vault.hasJsonReceipt();}catch{used=null;}
    if(seq!==titleJsonSeq||screen!=='startScreen')return;
    titleJsonUsed=used;
    paintTitleJson();
  }
  function showJsonDetails(state){
    const body=el('jsonInfoBody');
    if(!body||body.dataset.state===state)return;
    body.dataset.state=state;
    const limit=textNode('div','','json-info-limit');
    const part=(label,info)=>{
      const section=textNode('div','','json-info-part');
      section.append(textNode('strong',label),textNode('p',info));
      return section;
    };
    if(state==='used'||state==='expired'){
      limit.append(textNode('b','旧JSONの受付は終了しました'),textNode('span',state==='expired'?
        '受付期限は2026年12月31日（日本時間）でした。':
        'この保存先では、すでに旧JSONか保護セーブ（.sav）の取り込みが完了しています。'));
      body.replaceChildren(limit,
        part('別の端末に移すには','元の端末で「セーブ引き継ぎ」から保護セーブ（.sav）を書き出し、引き継ぎコードを別に控えてください。保護セーブは何度でも取り込めます。'));
    }else{
      limit.append(textNode('b','2026年12月31日まで（日本時間）'),textNode('span','同じブラウザの保存先ごとに1回限り'));
      body.replaceChildren(limit,
        part('先に .sav を取り込むと受付終了','R43-7以降、旧JSONか .sav の取り込みに成功した時点で、旧JSONの受付は終了します。'),
        part('旧JSONを使う方へ','ご自身の未編集の控えを期限内に取り込んでください。オートと手動が別ファイルなら選べるのは片方です。キャンセルや失敗は回数に含みません。'),
        part('引き継いだあとは','保護セーブ（.sav）を書き出し、引き継ぎコードを別に控えてください。保護セーブは期限後も何度でも取り込めます。'));
      if(state==='unknown')body.append(textNode('p','この保存先の受付状況を確認できません。','json-unavailable'));
    }
    body.prepend(textNode('p','「冒険の書」→「ひらく」で遊べる方は手続き不要です。今の記録は期限後もそのまま使えます。','json-info-tip'));
  }
  el('titleJsonInfo').onclick=()=>{
    if(!saveReady||screen!=='startScreen'||saveAction||modal.open||stopped)return;
    const body=textNode('div','','jr-page json-info-body');
    body.id='jsonInfoBody';
    const close=()=>modal.close();
    sheet('jsonInfo','旧JSONの引き継ぎ','SAVE',[body],[
      {label:'閉じる',id:'closeJsonInfo',stay:true,run:close},
      {label:'セーブ引き継ぎへ',id:'jsonInfoTransfer',primary:true,stay:true,run:()=>closeThen(()=>openBooks('transfer'))}
    ],close);
    checkTitleJson();
  };
  window.addEventListener('pageshow',checkTitleJson);
  window.addEventListener('focus',checkTitleJson);
  document.addEventListener('visibilitychange',checkTitleJson);
  const jsonWindow='旧JSONはこのブラウザで1回限り。期限は2026年12月31日（日本時間）です。';
  const jsonAfter='以後の引き継ぎには保護セーブ（.sav）とコードをお使いください。';
  let jsonTimer;
  // Refresh an idle picker at midnight, including a tab resumed from sleep.
  // No timer is relied on for enforcement. Do not retain any file in a timer.
  function refreshJsonDeadline(){
    clearTimeout(jsonTimer);
    if(!modal.open || modal.dataset.panel!=='transfer')return;
    const note=el('legacyNotice');
    if(!note || note.hidden)return;
    const reason=CampaignVault.jsonReason(false);
    if(reason){
      el('chooseLegacy').disabled=el('importLegacyFile').disabled=true;
      note.textContent=reason+jsonAfter;
      note.classList.add('audit-error');
    }else{
      jsonTimer=setTimeout(refreshJsonDeadline,Math.min(86400000,Math.max(1,CampaignVault.jsonCutoff-Date.now())));
    }
  }
  window.addEventListener('pageshow',refreshJsonDeadline);
  document.addEventListener('visibilitychange',refreshJsonDeadline);
  async function openSaveTransfer(){
    if(saveAction || !saveReady)return;
    const fromTitle=screen==='startScreen', back=fromTitle?()=>modal.close():()=>recordPage();
    const box=textNode('div','','jr-page jr-transfer');
    const status=textNode('p','','save-feedback'),preview=textNode('div','','transfer-points');
    status.setAttribute('role','status');
    const note=textNode('p','保存済みの記録を確認しています…','transfer-note');
    const exportBtn=textNode('button','保存済みの記録を書き出す','jr-row-button');
    exportBtn.type='button';exportBtn.id='exportSaveFile';exportBtn.disabled=true;
    const retry=textNode('button','保存を再試行','jr-row-button');
    retry.type='button';retry.hidden=true;retry.onclick=()=>openSaveTransfer();
    const codeBtn=textNode('button','引き継ぎコードを確認','jr-row-button');
    codeBtn.id='showSaveCode';codeBtn.type='button';
    const hint=textNode('p','初回はコードを別に控えてください。コードと元のブラウザの記録を両方失うと復元できません。','transfer-hint');
    box.append(textNode('b',labelOf(vault.book)+(vault.book.locked?' 🔒 保護中':''),'import-name'),note,preview,retry,exportBtn,codeBtn,hint,status);
    const currentPage=()=>box.isConnected && modal.open;
    let displayed=null,busy=false;
    const setBusy=value=>{
      busy=value;
      exportBtn.disabled=value || !displayed || !Object.keys(displayed.records).length;
      codeBtn.disabled=value;
      input.disabled=choose.disabled=value || choose.hidden;
      const reason=CampaignVault.jsonReason(displayed?.pair.jsonClosed);
      legacyInput.disabled=legacyButton.disabled=choose.disabled || !!reason;
      legacyNotice.hidden=choose.hidden;
      legacyNotice.textContent=reason?reason+jsonAfter:jsonWindow+'先に .sav を取り込むと旧JSONの受付は終了します。';
      legacyNotice.classList.toggle('audit-error',!!reason);
      refreshJsonDeadline();
      if(oldBtn)oldBtn.disabled=value;
    };
    codeBtn.onclick=async()=>{
      if(busy)return;
      setBusy(true);
      try{await SaveArchive.reveal(currentPage);}
      catch(error){status.textContent=SaveArchive.message(error);}
      finally{if(currentPage())setBusy(false);}
    };
    function present(view,changed=false){
      displayed=view;
      preview.replaceChildren();
      for(const [title,detail,row] of view.lines){
        const card=textNode('div','','transfer-point');
        card.append(textNode('b',title),textNode('small',detail));
        if(row)card.append(historyDetails(row));
        preview.append(card);
      }
      const notes=[];
      const outdated=!samePair(view.pair,{head,manual:protectedManual});
      if(fromTitle && outdated)box.querySelector('#refreshDisk').hidden=false;
      if(changed)notes.push('記録が更新されました。反映後の内容を確認し、もう一度押してください。');
      else if(outdated)notes.push('別の画面で更新された記録を表示しています。');
      if(readOnly)notes.push(saveBlocked||rescueNotice);
      else if(!fromTitle && (!stillSaved()|| !CampaignVault.samePoint(head,view.pair.head)))
        notes.push('今の冒険の未保存分は含まれません。下の保存時点の記録を書き出します。');
      if(view.partial)notes.push('「対象外」の記録は含まれません。セーブ復元も確認してください。');
      if(!Object.keys(view.records).length)notes.push('書き出せる現行記録がありません。旧記録はセーブ復元で確認できます。');
      note.textContent=notes.join(' ')||'次の保存済み記録をまとめて書き出します。';
      note.classList.toggle('caution',!!notes.length);
      retry.hidden=fromTitle || !!saveBlocked || stillSaved();
      exportBtn.textContent=view.partial?'読める枠だけを書き出す（.sav）':'保存済みの記録を書き出す（.sav）';
      exportBtn.disabled=!Object.keys(view.records).length;
      input.disabled=vault.book.locked || readOnly || outdated || (fromTitle?saveBlocked===CampaignVault.stale || saveBlocked===CampaignVault.incompatible:!stillSaved());
      choose.hidden=legacyButton.hidden=input.disabled;
      label.textContent=!input.disabled?'ファイルから取り込む':readOnly?'読み取り専用のため取り込み停止中':outdated?'記録を開き直してから取り込んでください':'冒険を保護するため取り込み停止中';
      setBusy(busy);
    }
    exportBtn.onclick=async()=>{
      if(!displayed || exportBtn.disabled)return;
      setBusy(true);status.textContent='';
      try {
        const latest=inspectPair(await vault.current());
        if(!currentPage())return;
        if(!samePair(latest.pair,displayed.pair)){
          present(latest,true);box.scrollTop=0;note.scrollIntoView({block:'nearest'});return;
        }
        const text=SaveTransfer.pack(latest.records,latest.times);
        const blob=await SaveArchive.protect({kind:'transfer',text,origin:Object.fromEntries(
          Object.entries(latest.times).map(([key,row])=>[key,saveOrigin(row)]))},currentPage);
        if(!blob || !currentPage())return;
        // Code confirmation can take minutes. Never silently deliver a stale pair.
        const check=await vault.current();
        if(!currentPage())return;
        if(!samePair(latest.pair,check)){
          present(inspectPair(check),true);note.scrollIntoView({block:'nearest'});return;
        }
        exportFile(blob,'Seimyaku2_Save_R47.sav');
        status.textContent='保護セーブを作成しました。ダウンロード先を確認してください。';
      }catch(error){status.textContent=SaveArchive.message(error);}
      finally{if(currentPage()){setBusy(false);if(status.textContent)status.scrollIntoView({block:'nearest'});}}
    };
    let previous=null,oldBtn=null;
    try{if(vault.book.original)previous=localStorage.getItem('seimyaku2.beforeSkills.v1');}catch{}
    if(previous){
      oldBtn=textNode('button','移行前の本編記録を書き出す（.sav）','jr-row-button');
      oldBtn.type='button';oldBtn.onclick=()=>protectedDownload(oldBtn,()=>({
        kind:'legacy',text:previous,origin:{id:'beforeSkills'}
      }),'Seimyaku2_Save_before_R4.sav');box.append(oldBtn);
    }
    const label=textNode('div','ファイルから取り込む','transfer-heading');
    function picker(id,accept,title){
      const field=document.createElement('input');
      field.type='file';field.id=id;field.accept=accept;field.hidden=field.disabled=true;
      const button=textNode('button',title,'jr-row-button');
      button.type='button';button.disabled=button.hidden=true;
      button.onclick=()=>{if(!field.disabled && !busy)field.click();};
      return [field,button];
    }
    const [input,choose]=picker('importSaveFile','.sav,application/octet-stream','保護セーブを開く（.sav）');
    const [legacyInput,legacyButton]=picker('importLegacyFile','.json,application/json','旧版から引き継ぐ（JSON）');
    legacyButton.id='chooseLegacy';choose.id='chooseArchive';
    const legacyNotice=textNode('p','','transfer-hint');
    legacyNotice.id='legacyNotice';legacyNotice.hidden=true;legacyNotice.setAttribute('role','status');
    legacyButton.setAttribute('aria-describedby','legacyNotice');
    legacyButton.onclick=()=>{
      setBusy(busy);
      if(!legacyInput.disabled)legacyInput.click();
    };
    box.append(label,choose,input,legacyButton,legacyInput,legacyNotice);
    if(fromTitle){
      const refresh=textNode('button','保存領域を開き直す','jr-row-button');
      refresh.id='refreshDisk';refresh.hidden=!readOnly && !saveBlocked;refresh.type='button';refresh.onclick=()=>{if(screen==='startScreen'&&!saveAction)location.reload();};box.append(refresh);
    }
    input.onchange=()=>receive(input,false);
    legacyInput.onchange=()=>receive(legacyInput,true);
    async function receive(source,legacyFile){
      const file=source.files?.[0];source.value='';
      if(!file || !displayed || !currentPage() || busy)return;
      if(legacyFile && CampaignVault.jsonReason(displayed.pair.jsonClosed)){setBusy(false);return;}
      if(source.disabled)return;
      status.textContent='';status.classList.remove('audit-error');setBusy(true);
      try {
        if(legacyFile){
          let latest;
          try{latest=await vault.current();}catch{throw Error(readFailure);}
          if(!currentPage())return;
          if(latest.jsonClosed || !samePair(latest,displayed.pair)){
            present(inspectPair(latest),true);
            return;
          }
          if(CampaignVault.jsonReason(false))return;
        }
        let packet;
        try{packet=legacyFile?await SaveArchive.legacy(file):await SaveArchive.open(file,currentPage);}
        catch(error){throw Error(SaveArchive.message(error));}
        if(!packet || !currentPage() || (legacyFile && CampaignVault.jsonReason(false)))return;
        // Retain the input only during a plain JSON preview. Compare against
        // the validated object returned by the existing migration pipeline.
        const originals=legacyFile?new WeakMap():null;
        const uploaded=SaveTransfer.parse(packet.text,value=>{
          const normalized=validateCampaign(JSON.stringify(value),reason=>{
            throw Error(reason+' 元のファイルと端末の記録はそのままです。');
          });
          if(originals && normalized)originals.set(normalized,value.story);
          return normalized;
        });
        if(!box.isConnected || !modal.open)return;
        if(!uploaded.campaign && !uploaded.manualCampaign)throw Error('このJSONには本編セーブが含まれていません。');
        const historyAction=SaveHistory.plan(packet);
        const lines=[],concerns=[],reports=[];
        const backTransfer=()=>openSaveTransfer();
        if(legacyFile){
          historyAction.checks={};
          lines.push(textNode('p','編集の有無は確認できません。ご自身の控えだけを選んでください。旧JSONは1回限りです。移行後は .sav とコードを保管してください。','sav-caution'));
          lines.push(fileReference(uploaded,displayed,historyAction));
          lines.push(textNode('p','所持金・仲間数の変化　端末 → ファイル','import-guide'));
        }
        if(!legacyFile && !CampaignVault.jsonReason(displayed.pair.jsonClosed))
          lines.push(textNode('p','この .sav を取り込むと、このブラウザでの旧JSONの受付は終了します。保護セーブは引き続き使えます。','sav-caution'));
        if(packet.kind==='recovery')lines.push(textNode('p','復元候補から書き出した記録です。取り込み先はオートセーブです。','kbd-note'));
        if(packet.kind==='legacy')lines.push(textNode('p','移行前の旧記録です。元の内容を確認してください。','kbd-note'));
        if(packet.notice)lines.push(textNode('p',packet.notice,'kbd-note'));
        for(const [id,key,label] of transferSlots){
          if(!uploaded[key])continue;
          const data=id==='manual'?uploaded[key].data:uploaded[key];
          const clock=uploaded.times?.[key]||{};
          const issues=SaveTransfer.review(data);
          if(legacyFile){
            const check=LegacyAudit.inspect(data,originals.get(data),clock,issues,deviceCampaign(displayed,id,key));
            reports.push({label,check});
            if(check.audit)historyAction.checks[id]=check.audit;
          }else if(issues.length)concerns.push(label+'：'+issues.join('、'));
          lines.push(importCard(id,key,label,data,clock,displayed,historyAction));
        }
        // Only plain JSON has this extra check. Never offer a partial import.
        const conflict=legacyFile && LegacyAudit.conflictingBalances(uploaded);
        if(conflict || reports.some(r=>r.check.result==='block')){
          // A pair can be inconsistent even when each slot passes in isolation.
          // In that case keep specific findings but omit misleading green cards.
          const details=reports.filter(r=>!conflict || r.check.result!=='clear')
            .map(r=>auditReport(r.label,r.check));
          if(conflict)details.unshift(balanceReport(conflict));
          sheet('blockLegacy','旧JSONを取り込めません','SAVE',[
            textNode('p','旧JSONの検査で取り込みを中止しました。どの枠も変更していません。'),
            ...details,
            textNode('p','元のファイルを保管し、別の控えか端末の復元候補を確認してください。','kbd-note')
          ],[backButton(backTransfer)],backTransfer);
          el('journalBack').focus({preventScroll:true});
          return;
        }
        if(uploaded.campaign && !uploaded.manualCampaign)lines.push(textNode('p','手動セーブは変更しません。','kbd-note'));
        if(uploaded.manualCampaign && !uploaded.campaign)lines.push(textNode('p','オートセーブは変更しません。','kbd-note'));
        if(uploaded.trial || uploaded.manualTrial)lines.push(textNode('p','探索試作の記録は本編に取り込みません。','kbd-note'));
        const expired=()=>{
          if(!legacyFile || !CampaignVault.jsonReason(false))return false;
          sheet('blockLegacy','旧JSONの受付は終了しました','SAVE',[
            textNode('p',CampaignVault.jsonExpired+'どの枠も変更していません。'),
            textNode('p',jsonAfter,'kbd-note')
          ],[backButton(backTransfer)],backTransfer);
          el('journalBack').focus({preventScroll:true});
          return true;
        };
        if(expired())return;
        let committing=false;
        const apply=async()=>{
          if(committing || saveAction || !modal.open || !['confirmImport','replaceBook'].includes(modal.dataset.panel) || expired())return;
          committing=true;
          try {
            if(!samePair(displayed.pair,{head,manual:protectedManual}))throw Error(CampaignVault.stale);
            const applied=await applyReplacement({historyAction,raw:uploaded.campaign?JSON.stringify(uploaded.campaign):null,
              manualSlot:uploaded.manualCampaign?JSON.stringify(uploaded.manualCampaign):null,...(uploaded.times?.campaign??{playMs:0,legacyTime:true}),manualTime:uploaded.times?.manualCampaign??{playMs:0,legacyTime:true}});
            if(!applied)throw Error(CampaignVault.storageError);
            titleJsonUsed=true;
            let remembered=true;
            if(packet.afterCommit){
              saveAction=true;modal.inert=true;
              try{remembered=(await packet.afterCommit())==='saved';}
              catch{remembered=false;}
              finally{packet.afterCommit=null;saveAction=false;modal.inert=false;}
            }
            game.setPaused(true);resetInputs();sceneToken++;cinematic=false;
            if(frame!=null){cancelAnimationFrame(frame);frame=null;}
            story=null;MonsterArt.use(null);mine=null;battle=null;setScreen('startScreen');
            if(remembered)closeThen(()=>{el('resume').focus();});
            else sheet('codeNotStored','冒険を取り込みました','SAVE',[
              textNode('p','引き継ぎコードは記憶できませんでした。元のファイルを開くときに必要なので、控えを大切に保管してください。')
            ],[{label:'タイトルへ',primary:true}]);
          } catch(error){
            const problem=textNode('p',saveMessage(error),'save-feedback');
            sheet('importError','取り込めませんでした','SAVE',[problem],[backButton(backTransfer)],backTransfer);
          }
        };
        const confirm=()=>sheet('confirmImport',legacyFile?'旧JSONを引き継ぐ？':'この記録を取り込む？','SAVE',[textNode('p',file.name,'import-name'),...lines,
          textNode('p',labelOf(vault.book)+(vault.book.uid?' の表示した記録を上書きします。':' に取り込みます。'),'kbd-note')],[
          {id:'acceptImport',label:'取り込む',primary:true,stay:true,run:()=>{
            if(!vault.book.uid)return apply();
            sheet('replaceBook','上書きの最終確認','SAVE',[
              textNode('p',labelOf(vault.book),'import-name'),
              textNode('p',[uploaded.campaign?'オート':'',uploaded.manualCampaign?'手動':''].filter(Boolean).join('・')+'セーブを置き換えます。')
            ],[{id:'stopImport',label:'キャンセル',stay:true,run:backTransfer},{id:'overwriteBook',label:'上書きする',stay:true,run:apply}],backTransfer);
            el('stopImport').focus();
          }},
          {id:'cancelImport',label:'戻る',stay:true,run:backTransfer}],backTransfer);
        const show=()=>{if(expired())return;confirm();el('cancelImport').focus({preventScroll:true});};
        if(reports.some(r=>r.check.result==='review')){
          sheet('reviewLegacy','旧JSONの確認が必要です','SAVE',[
            textNode('p','旧版との違いも考えられます。まだ端末の記録は変更していません。'),
            ...reports.map(r=>auditReport(r.label,r.check)),
            textNode('p','取り込むと確認項目が履歴に残ります。心当たりがなければ戻ってください。','kbd-note')
          ],[backButton(backTransfer),{id:'reviewNext',label:'確認して進む',stay:true,run:show}],backTransfer);
          el('journalBack').focus({preventScroll:true});
        }else if(!concerns.length)show();
        else{
          sheet('reviewImport','記録の確認が必要です','SAVE',[
            textNode('p','旧版との違いを含め、次の項目を確認できませんでした。まだ端末の記録は変更していません。'),
            ...concerns.map(msg=>textNode('p',msg,'save-feedback')),
            textNode('p','元のファイルを残し、現在の冒険も書き出しておいてください。心当たりがなければ戻ってください。','kbd-note')
          ],[backButton(backTransfer),{id:'reviewNext',label:'内容を確認して進む',stay:true,run:show}],backTransfer);
          el('journalBack').focus({preventScroll:true});
        }
      } catch(error){
        if(!currentPage())return;
        if(legacyFile)status.classList.add('audit-error');
        status.textContent=error instanceof SyntaxError?'星脈Ⅱのセーブファイルを選んでください。':error.message;
        status.scrollIntoView({block:'nearest'});
      }finally{if(currentPage())setBusy(false);}
    }
    sheet('transfer','セーブデータの引き継ぎ','SAVE',[box],[backButton(back)],back);
    if(!fromTitle)await protectAdventure();
    try{
      if(!vault)throw Error(readFailure);
      const view=inspectPair(await vault.current());
      if(currentPage())present(view);
    }catch{
      if(currentPage()){note.classList.add('caution');note.textContent=readFailure;}
    }
  }

  function starterGuide(fromMenu=false) {
    if(saveAction||stopped||loading||battle||cinematic)return;
    if(fromMenu?(!isPlaying()||!story||!modal.open||modal.dataset.panel!=='menu'):(screen!=='startScreen'||modal.open))return;
    const scroll=el('dialogBody').scrollTop;
    const state=fromMenu?{
      gender:game.gender,hasPartner:story.flags.audienceComplete,hasTeam:story.party.length>0,
      exploring:inDungeon(),alone:story.party.length===1,reserve:story.roster.length>story.party.length,
      firstBreed:tale.goal(story)?.point==='synthesis',preparingF:story.arenaWins===1,
      firstArena:!story.arenaWins&&story.mineCleared,newcomer:!story.arenaWins
    }:null;
    const back=fromMenu?()=>{
      menu();
      el('dialogBody').scrollTop=scroll;
      el('menuStarterGuide')?.focus({preventScroll:true});
    }:null;
    StarterGuide.open({sheet,state,back});
  }
  el('titleStarterGuide').onclick=()=>starterGuide();
  el('titleRights').onclick=()=>{
    if(screen!=='startScreen'||stopped||loading||saveAction||modal.open)return;
    const content=el('rightsText').content.firstElementChild.cloneNode(true);
    sheet('rights','利用規約・著作権について','TERMS OF USE',[content],[{id:'rightsClose',label:'閉じる'}]);
  };
  modal.addEventListener('keydown',e=>{
    if(modal.dataset.panel!=='rights'||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
    const pane=el('dialogBody'),page=Math.max(40,pane.clientHeight-40);
    const dy={ArrowUp:-48,ArrowDown:48,PageUp:-page,PageDown:page,Home:-pane.scrollHeight,End:pane.scrollHeight}[e.key];
    if(Number.isFinite(dy)){e.preventDefault();pane.scrollBy(0,dy);}
  });


  function help(fromSettings=false){const rows=[['移動','矢印キー・WASD、または画面の十字キー。長押しで連続移動。'],['会話・看板','相手や看板の隣でそちらを向き、中央の操作ボタン、Enter、Space。看板の前では「読む」と表示されます。'],['地図','ミニマップを押して拡大。金のひし形が現在地です。街では地名を押して移動できます。「現在の目的」の下に、次に通る出口が表示されます。'],['記録','位置と会話の進行を自動保存します。同じブラウザで「冒険の書」→「ひらく」を選ぶと再開できます。']];
    const nodes=rows.map(([name,value])=>{const r=document.createElement('div');r.className='help-line';r.append(textNode('b',name),textNode('span',value));return r;});
    const back=fromSettings?settingsPage:null;
    sheet('help','操作方法','FIELD GUIDE',nodes,[diagnosticsButton(),back?backButton(back):{label:'閉じる',primary:true}],back);}
  el('help').onclick=()=>help();el('mapButton').onclick=()=>mapSheet();el('menuButton').onclick=menu;
  el('observationDoorMenu').onclick=()=>openObservationDoors();
  fieldShortcuts[0].onclick=()=>{if(story && !locked())openInventory();};
  fieldShortcuts[1].onclick=()=>{if(story && !locked())skillRoster();};
  modal.addEventListener('keydown',e=>{
    if(saveAction && modal.open){e.preventDefault();e.stopPropagation();return;}
    if(e.key==='Escape' && modal.open && (modalBack || e.repeat)){
      e.preventDefault();e.stopPropagation();
      if(!e.repeat){modalConfirm=null;modalBack();}
      return;
    }
    if(modal.dataset.panel==='libraryShelf' && ['ArrowUp','ArrowDown'].includes(e.key)){
      const items=[...modal.querySelectorAll('.libraryList button')];
      e.preventDefault();items[(items.indexOf(document.activeElement)+(e.key==='ArrowUp'?-1:1)+items.length)%items.length].focus();return;
    }
    MenuCards.navigate(e);
  });
  el('modalX').onclick=()=>{
    if(stopped || saveAction)return;
    modalConfirm=null;
    if(modalBack && (modal.querySelector('#dialogBody > :is(.ep-view,.ep-sheet)') ||
      ['breed-training','nickname'].includes(modal.dataset.panel)||modal.dataset.panel?.startsWith('library')))modalBack();
    else modal.close();
  };
  modal.addEventListener('cancel',e=>{
    if(stopped || saveAction){e.preventDefault();return;}
    modalConfirm=null;if(modalBack && e.cancelable){e.preventDefault();modalBack();}
  });
  modal.addEventListener('close',()=>{
    if(stopped){if(!modal.open)modal.showModal();return;}
    const actAfter=modalConfirm,previous=modal.dataset.panel;if(previous==='sound')SoundSettings.close();modalConfirm=null;modalBack=null;delete modal.dataset.panel;
    if(isPlaying()){syncPause();redraw=true;}
    if(previous==='healUse'||previous==='settings')healToast.hidden=true;
    if(previous==='confirmImport'||previous==='reviewImport'){
      el('modalBtns').replaceChildren();el('dialogBody').replaceChildren();
    }
    if(previous==='mira-offer'&&!actAfter&&story?.mira?.stage==='offer'){
      story.mira.stage='stone';hud();persist();
    }
    if(previous==='shadowPrompt'){
      const decide=actAfter||leaveShadowPrompt;leaveShadowPrompt=null;decide?.();
    }else if(previous==='endgameEnding' || previous==='endgameTransition'){
      const after=campaignPanelClose;
      campaignPanelClose=null;
      after?.();
    }else if(topicReturn&&(previous==='r47Tip'||previous==='starter-guide')){(actAfter||topicReturn)();}
    else if(actAfter)actAfter();
    else if(['dungeonRoutes','observationRoutes','observationDoors'].includes(previous) && isPlaying())
      el('gameCanvas').focus({preventScroll:true});
    else if(previous==='starter' && current()?.choices)all('.starter-choice')[choiceIndex]?.focus({preventScroll:true});
  });
  async function resumeBook(){
    if(!saveReady || saveBlocked || saveAction)return;
    await flushSave();
    if(saveBlocked || saveAction || screen!=='startScreen')return;
    let latest;
    try {latest=await vault.current();}catch{saveWarning(readFailure,true);return;}
    if(screen!=='startScreen'||modal.open||saveAction||saveBlocked)return;
    if(!CampaignVault.samePoint(latest.head,head)||!CampaignVault.samePoint(latest.manual,protectedManual)){
      saveWarning(CampaignVault.stale,true);return;
    }
    if(campaign)return play(campaign);
    if(manualSlot())confirmRecovery(protectedManual,()=>modal.close());
  };
  async function startNewCampaign() {
    if(!vault || saveBlocked || saveAction || readOnly)return;
    let raw;
    loading=true;
    try {
      game.startTown(gender);
      const draft={version:2,world:game.snapshot(),story:{...Story.initialState(difficulty),mira:Mira.fresh(),r47:tale.fresh()},mine:null,battle:null};
      raw=JSON.stringify(draft);
      // Validate the round trip before replace() can move the previous campaign.
      const checked=validateCampaign(raw)?.story;
      if(RecipeDiscovery.saveFormat(draft)!==28 || !checked?.r47 || checked?.mira?.stage!=='intro' ||
         checked.mira.skip!==false || checked.dialogue?.scene!=='opening' || checked.dialogue.page!==0)
        throw Error('incomplete opening');
    } catch(error) {
      diag.fault('opening-check',error,12);
      sheet('new-guide-error','ミラの案内を準備できませんでした','NEW GAME',
        [textNode('p','セーブは変更していません。星脈Ⅱのタブとアプリをすべて閉じてから、もう一度開いてください。')],
        [{label:'閉じる',primary:true}]);
      return;
    } finally {loading=false;}
    try {
      const result=await applyReplacement({raw,playMs:0,historyAction:{kind:'new'}});
      if(result){if(modal.open)closeThen(()=>play(result.data));else play(result.data);}
    } catch(error) {
      sheet('new-save-error','冒険を開始できませんでした','SAVE',[textNode('p',saveMessage(error))],[{label:'閉じる',primary:true}]);
    }
  }
let library,originalLegacy,selected=1,working=false;
  const titleOf=b=>b.title||'冒険の書 '+b.id;
  const labelOf=b=>'第'+b.id+'番　'+titleOf(b);
  const shelfDialog=document.createElement('dialog');
  shelfDialog.id='bookShelf';
  shelfDialog.setAttribute('aria-label','冒険の書');
  document.body.append(shelfDialog);
  shelfDialog.oncancel=e=>{if(working)e.preventDefault();};
  function attach(row){
    vault=library.bind(row.book);
    legacy=row.book.original?originalLegacy:null;
    head=row.head;protectedManual=row.manual;campaign=row.data;
    playMs=head?.playMs??0;playTick=null;legacyTime=head?.legacyTime??false;
    autoTimes.clear();if(head)autoTimes.set('town',head.time);
    saveBlocked=row.error;goodStorage=!row.error;
    el('saveWarning').hidden=!row.error;el('saveWarning').textContent=row.error;
    el('saveStatus').textContent=row.error?'保存停止':'オートセーブ';
  }
  async function guard(run){
    if(working || saveAction)return;
    working=true;shelfDialog.inert=true;
    try{await run();}
    catch(error){
      if(!shelfDialog.open)shelfDialog.showModal();
      page('記録を確認してください',textNode('p',saveMessage(error)),button('閉じる',()=>shelfDialog.close()));
    }finally{shelfDialog.inert=false;working=false;}
  }
  function button(label,run,cls=''){
    const b=textNode('button',label,cls);
    b.type='button';b.onclick=()=>{if(!working)run();};return b;
  }
  function page(title,...nodes){
    shelfDialog.replaceChildren(textNode('h2',title),...nodes);
    shelfDialog.scrollTop=0;
  }
  function confirmBook(title,lines,accept,run,cancel){
    const back=button('キャンセル',cancel);
    page(title,...lines.map(s=>textNode('p',s)),back,button(accept,run,'bookDanger'));
    back.focus();
  }
  function summaryOf(row){
    const data=row.data||row.checkpoint;
    if(!data)return row.book.uid?'記録の確認が必要です':'空き';
    const hero=data.story.heroName||data.world.player?.name;
    return [hero,describeSave(data).place||'灯台街ルノ',data.battle?'戦闘中':'',!row.data?'手動':'',
      elapsedLabel(row.data?row.head:row.manual)].filter(Boolean).join(' · ');
  }
  function openBooks(mode='all'){
    if(!library || !saveReady || screen!=='startScreen'||saveAction||working)return;
    if(!shelfDialog.open)shelfDialog.showModal();
    page('冒険の書',textNode('p','記録を確認中…'));
    guard(async()=>{
      if(saveTask||pendingSave){
        await flushSave();
        if(pendingSave||saveBlocked||!goodStorage)throw Error(saveBlocked||CampaignVault.storageError);
      }
      const list=await library.shelf();
      if(mode==='new'||mode==='transfer')selected=list.find(r=>!r.book.uid)?.book.id??selected;
      if(mode==='recovery'||mode==='resume')selected=(list[selected-1].book.uid?selected:list.find(r=>r.book.uid)?.book.id)??selected;
      render(list,mode);
    });
  }
  function render(list,mode='all',message=''){
    const row=list[selected-1],b=row.book;
    const cards=textNode('div','','bookCards'),actions=textNode('div','','bookActions');
    const cancel=()=>render(list,mode);
    const edit=(op,value)=>guard(async()=>{
      await library.edit(b,op,value);
      render(await library.shelf(),'all',op==='copy'?value.id+'番に写しました。':op==='delete'?'消しました。':'');
    });
    const use=run=>guard(async()=>{
      const target=library.bind(b);
      await target.current();
      attach(row);
      if(run===resumeBook && campaign)await vault.startup();
      shelfDialog.close();
      setScreen('startScreen');
      await run();
    });
    for(const r of list){
      const book=r.book;
      const card=button('',()=>{selected=book.id;render(list,mode);shelfDialog.querySelector('[aria-pressed=true]').focus({preventScroll:true});});
      card.setAttribute('aria-pressed',book.id===selected);
      const info=textNode('span',''),faces=textNode('span','','bookFaces');
      info.append(textNode('strong',titleOf(book)),textNode('small',summaryOf(r)));
      const data=r.data||r.checkpoint;
      if(data)for(const mon of Companions.activeParty(data.story)){
        const img=MonsterArt.image(mon.species,mon.uid,data.story);
        if(!img)continue;
        img.alt=mon.nickname||BattleData.SPECIES[mon.species].name;faces.append(img);
      }
      card.append(textNode('b',String(book.id)),info,faces,textNode('span',book.locked?'🔒':''));
      cards.append(card);
    }
    const add=(label,fn,cls)=>actions.append(button(label,fn,cls));
    if(!b.uid)add('つくる',()=>use(chooseMode),'bookMain');
    else{
      if(!row.error)add('ひらく',()=>use(resumeBook),'bookMain');
      add('名前を変える',()=>{
        const input=document.createElement('input');input.value=b.title;input.placeholder='冒険の書 '+b.id;
        input.maxLength=Math.max(32,b.title.length);input.setAttribute('aria-label','書名');
        let composing=false;
        input.oncompositionstart=()=>composing=true;input.oncompositionend=()=>composing=false;
        input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)e.preventDefault();};
        page('第'+b.id+'番の書名',input,button('キャンセル',cancel),button('決定',()=>{if(!composing)edit('rename',input.value);},'bookMain'));
        input.focus();
      });
      if(!row.error)add('写す',()=>{
        const free=list.filter(x=>!x.book.uid);
        if(!free.length){render(list,mode,'空いている冒険の書がありません');return;}
        page('写し先を選ぶ',textNode('p',labelOf(b)),...free.map(({book:d})=>button(labelOf(d)+'（空き）',()=>{
          confirmBook('この書を写す？',['元　'+labelOf(b),'先　第'+d.id+'番　'+titleOf(b)+'の写し'],'写す',()=>edit('copy',d),cancel);
        })),button('キャンセル',cancel));
      });
      add(b.locked?'保護を解除する':'保護する',()=>b.locked?
        confirmBook('保護を解除する？',[labelOf(b),'削除とファイルからの上書きが可能になります。'],'解除する',()=>edit('lock'),cancel):edit('lock'));
      if(!b.locked)add('消す',()=>{
        const detail=[labelOf(b),summaryOf(row),row.data?describeSave(row.data).progress:'', '手動記録と復旧点も消えます。'].filter(Boolean);
        confirmBook('この書を消す？',detail,'確認へ',()=>confirmBook('本当に消す？',detail,'完全に消す',()=>edit('delete'),cancel),cancel);
      },'bookDanger');
      add('セーブ復元',()=>use(()=>recoveryPage()));
    }
    add(b.locked?'書き出す':'引き継ぎ',()=>use(openSaveTransfer));
    const header=textNode('div','','bookHeading');
    header.append(textNode('span','全五冊'),button('閉じる',()=>shelfDialog.close()));
    const note=message||row.error||(b.locked?'保護中もオート・手動セーブは更新されます。':mode==='transfer'?'取り込む書、または書き出す書を選んでください。':'第'+selected+'番を選択中');
    page('冒険の書',header,cards,textNode('small',note,'bookNote'),actions);
  }
  el('begin').onclick=()=>{if(difficulty&&saveReady&&!saveBlocked&&!saveAction&&!vault.book.uid)startNewCampaign();};
  el('resume').onclick=()=>openBooks('resume');
  el('newGame').onclick=()=>openBooks('new');
  el('titleSaveRecovery').onclick=()=>openBooks('recovery');
  el('titleSaveTransfer').onclick=()=>openBooks('transfer');
  async function loadProtectedCampaign(){
    try{
      originalLegacy=CampaignVault.fromLegacy(localStorage);
    }catch{
      originalLegacy={campaign:null,manualCampaign:null,migrated:true,error:'旧版の保存領域を確認できません。'};
      try{originalLegacy.campaign=localStorage.getItem(SaveTransfer.keys.campaign);originalLegacy.manualCampaign=localStorage.getItem(SaveTransfer.keys.manualCampaign);}catch{}
    }
    try{
      library=await CampaignVault.open(validateCampaign,describeSave);
      await library.initialize(originalLegacy);
      const list=await library.shelf();
      const row=list.find(r=>r.book.uid)||list[0];selected=row.book.id;attach(row);
      if(typeof BroadcastChannel==='function')try{
        saveChannel=new BroadcastChannel(campaignKey);
        saveChannel.onmessage=({data})=>{if(story && data.uid===vault.book.uid && data.gen>vault.book.gen)saveWarning(CampaignVault.stale,true);};
      }catch{}
    }catch(error){
      readOnly=true;library=vault=null;saveWarning(error.name==='VersionError'?CampaignVault.incompatible:saveMessage(error),true);
    }finally{saveReady=true;setScreen('startScreen');}
  }
  setScreen('startScreen');
  loadProtectedCampaign();
})();
