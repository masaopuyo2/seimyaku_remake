/* The campaign and its recovery points commit together in IndexedDB. */
window.CampaignVault = (() => {
  'use strict';
  const name = 'seimyaku2.campaign.protected.v1';
  const marker = 'seimyaku2.campaign.protected.migrated.v1';
  const release = 'R38', format = 1, generations = 6, interval = 30 * 60 * 1000;
  const corrupt = '本編記録の整合性を確認できません。セーブ復元を開いてください。';
  const incompatible = 'この版では読めない本編記録です。最新版で開いてください。';
  const stale = '別の画面で本編記録が更新されました。開き直してください。';
  const storageError = '保存できませんでした。端末の空き容量と保存設定を確認してください。';
  const revision = entry=>Number.isSafeInteger(entry?.rev) && entry.rev>0 ? entry.rev : 0;

  function checksum(raw) {
    let hash = 2166136261;
    for (let i=0;i<raw.length;i++) hash = Math.imul(hash ^ raw.charCodeAt(i),16777619);
    return `${raw.length}:${(hash>>>0).toString(16).padStart(8,'0')}`;
  }

  function fromLegacy(storage) {
    const {keys} = SaveTransfer;
    let undo = null;
    const journal = storage.getItem(SaveTransfer.journalKey);
    if (journal !== null) {
      undo = JSON.parse(journal);
      if (undo?.version !== 1 || !undo.previous || Array.isArray(undo.previous) || typeof undo.previous !== 'object' ||
          Object.entries(undo.previous).some(([id,value])=>!Object.hasOwn(keys,id) || value !== null && typeof value !== 'string'))
        throw Error('旧版の取込前の記録を確認できません。手動セーブまたはJSONから復元してください。');
    }
    const read = id => undo && Object.hasOwn(undo.previous,id) ? undo.previous[id] : storage.getItem(keys[id]);
    return {campaign:read('campaign'),manualCampaign:read('manualCampaign'),migrated:storage.getItem(marker)!==null};
  }

  function request(task) {
    return new Promise((resolve,reject)=>{
      task.onsuccess=()=>resolve(task.result);
      task.onerror=()=>reject(task.error);
    });
  }

  async function open(validate, describe) {
    const opening=indexedDB.open(name,format);
    opening.onupgradeneeded=()=>opening.result.createObjectStore('records',{keyPath:'id'});
    const db=await new Promise((resolve,reject)=>{
      opening.onsuccess=()=>resolve(opening.result);
      opening.onerror=()=>reject(opening.error);
      opening.onblocked=()=>reject(Error(stale));
    });
    db.onversionchange=()=>db.close();

    async function transaction(mode, run) {
      const tx = mode==='readwrite' ? db.transaction('records',mode,{durability:'strict'}) : db.transaction('records',mode);
      const done=new Promise((resolve,reject)=>{
        tx.oncomplete=resolve;
        tx.onabort=()=>reject(tx.error || Error(storageError));
      });
      done.catch(()=>{});
      try {
        const result=await run(tx.objectStore('records'));
        await done;
        return result;
      } catch(error) {
        try {tx.abort();} catch { /* already rolled back */ }
        await done.catch(()=>{});
        throw error;
      }
    }

    function decode(entry) {
      try {
        if (!entry || ![format,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16].includes(entry.format) || typeof entry.raw!=='string' || checksum(entry.raw)!==entry.checksum ||
            !Number.isFinite(entry.time) || Math.abs(entry.time)>8640000000000000 || entry.id==='head' && !revision(entry)) return null;
        return validate(entry.raw);
      } catch {return null;}
    }

    function wrap(id, raw, data, playMs, detail={}, time=Date.now(), version=release) {
      // Keep the IndexedDB version at 1. Older readers already refuse a newer record format.
      const level=RecipeDiscovery.saveFormat(data);
      return {id,format:level,raw,checksum:checksum(raw),time,release:level===16?'R42-9':level===15?'R42-8':level===14?'R42-2':level===13?'R41-1':level===12?'R41':level===11?'R40-9':level===10?'R40-7':level===9?'R40-6':level===8?'R40-4':level===7?'R39-8':level===6?'R39-7':level===5?'R39-6':level===4?'R39-2c':level===3?'R39-2b':level===2?'R39-2':version,saveVersion:data?.version??null,
        playMs,info:data?describe(data):null,...detail};
    }

    function isFuture(entry) {
      if(!entry)return false;
      if(Number.isInteger(entry.format) && entry.format>16)return true;
      try {return JSON.parse(entry.raw)?.version>2;} catch {return false;}
    }
    const protectedLevel=entry=>[2,3,4,5,6,7,8,9,10,11,12,13,14,15,16].includes(entry?.format)?entry.format:format;

    function fromRaw(raw) {try {return typeof raw==='string' ? validate(raw) : null;} catch {return null;}}
    function parseManual(raw) {
      try {
        const slot=JSON.parse(raw);
        if (slot?.version!==1 || !Number.isFinite(slot.time) || slot.time<=0 || slot.time>8640000000000000 ||
            slot.location!=null && typeof slot.location!=='string') return null;
        return fromRaw(JSON.stringify(slot.data)) ? slot : null;
      } catch {return null;}
    }

    const put = (store,entry)=>request(store.put(entry));
    const get = (store,id)=>request(store.get(id));
    function protectPrevious(old,expected) {
      if (revision(old)!==revision(expected) || (old?.raw??null)!==(expected?.raw??null) ||
          (old?.checksum??null)!==(expected?.checksum??null)) throw Error(stale);
      if (isFuture(old)) throw Error(incompatible);
    }
    function migrated() {try {localStorage.setItem(marker,'1');} catch { /* IndexedDB is authoritative. */ }}

    async function start(legacy) {
      const result=await transaction('readwrite',async store=>{
        let head=await get(store,'head');
        let manual=await get(store,'manual');
        let data=decode(head), error=legacy.error||'';
        if (!head && legacy.campaign!==null && !legacy.migrated && !error) {
          data=fromRaw(legacy.campaign);
          if(data){
            head=wrap('head',legacy.campaign,data,0,{rev:1,lastPeriod:0,legacyTime:true},Date.now(),'旧版（版番号なし）');
            await put(store,head);
          }
        }
        if (!manual && !legacy.migrated && !error) {
          const slot=parseManual(legacy.manualCampaign);
          if(slot){
            const raw=JSON.stringify(slot.data);
            manual=wrap('manual',raw,fromRaw(raw),0,{slot:legacy.manualCampaign,legacyTime:true},slot.time,'旧版（版番号なし）');
            await put(store,manual);
          }
        }
        if(data){
          const previous=await get(store,'startup');
          if(previous?.raw!==head.raw || !decode(previous))await put(store,{...head,id:'startup',time:Date.now()});
          if(!await get(store,'anchor'))await put(store,{...head,id:'anchor'});
          if(!await get(store,'lastGood'))await put(store,{...head,id:'lastGood'});
        } else if (head || legacy.campaign!==null || legacy.migrated) {
          error=isFuture(head) || isFuture({raw:legacy.campaign}) ? incompatible : (error || corrupt);
        }
        return {head,data,manual,error:data?'':error};
      });
      if(result.head && result.data)migrated();
      return result;
    }

    async function save(raw, data, expected, playMs, legacyTime) {
      const lastPeriod=expected?.lastPeriod??0;
      const distinct=expected?.raw!==raw;
      const periodic=distinct && playMs-lastPeriod>=interval;
      const head=wrap('head',raw,data,playMs,{rev:revision(expected)+1,lastPeriod:periodic?playMs:lastPeriod,legacyTime});
      await transaction('readwrite',async store=>{
        const old=await get(store,'head');
        protectPrevious(old,expected);
        // Do not let an old client overwrite a protected manual slot after an older checkpoint is restored.
        head.format=Math.max(head.format,protectedLevel(old));
        if(distinct && old)await put(store,{...old,id:'lastGood'});
        if(periodic){
          const periods=(await request(store.getAll(IDBKeyRange.bound('period:','period;')))).sort((a,b)=>b.rev-a.rev);
          if(!periods.some(row=>row.checksum===head.checksum && row.raw===raw)){
            await put(store,{...head,id:`period:${head.rev}`});
            for(const row of periods.slice(generations-1))await request(store.delete(row.id));
          }
        }
        if(!old){
          await put(store,{...head,id:'anchor'});
          await put(store,{...head,id:'lastGood'});
        }
        return put(store,head);
      });
      migrated();
      return head;
    }

    async function replace({expected, expectedManual, raw, manualSlot, candidate, legacyRaw, playMs, legacyTime=false,manualTime}) {
      const data=fromRaw(raw);
      if(raw!=null && !data)throw Error(corrupt);
      const slot=manualSlot && parseManual(manualSlot);
      if(manualSlot && !slot)throw Error(corrupt);
      const output=await transaction('readwrite',async store=>{
        const old=await get(store,'head');
        protectPrevious(old,expected);
        const manual=await get(store,'manual');
        if(manualSlot && manual?.slot!==expectedManual?.slot)throw Error(stale);
        if(manualSlot && isFuture(manual))throw Error(incompatible);
        if(candidate){
          const fresh=await get(store,candidate.id);
          if(fresh?.raw!==candidate.raw || fresh?.checksum!==candidate.checksum || !decode(fresh))throw Error(corrupt);
        }
        if(data){
          const rawBefore=old?.raw??legacyRaw;
          if(typeof rawBefore==='string' && rawBefore!==raw){
            const oldData=old?decode(old):fromRaw(rawBefore);
            await put(store,wrap('before',rawBefore,oldData,old?.playMs??0,{legacyTime:old?.legacyTime??true,quarantined:!oldData},Date.now(),old?.release??'旧版（版番号なし）'));
            if(oldData)await put(store,old?{...old,id:'lastGood'}:wrap('lastGood',rawBefore,oldData,0,{legacyTime:true}));
          }
          const elapsed=playMs??candidate?.playMs??0;
          const head=wrap('head',raw,data,elapsed,{rev:revision(old)+1,lastPeriod:elapsed,legacyTime},Date.now(),candidate?.release??release);
          head.format=Math.max(head.format,protectedLevel(old),protectedLevel(manual),RecipeDiscovery.saveFormat(slot?.data));
          if(!await get(store,'anchor'))await put(store,{...head,id:'anchor'});
          if(!await get(store,'lastGood'))await put(store,{...head,id:'lastGood'});
          await put(store,head);
        }
        if(slot){
          const level=RecipeDiscovery.saveFormat(slot.data);
          if(!data && old && old.format<level){
            await put(store,{...old,format:level});
          }
          const manualRaw=JSON.stringify(slot.data);
          if(manual?.slot && manual.slot!==manualSlot)await put(store,{...manual,id:'manualBefore'});
          await put(store,wrap('manual',manualRaw,fromRaw(manualRaw),manualTime?.playMs??playMs??old?.playMs??0,{slot:manualSlot,legacyTime:manualTime?.legacyTime??legacyTime},slot.time));
        }
        return {head:await get(store,'head'),manual:await get(store,'manual'),data};
      });
      if(output.head && data)migrated();
      return output;
    }

    const list=()=>transaction('readonly',store=>request(store.getAll()));
    return Object.freeze({start,save,replace,list,decode,parseManual});
  }

  return Object.freeze({name,release,interval,open,fromLegacy,checksum,corrupt,incompatible,stale,storageError});
})();
