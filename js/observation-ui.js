/* The book presents the authorized views supplied by the discovery ledger. */
window.ObservationBook = (() => {
  'use strict';

  const PAGE_SIZE = 15;
  const statLabels = {
    hp:'最大HP',mp:'最大MP',atk:'攻撃力',def:'守備力',spd:'素早さ',wis:'賢さ'
  };
  const rewardStatus = {
    ready:'受け取り可能',claimed:'受取済み',locked:'未達成',
    rosterFull:'預かり所が満員',bagFull:'道具の所持上限',notInTown:'街で受け取る'
  };
  const sizeOrder={S:1,L:2,G:3,X:4};
  const sortLabels={record:'記録順',name:'名前順',rank:'ランク順',size:'サイズ順'};
  const number = new Intl.NumberFormat('ja-JP');
  const names = new Intl.Collator('ja');
  const normalize = value => String(value ?? '').normalize('NFKC').toLocaleLowerCase('ja')
    .replace(/[ァ-ヶ]/g,letter=>String.fromCharCode(letter.charCodeAt(0)-0x60));

  function node(tag,className,text) {
    const el=document.createElement(tag);
    if(className)el.className=className;
    if(text!=null)el.textContent=text;
    return el;
  }

  function button(label,id,action,className) {
    const el=node('button',className,label);
    el.type='button';
    if(id)el.id=id;
    el.addEventListener('click',action);
    return el;
  }

  function dropdown(id,label,choices) {
    const el=node('select');
    el.id=id;
    el.setAttribute('aria-label',label);
    for(const [value,text] of choices){
      const option=node('option','',text);
      option.value=value;
      el.append(option);
    }
    return el;
  }

  function page(className='') {
    return node('section','jr-page observation-page'+(className?' '+className:''));
  }

  function ownedLabel(record) {
    return record.held?'加入済み・現在所持':record.owned?'加入済み・現在未所持':'遭遇済み・未加入';
  }

  function open(story,{show,image,save,receive,canCommit,canClaim,guide,back,startAtRewards=false,startId=null}={}) {
    if(!story || typeof show!=='function')return;
    const state={query:'',rank:'',family:'',size:'',sort:'record',page:0,selected:null};
    const focus = target => target?.focus({preventScroll:true});

    function footer(previous,label='戻る') {
      return previous ? [{id:'observationBack',label,stay:true,run:previous}] : [{id:'observationBack',label:'閉じる'}];
    }

    function progressLabels() {
      const {seen,owned}=Observation.progress(story);
      return ['発見 '+number.format(seen)+'種','仲間にした '+number.format(owned)+'種'];
    }

    function portrait(record) {
      const el=image?.(record.id);
      if(!el)return null;
      el.classList.add('observation-picture');
      el.alt='';
      el.draggable=false;
      el.loading='lazy';
      return el;
    }

    function describe(record) {
      return [record.name,record.rank&&record.rank+'ランク',record.size&&record.size+'サイズ','図鑑登録済み',ownedLabel(record)]
        .filter(Boolean).join('　');
    }

    function roster(prefer) {
      const entries=Observation.entries(story);
      // Keep the public records redacted. Only index species already in this book.
      const {SPECIES,RANKS,SIZES}=BattleData;
      const filtersById=new Map(entries.map(({id})=>{
        const def=SPECIES[id];
        return [id,{rank:RANKS[def.rank],family:def.family,size:SIZES[def.size]}];
      }));
      const labelsFor=field=>Array.from(new Set(Array.from(filtersById.values(),v=>v[field]).filter(Boolean)));
      const listedRanks=labelsFor('rank');
      const ranks=Observation.visibleRanks(story).filter(rank=>listedRanks.includes(rank));
      const families=labelsFor('family').sort(names.compare);
      const sizes=labelsFor('size').sort((a,b)=>(sizeOrder[a]||0)-(sizeOrder[b]||0));
      const body=page('observation-roster');
      const overview=node('header','observation-overview');
      const copy=node('div','observation-overview-copy');
      for(const label of progressLabels())copy.append(node('strong','',label));
      const ready=ObservationRewards.list(story,Boolean(canClaim?.())).filter(row=>row.state==='ready').length;
      const rewards=button(ready?'報酬 '+number.format(ready)+'件':'報酬','observationRewards',()=>showRewards());
      rewards.dataset.ready=String(ready>0);
      const actions=node('div','observation-actions');
      if(guide)actions.append(button('特殊配合の手引き','observationGuide',()=>guide(()=>roster('guide'))));
      actions.append(rewards);
      overview.append(copy,actions);
      body.append(overview,MonsterStatus.legend());

      const tools=node('div','observation-tools');
      const query=node('input','observation-search');
      query.id='observationSearch';
      query.type='search';
      query.value=state.query;
      query.placeholder='名前で検索';
      query.setAttribute('aria-label','発見した魔物を名前で検索');
      const filters=[
        ['rank','ランク','全ランク',ranks,rank=>rank+'ランク'],
        ['family','系統','全系統',families,family=>family],
        ['size','サイズ','全サイズ',sizes,size=>size+'サイズ'],
      ];
      tools.append(query);
      for(const [key,label,all,values,text] of filters){
        const control=dropdown('observation'+key[0].toUpperCase()+key.slice(1),label,
          [['',all],...values.map(value=>[value,text(value)])]);
        if(!values.includes(state[key]))state[key]='';
        control.value=state[key];
        control.disabled=!values.length;
        control.addEventListener('change',()=>{
          state[key]=control.value;
          state.page=0;
          render();
        });
        tools.append(control);
      }
      const ordering=Object.entries(sortLabels).filter(([key])=>key!=='rank'||ranks.length);
      if(!ordering.some(([key])=>key===state.sort))state.sort='record';
      const sort=dropdown('observationSort','並び順',ordering);
      sort.value=state.sort;
      sort.addEventListener('change',()=>{
        state.sort=sort.value;
        state.page=0;
        render();
      });
      tools.append(sort);

      const count=node('p','observation-count');
      count.setAttribute('aria-live','polite');
      const grid=node('div','observation-grid');
      grid.setAttribute('role','group');
      grid.setAttribute('aria-label','発見した魔物');
      const empty=node('p','observation-empty');
      const pager=node('div','observation-pagination');
      const previous=button('前へ','observationPrev',()=>turn(-1,previous,next));
      const next=button('次へ','observationNext',()=>turn(1,next,previous));
      const position=node('span');
      position.setAttribute('aria-live','polite');
      pager.append(previous,position,next);
      const owned=new Set(story.roster.map(m=>m.species));
      const mark=RUI.choice([['','全記録'],['have','所持中'],['past','加入済'],['absent','加入済・不在'],['missing','未加入']],state.mark||'',v=>{state.mark=v;state.page=0;render()});
      body.append(mark,tools,count,grid,empty,pager);

      function applyQuery(){
        if(state.query===query.value)return;
        state.query=query.value;
        state.page=0;
        render();
      }
      query.addEventListener('input',event=>{if(!event.isComposing)applyQuery();});
      query.addEventListener('compositionend',applyQuery);
      function turn(delta,control,alternate){
        if(control.disabled)return;
        state.page+=delta;
        render();
        if(control.disabled)focus(alternate);
      }

      const compare={
        record:()=>0,
        name:(a,b)=>names.compare(a.name,b.name),
        rank:(a,b)=>(b.rankIndex ?? -1)-(a.rankIndex ?? -1),
        size:(a,b)=>(sizeOrder[b.size]||0)-(sizeOrder[a.size]||0),
      };
      function render(){
        const terms=normalize(state.query).trim().split(/\s+/u).filter(Boolean);
        const results=entries.filter(record=>{
          const filters=filtersById.get(record.id);
          const held=owned.has(record.id);
          if(state.mark==='have' && !held)return false;
          if(state.mark==='past' && !record.owned)return false;
          if(state.mark==='absent' && (!record.owned || held))return false;
          if(state.mark==='missing' && record.owned)return false;
          return (!state.rank || state.rank===filters.rank) &&
            (!state.family || state.family===filters.family) &&
            (!state.size || state.size===filters.size) &&
            terms.every(term=>normalize(record.name).includes(term));
        });
        results.sort(compare[state.sort]);
        const pages=Math.max(1,Math.ceil(results.length/PAGE_SIZE));
        state.page=Math.min(Math.max(0,state.page),pages-1);
        grid.replaceChildren(...results.slice(state.page*PAGE_SIZE,(state.page+1)*PAGE_SIZE).map(record=>{
          const tile=button(null,null,()=>{
            if(!tile.isConnected)return;
            state.selected=record.id;
            detail(record.id);
          },'observation-tile');
          tile.dataset.observationSpecies=String(record.id);
          tile.dataset.selected=String(record.id===state.selected);
          tile.setAttribute('aria-label',describe(record));
          tile.title=describe(record);
          const picture=portrait(record);
          if(picture)tile.append(picture);
          MonsterStatus.append(tile,MonsterStatus.fromRecord(record));
          tile.append(node('strong','observation-tile-name',record.name));
          return tile;
        }));
        count.hidden=!entries.length || ![state.query,state.rank,state.family,state.size,state.mark].some(Boolean);
        count.textContent=number.format(results.length)+'種';
        grid.hidden=!results.length;
        empty.hidden=Boolean(results.length);
        empty.textContent=entries.length?'条件に合う魔物はいない。':'まだ記録がない。魔物を発見すると、ここに載る。';
        previous.disabled=state.page===0;
        next.disabled=state.page===pages-1;
        pager.hidden=pages===1;
        position.textContent=(state.page+1)+' / '+pages+' ページ';
      }

      render();
      show('observation','観測帖',body,footer(back),back);
      const returned=prefer==='species' && Number.isSafeInteger(state.selected) &&
        grid.querySelector('[data-observation-species="'+state.selected+'"]');
      const returnControl=prefer==='rewards'?rewards:prefer==='guide'?actions.querySelector('#observationGuide'):null;
      focus(returned || returnControl || grid.querySelector('button') || rewards);
    }

    function facts(body,title,items) {
      const values=items.filter(([,value])=>value!=null&&value!=='');
      if(!values.length)return;
      const section=node('section','observation-detail-section');
      const list=node('dl','observation-facts');
      for(const [label,value] of values){
        const item=node('div');
        item.append(node('dt','',label),node('dd','',value));
        list.append(item);
      }
      section.append(node('h3','',title),list);
      body.append(section);
    }

    function detail(id) {
      const record=Observation.detail(story,id);
      if(!record){roster();return;}
      const body=page('observation-detail');
      const title=node('header','observation-detail-head');
      const picture=portrait(record);
      if(picture)title.append(picture);
      const copy=node('div','observation-detail-copy');
      copy.append(node('p','',ownedLabel(record)));
      MonsterStatus.append(copy,MonsterStatus.fromRecord(record));
      title.append(copy);
      body.append(title);
      facts(body,'遭遇記録',[
        ['確認した場所',record.habitats.length?record.habitats.join('・'):'場所の記録なし']
      ]);
      facts(body,'基本情報',[
        ['ランク',record.rank],['サイズ',record.size],['系統',record.family],['属性',record.element],
        ['入手',record.acquisition],['属性耐性',record.resistance],['得意な能力',record.aptitude?.join('・')]
      ]);
      if(record.description){
        const info=node('section','observation-detail-section');
        info.append(node('h3','','観察記録'),node('p','',record.description));
        body.append(info);
      }
      if(record.stats){
        facts(body,'基礎能力',Object.entries(statLabels).map(([key,label])=>[label,record.stats[key]]));
      }
      if(record.initialSkills?.length){
        const skills=node('section','observation-detail-section');
        const names=node('ul');
        for(const skill of record.initialSkills)names.append(node('li','',skill));
        skills.append(node('h3','','種族のスキル候補'),names);
        body.append(skills);
      }
      if(record.traits?.length){
        const info=node('section','observation-detail-section');
        const list=node('ul');
        info.append(node('p','','仲間の行動回数　'+record.actionName));
        for(const trait of record.traits){
          const label=typeof trait==='string'?trait:trait.name;
          if(!label)continue;
          const item=node('li');
          item.append(node('strong','',label));
          if(trait.desc || trait.description)item.append(node('p','',trait.desc || trait.description));
          list.append(item);
        }
        if(list.children.length){
          info.append(node('h3','','特性'),list);
          body.append(info);
        }
      }
      const previous=startId===id&&back?back:()=>roster('species');
      show('observation-detail',record.name,body,footer(previous,startId===id&&back?'メモに戻る':'観測帖に戻る'),previous);
      focus(document.getElementById('observationBack'));
    }

    function showRewards(feedback='',focusRow=null) {
      const body=page('observation-rewards');
      body.append(node('p','observation-count',progressLabels().join('　')));
      if(feedback){
        const status=node('p','observation-status',feedback);
        status.setAttribute('role','status');
        body.append(status);
      }
      const rows=ObservationRewards.list(story,Boolean(canClaim?.()));
      if(!rows.length)body.append(node('p','observation-empty','受け取れる報酬はまだない。'));
      for(const row of rows){
        const panel=node('article','observation-reward');
        const copy=node('div','observation-reward-copy');
        copy.append(node('h3','',number.format(row.count)+'種'));
        if(row.name)copy.append(node('p','observation-reward-name',row.name));
        panel.dataset.step=row.count;
        if(row.book){const icon=new Image();icon.src=row.book.icon;icon.alt='';copy.firstChild.prepend(icon)}
        panel.append(copy);
        const status=row.state;
        if(status==='ready'){
          const take=button('受け取る',null,async()=>{
            if(!take.isConnected || take.disabled || body.closest('dialog')?.open===false)return;
            const inTown=Boolean(canClaim?.());
            if(!inTown){
              showRewards('報酬は街で受け取れる。');
              return;
            }
            if(canCommit?.()===false){
              showRewards('別の画面で記録が更新された。観測帖を開き直してから受け取れる。');
              return;
            }
            take.disabled=true;
            const receipt=await receive?.(row.count);
            if(!body.isConnected)return;
            const back=()=>showRewards('',row.count);
            if(receipt?.ok&&row.book&&guide){
              show('bookReceived',row.book.name,node('p','observation-status',receipt.message),[
                {label:'特殊配合の手引きを見る',primary:true,stay:true,run:()=>guide(back)},
                {label:'閉じる',stay:true,run:back}],back);
            }else showRewards(receipt?.message||'報酬を受け取れなかった。',receipt?.ok?row.count:null);
          },'observation-claim');
          take.dataset.observationClaim=String(row.count);
          take.setAttribute('aria-label',number.format(row.count)+'種の報酬を受け取る');
          panel.append(take);
        }else panel.append(node('span','observation-status',rewardStatus[status] || '未達成'));
        body.append(panel);
      }
      const previous=()=>roster('rewards');
      show('observation-rewards','観測報酬',body,footer(previous,'観測帖に戻る'),previous);
      if(focusRow){const p=body.querySelector('[data-step="'+focusRow+'"]');if(p){p.tabIndex=-1;p.focus();p.scrollIntoView({block:'center'});return}}
      focus(body.querySelector('.observation-claim') || document.getElementById('observationBack'));
    }

    if(startId&&Observation.detail(story,startId))detail(startId);
    else if(startAtRewards)showRewards();
    else roster();
  }

  return Object.freeze({open});
})();
