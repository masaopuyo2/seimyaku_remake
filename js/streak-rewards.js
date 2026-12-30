// Streak entitlements belong to one campaign. The landing page reads a
// projection of this ledger. A receipt is committed together with its item.
window.StreakRewards=(()=>{
  'use strict';

  const limit=9999;
  const seedIds=Array.from({length:6},(_,i)=>'statSeed'+i);
  const first=[
    [30,10,{seeds:5}], [40,15,{seeds:5}], [50,30,{slayer:1}], [55,30],
    [60,50,{transcendentElixir:1}], [65,50],
    [70,50,{transcendentElixir:2,guest1:1}], [75,50],
    [80,50,{transcendentElixir:3,champion:1}], [85,50],
    [90,50,{transcendentElixir:5}], [95,50],
    [100,50,{transcendentElixir:10,crown:1,guest2:1,omniscient:1}]
  ].map(([wins,medals,items={}])=>({wins,medals,items}));
  const offers=[
    [5,'prime'],[5,'revivalStone'],[10,'seed'],[10,'recipeClueLow'],
    [15,'royalMeat'],[30,'mirror'],[30,'grandRevivalStone'],[30,'recipeClueMid'],
    [50,'divineMeat'],[50,'seeds',5],[50,'recipeClueHigh'],[50,'weapon'],[50,'fragment'],
    [100,'mystic'],[200,'nebula',1,true],[300,'mystery',1,true],[500,'transcendentElixir']
  ].map(([cost,id,count=1,once=false])=>({cost,id,count,once}));
  const guests={guest1:1102,guest2:1103};
  const topWeapons=['starSword','beaconWand','cometSpear','sentinelMace','arcBrand','auroraStaff',
    'solarHalberd','abyssHarpoon','worldRootStaff','thunderBow','voidGreatsword','starlitScepter'];
  const quality=[50,51,52];
  const empty=()=>({serial:0,best:0,medals:0,run:null,crown:false,first:{},purchased:{},transactions:0});
  const unlocked=story=>Boolean(story?.dungeonClears?.includes(20) && story.endingViews?.surface>0);
  const ensure=story=>story.streak ??= empty();
  const read=story=>story?.streak ?? empty();
  const number=value=>Number.isSafeInteger(value) && value>=0;
  const dictionary=value=>value && typeof value==='object' && !Array.isArray(value);
  const reject=message=>({ok:false,message});
  const accept=message=>({ok:true,message});
  const firstDue=(story,n)=>read(story).first?.[n]?0:(first.find(row=>row.wins===n)?.medals ?? 0);
  const isSeed=id=>id==='seed' || id==='seeds';
  const pick=(rows,random)=>rows[Math.floor(random()*rows.length)];
  const full='所持上限を超えます。';
  const occupied='預かり所に空きがありません。';
  const unavailable='精算後に格闘場の受付で利用できます。';

  function restore(raw) {
    if(!Object.hasOwn(raw,'streak'))return {};
    const data=raw.streak;
    if(!unlocked(raw) || !dictionary(data) || !number(data.serial) || !number(data.best) ||
      !number(data.medals) || !number(data.transactions) || typeof data.crown!=='boolean' ||
      !dictionary(data.first) || !dictionary(data.purchased) ||
      (data.run!==null && !Streak.validRun(data.run,data)))return null;
    // A milestone key records the medal grant. Its contents record the
    // individual deliveries. Neither is inferred from inventory or best.
    for(const [key,receipts] of Object.entries(data.first)){
      const row=first.find(x=>String(x.wins)===key);
      if(!row || row.wins>data.best || !dictionary(receipts))return null;
      if(!Object.entries(receipts).every(([id,value])=>Object.hasOwn(row.items,id) &&
        (isSeed(id)?seedIds.includes(value):value===true)))return null;
      if(row.items.crown && !receipts.crown)return null;
    }
    if(data.crown && !data.first[100]?.crown)return null;
    if(!Object.entries(data.purchased).every(([id,value])=>value===true && offers.some(o=>o.once && o.id===id)))return null;
    return {streak:JSON.parse(JSON.stringify(data))};
  }

  function itemInfo(id,claimed=false) {
    if(isSeed(id))return {name:'好きな能力の種',desc:'6種から1種類を選ぶ。仲間の能力を永続的に上げる。'};
    if(id==='crown')return {name:'主人公の王冠',desc:'主人公が身につける王冠。能力は変わらない。'};
    if(Object.hasOwn(guests,id)){
      const name=claimed?BattleData.SPECIES[guests[id]].name:'？？？？';
      return {name,desc:claimed?'勝ち抜き限定の仲間。':'勝ち抜き限定の仲間。受け取ると控えに加わる。'};
    }
    if(id==='weapon')return {name:'最上位武器',desc:'S帯の通常武器12種から等確率で1本。特性付き8種を含む。重複あり。限定品は対象外。'};
    if(id==='fragment')return {name:'高品質の断片',desc:'全8種からランダムで1個。品質は50・51・52のいずれか。'};
    if(id==='mystery' || id==='mystic')return {name:Eggs.types[id].name,
      desc:'ダンジョンでの歩数が'+Eggs.types[id].steps.toLocaleString('ja-JP')+'歩に達すると孵る。満員の場合は受け取り待ちになる。'};
    if(Object.hasOwn(BattleData.WEAPONS,id)){
      const def=BattleData.WEAPONS[id];
      const names={atk:'攻撃力',def:'守備力',spd:'素早さ',wis:'賢さ',hp:'HP',mp:'MP'};
      const stats=Object.entries(def.stats).map(([key,n])=>names[key]+'＋'+n);
      return {name:def.name,desc:stats.concat(def.effect || []).join(' ／ ')};
    }
    const def=BattleData.ITEMS[id];
    return {name:def.name,desc:def.desc};
  }
  function capacity(story,id,count) {
    if(isSeed(id))return seedIds.every(k=>capacity(story,k,count))?full:'';
    if(Object.hasOwn(guests,id))
      return story.roster.length>=TownEconomy.capacity(story) || !number(story.nextUid+1)?occupied:'';
    if(id==='crown')return '';
    if(id==='weapon'){
      // Uniform draw even near the stack limit. No payment or draw until
      // all twelve possible results fit in the inventory.
      const blocked=topWeapons.find(k=>capacity(story,k,1));
      return blocked?BattleData.WEAPONS[blocked].name+'の空きを作ってください。':'';
    }
    if(id==='fragment')return Fragments.unlocked(story) && number((story.fragments?.nextPieceId ?? 1)+1)?'':full;
    if(id==='mystery' || id==='mystic')return (story.eggs?.walking?.length ?? 0)>=0xffffffff?full:'';
    const stock=Object.hasOwn(BattleData.WEAPONS,id)?story.weapons:story.bag;
    return stock && number(stock[id] ?? 0) && (stock[id] ?? 0)+count<=limit?'':full;
  }
  function seeds(story,count=1) {
    return seedIds.map(id=>({id,...itemInfo(id),reason:capacity(story,id,count)}));
  }
  function deliver(story,id,count,choice) {
    if(isSeed(id)){
      if(!seedIds.includes(choice))return reject('種を1種類選んでください。');
      id=choice;
    }
    const reason=capacity(story,id,count);
    if(reason)return reject(reason);
    if(id==='crown'){
      story.streak.crown=true;
      return accept('王冠を手に入れた！');
    }
    if(Object.hasOwn(guests,id)){
      const mon=Companions.newMonster(story.nextUid,guests[id]);
      if(!mon)return reject('仲間を迎えられませんでした。');
      mon.origin='streak';
      story.nextUid++;
      story.roster.push(mon);
      Companions.observe(story,mon.species,true);
      return accept(BattleData.SPECIES[mon.species].name+'が控えに加わった！');
    }
    if(id==='weapon' || id==='fragment'){
      const random=FragmentPoints.random(SessionRandom.fresh());
      if(id==='fragment'){
        const type=pick(Fragments.NORMAL,random),points=pick(quality,random);
        const piece=Fragments.gain(story,type.id,8,1,{band:[points,points],
          origin:['streak',story.streak.transactions,type.id,points]});
        if(!piece)return reject('断片を受け取れませんでした。');
        return accept(Fragments.pieceName(type.id)+' ×1（品質'+points+'）を手に入れた！');
      }
      id=pick(topWeapons,random);
    }
    if(id==='mystery' || id==='mystic'){
      const egg=id==='mystery'?Eggs.grantMystery(story):Eggs.grant(story,id);
      if(!egg)return reject('卵を受け取れませんでした。');
    }else{
      const stock=Object.hasOwn(BattleData.WEAPONS,id)?story.weapons:story.bag;
      stock[id]=(stock[id] ?? 0)+count;
    }
    return accept(itemInfo(id).name+' ×'+count+'を手に入れた！');
  }
  function milestone(story,n,battle) {
    const data=story.streak,run=data?.run,row=first.find(x=>x.wins===n);
    if(!row || !run || run.wins!==n || run.id!==battle.streak?.id || n!==battle.streak.n ||
        battle.outcome!=='win' || data.first[n])return false;
    const receipts=data.first[n]={};
    data.medals+=row.medals;
    battle.reward.push('初回'+n+'勝　メダル＋'+row.medals+'枚');
    for(const [id,count] of Object.entries(row.items)){
      // Iron-mode defeat can empty the bag. Keep new elixirs in escrow
      // through the run, then deliver after the loss penalty.
      const atEnd=id==='transcendentElixir' && story.difficultyId==='iron';
      if(!isSeed(id) && !atEnd){
        const result=deliver(story,id,count);
        if(result.ok){receipts[id]=true;battle.reward.push(result.message);continue;}
      }
      battle.reward.push(itemInfo(id).name+' ×'+count+(atEnd?'（精算時に受取）':'（受け取り待ち）'));
    }
    return true;
  }
  function finish(story) {
    const data=read(story);
    if(story.difficultyId!=='iron' || !data.run)return;
    for(const {wins,items} of first){
      const receipts=data.first[wins],count=items.transcendentElixir;
      if(receipts && count && !receipts.transcendentElixir && deliver(story,'transcendentElixir',count).ok)
        receipts.transcendentElixir=true;
    }
  }
  function records(story) {
    const data=read(story);
    return first.map(row=>{
      const receipts=data.first[row.wins];
      return {wins:row.wins,medals:row.medals,achieved:!!receipts,
        items:Object.entries(row.items).map(([id,count])=>{
          const claimed=!!receipts?.[id],pending=!!receipts && !claimed;
          return {id,count,seed:isSeed(id),claimed,pending,...itemInfo(id,claimed),
            reason:pending?capacity(story,id,count):''};
        })};
    });
  }
  function status(story) {
    const {best,medals,crown,transactions}=read(story);
    const rows=records(story);
    return {best,medals,crown,transactions,next:rows.find(row=>!row.achieved)?.wins ?? null,
      pending:rows.reduce((sum,row)=>sum+row.items.filter(item=>item.pending).length,0)};
  }
  function claim(story,wins,id,seedId) {
    const data=read(story),row=first.find(r=>r.wins===wins),receipts=data.first[wins];
    if(data.run || !unlocked(story) || !number(data.transactions+1))return reject(unavailable);
    if(!row || !receipts || !Object.hasOwn(row.items,id) || receipts[id])return reject('未受取の報酬がありません。');
    const result=deliver(story,id,row.items[id],seedId);
    if(result.ok){
      receipts[id]=isSeed(id)?seedId:true;
      data.transactions++;
    }
    return result;
  }
  function shop(story) {
    const data=read(story);
    const list=story.reverseCleared===true?[...offers,{id:'starOrb',cost:StarOrb.settings.medals,count:1,once:false}]:offers;
    return list.map(offer=>{
      const {id,count,cost}=offer,sold=!!data.purchased[id];
      const reason=sold?'交換済みです。':
        data.run || !unlocked(story) || !number(data.transactions+1)?unavailable:
        cost>data.medals?'メダルが足りません。':capacity(story,id,count);
      return {...offer,...itemInfo(id),seed:isSeed(id),sold,reason};
    });
  }
  function exchange(story,id,seedId,transactions) {
    const data=read(story);
    if(!number(transactions) || transactions!==data.transactions)return reject('交換内容を確認し直してください。');
    if(id==='starOrb'&&story.reverseCleared!==true)return reject(unavailable);
    const offer=shop(story).find(o=>o.id===id);
    if(!offer || offer.reason)return reject(offer?.reason || '景品を選び直してください。');
    const result=deliver(story,id,offer.count,seedId);
    if(result.ok){
      data.medals-=offer.cost;
      if(offer.once)data.purchased[id]=true;
      data.transactions++;
    }
    return result;
  }
  return Object.freeze({ensure,unlocked,restore,firstDue,milestone,finish,status,records,claim,seeds,shop,exchange});
})();
