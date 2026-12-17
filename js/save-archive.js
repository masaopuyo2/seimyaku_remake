// Portable saves only. This module never reads or writes campaign slots.
// v1 binary: 7-byte magic | version | 16-byte salt | 12-byte IV | ciphertext | 16-byte tag.
// All 36 header bytes are authenticated. Game/transfer versions remain inside.
window.SaveArchive=(()=>{
  'use strict';
  const utf8=new TextEncoder(),decode=bytes=>new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  const magic=utf8.encode('SM2SAVE'),version=1,headSize=36,limit=64*1024*1024;
  const info=utf8.encode('Seimyaku II / portable save / v1');
  const localLabel=utf8.encode('Seimyaku II / local transfer code / v1');
  const alphabet='0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  const failure='コードが違うか、ファイルが破損・変更されています。端末の記録は変更していません。';
  const unavailable='この環境では保護機能を利用できません。対応ブラウザの正式な配信先か単体版でお試しください。';
  const tooLarge='このファイルは一度に処理できるサイズを超えています。元の記録を保管してください。';
  const malformed='星脈Ⅱの保護セーブを確認できません。元の .sav ファイルを選び直してください。';
  class Notice extends Error {}
  const message=e=>e instanceof Notice?e.message:'保護セーブを処理できませんでした。元の記録を残してもう一度お試しください。';
  const random=n=>crypto.getRandomValues(new Uint8Array(n));
  const supported=()=>!!(globalThis.isSecureContext && globalThis.crypto?.subtle && globalThis.crypto?.getRandomValues);
  const requireCrypto=()=>{if(!supported())throw new Notice(unavailable);};
  // 32 independent, uniformly selected symbols (160 random bits). Not a human password.
  const generate=()=>Array.from(random(32),v=>alphabet[v&31]).join('');
  const normalize=v=>v.normalize('NFKC').replace(/[\s-]/gu,'').toUpperCase().replace(/O/g,'0').replace(/[IL]/g,'1');
  const valid=v=>typeof v==='string' && v.length===32 && [...v].every(c=>alphabet.includes(c));
  const groups=v=>v.match(/.{4}/g).join('-');
  async function fileKey(code,header,operation){
    const input=utf8.encode(code);
    try{
      const base=await crypto.subtle.importKey('raw',input,'HKDF',false,['deriveKey']);
      return await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:header.subarray(8,24),info},
        base,{name:'AES-GCM',length:256},false,[operation]);
    }finally{input.fill(0);}
  }
  const cipher=header=>({name:'AES-GCM',iv:header.subarray(24,36),tagLength:128,additionalData:header});
  async function seal(code,packet){
    const header=random(headSize);
    header.set(magic);header[7]=version;
    const key=await fileKey(code,header,'encrypt');
    const payload=utf8.encode(JSON.stringify(packet));
    try{
      if(payload.length+headSize+16>limit)throw new Notice(tooLarge);
      const bytes=await crypto.subtle.encrypt(cipher(header),key,payload);
      return new Blob([header,bytes],{type:'application/octet-stream'});
    }finally{payload.fill(0);}
  }
  async function unseal(bytes,code){
    const header=bytes.subarray(0,headSize);
    const key=await fileKey(code,header,'decrypt');
    let result;
    try{result=await crypto.subtle.decrypt(cipher(header),key,bytes.subarray(headSize));}
    catch{return null;}
    try{
      const packet=JSON.parse(decode(result));
      if(!packet || !['transfer','recovery','legacy','quarantine'].includes(packet.kind) ||
          typeof packet.text!=='string')throw new Error();
      return packet;
    }catch{throw new Notice(malformed);}
    finally{new Uint8Array(result).fill(0);}
  }

  // Optional browser-local convenience. A separate DB and add-only transaction
  // prevent a new tab, an import or a reset of the game from replacing a code.
  // Same-origin application code can access this record. This isn't an anti-debugger.
  const database='seimyaku2.portable-code.v1';
  async function storeRecord(value){
    const db=await new Promise((ok,bad)=>{
      const req=indexedDB.open(database,1);let blocked=false;
      req.onupgradeneeded=()=>req.result.createObjectStore('device');
      req.onblocked=()=>{blocked=true;bad(new Error());};
      req.onerror=()=>bad(req.error);
      req.onsuccess=()=>blocked?req.result.close():ok(req.result);
    });
    try{
      return await new Promise((ok,bad)=>{
        const tx=db.transaction('device',value?'readwrite':'readonly');
        const obj=tx.objectStore('device');
        const req=value?obj.add(value,'primary'):obj.get('primary');
        tx.oncomplete=()=>ok(req.result);tx.onabort=()=>bad(tx.error);
      });
    }finally{db.close();}
  }
  async function localCode(){
    try{
      const row=await storeRecord();
      if(row===undefined)return {code:null};
      const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv,additionalData:localLabel,tagLength:128},row.key,row.data);
      try{const code=decode(bytes);if(!valid(code))throw new Error();return {code};}
      finally{new Uint8Array(bytes).fill(0);}
    }catch{return {code:null,unavailable:true};}
  }
  async function remember(code){
    try{
      const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
      const iv=random(12),raw=utf8.encode(code);
      try{
        const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:localLabel,tagLength:128},key,raw);
        await storeRecord({iv,key,data});
      }finally{raw.fill(0);}
    }catch{ /* A concurrent tab might have set the browser's code first. */ }
    const saved=await localCode();
    return saved.code===code?'saved':saved.code?'other':'unavailable';
  }

  function node(tag,text,style){
    const e=document.createElement(tag);
    if(text)e.textContent=text;
    if(style)e.className=style;
    return e;
  }
  function button(text,id,fn,style=''){
    const e=node('button',text,style);e.type='button';e.id=id;e.onclick=fn;return e;
  }
  function panel(title,build){
    return new Promise((resolve,reject)=>{
      const d=node('dialog',null,'sav-dialog');
      d.setAttribute('aria-labelledby','savHeading');
      const heading=node('h2',title);heading.id='savHeading';
      const body=node('div',null,'sav-body'),footer=node('div',null,'sav-controls');
      const status=node('p',null,'sav-feedback');status.setAttribute('role','status');
      let ended=false;
      const cleanup=()=>{
        if(ended)return;
        ended=true;window.removeEventListener('pagehide',cancel);
        for(const el of d.querySelectorAll('input,textarea'))el.value='';
        if(d.open)d.close();d.replaceChildren();d.remove();
      };
      function finish(result){if(!ended){cleanup();resolve(result);}}
      function cancel(){finish(null);}
      const back=button('戻る','savCancel',cancel,'sav-back');
      d.append(node('div','✦　星脈の継ぎ手 Ⅱ　／　引き継ぎ','sav-eyebrow'),heading,body,status,footer);
      footer.append(back);
      d.oncancel=e=>{e.preventDefault();cancel();};
      d.onclose=cancel;
      d.onkeydown=e=>{e.stopPropagation();if(e.repeat&&e.key==='Enter')e.preventDefault();};
      try{
        const focus=build({d,body,footer,status,finish,back});
        document.body.append(d);d.showModal();window.addEventListener('pagehide',cancel);
        (focus||back).focus({preventScroll:true});
      }catch(e){cleanup();reject(e);}
    });
  }
  function simple(title,text,action){
    return panel(title,({body,footer,finish})=>{
      body.append(node('p',text));
      if(action)footer.append(button(action,'savContinue',()=>finish(true),'primary'));
    });
  }
  function showCode(code,fresh=false){
    return panel(fresh?'引き継ぎコードを控える':'このブラウザのコード',({d,body,footer,status,finish})=>{
      const text=groups(code);
      body.append(node('p',fresh?'初回の書き出しです。コードをファイルとは別に保管し、次の画面で入力してください。':'このブラウザで書き出した保護セーブを、別の端末で開くときに使います。'));
      const box=node('textarea',null,'sav-secret');
      box.id='savCode';box.readOnly=true;box.rows=2;box.spellcheck=false;box.wrap='soft';
      box.setAttribute('aria-label','引き継ぎコード');box.value=text;
      // Use the visible, read-only field inside the active modal for both paths.
      // Never inspect the user's clipboard. A late result cannot change another panel.
      function selectCode(){
        try{
          box.focus({preventScroll:true});box.select();
          box.setSelectionRange(0,text.length);
          return document.activeElement===box && box.value===text &&
            box.selectionStart===0 && box.selectionEnd===text.length;
        }catch{return false;}
      }
      box.onclick=selectCode;
      status.id='savCopyHelp';status.classList.add('sav-copy-help');
      box.setAttribute('aria-describedby',status.id);
      status.textContent='文字をタップして全選択することもできます。';
      const copy=button('コードをコピー','savCopy',async()=>{
        if(!d.open || copy.getAttribute('aria-busy')==='true')return;
        copy.setAttribute('aria-busy','true');copy.dataset.state='pending';
        copy.textContent='コピー中…';status.textContent='ブラウザの応答を待っています。';
        let timer,copied=false,delayed=false;
        try{
          const write=navigator.clipboard?.writeText?.(text);
          if(typeof write?.then==='function'){
            copied=await Promise.race([write.then(()=>true),new Promise(resolve=>{
              timer=setTimeout(()=>{delayed=true;resolve(false);},1800);
            })]);
          }
        }catch{ /* The browser may not support direct clipboard writes here. */ }
        finally{clearTimeout(timer);}
        if(!d.open || !box.isConnected)return;
        if(!copied){
          const selected=selectCode();
          if(selected && !delayed){
            // Compatibility fallback for a user-initiated copy, never on page load.
            try{copied=document.execCommand('copy')===true;}catch{}
          }
        }
        copy.removeAttribute('aria-busy');
        if(copied){
          copy.dataset.state='copied';copy.textContent='✓ コピーしました';
          status.textContent='ファイルと別の場所に貼り付けて保管してください。';
        }else{
          copy.dataset.state='manual';copy.textContent='もう一度コピーを試す';
          status.textContent=(delayed?'応答がありません。':'自動コピーできません。')+
            'コードを長押し、または右クリックして「コピー」を選んでください。';
        }
      });
      body.append(box,copy,status,node('p','コードと元のブラウザの保存データを両方失うと、復元できません。コードは他の人に渡さないでください。','sav-caution'));
      if(fresh)footer.append(button('控えたので確認へ','savNext',()=>finish(true),'primary'));
    });
  }
  function enter(title,help,validate,{repeat=false,offer=false}={}){
    return panel(title,({body,footer,status,finish,d})=>{
      const input=node('input');input.type='password';input.id='savInput';input.autocomplete='off';
      input.spellcheck=false;input.maxLength=96;input.placeholder='32文字のコードを入力・貼り付け';
      input.setAttribute('aria-label','引き継ぎコード');input.setAttribute('autocapitalize','characters');
      const toggle=button('表示','savToggle',()=>{
        input.type=input.type==='password'?'text':'password';toggle.textContent=input.type==='text'?'隠す':'表示';
      });
      const row=node('div',null,'sav-entry');row.append(input,toggle);
      body.append(node('p',help),row);
      const check=node('input');check.type='checkbox';check.id='savRemember';check.checked=offer;
      if(offer){
        const label=node('label',null,'sav-remember');label.append(check,node('span','取込後、このブラウザにコードを記憶する'));body.append(label);
      }
      if(repeat)body.append(button('コードをもう一度見る','savAgain',()=>finish('again')));
      const apply=button(repeat?'確認して書き出す':'ファイルを確認','savApply',async()=>{
        if(apply.disabled)return;
        const code=normalize(input.value);
        if(!valid(code)){status.textContent='コードは英数字32文字です。ハイフンと空白は省略できます。';return;}
        apply.disabled=input.disabled=true;
        try{
          const result=await validate(code);
          if(!d.open)return;
          if(result){finish({code,result,remember:check.checked});return;}
          status.textContent=repeat?'先ほどのコードと一致しません。控えを確認してください。':failure;
        }catch(e){status.textContent=message(e);}
        finally{input.disabled=apply.disabled=false;}
      },'primary');
      input.onkeydown=e=>{if(e.key==='Enter'&&!e.repeat&&!e.isComposing&&e.keyCode!==229){e.preventDefault();apply.click();}};
      footer.append(apply);
      return input;
    });
  }
  async function reveal(live){
    requireCrypto();
    const saved=await localCode();
    if(!live())return null;
    if(saved.code)return showCode(saved.code);
    return simple('引き継ぎコード',saved.unavailable?'コードの保管場所を読み取れません。元のブラウザと控えを確認してください。':'最初の書き出しでコードを発行します。同じブラウザでは次回から入力不要です。元のファイルと別に控えてください。');
  }
  async function exportCode(live){
    const saved=await localCode();
    if(saved.code)return saved.code;
    if(!live())return null;
    if(saved.unavailable && !await simple('コードを記憶できません','元のコードは変更しません。別のコードを発行し、今回だけ書き出せます。復元には新しいコードの控えが必要です。','今回だけ発行'))return null;
    const code=generate();
    while(live()){
      if(!await showCode(code,true))return null;
      const result=await enter('控えたコードの確認','保存したコードを入力してください。貼り付けもできます。',v=>v===code,{repeat:true});
      if(!result || !live())return null;
      if(result==='again')continue;
      const stored=saved.unavailable?'temporary':await remember(code);
      if(stored==='other')throw new Notice('別の画面でコードが登録されました。コードを再表示してから書き出してください。');
      if(stored==='unavailable' && !await simple('このコードは今回限りです','ブラウザに記憶できませんでした。控えたコードで今回だけ書き出しますか？','今回だけ保存'))return null;
      return code;
    }
    return null;
  }
  async function protect(packet,live){
    requireCrypto();
    const code=await exportCode(live);
    if(!code || !live())return null;
    return seal(code,packet);
  }
  async function open(file,live){
    requireCrypto();
    if(file.size>limit)throw new Notice(tooLarge);
    if(!/\.sav$/i.test(file.name)||file.size<headSize+17)throw new Notice(malformed);
    const bytes=new Uint8Array(await file.arrayBuffer());
    if(!magic.every((v,i)=>v===bytes[i]))throw new Notice(malformed);
    if(bytes[7]!==version)throw new Notice('未対応の保護セーブです。対応する版で開いてください。');
    const local=await localCode();
    let packet=local.code?await unseal(bytes,local.code):null;
    let afterCommit=null,notice='';
    if(!packet){
      if(!live())return null;
      const result=await enter('引き継ぎコードを入力',local.code?
        'このブラウザのコードでは確認できません。別のコードで作った場合はその控えを入力してください。ファイルの破損・変更でも確認に失敗します。':
        '書き出したときのコードが必要です。確認が終わるまで、冒険は置き換わりません。',
        v=>unseal(bytes,v),{offer:!local.code&&!local.unavailable});
      if(!result || !live())return null;
      packet=result.result;
      if(result.remember)afterCommit=()=>remember(result.code);
      else notice=local.code?'今後このブラウザから書き出すファイルには、元から登録されているコードを使います。':'このコードは記憶しません。次回も控えが必要です。';
    }
    if(packet.kind==='quarantine')throw new Notice('調査用の退避記録です。通常の冒険には取り込めません。');
    return {...packet,afterCommit,notice};
  }
  async function legacy(file){
    if(file.size>limit)throw new Notice(tooLarge);
    const err='旧版の .json だけを選べます。保護セーブは .sav のまま開いてください。';
    if(!/\.json$/i.test(file.name)||!file.size)throw new Notice(err);
    let text,bytes,sha256=null;
    try{bytes=await file.arrayBuffer();text=decode(bytes);}catch{throw new Notice(err);}
    if(!/^\s*\{/.test(text))throw new Notice(err);
    // Fingerprint original bytes including a possible BOM. It is not a signature.
    try{
      const digest=await crypto.subtle.digest('SHA-256',bytes);
      sha256=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
    }catch{ /* Old saves remain recoverable even where Web Crypto is absent. */ }
    return {kind:'json',text,sha256};
  }
  return Object.freeze({protect,open,legacy,reveal,supported,message});
})();
