// All persisted point values are thousandths of one point.
window.FragmentPoints = (() => {
  'use strict';
  const unit=1000, maxPiece=80000, jitter=3000;
  const legacyBands=[[1,5],[6,10],[11,15],[16,20],[21,25],[26,30],[31,35],[36,40],[42,48]];
  const dropBands=[[1,7],[5,12],[10,20],[15,24],[20,28],[25,33],[30,38],[35,44],[42,49],[44,52]];
  const ceilings=[10,20,30,40,50,60,70,80,99];
  const anchors=[[0,1],[5,2],[15,5],[25,9],[35,13],[45,17],[55,22],[65,28],[75,36],[90,44],[100,52],[110,58]];
  const UINT=4294967296;
  const display=value=>Math.floor(value/unit);
  const rank=value=>{
    const index=ceilings.findIndex(limit=>display(value)<=limit);
    return index<0 ? 9 : index;
  };
  function hash(parts) {
    let state=2166136261;
    for(const ch of JSON.stringify(parts))state=Math.imul(state^ch.charCodeAt(0),16777619);
    return state>>>0;
  }
  function random(seed) {
    let state=seed>>>0;
    return ()=>{
      state=(state+0x6d2b79f5)>>>0;
      let mixed=Math.imul(state^(state>>>15),state|1);
      mixed^=mixed+Math.imul(mixed^(mixed>>>7),mixed|61);
      return ((mixed^(mixed>>>14))>>>0)/UINT;
    };
  }
  const seedFor=(id,origin)=>id.toString(16).padStart(14,'0')+hash(origin).toString(16).padStart(8,'0');
  const draw=(min,max,roll)=>min+Math.floor(roll()*(max-min+1));
  function quality(seed,band) {
    return draw(band[0]*unit,band[1]*unit,random(hash(['quality',seed])));
  }
  function dropBand(grade,upper) {
    const [min,max]=dropBands[grade];
    return [upper ? min+Math.ceil((max-min)*.55) : min,max];
  }
  const legacyBand=grade=>legacyBands[grade].slice();
  const adjustment=tuning=>[[0,0],[2,2],[5,5],[7,7],[10,15],Retune.config.tune][Number(tuning?.at(-1)) || 0];
  function estimate(a,b,tuning) {
    const base=a.points+b.points, [min,max]=adjustment(tuning);
    return {base,min:Math.max(0,base+min*unit-jitter),max:base+max*unit+jitter};
  }
  function combine(a,b,tuning) {
    const ordered=[a,b].sort((x,y)=>y.points-x.points || x.id-y.id);
    const seeds=ordered.map(row=>row.seed).sort();
    const roll=random(hash(['tuning',seeds,tuning]));
    const [min,max]=adjustment(tuning);
    const bonus=draw(min*unit,max*unit,roll), spread=draw(-jitter,jitter,roll);
    const points=Math.max(0,a.points+b.points+bonus+spread);
    return {ordered,points,rank:rank(points),bonus,spread,seed:hash(['map',seeds,tuning])};
  }
  function strength(value) {
    const points=Math.min(110,value/unit);
    const index=anchors.findIndex(([x])=>x>=points);
    if(index===0)return {level:1,scale:1,bossScale:1.18,hpScale:1.35,points};
    const [left,from]=anchors[index-1], [right,to]=anchors[index];
    return {level:from+(to-from)*(points-left)/(right-left),scale:1+points*.0022,
      bossScale:1.18+points*.0025,hpScale:1.35+points*.011,points};
  }
  function weights(rank) {
    if(rank===9)return {6:15,7:55,8:30};
    const result={[rank]:70};
    if(rank>0)result[rank-1]=25;
    if(rank<8)result[rank+1]=5;
    return result;
  }
  const validPiece=row=>Boolean(row && Number.isSafeInteger(row.id) && row.id>0 &&
    typeof row.seed==='string' && /^[0-9a-f]{22}$/.test(row.seed) &&
    row.seed.startsWith(row.id.toString(16).padStart(14,'0')) &&
    Number.isSafeInteger(row.points) && row.points>=0 && row.points<=maxPiece &&
    Number.isInteger(row.rank) && row.rank>=0 && row.rank<=8);
  return Object.freeze({unit,maxPiece,jitter,display,rank,hash,random,seedFor,quality,legacyBand,dropBand,adjustment,estimate,combine,strength,weights,validPiece});
})();
