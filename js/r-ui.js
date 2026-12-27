window.RUI=(()=>{
 'use strict';
 const {SPECIES:M,RANKS,SIZES,ELEMENTS,TACTICS}=BattleData;
 const keys=['hp','mp','atk','def','spd','wis'],labels=['HP','MP','攻','守','速','賢'];
 const norm=v=>String(v??'').normalize('NFKC').toLowerCase().trim();
 function el(tag,text,css=''){const a=document.createElement(tag);if(css)a.className=css;if(text!=null)a.textContent=text;return a}
 function button(label,fn,css='r-btn'){const a=el('button',label,css);a.type='button';a.onclick=fn;return a}
 function search(label,value,change,type='search'){
  const a=el('input',null,'r-search');a.type=type;a.placeholder=label;a.value=value??'';a.setAttribute('aria-label',label);
  let composing=false;
  a.addEventListener('compositionstart',()=>composing=true);
  a.oninput=e=>{if(!composing&&!e.isComposing)change(a.value)};
  a.addEventListener('compositionend',()=>{composing=false;change(a.value)});return a
 }
 function choice(rows,current,change,css='r-choices'){
  const host=el('div',null,css);
  for(const [v,label,off] of rows){
   const b=button(label,()=>{for(const a of host.children)a.setAttribute('aria-pressed',String(a===b));change(v,b)});
   b.setAttribute('aria-pressed',String(v===current));b.disabled=!!off;host.append(b);
  }
  return host
 }
 function fold(label,child,open=false){
  const panel=el('details',null,'r-fold');panel.open=open;panel.append(el('summary',label),child);return panel
 }
 function options(label,rows,current,change){
  const picked=rows.find(x=>x[0]===current);
  const holder=el('div',null,'r-select');
  const wrap=fold(label+'　'+(picked?.[1]||''),holder);
  function render(q=''){
   const choices=choice(rows.filter(x=>norm(x[1]).includes(norm(q))),current,v=>{
    current=v;wrap.firstChild.textContent=label+'　'+rows.find(x=>x[0]===v)[1];wrap.open=false;change(v);
    render();
   });
   if(holder.lastChild?.className==='r-choices')holder.lastChild.remove();
   holder.append(choices)
  }
  if(rows.length>8)holder.append(search(label+'を検索','',render));render();return wrap
 }
 // Retain each screen's original filter event and validators. The visible list is searchable and keyboard-accessible.
 function upgrade(root){
  for(const sel of root.querySelectorAll('select:not([data-r42])')){
   sel.dataset.r42='1';sel.style.setProperty('display','none','important');
   const box=el('div',null,'r-select-wrap');
   const parent=sel.parentElement;
   if(parent.tagName==='LABEL'){
    const div=el('div',null,parent.className);div.append(...parent.childNodes);parent.replaceWith(div);
   }
   sel.after(box);
   const sync=()=>{
    const label=sel.getAttribute('aria-label')||'';
    box.replaceChildren(options(label,Array.from(sel.options,a=>[a.value,a.text,a.disabled]),sel.value,v=>{
      sel.value=v;sel.dispatchEvent(new Event('change',{bubbles:true}))
    }));
    if(sel.closest('.ranch-tools')){
      const summary=box.querySelector('summary');
      summary.replaceChildren(el('small',label),el('strong',sel.selectedOptions[0]?.text||''));
    }
   };
   sel.addEventListener('r-sync',sync);sel.addEventListener('change',sync);new MutationObserver(sync).observe(sel,{childList:true});sync();
  }
 }
 const name=m=>m.nickname||M[m.species].name;
 const actions=m=>Companions.traitsOf(m).filter(x=>/^ai(12|13|2|23|3|34|4)$/.test(x)).map(id=>BattleData.TRAITS[id].name).join('／')||'1回行動';
 const face=m=>{const img=MonsterArt.image(m.species,m.uid);img.alt='';img.draggable=false;return img};
 function stats(m){
  const a=Companions.battleStats(m),row=el('div',null,'r-stats');
  keys.forEach((k,i)=>{const cell=el('span',labels[i]+' ');cell.append(el('b',a[k]));row.append(cell)});
  return row
 }
 function grid(s,roster,state,onPick,caption,reason=()=>'',highlight=[],{parentNames=false,emptyText='該当なし。条件を解除してみよう。'}={}){
  const page=el('div',null,'r-grid-page'),party=new Set(s.party);
  const scroller=()=>page.closest('#dialogBody');
  const controls=el('div',null,'r-tools'),filters=el('div',null,'r-filters');
  const panel=fold('条件・並べ替え',filters,state.expanded);panel.ontoggle=()=>state.expanded=panel.open;
  const q=search('名前・愛称・#番号',state.query||'',v=>{state.query=v;update()});
  const status=el('div',null,'r-line'),cells=el('div',null,'r-monsters'),peek=el('section',null,'r-peek'),nav=el('div',null,'r-line');
  controls.append(q,panel);page.append(controls,status,cells,nav,peek);
  const orders=[['roster','登録順'],['new','新しい順'],['lv','レベル'],['plus','＋値'],['rank','ランク'],['name','名前'],['size','サイズ'],...keys.map((k,i)=>[k,labels[i]+'順'])];
  const values=k=>[...new Set(roster.map(m=>M[m.species][k]))].sort((a,b)=>String(a).localeCompare(String(b),'ja'));
  const fieldRows=[['sort','並び',orders],['rank','ランク',values('rank').reverse().map(i=>[String(i),RANKS[i]])],
   ['size','サイズ',values('size').map(i=>[String(i),SIZES[i]])],['family','系統',values('family').map(i=>[i,i])],
   ['element','属性',values('element').map(i=>[i,ELEMENTS[i].name])],
   ['party','所属',[['on','出撃'],['off','控え']]],['favorite','お気に入り',[['on','あり'],['off','なし']]],['lock','配合保護',[['on','保護中'],['off','なし']]]];
  function tools(){
   filters.replaceChildren();
   for(const [k,title,opts] of fieldRows){
    filters.append(options(title,k==='sort'?opts:[['','すべて'],...opts],state[k]||(k==='sort'?'roster':''),v=>{state[k]=v;update()}))
   }
   const lv=search('最低Lv',state.level,v=>{state.level=v;update()},'number');lv.min=1;lv.max=99;
   filters.append(lv,button('条件を全解除',reset));
  }
  function reset(){Object.keys(state).forEach(k=>delete state[k]);q.value='';tools();update()}
  const cached=new Map(),profile=m=>{if(!cached.has(m.uid))cached.set(m.uid,Companions.battleStats(m));return cached.get(m.uid)};
  let results=[],visible=[],initial=true;
  function update(resetPage=true){
    if(resetPage)state.page=0;
    const query=state.query;
    const sort=state.sort||'roster';
    results=roster.filter(m=>{
      const d=M[m.species];
      return (!state.species||m.species===state.species)&&['rank','size','family','element'].every(k=>!state[k]||String(d[k])===state[k])&&m.lv>=Number(state.level||0)&&
       [['party',party.has(m.uid)],['favorite',m.favorite],['lock',m.breedProtected]].every(([k,v])=>!state[k]||!!v===(state[k]==='on'))&&
       Individual.matches(m,s,{query})
    });
    const score=m=>keys.includes(sort)?profile(m)[sort]:sort==='new'?m.uid:sort==='rank'||sort==='size'?M[m.species][sort]:m[sort]||0;
    if(sort!=='roster')results.sort((a,b)=>(sort==='name'?name(a).localeCompare(name(b),'ja'):score(b)-score(a))||a.uid-b.uid);
    if(initial&&state.uid){
      const index=results.findIndex(m=>m.uid===state.uid);
      if(index>=0)state.page=Math.floor(index/30);
    }
    initial=false;
    const pages=Math.max(1,Math.ceil(results.length/30));state.page=Math.min(pages-1,Math.max(0,state.page||0));
    status.replaceChildren(el('strong',results.length+'体　'+(state.page+1)+' / '+pages),button(orders.find(row=>row[0]===sort)?.[1]+' ▾',()=>panel.open=!panel.open),button('解除',reset));
    cells.replaceChildren();nav.replaceChildren();
    const turn=n=>{state.page+=n;update(false);if(scroller())scroller().scrollTop=0};
    if(pages>1){
      const prev=button('‹ 前へ',()=>turn(-1)),next=button('次へ ›',()=>turn(1));
      prev.disabled=!state.page;next.disabled=state.page===pages-1;
      const jump=search('ページ',state.page+1,()=>{},'number');jump.min=1;jump.max=pages;jump.onchange=()=>turn(Math.floor(+jump.value)-1-state.page);
      nav.append(prev,jump,next);status.append(button('‹',()=>{if(!prev.disabled)turn(-1)}),button('›',()=>{if(!next.disabled)turn(1)}));
    }
    if(!results.length)cells.append(el('p',roster.length?'該当なし。条件を解除してみよう。':emptyText,'r-empty'));
    visible=results.slice(state.page*30,state.page*30+30);
    for(const m of visible){
      const d=M[m.species],b=button('',()=>{state.uid=m.uid;state.more=false;preview()},'r-tile');
      b.dataset.uid=m.uid;
      const stamp=(party.has(m.uid)?'出':'')+(m.favorite?'♥':'')+(m.breedProtected?'保':'');
      const line=RANKS[d.rank]+'·'+SIZES[d.size];
      b.setAttribute('aria-label',name(m)+' #'+m.uid+' '+line+' Lv.'+m.lv+' ＋'+m.plus+' '+stamp);
      b.append(el('span',line+' '+stamp),face(m),el('small','Lv'+m.lv+' +'+m.plus),el('b',keys.includes(sort)?labels[keys.indexOf(sort)]+' '+score(m):parentNames?name(m):'#'+m.uid));
      if(parentNames&&!keys.includes(sort)){b.classList.add('r-parent-name');b.title=name(m)+' #'+m.uid;}
      if(m.awakened){b.classList.add('orb-tile');b.setAttribute('aria-label',b.getAttribute('aria-label')+' 星昇覚醒済')}
      if(reason(m))b.classList.add('r-dim');cells.append(b)
    }
    preview();
  }
  function preview(){
   const m=visible.find(m=>m.uid===state.uid);
   if(!m){delete state.uid;delete state.more;delete state.scroll}
   for(const a of cells.querySelectorAll('button'))a.setAttribute('aria-pressed',String(Number(a.dataset.uid)===m?.uid));
   peek.replaceChildren();
   if(!m){peek.append(el('small','絵をタップして能力を比較。決定するまで変更されません。'));return}
   const why=reason(m),d=Companions.details(m);
   const ok=button(caption,()=>{if(!ok.isConnected||!peek.contains(ok)||state.uid!==m.uid||!visible.includes(m))return;
     const live=s.roster.find(x=>x.uid===m.uid);
     if(live!==m||party.has(m.uid)!==s.party.includes(m.uid)||reason(m)||!Individual.matches(m,s,{query:state.query})){
       delete state.uid;preview();peek.prepend(el('p','仲間の状態が変わりました。一覧を開き直してください。','r-warn'));return
     }
     state.scroll=scroller()?.scrollTop||0;onPick(m)},'r-btn r-gold');ok.disabled=!!why;
   const line=el('div',null,'r-line');
   line.append(el('strong',name(m)+' #'+m.uid),el('small',actions(m)));
   if(m.awakened){StarOrb.mark(line.firstChild);line.append(el('small','星昇覚醒済','orb-frame'))}
   const more=button(state.more?'閉じる':'詳細',()=>{state.more=!state.more;preview()});
   const buttons=el('div',null,'r-line');buttons.append(more,ok);
   peek.append(line,stats(m));if(why)peek.append(el('small',why,'r-warn'));
   if(state.more){
    const extra=el('div',null,'r-expanded');
    extra.append(el('div',d.speciesName+'／'+d.element+'属性　装備込み最大値（配合時の継承値とは異なります）　'+(d.weapon?.name||'装備なし')),
      el('div','未使用 '+d.sp+' SP　'+[...d.skills,...d.reserveSkills].map(x=>x.name+' '+x.points+' SP').join('・')),
      el('div','耐性　'+(ELEMENTS[M[m.species].resistance]?.name||'標準')+'　'+d.traits.map(x=>x.name+' … '+x.description).join('／')));
    if(m.awakened)extra.append(el('div','継承　'+BattleData.TRAITS[m.awakened.trait].name,'orb-frame'));
    const history=(s.breedingHistory||[]).find(h=>h.child?.uid===m.uid);
    extra.append(el('div','両親　'+(history?.parents.map(x=>M[x.species]?.name+' #'+x.uid).join(' × ')||m.parents?.map(uid=>'#'+uid).join(' × ')||'記録なし')));
    peek.append(extra);
   }
   peek.append(buttons);
  }
  tools();update(false);
  const direct=highlight.filter(m=>roster.includes(m));
  if(direct.length){const line=el('div',null,'r-line');for(const m of direct)line.append(button(name(m)+' #'+m.uid+'を表示',()=>{q.value=state.query='#'+m.uid;state.uid=m.uid;update()}));page.prepend(line)}
  requestAnimationFrame(()=>{if(scroller()&&state.scroll)scroller().scrollTop=state.scroll});
  return page;
 }
 function tactics(team,uid,change,extra=''){
   const panel=el('div',null,'r-plans'),faces=el('div',null,'r-faces'),detail=el('div',null,'r-who'),body=el('div'),note=el('small');
   panel.append(faces,detail,body,note);
   function draw(msg=''){
    const active=team.find(m=>m.uid===uid)||team[0];if(!active)return;
    faces.replaceChildren();
    team.forEach((m,i)=>{
     const b=button('',()=>{uid=m.uid;draw()});b.setAttribute('aria-pressed',String(m===active));b.append(face(m),el('small',(i+1)+' '+TACTICS[m.tactic].name));faces.append(b)
    });
    detail.textContent=(active.name||name(active))+' #'+active.uid+'　Lv.'+active.lv;
    body.replaceChildren(choice(Object.entries(TACTICS).map(([id,t])=>[id,t.name]),active.tactic,id=>{
      const result=change(active,id);draw(result===true?'':result||'変更できません')
    },'r-commands'));
    note.textContent=msg||(active.tactic==='holdFire'&&extra?extra:TACTICS[active.tactic].desc);
   }
   draw();return panel
 }
 function filterList(host,query,selector,placeholder,memo={},after){
   const input=search(placeholder,memo.query||'',v=>{memo.query=v;apply()});
   const empty=el('div',null,'r-empty');empty.append(el('span','該当なし　'),button('検索を解除',()=>{input.value=memo.query='';apply()}));
   function apply(){
     const words=Individual.text(input.value).trim().split(/\s+/u);
     let count=0,group;
     for(const item of host.children){
       if(item.classList.contains('town-shop-grade')){group=item;group.hidden=true;continue}
       if(!item.matches(selector))continue;
       const text=Individual.text(item.textContent);
       item.hidden=!words.every(term=>/^#\d+$/.test(term)&&item.dataset.owners!==undefined
        ?item.dataset.owners.split(' ').includes(String(Number(term.slice(1)))):text.includes(term));
       if(!item.hidden){count++;if(group)group.hidden=false}
     }
     empty.hidden=count>0||!input.value.trim();
     if(host.parentNode)host.after(empty);
     after?.();
   }
   query.prepend(input);input.applyFilter=apply;return input
 }
 return {el,button,norm,search,choice,options,fold,upgrade,grid,tactics,filterList}
})();
