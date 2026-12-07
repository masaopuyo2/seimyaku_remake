/* The workshop only previews the two individuals chosen from this save. */
window.BreedingWorkshop = (() => {
  'use strict';
  const {SPECIES, SKILLS, TRAITS, RANKS, SIZES, RECIPES} = window.BattleData;
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }
  const nameOf = mon => mon.nickname || SPECIES[mon.species].name;
  const page = () => element('div','jr-page br-page');
  const routeLabels = {rank1:'位階候補①',rank2:'位階候補②',body:'素体候補',special:'特殊配合'};
  const hasOrdinaryRoute = card => card?.tags.some(tag=>tag==='rank1' || tag==='rank2' || tag==='body');
  const rankAndSize = (def,separator) => RANKS[def.rank]+'ランク'+separator+SIZES[def.size]+'サイズ';
  const parentPageSize = 12;
  const parentSorts = [
    ['roster','預かり順'], ['level','レベルが高い順'], ['rank','ランクが高い順'],
    ['plus','＋値が高い順'], ['size','サイズが小さい順'], ['name','名前順']
  ];
  const parentOrders = {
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

  function open(story, {show, image, save, isHere, canCommit}) {
    if (!Breeding.unlocked(story)) return;
    const parents = [0,0];
    const newPicker = () => ({query:'',rank:'',size:'',family:'',level:'',party:'',sort:'roster',page:0,expanded:false,scroll:0});
    const pickers = parents.map(newPicker);
    const recommendState={query:'',rank:'',page:0,entries:null};
    let statusOf = MonsterStatus.read(story);
    let bodySide = 'A', candidates = null, selected = null;
    let plan = null, chosen = [], from = [null,null], dropped = [], trait = '', slot = 0;
    let inheritOpen = false;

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
    function knownSkill(id) {
      return !plan || showDetails(selected) || plan.parents.some(parent=>parent.active.has(id));
    }
    function skillName(id) { return knownSkill(id)?SKILLS[id].name:'未確認の系統'; }
    function skillPoints(id,points) { return knownSkill(id)?'　'+points+' SP':''; }
    function choose(id) {
      const prior = [...new Set([...chosen, ...from.filter(Boolean)])].filter(knownSkill);
      selected = candidates?.cards.find(card=>card.id===id) || null;
      plan = selected ? Breeding.preview(story,...parents,{id:selected.id,body:bodySide}) : null;
      chosen = plan ? [...plan.defaults] : [];
      from=[null,null]; dropped=plan ? prior.filter(id=>!chosen.includes(id)) : [];
      trait='';slot=0;
    }

    function refreshCandidates(preferred=null, followBody=false) {
      candidates = Breeding.candidates(story,...parents,bodySide);
      const other = bodySide === 'A' ? 'B' : 'A';
      if (candidates?.body === null && candidates.bodies[other === 'A' ? 0 : 1] !== null) {
        bodySide = other;
        candidates = Breeding.candidates(story,...parents,bodySide);
      }
      const id = followBody ? candidates?.body : preferred;
      const special=candidates?.cards.find(card=>card.id===candidates.special);
      const fallback=special && !concealed(special)?special.id:
        candidates?.cards.find(card=>!concealed(card))?.id ?? special?.id;
      choose(candidates?.cards.some(card=>card.id===id)?id:fallback);
    }

    function reset() {
      parents.fill(0);bodySide='A';candidates=null;inheritOpen=false;recommendState.entries=null;choose(null);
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
        return block;
      }
      const def = SPECIES[species];
      const figure = image(species);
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
      copy.append(element('small','',rankAndSize(def,'　')+'（'+Companions.speciesSlots(species)+'枠）'),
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
        item.append(element('dt','',trait.name),element('dd','',trait.desc));
        if(trait.owner || actions.includes(id))item.dataset.highlight='';
        list.append(item);
      }
      traits.append(list);
      return traits;
    }

    function previewTraits() {
      if(!hasOrdinaryRoute(selected) && !showDetails(selected))return null;
      const swap=trait?{slot,trait}:undefined;
      return traitPanel(Companions.traitsOf({species:plan.species,swap}));
    }

    function choices(preview,review) {
      const section=element('section','br-options');
      const head=element('h3','br-heading','子の候補');
      const source=element('div','br-body-choice'), options=element('div','br-body-sources');
      options.id='breed-body';
      options.setAttribute('role','group');options.setAttribute('aria-label','素体にする親');
      for (let i=0;i<parents.length;i++) {
        const side=i?'B':'A', mon=story.roster.find(row=>row.uid===parents[i]);
        const option=element('button','br-parent-action');
        option.type='button';option.dataset.breedBody=side;
        option.disabled=candidates.bodies[i]===null;
        option.setAttribute('aria-pressed',String(!option.disabled && bodySide===side));
        option.append(element('small','',parentSide(i)),element('strong','',nameOf(mon)));
        if(option.disabled)option.append(element('small','','素体にできない'));
        option.onclick=()=>{
          if(bodySide===side)return;
          const onlyBody=selected?.tags.length===1 && selected.tags[0]==='body';
          bodySide=side;
          refreshCandidates(selected?.id,onlyBody);
          prepare(preview,review);
          preview.querySelector('[data-breed-body="'+side+'"]')?.focus({preventScroll:true});
        };
        options.append(option);
      }
      source.append(element('span','','素体にする親'),options);section.append(head,source);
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
          MonsterStatus.append(copy,status);
        }
        else portraitBox.textContent='？';
        portraitBox.setAttribute('aria-hidden','true');
        const tags=visibleTags(card);
        copy.append(tags.length?routeTags(tags,bodySide):element('span','br-route','候補'));
        const materials=element('span','br-materials');
        materials.setAttribute('aria-label','配合素材');
        // The pair already selected is public. Never read undisclosed recipe
        // material or result metadata into an unidentified outcome card.
        for(const uid of parents){
          const mon=story.roster.find(row=>row.uid===uid);
          materials.append(element('span','br-held-material','✓ '+nameOf(mon)));
        }
        materials.append(element('span','br-material-ready','素材 2/2・配合可'));
        button.append(portraitBox,copy,materials);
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

    function prepare(preview, review) {
      preview.replaceChildren();
      review.disabled = !plan;
      if (!plan) return;
      const details=showDetails(selected);
      const columns=element('div','br-workbench');
      const result=element('section','br-result-preview');
      result.append(element('h3','br-heading','生まれる子'),profile(plan.species,plan.plus,1,plan.destination,projectedSlots(),selected));
      const traits=element('div');
      function updateTraits(){
        const panel=previewTraits();
        traits.replaceChildren(...(panel?[panel]:[]));
      }
      updateTraits();
      result.append(traits);
      columns.append(choices(preview,review),result);
      preview.append(columns);
      const custom=element('details','br-customize');
      custom.open=inheritOpen;
      custom.ontoggle=()=>{inheritOpen=custom.open;};
      const customization=element('summary','','継承スキル・継紋の鏡');
      const inheritanceTotal=element('small');
      customization.append(inheritanceTotal);
      custom.append(customization);
      if (dropped.length) custom.append(element('p','br-muted','前の選択から外れた系統　'+dropped.map(id=>skillName(id)).join('・')));
      const skillBox = element('section','br-inherit');
      const total = element('small'), heading = element('h3','br-heading','スキルの継承');
      heading.append(total); skillBox.append(heading);
      for (const [i, donor] of plan.parents.entries()) {
        const side=i?'B':'A', area=element('fieldset','br-donor');
        area.append(element('legend','','親'+side+'から渡す固有スキル'),
          element('p','br-muted',nameOf(story.roster.find(mon=>mon.uid===donor.uid))+'　継承率 '+donor.rate+'%'));
        if (!donor.uniqueIds.length) area.append(element('p','br-muted','渡せる固有スキルはありません。'));
        else for (const id of [null,...donor.uniqueIds]) {
          const label=element('label','br-skill'), radio=element('input');
          radio.type='radio';radio.name='breed-donor-'+side;radio.dataset.breedFrom=side;
          radio.value=id??'';radio.checked=from[i]===id;
          const text=element('span','',id?SKILLS[id].name:'渡さない');
          if(id){
            const points=donor.active.get(id);
            text.append(element('small','br-donor-info',Observation.skillCategory(story,SKILLS[id].category)+' · 親 '+points+' SP · 子への寄与 '+(points*donor.rate/100)+' SP'));
          }
          label.append(radio,text);area.append(label);
          radio.onchange=()=>{if(radio.checked){from[i]=id;refreshSkills();}};
        }
        skillBox.append(area);
      }
      const general = element('fieldset','br-donor');
      general.append(element('legend','','一般・秘伝スキル'));
      for (const [index,item] of plan.options.filter(row=>!SKILLS[row.id].unique).entries()) {
        const label = element('label','br-skill'), box = element('input');
        box.type='checkbox';box.dataset.breedSkill=knownSkill(item.id)?item.id:'choice-'+index;box.checked=chosen.includes(item.id);
        box.disabled=item.id===plan.native;
        label.append(box,element('span','',skillName(item.id)),
          element('small','',(item.id===plan.native?'先天':'')+
            (knownSkill(item.id)?(item.newly?'　秘伝解放':'')+skillPoints(item.id,item.points):'')));
        box.onchange=()=>{
          chosen=chosen.filter(id=>id!==item.id);
          if (box.checked) chosen.push(item.id);
          refreshSkills();
        };
        general.append(label);
      }
      skillBox.append(general);
      const summary=element('div','br-transfer-summary'); summary.id='breed-transfer-summary';summary.setAttribute('aria-live','polite');
      function refreshSkills(){
        const forecast=Breeding.transfer(plan,chosen,from);
        total.textContent=forecast.rows.length+(details?' / '+plan.capacity:'')+' 系統';
        inheritanceTotal.textContent=forecast.valid?total.textContent:'継承枠を超えています';
        summary.replaceChildren(element('strong','','生まれる子の系統　'+total.textContent));
        const list=element('ul');
        for (const row of forecast.rows) {
          const source=row.sources.length?' · '+row.sources.join('＋'):'';
          list.append(element('li','',skillName(row.id)+skillPoints(row.id,row.points)+source));
        }
        summary.append(list,element('p','br-muted','未使用SP '+forecast.free+'（基礎 '+Breeding.SP_RULES.initial+'・親の未使用分 '+forecast.freeCarry+'・選外の一般／秘伝 '+forecast.unusedCarry+'）'));
        if(!forecast.valid) summary.append(element('p','br-alert',details?
          (forecast.rows.length-plan.capacity)+' 系統超えています。継承する系統を減らしてください。':
          '継承できる系統数を超えています。継承する系統を減らしてください。'));
        review.disabled=!forecast.valid;
      }
      skillBox.append(summary);refreshSkills();custom.append(skillBox);
      if (story.bag.mirror>0 && plan.mirrorTraits.length) {
        const fields = element('div','br-mirror');
        const first = element('label','br-label','継紋の鏡　×'+story.bag.mirror);
        const opt = element('select','br-select'); opt.id = 'breed-swap-trait';
        opt.add(new Option('使わない',''));
        for (const id of plan.mirrorTraits) opt.add(new Option(TRAITS[id].name+'を継承',id));
        opt.value = trait;
        first.append(opt);
        const second = element('label','br-label','交換する子の特性');
        const slots = element('select','br-select'); slots.id = 'breed-swap-slot';
        SPECIES[plan.species].traits.slice(0,2).forEach((id,i)=>slots.add(new Option(details?TRAITS[id].name:'特性枠'+(i+1),String(i))));
        slots.value=String(slot);
        second.hidden=!trait;second.append(slots);
        opt.onchange=()=>{trait=opt.value;second.hidden=!trait;updateTraits();};
        slots.onchange=()=>{slot=Number(slots.value);updateTraits();};
        fields.append(first,second);custom.append(fields);
      }
      preview.append(custom);
    }

    function parentCard(mon, onSelect, options={}) {
      const def=SPECIES[mon.species];
      const detail=options.short?'＋'+mon.plus:[mon.nickname && def.name, def.family, '＋'+mon.plus].filter(Boolean).join(' · ');
      const card=MenuCards.member({uid:mon.uid,speciesId:mon.species,name:nameOf(mon),rank:RANKS[def.rank],
        size:SIZES[def.size],level:mon.lv,status:story.party.includes(mon.uid)?'編成中':'控え'},
        {image,onSelect,detail,compact:true,...options});
      card.classList.add('br-member-card');
      return card;
    }

    function selectParents(message='', focusIndex=null, scroll=0) {
      const body = page(), fields = element('div','br-parents');
      const ready = story.roster.filter(mon=>mon.lv>=10).length;
      if(!plan)body.append(element('p','br-instruction',ready<2
        ? 'Lv.10以上の仲間が2体必要です。現在 '+ready+' 体です。'
        : 'Lv.10以上の仲間を2体選んでください。'));
      if (message) {
        const feedback = element('p','br-alert',message); feedback.setAttribute('role','status');body.prepend(feedback);
      }
      const slots = parents.map((uid,i)=>{
        const section=element('section','br-parent-slot');
        const side=parentSide(i), mon=story.roster.find(row=>row.uid===uid);
        const openPicker=()=>{if(body.isConnected)pickParent(i);};
        const slot=mon ? parentCard(mon,openPicker,{short:true}) : element('button','br-parent-empty','仲間を選ぶ');
        if (!mon) {
          slot.type='button';
          slot.onclick=openPicker;
        }
        slot.id=i?'breed-parent-b':'breed-parent-a';
        slot.setAttribute('aria-label',mon?side+'を選び直す · '+nameOf(mon):side+'を選ぶ');
        section.append(element('h3','br-parent-title',side),slot);fields.append(section);return slot;
      });
      const preview=element('section','br-preview');preview.id='breed-preview';
      const tools=element('div','br-workshop-tools');
      const recommendations=element('button','br-recommend','おすすめ配合');
      recommendations.type='button';recommendations.id='breed-recommend';recommendations.disabled=ready<2;
      recommendations.onclick=()=>openRecommendations();
      const guide=element('button','br-history','特殊配合の手引き');
      guide.type='button';guide.id='breed-guide';
      guide.onclick=()=>BreedingGuide.open(story,{show,image,back:()=>selectParents()});
      tools.append(recommendations,guide);
      if (story.breedingHistory?.length) {
        const history=element('button','br-history','配合履歴');
        history.type='button';history.id='breed-history';history.onclick=()=>showHistory(0);tools.append(history);
      }
      body.append(fields,tools,preview);
      show('breed','継晶の工房',body,[{id:'breed-review',label:'配合を確認',primary:true,stay:true,
        run:()=>{if (plan && body.isConnected) confirm(body.parentElement.scrollTop);}},{label:'閉じる'}]);
      const review=document.getElementById('breed-review');
      prepare(preview,review);
      body.parentElement.scrollTop=scroll;
      if(focusIndex!==null)slots[focusIndex].focus({preventScroll:true});
    }

    async function findRecommendations(body) {
      const eligible=story.roster.filter(mon=>mon.lv>=10);
      const byResult=new Map();
      const pairKey=(a,b)=>a<=b?a+':'+b:b+':'+a;
      const specials=new Map();
      for(const [a,b,id] of RECIPES){
        if(!BreedingGuide.concealed(story,id) && statusOf(id).joined && BreedingGuide.knowsSpecial(story,a,b,id)){
          specials.set(pairKey(a,b),id);
        }
      }
      const snapshot=eligible.map(mon=>({
        mon, rank:SPECIES[mon.species].rank,
        total:Companions.inheritedStats(mon).reduce((a,b)=>a+b,0)
      }));
      let chunk=0;
      for(let i=0;i<snapshot.length;i++){
        for(let j=i+1;j<snapshot.length;j++){
          const {mon:a,rank:rankA,total:totalA}=snapshot[i];
          const {mon:b,rank:rankB,total:totalB}=snapshot[j];
          const {first,second}=BreedingRanks.resolve(a,b);
          const special=specials.get(pairKey(a.species,b.species));
          for(const id of special==null?[first,second]:[first,second,special]){
            const gain=SPECIES[id].rank-Math.max(rankA,rankB), total=totalA+totalB;
            const prior=byResult.get(id);
            if(!prior || gain>prior.gain || (gain===prior.gain && total>prior.total))byResult.set(id,{id,a,b,gain,total});
          }
          if(++chunk===2400){
            chunk=0;
            await new Promise(resolve=>setTimeout(resolve,0));
            if(!body.isConnected)return null;
          }
        }
      }
      return [...byResult.values()].sort((a,b)=>SPECIES[b.id].rank-SPECIES[a.id].rank ||
        b.gain-a.gain || b.total-a.total || SPECIES[a.id].name.localeCompare(SPECIES[b.id].name,'ja'));
    }

    function openRecommendations() {
      const body=page();
      const notice=element('p','br-muted','選べる組み合わせを確認中…');
      notice.setAttribute('role','status');
      body.append(notice);
      const back=()=>selectParents();
      show('breed-recommendations','おすすめ配合',body,[{id:'breed-recommend-back',label:'工房へ戻る',stay:true,run:back}],back);
      async function populate() {
        const entries=recommendState.entries ?? await findRecommendations(body);
        if(!entries || !body.isConnected)return;
        recommendState.entries=entries;
        const tools=element('div','br-recommend-filters');
        const searchLabel=element('label','br-label','親・子の名前');
        const search=element('input','br-select');
        search.type='search';search.id='breed-recommend-query';search.value=recommendState.query;
        searchLabel.append(search);
        const ranks=[...new Set(entries.map(row=>RANKS[SPECIES[row.id].rank]))];
        const rank=pickerSelect('子のランク','breed-recommend-rank',[['','すべて'],...ranks.map(value=>[value,value])],recommendState.rank);
        tools.append(searchLabel,rank.label);
        const navigation=element('nav','br-parent-pages');
        navigation.setAttribute('aria-label','おすすめ配合のページ');
        const previous=element('button','br-parent-action','前へ'), next=element('button','br-parent-action','次へ');
        const counter=element('span');
        previous.type=next.type='button';navigation.append(previous,counter,next);
        const list=element('div','br-recommend-list');
        const limit=12;
        function render() {
          const needle=indexName(recommendState.query);
          const filtered=entries.filter(row=>(!rank.select.value || RANKS[SPECIES[row.id].rank]===rank.select.value) &&
            (!needle || indexName([SPECIES[row.id].name,nameOf(row.a),nameOf(row.b)].join(' ')).includes(needle)));
          const pages=Math.max(1,Math.ceil(filtered.length/limit));
          recommendState.page=Math.max(0,Math.min(pages-1,recommendState.page));
          previous.disabled=recommendState.page===0;next.disabled=recommendState.page+1===pages;
          navigation.hidden=pages===1;counter.textContent=(recommendState.page+1)+' / '+pages;
          const start=recommendState.page*limit;
          const cards=filtered.slice(start,start+limit).map(({id,a,b})=>{
            const def=SPECIES[id];
            return MenuCards.member({speciesId:id,name:def.name,rank:RANKS[def.rank],size:SIZES[def.size],
              status:'素材 2/2 ・ 配合可'},{
              image,compact:true,detail:nameOf(a)+' × '+nameOf(b),
              onSelect:()=>{
                if(!body.isConnected || !Breeding.candidates(story,a.uid,b.uid))return;
                parents[0]=a.uid;parents[1]=b.uid;
                refreshCandidates(id);
                selectParents();
              }
            });
          });
          list.replaceChildren(...cards);
          if(!cards.length)list.append(element('p','br-muted','条件に合う組み合わせがありません。'));
        }
        const go=step=>{recommendState.page+=step;render();body.parentElement.scrollTop=0;};
        previous.onclick=()=>go(-1);next.onclick=()=>go(1);
        search.oninput=event=>{if(!event.isComposing){recommendState.query=search.value;recommendState.page=0;render();}};
        search.oncompositionend=()=>{recommendState.query=search.value;recommendState.page=0;render();};
        rank.select.onchange=()=>{recommendState.rank=rank.select.value;recommendState.page=0;render();};
        body.replaceChildren(navigation,tools,list);
        render();
      }
      void populate();
    }

    function pickParent(i,detailUid=null) {
      const body=page(), state=pickers[i];
      const current=parents[i], other=parents[1-i];
      const eligible=story.roster.filter(mon=>mon.lv>=10 && mon.uid!==other);
      const inParty=new Set(story.party);
      const searchable=eligible.map(mon=>{
        const def=SPECIES[mon.species];
        return {mon,def,text:indexName([nameOf(mon),def.name,def.family,RANKS[def.rank]+'ランク',SIZES[def.size]+'サイズ'].join(' '))};
      });
      const byLabel=(a,b)=>a.localeCompare(b,'ja');
      const families=[...new Set(searchable.map(row=>row.def.family))].sort(byLabel);
      const levels=[...new Set(eligible.map(mon=>mon.lv))].filter(lv=>lv>10).sort((a,b)=>a-b);
      const back=()=>selectParents('',i);
      function setParent(uid,openBody=body) {
        if(!openBody.isConnected) return;
        if(uid && !story.roster.some(mon=>mon.uid===uid && mon.lv>=10 && uid!==parents[1-i])) return;
        if(parents[i]!==uid){parents[i]=uid;refreshCandidates();}
        if(uid && !parents[1-i]) pickParent(1-i);
        else back();
      }

      function parentDetails(mon) {
        if(!body.isConnected)return;
        state.scroll=body.parentElement.scrollTop;
        const detail=page(), member=Companions.details(mon);
        const identity=element('div','br-profile');
        const portrait=image(mon.species);portrait.alt='';portrait.draggable=false;
        const copy=element('div');
        copy.append(element('strong','',member.name),
          element('span','',member.rank+'ランク ・ '+member.size+'サイズ ・ Lv.'+member.level+' ・ ＋'+member.plus),
          element('span','',member.family+' ・ '+(inParty.has(mon.uid)?'編成中':'控え')));
        identity.append(portrait,copy);
        detail.append(identity,traitPanel(member.traits.map(trait=>trait.id)),
          element('h3','br-heading','継承元のスキル'));
        const skills=element('ul','br-parent-skills');
        for(const school of member.skills)skills.append(element('li','',school.name+'　'+school.points+' SP'));
        detail.append(skills);
        const returnPicker=()=>pickParent(i,mon.uid);
        show('breed-parent-detail',parentSide(i)+'の候補',detail,[
          {id:'breed-parent-info-back',label:'候補一覧へ',stay:true,run:returnPicker},
          {id:'breed-parent-info-select',label:'この仲間を選ぶ',primary:true,stay:true,run:()=>setParent(mon.uid,detail)}
        ],returnPicker);
      }

      const toolbar=element('div','br-parent-toolbar');
      const searchLabel=element('label','br-label','仲間を探す'), search=element('input','br-select');
      search.type='search';search.id='breed-parent-query';search.placeholder='名前・系統・ランク';search.autocomplete='off';search.value=state.query;
      searchLabel.append(search);
      const filterGroup=element('details','br-parent-filters');
      const filterTitle=element('summary','','絞り込み'), filters=element('div','br-parent-filter-grid');
      const all=['','すべて'];
      const definitions=[['rank','ランク',[all,...Observation.visibleRanks(story).map(rank=>[rank,rank])]],
        ['size','サイズ',[all,...SIZES.map(size=>[size,size])]],
        ['family','系統',[all,...families.map(name=>[name,name])]],
        ['level','レベル',[['','Lv.10以上'],...levels.map(lv=>[String(lv),'Lv.'+lv+'以上'])]],
        ['party','所属',[all,['active','編成中'],['reserve','控え']]]];
      const fields=new Map();
      for(const [key,title,choices] of definitions){
        if(!choices.some(([value])=>value===state[key]))state[key]='';
        const control=pickerSelect(title,'breed-parent-filter-'+key,choices,state[key]);
        control.select.onchange=()=>{state[key]=control.select.value;state.page=0;render();};
        fields.set(key,control.select);filters.append(control.label);
      }
      const clear=element('button','br-parent-action','絞り込みを解除');clear.type='button';
      clear.onclick=()=>{
        state.query='';state.page=0;search.value='';
        for(const [key,select] of fields){state[key]='';select.value='';}
        render();search.focus({preventScroll:true});
      };
      filterGroup.open=state.expanded;
      filterGroup.ontoggle=()=>{state.expanded=filterGroup.open;};
      filterGroup.append(filterTitle,filters,clear);
      const order=pickerSelect('並べ替え','breed-parent-sort',parentSorts,state.sort);
      order.select.onchange=()=>{state.sort=order.select.value;state.page=0;render();};
      const status=element('p','br-parent-count');status.setAttribute('role','status');
      const inputs=element('div','br-parent-inputs');
      const meta=element('div','br-parent-order');
      inputs.append(searchLabel,order.label);
      meta.append(filterGroup,status);
      toolbar.append(inputs,meta);
      const list=MenuCards.group(parentSide(i)+'の候補');list.classList.add('br-parent-results');
      const paging=element('nav','br-parent-pages');paging.setAttribute('aria-label','親候補のページ');
      const prev=element('button','br-parent-action','前へ'), next=element('button','br-parent-action','次へ');
      prev.type=next.type='button';
      const pageStatus=element('span');paging.append(prev,pageStatus,next);
      function paginate(step) {
        state.page+=step;
        render();
        body.parentElement.scrollTop=0;
      }
      prev.id='breed-parent-prev';next.id='breed-parent-next';
      prev.onclick=()=>paginate(-1);
      next.onclick=()=>paginate(1);
      search.oninput=event=>{
        if(event.isComposing)return;
        state.query=search.value;state.page=0;render();
      };
      search.oncompositionend=()=>{state.query=search.value;state.page=0;render();};

      function render() {
        const query=indexName(state.query).split(/\s+/).filter(Boolean);
        const matches=searchable.filter(({mon,def,text})=>
          (!state.rank || RANKS[def.rank]===state.rank) && (!state.size || SIZES[def.size]===state.size) &&
          (!state.family || def.family===state.family) &&
          (!state.level || mon.lv>=Number(state.level)) &&
          (!state.party || inParty.has(mon.uid)===(state.party==='active')) && query.every(term=>text.includes(term)));
        const compare=parentOrders[state.sort];
        if(compare)matches.sort((a,b)=>compare(a.mon,b.mon)||a.mon.uid-b.mon.uid);
        const last=Math.max(1,Math.ceil(matches.length/parentPageSize));
        state.page=Math.min(last-1,Math.max(0,state.page));
        const start=state.page*parentPageSize;
        const count=definitions.filter(([key])=>state[key]).length;
        filterTitle.textContent=count ? '絞り込み · '+count+'件適用中' : '絞り込み';
        clear.disabled=!count && !query.length;
        status.textContent=matches.length ? (start+1)+'–'+Math.min(matches.length,start+parentPageSize)+' / '+matches.length+'体' : '0体';
        list.replaceChildren(...matches.slice(start,start+parentPageSize).map(({mon})=>{
          const card=element('div','br-picker-card');
          const detail=element('button','br-card-detail','詳細');
          detail.type='button';
          detail.dataset.breedParentDetail=mon.uid;
          detail.setAttribute('aria-label',nameOf(mon)+'の詳細');
          detail.onclick=()=>parentDetails(mon);
          card.append(parentCard(mon,()=>setParent(mon.uid),{selected:current===mon.uid}),detail);
          return card;
        }));
        if(!matches.length)list.append(element('p','br-muted',eligible.length?'条件に合う仲間がいません。':'選べるLv.10以上の仲間がいません。'));
        paging.hidden=last<2;
        pageStatus.textContent=(state.page+1)+' / '+last;
        prev.disabled=state.page===0;next.disabled=state.page+1===last;
      }
      body.append(paging,toolbar,list);render();
      const actions=[{id:'breed-parent-back',label:'戻る',stay:true,run:back}];
      if(current)actions.push({id:'breed-parent-remove',label:'この親を外す',stay:true,run:()=>setParent(0)});
      show('breed-parent-picker',parentSide(i)+'を選ぶ',body,actions,back);
      if(detailUid!==null) {
        body.parentElement.scrollTop=state.scroll;
        body.querySelector('[data-breed-parent-detail="'+detailUid+'"]')?.focus({preventScroll:true});
      }
    }

    function confirm(scroll) {
      const [a,b]=parents.map(uid=>story.roster.find(mon=>mon.uid===uid));
      if(!a||!b||!plan)return;
      const forecast=Breeding.transfer(plan,chosen,from);
      if(!forecast?.valid)return;
      const expectedChildUid=story.nextUid,expectedQuote=Breeding.quote(plan,forecast);
      const body=page();
      body.append(routeTags(visibleTags(selected),bodySide),profile(plan.species,plan.plus,1,plan.destination,projectedSlots(),selected));
      const traits=previewTraits();
      if(traits)body.append(traits);
      body.append(
        element('p','br-warning',nameOf(a)+'（#'+a.uid+'）と'+nameOf(b)+'（#'+b.uid+'）は配合後、手元からいなくなります。'),
        element('p','br-confirm-skills','子の系統　'+forecast.rows.map(r=>skillName(r.id)+skillPoints(r.id,r.points)).join('・')),
        element('p','br-muted','未使用SP '+forecast.free+'　／　'+forecast.rows.length+
          (showDetails(selected)?' / '+plan.capacity:'')+' 系統'));
      if(trait)body.append(element('p','br-muted','継紋の鏡を1個使い、'+TRAITS[trait].name+'を継承します。'));
      let submitted=false;
      const back=()=>selectParents('',null,scroll);
      show('breed-confirm','この両親で配合しますか？',body,[
        {id:'breed-cancel',label:'選び直す',stay:true,run:back},
        {id:'breed-execute',label:'配合する',primary:true,stay:true,run:()=>{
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
          const child=Breeding.execute(story,...parents,{selection:{id:selected.id,body:bodySide},skills:[...chosen],from:[...from],expectedChildUid,expectedQuote,...(trait?{swap:{slot,trait}}:{})});
          if(!child){
            reset();
            selectParents('親や継承条件が変わりました。もう一度選んでください。');
            return;
          }
          save();
          result(child);
        }}
      ],back);
      document.getElementById('breed-cancel').focus({preventScroll:true});
    }

    function result(child) {
      statusOf=MonsterStatus.read(story);
      const body=page();body.dataset.breedChild=child.uid;
      const destination=story.party.includes(child.uid)?'パーティー':'控え';
      const details=profile(child.species,child.plus,child.lv,destination,Companions.partySlots(story));
      const art=details.querySelector('img');
      if(art){
        const stage=element('div','br-result-portrait');
        stage.append(art);body.append(stage);
        window.MonsterCeremonyArt.watch(stage,art,child.species);
      }
      body.append(routeTags(selected.tags,bodySide),details,
        element('p','br-confirm-skills','継承スキル　'+child.skills.map(row=>SKILLS[row.id].name).join('・')));
      show('breed-done','新しい仲間が生まれた！',body,[{id:'breed-done',label:'工房を出る',primary:true},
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
    selectParents();
  }
  return Object.freeze({open});
})();
