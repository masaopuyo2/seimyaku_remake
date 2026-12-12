// R39-2. Never advance the battle, run or map generator to roll a knowledge reward.
window.RecipeDiscovery=(()=>{
  'use strict';
  const {RECIPES,SPECIES,ITEMS}=BattleData;
  const key=(a,b,c)=>[Math.min(a,b),Math.max(a,b),c].join(':');
  const book=new Map(RECIPES.map(row=>[key(...row),row]));
  const byChild=new Map();
  for(const [k,[,,child]] of book){
    if(!byChild.has(child))byChild.set(child,[]);
    byChild.get(child).push(k);
  }
  const rates=[.10,.07,.05,.02,.02,.02,.02,.01,.01,.005];
  // Restricted, unplaced SS/★ results. Existing X guardians are not new wild encounters.
  const chestOnly=new Set([844,1075,1076,1077,1078,1079,1080,1081,1082,1083,1084,1085,
    1086,1087,1088,1089,1090,1091,1093,1095,1096,1097,1098,1099]);
  const hiddenSpecies=Object.values(SPECIES).filter(m=>m.id>=1057&&m.id<=1074&&m.specialOnly&&!m.scout);
  const pick=(a,r)=>a[Math.floor(r()*a.length)];
  const notice='新しい特殊配合レシピを発見！　配合の手引きに記録した。';
  function stream(){
    const local={rng:SessionRandom.fresh()};
    return ()=>BattleCore.randomDraw(local);
  }

  function restore(raw){
    const found=new Set();
    if(Array.isArray(raw.discoveredSpecialRecipes))for(const s of raw.discoveredSpecialRecipes){
      if(typeof s!=='string'||s.length>14||!/^([1-9]\d{0,3}:){2}[1-9]\d{0,3}$/.test(s))continue;
      const k=key(...s.split(':').map(Number));
      if(book.has(k))found.add(k);
    }
    return found.size?{discoveredSpecialRecipes:[...found]}:{};
  }
  function needsProtection(save){
    const b=save?.battle;
    return !!(save?.story?.discoveredSpecialRecipes?.length || b?.shadowChart || b?.shadowOffer || b?.recipeRounds);
  }
  function pool(story,source,cap=9,ids=null){
    const available=ids?[...ids].flatMap(id=>byChild.get(id)??[]):[...book.keys()];
    if(!available.length)return [];
    const known=SpecialBreedingRecipes.completedRecipes(story);
    for(const k of story.discoveredSpecialRecipes??[])known.add(k);
    const own=new Set([...(story.owned??[]),...(story.roster??[]).map(x=>x.species)]);
    const seen=new Set([...(story.observed??[]),...own]);
    const parentKnown=id=>SPECIES[id].rank===9?own.has(id):seen.has(id);
    return available.filter(k=>{
      if(known.has(k))return false;
      const [a,b,c]=book.get(k),rank=SPECIES[c].rank;
      if(rank>cap || source!=='chest' && chestOnly.has(c))return false;
      if(!ids && (rank===8&&!story.surfaceCleared || rank===9&&!story.reverseCleared))return false;
      return rank<7 || (own.has(a)||own.has(b)) && parentKnown(a) && parentKnown(b);
    });
  }
  function award(s,choices,r){
    if(!choices.length)return '';
    const k=pick(choices,r);
    if(s.discoveredSpecialRecipes?.includes(k))return '';
    (s.discoveredSpecialRecipes??=[]).push(k);
    return notice;
  }
  function chest(s,profile,upper,r=stream()){
    if(profile.fragmentTutorial)return '';
    const frag=Number.isInteger(profile.fragmentRank);
    const rate=frag ? (upper ? .25 : .05) : (upper ? .10 : .01);
    if(r()>=rate)return '';
    const cap=frag ? profile.fragmentRank : Fragments.rewardRank(profile);
    return award(s,pool(s,'chest',cap),r);
  }
  function giants(chart){
    return chart&&!chart.tutorial&&chart.rank>=3&&chart.rank<=7 ?
      hiddenSpecies.filter(m=>m.rank===chart.rank&&m.element===chart.element).map(m=>m.id):[];
  }
  // Called before claim. The offered species is part of the winning checkpoint.
  function repeat(s,b,chart,r=stream()){
    if(!chart?.claimed||chart.tutorial||b.firstClear!==false||b.kind!=='boss'||
       b.outcome!=='win'||b.shadowChart||b.recipeSettled)return '';
    b.recipeSettled=true;
    const xs=giants(chart);
    if(xs.length&&r()<.05)b.shadowOffer=pick(xs,r);
    return r()<.02?award(s,pool(s,'repeat',chart.rank),r):'';
  }
  function openShadow(s,chart,id){
    if(!chart?.claimed||!giants(chart).includes(id))return null;
    const b=BattleCore.create(s,{kind:'boss',name:'謎の巨大な気配',firstClear:false,
      enemies:[{species:id,lv:chart.level,scale:1}]},SessionRandom.fresh());
    if(b)b.shadowChart=chart.id;
    return b;
  }
  function validShadow(s,b){
    const c=Fragments.find(s,b.shadowChart);
    return !!c?.claimed&&b.kind==='boss'&&b.firstClear===false&&b.dungeonId===undefined&&
      !b.dungeonEvent&&b.shadowOffer===undefined&&b.enemies?.length===1&&
      giants(c).includes(b.enemies[0]?.species)&&b.enemies[0].lv===c.level;
  }
  function validCheckpoint(save,s){
    const b=save.battle;
    if(!b)return true;
    if(b.recipeSettled!==undefined&&(b.recipeSettled!==true||b.outcome!=='win'))return false;
    if(b.shadowChart!==undefined&&(save.world.area!=='town'||!validShadow(s,b)))return false;
    if(b.shadowOffer!==undefined){
      const chart=Fragments.find(s,save.mine?.dungeonId);
      if(b.kind!=='boss'||!b.recipeSettled||b.firstClear!==false||!chart?.claimed||
        !giants(chart).includes(b.shadowOffer))return false;
    }
    if(b.recipeRounds!==undefined){
      const wave=b.kind==='arena'?b.arena?.wave:b.dungeonEvent?.kind==='ancient'?b.dungeonEvent.wave:0;
      if(!wave||!Array.isArray(b.recipeRounds)||b.recipeRounds.length>Math.min(2,wave-1+Number(b.outcome==='win')))return false;
      const validId=id=>Number.isInteger(id)&&SPECIES[id]&&!SPECIES[id].trainingOnly&&
        SPECIES[id].rank<=(b.kind==='arena'?7:8)&&SPECIES[id].size<=3;
      if(!b.recipeRounds.every(ids=>Array.isArray(ids)&&ids.length<=4&&new Set(ids).size===ids.length&&
        ids.every(validId)&&ids.reduce((sum,id)=>sum+Companions.speciesSlots(id),0)<=Companions.CAPACITY))return false;
    }
    return true;
  }
  function loot(s,b,r){
    const x=r();
    if(x>=.95)return;
    if(x>=.70&&x<.85){
      const type=pick(Fragments.TYPES,r);
      const piece=Fragments.gain(s,type.id,7);
      const reward={kind:'fragment',type:type.id,rank:7,count:1};
      if(!piece)Fragments.state(s).pending.push(reward);
      b.reward.push(Fragments.rewardName(reward)+(piece?'':'（受取待ち）'));
      return;
    }
    const id=x<.30?'statSeed'+Math.floor(r()*6):x<.50?'royalMeat':x<.70?'fragmentTuning3':'fragmentTuning4';
    const total=x<.30?3:1,held=s.bag[id]??0,n=Math.max(0,Math.min(9999-held,total));
    if(n)s.bag[id]=held+n;
    if(n<total)Fragments.state(s).pending.push({kind:'item',id,count:total-n});
    b.reward.push(ITEMS[id].name+' ×'+total+(n<total?'（うち'+(total-n)+'個は受取待ち）':''));
  }
  function victory(s,b,wave,r=stream()){
    if(b.outcome!=='win'||b.recipeSettled||b.kind==='training'||b.kind==='boss'&&!b.shadowChart)return '';
    const hidden=!!b.shadowChart;
    if(hidden&&!validShadow(s,b))return '';
    b.recipeSettled=true;
    const rounds=wave>1&&Array.isArray(b.recipeRounds)?b.recipeRounds.slice(0,wave-1):[];
    rounds.push([...new Set(b.enemies.filter(e=>e.hp===0&&!e.fled).map(e=>e.species))]);
    // Only settle completed streaks. No interim draws and no rewards for losing a later wave.
    if(wave&&wave<3){b.recipeRounds=rounds;return '';}
    delete b.recipeRounds;
    if(hidden&&rounds[0].length)loot(s,b,r);
    let count=0;
    for(const group of rounds){
      const ids=new Set(group);
      const list=pool(s,'battle',9,ids);
      const won=[...ids].filter(i=>list.some(k=>book.get(k)[2]===i)&&r()<(hidden ? .20 : rates[SPECIES[i].rank]));
      if(won.length){
        const id=pick(won,r);
        if(award(s,list.filter(k=>book.get(k)[2]===id),r))count++;
      }
    }
    return count>1?'新しい特殊配合レシピを'+count+'組発見！':count?notice:'';
  }
  return Object.freeze({restore,needsProtection,pool,chest,repeat,victory,openShadow,validShadow,validCheckpoint,giants});
})();
