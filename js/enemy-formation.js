// Pick a complete formation from the residents of the current habitat.
window.EnemyFormation = (() => {
  'use strict';

  const {SPECIES}=BattleData;
  const {CAPACITY,speciesSlots}=Companions;
  const shapes=[[1,1,1,1],[2,1,1],[2,2],[3,1],[4]];

  function weighted(rows,measure,random) {
    const weights=rows.map(measure);
    let position=random()*weights.reduce((sum,weight)=>sum+weight,0);
    return rows.find((_,index)=>(position-=weights[index])<0) ?? rows.at(-1);
  }

  function openCosts(shape,anchors) {
    const costs=[...shape];
    for(const species of anchors){
      const index=costs.indexOf(speciesSlots(species));
      if(index<0)return null;
      costs.splice(index,1);
    }
    return costs;
  }

  function stockedBySize(pool,rankWeights) {
    const stock=Array.from({length:CAPACITY+1},()=>[]);
    for(const species of pool) {
      const size=speciesSlots(species);
      if(size!==null && (!rankWeights || rankWeights[SPECIES[species].rank]>0))stock[size].push(species);
    }
    return stock;
  }

  const openShapes=(stock,anchors)=>shapes.map(shape=>openCosts(shape,anchors))
    .filter(costs=>costs && costs.every(size=>stock[size].length));

  function fallbackCosts(stock,anchors) {
    // Older imported fragment records may contain only size-three monsters.
    // Keep the largest resident when its recorded habitat cannot fill four.
    const largest=stock.reduce((last,bucket,size)=>bucket.length?size:last,0);
    return anchors.length ? [] : [largest];
  }

  function candidates(pool,{anchors=[],rankWeights=null}={}) {
    const stock=stockedBySize(pool,rankWeights);
    const options=openShapes(stock,anchors);
    const costs=options.length ? options.flat() : fallbackCosts(stock,anchors);
    return [...new Set([...anchors,...[...new Set(costs)].flatMap(size=>stock[size])])];
  }

  function build(pool,random,{anchors=[],rankWeights=null,element=null}={}) {
    const stock=stockedBySize(pool,rankWeights);
    const options=openShapes(stock,anchors);
    const group=options.length===1 ? options[0] : options[Math.floor(random()*options.length)];
    const costs=group ?? fallbackCosts(stock,anchors);
    const chosen=[...anchors];
    for(const size of costs){
      const members=stock[size];
      if(!members?.length)break;
      const rank=rankWeights && weighted([...new Set(members.map(id=>SPECIES[id].rank))],
        i=>rankWeights[i],random);
      const candidates=rankWeights ? members.filter(id=>SPECIES[id].rank===rank) : members;
      const species=weighted(candidates,id=>affinity(id,element)*repeat(chosen.includes(id)),random);
      chosen.push(species);
    }
    return chosen;
  }

  // Symmetric species have equal inclusion probabilities. Accumulate expected
  // distinct draws in each class, branching on repeats rather than enumerating IDs.
  const affinity=(id,element)=>typeof element==='function'?element(id):element===SPECIES[id].element?2.25:1;
  const repeat=seen=>seen?.24:1;
  const add=(map,id,p)=>{if(p>0)map.set(id,(map.get(id)||0)+p)};
  function mix(branches){
    const out=new Map();
    for(const [mass,table] of branches)if(mass>0)for(const [id,p] of table)add(out,id,p*mass);
    return out;
  }
  function draws(pool,{rankWeights,element=null,anchors=[],costs,slots=0,count=0,sizeOf=speciesSlots}){
    const groups=new Map(),multiplicity=new Map(),out=new Map(anchors.map(id=>[id,1]));
    for(const id of pool)multiplicity.set(id,(multiplicity.get(id)||0)+1);
    for(const [id,n] of multiplicity){
      const rank=rankWeights?SPECIES[id].rank:0,size=sizeOf(id),w=n*affinity(id,element),forced=out.has(id);
      if(!size||rankWeights&&!(rankWeights[rank]>0))continue;
      const key=[size,rank,w,forced].join('/');
      if(!groups.has(key))groups.set(key,{size,rank,w,ids:[],seen:0,expected:0});
      const group=groups.get(key);group.ids.push(id);if(forced)group.seen++;
    }
    function visit(i,free,mass){
      if(!mass || (costs?i>=costs.length:i>=count||free<=0))return;
      const available=[],totals=new Map();
      for(const g of groups.values()){
        if(costs?g.size!==costs[i]:g.size>free)continue;
        available.push(g);
        add(totals,g.rank,g.w*(g.ids.length-g.seen+repeat(true)*g.seen));
      }
      let sum=0;
      for(const rank of totals.keys())sum+=rankWeights?rankWeights[rank]:1;
      if(!sum)return;
      for(const g of available){
        const unit=mass*(rankWeights?rankWeights[g.rank]:1)/sum*g.w/totals.get(g.rank);
        if(g.seen)visit(i+1,free-g.size,unit*g.seen*repeat(true));
        const fresh=unit*(g.ids.length-g.seen);
        if(fresh){
          g.expected+=fresh;g.seen++;
          visit(i+1,free-g.size,fresh);g.seen--;
        }
      }
    }
    visit(0,slots,1);
    for(const g of groups.values())for(const id of g.ids)add(out,id,g.expected/g.ids.length);
    return out;
  }
  function chances(pool,options={}){
    const {anchors=[],rankWeights}=options;
    const stock=stockedBySize(pool,rankWeights),sets=openShapes(stock,anchors);
    if(!sets.length)sets.push(fallbackCosts(stock,anchors));
    return mix(sets.map(costs=>[1/sets.length,draws(pool,{...options,costs})]));
  }
  function label(p){
    if(!(p>0))return '';
    // Avoid demoting an exact boundary due to a floating point roundoff.
    const x=p+1e-12;
    return x<.02?'希少':x<.05?'出にくい':x<.15?'通常':'出やすい';
  }
  return Object.freeze({build,candidates,chances,draws,mix,label,affinity,repeat});
})();
