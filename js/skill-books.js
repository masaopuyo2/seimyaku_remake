/* Install before building indexes or restoring a campaign. */
window.SkillBooks=(()=>{
  'use strict';
  const originals=new Set(Object.values(BattleData.SKILLS));
  const catalog=makeR46DungeonBooks(BattleData);
  catalog.install();
  const rules=makeR46BookRules(BattleData,catalog);
  const shop=makeR46Bookshop(BattleData,rules);
  shop.install();
  const limit=9999,allowed=new Set([...shop.stock.map(t=>t.id),...rules.all]);
  const isOriginal=tree=>originals.has(tree);
  // The bookseller's first lesson and the late arrival are independent.
  const empty=()=>({version:1,found:[],owned:{},pending:{},seen:false,introSeen:false});
  const found=story=>new Set(story.skillBooks?.found);
  const count=(story,id)=>allowed.has(id)?story.skillBooks?.owned?.[id]??0:0;
  const record=v=>v&&typeof v==='object'&&!Array.isArray(v);
  function restore(raw,roster){
    // Import existing active and archived schools once, never mint copies.
    const fromRoster=new Set();
    for(const m of roster)for(const row of [...m.skills,...m.reserveSkills??[]]){
      if(allowed.has(row.id))fromRoster.add(row.id);
    }
    if(raw===undefined){
      if([...fromRoster].some(id=>!isOriginal(BattleData.SKILLS[id])))return null;
      return {...empty(),found:[...fromRoster]};
    }
    if(!record(raw)||raw.version!==1||typeof raw.seen!=='boolean'||!Array.isArray(raw.found)||
       (raw.introSeen!==undefined&&typeof raw.introSeen!=='boolean')||
       raw.found.length>allowed.size||!record(raw.owned)||!record(raw.pending))return null;
    const seen=new Set(raw.found);
    if(seen.size!==raw.found.length||raw.found.some(id=>!allowed.has(id))||
       [...fromRoster].some(id=>!isOriginal(BattleData.SKILLS[id])&&!seen.has(id)))return null;
    for(const [id,n] of Object.entries(raw.owned)){
      if(!seen.has(id)||!Number.isSafeInteger(n)||n<1||n>limit)return null;
    }
    for(const [id,n] of Object.entries(raw.pending)){
      if(!seen.has(id)||raw.owned[id]!==limit||!Number.isSafeInteger(n)||n<1)return null;
    }
    return {version:1,found:[...seen],owned:{...raw.owned},pending:{...raw.pending},seen:raw.seen,introSeen:raw.introSeen===true};
  }
  function grant(story,id){
    if(!allowed.has(id)||!story.skillBooks)return null;
    const data=story.skillBooks,first=!data.found.includes(id),n=count(story,id);
    const pending=n>=limit;
    if(pending){
      const quantity=(data.pending[id]??0)+1;
      if(!Number.isSafeInteger(quantity))return null;
      data.pending[id]=quantity;
    }else data.owned[id]=n+1;
    if(first)data.found.push(id);
    return {id,first,pending};
  }
  function buy(story,id){
    if(!story.flags?.audienceComplete||!Number.isSafeInteger(story.gold))return false;
    const row=shop.items(story,s=>CampaignStory.surfaceComplete(s)).find(x=>x.id===id);
    if(!row||story.gold<row.gold||count(story,id)>=limit||!grant(story,id))return false;
    story.gold-=row.gold;
    return true;
  }
  function plan(mon,id){
    return mon?shop.learnPlan(mon,id,Companions.skillCapacity(BattleData.SPECIES[mon.species].size)):null;
  }
  function learn(story,uid,id,field){
    const n=count(story,id);
    if(!story.flags?.audienceComplete||n<1)return false;
    const mon=story.roster.find(m=>m.uid===uid),p=plan(mon,id);
    if(!p||p.field!==field)return false;
    const data=story.skillBooks;
    (mon[field]??=[]).push(p.row);
    if(data.pending[id]){
      if(!--data.pending[id])delete data.pending[id];
    }else if(n===1)delete data.owned[id];
    else data.owned[id]=n-1;
    return true;
  }
  return Object.freeze({catalog,rules,shop,isOriginal,empty,restore,limit,count,found,grant,buy,plan,learn});
})();
