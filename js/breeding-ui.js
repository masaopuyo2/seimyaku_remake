/* The workshop only previews the two individuals chosen from this save. */
window.BreedingWorkshop = (() => {
  'use strict';
  const {SPECIES, SKILLS, TRAITS, RANKS, SIZES, ELEMENTS, HIDDEN} = window.BattleData;
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }
  const nameOf = mon => mon.nickname || SPECIES[mon.species].name;
  const routeLabels = {orb:"星昇覚醒",rank1:'位階候補①',rank2:'位階候補②',body:'素体候補',special:'特殊配合'};
  const recordedIdentity=(story,mon)=>Observation.hasOwned(story,mon.species) && !BreedingGuide.concealed(story,mon.species);
  const recordedRoute=row=>Object.hasOwn(routeLabels,row?.source)?routeLabels[row.source]:
    row?.special===true?routeLabels.special:'';
  const hasOrdinaryRoute = card => card?.tags.some(tag=>tag==='orb'||tag==='rank1' || tag==='rank2' || tag==='body');
  const rankAndSize = (def,separator) => RANKS[def.rank]+'ランク'+separator+SIZES[def.size]+'サイズ';
  const parentSide = i => i ? '親B' : '親A';

  function routeTags(tags, side) {
    const group = element('span','br-routes');
    for (const tag of tags) {
      const label = tag==='body' && side ? '素体・親'+side : routeLabels[tag];
      if (!label) continue;
      const mark = element('span','br-route',label);
      mark.dataset.breedTag=tag;group.append(mark);
    }
    return group;
  }

  function open(story, {show, image, save, commit, isHere, canCommit, trainParent,notes,initialSpecies=null,initialPair=null,visitRanch,exit}) {
    if (!Breeding.unlocked(story)) return;
    const parents = [0,0];
    const drafts=new Map(),recommendState={};
    let draftKey=null,adjustment='',inspecting=null;
    let statusOf = MonsterStatus.read(story);
    let bodySide = 'A', candidates = null, selected = null;
    let plan = null, chosen = [], from = [null,null], dropped = [], trait = '', slot = 0;
    function visibleTags(card) {
      if(!card?.tags.includes('special'))return card?.tags ?? [];
      const [a,b]=parents.map(uid=>story.roster.find(mon=>mon.uid===uid)?.species);
      return BreedingGuide.knowsSpecial(story,a,b,card.id)?card.tags:card.tags.filter(tag=>tag!=='special');
    }
    function concealed(card) {
      return card && (BreedingGuide.concealed(story,card.id) || !visibleTags(card).length);
    }
    function identityIsPublic(card,status) {
      return hasOrdinaryRoute(card) || (status.registered && !concealed(card));
    }
    function showDetails(card) {
      return card && !concealed(card) && statusOf(card.id).joined;
    }
    function namedSkill(id) {
      return !plan || hasOrdinaryRoute(selected) || showDetails(selected) ||
        plan.unlocked.includes(id) || plan.parents.some(parent=>parent.active.has(id));
    }
    function skillName(id) { return namedSkill(id)?SKILLS[id].name:'誕生後に判明する系統'; }
    function skillPoints(id,points) { return namedSkill(id)?'　'+points+' SP':''; }
    // Drafts live only for this visit. The UID order matters for donor controls.
    function choose(id) {
      const card=candidates?.cards.find(row=>row.id===id) ?? null;
      const body=card?.bodySides?.[0] ?? 'A';
      const proposal=card ? Breeding.preview(story,...parents,{id,body}) : null;
      loadDraft(card,proposal,proposal ? JSON.stringify([...parents,id]) : null);
    }
    function loadDraft(card,proposal,key) {
      if (draftKey && plan) drafts.set(draftKey,{chosen:[...chosen],from:[...from],trait,slot,inspecting});
      selected=card;
      bodySide=card?.body ?? 'A';
      plan=proposal;
      draftKey=key;
      const draft=drafts.get(draftKey);
      inspecting=draft?.inspecting||null;
      chosen=plan ? [...plan.defaults] : [];
      from=[null,null]; dropped=[]; trait=''; slot=0; adjustment='';
      if (!draft || !plan) return;
      chosen=draft.chosen.filter(key=>plan.options.some(row=>row.id===key));
      dropped=draft.chosen.filter(key=>!chosen.includes(key));
      if(!chosen.includes(plan.native))chosen.unshift(plan.native);
      from=draft.from.map((key,i)=>{
        if(!key || plan.parents[i].uniqueIds.includes(key))return key;
        dropped.push(key);return null;
      });
      if(draft.trait && (!(story.bag.mirror>0) || !plan.mirrorTraits.includes(draft.trait))){
        adjustment='鏡の所持数または継承できる特性が変わったため、鏡の選択を解除しました。';
      }else{ trait=draft.trait; slot=draft.slot; }
    }

    function refreshTrainingPreview() {
      if(selected?.orb){
        const updated=Breeding.preview(story,...parents,selected);
        if(updated){
          loadDraft(selected,updated,draftKey);
          if(!Breeding.transfer(plan,chosen,from)?.valid){chosen=[...plan.defaults];from=[null,null]}
          return;
        }
      }
      if(selected)refreshCandidates(selected.id);
    }

    function refreshCandidates(preferred=null) {
      candidates=Breeding.allCandidates(story,...parents);
      const special=candidates?.cards.find(card=>card.id===candidates.special);
      const fallback=special && !concealed(special) && identityIsPublic(special,statusOf(special.id))?special.id:
        candidates?.cards.find(card=>!concealed(card))?.id ?? special?.id;
      choose(candidates?.cards.some(card=>card.id===preferred)?preferred:fallback);
    }

    function reset() {
      for(const key of Object.keys(recommendState))delete recommendState[key];
      comparing=null;accepted=false;priorOrb=null;axis=0;fromMemo=null;
      parents.fill(0);bodySide='A';candidates=null;draftKey=null;drafts.clear();choose(null);
    }

    function projectedSlots() {
      const remaining = Companions.activeParty(story).filter(mon=>!parents.includes(mon.uid));
      const used = remaining.reduce((total,mon)=>total+Companions.speciesSlots(mon.species),0);
      return used+(plan.destination==='パーティー'?Companions.speciesSlots(plan.species):0);
    }

    function orbSizeNote(parent){
      if(Companions.speciesSlots(parent.species)!==4)return '';
      return Companions.xTier(parent.species)===3 ?
        'すでに★と同じXサイズ補正を持つため、覚醒しても補正は重なりません。' :
        '星昇覚醒中は★と同じXサイズ補正を受けます。種族ランクと行動回数は変わりません。';
    }
    function orbSummary(body,output){
      const child=Breeding.buildChild(story.nextUid,plan,output);
      const box=element('section','orb-frame');
      const plus=StarOrb.factor(plan.species)>1;
      const name=element('strong','',nameOf(child)+'　親'+bodySide+'の姿を継ぐ');
      StarOrb.mark(name);
      box.append(name,element('p','', '継承　'+TRAITS[plan.orb.trait].name+'　／　'+SPECIES[plan.orb.donor].name),
        element('small','',Companions.traitText(plan.species,plan.orb.trait,plan.orb)),
        element('p','', '星昇の宝珠　'+plan.stock+' → '+(plan.stock-StarOrb.settings.cost)+' 個　／　Lv.1から育て直し'));
      const note=orbSizeNote(child);
      if(note)box.append(element('p','',note));
      const table=element('table','orb-table');
      for(const lv of [0,1,50,99]){
        const row=table.insertRow();
        const at=awakened=>Object.values(Companions.battleStats({...child,lv,awakened,...(lv>1&&child.plus?{plusGrowthFrom:1}:{})}));
        const a=lv&&at(null),b=lv&&at(child.awakened);
        for(const label of lv?[lv,...a.map((v,i)=>v===b[i]?v:v+'→'+b[i])]:['Lv','HP','MP','攻','守','速','賢']){
          const cell=row.insertCell();const [a,b]=String(label).split('→');cell.textContent=a;
          if(b)cell.append(element('span','',b));
        }
      }
      box.append(element('small','',plus?'同じ子の能力見込み　上段が通常、下段が覚醒':'同じ子の能力見込み　成長補正なし'),table,
        element('small','','＋値・スキルは同条件。現在の上限はLv.'+Companions.levelCap(child)+'。上限を超える値は参考。'));
      body.append(box);
    }
    const desk={};
    let comparing=null,accepted=false,fromMemo=null,axis=0,priorOrb=null;
    const member=uid=>story.roster.find(m=>m.uid===uid);
    const cardName=c=>identityIsPublic(c,statusOf(c.id))?SPECIES[c.id].name:'？？？？';
    const fullCard=c=>hasOrdinaryRoute(c)||showDetails(c);
    const route=(c,born=false)=>(born?c.tags:visibleTags(c)).map(t=>
      t==='body'?'素体・親'+c.bodySides.join('／親'):routeLabels[t]).join('・')||'特殊成立';
    const btn=(label,fn,cls='',id='')=>{
      const b=element('button',cls,label);
      b.type='button';if(id)b.id=id;
      b.onclick=()=>{if(b.isConnected && !b.disabled && isHere())fn()};
      return b;
    };
    const step=(label,run,id,primary=false)=>({label,run,id,primary,stay:true});
    const view=cls=>element('div','ep-view wk '+(cls||''));
    const box=(cls='',text)=>element('div','ep-plate wk-box '+cls,text);
    const line=(text,cls='')=>element('p','wk-line '+cls,text);
    const focus=selector=>document.querySelector(selector)?.focus({preventScroll:true});
    const memberSelector=uid=>'.ep-card[data-member="'+uid+'"]';
    const selectedSelector=()=> '[data-breed-candidate="choice-'+candidates.cards.indexOf(selected)+'"]';
    const errorOf=m=>m?.breedProtected?'配合保護中です。預かり所で保護を解除できます。':
      !m||m.lv<10?'Lv.10から親にできます。':'';
    const ready=()=>story.roster.filter(m=>!errorOf(m)).length;
    const identity=m=>nameOf(m)+' #'+m.uid;
    const art=(species,uid)=>{
      const img=image(species,uid);
      if(!img)return element('span','wk-question','？');
      img.alt='';img.draggable=false;return img;
    };
    function tabs(labels,index,change){
      const bar=element('div','ep-tabs wk-tabs');
      labels.forEach((label,i)=>{
        const b=btn(label,()=>change(i));
        b.setAttribute('aria-pressed',String(index===i));
        bar.append(b);
      });
      return bar;
    }
    function paginate(node,rows,size,index,change){
      const pages=Math.ceil(rows.length/size);
      index=Math.max(0,Math.min(index,pages-1));
      const data=element('div','wk-list');
      data.append(...rows.slice(size*index,size*(index+1)));
      node.append(data);
      if(pages<2)return;
      const nav=element('div','ep-tabs wk-pages');
      const prev=btn('‹ 前',()=>change(index-1)),next=btn('次 ›',()=>change(index+1));
      prev.disabled=index===0;next.disabled=index+1===pages;
      nav.append(prev,element('span','', (index+1)+' / '+pages),next);
      node.append(nav);
    }
    function showMember(mon,back){
      if(member(mon.uid))WhistleRoster.details(story,member(mon.uid),back,show,desk);
    }
    function portrait(m,label,fn){
      const def=SPECIES[m.species],block=fn?btn('',fn,'wk-face'):element('div','wk-face');
      const text=element('div','wk-copy');
      const title=element('strong','',nameOf(m));
      if(m.awakened)StarOrb.mark(title);
      text.append(title,element('span','',label+' #'+m.uid),
        element('span','','Lv.'+m.lv+' ＋'+m.plus+'　'+RANKS[def.rank]+'・'+SIZES[def.size]));
      block.title=identity(m);
      block.append(art(m.species,m.uid),text);
      return block;
    }
    function setParent(i,uid){
      if(!isHere()||uid&&(errorOf(member(uid))||parents[1-i]===uid))return;
      parents[i]=uid;
      accepted=false;comparing=null;priorOrb=null;axis=0;
      if(uid&&fromMemo){
        for(const key of Object.keys(desk))delete desk[key];
        Object.assign(desk,fromMemo.before);
        fromMemo=null;
      }
      refreshCandidates();
      home('',uid?memberSelector(uid):'#breed-parent-'+(i?'b':'a'));
    }
    function pick(m){
      if(!isHere()||!member(m.uid))return;
      const back=()=>home('',memberSelector(m.uid));
      if(parents.includes(m.uid))return showMember(m,back);
      if(!errorOf(m)&&parents.includes(0))return setParent(parents.indexOf(0),m.uid);
      const panel=view('wk-center ep-compact');
      panel.append(portrait(m,story.party.includes(m.uid)?'出撃':'控え',()=>showMember(m,()=>pick(m))));
      if(errorOf(m))panel.append(box('wk-warn',errorOf(m)));
      else{
        panel.append(line('どちらの親と入れ替えますか？'));
        parents.forEach((id,i)=>{
          const b=portrait(member(id),parentSide(i),()=>setParent(i,m.uid));
          b.dataset.replaceParent=i?'B':'A';panel.append(b);
        });
      }
      show('breed-replace','親を選ぶ',panel,[step('戻る',back),step('詳細',()=>showMember(m,()=>pick(m)))],back);
    }
    function train(i,back){
      const uid=parents[i];
      if(!trainParent||!uid||!isHere())return;
      trainParent(uid,()=>{
        if(!isHere())return;
        const orb=selected?.orb;
        refreshTrainingPreview();
        if(parents.every(Boolean)&&(!plan || orb&&!plan.orb)){
          accepted=false;
          return home('親や継承の条件が変わりました。候補を選び直してください。');
        }
        back();
      });
    }
    function parentStrip(){
      const row=element('div','wk-pair');
      parents.forEach((uid,i)=>{
        const m=member(uid),side=parentSide(i),id='breed-parent-'+(i?'b':'a');
        const tile=element('div','ep-plate wk-parent');
        if(!m){
          const empty=btn('',()=>focus('.ep-card:not(.ep-unfit)') ,'wk-empty',id);
          empty.append(element('strong','',side),element('span','','＋ 顔を選ぶ'));tile.append(empty);
        }else{
          const head=element('div','wk-head');
          const remove=btn('外す',()=>setParent(i,0),'wk-clear');
          remove.setAttribute('aria-label',side+'を外す');
          head.append(element('b','',side+'　'+(story.party.includes(uid)?'出撃':'控え')),remove);
          const card=portrait(m,'詳細',()=>showMember(m,()=>home('','#'+id)));
          card.id=id;card.dataset.memberUid=uid;
          card.setAttribute('aria-label',side+' '+identity(m)+'の詳細');
          tile.append(head,card);
          if(trainParent){
            const key=i?'B':'A';
            const b=btn('スキル振り分け',()=>train(i,()=>home('','[data-breed-train="'+key+'"]')),'wk-train');
            b.dataset.breedTrain=key;b.setAttribute('aria-label',side+' スキル振り分け　未使用 '+m.sp+' SP');
            tile.append(b);
          }
        }
        row.append(tile);
      });
      return row;
    }
    function childStrip(message){
      const panel=element('div','ep-plate wk-kids');
      if(!plan){
        panel.classList.add('wk-waiting');
        const n=ready();
        panel.append(element('strong','',message||'親を二匹選んでください'),
          line(n<2?'保護していないLv.10以上の仲間が二匹必要です。現在 '+n+' 匹です。':
            'Lv.10以上の仲間が親になれます。顔を長押しすると詳細が開きます。'));
        return panel;
      }
      const header=element('div','wk-head');
      header.append(element('strong','',comparing?'候補を選んで比較':'生まれる子を選ぶ'));
      if(!comparing&&(story.bag.starOrb||story.reverseCleared)){
        const orb=btn('✦ 星昇覚醒 '+(story.bag.starOrb||0)+'/'+StarOrb.settings.cost,()=>openOrb(),'wk-orb','orb-open');
        orb.disabled=!(story.bag.starOrb>=StarOrb.settings.cost);header.append(orb);
      }
      const row=element('div','wk-children');
      row.setAttribute('role','group');row.setAttribute('aria-label','子の候補');
      candidates.cards.forEach((card,i)=>{
        const b=btn('',()=>compare(card),'wk-child');
        b.dataset.breedCandidate='choice-'+i;
        b.setAttribute('aria-pressed',String(selected===card));
        b.setAttribute('aria-label',route(card)+'　'+cardName(card));
        if(identityIsPublic(card,statusOf(card.id))){
          b.append(art(card.id));
          if(fullCard(card)){
            const def=SPECIES[card.id];
            b.append(element('b','wk-size',SIZES[def.size]),
              element('b','wk-rank',(visibleTags(card).includes('special')?'✦ ':'')+RANKS[def.rank]));
          }
        }else b.append(element('span','wk-question','？'),element('b','wk-rank','特殊'));
        row.append(b);
      });
      // Reserve the same caption height for the entire pair, even when
      // one card has several origins or a particularly long species name.
      const label=c=>route(c)+'　'+cardName(c)+(fullCard(c)?' ＋'+plan.plus:'');
      if(candidates.cards.some(c=>label(c).length>21))panel.classList.add('wk-wrap');
      const caption=line(message||label(selected),'wk-caption');
      caption.setAttribute('aria-live','polite');panel.append(header,row,caption);
      return panel;
    }
    function openMemo(id,back){
      comparing=null;
      fromMemo={before:{...desk},back};
      for(const k of Object.keys(desk))delete desk[k];
      Object.assign(desk,{species:id,page:0});
      home();
    }
    function tools(back){
      const panel=view('wk-tools ep-compact');
      const rec=btn('おすすめ配合',()=>openRecommendations(),'','breed-recommend');
      rec.disabled=ready()<2;panel.append(rec);
      if(recommendState.fromPair&&recommendState.state?.target!=null&&recommendState.listState)
        panel.append(btn('子の一覧へ戻る',()=>openRecommendations(true),'','breed-children'));
      panel.append(btn('特殊配合の手引き',()=>BreedingGuide.open(story,{show,image,back:()=>tools(back)}),'','breed-guide'));
      if(notes)panel.append(btn('マスターのメモ',()=>notes(()=>tools(back),(id,returnToNotes)=>{
        const previous=comparing;
        openMemo(id,()=>{comparing=previous;returnToNotes()});
      })));
      if(story.breedingHistory?.length)panel.append(btn('配合履歴',()=>showHistory(0,()=>tools(back)),'','breed-history'));
      panel.append(box('','保護していないLv.10以上の仲間を二匹選びます。配合すると親は手元を離れます。'+
        (candidates?.bodies.includes(null)?'Xサイズは通常配合の素体にできません。':'')));
      show('breed-tools','工房の手引き',panel,[step('戻る',back)],back);
    }
    function home(message='',target=''){
      const body=element('div','ep-sheet wk');
      const back=fromMemo?()=>{
        const {before,back}=fromMemo;
        for(const key of Object.keys(desk))delete desk[key];
        Object.assign(desk,before);fromMemo=null;back();
      }:exit;
      const done=back?step('メモへ戻る',back):{label:'戻る'};
      const help=step('手引き',()=>tools(()=>home('','#breed-tools')),'breed-tools');
      const next=accepted?step('継承へ',()=>inheritPage(),'breed-inherit',true):
        plan?step('子の詳細',()=>compare(selected),'breed-details',true):
          step('おすすめ配合',()=>openRecommendations(),'breed-recommend',true);
      body.append(WhistleRoster.board(story,desk,{
        show,parents,onPick:pick,onDetail:m=>showMember(m,()=>home('',memberSelector(m.uid))),
        redraw:()=>home()
      }),parentStrip(),childStrip(message));
      show('breed','継晶の工房',body,[done,help,next],back);
      if(!plan)document.getElementById('breed-recommend').disabled=ready()<2;
      if(target)focus(target);
    }
    function summary(confirming=false){
      const panel=box('wk-summary');
      const info=element('div','wk-intro');
      const reveal=fullCard(selected);
      const title=element('strong','',(plan.alias||cardName(selected))+(reveal?' ＋'+plan.plus:''));
      if(identityIsPublic(selected,statusOf(selected.id))){
        panel.append(art(selected.id,plan.keepUID));
        MonsterStatus.append(title,statusOf(selected.id));
      }else panel.append(element('span','wk-question','？'));
      info.append(title);
      if(reveal){
        const def=SPECIES[plan.species];
        info.append(line(rankAndSize(def,'　')+'　'+ELEMENTS[def.element].name+'属性'));
      }
      if(confirming||reveal||SPECIES[plan.species].finalBook)
        info.append(line('加入先　'+(plan.destination==='パーティー'?'出撃':'控え')+'　配合後 '+projectedSlots()+' / '+Companions.CAPACITY+'枠'));
      else info.append(line('姿と詳細は誕生時に記録されます。'));
      panel.append(info);return panel;
    }
    function skills(output,more=false){
      const list=element('div','wk-skills');
      for(const r of output.rows){
        const row=element('div','wk-value');
        row.append(element('span','',skillName(r.id)));
        if(more&&namedSkill(r.id))row.append(element('small','',r.sources.join('＋')));
        row.append(element('b','',skillPoints(r.id,r.points)));
        list.append(row);
      }
      list.append(line('未使用 '+output.free+' SP'+(trait?'　鏡 ・ '+TRAITS[trait].name:''),'wk-totals'));
      return list;
    }
    function childPreview(output){
      return Breeding.buildChild(story.nextUid,plan,output,trait?{slot,trait}:undefined);
    }
    function traitHints(child){
      return Companions.traitsOf(child).map(id=>({
        label:'特性',title:TRAITS[id].name,text:Companions.traitText(child.species,id,child.awakened)
      }));
    }
    function stats(child,atCap){
      const lv=atCap?Companions.levelCap(child):1;
      const future={...child,lv,...(atCap&&child.plus?{plusGrowthFrom:1}:{})};
      const frame=element('div','wk-stats');
      const traits=element('div','wk-traits'),numbers=element('div','wk-numbers');
      traits.append(line('特性　'+Companions.allyActions(child.species,Companions.traitsOf(child)).name,'wk-headline'));
      const rows=traitHints(child);
      rows.forEach(({title},index)=>{
        const b=btn(title,()=>WhistleRoster.hint(b,{rows,index}),'wk-trait');
        b.setAttribute('aria-haspopup','dialog');
        traits.append(b);
      });
      numbers.append(line('Lv.'+lv+(atCap?' の見込み':' の能力'),'wk-headline'));
      const values=Companions.battleStats(future);
      for(const [id,label] of Object.entries({hp:'HP',mp:'MP',atk:'攻撃力',def:'守備力',spd:'素早さ',wis:'賢さ'})){
        const row=element('div','wk-value');
        row.append(element('span','',label),element('b','',values[id]));numbers.append(row);
      }
      frame.append(traits,numbers);return frame;
    }
    function compare(card){
      if(!comparing)comparing={id:selected.id,accepted};
      if(card!==selected)choose(card.id);
      const index=candidates.cards.indexOf(selected),n=candidates.cards.length;
      const body=element('div','ep-sheet wk wk-comparing'),panel=box('wk-compare');
      const forecast=Breeding.transfer(plan,chosen,from);
      const change=d=>compare(candidates.cards[(index+d+n)%n]);
      const close=()=>{
        choose(comparing.id);accepted=comparing.accepted;comparing=null;home('',selectedSelector());
      };
      const apply=()=>{
        accepted=true;comparing=null;home('','#breed-inherit');
      };
      const bar=tabs(['誕生時','上限Lv','継承'],axis,i=>{axis=i;compare(selected)});
      panel.append(summary(),bar);
      if(!fullCard(selected))panel.append(box('wk-unknown','この子の能力・特性とスキルは、誕生してからのお楽しみ。'));
      else if(axis===2)panel.append(skills(forecast));
      else panel.append(stats(childPreview(forecast),axis===1));
      const actions=element('div','ep-tabs wk-actions');
      actions.append(btn('閉じる',close,'','breed-close'),btn('この子を選ぶ',apply,'primary','breed-select'));
      panel.append(actions);body.append(panel,childStrip());
      const redraw=()=>compare(selected);
      show('breed','子の候補　'+(index+1)+' / '+n,body,[
        step('‹ 前の候補',()=>change(-1)),step('手引き',()=>tools(redraw)),step('次の候補 ›',()=>change(1))],close);
      body.flip=change;
      focus(selectedSelector());
    }
    function openOrb(side='A',offset=0){
      const pair=parents.map(member);
      if(!pair.every(Boolean)||!isHere())return;
      if(!selected.orb)priorOrb={id:selected.id,accepted};
      const [kept,giver]=side==='A'?pair:[pair[1],pair[0]];
      const cost=StarOrb.settings.cost;
      const body=view('wk-orb-view ep-compact');
      body.append(line('星昇の宝珠　所持 '+(story.bag.starOrb||0)+' 個　／　必要 '+cost+' 個','wk-headline'),
        line('どちらの姿を残しますか？'));
      const row=element('div','wk-pair');
      pair.forEach((m,i)=>{
        const b=portrait(m,m===kept?'姿を残す':'特性を渡す',()=>openOrb(i?'B':'A'));
        b.setAttribute('aria-pressed',String(m===kept));row.append(b);
      });
      body.append(row,line('種族・サイズ・愛称・画風を継いで、Lv.1から育て直します。'+orbSizeNote(kept)),
        line(nameOf(giver)+'から特性を一つ選ぶ','wk-headline'));
      if(kept.awakened)body.append(box('wk-warn','「'+TRAITS[kept.awakened.trait].name+'」を置き換えます。成長補正は重なりません。'));
      const back=selected.orb?()=>inheritPage():()=>home('','#orb-open');
      const entries=Companions.traitsOf(giver).map(id=>{
        const why=StarOrb.reason(kept,giver,id);
        const b=btn('',()=>{
          const next={id:kept.species,body:side,tags:['orb'],orb:true,trait:id};
          const proposal=Breeding.preview(story,...parents,next);
          if(!proposal)return leaveOrb();
          loadDraft(next,proposal,JSON.stringify([...parents,'orb',side,id]));
          inheritPage();
        },'wk-offer');
        b.dataset.orbTrait=id;b.disabled=!!why||!(story.bag.starOrb>=cost);
        b.append(element('strong','',TRAITS[id].name),
          element('small','',why||Companions.traitText(giver.species,id,giver.awakened)));
        return b;
      });
      if(entries.every(b=>b.disabled))body.append(line('渡せる特性がありません。宝珠は消費しません。','wk-warn'));
      paginate(body,entries,3,offset,i=>openOrb(side,i));
      show('breed-orb','星昇覚醒',body,[step('戻る',back)],back);
    }
    function leaveOrb(){
      accepted=!!priorOrb?.accepted;
      refreshCandidates(priorOrb?.id);
      priorOrb=null;home('','#orb-open');
    }
    // Keep the forecast visible and the current school selected while a
    // player checks the parents, changes an option or cancels an exchange.
    function inheritDialog(trigger,title,render){
      if(!isHere())return;
      const dialog=element('dialog','ep-hint wk-inherit-dialog');
      dialog.setAttribute('aria-label',title);
      const body=element('div','wk-dialog-options');
      const cancel=btn('閉じる',()=>close(),'ep-hint-close');
      cancel.autofocus=true;
      dialog.append(element('h3','',title),body,cancel);
      render(body,()=>close());
      const close=WhistleRoster.workshopDialog(trigger,dialog);
    }
    function inheritPage(){
      if(!plan)return home();
      const panel=view('wk-inherit'),tools=element('div','wk-inherit-tools');
      const homeBack=plan.orb?leaveOrb:()=>home('','#breed-inherit');
      const known=fullCard(selected);
      let out,board;
      const identity=element('div','wk-heir');
      if(identityIsPublic(selected,statusOf(selected.id)))identity.append(art(selected.id,plan.keepUID));
      identity.append(element('strong','',(plan.alias||cardName(selected))+(known?' ＋'+plan.plus:'')));
      tools.append(identity);
      const tool=(label,id,launch,cls='')=>{
        const b=btn(label,()=>launch(b),cls,id);
        b.setAttribute('aria-haspopup','dialog');tools.append(b);return b;
      };
      if(trainParent)tool('親のSP','breed-parent-sp',b=>inheritDialog(b,'親のスキル振り分け',(body,close)=>{
        for(const [i,donor] of plan.parents.entries()){
          const trainButton=btn('',()=>{close();train(i,inheritPage)},'wk-offer');
          trainButton.dataset.breedTrain=i?'B':'A';
          trainButton.append(element('strong','',parentSide(i)+'　'+nameOf(member(donor.uid))),
            element('small','','未使用 '+donor.free+' SP　振り分け ›'));
          body.append(trainButton);
        }
      }));
      if(plan.orb){
        tools.append(btn('覚醒変更',()=>openOrb(bodySide),'','breed-orb-edit'));
      }else if(story.bag.mirror>0&&plan.mirrorTraits.length){
        const mirror=tool('継紋の鏡','breed-mirror',b=>inheritDialog(b,'継紋の鏡　×'+story.bag.mirror,(body,close)=>{
          let pick=trait,target=slot;
          const slots=element('div','wk-mirror-slot');
          const buttons=['',...plan.mirrorTraits].map(id=>{
            const owner=id?parents.map((uid,i)=>Companions.traitsOf(member(uid)).includes(id)?parentSide(i):'').filter(Boolean).join('・'):'';
            const option=btn(id?owner+'　'+TRAITS[id].name:'鏡を使わない',()=>{pick=id;update()},'wk-adjust');
            option.dataset.mirrorTrait=id;return option;
          });
          const labels=Companions.traitsOf({species:plan.species}).slice(0,2).map((id,i)=>known?TRAITS[id].name:'特性枠'+(i+1));
          function update(){
            for(const option of buttons)option.setAttribute('aria-pressed',String(option.dataset.mirrorTrait===pick));
            slots.replaceChildren();
            if(pick)slots.append(line('置き換える子の特性'),tabs(labels,target,i=>{target=i;update()}));
          }
          body.append(line('親から継ぐ特性を選択'),...buttons,slots,btn('決定',()=>{
            trait=pick;slot=target;close();mirror.textContent=trait?'鏡 ✓':'継紋の鏡';
          },'primary','breed-mirror-set'));
          update();
        }));
        if(trait)mirror.textContent='鏡 ✓';
      }
      tool('内訳','breed-breakdown',b=>inheritDialog(b,'継承するスキル',body=>{
        body.append(skills(out,true),line('未使用SPの内訳　基礎 '+Breeding.SP_RULES.initial+' ＋ 親の未使用分 '+out.freeCarry+
          ' ＋ 選ばなかった系統 '+out.unusedCarry+'（固有を除く）'));
        if(plan.orb)body.append(line('親'+bodySide+'の姿　'+TRAITS[plan.orb.trait].name+'を継承'));
        if(plan.parents.some(d=>d.uniqueIds.length))body.append(line('固有は親ごとに１系統を選べます。'));
      }));
      const warnings=element('div','wk-notices');
      reserveWarning(warnings);
      if(adjustment)warnings.append(line(adjustment));
      if(dropped.length)warnings.append(line('親のスキルが変わり、継承できなくなった系統　'+dropped.map(skillName).join('・')));
      if(warnings.childElementCount)tool('注意','breed-warnings',b=>inheritDialog(b,'保留・継承の注意',body=>body.append(warnings)),'wk-alert');
      panel.append(tools);

      function apply(ids,donors){
        chosen=ids;from=donors;
        render();
      }
      function propose(trigger,ids,donors,id){
        if(!trigger.isConnected||!isHere())return;
        const proposal=Breeding.transfer(plan,ids,donors);
        if(!proposal)return;
        if(proposal.valid)return apply(ids,donors);
        inheritDialog(trigger,'どれと入れ替えますか？',(body,close)=>{
          body.append(line('「'+skillName(id)+'」を継ぐには１枠必要です。'));
          for(const row of out.rows){
            if(row.id===plan.native||row.id===id)continue;
            const next=ids.filter(key=>key!==row.id),orig=donors.map(key=>key===row.id?null:key);
            const after=Breeding.transfer(plan,next,orig);
            if(!after?.valid)continue;
            const b=btn('',()=>{close();apply(next,orig)},'wk-exchange-school');
            const change=out.free===after.free?'':'　未使用 '+out.free+'→'+after.free+' SP';
            b.append(element('strong','',skillName(row.id)),element('small','',skillPoints(row.id,row.points)+change));
            body.append(b);
          }
        });
      }
      function render(){
        out=Breeding.transfer(plan,chosen,from);
        const child=known?childPreview(out):null;
        const rows=[],choices=new Map();
        let key;
        function add(id,index,badge,checked,next,donors,locked=false){
          // Never put a concealed school's key, tier text or points into the DOM.
          const visible=namedSkill(id),rowKey='pick-'+rows.length;
          const proposed=checked?out:Breeding.transfer(plan,next,donors);
          const points=visible?proposed.rows.find(r=>r.id===id).points:null;
          if(inspecting?.id===id&&inspecting.index===index)key=rowKey;
          choices.set(rowKey,{id,index});
          rows.push({key:rowKey,name:skillName(id),points,badge,checked,
            tiers:visible?Companions.skillView({id,points},child).tiers:[],
            hiddenInfo:visible?'':'この系統の技は誕生後に判明します。',
            action:locked?'':checked?'外す':!proposed.valid?'入替':index>=0&&from[index]?'変更':'継ぐ',
            run:locked?undefined:b=>propose(b,next,donors,id)});
        }
        for(const item of plan.options){
          const id=item.id,active=chosen.includes(id);
          const next=active?chosen.filter(key=>key!==id):[...chosen,id];
          const source=plan.parents.map((d,i)=>d.active.has(id)?(i?'B':'A'):'').join('');
          const badge=id===plan.native?'先天':item.newly&&namedSkill(id)?(Object.hasOwn(HIDDEN,id)?'秘伝':'新規'):source?'親'+source:'';
          add(id,-1,badge,active,next,from.slice(),id===plan.native);
        }
        // A and B can each contribute one unique school. Both contributions
        // may feed the same skill, so keep their choices distinct.
        plan.parents.forEach((donor,i)=>{
          for(const id of donor.uniqueIds){
            const active=from[i]===id,donors=from.slice();donors[i]=active?null:id;
            add(id,i,(i?'B':'A')+'固有',active,chosen.slice(),donors);
          }
        });
        const label='継承候補　'+out.rows.length+(known?' / '+plan.capacity:'')+' 枠';
        const status='未使用 '+out.free+' SP';
        const onSelect=value=>{inspecting=choices.get(value)};
        key=key||rows.find(r=>r.run)?.key||rows[0].key;
        onSelect(key);
        const next=WhistleRoster.skillBoard({rows,selected:key,label,valueLabel:'継承SP',status,onSelect});
        if(board){
          const scroll=board.querySelector('.ep-board-list').scrollTop;
          board.replaceWith(next);
          next.querySelector('.ep-board-list').scrollTop=scroll;
          next.querySelector('[data-board-key="'+key+'"] .ep-board-select')?.focus({preventScroll:true});
        }else panel.append(next);
        board=next;
      }
      render();
      show('breed','スキル継承',panel,[step('戻る',homeBack),step(plan.orb?'星昇覚醒を確認':'配合を確認',()=>confirm(inheritPage),'breed-review',true)],homeBack);
      document.getElementById('breed-review').disabled=!out?.valid;
    }
    function reviewPages(a,b,forecast){
      const page=view('wk-review ep-compact');
      const body=element('div','wk-receipt-pages');
      page.append(body);
      const pages=[['確認',()=>{
        const pane=element('div','wk-pane');
        const pair=element('div','wk-pair');
        pair.append(portrait(a,'親A'),portrait(b,'親B'));
        pane.append(pair,line('親二匹は配合後、手元からいなくなります。','wk-warn br-warning'));
        pane.append(parentWeapons(a,b)||line('親の装備なし。子は装備なしで加入します。'));
        const consumption=plan.orb?'星昇の宝珠　'+plan.stock+' → '+(plan.stock-StarOrb.settings.cost)+' 個　'+TRAITS[plan.orb.trait].name+'を継承':
          trait?'継紋の鏡 ×1　特性枠'+(slot+1)+'に'+TRAITS[trait].name+'を継承':'消費する道具はありません。';
        pane.append(line(consumption),line('継承　'+forecast.rows.map(r=>skillName(r.id)).join('・')+'　未使用 '+forecast.free+' SP'));
        reserveWarning(pane);return pane;
      }],['継承',()=>skills(forecast,true)]];
      const child=fullCard(selected)?childPreview(forecast):null;
      if(child)pages.push(['能力',()=>stats(child,false)]);
      if(plan.orb)pages.push(['覚醒',()=>{
        const pane=element('div','wk-pane');
        orbSummary(pane,forecast);return pane;
      }]);
      function render(i){
        const nav=tabs(pages.map(p=>p[0]),i,render);
        const current=nav.children[i];
        if(child){
          const details=btn('特性',()=>WhistleRoster.hint(details,{rows:traitHints(child)}));
          details.setAttribute('aria-haspopup','dialog');
          nav.children[2].after(details);
        }
        body.replaceChildren(nav);
        if(!plan.orb||i!==pages.length-1)body.append(summary(true),line(route(selected),'wk-headline'));
        body.append(pages[i][1]());
        if(body.isConnected)current.focus({preventScroll:true});
      }
      render(0);return page;
    }
    function showResult(child,solved,equipment,isNew){
      const panel=view('wk-result');
      panel.dataset.breedChild=child.uid;
      const stage=element('div','br-result-portrait');
      const img=art(child.species,child.uid);
      stage.append(img);panel.append(stage);
      if(img.tagName==='IMG')MonsterCeremonyArt.watch(stage,img,child.species);
      const details=box('wk-receipt');
      const def=SPECIES[child.species];
      const name=element('strong','',(isNew?'NEW　':'')+nameOf(child)+' ＋'+child.plus);
      if(child.awakened)StarOrb.mark(name);
      const active=story.party.includes(child.uid);
      details.append(name,line('Lv.'+child.lv+'　'+rankAndSize(def,'　')+'　#'+child.uid),
        line((active?'出撃':'控え')+'に加入　出撃 '+Companions.partySlots(story)+' / '+Companions.CAPACITY+'枠'),
        line(route(selected,true)+(child.awakened?'　継承「'+TRAITS[child.awakened.trait].name+'」':''),'wk-headline'),
        line('継承スキル　'+child.skills.map(r=>SKILLS[r.id].name).join('・')));
      if(equipment)details.append(equipment);
      if(solved)details.append(line('マスターのメモの謎が解けた！','wk-headline'));
      if(!active&&visitRanch)details.append(line('隣の預かり所で出撃メンバーに加えられます。','wk-invite'));
      panel.append(details);
      const buttons=[{id:'breed-done',label:'工房を出る'},step('次の配合',()=>{reset();home()},'breed-next')];
      if(!active&&visitRanch)buttons.push({id:'breed-ranch',label:'預かり所へ',primary:true,run:()=>visitRanch(child.uid)});
      else buttons[0].primary=true;
      show('breed-done',child.awakened?'星昇覚醒！':'新しい仲間が生まれた！',panel,buttons);
      WhistleRoster.birth(stage,child,selected.tags.includes('special'),isNew);
    }

    function openRecommendations(children=false) {
      if(children)Recommendations.restoreList(recommendState.state,recommendState.listState,true);
      Recommendations.open(story,{show,image,memo:recommendState,parents:[...parents],back:()=>comparing?compare(selected):home(),
        apply:(uidA,uidB,id)=>{
          const latest=Breeding.allCandidates(story,uidA,uidB);
          if(!latest?.cards.some(card=>card.id===id)){
            comparing=null;accepted=false;refreshCandidates();home('親の状態が変わりました。候補を選び直してください。');return;
          }
          comparing=null;accepted=false;priorOrb=null;axis=0;
          recommendState.fromPair=true;parents[0]=uidA;parents[1]=uidB;
          refreshCandidates(id);home();
        }});
    }

    function reserveWarning(node){
      const held=parents.map(uid=>story.roster.find(m=>m.uid===uid)?.reserveSkills?.length||0);
      if(held.some(Boolean))node.append(element('p','br-alert',
        '保留系統（'+held.map((n,i)=>n?'親'+(i?'B':'A')+' '+n+'系統':'').filter(Boolean).join('・')+
        '）は効果がなく、子に継承できません。引き継ぐ場合は親のスキル育成で入れ替えてください。'));
    }

    function parentWeapons(a,b,done=false){
      const weapon=m=>BattleData.WEAPONS[m.weapon]?.name;
      if(!a.weapon&&!b.weapon)return null;
      const what=a.weapon&&a.weapon===b.weapon?'親A・親Bの「'+weapon(a)+'」計2本':
        [a.weapon&&'親Aの「'+weapon(a)+'」',b.weapon&&'親Bの「'+weapon(b)+'」'].filter(Boolean).join('と');
      return element('p','r-note',what+'は未装備に戻り'+(done?'ました。':'ます。')+'子は装備なしです。');
    }
    function confirm(back) {
      const [a,b]=parents.map(uid=>story.roster.find(mon=>mon.uid===uid));
      if(!a||!b||!plan)return;
      const forecast=Breeding.transfer(plan,chosen,from);
      if(!forecast?.valid)return;
      const expectedChildUid=story.nextUid,expectedQuote=Breeding.quote(plan,forecast);
      const isNew=!statusOf(plan.species).joined;
      // The quote covers the exact projected child. Check the parent cards
      // and equipment as well, including changes that would not affect SP.
      const fingerprint=s=>JSON.stringify([parents.map(uid=>s.roster.find(m=>m.uid===uid)),trait?s.bag.mirror:null]);
      const expectedParents=fingerprint(story);
      const body=reviewPages(a,b,forecast);
      let submitted=false,check=null;
      if(plan.losses.length){
        const warning=element('section','orb-loss');
        warning.append(element('strong','',plan.orb?'今の覚醒を消費して新しい覚醒に置き換えます':'通常配合で星昇覚醒は失われます'));
        for(const m of plan.losses){
          const keep=plan.orb&&m.uid===plan.keepUID;
          const effect=m.boost?(keep?'成長補正は維持。':'覚醒の成長補正と'):'';
          const next=keep?' → 「'+TRAITS[plan.orb.trait].name+'」':'';
          warning.append(element('p','',m.name+' #'+m.uid+'　'+effect+'追加特性「'+TRAITS[m.trait].name+'」'+next));
          const parent=m.uid===a.uid?a:b;
          if(Companions.speciesSlots(parent.species)===4 && Companions.xTier(parent.species)<3)
            warning.append(element('p','',keep?'★相当のXサイズ補正を維持します。':'覚醒で得た★相当のXサイズ補正は引き継がれません。'));
        }
        check=element('input');check.type='checkbox';check.id='orb-accept';
        const label=element('label');label.append(check,'失う内容を確認しました');warning.append(label);
        const receipt=body.firstElementChild;
        const warningPage=()=>{
          const pair=element('div','wk-pair');
          pair.append(portrait(a,'親A'),portrait(b,'親B'));
          const review=btn('装備・継承・道具の確認へ',()=>body.replaceChildren(receipt,lossButton),'wk-adjust');
          body.replaceChildren(summary(true),pair,line('親二匹は配合後、手元からいなくなります。','wk-warn br-warning'),warning,review);
        };
        const lossButton=btn('覚醒を失う内容の確認・同意',warningPage,'wk-alert');
        warningPage();
      }
      const failed=message=>{
        if(!body.isConnected)return;
        const note=element('p','br-alert wk-warn',message);note.setAttribute('role','alert');
        body.replaceChildren(note);
        document.getElementById('breed-execute').disabled=true;
        document.getElementById('breed-cancel').focus({preventScroll:true});
      };
      show('breed-confirm','この両親で配合しますか？',body,[
        {id:'breed-cancel',label:'選び直す',stay:true,run:back},
        {id:'breed-execute',label:plan.orb?'覚醒させる':'配合する',primary:true,stay:true,run:async()=>{
          if(check&&!check.checked)return;
          if(submitted || !body.isConnected || !isHere())return;
          submitted=true;
          if(canCommit?.()===false)return failed('別の画面で記録が更新されました。タイトルから再開してください。');
          document.getElementById('breed-execute').disabled=true;
          const opts={selection:plan.orb?{orb:true,id:selected.id,body:bodySide,trait:plan.orb.trait}:{id:selected.id,body:bodySide},
            skills:[...chosen],from:[...from],expectedChildUid,expectedQuote,...(trait?{swap:{slot,trait}}:{}),
            ...(check?.checked?{acknowledge:JSON.stringify(plan.losses)}:{})};
          let child,solved;
          const create=draft=>{
            if(!isHere()||!body.isConnected||draft.nextUid!==expectedChildUid||fingerprint(draft)!==expectedParents)return false;
            child=Breeding.execute(draft,...parents,opts);
            if(!child)return false;
            solved=MasterNotes.resolve(draft);return true;
          };
          let ok=false;
          try{
            if(commit)ok=await commit(create);
            else if(!plan.orb&&!check&&!SPECIES[plan.species].finalBook){
              // Only the old in-memory host lacks a transactional save API.
              const draft=structuredClone(story);
              if(create(draft)){
                const before={...story};
                Object.assign(story,draft);
                try{ok=(await save())!==false}
                finally{
                  if(!ok){
                    for(const k of Object.keys(draft))if(!Object.hasOwn(before,k))delete story[k];
                    Object.assign(story,before);
                  }
                }
              }
            }
          }catch{ok=false}
          if(!body.isConnected)return;
          if(!ok||!child)return failed('条件が変わったか、保存に失敗しました。親と道具は消費していません。戻って再確認してください。');
          statusOf=MonsterStatus.read(story);
          showResult(child,solved,!child.weapon&&parentWeapons(a,b,true),isNew);
        }}
      ],back);
      if(check){
        const target=document.getElementById('breed-execute');target.disabled=true;
        check.onchange=()=>{target.disabled=!check.checked};
      }
      document.getElementById('breed-cancel').focus({preventScroll:true});
    }

    function showHistory(offset,returnToGuide=null) {
      const count=2;
      const body=view('wk-history ep-compact'),records=story.breedingHistory,entries=records.slice(Math.max(0,records.length-offset-count),records.length-offset).reverse();
      const recorded=mon=>recordedIdentity(story,mon);
      const recordName=mon=>recorded(mon)?nameOf(mon):'？？？？';
      const list=element('ol','br-history-list');
      for(const row of entries){
        const li=element('li');
        li.append(element('strong','',recordName(row.child)+' ＋'+row.child.plus),
          element('span','',row.parents.map(p=>recordName(p)+' ＋'+p.plus).join(' × ')));
        if(row.tags?.length)li.append(routeTags(row.tags));
        if(row.skillTransfer)for(const [i,grant] of row.skillTransfer.from.entries()){
          if(grant && recorded(row.parents[i]) && SKILLS[grant.id])li.append(element('span','','親'+(i?'B':'A')+'から　'+SKILLS[grant.id].name));
        }
        list.append(li);
      }
      body.append(list);
      const back=returnToGuide||(()=>home()),controls=[{id:'breed-history-back',label:'戻る',stay:true,run:back}];
      if(offset>0)controls.push({label:'新しい履歴',stay:true,run:()=>showHistory(offset-count,returnToGuide)});
      if(offset+count<records.length)controls.push({label:'古い履歴',stay:true,run:()=>showHistory(offset+count,returnToGuide)});
      show('breed-history','自分の配合履歴',body,controls,back);
    }
    if(initialSpecies&&SPECIES[initialSpecies])openMemo(initialSpecies,exit||(()=>home()));
    else if(Array.isArray(initialPair)&&initialPair.length===2&&Breeding.allCandidates(story,...initialPair)){
      [parents[0],parents[1]]=initialPair;refreshCandidates();home();
    }
    else home();
  }
  // Left and right should also work from the footer outside the board.
  document.addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.altKey||e.metaKey||e.ctrlKey||e.isComposing||!['ArrowLeft','ArrowRight'].includes(e.key))return;
    if(e.target.closest?.('.ep-hint'))return;
    const view=document.querySelector('#modal[open]:not([inert]) .wk-comparing');
    if(view?.flip){e.preventDefault();e.stopPropagation();view.flip(e.key==='ArrowRight'?1:-1)}
  },true);
  return Object.freeze({open,recordedIdentity,recordedRoute});
})();
