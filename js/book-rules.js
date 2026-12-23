(function(root,make){
 if(typeof module==='object'&&module.exports)module.exports=make;
 else root.makeR46BookRules=make;
})(globalThis,function(data,catalog){
'use strict';
const b=n=>'db46_'+String(n).padStart(2,'0'),id=n=>'r7n'+String(n).padStart(2,'0');
const normal=Array.from({length:50},(_,i)=>id(i+1)),upper=Array.from({length:10},(_,i)=>id(i+51));
const roads=[1,2,3].map(b), deep=[4,5,6,7].map(b), rare=[8,9,10,11].map(b);
const hunt=b(12);
const all=[...normal,...upper,...roads,...deep,...rare,hunt];
const cost=k=>normal.includes(k)?3500:upper.includes(k)?6500:roads.includes(k)?8000:deep.includes(k)?12000:null;
function draw(r){
 const u=r();if(!(Number.isFinite(u)&&u>=0&&u<1))throw RangeError('bad random');return u;
}
function one(pool,r){if(!pool.length)throw Error('empty pool');return pool[Math.floor(draw(r)*pool.length)];}
function prefer(pool,found,r){
 const unseen=pool.filter(k=>!found.has(k));
 return one(unseen.length&&draw(r)<.75?unseen:pool,r);
}
function gradeCheck(g){if(!Number.isInteger(g)||g<0||g>9)throw RangeError('bad grade')}
function offers(g,found,r,gearCap=g){
 gradeCheck(g);
 const first=prefer(normal,found,r),u=draw(r);
 let pool=normal;
 if(g>=5&&u<.15)pool=deep;
 else if(u<(g>=5?.40:.20))pool=roads;
 else if(u<(g>=5?.80:g>=2?.58:.35))pool=upper;
 const next=prefer(pool.filter(k=>k!==first),found,r);
 const tiers=[0,2,5,7].filter(t=>t<=Math.min(g,gearCap));
 const candidates=Object.keys(data.WEAPONS).filter(k=>{
  const w=data.WEAPONS[k];return !w.rewardOnly&&!w.trainingOnly&&Number.isSafeInteger(w.cost)&&w.cost>0&&tiers.includes(w.tier);
 });
 const top=tiers.at(-1), best=candidates.filter(k=>data.WEAPONS[k].tier===top);
 const weapon=one(best.length&&draw(r)<.70?best:candidates,r);
 return [first,next].map(k=>({kind:'book',id:k,gold:cost(k),sold:false})).concat({kind:'weapon',id:weapon,gold:data.WEAPONS[weapon].cost*2,sold:false});
}
function drop({source,grade:g,stage,masterRoll},found,r){
 gradeCheck(g);
 let pool;
 switch(source){
 case 'master': {
  if(!Number.isInteger(masterRoll)||masterRoll<0||masterRoll>99)throw RangeError('masterRoll');
  if(masterRoll<20||masterRoll>=30)return null;
  const u=draw(r);
  if(u<.20)pool=[...roads,hunt];
  else if(g>=3&&u<.45)pool=[...deep,hunt];
  else if(u<.60)pool=upper;
  else pool=normal;
  break;
 }
 case 'ancient':
  if(![1,2,3].includes(stage))throw RangeError('stage');
  if(draw(r)>=[0,.05,.10,.20][stage])return null;
  pool=stage===1?[...roads,...upper,hunt]:stage===2?[...deep,hunt]:[b(5),b(6),b(9),b(11),hunt];
  break;
 case 'elite':
  if(draw(r)>=.30)return null;
  pool=[...rare,hunt];break;
 case 'shadow':
  if(draw(r)>=.25)return null;
  pool=[b(7),b(8),b(10),b(11),hunt];break;
 default:return null;
 }
 return prefer(pool,found,r);
}
function rewards(battle,xp,gold){
 const normal=battle.kind==='wild'&&!battle.dungeonEvent&&!battle.shadowChart&&!battle.streak&&!battle.royal;
 const live=key=>normal&&battle.allies.some(m=>m.hp>0&&m.perks.includes('book46:'+key));
 return {xp:live('study')?Math.floor(xp*110/100):xp,gold:live('money')?Math.floor(gold*112/100):gold};
}
function huntRules(lower,upper){
 const cap=(80+(lower>=3?5:0)+(upper>=3?5:0)+(upper>=56?5:0))/100;
 const meat=(100+(lower>=100?10:0)+(upper>=100?20:0))/100;
 const factor=upper>=150?.85:1;
 return {cap,meat,first:factor*(lower>=21?.5:1)*(upper>=11?.5:1),later:factor};
}
function dual(r,resistance,immune=false,veil=false){
 if(immune||veil)return [];
 return ['paralysis','poison'].filter(key=>draw(r)<.30*resistance(key));
}
return {all,offers,drop,rewards,huntRules,dual};
});
