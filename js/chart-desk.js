window.ChartDesk=(()=>{
 'use strict';
 const {el,button,norm,search,options,choice,fold}=RUI,F=Fragments,T=Retune,P=FragmentPoints;
 const session=new WeakMap();
 const gold='r-btn r-gold',box=()=>el('div',null,'r-page'),line=()=>el('div',null,'r-line');
 const rangeText=(min,max)=>{
   const lo=P.display(min),hi=P.display(max);
   return lo===hi?String(lo):lo+'〜'+hi
 };
 const fmt=n=>P.display(n)+' pt',type=k=>F.TYPES.find(x=>x.id===k).name;
 const title=r=>F.chartNumber(r)+' '+F.displayName(r);
 const rank=k=>BattleData.RANKS[k]+'級';
 const clean=str=>norm(str).replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96));
 function matches(r,q,more=''){
  const materials=r.types.map(type);
  const literal=clean([F.displayName(r),r.name,...r.rewards.map(F.rewardName),more].join(' '));
  return clean(q).split(/[+\s、×]+/).filter(Boolean).every(v=>{
   if(/^#\d+$/.test(v))return F.chartIndex(r)===Number(v.slice(1));
   if(/^\d+$/.test(v))return String(F.chartIndex(r)).includes(String(+v))||literal.includes(v);
   const name=v.replace(/ノ断片$/,'');
   if(F.TYPES.some(t=>t.name===name)){
    const i=materials.indexOf(name);if(i<0)return false;materials.splice(i,1);return true
   }
   return literal.includes(v)
  })
 }
 const knownMaterial=(s,t)=>t.id!=='eldora'||F.stock(s).some(p=>p.type===t.id)||s.fragments?.routes?.some(c=>c.types.includes(t.id));
 const tunings=s=>[null,...F.TUNING.filter(t=>t.id!=='fragmentTuning5'||T.unlocked(s))];
 function estimate(a,b,t){
   const {min,max}=P.estimate(a,b,t),lo=P.rank(min),hi=P.rank(max);
   return (lo===hi?rank(lo):BattleData.RANKS[lo]+'〜'+rank(hi))+'　'+rangeText(min,max)+' pt'
 }
 function compare(s,a,b){
  const body=box();
  for(const t of tunings(s))body.append(el('small',(t?.name||'調律なし')+'　'+estimate(a,b,t?.id||null)));
  return fold('調律ごとの見込み',body,false)
 }
 function nav(st,total,draw){
  const bar=line(),pages=Math.max(1,Math.ceil(total/10));
  st.page=Math.min(pages-1,Math.max(0,st.page||0));
  function move(n){st.page=n;draw();bar.closest('#dialogBody')?.scrollTo(0,0)}
  const prev=button('‹ 前',()=>move(st.page-1)),next=button('次 ›',()=>move(st.page+1));
  prev.disabled=!st.page;next.disabled=st.page===pages-1;
  bar.append(el('strong',total+'件'));
  if(pages>1){
   const num=search('ページ',st.page+1,()=>{},'number');num.min=1;num.max=pages;
   num.onchange=()=>move(Math.floor(+num.value)-1);
   bar.append(prev,num,el('small','/ '+pages),next)
  }
  return bar
 }
 const toggle=(set,key)=>set.has(key)?set.delete(key):set.add(key);
 function open(s,{go,home,commit,routeDetails,enterButton,picked,createPage,stone,tuning}){
  if(!session.has(s))session.set(s,{filters:[{},{},{}],st:{}});
  const {filters}=session.get(s);
  const batch=new Set(),trash=new Set();
  const scroll=()=>document.getElementById('dialogBody');
  let working=false;
  async function write(change,redraw,success=''){
   if(working)return;working=true;
   try{
    const ok=await commit(change);
    if(ok)await redraw();
    if(!ok||success)scroll().prepend(el('p',ok?success:'処理できませんでした。所持品・結晶は変更していません。記録を確認してください。',ok?'r-note':'r-warn'))
   }finally{working=false}
  }
  function confirm(name,body,back,fn){
   body.append(el('p','実行すると取り消せません。','r-warn'),button('やめる',back),button(name+'を確定',fn,gold));
   go('fragment-verify',name+'の確認',body,back)
  }
  function remove(){
   const ids=Array.from(batch),n=T.refund(s,ids);if(!n)return;
   const page=box(),list=box();
   page.append(el('p',ids.length+'か所を分解　結晶 ＋'+n+'個\n残高 '+T.balance(s)+' → '+(T.balance(s)+n)+'個。以後、探索できません。','r-note'),list);
   for(const id of ids){
    const r=F.find(s,id);
    list.append(el('small',title(r)+'　＋'+T.refund(s,[id])+(r.claimed?'':'　未踏破・初回報酬を失います'),r.claimed?'':'r-warn'))
   }
   confirm('分解',page,saved,()=>write(d=>T.refund(d,ids)===n&&T.dismantle(d,ids),()=>{batch.clear();saved()},'結晶を'+n+'個受け取った。'))
  }
  function enhance(id){
   if(!T.canRetune(s))return;
   const r=F.find(s,id),page=box(),info=el('p',null,'r-note'),max=T.quote(s,id,1)?.max||0;
   const input=search('投入する結晶',1,preview,'number');input.min=1;input.max=max;
   const send=button('強化内容を確認',()=>{
     const q=T.quote(s,id,+input.value);if(!q?.cost)return;
     const check=box();check.append(el('strong',title(r)),el('p',info.textContent,'r-note'));
     confirm('強化',check,()=>enhance(id),()=>write(d=>{
       const again=T.quote(d,id,q.cost);
       return again?.before===q.before&&again?.after===q.after&&T.boost(d,id,q.cost)
     },async()=>{
       const updated=F.find(s,id);
       if(ChartStar.read(s,updated).level!==ChartStar.read(s,updated,q.before).level){
         await ChartStar.reveal(s,updated,q.before);routeDetails(updated,saved)
       }else saved()
     },'強化した。次の出発から有効。'))
   },gold);
   function preview(){
    const q=T.quote(s,id,+input.value);send.disabled=!q?.cost;
    info.textContent=q?.cost?fmt(q.before)+' → '+fmt(q.after)+'\n結晶 '+q.cost+'個を使用　残り '+(T.balance(s)-q.cost)+'個'+(q.after-q.before<q.cost*1000?'\n最後の1個は上限までの端数に使用。':''):'投入数を正の整数で入力してください。';
   }
   page.append(el('strong',title(r)),el('small','地形・出現種・元の初回報酬はそのまま。分解時は元の級で換算。'),el('div','使える結晶　'+max+'個まで'),input,choice([[1,'1個'],[10,'10個',max<10],[max,'最大']],0,x=>{input.value=x;preview()}),info,send);
   preview();go('fragment-upgrade','星脈を強化',page,saved)
  }
  function saved(){showRoutes(false)}
  function departures(){showRoutes(true)}
  function showRoutes(travel){
   const state=session.get(s),st=travel?(state.travel??={}):state.st;
   const refresh=travel?departures:saved;
   const page=box(),form=el('div',null,'r-filters'),list=box(),tools=line();
   const routes=(s.fragments?.routes||[]).filter(r=>!T.gone(s,r.id));
   const known=Observation.entries(s).filter(a=>a.owned||BattleData.SPECIES[a.id].rank!==9);
   const wild=new Map();
   const findKnown=r=>{
    if(wild.has(r))return wild.get(r);
    const actual=known.filter(a=>s.observationHabitats?.[a.id]?.includes(r.id)).map(a=>a.name);
    const pool=known.some(a=>r.pool.includes(a.id))?FragmentDungeon.forRecord(r,s).engine.wildCandidates():[];
    const regular=known.filter(a=>pool.includes(a.id)).map(a=>a.name);
    const item={actual,regular};wild.set(r,item);return item
   };
   const change=k=>v=>{st[k]=v;st.page=st.y=0;draw()};
   const query=search('#番号・名前・素材・初回報酬',st.q,change('q'));
   const monster=search('確認済みの魔物',st.mon,change('mon'));
   const all=['','すべて'];
   form.append(options('元の級',[all,...BattleData.RANKS.map((x,i)=>[String(i),x])],st.rank||'',change('rank')),
    options('踏破',[all,['no','未踏破'],['yes','踏破済み']],st.clear||'',change('clear')),
    options('記録',[all,['fav','お気に入り'],['past','訪問履歴'],['new','探索記録なし'],['egg','初回に卵'],['clue','初回に手がかり']],st.tag||'',change('tag')),
    options('並び',[['latest','新しい順'],['visit','最近の探索'],['count','探索回数'],['power','実効pt'],['rank','元の級'],['name','名前順'],['old','生成順'],['fav','お気に入り順']],st.sort||'latest',change('sort')));
   const more=box(),outcomes=el('div',null,'r-choices');
   const active=st.rewards??=[];
   for(const key of ['卵','装備','断片','調律','手がかり','種','そのほか']){
     const btn=button(key,()=>{
       if(active.includes(key))active.splice(active.indexOf(key),1);else active.push(key);
       btn.setAttribute('aria-pressed',String(active.includes(key)));st.page=st.y=0;draw()
     });
     btn.setAttribute('aria-pressed',String(active.includes(key)));outcomes.append(btn)
   }
   const group=x=>x.kind==='egg'?'卵':x.kind==='fragment'?'断片':x.kind==='weapon'?'装備':
      x.id.startsWith('fragmentTuning')?'調律':x.id.startsWith('recipeClue')?'手がかり':x.id.startsWith('statSeed')?'種':'そのほか';
   const types=el('div',null,'r-choices');
   for(const t of F.TYPES.filter(t=>F.available(s,t.id)&&knownMaterial(s,t))){
    const btn=button(t.name,()=>{query.value=(query.value.trim()+' '+t.name).trim();change('q')(query.value)});
    btn.prepend(stone(t.id,22));types.append(btn)
   }
   more.append(el('small','初回報酬のいずれか'),outcomes,el('small','検索に素材を追加'),types);
   const detail=box();detail.append(form,fold('初回報酬・素材',more,!!active.length),monster,choice([['','両方'],['actual','遭遇実績'],['regular','通常候補']],st.mode||'',change('mode')));
   const panel=fold('絞り込み・魔物から探す',detail,st.expanded);panel.ontoggle=()=>st.expanded=panel.open;
   tools.classList.add('r-batch');if(!travel&&!T.canRetune(s))page.append(el('small','表クリア後に星脈の強化と分解ができます。','r-note'));
   page.append(query,panel,tools,list);
   const reset=()=>{Object.keys(st).forEach(k=>delete st[k]);refresh()};
   const back=()=>{batch.clear();home()};
   const enter=()=>{st.y=scroll().scrollTop};
   function draw(){
    const extras=r=>r.claimed||!T.high(T.value(s,r))?'':T.tier(T.value(s,r))?'混沌の卵':'神秘の卵';
    const data=routes.filter(r=>{
     const id=r.id,tag=st.tag;
     if(st.rank&&r.rank!==+st.rank||st.clear&&r.claimed!==(st.clear==='yes')||tag==='fav'&&!F.isFavorite(s,id)||tag==='past'&&T.recent(s,id)<0||
       tag==='new'&&F.entryCount(s,id)||tag==='egg'&&!extras(r)&&!r.rewards.some(x=>x.kind==='egg')||tag==='clue'&&!r.rewards.some(x=>F.rewardName(x).includes('手がかり')))return false;
     if(st.mon&&!Object.entries(findKnown(r)).some(([k,v])=>(!st.mode||st.mode===k)&&v.some(x=>clean(x).includes(clean(st.mon)))))return false;
     if(active.length&&!r.rewards.some(x=>active.includes(group(x)))&&!(active.includes('卵')&&extras(r)))return false;
     return matches(r,st.q,extras(r))
    });
    const score=r=>({visit:T.recent(s,r.id)<0?-Infinity:-T.recent(s,r.id),count:F.entryCount(s,r.id)||0,power:T.value(s,r),rank:r.rank,old:-F.chartIndex(r),fav:+F.isFavorite(s,r.id)})[st.sort]??F.chartIndex(r);
    data.sort((a,b)=>(st.sort==='name'?F.displayName(a).localeCompare(F.displayName(b),'ja'):score(b)-score(a))||F.chartIndex(b)-F.chartIndex(a));
    if(/^\d+$/.test(norm(st.q))){
      const exact=data.findIndex(x=>F.chartIndex(x)===Number(norm(st.q)));if(exact>0)data.unshift(data.splice(exact,1)[0])
    }
    tools.replaceChildren(el('strong',travel?'出発先 '+data.length+'か所':'結晶 '+T.balance(s)+'個'),button('条件を全解除',reset));
    if(batch.size)tools.append(button('選択解除',()=>{batch.clear();draw()}),button(batch.size+'件の分解へ',remove,gold));
    list.replaceChildren(nav(st,data.length,draw));
    if(!data.length)list.append(el('small','該当なし。条件を一つずつ外すか、全解除してください。'),button('検索語を消す',()=>{query.value='';change('q')('')}),button('魔物を外す',()=>{monster.value='';change('mon')('')}));
    for(const r of data.slice(st.page*10,st.page*10+10)){
     const id=r.id,card=el('section',null,'r-panel'),head=line(),keys=line(),tools=line(),fav=F.isFavorite(s,id);
     const star=button(fav?'♥ 登録中':'♡ 登録',()=>{
       enter();write(d=>F.toggleFavorite(d,id),refresh)
     });star.disabled=batch.has(id);
     head.append(el('strong',title(r)),star);
     const count=F.entryCount(s,id);
     const stat=el('div',r.types.map(type).join('＋')+'　元 '+rank(r.rank)+'　'+(r.generation==null?'換算 ':''));
     const {level}=ChartStar.read(s,r);if(level>=0)stat.append(ChartStar.mark(level,16));
     stat.append(fmt(T.value(s,r))+'・全'+r.floors+'階');
     card.append(head,stat,
      el('small',(r.claimed?'踏破済み':'未踏破')+'　'+(count==null?'探索記録なし':'探索 '+count+'回')+(T.recent(s,id)===0?'　前回':'')),
      el('small','初回　'+r.rewards.map(F.rewardName).join('／')+(extras(r)?' ＋ '+extras(r)+' ×'+T.config.fixed[T.tier(T.value(s,r))]:'')));
     if(T.high(T.value(s,r)))card.append(el('small','再踏破報酬あり　毎回抽選 1枠','r-note'));
     if(st.mon){
      const {actual,regular}=findKnown(r);
      card.append(el('small','遭遇実績　'+(actual.join('、')||'なし')+'\n通常候補　'+(regular.join('、')||'なし'),'r-note'))
     }
     const detail=button('詳細',()=>{enter();routeDetails(r,refresh)}),start=enterButton(r,'出発','r-btn r-gold');
     const why=start.disabled;start.disabled||=batch.has(id);detail.disabled=batch.has(id);
     if(travel&&why)card.append(el('small','預かり所で出撃する仲間を選ぼう。','r-warn'));
     if(!travel&&!r.tutorial&&T.canRetune(s)){
      const quote=T.quote(s,id,1),sum=T.refund(s,[id]);
      const plus=button(quote?.before>=T.config.cap?'上限':'強化',()=>{enter();enhance(id)});
      plus.disabled=!quote?.max||batch.has(id);
      const mark=button(batch.has(id)?'✓ 解除':fav?'保護中':'分解 ＋'+sum,()=>{toggle(batch,id);draw()});
      mark.disabled=!sum;mark.setAttribute('aria-pressed',String(batch.has(id)));
      keys.append(plus,mark);
     }
     keys.prepend(detail);if(travel)keys.append(start);card.append(keys);list.append(card);
    }
   }
   draw();go('fragment-list',travel?'出発先を選ぶ':'星脈の管理・再調律',page,back);scroll().scrollTop=st.y||0;
   scroll().addEventListener('scroll',function remember(){if(page.isConnected)st.y=this.scrollTop;else this.removeEventListener('scroll',remember)})
  }
  function pieces(index){
   const cleaning=index===2,filter=filters[index],page=box(),typeList=el('div',null,'r-types r45-types'),list=box();
   const stock=F.stock(s),other=stock.find(p=>p.id===picked[1-index]),locked=p=>!!s.fragments.management?.locked?.[p.id];
   const usable=p=>!locked(p)&&!picked.includes(p.id);
   const back=cleaning?()=>{trash.clear();home()}:createPage;
   function change(k){return val=>{filter[k]=val;filter.page=filter.y=0;draw()}}
   const ranges=line(),lo=search('最低pt',filter.lo,change('lo'),'number'),hi=search('最高pt',filter.hi,change('hi'),'number');
   lo.step=hi.step='1';lo.min=hi.min=0;lo.max=hi.max=80;
   ranges.append(lo,el('small','〜'),hi,button('解除',()=>{filter.lo=filter.hi=lo.value=hi.value='';filter.page=0;draw()}));
   const groups=[F.NORMAL,F.FAMILY,F.TYPES.filter(t=>t.special&&knownMaterial(s,t))],group=filter.group||0;
   const selected=groups[group].find(t=>t.id===filter.type&&F.available(s,t.id));
   const resetType=()=>{delete filter.type;filter.page=filter.y=0;pieces(index)};
   if(other)page.append(el('small','選択中　'+type(other.type)+' #'+other.id+'　'+fmt(other.points),'r-note'));
   if(!selected){
     page.append(choice(groups.map((items,i)=>{const ok=F.available(s,items[0].id);return [i,ok?['通常','種族','特殊'][i]:'？？？',!ok]}),group,v=>{filter.group=v;resetType()}),typeList);
     for(const {id,name} of groups[group]){
       const rows=stock.filter(p=>p.type===id),n=rows.filter(usable).length,held=rows.filter(locked).length;
       const b=button('',()=>{filter.type=id;filter.lo=filter.hi='';filter.goal='';filter.page=filter.y=0;pieces(index)});
       b.append(stone(id),el('strong',name),el('span','×'+rows.length));
       if(n!==rows.length)b.append(el('small','選択可 '+n+(held?'　保護 '+held:'')+(rows.length-n-held?'　調律中 '+(rows.length-n-held):'')));
       b.disabled=!rows.length;typeList.append(b);
     }
     if(!cleaning&&picked[index])page.append(button('この枠を空ける',()=>{picked[index]=null;createPage()}));
     if(cleaning&&trash.size)page.append(button('選択を解除（'+trash.size+'）',()=>{trash.clear();pieces(index)}));
     go('fragment-types',cleaning?'断片を整理':(index+1)+'個目の断片',page,back);scroll().scrollTop=0;return;
   }
   const header=line();header.append(stone(selected.id),el('strong',F.pieceName(selected.id)),button('種類を変える',resetType));
   const panel=fold('範囲検索',ranges,filter.expanded||false);panel.ontoggle=()=>filter.expanded=panel.open;
   page.append(header,el('small',F.desc(selected.id),'r-note'),choice([['desc','高い順'],['asc','低い順']],filter.order||'desc',change('order')),panel);
   if(!cleaning&&other)page.append(options('目標級',[['','すべて'],...BattleData.RANKS.map((name,i)=>[String(i),name+'級'])],filter.goal||'',change('goal')));
   if(!cleaning&&picked[index])page.append(button('この枠を空ける',()=>{picked[index]=null;createPage()}));
   if(cleaning)page.append(el('small','保護中・調律中は対象外。最高ptだけ入れると、指定値以下を選べます。'));
   const toolbar=line();toolbar.classList.add('r-batch');page.append(toolbar,list);
   function discard(){
    const ids=Array.from(trash),check=box(),items=box();
    for(const p of stock.filter(p=>trash.has(p.id)))items.append(el('small','#'+p.id+'　'+type(p.type)+'　'+fmt(p.points)));
    check.append(el('strong','未使用の断片 '+ids.length+'個を破棄'),el('small','結晶にはなりません。'),items);
    confirm('破棄',check,()=>pieces(index),()=>write(d=>T.discard(d,ids,picked),()=>{trash.clear();pieces(index)},ids.length+'個を破棄した。'))
   }
   function draw(){
    const rows=stock.filter(p=>(!filter.type||p.type===filter.type)&&(!filter.lo||P.display(p.points)>=+filter.lo)&&(!filter.hi||P.display(p.points)<=+filter.hi)&&
     (!other||!filter.goal||(
       P.rank(P.estimate(p,other,tuning()).min)<=+filter.goal&&P.rank(P.estimate(p,other,tuning()).max)>=+filter.goal)) );
    rows.sort((a,b)=>(filter.order==='asc'?1:-1)*(a.points-b.points)||a.id-b.id);
    if(cleaning){
     const all=rows.filter(usable);
     const select=button('範囲内 '+all.length+'個',()=>{trash.clear();all.forEach(p=>trash.add(p.id));draw()});
     select.disabled=!all.length;
     const del=button(trash.size+'個を破棄…',discard,gold);del.disabled=!trash.size;
     toolbar.replaceChildren(select,button('解除',()=>{trash.clear();draw()}),del)
    }
    list.replaceChildren(nav(filter,rows.length,draw));
    for(const p of rows.slice(filter.page*10,filter.page*10+10)){
     const row=line(),label=button('',()=>{
      if(cleaning){toggle(trash,p.id);draw();return}
      filter.y=scroll().scrollTop;picked[index]=p.id;createPage()
     },'r-btn r-piece');
     label.append(stone(p.type),el('span',type(p.type)+' #'+p.id+'　'+fmt(p.points)));
     label.setAttribute('aria-pressed',String(cleaning?trash.has(p.id):p.id===picked[index]));
     if(cleaning){
      label.disabled=!usable(p);
      const protect=button(locked(p)?'保護中':picked.includes(p.id)?'調律中':'保護',()=>{filter.y=scroll().scrollTop;write(d=>T.lock(d,p.id),()=>pieces(index))});
      protect.disabled=trash.has(p.id)||picked.includes(p.id);row.append(label,protect)
     }else{
      label.dataset.fragmentPick=p.id;
       if(locked(p)||p===other){label.disabled=true;label.append(el('small',locked(p)?'保護中':'選択済み'))}
      if(other)label.append(el('small',estimate(p,other,tuning())));
      row.append(label)
     }
     list.append(row)
    }
    if(!rows.length)list.append(el('p','選べる断片がありません。整理画面の保護や検索条件を確認してください。','r-note'));
   }
   draw();go('fragment-pick',cleaning?'未使用の断片を整理':(index+1)+'個目の断片',page,resetType);scroll().scrollTop=filter.y||0
  }
  return {saved,departures,pieces}
 }
 return {matches,tunings,open,compare}
})();
