// Balance sheet. Stored strengths use thousandths. Drop odds below are independent.
window.Retune=(()=>{
 'use strict';
 const config=Object.freeze({
  cap:200000,refund:[1,1,1,1,2,2,3,5,8,10],unit:1000,tune:[20,30],
  levels:[110,120,140,160,180,200],waves:[40,45,50,55,60,70],
  chaos:[.10,.25,.40,.60,.75,.90],fixed:[1,1,2,3,4,5],slots:[2,2,3,3,4,5],
  denRate:.09,eliteRate:.06,drop:1,eliteStar:.25,tuneRate:.03,
  // After the existing book draw misses, split only the remaining 70 tickets.
  eliteSlots:{royalMeat:20,egg:10,piece:20,breakthrough:5,special:1,salve:14},
  eliteEggs:{giant:40,calamity:30,mystic:20,chaos:10},elitePlus:.20,
  eggPlusRanges:[[3,8],[5,10],[8,15],[10,20],[15,25],[20,30]],
  eliteBreak:[[56,60],[61,65],[66,70],[71,75],[76,80],[80,80]],
  royalRate:.02,meatSize:[0,1,.75,.5,0],steps:3000,escort:.5,maxLevel:90,baseLevel:58,
  wildSlope:.0022,bossSlope:.0025,hpSlope:.011,minHp:20000,hpAnchor:100000,
  loot:{piece:20,fragmentTuning4:15,mystic:10,chaos:5,royalMeat:15,mirror:10,seed:15,recipeClueHigh:10}
 });
 const {SPECIES:M,RECIPES}=BattleData;
 const children=new Set(RECIPES.map(row=>row[2]));
 const available=m=>!m.finalBook&&m.size<4&&!m.rewardOnly&&!m.trainingOnly&&!m.boss&&![851,1101,844].includes(m.id)&&
    (children.has(m.id)||m.scout&&!m.specialOnly);
 const pool=Object.values(M).filter(available).map(m=>m.id);
 const stars=pool.filter(id=>M[id].rank===9);
 const support=pool.filter(id=>M[id].rank===8);
 const base=r=>r.generation>=2?r.points:[5,15,25,35,45,55,65,75,90][r.rank]*1000;
 const value=(s,r)=>base(r)+(s?.fragments?.management?.boost?.[r.id]||0);
 const format=p=>String(Math.floor(p/1000));
 const tier=p=>config.levels.findLastIndex(n=>p>=n*1000);
 const high=p=>tier(p)>=0;
 const gone=(s,id)=>s?.fragments?.management?.removed?.[id]===true;
 const manage=s=>Fragments.state(s).management??={favorites:{},entries:{}};
 const unlocked=s=>!!s?.fragments?.management?.tune5 || s?.bag?.fragmentTuning5>0;
 const balance=s=>s?.fragments?.management?.crystals||0;
 const recent=(s,id)=>s?.fragments?.management?.history?.indexOf(id)??-1;
 function restore(f){
   const m=f.management;if(!m)return true;
   if(typeof m!=='object'||Array.isArray(m))return false;
   const charts=new Map(f.routes.map(r=>[r.id,r])),pieces=new Set(f.pieces.map(r=>String(r.id)));
   if(m.crystals!==undefined&&(!Number.isSafeInteger(m.crystals)||m.crystals<0))return false;
   for(const k of ['locked','removed','boost']){
    if(m[k]===undefined)continue;
    if(!m[k]||typeof m[k]!=='object'||Array.isArray(m[k]))return false;
    for(const [id,v] of Object.entries(m[k])){
      if(k==='locked'){if(v!==true||!pieces.has(id))return false;continue}
      const r=charts.get(id);if(!r||r.tutorial)return false;
      if(k==='removed'&&(v!==true||m.favorites[id]))return false;
      if(k==='boost'&&(!Number.isSafeInteger(v)||v<=0||base(r)+v>config.cap||
        (v%1000&&base(r)+v!==config.cap)))return false;
    }
   }
   if(m.history!==undefined&&(!Array.isArray(m.history)||new Set(m.history).size!==m.history.length||!m.history.every(id=>charts.has(id)&&!m.removed?.[id])))return false;
   if(m.tune5!==undefined&&m.tune5!==true)return false;
   // Every spent crystal must have come from a unique retired chart, including boosts later retired.
   const income=f.routes.reduce((n,r)=>n+(m.removed?.[r.id]?config.refund[r.rank]:0),0);
   const spent=Object.values(m.boost||{}).reduce((n,v)=>n+Math.ceil(v/config.unit),0);
   return income===spent+(m.crystals||0);
 }
 function lock(s,id){
   if(!s.fragments?.pieces.some(p=>p.id===id))return false;
   const t=manage(s).locked??={};if(t[id])delete t[id];else t[id]=true;return true;
 }
 function discard(s,ids,busy=[]){
   if(!Fragments.tutorialDone(s)||!ids.length||new Set(ids).size!==ids.length)return false;
   const targets=new Set(ids),pieces=s.fragments.pieces;
   if(ids.some(id=>busy.includes(id)||s.fragments.management?.locked?.[id]))return false;
   const rest=pieces.filter(p=>!targets.has(p.id));if(pieces.length-rest.length!==ids.length)return false;
   s.fragments.pieces=rest;return true;
 }
 const inUse=(s,id)=>window.SeimyakuSession?.mine?.dungeonId===id||s.activeChart===id;
 function refund(s,ids){
   if(!canRetune(s))return 0;
   if(!Fragments.tutorialDone(s)||!ids.length||new Set(ids).size!==ids.length)return 0;
   let sum=0;
   for(const id of ids){
    const r=Fragments.find(s,id);
    if(!r||r.tutorial||inUse(s,id)||Fragments.isFavorite(s,id))return 0;
    sum+=config.refund[r.rank];
   }
   return sum;
 }
 function dismantle(s,ids){
   const amount=refund(s,ids);
   if(!amount||!Number.isSafeInteger(balance(s)+amount))return false;
   const m=manage(s);m.crystals=balance(s)+amount;
   for(const id of ids)(m.removed??={})[id]=true;
   if(m.history)m.history=m.history.filter(id=>!m.removed[id]);return true;
 }
 const canRetune=s=>CampaignStory.surfaceComplete(s);
 function quote(s,id,units){
   if(!canRetune(s))return null;
   const r=Fragments.find(s,id);if(!r||r.tutorial||inUse(s,id)||!Number.isSafeInteger(units)||units<1)return null;
   const before=value(s,r),max=Math.min(balance(s),Math.ceil((config.cap-before)/config.unit));
   const cost=Math.min(max,units);
   return {max,before,cost,after:Math.min(config.cap,before+cost*config.unit)};
 }
 function boost(s,id,units){
   const offer=quote(s,id,units);if(!offer?.cost)return false;
   const m=manage(s);m.crystals-=offer.cost;
   (m.boost??={})[id]=offer.after-base(Fragments.find(s,id));return true;
 }
 function strength(p){
   if(!high(p))return FragmentPoints.strength(p);
   const points=Math.min(config.cap,p)/config.unit;
   return {points,level:config.baseLevel+(points-110)*(config.maxLevel-config.baseLevel)/90,
    scale:1+points*config.wildSlope,bossScale:1.18+points*config.bossSlope,hpScale:1.35+points*config.hpSlope};
 }
 function extraKind(p,draw){
   if(!high(p))return 'none';
   return draw<config.denRate?'den':draw<config.denRate+config.eliteRate?'elite':'none';
 }
 const special=k=>k==='den'||k==='elite';
 const pick=(arr,r)=>arr[Math.floor(r()*arr.length)];
 // Reconstruct both event formations from the saved site, never from the battle RNG.
 const legacyWaves=[60,70,80,90,100,100];
 function eventScale(wave){
   const k=wave-1;
   return .92+.046*k+.0011*k**1.39;
 }
 // Only already-started battles without a revision use the old difficulty.
 function encounter(route,n,meta,revision=2,legacy=false){
   if(revision!==1 && revision!==2)return null;
   const p=route.power,k=meta.kind,i=tier(p);
   if(!special(k)||i<0)return null;
   const random=FragmentPoints.random(meta.seed),den=k==='den',wave=(revision===1?legacyWaves:config.waves)[i];
   const scale=revision===1?Streak.scale(wave):eventScale(wave);
   const ids=den||random()<config.eliteStar?[pick(stars,random)]:[];
   let left=4-(ids.length?(legacy&&ids[0]===857?1:M[ids[0]].size):0);
   while(left>0){
     const id=pick(support.filter(id=>!ids.includes(id)&&M[id].size<=left),random);
     ids.push(id);left-=M[id].size;
   }
   const enemies=ids.map(species=>({species,lv:Math.min(99,Streak.level(wave)+Math.floor(random()*3)-1),scale}));
   return {kind:'wild',name:DungeonEvents.label(k),dungeonId:route.sourceId,floorNumber:n,enemies,
     observationHidden:true,dungeonEvent:revision===1?{kind:k,seed:meta.seed}:{kind:k,seed:meta.seed,tuningRev:2},seed:meta.seed};
 }
 const egg=(type,r)=>({kind:'egg',result:Eggs.roll(type,r)});
 function denPrize(p,r){
   // Keep the original drop draw so the type and contents keep their seed positions.
   if(!high(p)||r()>=config.drop)return null;
   const prize=egg(r()<config.chaos[tier(p)]?'chaos':'mystic',r);
    prize.result.denPlus=Fragments.nestPlus(p,'egg',r);
    return prize;
 }
 function eliteFallback(s,p,r){
   const i=tier(p);
   if(i<0||!Number.isSafeInteger(p)||p>config.cap)return null;
   const choose=table=>{
     let n=Math.floor(r()*Object.values(table).reduce((a,b)=>a+b,0));
     return Object.keys(table).find(k=>(n-=table[k])<0);
   };
   const type=choose(config.eliteSlots);
   if(type==='egg'){
     const result=Eggs.roll(choose(config.eliteEggs),r);
     if(!result)return null;
     if(r()<config.elitePlus)result.elitePlus=Fragments.nestPlus(p,'egg',r);
     return {kind:'egg',elite:true,result};
   }
   if(type==='salve'||type==='royalMeat')return {kind:'item',id:type,count:1};
   const special=type==='special'?Fragments.SPECIAL.filter(k=>Fragments.available(s,k.id)):[];
   const piece=pick(special.length?special:Fragments.NORMAL,r);
   const [lo,hi]=config.eliteBreak[i];
   const points=type==='breakthrough'?(lo+Math.floor(r()*(hi-lo+1)))*config.unit:44000+Math.floor(r()*8001);
   return {kind:'fragment',type:piece.id,points,rank:8,count:1};
 }
 function prize(random){
   let x=random()*100;
   const k=Object.keys(config.loot).find(k=>(x-=config.loot[k])<0)??'seed';
   if(k==='piece')return {kind:'fragment',type:pick(Fragments.NORMAL,random).id,points:44000+Math.floor(random()*8001),rank:8,count:1};
   if(k==='mystic'||k==='chaos')return egg(k,random);
   return {kind:'item',id:k==='seed'?'statSeed'+Math.floor(random()*6):k,count:1};
 }
 function extras(s,route,b,first){
   if(b.outcome!=='win'||b.kind!=='boss'||b.shadowChart||b.dungeonId!==route.sourceId||
      b.firstClear!==first||b.retunePaid||!high(route.power)||!route.record.claimed)return [];
   b.retunePaid=true;
   const i=tier(route.power),r=FragmentPoints.random(SessionRandom.fresh()),rewards=[];
   if(first)for(let j=0;j<config.fixed[i];j++)rewards.push(egg(i?'chaos':'mystic',r));
   for(let j=0;j<(first?config.slots[i]-2:1);j++)rewards.push(prize(r));
   if(r()<config.tuneRate)rewards.push({kind:'item',id:'fragmentTuning5',count:1});
   const messages=rewards.map(row=>Fragments.deliver(s,row));
   const bonus=StarOrb.extra(s,b,route);if(bonus)messages.push(bonus);
   return messages;
 }
 return Object.freeze({config,base,value,format,manage,recent,restore,lock,discard,refund,dismantle,quote,boost,
    unlocked,canRetune,balance,high,tier,gone,strength,extraKind,encounter,special,extras,denPrize,eliteFallback,stars,pool,support});
})();
