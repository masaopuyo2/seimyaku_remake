// R46 expedition layer. Resolve only when the action is committed, never while
// repainting a room, reading a result or restoring a checkpoint.
window.BookVoyage=(()=>{
  'use strict';
  const stream=(run,n,label,...args)=>DungeonEvents.rng([
    'voyage-1',run.dungeonId??0,run.seed,run.expeditionSeed,run.observationGate,n,label,...args
  ]);
  const summary=prize=>BattleData.SKILLS[prize.id].name+'の書 ×1'+(prize.pending?'（受取待ち）':'');
  const eliteText=prize=>Fragments.rewardName(prize)+' ×1'+(prize.pending?'（受取待ち）':'');
  function eliteVisit(run,battle,power){
    const site=DungeonEvents.get(run,battle.floorNumber);
    return run.rewardRule===1 && battle.rewardRule===1 && battle.kind==='wild' && !battle.shadowChart &&
      site?.status==='active' && site.kind==='elite' && site.seed===battle.dungeonEvent?.seed &&
      Number.isSafeInteger(power) && power===run.fragmentPower && Retune.high(power) && power<=Retune.config.cap &&
      Number.isInteger(run.expeditionSeed) && Array.isArray(battle.reward);
  }
  // A saved result is read as a receipt. Never redraw an egg or its quality.
  function validElitePrize(story,power,battle){
    const p=battle.elitePrize;
    if(!p||typeof p.pending!=='boolean')return false;
    const stock=story.fragments?.pending??[];
    if(p.kind==='egg'){
      const a=p.result;
      if(p.elite!==true || !Eggs.validElite(a))return false;
      const [min,max]=Retune.config.eggPlusRanges[Retune.tier(power)];
      if(a.elitePlus!==undefined && (a.elitePlus<min || a.elitePlus>max))return false;
      const same=egg=>egg?.type===a.type && egg.species===a.species && egg.skill===a.skill &&
        egg.elitePlus===a.elitePlus && egg.denPlus===undefined;
      if(p.pending?!stock.some(r=>r.kind==='egg'&&r.elite&&same(r.result)):!story.eggs?.walking?.some(same))return false;
    }else if(p.kind==='item'){
      if(!['royalMeat','salve'].includes(p.id) || p.count!==1 || (p.pending?
          !stock.some(r=>r.kind==='item' && r.id===p.id && r.count===1):!(story.bag[p.id]>0)))return false;
    }else if(p.kind==='fragment'){
      const regular=Fragments.NORMAL.some(t=>t.id===p.type), [a,b]=Retune.config.eliteBreak[Retune.tier(power)];
      const same=row=>row.type===p.type && row.rank===p.rank && row.points===p.points;
      if(p.count!==1 || p.rank!==8 || !Number.isSafeInteger(p.points) ||
         !(regular || Fragments.SPECIAL.some(t=>t.id===p.type&&Fragments.available(story,t.id))) ||
         !(p.points>=44000&&p.points<=52000 || regular&&p.points%1000===0&&p.points>=a*1000&&p.points<=b*1000) ||
         (p.pending?!stock.some(r=>r.kind==='fragment'&&same(r)):!Fragments.stock(story).some(same)))return false;
    }else return false;
    return battle.reward.includes(eliteText(p));
  }
  function validReceipt(story,run,battle){
    if(run?.bookVoyage!==1 || battle.outcome!=='win' || battle.bookChecked!==true)return false;
    const ev=battle.dungeonEvent;
    if(battle.shadowChart){
      if(battle.shadowChart!==run.dungeonId || !battle.recipeSettled ||
         !battle.enemies?.some(e=>e.hp===0&&!e.fled))return false;
    }else if(!['master','elite'].includes(ev?.kind) && !(ev?.kind==='ancient' && ev.wave===3))return false;
    const prize=battle.bookPrize;
    if(ev?.kind==='elite' && run.rewardRule===1){
      if(!eliteVisit(run,battle,run.fragmentPower))return false;
      if(prize===undefined)return validElitePrize(story,run.fragmentPower,battle);
      if(!SkillBooks.rules.eliteBooks.includes(prize?.id) || !SkillBooks.acquired(story).has(prize.id) ||
         !(prize.pending?story.skillBooks.pending[prize.id]>0:SkillBooks.count(story,prize.id)>0))return false;
    }
    if(battle.elitePrize!==undefined)return false;
    return prize===undefined || Boolean(prize && SkillBooks.rules.all.includes(prize.id) &&
      typeof prize.first==='boolean' && typeof prize.pending==='boolean' &&
      SkillBooks.found(story).has(prize.id) &&
      Array.isArray(battle.reward) && battle.reward.includes(summary(prize)));
  }
  function drop(story,run,battle,args){
    if(run?.bookVoyage!==1 || battle?.outcome!=='win' || battle.bookChecked || battle.bookPrize!==undefined ||
       battle.elitePrize!==undefined || !args?.source)return null;
    const evt=battle.dungeonEvent;
    if(args.source==='shadow'){
      if(!battle.shadowChart || run.dungeonId!==battle.shadowChart || !battle.recipeSettled ||
         !battle.enemies.some(e=>e.hp===0 && !e.fled))return null;
    }else if(evt?.kind!==args.source || (args.source==='ancient' && (evt?.wave!==3 || args.stage!==evt.set)))return null;
    const elite=args.source==='elite' && (run.rewardRule===1 || battle.rewardRule===1);
    if(elite && (!eliteVisit(run,battle,args.power) || !Fragments.unlocked(story) || !story.skillBooks ||
       args.stage!==undefined || !Number.isInteger(args.grade) || args.grade<0 || args.grade>9))return null;
    const random=stream(run,battle.floorNumber,'prize',evt?.seed,args.source,args.stage??0);
    const id=SkillBooks.rules.drop(args,SkillBooks.found(story),random);
    if(!id){
      if(!elite){battle.bookChecked=true;return null;}
      // Keep the pre-existing 30% book draw and its undiscovered-book bias.
      // Only a genuine miss gets the other 70 tickets, never a failed grant.
      const r=stream(run,battle.floorNumber,'elite-reward-v1',evt.seed);
      const reward=Retune.eliteFallback(story,args.power,r);
      if(!reward)return null;
      const pending=story.fragments?.pending?.length??0;
      Fragments.deliver(story,reward);
      battle.elitePrize={...reward,pending:(story.fragments?.pending?.length??0)>pending};
      battle.bookChecked=true;
      return {kind:reward.kind,text:eliteText(battle.elitePrize)};
    }
    const prize=SkillBooks.grant(story,id);
    if(!prize)return null;
    battle.bookChecked=true;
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
  // A sale belongs to one expedition floor. Only sold flags can change.
  // Capture the draw inputs before the player sees the goods: later finds,
  // purchases and the other merchants on this trip must not redraw them.
  const surface=s=>DungeonRoutes.get('star-vein-finale').cleared(s);
  const cave=(s,route)=>!!route?.starCave && s.reverseCleared===true;
  const canBuyLantern=s=>!s.bag.lantern&&!s.merchantLantern;
  function snapshot(s,route){
    const wins=s.arenaWins,rules=SkillBooks.rules,found=SkillBooks.found(s);
    const inCave=cave(s,route);
    return {wins,surface:surface(s),iron:s.difficultyId==='iron',pieces:Fragments.unlocked(s),
      cave:inCave,lantern:inCave&&canBuyLantern(s),
      found:rules.merchantBooks.filter(id=>found.has(id)),
      owned:rules.equipment(wins).filter(id=>s.weapons[id]>0||s.roster.some(m=>m.weapon===id))};
  }
  const subset=(list,pool)=>Array.isArray(list)&&list.length<=pool.length&&
    new Set(list).size===list.length&&list.every(id=>pool.includes(id));
  function validOffers(s,route,run,n,stock){
    const c=stock.draw,rules=SkillBooks.rules;
    if(!run||!Number.isInteger(n)||stock.stockRev!==2||stock.rows.length!==5||
       !c||!Number.isInteger(c.wins)||c.wins<1||c.wins>8||c.wins>s.arenaWins||
       !['iron','surface','pieces','cave','lantern'].every(k=>typeof c[k]==='boolean')||
       c.iron!==(s.difficultyId==='iron')||(c.surface&&!surface(s))||
       (c.pieces&&(c.wins<3||!Fragments.unlocked(s)))||c.cave!==cave(s,route)||
       (c.lantern&&!c.cave)||!subset(c.owned,rules.equipment(c.wins))||
       !subset(c.found,rules.merchantBooks))return false;
    const found=SkillBooks.found(s);
    if(c.found.some(id=>!found.has(id)))return false;
    const expected=rules.offers(c,stream(run,n,'offers'));
    return expected.every((item,i)=>{
      const row=stock.rows[i];
      if(typeof row?.sold!=='boolean'||Object.keys(row).length!==Object.keys(item).length)return false;
      if(row.sold&&((item.kind==='book'&&!found.has(item.id))||
         (item.id==='lantern'&&!s.merchantLantern)))return false;
      return Object.keys(item).every(k=>k==='sold'||(k==='result'?
        row.result&&Object.keys(row.result).length===Object.keys(item.result).length&&
          Object.keys(item.result).every(field=>row.result[field]===item.result[field]):
        row[k]===item[k]));
    });
  }
  function validStock(stock,story,route,run,n){
    if(stock?.v===2)return GrandMarket.valid(story,run,n,stock);
    if(!stock || stock.v!==1 || Object.hasOwn(stock,'eggRev') || !Array.isArray(stock.rows))return false;
    if(Object.hasOwn(stock,'stockRev'))return validOffers(story,route,run,n,stock);
    if(stock.rows.length!==3 ||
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
    if(state.stall)return validStock(state.stall,story,route,run,floor);
    if(DungeonEvents.marketKind(run,route,floor)===2){
      state.stall=GrandMarket.make(story,run,floor,GrandMarket.found(story));return true
    }
    if(DungeonEvents.marketKind(run,route,floor)!==1)return false;
    const draw=snapshot(story,route);
    const rows=SkillBooks.rules.offers(draw,stream(run,floor,'offers'));
    const sale={v:1,stockRev:2,draw,rows};
    if(!validStock(sale,story,route,run,floor))return false;
    state.stall=sale;
    return true;
  }
  const count=(s,row)=>GrandMarket.held(s,row)??(row.kind==='book'?SkillBooks.count(s,row.id):s.weapons[row.id]??0);
  const limit=row=>row.kind==='book'?SkillBooks.limit:TownEconomy.MAX_ITEMS;
  function reason(s,row){
    if(row.sold)return '売約済み';
    if(row.id==='lantern'&&!canBuyLantern(s))return s.merchantLantern?'購入済みです。':'すでに所持しています。';
    if(row.kind==='piece'&&!Fragments.unlocked(s))return '断片を受け取れません。';
    const why=GrandMarket.reason(s,row);if(why)return why;
    const held=GrandMarket.held(s,row)==null?count(s,row):0;
    if(!Number.isSafeInteger(s.gold) || !Number.isSafeInteger(held) || held<0)return '所持品を確認してください。';
    if(held>=limit(row))return '所持上限に達しています。';
    if(s.gold<row.gold)return '所持金が足りません。';
    return '';
  }
  function quotation(s,sale,slot){
    const row=sale.rows[slot];
    return {id:row.id,price:row.gold,wallet:s.gold,held:count(s,row),slot,
      item:JSON.stringify(row)};
  }
  function buy(s,run,route,floor,slot,quote){
    const offer=DungeonEvents.get(run,floor)?.stall;
    if(run?.bookVoyage!==1 || !validStock(offer,s,route,run,floor) || !Number.isInteger(slot)||!offer.rows[slot]||offer.v!==DungeonEvents.marketKind(run,route,floor))return false;
    const row=offer.rows[slot];
    if(reason(s,row) || !quote || quote.id!==row.id || quote.price!==row.gold ||
       quote.held!==count(s,row) || quote.wallet!==s.gold)return false;
    if(offer.stockRev===2&&(quote.slot!==slot||quote.item!==JSON.stringify(row)))return false;
    if(row.kind==='book'){
      const got=SkillBooks.grant(s,row.id);
      if(!got||got.pending)return false;
    }else if(row.kind==='weapon')s.weapons[row.id]=quote.held+1;
    else if(!GrandMarket.grant(s,row))return false;
    if(row.id==='lantern')s.merchantLantern=true;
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
  const label=row=>GrandMarket.title(row)??(row.kind==='book'?BookshopUI.name(row.id):BattleData.WEAPONS[row.id].name);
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
  function singleSupply(row){return row.kind==='supply'&&row.id!=='seeds';}
  function figure(row){
    const {el}=RUI;
    if(singleSupply(row))return ItemArt.icon(row.id,el('span',BattleData.ITEMS[row.id]?.icon||'✧','bv-glyph'),'bv-glyph');
    if(row.kind==='book'){
      const icon=el('span',null,'bv-glyph');
      icon.setAttribute('aria-hidden','true');icon.append(el('span',null,'bk-icon'));return icon;
    }
    const img=el('img',null,'bv-glyph');
    if(!['weapon','piece'].includes(row.kind)||row.kind==='piece'&&row.id!=='eldora')return el('span',row.kind==='egg'?'◉':row.kind==='piece'?'◈':'✧','bv-glyph');
    img.alt='';img.src=row.kind==='piece'?GrandMarket.art[12]:TownEconomy.weaponImage(row.id);return img;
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
    const grand=DungeonEvents.marketKind(run,route,floor)===2;
    const state=()=>DungeonEvents.get(run,floor);
    const open=()=>current()&&document.querySelector('#modal[open][data-panel="voyage"]');
    const wallet=()=>el('div',(run.eldora?'稼ぎは帰還時に受取　財布 ':'所持金　')+money(story.gold),'bv-wallet');
    const stamp=(message,css='')=>{const d=el('div',message,'bv-msg '+css);d.setAttribute('role','status');return d;};
    const show=(body,actions=[],back=null)=>sheet('voyage',grand?'星渡りの大商人':'旅商人','道中の店',body,actions,back);
    const exit={label:'店を出る',id:'voyageLeave'};
    const back={label:'品物に戻る',id:'voyageBack',stay:true,run:()=>list()};
    let busy=false;
    function list(message=''){
      if(!current())return;
      const sale=state()?.stall;
      if(!validStock(sale,story,route,run,floor)){
        show([stamp('品物を確認できませんでした。もう一度話しかけてください。','bv-fail')],[exit]);return;
      }
      const goods=el('section',null,'bv-goods');
      if(sale.stockRev===2)goods.classList.add('bv-travel');
      sale.rows.forEach((row,slot)=>{
        const b=button('',()=>{if(!busy&&open()&&b.isConnected)details(slot);},'bv-item');
        const name=el('span',null,'bv-label');
        const modern=sale.stockRev===2;
        let caption=modern?['補給','肉','武器','スキルの書','掘り出し物'][slot]:GrandMarket.kind(row);
        if(modern&&row.kind==='book')caption+='　'+(SkillBooks.found(story).has(row.id)?'発見済み':'初入手候補');
        if(modern&&row.kind!=='supply'&&row.kind!=='book')caption+='　×1';
        name.append(el('small',caption),el('strong',label(row)+(modern&&row.kind==='book'?' ×1':'')));
        const art=modern&&row.kind==='egg'?EggPresentation.icon(row.id):figure(row);
        b.append(art,name,el('b',row.sold?'売約済み':money(row.gold)));
        if(row.sold)b.classList.add('bv-sold');
        goods.append(b);
      });
      show([wallet(),stamp(message||(grand?'「金は持っておるか？　次もここで会えるとは限らんぞ」':'「道中で集めた品だよ。一つずつしかないからね」')),goods],[exit]);
      goods.firstElementChild.focus({preventScroll:true});
    }
    function details(slot,error=''){
      if(!open() || busy)return;
      if(!validStock(state()?.stall,story,route,run,floor))return list();
      const row=state().stall.rows[slot],held=count(story,row),qty=({book:'冊',weapon:'本',egg:'個',piece:'枚',supply:'個'})[row.kind];
      const quote=quotation(story,state().stall,slot);
      const panel=el('section',null,'bv-quote');
      const left=story.gold-row.gold;
      panel.append(el('strong',label(row)),el('span','所持 '+held+qty),
        el('span',row.sold?'売約済み':'価格 '+money(row.gold)),
        el('span',row.sold?'':left>=0?'購入後 '+money(left):'不足 '+money(-left)));
      if(singleSupply(row))panel.firstChild.prepend(ItemArt.inline(row.id));
      if(state().stall.stockRev===2&&row.kind==='egg'){
        panel.firstChild.prepend(EggPresentation.icon(row.id));
      }
      const body=[wallet(),panel];
      const warning=reason(story,row);
      if(warning || error)body.push(stamp(error||warning,'bv-fail'));
      if(row.kind==='book'){
        body.push(stamp('購入後は道具から使用できます。探索中は出撃中の仲間が対象です。保留中は効果がなく、配合で継承できません。'),
          destinations(story,row.id),BookshopUI.detail(row.id));
      }else if(row.kind==='weapon')body.push(weaponInfo(row));else body.push(stamp(GrandMarket.detail(row)));
      const purchase=async()=>{
        if(busy || !open() || !panel.isConnected)return;
        busy=true;
        const ok=await commit((draft,trip)=>current()&&buy(draft,trip,route,floor,slot,quote));
        busy=false;
        if(!open())return;
        if(!ok){
          const currentRow=state()?.stall?.rows?.[slot];
          if(!currentRow)return list();
          details(slot,reason(story,currentRow)||'取引できませんでした。品物と所持金をご確認ください。');
          return;
        }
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
  return Object.freeze({validReceipt,summary,receipt,drop,validStock,stock,quotation,buy,visit});
})();

window.GrandMarket=(()=>{
 const art=["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAACiUExURaAfB1gXCMEQA9QZAtQQBdcSAeYxB/ZRBe9hJdwgAew8AiMUCPOmY+5zbfpvBvjSd9oqJfIxBNhrZaAsHbMMCa82HZYQC+oXCPqTEP3KL+qkKsUUA/yrDey4mPvZSfLPkvThwhUKBRoOBUMqDLqQMHZcJNO2bdWpM654FK91U1cNDnZJDVYzERgNBLSET5JWC3gVFKhtJRkKBWs5Dy4UB/////bseNkAAAA1dFJOUwEqbq30zfL39aTWR/r7+Pv2+Pv0+vv7+vj7+o/5+Pv7+2+O1vnq+vr7+/r3+LP7+/j60PDwxY4dZwAAAAFiS0dENd622WsAAAAHdElNRQfqDBoNDAlc7qxFAAABcklEQVQ4y7VS23KDIBAFXESCQY3XqEkrGk2i1lz8/28r7bQPJrQvne4Dw845u+fsAkJ/Cox/Aj4PYgExw5RolNrMAXMHvkICmOuuHWoWIARx6a19P7BM/cVHD+ltwsioQCjW8tKLoyTNwNAAOBJaPooScJjBArYtRKTGI3Cy9GlIjKhk1N5uNMHJA4IePRSIsjLb7gDAz20LF2JRzsH68L9/8QGCjArEl1NwxnReZK8hRCy3Bar4UqFYZbygUtcHqVeunlYgVJ0zVnoxRNLdS/pAwHXTHHaO24ZJkrpbCRgXC4Lq2uOhTZLwdI78fSmB0OUS1LHvmuHUtsdzmsuglMHDmlU9Dk33dgqnC2ScrOTjV9GWVB/vfE1QQifC8I71MQb/OtVY1OZ/dJuu8XS/dv3hKky4upyHflTz1HW9iVBd4nkcMcJzM92fJXB1Cc+3z+s4DdVz+eFt+MKRqAwWx3g9zUZn34QkuatfcO1svqF/i3eAKh0w+g83ggAAACV0RVh0ZGF0ZTpjcmVhdGUAMjAyNi0xMi0yNlQxMzoxMTo1MCswMDowMK56z8QAAAAldEVYdGRhdGU6bW9kaWZ5ADIwMjYtMTItMjZUMTM6MTE6NTArMDA6MDDfJ3d4AAAAKHRFWHRkYXRlOnRpbWVzdGFtcAAyMDI2LTEyLTI2VDEzOjEyOjA3KzAwOjAw7kLdTgAAAABJRU5ErkJggg==", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAACcUExURSVQhhUiNCQgIgsTI4yYmhU1VyMtORIYJXetv4e10gsiSWab15ve8w9y1ytNcQ46ky160gctdhY4ZV+p5Alt1U2V0R9rsE94lAslYgctZTWSwGLP8QhMsgdRww2A2huY6i+b4RGt81xoYaWYWa+MMhApS0oyH9+4O5tyIWdKHM3r+It5TwM94yjI9wNT2xJx6ANVywVAu8yoUv///x/1T5QAAAAzdFJOUwJP2m721K2M9fmx+fr16/P58Cv6r/nk9N646vj3WKz18PX6+/iM8vv69vv8+/j186rq+lFaZtcAAAABYktHRDM31XxeAAAAB3RJTUUH6gwaDQwJXO6sRQAAAX5JREFUOMu1U9tymzAQ3RWRFQtk0FqAbaSCsUtFmtgk//9xld3MpLJJHjJTvZ7LnrM7AvjmQ/Y1njzwT6ULjiAel/ITJV+mEhbLTM0TcJWmOQJXqUrmHXihNYFc5zoBIW5AMiDKSiSAdbohoHp7S0CxS4MeeWODWGY5/Qu7HwR522kivi4DTTxmNiKYvYOq6BTjtrehgrSVEvGAEJHruu4PxwtBlFrGhJ8uOIrh1+HB6w1iVcabcE3WtA5w7J/Wv0dV7Zp4VdhmhTWGhK+K596virSw0QDzcgqlHNHQt7VnUuY3u96+nK9rEUc/DouQV8ioY7BQEzgHzPsB31PdMCAslyjXLIymgFE3RQbVRQ+y22C4SbffITiMWl4TJFUuAKfJrp+6uVtTbkO0YL+1zR7v8YQX4cpggt+pVXSHi2OvxTWsO5330x2OzB9HBDSv6ty2Zkb/9jYwIuOcMdt7fxqWpWcXf8DOzRVYnU/j389EhuYIQ92zOeAjA0vgP70/b30cHrap3JcAAAAldEVYdGRhdGU6Y3JlYXRlADIwMjYtMTItMjZUMTM6MTE6NTArMDA6MDCues/EAAAAJXRFWHRkYXRlOm1vZGlmeQAyMDI2LTEyLTI2VDEzOjExOjUwKzAwOjAw3yd3eAAAACh0RVh0ZGF0ZTp0aW1lc3RhbXAAMjAyNi0xMi0yNlQxMzoxMjowNyswMDowMO5C3U4AAAAASUVORK5CYII=", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAACTUExURRoqBBAZAhIeAhYaAxMbAzZLAWyYARYkAhg4ApC8AGx0DSxTBXa4AXCxAR09AU12AU2TAhJQCKjcABVwCS1uBBIaBFyqAQ0fATaOBAkxB4vJAVxQD7iJJHlmI6hyG3lNE5JpFcqdMFI0C6vYqQyMBWQ3ERqkBSsaCCWwCYpaEjIrCTIeBzEdCbR+InaXPk+4TP///6/ekLAAAAAwdFJOUwFOKqxswveR1vnz9/r4sfH4+fv7+vP7zvr4+vr7+Pv4+/v4/Pv6+vj8+/O5zfr7+7xIwfMAAAABYktHRDCu3C3kAAAAB3RJTUUH6gwaDQwJXO6sRQAAAV1JREFUOMu1k922giAQheUntMh0ErTREqOMtDq9/9sdVl2V1Frn4szt/jazGYYo+nMR+k1lnM4EI1FEgxiJk/lCLlPJVhkPAasc5ut1XuQyVTxwBOUasvWyBAVKiGpCxGK5QVTlBlJUtcgW8SvC07quvRkBVQMSylqwF6ACmReAOSDKrYZSQfWWgHIsCq/utq3ppNyIeBIyAW/fG5mhtVDX6k3nmapLsC0cDsce0ccgr/4szUuJtitOxdHoopBvsyIrViWEuRbOZzUAlMtJBv9OxLph1yy60XfIWTSti9FmsFcNvn88Afzg2NANFxqxTRJw0xUno+m15+jbBZ41Sytz68aHFNK5EM44x8mnlSISnO1ckiefgHG4tRYRSVinfds7xlCID8DV6t7Pls0DA3xEbFxjPEBjGQQuu93QX5+9QvvMFj97y778GLzfG/vtR+nTcYy/6FGsNY/+q34BS48ZwJLweM0AAAAldEVYdGRhdGU6Y3JlYXRlADIwMjYtMTItMjZUMTM6MTE6NTArMDA6MDCues/EAAAAJXRFWHRkYXRlOm1vZGlmeQAyMDI2LTEyLTI2VDEzOjExOjUwKzAwOjAw3yd3eAAAACh0RVh0ZGF0ZTp0aW1lc3RhbXAAMjAyNi0xMi0yNlQxMzoxMjowNyswMDowMO5C3U4AAAAASUVORK5CYII=", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAACcUExURSEZEhoUDhANChcRDFVEPFlMTRAMCTIqKZSFe4VpWqyKdZF4ajUjFKV+aMuqkHpqNw0KB2tWUndnW+jSckwvFsmqWhoQDKqINMiMEDgsKk44LYZYGWY8HXlmaW5ML2xbZBsUE08+RNOlPZJsJsuhhploEPrnlLWYh82XL3FIFeK9Ua51EyoaEsacfYNgWWY5JJtZMLOcUvLMW////w9oJ6MAAAAzdFJOUwAtVrD4+5DO+/v7+/X7+/lq+/v7+fvN+/v5+vr6+/v77fv7+/v7+/v7+/v79Pv6+vr6+8vQwM8AAAABYktHRDM31XxeAAAAB3RJTUUH6gwaDQwJXO6sRQAAAWpJREFUOMu1Uttu4yAQNYZhbSCOocTJ4CymcVKHmjbp/v/HbVRVlezElfZhz+sc5lyGLPtHEPLjOKcM+DKF/GJFKSTNFyhErYSoJKzXNOf5A0KtK2HEyjytwW7W9J7QSFnKArY7lIVr9/Wdgivht5B+Z7tOSxPoXKZ5hkKU7tAjaN8ZbSozlQlSHkvdn9A/vfQAphoGySceEVjpzhH8brsD97oFM7BJ4OAcxhN2bowR+9FXBbCJSB1QxQQduGdwhzi8HSXwqc86qJCwA7gp6ep4HGAWhNjza0wJdH92QmvJwqx0rvxhtEGlMRph3jXOy+LjxkYbkt1juZIraOZlhktsU0PCxSIaDXcLqPc23Ww1e+WYwzSLkNUXf/l0RWhiDHF+T5KubfqKlQcM8/cZvUb77erB1+TuS+AxCFfXfaqX5+n8YVWzOM9oq+OYlgXquPlzsmp5AXeubdWygyy33kWa/YA63E6Q/Sf8BYVWHml16XhzAAAAJXRFWHRkYXRlOmNyZWF0ZQAyMDI2LTEyLTI2VDEzOjExOjUwKzAwOjAwrnrPxAAAACV0RVh0ZGF0ZTptb2RpZnkAMjAyNi0xMi0yNlQxMzoxMTo1MCswMDowMN8nd3gAAAAodEVYdGRhdGU6dGltZXN0YW1wADIwMjYtMTItMjZUMTM6MTI6MDcrMDA6MDDuQt1OAAAAAElFTkSuQmCC", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAACcUExURXQ7lygaIjMfOkYnZZs32bZl5ScXJZZrMbKW1zQVTVQ0bmgvajgfbW4yk3dUYbiMNWsqpLRs3pNeutKfMG06GDMdcEgQc1kzHqOILta579nL6zoiKjMMT25XmjkKbDkTO9i2aqxN3r6E5ZVYWMOJ6Z4s2p5rKLCVVWxGJ72gqbBL4+Cr9nwsu28P1kAYh9B981Erin1bspg41f////LVOPQAAAAzdFJOUwGPTi6n5G34967u6ejw8/ro9PL69mv36ff5+aj19/Xb+m639cRW+fn6+9D19ftQ8qDw6aUpEn0AAAABYktHRDM31XxeAAAAB3RJTUUH6gwaDQwJXO6sRQAAAVZJREFUOMulkstigyAQRYEhKEYUUTG+Yp7GGtOm/f+Pq9isRLtoZ4VcuOfOIEL/KUzsPaAbCq81c5ilE+pSjAn3tr4vgnDuAFxGEX4tVBAnCwSZGm/CtNJJxiwDyjkY9i6Qyvdgzld5UbieEHKblLqq5zr4nlfXqlb7BgPiisztazcvDodAVROZHuf3CWG89py4KqfP00ID4+TOVZxMBhewdHIdz2jttMbhOAdcCZGm/+DWGQRc7PlHKcLd7a2exj8DQF/k9814PxzyR4uXAPf+fUzA2uHxaBsLMB74GGVUnsPg7GQZOVl/Ae0R9wjvwqTBBJ7PuZ7ee15IMeyF6dAGIBRR7kpR4caEtwFjFwhq+fMEKKW2gZmhFutvMO0LHeIpL1nUsYh0y1YAplj1OXRjRDgBWkE0XzrIYAUwBZVhuPXpqo7Ai5OmXDdAeJdg9FsxBuiP9Q18MxYYNnyMPwAAACV0RVh0ZGF0ZTpjcmVhdGUAMjAyNi0xMi0yNlQxMzoxMTo1MCswMDowMK56z8QAAAAldEVYdGRhdGU6bW9kaWZ5ADIwMjYtMTItMjZUMTM6MTE6NTArMDA6MDDfJ3d4AAAAKHRFWHRkYXRlOnRpbWVzdGFtcAAyMDI2LTEyLTI2VDEzOjEyOjA3KzAwOjAw7kLdTgAAAABJRU5ErkJggg==", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAACcUExURYVgI92YDlM5F085F+OjHichFemuEN2PB8yeNuCgE8+KG8mdTjgtHM6RD+y8Q+28M7F3Gta0b7iOMOa6NrJxC/veKNO3kZ5sE66TZPC2EPnWMPrgY/Hr3+u8I0o6InhaKr6IDenYpJF0UenXu6ecj1ZFLmNKKLKUaMx4A3lwYZNsMXhKDLqaSlM8C1s3BUAxFTsoDuG9Teri1P///+pefFQAAAAzdFJOUwGGai+jUseX+XZV+Jn59rDp+u/s+PX58+v6+vn66LTx9/r1+vXg7vj73Pn3+9Tx2a/2+rYHC0gAAAABYktHRDM31XxeAAAAB3RJTUUH6gwaDQwJXO6sRQAAAUNJREFUOMulUtuWgjAMrEQolBYFA+XiZSkICyii//9xiz5C7cvOQ5tzJpmmkxCiw4Z8hwWEwPYd2aBNsB0g1J0Dj2pINh++w0XAYCd0Ap7jsX3oum4UBWzBwaeAHvYBijjBg1wWg7V1nB1NEbO8OBYCKd3QhQqj7skXmOdxEQvhOptVF3C+4A8WZR7nQvBVh4yp6lhLzJKqzFFYK97j16atlGxVlv0KPK3thC5pgjYMe0SBnDrbZQ/ntFVRX0aNkkP0dpytNKzmhvJ2qxLlaucFd1mqfhhV1TFHl8D9tB8fKny0HWG2TiCUyAlPeDOboJnV9MRxmu8HTNpVsOvL8NHVLwqBurra5Duge3Vg4Mn5lZrqyVTVlolunj038PYQuqPp+Sgph7sh4e4H/mjoEC5VK00C0IdyMlkA42R0YP4E+Q/+ABJJGHj6J+fDAAAAJXRFWHRkYXRlOmNyZWF0ZQAyMDI2LTEyLTI2VDEzOjExOjUwKzAwOjAwrnrPxAAAACV0RVh0ZGF0ZTptb2RpZnkAMjAyNi0xMi0yNlQxMzoxMTo1MCswMDowMN8nd3gAAAAodEVYdGRhdGU6dGltZXN0YW1wADIwMjYtMTItMjZUMTM6MTI6MDcrMDA6MDDuQt1OAAAAAElFTkSuQmCC", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAACZUExURScRPw8MFhgJKkc4UR0MMFNKVF8oWkkoZI2Dji4USiAONFMJjycISBkVH1xUaYx7lD8IcVwNphIJHWlabTIrODgGZBoTJicXMEsKdngNy0QEfz0DdBcOHzo0RcUo+LVH5CwnMmoXmpsa24ovlHooqHVseNNo60Q5NYqCcmZWVBINGnBjVIggmteo7DEEXohqaZc1OkoOOv////YunrMAAAAydFJOUwGPTvgw+PLQ+vrU9Kyu9frt+m74+s/3+fH6havM+fv52fn6+fr4+vv7+vL6+/uP+vv6g0ZP6AAAAAFiS0dEMkDSTMgAAAAHdElNRQfqDBoNDAlc7qxFAAABeElEQVQ4y6VT6XLCIBAGsmhQiZEQIAnxiEcatLV9/5craWsr0bEz7f5gBvb4jh0Q+kfgX/IkIg/zQEf3CsjlEcYxu1MAk0shjaPpvQmzSf8KPJlH6eIuB84REnSeSbaYDuFxPkMo921EUaVNYQaqTVmm1Yz7QitrzaZLHtLrKZWVP4SqMz01xUqEAzB8Va4lrdmmaLZwo9F7SzhNZMTMbrlcD9M8sQjXe8qk718dDiECwl65RaBUxNiiaTaHLEQQlOpEY94+dWpR5IKMB7tcS+dkdoznWcuK1Df3AFczQGEApbvT84ay3QX95cpFbwq2qmuaEy2M78S9IVe7gH6acOdz17YMIyAmzW9WJSJ6dE7Jfc0tqaoyHehEdqSlw0qphNr+bsrQJzt61cpbBbyWXqKo8sAIMjlt39wHLK4dQE6CNF+z0+grT5wFVIYMQcf7yOhPUr04COG9TTSW2n1fxZA/0tTJRN7s/ydqqZx99NOsE+hhEEB/jndK+RitrDClaAAAACV0RVh0ZGF0ZTpjcmVhdGUAMjAyNi0xMi0yNlQxMzoxMTo1MCswMDowMK56z8QAAAAldEVYdGRhdGU6bW9kaWZ5ADIwMjYtMTItMjZUMTM6MTE6NTArMDA6MDDfJ3d4AAAAKHRFWHRkYXRlOnRpbWVzdGFtcAAyMDI2LTEyLTI2VDEzOjEyOjA3KzAwOjAw7kLdTgAAAABJRU5ErkJggg==", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAACuUExURTs7RhscMhcXJiAZHG5YJ5+XdLuxamlmYkE3JFA+K6+TUZlvJMV/IOGyUPfgi/jaWCsoMiQgNXhUGcd+C+nObfbEGNukHEIyGiAbINGQEvC3GB4siLSJJPXQNpdsGhskgIqDiPnvrx41vCxOpVZAGRZL5qN3R6xyFxFy8ouOmCMrdWOg7CdlueXenh0nbhs72N63TVVqmFQ5FYWLfp3H3w5Y4U5p4zswFyyR5v///3eWHgMAAAA5dFJOUwEuT47k+vrtqOX49vj7+/qg2/T6+vr6yXH6+s/4+vii9PvY89Dn+/r5+V/3+fvh7/r67er78/mT+eJ0aYgAAAABYktHRDnXAJVAAAAAB3RJTUUH6gwaDQwJXO6sRQAAAWdJREFUOMudU9tygjAQzSYgouUWLSSKWC4aLIiA1///soaxTkeCPnQfkpk9Z8+c3WwQUgIwRq8DiKaPRsb4FQfMyXT6YdnOxB3GPc/EeExn808/gAECkxLdpXFn4b/S6AqXobNYRUMSiOhMnmtjtVpx0i+WFe5XbMh8kjoO55miLg93QgDhTWpbW6EQKLmzIMl38cJXFbSwq4bvTVHubZ/3PTDN46MqSQ55Xu5jn8+i3jQJAY3XutE0emz7W86DfoMEsUhwy6otKc952xOAowmIUf3UCCE4D4OMPRNwccAIovPlLKKQZgSufcLtgMGlx3NDidvKxLU/yLUrG51HVEpj6Q8MU500pkJ03rEcEStS9bGCsCVdlpndOCsFx6l3N2bu5K1uJlQp+W2oWA6uSuk9GrpUA/jUqPBD6sJUghvy9mEbiAKzrK5bNf0Xpj5XXu+5wdMteieAy1vuvfuRyE2rt/h95/8XP08bG+us4s7kAAAAJXRFWHRkYXRlOmNyZWF0ZQAyMDI2LTEyLTI2VDEzOjExOjUwKzAwOjAwrnrPxAAAACV0RVh0ZGF0ZTptb2RpZnkAMjAyNi0xMi0yNlQxMzoxMTo1MCswMDowMN8nd3gAAAAodEVYdGRhdGU6dGltZXN0YW1wADIwMjYtMTItMjZUMTM6MTI6MDcrMDA6MDDuQt1OAAAAAElFTkSuQmCC", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAACiUExURVFceiQjMT5IY1xOUy4lHKqtzZKNmWFopHZ4s9PS6k81KWxbNDYyM2dpoeTg8Ozr8qOg1ZJ/ZNWxVpV3UbGtu3Ftd0dOkSYlKi8+jJWTzMrJ25SIdJZwLjwoH6ektU1JWL675qOPXW9NMLCw17mMKElOhn6nxDY4YY2PviEtdD8+dIKAl4qxyzYvO358x7XC7xds2sicPsq8pkBwjGZaY////4D2yNUAAAA1dFJOUwFKLfSL7ve09/r16abl+vr7+/r5+veOdfb7+vr60/bc+/n4+fmksdz3U/L6vtH6/Pz7+qnp7MtbbgAAAAFiS0dENd622WsAAAAHdElNRQfqDBoNDAlc7qxFAAABgUlEQVQ4y7WT23azIBCFYTyBQSQmaMCYoDYJSRub//D+z1Zor4K2d2UtXQv2Hr4ZGBD6YeD5EvgPY/iaRRDqcZJmGaE0SfNVDCydGaDgJReCJ+uqqjZb+WyoG9zsiKJck7ba511+OD6Hu+jSx2uz74fY8aIm2D9LOB1HQcXw4nQ4zYuod4RToVQ0OPg51AHQRXOqqLJph9C1DuSdPWTXmt1eb0W6ZQjegvhrYTXNnHG1TmUHMwDUhSVCYWBVfmewANClNipZ9W2buwRngJPSwphJDe37Y4/nFZw5p9xQNUby8egZwudnPSu55VobUgx/hqFrQgAmZFJqskTJfmDYX0rYF9btb0Zlboe7nwYAjyjdEfJCrrU3vIVdAIdS8JJs+7+pPMIcgP5pO5WjSzByJ7QAQPhihJqKasM+ebM288egyXjbbzBaqMDnMJbWWtx5wwLALVJ9KmrUvMTuEmHJMNb+PTR9K1m9oLuH8vn/v5Xygr4dcEzvDeDvDU38g/jL4wOWDB1qC3X41gAAACV0RVh0ZGF0ZTpjcmVhdGUAMjAyNi0xMi0yNlQxMzoxMTo1MCswMDowMK56z8QAAAAldEVYdGRhdGU6bW9kaWZ5ADIwMjYtMTItMjZUMTM6MTE6NTArMDA6MDDfJ3d4AAAAKHRFWHRkYXRlOnRpbWVzdGFtcAAyMDI2LTEyLTI2VDEzOjEyOjA3KzAwOjAw7kLdTgAAAABJRU5ErkJggg==", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAACrUExURSooEhMRCVlZLBcWDR0ZDhUSCUFHEXxvWujIkOW+hVtOME8xES1QDlVaDFJwCpSvCBIRCHFUNrCUaXVtL16iCzBvEanXBozKBR8gCks2JqyPUnGwCE+UEDgtFQ4wEdayeHFbRzeVECBoG5ZlF5B0TywcDRJKFxQVCpBqT8izh+bSo7KJJNOhGtWsY3VFFwxRIGI9HDIfC6pyEnBsEtjXZePg5b24v0lFSv////YCZKMAAAA4dFJOUwFP0nMqqKv2+/v79/v2+/qO+vr7+/v7+8v4+vv79fr7+Pv7+/v1+/j7/Pv6+/z6/O7S+/j6+vritMA6FgAAAAFiS0dEOKAHpdYAAAAHdElNRQfqDBoNDAlc7qxFAAABgElEQVQ4y72RW2+jMBBGcYxzsY3BBAcM2Nwx3bAkabbb///PalWVSqGptC87D345RzPzjR3nXwpsNtCFaLuFwP2W7/YHTKjHqO97wXcCD/GRRX4kTvHJT9ZNAJYpjaJYUJHFWZ4sMNwiFWotcpqdfGqLfZ0CwqLEWOS5jqooy1gcUwVm3C33B1nguq50XtlieSUaNBdk2XZFofve1JbT3j5YwZmBykHy4enX7qnUtWaMVr3iar5Ex5XpZKnCfajzWlDNFPmyJoCInMff48S5vFwufX/Ry6BgIuZ6Hqc01FbQ2sCF4N6UIaZ55kVr6XHAm+UpYXfkpGtIy4uiTeXAV0KTjsSQyXQYS5kotBRufLRrTFfT8fDQgiV2Em9SE3KDAPGhLZIVtympeU8OFOe31W9DcWfmoy1AaM09z1sF/7wARHeudPCQk3PKn9epPuOd08NIEudxA/bn3kzBD4Jgork+3NCOYMKbHk9wnKAjXeA6/6lcGMCfhsHdy8vf17nxBg24I+ml5jvEAAAAJXRFWHRkYXRlOmNyZWF0ZQAyMDI2LTEyLTI2VDEzOjExOjUwKzAwOjAwrnrPxAAAACV0RVh0ZGF0ZTptb2RpZnkAMjAyNi0xMi0yNlQxMzoxMTo1MCswMDowMN8nd3gAAAAodEVYdGRhdGU6dGltZXN0YW1wADIwMjYtMTItMjZUMTM6MTI6MDcrMDA6MDDuQt1OAAAAAElFTkSuQmCC", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAACrUExURSBGnBYVEhweHwE55Sg7nxkaGglV7Bswehs8tU5xsY+23pfZ7yGU6yhbt02Iw2mU0yxVszBntBJ03BWC7rHd8wp/+Acin5G85AwssAtS1gowyTd2zw4ttx8gJBJz8RtKvVN83AwssVHK9A8tlgNR9gUQiWGg2AkakSpu4QFg9hEzrcXW5aCUXm1KHtOsNNqzTFw6E5lrGmViVyQcHIKEhRYjZJtqH7qaOf///8woHDEAAAA4dFJOUwJGiqLwcU0qk/f4+u/i8vr6+vOn+dKu+vr4+/pxrvX4++b6+vBq+vv11kv7+fH6+vP5+tr79Pr4xV//OAAAAAFiS0dEOKAHpdYAAAAHdElNRQfqDBoNDAlc7qxFAAABlUlEQVQ4y8VT23aqMBTMDTYIlaAVg5rQqoC0XsAU+f8/O4HTtcqlqw996X5ISGYymT0rIPTrwoQy65t9uxvBcWee5+MpDk9gRjL3vICHiwkBYPm8AhStPVfEm208IewArcwkFU+CF+G/TgQodB7Y/pB424MfjexRaiSNBWc/F4E4zNVugNNjiuz2UpKtczcPT/EW+rhzLBB6S43Q7D3neahENEgB7GLVHdjN3pkweA4jf+D4FAF2DH4SoYpgROh6wCzz1mKz4Sr/3/MwegsgybiIRXJ6bbGU9k/L8wWA+C4PkjzrEoSiT5DXWwlsHYjtXnAVtaEURe8KXFXVtTyw+53lLFgASlVh9w2QkujL9Xz+qGqu4ieEiralHsEyC12Fz/GjVjk2C7osKEXDsqrFMXnUoWUysRGsTPLDFHTj3h/GCbE0ThFejAUkL0td68utaaTJrEgneF1rDEbncTGJjZ4S4BYnnZPG4MvxU5PNndWy+9TamJy/jQj6di3lp1aX2wgnmVuV3/wCXwQVSwI/ECxJ0F/WP5TeImYfFZZAAAAAJXRFWHRkYXRlOmNyZWF0ZQAyMDI2LTEyLTI2VDEzOjExOjUwKzAwOjAwrnrPxAAAACV0RVh0ZGF0ZTptb2RpZnkAMjAyNi0xMi0yNlQxMzoxMTo1MCswMDowMN8nd3gAAAAodEVYdGRhdGU6dGltZXN0YW1wADIwMjYtMTItMjZUMTM6MTI6MDcrMDA6MDDuQt1OAAAAAElFTkSuQmCC", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAACoUExURTElIR8YFRYRD0VAN3hqW4txabCOeMmPd8lnXo4qLi8ZGXFYUM+slOrXsufQqrIdIpAPFbINEBgODzUnKrR5anAQF1ERF5EYIzMYGlhNPbeulV5OSVIaIs8QCzAZIxsQFRoTEq0vKhcSECwUGoZmWHEpMqiYj+/nzH5zaZ6IdU80M9Czk88tKeMaCpJVTaZnW05HQFtSTTUrJLJUTnccJhYND1xNQf///6v7IcgAAAA3dFJOUwExUbH1+vv6+vuw+fr7+/r7+7D4+/v7+snb+PT7/PvxjPtx9fr6+fv2+ff7+/z7+9rS1fr6z+0T8O/1AAAAAWJLR0Q3MLi4RwAAAAd0SU1FB+oMGg0MCVzurEUAAAGQSURBVDjLvZPReqMgFISBGtIEYxACptUgETWKaXTTsO//aGvavYiR3nau/L7/ODLDEQC/IPrSDxS9BMECL19fV/4JuCbhJtrSON4yvwFa890yFpImex9+e39PM3qQKvcPAE2i6HiQUkixmg8gXWhT7qg0kgpZ6Wf+Up9OTXX3V5IuWwNn9hZvuvOHMILSS4c9ITRv+1goM/pz3E5rgOugGUyWxFJysSoNS/9M+bXtTlF5/BCKigRvLNgXD7gYz1tYHF4OMstGfxu+gYcTwoHAscDcXmLJleg7xYLHhHAIDQBrUtFYqkwk4SZA7DHh/hNzpk0z8tH/pjguJwXAW0JaUqvUNlxRHF3RdZjWW+U5J0FdtwslZNml4GlT0FiY44t+tyK5VC6Yvn7/xL0ERc5nmtqAF7oAHhU5OW97y/MCAq+Ybf9alTYOAujbM3bLjGPckpTzdLYEELlKGIaQY+ayK/MZH+rFyL+dkpuZrTqrPnvr/j8ncw4cPQr7HQ057QlRCCnzn36yL2mmwS8KPl/EP3WkJoCfuzwIAAAAJXRFWHRkYXRlOmNyZWF0ZQAyMDI2LTEyLTI2VDEzOjExOjUwKzAwOjAwrnrPxAAAACV0RVh0ZGF0ZTptb2RpZnkAMjAyNi0xMi0yNlQxMzoxMTo1MCswMDowMN8nd3gAAAAodEVYdGRhdGU6dGltZXN0YW1wADIwMjYtMTItMjZUMTM6MTI6MDcrMDA6MDDuQt1OAAAAAElFTkSuQmCC", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAACfUExURZ9qGSATAzwlCiweBCsfCXFfING3i3pRBumjIdvJPfzwsfCxUOq5U+abEFg+D/zsTvzuk/z79e2UBMGgWvvw0O2pJoV2W+DPW/vtc/nVcls2Au+uJvjRT/ayB49SAnxcGjYfAsNdAPjOLuV+AD4tCr53AfvSC/3oG/nho9iODNJxA7iOBLhbAr90KvzsNuOqH5R0Bsx5KWg6AeWUCP///w6G/jIAAAA0dFJOUwGF0Ult4/nyhPj7++pRLvr7/Prk+m3c9/v70/v6+vVetvr7+Zb2+vrz+vr3+vn79fL742h7TSfjAAAAAWJLR0Q0qbHp/QAAAAd0SU1FB+oMGg0MCVzurEUAAAFpSURBVDjLxZHRcoIwEEVDpdYGScKCFYhrIdggKyra//+3xs5UR+L0oS/dB2C4J3v3Zhn7YwVP/r/J7TN8nr74wOwmv/LoATCPL0/hZKkSGAMiTrPpQrDwbSmdzj2AiVmWxiKYqlzyJCnggUUaM1HqlZOTZIVrca86/3fGqlojGpUkBpvgrv9iumCCbT7A2Nai2Rq4B9gkdR03HUAupTVLqsfAxSLcIWglZR711BAE3pAbtLhyGXVdA+AuHMfc7Ky0RV4AECB21fh4WrRWSR4BIVoN412F+0zJA1dH6BrbHo7DZAQEdOJKZZqceysLOHvrp/6UZboBtCY69VR6ANT90SCg0VTTuhI+QLV2x1dRB/3TeABXpQvXUZtz93Y35DVga0BNpLiydn1ZvQcMIHWD89N+OIcsTrcLD7AckYjK7wv+TD2P4aAQAX7SxWN9cuRo7e46vtcgXEY4VA/SXYG0DAX7pUTA/rG+AAuuId858QPTAAAAJXRFWHRkYXRlOmNyZWF0ZQAyMDI2LTEyLTI2VDEzOjExOjUwKzAwOjAwrnrPxAAAACV0RVh0ZGF0ZTptb2RpZnkAMjAyNi0xMi0yNlQxMzoxMTo1MCswMDowMN8nd3gAAAAodEVYdGRhdGU6dGltZXN0YW1wADIwMjYtMTItMjZUMTM6MTI6MDcrMDA6MDDuQt1OAAAAAElFTkSuQmCC", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAAC3UExURTkqFSEZDmdWXvXy9Ma81HpigxwVDBkPCTEhHm9LD1MxENvV5hEMB5BSTpMtltqcX/PbWpFtErSLJ8txkPnaJuqvEXFMMG5WTqeWnmUpXY9TE04uNJhxbcJzQJdfKd6tk8Z3EtGWMT4kDLEbIrZ1UrGLWUwWTbhzJ2k7E9OQFDMRKbBxEmZQIx0UDt+pJ6qOjevZ0l4sMevEpct5TBkMCkEwHN/W2z8RRTAYD5xvkYkzdn0uiP///8KVWYoAAAA8dFJOUwEw+vz7+m6v1/r6/FD7+/v7+/v7+/v7+/v7+/v7+/v7+/v4/Pv7+/v7+/v79ZD7+vz3+/v2qPz79/v7+/4CnfQAAAABYktHRDynamHPAAAAB3RJTUUH6gwaDQwJXO6sRQAAAklJREFUOMulU9tSqzAUtRQbsrnExBIgIBDkTrm0RZvq///XQVsdR/t29kMmM2vf91p3dz9stdLW67V+v7m7ZRtkYDDNtW5Yq1sw2A55oLpp3hvWDRwx4jxuXe75gbBD9CeFEW0fnSc3TlJY8jgyQ7/iHek6QYzZ8zML8q1TUEDWz07wEh2UbEurtC5j14matmNy13/hFg2CRgAVOwwC0i6wm7YaWA1fOSwRl7wepyRJpqQW+7KryljWuP7eh5HWre3tyIHsPWK3IuWtqKAW1xqWtckgtvOkIEWSk/yIeTnDR7XLQnoiXzZamLyuX5NlzySy4TTXHYC6zoofBrrRzOUIpr88r6bH5gx3oHaXHi3eDEaPR9PUo9zXTf2MKagsUwpvrhUIGEYNrbYnydHTwhbwDELgGoxLhoIQr2z2HT5z7xx2VVC9vbUQ4xrjSxMG537U2hIKEhfZEIdh4DgnDCAZ+xzjxT9M4+k4aEVF77nkBzLqgQOAu6b7dOjHg669SfZecO99N+ySQzRFjspoBtc5e00rJcGcUSaotDn3dK2cK1Gr7023ARuAYiEWh7zEELZz1jRpfaWWdSrzvFG4ox1QKYO2w22dpU2Krw7GPpY5LUObeyVmxzxo4xxUnIrsem4QsS3F2Z/GtSYG+RTswcVKwTfvVqhzXW+apmiauMukmwLMakY/yI3C3UIXXxsPHsZ4P89z/0s7SIv8UUOGNo7nc3tDNz0oNS9BlgoVoL+4tRAW5o+aCEQHf6W5Qgj1nz1Zyw/dkuZ/2D/R2ELUWr6m3QAAACV0RVh0ZGF0ZTpjcmVhdGUAMjAyNi0xMi0yNlQxMzoxMTo1MCswMDowMK56z8QAAAAldEVYdGRhdGU6bW9kaWZ5ADIwMjYtMTItMjZUMTM6MTE6NTArMDA6MDDfJ3d4AAAAKHRFWHRkYXRlOnRpbWVzdGFtcAAyMDI2LTEyLTI2VDEzOjEyOjA3KzAwOjAw7kLdTgAAAABJRU5ErkJggg==", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAACuUExURTAkCx0XCRcRBhMOBkIyDJJqFHRKCzgvHrWUSWo7DZFYD21WGxkRBHBgVuvVcFMwDCobELOSKzglEezKUti1WHNpLh0TBrR8KNujJJNyLisbEmMkbUwyTVJEL7WFFNaqMjYqLkgzLk0uE5IapXIRi/LfrmdULBcRFJ2IYzkdQ5N3WtEqMrB1EikYLcyRFNyBhaEsGcJ3FenKnM+xj6yOcW5VSksWVa4Mxckg3////2yMlJYAAAA5dFJOUwEyak7N+vqy+vv69ZD4+/jg+ff6+/m0+/v7+/v7+/v7+/vc+/v7+fv7+/v7+/v7+/z7/Pz7+/v7+xGHYpgAAAABYktHRDnXAJVAAAAAB3RJTUUH6gwaDQwJXO6sRQAAAfBJREFUOMvdUtmW4iAUNEZQcCESTQyQhJiY6wKMa+z//7LBrfv0D8zD3BegKIq6Bb3ev6qgHzzHMPwA4a/tAcIeCILhiPSD8MHt0/HkZ386oywaDuY8XlC2RNEwScZxSr8Zk1UmpFJZroqUlZlWsspnI4bXH4FlzGStpNILxPJKq7pWo5hxQd8+hrPMY42XiKnwx+ta6s1ItECTl/FtzHVV7ZbZLFvlI65yraczUmnB+NtBCksPZvP9wRijdZVZV3JbCY6fvU8cst5a7Io/h+PKLZYltsZxyzFFjzuCNkYAfIW5OxyOBgrDQSxKQg0h7KEQYkOL0nltfDoWXDvqSmpODGNK2NNDQgjGmFBaFWmlC/ZYMA8xYK8uJq4QQgC05317uXp9IXDhCHjCK4c+JmAtwHVzvmwuNwC7A2MECCCvB+xFBGrPqNTlMt1NPbmxjMCuA/YmDKi9S6u3zXQr5dZaebfYQF2LQe9D6ORXbffX/e161V391Uia2kaK6ENAtqttDrfzeQ+g7L3rcGp3Uqy/FaxuNBrn220Lc941yuLUWxHo9SH68znoTnMErW/BwE5ZUY74I6lXDtGiZG3bZnOAR+TjdtmO4xLT9Seo6OSoT884ZBAqnJ9iZxz7+ZEJ51EYBMlg4ivhfT9l7H34v6m/HTI7lbO/1jEAAAAldEVYdGRhdGU6Y3JlYXRlADIwMjYtMTItMjZUMTM6MTE6NTArMDA6MDCues/EAAAAJXRFWHRkYXRlOm1vZGlmeQAyMDI2LTEyLTI2VDEzOjExOjUwKzAwOjAw3yd3eAAAACh0RVh0ZGF0ZTp0aW1lc3RhbXAAMjAyNi0xMi0yNlQxMzoxMjowNyswMDowMO5C3U4AAAAASUVORK5CYII=", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAACxUExURVxTJjk6F0I9H7OSWPDJboBmTzIzE1NsDHSPCU5mBKSTXsadcum3Mqx5KY9vVUBZCaGjHu/LUJNiKah+UI9YFrOScGJEJE1AKjZPC2l5Ed/LHpZ5Zm1YPnJuL5GuBVRMMtKeKdSuVevNk9OudD1LEEtXFDM1GEwyF7iQMzY8GKjFAk05LzwxKNO1jXFgKyshEjQ1HLN5F3VaTuK4Z5mPb+rUpHtpUa2HZ8u4orylhP///499Vq4AAAA6dFJOUwIyl/r63E35+K77+/r6+cj5+vr6+vrYcfT5+vmt+vr4+/r6+rH49/f6z/r0+fvlkdP69/v6+vri+/rSJUjnAAAAAWJLR0Q6TgnE+gAAAAd0SU1FB+oMGg0MCVzurEUAAAJISURBVDjLtVP9c6MgEI3RAgdm26hErVVUxI8aY0KM1/7//9iRD+86nf56b0Zm2H37dp/AarXAssy3tp0ntPoJFibk15oyd+PCj4xnQsjL1t14fsB3P+TDKI7Jy6sHtuND8mZ911+nWSzSHAqXlbZbyCf0XH0lVLFSdZF7hbsB3rTbQiqMuyr8p1Cn7/R1U7hN3dd7Ebg5RGoo7MPSyhIizl3fPYzXzbE/bKUAO2+9ux80rt9x8doWp/HOP+o2BxWcguaeJwTj9/Qsz+2jKRKey/deHtwLrC6KsdJtu1kUrP3BZU3gLwSlVKaaUx40j5lG7+xsW5D6MYKqs0j0XvEoMJE+OJ2aqZyWglAJv6flrcC6LmPgnhpe0sVlpdJBszIx+7X0d9cpbd3zW+AhSVrBL2CtrLcC3kxAX3jPh+nvsfYpwawEhEDLxHhFcBmMwtQtU/UTqekAyPLmcroTWD8NiYoeGoLpvX+GY/g7MQRrN0LJ91RChB8SPZua3GmbCqD0w1DfCBpIdrylu13f0mDruJvuyT7DbtSjdmhNskxFVx9jwhXBWhaS15hQG4RuTk6uCFG4MgQ0f5SfKobyLKWYaRpDKoA7Euq9iq4t0MxLKbBgzJZ05lcADAyGy2UQtVE4wkxhmqaYkGSCibNh4DMVdDA8iKrr7VAqKQ07I4Ryxm1mFvj40LOeE2FsoiPOMMCsMMHpYMCHYUpbEBjzT+huR1F1xxiL2fSh2csuDEecZTgyLr5cbNQBSxjnu/UthJD5x+j78/lf+APs8EXftpOQVQAAACV0RVh0ZGF0ZTpjcmVhdGUAMjAyNi0xMi0yNlQxMzoxMTo1MCswMDowMK56z8QAAAAldEVYdGRhdGU6bW9kaWZ5ADIwMjYtMTItMjZUMTM6MTE6NTArMDA6MDDfJ3d4AAAAKHRFWHRkYXRlOnRpbWVzdGFtcAAyMDI2LTEyLTI2VDEzOjEyOjA3KzAwOjAw7kLdTgAAAABJRU5ErkJggg=="];
 const normal=['starSword','beaconWand','cometSpear','sentinelMace','arcBrand','auroraStaff','solarHalberd','abyssHarpoon','worldRootStaff','thunderBow','voidGreatsword','starlitScepter'];
 const limited=Object.keys(BattleData.WEAPONS).filter(k=>BattleData.WEAPONS[k].grand);
 const rare=['db46_08','db46_09','db46_10','db46_11','db46_12'];
 const seeds=Array.from({length:6},(_,i)=>'statSeed'+i);
 const supplies=[['royalMeat',5,20000],['mirror',2,30000],['grandRevivalStone',3,25000],['seeds',5,50000],['fragmentTuning5',1,50000],['starOrb',1,55555]];
 const eggs=[['mystic',0,30000],['chaos',0,80000],['chaos',10,150000],['chaos',20,250000]];
 const bands=[['NORMAL',55,30000],['FAMILY',55,50000],['NORMAL',60,70000],['FAMILY',60,100000],['SPECIAL',60,150000],['SPECIAL',70,300000]];
 const rates={ordinary:.06,high:.005,special:.02,golden:.04,goldPiece:.2,unseen:.75};
 const golden=r=>r?.record?.types.includes('eldora');
 const rate=(run,r)=>!run?.grandMarket||!r?.fragment?0:golden(r)?rates.golden:
   r.record.types.some(t=>['mugen','senya','seiki'].includes(t))?rates.special:r.power>=111000?rates.high:0;
 const classify=(roll,p)=>roll<rates.ordinary?1:roll<Math.round((rates.ordinary+p)*1000)/1000?2:0;
 const pick=(a,r)=>a[Math.floor(r()*a.length)];
 function weapon(r){
   const id=pick(r()<.5?limited:normal,r),w=BattleData.WEAPONS[id];
   return {kind:'weapon',id,gold:w.grand?w.cost:w.cost*2}
 }
 // The stall format identifies the merchant. Egg revisions are independent.
 const eggRev=1;
 function make(s,run,n,found){
   return {...compose(s,run,n,found,Eggs.roll),eggRev};
 }
 function compose(s,run,n,found,rollEgg){
   const r=DungeonEvents.rng(['great-stall',run.dungeonId,run.seed,run.expeditionSeed,n]);
   const [item,num,gold]=pick(supplies,r);
   const u=r(),[type,plus,price]=eggs[u<.4?0:u<.75?1:u<.95?2:3],result=rollEgg(type,r);
   if(plus)result.denPlus=plus;
   const unseen=rare.filter(id=>!found.includes(id));
   const book=pick(unseen.length&&r()<rates.unseen?unseen:rare,r);
   let piece;
   if(Fragments.available(s,'eldora')&&r()<rates.goldPiece)piece={kind:'piece',id:'eldora',pt:60,gold:100000};
   else{
     const pool=key=>Fragments[key].filter(x=>Fragments.available(s,x.id));
     const [group,pt,cost]=pick(bands.filter(([k])=>pool(k).length),r);
     piece={kind:'piece',id:pick(pool(group),r).id,pt,gold:cost}
   }
   return {v:2,found,rows:[{kind:'supply',id:item,num,gold},{kind:'egg',id:type,plus,result,gold:price},
     {kind:'book',id:book,gold:book==='db46_12'?120000:50000},piece,weapon(r)].map(x=>({...x,sold:false}))}
 }
 function valid(s,run,n,sale){
   if(!run?.grandMarket||sale?.v!==2||!Array.isArray(sale.found)||sale.found.length>5||!sale.found.every(x=>rare.includes(x)&&SkillBooks.found(s).has(x))||
     !Array.isArray(sale.rows)||sale.rows.length!==5)return false;
   const legacy=!Object.hasOwn(sale,'eggRev');
   if(!legacy&&sale.eggRev!==eggRev)return false;
   const expected=compose(s,run,n,sale.found,legacy?Eggs.replayOldOffer:Eggs.roll);
   return expected.rows.every((x,i)=>{
     const row=sale.rows[i];return typeof row?.sold==='boolean'&&Object.keys(x).every(k=>k==='sold'||JSON.stringify(x[k])===JSON.stringify(row[k]))&&
       (!row.sold||x.kind!=='book'||SkillBooks.found(s).has(x.id))
   })
 }
 const supplyKeys=row=>row.id==='seeds'?seeds:[row.id];
 function held(s,row){
   if(row.kind==='supply')return supplyKeys(row).map(k=>s.bag[k]||0).join('／');
   if(row.kind==='egg')return (s.eggs?.walking?.length||0)+(s.eggs?.waiting?.length||0);
   if(row.kind==='piece')return Fragments.stock(s).filter(x=>x.type===row.id).length;
 }
 function reason(s,row){
   if(row.kind==='supply'&&supplyKeys(row).some(k=>(s.bag[k]||0)>TownEconomy.MAX_ITEMS-row.num))return 'まとめて受け取れる空きがありません。';
   if(row.kind==='egg'&&s.roster.length+held(s,row)>=TownEconomy.capacity(s))return '孵化する仲間の空きがありません。';
   if(row.kind==='piece'&&(!Fragments.available(s,row.id)||!Number.isSafeInteger((s.fragments?.nextPieceId??1)+1)))return '断片を受け取れません。';
   return ''
 }
 function grant(s,row){
   if(row.kind==='supply'){for(const k of supplyKeys(row))s.bag[k]=(s.bag[k]||0)+row.num;return true}
   if(row.kind==='egg')return !!Eggs.add(s,row.result);
   if(row.kind==='piece')return !!Fragments.gain(s,row.id,Math.min(8,FragmentPoints.rank(row.pt*1000)),1,{band:[row.pt,row.pt],origin:['merchant',s.fragments?.nextPieceId??1,row.id]});
   return false
 }
 const kind=row=>({book:'スキルの書',weapon:'武器',supply:'道具',egg:'卵',piece:'断片'})[row.kind];
 function title(row){
   if(row.kind==='supply')return row.id==='seeds'?'能力の種 6種 各5個':BattleData.ITEMS[row.id].name+' ×'+row.num;
   if(row.kind==='egg')return Eggs.types[row.id].name+(row.plus?' ＋'+row.plus+'保証':'');
   if(row.kind==='piece')return Fragments.pieceName(row.id)+' '+row.pt+' pt'
 }
 function detail(r){
   if(r.kind==='egg')return '卵 1個。歩くと孵化します。'+(r.plus?'生まれたときの＋は'+r.plus+'です。':'');
   if(r.kind==='piece')return '断片 1枚。'+Fragments.desc(r.id);
   return r.id==='seeds'?'HP・MP・攻撃・守備・素早さ・賢さの順に各5個、合計30個。':BattleData.ITEMS[r.id].desc
 }
 const sprite=new Image();sprite.src=art[13];
 return {art,sprite,rate,classify,weapon,make,valid,held,grant,reason,title,detail,kind,found:s=>rare.filter(k=>SkillBooks.found(s).has(k))};
})();


// One ledger per expedition. The wallet and unpaid proceeds never overlap.
window.Eldora=(()=>{
 const config={tiers:[[0,1.3,5],[3,1.5,7],[6,1.8,10],[10,2.2,15]],curse:.1,first:.1,trap:.20,
   battle:.5,coins:10000,bounty:20000,seed:.10,piece:.05,guardian:1.5,chests:3,mp:10};
 const fresh=()=>({earned:0,pending:0,opened:0});
 const tier=n=>config.tiers.findLast(a=>a[0]<=n);
 const number=n=>Number.isSafeInteger(n)&&n>=0;
 const valid=(m,wallet=0)=>{const d=m?.eldora;return !!d&&[d.earned,d.pending,d.opened].every(number)&&
   d.earned>=d.pending&&d.pending<=Number.MAX_SAFE_INTEGER-wallet&&d.opened===(m.loot?.opened?.length||0)&&!d.paid};
 const room=(s,d)=>Math.min(Number.MAX_SAFE_INTEGER-s.gold-d.pending,Number.MAX_SAFE_INTEGER-d.earned);
 function add(s,d,amount){
   const n=Math.max(0,Math.min(room(s,d),Math.floor(amount)));
   d.earned+=n;d.pending+=n;return n
 }
 function settle(s,d,reason){
   if(d.paid||!['stone','exit','clear','loss'].includes(reason))return false;
   if(reason!=='loss')s.gold+=Math.min(Number.MAX_SAFE_INTEGER-s.gold,d.pending);
   d.pending=0;d.paid=true;return true
 }
 const locked=b=>!!b?.enemies?.some(e=>e.golden&&e.hp>0&&!e.fled);
 const fmt=n=>n.toLocaleString('ja-JP');
 function info(s,d){
   const [,power,rate]=tier(d.opened),space=room(s,d);
   return '財布 '+fmt(s.gold)+' G　今回の獲得 '+fmt(d.earned)+' G\n帰還時に受取 '+fmt(d.pending)+' G\n開けた宝箱 '+d.opened+'個　敵 ×'+power+'　獲得G ×'+rate+
   (space<1000000?'\n所持上限注意　あと '+fmt(space)+' Gまで受取可':'')
 }
 function chest(m,site){
   const r=DungeonEvents.rng(['eldora-chest',m.expeditionSeed,site.id]);
   return r()<config.trap
 }
 const ambush=(m,site)=>DungeonEvents.rng(['eldora-trap',m.expeditionSeed,site.id])()<config.battle;
 function chestText(s,m,site){
   const d=m.eldora,now=tier(d.opened),next=tier(d.opened+1);
   return (chest(m,site)?'箱の奥から、不穏な気配がする……。\n':'')+info(s,d)+(now!==next?'\nこの箱を開けると、敵 ×'+next[1]+'　獲得G ×'+next[2]+' に上昇。':'')
 }
 // Recreate the existing, encounter-specific rolls before replacing the
 // roster, so the curse always has priority without advancing the run.
 function wildRoll(m,enc){
   const r=DungeonEvents.rng(['eldora-wild',m.expeditionSeed,m.fights,enc.seed]);
   const first=r()<config.first, cursed=!!m.eldora.earned && r()<config.curse;
   return {first,cursed,r};
 }
 function curse(b,d,r,decided){
   if(!d.earned||b.kind!=='wild'||b.dungeonEvent||b.shadowChart||b.eldora?.trap||b.wildNebula||!(decided??(r()<config.curse)))return;
   const live=b.enemies.filter(e=>e.hp>0&&!e.fled);if(!live.length)return;
   const u=live[Math.floor(r()*live.length)];
   u.golden=true;u.stats.hp=u.hp=d.earned;u.stats.mp=u.mp=u.stats.mp*config.mp;u.tactic='assault';
   return u
 }
 function prepare(b,m,enc){
   if(!m?.eldora||!b||b.eldora||b.shadowChart)return b;
   const d=m.eldora,[,power,rate]=tier(d.opened),trap=enc.eldoraTrap;
   b.eldora={rate,opened:d.opened,...(trap?{trap}: {})};
   // The replacement has already applied the local tier, then DEF ×3.
   if(b.wildNebula){
     if(wildRoll(m,enc).first)b.eldora.first=true;
     return b;
   }
   for(const [i,u] of b.enemies.entries()){
     const row=enc.enemies[i];
     for(const k of ['atk','def','spd','wis','hp','mp']){
       if(k==='hp'&&b.kind==='boss'&&i===0)u.stats.hp=Math.floor(u.stats.hp*config.guardian);
       else if(row[k]==null||!['hp','mp'].includes(k))u.stats[k]=Math.max(1,Math.floor(u.stats[k]*power));
     }
     u.hp=u.stats.hp;u.mp=u.stats.mp
   }
   if(b.kind==='wild'&&!b.dungeonEvent&&!trap){
     const {first,cursed,r}=wildRoll(m,enc);
     if(first)b.eldora.first=true;
     const u=curse(b,d,r,cursed);
     if(u){
       b.eldora.curse=d.earned;
       b.log.push({turn:1,text:'黄金の呪いが発動した！　呪われた魔物を倒すまで逃げられない。',tone:'danger'})
     }
   }
   return b
 }
 function validFight(m,b){
   const d=m?.eldora,f=b.eldora,g=b.enemies?.filter(e=>e.golden)??[];
   if(!d||b.shadowChart)return !f&&!g.length;
   if(!f||f.opened!==d.opened||f.rate!==tier(d.opened)[2])return false;
   if(f.trap&&(!m.loot?.opened?.includes(f.trap)||b.kind!=='wild'||b.dungeonEvent||f.first))return false;
   if(!g.length)return f.curse===undefined;
   const u=g[0];
   return g.length===1&&!f.trap&&!b.dungeonEvent&&b.kind==='wild'&&u.tactic==='assault'&&u.stats.hp===f.curse&&f.curse>0&&
    (b.outcome?f.curse<=d.earned:f.curse===d.earned)&&u.stats.mp%config.mp===0
 }
 const box=new Image();box.src=GrandMarket.art[14];
 return Object.freeze({config,fresh,tier,valid,room,add,settle,locked,info,chest,ambush,chestText,box,prepare,wildRoll,curse,validFight})
})();

