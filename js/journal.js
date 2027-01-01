// Menu pages return ordinary DOM nodes. Game state, confirmation and save writes
// belong to the application, so inspecting a page cannot grant or consume items.
(() => {
  'use strict';
  const paths = {
    elements: 'M12 2 22 9 18 21H6L2 9Z M12 6 14 10 18 12 14 14 12 18 10 14 6 12 10 10Z',
    party: 'M6 10c-2 0-3-4-1-5s4 3 3 4l-2 1ZM11 7c-2 0-3-5-1-6s4 4 2 6Zm5 1c-2-1-1-6 1-6s2 5 0 6Zm3 4c-2-1 0-5 2-5s1 5-2 5ZM5 18c0-2 3-4 5-7 1-2 3-2 5 0l4 6c1 2 0 4-2 4-2 0-3-2-5-2s-4 2-5 2c-1 0-2-1-2-3Z',
    items: 'M7 3h10l-2 5 4 4c2 3 2 5 1 7-2 3-14 3-16 0-1-2-1-4 1-7l4-4-2-5Zm1 5h8m-5 4v5m3-4-5 3',
    equipment: 'm5 20 2-2m-3-3 5 5m-3-4 11-12 4-1-1 4L9 18m-3-5 5 5',
    map: 'm3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2V5Zm6-2v16m6-14v16',
    record: 'M3 4h8l2 2 2-2h6v15h-6l-2 2-2-2H3V4Zm10 2v15M6 8h3m-3 4h3m7-4h2m-2 4h2',
    settings: 'M3 6h5m5 0h8M8 3h5v6H8zM3 17h10m5 0h3m-8-3h5v6h-5z',
    salve: 'M4 17C4 9 9 5 19 3c0 9-4 14-12 14m-3 4 12-14m-5 6v-3m0 3h3',
    seed: 'M12 18c-3 4-7 2-7-1 0-2 2-4 5-4m2 5V9m0 3c0-5-2-8-7-8 0 5 2 8 7 8Zm0 1c0-5 2-8 7-8 0 5-2 8-7 8Z',
    tonic: 'M9 3h6m-5 1v5l-5 8c-1 2 0 4 2 4h10c2 0 3-2 2-4l-5-8V4m-6 10h8',
    meat: 'M6 16c-2-2-2-5 1-8 3-3 6-4 9-3s4 3 3 6-4 5-7 6c-3 1-5 0-6-1Zm2-4c1-2 3-4 5-4m-8 9-2 2 2 2 3-3',
    return: 'm12 2 8 8-4 10-8 1-4-8 8-11Zm-1 4 2 5 4 1-4 2-1 4-1-5-4-1 4-2Z',
    help: 'M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18Zm-3-12a3 3 0 0 1 6 0c0 2-3 3-3 5m0 3h.1',
    sound: 'M3 9h4l5-5v16l-5-5H3V9Zm12-1c3 2 3 6 0 8m2-11c5 4 5 10 0 14',
    arena: 'M6 22V3m0 1h12l-3 3 3 3H6m-3 12h6',
    steps: 'M3 6h6v4h4v4h4v4h4M15 4l6 6m-5 0h5V5',
    eggs: 'M12 3c4 0 8 7 8 12a8 6 0 0 1-16 0c0-5 4-12 8-12Zm-5 10 3 2 3-4 4 2',
    home: 'm3 11 9-7 9 7M6 9v11h12V9m-8 11v-6h4v6',
    save: 'M4 3h13l4 4v14H3V3h1Zm3 0v7h9V3M7 20v-7h10v7',
    load: 'm3 8 3-3 3 3M6 5v8a5 5 0 0 0 5 5h9m-5-4 5 4-5 4',
    pin: 'M18 9c0 4-6 11-6 11S6 13 6 9a6 6 0 1 1 12 0Zm-4 0a2 2 0 1 0-4 0 2 2 0 1 0 4 0Z'
  };
  const menuOptions = [
    ['party','仲間'],['skills','スキル'],['items','道具'],['equipment','装備'],
    ['map','地図'],['record','冒険記録・セーブ'],['sound','サウンド設定'],['settings','設定'],
    ['observation','魔物の観測帖'],['elements','属性相関表']
  ];
  function tag(type,cls,value) {
    const node = document.createElement(type);
    if (cls) node.className = cls;
    if (value != null) node.textContent = String(value);
    return node;
  }
  function icon(name) {
    const ns = 'http://www.w3.org/2000/svg';
    const out = document.createElementNS(ns,'svg');
    out.setAttribute('viewBox',name==='skills'?'0 0 40 40':'0 0 24 24');
    out.setAttribute('class','jr-icon');
    out.setAttribute('aria-hidden','true');
    out.setAttribute('focusable','false');
    const art = document.createElementNS(ns,name==='skills'?'use':'path');
    if(name==='skills') art.setAttribute('href','#i-crest');
    else art.setAttribute('d',paths[name] || paths.items);
    out.append(art);
    return out;
  }
  function page(cls='') { return tag('div','jr-page '+cls); }
  function section(title) {
    const node=tag('section','jr-section');
    node.append(tag('h3','jr-heading',title));
    return node;
  }
  function rowButton(id,label,detail,art,act) {
    const btn=tag('button','jr-row-button'); btn.type='button';btn.id=id;
    const info=tag('span','jr-row-copy');info.append(tag('strong','',label));
    if (detail) info.append(tag('small','',detail));
    const arrow=tag('i','jr-arrow');arrow.setAttribute('aria-hidden','true');
    btn.append(icon(art),info,arrow);btn.onclick=()=>act();
    return btn;
  }
  function facts(pairs) {
    const list=tag('dl','jr-facts');
    for(const [name,value] of pairs) {
      if(value==null || value==='') continue;
      const row=tag('div','');row.append(tag('dt','',name),tag('dd','',value));list.append(row);
    }
    return list;
  }
  const modeName = difficulty => typeof difficulty === 'string' ? difficulty : difficulty?.name;
  function picture(member,imageFor) {
    const box=tag('span','jr-portrait');
    box.dataset.element=member.elementId;
    const img=imageFor(member.speciesId,member.uid);
    img.alt='';img.draggable=false;box.append(img);
    return box;
  }
  function empty(title,detail,art) {
    const node=page('jr-empty'),mark=tag('span','jr-empty-mark');
    mark.append(icon(art));node.append(mark,tag('strong','',title),tag('p','',detail));
    return node;
  }

  function home({member,gold,difficulty,location,starterImage,open,trialMode=false,showFloor=false,showEggs=false}) {
    const node=page('jr-home');
    const summary=tag('div','jr-summary');
    if(member && starterImage) summary.append(picture(member,starterImage));
    else {const pin=tag('span','jr-summary-pin');pin.append(icon('pin'));summary.append(pin);}
    const info=tag('div','jr-summary-copy');
    if(location) info.append(tag('strong','',location));
    const details=[modeName(difficulty)];
    if(member)details.push(member.name+'　Lv. '+member.level);
    if(details.some(Boolean)) {
      const line=tag('small','jr-summary-details');
      for(const detail of details.filter(Boolean))line.append(tag('span','',detail));
      info.append(line);
    }
    summary.append(info);
    if (!trialMode && Number.isFinite(gold)) {
      const wallet=tag('span','jr-wallet');wallet.append(tag('small','','所持金'),tag('b','',gold.toLocaleString('ja-JP')+' G'));summary.append(wallet);
    }
    const nav=tag('nav','jr-nav');nav.setAttribute('aria-label','冒険メニュー');
    for(const [id,name] of menuOptions) {
      if(trialMode && ['party','skills','items','equipment','observation'].includes(id))continue;
      const btn=rowButton('menu'+id[0].toUpperCase()+id.slice(1),name,'',id==='observation'?'record':id,()=>open(id));
      if(id==='record')btn.querySelector('strong').replaceChildren(tag('span','jr-nav-part','冒険記録'),tag('span','jr-nav-sub','・セーブ'));
      nav.append(btn);
      if(id==='skills'&&showFloor)nav.append(rowButton('menuFloorWild','出現モンスター','','record',()=>open('floorWild')));
    }
    if(showEggs)nav.append(rowButton('menuEggs','モンスターの卵','','eggs',()=>open('eggs')));
    node.append(summary,nav);
    return node;
  }
  function elements(){
    const root=page('jr-elements'),E=BattleData.ELEMENTS;
    const {elementRates:rates,baseAffinity}=BattleCore;
    const ring=['ember'];
    while(ring.length<5)ring.push(E[ring[ring.length-1]].strong);
    const ids=[...ring,'dawn',E.dawn.strong];
    const svg=(name,attrs,text)=>{
      const el=document.createElementNS('http://www.w3.org/2000/svg',name);
      for(const [key,v] of Object.entries(attrs))el.setAttribute(key,v);
      if(text)el.textContent=text;
      return el;
    };
    const art=svg('svg',{viewBox:'0 0 320 156',role:'img','aria-label':ring.concat(ring[0]).map(id=>E[id].name).join('から')+'の順に有利。光と影は互いに弱点。'});
    const glyph=(id,x,y)=>{
      const {name,color}=E[id];
      art.append(svg('circle',{cx:x,cy:y,r:18,fill:'#11282d',stroke:color,'stroke-width':1.5}),
        svg('text',{x,y:y+6,fill:color,'font-size':18,'font-weight':700},name));
    };
    const arrow=(x,y,a,b)=>{
      const len=Math.hypot(b-y,a-x)-44;
      art.append(svg('path',{transform:'translate('+x+' '+y+') rotate('+Math.atan2(b-y,a-x)*180/Math.PI+') translate(22 0)',
        d:'M0 0H'+len+'m-6 -4 6 4-6 4',stroke:'#e4c385',fill:'none','stroke-width':1.8,'stroke-linecap':'round'}));
    };
    const points=ring.map((_,i)=>[85+63*Math.sin(i*2*Math.PI/5),85-63*Math.cos(i*2*Math.PI/5)]);
    ring.forEach((id,i)=>{glyph(id,...points[i]);arrow(...points[i],...points[(i+1)%5]);});
    art.append(svg('text',{x:85,y:89,fill:'#eed9af','font-size':14},'有利'),
      svg('path',{d:'M177 22V134',stroke:'#425757'}));
    glyph('dawn',205,72);glyph(E.dawn.strong,291,72);
    arrow(205,68,291,68);arrow(291,76,205,76);
    art.append(svg('text',{x:248,y:119,fill:'#eed9af','font-size':14},'互いに弱点'));
    root.append(tag('p','ea-intro','矢印の先に強い。火の技は葉に有利。'),art);
    const table=tag('table','ea-grid'),head=table.createTHead().insertRow(),body=table.createTBody();
    table.createCaption().textContent='縦が技の属性、横が相手の属性';
    const th=(row,id,scope)=>{
      const h=tag('th','',E[id]?.name||'技');h.scope=scope;
      if(id)h.style.color=E[id].color;
      row.append(h);
    };
    th(head,null,'col');ids.forEach(id=>th(head,id,'col'));
    for(const id of ids){
      const row=body.insertRow();th(row,id,'row');
      for(const other of ids){
        const value=baseAffinity(id,other),cell=row.insertCell();
        cell.className=value>1?'ea-high':value<1?'ea-low':'';
        cell.textContent=value>1?'◎':value<1?'△':'−';
        cell.setAttribute('aria-label',E[id].name+'から'+E[other].name+'へ '+value+'倍');
      }
    }
    const key=tag('div','ea-key');
    key.append(tag('span','ea-high','◎ '+rates.strong+'倍'),tag('span','','− 1倍'),tag('span','ea-low','△ '+rates.weak+'倍'));
    root.append(table,key,tag('p','ea-match','使い手と技の属性が同じなら、さらに '+rates.match+'倍。'),
      tag('p','ea-note','表は基本倍率です。戦闘中の「弱点」「耐性」は相手の固有耐性やスキルも反映します。無属性の技に属性補正はありません。'));
    return root;
  }
  function header(member,imageFor) {
    const head=tag('header','jr-member-head');
    head.append(picture(member,imageFor));
    const wrap=tag('div','jr-profile');
    const tags=tag('div','jr-tags');
    const sizeLabel=member.size+'サイズ'+(member.size==='X'?' ・ '+member.slots+'枠':'');
    tags.append(tag('span','jr-rank',member.rank+'ランク'),tag('span','',sizeLabel));
    const family=tag('p','jr-family',member.family+'　·　'+member.element+'属性');
    if(member.name!==member.speciesName)family.prepend('種族 '+member.speciesName+'　');
    wrap.append(tags,tag('h3','jr-name',member.name),family);
    if(member.awakened){StarOrb.mark(wrap.querySelector('h3'));wrap.append(tag('span','orb-frame','星昇覚醒済'))}
    head.append(wrap);
    return head;
  }
  function gauge(label,current,maximum,kind) {
    const slot=tag('div','jr-gauge');slot.dataset.stat=kind;
    const line=tag('div','jr-gauge-heading');line.append(tag('b','',label),tag('strong','',current+' / '+maximum));
    const bar=tag('span','jr-bar');bar.setAttribute('aria-hidden','true');
    const fill=tag('i','');fill.style.width=(maximum>0?Math.min(100,Math.max(0,current/maximum*100)):0)+'%';bar.append(fill);
    slot.append(line,bar);return slot;
  }
  function pair(metric,value) {
    const item=tag('div','jr-stat');item.append(tag('dt','',metric),tag('dd','',value));return item;
  }
  function noteRow(name,description,note) {
    const li=tag('li','jr-note');
    const head=tag('div','jr-note-head');head.append(tag('strong','',name));
    if(note!=null && note!=='')head.append(tag('small','',note));
    li.append(head);if(description)li.append(tag('p','',description));
    return li;
  }
  function information(member,imageFor,confirm) {
    const node=page(confirm?'jr-member jr-confirm':'jr-member');
    if(confirm) node.append(tag('p','jr-question','このモンスターを最初の仲間にしますか？'));
    node.append(header(confirm ? {...member,uid:undefined} : member,imageFor));
    if(member.description)node.append(tag('p','jr-description',member.description));

    const vital=tag('div','jr-gauges');
    vital.append(gauge('HP',member.hp,member.maxHp,'hp'),gauge('MP',member.mp,member.maxMp,'mp'));
    const level=tag('div','jr-level');
    level.append(tag('b','','Lv. '+member.level));
    if(member.level>=member.levelCap)level.append(tag('span','jr-level-max','現在のレベル上限に到達'));
    else level.append(tag('span','jr-level-exp',`経験値 ${member.xp} / ${member.xpRequired}`),tag('small','','次のLv.まで '+member.xpRemaining));
    node.append(vital,level);
    const stats=tag('dl','jr-stats');
    for(const [name,key] of [['攻撃力','atk'],['守備力','def'],['素早さ','spd'],['賢さ','wis']]) stats.append(pair(name,member.stats[key]));
    node.append(stats);
    if(member.growthSpecialties?.length) node.append(facts([['伸びやすい能力',member.growthSpecialties.join('・')]]));

    const traits=section('特性'), traitList=tag('ul','jr-notes');
    for(const t of member.traits){const row=noteRow(t.name,t.description,t.kind);if(t.kind==='継承')row.classList.add('orb-frame');traitList.append(row)}
    traits.append(facts([['行動回数',member.actionName]]),traitList);
    if(!member.traits.some(t=>t.kind==='固有特性'))traits.append(facts([['固有特性','なし']]));
    node.append(skillSchools(member,{showAll:confirm}),traits);

    const moves=section('使える特技・行動'), moveList=tag('ul','jr-notes');
    for(const m of member.moves) moveList.append(noteRow(m.name,m.description,m.mp==null?null:'MP '+m.mp));
    moves.append(moveList);node.append(moves);

    const more=section('仲間の記録');
    more.append(facts([['作戦',member.tactic?.name],['武器',member.weapon?.name || '装備なし'],['配合値','＋'+member.plus],['レベル上限','Lv. '+member.levelCap]]));
    node.append(more);
    return node;
  }

  const tierKinds={action:'特技',stat:'能力',element_resist:'属性耐性',status_resist:'状態耐性'};
  function skillSchools(member,{showAll=false,story}={}) {
    const skills=section('スキル系統');
    const reserve=member.reserveSkills || [];
    const counts=tag('p','jr-school-count','活動中 '+member.skills.length+' / '+member.skillCapacity+'系統　保留 '+reserve.length+'系統');
    skills.append(counts);
    if(showAll){
      const jump=RUI.search('系統・技名・効果で探す','',v=>{
        const q=RUI.norm(v);
        for(const fold of skills.querySelectorAll('[data-skill]')){
          fold.hidden=!RUI.norm(fold.textContent).includes(q);
          fold.open=!!q&&!fold.hidden;
          for(const item of fold.querySelectorAll('li'))item.hidden=!!q&&!RUI.norm(fold.querySelector('summary').textContent+' '+item.textContent).includes(q);
        }
      });
      skills.append(jump);
    }
    for(const skill of member.skills) {
      const fold=tag('details','jr-fold'), summary=tag('summary','');
      fold.dataset.skill=skill.id;
      summary.append(tag('strong','',skill.name),tag('small','',skill.points+' / '+skill.max+' SP'));
      fold.append(summary);
      if(skill.id===SkillBooks.shop.id || skill.id===SkillBooks.shop.upper)
        fold.append(tag('p','jr-school-next jr-book-warning',SkillBooks.shop.warning));
      if(showAll){
        const next=skill.tiers.find(tier=>!tier.learned);
        const progress=next?'次は '+next.points+' SP「'+next.name+'」':'全段階習得済み';
        fold.append(tag('p','jr-school-next',Observation.skillCategory(story,skill.category)+'　'+progress));
        if(window.BattleData.SKILLS[skill.id].training){
          const caps=window.BattleData.R7.trainingCaps;
          const note=tag('p','jr-school-next','能力系の合計上限');
          note.append(tag('br'), 'HP＋'+caps.hp+'、MP＋'+caps.mp+'、ほか各＋'+caps.atk);
          fold.append(note);
        }
      }
      const list=tag('ul','jr-notes jr-school-tiers');
      for(const tier of skill.tiers){
        if(!showAll && !tier.learned)continue;
        const item=noteRow(tier.name,tier.description===tier.name?'':tier.description,tierKinds[tier.kind]||'習得');
        if(showAll) {
          item.classList.toggle('learned',tier.learned);
          item.prepend(tag('span','jr-school-stage',tier.points+' SP　'+(tier.learned?'✓ 習得済み':'未習得')));
        }
        list.append(item);
      }
      if(list.childElementCount)fold.append(list);
      else fold.append(tag('p','jr-school-next','習得済みの効果はまだありません。'));
      skills.append(fold);
    }
    return skills;
  }

  function rosterList(roster,label,makeCard,focusUid=null){
    const node=page('jr-roster-view'), list=MenuCards.group(label);
    const perPage=12;
    let pageNumber=Math.max(0,Math.floor(roster.findIndex(mon=>mon.uid===focusUid)/perPage));
    if(roster.length>perPage){
      const controls=tag('div','jr-roster-pages');
      const prev=tag('button','jr-roster-page-button','前へ'),next=tag('button','jr-roster-page-button','次へ');
      const current=tag('span','');current.setAttribute('aria-live','polite');
      prev.type=next.type='button';
      const pages=Math.ceil(roster.length/perPage);
      const move=delta=>{
        pageNumber+=delta;
        render();
        prev.disabled=pageNumber===0;
        next.disabled=pageNumber===pages-1;
        current.textContent=(pageNumber+1)+' / '+pages+' ページ';
      };
      prev.onclick=()=>move(-1);next.onclick=()=>move(1);
      controls.append(prev,current,next);
      node.append(controls,list);
      move(0);
    }else {node.append(list);render();}
    function render(){
      const offset=pageNumber*perPage;
      list.replaceChildren(...roster.slice(offset,offset+perPage).map(makeCard));
    }
    return node;
  }

  function skillRoster(roster,image,select,focusUid=null){
    if(!roster.length)return empty('出撃中の仲間がいません','仲間を編成すると、ここでスキルを育てられます。','skills');
    const node=rosterList(roster,'出撃中の仲間',mon=>{
      const held=mon.reserveSkills?.length ?? 0;
      const card=MenuCards.member({...MenuCards.companion(mon),status:''},{
        image,compact:true,onSelect:()=>select(mon.uid),
        detail:mon.skills.length+'系統'+(held?' ・ 保留 '+held+'系統':'')
      });
      const mark=tag('strong','jr-skill-card-sp','未使用 '+mon.sp+' SP');
      mark.dataset.available=String(mon.sp>0);
      card.querySelector('.mc-name').after(mark);
      return card;
    },focusUid);
    node.classList.add('jr-skill-roster');
    node.prepend(tag('p','jr-skill-roster-count','出撃中 '+roster.length+'体'));
    return node;
  }
  function townShortcuts(sites,select){
    const node=page('jr-town-shortcuts');
    const box=tag('details','jr-section');
    box.open=true;
    box.append(tag('summary','jr-heading','街のショートカット'));
    const buttons=tag('div','jr-shortcut-grid');
    for(const site of sites){
      const button=rowButton('townShortcut-'+site.id,site.name,site.reason,site.icon,()=>select(site.id));
      button.dataset.townShortcut=site.id;
      button.disabled=Boolean(site.reason);
      buttons.append(button);
    }
    box.append(buttons);node.append(box);
    return node;
  }
  // A second dialog leaves the map, scroll position and menu's back route intact.
  function chooseFacility(trigger,room,sites,select){
    const owner=trigger.closest('#modal');
    if(!owner?.open||owner.querySelector('#mapDestinations'))return;
    const popup=tag('dialog','jr-map-picker');
    popup.id='mapDestinations';
    const title=tag('h2','',room.name);
    title.id='mapDestinationsTitle';
    popup.setAttribute('aria-labelledby',title.id);
    popup.append(title,tag('p','','移動する施設を選んでください。'));
    function dismiss(){
      if(!popup.open)return;
      popup.close();popup.remove();
      trigger.removeAttribute('aria-expanded');
      if(trigger.isConnected)trigger.focus({preventScroll:true});
    }
    for(const site of sites){
      const button=rowButton('mapSite-'+site.id,site.name,site.reason,site.icon,()=>{
        if(!popup.open||button.disabled)return;
        dismiss();select(site);
      });
      button.dataset.mapSite=site.id;
      button.disabled=!!site.reason;
      popup.append(button);
    }
    const back=tag('button','jr-map-back','地図に戻る');
    back.type='button';back.dataset.mapBack='';back.onclick=dismiss;
    popup.append(back);
    popup.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
    popup.addEventListener('keydown',e=>{
      e.stopPropagation();
      if(e.key==='Escape'){e.preventDefault();if(!e.repeat)dismiss();}
      else if(e.repeat&&['Enter',' ','Spacebar'].includes(e.key))e.preventDefault();
      else MenuCards.navigate(e);
    });
    popup.addEventListener('click',e=>{
      if(e.target!==popup)return;
      const r=popup.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss();
    });
    owner.querySelector('.jr-map-chart').append(popup);
    trigger.setAttribute('aria-expanded','true');
    popup.showModal();
  }
  // Update one control in place. Member pins always refer to monster art.
  function artOptions(story,{uid,scope='global',canCommit,save,refresh,readOnly=false}){
    const personal=uid!=null,town=scope==='town', dungeon=!personal && scope==='dungeon';
    const box=tag('div','jr-art');
    const title=town?'街の絵柄':personal?'この仲間の絵柄':dungeon?'ダンジョンの絵柄':'モンスターの絵柄';
    const modes=[['remaster','リマスター'],['classic','クラシック']];
    if(personal)modes.unshift(['default','全体設定']);
    const heading=tag('div','jr-art-head'),status=tag('span','jr-art-status');
    status.setAttribute('aria-live','polite');
    heading.append(tag('strong','',title),status);
    const choices=tag('div','jr-art-choices');
    choices.setAttribute('role','group');
    choices.setAttribute('aria-label',title);
    box.dataset.artScope=town?'town':personal?'member':dungeon?'dungeon':'global';
    if(personal)box.dataset.artUid=uid;
    function update(){
      const pin=personal && story.artPins?.[uid];
      const effective=town?story.townArt:dungeon ? DungeonRemaster.mode(story) : MonsterArt.mode(uid,story);
      status.textContent=(effective==='classic'?'クラシック':'リマスター')+
        (personal?(pin?'・固定':'・全体設定'):'');
      const selected=personal?(pin||'default'):effective;
      for(const button of choices.children)
        button.setAttribute('aria-pressed',String(button.dataset.artMode===selected));
    }
    for(const [mode,label] of modes){
      const option=tag('button','',label);
      option.type='button';
      option.dataset.artMode=mode;
      option.disabled=readOnly;
      if(personal)option.append(tag('span','',mode==='default'?'に従う':'に固定'));
      option.onclick=()=>{
        if(readOnly || !box.isConnected || canCommit?.()===false)return;
        if(town){story.townArt=mode;}else if(dungeon){
          if(!Story.setDungeonArt(story,mode))return;
        }else{
          if(!Story.setArt(story,uid,mode))return;
          MonsterArt.use(story);
        }
        update();
        refresh?.();
        save?.();
      };
      choices.append(option);
    }
    box.append(heading,choices);
    if(!personal)box.append(tag('p','',town?'灯台街ルノと三日月亭に反映します。':dungeon
      ?'床・壁・宝箱・回復の泉などに反映します。'
      :'ボスの姿も切り替わります。仲間の個別設定は優先されます。'));
    update();
    return box;
  }
  // Keep only the selection and reading positions between screens. Equipment and
  // SP commits can replace every member object, including the one being viewed.
  function companions(story,ui){
    const picker={},pages=new Map();
    let tab=0;
    function pageFor(uid){
      if(!pages.has(uid))pages.set(uid,{positions:new Map()});
      return pages.get(uid);
    }
    const step=(id,label,run)=>({id,label,run,stay:true});
    const back=step('journalBack','戻る',ui.back);
    const focus=b=>b?.focus({preventScroll:true});
    const name=m=>m.nickname||BattleData.SPECIES[m.species].name;
    function draw(uid,target){
      const team=Companions.activeParty(story);
      const m=team.find(x=>x.uid===uid)||team[0];
      if(!m){
        const none=story.roster.length?
          empty('出撃中の仲間がいません','控え '+story.roster.length+'体。街の預かり所で「引き出す」を選んでください。','party'):
          empty('仲間はまだいません','星灯城の謁見の間で、飼育係ナギから最初の仲間を迎えられます。','party');
        return ui.show('party','仲間',none,[back],ui.back);
      }
      uid=m.uid;
      const d=Companions.details(m),multiple=team.length>1;
      const body=tag('div','ep-view rk-details jp-party');
      body.dataset.partyUid=uid;
      const live=()=>body.isConnected&&body.closest('dialog')?.open&&Companions.activeParty(story).includes(m);
      const editable=()=>live()&&ui.canCommit(m);
      const state=pageFor(uid);
      const top=tag('div','jp-team');
      const counts=tag('div','jp-counts'),active=tag('b','','出撃中 '+team.length+'体');
      const reserve=tag('span','','控え '+(story.roster.length-team.length)+'体');
      active.dataset.partyCount='active';reserve.dataset.partyCount='reserve';
      counts.append(active,tag('span','','出撃枠 '+Companions.partySlots(story)+' / '+Companions.CAPACITY),reserve);
      top.append(counts);
      const face=id=>'[data-member-uid="'+id+'"]';
      if(multiple){
        const nav=tag('nav','jp-members');
        nav.setAttribute('aria-label','出撃中の仲間を切り替える');
        for(const ally of team){
          const choose=RUI.button('',()=>{
            if(nav.isConnected&&ally!==m&&live())draw(ally.uid,face(ally.uid));
          },'jp-member');
          const info=MenuCards.companion(ally);
          choose.dataset.memberUid=ally.uid;
          choose.setAttribute('aria-pressed',String(ally===m));
          const label=team.some(other=>other!==ally&&name(other)===info.name)?'#'+ally.uid:info.name;
          const order=BattleData.TACTICS[ally.tactic].name;
          choose.title=info.name+' #'+ally.uid+'　Lv.'+info.level+'　HP '+info.hp+'/'+info.maxHp+'　MP '+info.mp+'/'+info.maxMp+'　'+order;
          choose.setAttribute('aria-label',choose.title+(ally.hp?'':'　戦闘不能'));
          choose.append(ui.image(ally.species,ally.uid),tag('span','jp-label',label));
          const bars=tag('span','jp-bars');
          for(const key of ['hp','mp']){
            const bar=tag('span','jr-bar'),fill=tag('i');
            fill.style.width=Math.min(100,100*ally[key]/Math.max(1,key==='hp'?info.maxHp:info.maxMp))+'%';
            bar.append(fill);bars.append(bar);
          }
          choose.append(bars);
          if(!ally.hp)choose.append(tag('span','jp-down','戦闘不能'));
          nav.append(choose);
        }
        top.append(nav);
      }
      const profile=tag('div','rk-profile ep-plate'),copy=tag('div','rk-copy');
      copy.setAttribute('aria-live','polite');
      const title=tag('strong','',d.name);
      if(d.awakened)title.prepend(tag('span','jp-awake','✦ '));
      const level='Lv.'+d.level+' ＋'+d.plus+'　'+d.rank+'ランク　'+d.size+'・'+d.slots+'枠';
      const family=d.family+'　'+d.element+'属性';
      copy.append(title,tag('span','rk-tags',level),tag('span','rk-flags',family+(!m.hp?'　戦闘不能':'')));
      const pin=tag('div','rk-compare');
      pin.append(tag('span','','#'+uid));
      profile.append(ui.image(m.species,uid),copy,pin);
      const stats=WhistleRoster.stats(story,m,picker,{member:d,tab,state,pinHost:multiple?pin:null,
        onTab:i=>{tab=i;trainingLabel()},onSchool:trainingLabel,overview,management});
      function trainingLabel(){
        if(!body.isConnected)return;
        const label=document.querySelector('#partyTrain .jp-training-label');
        const held=tab===2&&d.reserveSkills.some(row=>row.id===state.skill);
        if(label)label.textContent=held?'保留と入替':'スキル育成';
      }
      body.append(top,profile,stats);
      function overview(root,table){
        const vitals=Array.from(table.children).slice(0,2);
        if(!picker.compare)for(const [i,key] of ['hp','mp'].entries()){
          vitals[i].replaceWith(gauge(key.toUpperCase(),d[key],key==='hp'?d.maxHp:d.maxMp,key));
        }
        const facts=tag('div','rk-facts');
        function line(label,value){
          const row=tag('div','rk-line');
          row.append(tag('small','',label),tag('span','',value));facts.append(row);
        }
        if(d.level>=d.levelCap)line('レベル上限','Lv.'+d.levelCap+'　到達');
        else line('経験値　'+d.xp+' / '+d.xpRequired,'次まで '+d.xpRemaining+' EXP');
        if(d.growthSpecialties.length)line('伸びやすい能力',d.growthSpecialties.join('・'));
        const gear=tag(ui.gear?'button':'div','jp-gear');
        gear.append(tag('span','','装備'),tag('b','',d.weapon?.name||'なし'));
        if(ui.gear){
          gear.id='partyGear';gear.type='button';
          gear.append(tag('span','','変更 ›'));
          gear.onclick=()=>{if(gear.isConnected&&editable())ui.gear(uid,()=>draw(uid,'#partyGear'))};
        }else gear.append(tag('small','','変更は街で'));
        root.append(table,facts,gear);
      }
      function management(root){
        const summary=tag('div','jp-description');
        summary.append(tag('strong','',d.speciesName+(d.awakened?'　✦ 星昇覚醒済':'')),
          tag('span','','レベル上限　Lv.'+d.levelCap));
        if(d.description)summary.append(tag('p','',d.description));
        const rename=RUI.button(m.nickname?'名前を変える':'名前をつける',()=>{
          if(rename.isConnected&&editable())ui.rename(m,()=>draw(uid,'#partyRename'));
        },'jp-rename');
        rename.id='partyRename';
        const art=artOptions(story,{uid,canCommit:editable,save:ui.save,refresh:()=>{
          for(const img of body.querySelectorAll('.rk-profile>img,'+face(uid)+'>img'))
            img.replaceWith(ui.image(m.species,uid));
        }});
        const actions=tag('div','ln-actions');
        actions.append(rename,Lineage.button(story,m));
        root.append(summary,actions,art,tag('small','jp-help','控えの確認や編成変更は街の預かり所でできます。'));
      }
      function train(){
        if(!editable())return;
        ui.train(uid,(current,school)=>{
          if(school)pageFor(current).skill=school;
          draw(current,'#partyTrain');
        },tab===2?state.skill:null);
      }
      function orders(){
        if(!live())return;
        const trigger=document.getElementById('partyTactics'),popup=tag('dialog','ep-hint jp-orders');
        popup.id='partyOrders';
        const head=tag('div','jp-order-head'),heading=tag('h3','',d.name+'の作戦');
        heading.id='partyOrdersTitle';popup.setAttribute('aria-labelledby',heading.id);
        const close=RUI.button('×',()=>dismiss(),'jp-close');
        close.setAttribute('aria-label','閉じる');
        head.append(heading,close);
        const choices=tag('div','jp-choices');
        for(const [key,plan] of Object.entries(BattleData.TACTICS)){
          const choice=RUI.button('',()=>{
            if(!popup.open||!popup.isConnected)return;
            dismiss();
            if(m.tactic===key||!editable())return;
            m.tactic=key;
            ui.save();
            draw(uid,'#partyTactics');
          },'jp-order');
          choice.dataset.tactic=key;
          choice.setAttribute('aria-pressed',String(key===m.tactic));
          choice.autofocus=key===m.tactic;
          choice.append(tag('b','',plan.name),tag('span','',plan.desc));
          choices.append(choice);
        }
        popup.append(head,choices);
        function move(delta){
          const buttons=Array.from(choices.children),at=buttons.indexOf(document.activeElement);
          buttons[(at+delta+buttons.length)%buttons.length].focus();
        }
        popup.addEventListener('keydown',e=>{
          if(e.key==='ArrowUp'||e.key==='ArrowDown'){
            e.preventDefault();move(e.key==='ArrowUp'?-1:1);
          }
        });
        const dismiss=WhistleRoster.workshopDialog(trigger,popup,move);
      }
      ui.show('party','仲間',body,[back,step('partyTactics','作戦',orders),
        step('partyTrain','スキル育成',train)],ui.back);
      const tactic=document.getElementById('partyTactics'),training=document.getElementById('partyTrain');
      tactic.setAttribute('aria-haspopup','dialog');tactic.append(tag('small','',d.tactic.name));
      training.replaceChildren(tag('span','jp-training-label'),tag('small','','未使用 '+d.sp+' SP'));
      trainingLabel();
      const selected=body.querySelector(face(uid))||body.querySelector('.ep-tabs button[aria-pressed=true]');
      focus((target&&document.querySelector(target))||selected);
    }
    draw();
  }
  function starter(member,imageFor) { return information(member,imageFor,true); }
  function equipment(member,imageFor,trialMode=false,weapons={}) {
    if(trialMode)return empty('探索試作','装備の記録は物語の冒険メニューで確認できます。','equipment');
    const node=page('jr-equipment');
    if(member) {
      node.append(header(member,imageFor));
      const slot=section('装備中の武器'), entry=tag('div','jr-item-row'), copy=tag('div','jr-item-copy');
      copy.append(tag('strong','',member.weapon?.name || '装備なし'));
      if(member.weapon?.description) copy.append(tag('p','',member.weapon.description));
      const art=tag('span','jr-item-icon');art.append(icon('equipment'));
      entry.append(art,copy);slot.append(entry);node.append(slot);
    } else {
      node.append(empty('装備する仲間がいません','最初の仲間を迎えると、ここで装備を確認できます。','equipment'));
    }
    const counts=Object.values(weapons || {});
    const total=counts.reduce((sum,n)=>sum+(Number.isSafeInteger(n)&&n>0?n:0),0);
    node.append(facts([['所持武器',total+' 本']]),tag('p','jr-scope','灯台街で武器を持ち替えられます。'));
    return node;
  }
  const itemIcons={heal:'salve',mp:'tonic',mix:'tonic',revive:'return',cure:'salve',
    seed:'seed',levelMax:'steps',purify:'tonic',guide:'map',meat:'meat',return:'return'};
  function itemContents(row,item,reason){
    const mark=tag('span','jr-item-icon');
    mark.dataset.item=item.id;
    mark.dataset.kind=item.kind;
    const art=itemIcons[item.kind];
    mark.append(ItemArt.icon(item.id,art?icon(art):tag('span','jr-item-glyph',item.icon||'◇')));
    const copy=tag('span','jr-item-copy'), heading=tag('span','jr-item-head');
    heading.append(tag('strong','',item.name),tag('b','jr-count','× '+item.count));
    copy.append(heading,tag('span','jr-item-effect',item.description));
    if(reason)copy.append(tag('span','jr-locked-item',reason));
    row.append(mark,copy);
    return row;
  }
  function itemSummary(item){
    return itemContents(tag('div','jr-item-row jr-item-preview'),item);
  }
  function items(rows,trialMode=false,getStatus,select,{category='all',selectCategory}={}) {
    if(!rows?.length)return empty('道具袋は空です',trialMode?'道具袋は物語の冒険メニューで確認できます。':'手に入れた道具の所持数と効果を、ここで確認できます。','items');
    const node=page('jr-inventory'),categories=MenuCards.itemCategories(rows);
    if(!categories.some(group=>group.id===category))category='all';
    const sections=new Map();
    if(categories.length>1)node.append(MenuCards.itemTabs(categories,category,id=>{
      selectCategory?.(id);
      for(const [key,group] of sections)group.hidden=id!=='all' && key!==id;
    }));
    for(const {id,label,items:groupItems} of categories){
      const group=tag('section','jr-item-category'),list=MenuCards.group(label);
      group.hidden=category!=='all' && id!==category;
      group.append(tag('h3','jr-item-category-title',label),list);
      sections.set(id,group);
      for(const item of groupItems){
        const status=getStatus(item.id),button=tag('button','jr-item-row jr-item-card');
        button.type='button';
        button.dataset.fieldItem=item.id;
        button.disabled=!status.ok;
        itemContents(button,item,status.ok?'':status.text);
        button.onclick=()=>{if(button.isConnected && !button.disabled)select(item.id);};
        list.append(button);
      }
      node.append(group);
    }
    return node;
  }
  function itemTargets(item,targets,image,select,feedback){
    const node=page('jr-item-flow');
    const list=rosterList(targets,'使用対象',({member,status})=>MenuCards.member(member,{
      image,detail:item.kind==='seed'?'#'+member.uid:'',reason:status.ok?'':status.text,onSelect:(_row,button)=>{if(button.isConnected)select(member.uid);}
    }));
    const notice=tag('p','jr-item-prompt',feedback||(item.kind==='seed'?'使う仲間を選んでから、個数を決めます。':'仲間を選ぶとすぐに使います。'));
    notice.setAttribute('role','status');
    node.append(itemSummary(item),notice,list);
    return node;
  }
  // A quantity changes only the preview. The application owns the final action.
  function seedQuantity(member,image,count,stat,current,onChange){
    const node=page('jr-confirm jr-seeds');
    const maximum=Math.min(count,TownEconomy.MAX_ITEMS);
    const fmt=n=>n.toLocaleString('ja-JP');
    const target=tag('div','jr-summary'),copy=tag('div','jr-summary-copy');
    const portrait=picture({...member,elementId:BattleData.SPECIES[member.speciesId].element},image);
    copy.append(tag('strong','',member.name+'　#'+member.uid),
      tag('small','','Lv. '+member.level+'　'+stat+' '+fmt(current)));
    target.append(portrait,copy);
    const head=tag('div','jr-seed-head');
    const label=tag('label','','使う個数');label.htmlFor='seedQuantity';
    head.append(label,tag('span','','所持 '+fmt(count)+'個'));
    const input=tag('input');input.type='text';input.inputMode='numeric';input.autocomplete='off';
    input.id='seedQuantity';input.value='1';input.setAttribute('aria-describedby','seedEstimate');
    const estimate=tag('div','jr-seed-estimate');estimate.id='seedEstimate';
    estimate.setAttribute('role','status');estimate.setAttribute('aria-atomic','true');
    const message=tag('p','jr-seed-warning');message.setAttribute('role','alert');
    const steps=tag('div','jr-seed-steps'),shortcuts=tag('div','jr-seed-quick');
    const controls=[];
    function quantity(){
      const raw=input.value.trim().replace(/[０-９]/g,x=>String.fromCharCode(x.charCodeAt(0)-0xfee0));
      const n=/^[0-9]+$/.test(raw)?Number(raw):0;
      return Number.isSafeInteger(n)&&n>=1&&n<=maximum?n:0;
    }
    function control(label,change,aria,at){
      const btn=tag('button','jr-row-button',label);btn.type='button';
      btn.setAttribute('aria-label',aria);
      btn.onclick=()=>{
        if(!node.isConnected||btn.disabled)return;
        input.value=String(Math.min(maximum,Math.max(1,change(quantity()||1))));update();
      };
      controls.push({btn,at});return btn;
    }
    const step=n=>control((n>0?'＋':'−')+Math.abs(n),v=>v+n,Math.abs(n)+'個'+(n>0?'増やす':'減らす'),n>0?maximum:1);
    steps.append(step(-1),input,step(1));
    shortcuts.append(control('最小',()=>1,'1個にする',1),step(-10),step(10),control('最大',()=>maximum,'最大の'+maximum+'個にする',maximum));
    function update(){
      const n=quantity();message.textContent='';
      for(const {btn,at} of controls)btn.disabled=n===at;
      input.setAttribute('aria-invalid',String(!n));
      estimate.replaceChildren();
      if(n)estimate.append(tag('span','','使用後の残り　'+fmt(count-n)+'個'),
        tag('strong','',stat+' ＋'+fmt(2*n)+'〜'+fmt(4*n)+'（補正前）'));
      else estimate.append(tag('span','','1〜'+fmt(maximum)+'個の整数を入力してください。'));
      onChange(n);
    }
    input.oninput=update;
    input.onfocus=()=>input.select();
    input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();input.blur();}};
    node.append(target,head,steps,shortcuts,estimate,message);
    return {node,quantity,update,warn:text=>{message.textContent=text;message.scrollIntoView({block:'nearest'});}};
  }
  function record({location,difficulty,objective,savedAt,save,load,hasManual,manualLabel,transfer,goodStorage=true}) {
    const node=page('jr-record');
    const state=section('冒険の進行');state.append(facts([['現在地',location],['難易度',modeName(difficulty)],['現在の目的',objective]]));node.append(state);
    const auto=section('オートセーブ');
    auto.append(tag('p','jr-description',goodStorage?(savedAt?'最終記録　'+savedAt:'移動と物語の進行に合わせて記録します。'):'この端末ではブラウザを閉じると記録が消える場合があります。'));
    node.append(auto);
    const manual=section('手動セーブ');
    manual.append(tag('p','jr-description',hasManual?(manualLabel||'手動セーブの記録があります。'):'手動セーブの記録はまだありません。'));
    if(save)manual.append(rowButton('recordSave','現在の冒険をセーブ',null,'save',save));
    if(hasManual&&load)manual.append(rowButton('recordLoad','手動セーブをロード',null,'load',load));
    node.append(manual);
    if(transfer)node.append(rowButton('recordTransfer','セーブデータの引き継ぎ','ファイルに書き出す・取り込む','save',transfer));
    return node;
  }
  function settings({difficulty,audio,fxPreference,help,returnTown,title,art,dungeonArt,townArt}) {
    const node=page('jr-settings');
    if(difficulty)node.append(facts([['現在の難易度',modeName(difficulty)]]));
    if(audio)node.append(rowButton('settingsAudio','サウンド設定',null,'sound',audio));
    if(art)node.append(art);
    if(dungeonArt)node.append(dungeonArt);if(townArt)node.append(townArt);
    if(fxPreference)node.append(fxPreference());
    if(help)node.append(rowButton('menuHelp','操作方法',null,'help',help));
    if(returnTown)node.append(rowButton('returnTown','物語に戻る',null,'home',returnTown));
    if(title)node.append(rowButton('toTitle','タイトルへ',null,'home',title));
    return node;
  }
  window.Journal=Object.freeze({home,elements,artOptions,companions,starter,items,equipment,settings,record,itemTargets,seedQuantity,skillRoster,townShortcuts,chooseFacility});
})();
