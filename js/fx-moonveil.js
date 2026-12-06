/* 宵月の翳り. The silk is sampled in narrow warp strips: its embroidered
   surface bends, twists and tears as it moves through the original arena. */
window.MoonveilFX = (() => {
  'use strict';
  const DURATION=3280, IMPACT=.671, PI=Math.PI, TAU=2*PI;
  const tex={
    silk:[0,563,96,32], cut:[103,559,104,44], moth:[212,562,32,24],
    gauze:[249,562,40,18], halo:[335,558,74,74],
    petal:[[297,562,13,8],[313,562,13,8]]
  };
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const phase=(t,a,b)=>clamp((t-a)/(b-a));
  const smooth=(t,a,b)=>{const u=phase(t,a,b);return u*u*(3-2*u);};
  const bell=(t,a,b,c,d)=>smooth(t,a,b)*(1-smooth(t,c,d));
  const lerp=(a,b,t)=>a+(b-a)*t;
  const frac=n=>n-Math.floor(n);
  const noise=n=>frac(Math.sin(n*45.119+13.74)*36271.435);
  function rect(ctx,img,s,x,y,w,h){ctx.drawImage(img,s[0],s[1],s[2],s[3],x,y,w,h);}
  // width/height are arena pixels. The two sampled rows cross through one
  // another when a fold turns inside out, instead of fading between poses.
  function woven(ctx,img,s,from,to,shape,lo,hi,alpha,thickness,twist,fieldHeight=0){
    lo=clamp(lo);hi=clamp(hi);if(hi-lo<.005||alpha<.008||Math.abs(to-from)<3)return;
    const span=to-from,baseAlpha=ctx.globalAlpha;
    const columns=Math.max(8,Math.min(78,Math.ceil(Math.abs(span)*(hi-lo)/4)));
    ctx.save();
    for(let j=0;j<columns;j++){
      const p=lerp(lo,hi,j/columns),q=lerp(lo,hi,(j+1)/columns),u=(p+q)*.5;
      const crimp=twist?twist(u):1;
      const widthFactor=smooth(u,0,.09)*(1-smooth(u,.975,1));
      const leading=smooth(u,lo,Math.min(lo+.045,hi))*(1-smooth(u,Math.max(lo,hi-.06),hi));
      const h=Math.max(.9,Math.abs(crimp)*thickness(u)*(.28+.72*widthFactor));
      const x=from+u*span, edgeWidth=Math.abs((q-p)*span)+.65;
      ctx.globalAlpha=baseAlpha*alpha*(.24+.76*leading);
      const y=fieldHeight?clamp(shape(u),h*.5+.5,fieldHeight-h*.5-.5):shape(u);
      const left=Math.floor(s[2]*p),right=Math.ceil(s[2]*q);
      const sx=s[0]+left,sw=Math.max(1,right-left);
      if(span>0&&crimp>=0)ctx.drawImage(img,sx,s[1],sw,s[3],x-edgeWidth*.5,y-h*.5,edgeWidth,h);
      else{
        ctx.save();ctx.translate(x,y);ctx.scale(span<0?-1:1,crimp<0?-1:1);
        ctx.drawImage(img,sx,s[1],sw,s[3],-edgeWidth*.5,-h*.5,edgeWidth,h);ctx.restore();
      }
    }
    ctx.restore();
  }
  function dusk(ctx,w,h,t){
    const a=bell(t,.005,.24,.70,.97);if(a<.004)return;
    ctx.save();ctx.globalAlpha*=a*.42;
    ctx.fillStyle='#20182f';ctx.fillRect(0,0,w,h);ctx.restore();
  }
  // A 60-texel moon shares the native ink and cluster scale of the miner.
  // Large theatre projections get a separately inked 120-texel cel. Both
  // share the same geology; the moving terminator is a 1-texel shade break.
  function globe(ctx,img,x,y,r,t){
    const a=bell(t,.024,.16,.758,.91);if(a<=0)return;
    const rise=1-smooth(t,.022,.235),d=r*(1-.24*rise+.04*smooth(t,.37,.54));
    const cy=y+rise*r*.24-r*.075*smooth(t,.71,.90);
    const occult=smooth(t,.235,.594),reopen=smooth(t,.705,.915);
    const m=ctx.getTransform(),large=2*d*Math.hypot(m.a,m.b)>89;
    const size=large?120:60,n=large?80:90;
    const i=Math.round((n-1)*(2.015*occult+1.03*reopen)/3.045);
    ctx.save();ctx.translate(x,cy);ctx.globalAlpha*=a;
    ctx.save();ctx.globalAlpha*=.31+.45*bell(t,.40,.57,.71,.85);
    rect(ctx,img,tex.halo,-1.23*d,-1.23*d,2.46*d,2.46*d);ctx.restore();
    ctx.drawImage(img,(i%10)*(size+2),(large?640:0)+Math.floor(i/10)*(size+2),size,size,-d,-d,2*d,2*d);
    const pearl=bell(t,.44,.565,.606,.672);
    if(pearl>.01){
      const px=-d*.72,py=d*.657,u=2*d/size;
      ctx.save();ctx.globalAlpha*=pearl;
      ctx.fillStyle='#a282c8';ctx.fillRect(px-3*u,py-u,u*7,u*2);
      ctx.fillStyle='#ecdafa';ctx.fillRect(px-u,py-u*2,u*3,u*5);
      ctx.fillStyle='#fff0d4';ctx.fillRect(px-u,py,u*3,u);ctx.restore();
    }
    ctx.restore();
  }
  function longVeils(ctx,img,w,h,t,mx,my,r,mid,foreground,ranked){
    const dir=mid.x>=mx?1:-1;
    const near=foreground,open=smooth(t,near?.15:.075,near?.490:.363);
    const retreat=smooth(t,near?.48:.58,near?.735:.795);
    const alpha=bell(t,near?.14:.08,near?.29:.19,near?.57:.55,near?.75:.77)*(near?.80:.41);
    if(alpha<.006)return;
    const range=Math.min(w*.88,Math.abs(mid.x-mx)*(near?.80:.94)+r*(near?1.51:2.02));
    const start=mx-dir*(near?r*1.48:r*1.23),end=start+dir*range;
    const x0=ranked?clamp(start,1,w-1):start,x1=ranked?clamp(end,1,w-1):end;
    const lift=smooth(t,.35,.58),furl=smooth(t,.68,.91);
    const sy=(near?.57:-.56)*r;
    const y0=my+sy+(near?.10:-.08)*r*lift;
    const y1=mid.y+(near?.39:-.22)*r+(near?-.54:.24)*r*furl;
    const shape=u=>lerp(y0,y1,u)+Math.sin((u*(near?1.53:1.21)-t*(near?.74:.66)+(near?.22:.42))*TAU)*r*(near?.25:.31);
    const thickness=u=>r*(near?1.10:.81)*(.7+.22*Math.sin(u*3.2+1)+.23*lift);
    const twist=u=>Math.sin((u*(near?.72:.90)-t*.56+(near?.31:.41))*TAU);
    woven(ctx,img,tex.silk,x0,x1,shape,retreat*.998,open,alpha,thickness,twist,ranked?h:0);
  }
  const silhouettes=new WeakMap();
  function shadowOf(sprite){
    if(!sprite||typeof sprite!=='object'||typeof document==='undefined')return null;
    if(silhouettes.has(sprite))return silhouettes.get(sprite);
    const w=sprite.naturalWidth||sprite.width,h=sprite.naturalHeight||sprite.height;
    if(!w||!h)return null;
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const g=c.getContext('2d');g.drawImage(sprite,0,0,w,h);
    g.globalCompositeOperation='source-in';g.fillStyle='#21152f';g.fillRect(0,0,w,h);
    silhouettes.set(sprite,c);return c;
  }
  function localShadow(ctx,img,p,t,order,count,r,dir){
    const arrival=.31+(count>1?order/(count-1)*.15:0);
    const clear=.59+(count>1?order/(count-1)*.045:0);
    const depth=bell(t,arrival,arrival+.115,clear,clear+.12);if(depth<.007)return;
    const pw=p.spriteW||p.boxW||r*.67,ph=p.spriteH||p.boxH||r*.72;
    const width=clamp((p.ranked?p.boxW:pw)*1.09,r*.53,r*1.8),height=clamp((p.ranked?p.boxH:ph)*.70,r*.34,r*.90);
    const cx=p.spriteX??p.x,cy=p.spriteY??p.y;
    const shadow=shadowOf(p.sprite);
    ctx.save();ctx.translate(cx,cy);
    if(shadow){
      // The shadow crossing a target borrows the monster's exact silhouette.
      // Its contour, eyes and local color survive the deliberately partial tint.
      const u=smooth(t,arrival,arrival+.145),edge=-pw*.58+pw*1.2*u;
      ctx.save();ctx.scale(dir,1);ctx.beginPath();ctx.moveTo(-pw*.57,-ph*.53);
      ctx.lineTo(edge+pw*.08,-ph*.53);ctx.quadraticCurveTo(edge-pw*.11,0,edge+pw*.03,ph*.53);
      ctx.lineTo(-pw*.57,ph*.53);ctx.closePath();ctx.clip();ctx.scale(dir,1);
      ctx.globalAlpha*=.55*depth;ctx.drawImage(shadow,-pw*.5,-ph*.5,pw,ph);ctx.restore();
    }
    if(p.ranked)ctx.translate(p.x-cx,p.y-cy);
    const curl=smooth(t,arrival,arrival+.16),leave=smooth(t,clear,clear+.12);
    ctx.save();ctx.globalAlpha*=depth*(.52-.12*order/(count||1));
    ctx.translate(dir*(curl*.35-.33)*width,height*(.19+.09*order-.48*leave));
    ctx.rotate(dir*(-.12+.17*(order%3)+.13*curl));
    ctx.scale(dir*(order%2?-1:1),1);
    rect(ctx,img,tex.gauze,-width*.58,-height*.40,width*(1.04+.24*curl),height*(.36+.35*curl));
    ctx.restore();ctx.restore();
  }
  // The one silver cut curves through all targets. A pass reveals the source
  // from its inner threads to its tip; its darker reversed reflection trails
  // behind and never substitutes a second hit.
  function silverCut(ctx,img,w,h,t,mid,points,r,dir){
    const a=bell(t,.608,.655,.714,.794);if(a<=.002)return;
    const ordered=points.slice().sort((a,b)=>dir*(a.x-b.x)),first=ordered[0],last=ordered.at(-1);
    const ranked=!!first.ranked;
    const start=first.x-dir*r*1.32,end=last.x+dir*r*1.22;
    const xs=ranked?clamp(start,1,w-1):start,xe=ranked?clamp(end,1,w-1):end;
    const blade=ranked?Math.min(r,...points.map(p=>Math.max(15,p.boxH))):r;
    const advance=smooth(t,.611,.672),leave=smooth(t,.697,.803);
    // Bodies of different sizes share a foot line, not a center line. Run
    // the continuous blade through the whole formation in screen order.
    const bend=u=>{
      let base=mid.y;
      if(ranked){
        const x=lerp(xs,xe,u);
        const i=ordered.findIndex(p=>dir*(p.x-x)>=0);
        if(i<0)base=last.y;
        else if(i===0)base=first.y;
        else{
          const a=ordered[i-1],b=ordered[i],dx=b.x-a.x;
          base=lerp(a.y,b.y,Math.abs(dx)<.5?.5:smooth((x-a.x)/dx,0,1));
        }
      }
      return base+blade*(.17-.48*u+.10*Math.sin(u*PI));
    };
    // The arc material itself is a separate painted asset. Do not warp its
    // rising blade into a straight screen-space line.
    woven(ctx,img,tex.cut,xs,xe,bend,leave,advance,a,
      u=>blade*(.74+.29*Math.sin(u*PI)+.19*smooth(t,.64,.69)),
      u=>.87+.13*Math.cos(u*5.2-t*2),ranked?h:0);
    if(t>.64&&t<.737){
      ctx.save();ctx.globalCompositeOperation='screen';
      const p=bell(t,.640,.668,.686,.737);
      woven(ctx,img,tex.cut,xs,xe,u=>bend(u)-blade*.024,Math.max(leave,advance-.34),advance,p*.57,u=>blade*(.58+.18*Math.sin(u*PI)),null,ranked?h:0);
      ctx.restore();
    }
  }
  // A few individual warp threads catch the light on contact. Their shape
  // and inclination change along the sweep; they are not additional hits.
  function contactThreads(ctx,points,t,r,dir){
    for(let i=0;i<points.length;i++){
      const p=points[i],enter=.638+.018*(points.length>1?i/(points.length-1):.6);
      const lit=bell(t,enter,.669,.681+.004*i,.719+.005*i);if(lit<.01)continue;
      const px=p.ranked?p.x:p.spriteX??p.x,py=p.ranked?p.y:p.spriteY??p.y,sw=(p.ranked?p.boxW:p.spriteW)||p.boxW||r;
      const len=clamp(sw*.48,r*.21,r*.71),sy=r*(-.025+.08*noise(i+4)),tilt=(-.24+.10*i)*r;
      ctx.save();ctx.translate(px,py+sy);ctx.scale(dir,1);ctx.globalAlpha*=lit*.83;
      const m=ctx.getTransform(),cell=1/Math.hypot(m.a,m.b);
      const thread=(x0,y0,cx,cy,x1,y1,color)=>{
        ctx.fillStyle=color;
        for(let x=x0;x<x1;x+=cell){
          const u=(x-x0)/(x1-x0),v=1-u;
          const y=v*v*y0+2*v*u*cy+u*u*y1;
          ctx.fillRect(Math.round(x/cell)*cell,Math.round(y/cell)*cell,cell,cell);
        }
      };
      thread(-len*.91,tilt*-.56,-len*.21,-r*.026,len*.75,tilt*.55,'#ecdafa');
      thread(-len*.55,tilt*-.35+r*.054,-len*.14,r*.012,len*(.09+.27*noise(i+10)),tilt*.21,'#98809d');
      ctx.restore();
    }
  }
  function moth(ctx,img,x,y,size,angle,flap,alpha){
    // Actual wing membranes hinge independently around the thorax. The
    // inked moth carries a lunar pattern continuous across its wings.
    const s=tex.moth;ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);ctx.rotate(angle);
    const lift=(1-flap)*.17,wingWidth=size*(.14+.37*flap);
    ctx.translate(0,-size*lift);
    ctx.save();ctx.transform(1,-.16*(1-flap),0,1,0,0);
    ctx.drawImage(img,s[0],s[1],s[2]/2+1,s[3],-wingWidth,-size*.26,wingWidth+size*.008,size*.76);ctx.restore();
    ctx.save();ctx.transform(1,.16*(1-flap),0,1,0,0);
    ctx.drawImage(img,s[0]+s[2]/2-1,s[1],s[2]/2+1,s[3],-size*.008,-size*.26,wingWidth+size*.008,size*.76);ctx.restore();
    ctx.restore();
  }
  function unravel(ctx,img,t,points,r,dir,w){
    if(t<.683)return;
    const count=Math.min(16,7+3*points.length);
    for(let i=0;i<count;i++){
      const p=points[i%points.length],birth=.686+noise(i+3)*.07;
      const u=phase(t,birth,.918+noise(i+27)*.079);if(u<=0||u>=1)continue;
      const size=r*(.095+noise(i+21)*.15),tail=1-smooth(u,.59,1);
      const x=p.x+dir*r*((noise(i+17)-.53)*.47+(.25+noise(i+31)*1.10)*u)+r*Math.sin(u*5+i)*.20*u;
      const y=p.y-r*(.07+(.21+.84*noise(i+14))*Math.sin(u*PI*.86))+r*.42*u*u;
      const spin=i+u*(2+noise(i+42)*5),sw=.17+.83*Math.abs(Math.cos(spin));
      const s=tex.petal[i%2];ctx.save();ctx.translate(x,y);ctx.rotate(spin*.55);
      ctx.globalAlpha=bell(u,0,.09,.52,1)*.90;
      rect(ctx,img,s,-size*sw/2,-size*.23,size*sw,size*.46);ctx.restore();
      if(tail&&i%3===0){
        ctx.fillStyle='rgba(226,206,239,'+(tail*(.29+.22*Math.cos(13*u+i)))+')';
        ctx.fillRect(Math.round(x+r*.038),Math.round(y+r*.04),1,1);
      }
    }
    for(let i=0;i<Math.min(3,1+points.length);i++){
      const u=phase(t,.728+i*.028,.981+i*.006);if(u<=0||u>=1)continue;
      const p=points[(i*2)%points.length];
      const side=p.ranked && (dir>0?w-p.x:p.x)<r ? -dir:dir;
      const lift=p.ranked?Math.min(r,(p.y-2)/1.48):r;
      const x=p.x+side*r*((i===0?.18:-.22)+(.32+.17*i)*u)+r*Math.sin(u*PI*1.8+i)*.17;
      const y=p.y-lift*((.12+i*.095)+(.66+.17*i)*u+.13*Math.sin(u*PI));
      const flap=.24+.75*(.5+.5*Math.sin(u*TAU*(2.8+i*.4)+i));
      moth(ctx,img,x,y,r*(i===0?.78:.40)*(1-.17*u),side*(.15+.31*Math.sin(u*5+i)),flap,bell(u,0,.12,.69,1)*.95);
    }
  }
  function draw(ctx,w,h,t,points,resources,reduced=false){
    const img=resources?.moonveil;
    if(!ctx||!img||!w||!h||t<=0||t>=1||img.complete===false)return;
    const pts=points?.length?points:[{x:w*.60,y:h*.42,scale:1}];
    const mid=pts.reduce((p,v)=>({x:p.x+v.x/pts.length,y:p.y+v.y/pts.length}),{x:0,y:0});
    const r=clamp(Math.min(w,h)*.235,19,94);
    const dir=mid.x>w*.49?1:-1;
    const nearEdge=dir>0?Math.min(...pts.map(p=>p.x)):Math.max(...pts.map(p=>p.x));
    const candidate=dir>0?Math.min(mid.x-w*.26,nearEdge-r*.95):Math.max(mid.x+w*.26,nearEdge+r*.95);
    const ranked=!!pts[0].ranked,halo=ranked?1.30:1.05;
    const mx=clamp(candidate,r*halo,w-r*halo);
    // Use the gap between the two teams on a tall screen. A wide arena
    // has sufficient space above the near-floor target line for a higher moon.
    const moonOffset=mid.y<h*.41?(h>w?.99:.40):-1.04;
    const my=clamp(mid.y+moonOffset*r,r*(ranked?1.35:1.055),h-r*(ranked?1.30:1.07));
    ctx.save();ctx.imageSmoothingEnabled=false;
    if(reduced){
      // Accessibility variant preserves the eclipse, target and return without
      // moving the arena, flicker or repeated wing beats.
      const fade=bell(t,0,.14,.75,1);ctx.globalAlpha=fade;
      dusk(ctx,w,h,.51);globe(ctx,img,mx,my,r,.504);
      longVeils(ctx,img,w,h,.493,mx,my,r,mid,false,ranked);
      silverCut(ctx,img,w,h,.691,mid,pts,r,dir);ctx.restore();return;
    }
    dusk(ctx,w,h,t);
    longVeils(ctx,img,w,h,t,mx,my,r,mid,false,ranked);
    globe(ctx,img,mx,my,r,t);
    for(let i=0;i<pts.length;i++)localShadow(ctx,img,pts[i],t,i,pts.length,r,dir);
    longVeils(ctx,img,w,h,t,mx,my,r,mid,true,ranked);
    silverCut(ctx,img,w,h,t,mid,pts,r,dir);
    contactThreads(ctx,pts,t,r,dir);
    unravel(ctx,img,t,pts,r,dir,w);
    ctx.restore();
  }
  return Object.freeze({duration:DURATION,impact:IMPACT,draw});
})();
