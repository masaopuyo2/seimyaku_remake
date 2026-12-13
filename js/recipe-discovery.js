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
  // Retain the rank caps of books already held, or waiting at the altar, in R39-2b.
  const secretRank=BattleData.RANKS.indexOf('S');
  const oldManuals=BattleData.RANKS.slice(secretRank).map((rank,index)=>{
    const cap=secretRank+index;
    const id='recipeManual'+cap;
    ITEMS[id]=Object.freeze({kind:'recipeManual',name:'配合の秘伝書（'+rank+'）',icon:'▤',
      desc:rank+'ランクまでの特殊配合を1組発見する。候補がない時は消費しない。'});
    return id;
  });
  const newManuals=['recipeAncient','recipeSecret'];
  ITEMS.recipeAncient=Object.freeze({kind:'recipeManual',name:'配合の古文書',icon:'▤',
    desc:'G〜Aランクの特殊配合を1組発見する。B・Aが出やすい。候補がない時は消費しない。'});
  ITEMS.recipeSecret=Object.freeze({kind:'recipeManual',name:'配合の秘伝書',icon:'▤',
    desc:'S〜★ランクの特殊配合を1組発見する。候補がない時は消費しない。'});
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
  const newSkill=id=>typeof id==='string' && id.startsWith('r7');
  const hasNewSchool=rows=>Array.isArray(rows) && rows.some(row=>newSkill(row?.id));
  const hasNewMoves=team=>Array.isArray(team) && team.some(unit=>
    Array.isArray(unit?.perks) && unit.perks.some(newSkill));
  const grandStoneReward=row=>row?.kind==='item' && row.id==='grandRevivalStone';
  function saveFormat(save){
    const b=save?.battle,story=save?.story;
    // An old reader would reject a campaign or star road with event records.
    if(save?.mine?.eventPolicy===5)return 9;
    if(story?.fragments?.pending?.length && !Fragments.unlocked(story))return 9;
    // Do not allow a reader unaware of streaks to discard receipts or the run.
    if(story?.streak!==undefined || b?.streak!==undefined)return 8;
    // R39-7 rejects unknown bag keys even at zero, and drops an unknown battle draft.
    if(Object.hasOwn(story?.bag??{},'grandRevivalStone') || b?.pendingItem?.id==='grandRevivalStone' ||
       story?.fragments?.pending?.some(grandStoneReward) ||
       story?.fragments?.routes?.some(route=>route?.rewards?.some(grandStoneReward)))return 7;
    // History can outlive both parents and the child. A battle snapshot may
    // also retain a fallen member's moves after an iron-mode loss.
    if ((Array.isArray(story?.breedingHistory) && story.breedingHistory.some(row=>row?.skillTransfer?.version===2)) ||
        (Array.isArray(story?.roster) && story.roster.some(mon=>hasNewSchool(mon?.skills) || hasNewSchool(mon?.reserveSkills))) ||
        hasNewMoves(b?.allies) || hasNewMoves(b?.enemies)) return 6;
    // The roster resolves traits from species. Only a battle checkpoint
    // needs a reader that understands the new, already assigned traits.
    if(b && [b.allies,b.enemies].some(team=>Array.isArray(team) && team.some(unit=>
      Array.isArray(unit?.traits) && unit.traits.some(id=>typeof id==='string' && id.startsWith('r6_')))))return 5;
    const hasBook=ids=>ids.some(id=>Object.hasOwn(story?.bag??{},id)) ||
      story?.fragments?.pending?.some(entry=>entry.kind==='item' && ids.includes(entry.id));
    if(hasBook(newManuals))return 4;
    if(hasBook(oldManuals))return 3;
    return story?.discoveredSpecialRecipes?.length || b?.shadowChart || b?.shadowOffer || b?.recipeRounds ? 2 : 1;
  }
  const needsProtection=save=>saveFormat(save)>1;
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
    const roll=r();
    const cap=frag ? profile.fragmentRank : Fragments.rewardRank(profile);
    let id;
    if(upper){
      // Campaign routes start at 星脈の果て. One draw, at most one book.
      const high=frag ? cap>=secretRank : !!CampaignDungeons.get(profile.routeId??profile.key);
      if(roll<(frag ? .25 : .10))id=high?'recipeSecret':'recipeAncient';
      else if(high && roll<(frag ? .35 : .15))id='recipeAncient';
    }else if(roll<(frag ? .05 : .01)){
      id=Object.keys(RecipeClueItems).find(key=>{
        const band=RecipeClueItems[key];
        return band.minRank<=cap && cap<=band.maxRank;
      });
    }
    if(!id)return '';
    const name=ITEMS[id].name,count=s.bag[id]??0;
    if(count>=9999){
      // Only master prizes may queue before the altar opens.
      if(!Fragments.unlocked(s))return '「'+name+'」は所持上限で入手できなかった。';
      Fragments.state(s).pending.push({kind:'item',id,count:1});
      return '「'+name+'」は調律台で受取待ち。';
    }
    s.bag[id]=count+1;
    return '「'+name+'」を手に入れた！';
  }
  function readManual(s,id,preview=false){
    const index=oldManuals.indexOf(id),count=s?.bag?.[id];
    if((index<0&&!newManuals.includes(id))||!Number.isSafeInteger(count)||count<1)
      return {ok:false,message:'道具の所持数を確認してください。'};
    const cap=index>=0 ? secretRank+index : id==='recipeAncient' ? secretRank-1 : BattleData.RANKS.length-1;
    const eligible=pool(s,'chest',cap);
    const choices=id==='recipeSecret' ? eligible.filter(k=>SPECIES[book.get(k)[2]].rank>=secretRank) : eligible;
    if(!choices.length)return {ok:false,message:'今は発見できるレシピがありません。'};
    if(preview)return {ok:true};
    // One extra ticket per eligible B/A recipe, never an extra reward or RNG draw.
    const tickets=id==='recipeAncient' ? choices.concat(choices.filter(k=>
      SPECIES[book.get(k)[2]].rank>=BattleData.RANKS.indexOf('B'))) : choices;
    if(!award(s,tickets,stream()))return {ok:false,message:'今は発見できるレシピがありません。'};
    if(count===1)delete s.bag[id];else s.bag[id]--;
    const [a,b,child]=book.get(s.discoveredSpecialRecipes[s.discoveredSpecialRecipes.length-1]);
    return {ok:true,message:'新しい特殊配合レシピを発見！　'+SPECIES[a].name+' × '+SPECIES[b].name+' → '+SPECIES[child].name};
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
      dungeonId:FragmentDungeon.forRecord(chart).sourceId,floorNumber:chart.floors,
      enemies:[{species:id,lv:chart.level,scale:1}]},SessionRandom.fresh());
    if(b)b.shadowChart=chart.id;
    return b;
  }
  function validShadow(s,b){
    const c=Fragments.find(s,b.shadowChart);
    return !!c?.claimed&&b.kind==='boss'&&b.firstClear===false&&
      (b.dungeonId===undefined || (b.dungeonId===FragmentDungeon.forRecord(c).sourceId&&b.floorNumber===c.floors))&&
      !b.dungeonEvent&&b.shadowOffer===undefined&&b.enemies?.length===1&&
      giants(c).includes(b.enemies[0]?.species)&&b.enemies[0].lv===c.level;
  }
  function validCheckpoint(save,s){
    const b=save.battle;
    if(!b)return true;
    if(b.recipeSettled!==undefined&&(b.recipeSettled!==true||b.outcome!=='win'))return false;
    if(b.shadowChart!==undefined){
      // Only legacy R39-2 checkpoints have no dungeon ID and start in town.
      if(!validShadow(s,b))return false;
      if(b.dungeonId===undefined){
        if(save.world.area!=='town')return false;
      }else if(save.world.area!=='mine'||save.mine?.dungeonId!==b.shadowChart||save.world.floorNumber!==b.floorNumber)return false;
    }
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
  return Object.freeze({restore,needsProtection,saveFormat,pool,chest,readManual,repeat,victory,openShadow,validShadow,validCheckpoint,giants});
})();
