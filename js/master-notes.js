window.MasterNotes=(()=>{
 'use strict';
 const {SPECIES:M,RECIPES,SKILLS,ACTIONS,ELEMENTS,R7,SIZES,TRAITS}=BattleData;
 const sellers=[
  ['古参の船乗り',300,'生息地'],['牧場の飼育係',500,'配合'],['旅の師範',500,'技'],
  ['酔いどれ船長',1000,'探索'],['魔物フードの子',2000,'魔物の秘密'],['謎の老人',10000,'技'],
  ['幽霊の少女',15000,'配合'],['謎の魔族',20000,'配合'],['お忍びのリーヴェ',30000,'配合']
 ];
 const readings=[
 ['宝箱を見つけたら、中身を確かめておきな。拾った断片を二つ、星路の入口の調律台へ持っていくんだ。','一度つないだ星脈なら、次も同じ道をたどれる。巣や泉を覚えておけば、次の旅で役立つぞ。','調律台で要らない星脈を分解すると、結晶を取り出せる。お気に入りには先に印をつけときな。','断片の小さな端数も足し算に入るんだ。目当ての級に届くか、調律の見込みを見比べてみな。'],
 ['卵の中で眠る子はもう決まってるんだって。どんな子に会えるのか、歩いて殻を割るまでのお楽しみだね。','いっぱいで受け取れないときは、先に仲間の枠を空けてね。卵の様子も忘れずに見に行こう。','魔物の巣の奥で、珍しい卵を拾った人がいるんだ。おっきな子の足音がしたら、油断しちゃだめだよ。']
 ];
 const key=(a,b,c)=>Math.min(a,b)+':'+Math.max(a,b)+':'+c;
 const category=c=>M[c].rank===9?8:M[c].size===4?7:M[c].rank===8?6:1;
 const places=s=>Array.from({length:20},(_,i)=>DungeonRoutes.forSource(i)).filter(r=>r?.unlocked(s)&&r.cleared(s));
 const recipeMap=new Map(RECIPES.filter(row=>!BattleData.SPECIES[row[2]].finalBook).map(row=>[key(...row),row]));
 const techniques=new Map();
 for(const [k,skill] of Object.entries(SKILLS)){
  if(!SkillBooks.isOriginal(skill))continue;
  const advanced=skill.name.includes('究極')&&R7.recipes[k];
  if(!advanced&&(skill.hidden||skill.unique||skill.name.includes('究極')||R7.recipes[k]))continue;
  if(advanced&&!skill.tiers.some(t=>t.kind==='action'&&ACTIONS[t.id]))
   techniques.set('u:'+k,{k,action:null,points:0,vendor:5});
  for(const t of skill.tiers){
   if(t.kind!=='action'||!ACTIONS[t.id])continue;
   const id='t:'+k+':'+t.id;
   if(!techniques.has(id))techniques.set(id,{k,action:t.id,points:t.points,vendor:advanced?5:2});
  }
 }
 function learned(s,id){
  const {action,k}=techniques.get(id);
  if(!action)return s.roster.some(m=>m.skills.some(x=>x.id===k)||m.reserveSkills?.some(x=>x.id===k));
  return s.roster.some(m=>m.skills.some(x=>SKILLS[x.id].tiers.some(t=>t.kind==='action'&&t.id===action&&t.points<=x.points)));
 }
 function describe(row){
  const {vendor:v,id,anchor:a}=row;
  if(v===0){
   const [,source,n,m]=id.split(':').map(Number);
   const route=DungeonRoutes.forSource(source);
   if(!route||!M[m])return '';
   return route.name+'・地下'+n+'階。'+(row.done?M[m].name:ELEMENTS[M[m].element].name+'属性の'+M[m].family+'の仲間')+'が野生で姿を見せる。';
  }
  if(v===3||v===4)return readings[v-3][Number(id.slice(2))];
  if(v===2||v===5){
   const {k,action,points}=techniques.get(id),pair=R7.recipes[k];
   let text=action?'「'+SKILLS[k].name+'」に計 '+points+' SP で「'+ACTIONS[action].name+'」を覚える。':'「'+SKILLS[k].name+'」の系統を受け継ぐには、二つの修行が必要だ。';
   if(v===5){
    const [x,y]=pair;
    text+=' 配合のとき、'+(x===y?'両親とも「'+SKILLS[x].name+'」を極めよ。':'親の現役系統で「'+SKILLS[x].name+'」を極め、「'+SKILLS[y].name+'」も上限まで育てよ。')+' 控え系統は数えぬぞ。';
   }
   return text;
  }
  const [x,y,c]=(recipeMap.get(id)??SpecialBreedingRecipes.archive(id)),mate=M[x===a?y:x];
  let text='「'+M[a].name+'」の相方は、'+ELEMENTS[mate.element].name+'属性の'+mate.family+'、'+SIZES[mate.size]+'サイズ。';
  if(v===7){
   const innate=Companions.traitsOf({species:a}).map(id=>TRAITS[id]).find(t=>t?.desc);
   if(innate)text+=' 片親の特性「'+innate.name+'」　'+innate.desc;
  }
  return (SpecialBreedingRecipes.archive(id)?'【旧記録・現在は配合不可】':'')+text+(row.done?'　'+M[x].name+' × '+M[y].name+' → '+M[c].name:'');
 }
 function offer(s,v){
   if(!sellers[v]||v===8&&s.arenaWins<6)return null;
   const seen=new Set((s.masterNotes||[]).map(x=>x.id)),list=[];
   const held=new Set(s.roster.map(m=>m.species)),known=new Set([...s.owned,...held]);
   const push=(id,anchor=0,score=0)=>{if(!seen.has(id))list.push({id,anchor,score})};
   if(v===0){
    for(const r of places(s))for(let n=1;n<r.engine.floorLimit();n++){
     for(const m of DungeonDetailData.localWild(s,r,n)){
      if(m<=3||s.observationHabitats?.[m]?.includes(r.id))continue;
      push('h:'+r.sourceId+':'+n+':'+m,0,known.has(m)?0:1)
     }
    }
   }else if(v===2||v===5){
    const active=new Set(s.roster.flatMap(m=>m.skills.map(x=>x.id)));
    const learnedActions=new Set(s.roster.flatMap(m=>m.skills.flatMap(x=>SKILLS[x.id].tiers.filter(t=>t.kind==='action'&&t.points<=x.points).map(t=>t.id))));
    const knownTrees=new Set([...active,...s.roster.flatMap(m=>(m.reserveSkills||[]).map(x=>x.id))]);
    for(const [id,t] of techniques)if(t.vendor===v&&!(t.action?learnedActions.has(t.action):knownTrees.has(t.k)))push(id,0,active.has(t.k)?1:0)
   }else if(v===3||v===4)readings[v-3].forEach((_,i)=>push('r'+v+i));
   else{
    const done=SpecialBreedingRecipes.completedRecipes(s);
    for(const [id,[a,b,c]] of recipeMap){
     if(M[c].rank>3+(s.arenaWins||0)||category(c)!==v||done.has(id)||s.discoveredSpecialRecipes?.includes(id)||seen.has(id)||known.has(c))continue;
     if(known.has(a)&&known.has(b)||s.recipeClues?.includes('h'+(a*10000+b))||s.recipeClues?.includes('h'+(b*10000+a)))continue;
     const anchor=[a,b].find(x=>held.has(x))||[a,b].find(x=>known.has(x));
     if(!anchor)continue;
     push(id,anchor,+held.has(a)+ +held.has(b));
    }
   }
   const best=list.reduce((n,x)=>Math.max(n,x.score),0),pool=list.filter(x=>x.score===best);
   const choice=pool[(s.tavernTrip||0)%pool.length];
   if(!choice)return null;
   return {vendor:v,id:choice.id,anchor:choice.anchor,done:v===3||v===4,version:1}
 }
 function buy(s,v,id){
   const price=sellers[v]?.[1];if(!price||s.gold<price)return false;
   const row=offer(s,v);if(!row||row.id!==id)return false;
   s.gold-=price;(s.masterNotes??=[]).push(row);return true
 }
 function restore(raw){
   const seen=new Set(),out=[];
   for(const row of Array.isArray(raw)?raw:[]){
    if(!row||typeof row.id!=='string'||seen.has(row.id))continue;
    const {vendor:v,id,anchor,done}=row;
    if(!Number.isInteger(v)||!sellers[v]||typeof done!=='boolean')continue;
    if(v===0){
     if(!/^h:\d+:\d+:\d+$/.test(id))continue;
     const [,i,n,m]=id.split(':').map(Number);
     if(i>19||n<1||n>DungeonRoutes.forSource(i)?.engine.floorLimit()||!M[m])continue;
    }else if(v===2||v===5){if(techniques.get(id)?.vendor!==v)continue}
    else if(v===3||v===4){if(!id.startsWith('r'+v)||id.length!==3||!describe(row))continue}
    else{const r=(recipeMap.get(id)??SpecialBreedingRecipes.archive(id));if(!r||category(r[2])!==v||!r.slice(0,2).includes(anchor))continue}
    seen.add(id);out.push({vendor:v,id,anchor:Number.isInteger(anchor)?anchor:0,done,version:1});
   }
   return out
 }
 function resolve(s,route,n,battle){
   let count=0,history;
   for(const m of s.masterNotes||[]){
    if(m.done)continue;
    if(m.vendor===0){
      if(!route||!Observation.isOrdinaryBattle(battle)||!battle.enemies.some(u=>m.id==='h:'+route.sourceId+':'+n+':'+u.species))continue;
    }else if(m.vendor===2||m.vendor===5){if(!learned(s,m.id))continue}
    else if(!(history??=SpecialBreedingRecipes.completedRecipes(s)).has(m.id))continue;
    m.done=true;count++;
   }
   return count
 }
 function render(s,st,observe,pick){
   const {button,el,options,search,norm}=RUI;
   const root=el('div',null,'r-page'),line=el('div',null,'r-filters'),list=el('div',null,'r-page');
   const status=m=>m.vendor===3||m.vendor===4?'記録済み':m.done?'解明済み':'未解明';
   const bind=k=>val=>{st[k]=val;draw()};
   const recorded=new Set((s.masterNotes||[]).map(m=>m.vendor));
   const vendors=sellers.flatMap(([name],i)=>recorded.has(i)?[[String(i),name]]:[]);
   st.vendor=String(st.vendor??'');
   if(!vendors.some(([id])=>id===st.vendor))st.vendor='';
   const categories=[...new Set(sellers.map(a=>a[2]))];
   line.append(options('種類',[['','すべて'],...categories.map(x=>[x,x])],st.kind||'',bind('kind')),
     options('提供者',[['','全員'],...vendors],st.vendor||'',bind('vendor')),
     options('状態',[['','すべて'],...['未解明','解明済み','記録済み'].map(x=>[x,x])],st.done||'',bind('done')));
   root.append(search('メモを検索',st.q,bind('q')),line,list);
   function draw(){
    list.replaceChildren();
    for(const m of (s.masterNotes||[]).slice().reverse()){
     const [name,,type]=sellers[m.vendor],note=describe(m),state=status(m);
     if(st.kind&&st.kind!==type||st.vendor&&st.vendor!==String(m.vendor)||st.done&&st.done!==state||!norm(note+name).includes(norm(st.q)))continue;
     const card=el('section',null,'r-panel');
     card.append(el('small',name+'　'+type+'・'+state),el('p',note));
     const a=m.anchor||(m.done&&m.vendor===0?Number(m.id.split(':').at(-1)):0);
     if(a&&s.owned.includes(a)){
       card.append(button('観測帖で見る',()=>observe(a)));
       if(m.anchor){
        if(pick&&s.roster.some(x=>x.species===a&&x.lv>=10&&!x.breedProtected))card.append(button('工房で片親を探す',()=>pick(a)));
        else card.append(el('small',pick?'Lv.10以上で配合保護のない個体が必要。':'継晶の工房の前でメモを開くと、片親を探せる。'));
       }
     }
     list.append(card);
    }
    if(!list.children.length)list.append(el('p',s.masterNotes?.length?'条件に合うメモがありません。':'三日月亭で聞いた有料情報を、ここで何度でも読み返せる。','r-note'));
   }
   draw();return root
 }
 return {places,key,category,sellers,techniques,offer,describe,buy,resolve,restore,render}
})();
