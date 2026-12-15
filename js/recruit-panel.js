// Fit an original monster bitmap to an examination-sized portrait.
window.MonsterCeremonyArt = (() => {
  'use strict';
  // The same species may be recruited in different editions. Dimensions
  // alone cannot distinguish sprites with different margins.
  const boxes=new Map();
  function bounds(art,species) {
    const w=art?.naturalWidth,h=art?.naturalHeight,src=art?.currentSrc||art?.src;
    if(!w||!h||!src)return null;
    if(boxes.has(src))return boxes.get(src);
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    const c=canvas.getContext('2d',{willReadFrequently:true});
    let pixels;
    try{c.drawImage(art,0,0);pixels=c.getImageData(0,0,w,h).data;}catch{return null;}
    let left=w,top=h,right=-1,bottom=-1;
    for(let i=0;i<w*h;i++){
      if(pixels[4*i+3]<42)continue;
      const x=i%w,y=Math.floor(i/w);
      left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);
    }
    if(right<left)return null;
    const box={w,h,left,top,width:right-left+1,height:bottom-top+1};
    boxes.set(src,box);return box;
  }

  function fit(frame, art, species, centerY=.5) {
    const width=frame.clientWidth,height=frame.clientHeight;
    const nativeWidth=art?.naturalWidth,nativeHeight=art?.naturalHeight;
    if(!width||!height||!nativeWidth||!nativeHeight)return;
    const {left,top,width:inkWidth,height:inkHeight}=bounds(art,species)||
      {left:0,top:0,width:nativeWidth,height:nativeHeight};
    const maxScale=Math.min(width*.90/inkWidth,height*.88/inkHeight);
    const density=window.devicePixelRatio||1;
    const whole=Math.floor(maxScale);
    const deviceStep=Math.floor(maxScale*density)/density;
    const scale=whole>=maxScale*.86?whole:(deviceStep||maxScale);
    const box=frame.getBoundingClientRect();
    const snap=(position,origin)=>Math.round((position+origin)*density)/density-origin;
    Object.assign(art.style,{
      width:nativeWidth*scale+'px',height:nativeHeight*scale+'px',
      left:snap(width*.5-(left+inkWidth*.5)*scale,box.left+frame.clientLeft)+'px',
      top:snap(height*centerY-(top+inkHeight*.5)*scale,box.top+frame.clientTop)+'px'
    });
  }

  function watch(frame, art, species) {
    const update=()=>fit(frame,art,species);
    art.addEventListener('load',update,{once:true});
    const observer=new ResizeObserver(()=>{
      if(frame.isConnected)update();
      else observer.disconnect();
    });
    observer.observe(frame);
    update();
  }

  return Object.freeze({bounds,fit,watch});
})();

