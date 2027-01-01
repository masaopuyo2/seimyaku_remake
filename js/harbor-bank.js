// The harbor door opens this counter directly. Keep transfers independent of the map and artwork.
window.HarborBank=(()=>{
  'use strict';
  const money=n=>n.toLocaleString('ja-JP')+' G';
  const valid=n=>Number.isSafeInteger(n)&&n>=0;
  const balances=s=>[s.gold,Object.hasOwn(s,'bankGold')?s.bankGold:0];
  function preview(before,from,n){
    if(!before.every(valid)||![0,1].includes(from)||!valid(n)||!n)return '金額を正の整数で入力してください。';
    if(n>before[from])return from?'預金が足りません。':'所持金が足りません。';
    if(n%100 && n!==before[from])return '100 G単位か、全額を指定してください。';
    const after=before.slice();
    after[from]-=n;after[1-from]+=n;
    return valid(after[1-from])?after:'移動先の上限を超えています。';
  }
  function transfer(draft,before,from,n){
    // Recheck the exact balances shown to the player, after outstanding writes have finished.
    if(!balances(draft).every((v,i)=>v===before[i]))return false;
    const after=preview(before,from,n);
    if(!Array.isArray(after))return false;
    [draft.gold,draft.bankGold]=after;
    return true;
  }

  // Hand-drawn sprites at map resolution. The coin is also the sign on the harbor facade.
  const colors={k:'#211c30',b:'#6f3940',r:'#a65731',o:'#d38537',g:'#f4b549',y:'#ffdd78',
    w:'#fff4c1',v:'#14313c',t:'#226060',m:'#39948a',a:'#86d6bb',p:'#d2ffe5'};
  const coin=[
    '...kkkkkk...',
    '..kwyyyygk..',
    '.kwggooogok.',
    'kwgyyyyyggrk',
    'kygybbbggork',
    'kygybgyyyork',
    'kggybggrrork',
    'kggybgbbrork',
    'kogrbbbgyork',
    '.koggyyyork.',
    '..krroorrk..',
    '...kkkkkk...'
  ];
  const icons=[[
    '......kkk..kkk......',
    '.....koygkkgygk.....',
    '.....krogogygok.....',
    '......krogrrok......',
    '.......kkkkkk.......',
    '......kmaaaamkk.....',
    '......ktttttmamk....',
    '.....kkgggygoktk....',
    '....koyyygyygoak....',
    '...koygyyggygoork...',
    '..koygygggggggoork..',
    '..kyggggbgggoggork..',
    '.koygggbwbygoogoork.',
    '.kyyggbwwwbooggorok.',
    '.kygggobwbooggoorok.',
    '.koggooogoooggoorrk.',
    '.krogooooooogoorbrk.',
    '..kbrooogoorrbbbrk..',
    '...kkbbbbbbbbrrkk...',
    '.....kkkkkkkkkk.....'
  ],[
    '....................',
    '...............w....',
    '..............wyw...',
    '..a..kkkkkkkkkkw....',
    '...kkygggggggyykk...',
    '..kygtmaaaammtyggk..',
    '.kygkmtmmmmmmkgygok.',
    '.kygkttttttttkgygrk.',
    '.kgokvvttttvvkggork.',
    'kkyrkkkkyyykkkkyrrkk',
    'kyyyggkywyyygkgggrok',
    'kgorrrkygkkggkrrrork',
    '.kygktkgokkogktkyok.',
    '.kgokmtkgggoktmkgrk.',
    '.kgoktttkkkttttkgrk.',
    '.kgokvttttttttvkork.',
    '.koygyggggggggygork.',
    '.krrooooooooooorbbk.',
    '..kkgkkkkkkkkkkork..',
    '...kk..........kk...'
  ]];
  function pixel(c,rows,x,y){
    rows.forEach((row,j)=>{
      for(let i=0;i<row.length;i++){
        const color=colors[row[i]];
        if(color){c.fillStyle=color;c.fillRect(x+i,y+j,1,1);}
      }
    });
  }
  function sign(c,classic){
    c.save();
    c.translate(136,classic?43:44);
    const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    rect(colors.k,-13,-7,26,15);rect(colors.k,-11,-9,22,19);
    rect(colors.b,-12,-6,24,13);rect(colors.b,-10,-8,20,17);
    rect(classic?'#e1a75a':'#ffd070',-12,-6,24,12);rect(colors.g,-10,-8,20,16);
    rect(colors.v,-11,-5,22,10);rect(colors.v,-9,-7,18,14);
    for(const d of [-1,1]){
      rect(colors.m,d*9,-2,1,4);rect(colors.y,d*9-1,0,3,1);rect(colors.w,d*9,-1,1,2);
    }
    pixel(c,coin,-6,-6);
    c.restore();
  }
  function element(parent,tag,name,text){
    const el=document.createElement(tag);
    if(name)el.className=name;
    if(text!=null)el.textContent=text;
    parent.append(el);
    return el;
  }
  function button(parent,text,action){
    const b=element(parent,'button','',text);
    b.type='button';b.onclick=action;
    return b;
  }
  function open(owner,ui){
    const body=document.createElement('div');
    body.className='hb-counter';
    const ledger=element(body,'div','hb-ledger');
    const accounts=['所持金','預金'].map((name,i)=>{
      const card=element(ledger,'div','hb-account');
      const label=element(card,'div','hb-account-name');
      const canvas=element(label,'canvas');
      canvas.width=canvas.height=20;
      canvas.setAttribute('aria-hidden','true');
      pixel(canvas.getContext('2d'),icons[i],0,0);
      element(label,'span','',name);
      const amount=element(card,'strong','hb-balance');
      const result=element(card,'span','hb-after');
      return {amount,result};
    });
    element(body,'p','hb-info','全滅しても預金は無事。支払いは所持金から。');
    const modes=element(body,'div','hb-modes');
    modes.setAttribute('role','group');modes.setAttribute('aria-label','取引の種類');
    const options=['預け入れ','引き出し'].map((label,i)=>button(modes,label,()=>{
      if(!busy && i!==from){from=i;set(0);}
    }));
    const line=element(body,'div','hb-line');
    const caption=element(line,'label','','金額');
    caption.htmlFor='bankAmount';
    const clear=button(line,'クリア',()=>set(0));
    const field=element(body,'div','hb-field');
    const minus=button(field,'−100',()=>adjust(-100));
    const box=element(field,'div','hb-box');
    const input=element(box,'input');
    input.id='bankAmount';input.type='text';input.inputMode='numeric';
    input.enterKeyHint='done';input.autocomplete='off';input.placeholder='0';
    input.setAttribute('aria-describedby','bankHelp bankMessage');
    element(box,'span','','G');
    const plus=button(field,'＋100',()=>adjust(100));
    const quick=element(body,'div','hb-quick');
    const steps=[1000,10000,100000].map((n,i)=>[button(quick,['＋1,000','＋1万','＋10万'][i],()=>adjust(n)),n]);
    const all=button(quick,'全額',()=>set(before[from]));
    all.className='hb-all';
    element(body,'p','hb-help','100 G単位。全額なら端数も可。手数料なし。').id='bankHelp';
    const message=element(body,'div','hb-message');
    message.id='bankMessage';message.setAttribute('role','status');
    let before=balances(owner),from=0,busy=false;
    ui.show(body,[{label:'閉じる'},{id:'bankSubmit',label:'預ける',primary:true,stay:true,run:submit}]);
    const confirm=document.getElementById('bankSubmit');
    const active=()=>body.isConnected && body.closest('dialog[open][data-panel="bank"]') && confirm.isConnected;
    function read(){
      const raw=input.value.trim().replace(/[０-９]/g,v=>String.fromCharCode(v.charCodeAt(0)-65248));
      if(!raw)return 0;
      return /^(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)$/.test(raw)?Number(raw.replaceAll(',','')):NaN;
    }
    function set(n){
      if(busy)return;
      input.value=n?n.toLocaleString('ja-JP'):'';
      render();
    }
    function adjust(delta){
      const cur=read(),n=cur+delta;
      if(valid(cur)&&cur%100===0&&valid(n)&&n<=before[from])set(n);
    }
    function render(notice='',error=false){
      const n=read(),amount=before[from],entered=!!input.value.trim();
      const after=preview(before,from,n);
      const ok=Array.isArray(after);
      ledger.classList.toggle('hb-large',Math.max(...before,...(ok?after:[]))>=1000000000);
      accounts.forEach(({amount,result},i)=>{
        amount.textContent=money(before[i]);
        result.textContent=ok?'→ '+money(after[i]):'';
        result.classList.toggle('hb-credit',i!==from);
        options[i].setAttribute('aria-pressed',String(i===from));
      });
      input.setAttribute('aria-invalid',String(entered&&!ok));
      input.classList.toggle('hb-small',n>=1000000);
      field.classList.toggle('hb-wide',n>=100000000);
      clear.disabled=!entered;
      minus.disabled=!valid(n)||!n||n%100!==0||n>amount;
      for(const [b,step] of [[plus,100],...steps]){
        b.disabled=!valid(n)||n%100!==0||n+step>amount;
      }
      all.disabled=!amount;
      confirm.disabled=busy||!ok;
      confirm.textContent=busy?'記録中…':from?'引き出す':'預ける';
      message.classList.toggle('hb-error',error||(!notice && entered&&!ok));
      message.textContent=notice || (!amount?(from?'預金はありません。':'所持金がありません。'):
        !entered?(amount<100?'端数は「全額」で移せます。':'金額を入力するか、ボタンで選んでください。'):
        ok?money(n)+(from?' を引き出します。':' を預けます。'):after);
    }
    async function submit(){
      if(busy||!active()||confirm.disabled)return;
      const n=read(),source=from,expected=before.slice();
      if(!Array.isArray(preview(expected,source,n)))return;
      busy=true;render('冒険の書に記録しています…');
      let saved=false;
      try{
        saved=await ui.commit(draft=>active()&&transfer(draft,expected,source,n));
      }finally{
        busy=false;
        if(active()){
          before=balances(owner);
          input.value='';
          if(saved){
            render(money(n)+(source?' を引き出しました。':' を預けました。'));
            GameSound.play('gold');
          }else render('取引できませんでした。冒険の書を開き直してください。',true);
        }
      }
    }
    input.oninput=()=>render();
    input.onfocus=()=>{const n=read();if(valid(n)&&n)input.value=String(n);};
    input.onblur=()=>{const n=read();if(valid(n)&&n)input.value=n.toLocaleString('ja-JP');};
    input.onkeydown=e=>{
      if(e.key==='Enter'&&!e.isComposing){e.preventDefault();input.blur();if(!confirm.disabled)confirm.focus();}
    };
    render();
  }
  return Object.freeze({open,sign});
})();
