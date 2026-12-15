// The room painter reads the existing tile grid. Its visual seed is independent
// of the generator, encounters, loot, and save state.
window.RouteArt = (() => {
  'use strict';
  const SIZE=16;
  const props=new Set(['T','O','C','F']);
  const tileAt=(room,x,y)=>room.tiles[y]?.[x];

  function number(x,y,seed) {
    let value=Math.imul(x+71,0x165667b1)^Math.imul(y+37,0x27d4eb2d)^(seed|0);
    value=Math.imul(value^(value>>>16),0x7feb352d);
    return Math.imul(value^(value>>>15),0x846ca68b)>>>0;
  }
  function box(ctx,color,x,y,w=1,h=1) {
    if(!color || w<=0 || h<=0)return;
    ctx.fillStyle=color;ctx.fillRect(x,y,w,h);
  }
  function poly(points,put) {
    const top=Math.ceil(Math.min(...points.map(point=>point[1])));
    const bottom=Math.ceil(Math.max(...points.map(point=>point[1])));
    for(let y=top;y<bottom;y++){
      const edges=[];
      for(let i=0;i<points.length;i++){
        const [ax,ay]=points[i], [bx,by]=points[(i+1)%points.length];
        if((ay<=y && by>y)||(by<=y && ay>y))edges.push(ax+(y-ay)*(bx-ax)/(by-ay));
      }
      edges.sort((a,b)=>a-b);
      for(let j=0;j+1<edges.length;j+=2){
        const start=Math.ceil(edges[j]);
        put(start,y,Math.ceil(edges[j+1])-start);
      }
    }
  }
  function walkLine(x1,y1,x2,y2,put) {
    x1=Math.round(x1);y1=Math.round(y1);x2=Math.round(x2);y2=Math.round(y2);
    const dx=Math.abs(x2-x1),dy=-Math.abs(y2-y1),sx=x1<x2?1:-1,sy=y1<y2?1:-1;
    let remainder=dx+dy;
    for(;;){
      put(x1,y1);
      if(x1===x2 && y1===y2)return;
      const twice=remainder*2;
      if(twice>=dy){remainder+=dy;x1+=sx;}
      if(twice<=dx){remainder+=dx;y1+=sy;}
    }
  }

  function tileBrush(ctx,room,tx,ty,t,seed,numberedFloor) {
    const x=tx*SIZE,y=ty*SIZE,n=number(tx,ty,seed);
    const paint=(color,xx,yy,w=1,h=1)=>{
      const left=Math.max(0,xx),top=Math.max(0,yy),right=Math.min(SIZE,xx+w),bottom=Math.min(SIZE,yy+h);
      box(ctx,color,x+left,y+top,right-left,bottom-top);
    };
    return {
      x,y,tx,ty,n,room,number:numberedFloor,
      edge:{n:tileAt(room,tx,ty-1)!==t,s:tileAt(room,tx,ty+1)!==t,
        w:tileAt(room,tx-1,ty)!==t,e:tileAt(room,tx+1,ty)!==t},
      box:paint,px:(color,xx,yy)=>paint(color,xx,yy),
      line:(color,ax,ay,bx,by)=>walkLine(ax,ay,bx,by,(xx,yy)=>paint(color,xx,yy)),
      poly:(color,shape)=>poly(shape,(xx,yy,w)=>paint(color,xx,yy,w))
    };
  }

  function grain(p,tone,count,shift=0) {
    for(let i=0;i<count;i++){
      const bit=number(i+shift,p.tx*19+p.ty,p.n);
      p.box(tone[(bit>>>15)%tone.length],bit%16,(bit>>>7)%16,1+(bit>>>20)%3,1);
    }
  }

  function wall(p,profile) {
    const [dark,base,mid,bright]=profile.wall;
    const bottom=p.edge.s;
    const height=bottom?8:11;
    p.box(dark,0,0,16,16);
    p.poly(base,[[0,1],[15,0],[16,height],[13,15],[0,16]]);
    p.poly(mid,[[0,1],[10,0],[15,2],[12,height-2],[4,height-1],[0,height-3]]);
    if(bottom){
      p.line(dark,0,14,15,13);
      p.line(base,0,11,15,10);
      p.box(bright,1,p.n%3,7,1);
    }
    grain(p,[dark,base,mid],19,55);
    profile.tiles?.wall?.(p);
    if(bottom)p.box(dark,0,15,16);
    if(p.edge.w)p.line(dark,0,height,0,15);
    if(p.edge.n)p.box(dark,0,0,16);
  }

  function wet(p,profile) {
    const [dark,base,mid,bright]=profile.wet;
    p.box(base,0,0,16,16);
    p.poly(dark,[[0,0],[7,0],[9,6],[16,10],[16,16],[2,16],[5,8]]);
    grain(p,[dark,base,mid],12,71);
    profile.tiles?.water?.(p);
    if(p.edge.n){p.box(profile.wall[0],0,0,16,2);p.box(mid,1,2,14);}
    if(p.edge.s){p.box(profile.wall[1],0,15,16);p.box(bright,2,14,12);}
    if(p.edge.w)p.box(profile.wall[0],0,0,1,16);
    if(p.edge.e)p.box(profile.wall[1],15,0,1,16);
  }

  function floor(p,t,profile) {
    const [dark,base,mid,bright]=profile.floor;
    p.box(base,0,0,16,16);
    // Underpaint breaks banding between matching materials before their texture.
    const n=p.n;
    if(n%4!==0)p.poly(n%2===0?base:mid,[[0,4+n%4],[7,2],[11,5],[16,n%3+5],[16,11],[7,10],[2,13],[0,12]]);
    if(n%3===0)p.line(dark,0,13,7,15);
    grain(p,[dark,base,mid,base,mid],16);
    if(t===','||t==='T'){
      if(profile.tiles?.grass)profile.tiles.grass(p);
      else profile.tiles?.floor?.(p);
    }else profile.tiles?.floor?.(p);
    if(tileAt(p.room,p.tx,p.ty-1)==='#'){
      p.box(profile.wall[0]+'66',0,0,16,2);
      p.box(profile.wall[0]+'28',0,2,16,2);
    }
    if(tileAt(p.room,p.tx-1,p.ty)==='#')p.box(profile.wall[0]+'3d',0,0,2,16);
    if(t===',' && n%4===0)p.box(bright,5+(n%6),8+(n%4),2);
  }

  // These details occupy the floor's surface only. Geology and inlays obey
  // the tile grid and cannot be mistaken for a blocked path or a new object.
  function floorMotif(ctx,room,profile,id,numberedFloor) {
    const seed=room.seed|0;
    const cx=Math.floor(room.w/2)*SIZE+8,cy=Math.floor(room.h/2)*SIZE+8;
    const place=(x,y)=>{
      const tile=tileAt(room,Math.floor(x/SIZE),Math.floor(y/SIZE));
      const mark=room.mineMark;
      return (tile==='.'||tile===',') && (!mark || mark.x!==Math.floor(x/SIZE) || mark.y!==Math.floor(y/SIZE));
    };
    function trace(points,ink,sparse=false){
      for(let i=1;i<points.length;i++){
        const [ax,ay]=points[i-1], [bx,by]=points[i];
        walkLine(cx+ax,cy+ay,cx+bx,cy+by,(x,y)=>{
          if(place(x,y) && (!sparse || number(x,y,seed)%6!==0))box(ctx,ink,x,y);
        });
      }
    }
    const pale=profile.accent+'88';
    const faint=profile.accent+'42';
    const depth=profile.floor[0]+'92';
    function ring(w,h,ink,x=0,y=0,closed=true){
      const points=Array.from({length:closed?33:23},(_,i)=>{
        const angle=i*Math.PI/16;
        return [x+Math.round(Math.cos(angle)*w),y+Math.round(Math.sin(angle)*h)];
      });
      trace(points,ink,true);
    }
    function network(start,kind,span){
      const points=[];
      for(let i=0;i<9;i++){
        const noise=number(i,kind,seed+numberedFloor);
        points.push([start+i*span,Math.floor((i-4)*kind/2)+noise%13-6]);
      }
      trace(points,depth);
      trace(points.map(([x,y])=>[x,y-1]),faint,true);
      for(let i=2;i<=6;i+=2){
        const [x,y]=points[i];
        trace([[x,y],[x-10,y+6],[x-14,y+11]],pale,true);
      }
    }
    switch(id){
      case 1:
        for(let row=-15;row<22;row+=5)ring(28-Math.abs(row),3,row===0?pale:faint,0,row);
        break;
      case 2: network(-88,3,23);network(-54,-7,12);break;
      case 3:
        for(let i=-3;i<=3;i++){
          const x=i*19;
          trace([[x,-32],[x+4,-17],[x+4,5],[x-2,17],[x-2,32]],faint,true);
          ring(5,2,pale,x+4,i*5);
        }
        break;
      case 4:
        for(let j=-1;j<=1;j++)network(-84+j*13,7+j*4,22);
        break;
      case 5:
        for(let i=0;i<4;i++)trace([[-78,-20+i*14],[-45,-10+i*14],[-15,-10+i*14],[23,-23+i*14],[58,-23+i*14]],faint,true);
        break;
      case 6:
        for(const [x,y] of [[-40,-16],[-15,14],[10,-6],[35,14],[55,-23]]){
          trace([[x-15,y+4],[x,y-7],[x+17,y+2],[x+1,y+12],[x-15,y+4]],pale,true);
          trace([[x,y-7],[x+1,y+12]],depth);
        }
        break;
      case 7:
        for(let i=-4;i<=4;i++){
          const y=i*8;
          trace([[-71,y+9],[-40,y+9],[-15,y+2],[8,y-1],[27,y+3],[55,y]],i%3===0?pale:faint,true);
        }
        break;
      case 8:
        for(const [x,y] of [[-35,8],[38,-12],[4,3]]){
          for(const [dx,dy] of [[9,0],[5,6],[-4,6],[-9,0],[-4,-6],[5,-6]]){
            trace([[x,y],[x+dx,y+dy],[x+dx*2,y+dy*2]],pale,true);
          }
        }
        break;
      case 9:
        ring(29,21,depth);ring(25,17,pale);ring(16,10,faint);
        for(const [x,y] of [[-35,0],[35,0],[0,-26],[0,26]])trace([[0,0],[x,y]],faint,true);
        break;
      case 10:
        network(-85,4,22);network(-70,-7,17);network(-110,12,26);
        break;
      case 11: network(-119,-9,30);network(-83,-10,19);break;
      case 12:
        for(let i=0;i<6;i++)ring(13+i*8,3+i*2,i%2?pale:faint,9,-10+i*3);
        break;
      case 13:
        for(const y of [-14,-8,12,18])trace([[-105,y+10],[-40,y+10],[13,y],[105,y]],depth);
        network(-88,-3,24);
        break;
      case 14:
        for(const [x,y] of [[-40,-10],[4,8],[43,-18]]){
          for(let d=-5;d<=5;d+=5){
            trace([[x+d-9,y+7],[x+d-5,y+3],[x+d+4,y-7]],depth);
            trace([[x+d-8,y+7],[x+d-4,y+3],[x+d+5,y-7]],faint,true);
          }
        }
        break;
      case 15: network(-91,7,22);network(-65,-9,16);break;
      case 16:
        for(const [x,y] of [[-49,4],[2,-10],[45,8]]){
          trace([[x-14,y-6],[x+1,y-7],[x-1,y+2],[x+13,y-4],[x+9,y+1],[x+17,y+2]],pale,true);
          trace([[x-1,y+2],[x+1,y+9]],faint);
        }
        break;
      case 17:
        for(let i=0;i<3;i++)ring(14+i*15,7+i*6,i===1?pale:faint,0,0,false);
        break;
      case 18: ring(41,29,depth);ring(33,22,faint,0,0,false);ring(25,16,pale,10,2,false);break;
      case 19:
        for(let k=0;k<3;k++)ring(19+k*12,11+k*9,k===2?depth:pale);
        trace([[-44,0],[44,0]],faint,true);trace([[0,-33],[0,33]],faint,true);
        trace([[-12,-6],[12,6],[-12,6],[12,-6],[-12,-6]],pale,true);
        break;
    }
  }

  function doorway(p,profile,id) {
    const [dark,base,mid,bright]=profile.wall;
    const top=p.ty===0 || p.ty===p.room.h-1;
    const inset=id%3===0?5:4;
    if(top){
      p.box(dark,0,0,inset,16);p.box(dark,16-inset,0,inset,16);
      p.box(mid,0,1,inset-1,13);p.box(mid,17-inset,1,inset-1,13);
      p.box(bright,inset-2,2,1,11);p.box(base,16-inset,4,1,11);
      p.box(profile.accent,7,6,2);p.box(profile.accent,6,8,4);p.box(profile.accent,7,10,2);
    }else{
      p.box(dark,0,0,16,inset);p.box(dark,0,16-inset,16,inset);
      p.box(mid,1,0,14,inset-1);p.box(mid,1,17-inset,14,inset-1);
      p.box(bright,2,inset-2,11);p.box(base,4,16-inset,11);
      p.box(profile.accent,7,6,2);p.box(profile.accent,6,8,4);p.box(profile.accent,7,10,2);
    }
  }

  function guardianMarker(p,profile,id) {
    const [dark,base,mid,bright]=profile.wall;
    const arch=id%4===1?[[1,6],[4,2],[12,2],[15,6],[15,15],[1,15]]:
      id%4===2?[[0,8],[2,4],[6,1],[11,2],[15,5],[16,14],[13,16],[0,15]]:
      id%4===3?[[1,3],[4,1],[13,1],[15,3],[15,15],[1,15]]:
      [[0,6],[6,1],[10,1],[16,6],[16,14],[12,16],[4,16],[0,14]];
    p.poly(dark,arch);
    p.poly(mid,arch.map(([x,y])=>[Math.round(.82*x+1.4),Math.round(.82*y+.8)]));
    p.poly(base,[[3,6],[7,3],[10,3],[13,6],[13,13],[3,13]]);
    p.box(bright,3,6,9,1);
    p.poly(profile.accent,[[8,5],[11,8],[8,11],[5,8]]);
  }

  function shade(ctx,x,y,profile) {
    box(ctx,profile.floor[0]+'3d',x+1,y+13,15,4);
    box(ctx,profile.floor[0]+'72',x+3,y+14,12,2);
  }
  function sprite(ctx,x,y,subject,flip) {
    const {rows,colors}=subject;
    const width=Math.max(...rows.map(line=>line.length));
    const ox=Math.floor((SIZE-width)/2);
    for(let row=0;row<rows.length;row++){
      const line=rows[row];
      for(let start=0;start<line.length;){
        const ch=line[start];
        let end=start+1;
        while(end<line.length && line[end]===ch)end++;
        box(ctx,colors[ch],x+ox+(flip?width-end:start),y+SIZE-rows.length+row,end-start);
        start=end;
      }
    }
  }

  function decoration(ctx,room,tx,ty,t,profile,foreground=false) {
    const x=tx*SIZE,y=ty*SIZE;
    const subject=profile.props?.[t];
    if(!subject){if(!foreground)shade(ctx,x,y,profile);return;}
    const variants=Array.isArray(subject)?subject:[subject];
    const variant=number(tx,ty,room.seed);
    if(!foreground)shade(ctx,x,y,profile);
    sprite(ctx,x,y,variants[variant%variants.length],variant%5===0);
  }

  function illumination(ctx,x,y,color,radius) {
    const rounds=[[radius,'0b'],[Math.floor(radius*.66),'13'],[Math.floor(radius*.34),'18']];
    for(const [r,alpha] of rounds){
      const sample=color+alpha;
      for(let yy=-r;yy<r;yy+=2){
        const w=Math.floor(Math.sqrt(r*r-yy*yy)/2)*2;
        box(ctx,sample,x-w,y+yy,w*2,2);
      }
    }
  }

  function drawRoom(ctx,room,numberedFloor,definition) {
    const profile=window.DungeonArtProfiles?.[definition.id];
    if(window.DungeonRemaster?.room(ctx,room,numberedFloor,definition)){
      if(profile && room.mineMark?.id==='mineBoss'){
        const {x,y}=room.mineMark;
        guardianMarker(tileBrush(ctx,room,x,y,number(definition.id,numberedFloor,room.seed),numberedFloor),profile,definition.id);
      }
      return;
    }
    if(!profile){WorldArt.drawRoom(ctx,room,numberedFloor);return;}
    const seed=number(definition.id,numberedFloor,room.seed);
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    box(ctx,profile.wall[0],0,0,room.w*SIZE,room.h*SIZE);
    const markers=[], decorations=[];
    for(let ty=0;ty<room.h;ty++)for(let tx=0;tx<room.w;tx++){
      const tile=tileAt(room,tx,ty);
      const painter=tileBrush(ctx,room,tx,ty,tile,seed,numberedFloor);
      if(tile==='#')wall(painter,profile);
      else if(tile==='~')wet(painter,profile);
      else{
        floor(painter,tile,profile);
        if(props.has(tile))decorations.push([tx,ty,tile]);
        if(tile==='+'||tile==='>')markers.push([painter,tile]);
      }
    }
    floorMotif(ctx,room,profile,definition.id,numberedFloor);
    for(const [p,tile] of markers){
      if(tile==='+')doorway(p,profile,definition.id);
      else WorldArt.drawStairs(ctx,p.x,p.y,false,profile.wall);
    }
    if(room.mineMark){
      const {id,x,y}=room.mineMark;
      if(id==='mineExit') WorldArt.drawStairs(ctx,x*SIZE,y*SIZE,true,profile.wall);
      else guardianMarker(tileBrush(ctx,room,x,y,tileAt(room,x,y),seed,numberedFloor),profile,definition.id);
    }
    for(const [tx,ty,tile] of decorations){
      if(tile==='F'||tile==='C')illumination(ctx,tx*SIZE+8,ty*SIZE+8,profile.light,tile==='F'?22:18);
    }
    for(const [tx,ty,tile] of decorations)decoration(ctx,room,tx,ty,tile,profile);
    ctx.restore();
  }

  function drawForeground(ctx,room,feetX,feetY,originX,originY,definition) {
    const profile=window.DungeonArtProfiles?.[definition.id];
    if(window.DungeonRemaster?.front(ctx,room,feetX,feetY,originX,originY))return;
    if(!profile){WorldArt.drawForeground(ctx,room,feetX,feetY,originX,originY);return;}
    const x=feetX-originX,y=feetY-originY;
    const left=Math.max(0,Math.floor((x-11)/SIZE)),right=Math.min(room.w-1,Math.floor((x+11)/SIZE));
    const first=Math.max(0,Math.floor(y/SIZE)),last=Math.min(room.h-1,Math.floor((y+8)/SIZE));
    for(let ty=first;ty<=last;ty++)for(let tx=left;tx<=right;tx++){
      const t=tileAt(room,tx,ty);
      if(!props.has(t) || (ty+1)*SIZE-1<=y || y<ty*SIZE-8)continue;
      ctx.save();
      ctx.beginPath();ctx.rect(feetX-9,feetY-23,18,25);ctx.clip();
      ctx.translate(originX,originY);
      decoration(ctx,room,tx,ty,t,profile,true);
      ctx.restore();
    }
  }

  // Add smaller surface details to the original mine's existing tile art.
  function enrichMine(ctx,room) {
    for(let y=0;y<room.h;y++)for(let x=0;x<room.w;x++){
      const t=tileAt(room,x,y);
      const mark=room.mineMark;
      if(mark?.x===x && mark?.y===y)continue;
      const d=number(x,y,room.seed);
      const px=x*SIZE,py=y*SIZE;
      if(t==='#' && d%4===0){
        const xx=px+3+d%9;
        box(ctx,'#476963',xx,py+2,2);box(ctx,'#719184',xx+2,py+3,2);
        box(ctx,'#315455',xx+2,py+4,1,3);box(ctx,'#567c70',xx+3,py+7,1,2);
      }else if(t==='.' && d%6===0){
        const xx=px+2+d%11,yy=py+3+(d>>>8)%10;
        box(ctx,'#33565a',xx,yy,4,1);box(ctx,'#698177',xx+1,yy-1,2,1);
        box(ctx,'#54807a',xx+2,yy-2);box(ctx,'#809381',xx+3,yy-2);
      }else if(t===',' && d%5===0){
        const xx=px+4+d%8,yy=py+4+(d>>>10)%8;
        box(ctx,'#557755',xx,yy,2,2);box(ctx,'#809375',xx,yy-1,2);
        box(ctx,'#9aa581',xx+1,yy-2);box(ctx,'#375d51',xx+1,yy+2);
      }else if(t==='~' && d%5===0){
        const xx=px+3+d%5,yy=py+4+(d>>>6)%8;
        box(ctx,'#3e7583',xx-1,yy+1,6);box(ctx,'#718f90',xx,yy,4);
        box(ctx,'#94b0a2',xx+2,yy,1);
      }
    }
  }

  return Object.freeze({drawRoom,drawForeground,enrichMine});
})();