// A presentation of already-awarded individuals. This module never draws from
// the battle's random stream and never writes to the roster or its inventory.
window.RecruitPanel = (() => {
  'use strict';
  const turn = Math.PI * 2;
  let nextId = 0;

  function element(tag, className, value) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (value != null) el.textContent = value;
    return el;
  }

  // Paint an engraved astrolabe and its joining light directly on a two-CSS-
  // pixel grid. Bresenham lines keep highlights crisp around the bevels.
  function paintSky(canvas, progress) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width, h = canvas.height, cx = Math.floor(w/2), cy = Math.floor(h*.49);
    const radius = Math.floor(Math.min(w*.38,h*.43));
    ctx.clearRect(0,0,w,h);
    function dot(x,y,color) {
      ctx.fillStyle=color;
      ctx.fillRect(Math.round(x),Math.round(y),1,1);
    }
    function line(x,y,endX,endY,color) {
      x=Math.round(x);y=Math.round(y);endX=Math.round(endX);endY=Math.round(endY);
      const dx=Math.abs(endX-x),dy=-Math.abs(endY-y),sx=x<endX?1:-1,sy=y<endY?1:-1;
      let error=dx+dy;
      for (;;) {
        dot(x,y,color);
        if (x===endX && y===endY) break;
        const twice=error*2;
        if(twice>=dy){error+=dy;x+=sx;}
        if(twice<=dx){error+=dx;y+=sy;}
      }
    }
    function star(x,y,r,color,heart) {
      line(x-r,y,x+r,y,color);line(x,y-r,x,y+r,color);dot(x,y,heart);
    }
    function ring(r,sides,color,offset=0) {
      for(let i=0;i<sides;i++){
        const a=turn*i/sides+offset,b=turn*(i+1)/sides+offset;
        line(cx+Math.cos(a)*r,cy+Math.sin(a)*r,cx+Math.cos(b)*r,cy+Math.sin(b)*r,color);
      }
    }
    // Sparse stars and the two arms of the compass are painted once at rest.
    for(let i=0;i<54;i++){
      const x=(i*71+17)%w,y=(i*53+11)%h;
      if((x-cx)**2+(y-cy)**2<radius**2*.6)continue;
      if(i%12===0)star(x,y,1,'#61796a','#c3b77d');
      else dot(x,y,i%4===0?'#637971':'#344e4b');
    }
    ring(radius,32,'#456360',turn/64);
    ring(radius-3,32,'#2d4b49',turn/64);
    ring(radius*.79,8,'#355452');
    for(let i=0;i<48;i++){
      const a=i*turn/48,s=Math.sin(a),c=Math.cos(a),major=i%6===0;
      line(cx+c*(radius+1),cy+s*(radius+1),cx+c*(radius+(major?4:2)),cy+s*(radius+(major?4:2)),major?'#a19864':'#46615a');
    }
    for(const side of [-1,1]){
      const at = x=>cx+side*x;
      line(at(radius+7),cy,at(w*.38),cy,'#526760');
      line(at(w*.38+2),cy,at(w*.39+2),cy,'#a19662');
      const x=at(radius+12);star(x,cy,2,'#a49667','#ebd293');
    }
    if(progress>=1)return;
    const arrival=Math.min(1,progress/.56);
    // Trails travel on stepped curved paths, gathering around the silhouette.
    for(let i=0;i<32;i++){
      const delay=(i%7)*.032,t=Math.min(1,Math.max(0,(arrival-delay)/(1-delay)));
      if(t===0||t===1)continue;
      const angle=i*2.39996+(1-t)*.49;
      const d=(1-t*t)*(.32+(i%6)*.055)*Math.min(w,h*1.9);
      const x=cx+Math.cos(angle)*d,y=cy+Math.sin(angle)*d*.69;
      const bright=i%4===0;
      line(x+Math.cos(angle)*2,y+Math.sin(angle)*2,x,y,'#978852');
      bright?star(x,y,1,'#dbb96c','#fff0bb'):dot(x,y,'#f4d388');
    }
    if(progress>.41 && progress<.94){
      const t=(progress-.41)/.53;
      for(let i=0;i<14;i++){
        const a=turn*i/14+.17,d=radius*(.34+t*.95);
        const x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d;
        if(t<.7&&i%3===0)star(x,y,2,'#d1ae69','#fff0c3');
        else dot(x,y,t<.55?'#f0d085':'#a9976b');
      }
    }
  }

  function open(host,{members,portrait,reduced=false,onAcknowledge,onComplete}) {
    const seen=new Set();
    const queue=members.filter(member=>{
      if(seen.has(member.uid))return false;
      seen.add(member.uid);return true;
    });
    if(!queue.length)return null;
    const id='recruit-panel-'+(++nextId);
    const dialog=element('dialog','recruit-panel');
    dialog.setAttribute('aria-labelledby',id+'-title');
    dialog.setAttribute('aria-describedby',id+'-name '+id+'-facts');
    dialog.tabIndex=-1;
    const card=element('div','rp-card');
    const heading=element('h2','rp-heading','仲間になった！');
    heading.id=id+'-title';
    const stage=element('div','rp-stage'),sky=element('canvas','rp-sky');
    sky.setAttribute('aria-hidden','true');stage.append(sky);
    const name=element('h3','rp-name'); name.id=id+'-name';name.dataset.recruitName='';
    const facts=element('dl','rp-facts');facts.id=id+'-facts';
    const fields={};
    for(const [key,caption] of [['Rank','ランク'],['Size','サイズ'],['Level','レベル'],['Destination','加入先']]){
      const cell=element('div','rp-fact'),value=element('dd');
      value.dataset['recruit'+key]='';
      fields[key]=value;cell.append(element('dt','',caption),value);facts.append(cell);
    }
    const confirm=element('button','rp-confirm');
    confirm.type='button';confirm.dataset.recruitConfirm='';
    const step=element('span','rp-count');
    const foot=element('div','rp-footer');foot.append(step,confirm);
    card.append(heading,stage,name,facts,foot);dialog.append(card);
    host.append(dialog);

    let index=0,active=true,frame=0,readyTimer=0,started=0,readyAt=0,lastTap=-Infinity;
    let art=null,heldKey='',pointerReady=null,paintedFrame=-1;
    const quiet=reduced||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    dialog.classList.toggle('rp-quiet',quiet);

    function draw(now) {
      const progress=quiet?1:Math.min(1,(now-started)/900);
      const tick=Math.floor(progress*24);
      if(tick!==paintedFrame){paintedFrame=tick;paintSky(sky,tick/24);}
      if(progress<1&&active)frame=requestAnimationFrame(draw);
    }
    function fit() {
      if(!active||!stage.clientWidth||!stage.clientHeight)return;
      const w=stage.clientWidth,h=stage.clientHeight,cw=Math.max(1,Math.round(w/2)),ch=Math.max(1,Math.round(h/2));
      if(sky.width!==cw||sky.height!==ch){
        sky.width=cw;sky.height=ch;paintedFrame=-1;
        cancelAnimationFrame(frame);draw(performance.now());
      }
      window.MonsterCeremonyArt.fit(stage,art,queue[index].species,.49);
    }
    const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(fit);
    observer?.observe(stage);
    window.addEventListener('resize',fit);

    function present() {
      const member=queue[index];
      const source=portrait?.(member);
      const original=source?.tagName==='IMG'?source:MonsterArt.image(member.species);
      art?.remove();
      art=element('img','rp-portrait');art.dataset.recruitPortrait='';
      art.alt=member.name;art.draggable=false;
      art.addEventListener('load',fit,{once:true});
      art.src=typeof source==='string'?source:original?.currentSrc||original?.getAttribute('src')||'';
      stage.append(art);
      dialog.dataset.recruitUid=member.uid;dialog.dataset.recruitBody=member.size;
      name.textContent=member.name;
      fields.Rank.textContent=member.rank;fields.Size.textContent=member.size;
      fields.Level.textContent='Lv.'+member.level;fields.Destination.textContent=member.destination;
      step.hidden=queue.length===1;step.textContent=(index+1)+' / '+queue.length;
      step.setAttribute('aria-label',queue.length+'体中の'+(index+1)+'体目');
      confirm.textContent=index===queue.length-1?'確認':'次の仲間へ';
      confirm.disabled=true;heldKey='';pointerReady=null;paintedFrame=-1;
      card.classList.remove('rp-appearing');
      void card.offsetWidth;
      card.classList.add('rp-appearing');
      if(!dialog.open)dialog.showModal();
      dialog.focus({preventScroll:true});
      started=performance.now();readyAt=started+(quiet?380:890);
      clearTimeout(readyTimer);cancelAnimationFrame(frame);fit();cancelAnimationFrame(frame);draw(started);
      readyTimer=setTimeout(()=>{
        if(!active)return;
        // Remove the stepped tracks so every browser settles on the
        // unanimated final pixels and full text contrast while awaiting input.
        card.classList.remove('rp-appearing');
        confirm.disabled=false;confirm.focus({preventScroll:true});
      },Math.ceil(readyAt-started));
    }
    function destroy() {
      if(!active)return;
      active=false;observer?.disconnect();window.removeEventListener('resize',fit);
      clearTimeout(readyTimer);cancelAnimationFrame(frame);
      if(dialog.open)dialog.close();
      dialog.remove();
    }
    function acknowledge() {
      if(!active||confirm.disabled||performance.now()<readyAt)return;
      confirm.disabled=true;
      if(onAcknowledge?.(queue[index].uid)===false){
        confirm.disabled=false;confirm.focus({preventScroll:true});return;
      }
      if(!active)return;
      if(++index<queue.length){present();return;}
      destroy();onComplete?.();
    }
    function freshGesture() {
      const now=performance.now();
      const fresh=now>=readyAt&&now-lastTap>=285;
      lastTap=now;return fresh;
    }
    dialog.addEventListener('pointerdown',e=>{
      e.stopPropagation();
      pointerReady=e.isPrimary&&e.button===0&&card.contains(e.target)&&performance.now()>=readyAt;
    });
    dialog.addEventListener('pointercancel',()=>{pointerReady=false;});
    dialog.addEventListener('click',e=>{
      e.stopPropagation();
      if(!card.contains(e.target))return;
      // Native accessibility actions can synthesize a click without a pointer.
      // Touch browsers may issue a compatibility mouse press immediately
      // before the one click. Debounce completed clicks, not both presses.
      const startedHere=pointerReady ?? (e.detail===0);
      pointerReady=null;
      if(freshGesture() && startedHere)acknowledge();
    });
    dialog.addEventListener('keydown',e=>{
      e.stopPropagation();
      if(e.key==='Tab'){e.preventDefault();(confirm.disabled?dialog:confirm).focus({preventScroll:true});return;}
      if(!['Enter',' ','Spacebar','Escape'].includes(e.key))return;
      e.preventDefault();
      if(e.key!=='Escape'&&!e.repeat&&!heldKey&&freshGesture())heldKey=e.key;
    });
    dialog.addEventListener('keyup',e=>{
      e.stopPropagation();
      if(!['Enter',' ','Spacebar','Escape'].includes(e.key))return;
      e.preventDefault();
      if(heldKey===e.key){heldKey='';acknowledge();}
    });
    dialog.addEventListener('cancel',e=>e.preventDefault());
    present();
    return {destroy};
  }
  return Object.freeze({open});
})();
