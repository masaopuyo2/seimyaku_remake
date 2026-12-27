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
  const page = () => element('div','jr-page br-page');
  const routeLabels = {orb:"星昇覚醒",rank1:'位階候補①',rank2:'位階候補②',body:'素体候補',special:'特殊配合'};
  const hasOrdinaryRoute = card => card?.tags.some(tag=>tag==='orb'||tag==='rank1' || tag==='rank2' || tag==='body');
  const rankAndSize = (def,separator) => RANKS[def.rank]+'ランク'+separator+SIZES[def.size]+'サイズ';
  const parentPageSize = 12;
  const parentSorts = [
    ['roster','預かり順'], ['favorite','お気に入り優先'], ['level','レベルが高い順'], ['rank','ランクが高い順'],
    ['plus','＋値が高い順'], ['size','サイズが小さい順'], ['name','名前順']
  ];
  const parentOrders = {
    favorite:(a,b)=>Number(!!b.favorite)-Number(!!a.favorite),
    level:(a,b)=>b.lv-a.lv,
    rank:(a,b)=>SPECIES[b.species].rank-SPECIES[a.species].rank,
    plus:(a,b)=>b.plus-a.plus,
    size:(a,b)=>SPECIES[a.species].size-SPECIES[b.species].size,
    name:(a,b)=>nameOf(a).localeCompare(nameOf(b),'ja')
  };
  const indexName = value => value.normalize('NFKC').toLocaleLowerCase('ja').trim()
    .replace(/[ぁ-ゖ]/g, kana=>String.fromCharCode(kana.charCodeAt(0)+0x60));
  const parentSide = i => i ? '親B' : '親A';

  function pickerSelect(title, id, choices, current) {
    const label = element('label','br-label',title);
    const select = element('select','br-select');
    select.id=id;
    for (const [value, text] of choices) select.add(new Option(text,value));
    select.value=current;
    label.append(select);
    return {label,select};
  }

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

  function open(story, {show, image, save, commit, isHere, canCommit, trainParent,notes,initialSpecies=null,exit}) {
    if (!Breeding.unlocked(story)) return;
    const parents = [0,0];
    const newPicker = () => ({query:'',rank:'',size:'',family:'',element:'',favorite:'',level:'',party:'',sort:'roster',page:0,expanded:false,scroll:0});
    const pickers = parents.map(newPicker);
    const drafts=new Map(),recommendState={};
    let draftKey=null,adjustment='';
    let statusOf = MonsterStatus.read(story);
    let bodySide = 'A', candidates = null, selected = null;
    let plan = null, chosen = [], from = [null,null], dropped = [], trait = '', slot = 0;
    let stage = 'result', traitsOpen = false, transferOpen = true, mirrorOpen = false;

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
      if (draftKey && plan) drafts.set(draftKey,{chosen:[...chosen],from:[...from],trait,slot});
      selected=candidates?.cards.find(row=>row.id===id) ?? null;
      bodySide=selected?.bodySides?.[0] ?? 'A';
      plan=selected ? Breeding.preview(story,...parents,{id,body:bodySide}) : null;
      draftKey=plan ? JSON.stringify([...parents,id]) : null;
      const draft=drafts.get(draftKey);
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
          plan=updated;
          if(!Breeding.transfer(plan,chosen,from)?.valid){chosen=[...plan.defaults];from=[null,null]}
          return;
        }
      }
      if(selected)refreshCandidates(selected.id);
    }

    function refreshCandidates(preferred=null) {
      candidates=Breeding.allCandidates(story,...parents);
      const special=candidates?.cards.find(card=>card.id===candidates.special);
      const fallback=special && !concealed(special)?special.id:
        candidates?.cards.find(card=>!concealed(card))?.id ?? special?.id;
      choose(candidates?.cards.some(card=>card.id===preferred)?preferred:fallback);
    }

    function reset() {
      for(const key of Object.keys(recommendState))delete recommendState[key];
      parents.fill(0);bodySide='A';candidates=null;stage='result';traitsOpen=false;
      transferOpen=true;mirrorOpen=false;draftKey=null;drafts.clear();choose(null);
    }

    function projectedSlots() {
      const remaining = Companions.activeParty(story).filter(mon=>!parents.includes(mon.uid));
      const used = remaining.reduce((total,mon)=>total+Companions.speciesSlots(mon.species),0);
      return used+(plan.destination==='パーティー'?Companions.speciesSlots(plan.species):0);
    }

    function profile(species, plus, level, destination, partySlots, card=null) {
      const status = statusOf(species), block = element('div','br-profile');
      if (!identityIsPublic(card,status)) {
        block.append(element('strong','','？？？？'),element('span','','姿と詳細は誕生時に記録されます。'));
        if(SPECIES[species].finalBook)block.append(element('span','',destination+'　出撃枠 '+partySlots+'／'+Companions.CAPACITY));
        return block;
      }
      const def = SPECIES[species];
      const figure = image(species,plan?.orb?(card?plan.keepUID:story.nextUid-1):undefined);
      figure.alt = ''; figure.draggable = false;
      const copy = element('div');
      const name = element('strong','',def.name);
      copy.append(name);
      MonsterStatus.append(copy,status);
      if(!status.joined && !hasOrdinaryRoute(card)){
        copy.append(element('span','','詳細は加入時に記録されます。'));
        block.append(figure,copy);
        return block;
      }
      name.append(' ',element('b','br-plus','＋'+plus));
      copy.append(element('small','',rankAndSize(def,'　')+'（'+Companions.speciesSlots(species)+'枠）　'+ELEMENTS[def.element].name+'属性'),
        element('span','','Lv.'+level+'　·　加入先 '+destination),
        element('span','br-capacity','配合後の編成　'+partySlots+' / '+Companions.CAPACITY+'枠'));
      block.append(figure,copy);
      return block;
    }

    // Keep the effect of a selected mirror identical to the child's live traits.
    function traitPanel(ids) {
      const traits=element('section','br-traits');
      const header=element('h4','br-heading','特性');
      const actions=ids.filter(id=>/^ai(?:12|13|2|23|3|34|4)$/.test(id));
      if(actions.length){
        header.append(element('small','br-action-count','行動回数 '+actions.map(id=>TRAITS[id].name).join('／')));
      }
      traits.append(header);
      const list=element('dl','br-trait-list');
      for(const id of ids){
        const trait=TRAITS[id];
        const item=element('div','br-trait');
        item.append(element('dt','',trait.name),element('dd','',Companions.traitText(plan.species,id,plan.orb)));
        if(trait.owner || actions.includes(id))item.dataset.highlight='';
        list.append(item);
      }
      traits.append(list);
      return traits;
    }

    function previewTraits() {
      if(!hasOrdinaryRoute(selected) && !showDetails(selected))return null;
      const swap=trait?{slot,trait}:undefined;
      const child={species:plan.species,swap};
      if(plan.orb && Companions.speciesSlots(plan.species)===4)child.awakened=plan.orb;
      return traitPanel(Companions.traitsOf(child));
    }

    function choices(preview,review) {
      const section=element('section','br-options');
      const head=element('h3','br-heading','子の候補');
      head.append(element('small','br-material-ready',candidates.cards.length+'種類から選択'));
      section.append(head);
      const excluded=candidates.bodies.flatMap((id,i)=>id===null?[parentSide(i)]:[]);
      if(excluded.length)section.append(element('small','br-muted',excluded.join('・')+'はXサイズのため通常配合の素体にできません。'));
      const grid=element('div','br-candidates');grid.setAttribute('role','group');grid.setAttribute('aria-label','子の候補');
      for(const [index,card] of candidates.cards.entries()){
        const def=SPECIES[card.id],button=element('button','br-candidate');
        const status=statusOf(card.id);
        const secret=!identityIsPublic(card,status);
        const token='choice-'+index;
        button.type='button';button.dataset.breedCandidate=token;
        button.setAttribute('aria-pressed',String(selected.id===card.id));
        const copy=element('span','br-card-copy'), portraitBox=element('span','br-candidate-portrait');
        copy.append(element('strong','',secret?'？？？？':def.name));
        if(!secret){
          const portrait=image(card.id);
          portrait.alt='';portrait.draggable=false;portraitBox.append(portrait);
          if(status.joined || hasOrdinaryRoute(card))copy.append(element('small','',rankAndSize(def,' · ')));
        }
        else portraitBox.textContent='？';
        portraitBox.setAttribute('aria-hidden','true');
        const tags=visibleTags(card);
        copy.append(tags.length?routeTags(tags,card.bodySides?.join('・親')):element('span','br-route','特殊成立'));
        button.append(portraitBox,copy);
        if(selected.id===card.id){
          const check=element('span','br-selected','✓');check.setAttribute('aria-hidden','true');button.append(check);
        }
        button.onclick=()=>{
          if(selected?.id===card.id)return;
          choose(card.id);
          prepare(preview,review);
          preview.querySelector('[data-breed-candidate="'+token+'"]')?.focus({preventScroll:true});
        };
        grid.append(button);
      }
      section.append(grid);return section;
    }

    function orbSizeNote(parent){
      if(Companions.speciesSlots(parent.species)!==4)return '';
      return Companions.xTier(parent.species)===3 ?
        'すでに★と同じXサイズ補正を持つため、覚醒しても補正は重なりません。' :
        '星昇覚醒中は★と同じXサイズ補正を受けます。種族ランクと行動回数は変わりません。';
    }
    function orbPicker(side='A'){
      const pair=parents.map(uid=>story.roster.find(m=>m.uid===uid));
      if(!pair.every(Boolean)||!isHere())return;
      const kept=pair[side==='A'?0:1],giver=pair[side==='A'?1:0],cost=StarOrb.settings.cost;
      const back=()=>{stage='result';refreshCandidates();selectParents()};
      const body=page();
      body.append(element('p','orb-frame','星昇の宝珠　所持 '+(story.bag.starOrb||0)+' 個　／　必要 '+cost+' 個'),
        element('h3','br-heading','どちらの姿を残す？'));
      const row=element('div','br-parents');
      for(const [i,m] of pair.entries()){
        const b=parentCard(m,()=>orbPicker(i?'B':'A'),{selected:m===kept});
        b.prepend(element('strong','',parentSide(i)+' #'+m.uid+'　'+(m===kept?'姿を残す':'特性を渡す')));
        row.append(b);
      }
      body.append(row,element('p','br-muted',nameOf(kept)+'の種族・サイズ・愛称・個別の絵柄を引き継ぐ。両親を使い、Lv.1から育て直す。'));
      const note=orbSizeNote(kept);
      if(note)body.append(element('p','orb-frame',note));
      body.append(element('h3','br-heading',nameOf(giver)+'から特性を1つ選ぶ'));
      if(kept.awakened)body.append(element('p','br-warning','再覚醒で「'+TRAITS[kept.awakened.trait].name+'」を置き換えます。成長補正は重なりません。'));
      let count=0;
      for(const id of Companions.traitsOf(giver)){
        const why=StarOrb.reason(kept,giver,id);
        const b=element('button','orb-choice');
        b.type='button';b.dataset.orbTrait=id;b.disabled=!!why||story.bag.starOrb<cost;
        b.append(element('strong','',TRAITS[id].name),element('small','',Companions.traitText(giver.species,id,giver.awakened)));
        if(why)b.append(element('small','',why));else count++;
        b.onclick=()=>{
          if(!body.isConnected)return;
          const next={id:kept.species,body:side,tags:['orb'],orb:true,trait:id};
          const proposal=Breeding.preview(story,...parents,next);
          if(!proposal){back();return}
          if(draftKey&&plan)drafts.set(draftKey,{chosen:[...chosen],from:[...from],trait,slot});
          draftKey=null;selected=next;bodySide=side;plan=proposal;stage='inherit';
          chosen=[...plan.defaults];from=[null,null];trait='';slot=0;dropped=[];adjustment='';
          selectParents();
        };
        body.append(b);
      }
      if(!count)body.append(element('p','br-warning','渡せる特性がありません。親を選び直してください。宝珠は消費しません。'));
      show('breed-orb','星昇覚醒',body,[{label:'親選択へ戻る',stay:true,run:back}],back);
    }
    function orbSummary(body,output){
      const child=Breeding.buildChild(story.nextUid,plan,output);
      const box=element('section','orb-frame');
      const plus=StarOrb.factor(plan.species)>1;
      const name=element('strong','',nameOf(child)+'　親'+bodySide+'の姿を継ぐ');
      StarOrb.mark(name);
      box.append(name,element('p','', '継承　'+TRAITS[plan.orb.trait].name+'　／　'+SPECIES[plan.orb.donor].name),
        element('small','',TRAITS[plan.orb.trait].desc),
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
    function prepare(preview, review) {
      preview.replaceChildren();
      review.disabled = !plan;
      review.replaceChildren();
      if(plan)review.append(element('span','br-review-name',identityIsPublic(selected,statusOf(plan.species))?SPECIES[plan.species].name:'？？？？'));
      review.append('配合を確認');
      if(plan?.orb){
        const edit=RUI.button('親'+bodySide+'の姿　／　継承　'+TRAITS[plan.orb.trait].name+'　変更',()=>orbPicker(bodySide),'r-btn r-gold');
        preview.append(edit,element('h3','br-heading','スキル継承'),inheritance(review));
        review.textContent='星昇覚醒を確認';
        review.disabled=!Breeding.transfer(plan,chosen,from)?.valid;
        return;
      }
      if(parents.every(Boolean)&&(story.bag.starOrb||story.reverseCleared)){
        const start=RUI.button('✦　星昇覚醒　　宝珠 '+(story.bag.starOrb||0)+' / '+StarOrb.settings.cost+' 個',()=>orbPicker(),'r-btn r-gold');
        start.id='orb-open';start.disabled=!(story.bag.starOrb>=StarOrb.settings.cost);preview.append(start);
      }
      if (!plan) return;
      const navigation=element('div','br-stage-nav');
      navigation.setAttribute('role','group');
      navigation.setAttribute('aria-label','配合の表示');
      for(const [id,label] of [['result','子の候補'],['inherit','スキル継承']]){
        const button=element('button','br-parent-action',label);
        button.type='button';button.dataset.breedStage=id;
        button.setAttribute('aria-pressed',String(stage===id));
        button.onclick=()=>{
          if(stage===id)return;
          const container=preview.closest('#dialogBody');
          stage=id;
          prepare(preview,review);
          if(container)container.scrollTop=0;
          preview.querySelector('[data-breed-stage="'+id+'"]')?.focus({preventScroll:true});
        };
        navigation.append(button);
      }
      preview.append(navigation);
      review.disabled=!Breeding.transfer(plan,chosen,from)?.valid;
      if(stage==='inherit'){
        const title=element('div','br-pinned');
        title.append(element('strong','', '継承先　'+(identityIsPublic(selected,statusOf(plan.species))?SPECIES[plan.species].name:'？？？？')+' ＋'+plan.plus));
        preview.append(title,inheritance(review));
      }else{
        const columns=element('div','br-workbench');
        const result=element('section','br-result-preview');
        result.append(profile(plan.species,plan.plus,1,plan.destination,projectedSlots(),selected));
        appendStats(result);
        const fold=traitDetails();
        if(fold)result.append(fold);
        columns.append(choices(preview,review),result);
        preview.append(columns);
      }
    }

    function appendStats(block,forecast=Breeding.transfer(plan,chosen,from)) {
      if(!forecast?.valid || (!hasOrdinaryRoute(selected) && !showDetails(selected)))return;
      const child=Breeding.buildChild(story.nextUid,plan,forecast,trait?{slot,trait}:undefined);
      if(!child)return;
      const stats=Companions.battleStats(child), grid=element('dl','br-stats');
      for(const [key,label] of Object.entries({hp:'HP',mp:'MP',atk:'攻撃',def:'守備',spd:'素早さ',wis:'賢さ'})){
        const item=element('div');item.append(element('dt','',label),element('dd','',stats[key]));grid.append(item);
      }
      block.append(element('h4','br-stat-title','Lv.1 の能力　／　Lv上限 '+Companions.levelCap(child)),grid,
        element('small','br-explain','初期能力には両親の能力が引き継がれます。＋値が高くても、初期能力が低いことがあります。'));
    }

    function traitDetails() {
      const traits=previewTraits();
      if(!traits)return null;
      const fold=element('details','br-result-traits');
      const summary=element('summary','','特性を見る');
      const actions=traits.querySelector('.br-action-count');
      if(actions)summary.append(actions);
      fold.open=traitsOpen;
      fold.ontoggle=()=>{traitsOpen=fold.open;};
      // The compact heading already contains the trait label and action count.
      traits.querySelector('h4').remove();
      fold.append(summary,traits);
      return fold;
    }

    function inheritance(review) {
      const details=hasOrdinaryRoute(selected) || showDetails(selected);
      const custom=element('section','br-inheritance');
      if (adjustment)custom.append(element('p','br-alert',adjustment));
      if (dropped.length) custom.append(element('p','br-alert','親のスキルが変わり、継承できなくなった系統　'+dropped.map(id=>skillName(id)).join('・')));
      const donors=element('div','br-donor-controls');
      for(const [i,donor] of plan.parents.entries()){
        const group=element('div','br-origin');
        group.append(element('strong','',parentSide(i)+'　未使用 '+donor.free+' SP'));
        for(const [id,sp] of donor.active){
          const row=element('span');row.append(element('span','',(SKILLS[id].unique?'固有 · ':'')+SKILLS[id].name),element('b','',sp+' SP'));
          group.append(row);
        }
        donors.append(group);
      }
      custom.append(donors);
      const skillBox = element('section','br-inherit');
      const total = element('small'), heading = element('h3','br-heading','スキルの継承');
      heading.append(total); skillBox.append(heading);reserveWarning(skillBox);
      const controls = element('div','br-donor-controls');
      const donorControls=[];
      for (const [i, donor] of plan.parents.entries()) {
        if(!donor.uniqueIds.length)continue;
        const side=i?'B':'A';
        const block=element('div','r-panel');block.append(element('strong','','親'+side+'の固有スキル'));
        const field={label:block};
        const draw=()=>{
          const line=RUI.choice([[null,'渡さない'],...donor.uniqueIds.map(id=>[id,SKILLS[id].name+'・'+donor.active.get(id)+' SP'])],from[i],id=>{
            const trial=from.slice();trial[i]=id;
            propose(chosen.slice(),trial,id)
          });
          line.dataset.breedFrom=side;
          block.lastElementChild?.matches('.r-choices')&&block.lastElementChild.remove();block.append(line)
        };
        donorControls.push(draw);draw();
        controls.append(field.label);
      }
      if(donorControls.length)skillBox.append(controls,element('small','br-explain','満枠のときは交換する系統を選びます。'));
      const general = element('fieldset','br-donor br-common-schools');
      general.append(element('legend','','固有以外のスキル'));
      const schoolControls=[];
      for (const [index,item] of plan.options.filter(row=>!SKILLS[row.id].unique).entries()) {
        const label = element('label','br-skill'), box = element('input');
        box.type='checkbox';box.dataset.breedSkill=namedSkill(item.id)?item.id:'choice-'+index;box.checked=chosen.includes(item.id);
        const copy = element('span','br-school-copy',skillName(item.id));
        const unlocked = item.newly && namedSkill(item.id)
          ? (Object.hasOwn(HIDDEN,item.id)?'秘伝':SKILLS[item.id].category)+'解放' : '';
        const context = [item.id===plan.native?'先天':'',unlocked,namedSkill(item.id)?item.points+'\u00a0SP':''].filter(Boolean).join(' · ');
        if(context)copy.append(element('small','',context));
        label.append(box,copy);
        box.onchange=()=>{
          const trial=chosen.filter(id=>id!==item.id);
          if(box.checked)trial.push(item.id);
          propose(trial,from.slice(),item.id);
        };
        schoolControls.push([item.id,box]);
        general.append(label);
      }
      skillBox.append(general);
      const summary=element('details','br-transfer-summary');summary.id='breed-transfer-summary';
      const overview=element('summary','','継承結果');
      const receipt=element('span','br-transfer-totals');
      const breakdown=element('div','br-transfer-breakdown');
      receipt.setAttribute('aria-live','polite');
      overview.append(receipt);
      summary.append(overview,breakdown);
      summary.open=transferOpen;
      summary.ontoggle=()=>{transferOpen=summary.open;};
      const warning=element('p','br-alert','継承枠を超えています。継承する系統を減らしてください。');
      warning.hidden=true;
      const exchange=element('section','r-note');exchange.hidden=true;skillBox.append(exchange);
      function propose(next,orig,added){
        const trial=Breeding.transfer(plan,next,orig);
        if(trial?.valid){chosen=next;from=orig;refreshSkills();return}
        refreshSkills();
        exchange.hidden=false;review.disabled=true;
        exchange.replaceChildren(element('strong','','「'+skillName(added)+'」と交換する系統を選択'));
        const prev=Breeding.transfer(plan,chosen,from);
        for(const row of prev.rows){
          if(row.id===plan.native||row.id===added)continue;
          const ids=next.filter(k=>k!==row.id),donors=orig.map(k=>k===row.id?null:k);
          const after=Breeding.transfer(plan,ids,donors);
          if(!after?.valid)continue;
          exchange.append(RUI.button(skillName(row.id)+' → '+skillName(added)+'　未使用 '+prev.free+' → '+after.free+' SP',()=>{
            chosen=ids;from=donors;refreshSkills()
          }));
        }
        exchange.append(RUI.button('交換をやめる',refreshSkills));exchange.scrollIntoView({block:'nearest'});
      }
      function refreshSkills(){
        exchange.hidden=true;
        const forecast=Breeding.transfer(plan,chosen,from);
        const currentIds=new Set(forecast.rows.map(row=>row.id));
        total.textContent=forecast.rows.length+'系統'+(details?' ・ 残り '+Math.max(0,plan.capacity-forecast.rows.length)+'枠':'');
        for(const [id,box] of schoolControls){box.disabled=id===plan.native;box.checked=chosen.includes(id)}
        for(const draw of donorControls)draw();
        receipt.textContent=total.textContent+'・未使用 '+forecast.free+' SP';
        const list=element('ul');
        for (const row of forecast.rows) {
          const source=row.sources.length?' · '+row.sources.join('＋'):'';
          list.append(element('li','',skillName(row.id)+skillPoints(row.id,row.points)+source));
        }
        breakdown.replaceChildren(list,element('p','br-muted','未使用SP '+forecast.free+'（基礎 '+Breeding.SP_RULES.initial+'・親の未使用分 '+forecast.freeCarry+'・選ばなかった系統 '+forecast.unusedCarry+'）※固有は除く'));
        warning.hidden=forecast.valid;
        review.disabled=!forecast.valid;
      }
      skillBox.append(summary,warning);refreshSkills();custom.append(skillBox);
      if (story.bag.mirror>0 && plan.mirrorTraits.length) {
        const mirror=element('details','br-mirror-fold');
        mirror.open=mirrorOpen;
        mirror.ontoggle=()=>{mirrorOpen=mirror.open;};
        mirror.append(element('summary','','継紋の鏡 ×'+story.bag.mirror));
        const fields=element('div','br-mirror');
        const first=element('div','r-panel'),second=element('div','r-panel');
        const rows=SPECIES[plan.species].traits.slice(0,2).map((id,i)=>[i,details?TRAITS[id].name:'特性枠'+(i+1)]);
        const desc=element('strong','r-note');
        const update=()=>{second.hidden=!trait;desc.textContent=trait?rows[slot][1]+' → '+TRAITS[trait].name:'鏡は使いません'};
        first.append('継承する特性',RUI.choice([['','使わない'],...plan.mirrorTraits.map(id=>[id,parents.map((uid,i)=>Companions.traitsOf(story.roster.find(m=>m.uid===uid)).includes(id)?parentSide(i):'').filter(Boolean).join('・')+'　'+TRAITS[id].name])],trait,id=>{trait=id;update()}));
        second.append('子の交換先',RUI.choice(rows,slot,i=>{slot=i;update()}),desc);update();
        fields.append(first,second);mirror.append(fields);custom.append(mirror);
      }
      return custom;
    }

    function parentCard(mon, onSelect, options={}) {
      const card=element('button','br-member-card');
      card.type='button'; card.dataset.memberUid=mon.uid;
      card.setAttribute('aria-pressed',String(!!options.selected));
      card.append(Individual.card(mon,story,image));
      card.onclick=onSelect;
      return card;
    }

    function selectParents(message='', focusIndex=null, scroll=0, focusTraining=false) {
      const body = page(), fields = element('div','br-parents');
      body.classList.add('br-workshop');
      const ready = story.roster.filter(mon=>mon.lv>=10 && !mon.breedProtected).length;
      const guarded=story.roster.filter(mon=>mon.breedProtected);
      if(guarded.length && !plan){
        const info=element('details','br-guarded');
        info.append(element('summary','','保護中の仲間 '+guarded.length+'体は配合できません'));
        const names=element('p','br-muted');
        info.append(names);
        info.ontoggle=()=>{if(info.open)names.textContent=guarded.map(m=>nameOf(m)+' #'+m.uid).join('、')+'。解除は預かり所で行えます。';};
        body.append(info);
      }
      if(ready<2)body.append(element('p','br-instruction','保護していないLv.10以上の仲間が2体必要です。現在 '+ready+' 体です。'));
      if (message) {
        const feedback = element('p','br-alert',message); feedback.setAttribute('role','status');body.prepend(feedback);
      }
      const copyText=mon=>nameOf(mon)+' #'+mon.uid+' Lv.'+mon.lv+' ＋'+mon.plus;
      const slots = parents.map((uid,i)=>{
        const section=element('section','br-parent-slot');
        const side=parentSide(i), mon=story.roster.find(row=>row.uid===uid);
        const openPicker=()=>{if(body.isConnected)pickParent(i);};
        const slot=element('button',mon?'br-parent-picked':'br-parent-empty');
        const train=element('button','br-parent-train');
        if(mon){
          const def=SPECIES[mon.species], portrait=image(mon.species,mon.uid);
          portrait.alt='';portrait.draggable=false;
          slot.dataset.memberUid=mon.uid;
          const copy=element('span','br-parent-picked-copy');
          copy.append(element('small','',side+' #'+mon.uid+' · '+(story.party.includes(uid)?'出撃中':'控え')),element('strong','',(mon.favorite?'♥ ':'')+nameOf(mon)),element('small','','Lv.'+mon.lv+' ＋'+mon.plus),element('small','',RANKS[def.rank]+'ランク · '+SIZES[def.size]+' '+Companions.speciesSlots(mon.species)+'枠'));
          slot.append(portrait,copy);
          if(mon.awakened)StarOrb.mark(copy.querySelector("strong"));
          train.type='button';
          train.dataset.breedTrain=i?'B':'A';
          train.setAttribute('aria-label',side+' '+nameOf(mon)+'のスキル振り分け　未使用 '+mon.sp+' SP');
          train.append(element('span','','スキル振り分け'),element('small','',mon.sp+' SP'));
          train.onclick=()=>{
            if(!body.isConnected || parents[i]!==uid || !isHere())return;
            const position=body.parentElement.scrollTop;
            trainParent(uid,()=>{
              refreshTrainingPreview();
              selectParents('',i,position,true);
            });
          };
        }else{
          slot.textContent=side+'を選ぶ';
        }
        slot.type='button';
        slot.onclick=openPicker;
        slot.id=i?'breed-parent-b':'breed-parent-a';
        slot.setAttribute('aria-label',mon?side+'を選び直す · '+copyText(mon):side+'を選ぶ');
        section.append(slot);
        if(mon){
          const row=element('div','br-parent-edit');
          const remove=element('button','br-remove','外す');
          remove.type='button';remove.setAttribute('aria-label',side+'を外す');
          remove.onclick=()=>{if(body.isConnected){parents[i]=0;stage='result';refreshCandidates();selectParents('',i);}};
          if(trainParent)row.append(train);
          row.append(remove);section.append(row);
        }
        fields.append(section);
        return {slot,train};
      });
      const preview=element('section','br-preview');preview.id='breed-preview';
      const tools=element('div','br-workshop-tools');
      const recommendations=element('button','br-recommend','おすすめ配合');
      recommendations.type='button';recommendations.id='breed-recommend';recommendations.disabled=ready<2;
      recommendations.onclick=()=>openRecommendations();
      const guide=element('button','br-history','特殊配合の手引き');
      guide.type='button';guide.id='breed-guide';
      guide.onclick=()=>BreedingGuide.open(story,{show,image,back:()=>selectParents()});
      tools.append(recommendations);
      if(recommendState.fromPair && recommendState.state?.target!=null && recommendState.listState){
        const children=element('button','br-recommend','子の一覧へ戻る');
        children.type='button';children.id='breed-children';
        children.onclick=()=>{if(body.isConnected)openRecommendations(true)};
        tools.append(children);
      }
      tools.append(guide);
      if(notes)tools.append(RUI.button('マスターのメモ',()=>{
        const offset=body.parentElement.scrollTop;
        notes(()=>selectParents('',null,offset),(id,returnToNotes)=>{const which=parents[0]&&!parents[1]?1:0;pickParent(which,{id,back:returnToNotes})});
      }));
      if (story.breedingHistory?.length) {
        const history=element('button','br-history','配合履歴');
        history.type='button';history.id='breed-history';history.onclick=()=>showHistory(0);tools.append(history);
      }
      body.append(fields,preview,tools);
      show('breed','継晶の工房',body,[{id:'breed-review',label:'配合を確認',primary:true,stay:true,
        run:()=>{if (plan && body.isConnected) confirm(body.parentElement.scrollTop);}},exit?{label:'メモへ戻る',stay:true,run:exit}:{label:'閉じる'}],exit);
      const review=document.getElementById('breed-review');
      prepare(preview,review);
      body.parentElement.scrollTop=scroll;
      if(focusIndex!==null){
        const {slot,train}=slots[focusIndex];
        (focusTraining && train.isConnected ? train : slot).focus({preventScroll:true});
      }
    }

    function openRecommendations(children=false) {
      if(children)Recommendations.restoreList(recommendState.state,recommendState.listState,true);
      Recommendations.open(story,{show,image,memo:recommendState,parents:[...parents],back:()=>selectParents(),
        apply:(uidA,uidB,id)=>{
          const latest=Breeding.allCandidates(story,uidA,uidB);
          if(!latest?.cards.some(card=>card.id===id)){
            selectParents('親の状態が変わりました。候補を選び直してください。');return;
          }
          recommendState.fromPair=true;parents[0]=uidA;parents[1]=uidB;stage='result';
          refreshCandidates(id);selectParents();
        }});
    }

    function pickParent(i,fromNote=null){
      const state=fromNote?{query:SPECIES[fromNote.id].name,species:fromNote.id}:pickers[i],mate=story.roster.find(m=>m.uid===parents[1-i]);
      const why=m=>m.breedProtected?'配合保護中':m.lv<10?'Lv.10から配合できます':m===mate?'もう片方の親です':'';
      const rows=story.roster.filter(m=>m.lv>=10 && m!==mate);
      if(!Object.hasOwn(state,'initialized')){state.uid=parents[i];state.initialized=true}
      const emptyText=mate&&mate.lv>=10?'もう片方の親は選べません。ほかにLv.10以上の仲間が必要です。':'Lv.10以上の仲間が必要です。';
      const panel=RUI.grid(story,rows,state,m=>{
        if(!isHere()||why(m)||!story.roster.includes(m))return;
        if(parents[i]!==m.uid){parents[i]=m.uid;stage='result';refreshCandidates()}
        if(!parents[1-i])pickParent(1-i);else selectParents('',i)
      },parentSide(i)+'に指定',why,[],{parentNames:true,emptyText});
      const back=fromNote?.back||(()=>selectParents('',i));
      if(mate)panel.prepend(RUI.button(parentSide(1-i)+'　'+nameOf(mate)+' #'+mate.uid+'を選び直す',()=>pickParent(1-i)));
      show('breed-parent-picker',parentSide(i)+'を選ぶ',panel,[{label:fromNote?'メモへ戻る':'工房へ戻る',stay:true,run:back}],back);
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
    function confirm(scroll) {
      const [a,b]=parents.map(uid=>story.roster.find(mon=>mon.uid===uid));
      if(!a||!b||!plan)return;
      const forecast=Breeding.transfer(plan,chosen,from);
      if(!forecast?.valid)return;
      const expectedChildUid=story.nextUid,expectedQuote=Breeding.quote(plan,forecast);
      const body=page();
      body.append(visibleTags(selected).length ? routeTags(visibleTags(selected),selected.bodySides?.join('・親')) : element('span','br-route','特殊成立'),profile(plan.species,plan.plus,1,plan.destination,projectedSlots(),selected));
      if(plan.orb)orbSummary(body,forecast);
      appendStats(body,forecast);
      const traits=traitDetails();
      if(traits){traits.open=true;body.append(traits);}
      const donors=element('div','br-parents');
      for(const m of [a,b]){
        const tile=element('div','br-confirm-parent');tile.append(Individual.card(m,story,image));donors.append(tile);
      }
      body.append(donors);reserveWarning(body);
      const equipment=parentWeapons(a,b);
      if(equipment)body.append(equipment);
      body.append(
        element('p','br-warning',nameOf(a)+'（#'+a.uid+'）と'+nameOf(b)+'（#'+b.uid+'）は配合後、手元からいなくなります。'),
        element('p','br-confirm-skills','子の系統　'+forecast.rows.map(r=>skillName(r.id)+skillPoints(r.id,r.points)).join('・')),
        element('p','br-muted','未使用SP '+forecast.free+'　／　'+forecast.rows.length+
          (showDetails(selected)?' / '+plan.capacity:'')+' 系統'));
      if(!plan.orb)body.append(element('p','br-muted',trait?'継紋の鏡 ×1　特性枠'+(slot+1)+'に'+TRAITS[trait].name+'を継承します。':'消費する道具はありません。'));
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
        const label=element('label');label.append(check,'失う内容を確認しました');warning.append(label);body.prepend(warning);
      }
      const back=()=>selectParents('',null,scroll);
      show('breed-confirm','この両親で配合しますか？',body,[
        {id:'breed-cancel',label:'選び直す',stay:true,run:back},
        {id:'breed-execute',label:plan.orb?'覚醒させる':'配合する',primary:true,stay:true,run:async()=>{
          if(check&&!check.checked)return;
          if(submitted || !body.isConnected)return;
          if(canCommit?.()===false){
            submitted=true;
            const note=element('p','br-alert','別の画面で記録が更新されました。タイトルから再開してください。');
            note.setAttribute('role','alert');body.prepend(note);
            document.getElementById('breed-execute').disabled=true;
            return;
          }
          if(!isHere())return;
          submitted=true;
          const opts={selection:plan.orb?{orb:true,id:selected.id,body:bodySide,trait:plan.orb.trait}:{id:selected.id,body:bodySide},
            skills:[...chosen],from:[...from],expectedChildUid,expectedQuote,...(trait?{swap:{slot,trait}}:{}),
            ...(check?.checked?{acknowledge:JSON.stringify(plan.losses)}:{})};
          let child,solved;
          const create=draft=>{
            child=Breeding.execute(draft,...parents,opts);
            if(!child)return false;
            solved=MasterNotes.resolve(draft);return true;
          };
          if(plan.orb||check||SPECIES[plan.species].finalBook){
            if(!await commit(create)){
              if(!body.isConnected)return;
              submitted=false;
              const warning=element('p','br-alert','条件が変わったか、保存に失敗しました。親と宝珠は消費していません。');
              warning.role='alert';body.prepend(warning);warning.scrollIntoView({block:'nearest'});return;
            }
          }else{
            if(!create(story)){reset();selectParents('親や継承条件が変わりました。もう一度選んでください。');return}
            save();
          }
          result(child,solved,!child.weapon&&parentWeapons(a,b,true));
        }}
      ],back);
      if(check){
        const target=document.getElementById('breed-execute');target.disabled=true;
        check.onchange=()=>{target.disabled=!check.checked};
      }
      document.getElementById('breed-cancel').focus({preventScroll:true});
    }

    function result(child,solved,equipment) {
      statusOf=MonsterStatus.read(story);
      const body=page();body.dataset.breedChild=child.uid;
      if(solved)body.append(element('p','r-note','マスターのメモの謎が解けた！'));
      const destination=story.party.includes(child.uid)?'パーティー':'控え';
      const details=profile(child.species,child.plus,child.lv,destination,Companions.partySlots(story));
      const art=details.querySelector('img');
      if(art){
        const stage=element('div','br-result-portrait');
        stage.append(art);body.append(stage);
        window.MonsterCeremonyArt.watch(stage,art,child.species);
        if(child.awakened){
          const top=element('p','orb-frame',nameOf(child)+'が星昇覚醒した！　継承「'+TRAITS[child.awakened.trait].name+'」');
          StarOrb.mark(top);body.prepend(top);
          if(BattleSettings.mode!=='off'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
            const burst=element('button','orb-burst');
            burst.type='button';burst.ariaLabel='演出をスキップ';burst.onclick=()=>burst.remove();
            for(let k=0;k<12;k++){const bit=element('i','','✦');bit.style.setProperty('--angle',30*k+'deg');burst.append(bit)}
            stage.append(burst);setTimeout(()=>burst.remove(),1550);
          }
        }
      }
      body.append(routeTags(selected.tags,selected.bodySides?.join('・親')),details,
        element('p','br-confirm-skills','継承スキル　'+child.skills.map(row=>SKILLS[row.id].name).join('・')));
      if(equipment)body.append(equipment);
      show('breed-done',child.awakened?'星昇覚醒':'新しい仲間が生まれた！',body,[{id:'breed-done',label:'工房を出る',primary:true},
        {id:'breed-next',label:'次の配合',stay:true,run:()=>{
          reset();selectParents();
        }}]);
    }

    function showHistory(offset) {
      const body=page(),records=story.breedingHistory,entries=records.slice(Math.max(0,records.length-offset-10),records.length-offset).reverse();
      const recorded=mon=>Observation.hasOwned(story,mon.species) && !BreedingGuide.concealed(story,mon.species);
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
      const back=()=>selectParents(),controls=[{id:'breed-history-back',label:'親選びへ',stay:true,run:back}];
      if(offset>0)controls.push({label:'新しい履歴',stay:true,run:()=>showHistory(offset-10)});
      if(offset+10<records.length)controls.push({label:'古い履歴',stay:true,run:()=>showHistory(offset+10)});
      show('breed-history','自分の配合履歴',body,controls,back);
    }
    if(initialSpecies){pickParent(0,{id:initialSpecies,back:exit})}
    else selectParents();
  }
  return Object.freeze({open});
})();
