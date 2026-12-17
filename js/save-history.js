// A history belongs to a saved adventure, not to a browser or a player.
// The root and counts survive trimming. Ordinary saves do not append events.
window.SaveHistory=(()=>{
  'use strict';
  const limit=64;
  const timeOK=t=>Number.isSafeInteger(t) && t>=0 && t<=8640000000000000;
  const countOK=n=>Number.isSafeInteger(n) && n>=0;
  const hashOK=s=>typeof s==='string' && /^[0-9a-f]{64}$/.test(s);
  const pointNames=['head','manual','anchor','lastGood','startup','manualBefore','before','period','legacyAuto','legacyManual','beforeSkills','unknown'];
  function point(id){
    if(typeof id==='string' && id.startsWith('period:'))return 'period';
    return pointNames.includes(id)?id:'unknown';
  }
  function root(source,from,at,sha256=null){
    return {v:1,source,from:point(from),at,sha256,json:0,sav:0,restores:0,recent:[]};
  }
  // Only copy known fields from the vault or the authenticated outer envelope.
  // The embedded campaign and all fields submitted in plain JSON are ignored here.
  function read(h){
    if(!h || h.v!==1 || !['json','new','local','unknown'].includes(h.source) ||
       !timeOK(h.at) || !pointNames.includes(h.from) ||
       ![h.json,h.sav,h.restores].every(countOK) || !Array.isArray(h.recent) ||
       h.recent.length>limit || (h.source==='json')!==(h.json>0) ||
       (h.sha256!==null && (h.source!=='json'|| !hashOK(h.sha256))))return null;
    const clean=root(h.source,h.from,h.at,h.sha256);
    clean.json=h.json;clean.sav=h.sav;clean.restores=h.restores;
    for(const e of h.recent){
      if(!e || !['json','transfer','recovery','legacy','restore'].includes(e.kind) ||
          !timeOK(e.at) || !pointNames.includes(e.from) || !['head','manual'].includes(e.to))return null;
      clean.recent.push({kind:e.kind,at:e.at,from:e.from,to:e.to});
    }
    const audit=h.source==='json' && h.audit && LegacyAudit.read(h.audit);
    if(audit)clean.audit=audit;
    return clean;
  }
  const same=(a,b)=>JSON.stringify(a?.history??null)===JSON.stringify(b?.history??null);
  function event(h,kind,from,to,at){
    const key=kind==='json'?'json':kind==='restore'?'restores':'sav';
    if(h[key]<Number.MAX_SAFE_INTEGER)h[key]++;
    h.recent.push({kind,at,from:point(from),to});
    if(h.recent.length>limit)h.recent.shift();
    return h;
  }
  function imported(packet,key){
    if(packet.kind==='json')return null;
    const origin=packet.kind==='transfer'?packet.origin?.[key]:packet.origin;
    return read(origin?.history);
  }
  function plan(packet){
    // Keep the code, the file name and the campaign out of the transaction's history data.
    if(packet.kind==='json')return {kind:'json',sha256:hashOK(packet.sha256)?packet.sha256:null};
    const from=packet.kind==='transfer'?null:point(packet.origin?.id);
    return {kind:packet.kind,from,head:imported(packet,'campaign'),manual:imported(packet,'manualCampaign')};
  }
  const local=from=>root('local',from,0);
  function derive(action,to,prior,head,candidate,now){
    // Saving the active campaign to the manual slot inherits the active history.
    if(!action)return read(head?.history);
    if(action.kind==='new')return root('new','head',now);
    if(action.kind==='json'){
      const prev=read(prior?.history);
      const match=action.sha256 && prev?.source==='json' && prev.from===to && prev.sha256===action.sha256;
      const h=match?prev:root('json',to,now,action.sha256);
      if(action.checks?.[to]){
        const audit=LegacyAudit.combine(h.audit,action.checks[to]);
        if(audit)h.audit=audit;
      }
      return event(h,'json',to,to,now);
    }
    if(action.kind==='restore'){
      const h=candidate?read(candidate.history):local(action.from);
      return event(h||root('unknown','unknown',0),'restore',action.from,to,now);
    }
    const from=action.from||to;
    const h=read(action[to]) || (action.kind==='legacy'?local('beforeSkills'):root('unknown','unknown',0));
    return event(h,action.kind,from,to,now);
  }
  return Object.freeze({read,same,local,derive,plan});
})();
