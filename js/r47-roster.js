/* The same face sheet is used by the keeper and the craftsman. This panel
 * never moves a monster or spends anything. A selection returns to the
 * facility's own validation / confirmation routines, including exchanges. */
window.WhistleRoster=(()=>{
  'use strict';
  const size=15;
  const {RANKS,SIZES,SPECIES}=BattleData;
  const name=m=>m.nickname||SPECIES[m.species].name;
  const el=(tag,cls,txt='')=>{
    const a=document.createElement(tag);a.className=cls;a.textContent=txt;return a;
  };
  function action(label,cls,fn){
    const b=el('button',cls,label);
    b.type='button';
    b.onclick=()=>{if(b.isConnected&&!b.disabled)fn(b)};
    return b;
  }
  function pic(m,s){
    const img=MonsterArt.image(m.species,m.uid,s);
    if(!img)return el('span','ep-placeholder','？');
    img.alt='';return img;
  }
  const about=m=>name(m)+'　Lv.'+m.lv+'　'+RANKS[SPECIES[m.species].rank]+'ランク　#'+m.uid;
  const focus=b=>b?.focus({preventScroll:true});
  const orderNames={acquired:'入手順',new:'新しい順',favorite:'♥ 優先',name:'名前順',rank:'ランク順',lv:'Lv順',plus:'＋値順',size:'サイズ順'};
  const attrs={hp:'HP',mp:'MP',atk:'攻撃力',def:'守備力',spd:'素早さ',wis:'賢さ'};
  // Native selects cover the whole phone. Keep the current sheet underneath
  // a compact choice grid. Long sets (families) get their own page controls.
  function chooser(title,entries,selected,change,{prompt,columns:preferred}={}){
    const trigger=action('','ep-select',open);
    trigger.setAttribute('aria-haspopup','dialog');
    function assign(value){
      const row=prompt?['',prompt]:entries.find(([k])=>k===value)||entries[0];
      trigger.value=row[0];trigger.textContent=row[1];
      trigger.setAttribute('aria-label',title+'　'+row[1]);
    }
    trigger.setChoice=assign;
    assign(selected);
    function open(){
      const pop=el('dialog','ep-hint ep-chooser');
      pop.setAttribute('aria-label',title);
      const head=el('div','ep-choice-head'),grid=el('div','ep-options'),nav=el('div','ep-choice-pages');
      const cancel=action('×','',()=>close());
      cancel.setAttribute('aria-label','閉じる');
      head.append(el('h3','',title),cancel);
      grid.setAttribute('role','group');grid.setAttribute('aria-label',title);
      const wide=innerHeight<495&&innerWidth>=540;
      const columns=preferred||(entries.length>16?4:wide&&entries.length>4?4:entries.length>10?3:2);
      const limit=columns*(wide?4:innerHeight<500?5:6);
      const pages=Math.ceil(entries.length/limit);
      const previous=action('‹ 前へ','',()=>turn(-1)),next=action('次へ ›','',()=>turn(1));
      const count=el('span','');
      nav.append(previous,count,next);nav.hidden=pages===1;
      grid.style.setProperty('--columns',columns);
      const index=entries.findIndex(([k])=>k===trigger.value);
      let page=Math.max(0,Math.floor(index/limit));
      function render(){
        previous.disabled=page===0;next.disabled=page===pages-1;
        count.textContent=(page+1)+' / '+pages;
        grid.replaceChildren();
        for(const [key,text] of entries.slice(page*limit,(page+1)*limit)){
          const choice=action(text,'ep-option',()=>{
            if(!pop.open)return;
            close();
            if(trigger.value===key)return;
            assign(key);change(key);
          });
          choice.dataset.value=key;
          choice.setAttribute('aria-pressed',String(trigger.value===key));
          choice.autofocus=key===trigger.value;
          grid.append(choice);
        }
      }
      function turn(delta){
        if(page+delta<0||page+delta>=pages)return;
        page+=delta;render();
        focus(grid.querySelector('[aria-pressed=true]')||grid.firstElementChild);
      }
      function move(delta){
        const start=page*limit;
        const from=Array.from(grid.children).indexOf(document.activeElement);
        const dest=Math.min(entries.length-1,Math.max(0,from<0?start:start+from+delta));
        if(Math.floor(dest/limit)!==page){page=Math.floor(dest/limit);render()}
        focus(grid.children[dest%limit]);
      }
      pop.addEventListener('keydown',e=>{
        if(e.key==='ArrowUp'||e.key==='ArrowDown'){
          e.preventDefault();move(e.key==='ArrowUp'?-columns:columns);
        }
      });
      pop.append(head,grid,nav);render();
      const close=workshopDialog(trigger,pop,move);
      if(close&&index<0)focus(grid.firstElementChild);
    }
    return trigger;
  }
  function findRows(story,q,sort,species){
    const rows=story.roster.filter(m=>(!species||m.species===species)&&
      (!q.weapon||!!m.weapon===(q.weapon==='on'))&&
      (!q.heart||!!m.favorite===(q.heart==='yes'))&&Individual.matches(m,story,q));
    if(sort==='name')return rows.sort((a,b)=>name(a).localeCompare(name(b),'ja')||a.uid-b.uid);
    if(sort==='acquired')return rows.sort((a,b)=>a.uid-b.uid);
    const scores=new Map(rows.map(m=>[m.uid,sort==='new'?m.uid:sort==='favorite'?Number(!!m.favorite):
      ['size','rank'].includes(sort)?SPECIES[m.species][sort]:Object.hasOwn(attrs,sort)?Companions.battleStats(m)[sort]:m[sort]]));
    return rows.sort((a,b)=>scores.get(b.uid)-scores.get(a.uid)||a.uid-b.uid);
  }
  function textInput(label,value,numeric,enter){
    const box=el('input','ep-input');
    box.setAttribute('aria-label',label);
    box.type=numeric?'text':'search';box.inputMode=numeric?'numeric':'search';box.enterKeyHint=numeric?'done':'search';
    box.value=value||'';box.autocomplete='off';box.maxLength=numeric?3:80;
    let composing=false;
    box.addEventListener('compositionstart',()=>composing=true);
    box.addEventListener('compositionend',()=>composing=false);
    box.onkeydown=e=>{
      if(e.isComposing||composing||e.keyCode===229){e.stopPropagation();return}
      if(e.key==='Enter'&&!e.repeat){e.preventDefault();e.stopPropagation();enter()}
    };
    return box;
  }
  function board(s,state,cfg){
    const {parents,show,redraw,equipment}=cfg;
    const defaults={party:parents?'':'reserve'};
    const q=state.filters??={...defaults};
    const orders={...orderNames};
    if(parents||equipment){
      orders.acquired='登録順';
      for(const [key,label] of Object.entries(attrs))orders[key]=label+'順';
    }
    state.order??='acquired';state.badge??=parents?'rank':'size';
    const rows=state.rows=findRows(s,q,state.order,state.species);
    const total=Math.max(1,Math.ceil(rows.length/size));
    const changed=!!state.species||Object.keys(q).some(k=>(q[k]||'')!==(defaults[k]||''));
    if(Number.isInteger(state.nearest)){
      const saved=rows.findIndex(m=>m.uid===state.uid);
      const idx=saved>=0?saved:Math.min(Math.max(0,state.nearest),rows.length-1);
      state.uid=rows[idx]?.uid??(!parents&&!changed?s.party[0]:null)??null;
      delete state.nearest;
      state.reveal=true;
    }else if(!parents&&state.uid===undefined)state.uid=rows[0]?.uid??s.party[0]??null;
    if(state.reveal){
      const at=rows.findIndex(m=>m.uid===state.uid);
      if(at>=0)state.page=Math.floor(at/size);
      delete state.reveal;
    }
    state.page=Math.max(0,Math.min(state.page||0,total-1));
    const root=el('section','ep-board ep-plate'),tools=el('div','ep-tools'),faces=el('div','ep-faces'),nav=el('div','ep-nav');
    root.setAttribute('aria-label',parents?'親を選ぶ':'仲間の一覧');
    // Size a short search to its results, but don't shift controls while paging.
    if(parents&&rows.length<=10)root.classList.add('ep-brief');
    root.style.setProperty('--faces-rows',Math.max(1,Math.min(3,Math.ceil(rows.length/5))));
    function again(selector){
      redraw();
      focus(document.querySelector('#dialogBody .ep-board '+selector));
    }
    function apply(next,species){
      if(JSON.stringify(next)!==JSON.stringify(q)||state.species!==species){
        state.filters=next;state.species=species;state.page=0;
        if(!parents){state.uid=null;state.nearest=0}
      }
      again('.ep-filter');
    }
    function clear(){apply({...defaults},undefined)}
    function filters(){
      const edit={...q};
      let species=state.species;
      const view=el('div','ep-view ep-find ep-compact');
      const count=el('strong','ep-amount');
      count.setAttribute('aria-live','polite');
      const update=()=>{count.textContent='該当 '+findRows(s,edit,'acquired',species).length+'体'};
      const form=el('div','ep-fields');
      const search=textInput('名前・愛称・種族・#個体番号',edit.query,false,accept);
      search.placeholder='名前・種族・#個体番号';
      search.oninput=()=>{edit.query=search.value;update()};
      search.id='epSearch';
      const searchRow=el('label','ep-search-row','複数の条件は空白で区切れます');
      searchRow.append(search);
      view.append(searchRow);
      if(species)view.append(action(SPECIES[species].name+' の指定を外す　×','ep-clear-species',b=>{
        species=undefined;b.remove();update();
      }));
      function field(k,title,opts,all='すべて'){
        const label=el('div','ep-field',title);
        const item=chooser(title,[['',all],...opts],edit[k],val=>{edit[k]=val;update()});
        item.dataset.filter=k;label.append(item);form.append(label);
      }
      const x=Observation.entries(s).some(row=>SIZES[SPECIES[row.id].size]==='X');
      field('party','所属',[['reserve','控え'],['active','出撃中']],'全員');
      field('rank','ランク',Observation.visibleRanks(s).map(r=>[r,r]));
      field('size','サイズ',SIZES.flatMap((v,i)=>v&&(v!=='X'||x)?[[v,v+'・'+i+'枠']]:[]));
      field('family','系統',[...new Set(s.roster.map(m=>SPECIES[m.species].family))].sort((a,b)=>a.localeCompare(b,'ja')).map(v=>[v,v]));
      field('element','属性',Object.entries(BattleData.ELEMENTS).map(([k,v])=>[k,v.name]));
      field('weapon','武器',[['on','装備あり'],['off','装備なし']]);
      field('heart','お気に入り',[['yes','♥ あり'],['no','なし']]);
      field('protected','配合保護',[['yes','保護中'],['no','未保護']]);
      if(parents||equipment){
        const label=el('label','','最低Lv');
        const lv=textInput('最低Lv',edit.level,true,accept);lv.placeholder='指定なし';
        lv.oninput=()=>{const v=Individual.text(lv.value);edit.level=/^\d+$/.test(v)?v:'';update()};
        label.append(lv);form.append(label);
        if(parents){
          const ready=action('配合できる親','ep-ready',()=>{
            edit.level=lv.value='10';edit.protected='no';
            form.querySelector('[data-filter=protected]').setChoice('no');update();
          });
          form.append(ready);
        }
      }
      view.append(form,count);update();
      const cancel=()=>again('.ep-filter');
      function accept(){if(view.isConnected)apply(edit,species)}
      show('r47-filter','絞り込み',view,[{label:'戻る',stay:true,run:cancel},{label:'条件解除',stay:true,run:clear},
        {label:'絞り込む',id:'epApply',primary:true,stay:true,run:accept}],cancel);
    }
    const filter=action(changed?'絞り込み中':'絞り込み','ep-filter',filters);
    filter.setAttribute('aria-pressed',String(changed));
    const badge=action('','ep-badge',()=>{
      state.badge=state.badge==='rank'?'size':'rank';paint();
    });
    badge.setAttribute('aria-label','ランクとサイズの表示切替');
    const order=chooser('並べ替え',Object.entries(orders),state.order,v=>{
      state.order=v;state.page=0;
      if(!parents){state.uid=null;state.nearest=0}
      again('.ep-order');
    });
    order.classList.add('ep-order');tools.append(filter,badge,order);
    const turn=n=>{
      const p=Math.min(total-1,Math.max(0,n));
      if(p===state.page)return;
      const button=document.activeElement;
      state.page=p;paint();
      cfg.onPage?.();
      if(!button?.isConnected||button.disabled)focus(jump);
    };
    function jumpTo(){
      const view=el('div','ep-view ep-jump ep-compact');
      const label=el('label','','ページ番号　1 〜 '+total);
      const box=textInput('ページ番号',String(state.page+1),true,accept);
      const msg=el('p','ep-amount');
      msg.role='status';label.append(box);view.append(label,msg);
      const cancel=()=>again('.ep-count');
      function accept(){
        const v=Individual.text(box.value).trim();
        if(!/^\d+$/.test(v)||Number(v)<1||Number(v)>total){msg.textContent='1 〜 '+total+' の数字を入れてください。';return}
        state.page=Number(v)-1;cancel();
      }
      show('r47-jump','ページを指定',view,[{label:'戻る',stay:true,run:cancel},{label:'移動',id:'epJump',primary:true,stay:true,run:accept}],cancel);
      focus(box);box.select();
    }
    const navButton=(text,title,fn)=>{
      const b=action(text,'ep-flip',fn);b.setAttribute('aria-label',title);return b;
    };
    const first=navButton('«','先頭のページ',()=>turn(0)),prev=navButton('‹','前のページ',()=>turn(state.page-1));
    const next=navButton('›','次のページ',()=>turn(state.page+1)),last=navButton('»','最後のページ',()=>turn(total-1));
    const jump=action('','ep-count',jumpTo);
    jump.setAttribute('aria-live','polite');
    nav.append(first,prev,jump,next,last);
    if(changed&&total===1&&rows.length)nav.append(action('条件解除','rk-reset',clear));
    root.append(tools,faces,nav);
    function paint(){
      badge.textContent=state.badge==='rank'?'ランク':'サイズ';
      prev.disabled=first.disabled=state.page===0;
      next.disabled=last.disabled=state.page+1===total;
      const count=(q.party==='reserve'?'控え':q.party?'出撃':'')+rows.length+'体';
      jump.textContent=total===1?count:(state.page+1)+' / '+total+'　'+count;
      jump.setAttribute('aria-label',jump.textContent+(total>1?'　ページを指定':''));
      jump.disabled=total===1;
      const visible=rows.slice(state.page*size,(state.page+1)*size);
      if(equipment&&!visible.some(m=>m.uid===state.uid))state.uid=visible[0]?.uid??null;
      faces.replaceChildren();
      for(const m of visible){
        const b=action('','ep-card',()=>cfg.onPick(m)),def=SPECIES[m.species];
        b.dataset.member=m.uid;
        const side=parents?.indexOf(m.uid)??-1,chosen=parents?side>=0:state.uid===m.uid;
        const pinned=state.compare===m.uid;
        const mark=side>=0?'AB'[side]:chosen?'選':m.breedProtected?'保':m.hp===0?'倒':m.favorite?'♥':s.party.includes(m.uid)?'出':'';
        if(side>=0)b.dataset.parent=mark;
        b.setAttribute('aria-pressed',String(chosen));
        b.title=[about(m),SIZES[def.size]+'サイズ',side>=0?'親'+mark:'',m.breedProtected?'配合保護中':'',
          pinned?'比較の基準':'',m.favorite?'お気に入り':'',m.hp===0?'戦闘不能':'',s.party.includes(m.uid)?'出撃中':'控え'].filter(Boolean).join('　');
        b.setAttribute('aria-label',b.title);b.setAttribute('aria-haspopup','dialog');
        b.append(pic(m,s),el('b','ep-tag',state.badge==='rank'?RANKS[def.rank]:SIZES[def.size]));
        if(mark)b.append(el('span','ep-mark',mark));
        if(pinned)b.append(el('span','ep-mark ep-reference','比'));
        if(parents&&(m.lv<10||m.breedProtected))b.classList.add('ep-unfit');
        faces.append(b);
      }
      if(!rows.length){
        const empty=el('div','ep-empty');
        empty.append(el('strong','',changed?'条件に合う仲間はいません':parents?'仲間がいません':'控えの仲間はいません'));
        if(changed)empty.append(action('条件を解除','',clear));
        else if(!parents&&s.party.length)empty.append(action('全員を見る','',()=>apply({party:''},undefined)));
        faces.append(empty);
      }else if(parents&&total>1)while(faces.childElementCount<size)faces.append(el('span','ep-space'));
    }
    root.flip=delta=>turn(state.page+delta);
    let down=null,timer;
    faces.oncontextmenu=e=>e.preventDefault();
    faces.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      const b=e.target.closest('.ep-card');
      const m=b&&rows.find(m=>m.uid===+b.dataset.member);
      if(!rows.length)return;
      (b||faces).setPointerCapture(e.pointerId);
      down={x:e.clientX,y:e.clientY,id:e.pointerId};
      if(m)timer=setTimeout(()=>{
        if(!down||!b.isConnected)return;
        down=null;stopClick();cfg.onDetail(m);
      },520);
    };
    faces.onpointermove=e=>{
      if(down&&down.id===e.pointerId&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>9){
        clearTimeout(timer);down.moved=true;
      }
    };
    faces.onpointercancel=()=>{clearTimeout(timer);down=null};
    faces.onpointerup=e=>{
      if(!down||down.id!==e.pointerId)return;
      clearTimeout(timer);
      const dx=e.clientX-down.x,dy=e.clientY-down.y;
      if(down.moved||Math.hypot(dx,dy)>12)stopClick();
      down=null;
      if(Math.abs(dx)>30&&Math.abs(dx)>Math.abs(dy)*1.25)root.flip(dx<0?1:-1);
    };
    paint();return root;
  }
  // A held tile can be detached before pointerup. Cancel only that gesture's
  // synthetic click, even if it lands on controls in a newly opened panel.
  let suppress=false;
  function stopClick(){suppress=true}
  document.addEventListener('pointerdown',()=>{suppress=false},true);
  document.addEventListener('click',e=>{
    if(suppress&&e.detail>0){e.preventDefault();e.stopImmediatePropagation();suppress=false}
  },true);
  document.addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.isComposing||e.altKey||e.metaKey||e.ctrlKey||e.target.closest('input,select,textarea,[contenteditable],.ep-hint'))return;
    const panel=document.querySelector('#modal[open]:not([inert]):not(:has(dialog[open])) .ep-board');
    if(panel?.flip&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();e.stopPropagation();panel.flip(e.key==='ArrowLeft'?-1:1);
    }
  },true);
  // Read-only details and keeper management share one header and tab layout.
  function memberView(s,m,picker,{portrait=pic(m,s),notice='',...options}={}){
    const d=Companions.details(m),view=el('div','ep-view rk-details');
    const card=el('section','ep-plate rk-profile'),copy=el('div','rk-copy');
    const line=el('div','rk-line'),pinHost=el('div','rk-compare');
    const flags=[s.party.includes(m.uid)?'出撃中':'控え',d.family+'　'+d.element+'属性',
      m.hp<=0?'戦闘不能':'',m.favorite?'♥':'',m.breedProtected?'保護中':'',d.awakened?'✦覚醒':''];
    line.append(el('strong','',d.name));
    copy.append(line,el('span','rk-tags','Lv.'+d.level+' ＋'+d.plus+'　'+d.rank+'ランク　'+d.size+'・'+d.slots+'枠'),
      el('span','rk-flags',flags.filter(Boolean).join('　')));
    if(m.nickname)copy.append(el('span','rk-species',d.speciesName));
    pinHost.append(el('span','','#'+m.uid));
    portrait.draggable=false;
    card.append(portrait,copy,pinHost);
    if(notice){
      const note=el('span','rk-note',notice);
      note.id='ranchActionStatus';note.setAttribute('role','status');card.append(note);
    }
    view.append(card,stats(s,m,picker,{...options,detail:d,pinHost}));
    return view;
  }
  // One table for the profile and the workshop. Only training owns spend controls.
  function milestones(preview,{blocked=()=>false,stored=()=>false,positions=new Map()}={}){
    const bar=el('div','ep-tree-head'),title=el('b',''),units=el('span','','習得表 ・ 必要SP');
    const nav=el('div','ep-tier-nav'),count=el('span','');
    const grid=el('div','ep-milestones');
    grid.setAttribute('role','group');
    title.setAttribute('aria-live','polite');
    let current,per=0;
    const pageButton=(name,delta)=>{
      const b=action(delta<0?'‹':'›','',()=>{
        if(blocked())return;
        positions.set(current.id,(Math.floor(positions.get(current.id)/per)+delta)*per);
        paint();
        if(b.disabled)focus(delta<0?next:prev);
      });
      b.setAttribute('aria-label',delta<0?'習得表の前のページ':'習得表の次のページ');
      b.id=name;return b;
    };
    const prev=pageButton('epTierPrev',-1),next=pageButton('epTierNext',1);
    nav.append(prev,count,next);bar.append(title,units,nav);
    preview.append(bar,grid);
    function paint(){
      const total=current.tiers.length,at=positions.get(current.id);
      const start=Math.floor(at/per)*per;
      grid.setAttribute('aria-label',current.name+'の習得表　必要SP');
      const pages=Math.ceil(total/per);
      count.textContent=(1+start/per)+' / '+pages;
      prev.disabled=start===0;next.disabled=start+per>=total;
      nav.hidden=pages<2;units.textContent=pages>1?'必要SP':'習得表 ・ 必要SP';
      grid.style.gridTemplateRows='repeat('+Math.max(1,Math.ceil(Math.min(per,total)/2))+', minmax(0,54px))';
      grid.replaceChildren();
      const upcoming=current.tiers.findIndex(t=>!t.learned);
      for(let i=start;i<Math.min(total,start+per);i++){
        const t=current.tiers[i];
        const button=action('','ep-tier',b=>{if(!blocked())skillHint(b,current,i,stored(current))});
        button.dataset.tier=i;
        button.setAttribute('aria-haspopup','dialog');
        button.setAttribute('aria-label',t.points+' SP　'+t.name+'　'+(t.learned?'習得済み':'未習得'));
        button.append(el('b','',(t.learned?'✓':'')+t.points),el('span','',t.name));
        if(t.learned)button.classList.add('ep-learned');
        if(i===upcoming)button.classList.add('ep-upcoming');
        grid.append(button);
      }
    }
    // Measure the room below the school rows. The buttons above stay put.
    function fit(force=false){
      if(!grid.isConnected||!current)return;
      const room=grid.clientHeight,rows=Math.ceil(current.tiers.length/2);
      const capacity=2*(rows*35-4<=room?rows:Math.max(1,Math.floor((room+4)/38)));
      if(!force&&capacity===per)return;
      per=capacity;
      if(!positions.has(current.id)){
        const i=current.tiers.findIndex(t=>!t.learned);
        positions.set(current.id,i<0?0:i);
      }
      paint();
    }
    const observer=new ResizeObserver(()=>{
      if(!grid.isConnected){observer.disconnect();return}
      fit();
    });
    return row=>{
      if(row===current)return;
      current=row;title.textContent=row.name;
      grid.style.setProperty('--tier-rows',Math.ceil(row.tiers.length/2));
      fit(true);
      observer.observe(grid);
    };
  }
  // Let the reader page through the collection without leaving the profile.
  function profilePages(root,state,key,rows,limit,summary,draw){
    const wrap=el('div','ep-profile-body'),bar=el('div','ep-profile-bar');
    const pages=Math.ceil(rows.length/limit);
    const count=el('span',''),nav=el('div','ep-tier-nav');
    const prev=action('‹','',()=>show(-1)),next=action('›','',()=>show(1));
    prev.setAttribute('aria-label','前の'+key);next.setAttribute('aria-label','次の'+key);
    nav.append(prev,count,next);bar.append(el('small','ep-status',summary),nav);nav.hidden=pages<2;
    root.append(bar,wrap);
    function show(delta){
      const page=state[key]=Math.max(0,Math.min(pages-1,(state[key]||0)+delta));
      prev.disabled=page===0;next.disabled=page+1>=pages;
      count.textContent=(page+1)+' / '+pages;
      wrap.replaceChildren();
      draw(wrap,rows.slice(page*limit,(page+1)*limit));
      const button=delta>0?next:prev;
      if(delta&&button.disabled)focus(delta>0?prev:next);
    }
    show(0);
  }
  function schoolView(root,d,state,story=null,onSelect){
    const rows=d.skills.concat(d.reserveSkills);
    if(!rows.length){root.append(el('p','','現在の系統はありません。'));return}
    const stored=row=>d.reserveSkills.some(item=>item.id===row.id);
    const limit=8,selected=rows.findIndex(row=>row.id===state.skill);
    if(selected>=0)state['系統']=Math.floor(selected/limit);
    const summary='活動 '+d.skills.length+'/'+d.skillCapacity+'　保留 '+d.reserveSkills.length+'　未使用 '+d.sp+' SP';
    profilePages(root,state,'系統',rows,limit,summary,(wrap,group)=>{
      const list=el('div','ep-profile-schools'),preview=el('section','ep-glance');
      const display=milestones(preview,{stored,positions:state.positions});
      wrap.append(list,preview);
      function select(row){
        state.skill=row.id;
        onSelect?.();
        for(const b of list.children)b.setAttribute('aria-pressed',String(b.dataset.schoolId===row.id));
        display(story?{...row,warning:schoolNotes(story,row).warning}:row);
      }
      for(const row of group){
        const button=action('','',()=>select(row));
        button.dataset.schoolId=row.id;
        if(stored(row))button.append(el('small','','保留'));
        button.append(el('span','',row.name),el('b','',row.points+(story?' / '+row.max:' SP')));
        button.setAttribute('aria-label',(stored(row)?'保留　':'')+row.name+'　'+row.points+(story?' / '+row.max:'')+' SP');
        list.append(button);
      }
      select(group.find(row=>row.id===state.skill)||group[0]);
    });
  }
  function moveView(root,d,state){
    const rows=d.moves.map(row=>({title:row.name,label:row.source+'　消費MP '+row.mp,text:row.description}));
    profilePages(root,state,'特技',rows,3,'特技 '+rows.length+' 種　　現在MP '+d.mp+' / '+d.maxMp,(wrap,group)=>{
      wrap.classList.add('ep-profile-moves');
      for(const row of group){
        const button=action('','ep-move',b=>hint(b,{rows,index:rows.indexOf(row)}));
        const head=el('div','ep-tree-head');
        head.append(el('strong','',row.title),el('span','',row.label));
        button.append(head,el('p','',row.text));button.setAttribute('aria-haspopup','dialog');
        wrap.append(button);
      }
    });
  }
  // Only the smaller child preview uses a hint card.
  function traitList(d){
    const rows=el('div','rk-traits');
    rows.setAttribute('aria-label','特性と効果');
    if(!d.traits.some(t=>t.name===d.actionName))
      rows.append(el('div','ep-status','行動回数　'+d.actionName));
    for(const t of d.traits){
      const item=el('section','rk-trait'),head=el('div','rk-line');
      head.append(el('strong','',t.name),el('small','',t.kind));
      item.append(head,el('p','',t.description));
      rows.append(item);
    }
    return rows;
  }
  function keeperStats(d){
    const info=el('div','rk-facts');
    const line=(key,value)=>{
      const row=el('div','rk-line');
      row.append(el('small','',key),el('span','',value));info.append(row);
    };
    line('装備',d.weapon?.name||'なし');
    line('作戦',d.tactic.name);
    line('未使用SP',d.sp+' SP');
    line(d.awakened?'✦ 星昇覚醒済':'レベル上限','Lv.'+d.levelCap);
    if(d.xpRemaining)line('次のレベルまで',d.xpRemaining+' EXP');
    return info;
  }
  function stats(s,m,picker,profile){
    const d=profile.member||profile.detail,root=el('section','ep-stats-view ep-plate');
    const tabs=el('div','ep-tabs'),state=profile.state||{positions:new Map()};
    const labels=['能力','特性','スキル','特技'];
    if(profile.management)labels.push('個体管理');
    const controls=labels.map((label,i)=>action(label,'',b=>{
      if(b.getAttribute('aria-pressed')!=='true'){render(i);focus(b)}
    }));
    if(profile.management){
      controls[0].id=profile.member?'partyOverview':'ranchDetailsOverview';
      controls[4].id=profile.member?'partyManage':'ranchManage';
    }
    tabs.setAttribute('role','group');
    tabs.setAttribute('aria-label','仲間の詳細');
    controls[1].disabled=!d.traits.length;
    // Keep the comparison local to this visit. Only retain a UID across saves.
    const pin=action('比較','ep-pin',()=>{
      if(other())delete picker.compare;else picker.compare=m.uid;
      render(0);focus(pin);
    });
    const other=()=>s.roster.find(row=>row.uid===picker.compare);
    tabs.append(...controls);
    profile.pinHost?.append(pin);
    function render(i){
      const ref=other(),base=ref&&ref!==m?Companions.battleStats(ref):null;
      pin.textContent=ref?'比較解除':'比較';
      pin.setAttribute('aria-pressed',String(!!ref));
      pin.title=ref?'比較を終了する':'この仲間を比較の基準にする';
      pin.setAttribute('aria-label',pin.title);
      controls.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
      profile.onTab?.(i);
      root.dataset.section=['stats','traits','skills','moves','manage'][i];
      root.replaceChildren(tabs);
      if(i===0){
        if(ref)root.append(el('div','ep-status ep-versus',base?name(ref)+' #'+ref.uid+' との差（装備込み）':profile.member?'比較の基準です。上の顔を選ぶと能力の差が出ます。':'比較の基準にしました。ほかの仲間の詳細を開いてください。'));
        const table=el('div','ep-attributes');
        for(const [k,title] of Object.entries(attrs)){
          const item=el('div','ep-stat');
          item.append(el('span','',title),el('strong','',(k==='hp'||k==='mp'?d[k]+' / ':'')+d.stats[k]));
          if(base){
            const diff=d.stats[k]-base[k];
            const delta=el('span',diff>0?'ep-up':diff<0?'ep-down':'',diff===0?'±0':diff>0?'＋'+diff:String(diff));
            item.classList.add('ep-stat-diff');item.append(delta);
          }
          table.append(item);
        }
        if(profile.overview)profile.overview(root,table);
        else root.append(table,keeperStats(d));
      }else if(i===1)root.append(traitList(d));
      else if(i===2)schoolView(root,d,state,profile.member?s:null,profile.onSchool);
      else if(i===3)moveView(root,d,state);
      else profile.management(root);
    }
    const tab=profile.tab??(profile.manage?4:0);
    render(controls[tab]?.disabled?0:tab);
    return root;
  }
  function details(story,m,back,show,picker){
    const view=memberView(story,m,picker);
    show('r47-detail','仲間の詳細',view,[{label:'戻る',stay:true,run:back}],back);
  }
  // Keep the workshop in place. A native child dialog blocks taps on the
  // spend/confirm buttons underneath and takes only its content's height.
  function workshopDialog(trigger,popup,onArrow,onClose,canClose=()=>true){
    const body=trigger.closest('#modal')?.querySelector('#dialogBody');
    const owner=trigger.closest('.ep-sheet,.ep-view')||body?.querySelector(':scope>:is(.ep-sheet,.ep-view)')||body;
    if(!owner?.isConnected||owner.querySelector('dialog[open]'))return;
    function close(){
      if(!popup.open||!canClose())return;
      popup.close();popup.remove();onClose?.();
      if(trigger.isConnected)focus(trigger);
    }
    popup.addEventListener('cancel',e=>{e.preventDefault();close()});
    popup.addEventListener('keydown',e=>{
      e.stopPropagation();
      if(e.repeat&&['Enter',' ','Spacebar'].includes(e.key))e.preventDefault();
      if(e.key==='Escape'){
        e.preventDefault();if(!e.repeat)close();
      }else if(onArrow&&['ArrowLeft','ArrowRight'].includes(e.key)){
        e.preventDefault();onArrow(e.key==='ArrowLeft'?-1:1);
      }
    });
    popup.addEventListener('click',e=>{
      if(e.target!==popup)return;
      const r=popup.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
    });
    owner.append(popup);popup.showModal();
    return close;
  }
  function hint(trigger,{rows,index=0,confirm,accept,confirmId}){
    if(!rows.length)return;
    const popup=el('dialog','ep-hint');
    const label=el('div','ep-hint-label'),heading=el('h3',''),copy=el('p','');
    const content=el('div','ep-hint-copy'),nav=el('div','ep-hint-nav');
    content.setAttribute('aria-live','polite');
    const many=rows.length>1;
    const turn=delta=>{
      index=(index+delta+rows.length)%rows.length;
      const row=rows[index];
      label.textContent=row.label||'';
      if(many)label.append(el('span','',(index+1)+' / '+rows.length));
      heading.textContent=row.title;
      copy.textContent=row.text||'';
      copy.hidden=!copy.textContent;
      popup.setAttribute('aria-label',row.title);
    };
    const close=action('閉じる','ep-hint-close',()=>dismiss());
    close.autofocus=true;
    if(many)nav.append(action('‹ 前','ep-hint-prev',()=>turn(-1)));
    nav.append(close);
    if(many)nav.append(action('次 ›','ep-hint-next',()=>turn(1)));
    if(accept){
      const yes=action(confirm,'primary ep-hint-confirm',()=>{dismiss();accept()});
      if(confirmId)yes.id=confirmId;
      nav.append(yes);
    }
    content.append(label,heading,copy);popup.append(content,nav);turn(0);
    const dismiss=workshopDialog(trigger,popup,many?turn:null);
  }
  function skillHint(button,row,index,stored=false){
    const rows=row.tiers.map(t=>({
      label:(stored?'保留 ・ ':'')+row.name+'　'+t.points+' SP',
      title:t.name,
      text:(t.learned?'習得済み':t.points<=row.points?'習得予定':'未習得')+(t.mp!=null?'　消費MP '+t.mp:'')+
        (t.description&&t.description!==t.name?'\n'+t.description:'')+
        (row.warning?'\n'+row.warning:'')+
        (stored?'\n保留中は効果がなく、配合で継承できません。':'')
    }));
    hint(button,{rows,index});
  }
  // Party training and the workshop share both panes. Looking at a school
  // never runs the separate action on its right.
  function skillBoard({rows,selected,label,valueLabel,status,onSelect,blocked=()=>false}){
    const board=el('section','ep-skill-board');
    const upper=el('section','ep-board-preview'),header=el('div','ep-tier-title');
    const title=el('div','ep-tier-name'),tiers=el('div','ep-board-tiers');
    title.setAttribute('aria-live','polite');
    const range=el('span','ep-board-range');
    header.append(title,range,el('span','','必要SP'));
    upper.append(header,tiers);
    const lower=el('section','ep-board-schools'),heading=el('div','ep-board-heading');
    const summary=el('b','',status);
    summary.setAttribute('role','status');
    heading.append(el('span','',label),el('span','',valueLabel),summary);
    const list=el('div','ep-board-list');
    list.setAttribute('role','group');list.setAttribute('aria-label',label);
    lower.append(heading,list);board.append(upper,lower);
    // Overlay a persistent scroll thumb on phones where the OS hides it.
    function scrollIndicator(pane,counter){
      const thumb=el('i','ep-board-thumb');
      thumb.setAttribute('aria-hidden','true');
      pane.after(thumb);
      function update(){
        const visible=pane.clientHeight,total=pane.scrollHeight;
        thumb.hidden=total<=visible+1;
        if(thumb.hidden){
          if(counter)counter.textContent='';
          return;
        }
        const height=Math.max(14,visible*visible/total);
        const pos=(visible-height)*pane.scrollTop/(total-visible);
        thumb.style.height=height+'px';
        thumb.style.transform='translateY('+(pane.offsetTop+pos)+'px)';
        if(counter){
          const step=pane.firstElementChild.getBoundingClientRect().height;
          const first=Math.floor((pane.scrollTop+1)/step)+1;
          const last=Math.min(pane.childElementCount,Math.ceil((pane.scrollTop+visible-1)/step));
          counter.textContent=first+'–'+last+' / '+pane.childElementCount;
        }
      }
      pane.addEventListener('scroll',update,{passive:true});
      return update;
    }
    const updateTiers=scrollIndicator(tiers,range),updateList=scrollIndicator(list);
    const entries=[];
    let current;
    // Show provisional gains in the existing list, including while adjusting
    // the amount. A preview never changes the learned flags or the member.
    function displayPoints(points){
      const {row}=current;
      const next=row.tiers.findIndex(t=>t.points>points);
      row.tiers.forEach((t,index)=>{
        const b=tiers.children[index],gain=!t.learned&&t.points<=points;
        const state=t.learned?'習得済み':gain?'習得予定':index===next?'次の習得':'未習得';
        b.setAttribute('aria-label',t.name+'　必要 '+t.points+' SP　'+state);
        b.classList.toggle('ep-learned',t.learned);
        b.classList.toggle('ep-pending',gain);
        b.classList.toggle('ep-upcoming',index===next);
        b.firstElementChild.textContent=t.learned?'✓':gain?'＋':index===next?'次':String(index+1);
      });
      if(board.isConnected)focusTier();
    }
    function focusTier(){
      const latest=tiers.querySelectorAll('.ep-pending');
      reveal(tiers,tiers.querySelector('.ep-upcoming'));
      reveal(tiers,latest[latest.length-1]);
      updateTiers();
    }
    function reveal(container,item){
      if(!item||!container.clientHeight)return;
      const area=container.getBoundingClientRect(),r=item.getBoundingClientRect();
      if(r.top<area.top)container.scrollTop+=Math.floor(r.top-area.top);
      else if(r.bottom>area.bottom)container.scrollTop+=Math.ceil(r.bottom-area.bottom);
    }
    function fit(){
      if(!board.isConnected||!current)return;
      // Use whole rows in each pane, keeping both scroll positions local.
      const h=tiers.clientHeight;
      if(!h)return;
      const n=Math.max(1,Math.min(tiers.childElementCount,Math.floor(h/32)));
      tiers.style.setProperty('--tier-height',Math.min(52,h/n)+'px');
      focusTier();
      reveal(list,current.line);
      updateList();
    }
    function choose(entry){
      if(entry===current||blocked())return;
      current=entry;
      const {row}=entry;
      for(const e of entries){
        e.line.classList.toggle('ep-current',e===entry);
        e.select.setAttribute('aria-pressed',String(e===entry));
        if(e.apply)e.apply.hidden=e!==entry;
      }
      title.replaceChildren(el('strong','',row.name));
      if(row.about){
        const info=action('','ep-school-info',b=>{if(!blocked())hint(b,{rows:[row.about]})});
        info.setAttribute('aria-haspopup','dialog');info.setAttribute('aria-label',row.name+'の詳細');
        const icon=el('small','','ⓘ');icon.setAttribute('aria-hidden','true');
        info.append(el('strong','',row.name),icon);
        title.replaceChildren(info);
      }
      tiers.setAttribute('aria-label',row.name+'の習得表');
      tiers.replaceChildren();tiers.scrollTop=0;
      if(row.hiddenInfo)tiers.append(el('div','ep-board-unknown',row.hiddenInfo));
      else{
        row.tiers.forEach((t,index)=>{
          const b=action('','ep-tier',trigger=>{if(!blocked())skillHint(trigger,row,index)});
          b.dataset.tier=index;
          b.setAttribute('aria-haspopup','dialog');
          b.append(el('small',''),el('span','',t.name),el('b','',String(t.points)));
          tiers.append(b);
        });
        displayPoints(row.points);
      }
      onSelect?.(row.key);
      fit();
    }
    for(const row of rows){
      const line=el('div','ep-school'),entry={row,line};
      line.dataset.boardKey=row.key;
      const select=entry.select=action('','ep-board-select',()=>choose(entry));
      select.dataset.schoolId=row.key;
      const mark=row.checked||row.complete?'✓':'';
      select.append(el('small','ep-board-mark',mark),el('strong','',row.name));
      if(row.badge)select.append(el('small','ep-board-badge',row.badge));
      if(row.delta){
        line.classList.add('ep-staged');
        select.append(el('small','ep-delta','＋'+row.delta));
      }
      const value=el('b','',row.points==null?'—':String(row.points));
      if(row.about){
        value.dataset.limit=' / '+row.max;
        line.classList.toggle('ep-mastered',row.complete);
      }
      select.append(value);
      select.setAttribute('aria-label',[row.name,row.badge,row.points==null?'':row.points+' SP',
        row.checked?'継承中':row.complete?'習得済み':row.delta?'仮振り ＋'+row.delta+' SP':''].filter(Boolean).join('　'));
      line.append(select);
      if(row.complete){
        line.append(el('span','ep-complete','習得済み'));
      }else if(row.action){
        const apply=entry.apply=action(row.action,'ep-board-action',b=>{
          if(current===entry&&!blocked())row.run?.(b,displayPoints);
        });
        apply.disabled=!!row.disabled;
        apply.hidden=true;
        line.append(apply);
      }
      list.append(line);
      entries.push(entry);
    }
    const initial=entries.find(e=>e.row.key===selected)||entries[0];
    if(initial)choose(initial);
    list.addEventListener('keydown',e=>{
      if(!['ArrowUp','ArrowDown'].includes(e.key)||e.isComposing||blocked())return;
      e.preventDefault();e.stopPropagation();
      const from=entries.findIndex(item=>item.line.contains(e.target));
      const next=entries[from+(e.key==='ArrowUp'?-1:1)];
      if(next){choose(next);focus(next.select)}
    });
    const observer=new ResizeObserver(()=>{
      if(!board.isConnected){observer.disconnect();return}
      fit();
    });
    observer.observe(tiers);observer.observe(list);
    return board;
  }
  function allocation(trigger,row,free,staged,preview,stage){
    const popup=el('dialog','ep-hint ep-allocation');
    popup.setAttribute('aria-label',row.name+'の振り分け');
    // Starting points include inherited SP and are never refundable here.
    const base=row.points,cap=Math.min(free+staged,row.max-base);
    let amount=staged;
    const title=el('h3','',row.name),rest=el('span','ep-allocation-rest');
    const nameBar=el('div','ep-allocation-title');
    nameBar.append(title,rest);
    const total=el('b','ep-allocation-total'),gain=el('strong','ep-allocation-delta');
    const note=el('div','ep-allocation-preview');
    note.setAttribute('role','status');
    function control(type,text,change){
      const b=action(text,'',()=>set(change()));
      b.dataset.amount=type;return b;
    }
    const minus=control('minus','−1',()=>amount-1);
    const plus=control('single','＋1',()=>amount+1);
    const prev=control('prev','−1段階',()=>{
      const lower=row.tiers.findLast(t=>t.points<base+amount);
      return lower?Math.max(0,lower.points-base):0;
    });
    const next=control('next','＋1段階',()=>row.tiers.find(t=>t.points>base+amount).points-base);
    const zero=control('zero','0に戻す',()=>0),max=control('max','最大',()=>cap);
    const step=el('div','ep-allocation-step'),bounds=el('div','ep-allocation-bounds');
    const nav=el('div','ep-hint-nav');
    const cancel=action('キャンセル','ep-hint-close',()=>close());
    cancel.dataset.cancelSp='';
    const accept=action('仮振り','primary ep-hint-confirm',()=>{
      if(!popup.open||amount===staged||amount<0||amount>cap)return;
      close();stage(amount);
    });
    accept.id='epApplySP';
    bounds.append(zero,total,max);
    step.append(prev,minus,gain,plus,next);nav.append(cancel,accept);
    popup.append(nameBar,bounds,step,note,nav,
      el('small','ep-commit-note',row.warning||'仮振りは、確定するまで取り消せます。'));
    function set(n){
      amount=Math.max(0,Math.min(cap,n));
      const target=base+amount,upcoming=row.tiers.find(t=>t.points>target);
      total.textContent=base+' → '+target+' SP';
      rest.textContent='残り '+free+' → '+(free+staged-amount)+' SP';
      gain.textContent='＋'+amount;
      zero.disabled=prev.disabled=minus.disabled=!amount;
      max.disabled=plus.disabled=amount===cap;
      next.disabled=!upcoming||upcoming.points-base>cap;
      accept.disabled=amount===staged;
      accept.textContent=amount?'＋'+amount+' SP 仮振り':staged?'仮振りを解除':'仮振り';
      const learned=row.tiers.filter(t=>!t.learned&&t.points<=target);
      const last=learned.at(-1);
      note.textContent=last?'習得予定　'+last.name+(learned.length>1?'　ほか'+(learned.length-1)+'件':''):
        '次は「'+upcoming.name+'」　あと'+(upcoming.points-target)+' SP';
      preview(target);
    }
    plus.autofocus=staged<cap;
    minus.autofocus=staged===cap;
    // Reserve the exact height of this sheet, even with a long skill name
    // or only two schools. The tier pane can then follow the last gain.
    const board=trigger.closest('.ep-skill-board');
    function fitSheet(){
      if(!popup.open||!popup.isConnected)return;
      const overlap=board.getBoundingClientRect().bottom-popup.getBoundingClientRect().top;
      board.style.setProperty('--ep-amount-space',Math.ceil(Math.max(0,overlap))+'px');
    }
    const observer=new ResizeObserver(fitSheet);
    const close=workshopDialog(trigger,popup,direction=>set(amount+direction),()=>{
      observer.disconnect();
      board.style.removeProperty('--ep-amount-space');
      preview(base+staged);
    });
    fitSheet();observer.observe(popup);observer.observe(board);
    set(staged);
  }
  function schoolNotes(story,row){
    const {shop}=SkillBooks;
    const caps=BattleData.R7.trainingCaps;
    const warning=[shop.id,shop.upper].includes(row.id)?shop.warning:
      BattleData.SKILLS[row.id].training?'能力系の合計上限はHP＋'+caps.hp+'、MP＋'+caps.mp+'、ほか各＋'+caps.atk+'。':'';
    const next=row.tiers.find(t=>t.points>row.points);
    const progress=next?'次は '+next.points+' SP「'+next.name+'」':row.delta?'全段階習得予定':'全段階習得済み';
    return {warning,about:{title:row.name,label:Observation.skillCategory(story,row.category),
      text:(row.delta?'仮振り込み　':'')+row.points+' / '+row.max+' SP　'+progress+(warning?'\n'+warning:'')}};
  }
  // Search results point back into the same board or the reserve preview.
  function findSchool(trigger,active,reserve,pick){
    const popup=el('dialog','ep-hint ep-party-find');
    popup.setAttribute('aria-label','スキルを探す');
    const header=el('div','ep-find-head'),hits=el('div','ep-find-hits');
    const count=el('small','');
    count.setAttribute('role','status');
    const input=RUI.search('系統・技名・効果で探す','',render);
    input.autofocus=true;
    function render(){
      const q=RUI.norm(input.value);
      hits.replaceChildren();
      for(const [held,rows] of [[false,active],[true,reserve]]){
        for(const row of rows){
          const whole=!q||RUI.norm(row.name).includes(q);
          function result(tier,hit){
            const b=action('','ep-find-hit',()=>{close();pick(row,held,hit)});
            b.dataset.skillHit=row.id;
            b.append(el('strong','',tier?tier.name:row.name),el('span','',held?'保留':'活動中'));
            if(tier)b.append(el('small','',row.name+'　'+tier.points+' SP'));
            hits.append(b);
          }
          if(whole)result(null,-1);
          else row.tiers.forEach((tier,i)=>{
            if(RUI.norm(tier.name+' '+tier.description).includes(q))result(tier,i);
          });
        }
      }
      count.textContent=hits.childElementCount+' 件';
      if(!hits.childElementCount)hits.append(el('p','','該当する系統がありません。'));
      hits.scrollTop=0;
    }
    header.append(el('h3','','スキル検索'),count,action('閉じる','ep-hint-close',()=>close()));
    popup.append(header,input,hits);
    const close=workshopDialog(trigger,popup);
    render();
  }
  // Never replace the overview to inspect a school or one of its tiers.
  function training(s,uid,back,show,commit,{party=false,fromProfile=false,schoolId=null}={}){
    const student=fromProfile?Companions.activeParty(s).find(m=>m.uid===uid):null;
    const stored=student?.reserveSkills?.findIndex(r=>r.id===schoolId)??-1;
    let busy=false,tab=stored>=0?1:0,highlight=student?.skills?.find(r=>r.id===schoolId)?.id;
    let outId,inId=stored>=0?schoolId:null;
    const perPage=7;
    let reservePage=stored>=0?Math.floor(stored/perPage):0;
    const pending=new Map();
    let baseline=null;
    function draw(notice='',target=''){
      const members=party?Companions.activeParty(s):s.roster;
      const m=members.find(mon=>mon.uid===uid);
      if(!m)return back(uid);
      const d=Companions.details(m),snapshot=JSON.stringify(m);
      if(baseline!==null&&snapshot!==baseline){
        pending.clear();baseline=null;
        notice='状態が変わり、仮振りを解除しました。';
      }
      const spent=[...pending.values()].reduce((a,b)=>a+b,0);
      const panel=el('div','ep-view ep-training');
      const active=d.skills,reserve=d.reserveSkills;
      if(party){
        panel.classList.add('ep-party');
        panel.dataset.skillMember=uid;
        if(!highlight)highlight=(active.find(row=>row.points<row.max)||active[0])?.id;
      }
      const status=el('p',notice?'ep-status ep-save ep-notice':'ep-status ep-save',notice);
      status.setAttribute('role','status');
      if(spent&&!notice){
        status.classList.add('ep-notice');
        status.textContent='仮振り中　'+pending.size+'系統　合計 ＋'+spent+' SP';
      }
      const step=(label,id,run)=>({label,id,stay:true,run:()=>{
        if(!busy&&panel.isConnected&&!panel.querySelector('dialog[open]'))run(document.getElementById(id));
      }});
      function go(to,selector){
        if(busy)return;
        if(party&&to===1){outId=highlight;inId=null;reservePage=0}
        tab=to;draw('',selector);
      }
      async function apply(change,after,selector,leaveOnSuccess=false){
        if(busy||!panel.isConnected)return;
        busy=true;
        panel.setAttribute('aria-busy','true');
        let okay;
        try{
          okay=await commit(draft=>panel.isConnected&&
            JSON.stringify(draft.roster.find(row=>row.uid===uid))===snapshot&&!!change(draft),uid);
        }catch{okay=false}
        finally{busy=false}
        if(!panel.isConnected)return;
        if(okay){
          if(leaveOnSuccess)return back();
          after();
        }
        draw(okay?(party?'反映しました。':'保存しました。'):spent?'未保存です。もう一度確定してください。':'保存できませんでした。変更はありません。',selector);
      }
      function refresh(notice=''){
        const scroll=panel.querySelector('.ep-board-list').scrollTop;
        draw(notice,'[data-school-id="'+highlight+'"]');
        const list=document.querySelector('#dialogBody .ep-training .ep-board-list');
        if(list)list.scrollTop=scroll;
      }
      function search(button){
        findSchool(button,active,reserve,(row,held,index)=>{
          if(!held){
            const choice=panel.querySelector('[data-school-id="'+row.id+'"]');
            choice.click();focus(choice);
            if(index>=0){
              const tier=panel.querySelector('[data-tier="'+index+'"]');
              tier.scrollIntoView({block:'nearest'});tier.click();
            }
          }else if(spent||index>=0)skillHint(button,row,Math.max(0,index),true);
          else{
            inId=row.id;outId=highlight;tab=1;reservePage=Math.floor(reserve.indexOf(row)/perPage);
            draw('','[data-skill-in="'+inId+'"]');
          }
        });
      }
      function overview(){
        const free=d.sp-spent;
        const rows=active.map(row=>{
          const delta=pending.get(row.id)||0,mastered=row.points>=row.max;
          const info=party?schoolNotes(s,{...row,points:row.points+delta,delta}):{};
          return {...row,...info,key:row.id,points:row.points+delta,delta,complete:party&&mastered,
            action:delta?'調整':mastered?'習得済み':!free&&party?'SP不足':'振り分け',disabled:mastered||(!delta&&!free),
            run:(b,preview)=>allocation(b,{...row,...info},free,delta,preview,n=>{
              if(n)pending.set(row.id,n);
              else pending.delete(row.id);
              baseline=pending.size?snapshot:null;
              refresh();
            })};
        });
        const label=party?'活動中　'+active.length+' / '+d.skillCapacity:'スキル名';
        panel.append(skillBoard({rows,selected:highlight,label,valueLabel:'累計SP',
          status:'残り '+free+' SP',onSelect:id=>{highlight=id},blocked:()=>busy}));
      }
      function cancelAll(){
        pending.clear();baseline=null;
        refresh('今回の仮振りを取り消しました。');
      }
      function commitAll(){
        // Exactly one transaction. If any school fails, the entire draft is dropped.
        const batch=[...pending];
        if(!batch.length||baseline!==snapshot)return;
        return apply(draft=>batch.every(([id,n])=>Companions.spendSP(draft,uid,id,n)),
          ()=>{pending.clear();baseline=null},party?'[data-school-id="'+highlight+'"]':'#epCommitSP',!party);
      }
      function leave(){
        if(party&&tab===1)return go(0,'[data-school-id="'+highlight+'"]');
        guard(()=>back(uid,highlight));
      }
      function guard(proceed,switching=false){
        if(busy||!panel.isConnected||panel.querySelector('dialog[open]'))return;
        if(!spent)return proceed();
        const popup=el('dialog','ep-hint');
        const title=switching?'仮振りを取り消して仲間を切り替えますか？':'仮振りを取り消して戻りますか？';
        popup.setAttribute('aria-label',title);
        const nav=el('div','ep-hint-nav');
        const keep=action('続ける','ep-hint-close',()=>close());
        const discard=action(switching?'取り消して切替':'取り消して戻る','ep-hint-confirm',()=>{close();proceed()});
        discard.id='epDiscardSP';keep.autofocus=true;
        nav.append(keep,discard);
        popup.append(el('h3','',title),el('p','',pending.size+'系統に振った '+spent+' SP は使われません。'),nav);
        const close=workshopDialog(panel.querySelector('.ep-current .ep-board-select'),popup);
      }
      function exchange(){
        panel.classList.add('ep-exchange');
        const pages=Math.ceil(reserve.length/perPage);
        const segment=reserve.slice(reservePage*perPage,(reservePage+1)*perPage);
        const outgoing=active.find(r=>r.id===outId)||active[0],incoming=segment.find(r=>r.id===inId)||segment[0];
        const single=party&&reserve.length===1;
        const groups=el('div',single?'ep-swap-grid ep-one-reserve':'ep-swap-grid');
        const columns=[['out',active,outgoing],['in',segment,incoming]];
        if(single)columns.reverse();
        for(const [field,rows,selected] of columns){
          const group=el('div','ep-swap-choices');
          group.append(el('b','',single?(field==='out'?'代わりに保留にする系統':'活動中にする系統'):field==='out'?'活動中 → 保留':'保留 → 活動中'));
          for(const row of rows){
            const attr='data-skill-'+field;
            const b=action('','',()=>{
              if(busy)return;
              if(single&&field==='in')return skillHint(b,{...row,...schoolNotes(s,row)},0,true);
              if(field==='out')outId=row.id;else inId=row.id;
              draw('','['+attr+'="'+row.id+'"]');
            });
            b.setAttribute(attr,row.id);
            b.setAttribute('aria-pressed',String(selected===row));
            b.append(el('span','',row.name),el('small','',row.points+' SP'));
            if(single&&field==='in'){
              b.setAttribute('aria-haspopup','dialog');
              b.append(el('small','ep-see-effect','効果を見る ›'));
            }
            group.append(b);
          }
          groups.append(group);
        }
        panel.append(groups);
        if(pages>1){
          const nav=el('div','ep-reserve-pages');
          const turn=(offset,id)=>{
            const b=action(offset<0?'‹ 前へ':'次へ ›','',()=>{
              if(busy)return;
              reservePage+=offset;inId=null;draw('','#'+id);
            });
            b.id=id;b.disabled=offset<0?reservePage===0:reservePage+1===pages;return b;
          };
          nav.append(turn(-1,'epReservePrev'),el('span','','保留　'+(reservePage+1)+' / '+pages),turn(1,'epReserveNext'));
          panel.append(nav);
        }
        const change=draft=>Companions.swapReserveSkill(draft,uid,outgoing.id,incoming.id);
        const copy=structuredClone(m),valid=change({roster:[copy]});
        const now=Companions.battleStats(copy),loss=copy.hp<m.hp||copy.mp<m.mp;
        const changes=Object.entries(attrs).filter(([k])=>d.stats[k]!==now[k])
          .map(([k,l])=>(k==='hp'||k==='mp'?'最大':'')+l+' '+d.stats[k]+'→'+now[k]);
        const lowered=['hp','mp'].filter(key=>m[key]>copy[key]);
        const decrease=lowered.map(key=>'現在'+attrs[key]+' '+m[key]+'→'+copy[key]).join('　');
        const preview=el('div','ep-swap-quote');
        const link=action(incoming.name+'の効果を見る ›','',button=>{
          if(!busy)skillHint(button,party?{...incoming,...schoolNotes(s,incoming)}:incoming,0,true);
        });
        link.setAttribute('aria-haspopup','dialog');
        if(!single)preview.append(link);
        preview.append(el('span','',valid?(changes.join('　')||'能力値は変わりません。'):'現在の条件では入れ替えできません。'));
        if(loss)preview.append(el('b','',decrease+(party?'':'　減った現在値は元に戻せません。')));
        panel.append(preview);
        if(!notice)status.textContent=party?'保留中もSPは残ります。効果と継承は活動中のみ。':'保留中もSPは残ります。効果と継承は活動中のみです。';
        const swap=()=>apply(change,()=>{
          outId=incoming.id;inId=outgoing.id;highlight=incoming.id;
          if(party)tab=0;
        },party?'[data-school-id="'+incoming.id+'"]':'#swapSkillReserve');
        const confirm=step(party?(loss?'減少を確認する':'入れ替える'):loss?'減少を確認して入替':'この２系統を入れ替える','swapSkillReserve',b=>{
          if(!loss||!party)return swap();
          hint(b,{rows:[{title:'現在の'+lowered.map(k=>attrs[k]).join('・')+'が減ります',label:outgoing.name+' → '+incoming.name,
            text:decrease+'\n入替を戻しても、減った分は回復しません。'}],
            confirm:'入れ替える',confirmId:'swapSchoolApply',accept:swap});
        });
        confirm.primary=true;
        return [confirm,valid];
      }
      const buttons=spent?[
        step('全て取り消す','epCancelSP',cancelAll),
        {...step(spent+(party?' SPを確定':' SPで確定して戻る'),'epCommitSP',commitAll),primary:true}
      ]:[step(party?(tab?'育成へ戻る':fromProfile?'仲間へ戻る':'仲間一覧'):'配合へ戻る','journalBack',leave)];
      if(party&&!tab){
        buttons.splice(1,0,step('検索','epPartyFind',search));
        if(!spent&&reserve.length)buttons.push(step('保留と入替（'+reserve.length+'）','epPartyReserve',
          ()=>go(1,'[data-skill-out="'+highlight+'"]')));
      }
      const head=el('section','ep-plate ep-student'),copy=el('div','');
      const title=el('strong','',name(m));
      if(party){
        const at=members.indexOf(m);
        if(members.length===1)head.classList.add('ep-solo');
        function arrow(n){
          const b=action(n<0?'‹':'›','ep-party-arrow',()=>guard(()=>{
            const next=members[(at+n+members.length)%members.length];
            if(Companions.activeParty(s).some(item=>item.uid===next.uid)){
              training(s,next.uid,back,show,commit,{party:true,fromProfile});
              focus(document.querySelector('#dialogBody [data-party-shift="'+n+'"]'));
            }
          },true));
          b.dataset.partyShift=n;
          b.setAttribute('aria-label',n<0?'前の仲間':'次の仲間');
          b.disabled=members.length===1;
          if(b.disabled)b.hidden=true;
          return b;
        }
        const meta=el('div','ep-party-meta');
        meta.append(el('b','',d.rank+'ランク'),el('span','',d.size+'サイズ'),el('span','','Lv.'+m.lv));
        const order=el('small','ep-ordinal',members.length===1?'出撃中':(at+1)+' / '+members.length);
        const identity=el('div','ep-party-identity');
        identity.append(title,order);
        copy.className='ep-party-copy';
        copy.append(identity,meta);
        if(!tab)copy.append(status);
        head.append(arrow(-1),pic(m,s),copy,arrow(1));
      }else if(tab===0){
        copy.className='ep-student-info';
        copy.append(title,el('span','','Lv.'+m.lv+'　#'+uid),status);
        head.append(pic(m,s),copy);
      }else{
        title.append(el('small','','　#'+uid));
        copy.append(title,el('span','','Lv.'+m.lv+'　'+(s.party.includes(uid)?'出撃中':'控え')+'　活動 '+active.length+'/'+d.skillCapacity+'　保留 '+reserve.length));
        const sp=el('div','ep-balance');sp.append(el('span','','未使用SP'),el('b','',d.sp));
        head.append(pic(m,s),copy,sp);
      }
      panel.append(head);
      const tabs=el('div','ep-tabs');
      if(!party)for(const [i,label] of ['SP振り分け','保留の入替'].entries()){
        if(i===1&&!reserve.length)continue;
        const b=action(label,'',()=>{if(i!==tab)go(i,'[data-train-tab="'+i+'"]')});
        b.dataset.trainTab=i;b.setAttribute('aria-pressed',String(tab===i));tabs.append(b);
      }
      if(d.availableSignature&&(!party||!tab)){
        const full=active.length>=d.skillCapacity,id=d.availableSignature;
        const add=action('固有スキル','',b=>{
          if(busy)return;
          hint(b,{
            rows:[{title:BattleData.SKILLS[id].name,label:'固有スキル',
              text:'今の系統とSPを残し、0 SPで'+(full?'保留に':'活動中に')+'追加します。'}],
            confirm:'追加する',accept:()=>apply(draft=>Companions.addSignature(draft,uid),()=>{
              tab=full?1:0;
              if(full){inId=id;reservePage=Math.floor(reserve.length/perPage)}
              else highlight=id;
            },full?'[data-skill-in="'+id+'"]':'[data-school-id="'+id+'"]')
          });
        });
        add.setAttribute('aria-haspopup','dialog');tabs.append(add);
      }
      if(spent)for(const button of tabs.children)button.disabled=true;
      if(tabs.childElementCount>(party?0:1))panel.append(tabs);
      let enabled=true;
      if(tab===0)overview();
      else{
        const [button,valid]=exchange();enabled=valid;buttons.push(button);
      }
      if(tab!==0)panel.append(status);
      show(party?'skillTraining':'breed-training',party?(tab?'保留と入替':'スキル育成'):'親のスキル振り分け',panel,buttons,leave);
      if(party&&!tab){
        const swap=document.getElementById('epPartyReserve');
        if(swap)swap.dataset.trainTab='1';
        document.getElementById('epPartyFind').setAttribute('aria-haspopup','dialog');
      }
      if(!enabled)document.getElementById('swapSkillReserve').disabled=true;
      if(target){
        const button=panel.querySelector(target)||document.querySelector('#modalBtns '+target);
        focus(button&&!button.disabled?button:panel.querySelector('.ep-current .ep-board-select,.ep-swap-choices button[aria-pressed=true]'));
      }
    }
    draw();
  }
  // Play on the existing SE bus. A brass-like fifth on the final note
  // belongs to the two rarest ranks. Only the remaster uses recorded bells.
  function cadence(tier){
    const bus=window.GameSound?.channel?.();
    if(!bus)return;
    const {context:c,output}=bus;
    const scale=[[0,7,12],[0,4,7,11,12],[0,7,12,11,14,19],[0,7,12,16,19,14,16,24]][tier];
    const step=[.105,.128,.163,.193][tier];
    const parts=scale.map((v,i)=>[i%2?'glass':'pluck',i*step,.075,.69*2**(v/12),.44]);
    const last=step*(scale.length-1);
    if(tier)parts.push(['harp',last*.4,.10,1.09,1.06]);
    const halt=window.R47Foley?.play(bus,parts);
    if(halt)return halt;
    const voices=[];
    function note(t,hz,len,volume){
      const o=c.createOscillator(),g=c.createGain(),start=c.currentTime+t+.008;
      o.type='triangle';o.frequency.value=hz;
      g.gain.setValueAtTime(0,start);
      g.gain.linearRampToValueAtTime(volume,start+.012);
      g.gain.exponentialRampToValueAtTime(.0001,start+len);
      o.connect(g);g.connect(output);
      o.onended=()=>{o.disconnect();g.disconnect()};
      o.start(start);o.stop(start+len+.005);voices.push(o);
    }
    scale.forEach((v,i)=>note(i*step,329.628*2**(v/12),i===scale.length-1?.62:.32,.064));
    if(tier>=2)for(const v of [0,7,12])note(last,164.814*2**(v/12),.71,.034);
    return ()=>voices.forEach(o=>o.stop());
  }
  function birth(stage,child,special){
    if(stage.dataset.ceremony)return;
    const rank=RANKS[SPECIES[child.species].rank],star=rank==='★';
    const tier=star?3:rank==='SS'?2:special||child.awakened?1:0;
    const motion=window.BattleSettings?.birth;
    stage.dataset.ceremony=['normal','special','ss','star'][tier];
    let banner;
    if(tier>=2){
      // One label travels from the reveal to its resting place. Skipping
      // or disabling motion leaves the same label in the corner.
      banner=el('strong','ep-birth-rank');
      if(special)banner.append(el('small','','✦ 特殊'));
      banner.append(el('span','',rank),'ランク'+(child.awakened?'覚醒！':'誕生！'));
      stage.append(banner);
    }
    if(motion==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const short=motion==='short',ms=short?790:[2000,4000,5000,7000][tier];
    const skip=action('','ep-spark',clear),canvas=el('canvas','');
    const g=canvas.getContext('2d');
    if(!g)return;
    const width=canvas.width=192,height=canvas.height=146,x0=96,y0=73;
    const night=star?'#10152f':'#10253b',sun=tier>=2?'#ffd96c':'#ffb875',cool=star?'#cabaff':'#88e0e5';
    skip.setAttribute('aria-label','誕生の演出をスキップ');
    skip.append(canvas,el('span','ep-skip','タップでスキップ'));
    stage.classList.add('ep-coming');stage.append(skip);
    const start=performance.now(),dialog=stage.closest('dialog'),music=window.AdventureMusic;
    let finished=false,quiet=false,revealed=false,halt,frame;
    const onHidden=()=>{if(document.hidden)clear()};
    function clear(){
      if(finished)return;
      finished=true;
      cancelAnimationFrame(frame);
      if(halt)halt();
      document.removeEventListener('visibilitychange',onHidden);
      dialog?.removeEventListener('close',clear);
      skip.remove();stage.classList.remove('ep-coming');
      banner?.classList.remove('ep-rank-reveal','ep-rank-short');
      if(quiet&&music?.status.scene===null)music.setScene('town');
    }
    dialog?.addEventListener('close',clear);
    document.addEventListener('visibilitychange',onHidden);
    function dot(x,y,r,color){
      g.fillStyle=color;
      g.fillRect(Math.round(x)-r,Math.round(y),r*2+1,1);
      g.fillRect(Math.round(x),Math.round(y)-r,1,r*2+1);
      if(r>3)g.fillRect(Math.round(x)-1,Math.round(y)-1,3,3);
    }
    function gem(r){
      const ring=Math.round(r);
      for(let k=-ring;k<=ring;k++){
        const w=Math.round((ring-Math.abs(k))*.65);
        g.fillStyle=k<0?'#fff7cf':sun;g.fillRect(x0-w,y0+k,w,1);
        g.fillStyle=k<0?cool:'#5794ac';g.fillRect(x0,y0+k,w,1);
      }
    }
    function animate(now){
      if(!skip.isConnected||dialog&&!dialog.open||document.hidden)return clear();
      const p=Math.max(0,(now-start)/ms),split=short?.49:.63;
      if(p>=1)return clear();
      g.clearRect(0,0,width,height);
      if(p<split){
        const t=p/split;
        g.fillStyle=night;g.fillRect(0,0,width,height);
        const orbit=tier&&!short,pause=orbit?.22:0,u=Math.min(1,t/(1-pause));
        if(star&&!short&&t>.68&&!quiet&&music?.status.scene==='town'){
          quiet=true;music.setScene(null);
        }
        for(let i=0;i<(star?96:34);i++){
          const dx=((i*97+i*i*7)%191)-95,dy=((i*43+i*i*13)%143)-71;
          const a=star?1+t*t*1.5:1;
          const size=Math.sin(i*19+9*t)>.87?1:0;
          dot(x0+dx*a,y0+dy*a,size,i%4===0?'#a6b8d7':'#627f9c');
        }
        if(orbit)gem(5+u*11+(t-u*(1-pause))*33);
        for(let j=orbit?24:8;j>=0;j--)for(const side of [1,-1]){
          const v=Math.max(0,u-j*.009),r=(1-v*v)*78,angle=orbit?v*3.5*Math.PI:0;
          const x=x0+side*Math.cos(angle)*r,y=y0+side*Math.sin(angle)*r*.69-Math.sin(v*Math.PI)*11;
          const d=j===0?6:j<5?2:j<16?1:0;
          dot(x,y,d,side>0?j<8?cool:'#39789c':j<8?sun:'#b98643');
          if(!j)dot(x,y,3,'#fff7d9');
        }
      }else{
        if(!revealed){
          revealed=true;stage.classList.remove('ep-coming');
          if(banner)banner.classList.add(short?'ep-rank-short':'ep-rank-reveal');
          if(!short)halt=cadence(tier);else halt=window.GameSound?.play('heal');
        }
        const t=(p-split)/(1-split),n=12+8*tier;
        for(let i=0;i<n;i++){
          const a=i*2*Math.PI/n,r=(60+(i%4)*12)*(1-(1-t)**3);
          dot(x0+Math.cos(a)*r*1.17,y0+Math.sin(a)*r+t*t*21,Math.round((1-t)*(i%4===0?5:2)),i%3?sun:cool);
        }
      }
      frame=requestAnimationFrame(animate);
    }
    frame=requestAnimationFrame(animate);
  }
  return Object.freeze({board,details,memberView,stats,training,birth,hint,skillBoard,workshopDialog,chooser});
})();
