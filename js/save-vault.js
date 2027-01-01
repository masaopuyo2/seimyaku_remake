/* The campaign and its recovery points commit together in IndexedDB. */
window.CampaignVault = (() => {
  'use strict';
  const name = 'seimyaku2.campaign.protected.v1';
  const marker = 'seimyaku2.campaign.protected.migrated.v1';
  // This key belongs to this storage area, never to an adventure or its backups.
  const jsonReceipt='migration:legacy-json';
  const jsonCutoff=Date.parse('2027-01-01T00:00:00+09:00');
  const jsonExpired='旧JSONの受付は2026年12月31日（日本時間）で終了しました。';
  const jsonUsed='このブラウザでは引き継ぎ済みのため、旧JSONの受付は終了しました。';
  function jsonReason(closed){
    const now=Date.now();
    if(!Number.isFinite(now) || now>=jsonCutoff)return jsonExpired;
    return closed?jsonUsed:'';
  }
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
        throw Error('旧版の取込前の記録を確認できません。セーブ復元または保護セーブ（.sav）を確認してください。');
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

  // Equality of a saved point includes its origin and clock. Two equal stories can be
  // different checkpoints. Never infer order by comparing their play times.
  function samePoint(a,b) {
    if(!a || !b)return !a && !b;
    return ['id','format','rev','time','playMs','legacyTime','raw','checksum','slot','release','quarantined']
      .every(key=>a[key]===b[key]) && SaveHistory.same(a,b);
  }
  async function open(validate, describe) {
    const opening=indexedDB.open(name,2);
    opening.onupgradeneeded=()=>{
      for(const key of ['records','records2','records3','records4','records5','books'])
        if(!opening.result.objectStoreNames.contains(key))opening.result.createObjectStore(key,{keyPath:'id'});
    };
    const db=await new Promise((resolve,reject)=>{
      opening.onsuccess=()=>resolve(opening.result);
      opening.onerror=()=>reject(opening.error);
      opening.onblocked=()=>reject(Error(stale));
    });
    db.onversionchange=()=>db.close();

    async function atomic(mode, run) {
      const tx = mode==='readwrite' ? db.transaction(stores,mode,{durability:'strict'}) : db.transaction(stores,mode);
      const done=new Promise((resolve,reject)=>{
        tx.oncomplete=resolve;
        tx.onabort=()=>reject(tx.error || Error(storageError));
      });
      done.catch(()=>{});
      try {
        const result=await run(tx);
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
        if (!entry || ![format,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30].includes(entry.format) || typeof entry.raw!=='string' || checksum(entry.raw)!==entry.checksum ||
            !Number.isFinite(entry.time) || Math.abs(entry.time)>8640000000000000 || entry.id==='head' && !revision(entry)) return null;
        if(entry.quarantined || isFuture(entry) ||
           (entry.playMs!=null && (!Number.isSafeInteger(entry.playMs)||entry.playMs<0)) ||
           (entry.legacyTime!=null && typeof entry.legacyTime!=='boolean'))return null;
        if(entry.id==='manual' || entry.id==='manualBefore'){
          const slot=parseManual(entry.slot);
          if(!slot || JSON.stringify(slot.data)!==entry.raw || slot.time!==entry.time)return null;
        }
        return validate(entry.raw);
      } catch {return null;}
    }

    function wrap(id, raw, data, playMs, detail={}, time=Date.now(), version=release) {
      const level=RecipeDiscovery.saveFormat(data);
      return {id,format:level,raw,checksum:checksum(raw),time,release:level===30?'R48-2':level===29?'R47-11':level===28?'R47':level>=19?'R46-24':level>=16?'R45':level===15?'R42-8':level===14?'R42-2':level===13?'R41-1':level===12?'R41':level===11?'R40-9':level===10?'R40-7':level===9?'R40-6':level===8?'R40-4':level===7?'R39-8':level===6?'R39-7':level===5?'R39-6':level===4?'R39-2c':level===3?'R39-2b':level===2?'R39-2':version,saveVersion:data?.version??null,
        playMs,info:data?describe(data):null,...detail};
    }

    function isFuture(entry) {
      if(!entry)return false;
      if(Number.isInteger(entry.format) && entry.format>30)return true;
      if(entry.slot){
        try{const slot=JSON.parse(entry.slot);if(slot?.version>1 || slot?.data?.version>2)return true;}catch{}
      }
      try {return JSON.parse(entry.raw)?.version>2;} catch {return false;}
    }
    const protectedLevel=entry=>[2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30].includes(entry?.format)?entry.format:format;

    function fromRaw(raw) {try {return typeof raw==='string' ? validate(raw) : null;} catch {return null;}}
    function parseManual(raw) {
      try {
        const slot=JSON.parse(raw);
        if (slot?.version!==1 || !Number.isFinite(slot.time) || slot.time<=0 || slot.time>8640000000000000 ||
            slot.location!=null && typeof slot.location!=='string') return null;
        return fromRaw(JSON.stringify(slot.data)) ? slot : null;
      } catch {return null;}
    }

    const put = (store,entry)=>request((entry.id===jsonReceipt?store.transaction.objectStore('records'):store).put(entry));
    const get = (store,id)=>request((id===jsonReceipt?store.transaction.objectStore('records'):store).get(id));
    function protectPrevious(old,expected) {
      if (!samePoint(old,expected)) throw Error(stale);
      if (isFuture(old)) throw Error(incompatible);
    }
    function migrated() {try {localStorage.setItem(marker,'1');} catch { /* IndexedDB is authoritative. */ }}

// R43 used records. Retain it in place, including the device-wide receipt.
    const numbers=[1,2,3,4,5], table=n=>n===1?'records':'records'+n;
    const stores=['books',...numbers.map(table)];
    const identity=()=>Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
    const empty=n=>({id:n,uid:null,gen:0,title:'',locked:false});
    function check(actual,expected){
      if(!actual || actual.id!==expected.id || actual.uid!==expected.uid || actual.gen!==expected.gen)throw Error(stale);
    }
    const meta=tx=>tx.objectStore('books');
    const rows=(tx,n)=>tx.objectStore(table(n));
    async function contents(store){
      return (await request(store.getAll())).filter(e=>e.id!==jsonReceipt);
    }
    async function initialize(legacy){
      await atomic('readwrite',async tx=>{
        if(await get(meta(tx),1))return;
        const store=rows(tx,1);
        const book=empty(1);
        const old=await contents(store);
        if(old.length || legacy.campaign!=null || legacy.manualCampaign!=null || legacy.migrated || legacy.error){
          Object.assign(book,{uid:identity(),locked:true,original:true});
          if(!legacy.migrated && !legacy.error){
            if(!await get(store,'head') && legacy.campaign!=null){
              const data=fromRaw(legacy.campaign);
              await put(store,wrap('head',legacy.campaign,data,0,{rev:1,lastPeriod:0,legacyTime:true,quarantined:!data,history:SaveHistory.local('legacyAuto')},Date.now(),'旧版'));
            }
            if(!await get(store,'manual') && legacy.manualCampaign!=null){
              const slot=parseManual(legacy.manualCampaign);
              await put(store,wrap('manual',slot?JSON.stringify(slot.data):'',slot?.data,0,{slot:legacy.manualCampaign,legacyTime:true,quarantined:!slot,history:SaveHistory.local('legacyManual')},slot?.time??Date.now(),'旧版'));
            }
          }
          if(legacy.error && !old.length)book.problem=legacy.error;
        }
        for(const n of numbers)await put(meta(tx),n===1?book:empty(n));
      });
    }
    async function shelf(){
      return atomic('readonly',tx=>Promise.all(numbers.map(async n=>{
        const book=await get(meta(tx),n),store=rows(tx,n);
        if(!book || (!book.uid && (await request(store.getAllKeys())).some(id=>id!==jsonReceipt)))throw Error(corrupt);
        const head=await get(store,'head'),manual=await get(store,'manual');
        const data=decode(head),checkpoint=decode(manual);
        const error=isFuture(head)||isFuture(manual)?incompatible:book.problem ||
          (head&&!data || manual&&!checkpoint || book.uid&&!head&&!manual?corrupt:'');
        return {book,head,manual,data,checkpoint,error};
      })));
    }
    async function edit(book,op,value){
      await atomic('readwrite',async tx=>{
        const b=await get(meta(tx),book.id);
        check(b,book);
        if(!b.uid)throw Error(stale);
        const store=rows(tx,b.id);
        if(op==='copy'){
          const dest=await get(meta(tx),value.id);
          check(dest,value);
          if(dest.uid || (await contents(rows(tx,dest.id))).length)throw Error(stale);
          const list=await contents(store);
          if(list.some(isFuture) || !list.some(r=>['head','manual'].includes(r.id)&&decode(r)))throw Error(corrupt);
          for(const row of list)await put(rows(tx,dest.id),row);
          await put(meta(tx),{...dest,uid:identity(),gen:dest.gen+1,title:(b.title||'冒険の書 '+b.id)+'の写し',source:b.uid});
          return;
        }
        if(op==='delete'){
          if(b.locked)throw Error(stale);
          for(const row of await contents(store))await request(store.delete(row.id));
          Object.assign(b,empty(b.id),{gen:book.gen,original:false,problem:'',source:null});
        }else if(op==='lock')b.locked=!b.locked;
        else if(op==='rename')b.title=value.trim();
        else throw Error(stale);
        b.gen++;
        await put(meta(tx),b);
      });
    }
    function bind(book){
      let token={...book};
      // Capture the session before queuing. Advance it only after durable commit.
      async function transaction(mode,run,kind='save'){
        const expected=token;
        let next;
        const result=await atomic(mode,async tx=>{
          const b=await get(meta(tx),expected.id);
          check(b,expected);
          const store=rows(tx,b.id);
          if(mode==='readwrite'){
            const importing=['json','transfer','recovery','legacy'].includes(kind);
            if(importing && b.locked)throw Error('保護中の冒険の書には取り込めません。');
            if(kind==='new' && b.uid)throw Error(stale);
            if(!b.uid){
              if(!(importing || kind==='new') || (await contents(store)).length)throw Error(stale);
              b.uid=identity();
            }
            const h=await get(store,'head'),m=await get(store,'manual');
            if(isFuture(h)||isFuture(m))throw Error(incompatible);
            b.gen++;
            next=b;
            await put(meta(tx),b);
          }
          return run(store);
        });
        if(next)token=next;
        return result;
      }
      async function startup(){
        await transaction('readwrite',async store=>{
          const head=await get(store,'head');
          if(!decode(head))throw Error(corrupt);
          const previous=await get(store,'startup');
          if(isFuture(previous))throw Error(incompatible);
          if(previous?.raw!==head.raw || !SaveHistory.same(previous,head) || !decode(previous))await put(store,{...head,id:'startup',time:Date.now()});
          for(const id of ['anchor','lastGood'])if(!await get(store,id))await put(store,{...head,id});
        });
      }

    // One consistent snapshot even if another tab commits between UI events.
    async function current(){
      const [head,manual,receipt]=await transaction('readonly',store=>Promise.all([
        get(store,'head'),get(store,'manual'),get(store,jsonReceipt)
      ]));
      return {head,manual,jsonClosed:!!receipt};
    }
    function inspect(row){
      if(!row)return {state:'absent'};
      if(isFuture(row))return {state:'future',row};
      const data=decode(row);
      if(!data)return {state:'invalid',row};
      const value=row.id==='manual'?{...JSON.parse(row.slot),data}:data;
      return {state:'ok',value,row};
    }
    async function save(raw, data, expected, playMs, legacyTime) {
      const lastPeriod=expected?.lastPeriod??0;
      const distinct=expected?.raw!==raw;
      const periodic=distinct && playMs-lastPeriod>=interval;
      const head=wrap('head',raw,data,playMs,{rev:revision(expected)+1,lastPeriod:periodic?playMs:lastPeriod,legacyTime,history:SaveHistory.read(expected?.history)});
      await transaction('readwrite',async store=>{
        const old=await get(store,'head');
        protectPrevious(old,expected);
        // Do not let an old client overwrite a protected manual slot after an older checkpoint is restored.
        head.format=Math.max(head.format,protectedLevel(old));
        if(distinct && old){
          if(old.quarantined || checksum(old.raw)!==old.checksum)throw Error(corrupt);
          await put(store,{...old,id:'lastGood'});
        }
        if(periodic){
          const periods=(await request(store.getAll(IDBKeyRange.bound('period:','period;')))).sort((a,b)=>b.rev-a.rev);
          if(!periods.some(row=>row.checksum===head.checksum && row.raw===raw && SaveHistory.same(row,head))){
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

    async function replace({expected, expectedManual, checkBoth=false, raw, manualSlot, candidate, legacyRaw, playMs, legacyTime=false,manualTime,historyAction=null}) {
      const data=fromRaw(raw);
      if(raw!=null && !data)throw Error(corrupt);
      const slot=manualSlot && parseManual(manualSlot);
      if(manualSlot && !slot)throw Error(corrupt);
      const kind=historyAction?.kind;
      const fileImport=(data || slot) && ['json','transfer','recovery','legacy'].includes(kind);
      const output=await transaction('readwrite',async store=>{
        // Re-read inside this same write transaction. Two open tabs can both
        // pass preview, but only one can consume the legacy import.
        const alreadyClosed=fileImport && !!await get(store,jsonReceipt);
        if(kind==='json'){
          const reason=jsonReason(alreadyClosed);
          if(reason)throw Error(reason);
        }
        const old=await get(store,'head');
        protectPrevious(old,expected);
        const manual=await get(store,'manual');
        if(manualSlot || checkBoth){
          if(!samePoint(manual,expectedManual))throw Error(stale);
        }
        if(manualSlot && isFuture(manual))throw Error(incompatible);
        if(candidate){
          const fresh=await get(store,candidate.id);
          if(!samePoint(fresh,candidate))throw Error(stale);
          if(!decode(fresh))throw Error(corrupt);
        }
        const now=Date.now();
        if(data){
          const history=SaveHistory.derive(historyAction,'head',old,old,candidate,now);
          const rawBefore=old?.raw??legacyRaw;
          if(typeof rawBefore==='string' && (rawBefore!==raw || !SaveHistory.same(old,{history}) || old?.playMs!==(playMs??candidate?.playMs??0) || old?.legacyTime!==legacyTime || !decode(old))){
            const oldData=old?decode(old):fromRaw(rawBefore);
            // Keep the original bytes and checksum even for an unreadable record.
            await put(store,old?{...old,id:'before',quarantined:!oldData}:
              wrap('before',rawBefore,oldData,0,{legacyTime:true,quarantined:!oldData,history:SaveHistory.local('legacyAuto')},Date.now(),'旧版（版番号なし）'));
            if(oldData)await put(store,old?{...old,id:'lastGood'}:wrap('lastGood',rawBefore,oldData,0,{legacyTime:true,history:SaveHistory.local('legacyAuto')}));
          }
          const elapsed=playMs??candidate?.playMs??0;
          const head=wrap('head',raw,data,elapsed,{rev:revision(old)+1,lastPeriod:elapsed,legacyTime,history},now,candidate?.release??release);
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
          const history=SaveHistory.derive(historyAction,'manual',manual,old,null,now);
          const manualRaw=JSON.stringify(slot.data);
          if(manual && (manual.slot!==manualSlot || !SaveHistory.same(manual,{history}) || manual.playMs!==(manualTime?.playMs??playMs??old?.playMs??0) ||
              manual.legacyTime!==(manualTime?.legacyTime??legacyTime) || !decode(manual)))
            await put(store,{...manual,id:'manualBefore',quarantined:!decode(manual)});
          await put(store,wrap('manual',manualRaw,fromRaw(manualRaw),manualTime?.playMs??playMs??old?.playMs??0,{slot:manualSlot,legacyTime:manualTime?.legacyTime??legacyTime,history},slot.time));
        }
        if(fileImport && !alreadyClosed)await put(store,{id:jsonReceipt,at:now,kind});
        const result={head:await get(store,'head'),manual:await get(store,'manual'),data};
        // Last check before returning control to IndexedDB for commit. An
        // expired JSON rolls back all slots, recovery points and the receipt.
        if(kind==='json' && jsonReason(false))throw Error(jsonExpired);
        return result;
      },kind);
      if(output.head && data)migrated();
      return output;
    }

    const list=()=>transaction('readonly',async store=>(await request(store.getAll())).filter(row=>row.id!==jsonReceipt));
    // The title notice only needs the receipt, never either campaign payload.
    const hasJsonReceipt=()=>atomic('readonly',async tx=>!!(await get(rows(tx,1),jsonReceipt)));
    return Object.freeze({get book(){return {...token}},startup,save,replace,list,current,inspect,decode,parseManual,hasJsonReceipt});
    }
    return Object.freeze({initialize,shelf,edit,bind});
  }

  return Object.freeze({name,release,interval,open,fromLegacy,samePoint,checksum,corrupt,incompatible,stale,storageError,jsonReason,jsonCutoff,jsonExpired,jsonUsed});
})();
