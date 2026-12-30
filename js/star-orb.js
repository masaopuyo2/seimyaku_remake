/* R42-3. Only the inherited slot is serialized. No species data is mutated. */
window.StarOrb=(()=>{
  'use strict';
  const {SPECIES:S,TRAITS:T}=BattleData;
  const settings=Object.freeze({cost:1,medals:200,minPoints:110,fragment:.01,elite:.02,ancient:.005,limit:9999});
  const checked=new Set(["fury", "vigor", "keen", "ward", "shell", "calm", "nimble", "conduct", "feral", "renew", "anchor", "thorn", "lead", "warm", "ai12", "ai13", "ai2", "ai23", "ai3", "ai34", "ai4", "small", "large", "giant", "colossal", "star782", "star800", "star801", "star802", "star823", "star824", "star825", "star826", "star827", "star828", "star829", "star830", "star831", "star832", "star833", "star834", "star839", "star840", "star844", "star851", "star854", "star855", "star856", "star857", "r6_edge_ember", "r6_ward_ember", "r6_edge_leaf", "r6_ward_leaf", "r6_edge_stone", "r6_ward_stone", "r6_edge_volt", "r6_ward_volt", "r6_edge_tide", "r6_ward_tide", "r6_edge_dawn", "r6_ward_dawn", "r6_edge_shade", "r6_ward_shade", "r6_res_poison", "r6_hunt_poison", "r6_res_freeze", "r6_hunt_freeze", "r6_res_paralysis", "r6_hunt_paralysis", "r6_res_stun", "r6_hunt_stun", "r6_res_weak", "r6_hunt_weak", "r6_veil", "r6_shield", "r6_might", "r6_first", "r6_dusk", "r6_rage", "r6_mana", "r6_steel", "r6_risk", "r6_aim", "r6_cinder", "r6_thaw", "r6_share", "r6_tide", "r6_siphon", "r6_knot", "r6_hearth", "r6_star1091", "r6_star1092", "r6_star1093", "r6_star1094", "r6_star1095", "r6_star1096", "r6_star1097", "r6_star1098", "r6_star1099", "r6_star1102", "r6_star1103", "r6_star1100", "r6_star1104", "r6_star1105", "r6_star1106", "r6_star1107", "r6_star1108", "r6_star1109", "r6_star1110", "r6_star1111", "r6_star1112", "r6_star1113", "r6_star1114", "r6_star1228", "r6_star1229", "r6_star1230", "r6_star1231", "r6_star1232", "r6_star1233", "r6_star1234"]);
  const blocked={};
  for(const id of ['ai12','ai13','ai2','ai23','ai3','ai34','ai4'])blocked[id]='行動回数は引き継げません';
  for(const id of ['small','large','giant','colossal'])blocked[id]='サイズ固有の特性です';
  const pairs=[['small','nimble'],['r6_mana','conduct'],['r6_rage','feral'],['shell','r6_steel'],['star825','r6_first'],
    ['star826','r6_star1094'],['star800','r6_star1107'],['star828','r6_star1228'],['star851','r6_star1230'],
    ['star832','r6_star1104','r6_dusk','r6_star1231'],['ward','r6_star1111'],['r6_star1105','r6_star1092']];
  // Four-slot teams have no other friend. The colossal initiative branch also skips star825.
  const excludedX=new Set(['star801','star825','star854','r6_thaw','r6_knot','r6_share']);
  const policy=Object.freeze(Object.fromEntries(Object.keys(T).map(id=>[id,Object.freeze({
    group:pairs.find(p=>p.includes(id))?.[0]||id,reason:blocked[id]||(checked.has(id)?'':'効果の引き継ぎに未対応です')
  })])));
  function reason(kept,giver,id){return check(kept,giver,id,false)}
  function check(kept,giver,id,legacy){
    const nativeOf=mon=>Companions.traitsOf({species:mon.species},legacy);
    if(typeof id!=='string'||!Object.hasOwn(policy,id))return '登録されていない特性です';
    if(!S[giver.species]||!nativeOf(giver).includes(id)||!Companions.traitsOf({...giver,awakened:null},legacy).includes(id))return '後から加えた特性は渡せません';
    if(S[giver.species].finalBook&&(T[id].owner||id==='ai4'))return 'この特性は本人だけのものです';
    if(policy[id].reason)return policy[id].reason;
    if(S[kept.species].size===4&&excludedX.has(id))return id==='star825'?'Xサイズの行動順には適用されません':'ほかの味方がいないXサイズでは発動できません';
    const native=nativeOf(kept);
    if(native.includes(id)||kept.awakened?.trait===id||Companions.traitsOf(kept,legacy).includes(id))return 'すでに持つ特性です';
    if(native.some(k=>policy[k].group===policy[id].group))return '同じ効果の特性を持っています';
    return '';
  }
  function valid(mon){
    const a=mon.awakened;
    return !!a&&a.v===1&&Number.isInteger(a.donor)&&!!S[a.donor]&&!mon.swap&&mon.origin==='breed'&&
      (!reason({species:mon.species},{species:a.donor},a.trait) ||
        ((a.donor===825||mon.species===825) && !check({species:mon.species},{species:a.donor},a.trait,true)));
  }
  const factors=new Map(),centers=new Map();
  const base=id=>Companions.inheritedStats({uid:1,lv:99,plus:0,species:id});
  // Keep the pre-resize reference population so other awakened allies retain their stats.
  function median(size){
    if(!centers.has(size)){
      const rows=Object.keys(S).filter(id=>!S[id].finalBook&&(+id===857?1:S[id].size)===size&&S[id].rank===9).map(base);
      const n=rows.length;
      centers.set(size,rows[0].map((_,i)=>{
        const a=rows.map(row=>row[i]).sort((x,y)=>x-y);
        return (a[(n-1)>>1]+a[n>>1])/2;
      }));
    }
    return centers.get(size);
  }
  function factor(id){
    if(S[id].rank===9)return 1;
    if(factors.has(id))return factors.get(id);
    const ref=median(S[id].size);
    const score=k=>Companions.inheritedStats({uid:1,lv:99,plus:0,species:id},k).reduce((n,v,i)=>n+v/ref[i],0)/6;
    let lo=1,hi=1;
    if(score(1)<1){
      while(hi<64&&score(hi)<1)hi*=2;
      for(let i=0;i<32;i++){let mid=(lo+hi)/2;if(score(mid)<1)lo=mid;else hi=mid}
      hi=Math.ceil(hi*1e6)/1e6;
    }
    factors.set(id,hi);return hi;
  }
  function losses(parents){
    return parents.filter(p=>p.awakened).map(p=>({uid:p.uid,name:p.nickname||S[p.species].name,trait:p.awakened.trait,boost:factor(p.species)>1}));
  }
  function mark(el){
    const star=document.createElement('span');star.className='orb-mark';star.textContent='✦';star.title='星昇覚醒済';star.setAttribute('aria-label',star.title);el.append(star)
  }
  function restore(raw,s){
    if(raw.orbState===undefined)return true;
    const a=raw.orbState;
    if(!a||a.v!==1||!Number.isSafeInteger(a.held??0)||(a.held??0)<0||
       (a.king!==undefined&&(a.king!==true||!s.reverseCleared||s.campaignRead?.includes('reverse-return')))||
       (a.choice!==undefined&&(a.choice!==true||!s.starCaveCleared)))return false;
    s.orbState={v:1,...(a.king?{king:true}:{}),...(a.choice?{choice:true}:{}),...(a.held?{held:a.held}:{})};
    return true
  }
  function give(s){
    if((s.bag.starOrb??0)<settings.limit){s.bag.starOrb=(s.bag.starOrb??0)+1;return '星昇の宝珠 ×1'}
    const state=s.orbState??={v:1};state.held=(state.held||0)+1;
    return '星昇の宝珠 ×1（持ち物がいっぱい。街のメニューで受け取り）'
  }
  function report(s){
    if(!s.orbState?.king)return;
    delete s.orbState.king;give(s)
  }
  function receive(s,id,held=false){
    const a=s.orbState;
    if(!a||!(held?a.held>0&&id==='starOrb':a.choice&&s.starCaveCleared&&['starOrb','transcendentElixir'].includes(id)))return false;
    if((s.bag[id]??0)>=settings.limit)return false;
    s.bag[id]=(s.bag[id]??0)+1;
    if(held)a.held--;else delete a.choice;
    return true
  }
  // Called once inside victory settlement. This uses a fresh draw and never advances the layout or recruitment stream.
  function extra(s,b,context){
    if(!b||b.outcome!=='win'||b.starOrbRolled)return '';
    const e=b.dungeonEvent;
    let chance;
    if(e&&context?.status==='active'&&e.kind===context.kind&&e.seed===context.seed){
      if(e.kind==='elite')chance=settings.elite;
      if(e.kind==='ancient'&&s.reverseCleared&&e.wave===3&&context.wave===3&&e.set===context.set&&context.rewarded===e.set-1)chance=settings.ancient;
    }else if(!e&&b.kind==='boss'&&b.retunePaid&&!b.shadowChart&&context?.fragment&&
        b.dungeonId===context.sourceId&&context.power>=settings.minPoints*Retune.config.unit&&context.record?.claimed)chance=settings.fragment;
    if(!chance)return '';
    b.starOrbRolled=true;
    return FragmentPoints.random(SessionRandom.fresh())()<chance?give(s):''
  }
  return Object.freeze({restore,report,receive,give,extra,settings,policy,reason,valid,median,factor,losses,mark});
})();
