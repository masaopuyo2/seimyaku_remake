/* Residents of Runo and the hilltop castle. Drawn on the same native pixel
   grid as the travelers and anchored at the center of their feet. */
// Tiny transparent field sprites share the lifetime of their destination canvas.
window.FieldSprites=(()=>{
  const banks=new WeakMap();
  function reset(canvas){banks.delete(canvas)}
  function lost(e){
    return e.cv.width!==e.w || e.cv.height!==e.h || e.ctx.imageSmoothingEnabled || e.ctx.isContextLost?.();
  }
  function get(canvas,key,w,h,paint){
    let bank=banks.get(canvas);
    if(!bank)banks.set(canvas,bank=new Map());
    const old=bank.get(key);
    if(old && !lost(old))return old.cv;
    bank.delete(key);
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;
    const ctx=cv.getContext('2d',{willReadFrequently:true});
    if(!ctx || ctx.isContextLost?.())throw Error('Sprite surface unavailable');
    ctx.imageSmoothingEnabled=false;
    paint(ctx);
    const entry={cv,ctx,w,h,probe:-1};
    if(lost(entry))throw Error('Sprite surface lost');
    const discard=()=>{
      if(banks.get(canvas)!==bank || bank.get(key)!==entry)return;
      bank.delete(key);
      canvas.dispatchEvent(new Event('seimyaku-redraw'));
    };
    cv.addEventListener('contextlost',discard,{once:true});
    cv.addEventListener('contextrestored',discard,{once:true});
    bank.set(key,entry);
    return cv;
  }
  // A silent pixel clear need not reset context state or send contextlost.
  // Locate an opaque sample once, then check one pixel at a low frequency.
  function check(canvas){
    const bank=banks.get(canvas);
    if(!bank)return false;
    let changed=false;
    for(const [key,e] of bank){
      let empty=lost(e);
      if(!empty && e.probe!==null){
        try{
          if(e.probe<0){
            const pixels=e.ctx.getImageData(0,0,e.w,e.h).data;
            for(let i=3;i<pixels.length;i+=4)if(pixels[i]){e.probe=(i-3)/4;break}
            empty=e.probe<0;
          }else empty=!e.ctx.getImageData(e.probe%e.w,Math.floor(e.probe/e.w),1,1).data[3];
        }catch(error){
          // Some privacy settings prohibit readback. Keep event and reset detection.
          if(error.name==='SecurityError')e.probe=null;
          else empty=true;
        }
      }
      if(empty){bank.delete(key);changed=true}
    }
    return changed;
  }
  return Object.freeze({get,reset,check});
})();
window.PeopleArt = (() => {
  const colors = {
    k:'#222732', s:'#bf845f', f:'#edb98a', w:'#ffdcab', e:'#293441',
    i:'#537477', p:'#413e49', l:'#665345', o:'#977043', y:'#efd07d',
    z:'#fce9ae', v:'#666a80', V:'#a6b5bd', W:'#e1ded0', E:'#fcf2d6',
    R:'#994e48', r:'#cb6e56', g:'#5c8d60', G:'#93af70',
    n:'#514437', J:'#8c6444', H:'#bd9460'
  };
  const roles = {
    // Hair shadow, midtone and light; fabric shadow, body and light; trim.
    mira:     {hair:['#4a3440','#814b4a','#b17361'],coat:['#444e68','#6d8098','#b4b4b3'],trim:'#f4ca77',style:'armor',hat:'plume',item:'shield'},
    lieve:    {hair:['#626372','#a1a0a3','#e0d6bd'],coat:['#48354f','#793e58','#aa6069'],trim:'#ebbc60',style:'mantle',hat:'crown',item:'staff'},
    nagi:     {hair:['#483b32','#77563e','#b88852'],coat:['#3f594a','#6c8655','#acac69'],trim:'#e3be7d',style:'overalls',hat:'straw',item:'pouch'},
    toa:      {hair:['#4f4648','#837474','#b8a5a0'],coat:['#3b4459','#63748c','#90a0b1'],trim:'#dbbc88',style:'clerk',hat:'curls',item:'book'},
    keeper:   {hair:['#675c55','#a59b81','#ded2ae'],coat:['#344752','#566b71','#8d9a8d'],trim:'#f0b969',style:'coat',hat:'knit',item:'lamp'},
    merchant: {hair:['#553929','#89573d','#af7c4a'],coat:['#673e43','#995451','#c77a5b'],trim:'#f5cf81',style:'vest',hat:'wrap',item:'pouch'},
    sailor:   {hair:['#423e42','#60504b','#927558'],coat:['#344a60','#526e83','#9bafa9'],trim:'#e6dec2',style:'stripes',hat:'sailor',item:'rope'},
    resident: {hair:['#81533c','#bd874e','#e4b770'],coat:['#78434a','#b26a61','#da9d7f'],trim:'#f1cc8e',style:'dress',hat:'bun',item:''},
    child:    {hair:['#613a3c','#9d5545','#c77c54'],coat:['#395852','#648475','#9db494'],trim:'#e4b26f',style:'overalls',hat:'tuft',item:''},
    innkeeper:{hair:['#503b3b','#7c5042','#ae7755'],coat:['#755343','#a87553','#c7956c'],trim:'#f2d5a4',style:'apron',hat:'kerchief',item:''},
    guard:    {hair:['#3e3d44','#644f4b','#96785b'],coat:['#3e4c5c','#687f88','#acb4af'],trim:'#e4bb77',style:'armor',hat:'steel',item:'shield'}
  };
  const aliases={lord:'lieve',monarch:'lieve',king:'lieve',breeder:'nagi',scribe:'toa',gateGuard:'mira',throneMira:'mira',harborKeeper:'keeper'};
  const masks={
    headFront:[
      '     kkkkk','   kknnJJJkk','  knJJHHJJJnk',' knJJJHJJJJJnk',' knnnJJJnJJnnk',
      ' kJnffJJfffJnk',' kfswwfwwwwwsk',' kfsweewwweefk','  kfwiwfwfiwk',
      '   kfwwwsfwk','    kswwwfk','     kkssk'
    ],
    headBack:[
      '     kkkkk','   kknnJJJkk','  knJJHHJJJnk',' knJJHHJJJJJnk',' knJJJHJJJJJnk',
      ' knnJJJJnJJJnk',' knJJnnJJJJJnnk','  kJnJJnJJJnk','  kfnnnJnnJfk',
      '   knnJJJnnk','    knnnnnk','     kkssk'
    ],
    headSide:[
      '     kkkkk','   kknnJJJkk','  knJJHHJJJnk',' knJJJHJJJJJnk',' knnnJJJnJJJnk',
      ' kJnJJnfffffk',' knJswwJfwwwk','  knsfwffweefk','  knnsswfwiwfk',
      '   knnkswwwfk','    knkswffk','      kkssk'
    ],
    bodyFront:['   kkkkkk','  kACCBBkk',' kBCBBCBBCk',' kCBAABBBBk',' kCBBACBBBk',' kBBCBBABAk',' kABBBAABAk','  kAAAAAAk','  kBBABBBk','   kkkkkk'],
    bodyBack: ['   kkkkkk','  kACCCCAk',' kBCCCBBCBk',' kCBBCBBBAk',' kCBBBABBAk',' kBBBBBBAAk',' kABBBABBAk','  kAAABAAk','  kBABABBk','   kkkkkk'],
    bodySide: ['  kkkkk',' kACBCCk',' kBCCBBBk',' kCCBBBBk',' kABBABBk',' kCCBBABk',' kABBBABk',' kABAABk','  kBBABk','   kkkk'],
    sleeve:[' kBk','kCBCk','kBBCk','kABAk',' kfwk',' kssk','  kk'],
    frontFeetA:['kppk   kppk','klpk   kplk','kook   kook','kkkk   kkkk'],
    frontFeetB:[' kppk kppk',' klpk kook',' kook kkkk',' kkkk'],
    sideFeetA:['kppkkppk','klpk klk','kook kook','kkkk kkkk'],
    sideFeetB:[' kppk kppk','kllk   klk','kook   kook','kkkk   kkkk']
  };
  const hats={
    plume: ['        kk','      krRk','    kkrrk','   kVVrrkk','  kVWWVVVvk',' kVWVVVVVvvk','kVVvVVvVVvvvk',' kvVWWWVVVvk','  kVvVvvVvk','  kvk    kvk'],
    steel: ['     kk','   kkVVkk','  kVWWWVVk',' kVWVVvVVVk','kVVVvVVvvvvk',' kvVWWWVVvk','  kVvVvvVvk','  kvk    kvk'],
    crown: ['       kk','  kk  kyk  kk','  kykkyzykk yk','  kzyyzyzyyyyk','   kyoogoooyk','   kyyGgGyyyk','    kyyyyyyk'],
    straw: ['     kkkkk','    koyyook','   koyzzyook','   kyyzyyoook','  kooooJJooook','koyzyyyyyyyyoook',' kkkoyyyyyookkk'],
    knit:  ['      kk','    kVvvk','   kBBCCBkk','  kBCBCCBBBk','  kBCBCCBBABk',' kAAAABAAABAAk',' kBCBBCBBBABAk','  kkkkkkkkkk'],
    wrap:  ['    kkkkkk','  kkWEEWWVkk','  kWEWVWWWWVk',' kWEWVVWEEEWVk',' kVWWVEWWWVVVk',' kWEEWVVVVVWVk','  kVVWWWWWVVk'],
    sailor:['    kkkkkk','  kkWEEWWWkk',' kWEEEWWWWWVk','kWWVVWWWWWWVVk',' kVVVVVWVVVVk','  kAAAAyAAAk','  kkkBBBkkk'],
    curls: ['     kkkkk','   kkHnHHJkk','  kJHHJJJHHJk',' knJHJJHHJJHnk',' kJHJJHJJJHnnk','  knJn kHn nnk'],
    bun:   ['   kkk','  kJHJkk',' kJJHJnnkk',' kJHJJJHHJkk','  knJJHHJJJJk','  knJHHJJJnnJk','   knJJJn  Jnk'],
    tuft:  ['       kk','    kkkJk','   kJHJJJkk','  kJJHJJJJnk',' knHJnJJJnJnk','  kJn  nn Jnk'],
    kerchief:['    kkkkk','   krrrRrkk','  krzrRrrRrk',' krrRrrzrrRrk',' kRrzrrrRrRrk','  krrrrrrRrRk','  kkkRRRRkkk']
  };
  const garments={
    armor:   [' VyVTVyV',' kVVVvVk',' VWWVVvV','  VvVvV','  VVVvV','  nnTTn','  VvVvV'],
    mantle:  [' WTBBTW',' WTCCTW',' kWBWBk',' kWTTWk',' kWWWyk',' kTTTTk',' BBWWBB',' CABBAAC','kTBBABBTk'],
    overalls:[' TBBBT',' TCBBT',' oToTo',' nBBBn',' nBCBn',' nnynn',' nBBBn'],
    clerk:   [' WWWTW','  WWTT','  WTW','  TCA','  yAA','  yAA','  TAA'],
    coat:    [' TTWTT','  TWT','  AWT','  AyA','  ACA','  AyA','  nTn'],
    vest:    [' WTTW',' WWWW',' BW W',' BW W',' BTTC',' nTTn',' AWWA'],
    stripes: [' TTrTT',' rrrr','  Rr',' TTTTT',' BBBBB',' TTTTT',' AAAAA'],
    dress:   [' CTTTC','  TCT','  TyT','  TCT','  CCC',' nTTTn',' BCCCB',' CBCBC','kTBBBTk'],
    apron:   [' TBBBT',' TBBBT',' WEEWW',' WEWWW',' WEWWW',' WEEWW',' WEVVW',' VWWWV']
  };
  function sprite(p,role,dir,frame) {
    const def=roles[role];
    const palette={...colors,n:def.hair[0],J:def.hair[1],H:def.hair[2],A:def.coat[0],B:def.coat[1],C:def.coat[2],T:def.trim};

    const side=dir==='right'||dir==='left', back=dir==='up';
    if(dir==='left'){p.translate(22,0);p.scale(-1,1);}
    const bob=frame===0?0:1;
    function stamp(rows,x,y,mirror=false) {
      for(let j=0;j<rows.length;j++) for(let i=0;i<rows[j].length;i++){
        const rgb=palette[rows[j][i]];
        if(!rgb) continue;
        p.fillStyle=rgb;p.fillRect(mirror?x-i:x+i,y+j,1,1);
      }
    }
    // A short mantle leaves room for the braid and for both boots to move.
    // Kept on the travelers' 22 × 27 foot anchor, with a separate silhouette per view.
    if(role==='mira'){
      Object.assign(palette,{k:'#2a2031',n:'#632f39',J:'#a54d39',H:'#d87b4b',q:'#f3a968',
        w:'#ffdaab',f:'#f2ac7e',s:'#df7963',e:'#271f30',i:'#398379',E:'#fff4d5',
        r:'#d64443',R:'#87283e',y:'#ffcb63',o:'#b27543',A:'#303451',B:'#536593',
        v:'#8796b7',W:'#ccd5df',p:'#62404a'});
      const step=frame===1?1:frame===2?-1:0;
      const boot=['kAAk','kopk','kpnk','kkkk'],lift=['kook','kpnk','kkkk'];
      if(side){
        stamp(step<0?lift:boot,7-(step>0?1:0),23);
        stamp(step>0?lift:boot,11+(step<0?1:0),23);
        stamp(['     kkkk','   kkrrRk','  krrrRRk',' krrRRRk','krrRRRk','kRRRkk','kkkk'],2-step,16+bob);
        stamp(['   kkkkkk','  kRrrrRrk',' kRrrrRyyk',' kWWvvkWvk','kyvvvyBvvk',' kABAkppok',' kppkABBvk',' kkkAAABvk',' kkvvyyvkk'],6,15+bob);
        stamp(['   kkkkk','  kJHHJJk','  kHHHJnk',' kJHHJnk',' kJHJJnk','  knHJnk','  knJnk','   kyk','  kJnk','  kkk'],1-step,9+bob);
        stamp(['    kkkkkkk','  kkJHHHHHJkk',' kJHHqqHHHHHJk',' kHHqqHHJJHHHJk',
          'kJHHHJJJHHJvHJnk','kJHHJJJHHJnvWJnk','kJHJnJHHnffwwfJk',
          'kJJnffHJnfweewk','knJnwfJnwwwEewk',' knJnfnwwwwiewk',
          ' knnJnnwsswwwwk','  kknJnfwwwwwk','     kkfffffk'],4,3+bob);
      }else{
        stamp(step>0?lift:boot,6,23);
        stamp(step<0?lift:boot,12,23);
        stamp(['   kkkkkkkkkk','  kRrrrrrrRRRk',' kWvvRrrRyyvWvk','kyvvvRRRyyyvvyk',
          'kAyyABWvvyByyAk',' kBBkBvvvBkBBk',' kookppyyppkook',' kppkBBBBBkppk','  kkvyAAAyvkk','   kkkkkkkkk'],3,14+bob);
        if(back){
          stamp(['  kRRRRRRRRk',' krrrrrrrrRRk',' kRrrrRRrrrRk',' kRrrRRrrrRRk',
            'kRrrRRrrrRRRk','kRrRRrrrRRRRk','kRRRrrRRRRRk',' kkRRRRRRkk','   kkkkkk'],4,15+bob);
          stamp(['    kkkkkkk','  kkJHHHHJJkk',' kJHqqqHHHHJJk',' kHHHHHHJHHJJk',
            'kJHHHJJJHJJJJnk','kJHHJJJHJJHJnnk','kJHJJJnnJJJJnnk','knJJJnnnJJJnnJk',
            'knJJnJJJJJJnnJk',' knnJJJJJJnnJnk',' knnJJJJJnnnnk',' kJknnnnnnnkJk','  k  kkkkk  k'],3,4+bob);
          stamp(['  kyyyk',' knJJJJk',' kJHHJnk','kJHHJJnk','kJHJJnk',' knJJJnk',' knHHJnk',
            '  knJJk','  kHJnk','   knk','   kyk','  knJk',' kJJnk',' kkkk'],7+step,8+bob);
        }else{
          stamp(['     kkkkkkk','   kkJHHHHJJkk','  kJHqqHJHHHJnk',' kJHHHHJJnJHHJnk',
            ' kJHHJJnWvnJJHnk','kJHHJJnvWvvnJJnk','kJHJJnffvfwnJJnk',
            'knJJfeewwwweewnk','knJnweEwwwwEewnk','knJfweiwwwwiewfk',
            ' kJnsswwwwwwssnk',' kJknfwwRRwwfnJk',' knk kffssffk nk','  k  RrrrrRyk k'],2,3+bob);
          stamp([' knk','kJHnk','knJnk',' kJnk',' kyk','kJnk',' kk'],16-step,13+bob);
        }
      }
      stamp(['     kkkk','   kkrrrRk','  krrrRRkk',' krRkkk',' kyRk','  k'],side?4:back?10:11,bob,back);
      return;
    }

    const mask=side?(frame?masks.sideFeetB:masks.sideFeetA):(frame?masks.frontFeetB:masks.frontFeetA);
    stamp(mask,side?7:frame===2?16:5,23,!side&&frame===2);
    // A fold at the hem connects each boot to the body in the stride frames.
    stamp(['kpppppppk',' kpppppk'],6,21+bob);
    if(!side) {
      stamp(masks.sleeve,2,14+bob+(frame===1?1:0));
      stamp(masks.sleeve,19,14+bob+(frame===2?1:0),true);
    }
    stamp(side?masks.bodySide:back?masks.bodyBack:masks.bodyFront,side?6:4,13+bob);
    if(back) {
      if(def.style==='mantle') stamp(['WTBBBBTW','WCBBBBTW','WBBBBBTW','WBBBBBTW','WABBAATW','WTAAAAWT','TTTTTTTT'],7,15+bob);
      else if(def.style==='armor')stamp(['VVVvVVV',' WVVVV',' VVVvv','  VvV',' ooTT'],7,15+bob);
      else if(def.style==='overalls'||def.style==='apron')stamp(['T     T',' T   T','  T T','   T','  T T',' T   T','TTTTTTT'],7,14+bob);
      else if(def.style==='stripes')stamp(['ETTTTTE','TTTTTTT','AA T AA','TTTTTTT','BBBBBBB','TTTTTTT'],7,15+bob);
      else stamp(['CTTTTT','    T','    A','    A','  TTT'],7,14+bob);
    } else if(side) {
      stamp(masks.sleeve,7,15+bob+(frame===2?1:0));
      if(def.style==='mantle') stamp(['WTB','WCW','WTW','WTW','WTW','WTW','WBW','WTT'],11,14+bob);
      else if(def.style==='armor')stamp(['VVVV','WWVv','VvVv','VVvv','nnTT','VvVv'],11,15+bob);
      else stamp(['TT','TC','TW',' T'],12,15+bob);
    } else {
      stamp(garments[def.style],def.style==='mantle'?6:7,14+bob);
    }
    stamp(side?masks.headSide:back?masks.headBack:masks.headFront,3,4+bob);
    const hat=def.hat;
    const hatY={crown:0,plume:0,steel:2,straw:3,knit:2,wrap:3,sailor:3,curls:4,bun:2,tuft:3,kerchief:3}[hat];
    stamp(hats[hat],hat==='straw'?2:hat==='crown'?2:3,hatY+bob);
    if(!back){
      if(role==='toa'){
        const glasses=side?['     kVVVk','   VVkwfik','     kVVVk']:[' kVVVk kVVVk',' kwwikVkwwik',' kVVVk kVVVk'];
        stamp(glasses,side?7:4,10+bob);
      }
      if(role==='keeper' || role==='merchant'){
        stamp(side?['   JHk','   nJk']:[' JHH HHJ','  Jn nJ'],side?12:7,13+bob);
      }
      if(role==='lieve' || role==='resident') stamp(['y'],side?10:7,14+bob);
    }
    if((hat==='plume'||hat==='steel') && side){
      stamp(['kVVVv',' kVk','  kvk','  kVk'],5,8+bob);
    }
    // Props change hands visually on a turn. A back view keeps objects at the
    // outside edge of the silhouette rather than covering the head.
    const anchor=side?5:back?17:3;
    if(def.item==='shield') {
      stamp([' kkk','kyVyk','kVWVk','kVVvk','kVVvk',' kvk','  k'],anchor-1,16+bob);
      const spear=side?17:back?2:19;
      stamp([' k',' V','VVV',' k',' o',' o',' o',' o',' o',' o',' o',' k'],spear-1,12+bob);
    } else if(def.item==='staff') {
      const sx=side?17:back?2:19;
      stamp([' k ','kyk','yGg',' k ',' o ',' T ',' o ',' o ',' o ',' o ',' o ',' o ',' o ',' k '],sx-1,9+bob);
    } else if(def.item==='lamp') {
      stamp([' kk ','k  k',' kkk','koyok','kzyyk','kzyyk',' koyk',' kkk'],anchor-1,17+bob);
    } else if(def.item==='pouch') {
      stamp([' kkk','koook','kyyyk','kJook',' kkk'],anchor,18+bob);
    } else if(def.item==='book') {
      stamp([' kkkk','kRrRk','kRyyk','kRrRk','kWEWk',' kkk'],anchor-1,17+bob);
    } else if(def.item==='rope') {
      stamp([' kyyk','ky  ok','ko  yk',' kyyk','  ok'],anchor,17+bob);
    }
  }
  function draw(ctx,id,dir,x,y,frame=0) {
    if(id==='grandMerchant'&&window.GrandMarket?.sprite.naturalWidth){
      ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(GrandMarket.sprite,Math.round(x)-14,Math.round(y)-28,28,28);ctx.restore();return
    }
    const role=Object.hasOwn(roles,id)?id:(aliases[id]||'resident');
    const face=['up','left','right'].includes(dir)?dir:'down';
    const phase=((Math.floor(frame)%3)+3)%3;
    const key=role+'/'+face+'/'+phase;
    const cv=FieldSprites.get(ctx.canvas,'person/'+key,22,27,p=>sprite(p,role,face,phase));
    if(role==='child'){
      ctx.save();ctx.imageSmoothingEnabled=false;
      ctx.drawImage(cv,Math.round(x)-9,Math.round(y)-21,18,21);ctx.restore();
    } else ctx.drawImage(cv,Math.round(x)-11,Math.round(y)-27);
  }
  function drawNPC(ctx,npc,x,y,frame=0){draw(ctx,npc.role||npc.kind||npc.id,npc.dir,x,y,frame);}
  return Object.freeze({draw,drawNPC,roles:Object.freeze(Object.keys(roles))});
})();
