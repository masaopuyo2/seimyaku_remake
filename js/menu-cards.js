// Card presentation shared by inventory, roster and battle target menus.
window.MenuCards = (() => {
  'use strict';

  function element(type, className, text) {
    const node = document.createElement(type);
    node.className = className;
    if(text != null)node.textContent = text;
    return node;
  }

  function group(label) {
    const list = element('div','mc-list');
    list.setAttribute('role','group');
    list.setAttribute('aria-label',label);
    return list;
  }

  // Initial Seimyaku's six names and ordering. Recipe clues extend its breeding group.
  const itemGroups = [
    ['heal','回復',['heal','mp','mix','revive']],
    ['cure','治療',['cure']],
    ['buff','強化薬',['buff']],
    ['growth','育成',['seed','levelMax']],
    ['travel','探索・戦闘',['return','guide','purify','blast']],
    ['recruit','勧誘・配合',['meat','rare','recipeClue','recipeManual']],
    ['key','重要品',['key']]
  ];
  const itemCategory = kind => itemGroups.find(([, ,kinds])=>kinds.includes(kind))?.[0] ?? 'key';

  function itemCategories(items) {
    return itemGroups.map(([id,label])=>({id,label,items:items.filter(item=>itemCategory(item.kind)===id)}))
      .filter(category=>category.items.length);
  }

  function itemTabs(categories, selected, onSelect) {
    const tabs=group('道具の種類');
    tabs.className='mc-item-tabs';
    for(const {id,label} of [{id:'all',label:'すべて'},...categories]){
      const tab=element('button','mc-item-tab',label);
      tab.type='button';
      tab.dataset.itemCategory=id;
      tab.setAttribute('aria-pressed',String(id===selected));
      tab.addEventListener('click',()=>{
        for(const button of tabs.children)button.setAttribute('aria-pressed',String(button===tab));
        onSelect(id);
      });
      tabs.append(tab);
    }
    return tabs;
  }

  function companion(mon) {
    const species = BattleData.SPECIES[mon.species];
    const stats = Companions.battleStats(mon);
    return {uid:mon.uid,speciesId:mon.species,name:mon.nickname||species.name,
      rank:BattleData.RANKS[species.rank],size:BattleData.SIZES[species.size],level:mon.lv,
      hp:mon.hp,maxHp:stats.hp,mp:mon.mp,maxMp:stats.mp,
      status:mon.hp===0?'戦闘不能':'状態異常なし'};
  }

  function member(data,{image,onSelect,selected,reason,detail,compact=false,status}={}) {
    const button = element('button',compact?'mc-member mc-compact':'mc-member');
    button.type = 'button';
    if(data.uid != null)button.dataset.memberUid = data.uid;
    if(selected != null)button.setAttribute('aria-pressed',String(selected));
    button.disabled = Boolean(reason);

    const portrait = element('span','mc-portrait');
    if(data.speciesId != null){
      const img = image ? image(data.speciesId,data.uid) : document.createElement('img');
      if(!image)img.src = BattleData.sprite(data.speciesId,data.uid);
      img.alt = '';
      img.draggable = false;
      img.loading = 'lazy';
      portrait.append(img);
    }
    const copy = element('span','mc-copy');
    const title = element('span','mc-name');
    title.append(element('strong','',data.name));
    if(data.level!=null)title.append(element('small','mc-level','Lv. '+data.level));
    copy.append(title);
    const tags = [data.rank && data.rank+'ランク',data.size && data.size+'サイズ'].filter(Boolean);
    if(tags.length)copy.append(element('span','mc-tags',tags.join(' ・ ')));
    if(!compact && data.maxHp!=null && data.maxMp!=null){
      const vitals = element('span','mc-vitals');
      vitals.append(element('span','mc-hp','HP '+data.hp+' / '+data.maxHp),
        element('span','mc-mp','MP '+data.mp+' / '+data.maxMp));
      copy.append(vitals);
    }
    if(data.status)copy.append(element('span','mc-status',data.status));
    if(status)MonsterStatus.append(copy,status);
    if(detail)copy.append(element('span','mc-detail',detail));
    if(reason)copy.append(element('span','mc-reason',reason));
    button.append(portrait,copy);
    if(onSelect)button.addEventListener('click',()=>onSelect(data,button));
    return button;
  }

  const movement = {ArrowUp:-1,ArrowLeft:-1,w:-1,a:-1,ArrowDown:1,ArrowRight:1,s:1,d:1};
  function navigate(event) {
    if(event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || !event.target.closest)return;
    const choice = 'input:is([type="checkbox"],[type="radio"])';
    if(event.key==='Enter' && event.target.matches(choice)){
      event.preventDefault();
      if(!event.repeat)event.target.click();
      return;
    }
    const step = movement[event.key] ?? movement[event.key?.toLowerCase()];
    if(!step || event.target.closest('select,textarea,[contenteditable]') ||
        (event.target.matches('input') && !event.target.matches(choice)))return;
    const controls = Array.from(event.currentTarget.querySelectorAll(
      'button,summary,'+choice+',[tabindex="0"]'
    )).filter(node=>node.getClientRects().length && !node.matches(':disabled,[aria-disabled="true"]'));
    if(!controls.length)return;
    event.preventDefault();
    const index = controls.indexOf(event.target);
    controls[index<0 ? (step>0?0:controls.length-1) : (index+step+controls.length)%controls.length].focus();
  }
  return Object.freeze({group,member,companion,navigate,itemCategory,itemCategories,itemTabs});
})();
