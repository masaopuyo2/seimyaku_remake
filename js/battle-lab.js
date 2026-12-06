// Combat presentation preferences are independent of a particular adventure.
(() => {
  'use strict';
  const key='seimyaku2.battle-effects.v1';
  const modes={all:'通常演出',boss:'ボス戦のみ',off:'演出OFF'};
  let mode='all';
  try{const saved=localStorage.getItem(key);if(Object.hasOwn(modes,saved))mode=saved;}catch{}
  function selector(){
    const field=document.createElement('fieldset');field.className='jr-fx-options';field.id='battleFxMode';
    const legend=document.createElement('legend');legend.textContent='戦闘演出';field.append(legend);
    const buttons=Object.entries(modes).map(([id,name])=>{
      const button=document.createElement('button');button.type='button';button.className='jr-fx-option';
      button.textContent=name;button.setAttribute('aria-pressed',String(id===mode));
      button.onclick=()=>{
        mode=id;try{localStorage.setItem(key,mode);}catch{}
        for(const choice of buttons)choice.setAttribute('aria-pressed',String(choice===button));
      };
      field.append(button);
      return button;
    });
    return field;
  }
  window.BattleSettings=Object.freeze({get mode(){return mode;},selector});
})();

// The theatre never receives a campaign, a save writer or a live battle.
(() => {
  'use strict';
  const dialog=document.getElementById('battleLab'), opener=document.getElementById('battleLabOpen');
  if(!dialog || !opener)return;
  const by=id=>dialog.querySelector('#'+id);
  const actions=BattleData.ACTIONS;
  const legendMoves=['signature826','signature834','signature851','eclipse','magma','monsoon','nova','renewal'];
  const showcase=['fin_signature823','nx_ice_seam','nx_fault_line','signature666','heir284','fin_signature839','fin_signature824','nx_twin_fang','signature820','fin_signature855'];
  const categories={showcase:'今回の演出見本',legend:'必殺・最上位技',expanded:'スキル拡張・新技',normal:'通常攻撃',skills:'特技・属性技',status:'状態異常・補助',triple:'AI3回行動'};
  const normalsFor={claw:1,bite:5,blunt:8,slash:826,thrust:6,tackle:2,arcane:15,special:12,wing:3};
  const castFor={signature826:826,signature834:834,signature851:851,renewal:2,monsoon:3,nova:851,eclipse:834,magma:826,heir42:42};
  let epoch=0,started=false,skipRemaining=false;
  function choices(select,options) {
    select.replaceChildren(...options.map(([id,label])=>new Option(label,id)));
  }
  function normalLabel(value){return typeof value==='string'?value:value.label||value.name;}
  function listTechniques(){
    const type=by('labCategory').value, box=by('labMove');
    if(type==='normal')choices(box,Object.entries(BattleFX.normals).map(([k,v])=>[k,normalLabel(v)]));
    else if(type==='triple')choices(box,[['ai3','星鋏帝カチヴァル']]);
    else {
      let ids=legendMoves;
      if(type==='showcase')ids=showcase;
      if(type==='expanded')ids=Object.keys(actions).filter(id=>actions[id].expanded);
      if(type==='skills')ids=Object.keys(actions).filter(id=>!actions[id].expanded && !legendMoves.includes(id) && !['guard','hit'].includes(id) && !['status','might','shield'].includes(actions[id].kind));
      if(type==='status')ids=Object.keys(actions).filter(id=>!actions[id].expanded&&(['status','guard','might','shield'].includes(actions[id].kind)||id==='heir42'));
      choices(box,ids.map(id=>[id,actions[id].name]));
    }
  }
  function selection() {
    const type=by('labCategory').value, selected=by('labMove').value;
    const id=type==='normal'?'hit':selected, action=actions[id]||actions.hit;
    const finisher=id.match(/^(?:fin_signature|signature|heir)(\d+)$/);
    const actor=type==='normal'?(Number(by('labWeight').value)||normalsFor[selected]||1):type==='triple'?826:(Number(finisher?.[1])||castFor[id]||1);
    const range=by('labRange').value;
    const count=type==='triple'?1:range==='all'||(range==='original' && action.all)?3:1;
    return {type,id,action,actor,selected,count};
  }
  function unit(species,key){
    const def=BattleData.SPECIES[species];
    return {key,species,name:def.name,size:def.size,form:def.form};
  }
  function figure(u){
    const slot=document.createElement('div');slot.className='lab-unit';slot.dataset.battleUnit=u.key;
    const frame=document.createElement('span');frame.className='bf-figure';
    const img=new Image();img.alt=u.name;img.src=BattleData.sprite(u.species);frame.append(img);
    const label=document.createElement('small');label.textContent=u.name;
    slot.append(frame,label);return slot;
  }
  function showFigures(actor,targets){
    by('labCaster').replaceChildren(figure(actor));
    by('labTargets').replaceChildren(...targets.map(figure));
    by('labTargets').classList.toggle('solo',targets.length===1);
  }
  function fixtures(s){
    const actor=unit(s.actor,'actor');
    const pool=['heal','revive','might','shield'].includes(s.action.kind)?[2,3,1]:[42,4,9];
    return {actor,targets:pool.slice(0,s.count).map((id,i)=>unit(id,'t'+i))};
  }
  function resetStage(){
    const s=selection();epoch++;
    if(started)BattleFX.skip(by('labField'));started=false;
    by('labField').querySelectorAll('.lab-hit').forEach(el=>el.remove());
    const model=fixtures(s);showFigures(model.actor,model.targets);
    by('labPlay').disabled=false;by('labSkip').hidden=true;
    by('labName').textContent=s.type==='triple'?'AI3回行動':s.type==='normal'?normalLabel(BattleFX.normals[s.selected]):s.action.name;
    by('labNote').textContent=s.type==='triple'?'固定シードの模擬戦で、実際のAIが選ぶ3手を再生。':s.action.desc;
    by('labWeight').parentElement.hidden=s.type!=='normal';
    by('labSkillTrial').hidden=!s.action.expanded;
    by('labStatus').parentElement.hidden=s.type==='normal';
    by('labRange').disabled=s.type==='triple';
    by('labStatus').disabled=!s.action.effect||s.type==='triple';
    by('labHistory').textContent='';
    for(const button of dialog.querySelectorAll('[data-quick]'))button.setAttribute('aria-pressed',String(button.dataset.quick===s.id));
  }
  function showHit(field,targets,event,token,index=1){
    if(token!==epoch || skipRemaining || !dialog.open)return;
    const bounds=field.getBoundingClientRect();
    for(const target of targets){
      const figure=field.querySelector('[data-battle-unit="'+target.key+'"] .bf-figure img');
      const result=event.outcomes.find(o=>o.target===target.key&&(o.hitIndex||1)===index&&['damage','miss','heal'].includes(o.type));
      if(!figure||!result)continue;
      const rect=figure.getBoundingClientRect(),hit=document.createElement('span');
      hit.className='lab-hit';
      hit.textContent=result.type==='miss'?'回避':(result.revived?'復活 ＋':result.type==='heal'?'＋':'')+result.amount;
      hit.style.left=Math.min(bounds.width-24,Math.max(24,rect.left+rect.width*.5-bounds.left+(index===2?12:0)))+'px';
      hit.style.top=Math.max(8,rect.top-bounds.top-5)+'px';field.append(hit);
      setTimeout(()=>hit.remove(),630);
    }
  }
  function sample(s) {
    const {actor,targets}=fixtures(s),effect=s.action.effect;
    const outcomes=[];
    for(const target of targets){
      const base={actor:actor.key,target:target.key};
      if(s.action.kind==='heal'||s.action.kind==='revive')outcomes.push({...base,type:'heal',revived:s.action.kind==='revive',amount:28});
      else if(['might','shield','guard'].includes(s.action.kind))outcomes.push({...base,type:'buff',status:s.action.kind,success:true});
      else if(s.action.hits===2)for(const hitIndex of [1,2])outcomes.push({...base,type:'damage',hitIndex,hitCount:2,amount:18+hitIndex});
      else outcomes.push({...base,type:'damage',amount:legendMoves.includes(s.id)?116:24});
      if(effect)outcomes.push({...base,type:'state',status:effect,success:by('labStatus').value==='yes'});
    }
    return [{actor,targets,style:s.type==='normal'?s.selected:undefined,event:{type:'action',skill:s.id,actor:actor.key,targets:targets.map(t=>t.key),outcomes}}];
  }
  function threeActions(){
    const story=Story.initialState('normal');Companions.grant(story,2);
    const encounter={kind:'wild',name:'演出テスト',floorNumber:5,enemies:[{species:826,lv:18,scale:1}]};
    const battle=BattleCore.create(story,encounter,31973);
    // Keep the target alive throughout this isolated round. The AI, initiative,
    // number of actions, MP costs and moves all use the ordinary battle engine.
    const actor=battle.enemies[0],target=battle.allies[0];
    target.hp=target.stats.hp=9999;
    const result=BattleCore.step(story,battle,{type:'round'});
    const sequences=[];
    let event=null;
    for(const cue of result.events){
      if(cue.type==='action'){
        event=cue.actor===actor.key?{...cue,outcomes:[]}:null;
        if(event)sequences.push(event);
      }else if(event)event.outcomes.push(cue);
    }
    const all=[...battle.allies,...battle.enemies];
    return sequences.map(event=>({actor,targets:all.filter(u=>event.targets.includes(u.key)),event}));
  }
  // This battle and its roster exist only for this opening of the theatre.
  const formations={
    four:{label:'S × 4',ids:[826,834,2,3]},
    pair:{label:'L × 2',ids:[42,42]},
    mixed:{label:'G ＋ S',ids:[851,826]},
    giant:{label:'X 単独（表示見本）',ids:[851]}
  };
  // Size overrides are confined to the rehearsal. The campaign keeps its species and habitats.
  const meatTargets={
    four:[[1,1],[2,1],[9,1],[16,1]], pair:[[9,2],[16,2]],
    mixed:[[9,3],[2,1]], giant:[[9,4]]
  };
  function openSkillTrial(){
    const chosen=selection(), trial=document.getElementById('formationTrial');
    if(trial.open||!chosen.action.expanded)return;
    resetStage();
    const [id,tree]=Object.entries(BattleData.SKILLS).find(([,tree])=>tree.tiers.some(t=>t.id===chosen.id));
    const owner=Object.values(BattleData.SPECIES).find(species=>species.skills.includes(id));
    const story=Story.initialState('normal'), caster=Companions.newMonster(1,owner?.id||1,75,23);
    let skill=caster.skills.find(s=>s.id===id);
    if(!skill){skill={id,points:0};caster.skills.push(skill);}
    skill.points=tree.tiers.find(t=>t.id===chosen.id).points;
    const ally=Companions.newMonster(2,2,50,23);
    const stats=Companions.statsOf(caster);
    caster.hp=stats.hp;caster.mp=stats.mp;
    ally.hp=chosen.action.kind==='revive'?0:Math.ceil(ally.hp*.45);
    story.roster=[caster,ally];story.nextUid=3;Companions.setParty(story,[1,2]);
    const enemies=[4,9].map(species=>({species,lv:50,statMultipliers:{hp:3}}));
    const battle=BattleCore.create(story,{kind:'wild',enemies},1759);
    trialBattle(story,battle,'新技の練習戦','labSkillTrial');
  }
  function trialBattle(story,battle,label,openerId){
    const trial=document.getElementById('formationTrial'),host=document.getElementById('formationHost');
    trial.showModal();
    const close=()=>trial.close();
    const presentation=BattleUI.mount(host,{story,battle,label,fxMode:by('labFx').value,onFinish:close});
    const exit=document.createElement('button');exit.type='button';exit.id='formationExit';
    exit.className='bf-btn bf-top-btn';exit.textContent='テストに戻る';exit.onclick=close;
    host.querySelector('.bf-head').append(exit);
    trial.addEventListener('close',()=>{presentation.destroy();by(openerId)?.focus({preventScroll:true});},{once:true});
  }
  function openFormation(mode='formation'){
    const practiceItems=mode==='items',practiceMeat=mode==='meat';
    const trial=document.getElementById('formationTrial');
    if(trial.open)return;
    resetStage();
    const allyKey=by('formationAllies').value,enemyKey=by('formationEnemies').value;
    const story=Story.initialState('normal');
    story.roster=formations[allyKey].ids.map((id,index)=>{
      const member=Companions.newMonster(index+1,id,18);
      const special=member.skills.find(skill=>skill.id==='signature'+id);
      if(special)special.points=24;
      const stats=Companions.statsOf(member);member.hp=stats.hp;member.mp=stats.mp;
      return member;
    });
    story.nextUid=story.roster.length+1;
    Companions.setParty(story,story.roster.map(member=>member.uid));
    const enemies=practiceMeat
      ? meatTargets[enemyKey].map(([species])=>({species,lv:18,statMultipliers:{hp:3,atk:.75,wis:.75}}))
      : formations[enemyKey].ids.map(species=>({species,lv:18}));
    const label=practiceMeat?'肉の練習戦':practiceItems?'道具の練習戦':'編成の模擬戦';
    if(practiceMeat){
      story.bag={meat:6,steak:4,prime:3,royalMeat:2,salve:3,tonic:3};
      story.roster[0].hp=Math.max(1,Math.floor(story.roster[0].hp/2));
    }
    if(practiceItems){
      story.bag={salve:3,tonic:3,elixir:2,antidote:2,groupSalve:2,revivalStone:2};
      for(const member of story.roster){
        member.hp=Math.max(1,Math.floor(member.hp/2));
        member.mp=Math.floor(member.mp/3);
      }
      if(story.roster.length>1)story.roster.at(-1).hp=0;
    }
    const battle=BattleCore.create(story,{kind:'wild',name:label,enemies},1759);
    if(practiceItems)battle.allies[0].effects.poison=3;
    for(const [key,team] of [[allyKey,battle.allies],[enemyKey,battle.enemies]]){
      if(key==='giant'){team[0].size=4;team[0].name='X表示見本';}
    }
    if(practiceMeat){
      battle.enemies.forEach((unit,index)=>{
        unit.size=meatTargets[enemyKey][index][1];
        unit.name=BattleData.SPECIES[unit.species].name;
      });
    }
    trialBattle(story,battle,label,practiceMeat?'formationMeatStart':practiceItems?'formationItemStart':'formationStart');
  }
  async function play() {
    if(started)return;
    const s=selection(), token=++epoch, field=by('labField');
    const clips=s.type==='triple'?threeActions():sample(s);
    started=true;skipRemaining=false;by('labPlay').disabled=true;by('labSkip').hidden=false;by('labHistory').textContent='';
    for(const [i,clip] of clips.entries()){
      if(token!==epoch || !dialog.open)return;
      const {actor,targets,event}=clip;
      showFigures(actor,targets);
      const name=actions[event.skill]?.name||'通常攻撃';
      const label=document.createElement('span');label.textContent=(clips.length>1?(i+1)+'手目　':'')+name;
      by('labHistory').append(label);
      if(!skipRemaining && by('labFx').value!=='off'){
        await BattleFX.play(field,event,{actor,targets,normalStyle:clip.style,speed:1,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
          onImpact:()=>showHit(field,targets,event,token),
          onFollowup:()=>{if(s.action.hits===2)showHit(field,targets,event,token,2);}});
      }
      if(token!==epoch)return;
      const values=event.outcomes.filter(o=>['damage','heal','miss'].includes(o.type)).map(o=>
        o.type==='miss'?'回避':(o.type==='heal'?'＋':'−')+o.amount);
      const state=event.outcomes.find(o=>o.type==='state'&&typeof o.success==='boolean');
      if(state)values.push(state.success?'成功':'抵抗');
      if(values.length)label.append('　'+values.join(' / '));
    }
    if(token===epoch){started=false;by('labPlay').disabled=false;by('labSkip').hidden=true;}
  }
  function open(){
    if(dialog.open)return;
    window.GameSound?.channel?.();
    BattleFX.prepare('signature826');BattleFX.prepare('signature834');
    dialog.innerHTML=`<div class="lab-window"><header class="lab-heading"><h2>戦闘演出テスト</h2><button type="button" id="labClose" aria-label="閉じる">×</button></header>
      <div id="labField" class="lab-stage"><strong id="labName"></strong><div id="labCaster"></div><div id="labTargets"></div></div>
      <div class="lab-quick" aria-label="専用演出を再生"><button id="labQuickStar" data-quick="signature826" aria-label="星鉱断ちを再生"><span aria-hidden="true">▶</span> 星鉱断ち</button><button id="labQuickMoon" data-quick="signature834" aria-label="宵月の翳りを再生"><span aria-hidden="true">▶</span> 宵月の翳り</button></div>
      <details class="lab-options"><summary>技・対象・編成の設定</summary><div class="lab-settings"><label>演出の種類<select id="labCategory"></select></label><label>技・攻撃タイプ<select id="labMove"></select></label>
      <label>対象<select id="labRange"><option value="original">原作の範囲</option><option value="single">単体</option><option value="all">全体・3体</option></select></label>
      <label hidden>攻撃側の体格<select id="labWeight"><option value="0">種族の標準</option><option value="42">L・ユラネ</option><option value="851">G・アマテラス</option></select></label>
      <label>状態異常<select id="labStatus"><option value="yes">成功</option><option value="no">失敗</option></select></label>
      <label>戦闘曲で試聴<select id="labMusic"><option value="off">切</option><option value="on">入</option></select></label>
      <label>再生モード<select id="labFx"><option value="all">通常演出</option><option value="off">演出OFF</option></select></label></div>
      <button type="button" id="labSkillTrial" hidden>選んだ新技で練習戦</button>
      <div class="formation-setup"><label>味方の編成<select id="formationAllies"></select></label><label>敵の編成<select id="formationEnemies"></select></label>
      <small id="formationModelNote" hidden>Xは体格の表示見本です。</small>
      <button type="button" id="formationStart">この編成で模擬戦</button>
      <button type="button" id="formationItemStart">道具の練習戦</button>
      <button type="button" id="formationMeatStart">肉の練習戦</button></div></details>
      <div class="lab-readout"><span id="labNote"></span><div id="labHistory" aria-live="polite"></div></div>
      <footer><span>テスト専用・記録対象外</span><button type="button" id="labSkip" hidden>スキップ</button><button class="primary" id="labPlay" type="button">▶　再生</button></footer></div>`;
    choices(by('labCategory'),Object.entries(categories));
    const models=Object.entries(formations).map(([id,spec])=>[id,spec.label]);
    for(const id of ['formationAllies','formationEnemies']){
      choices(by(id),models);
      by(id).onchange=()=>{by('formationModelNote').hidden=[by('formationAllies'),by('formationEnemies')].every(el=>el.value!=='giant');};
    }
    by('formationAllies').value='mixed';
    by('labSkillTrial').onclick=openSkillTrial;
    by('formationStart').onclick=()=>openFormation();
    by('formationItemStart').onclick=()=>openFormation('items');
    by('formationMeatStart').onclick=()=>openFormation('meat');
    for(const b of dialog.querySelectorAll('[data-quick]'))b.onclick=()=>{
      if(by('labCategory').value!=='legend'){by('labCategory').value='legend';listTechniques();}
      by('labMove').value=b.dataset.quick;by('labRange').value='original';by('labFx').value='all';
      resetStage();play();
    };
    by('labCategory').onchange=()=>{listTechniques();resetStage();};
    for(const id of ['labMove','labRange','labWeight','labStatus','labFx'])by(id).onchange=resetStage;
    by('labMusic').onchange=()=>BattleMusic.preview(by('labMusic').value==='on');
    by('labPlay').onclick=play;
    by('labSkip').onclick=()=>{skipRemaining=true;BattleFX.skip(by('labField'));};
    by('labClose').onclick=()=>dialog.close();
    dialog.showModal();listTechniques();resetStage();
  }
  dialog.addEventListener('close',()=>{
    BattleMusic.preview(false);
    epoch++;if(started)BattleFX.skip(by('labField'));started=false;
    opener.focus({preventScroll:true});
  });
  // The theatre displays samples outside the campaign's discovery rules.
  opener.hidden=new URLSearchParams(window.location.search).get('dev')!=='1';
  let taps=0,lastTap=0;
  document.getElementById('devCrest')?.addEventListener('click',()=>{
    const now=performance.now();
    taps=(now-lastTap<=900?taps:0)+1;
    lastTap=now;
    if(taps>=5)opener.hidden=false;
  });
  opener.addEventListener('click',open);
})();
