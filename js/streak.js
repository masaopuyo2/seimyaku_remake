// Arena challenge. Run identity and payment checkpoint live on the story.
// A wave has its own seed so resuming or changing the number of combat draws
// never rerolls an already drawn lineup or changes a future one.
window.Streak=(()=>{
  'use strict';
  const config=Object.freeze({
    start:Object.freeze([24,22,18,14,10,6,4,2]),
    late:Object.freeze([2.6,3.5,4.7,6.8,10.5,16.2,23.9,31.8]),
    firstStar:51,forcedStar:60,starRate:.10,repeatWeight:.24,
    cumulative:Object.freeze([0,1,2,3,4,5,8,13,20,30,50]),laterMedals:20
  });
  const count=v=>Number.isSafeInteger(v)&&v>=0;
  const uint=v=>count(v)&&v<4294967296;
  const level=n=>Math.min(99,32+Math.floor(.45*n));
  function scale(n){
    const k=n-1;
    return Math.min(1e9,(.92+.046*k+.0011*k**1.39)*(n%10===0?1.23:1));
  }
  function medals(wins){
    const ten=Math.floor(wins/10);
    return config.cumulative[Math.min(10,ten)]+Math.max(0,ten-10)*config.laterMedals;
  }
  function weights(n){
    const t=(n-1)/(n+48);
    return [...config.start.map((w,i)=>w+(config.late[i]-w)*t),12*Math.max(0,(n-29)/(n+48))];
  }
  // Match the original arena pool, including the 23 regular star contestants.
  // X and reward-only species must never enter from later roster expansions.
  const slots=id=>Companions.speciesSlots(id);
  const pools=[0,1,2,3,4].map(free=>OriginalRoutesData.arenaPools.map(ids=>
    ids.filter(id=>id<=1101 && slots(id)>0 && slots(id)<=Math.min(free,3))));
  function weighted(rows,weight,random){
    const w=rows.map(weight);
    let roll=random()*w.reduce((sum,value)=>sum+value,0);
    return rows.find((row,i)=>(roll-=w[i])<0) ?? rows.at(-1);
  }
  function enemies(n,random=Math.random,legacy=false){
    const squad=[], factors=weights(n);
    const star=n>=config.firstStar && (n===config.forcedStar || random()<config.starRate);
    const target=n<=4 && random()>=.36 ? 2 : 3;
    let free=4;
    while(free>0 && squad.length<target){
      const table=pools[free];
      const rank=star && !squad.length ? 9 :
        weighted([0,1,2,3,4,5,6,7,8].filter(k=>table[k].length && factors[k]>0),k=>factors[k],random);
      const id=weighted(table[rank],id=>squad.includes(id)?config.repeatWeight:1,random);
      squad.push(id);
      free-=legacy&&id===857?1:slots(id);
    }
    return squad.map(species=>({species,lv:Math.max(1,Math.min(99,level(n)+Math.floor(random()*3)-1)),scale:scale(n)}));
  }
  function waveSeed(seed,n){
    let x=(seed ^ Math.imul(n,0x9e3779b9) ^ Math.floor(n/4294967296))>>>0;
    x=Math.imul(x^(x>>>16),0x7feb352d);
    x=Math.imul(x^(x>>>15),0x846ca68b);
    return (x^(x>>>16))>>>0;
  }
  function wave(story,run,n,previous){
    const seed=waveSeed(run.seed,n), stream={rng:seed};
    const name=(n%10===0?'強化戦 · ':'')+'第 '+n+' 戦';
    const encounter={kind:'arena',name,streak:{id:run.id,n,seed},
      enemies:enemies(n,()=>BattleCore.randomDraw(stream))};
    return BattleCore.create(story,encounter,stream.rng,previous);
  }
  // Never enter a wave whose payout would exceed exact integer storage.
  const canCredit=(data,n)=>count(data.medals+medals(n)+StreakRewards.firstDue({streak:data},n));
  function start(story,seed=SessionRandom.fresh()){
    if(!StreakRewards.unlocked(story) || !uint(seed))return null;
    const data=StreakRewards.ensure(story),uids=Companions.activeParty(story).map(mon=>mon.uid);
    if(data.run || !uids.length || !count(data.serial+1) || !canCredit(data,1))return null;
    const run={id:data.serial+1,seed,wins:0,n:1,medals:0,uids};
    const battle=wave(story,run,1);
    if(!battle)return null;
    data.serial=run.id;
    data.run=run;
    return battle;
  }
  function validRun(run,data){
    return !!run && count(run.id) && run.id>0 && run.id===data.serial && uint(run.seed) &&
      count(run.wins) && run.wins<=data.best && run.medals===medals(run.wins) &&
      count(run.n) && run.n>0 && (run.n===run.wins || run.n===run.wins+1) && canCredit(data,run.n) &&
      Array.isArray(run.uids) && run.uids.length>0 && run.uids.length<=4 &&
      new Set(run.uids).size===run.uids.length && run.uids.every(uid=>count(uid)&&uid>0);
  }
  function matches(run,battle){
    return !!run && battle?.kind==='arena' && run.id===battle.streak?.id && run.n===battle.streak.n &&
      battle.streak.seed===waveSeed(run.seed,run.n);
  }
  function isCurrent(story,battle){
    const run=story?.streak?.run;
    return matches(run,battle) && run.n===run.wins+1;
  }
  function valid(story,battle){
    const data=story?.streak,run=data?.run;
    if(!validRun(run,data) || !matches(run,battle) || !StreakRewards.unlocked(story) ||
        ![null,'win','lose'].includes(battle.outcome) || (run.wins===run.n)!==(battle.outcome==='win') ||
        battle.arena!==undefined || battle.shadowChart!==undefined || battle.pendingItem!==undefined ||
        battle.dungeonEvent!==undefined || battle.dungeonId!==undefined || battle.training!==undefined ||
        battle.itemTurn!==0 || battle.observationHidden!==true || !Array.isArray(battle.allies) ||
        !Array.isArray(battle.enemies) || battle.allies.length!==run.uids.length ||
        battle.allies.some((u,i)=>!u || u.uid!==run.uids[i]) ||
        Companions.fitBattle(battle.allies).length!==run.uids.length)return false;
    const party=Companions.activeParty(story);
    const present=battle.allies.filter(unit=>story.difficultyId!=='iron' || unit.hp>0);
    const live=present.map(u=>story.roster.find(m=>m.uid===u.uid));
    if(live.some((m,i)=>!m || m.species!==present[i].species || m.lv!==present[i].lv))return false;
    const deployed=battle.allies.some(Companions.formerS)?Companions.fitFormation(live):live;
    if(party.length!==deployed.length || party.some((mon,i)=>mon.uid!==deployed[i].uid))return false;
    if(story.difficultyId==='iron' && battle.allies.some(u=>u.hp===0 &&
        !story.losses?.some(m=>m.uid===u.uid && m.species===u.species)))return false;
    const stream={rng:battle.streak.seed},expected=enemies(run.n,()=>BattleCore.randomDraw(stream),battle.enemies.some(Companions.formerS));
    return expected.length===battle.enemies.length && expected.every((entry,i)=>{
      const u=battle.enemies[i];
      return u?.species===entry.species && u.lv===entry.lv && u.key==='e'+i && !u.fled;
    });
  }
  function win(story,battle){
    if(battle?.outcome!=='win' || !isCurrent(story,battle))return false;
    const data=story.streak,run=data.run;
    run.wins=run.n;
    data.best=Math.max(data.best,run.wins);
    const before=run.medals;
    run.medals=medals(run.wins);
    if(run.wins%10===0){
      for(const ally of battle.allies){
        if(!ally.hp && story.difficultyId==='iron')continue;
        ally.hp=ally.stats.hp;ally.mp=ally.stats.mp;
      }
      battle.reward.push('強化戦突破！　仲間のHP・MPが全回復。','通常メダル ＋'+(run.medals-before)+'枚（精算時）');
    }
    StreakRewards.milestone(story,run.wins,battle);
    return true;
  }
  function next(story,battle){
    const run=story?.streak?.run;
    if(!matches(run,battle) || battle.outcome!=='win' || run.n!==run.wins ||
        !count(run.n+1) || !canCredit(story.streak,run.n+1))return null;
    const fresh=wave(story,run,run.n+1,battle.allies);
    if(fresh)run.n++;
    return fresh;
  }
  function settle(story,battle){
    const data=story?.streak,run=data?.run;
    if(!matches(run,battle) || ![null,'win','lose'].includes(battle.outcome) ||
        (run.wins===run.n)!==(battle.outcome==='win') || !count(data.medals+run.medals))return null;
    StreakRewards.finish(story);
    data.medals+=run.medals;
    data.run=null;
    return {id:run.id,wins:run.wins,medals:run.medals,best:data.best,total:data.medals,
      reason:battle.outcome==='lose'?'lose':battle.outcome==='win'?'cashout':'retire'};
  }
  return Object.freeze({config,level,scale,weights,medals,enemies,start,next,validRun,valid,isCurrent,win,settle});
})();
