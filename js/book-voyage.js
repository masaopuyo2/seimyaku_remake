// R46 expedition layer. Resolve only when the action is committed, never while
// repainting a room, reading a result or restoring a checkpoint.
window.BookVoyage=(()=>{
  'use strict';
  const stream=(run,n,label,...args)=>DungeonEvents.rng([
    'voyage-1',run.dungeonId??0,run.seed,run.expeditionSeed,run.observationGate,n,label,...args
  ]);
  const summary=prize=>BattleData.SKILLS[prize.id].name+'の書 ×1'+(prize.pending?'（受取待ち）':'');
  function validReceipt(story,run,battle){
    if(run?.bookVoyage!==1 || battle.outcome!=='win' || battle.bookChecked!==true)return false;
    const ev=battle.dungeonEvent;
    if(battle.shadowChart){
      if(battle.shadowChart!==run.dungeonId || !battle.recipeSettled ||
         !battle.enemies?.some(e=>e.hp===0&&!e.fled))return false;
    }else if(!['master','elite'].includes(ev?.kind) && !(ev?.kind==='ancient' && ev.wave===3))return false;
    const prize=battle.bookPrize;
    return prize===undefined || Boolean(prize && SkillBooks.rules.all.includes(prize.id) &&
      typeof prize.first==='boolean' && typeof prize.pending==='boolean' &&
      SkillBooks.found(story).has(prize.id) &&
      Array.isArray(battle.reward) && battle.reward.includes(summary(prize)));
  }
  function drop(story,run,battle,args){
    if(run?.bookVoyage!==1 || battle.outcome!=='win' || battle.bookChecked)return null;
    const evt=battle.dungeonEvent;
    if(args.source==='shadow'){
      if(!battle.shadowChart || run.dungeonId!==battle.shadowChart || !battle.recipeSettled ||
         !battle.enemies.some(e=>e.hp===0 && !e.fled))return null;
    }else if(evt?.kind!==args.source || (args.source==='ancient' && (evt?.wave!==3 || args.stage!==evt.set)))return null;
    const random=stream(run,battle.floorNumber,'prize',evt?.seed,args.source,args.stage??0);
    const id=SkillBooks.rules.drop(args,SkillBooks.found(story),random);
    battle.bookChecked=true;
    if(!id)return null;
    const prize=SkillBooks.grant(story,id);
    if(!prize)return null;
    battle.bookPrize={id,first:!!prize.first,pending:!!prize.pending};
    return {kind:'book',id,text:summary(battle.bookPrize)};
  }

  // Snapshot the permitted goods and amounts for stock revision 1. A subsequent
  // retail price change must not silently change any outstanding quotes.
  const weaponsV1=new Map([["copperBlade",0,1080],["ashStaff",0,1320],["stoneMace",0,1200],["reedBow",0,1380],["barkDagger",0,2160],["flowingStaff",0,2400],["coalHatchet",0,2280],["ochreMallet",0,2280],["sparrowBow",0,2400],["twilightKnife",0,2460],["rayWand",0,2520],["reedScepter",0,2640],["ironSpear",2,3360],["quartzStaff",2,3720],["silverAxe",5,8280],["songBow",5,9120],["starSword",7,17100],["beaconWand",7,17880],["bronzeAxe",2,3840],["swiftKnife",2,4080],["graniteHammer",5,9360],["moonStaff",5,9720],["cometSpear",7,17520],["sentinelMace",7,18480],["basaltLance",2,5340],["frostRod",2,5580],["stormKnife",5,11940],["duskScepter",5,12660],["arcBrand",7,24600],["auroraStaff",7,25800],["riverSpear",2,5400],["briarBow",2,5460],["sandCrusher",2,5520],["lightningRod",2,5700],["micaKnife",2,5760],["prayerMace",2,5880],["flameGlaive",5,12120],["reefStaff",5,12180],["yewSpear",5,12300],["faultHammer",5,12420],["haloMace",5,12780],["mistScepter",5,13140],["solarHalberd",7,24900],["abyssHarpoon",7,25200],["worldRootStaff",7,25500],["thunderBow",7,26100],["voidGreatsword",7,26400],["starlitScepter",7,27000]].map(([id,tier,gold])=>[id,{tier,gold}]));
  function bookPriceV1(id,slot,g){
    if(typeof id!=='string')return null;
    if(/^r7n(?:0[1-9]|[1-4][0-9]|50)$/.test(id))return 3500;
    if(slot!==1)return null;
    if(/^r7n(?:5[1-9]|60)$/.test(id))return 6500;
    if(/^db46_0[1-3]$/.test(id))return 8000;
    if(g>=5 && /^db46_0[4-7]$/.test(id))return 12000;
    return null;
  }
  const grade=route=>route?.definition?.deep && !route.fragment?8:Fragments.rewardRank(route);
  const cap=(story,route)=>Math.max(0,Math.min(grade(route),story.arenaWins-1));
  function validStock(stock,story,route){
    if(!stock || stock.v!==1 || !Array.isArray(stock.rows) || stock.rows.length!==3 ||
       stock.grade!==grade(route) || stock.cap!==cap(story,route) || !(story.arenaWins>=1))return false;
    const seen=new Set();
    for(const [slot,row] of stock.rows.entries()){
      if(!row || typeof row.sold!=='boolean' || !Number.isSafeInteger(row.gold) ||
         row.gold<1 || seen.has(row.id))return false;
      seen.add(row.id);
      if(slot<2){
        if(row.kind!=='book'||bookPriceV1(row.id,slot,stock.grade)!==row.gold||
           (row.sold && !SkillBooks.found(story).has(row.id)))return false;
      }else{
        const gear=weaponsV1.get(row.id);
        if(row.kind!=='weapon'|| !gear || gear.gold!==row.gold || gear.tier>stock.cap)return false;
      }
    }
    return true;
  }
  function stock(story,run,route,floor){
    const state=DungeonEvents.get(run,floor);
    if(run?.bookVoyage!==1 || state?.kind!=='none' || !(story.arenaWins>=1))return false;
    if(state.stall)return validStock(state.stall,story,route);
    const g=grade(route),gear=cap(story,route);
    const rows=SkillBooks.rules.offers(g,SkillBooks.found(story),stream(run,floor,'offers'),gear);
    const sale={v:1,grade:g,cap:gear,rows};
    if(!validStock(sale,story,route))return false;
    state.stall=sale;
    return true;
  }
  const count=(s,row)=>row.kind==='book'?SkillBooks.count(s,row.id):s.weapons[row.id]??0;
  const limit=row=>row.kind==='book'?SkillBooks.limit:TownEconomy.MAX_ITEMS;
  function reason(s,row){
    if(row.sold)return '売約済み';
    const held=count(s,row);
    if(!Number.isSafeInteger(s.gold) || !Number.isSafeInteger(held) || held<0)return '所持品を確認してください。';
    if(held>=limit(row))return '所持上限に達しています。';
    if(s.gold<row.gold)return '所持金が足りません。';
    return '';
  }
  function buy(s,run,route,floor,slot,quote){
    const offer=DungeonEvents.get(run,floor)?.stall;
    if(run?.bookVoyage!==1 || !validStock(offer,s,route) || ![0,1,2].includes(slot))return false;
    const row=offer.rows[slot];
    if(reason(s,row) || !quote || quote.id!==row.id || quote.price!==row.gold ||
       quote.held!==count(s,row) || quote.wallet!==s.gold)return false;
    if(row.kind==='book'){
      const got=SkillBooks.grant(s,row.id);
      if(!got||got.pending)return false;
    }else s.weapons[row.id]=quote.held+1;
    s.gold-=row.gold;
    row.sold=true;
    return true;
  }
  function receipt(prize){
    const {el}=RUI,box=el('section',null,'bv-receipt');
    const button=el('button','スキルの中身を見る','bv-read');
    button.type='button';button.dataset.bf='found-book';
    box.append(el('strong',(prize.first?'初入手　':'')+summary(prize)),
      el('span',BookshopUI.note(prize.id)),button);
    return box;
  }
  const money=n=>n.toLocaleString('ja-JP')+' G';
  const label=row=>row.kind==='book'?BookshopUI.name(row.id):BattleData.WEAPONS[row.id].name;
  function weaponInfo(row){
    const {el}=RUI,w=BattleData.WEAPONS[row.id],box=el('section',null,'bv-info');
    box.append(figure(row),el('strong',w.name));
    const stats={hp:'HP',mp:'MP',atk:'攻撃力',def:'守備力',spd:'素早さ',wis:'賢さ'};
    box.append(el('span',Object.entries(stats).filter(([k])=>w.stats[k])
      .map(([k,name])=>name+' '+(w.stats[k]>0?'+':'')+w.stats[k]).join('　')));
    if(w.effect)box.append(el('span',w.effect));
    box.append(el('small','仲間の装備画面から装備できます。'));
    return box;
  }
  function figure(row){
    const {el}=RUI;
    if(row.kind==='book'){
      const icon=el('span',null,'bv-glyph');
      icon.setAttribute('aria-hidden','true');icon.append(el('span',null,'bk-icon'));return icon;
    }
    const img=el('img',null,'bv-glyph');
    img.alt='';img.src=TownEconomy.weaponImage(row.id);return img;
  }
  function destinations(story,id){
    const {el}=RUI,list=el('div',null,'bv-list');
    const groups={skills:[],reserveSkills:[]};
    for(const mon of Companions.activeParty(story)){
      const plan=SkillBooks.plan(mon,id);
      if(plan)groups[plan.field].push((mon.nickname||BattleData.SPECIES[mon.species].name)+' #'+mon.uid);
    }
    for(const [key,title] of [['skills','活動中の系統'],['reserveSkills','保留系統']]){
      const names=groups[key];
      list.append(el('strong',title+'　'+names.length+'体'),el('div',names.join('、')||'該当なし'));
    }
    const fold=RUI.fold('今、習得できる出撃中の仲間',list);
    return fold;
  }
  async function visit({story,run,route,floor,sheet,say,current,commit}){
    const {el,button}=RUI;
    const state=()=>DungeonEvents.get(run,floor);
    const open=()=>current()&&document.querySelector('#modal[open][data-panel="voyage"]');
    const wallet=()=>el('div','所持金　'+money(story.gold),'bv-wallet');
    const stamp=(message,css='')=>{const d=el('div',message,'bv-msg '+css);d.setAttribute('role','status');return d;};
    const show=(body,actions=[],back=null)=>sheet('voyage','旅商人','道中の店',body,actions,back);
    const exit={label:'店を出る',id:'voyageLeave'};
    const back={label:'品物に戻る',id:'voyageBack',stay:true,run:()=>list()};
    let busy=false;
    function list(message=''){
      if(!current())return;
      const sale=state()?.stall;
      if(!validStock(sale,story,route)){
        show([stamp('品物を確認できませんでした。もう一度話しかけてください。','bv-fail')],[exit]);return;
      }
      const goods=el('section',null,'bv-goods');
      sale.rows.forEach((row,slot)=>{
        const b=button('',()=>{if(!busy&&open()&&b.isConnected)details(slot);},'bv-item');
        const name=el('span',null,'bv-label');
        name.append(el('small',row.kind==='book'?'スキルの書':'武器'),el('strong',label(row)));
        b.append(figure(row),name,el('b',row.sold?'売約済み':money(row.gold)));
        if(row.sold)b.classList.add('bv-sold');
        goods.append(b);
      });
      show([wallet(),stamp(message||'「道中で集めた品だよ。一つずつしかないからね」'),goods],[exit]);
      goods.firstElementChild.focus({preventScroll:true});
    }
    function details(slot,error=''){
      if(!open() || busy)return;
      const row=state().stall.rows[slot],held=count(story,row),qty=row.kind==='book'?'冊':'本';
      const quote={id:row.id,price:row.gold,wallet:story.gold,held};
      const panel=el('section',null,'bv-quote');
      const left=story.gold-row.gold;
      panel.append(el('strong',label(row)),el('span','所持 '+held+qty),
        el('span',row.sold?'売約済み':'価格 '+money(row.gold)),
        el('span',row.sold?'':left>=0?'購入後 '+money(left):'不足 '+money(-left)));
      const body=[wallet(),panel];
      const warning=reason(story,row);
      if(warning || error)body.push(stamp(error||warning,'bv-fail'));
      if(row.kind==='book'){
        body.push(stamp('購入後は道具から使用できます。探索中は出撃中の仲間が対象です。保留中は効果がなく、配合で継承できません。'),
          destinations(story,row.id),BookshopUI.detail(row.id));
      }else body.push(weaponInfo(row));
      const purchase=async()=>{
        if(busy || !open() || !panel.isConnected)return;
        busy=true;
        const ok=await commit((draft,trip)=>current()&&buy(draft,trip,route,floor,slot,quote));
        busy=false;
        if(!open())return;
        if(!ok){details(slot,'購入を保存できませんでした。取引はしていません。');return;}
        say('reward');
        const note=[wallet(),stamp('「'+label(row)+'」を購入した。')];
        if(row.kind==='book'){
          note.push(stamp(BookshopUI.note(row.id)));
          const review=button('スキルの中身を見る',()=>details(slot),'bv-read');
          note.push(review);
        }
        show(note,[back,exit],()=>list());
      };
      const actions=[back];
      if(!warning)actions.push({label:money(row.gold)+' で買う',id:'voyageBuy',stay:true,primary:true,run:purchase});
      show(body,actions,()=>list());
      document.getElementById('voyageBack')?.focus({preventScroll:true});
    }
    if(!current())return;
    if(!state()?.stall){
      show([stamp('「少し待っておくれ。今、荷を解くよ」')]);
      busy=true;
      const ok=await commit((draft,trip)=>current()&&stock(draft,trip,route,floor));
      busy=false;
      if(!open())return;
      if(!ok){show([stamp('品物を保存できませんでした。もう一度話しかけてください。','bv-fail')],[exit]);return;}
    }
    list();
  }
  return Object.freeze({validReceipt,summary,receipt,drop,validStock,stock,buy,visit});
})();
