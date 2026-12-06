/* 星鉱断ち. A rigid ore body, opposed chitin jaws, and two separately painted
   fracture faces share a contact plane. Distances below are in ore-local pixels. */
window.StarforgeFX = (() => {
  'use strict';
  const duration=3140, impact=.541, release=.593;
  const atlas=Object.freeze({
    whole:[1,1,48,52], upper:[52,1,48,52], base:[103,1,48,52],
    jawA:[1,55,72,42], jawB:[77,55,72,42],
    dust0:[1,97,32,16], dust1:[37,97,32,16], dust2:[73,97,32,16],
    chip0:[110,101,7,7], chip1:[120,101,7,7], chip2:[130,101,7,7], chip3:[140,101,7,7]
  });
  const seam=[[-24,-9],[-19,-12],[-16,-16],[-13,-16],[-7,-22],[-4,-22],[1,-27],[4,-28],[8,-31],[10,-31],[15,-36],[19,-37],[23,-41]];
  const poles=[[-25,-8],[23,-41]];
  const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
  const n=(a,b,t)=>clamp((t-a)/(b-a));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=u=>u*u*(3-2*u);
  const rise=u=>1-(1-u)**3;
  const pulse=(t,a,b,c)=>t<b?smooth(n(a,b,t)):1-smooth(n(b,c,t));
  function sprite(c,im,k,x,y,w,h){
    const [sx,sy,sw,sh]=atlas[k], matrix=c.getTransform();
    // Close-ups use the atlas's second, hand-retouched plane. At native battle
    // pitch a single authored texel maps to approximately one caster texel.
    const detail=Math.hypot(matrix.a,matrix.b)*w/sw>1.48 ? 2 : 1;
    const sheetY=detail===2 ? 114 : 0;
    c.drawImage(im,sx*detail,sheetY+sy*detail,sw*detail,sh*detail,x,y,w,h??w*sh/sw);
  }
  function path(c,points,close=false){
    c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);if(close)c.closePath();
  }
  function line(c,points,color,width=1){
    // Trace the same one-cell staircase as the outlines in the bitmap.
    c.fillStyle=color;const weight=Math.max(1,Math.round(width)),bias=Math.floor(weight/2);
    for(let i=1;i<points.length;i++){
      let x=Math.round(points[i-1][0]),y=Math.round(points[i-1][1]);
      const endX=Math.round(points[i][0]),endY=Math.round(points[i][1]);
      const dx=Math.abs(endX-x),dy=-Math.abs(endY-y),sx=x<endX?1:-1,sy=y<endY?1:-1;
      let err=dx+dy;
      for(;;){
        c.fillRect(x-bias,y-bias,weight,weight);
        if(x===endX && y===endY)break;
        const e2=err*2;
        if(e2>=dy){err+=dy;x+=sx;}
        if(e2<=dx){err+=dx;y+=sy;}
      }
    }
  }
  function fill(c,points,color){path(c,points,true);c.fillStyle=color;c.fill();}
  // Broad, flat, interrupted pools of light instead of radial airbrush glows.
  function tint(c,x,y,rx,ry,col,alpha){
    if(alpha<=0||rx<=0||ry<=0)return;
    c.save();c.fillStyle='rgb('+col+')';
    const a=c.globalAlpha;
    const bands=[[-.82,-.27,1.53,.48],[-.54,-.62,1.08,1.05],[-.93,.03,1.77,.41]];
    c.globalAlpha=a*alpha*.35;
    for(const [dx,dy,w,h] of bands){
      c.fillRect(Math.round(x+dx*rx),Math.round(y+dy*ry),Math.max(1,Math.round(w*rx)),Math.max(1,Math.round(h*ry)));
    }
    c.globalAlpha=a*alpha*.47;
    c.fillRect(Math.round(x-rx*.37),Math.round(y-ry*.22),Math.max(1,Math.round(rx*.78)),Math.max(1,Math.round(ry*.55)));
    c.restore();
  }
  function star(c,x,y,s,col){
    if(s<.7)return;
    const cx=Math.round(x),cy=Math.round(y),arm=Math.max(1,Math.round(s));
    c.fillStyle=col;c.fillRect(cx-arm,cy,arm*2+1,1);c.fillRect(cx,cy-arm,1,arm*2+1);
    if(arm>=3)c.fillRect(cx-1,cy-1,3,3);
  }
  function dust(c,im,t,start,end,x,y,w,h,dir=1,alpha=.65){
    const u=n(start,end,t);if(u<=0||u>=1)return;
    const v=rise(u),sw=w*(.38+.72*v),sh=h*(.37+.67*v),sx=x+dir*v*w*.20;
    c.save();c.translate(sx,y-u*h*.15);c.scale(dir,1);c.globalAlpha*=alpha*Math.sin(Math.PI*Math.pow(u,.65));
    const frame=u<.30?'dust0':u<.72?'dust1':'dust2';
    sprite(c,im,frame,-sw*.50,-sh,sw,sh);c.restore();
  }
  const faults=[
    [[-4,0],[-10,1],[-14,-1],[-24,0],[-28,-2],[-35,-1]],
    [[0,1],[7,3],[13,2],[18,4],[26,2],[32,3]],
    [[-3,1],[-6,4],[-15,4],[-18,7],[-22,7]],
    [[8,2],[13,-1],[17,-2],[22,-3]]
  ];
  function ground(c,t){
    const ex=rise(n(.015,.165,t)),fade=1-smooth(n(.87,1,t));if(ex<.01||fade<.01)return;
    c.save();c.globalAlpha*=fade;tint(c,0,1,34*ex,4,'12,11,23',.8);
    for(let j=0;j<faults.length;j++){
      const a=faults[j],v=clamp(ex*1.21-j*.07),len=v*(a.length-1),k=Math.floor(len),pts=a.slice(0,k+1);
      if(k<a.length-1)pts.push([mix(a[k][0],a[k+1][0],len-k),mix(a[k][1],a[k+1][1],len-k)]);
      if(pts.length<2)continue;
      line(c,pts,'#291922',2);line(c,pts.slice(1).map(([x,y])=>[x,y+1]),t>.53?'#d1995e':'#71536f',1);
    }
    const glow=pulse(t,.489,.598,.88);tint(c,1,2,31,4,'255,151,44',glow*.57);
    c.restore();
  }
  // Four native sprite fragments spin on separate trajectories and rebound once.
  function chip(c,im,i,x,y,size,rot){
    if(size<.5)return;
    c.save();c.translate(x,y);c.rotate(Math.round(rot*8)/8);
    sprite(c,im,'chip'+(i%4),-size/2,-size/2,size,size);c.restore();
  }
  function rubble(c,im,t,phase,front){
    const opening=phase===0,start=opening?.080:.556;
    const data=opening?
      [[-13,-.8,14,7,0],[8,1,17,11,1],[-4,-1,23,9,0],[13,1,11,13,1],[-10,-1,12,6,1],[5,1,24,13,0]]:
      [[-10,-1,43,27,0],[4,1,35,22,1],[8,1,45,35,0],[-7,-1,26,24,1],[7,1,29,17,0],[-3,-1,37,14,1],[9,1,51,26,1],[0,-1,44,18,0],[-7,-1,57,31,0],[11,1,16,12,1],[-3,-1,18,11,1],[6,1,54,20,0]];
    data.forEach(([sx,dir,dist,lift,near],i)=>{
      if(Boolean(near)!==front)return;
      const begin=start+(i%4)*.009,flight=(opening?.19:.27)+(i%3)*.022,u=(t-begin)/flight;
      if(u<0||u>1.54)return;
      const air=Math.min(u,1),bounce=clamp((u-1)/.44);
      const x=sx+dir*dist*(air+bounce*.11),originY=opening?-2:-15-(i%3)*4;
      const y=mix(originY,2+i%3,air)-lift*4*air*(1-air)-lift*.14*4*bounce*(1-bounce);
      const alpha=1-smooth(n(1.19,1.52,u)),sz=(opening?2.3:3.15)+(i*7%5)*.6;
      if(alpha>0){c.save();c.globalAlpha*=alpha;chip(c,im,i,x,y,sz,dir*(u*3.5+i*.7));c.restore();}
    });
  }
  function unbroken(c,im,t){
    if(t<.068||t>=release)return;
    const u=n(.075,.242,t),lift=rise(u);
    const settle=pulse(t,.185,.222,.287),bottom=55*(1-lift)-2*settle;
    c.save();c.beginPath();c.rect(-36,-85,72,86.4);c.clip();
    c.translate(0,bottom);c.rotate(-.065*(1-lift)+.019*settle);
    sprite(c,im,'whole',-26,-56,52,56);
    if(t>.25&&t<.42){
      const v=n(.25,.42,t),x=mix(-19,14,v),y=mix(-8,-37,v);
      tint(c,x,y,5,4,'255,202,94',.55*Math.sin(Math.PI*v));star(c,x,y,2.7*Math.sin(Math.PI*v),'#ffe4a0');
    }
    c.restore();
  }
  function seal(c,t){
    const heating=pulse(t,.44,.534,.67);
    if(heating>0){
      c.save();c.globalAlpha*=heating;line(c,seam,'#72473e',3);
      line(c,seam,'#d1995e',1);line(c,seam.slice(4,8),'#ffe4a0',1);c.restore();
    }
    if(t>=.531&&t<.647){
      const v=pulse(t,.531,.543,.647),a=poles[0],b=poles[1];c.save();c.globalAlpha*=v;
      // A single shear with a hot core and two adjacent narrow planes. One flash, then hitstop.
      fill(c,[[a[0]-8,a[1]+6],[a[0]+6,a[1]-5],[b[0]+13,b[1]-9],[b[0]-2,b[1]+3]],'#d1995e');
      line(c,[[a[0]-9,a[1]+6],[b[0]+10,b[1]-8]],'#edc26c',1.6);
      line(c,seam,'#ffe4a0',1.1);star(c,6,-29,5*v,'#ffdfbe');c.restore();
    }
  }
  function halves(c,im,t,lowerTravel){
    if(t<release||t>=.974)return;
    const u=n(release,.84,t),sep=smooth(n(release,.691,t)),swap=smooth(n(release,.66,t));
    const fade=1-smooth(n(.84,.973,t));
    const upperX=-25*rise(u),upperY=-4*sep-21*Math.sin(Math.PI*u)+18*u*u;
    const lowerU=n(release,.798,t),lowerX=lowerTravel*rise(lowerU),lowerY=2*sep-7*Math.sin(Math.PI*lowerU)+1.5*Math.sin(Math.PI*n(.79,.846,t));
    const drawHalf=(up)=>{
      const px=up?-2:1,py=up?-31:-14,dx=up?upperX:lowerX,dy=up?upperY:lowerY;
      const turn=up?-.52*smooth(u)+.055*Math.sin(Math.PI*n(.84,.90,t)):.14*Math.sin(Math.PI*lowerU);
      c.save();c.globalAlpha*=fade;c.translate(px+dx,py+dy);c.rotate(turn);c.translate(-px,-py);
      if(swap<1){
        c.save();path(c,up?[[-30,-60],[31,-60],[31,-46],...seam.slice().reverse(),[-30,-6]]:[[-30,-6],...seam,[31,-46],[31,3],[-30,3]],true);c.clip();
        sprite(c,im,'whole',-26,-56,52,56);c.restore();
      }
      if(swap>0){
        c.save();
        if(swap<1){
          const edge=seam.map(([x,y])=>[x,y+(up?-1:1)*66*swap]);
          path(c,up?[[-35,8],[-35,edge[0][1]],...edge,[36,edge.at(-1)[1]],[36,8]]:[[-35,-65],[36,-65],[36,edge.at(-1)[1]],...edge.slice().reverse(),[-35,edge[0][1]]],true);
          c.clip();
        }
        sprite(c,im,up?'upper':'base',-26,-56,52,56);
        c.restore();
      }
      c.restore();
    };
    drawHalf(false);drawHalf(true);
    if(t<.755){const g=pulse(t,.595,.655,.755);
      tint(c,-3+upperX*.45,-20+upperY*.30,15,7,'247,146,44',g*.4);}
  }
  function jawPose(side,t){
    const upper=side<0;
    const arrive=rise(n(upper?.20:.252,upper?.37:.412,t)),snap=n(.468,impact,t)**3;
    const unlock=smooth(n(release,.676,t)),away=smooth(n(.655,.807,t));
    const targetAngle=-.355,load=smooth(n(.338,.469,t));
    const opening=(upper?-.46:.47)*(1-.30*load)*(1-snap),cross=(upper?.12:-.15)*snap;
    return {
      x:-57-31*(1-arrive)-15*away+1.8*load,
      y:-3+(upper?-18:18)*(1-arrive)+(upper?-8:8)*away,
      rot:targetAngle+opening+cross+(upper?-.24:.20)*unlock,
      alpha:smooth(n(upper?.20:.252,upper?.276:.313,t))*(1-smooth(n(.655,.807,t)))
    };
  }
  function jaw(c,im,side,t,isGhost=false){
    const j=jawPose(side,t);if(j.alpha<=0)return;
    const upper=side<0,k=upper?'jawA':'jawB';
    c.save();c.globalAlpha*=j.alpha*(isGhost?.18:1);c.translate(j.x,j.y);c.rotate(j.rot);c.scale(1,upper?1:-1);
    const w=87,h=upper?50:53.6;
    // The hinge stays at the left while the thin, toothed distal edge closes around the rock.
    sprite(c,im,k,-10,-h*.70,w,h);
    if(t>.405&&t<.528&&!isGhost){
      const v=pulse(t,.405,.48,.528);
      tint(c,-1,2,5.8,5.8,'255,195,69',.71*v);
      star(c,-1,2,2.7*v,'#ffe4a0');
    }
    c.restore();
  }
  function sparks(c,t){
    const u=n(.538,.855,t);if(u<=0||u>=1)return;
    const spots=[[-1,27,11],[1,29,-10],[-1,39,-18],[1,18,-23],[1,46,-19],[-1,20,-3],[-1,35,10],[1,34,-5]];
    for(let i=0;i<spots.length;i++){
      const [s,dist,vy]=spots[i],v=clamp(u*(1.12+(i%3)*.09)-i%4*.035);
      if(v<=0||v>=1)continue;
      const x=3+s*dist*rise(v),y=-24+vy*v+24*v*v,L=(1-v)*(3+(i%4));
      c.save();c.globalAlpha*=1-v*.78;
      line(c,[[x-s*L,y-L*(vy/dist)],[x,y]],i%3?'#edc26c':'#ffe4a0',1);c.restore();
    }
  }
  const silhouettes=new WeakMap(), edgeLights=new WeakMap();
  function revealTarget(c,t,p,rearTransform,oreHeight){
    const image=p.sprite;
    if(!image?.naturalWidth || !image.naturalHeight || t<=.07 || t>.982)return;
    let mask=silhouettes.get(image);
    if(!mask||mask.width!==image.naturalWidth||mask.height!==image.naturalHeight){
      mask=document.createElement('canvas');mask.width=image.naturalWidth;mask.height=image.naturalHeight;
      const m=mask.getContext('2d');m.drawImage(image,0,0);m.globalCompositeOperation='destination-in';
      // Keep the face/shoulders nearly opaque; the base can sit inside flying grit.
      const bands=m.createImageData(1,mask.height);
      for(let row=0;row<mask.height;row++){
        const v=row/mask.height;
        bands.data[row*4+3]=v<.50?249:v<.68?235:v<.82?215:v<.93?183:139;
      }
      const strip=document.createElement('canvas');strip.width=1;strip.height=mask.height;
      strip.getContext('2d').putImageData(bands,0,0);
      m.imageSmoothingEnabled=false;m.drawImage(strip,0,0,mask.width,mask.height);
      silhouettes.set(image,mask);
    }
    const w=p.spriteW||p.boxW||mask.width,h=p.spriteH||p.boxH||mask.height;
    const x=p.spriteX??p.x,y=p.spriteY??p.y;
    c.save();c.setTransform(rearTransform);c.globalCompositeOperation='destination-out';
    // A giant may cover the entire ore. Let the vein show through its body
    // while keeping small targets fully identifiable between the jaws.
    const strength=p.ranked?mix(.96,.16,smooth(n(.85,1.65,p.boxH/oreHeight))):.96;
    c.globalAlpha=strength*smooth(n(.07,.17,t))*(1-smooth(n(.82,.988,t)));
    c.drawImage(mask,x-w/2,y-h/2,w,h);c.restore();
    // Light caught by the exposed near rim makes a dark target legible against dark ore.
    const contact=pulse(t,.49,impact,.69),edgeAlpha=.34*pulse(t,.13,.29,.60)+.86*contact;
    if(edgeAlpha>.01){
      let edge=edgeLights.get(image);
      if(!edge){
        edge=document.createElement('canvas');edge.width=image.naturalWidth+4;edge.height=image.naturalHeight+4;
        const m=edge.getContext('2d');m.drawImage(image,1,1);m.drawImage(image,1,2);
        m.globalCompositeOperation='destination-out';m.drawImage(image,2,2);
        m.globalCompositeOperation='source-in';m.fillStyle='#ffe4a0';m.fillRect(0,0,edge.width,edge.height);
        edgeLights.set(image,edge);
      }
      const dx=w/image.naturalWidth,dy=h/image.naturalHeight;
      c.save();c.setTransform(rearTransform);c.globalAlpha=clamp(edgeAlpha);
      c.drawImage(edge,x-w/2-2*dx,y-h/2-2*dy,w+4*dx,h+4*dy);c.restore();
    }
  }
  function cut(c,im,t,anchor,secondary=false){
    const {x,y,s,dir}=anchor;c.save();c.translate(x,y);c.scale(dir*s,s);
    ground(c,t);
    dust(c,im,t,.065,.29,-8,1,32,15,-1,.56);dust(c,im,t,.093,.345,7,2,34,15,1,.55);
    rubble(c,im,t,0,false);rubble(c,im,t,1,false);
    if(!secondary)jaw(c,im,-1,t);
    unbroken(c,im,t);
    if(t<release)seal(c,t);
    halves(c,im,t,anchor.lowerTravel);
    // Remove rear effects only at the original monster's exact stationary silhouette.
    // The contact slit, frontal jaw, sparks and ejected debris are then painted over it.
    revealTarget(c,t,anchor.point,anchor.rearTransform,56*s);
    if(!secondary){
      if(t>.489&&t<.549){jaw(c,im,1,Math.max(.48,t-.018),true);jaw(c,im,-1,Math.max(.48,t-.018),true);}
      jaw(c,im,1,t);
    }
    if(t>=.535&&t<.638)seal(c,t);
    sparks(c,t);
    rubble(c,im,t,0,true);rubble(c,im,t,1,true);
    dust(c,im,t,.128,.332,-14,2,25,12,-1,.46);dust(c,im,t,.148,.35,14,3,25,11,1,.48);
    dust(c,im,t,.567,.757,2,4,43,15,1,.42);dust(c,im,t,.60,.78,-11,4,38,15,-1,.43);
    dust(c,im,t,.77,.993,12,4,51,19,1,.67);dust(c,im,t,.826,.998,-18,4,54,20,-1,.74);
    c.restore();
  }
  function draw(c,w,h,t,points,resources,reduced=false){
    const im=resources?.starforge;if(!im||!im.width||!points?.length||t<=0||t>=1)return;
    const rearTransform=c.getTransform();c.save();c.imageSmoothingEnabled=false;
    if(reduced)t=.644;
    const dim=pulse(t,.055,.28,.89);
    if(dim>0&&!reduced){c.fillStyle='rgba(9,13,25,'+(dim*.44)+')';c.fillRect(0,0,w,h);}
    const sorted=points.slice().sort((a,b)=>a.x-b.x),main=Math.floor((sorted.length-1)/2);
    const commonDir=sorted.reduce((k,p)=>k+p.x,0)/points.length>=w*.5?1:-1;
    const build=(p,isMain)=>{
      const estimated=Number.isFinite(p.boxH)&&p.boxH>0?p.boxH:Math.max(21,34*(p.scale||1));
      const oreHeight=clamp(estimated*1.10+19,Math.min(57,h*.53),Math.min(142,h*.62,w*(points.length===1?.39:.31)));
      const planned=oreHeight/56*(isMain?1:.72);
      if(p.ranked){
        const outer=commonDir===1?w-p.x:p.x,inner=w-outer;
        // In ore-local pixels the shear is 25 above ground. The open jaws
        // reach 92 inward, 77 above ground, and 48 below. Fit that actual
        // silhouette around the struck body, including the near-side rank.
        const s=Math.max(.04,Math.min(planned,(inner-2)/(isMain?94:59),(outer-2)/34,
          (p.y-2)/55,(h-p.y-2)/(isMain?75:37)));
        const lowerTravel=clamp((outer-2)/s-29,3,18);
        return {x:p.x,y:p.y+25*s,s,dir:commonDir,point:p,lowerTravel,rearTransform};
      }
      const groundY=clamp(p.y+estimated*.40,Math.min(h*.57,45*planned),h-8*planned);
      // Leave the upper jaw and the detached ore cap visible near the viewport edge.
      const edgeRoom=commonDir===1?w-p.x:p.x;
      const s=Math.min(planned,Math.max(.45,(groundY-3)/(isMain?73:59)),Math.max(.48,(edgeRoom-3)/22));
      // The rightmost foe in the real mine is closer to the edge than the theatre foe.
      // Move the ore inward a little and let the lower fragment use only its real runway.
      const desired=(p.sprite ? 7 : 10)*commonDir*s;
      const lo=commonDir===1?4:3+33*s,hi=commonDir===1?w-3-33*s:w-4;
      const x=clamp(p.x+desired,lo,Math.max(lo,hi));
      const runway=(commonDir===1?w-x:x)/s;
      const lowerTravel=clamp(runway-30,3,18);
      return {x,y:groundY,s,dir:commonDir,point:p,lowerTravel,rearTransform};
    };
    sorted.forEach((p,i)=>{if(i!==main)cut(c,im,clamp(t-(i%2?.016:.025)),build(p,false),true);});
    cut(c,im,t,build(sorted[main],true));
    c.restore();
  }
  return Object.freeze({duration,impact,draw,assets:['starforge']});
})();
