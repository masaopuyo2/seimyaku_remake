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
      const earned=Array.isArray(raw?.recipeClues)?[...new Set(raw.recipeClues.filter(key=>rules.has(key)))]:[];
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
  const validClueRecipes=RECIPES.filter(([a,b,child])=>SPECIES[a] && SPECIES[b] && SPECIES[child]);
  const clues=hintRegistry(validClueRecipes.flatMap(([a,b,child])=>{
    const rule=(anchor,partner)=>({key:clueKey(anchor,partner),anchor,partner,child,revealPartner:true});
    return a===b?[rule(a,b)]:[rule(a,b),rule(b,a)];
  }));

  function availableClues(story,itemId) {
    if(!story?.flags?.audienceComplete || !Object.hasOwn(RecipeClueItems,itemId))return [];
    const {minRank,maxRank}=RecipeClueItems[itemId];
    const completed=SpecialBreedingRecipes.completedRecipes(story);
    const star=RANKS.indexOf('★');
    const known=new Set(Observation.entries(story).filter(row=>
      row.owned || SPECIES[row.id].rank!==star).map(row=>row.id));
    const held=new Map();
    for(const {species} of story.roster ?? [])held.set(species,(held.get(species) ?? 0)+1);
    const earned=new Set(story.recipeClues ?? []);
    return validClueRecipes.flatMap(([a,b,child])=>{
      const rank=SPECIES[child].rank;
      const recipe=a<=b?a+':'+b+':'+child:b+':'+a+':'+child;
      if(rank<minRank || rank>maxRank || completed.has(recipe) ||
        earned.has(clueKey(a,b)) || earned.has(clueKey(b,a)))return [];
      const countA=held.get(a) ?? 0, countB=held.get(b) ?? 0;
      if(a===b ? countA!==1 : Boolean(countA)===Boolean(countB))return [];
      const [anchor,partner]=countA?[a,b]:[b,a];
      return known.has(partner)?[{key:clueKey(anchor,partner),anchor,partner}]:[];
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
    if(!specialParents.get(a)?.some(entry=>entry.partner===b && entry.child===child))return false;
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
  const stateLabels={paired:'素材がそろった',hint:'手がかり',completed:'作成済み'};
  const priority=recipe=>recipe.state==='completed'?2:recipe.ready?0:1;
  const displayName=id=>id===null?unknown:SPECIES[id].name;

  function catalogueImage(id) {
    const starters=document.getElementById('starterImages')?.content;
    const catalogue=document.getElementById('battleImages')?.content;
    const src=starters?.querySelector('[data-id="'+id+'"]') || catalogue?.querySelector('[data-species="'+id+'"]');
    return src?.cloneNode(false) || null;
  }

  function open(story,{show,back,image=catalogueImage,earnedHint=clues.parts}) {
    if(!story || typeof show!=='function')return;
    const orderedNames=new Intl.Collator('ja');
    let selectedTab=null;
    let focusedRecipe=null;
    let selectedMaterial='';

    function portrait(id) {
      const frame=element('span','br-guide-portrait');
      frame.setAttribute('aria-hidden','true');
      const sprite=id===null?null:image(id);
      if(sprite){
        sprite.alt='';
        sprite.loading='lazy';
        sprite.draggable=false;
        frame.append(sprite);
      }else if(id===null){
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
      return result.sort((a,b)=>
        (a.child===null ? 0 : priority(a.routes[0])-priority(b.routes[0])) ||
        orderedNames.compare(cardName(a),cardName(b)));
    }

    function cardName(entry) {
      return entry.child!==null?displayName(entry.child):
        entry.routes[0].materials.map(material=>displayName(material.species)).join(' ＋ ');
    }

    function cardPortrait(entry) {
      return entry.child ?? entry.routes[0].materials.find(material=>material.species!==null)?.species ?? null;
    }

    function pill({state,ready}) {
      const label=element('span','br-guide-state',ready?'作成可能':stateLabels[state]);
      label.dataset.guideState=state;
      if(ready)label.dataset.guideReady='';
      return label;
    }

    function materialRow(material) {
      const {species:id,count,required}=material;
      const state=id===null?'hidden':count>=required?'held':count?'partial':'missing';
      const row=element('li','br-guide-material');
      row.dataset.guideMaterial=state;
      if(id!==null)row.dataset.guideSpecies=id;
      const label=state==='hidden'?'未公開':state==='missing'?'未所持':
        state==='partial'?count+' / '+required+'体':count===1?'所持中':'所持中 ×'+count;
      row.append(portrait(id),element('strong','',displayName(id)),element('span','br-guide-stock',label));
      return row;
    }

    function renderDetail(entry) {
      const body=element('div','jr-page br-page br-guide-page');
      const result=element('header','br-guide-completed');
      const copy=element('div');
      const name=element('h3','',displayName(entry.child));
      if(entry.child!==null)name.dataset.guideChild=entry.child;
      const caption=entry.child===null ? '完成先は未公開' :
        RANKS[entry.rank]+'ランク · '+SIZES[SPECIES[entry.child].size]+'サイズ';
      copy.append(element('span','br-guide-label',caption),name);
      result.append(portrait(entry.child),copy);
      body.append(result,element('h3','br-guide-material-title','必要な素材'));
      const routes=element('ul','br-guide-routes');
      for(const recipe of entry.routes){
        const route=element('li','br-guide-route');
        route.dataset.guideRoute='';
        const materials=element('ul','br-guide-materials');
        for(const material of recipe.materials)materials.append(materialRow(material));
        route.append(pill(recipe),materials);
        routes.append(route);
      }
      body.append(routes);
      show('breed-guide-detail',title,body,[{id:'guide-list-back',label:'一覧に戻る',stay:true,run:renderList}],renderList);
    }

    function renderRank(panel,recipes) {
      const groups=entries(recipes);
      panel.replaceChildren();
      if(!groups.length){
        const empty=element('p','br-guide-empty','表示できる特殊配合はありません');
        empty.dataset.guideEmpty='';
        panel.append(empty);
      }else{
        const list=element('ul','br-guide-list');
        for(const [index,entry] of groups.entries()){
          const item=element('li');
          const card=element('button','br-guide-card');
          card.type='button';
          card.dataset.guideRecipe=index;
          if(entry.child!==null)card.dataset.guideChild=entry.child;
          const text=element('span','br-guide-card-copy');
          text.append(element('strong','',cardName(entry)));
          const meta=element('span','br-guide-card-meta');
          meta.append(pill(entry.routes[0]));
          if(entry.child===null)meta.append(element('span','br-guide-label','完成 '+unknown));
          text.append(meta);
          const chevron=element('span','br-guide-chevron','›');
          chevron.setAttribute('aria-hidden','true');
          card.append(portrait(cardPortrait(entry)),text,chevron);
          card.onclick=()=>{
            focusedRecipe=index;
            renderDetail(entry);
          };
          item.append(card);
          list.append(item);
        }
        panel.append(list);
      }
    }

    function materialInquiry() {
      const held=[...new Set((story.roster ?? []).map(member=>member?.species))].filter(id=>SPECIES[id]);
      if(!held.length)return null;
      held.sort((a,b)=>orderedNames.compare(displayName(a),displayName(b)));
      const details=element('details','br-guide-route');
      const heading=element('summary','br-guide-material-title','所持素材から手がかりを探す');
      const label=element('label','br-label','所持している魔物');
      const picker=element('select','br-select');
      picker.id='guide-material';
      const placeholder=element('option','','素材を選ぶ');
      placeholder.value='';
      picker.append(placeholder);
      for(const id of held){
        const option=element('option','',displayName(id));
        option.value=String(id);
        picker.append(option);
      }
      const answer=element('p','br-guide-empty');
      answer.setAttribute('role','status');
      function update(){
        selectedMaterial=picker.value;
        answer.hidden=!selectedMaterial;
        if(!selectedMaterial){answer.textContent='';return;}
        answer.textContent=SpecialBreedingRecipes.hasMaterialLead(story,Number(selectedMaterial),earnedHint) ?
          'この魔物を素材に使う特殊配合があります。もう一方の素材はまだ記録されていません。' :
          'この魔物で新たに調べられる手がかりはありません。';
      }
      picker.value=selectedMaterial;
      picker.onchange=update;
      details.open=Boolean(picker.value);
      update();
      label.append(picker);
      details.append(heading,label,answer);
      return details;
    }

    function renderList() {
      const body=element('div','jr-page br-page br-guide-page');
      const recipes=SpecialBreedingRecipes.rows(story,earnedHint);
      const ranks=new Set(recipes.map(recipe=>recipe.rank));
      const groups=RANKS.flatMap((name,rank)=>ranks.has(rank)?[{name,rank}]:[]);
      if(ranks.has(null))groups.push({name:'手がかり',rank:null});
      if(groups.length)renderTabs(body,recipes,groups);
      else body.append(element('p','br-guide-empty','記録済みの特殊配合はありません。'));
      const inquiry=materialInquiry();
      if(inquiry)body.append(inquiry);
      const footer=back?{id:'guide-back',label:'戻る',stay:true,run:back}:{label:'閉じる'};
      show('breed-guide',title,body,[footer],back);
      if(focusedRecipe!==null)body.querySelector('[data-guide-recipe="'+focusedRecipe+'"]')?.focus();
    }

    function renderTabs(body,recipes,groups) {
      const bar=element('div','br-guide-tabs');
      bar.setAttribute('role','tablist');
      bar.setAttribute('aria-label','記録済みの特殊配合の分類');
      const panel=element('div','br-guide-results');
      panel.id='br-guide-results';
      panel.setAttribute('role','tabpanel');
      panel.tabIndex=0;
      const tabs=groups.map(({name,rank},index)=>{
        const tab=element('button','br-guide-tab',name);
        tab.type='button';
        tab.id='br-guide-tab-'+index;
        if(rank===null)tab.dataset.guideClues='';
        else tab.dataset.guideRank=name;
        tab.setAttribute('role','tab');
        tab.setAttribute('aria-label',rank===null ? name : name+'ランク');
        tab.setAttribute('aria-controls',panel.id);
        tab.onclick=()=>{focusedRecipe=null;selectTab(index);};
        return tab;
      });
      function selectTab(index){
        const {rank}=groups[index];
        selectedTab=rank===null ? 'clues' : rank;
        tabs.forEach((tab,i)=>{
          tab.setAttribute('aria-selected',String(i===index));
          tab.tabIndex=i===index?0:-1;
        });
        panel.setAttribute('aria-labelledby',tabs[index].id);
        renderRank(panel,recipes.filter(recipe=>recipe.rank===rank));
        if(body.parentElement)body.parentElement.scrollTop=0;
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
        focusedRecipe=null;
        selectTab(next);
        tabs[next].focus({preventScroll:true});
      };
      bar.append(...tabs);
      body.append(bar,panel);
      const selected=groups.findIndex(({rank})=>selectedTab===(rank===null?'clues':rank));
      const defaultTab=groups.findIndex(({rank})=>rank===null);
      selectTab(selected>=0 ? selected : Math.max(0,defaultTab));
    }

    renderList();
  }
  return Object.freeze({open,concealed,rankText,knowsSpecial,hintRegistry,
    clueCandidates,clueStatus,useClue,restoreHints:clues.restoreHints});
})();
