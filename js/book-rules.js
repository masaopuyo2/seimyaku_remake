(function(root,make){
 if(typeof module==='object'&&module.exports)module.exports=make;
 else root.makeR46BookRules=make;
})(globalThis,function(data,catalog){
'use strict';
const b=n=>'db46_'+String(n).padStart(2,'0'),id=n=>'r7n'+String(n).padStart(2,'0');
const normal=Array.from({length:50},(_,i)=>id(i+1)),upper=Array.from({length:10},(_,i)=>id(i+51));
const roads=[1,2,3].map(b), deep=[4,5,6,7].map(b), rare=[8,9,10,11].map(b);
const hunt=b(12);
const eliteBooks=Object.freeze([...rare,hunt]);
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
// The ordinary merchant has a separate draw from battle drops. Keep the
// order of each pool stable: it is part of stockRev 2's replay format.
const shelves=[normal,upper,roads,deep];
const merchantBooks=Object.freeze(shelves.flat());
const supplies=[
 [['salve',5,200],['tonic',2,320],['return',1,240]],
 [['greatSalve',5,840],['elixir',2,960],['panacea',3,1000]],
 [['groupElixir',3,1800],['elixir',5,2400],['revivalStone',1,1600]],
 [['mightElixir',1,4000],['shieldElixir',1,4000],['revivalStone',3,4800]],
 [['mightElixir',2,8000],['shieldElixir',2,8000],['grandRevivalStone',1,8000]]
];
const meat=[['meat',3,240],['steak',5,1200],['prime',5,4000],['royalMeat',2,9000],['royalMeat',3,13500]];
const band=c=>c.surface?4:Math.floor((c.wins-1)/2);
function equipment(wins){
 const tier=wins>=8?7:wins>=6?5:wins>=3?2:0;
 return Object.keys(data.WEAPONS).filter(id=>{
  const w=data.WEAPONS[id];
  return w.tier===tier && Number.isSafeInteger(w.cost) && w.cost>0 &&
    !w.perk && !w.rewardOnly && !w.trainingOnly && !w.grand && !w.medal;
 });
}
function bookWeights({wins,surface}){
 return surface?[10,25,25,40]:wins>=7?[15,35,25,25]:wins===6?[20,40,25,15]:
   wins===5?[30,40,30,0]:wins>=3?[45,30,25,0]:[65,15,20,0];
}
function bookOffer(c,r){
 const unseen=shelves.map(pool=>pool.filter(id=>!c.found.includes(id)));
 const restrict=c.surface&&unseen.some(pool=>pool.length);
 const weights=bookWeights(c).map((w,i)=>restrict&&!unseen[i].length?0:w);
 const total=weights.reduce((a,b)=>a+b,0);
 const ticket=draw(r);
 let end=0;
 const i=weights.findIndex(w=>ticket<(end+=w)/total);
 const id=one(unseen[i].length?unseen[i]:shelves[i],r);
 return {kind:'book',id,gold:cost(id)};
}
const supply=([id,num,gold])=>({kind:'supply',id,num,gold});
function bargains(c){
 const egg=(id,gold)=>({kind:'egg',id,gold});
 const piece=(min,max,gold)=>({kind:'piece',min,max,gold});
 const rows=[supply(['seed',1,1000]),supply(['prime',3,1500]),supply(['recipeClueLow',1,3000]),egg('monster',2000)];
 if(c.wins>=3)rows.push(piece(10,20,2000),egg('giant',5000),supply(['seed',3,3000]));
 if(c.wins>=5)rows.push(piece(10,30,2000),supply(['mirror',1,15000]));
 if(c.wins>=7)rows.push(supply(['fragmentTuning3',1,5000]),egg('calamity',10000),piece(25,40,7000));
 if(c.surface)rows.push(supply(['fragmentTuning4',1,15000]),egg('mystic',30000),piece(35,50,15000));
 if(c.cave){
  rows.push(egg('chaos',50000));
  if(c.lantern)rows.push(supply(['lantern',1,99999]));
 }
 return rows.filter(row=>row.kind!=='piece'||c.pieces);
}
function bargain(c,r){
 const row=one(bargains(c),r);
 if(row.kind==='piece'){
  const id=one(Fragments.NORMAL,r).id;
  const pt=row.min+Math.floor(draw(r)*(row.max-row.min+1));
  return {kind:'piece',id,pt,gold:row.gold};
 }
 if(row.kind==='egg')row.result=Eggs.roll(row.id,r);
 if(row.id==='seed')row.id='statSeed'+Math.floor(draw(r)*6);
 return row;
}
function offers(c,r){
 const i=band(c);
 const pool=supplies[i].filter(([id])=>!c.iron||data.ITEMS[id].kind!=='revive');
 const goods=supply(one(pool,r));
 const weapons=equipment(c.wins),missing=weapons.filter(id=>!c.owned.includes(id));
 const id=one(missing.length?missing:weapons,r);
 const gear={kind:'weapon',id,gold:Math.ceil(data.WEAPONS[id].cost*4/5)};
 return [goods,supply(meat[i]),gear,bookOffer(c,r),bargain(c,r)].map(row=>({...row,sold:false}));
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
  pool=eliteBooks;break;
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
return {all,offers,merchantBooks,eliteBooks,equipment,bookOffer,bargains,bargain,drop,rewards,huntRules,dual};
});
