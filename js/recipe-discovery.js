// R39-2. Never advance the battle, run or map generator to roll a knowledge reward.
window.RecipeDiscovery=(()=>{
  'use strict';
  const {RECIPES,SPECIES,ITEMS}=BattleData;
  const key=(a,b,c)=>[Math.min(a,b),Math.max(a,b),c].join(':');
  const book=new Map(RECIPES.filter(row=>!BattleData.SPECIES[row[2]].finalBook).map(row=>[key(...row),row]));
  const byChild=new Map();
  for(const [k,[,,child]] of book){
    if(!byChild.has(child))byChild.set(child,[]);
    byChild.get(child).push(k);
  }
  const rates=[.10,.07,.05,.02,.02,.02,.02,.01,.01,.005];
  // Restricted, unplaced SS/★ results. Existing X guardians are not new wild encounters.
  const chestOnly=new Set([844,1075,1076,1077,1078,1079,1080,1081,1082,1083,1084,1085,
    1086,1087,1088,1089,1090,1091,1093,1095,1096,1097,1098,1099]);
  // The original D–S pool also validates older checkpoints. Higher ranks
  // use ordinary special synthesis X species, never prizes or sealed recipes.
  const upperShadow=rank=>rank===8||rank===9;
  const hiddenSpecies=Object.values(SPECIES).filter(m=>m.specialOnly&&!m.scout&&(
    (m.id>=1057&&m.id<=1074) ||
    (upperShadow(m.rank)&&m.size===BattleData.SIZES.indexOf('X')&&byChild.has(m.id)&&
     !m.rewardOnly&&!m.finalBook&&!m.boss&&!m.trainingOnly)
  ));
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
    desc:'親がいなくてもG〜Aの特殊配合を1組発見。未加入の完成先を優先し、B・Aが出やすい。候補がなければ消費しない。'});
  ITEMS.recipeSecret=Object.freeze({kind:'recipeManual',name:'配合の秘伝書',icon:'▤',
    desc:'親がいなくてもS〜★の特殊配合を1組発見。冒険が進むと上位も対象に。未加入の完成先を優先し、候補がなければ消費しない。'});
  function stream(){
    const local={rng:SessionRandom.fresh()};
    return ()=>BattleCore.randomDraw(local);
  }

  function restore(raw){
    const found=new Set();
    if(Array.isArray(raw.discoveredSpecialRecipes))for(const s of raw.discoveredSpecialRecipes){
      if(typeof s!=='string'||s.length>14||!/^([1-9]\d{0,3}:){2}[1-9]\d{0,3}$/.test(s))continue;
      const k=key(...s.split(':').map(Number));
      if(book.has(k)||SpecialBreedingRecipes.archive(k))found.add(k);
    }
    return found.size?{discoveredSpecialRecipes:[...found]}:{};
  }
  // Earlier readers drop unknown recipe keys and clues during normalization.
  // Protect every new campaign write, including manual saves and JSON exports.
  function saveFormat(save){
    if(!save?.story)return 1;
    // R48-1 would restore the wallet but discard the account on its next save.
    if(Object.hasOwn(save.story,'bankGold'))return 30;
    // Readers through R47-10 would drop the wild marker or the egg's +.
    // Keep ordinary, untouched saves readable with their prior revision.
    const nursery=save.story.eggs;
    if(save.mine?.rewardRule===1 || save.battle?.rewardRule===1 ||
       save.story.fragments?.pending?.some(p=>p.elite===true) ||
       [nursery?.walking,nursery?.waiting,nursery?.notices].some(rows=>rows?.some(e=>e.elitePlus!==undefined)))return 29;
    if(save.story.r47)return 28; // R46 drops the episode checkpoint and replay party.
    // R46-23 cannot resume a new ruleset or validate new orb pairings involving 825.
    if(save.battle?.starRules===24 || save.story.roster?.some(m=>m.awakened &&
        (m.species===825||m.awakened.donor===825)))return 27;
    // R46-21 already uses 25 and cannot load the expanded star boss pool.
    if(save.story.fragments?.routes?.some(Fragments.hasAddedStarBoss))return 26;
    // The old client cannot validate L skill capacity, traits or seeded enemy formations.
    if(save.story.roster?.some(m=>m.species===857&&m.skills?.length>4) ||
       save.mine?.caveRoll?.ids?.[0]===857 ||
       [save.battle?.allies,save.battle?.enemies].some(side=>side?.some(u=>u.species===857&&!Companions.formerS(u))))return 25;
    // Earlier readers discard unhatched X results and cannot validate revised offers.
    const eggs=save.story.eggs,chart=save.story.fragments;
    const giant=row=>row?.type==='chaos'&&BattleData.SPECIES[row.species]?.size===BattleData.SIZES.indexOf('X');
    const revised=r=>r?.kind==='egg'&&giant(r.result);
    if([eggs?.walking,eggs?.waiting,eggs?.notices].some(rows=>rows?.some(giant))||
       chart?.routes?.some(c=>c.rewards?.some(revised))||chart?.pending?.some(revised)||
       Object.values(save.mine?.floorEvents||{}).some(e=>e?.stall?.eggRev!==undefined))return 24;
    // A pre-update client cannot interpret this cached action in battle.
    if(save.battle?.allies?.some(u=>u.perks?.includes('r7u03Rebirth')))return 23;
    // Protect records that depend on the expanded inventory or expedition rules.
    const s=save.story,fr=s.fragments;
    if(save.mine?.grandMarket||save.mine?.eldora||fr?.anomalyEntered||
       fr?.pieces?.some(p=>p.type==='eldora')||fr?.routes?.some(c=>c.types?.includes('eldora'))||
       Object.keys(s.weapons||{}).some(id=>s.weapons[id]&&BattleData.WEAPONS[id]?.grand)||
       s.roster?.some(m=>BattleData.WEAPONS[m.weapon]?.grand))return 22;
    // Older clients cannot resume an enhanced X fight or validate HP above the old cap.
    const b=save.battle;
    // R46-7 still understands native S stats, but not an orb-upgraded battle
    // or HP above the former cap on an awakened A or lower X.
    if(b?.allies.some(u=>u.xAwakened))return 21;
    if(save.story.roster?.some(m=>m.awakened && Companions.speciesSlots(m.species)===4 &&
        Companions.xTier(m.species)<2 && m.hp>Companions.battleStats(m,1,false).hp))return 21;
    if(b && [...b.allies,...b.enemies].some(u=>u.xRanked && Companions.xTier(u.species)))return 20;
    if(save.story.roster?.some(m=>Companions.xTier(m.species)>=2 &&
        m.hp>Companions.battleStats(m,1,false).hp))return 20;
    return 19;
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
      if(rank>cap || source!=='chest' && source!=='manual' && chestOnly.has(c))return false;
      if(!ids && (rank===8&&!story.surfaceCleared || rank===9&&!story.reverseCleared))return false;
      return source==='manual' || rank<7 || (own.has(a)||own.has(b)) && parentKnown(a) && parentKnown(b);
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
  // The two current books reveal a whole recipe. Recorded parent-only clues
  // remain eligible until the result is learned. Rank-limited legacy books
  // and non-book rewards keep their existing pool and draw rules.
  function manualChoices(s,id){
    const ancient=id==='recipeAncient';
    const eligible=pool(s,'manual',ancient ? secretRank-1 : BattleData.RANKS.length-1);
    const owned=Observation.ownedIds(s);
    const groups=[[],[],[]];
    for(const k of eligible){
      const [a,b,c]=book.get(k);
      if(!ancient && SPECIES[c].rank<secretRank)continue;
      const priority=!owned.has(c) ? 0 : (!owned.has(a)||!owned.has(b)) ? 1 : 2;
      groups[priority].push(k);
    }
    return groups.find(group=>group.length) ?? [];
  }
  function readManual(s,id,preview=false){
    const index=oldManuals.indexOf(id),count=s?.bag?.[id];
    if((index<0&&!newManuals.includes(id))||!Number.isSafeInteger(count)||count<1)
      return {ok:false,message:'道具の所持数を確認してください。'};
    const choices=index>=0 ? pool(s,'chest',secretRank+index) : manualChoices(s,id);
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
    return chart&&!chart.tutorial&&chart.rank>=3&&chart.rank<=9 ?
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
    const route=FragmentDungeon.forRecord(chart,s);
    if(!route)return null;
    const b=BattleCore.create(s,{kind:'boss',name:'謎の巨大な気配',firstClear:false,
      dungeonId:route.sourceId,floorNumber:chart.floors,
      enemies:[route.engine.shadowEnemy(id)]},SessionRandom.fresh());
    if(b)b.shadowChart=chart.id;
    return b;
  }
  function validShadow(s,b){
    const c=Fragments.find(s,b.shadowChart);
    if(!c?.claimed||b.kind!=='boss'||b.firstClear!==false||b.dungeonEvent||
       b.shadowOffer!==undefined||b.enemies?.length!==1||!giants(c).includes(b.enemies[0]?.species))return false;
    if(b.dungeonId===undefined)return !upperShadow(c.rank)&&b.enemies[0].lv===c.level;
    const route=FragmentDungeon.forRecord(c,s);
    return !!route&&b.dungeonId===route.sourceId&&b.floorNumber===c.floors&&
      b.enemies[0].lv===route.engine.shadowEnemy(b.enemies[0].species).lv;
  }
  function validCheckpoint(save,s){
    const b=save.battle;
    if(!b)return true;
    const eliteWin=save.mine?.rewardRule===1&&b.dungeonEvent?.kind==='elite'&&b.outcome==='win';
    if((eliteWin || b.elitePrize!==undefined || b.bookChecked!==undefined || b.bookPrize!==undefined) &&
       !BookVoyage.validReceipt(s,save.mine,b))return false;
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
  // R46-23. Freeze the whole prize, including its actual quality/egg, before
  // delivery. The altar can then retry the same object without another draw.
  function shadowPiece(s,profile,r,high,special=false){
    const power=profile.fragmentPoints;
    const unlocked=special && Retune.canRetune(s) &&
      Fragments.SPECIAL.every(t=>Fragments.available(s,t.id));
    const type=unlocked ? pick(Fragments.SPECIAL,r).id :
      Fragments.dropType(profile.theme,r,s,power,false,high);
    const [a,z]=Fragments.qualityBand(profile,false);
    const lo=(high?Math.ceil((a+z)/2):a)*FragmentPoints.unit;
    const points=lo+Math.floor(r()*(z*FragmentPoints.unit-lo+1));
    return {kind:'fragment',type,rank:Fragments.rewardRank(profile),points,count:1};
  }
  function shadowLoot(s,profile,ticket,r){
    const item=(id,count=1)=>({kind:'item',id,count});
    const seeds=count=>item('statSeed'+Math.floor(r()*6),count);
    const egg=type=>({kind:'egg',result:Eggs.roll(type,r)});
    const rewards=[ticket<30?seeds(3):ticket<45?item('royalMeat',3):
      ticket<60?item('fragmentTuning3'):ticket<70?item('fragmentTuning4'):
      ticket<90?shadowPiece(s,profile,r,false):egg('mystic')];
    if(profile.fragmentPoints>=110*FragmentPoints.unit){
      const high=Math.floor(r()*100);
      rewards.push(high<30?shadowPiece(s,profile,r,true):high<55?egg('chaos'):
        high<75?seeds(5):high<90?item('fragmentTuning5'):high<98?shadowPiece(s,profile,r,true,true):
        item(high===98?'starOrb':'transcendentElixir'));
    }
    return rewards;
  }
  function deliverShadow(s,reward){
    if(reward.kind!=='item'){
      const receipt=Fragments.deliver(s,reward);
      return receipt.replace(/（受取待ち）$|$/,note=>' ×1'+note);
    }
    if(reward.id==='starOrb')return StarOrb.give(s);
    const {id,count}=reward;
    const paid=Math.min(count,9999-(s.bag[id]||0));
    if(paid)Fragments.deliver(s,{kind:'item',id,count:paid});
    if(paid<count)Fragments.state(s).pending.push({kind:'item',id,count:count-paid});
    return ITEMS[id].name+' ×'+count+(paid<count?'（うち'+(count-paid)+'個は受取待ち）':'');
  }
  function loot(s,b,r,run,chart){
    const route=FragmentDungeon.forRecord(chart,s);
    const power=run?.dungeonId===chart.id && run.fragmentPower===route.power ?
      run.fragmentPower : route.power;
    const profile={...route.definition,fragmentPoints:power};
    // Keep the recipe stream at its R46-22 position, even when an egg or
    // extra slot needs more rolls. Never advance battle or expedition RNG.
    const x=r();
    const salt=x<.30 || (x>=.70 && x<.85) ? r() : 0;
    const random=FragmentPoints.random(FragmentPoints.hash(['shadow-loot',x,salt,b.rng,chart.seed]));
    const prizes=shadowLoot(s,profile,Math.floor(x*100),random);
    if(prizes.length===2 && prizes[0].kind==='item' && prizes[0].id===prizes[1].id){
      prizes[0].count+=prizes.pop().count;
    }
    for(const reward of prizes)b.reward.push(deliverShadow(s,reward));
  }
  function victory(s,b,wave,r=stream(),run=null){
    if(b.outcome!=='win'||b.recipeSettled||b.kind==='training'||b.kind==='boss'&&!b.shadowChart)return '';
    const hidden=!!b.shadowChart;
    if(hidden&&(!validShadow(s,b)||b.enemies[0].hp!==0||b.enemies[0].fled))return '';
    b.recipeSettled=true;
    const rounds=wave>1&&Array.isArray(b.recipeRounds)?b.recipeRounds.slice(0,wave-1):[];
    rounds.push([...new Set(b.enemies.filter(e=>e.hp===0&&!e.fled).map(e=>e.species))]);
    // Only settle completed streaks. No interim draws and no rewards for losing a later wave.
    if(wave&&wave<3){b.recipeRounds=rounds;return '';}
    delete b.recipeRounds;
    if(hidden&&rounds[0].length){
      const chart=Fragments.find(s,b.shadowChart),grade=chart.rank;
      // Guaranteed prizes use the existing overflow queue and no extra draw.
      if(upperShadow(grade)){
        b.reward.push(Fragments.deliver(s,{kind:'item',id:'recipeSecret',count:1}));
        if(grade===9)b.reward.push(Fragments.deliver(s,{kind:'item',id:'mirror',count:1}));
      }
      loot(s,b,r,run,chart);
      if(run?.bookVoyage===1){
        const prize=BookVoyage.drop(s,run,b,{source:'shadow',grade});
        if(prize)b.reward.push(prize.text);
      }
    }
    const boost=hidden?0:Fragments.effects(FragmentDungeon.forBattleId(s,b.dungeonId)).seiki||0;
    if(boost&&rounds.some(group=>group.length)&&r()<.06*boost){
      const rank=Math.max(...rounds.flat().map(i=>SPECIES[i].rank));
      b.reward.push(Fragments.deliver(s,{kind:'item',id:rank<3?'recipeClueLow':rank<6?'recipeClueMid':'recipeClueHigh',count:1}));
    }
    let count=0;
    for(const group of rounds){
      const ids=new Set(group);
      const list=pool(s,'battle',9,ids);
      const won=[...ids].filter(i=>list.some(k=>book.get(k)[2]===i)&&r()<(hidden ? .20 : rates[SPECIES[i].rank]*(1+boost)));
      if(won.length){
        const id=pick(won,r);
        if(award(s,list.filter(k=>book.get(k)[2]===id),r))count++;
      }
    }
    return count>1?'新しい特殊配合レシピを'+count+'組発見！':count?notice:'';
  }
  return Object.freeze({restore,needsProtection,saveFormat,pool,chest,readManual,repeat,victory,openShadow,validShadow,validCheckpoint,giants});
})();
