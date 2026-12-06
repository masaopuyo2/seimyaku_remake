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

  function build(pool,random,{anchors=[],rankWeights=null,element=null}={}) {
    const stock=Array.from({length:CAPACITY+1},()=>[]);
    for(const species of pool) {
      const size=speciesSlots(species);
      if(size!==null && (!rankWeights || rankWeights[SPECIES[species].rank]>0))stock[size].push(species);
    }

    const options=shapes.map(shape=>openCosts(shape,anchors))
      .filter(costs=>costs && costs.every(size=>stock[size].length));
    const group=options.length===1 ? options[0] : options[Math.floor(random()*options.length)];
    // Older imported fragment records may contain only size-three monsters.
    // Keep the largest resident when its recorded habitat cannot fill four.
    const largest=stock.reduce((last,bucket,size)=>bucket.length?size:last,0);
    const costs=group ?? (anchors.length ? [] : [largest]);
    const chosen=[...anchors];
    for(const size of costs){
      const members=stock[size];
      if(!members?.length)break;
      const rank=rankWeights && weighted([...new Set(members.map(id=>SPECIES[id].rank))],
        i=>rankWeights[i],random);
      const candidates=rankWeights ? members.filter(id=>SPECIES[id].rank===rank) : members;
      const species=weighted(candidates,id=>(element===SPECIES[id].element?2.25:1)*
        (chosen.includes(id)?.24:1),random);
      chosen.push(species);
    }
    return chosen;
  }

  return Object.freeze({build});
})();
