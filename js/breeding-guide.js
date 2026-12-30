// The recipe book and the workshop share the existing special-route permissions.
window.BreedingGuide = (() => {
  'use strict';
  const {SPECIES, RANKS, SIZES, RECIPES} = BattleData;
  const unknown = '？？？？';
  const specialParents = new Map();
  for (const [a,b,child] of RECIPES) {
    if (!specialParents.has(a)) specialParents.set(a,[]);
    if (!specialParents.has(b)) specialParents.set(b,[]);
    specialParents.get(a).push({partner:b,child});
    if(a!==b)specialParents.get(b).push({partner:a,child});
  }
  function concealed(story, species) {
    const rank=SPECIES[species].rank;
    return rank===RANKS.indexOf('★') && !Observation.hasOwned(story,species);
  }
  function rankText(story, species) {
    const rank=SPECIES[species].rank;
    return Observation.hasOwned(story,species)?RANKS[rank]+'ランク':'';
  }
  function hintRegistry(definitions) {
    const rules=new Map();
    for(const rule of definitions) {
      if(!/^h[1-9][0-9]{0,7}$/.test(rule?.key) || rules.has(rule.key) ||
          !specialParents.get(rule.anchor)?.some(entry=>entry.partner===rule.partner && entry.child===rule.child) ||
          (rule.revealPartner!==true && rule.revealChild!==true))continue;
      rules.set(rule.key,{anchor:rule.anchor,partner:rule.partner,child:rule.child,
        revealPartner:rule.revealPartner===true,revealChild:rule.revealChild===true});
    }
    function restoreHints(raw) {
      const earned=Array.isArray(raw?.recipeClues)?[...new Set(raw.recipeClues.filter(key=>rules.has(key)||SpecialBreedingRecipes.oldHint(key)))]:[];
      return earned.length?{recipeClues:earned}:{};
    }
    function parts(story,anchor,partner,child) {
      if(!Array.isArray(story.recipeClues))return null;
      let material=false,result=false;
      for(const key of story.recipeClues) {
        const rule=rules.get(key);
        if(!rule || rule.anchor!==anchor || rule.partner!==partner || rule.child!==child)continue;
        material ||= rule.revealPartner;
        result ||= rule.revealChild;
      }
      return material || result?{partner:material,child:result}:null;
    }
    return Object.freeze({restoreHints,parts});
  }

  // Parent IDs determine stable, directional keys, independent of recipe list order.
  const clueKey=(anchor,partner)=>'h'+(anchor*10000+partner);
  const validClueRecipes=RECIPES.filter(([a,b,child])=>!SPECIES[child]?.finalBook && SPECIES[a] && SPECIES[b] && SPECIES[child]);
  const clues=hintRegistry(validClueRecipes.flatMap(([a,b,child])=>{
    const rule=(anchor,partner)=>({key:clueKey(anchor,partner),anchor,partner,child,revealPartner:true});
    return a===b?[rule(a,b)]:[rule(a,b),rule(b,a)];
  }));

  function availableClues(story,itemId) {
    if(!story?.flags?.audienceComplete || !Object.hasOwn(RecipeClueItems,itemId))return [];
    const {minRank,maxRank}=RecipeClueItems[itemId];
    const completed=SpecialBreedingRecipes.completedRecipes(story);
    // A present parent starts the lead. An acquired partner is already named
    // in the guide, even after it leaves the roster.
    const owned=Observation.ownedIds(story);
    const held=new Set((story.roster ?? []).map(mon=>mon.species));
    const discovered=new Set(story.discoveredSpecialRecipes ?? []);
    const earned=new Set(story.recipeClues ?? []);
    return validClueRecipes.flatMap(([a,b,child])=>{
      const rank=SPECIES[child].rank;
      const recipe=a<=b?a+':'+b+':'+child:b+':'+a+':'+child;
      if(rank<minRank || rank>maxRank || completed.has(recipe) || discovered.has(recipe) ||
        earned.has(clueKey(a,b)) || earned.has(clueKey(b,a)))return [];
      if(held.has(a)===held.has(b))return [];
      const [anchor,partner]=held.has(a)?[a,b]:[b,a];
      return owned.has(partner)?[]:[{key:clueKey(anchor,partner),anchor,partner}];
    });
  }

  const clueCandidates=(story,itemId)=>availableClues(story,itemId).map(rule=>rule.key);
  function clueStatus(story,itemId) {
    if(!Object.hasOwn(RecipeClueItems,itemId) || !(story?.bag?.[itemId]>0))
      return {ok:false,message:'道具の所持数を確認してください。'};
    return availableClues(story,itemId).length ? {ok:true} :
      {ok:false,message:'記録できる手がかりがありません。'};
  }

  function useClue(story,itemId,random=Math.random) {
    if(!Object.hasOwn(RecipeClueItems,itemId) || !(story?.bag?.[itemId]>0))
      return {ok:false,message:'道具の所持数を確認してください。'};
    const choices=availableClues(story,itemId);
    if(!choices.length)return {ok:false,message:'記録できる手がかりがありません。'};
    const roll=random();
    if(!Number.isFinite(roll) || roll<0 || roll>=1)return {ok:false,message:'手がかりを選べませんでした。'};
    const {key,anchor,partner}=choices[Math.floor(roll*choices.length)];
    (story.recipeClues ??= []).push(key);
    story.bag[itemId]--;
    return {ok:true,message:SPECIES[anchor].name+'と'+SPECIES[partner].name+'を組み合わせる手がかりを、特殊配合の手引きに記録した。'};
  }

  function knowsSpecial(story,a,b,child,earnedHint=clues.parts) {
    if(!BattleData.recipeAllowed(story,child))return false;
    if(!specialParents.get(a)?.some(entry=>entry.partner===b && entry.child===child))return false;
    if(story.owned?.includes(child) || story.roster?.some(mon=>mon.species===child))return true;
    const recorded=SpecialBreedingRecipes.completedRecipes(story).has(a<=b?a+':'+b+':'+child:b+':'+a+':'+child);
    return Boolean(recorded || earnedHint(story,a,b,child)?.child===true ||
      (a!==b && earnedHint(story,b,a,child)?.child===true));
  }

  function element(tag,css,text) {
    const node=document.createElement(tag);
    if(css)node.className=css;
    if(text!=null)node.textContent=text;
    return node;
  }

  const title='特殊配合の手引き';
  const stateLabels={discovered:'発見済み',paired:'素材がそろった',hint:'手がかり',completed:'作成済み'};
  const priority=recipe=>recipe.ready?0:recipe.state==='completed'?2:1;
  const displayName=id=>id===null?unknown:SPECIES[id].name;
  const searchKey=value=>value.normalize('NFKC').toLocaleLowerCase('ja').trim()
    .replace(/[ぁ-ゖ]/g,kana=>String.fromCharCode(kana.charCodeAt(0)+0x60));
  // Size the page from the space left under the current filters. Keep the
  // first visible recipe on screen across a resize or a trip to its detail.
  function fitPages(panel,resize){
    let previous=0;
    const fit=()=>{
      if(!panel.isConnected){observer.disconnect();return}
      const modal=panel.closest('dialog');
      const room=Math.max(0,parseFloat(getComputedStyle(modal).maxHeight)-modal.offsetHeight);
      const height=panel.clientHeight+room;
      if(!panel.clientHeight)return;
      const small=innerHeight<=630;
      const reserve=(small?30:36)+5;
      const row=panel.classList.contains('br-guide-picker-list')?(small?46:54):
        (small?57:panel.clientWidth<330?66:62);
      const size=Math.max(1,Math.floor((height-reserve+5)/(row+5)));
      if(previous!==size){
        panel.style.setProperty('--guide-size',size);
        previous=size;
        resize(size);
      }
    };
    const observer=new ResizeObserver(fit);
    observer.observe(panel);
    fit();
  }

  function catalogueImage(id) { return MonsterArt.image(id); }

  function open(story,{show,back,image=catalogueImage,earnedHint=clues.parts}) {
    if(!story || typeof show!=='function')return;
    const orderedNames=new Intl.Collator('ja');
    let selectedTab='all';
    let focusedRecipe=null;
    let selectedMaterial=null;
    let recipePage=0, recipeScroll=0, clueQuery='', pageSize=4;
    const pickerState={query:'',rank:'',page:0,size:4};

    function portrait(id, visible=true) {
      const frame=element('span','br-guide-portrait');
      frame.setAttribute('aria-hidden','true');
      const sprite=id===null || !visible?null:image(id);
      if(sprite){
        sprite.alt='';
        sprite.loading='lazy';
        sprite.draggable=false;
        frame.append(sprite);
      }else if(id===null || !visible){
        frame.append(element('span','br-guide-question','？'));
      }
      return frame;
    }

    function entries(recipes) {
      const byChild=new Map();
      const result=[];
      for(const recipe of recipes){
        let entry=recipe.child===null?null:byChild.get(recipe.child);
        if(!entry){
          entry={child:recipe.child,rank:recipe.rank,routes:[]};
          result.push(entry);
          if(recipe.child!==null)byChild.set(recipe.child,entry);
        }
        entry.routes.push(recipe);
      }
      for(const entry of result)entry.routes.sort((a,b)=>priority(a)-priority(b));
      return result.sort((a,b)=>priority(a.routes[0])-priority(b.routes[0]) ||
        orderedNames.compare(cardName(a),cardName(b)));
    }

    function cardName(entry) {
      return entry.child!==null?displayName(entry.child):
        entry.routes[0].materials.map(material=>displayName(material.species)).join(' ＋ ');
    }

    function cardPortrait(entry) {
      return entry.rank!==null ? entry.child :
        entry.routes[0].materials.find(m=>m.species!==null && !m.nameOnly)?.species ?? null;
    }

    function pill({state,ready}) {
      const label=element('span','br-guide-state',ready && state!=='completed'?'作成可能':stateLabels[state]);
      label.dataset.guideState=state;
      if(ready)label.dataset.guideReady='';
      return label;
    }

    function materialRow(material) {
      const {species:id,count,required,locked=0}=material;
      const state=id===null?'hidden':count-locked>=required?'held':count?'partial':'missing';
      const row=element('li','br-guide-material');
      row.dataset.guideMaterial=state;
      if(id!==null)row.dataset.guideSpecies=id;
      const label=state==='hidden'?'未公開':state==='missing'?'未所持':
        locked===count?'保護中 ×'+count:locked?'所持'+count+'・保護'+locked:
        state==='partial'?count+' / '+required+'体':count===1?'所持中':'所持中 ×'+count;
      row.append(portrait(id,!material.nameOnly),element('strong','',displayName(id)),element('span','br-guide-stock',label));
      return row;
    }

    function renderDetail(entry,index=0) {
      const body=element('div','ep-view jr-page br-page br-guide-page');
      const result=element('header','br-guide-completed');
      const copy=element('div');
      const name=element('h3','',displayName(entry.child));
      if(entry.rank!==null)name.dataset.guideChild=entry.child;
      const caption=entry.rank!==null ? RANKS[entry.rank]+'ランク · '+SIZES[SPECIES[entry.child].size]+'サイズ' :
        entry.child===null?'完成先は未公開':'遭遇済み・未加入';
      copy.append(element('span','br-guide-label',caption),name);
      result.append(portrait(entry.child,entry.rank!==null),copy);
      body.append(result,element('h3','br-guide-material-title','必要な素材'));
      const routes=element('ul','br-guide-routes');
      if(entry.routes.length>1)body.append(pager(index,entry.routes.length,step=>renderDetail(entry,index+step)));
      for(const recipe of entry.routes.slice(index,index+1)){
        const route=element('li','br-guide-route');
        route.dataset.guideRoute='';
        const materials=element('ul','br-guide-materials');
        for(const material of recipe.materials)materials.append(materialRow(material));
        if(recipe.volume)route.append(element('strong','star-progress',recipe.volume));route.append(pill(recipe),materials);
        routes.append(route);
      }
      body.append(routes);
      const previous=()=>renderList(true);
      show('breed-guide-detail',title,body,[{id:'guide-list-back',label:'一覧に戻る',stay:true,run:previous}],previous);
    }

    function pager(page,total,turn,forMaterial=false) {
      const controls=element('div','br-guide-pager');
      const previous=element('button','br-guide-page-turn','前へ');
      const next=element('button','br-guide-page-turn','次へ');
      const indicator=element('span','',`${page+1} / ${total} ページ`);
      indicator.setAttribute('aria-live','polite');
      for(const [button,direction] of [[previous,-1],[next,1]]){
        button.type='button';
        button.dataset[forMaterial?'guideMaterialPage':'guideRecipePage']=String(direction);
        button.disabled=page+direction<0 || page+direction>=total;
        button.onclick=()=>turn(direction);
      }
      controls.append(previous,indicator,next);
      return controls;
    }

    function renderRank(panel,recipes,body) {
      const groups=entries(recipes);
      panel.replaceChildren();panel.scrollTop=0;
      const pages=Math.max(1,Math.ceil(groups.length/pageSize));
      recipePage=Math.min(pages-1,recipePage);
      body.classList.toggle('br-compact',groups.length<pageSize);
      if(pages>1)panel.append(pager(recipePage,pages,direction=>{
        recipePage+=direction;
        focusedRecipe=null;
        renderRank(panel,recipes,body);
        body.parentElement?.scrollTo(0,0);
        (panel.querySelector('[data-guide-recipe-page="'+direction+'"]:not(:disabled)') ||
          panel.querySelector('[data-guide-recipe-page]:not(:disabled)'))?.focus({preventScroll:true});
      }));
      if(!groups.length){
        const empty=element('p','br-guide-empty','表示できる特殊配合はありません');
        empty.dataset.guideEmpty='';
        panel.append(empty);
      }else{
        const list=element('ul','br-guide-list');
        const start=recipePage*pageSize;
        for(const [index,entry] of groups.slice(start,start+pageSize).entries()){
          const item=element('li');
          const card=element('button','br-guide-card');
          card.type='button';
          card.dataset.guideRecipe=start+index;
          if(entry.rank!==null)card.dataset.guideChild=entry.child;
          const text=element('span','br-guide-card-copy');
          text.append(element('strong','',cardName(entry)));
          const meta=element('span','br-guide-card-meta');
          if(entry.routes[0].volume)meta.append(element('span','star-progress',entry.routes[0].volume));meta.append(pill(entry.routes[0]));
          if(entry.child===null)meta.append(element('span','br-guide-label','完成 '+unknown));
          else if(entry.rank===null)meta.append(element('span','br-guide-label','遭遇済み・未加入'));
          else meta.append(element('span','br-guide-label',RANKS[entry.rank]+'ランク'));
          text.append(meta);
          const chevron=element('span','br-guide-chevron','›');
          chevron.setAttribute('aria-hidden','true');
          card.append(portrait(cardPortrait(entry)),text,chevron);
          card.onclick=()=>{
            focusedRecipe=start+index;
            recipeScroll=body.parentElement?.scrollTop ?? 0;
            renderDetail(entry);
          };
          item.append(card);
          list.append(item);
        }
        panel.append(list);
      }
    }

    function heldMaterials() {
      const held=new Map();
      for(const {species} of story.roster ?? []){
        if(SPECIES[species])held.set(species,(held.get(species) ?? 0)+1);
      }
      return [...held].sort(([a],[b])=>orderedNames.compare(displayName(a),displayName(b)));
    }

    function materialPicker() {
      const held=heldMaterials();
      const body=element('div','ep-view jr-page br-page br-guide-page br-guide-picker');
      const toolbar=element('div','br-guide-picker-tools');
      const search=element('input','br-guide-search');
      search.type='search';
      search.placeholder='素材の名前';
      search.setAttribute('aria-label','所持素材の名前で検索');
      search.value=pickerState.query;
      const ranks=new Set(held.map(([id])=>SPECIES[id].rank));
      const choices=[['','全ランク']];
      for(const [index,name] of RANKS.entries()){
        if(ranks.has(index))choices.push([String(index),name+'ランク']);
      }
      if(pickerState.rank && !ranks.has(Number(pickerState.rank)))pickerState.rank='';
      const rankFilter=WhistleRoster.chooser('素材のランク',choices,pickerState.rank,value=>{
        pickerState.rank=value;
        pickerState.page=0;
        update();
      },{columns:2});
      rankFilter.classList.add('br-select');
      toolbar.append(search,rankFilter);
      const list=element('div','br-guide-picker-list');
      body.append(toolbar,list);
      const previous=()=>renderList(true);
      show('breed-guide-materials','所持素材を選ぶ',body,
        [{id:'guide-material-back',label:'一覧に戻る',stay:true,run:previous}],previous);

      function update() {
        const terms=searchKey(pickerState.query).split(/\s+/u).filter(Boolean);
        const hits=held.filter(([id])=> (pickerState.rank==='' || SPECIES[id].rank===Number(pickerState.rank)) &&
          terms.every(term=>searchKey(displayName(id)).includes(term)));
        const pageSize=pickerState.size;
        const pages=Math.max(1,Math.ceil(hits.length/pageSize));
        const page=Math.min(pickerState.page,pages-1);
        pickerState.page=page;
        body.classList.toggle('br-compact',hits.length<pageSize);
        list.replaceChildren();list.scrollTop=0;
        if(!hits.length){
          list.append(element('p','br-guide-empty','条件に合う所持素材がありません'));
          return;
        }
        if(pages>1)list.append(pager(page,pages,direction=>{
          pickerState.page+=direction;
          update();
          (list.querySelector('[data-guide-material-page="'+direction+'"]:not(:disabled)') ||
            list.querySelector('[data-guide-material-page]:not(:disabled)'))?.focus({preventScroll:true});
        },true));
        const grid=element('div','br-guide-picker-grid');
        for(const [id,count] of hits.slice(page*pageSize,(page+1)*pageSize)){
          const def=SPECIES[id];
          const card=element('button','br-guide-card br-guide-picker-card');
          card.type='button';
          card.dataset.guideFilterId=id;
          card.setAttribute('aria-pressed',String(id===selectedMaterial));
          const copy=element('span','br-guide-card-copy');
          copy.append(element('strong','',displayName(id)),element('small','br-guide-label',
            RANKS[def.rank]+' · '+SIZES[def.size]+' · 所持 '+count+'体'));
          card.append(portrait(id),copy);
          card.onclick=()=>{
            selectedMaterial=id;
            resetRecipeView();
            renderList();
          };
          grid.append(card);
        }
        list.append(grid);
      }
      function applyQuery(){
        pickerState.query=search.value;
        pickerState.page=0;
        update();
      }
      search.addEventListener('input',event=>{if(!event.isComposing)applyQuery();});
      search.addEventListener('compositionend',applyQuery);
      fitPages(list,size=>{
        pickerState.page=Math.floor(pickerState.page*pickerState.size/size);
        pickerState.size=size;
        update();
      });
    }

    function resetRecipeView(){
      if(selectedTab!=='clues')selectedTab='all';
      recipePage=0;
      recipeScroll=0;
      focusedRecipe=null;
    }

    function renderList(restorePosition=false) {
      const body=element('div','ep-view jr-page br-page br-guide-page');
      if((story.roster ?? []).length){
        const tools=element('div','br-guide-material-filter');
        const choose=element('button','br-guide-page-turn',selectedMaterial===null?
          '所持素材で絞る':displayName(selectedMaterial)+'で絞り込み中');
        choose.type='button';
        choose.dataset.guidePickMaterial='';
        choose.onclick=()=>{
          recipeScroll=body.parentElement?.scrollTop ?? 0;
          materialPicker();
        };
        tools.append(choose);
        if(selectedMaterial!==null){
          const clear=element('button','br-guide-page-turn','解除');
          clear.type='button';
          clear.onclick=()=>{
            selectedMaterial=null;
            resetRecipeView();
            renderList();
          };
          tools.append(clear);
        }
        body.append(tools);
      }
      const recipes=SpecialBreedingRecipes.rows(story,earnedHint).filter(recipe=>selectedMaterial===null ||
        recipe.materials.some(material=>material.species===selectedMaterial));
      const ranks=new Set(recipes.map(recipe=>recipe.rank));
      const groups=[{name:'すべて',rank:'all'},...RANKS.flatMap((name,rank)=>ranks.has(rank)?[{name,rank}]:[])];
      if(ranks.has(null)||selectedTab==='clues')groups.push({name:'手がかり',rank:null});
      let fit;
      if(groups.length>1)fit=renderTabs(body,recipes,groups);
      else {
        body.classList.add('br-compact');
        body.append(element('p','br-guide-empty',selectedMaterial===null?
        '仲間にした種が増えると、配合の手がかりが見つかります。':'この魔物を素材とする記録はありません。'));
      }
      const footer=back?{id:'guide-back',label:'戻る',stay:true,run:back}:{label:'閉じる'};
      show('breed-guide',title,body,[footer],back);
      fit?.();
      if(restorePosition)body.parentElement?.scrollTo(0,recipeScroll);
      if(restorePosition && focusedRecipe!==null){
        body.querySelector('[data-guide-recipe="'+focusedRecipe+'"]')?.focus({preventScroll:true});
      }
    }

    function renderTabs(body,recipes,groups) {
      const bar=element('div','br-guide-tabs');
      bar.setAttribute('role','tablist');
      bar.setAttribute('aria-label','記録済みの特殊配合の分類');
      const panel=element('div','br-guide-results');
      panel.id='br-guide-results';
      panel.setAttribute('role','tabpanel');
      panel.tabIndex=0;
      let active=0;
      const tabs=groups.map(({name,rank},index)=>{
        const tab=element('button','br-guide-tab',name);
        tab.type='button';
        tab.id='br-guide-tab-'+index;
        if(rank===null)tab.dataset.guideClues='';
        else if(rank==='all')tab.dataset.guideAll='';
        else tab.dataset.guideRank=name;
        tab.setAttribute('role','tab');
        tab.setAttribute('aria-label',typeof rank==='number' ? name+'ランク' : name);
        tab.setAttribute('aria-controls',panel.id);
        tab.onclick=()=>selectTab(index,true);
        return tab;
      });
      const tools=element('div','br-clue-tools');
      const search=element('input','br-guide-search'),clear=element('button','br-guide-page-turn','クリア');
      search.type='search';search.placeholder='素材の名前で検索';
      search.setAttribute('aria-label',search.placeholder);search.value=clueQuery;
      clear.type='button';tools.append(search,clear);
      const visible=recipes.filter(r=>r.rank===null);
      function drawClues(){
        const term=searchKey(clueQuery);
        const hits=term?visible.filter(r=>r.materials.some(m=>m.species!==null &&
          searchKey(displayName(m.species)).includes(term))):visible;
        renderRank(panel,hits,body);
      }
      function update(){
        if(selectedTab!=='clues'||clueQuery===search.value)return;
        clueQuery=search.value;recipePage=recipeScroll=0;focusedRecipe=null;
        drawClues();
      }
      search.oninput=e=>{if(!e.isComposing)update();};
      search.addEventListener('compositionend',update);
      clear.onclick=()=>{search.value='';update();search.focus({preventScroll:true});};
      function selectTab(index,changed=false){
        active=index;
        const {rank}=groups[index];
        selectedTab=rank===null ? 'clues' : rank;
        if(changed){
          focusedRecipe=null;
          recipePage=0;
          body.parentElement?.scrollTo(0,0);
        }
        tabs.forEach((tab,i)=>{
          tab.setAttribute('aria-selected',String(i===index));
          tab.tabIndex=i===index?0:-1;
        });
        panel.setAttribute('aria-labelledby',tabs[index].id);
        tools.hidden=rank!==null;
        if(rank===null){drawClues();return;}
        renderRank(panel,rank==='all'?recipes:recipes.filter(recipe=>recipe.rank===rank),body);
      }
      bar.onkeydown=event=>{
        const current=tabs.indexOf(event.target);
        if(current<0)return;
        const direction={ArrowLeft:-1,ArrowRight:1}[event.key];
        const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:
          direction?(current+direction+tabs.length)%tabs.length:null;
        if(next===null)return;
        event.preventDefault();
        event.stopPropagation();
        selectTab(next,true);
        tabs[next].focus({preventScroll:true});
      };
      // Give the long labels two cells. Avoid a third line for a full catalogue.
      const cells=tabs.length+1+Number(groups.some(g=>g.rank===null));
      bar.style.setProperty('--guide-cols',cells<=7?cells:Math.ceil(cells/2));
      bar.append(...tabs);
      body.append(bar,tools,panel);
      const selected=groups.findIndex(({rank})=>selectedTab===(rank===null?'clues':rank));
      selectTab(Math.max(0,selected));
      return ()=>fitPages(panel,size=>{
        if(size===pageSize)return;
        const first=focusedRecipe??recipePage*pageSize;
        pageSize=size;
        recipePage=Math.floor(first/size);
        selectTab(active);
        if(focusedRecipe!==null)panel.querySelector('[data-guide-recipe="'+focusedRecipe+'"]')?.focus({preventScroll:true});
      });
    }

    renderList();
  }
  return Object.freeze({open,concealed,rankText,knowsSpecial,hintRegistry,
    clueCandidates,clueStatus,useClue,restoreHints:clues.restoreHints});
})();
