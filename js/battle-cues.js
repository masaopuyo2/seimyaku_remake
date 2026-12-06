// Short, screen-space transitions. The battle model, random stream and audio
// never enter this renderer. A timer completes each cue even in a hidden tab.
window.BattleCues = (() => {
  'use strict';
  const durations={encounter:400,boss:700,win:520,lose:650,escape:300};
  const clamp=t=>Math.max(0,Math.min(1,t));
  const ease=t=>t*t*(3-2*t);
  function rect(ctx,x,y,w,h,color){
    ctx.fillStyle=color;
    ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }
  function star(ctx,x,y,n,shadow,light){
    rect(ctx,x-1,y-n,3,2*n+1,shadow);
    rect(ctx,x-n,y-1,2*n+1,3,shadow);
    rect(ctx,x-2,y-2,5,5,shadow);
    rect(ctx,x,y-n+1,1,2*n-1,light);
    rect(ctx,x-n+1,y,2*n-1,1,light);
    rect(ctx,x-1,y-1,3,3,light);
  }
  function encounter(ctx,w,h,p,boss){
    const midX=Math.floor(w/2),midY=Math.floor(h*.46);
    const strata=12, band=Math.ceil(h/strata);
    const t=ease(clamp((p-(boss ? .16 : .04))/(boss ? .80 : .90)));
    const edge=boss?'#98734e':'#688f83',shine=boss?'#cea66a':'#a2c0a3';
    for(let i=0;i<strata;i++){
      const y=i*band, distance=Math.abs((y+band*.5-midY)/h);
      const open=clamp(t*1.55-distance*.85);
      const cut=Math.round((midX+6)*open);
      // Staggered seams break the silhouette into short mineral strata.
      const seam=midX + ((i*11)%15-7)*(1-open);
      const left=Math.max(0,Math.round(seam-cut)),right=Math.min(w,Math.round(seam+cut));
      const ink=i%3===0?'#18292e':'#122126';
      rect(ctx,0,y,left,band,ink);rect(ctx,right,y,w-right,band,ink);
      if(left>0){
        rect(ctx,left-3,y,3,band,'#30413c');
        rect(ctx,left-1,y,1,Math.max(2,band*.58),edge);
      }
      if(right<w){
        rect(ctx,right,y,2,band,'#30413c');
        rect(ctx,right,y+band*.43,1,band*.53,edge);
      }
      if(i%3===1&&left>4)rect(ctx,left-4,y,4,1,shine);
      if(i%3===2&&right<w-4)rect(ctx,right,y+band-1,4,1,shine);
    }
    if(boss&&p<.54){
      const pulse=Math.sin(Math.PI*p/.54);
      const n=2+Math.round(6*pulse),d=n+3;
      ctx.globalAlpha=Math.min(1,pulse*1.8);
      star(ctx,midX,midY,n,'#856349','#e6c285');
      for(const k of [-1,1]){
        rect(ctx,midX+k*d,midY,1,1,'#c79860');
        rect(ctx,midX,midY+k*d,1,1,'#c79860');
      }
      ctx.globalAlpha=1;
    }
  }
  function victory(ctx,w,h,p){
    const glow=Math.sin(Math.PI*p),cx=Math.round(w*.5),cy=Math.round(h*.44);
    ctx.globalAlpha=glow*.17;rect(ctx,0,0,w,h,'#d9bf81');
    const span=Math.round(w*.47*ease(clamp(p/.68)));
    ctx.globalAlpha=glow*.82;
    for(const side of [-1,1]){
      const x=side<0?cx-span:cx+5;
      rect(ctx,x,cy,Math.max(0,span-5),1,'#e0c77d');
      const tip=cx+span*side;
      rect(ctx,tip-1,cy-1,3,3,'#edd591');
    }
    const pulse=Math.sin(Math.PI*clamp(p/.86));
    if(pulse>0)star(ctx,cx,cy,2+Math.round(6*pulse),'#997b48','#ffe5a1');
    // Fixed positions for the few surrounding glints, with stepped lifetimes.
    for(let i=0;i<12;i++){
      const t=clamp((p-.10-(i%3)*.07)/.64);
      if(t===0||t===1)continue;
      const angle=(i+.5)*Math.PI/6;
      const r=(5+ease(t)*Math.min(w,h)*.27)*(i%2?.72:1);
      const x=cx+Math.cos(angle)*r,y=cy+Math.sin(angle)*r*.54;
      ctx.globalAlpha=Math.sin(Math.PI*t)*.9;
      if(i%3===0)star(ctx,x,y,2,'#ad914f','#ffe5a1');
      else rect(ctx,x,y,2,1,'#e8d592');
    }
    ctx.globalAlpha=1;
  }
  function defeat(ctx,w,h,p){
    const depth=ease(clamp(p/.58))*(1-.79*ease(clamp((p-.65)/.35)));
    ctx.globalAlpha=.62*depth;rect(ctx,0,0,w,h,'#0c1822');
    const band=Math.ceil(h/12);
    for(let i=0;i<12;i++){
      const f=clamp((p*1.65-(11-i)*.035));
      ctx.globalAlpha=.40*depth*f;
      rect(ctx,0,i*band,w,band,'#07111c');
      ctx.globalAlpha=.15*depth*(1-f);
      rect(ctx,0,i*band,w,1,'#72828c');
    }
    ctx.globalAlpha=1;
  }
  function retreat(ctx,w,h,p){
    const bands=14, height=Math.ceil(h/bands);
    for(let i=0;i<bands;i++){
      const t=clamp(p*1.38-((i*5)%7)*.047), x=Math.round(w*(1-ease(t)));
      rect(ctx,x+2,i*height,w-x,height,'#16262b');
      rect(ctx,x,i*height,2,height,'#4a655d');
      if(t>0&&t<1&&i%3!==0)rect(ctx,x-6-i%5,i*height+2,4+i%5,1,'#b7b893');
    }
  }
  function play(screen,kind){
    const time=durations[kind];
    if(!time)return null;
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    if(!ctx)return null;
    canvas.className='bf-cue';canvas.setAttribute('aria-hidden','true');
    screen.append(canvas);screen.dataset.bfCue=kind;
    const pixel=Math.max(3,Math.round(Math.min(screen.clientWidth,screen.clientHeight)/115));
    const w=canvas.width=Math.max(1,Math.round(screen.clientWidth/pixel));
    const h=canvas.height=Math.max(1,Math.round(screen.clientHeight/pixel));
    let resolve,frame=0,timer=0,lastTick=-1,done=false;
    const finished=new Promise(r=>{resolve=r;});
    const start=performance.now();
    function end(){
      if(done)return;
      done=true;clearTimeout(timer);cancelAnimationFrame(frame);
      canvas.remove();delete screen.dataset.bfCue;resolve();
    }
    function draw(now){
      const tick=Math.floor((now-start)*30/1000),p=clamp((now-start)/time);
      if(p>=1){end();return;}
      if(tick!==lastTick){
        lastTick=tick;ctx.clearRect(0,0,w,h);
        switch(kind){
          case 'encounter':case 'boss':encounter(ctx,w,h,p,kind==='boss');break;
          case 'win':victory(ctx,w,h,p);break;
          case 'lose':defeat(ctx,w,h,p);break;
          case 'escape':retreat(ctx,w,h,p);break;
        }
      }
      frame=requestAnimationFrame(draw);
    }
    timer=setTimeout(end,time);
    draw(start);
    return {finished,cancel:end};
  }
  return Object.freeze({play});
})();
