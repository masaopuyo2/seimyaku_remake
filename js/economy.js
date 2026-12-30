// Town transactions and field use share the existing roster, bag and equipment.
window.TownEconomy = (() => {
  'use strict';

  const {ITEMS,WEAPONS,RANKS}=BattleData;
  const MAX_ITEMS=9999, FIRST_CAPACITY=50, MAX_CAPACITY=999;
  const statNames={hp:'HP',mp:'MP',atk:'攻撃力',def:'守備力',spd:'素早さ',wis:'賢さ'};
  const grades={0:'G〜F',2:'E〜C',5:'B〜A',7:'S'};
  const number=(value,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(value)&&value>=min&&value<=max;
  const acquired=story=>story?.flags?.audienceComplete===true;
  const reject=message=>({ok:false,message});
  const accept=(message,extra)=>({ok:true,message,...extra});

  function definition(definitions,id) {
    return typeof id==='string' && Object.hasOwn(definitions,id) ? definitions[id] : null;
  }
  function ownership(story,id) {
    const count=story.weapons?.[id] ?? 0;
    const equipped=story.roster.filter(member=>member.weapon===id).length;
    return {count,stock:Math.max(0,count-equipped)};
  }
  function shopRank(tier) {
    return '格闘場の'+RANKS[tier]+'ランク優勝で解放。';
  }
  function itemUnlock(story,def) {
    if (def.kind==='revive' && story.difficultyId==='iron') return '人生縛りでは'+def.name+'を使用できません。';
    if (def.afterFinale) {
      const finale=window.DungeonRoutes?.get('star-vein-finale');
      if (!finale?.cleared(story)) return '星脈の果てを踏破すると販売されます。';
    }
    if (def.unlock!==undefined && (story.arenaWins ?? 0)<=def.unlock) return shopRank(def.unlock);
    return '';
  }
  function weaponImage(id) {
    if(WEAPONS[id]?.grand)return GrandMarket.art[WEAPONS[id].art];
    const image=definition(window.WeaponArt || {},id);
    return image?'data:image/png;base64,'+image:'';
  }
  function weaponSummary(def) {
    return Object.entries(statNames).flatMap(([key,label])=>{
      const points=def.stats[key];
      return points ? [label+' '+(points>0?'+':'')+points] : [];
    }).concat(def.effect||[]).join(' ／ ');
  }
  function weaponScore(def) {
    const {hp=0,mp=0,atk=0,def:guard=0,spd=0,wis=0}=def.stats;
    return (hp+mp)/2+atk+guard+spd+wis;
  }

  function shopRow(story,group,mode,id) {
    const weapon=group==='weapon';
    const def=definition(weapon?WEAPONS:ITEMS,id);
    if (!def || !number(def.cost,1) || (weapon && (def.rewardOnly || (mode==='buy' && def.perk)))) return null;
    if (!weapon && id==='kinOrb') return null;
    const selling=mode==='sell';
    const itemCount=story.bag?.[id] ?? 0;
    const {count,stock}=weapon?ownership(story,id):{count:itemCount,stock:itemCount};
    const price=selling?Math.floor(def.cost/2):def.cost;
    const lock=(!selling && (weapon ? (story.arenaWins ?? 0)<=def.tier && shopRank(def.tier) : itemUnlock(story,def))) || '';
    let reason='';
    if (!acquired(story)) reason='最初の仲間を迎えると利用できます。';
    else if (lock) reason=lock;
    else if (selling && !stock) reason=count?'装備中の武器は外してから売ってください。':'所持品がありません。';
    else if (!selling && count>=MAX_ITEMS) reason='所持上限に達しています。';
    else if (!selling && story.gold<price) reason='所持金が足りません。';
    else if (!number(story.gold) || !number(count,0,MAX_ITEMS) || !number(price,1)) reason='取引できません。';
    else if (selling && Number.MAX_SAFE_INTEGER-story.gold<price) reason='所持金の上限に達します。';
    // Both the picker and the final transaction use this live stock and wallet limit.
    const maximum=reason ? 0 : selling
      ? Math.min(stock,Math.floor((Number.MAX_SAFE_INTEGER-story.gold)/price))
      : Math.min(MAX_ITEMS-count,Math.floor(story.gold/price));
    return {
      maximum,id,name:def.name,description:weapon?weaponSummary(def):def.desc,icon:weapon?'⚔':def.icon,
      price,count,stock,enabled:!reason,reason,locked:Boolean(lock),
      ...(weapon?{stats:def.stats,effect:def.effect,tier:def.tier,grade:grades[def.tier],score:weaponScore(def),image:weaponImage(id)}:{kind:def.kind}),
    };
  }

  function items(story,mode='buy') {
    if (!story || !['buy','sell'].includes(mode)) return [];
    return Object.keys(ITEMS).map(id=>shopRow(story,'item',mode,id))
      .filter(row=>row && (mode==='buy'?!row.locked:row.count>0));
  }
  function weapons(story,mode='buy') {
    if (!story || !['buy','sell'].includes(mode)) return [];
    return Object.keys(WEAPONS).map(id=>shopRow(story,'weapon',mode,id))
      .filter(row=>row && (mode==='buy'||row.count>0)).sort((a,b)=>a.tier-b.tier);
  }
  function trade(story,{group,mode,id,quantity=1,quote}={}) {
    if (!acquired(story) || !['item','weapon'].includes(group) || !['buy','sell'].includes(mode)) return reject('取引できません。');
    if (!number(quantity,1,MAX_ITEMS) || !number(story.gold)) return reject('取引数量を確認してください。');
    const row=shopRow(story,group,mode,id);
    if (!row || !row.enabled) return reject(row?.reason || 'この商品は取引できません。');
    if (quote && (quote.price!==row.price || quote.count!==row.count ||
        quote.stock!==row.stock || quote.gold!==story.gold)) {
      return reject('商品の条件が変わりました。もう一度選んでください。');
    }
    const selling=mode==='sell';
    if (quantity>row.maximum) {
      if (selling && quantity>row.stock) return reject(group==='weapon'?'装備していない武器が足りません。':'売れる道具が足りません。');
      if (!selling && quantity>MAX_ITEMS-row.count) return reject('所持上限を超えます。');
      return reject(selling?'所持金の上限に達します。':'所持金が足りません。');
    }
    const total=quantity*row.price;
    const gold=story.gold+(selling?total:-total);
    const inventory=group==='item'?story.bag:story.weapons;
    if (!inventory || !number(total,1) || !number(gold)) return reject('取引できません。');
    inventory[id]=row.count+(selling?-quantity:quantity);
    story.gold=gold;
    return accept(row.name+' ×'+quantity+(selling?'を売った。':'を買った。'),{quantity,total});
  }

  function gearBlock(story) {
    if(!acquired(story))return '星灯城での謁見後に装備できます。';
    if(story.streak?.run)return '勝ち抜きバトルの精算後に装備を変更できます。';
    const counts=new Map();
    for(const m of story.roster)if(m.weapon)counts.set(m.weapon,(counts.get(m.weapon)||0)+1);
    if(!story.weapons||[...new Set([...counts.keys(),...Object.keys(story.weapons)])].some(id=>
      !definition(WEAPONS,id)||!number(story.weapons[id],counts.get(id)||0,MAX_ITEMS)))return '武器の所持数と装備数が一致しません。';
    return '';
  }
  // Snapshot the exact two individuals and the stock shown in the confirmation.
  function gearPlan(story,uid,id,from=null){
    const reason=gearBlock(story);
    if(reason)return reject(reason);
    const target=story.roster.find(m=>m.uid===uid);
    const donor=from===null?null:story.roster.find(m=>m.uid===from);
    const changed=()=>reject('装備の状態が変わりました。選び直してください。');
    if(!target||target.weapon===id||(id!==null&&!definition(WEAPONS,id)))return changed();
    const stock=id===null?null:ownership(story,id);
    if(from!==null ? !donor||from===uid||!id||donor.weapon!==id||stock.stock!==0 : id!==null&&!stock.stock)return changed();
    const members=[];
    for(const [m,next] of (donor?[[donor,null],[target,id]]:[[target,id]])){
      const before=Companions.battleStats(m),after=Companions.battleStats({...m,weapon:next});
      if(!Companions.safeStats(after))return reject('装備後の能力値が上限を超えます。');
      members.push({uid:m.uid,species:m.species,name:m.nickname||BattleData.SPECIES[m.species].name,lv:m.lv,
        active:story.party.includes(m.uid),old:m.weapon,next,before,after,hp:m.hp,mp:m.mp,
        newHp:Math.min(m.hp,after.hp),newMp:Math.min(m.mp,after.mp)});
    }
    return {ok:true,uid,id,from,stock,holders:id?story.roster.filter(m=>m.weapon===id).map(m=>m.uid):[],members};
  }
  function applyGear(story,plan){
    if(!plan?.ok)return reject('装備を選んでください。');
    const current=gearPlan(story,plan.uid,plan.id,plan.from);
    if(!current.ok)return current;
    if(JSON.stringify(current)!==JSON.stringify(plan))return reject('装備の状態が変わりました。選び直してください。');
    const updates=new Map(current.members.map(v=>[v.uid,{weapon:v.next,hp:v.newHp,mp:v.newMp}]));
    const roster=story.roster.map(m=>updates.has(m.uid)?{...m,...updates.get(m.uid)}:m);
    const reason=gearBlock({...story,roster});
    if(reason)return reject(reason);
    for(const m of story.roster)if(updates.has(m.uid))Object.assign(m,updates.get(m.uid));
    return accept(current.from?'武器を付け替えました。':current.id?'武器を装備しました。':'武器を外しました。');
  }

  function gear(story,uid) {
    const mon=story?.roster.find(row=>row.uid===uid);
    if (!mon) return null;
    const current=Companions.battleStats(mon),blocked=gearBlock(story);
    const rows=Object.entries(WEAPONS).flatMap(([id,def])=>{
      const {count,stock}=ownership(story,id);
      const equipped=mon.weapon===id;
      const owners=story.roster.filter(m=>m.weapon===id);
      if (!count&&!owners.length) return [];
      const reason=blocked||(!stock&&!equipped&&!owners.length?'所持していません。':'');
      const next=Companions.battleStats({...mon,weapon:equipped?null:id});
      const deltas=Object.entries(statNames).flatMap(([key,label])=>next[key]!==current[key]
        ? [{key,label,before:current[key],after:next[key],delta:next[key]-current[key]}] : []);
      return [{id,name:def.name,description:weaponSummary(def),effect:def.effect,stats:def.stats,count,stock,equipped,
        owners,reason,enabled:!reason,image:weaponImage(id),score:weaponScore(def),deltas}];
    });
    const {name,hp,mp,weapon}=Companions.details(mon);
    return {member:{uid,name,hp,mp,weapon},rows,current:mon.weapon};
  }
  function equip(story,uid,id) {
    if(story?.streak?.run)return reject('勝ち抜きバトルの精算後に装備を変更できます。');
    const mon=story?.roster.find(row=>row.uid===uid);
    if (!acquired(story) || !mon || (id!==null && !definition(WEAPONS,id))) return reject('装備を変更できません。');
    if (mon.weapon===id) return reject('すでにその装備です。');
    if (id!==null && !ownership(story,id).stock) return reject('装備していない武器がありません。');

    const next=Companions.battleStats({...mon,weapon:id});
    if(!Companions.safeStats(next))return reject('装備後の能力値が上限を超えるため変更できません。');
    mon.weapon=id;
    mon.hp=Math.min(mon.hp,next.hp);
    mon.mp=Math.min(mon.mp,next.mp);
    const name=mon.nickname || BattleData.SPECIES[mon.species].name;
    return accept(name+(id===null?'の武器を外した。':'に「'+WEAPONS[id].name+'」を装備した。'));
  }

  function restStatus(story) {
    const roster=story?.roster ?? [];
    const members=roster.filter(mon=>story.difficultyId!=='iron'||mon.hp>0);
    const needsCare=members.filter(mon=>{
      const limit=Companions.battleStats(mon);
      return mon.hp<limit.hp || mon.mp<limit.mp;
    }).length;
    const enabled=acquired(story)&&needsCare>0;
    const reason=!acquired(story)?'最初の仲間を迎えると利用できます。':!members.length
      ?'休ませる仲間がいません。':!needsCare?'仲間はみんな元気です。':'';
    return {fee:0,members:members.length,needsCare,enabled,reason};
  }
  function rest(story) {
    if(story?.roster?.some(mon=>!Companions.safeStats(Companions.battleStats(mon))))return reject('能力値を確認できないため回復を中止しました。');
    const check=restStatus(story);
    if (!check.enabled) return reject(check.reason);
    for (const mon of story.roster) {
      if (story.difficultyId==='iron' && mon.hp===0) continue;
      const stats=Companions.battleStats(mon);
      mon.hp=stats.hp;
      mon.mp=stats.mp;
    }
    return accept('仲間のHPとMPが回復した。');
  }

  function capacity(story) {
    return story?.cap ?? FIRST_CAPACITY;
  }
  function expansion(story) {
    if (!acquired(story)) return null;
    const cap=capacity(story);
    if (!number(cap,FIRST_CAPACITY,MAX_CAPACITY-1)) return null;
    const upgrades=Math.floor((cap-FIRST_CAPACITY)/5);
    return {next:Math.min(MAX_CAPACITY,cap+5),fee:110+upgrades*46+Math.floor(upgrades**1.5*11)};
  }
  function expand(story) {
    const offer=expansion(story);
    if (!offer) return reject('預かり枠を拡張できません。');
    if (!number(story.gold,offer.fee)) return reject('所持金が足りません。');
    story.gold-=offer.fee;
    story.cap=offer.next;
    return accept('預かり所が '+offer.next+' 枠になった。');
  }
  function party(story,uid,active) {
    if (!Companions.canArrangeParty(story)) return reject('出撃する仲間は街の預かり所で変更できます。');
    const mon=story?.roster.find(row=>row.uid===uid);
    if (!acquired(story) || !mon || typeof active!=='boolean') return reject('仲間を選んでください。');
    const placed=story.party.includes(uid);
    if (placed===active) return reject('すでに選んだ編成です。');
    const next=active?[...story.party,uid]:story.party.filter(key=>key!==uid);
    if (!next.length) return reject('出撃する仲間を1体以上残してください。');
    if (!Companions.setParty(story,next)) return reject('出撃する仲間の枠が足りません。');
    const name=mon.nickname||BattleData.SPECIES[mon.species].name;
    return accept(name+(active?'を出撃に加えた。':'を預かり所に預けた。'));
  }

  function fieldUseStatus(story,id,uid,area='town') {
    const item=definition(ITEMS,id);
    if (!acquired(story) || !item || !number(story.bag?.[id],1) || !['town','mine'].includes(area)) return reject('この道具を使用できません。');
    const party=Companions.activeParty(story);
    const pool=item.kind==='levelMax'?story.roster:party;
    const choices=item.all?pool:pool.filter(mon=>mon.uid===uid);
    let targets=[];
    switch(item.kind){
      case 'seed':
        targets=choices;
        break;
      case 'levelMax':
        if (area==='town') targets=choices.filter(mon=>mon.lv<Companions.levelCap(mon));
        break;
      case 'revive':
        if (story.difficultyId!=='iron' && area==='mine') targets=choices.filter(mon=>mon.hp===0);
        break;
      case 'heal':case 'mp':case 'mix':
        if(area==='mine') targets=choices.filter(mon=>{
          if (mon.hp<=0) return false;
          const cap=Companions.battleStats(mon);
          return (item.kind!=='mp' && mon.hp<cap.hp) || (item.kind!=='heal' && mon.mp<cap.mp);
        });
        break;
    }
    return targets.length?accept('',{targets:targets.map(mon=>mon.uid)}):reject('この道具を使える仲間がいません。');
  }
  function useGrowth(story,id,uid,quantity=1,random=Math.random,area='town') {
    const item=definition(ITEMS,id);
    if (!acquired(story) || !item || !['seed','levelMax'].includes(item.kind) || !number(quantity,1,MAX_ITEMS) || story.bag?.[id]<quantity ||
        (item.kind==='levelMax' && quantity!==1)) return reject('道具の所持数を確認してください。');
    const check=fieldUseStatus(story,id,uid,area);
    if (!check.ok) return check;
    const mon=story.roster.find(row=>row.uid===uid);
    const name=mon.nickname||BattleData.SPECIES[mon.species].name;
    if (item.kind==='levelMax') {
      if(!Companions.gainXP(mon,Number.MAX_SAFE_INTEGER-(mon.xp ?? 0)))return reject('これ以上安全に成長できません。');
      story.bag[id]--;
      return accept(name+'がLv.'+mon.lv+'になった。');
    }
    const stat=Object.keys(statNames)[item.stat];
    let amount=0;
    for(let i=0;i<quantity;i++){
      const roll=random();
      if (!Number.isFinite(roll) || roll<0 || roll>=1) return reject('能力値を更新できません。');
      amount+=2+Math.floor(roll*3);
    }
    const boosts=mon.seedStats?[...mon.seedStats]:[0,0,0,0,0,0];
    const boost=(boosts[item.stat] ?? 0)+amount;
    if (!number(boost)) return reject('能力値の上限に達します。');
    boosts[item.stat]=boost;
    const before=Companions.battleStats(mon);
    const after=Companions.battleStats({...mon,seedStats:boosts});
    if (!Object.values(after).every(v=>number(v,1))) return reject('能力値の上限に達します。');
    mon.seedStats=boosts;
    if (mon.hp>0) {
      mon.hp=Math.min(after.hp,mon.hp+(after.hp-before.hp));
      mon.mp=Math.min(after.mp,mon.mp+(after.mp-before.mp));
    }
    story.bag[id]-=quantity;
    return accept(name+'の'+statNames[stat]+'が '+amount+' 上がった。',{stat,amount});
  }
  function useFieldItem(story,id,uid,area='town') {
    const check=fieldUseStatus(story,id,uid,area);
    if (!check.ok) return check;
    const item=ITEMS[id];
    if (item.kind==='seed' || item.kind==='levelMax') return useGrowth(story,id,uid,1,Math.random,area);
    let mpOnly=item.kind==='mix';
    for (const key of check.targets) {
      const mon=story.roster.find(row=>row.uid===key);
      if (item.kind==='revive') {
        mon.hp=item.reviveRatio ? Math.max(1,Math.floor(Companions.battleStats(mon).hp*item.reviveRatio)) : 1;
        continue;
      }
      const max=Companions.battleStats(mon);
      if (mon.hp<max.hp)mpOnly=false;
      if (item.kind!=='mp') mon.hp=Math.min(max.hp,mon.hp+Math.ceil(max.hp*item.value)+(item.kind==='heal'?item.bonus ?? 8:0));
      if (item.kind!=='heal') mon.mp=Math.min(max.mp,mon.mp+Math.ceil(max.mp*item.value)+(item.kind==='mp'?4:0));
    }
    story.bag[id]--;
    return accept(item.name+'を使った。',mpOnly?{mpOnly:true}:undefined);
  }
  function growthTargets(story,id,area='town') {
    return (story?.roster ?? []).filter(mon=>fieldUseStatus(story,id,mon.uid,area).ok);
  }

  return Object.freeze({MAX_ITEMS,items,weapons,trade,gear,equip,gearPlan,applyGear,weaponImage,weaponScore,
    restStatus,rest,capacity,expansion,expand,party,fieldUseStatus,useFieldItem,growthTargets,useGrowth});
})();
