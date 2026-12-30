// Only a newly started story receives this state. All paths are replanned from the saved tile.
window.Mira=(()=>{
 'use strict';
 const fresh=()=>({v:1,stage:'intro',seen:[],skip:false});
 const stages=['intro','gate','court','audience','offer','trail','stone','mine','done'];
 function read(m,s){
  if(m?.v!==1||!stages.includes(m.stage)||!Array.isArray(m.seen))return null;
  const a={v:1,stage:m.stage,skip:m.skip===true,seen:[...new Set(m.seen.filter(k=>['walk','face','stairs','fight','orders','won','farewell','meat'].includes(k)))]};
  if(s.flags.audienceComplete&&stages.indexOf(a.stage)<4)a.stage='done';
  if(a.skip&&s.flags.audienceComplete)a.stage='done';
  return a
 }
 function advance(s,scene){
  let m=s.mira;if(!m)return;
  if(scene==='opening'&&m.stage==='intro')m.stage='gate';
  if(scene==='gateFirst'&&m.stage==='gate')m.stage='court';
  if(scene==='audience'&&s.flags.audienceComplete&&s.starterId&&m.stage!=='done')m.stage=m.skip?'done':'offer'
 }
 const arrows={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
 const hall=['square','gate','hall','corridor','throne'],trail=['throne','corridor','hall','gate','square','shops','trail'];
 let lead=null,sequence=0,timer,fieldSince=0,box,copy;
 const dom=id=>document.getElementById(id);
 function clear(){
   if(box)box.hidden=true;
   clearTimeout(timer);fieldSince=0;dom('action')?.classList.remove('mira-aim')
 }
 function stop(){sequence++;lead=null;clear()}
 function bar(line,skip,ms=0,bottom=false){
   if(!box){
    box=document.createElement('aside');box.className='mira-box';box.setAttribute('aria-live','polite');
    copy=document.createElement('div');box.append(copy);
    dom('gameCanvas').parentElement.append(box)
   }
   clearTimeout(timer);box.hidden=false;box.classList.toggle('low',bottom);
   if(copy.textContent!==line)copy.textContent=line;
   box.querySelector('.mira-picks')?.remove();
   if(skip){
    const choices=document.createElement('div');choices.className='mira-picks';box.append(choices);
    for(const [text,all] of [['案内をスキップ',false],['以降も省略',true]]){
     const btn=document.createElement('button');btn.type='button';btn.textContent=text;
     btn.onclick=()=>skip(all);choices.append(btn)
    }
   }
   if(ms)timer=setTimeout(()=>{box.hidden=true},ms)
 }
 function people(s,g,r,list){
   if(!lead||lead.s!==s){
     if(r.key==='throne'&&s.mira?.seen.includes('farewell'))return list.filter(n=>n.id!=='throneMira');
     return list
   }
   list=list.filter(n=>n.id!=='gateGuard'&&n.id!=='throneMira');
   if(g.roomId!==r.id)return list;
   const move=g.motion;
   if(!move){
     if(!lead.paused)return list;
     const {x,y}=g.player;
     return list.concat({id:'miraLead',role:'mira',leading:true,solid:false,dir:'left',x:x+1,y});
   }
   const t=Math.min(1,move.elapsed/move.duration),d=arrows[move.direction||g.player.dir];
   let dir=move.direction||g.player.dir, x=g.player.x,y=g.player.y;
   const next=g.script?.directions[g.script.index];
   if(move.kind==='slide'){
     x+=d[0]*(1+3*t);y+=d[1]*(1+3*t)
   }else{
     dir=next||dir;const delta=arrows[dir];
     x=move.x+delta[0]*t;y=move.y+delta[1]*t;
     if(!next){x=move.x+(lead.where==='gate'?-1:lead.where==='court'?-1:1)*t;y=move.y}
   }
   return list.concat({id:'miraLead',role:'mira',leading:true,solid:false,dir,x,y,leadFrame:t>.14&&t<.83?g.stride+1:0})
 }
 function path(g,x,y){
   const room=g.room,q=[[g.player.x,g.player.y,[]]],seen=new Set();
   for(let i=0;i<q.length;i++){
    const [cx,cy,moves]=q[i],idx=cy*room.w+cx;if(seen.has(idx))continue;seen.add(idx);
    if(cx===x&&cy===y)return moves;
    for(const [dir,[dx,dy]] of Object.entries(arrows)){
     const nx=cx+dx,ny=cy+dy;if(room.tiles[ny]?.[nx]==='+'||!g.isWalkable(room,nx,ny))continue;
     q.push([nx,ny,[...moves,dir]])
    }
   }
   return null
 }
 function towards(g,key){
   const r=g.room,dir=Object.keys(r.exits).find(d=>g.floor.rooms[r.exits[d]].key===key);
   if(!dir)return null;
   const [dx,dy]=arrows[dir];
   for(let y=0;y<r.h;y++)for(let x=0;x<r.w;x++){
    if(r.tiles[y][x]!=='+'||x+dx>=0&&x+dx<r.w&&y+dy>=0&&y+dy<r.h)continue;
    const a=path(g,x-dx,y-dy);if(a)return [...a,dir]
   }
   return null
 }
 function resume(s,g,h){
  const m=s.mira;if(!m)return false;
  if(m.stage==='audience'&&g.room.key==='throne'&&s.flags.guardCleared&&!s.flags.audienceComplete&&g.player.x===9&&g.player.y===5){
   h.talk('audience');return true
  }
  if(m.stage==='offer'){
   const p=document.createElement('p');p.className='r-note';
   const shop=document.createElement('span');shop.style.whiteSpace='nowrap';shop.textContent='「継技の書房」';
   p.append('その子に決めたんだね。新しいスキルを教えたくなったら、灯台広場の',shop,'に寄ってみてね。');
   const next=document.createElement('p');next.textContent='さて、苔灯りの坑道へ行くなら、道標の使い方も覚えていこうか。';
   const take=stage=>{if(s!==SeimyakuSession.story)return;m.stage=stage;if(stage==='done')m.skip=true;h.save();h.ready()};
   h.sheet('mira-offer','門衛ミラ','最初の星路',[p,next],[
     {id:'miraFollow',label:'ミラについていく',primary:true,run:()=>take('trail')},
     {id:'miraSolo',label:'自分で行く',run:()=>take('stone')},
     {id:'miraOff',label:'以降の案内も省略',run:()=>take('done')}]);
   return true
  }
  if(!['gate','court','trail'].includes(m.stage))return false;
  const outward=m.stage==='trail',id=++sequence,target=outward?'trail':m.stage==='gate'?'gate':'throne',route=outward?trail:hall;
  const finish=outward?[9,5,'up']:target==='gate'?[9,6,'left']:[9,5,'up'];
  const active=()=>sequence===id&&h.active()&&s===SeimyakuSession.story&&g.area==='town';
  function halt(){g.finishScript(false);g.motion=null;stop()}
  function fail(){
    if(!active())return;halt();m.stage=outward?'stone':'done';h.manual()
  }
  function arrive(dest){
    if(!active())return;
    halt();
    if(dest==='trail')m.stage=m.skip?'done':'stone';
    if(dest==='throne')m.stage='audience';
    h.end();
    if(dest==='gate')h.talk('gateGuard');
    if(dest==='throne')h.talk('audience');
  }
  function skip(all){
    if(!active())return;
    const dest=outward?'trail':'throne',room=g.floor.rooms[g.floor.byKey[dest]];
    if(!room||!g.isWalkable(room,9,5))return fail();
    if(!outward&&!s.flags.guardCleared){
     const page=Story.interact(s,{id:'gateGuard',mode:'face'});
     if(page?.scene!=='gateFirst')return fail();
     for(let i=0;i<page.count;i++)Story.advance(s);
     if(!s.flags.guardCleared)return fail()
    }
    if(all)m.skip=true;
    g.roomId=room.id;g.player={x:9,y:5,dir:'up'};g.visited.add(room.id);
    arrive(dest)
  }
  const words={
    square:outward?'本の看板が「継技の書房」だよ。東は職人通り。':'私の後ろを歩いてね。北の門からお城へ行こう。',
    gate:outward?'このまま南の灯台広場へ戻るよ。':'門の先が星灯城。通行の手続きは任せて。',
    hall:outward?'門を出たら、道具と仲間の支度をしよう。':'ここは正面広間。右手の東回廊へ行こう。',
    corridor:outward?'最初の行き先は苔灯りの坑道だよ。':'この先が謁見の間。城主がお待ちだよ。',
    throne: 'さあ、道標まで案内するよ。',shops:'道具屋で薬を買えるよ。預かり所では仲間を入れ替えられるんだ。',
    trail:'中央の金色の星が結晶の道標。ここから坑道に行けるよ。'
  };
  const stops={square:'bookshop',shops:'shops',trail:'waystone'};
  lead={s,where:m.stage};h.start();
  async function walk(){
   while(active()){
    const key=g.room.key,i=route.indexOf(key);
    if(i<0||i>route.indexOf(target))return fail();
    const end=key===target;
    const steps=end?path(g,finish[0],finish[1]):towards(g,route[i+1]);
    if(!steps)return fail();
    const vertical=steps.find(k=>k==='up'||k==='down');
    const announce=()=>bar('ミラ　'+words[key],skip,0,(outward&&key==='square')||(vertical?vertical==='up':g.player.y<=5));
    const tip=outward&&stops[key];
    announce();
    if(tip&&h.guideTopic&&s.r47&&!s.r47.legacy&&!m.skip&&!s.r47.topics.includes(tip)){
      // Pause near the middle of the street, or directly below the stone.
      // Splitting the route keeps the modal out of a running movement script.
      const first=steps.splice(0,end?steps.length:Math.floor(steps.length/2));
      if(!await g.walkScript(first,end?finish[2]:undefined))return fail();
      if(!active())return;
      clear();lead.paused=true;
      await h.guideTopic(tip);
      if(!active())return;
      lead.paused=false;
      if(steps.length)announce();
    }
    if(!await g.walkScript(steps,end?finish[2]:undefined))return fail();
    if(!active())return;
    if(end){arrive(target);return}
   }
  }
  walk().catch(fail);return true
 }
 const mark=(m,k)=>{if(!m.seen.includes(k))m.seen.push(k)};
 function field(s,g,r,interaction,view,cinematic){
  if(lead)return;
  const m=s?.mira;
  if(!m||m.stage==='done'||m.skip||view||cinematic){clear();return}
  if(g.area==='town'){
    const gate=interaction?.id==='dungeonGate'&&m.stage==='stone';
    if(!gate){clear();return}
    dom('actionLabel').textContent='調べる';dom('action').classList.add('mira-aim');
    bar('ミラ　「調べる」で道標を開いて、苔灯りの坑道を選んでね。');return
  }
  dom('action').classList.remove('mira-aim');
  if(r?.id!=='moss-mine'||!['stone','mine'].includes(m.stage)){clear();return}
  m.stage='mine';
  if(fieldSince>0&&performance.now()-fieldSince<2050)return;
  const show=(flag,text)=>{fieldSince=performance.now();mark(m,flag);bar('ミラ　'+text,null,4600,g.player.y<4)};
  const unseen=k=>!m.seen.includes(k);
  if(unseen('walk'))show('walk','矢印で歩こう。長押しすると続けて進めるよ。');
  else if(unseen('stairs')&&g.room.stairs&&g.room.tiles[g.room.stairs.y]?.[g.room.stairs.x]==='>')show('stairs','下り階段を見つけたね。ここから次の階へ進めるよ。');
  else if(unseen('face')&&(interaction?.id==='dungeonChest'||(FieldLoot.contents(g.room)?.chests||[]).some(c=>Math.abs(c.x-g.player.x)+Math.abs(c.y-g.player.y)<=2)))show('face','宝箱の正面を向いて「宝箱」を押すと調べられるよ。');
  if(['walk','stairs','face','meat','farewell'].every(x=>!unseen(x)))m.stage='done'
 }
 function directory(s,list){
   if(s.mira?.stage!=='stone'||s.mira.skip)return;
   const el=list.querySelector('[data-dungeon-inspect="moss-mine"]');
   if(el){
     el.classList.add('mira-aim');const note=document.createElement('p');note.className='mira-note';note.textContent='ミラ　まず「苔灯りの坑道」の名前を押してみて。';
     list.prepend(note)
   }
 }
 function depart(s,button){
  if(button&&s.mira?.stage==='stone'&&!s.mira.skip)button.classList.add('mira-aim')
 }
 function combat(s,b,r){
   const m=s?.mira;
   if(!r||!m||m.skip||!['stone','mine'].includes(m.stage)||b.kind!=='wild'||b.dungeonEvent||b.shadowChart)return;
   const seen=k=>m.seen.includes(k),beforeWin=!seen('won');
   const welcome=seen('won')&&!seen('farewell')&&b.outcome==='win';
   const guided=window.WhistleStory?.lesson(s,b);
   const teachMeat=(s.r47?guided||seen('fight'):seen('farewell'))&&!seen('meat')&&b.enemies.some(u=>!Recruitment.targetError(s,b,u));
   if(!teachMeat&&(!beforeWin&&!welcome||r?.id!=='moss-mine'))return;
   const note=(host,text)=>{const el=document.createElement('p');el.className='mira-note';el.textContent=text;host.prepend(el)};
   let pending='',automatic=false;
   return {
    deck(panel,group){
     if(b.outcome||group.querySelector('[data-bf="auto"][aria-pressed="true"]'))return;
     let key='start',message='';
     if(guided&&BattleData.ITEMS[b.pendingItem?.id]?.kind==='meat'){
       message='ミラ　準備できたね。「行動開始」で勝てば、あの子がついてくるよ！';pending='meat'
     }else if(teachMeat&&!seen('meat')){
       const meat=Object.entries(s.bag).some(([id,count])=>count>0&&BattleData.ITEMS[id]?.kind==='meat');
       key=meat?'items':'';
       message=guided&&meat?'ミラ　こっちを見てるね。「道具・肉」で'+(s.bag.meat?'香草肉':'肉')+'をあげてから、「行動開始」で勝つと仲間になるよ。':meat?'「道具・肉」で肉をあげると、勝った後に仲間になりやすいよ。使うかは自由だよ。':'肉を手に入れたら「道具・肉」で勧誘を試せるよ。';pending='meat'
     }else if(beforeWin&&!seen('fight')){
       const a=b.allies[0];message='ミラ　相棒は HP '+a.hp+' ／ MP '+a.mp+'。「行動開始」で自分で戦ってくれるよ。';pending='fight'
     }else if(beforeWin&&b.turn>=2&&!seen('orders')){
       key='';message='ミラ　「命令する」はこのターンの指示。「作戦」は戦い方。通常攻撃でも進めるよ。';pending='orders'
     }
     if(!message)return;
     note(panel,message);if(key)group.querySelector('[data-bf="'+key+'"]')?.classList.add('mira-aim')
    },
    mode(on){automatic=on},
    turn(){
     if(pending){mark(m,pending);pending=''}
     if(beforeWin&&b.outcome==='win')mark(m,'won')
    },
    reward(host){
     if(s.r47||automatic||b.outcome!=='win'||seen('farewell')||!seen('won')||Recruitment.pendingJoins(s,b).length)return;
     note(host,'ミラ　勝つと経験値が入るよ。仲間になる魔物もいるんだ。'+(seen('orders')?'':'「命令する」は今の指示、「作戦」は戦い方だよ。')+'もう大丈夫そうだね。困ったら城門においで！')
    },
    finish(){if(b.outcome==='win'&&seen('won')){mark(m,'orders');if(!s.r47||b.caught)mark(m,'farewell')}}
   }
 }
 return {fresh,read,field,people,resume,advance,directory,depart,combat,stop}
})();
