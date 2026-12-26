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

  const r45ClassicRooms=new WeakSet();
  function drawRoom(ctx,room,numberedFloor,definition) {
    r45ClassicRooms.delete(room);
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
    const custom=definition.fragmentArt && !room.observationDoors &&
      !['treasure','vault','ancient'].includes(room.event?.kind) &&
      window.DungeonRemaster?.mode?.()!=='remaster' &&
      window.R45SpecialArt?.paint(ctx,room,numberedFloor,definition.fragmentArt,'classic');
    if(custom)r45ClassicRooms.add(room);
    else box(ctx,profile.wall[0],0,0,room.w*SIZE,room.h*SIZE);
    const markers=[], decorations=[];
    for(let ty=0;ty<room.h;ty++)for(let tx=0;tx<room.w;tx++){
      const tile=tileAt(room,tx,ty);
      if(custom && tile!=='+' && tile!=='>')continue;
      const painter=tileBrush(ctx,room,tx,ty,tile,seed,numberedFloor);
      if(custom){markers.push([painter,tile]);continue;}
      if(tile==='#')wall(painter,profile);
      else if(tile==='~')wet(painter,profile);
      else{
        floor(painter,tile,profile);
        if(props.has(tile))decorations.push([tx,ty,tile]);
        if(tile==='+'||tile==='>')markers.push([painter,tile]);
      }
    }
    if(!custom)floorMotif(ctx,room,profile,definition.id,numberedFloor);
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
    if(r45ClassicRooms.has(room))return;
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

;
/* 星脈の継ぎ手Ⅱ | R45 特殊断片 フィールド描画 v1
   16 px per tile. Only the background canvas is written. No game state or global RNG. */
;(() => {
'use strict';
const {round,floor,abs,min,max,cos,sin,sqrt,PI}=Math, tau=PI*2;
const themes=['mugen','senya','seiki','eldora'];
// Native-size RGBA. 0–11 scenery, 12–19 architectural bays. No async loads.
const packed=[[11,16,"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB+hIn/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFpha/+xvMP/ztXV/6Wzv/8AAAj/AAAAAAAAAAAAAAAAAAAAAAAAAABEVWz/T2l//7nHz/9nfpH/AB1B/wAAEf8AAAAAAAAAAK+wYv+cqYr/bn6P/z5TY/+vtbr/mKGq/wAePv8XM1X/AAAAAAAAAAAAAAAAr7Fa/7a6Zv+VqKv/x9He/2Fxiv83VHX/Fzxo/wAMMf8AAAAAAAAAADI7E/+SnU7/LzcC/2diT/9td3j/U2V4/2h1eP9fXVX/PDIz/wAAAAAAAAAAAAAAAGdxOP8AAAD/SD0x/5V/Vf/bt3r/fV82/0E3MP8AAAD/AAAAAAAAAAA4Owj/YGc2/xQTE/9XY2n/hHlb/9qoXP9QRCb/N0dX/yUhJP8AAAAAAAAAAAAAAAAmLA//AAAA/3VhRP+YgVH/km41/4drQf9cRzX/AAAL/wAAAAAAAAAAAAAAAAAAAAAAACb/KkFm/0dOW/9WYGz/OURZ/w4rU/8AACH/AAAAAAAAAAAAAAAAAAAAAAAAHf9geIr/jKGw/3+Vqf9ng6L/O1l7/wAAJP8AAAAAAAAAAAAAAAAxNgH/kpVP/2x7S/9KXXj/e4+f/1Vuiv8jRWz/AAAb/wAAAAAAAAAAAAAAAB8vE/+5tV3/a3Mt/2J0Yf9leJD/UWiB/zZQcv8IJlP/AAAAAAAAAAAAAAAAhpBN/0pfMP8tQUv/eIuG/4mZp/9ziZn/bYGc/zVPVv9ZaVD/AAAAAB0rFP91gUT/NUpf/3qNr/+To7z/qLnH/4yitv88UWD/nqdX/3qDQv8AAAAAAAAAAAAAAAAAAAAAAAAV/wgbLP8AESv/AAAk/wAAEv8AAAD/AAAAAAAAAAA="],[16,15,"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAyOz3/X256/xsrMP8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB+kZz/y9vf/+Hn0//BtpH/Jh4S/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAASJf+ft8H/dIyY/wAAAAAAAAAAU3GL/2eJnP+YmWz/VEUp/wAAH/8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAULEv/bY+r/xc3Wf8AAAAAcYye/7TS3/93hn//JDg5/19gVf8AACD/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAkmRf8AAAz/VGh5/7/Nyf+Yl4H/LVxs/y9NWf9nZlf/IEFs/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKkFV/7/Jwf93d2L/ADVO/3HT5/8aYHP/Zlw+/zJLYP8AAAAAAAAAAG6Jmf8AAAAAAAAAAAAAAAB7lan/Gic3/wAZOf9vc2P/G0dU/1rZ5/918vn/Q8bb/zVlbP9VSkL/AAAT/4ehs/99m6//AAAA/wAAAACNoq//mbvO/wAAFf8FHTD/f4R//0RbX/8heI//RMvb/x2EmP9QY1//U09L/wAAF/+GgG3/U00+/wAAAP8AAAAAUXGM/xpDYf8AABX/JDZN/5+Sef+Aazz/MEVO/zydr/9PaGD/Nzc4/wAAAP8AAAAAUXGQ/ylIbv8AABL/AAAAAAkqS/8dP2n/AAAAAAUeMP8jOEr/Z1Y7/1ZdVf85Y3T/NlZz/wAAAAAAAAAAAAAAABgyVf8AGDz/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAk/zlHTv9vc2v/DTBR/wAAEf8AAAD/h6G1/2V3hP8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHHjj/YoCX/wAAAAAxNzX/Lysj/wAAAACFkZn/v8W1/628uf82U2z/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABs4Vf8AAAAAAAAAAAAAAAAAAB7/e56//2N0e/8nJx//AAAe/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQ5aP8ZN1T/Lyok/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAa/wAAAAAAAAAAAAAAAAAAAAAAAAAA"],[16,14,"AAAAAAAAAABZa3f/OU9b/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB7/nKGb/3+Jhv9PUyD/AAAAAAAAAAAAAAAAAAAAAGZvP//DxW3/X29p/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFRgaf8/Rzn/j5lT/3OJiv93jJ//b4qd/3GKnf9vh3v/pa5c/0JTXf8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABrhJ//RWB7/wAMG/8AACH/AAAAAA8qSv8AAAAAAAAa/zBIR/8aNlP/AAAP/3uRo/8qPj//AAAAAAAAAABVcor/lqqP/3eKbf9Ta3v/co2n/2mEm/97k6f/cYuf/1t1kf91i5z/bIeZ/zBNdP9pfWv/l6h5/wAAAAAAAAAAZXqJ/01gX/9VaF3/X3N5/4CTqP+GnK7/U2yE/1tyh/9heZL/R191/1lyh/9ugYr/mKJZ/yY/Nf8AAAAAAAAAADtTcf+Kg2//Y2Fc/1xyi/8qO1T/Nkpi/0plhP9ra2H/c3Fb/1Ftkv87T23/LUhU/zlRP/8NK0P/AAAAAAAAAAAkO1H/jYp4/4GEhP8OKkj/AAAAAAAAC/8dOVn/e316/5OLff8tR2L/AAAO/wADLP8qQ2P/ZnuX/wAAAAAAAAAAAAAJ/4mSkv9dbob/AAAh/wAAAAAAAAAAAAAa/36Niv+HlYz/AAAb/wAAAAAAAAAAABQ2/1t5mf8ADTH/AAAAAAAACf9sfYP/PVNp/wAAGv8AAAAAAAAAAAAAIP9id3T/Vm9p/wAAJv8AAAAAAAAAAAARMf8qRWP/AAAAAAAAAAAAAAAAboOR/zVWev8AAAAAAAAAAAAAAAAAAAAAbYWh/0ddff8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/3+Wo/9LbIr/AAAa/wAAAAAAAAAAAAAb/3uVqf9Tbof/AAAk/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADxPTv+Dm6v/YHuZ/wAPMv8AAAAAAAAAAAshPP91jKX/YX6d/xs8Yv8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="],[14,16,"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADLnVr/elMp/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACrhE3/hGMz/25DFP9IKgj/gVsr/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAro9d/z8yI/8UAAD/RUIx/xQTDv85DwD/floz/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAANGubv9XRCr/AAAAAHKMi/964PD/M63M/wAkMf+KXCP/l2w5/wAAAAAAAAAAAAAAAAAAAAAAAAAAzp5a/0opAP81WVn/Ze///83///+h////Ucfd/yEtI/9pTSz/XUEh/wAAAAAAAAAAAAAAAKN6Qv+VaSz/sYlN/wAbK/9d2O//sf///33///8AeaP/AAAL/1M1Hf9NMx7/kmw4/wAAAAAAAAAAAAAAAAkAAP+wgEL/FwAA/wAFJf8mor3/Kpul/31/YP/IkUn/fls1/wAAAP8AAAAAAAAAAAAAAAAAAAAAWT4a/6F3RP/Nlkj/kW82/72lcf+8om7/e2Iy/wYAAP8wHRf/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAASCUA/31IAP9oTiX/SS8R/wAAAP8GAAD/WjMa/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA9/wAAAP/wrkr/i1oh/wAAAP8AAB7/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFxyhv+Ztcv/pKin/8W9nv+fln3/gJWj/2eKsP8IHz3/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAV/zxKVv8sQ1r/Q1Bd/z5QY/9DVGf/HS1D/wAAEv8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAeP2X/Q1Fg/x03Uf/DoWn/a1tB/yU/W/8qPEv/ABE2/wAAAAAAAAAAAAAAAAAAAAAAAAAAAA4x/05pjP9/kZ7/b4SV/4qRkP+FkZz/c4aT/22Enf8ZN2D/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJP8AABv/AAAs/wAAJv8AABr/AAAb/wAAAAAAAAAAAAAAAAAAAAA="],[16,12,"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAH88Kf8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKpxZ///uY//yIRu/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD4ZF///sIv/8qqH/0QYFf90PTz/ekM+/3Q7Q/81BhP/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACBS0//j1RJ/3I2Nf+uZ1z/4JF3/3k/Qf9yP0L/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYzM+/5xaVf+YVVD/ZTA1/0ERG/9HGyn/LAwa/wAAAADNhG3//6uE/0MdHf8AAAAAAAAAAAAAAAAAAAAAAAAAAC8PHv9TJzD/TyAq/10qMP96Pj//j1NW/ywMHv95Qzz//6F///effv81ERX/f0k//+OZe/8AAAAAAAAAAAAAAABNIy3/YjE8/6VfWv+YUUv/czk8/2AwO/8jAxf/USMk/3Q4Mv+2blX/9599//+zh//Yj3r/EwAA/wAAAAAAAAAADwAA/2w7RP+GSUf/ez4+/2k1PP85Eyb/GwAO/8d4aP+fVUj/gEI2/281LP/FemL/ZTZD/xEAAP8AAAAAXywp/7t1Zv85Ex7/ViQx/2gyOP91Pj7/Lw0b/3lCQ//IdWX/ql1K/8Z0Xf/dhWv/Xy8y/wYACP8AAAAAAAAAAJ1cW//HfWz/NQ8X/796aP9iNTX/sGth/04lJv8kAAD/oltR/5NOSv+qXVH/vW1b/zIMGP+oa1z/XzMy/wAAAAAyABL/AgAA/1QmJ//Lg23/bT09/wAAAABFGBj/w31n/6llWv8/GB7/cTc4/6RlWv9yQjz/j1pU/0IeKf8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUCMn/3tHQv8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"],[16,14,"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACDTS//AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACXbFb/om1b/8GDaf/dmHX/aTgm/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAm2JQ//+3i/8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA3rmh/yoAAP8AAAAAAAAAAO+uh//4q4D/NQ0S/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPjIrf//2bX///jP/6d3Z/9DGxf/8LSM///Glv//r4H/gUtE/wAAAP8AAAAAAAAAAAAAAAAAAAAAtoVt///fuf//2br/Ry8s/3RKPP+zd1z/vXdW//aqg/+qaU//SiEp/xkAD/8AAAAAAAAAAAAAAADbtqL/5rui///xxv//0a3/GgAA/xIAAP+9hnH//9+6/+yxkf9QKyb/EgAL/ysTIP8AAAAAAAAAAAAAAAD8za//e1VH/8+dgf//167/+LaR//u/nP//4bb//+u//1kxK/9rRD//j2NW/0IeI/8yBxH/AAAAAAAAAABuQjX//9Ox///Jpf/srpH/p3Rg/5ZpWv82Fxf/Kw4P/1UxK/9PJCH/ilRH/39LR/+VYln/AAAAAAAAAAAAAAAAAAAAALyJef+RZlf/QSAV/xQAAP8IAAD/BgAA/wcAAP+NXVT//9Wu///NqP+0gHP/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAARAAD/IwgT/6p+a///v5z//7+d//+8nP9KIyP/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAH1ZTv+ScWf/jGNZ/+21lv/xroz/nWVR/yAAAP8/GhH/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACBVU3//7yc/+qukf+NWUv/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFsyMP8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="],[16,16,"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwY1r/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAjV09/6tyU/8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIFRJf9zOx//SgAA/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABnOCv/VRIY/5sgHf/dRCr/nSMU/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAl2BJ/10CEf9/CQ3/nBcU/+dCMP/JMiX/pSke/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJBWN/9lAAz/wS0l/3QADf95Awv/uiod/883MP+WGxn/cwkJ/28LDf8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABVICH/bwUS/5cZG/+uIR7/ewkU/zYAAP9PAAD/mSEf/54rJf91GRj/XxIY/wAAAAAAAAAAAAAAAAAAAACVXEr/RRsX/1sCD/9WAQz/aAAD/6EeH/+XISH/UAAA/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAl2E9/zgAAP8AAAAAAAAAAJ0mKf/INTD/SwAA/2kNFf8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGw5N/8AAAAAAAAAAAAAAABVAAD/ZQUL/60tKv9PAAD/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABhMSz/AAAAAAAAAAAAAAAAAAAAAAAAAABpDhX/lion/2wLD/8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABLHhr/czkx/8h5YP8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABhDxr/AAAAAAAAAAAAAAAAAAAAAAAAAACeYFf/k1ZH/6djT/+PVU//h1BJ/08hGv8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABFHSP/YzM3/8x/af+/eGX/FwAD/65sW/9yQkf/d0dE/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAkAAD/IwAA/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=="],[16,13,"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAI9lU//Sp4v/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAC0inn/4K+Z///SsP9+TT//AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACxi3f//9Kx//vFo/8AAAAAAAAAAAAAAADNmYf//9Ww/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAx5iG/6h5bf/+vJ//2aGL/wAAAAAAAAAAWS8t///gu/+ueWL/AAAAAAAAAAAAAAAAAAAAAAAAAADAl37/k21g/wAAAAAAAAAARBse/9+bif96S0T/AAAAAINTP////9j/tYNy/wAAAAAAAAAAAAAAAAAAAAD/27n/7Lmh/wAAAAAAAAAA+8Wh/4ZWUP+zdGv/m2dh/wAAAAD/2bb//+S//1UtMf8AAAAAAAAAAAAAAADksI///+fB/yEAAP8AAAAA/8Wh//Kxm/8SAAD/xYR3/20+Qf8+HRn////R//zBo/8ZAAD/AAAAAAAAAAAAAAAA/86n/7+Hd/8AAAAAAAAAAP+/nf9sQT//AAAAALyAc/9JISf/4K6R///rwP+ca2H/AAAAAAAAAAAAAAAAk2JO///Rqv9xR0L/AAAAALR3Yf/2rpX/IwUO/zUHA/+nbmf/eUtH///htf//xqT/VjE3/wAAAAAAAAAAAAAAAMWMc//4tJf/NREV/2EnHv+eZlz/15WB/zUOF/9rNTv/Qhcf/82Xf///vZ3/wol0/1MqMP8VAAX/AAAAABsAAP+zc2b/omVa/819Zv/FdV//dzsx/6pjU/+BSET/ViEj/3k9Nv+vc2H/yX9l/5laS/+NUEf/hU5N/wAAAAAAAAAAczs1/ysAAP9iLSz/nltO/899Yf9fLCf/FwAA/6ljVv+fW1D/eTs1/8h4Yv9ZKiz/YCwt/5VaVf8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACcV0X/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=="],[10,16,"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/djp///s9v//6/b//+Tx///w+P//5vX/r4up/wAAAAAAAAAAp29V///Lm///7bP////V////3f//9rn//9Kj/8KLa/8AAAAAAAAAACYAAP9tOA7/dz8L/5JhIP+baDb/cTkA/2k2D/88FAD/AAAAAAAAAAAAAAAAUCcT/7V3PP+vcz7/zYxJ/5ZZK/96RyX/AAAAAAAAAAAAAAAAAAAAAC0AAP+rayf/6apR/+2zVf+/eiz/XCsO/wAAAAAAAAAAAAAAAAAAAAAAAAAAdElO/65/Z/+7jXH/h1dT/zMVI/8AAAAAAAAAAAAAAAAAAAAAAAAAAM2kv///+/v///z3//DC1P9RMVf/AAAAAAAAAAAAAAAAAAAAAAAAAADZrr////7v///z5f/2x83/VTJT/wAAAAAAAAAAAAAAAAAAAAAAAAAA0am7///y5f//6dv/88XO/1s2V/8AAAAAAAAAAAAAAAAAAAAAAAAAALySr///6uX//+3k/+e5y/9BIEj/AAAAAAAAAAAAAAAAAAAAAAAAAADHlY3//+HR///ez//gr6j/b0RB/wAAAAAAAAAAAAAAAAAAAAA+DwD/rm02/86TS//krmv/vH9E/3VCIP8AAAAAAAAAAAAAAABjQ2P/zZJ5/9WVTf/4umj//9uF/9mXTf/SklX/p3h9/wAAAAAAAAAAWzlh/8ujuf/yx8f//+nZ///54P//2M7/47nB/6N7pP8AAAAAAAAAAAAAAAAAAAAAAAAAAEcpNf9RMzn/Oxst/wAAAAAAAAAAAAAAAA=="],[14,16,"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOW50f//4df//+HS//fL0f8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAN22zf//2MX/6rmc/59xX/+YaFD/z52J///Nrv/2yNL/AAAAAAAAAAAAAAAAAAAAAAAAAADrwdf//9i1/1swLP9xPjf/qHFX/8ODUP+ATkf/SBoj/+exj//sv8P/AAAAAAAAAAAAAAAAAAAAAP/Iqf9bLSz/p29g/8GGY/+VYEX/nWlN/7l/Uf+/g2z/UyQp/+yxkv+viZ3/AAAAAAAAAADkwc3/37Cl/3VCP/+udFT/lmVH/6RuXf+RX1f/qnRU/6lzSf+QWUn/sYN+/+S7t/8AAAAAAAAAAMuRYP+2fVH/cUE8/61yXf+YZU3/qG1L/9ueaf+LXFD/pW1U/4pVTf+ZY0j/05JU/wAAAAAAAAAAjFw8/6h0Zf+AS0L/u4BR/5ZgR/+5e2D/yYxc/5tjU/+ueFD/k11J/49aVP+kblH/AAAAAAAAAADTr7r/37nY/41WSf+ncVr/ckJI/9mYXP//xXH/dEFB/4lUUP+ZXTz/xpiw/+bG1/8AAAAAAAAAAMylqv/nvNP/VSNI/8yMW/+PU1P/r3Fc/96ZVf9oMUr/3pxj/3U9Pv+3i6//6sbM/wAAAAAAAAAAwpyr/+e81/9mL2P/lVt+/3pDdP//vXj//8Vd/4tOYf+LUX3/cTZn/8+fv//gv83/AAAAAAAAAACrhIn/4LDD/3g9cf+8gXr/0pNn/6JnQf+cXTb/v35Q/8CBbP+JS27/vYqn/86oqv8AAAAAAAAAAM+chP/fq5D/YjJN/59lXf93P0L/4a2V//zLrf+NWU//j1pQ/2s2S/+5hn7/26iH/wAAAAAAAAAA3bTA/+O5v/+NY13/wJCG/7SGdP+0fUv/x4xZ/6t5Wf+9j4r/m21p/8mfpf/qu8j/AAAAAAAAAADrxc//7MXH/6V3dP/TpJD/z5+M/82ek//CkHf/z6Sb/8+hh/+3i4b/2aur///Y3/9VO1P/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="],[13,16,"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAt5Wq/5dzhv8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADfvc7/88a7//7BmP/4vJL/8sKv/6F+lf8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD91dv//cKT/7F5Sf+tcjX/sHhL/82Wb///yKX/wZur/wAAAAAAAAAAAAAAAAAAAAD2zcz/7K5//6tzUP//1NH/9cfF/+3Fzf/dtb3/qndi///Otf9/X27/AAAAAAAAAAAAAAAA56Ja/7B+Zf//297/+9TT/7+Zqf+8kp//8cXI/8Kbuf/IjF//sXhE/wAAAAAAAAAAAAAAALqKg//twsf/47/B///j3v/2zcj/kml7//HFx//3z9X/x5uj/2xFR/8AAAAAAAAAAAAAAADrwc///9LS/3VKXf+DXW///9vY/6N7j//wx8n/7cHB/+G6zv+dgJf/AAAAAAAAAAAAAAAA5rzI//bIxf/wzM3////4/7aPmf+xh5j//9ra/9ixtv/dsL//nXqM/wAAAAAAAAAAAAAAAOO3w//Xq7H//////+W/v/+5kJ3/16qx/7CJlf+ddIb//9/f/4llev8AAAAAAAAAAAAAAADmwMn/xpaj/66Akf//7eT//9PT///h3//82NX/yJyo///Y3f+Na4H/AAAAAAAAAAAAAAAA37TC/9+ttf+2ip3/qH+R/6mBlf+bcYT/wZKf///h3//Zq7z/i2h//wAAAAAAAAAAAAAAAMmetP/Dk6L/yaGp/7GHlv+7kZ//u4+Z/9eqtf+kd4n/2Kq8/31dc/8AAAAAAAAAAFw5Vf/+09n/y6Gr/8+otv/NpbD/2q+7/9eruf+ogZX/tIme///U1//AnK3/AAAAAAAAAACjg5X/+dTa/9Kllf/htI//37eu/+C0kv/ftaH/78i0/96xjf/SqaT/57/G/xIAEv8AAAAAy6S3//jLzv+wemX/zZyM/8OLZf/Mm4b/x5N+/8eMbv+/jH//yZiL//nM2f9KL0v/AAAAAIloff91VWH/aUpX/5V4hf91VVD/j3N7/39gaP95W13/kHSB/189SP+RcYT/IwAl/w=="],[14,16,"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/yf//8p3//wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAv3HP///s////p///qUPT/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHc3j///xf//y2fy/69J3f//mP//nkq7/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYRST/9Ny///kaOn/5mvh/81f//+GL7b/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB0DqT/+YH/////////////9oP3/4Udt/8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALVE0v//u//////2////+P//tP//x1Pp/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAkkGu//+Q///xfeb/+43l/+Zt//+xVs//AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAnzzJ//+K///se///ojzT/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/5P///+N//8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMGQXP9yPxX/26SN/wAAAABVHT3/dzxc/wAAAADpsJz/h1Uy/6NvM/8AAAAAAAAAAAAAAABZMwD/tYeH//zDk///07n/wIdu///3t///+7v/vINm///Ouv/4xZn/zZeM/25KLP8AAAAAAAAAALuPdP/jtZf/wpOH////7f/tuYT////7///////Pn3T////p/8KWkv/dqpL/vI11/wAAAAAAAAAAAAAAAIBda/+JUzD/h1Qz/59tSP+uelr/q3pf/51mSP+KVj7/fUUm/4FZZ/8AAAAAAAAAAAAAAAAAAAAAMRkx/7CAef/gpXf//s+Z///Hhf/1tXX/98ON/9+jef+zf3f/SitC/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFM5U/9tUVz/UTMw/00vMf9oT2D/VTtV/wAAAAAAAAAAAAAAAAAAAAA="],[16,16,"OEVZ/z5NXf8+UF//Sltj/2R1c/9VYV7/RVhp/1Fkef9BVWz/OExr/2Fwdf9QYGr/Tl5n/z1OWv9danX/cH2E/3yEfv9XY1D/iI9L/5WbVf+Wm07/YGs+/wwgO/88R07/Q05X/wccNf9jcEX/ZnE9/6y0W/9XYTr/AAAY/zpETf81P0T/Ahsy/ztILv8sOSP/DhkW/2Zyaf96gJD/ZGps/3N1dP+Eh43/WmRY/xgnHv9HWDL/Ljgx/yMsPP9vdHT/fYR7/yg/Xv8AHDH/VWJV/1loc/8QITT/AAA1/wAja/8AADv/AAcw/x4vOv9bbXr/Ok1P/wwpS/8VKUb/kpaN/3uIi/9Ya23/PFFq/19zhv8AFUb/AAAh/wACOP8LMW//AB9d/wAWVf8ABCn/AAEn/1hpe/88Tmb/S19i/5ujk/8vRF//UFtK/32Hhv8ACjP/ABJP/wMhXf8AACf/AA4+/w9Ghv8zcMD/ABZO/wAAJ/8EGET/fYCA/01dT/8rPVD/VmRp/09UU/9baHT/AAAm/wAALP8DMHL/MGSt/zNwuv8fUZP/ABZN/wAAMv8AHFT/AAAl/1ZfcP8zPEf/dXpm/2pxa/9MW2n/JTlY/wIzdP80bL//ACFi/wAAOf8AADD/AAAu/wAALv8AADT/Ezp7/w87gv8xTXP/KzpK/4uAX/9EWGz/S1dr/xIjR/8ADD//Q4jH/0GGyf8saKr/OXK0/xdPj/8fYKj/FlOZ/wAiY/8AADH/GzBR/zlHU/9MWmn/T11n/2Rwev9BVXT/AAAu/wAWTf8AJ13/M2eb/yFWi/9Lj8f/OojL/yx8vv8ANXD/AAAr/0RYcf9PXWP/WWZv/z1NYf9EUV//SmmQ/wAgZv8AGFX/AAU6/wATRv8AACj/ABxQ/wA3cf9Xxv//Wb///wAUS/80Smf/OUZT/1tmZ/8/TVr/RVZp/xYvYP8AAEL/ACFg/wAdVv8GQ4T/KnCx/0yb4P84f7z/MHuy/wA3bf8AAEr/KkNv/yw7Rf9XX2D/Hy9H/0JPSv+Aknv/OW+r/w9Uof8pc7//TKXq/3O00f9IcI//ABBC/wAmXf8AIGz/PXW2/4OSdP8/TDr/Q0RG/0ZaaP8xPjj/U2BV/yxIXf8+aZj/TXaf/x0/Yf9ZWlr/QkpR/y9Kbf9ObZL/Ol+P/0NbaP9QWEv/ECUx/1Bief+errT/l56q/15qgv8ZRGr/E1CE/x5Qgv8ABCv/UGF0/zlQav8AEjz/GEJz/wAsYf8XOV7/dH6E/4aWqP+ittb/Eic7/x83Sv9LaHL/YoKN/0dvjv89Yof/QmJ//0Rkff86XXv/RGaH/1B1l/8pSm3/RF9x/y9HTv8oO0b/GypC/w=="],[32,32,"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"],[16,16,"mmFQ/2xGQf9sREP/Xzs//2M8Pv9vRkL/Xjg6/1k0Of9iPDz/UTA0/4dWTf+XYFP/jFZK/2A5Nf+GWk7/qnBd/0sgJf8NAA//YC80/0MbJv8+FyH/YzIy/2g0NP9WJSr/Vyks/0ogKP8dABP/Vycs/2EwLv8+FiH/DQAQ/08hIv9hMzT/XjI0/31HQ/8nDx7/DAAb/xUAFv9aMDP/mWBQ/4hRR/8hCh//CwAc/xIAGP89GCb/o2BQ/zMSHf9iNDD/sXNY/4hXSv8eABX/Yi8x/2klOf9QDjL/OQAe/zMAC/86ABP/NQAg/00KK/9UDy//IAAX/0ofKf92SkH/x4Zj/35KPf9PLjD/OQUi/28gLv99EB3/oTg1/5YvPv+SGDD/ty4x/8kzMf/WMTP/wzE0/6AlO/9LGyn/QyUo/3dGOf9dLzD/CwAO/1gZNf9oHSj/IwAA/y4AAP9eARL/gwAQ//95Pv//hEX/7D0w/3kPHf+6LDj/Qwwi/xUAEv9IISf/omRT/zMSIP9gGTP/cBUh/+xKQv+XHBb/dgAM/+9ELv//ZC//vjsp/zcAGP9FBiD/60o+/5c0OP8+Hyn/lVpO/49ZR/8UAAb/tzk6/7g4M//kPD7/4D0y//9pOP//YDf/t0Qx/zkBHv81CS//NwUo/1gNJf9nHyv/ORch/3ZEOf+JUEL/MRAY/5g3L/97JyH/jh4z/8o3O/+1MzH/OQAd/x4AHv9WIUb/XR5B/1ggOf91RFD/YTc8/zEQHf+ESj3/fkc+/08nK/9kPDf/CgAF/5s5Rf+VJkT/TQwp/3AvP/+GOkj/YRQ0/6xMUf+IVkr/iVNM/3BBRv8bABL/fUc//2w7OP8/HSP/qWhV/0IgIf9TEh3/jy89/489Rf+YR0X/ZBYn/5BaUP/0r37/k2FU/6dzZ/84FCD/Lg4e/3xHQ/9ULi//KwsZ/2glHf9tMSb/PQ8P/6Q8Nf+hMjj/kyMy/5k/Qv+odmP/RBci/yEDGf8zDiH/Qhsn/z0dIv9bLyr/cEU//3wzHP+sRhn/kzoe/0gdHf8oBQ//bB8g/+1xOP+VMyz/oy4z/28gM/9OIS//OhUi/zcUHv+iaVP/qGpP/0scH/9dFQ3/kDUd/5c/Iv9fNDH/MA4W/0oXHf8iBBD/FQAA/5pGL/9yMSr/ORge/zUYHv8hBw//g1FD/10qJv+MU0P/YjQw/14oJ/9VJiv/Zjo6/08pKv8/HSH/YDA0/2g5N/9ZMi//YDcz/4lVSP9gNC7/b0M6/45gUP+LVkb/YTU0/2xDOf9YMC//WzMx/2E4Nf9rQTv/YDQ3/1YvM/9dMjP/Tykw/1YvMv9qPzr/ajs7/1YvMP8zFBz/WTQx/w=="],[32,32,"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"],[16,16,"2LG0/7+bqf+uiZP/t42Y/7WJkf+xjpf/yaGj/8ibk//FmI7/x5ub/7iVn/+yh47/vJCY/7qSnv+0kJz/3ba6//vFmf99TkL/MQYU/6BrV//Lln3/vIlw/7V6VP+fYzj/hUod/5lbPv+9i3T/vIl+/611Y/9MISf/Og8W/+22i//Feh3/QhYD/yULHf/frpr/+cGW/6hwWP/FkZb/06Gl/8+Zlv/Bkp//qHJk/86RaP/0xK3/e1BQ/xYAAP+9dCn/uoRh/xQAEP84GDf/x5Fx/59mS//JorH/1KWx/41kfv+ohZv/zai6/+Kqqv+jYUH/yo9g/3BFSv8PAB//hllN//PS3P+NXmr/1p6L/7N9ZP+leoL/0qy0/+/Bx/97UG//VTRT/9q3wf/z0dj/1KSu/76Ib//Hj3X/omtk/8uouv//6eX/dkQ6/6drPP+JVkP/rISQ/8ukr//Gm6v/d1Vz/76Vqf90T2r/NxY4/7+YrP+vemv/hVEs/5JWKf/atLT///Ds/z0dJf9QIQ7/dlVo/8+isf/Koq7/qYCW/6WAl/9jQV7/9dHY/7yVqP/vtKr/w5iS/0cmJ/9GFgb/xai0///u5v9zSn//rX3N/5dxiP/TorH/nnuN/6p/lf+bcoz/Yz9d/72bo/////3/wZCa/76Xm/+HYqD/o22//82ptv//9fP/jlmn/65q2/+geZf/47S+/35Wcv+MaX3/6sbL///n5f//2Nj/r4iY/7KCk//Ko63/j1my/61q1P/ht8r//+bh/7qAyv/7wP//rYKk/8+grP+bdIj/99HU/9KotP99WXP/NxA5/29HZ//ktL3/tIyc/8+a5//0tv//6rza///h1v9zRGj/nGGF/5h0h//Km6z/2K28/2ZBX/9BIEP/qYWa/9aswP+gfZP/oXaJ/7yYp/+TaIL/lll+/8ijsv//4er/WC8r/3Y6AP+Yc3//onWS/6d8k//Jm7H/kWiE/7OOof+bdY3/x6Ox/92uu/+sh6D/b0El/2MpAP/PrMD/0Zt6/0EdLP9wSl3/dlZs/9OktP9aOF//g1uA/39Xev99V3X/iV58/5Vrhf/PpbX/qYWY/1AxSP9ZMT7/m2xn/+WoSP9wPzH/e1t3/39gbP+7iXv/o3R0/4JVWf/Nm4f/1qOH/8qYf/+1hGz/kmRo/6yHkf9oS2j/dUxX/7d/N///5tj/wJea/49iZ//Usbz/0pyL/6RoOv/FhlX/wYRP/7+CSv+2fFb/rG9E/7d8Wv/wx8r/jWdt/5tvcf/90c3/jWiA/5BtiP+Na4f/oX6R/5Zxg/+hfYz/n3qG/6d9jP+jfYj/onyJ/555hf+Xc4L/mHOH/5t2kf+DYYD/l3KJ/w=="],[32,32,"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Xjth/yMAOf//2P//ZDd0/z8lR//0yMr/ypCj/4JWdf+vlqj//9vb/3VLZ/+sgJb/rn+W/9Otvf/Io7r/Igsw/0YfP//sxsb////9/+/U1P+sgpX/67e2/72Njf/sycr/FgAl/3tOkv//2f//JgQy/3tRdf////3///Dl///09v9hOGb/hlWn///w///Ajtf/NxVD/+C3v//ntL3/vYui/0UmRv/Pp7H/777I/5Nrhf+vhpz/hFZy/41hfP+Yb4v/mHCD//DNyf/u0tH//////49hev/NmaX/yZyk/+7K0P8xE0T/0pr0///t//97SJD/hVaD////////6uD///3//4JVi/9KJnz/x3n//3tBsf9aO2L/8tHS/8WWo//ntcH/iGB7/0gsS/+ScYn/kWuF/3pWb/+ph5j/7c3P///d2P////b/4Lq6//PTzf//2Nj/aEFe/+Ottv/AkJv/68nS/z0cVf+HTsX/yoD//14uhv+OW4j////7///s3f///v//i12P/18pi///xP//olXK/2M7a//dtb3/v4ye/6uFlv+8jqP/26zE/0MiRf+khJH///Pr////+P//+O///+Xg/76Qm//UqK///9HU/04nTv9/VnD//8/R/72Rnv/lxc//RBxb/6tg4f//zf//ZCiL/6l3qv////z///Pg///u9v+ja7T/o17B///////flfX/fUyJ//DR0v/Hk6T/sYWZ/7yNo/+LYXn/99LU///57//SqKz/vZCY//7P0v+CV3b/l2uM/6h1l/80Dzn/ORlB//bByv/grLL/uoiW/+LD0f9rMoj/9ar///////+xYMv/y5XR////+f//8+D//+rk/3A4e/+/g9j//////9ye8/9kPG//8NLU/82WpP+rfZL/VTFT/72Vo///9ez/1qi4/0YdRf/luMb/QyNH/xUAJ/9FKVT/IwY0/7+Zsf/htMP/uIyZ/9iosv+4iJj/48fQ/1Umb///xf///////6tsxP+haqv////1///t2///6uH/XzVh/1AidP//vv//XyaD/0cqTP/qxcn/5LG4/8ucrP+MZnz//+Hb/9Sjsf8xEjz/HAEo/+zFyf91VnP/kGmM/6Fsjv9sPmf/Wjdb/6iFl//KqbT/m3SG/8OTo//py9H/NBZI/5tjvv//uP//NAVU/4dbif////b//+fX///l3P9IJUr/XjFE//+0jv+QUEf/Ry5L/+rEyv/YpLP/dU9s/6B2jf//5+X/Xjlb/zgbRv9ZNWD/Xj5e/7GOmv+SbH3//+Xn///q5//Ho7T/RyNH/1s0Vf+8jKD/zqSt/+HEy/8pDS//oWlT///Alf9YLzD/bEZs////9///4dH//+Tj/0glPP9xMgP/86tF/4M/AP9IJyz/57/K/9Sfrv9hPGH/jGOC///j4/98VXH/gFV6/5Jih/9PLk3/x6Sx///n5v/71tz/3La9///y7P//9vP/jmiC/9CcrP+ug5D/3LrF/zQQHP+1ayH/7qRE/14hAP9zSGT///70//fUyf//4Nz/RChP/yAAAP/UhT//Pg4D/y8YOf/qvsT/zp6t/3BIcP9aN2D/773J///S2P+pfJP/sYSZ/+W3xP/RpLf/TSpQ/x8AK/8dAS//KAMv//nU2P//39z/xZKk/7SNnv/gur//DgAg/0scCf/XgjP/GQAA/2NCaP//9+7//9vR//7P0P8/Ikj/Igkl/9GRYf9dMjv/PiZN/9Onsv+8kqX/qXuZ/ywPOv9kP2b/uo6q/7+Oqv+9jKf/ZEFm/x0AKv9jP2T/yp+2/8OQrf89F0P/yqOx/7GHmv+xgpf/yZ6s/9Gor/8cBzP/UCov/82LWf8jCR//cU10///r5P+9iEf/yYZF/zsOBv8pFEH/88bN/0UpTf8oFTj/0qqs/5pxfv/JnK//oXWR/zgYPv8lBi//NxZC/zgWQ/9dN13/vY+n/+O0wf+kdoj/s4OX/9KjtP+9kqP/jmeC/7qNof+thpX/zai0/w0AHf9jQmf/57rF/w4AH/9OHQv/z5VW/++yRv/2qkX/UxUA/y4PLP/7ys3/PyVF/085U//swbf/xZBq/7eGgv/gsb//26zD/6mAof+3jKT/5bW7///LvP/Lmnz/v5eb/82fkP/JmoT/16qY/62Ad/+thZD/wZml/66Gjv/uzs7/NSBD/2tIaP/twMX/GQAP/4g+AP/1r0T/4rVh//W/af+sbzj/Qh4o/+Gxxf87IEL/XkVZ/7qNmP+SaGj/aTs0/49dVv+fcF3/lmhX/5xpUP/So4X/47Oa/6JmN//Bknb/4LGO/49gR/+JVjz/vYx0/55saP9LHR//nnaC/7WMkv9BJ0L/WTlY/9Knuv8/FxP/tHo3//LFdP/Tqqf/3bSx/9u3wf8yECf/2Zt7/0EdH/99ZHP//9jb/72Xov/JjGL/wXo5/4tMHf+fXjP/rGo7/5VVGf+paTH/v4JK/65vL/+bXi7/o2RD/6RkP/+SUSD/4Ztn/7d5Xf/Wrrb//9nZ/1tGXf9RKiX/vn1d/1Y4Tf/0zc7/zqSh//fHwf//2c//78PF/1MuTv/rur//e1Vv/3pfb//twcX/r4aX/4hQJf93QSP/snZd/5tgNP+sbzD/u35j/4dNK/+eYB//p2tF/7R6YP+fZj3/omMu/59jUf9qMhP/jVs7/8mkrP/3ycj/Ykda/5Fofv+8iJf/bExi///c3P/twb//17G6/8+osf/90db/zau7/9OuwP/qxtP/+dLY//zR0f/41Nb/6r+6//PLyP/51tT/78jD//fLwf//2Nj//9jJ//fKuv//39n/9tLR//TNxf/2y8D//NTR//XKvv/twb3/88vT/+7Bx//vyM//5cPP/7SSqv/ivcn/2a+8/9y0vv9XNVr/TzBV/1c3Xv9ZN17/TS9U/2NBZP9WN1f/Xjxe/1QzVf9jQWT/bEtt/2E/Yv9jQWf/XTtf/2dFZ/9pRWr/ZEJn/2RBYv9jQWT/Xjtf/148X/9dOl3/YEFj/2NCZ/9XN1j/VzdZ/2E9Yf9sS3D/PiFI/2A9Y/9dOmH/Wzlf/w=="],[16,16,"2a+2/7KNm/+4kJv/to2W/6+Hl//SqK7/4bS9/8ehrv/Fn6//2K+6/8ifpf+zjJn/somV/7qRoP+yjZn/37a8/+66jf83DhX/bDs5/7J7cP+sfH3/eU9b/ygNMP8oByL/MhIm/ygJKf9xSFr/qnp8/657cv9oODj/MgcP//K6jf+3bR7/FQAA/4Vkc//vvKf/OR0z/1YwJ/+TXz7/oWlD/5tnPP+ze0v/Rh4g/0MjPf/uvKr/iGNv/xYAAP+4cCX/i11I/w0AHv+vh5H/WDVF/14zJv+tdFH/hlZG/5VkQv+RY0b/jV5L/6dvT/9pOSn/TSo//6+Gjv8PAB//iVtN/8+tuv+bZ2v/zaGr/0gnPv+fZ0j/iVdH/4xea/+IWmH/o3Ft/35RYf+CUUT/j11F/0ghM//PoKf/o29y/8qluv/PrLH/ekEq/6pvS/9bMDr/oGtg/5hjVf90RTr/o3Bx/7eCdf9wQj3/m2pd/5hnWf9rPT7/l19E/5ldOP/WsrX/w6e0/ykCBf+GUTr/UScw/5ZjYP92S2r/kWFw/9KShv/Ym4X/kWFv/35Rav+SX17/YDQ1/3VDNf9CFRP/wKW0/8Sjrf+AU57/vJPb/z4WM/+iaGH/n2hY/18qOf/do8n//83r/1AgOP+jalj/pGpe/0wfL/+3idP/lWCy/9Gxxv/Ur8P/jlO1/72C5/8vDUT/TSJG/3A9UP+XVon/5az////H//+NSov/hUpj/08jRP8vDEP/rnbY/6hjzf/hu9j/0aW//8uN6//wvP//h0ug/7V2wf+4fbr/tnbE//C0////yP//qGLD/8WF2/+0edf/fUWe/+Wt///qrP//4LPW/8mnr/96RXP/tYCj/2g4e/+XYaP/dUKD/2k4a//QjMX/76zq/3Q9cf9wQYP/hFSj/10wev+ia5P/j1aE/9Csvf/Pssf/TR0A/55gI/8oEFD/VjNr/4tZif97SnH/mmJs/76Egv+FUXX/jl+O/2A5bP8wFlT/gkgg/283Ev/NrMf/m2ph/0soP/+Sa3r/MxlR/3dOdP9wRFb/k2Bh/6R0cf+se3L/lWJj/3RFVf90S3D/OR1W/5Jnef9RKz7/mWxh/72AOP9sRU7/nHyX/xMAOf9eOFH/x4Zn///Dmf//5Lj//+m9///HmP/Dg2P/bERb/w0AMP+Wco3/eU1W/7d8Mv//2M3/pHl9/7aLj/9oRGz/cEtv/2w+N/+NVT3/ml49/7F0Sv+bXT7/ajk3/3BKbf9sS3T/onaA/6h6fP//0s3/n3mN/41rhv+bd5H/vpmr/7yYqP+0kJz/uJKa/7uWmv+/mZv/t4+W/7qTn/++mqj/vJeo/597k/+HZoP/lW+G/w=="],[32,32,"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DgAn/7KE0f//2///Kwk6/0UmX/+xdmb/yIt6/5VndP8/GUT/t3tW/7R1af8WADX/ll97///z1v//+en/05eY/xwANf9/U1//45xo/14xTP9zS2T/s3Vg/7ZzVP9rQV//IwU9//u89v/Zoub/HAAz/45hjv////////Xn/5tvl/8gAUH/9sX////s//9gOnv/ORlW/3Y/Qf9/QzD/04tU/3REWv+6fVP/zX5g/3E5dv9zPH7//+z///////+bWpr/SBxd/7t8e//NhVb/d0RI/9iRVv+JTTj/gEI5/1UvYP9OJ2f//9/////S//9OGGb/o2+0////////+ez/rHqh/yEARf+ubOn/zob//0UicP9EImH/YDhd/00nRv+DTkr/UCZG/7d5Vf/KhHL/aSx5/6Brvv/nrP//6qv//76G4f9kKXn/uHZ7/753W/9dK0z/gEpH/0ghSv9jNF//Tyxq/0cma/+sbe//wYD//0EWX/+se8H////////w7/+7i8P/MgFW/9uR////xf//Th51/1MrbP9WMHf/XTl8/1Mxcf9bL2b/RRhG/2Mqdv+sabr/qmfS/+eq////5P//xnvn/6Nerf91NIX/XiZg/3I6cP9PK3D/UTBw/04scf9VMnL/VSd6//an///1o///SxVo/7F+v////////+Tg/72OwP9fG4j//93///////+GRqL/fUeg/4tVtP9MI2v/WiZq/41Tmv/bo87/8q3q//+1////4f//////////////0///6pv7//Ko///ko///ml62/39Dff9NIWT/i1W1/4VUqP96OpL//+7////4//+SQbH/wYbQ///89P//8OL/rH+k/1Ucdv//6////////4JLmP+CRZL/yoTS/8B70f/0pNz//7bh/6lzq/+gYKP/i0eX/45Ws/++efT/wXr3/65x5f+LRZv/nles/6Nkrv/usv//9Kv//7566f+/fNv/iEyW/2k0g////f////3//2ovgP+6f8j////////w4P+jd5v/HQA5/8eF7f/tpf//ORNU/5lfq//fkcv/zYjB/6dtr/+FSIb/Wit1/3RDh/9MIGT/nl+V/9iR///urv//xHzJ/1UmZv90Qo3/bzx8/2s3ef+NVbH/oGTK/7d51v+aYa7/KwlH/9eQ///KhPf/MwlP/6Jwqf////j///fl/5Foi/8gASb/05KH//mxmf9HITf/Nxxa/1Esdv9CHmP/Phxg/2M3dv96RoT/TSNs/6hzlf/qnKD/6q3L///p///Wi5L/z42l/1Ala/9vP4D/YDh2/0wnZv89HVP/Sidr/0sqb/9DHzf/7qmW/+Cbif8wCyz/i2GP////9P//9eT/h2SF/ycDAP/BdyP/8qQ9/3U9GP8+JWD/Wzh9/0sua/9eOXH/glCN/45bj//WlrT/1pip/zAJMP/po5X//9S0/1UlQv+sdIj/66zF/5tolf+EVIv/dUuF/00uZP9aOHb/Ryto/1EgEv/ZjjT/86E+/z8QA/96VX3///zs///n2/+GY4L/DAAc/4ZFFf/PfSj/HwAL/0Iqa/9hPn//cEh8/5prkP+pcpb/lWOA/4hdev8xDjT/kF9x/7h8ff/SmIX/o3CD/0IdQv+EVnX/m2eI/6Nvlf+XZ5H/e1CG/145d/9ILGr/FgAb/55XHf+vYiP/EAAW/3tVff//++///+Lb/4hhf/8QACz/j1dK/8GFWv8iCi//RjBr/1k5av9OL13/aUFx/04qVf9bM17/Rh9R/61xfP9xPWH/ZDdd/4lWbP9hL1r/vX6F/1EoV/9NKFT/TSlV/186a/9NKln/YTxr/1Y4dv8zF0P/snZW/5ZgR/8OACH/elV6///z6f/Kj1T/cTMX/xYAKP+ce5z/8MfS/ycPPf9EKmD/RCda/3RIdP9rR2b/OBA9/9mba/9rPU3/5ah6/76Jff+0gl7/47Fz/6pya//hqYD/cD9M/+WjZv9VJ0X/ZD9x/31Pa/85HlT/WDt2/x8EMP/vvbb/vZWx/xIAKP9iKxL/w4dE/+ykRf97MAD/HwAM/5l1j//7y8r/MBdE/0svbP9hP33/PRtB/9SYZ//FkX7/gkEW///fqf//2aH/+cOI////1////+z/9bZx//3Fif//6q3/nlQh/6hxZ//ho3T/VC9H/0gqZ/9MMGr/JQw7//nOw/+0jqD/FwAG/5BDAP//xlX//s97/9maUP9VKBz/e111/+y6xP8WASn/PSNe/0svZP80HFX/Sh8x//+0j//HfU3/+MG0///t1P/RjEr///Pj/////v/bnFr///TA///Rv/+saDn/9rOL/10uOv81HF3/Sixh/0QpYv8SACX/26y3/5FviP9DGRj/xIU///DAa//RrKj//9jY/2REXv9xRD//97qX/0MgL/8+JV3/Xjtx/2dEfP85HU3/IQMg/3lGTv9LFAf/fEpK/2swM/9xMh//iE0z/3Y8Mv+HUFf/TRYH/2o6T/8vDi//MhhI/3RQg/9kQ3X/TDBj/yIHIf/cooT/oWhQ/2A/Xv/+1Nb/27Gp//fLv///zcX/c0xj/4hgd///2Nb/hWF8/0coVP+NYXz/iF1w/21Ncf9qOjD/azof/4RKJ/+LTij/m2Eu/6hsKf+1dzf/mloq/5pVF/+RUyb/e0Md/14uKf9jP2L/hFlx/4xhev9jRGr/XkFm//nLzf+Xanv/VjJM//7Fwf/ru7f/7MPH//DJ0P/nwc3/vZ6y//DH0f/rxc3//9jb///n5v//4eD/+NTU///c1P//5t///+rY///q4f//7+D//+7h///v4///8+D//+nb///l2f//6uH//+PY///g3///4eH//+Hh///c3//txc7/+NHY/7qWrf/ivcj/9M3S/+W7w/9dO1//Y0Ji/29Ma/9QNFj/YUFn/2NBYv9aOV3/Y0Nk/2M/Y/9gPWH/YEFi/2A+X/9gPl//YT9f/2A8Xv9oRGf/bUtp/18/Yf9eP2H/Xzxi/1U1V/9nRGT/Y0Vj/2A/Xv9hQV//Xzxe/1g3Wf9jQ2P/RylQ/2E9Y/9bOV3/VTRZ/w=="]];
// Additional bays and relics for the golden sanctuary.
packed.push(...[[16, 16, "AAAAABQLAgAAAAAKpIEmnc+oM/TRrDvz5cdT8unTYfXmzVP24MBC9NGtN/LGoDH3nnkhoAAAAAkWDQIAAAAAAAAAAAASCAEADAQAF35SENiRZBb/jGIX/41kF/+kfBv/o3gX/4deEv6EWxP9iV0T/35QD9IQBwEWEwkBAAAAAAAAAAAAEwkBAAAAAApwRgyjmWcS+4JVEf5YNAz+gFEO/4BQD/9YMwz+ek0N/5NhEPxrQgukAAAAChEIAQAAAAAAAAAAAAAAAABCJgYAIhMCFD8kB7F/UhH/h1cR/qBuFf+kcRb/glQR/35PEf9DJgi3IRICF0ImBgAAAAAAAAAAAAAAAAAAAAAABwAAAMJ2HQBBJQl8glQR/4ZWD/+qeBv/pXQb/4ZWEP+AUhH/QyUIhP/XMAAKAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAA3HwcAKRYGTH1PEPmibRX/sZYy8KuUNemdZxP+eEoO/C8ZBlVAJAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAARCgIADcfB0mJWBD4tIci7Um4jNlExZvaq4Mh64NSD/42HQZWRygIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEMnCAA2HQZKi1oQ+ZtsFfFQnGfUTKRx5ZVqFvSHVQ/9Nx4GVkkqCAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABGKQgANx0GR5dlEvahbhP/mGkT9ZdrFfaZZxL/kV8R+zgeBlNNLQkAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAASCoJADgfB0aTYRL2q3cW/7yEFf++hhT/qnUT/45cEPs3HQZVTSwJAAYDAAAAAAAAAAAAAAAAAAAAAAAABwIAAAAAAANzTA6KoGwU/ql0Fv/Hjhz/x5AZ/6dxEv+bZxL/a0UMmQAAAAQKAwAAAAAAAAAAAAAAAAAAAAAAAGlDDQA9JgcwWTgM2aJzGv/Lmy3/4bU+/9utNv/AjyX/nm8Z/1U0C90vGgQ1dEUKAAUBAAAAAAAAAAAAACAUAgAAAAAIjF0PqYRXEf92SQ7/nGYR/72DE/+3fBH/kl0O/21BDf50SQ7/dUoLvQoBABAdDwIAAAAAAAAAAAByUQ8AVz0LNrOBHObVoCj/yJwo/8meLf/PpC//zaAr/8aYKf/Elij+0Jkk/655Fu9PNAlBZUQMAAAAAAAAAAAAYz8NAEEpCGmDWxn/qnwl/65/I/+3hin/uoos/7yMKv+7iiz/t4gq/6t8I/+AVhT/OiMHa1g3DAAAAAAAAAAAADIdBwAlFAVJPCIIyFYyCMtVMQjLWDMHy1w1B8tfOAjKWzYHy1YzCctTMQnLNh4GyR8QBE0sGAYAAAAAAA=="], [16, 16, "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA7MwkANS0IBkI7Cw5JPxEFTkUTAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA6MREAIhsPCbukN4PavznJsJMmiBMMBgwrIAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHhvLQBwaCwJoo8mYINsF6CieB7vz54s/4ZaEeklEgBEPS0DDDknAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABxVhkAXUUVQMajN/C8lSr/j1sL/riBGf+uhiD8sYsh6aF6GJwiGwgQLiEIAAAAAAAAAAAAAAAAAAMAAAD//ykAfGEQHm1HCZWfaRD9pHMY/oNVD/6idCL/479D/8ObM/9xSQ7yMxwDUAAAAAAUCwIAAAAAACUdBgAXFQYCOCIDOIZiErnCjBn+s4Qh/+zORP7mxjr+uYwe/7V8E/+KUwn+d0gL/oFUDN5ROAhTalQODqiAEABdPggAUTUHL5dmD92ZZxH/om4U/6Z7HP/lvzr+7c9Q/tu4Pf+TZBX/ll4K/odVDf6XZBH+q4Aa8oloFpAAAAAHHxYDDm9BBZ+FUAn/qXgZ/6h7H//btTr/yqc3/pdoF/6obQ//eEYI/8WWJf+wiCD/fE8N/4ZUDv9iOgfNDQQAGnBMCX2+gw/3oGgM/41eDv6EVQv/tHwU/5NbDf5vPgb+qG8R/6l/G//mwTr/8NFD/8+pK/+DWA7/nGEI+XFHB5xRMAVRfFILuWRCDObFmSb+oXAV/65zDf+KUwn/YTUG/45gFP/eszT/r4Yh/5tvHv+1gh7/YTsH8mY+BsZNLAR4//9aAHxdFGiqfxjwhlsM1kooA62CVg7jwZom/r2aJv6HXBH9sHUM/oVRCP5pOwT8jVoK/K1/F/eQbBOZAAAADcqQHABlRA06gFsTjXRTD4ywhhu3c1IP0rqTLfi/lCz7aEYOxXNIBbhbNgS2LRgCaUgsBl2AXRGUbEkMYAAAAAQAAAAAAgAAAMKHGgBqSQ1JlGoXtmRCC3M+IgNKPyICUiELABoAAAAKAAAACj0wEQMpHwwBIBgJAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAAAAcAAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=="], [16, 16, "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAEAAOfTnwCaiGQts51deYFlFhB/ZBoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQEAAO/VowCdgVYs1MqaxuvRbfuyjBh6AAAAAysjCAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGdUMQBaRCEY0sGJwfv1v//30lX/1qgi63NdJEWjhTIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABiRQ8AYEMKNs+mQ/Hx25j/58dY/6+BJP9fPA10oGwYAAsAAQALAAEACwABAAAAAAAAAAAAFxAKACgjGwReTjApSjMgBGtODj68hBb1yY8k/6Z4J/98SQ3/VDAFY3FlNR5+bDRVKx4HDR4TBgAAAAAAAAAAAG5RGABvVBsYybBjwsaqR457XhZixYoV8c2RG/+odBv/iVIM+nBSHaTOu3DUmnk73CcNAB8vGQQAAAAAAAAAAACcfykAf2QbSuDDXfbbulz+jmUT5MuTFfjaoBv/sHcW/4dQCf6hdBj51axK/4dVFeo6HgMuPSIFAAAAAAAAAAAAflgXAGtKEjqkdCPrtYEi/6xxDf7VmhP+2p4W/7V2Dv+aZx//s4o9/pBeEP9dNAbAIxYIGkREJANLSycATkIiAEg8IBx1XilUgE4Kw7B0Dv++gx3/1ZoX/8eHDv+weyP/3sqH/9u1V/52Rwn/gGMi2bSUPblaQRQ7blIaAG9TFwBiRxNGx6VG8KB3I/SYYhX+5cl1/9+8Q/+XYA3/tock//HWef/Lnzb/jFsI/saZMf+edCn3RCQDS1UyBwBVOQgASzAEKJlqHtC1fBb/mW0d/uvSff+7lUH/hVEK/8SKDv/NlBj/g1IS/31LB/+PWQr/XzUHqh0OAhIrFgMASDMFADksAwmQZRCQmGEM/ZNeCf/DihX/kVoQ/4pWD/+/hBP/rnEN/31IC/+dcR//hFYQ/3RIB6tMLwQTUDEFADknBAA1IwIehWERtGhFC9eNZxf5mGQN/IVSCvqxiS/+zpwt/6FsEP+GWg77mW4b64tfEOtSMASENBwCEzUdAgACAAAAAAAAAAAAAA4aEQIjXkILbkEoBV06IgNZiWIQtpBiDs5TNgekWjwIdiQSADUpFQA0CwMABg0FAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA0AAAAUAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=="], [16, 16, "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABKiUAAOgjQ8ErptmBbmmFwW8qAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA7akAACjmAYHz7aJBsqyqgGXiAwCtqEOAqyXAgGijgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADioEAD5CvAAOznikCr50mCNa81gfWu9ABrZotAq+caQGplRYBppIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAoJ5AAAAGwAEs55gA5+MRwbDrrUV6Mr/CNC2vQKkljgCloYEA5yLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOnmQADopUUBKiZLwbAqqQP1Lr1OfPV/xHZvOYCqppMBKeZLgO4qAAEeG8AAAAAAAAAAAAAAAAAAAAAAABFSAAGxK0AA7WmdAXDrcEP3MHmVPbd/1Xx1/8M1LjhBcStwAOzopYZ//8AAHNqAAAAAAAAAAAAAAAAAAAAAABxVhQAAP//ABaslH8V4sj/NPHY/5b86v+X+OX/OPHW/hflyP8VsJKQZgAABAAAAAIAAAAAAAAAAIlmEwCFYxQJroordJl1IZ6JhTLIZ9OT9YXzuv/D+cv/zPnM/4fxuP9k0JL6fYg52IVhFrGceSKHUDwOEVhCDwBdQAsAZUYMLJ9yGuCAWhX4YDwM9I9nHPy3ky7+xKtE/8GkPv+yjyz/i2Ma+1Y2DPx3UhH6kmcX8FU8DDpSOgwASzEHAE8zByeSYxDXelMO/lAwCfZ0Rg39snkR/qh6If+meSL/pm0Q/3FCDP1LKwn9fFUN9I5iEd5JLwgyRy8IACsaAwAKAQACVDUISm5GCbdrQQr8dEYO/r+FFv/BmDL/wJgx/611FP9uQg3+ZD0K+3BICsFTNAhLGAgBAysYAwAAAAAAAAAAAFo1BwA9JAQePiQFTz0hB5ZuQgv4lmIP/41cD/9nPQr3PiIIoTgfBVY/JQUlhk4LAAAAAAAAAAAAAAAAAAAAAAAAAAAAj14MAHBJCRVuRwqJXzoK85ZoFv+TZRP/WTYJ7nZODn96VQ4YpXIUAAAAAAAAAAAAAAAAAAAAAAAAAAAALiEFAP//kAB9Uwx4mGQO/GpDC+Cbdx/Pm3Ybz2pEC9uZZhL8gFYPgwAAAAE3JgcAAAAAAAAAAAAAAAAAAAAAACcZAwAgEwEfi2QSyIJXDvAkEwJXAAAADgAAAA4dDgJJelIR6ohgFNIwHQMkOCMFAAAAAAAAAAAAAAAAAAAAAAAbDgEAGg0BBzYgBD8sGQRDGQwCDB8QAgAYDAIAEwgCCisZBEA0HgVCHg4CCh8PAgAAAAAAAAAAAA=="], [16, 16, "qoIr/6mBKv+mfiz/qn8l/6qBKP+shCv/q4Uv/6+HLP+0iy7/rYUs/6yDKv+rgSj/rIIq/66HLv+rgij/roYp/8KMIv/PnCj/zpwq/8KRJP/Roi3/zp0s/9WpNf/MnjL/yp0v/9itN//Qnij/1aUt/8qbK//Qoiv/zpop/8GKHv9fNw3/PSIK/08wC/93TRH/RSkL/zggC/8+Iwn/eFAS/31UFP8/JQr/OSEL/0wvDP9+VBH/RSkK/z4lC/9eNw7/e0oS/1QxEP9pQBH/j1wU/08wEP9TMRT/SisP/49fFv+MXhb/Sy0Q/0wtEv9UNBD/kmAU/1Y1EP9NLhD/bkMQ/35PEP+PXhL/mWgW/5twG/+dcRv/oXIZ/6F2HP+Zch//mG0a/6J3H/+ecRr/nnQb/5dqFv+Zbhn/k2MT/4BRDv9KLhH/VDQQ/2E/Ev9uSRX/b0cT/3FIE/9vRxP/dUwU/3RMFv9tRhP/ckkU/2lCEv9oQhH/Yz8R/1s4EP9YNhD/XTsU/6BuHv+fbh3/rHki/3lPGP9pQRL/m2kc/696IP+wfiL/nWsc/2lBE/90TBX/pnEb/6l1Hv+lcR3/UzQQ/147E/+OXBb/m2QX/5tlGP96ThT/b0YS/5BbFP+udBr/snYa/5RgF/9vRhP/eUwS/5tlF/+ZYxj/kF0X/1w5Ev9XNxL/hVQW/41aF/+PXBj/dksU/21EEv+QXBb/lmEY/5tlGP+QXRn/bkYV/3NJE/+RXBb/hVUW/4ZVFv9VNBH/Sy0Q/3dLFP97TRP/hFQV/2M9Ev9eORD/eUwU/4ZVFf+BUhP/eUwU/106E/9fOhH/hFMT/3tOFP96TRT/RioQ/149FP9hQRX/b0kV/2xHFv93Thj/eE8Y/25JFv9xSxf/ckwX/3BLGP93Thf/bkgW/2tHFv9pRRX/ZUIU/189FP+Zaxr/oXYh/590Iv+qgCv/rIAo/6x/Jv+zjCz/qH4p/6l9Kf+yiC3/qXog/6l7Iv+qgCf/qHkg/6N3IP+ebRn/MRoM/1U0Dv+ndR3/WTUN/zYdDP9JKhD/ORwJ/4tfGv+RZBn/NRoI/0gpD/85Hw3/WzgP/6FwHP9QMAz/KBUM/z8mD/9+URX/kmIX/4ZcGf9GLBL/SCwR/2BBF/+VaSD/kWce/2BBFf9TMxP/PSQP/4NZF/+eaRj/fVAT/0AoD/+FVBf/nWod/6p3IP+zgCP/nG0e/5NhGf+qeyn/rn8o/6x9J/+pdyH/k2IZ/5BhGf+seyD/o24a/6JrG/+LWRj/UDAR/106E/9eOhL/ZT8S/2A8Ev9aOBL/akIT/2xDEv9qQRL/aUIT/1c2Ev9gPRH/YTwR/104D/9aNxH/TC4R/w=="], [16, 16, "roYs/62CKP+lfCf/qoAo/6yCKf+thC3/qYAp/6+FK/+yiS3/s4kr/62FLf+ofyv/roUs/6uGLP+shCr/qoEn/8SOI//MmSj/0J0q/8eVKf/RpDP/z5wp/9usMf/MpDv/y50u/9epLv/Toy3/06Yy/82iLv/RoCv/0Z0p/7+IHv9RLgr/OCAK/1IxC/9zSRD/SCsM/zgfC/8+JAr/eFIW/3xSE/9AJgv/OyMM/00wDf95TxL/RCgL/z4lC/9cNg3/d0cQ/0wtEP9mPxL/iVgT/1MzEf9QMRT/RioR/45hGf+MXhf/SiwR/08vFP9RMhD/kmAW/1YzEP9QMBD/bUIQ/35ND/+SYRP/lWMU/5lrGP+acR//nHEc/6J4IP+Xbx3/mG0a/6BxG/+ichn/oHUc/5tsFv+cahP/lGMU/4BQD/9vRBD/c0YQ/3ZKE/+IWRX/glQS/3xPEv+BUhL/flAS/31RFP+EVRP/glIS/4dZFP+GWBT/ek4V/3hLE/9rQhH/MhkN/1xBFf+heSD/SCkP/0UmEP9DJhD/Oh8O/35fHf+EYRv/PSEO/0ElEP9EJRD/QSYQ/5t1IP9YOhL/MRoP/18/FP+abRb/c0oQ/5JkFf9iQRX/akgV/3ZTFv+LYhb/jV4T/3hQFf9uTRr/ZEIW/5xwHP95TxL/m2kW/2NAFP9bOhH/lmIS/3RLEf+SYBH/XjwQ/2dCD/92TRD/h1YS/4daE/95TxH/akYS/1w8Ef+caBT/eEwS/5RgEv9hPRH/KRUN/1MzDv+QYA//OyAM/zofD/88IA7/MBgO/3FIDv93TA3/MxkM/zoeDf84Hg//OR8N/5FgEf9VMw3/KhYO/3dNE/97Uxb/gFYX/4hdF/+NYBf/iV0X/4hbGP+DWRj/hFoY/4pfGf+FWRf/glUV/4FYGf95URb/fVQW/3VLFP+ichv/o3Uf/6R2H/+vhij/soco/6p+JP+xiCr/rIEp/66ELf+xiSz/roIn/6p6IP+rgyr/p3sh/6Z4IP+Zahj/LhgM/146EP+qdx3/XDgO/zcdDP9CJg7/MxkI/5doGv+XZxn/OBsI/0YoEP87IQ7/WDcQ/6Z3Iv9UMgz/JhMM/z4kDv97UBT/mWka/31VGf9CKA//SCwQ/1s9Ff+bbR//nGwe/2FCFP9SNBP/RCkQ/4BXGP+TZRr/fVMW/0UqD/+KWBb/o3Ad/6V1IP+0gyf/nW0e/41dGP+0gyn/roAo/659JP+seSH/kmMa/5ttH/+ufSP/pnUg/6d2If+IVhX/TzAR/1o4Ev9lPRH/Z0AS/189FP9gPRP/ZkAT/2xDEv9qQRH/ZkAT/1k3Ef9kQRT/ZkIV/2A9E/9bOBL/Ty8R/w=="], [16, 16, "q4Us/62FKP+ogSv/rYQq/6uBKP+sgin/rocv/66EK/+yiS//sIku/6yCKv+qgSf/qYEn/6qDLf+qgin/q4Mp/8KKIP/QnSr/0aAs/8eUJP/Soiz/0J4q/9epNf/OoTH/zJ8x/9itOv/Tnyb/1KYt/8ydLP/QoSz/0Z0n/8OOIf9cNQz/Nx4J/08wC/93TA//QSYK/zUeCv9AJAn/eVMT/3tUFP89JAr/OCEK/0crC/94ThH/Si0M/zwjC/9fOA7/dEYR/00tD/9jPhH/kl8W/1IyD/9OLxX/RisQ/41dEv+LWxP/Ti8Q/0stE/9OMRD/jVsV/105Ev9PLxD/b0MQ/39PDf+QYRT/kmUW/5JqG/+Wahj/n3Qh/5luGv+HYxv/i2Mb/5ZsGf+gdh//nXIe/5ZqGv+WaBX/kmAS/4RTD/9iOw//b0QP/39REv+ZaBf/XzsQ/3dTFv+bbh7/tIca/7CFG/+Uahz/gFsa/2lCEv+hbBb/g1QR/4BREv9wRhD/NiAQ/0ApEf80Hg//jF4W/4hbFf9gPBD/1J4c/zGFXv8ciWz/zKIh/2Y/Ef+FWhb/h1oT/ywaD/87JhD/NB8P/3BPGP+1iSL/flkZ/104Dv+mcRj/uIYf/yuBVv9L6N3/Qvbh/yKKY/+6ix//rXcb/1c1Dv97XCD/s4Qf/2lGFP9+URD/g1MO/2E9D/9WNhD/jFwV/6JwEv8we1f/Ds6//xPVxv8shGT/pHQV/4lYEf9XNhD/WzoO/4BRD/9wRxH/bEIP/5VgEv93VhT/p3AW/144Df9EJwv/vH8Q/yZ+W/8fg2L/wYMQ/0coCP9LLQ3/o24W/3dSE/+PXRP/XzkP/1c1EP9qRRP/c00U/2xGFP9VNxX/eFQU/4BSEP+dcxn/oXYX/39PD/98Vxb/VjcT/3FLFv9xSxT/aUQT/1Q1Ev+cbRj/nnQj/5VsIP+ogzH/rYcw/6F3IP+cfCj/iV0W/4RXEv+beyz/oXkq/62AJv+qgy7/nHMk/5x1I/+ecR3/KxcM/1MyDv+jch//UzEN/zYcC/9JKhH/QCIL/5JlGv+Xaxz/QCML/0MlD/84IA7/UTEN/6RzHv9aOQ7/KRQL/zwlD/+AVBb/n20c/4NYGP9CKBD/Si8T/2REFv+abR//lmse/2NEFv9KMBP/PSUQ/3xVGf+ebhz/e1AS/0MpD/+JWBj/o28c/6p1H/+zfyL/m2sf/49hG/+seyT/soQo/62AKv+seiT/l2gc/49iGv+vfiT/m2wd/59sG/+LWhj/VDMS/146Ev9fOxH/ZT8S/2I/E/9bORL/Z0AT/2tDEv9sQxL/bkQT/1U0Ef9bORH/Yj0S/146Ev9aNxL/SiwQ/w=="], [32, 32, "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"]]);
const art=packed.map(([w,h,s])=>{
 const data=atob(s),pixels=[];
 for(let i=0;i<data.length;i+=4)pixels.push(data.charCodeAt(i+3)?data.charCodeAt(i)<<16|data.charCodeAt(i+1)<<8|data.charCodeAt(i+2):-1);
 return {w,h,pixels}
});
function blend(a,b,t){
 return (((a>>>16)*(1-t)+(b>>>16)*t+.5)|0)<<16|(((a>>8&255)*(1-t)+(b>>8&255)*t+.5)|0)<<8|(((a&255)*(1-t)+(b&255)*t+.5)|0)
}
function paint(ctx,room,level,key,mode){
 const n=themes.indexOf(key),ev=room?.event;
 if(n<0||!room?.tiles||['vault','treasure','ancient'].includes(ev?.kind))return false;
 const classic=mode==='classic',blue=n===0,war=n===1,holy=n===2,aurum=n===3;
 const w=room.w*16,h=room.h*16,P=new Uint32Array(w*h),cx=w>>1,cy=h>>1;
 let seed=(room.seed||0)^Math.imul(level|0,0xadf43)^Math.imul(n+17,0x9e3779b1);
 function hash(x,y,z=0){let t=Math.imul(x+994,0x159a55e5)^Math.imul(y+43,0x27d4eb2f)^seed^Math.imul(z,0x2c1b3c6d);t=Math.imul(t^(t>>>16),0x7feb352d);t=Math.imul(t^(t>>>15),0x846ca68b);return (t^(t>>>16))>>>0}
 function noise(x,y,z){
  const u=floor(x),v=floor(y),i=x-u,j=y-v;
  return (((hash(u,v,z)&255)*(1-i)+(hash(u+1,v,z)&255)*i)*(1-j)+((hash(u,v+1,z)&255)*(1-i)+(hash(u+1,v+1,z)&255)*i)*j)/255;
 }
 function at(i,j){
  if(ev?.kind==='spring'&&abs(i-ev.x)<=1&&abs(j-ev.y)<=1||ev?.kind==='giant'&&i===ev.x&&j===ev.y)return '.';
  return room.tiles[j]?.[i]||'#'
 }
 const isWall=(i,j)=>at(i,j)==='#';
 const floorAt=(i,j)=>!['#','~'].includes(at(i,j));
 function px(x,y,c,a=1){x=round(x);y=round(y);if(x<0||y<0||x>=w||y>=h)return;const k=x+y*w;P[k]=a>=1?c:blend(P[k],c,a)}
 function rect(x,y,wd,ht,c,a=1){for(let j=0;j<ht;j++)for(let i=0;i<wd;i++)px(x+i,y+j,c,a)}
 function line(x,y,u,v,c,a=1){const L=max(1,abs(round(x)-round(u)),abs(round(y)-round(v)));for(let t=0;t<=L;t++)px(x+(u-x)*t/L,y+(v-y)*t/L,c,a)}
 function path(c,a,...pairs){for(let i=2;i<pairs.length;i+=2)line(pairs[i-2],pairs[i-1],pairs[i],pairs[i+1],c,a)}
 function glow(x,y,rx,ry,c,a){for(let j=-ry;j<=ry;j++)for(let i=-rx;i<=rx;i++){const d=1-i*i/(rx*rx)-j*j/(ry*ry);if(d>0)px(x+i,y+j,c,a*d*d)}}
 function sprite(k,x,y){
  const {w:b,h:l,pixels}=art[k];
  for(let j=0;j<l;j++)for(let i=0;i<b;i++){const c=pixels[i+j*b];if(c>=0)px(x+i,y+j,c)}
 }
 // Shared structural palette: outline, recess, shade, stone, upper face, edge, trim, highlight, lamp, light.
 const [ink,pit,lo,mid,hi,edge,trim,shine,fire,white]=[
  [0x091229,0x0e2342,0x203558,0x365572,0x59809a,0x93bbc3,0xb38c50,0xffdd8e,0x28bed9,0xb5fcff],
  [0x210f1b,0x381c28,0x52303b,0x7c4440,0xae6346,0xd99055,0xc88139,0xffbf62,0xec481d,0xffd380],
  [0x281d40,0x483259,0x705580,0x9c83aa,0xdac3d4,0xfff0dc,0xc18a3b,0xffda74,0xbe76ff,0xfffaff],
  [0x160f1a,0x301c20,0x563320,0x93552c,0xcc8239,0xffcf67,0xe3a345,0xffeb97,0x25dbc9,0xc3fff6]
 ][n];
 const floorPal=[
 [0x192942,0x263d56,0x35536b,0x42647a,0x548098,0x82adc2],
 [0x3f202a,0x603032,0x80403a,0x9d5442,0xbe7050,0xe7a15c],
 [0x5c4c74,0x82729b,0xa596b4,0xb9a9c6,0xd5c7d7,0xffedde],
 [0x081d24,0x133137,0x205055,0x2a5c5b,0x417573,0x71a096]
 ][n], [d0,d1,d2,d3,d4,d5]=floorPal;
 function classicFloor(){
  for(let j=0;j<room.h;j++)for(let i=0;i<room.w;i++){
   const x=i*16,y=j*16,r=hash(i,j,3),t=at(i,j);
   if(aurum){
    rect(x,y,16,16,d1);rect(x+1,y+1,15,15,d2);
    rect(x+1,y+1,15,1,d3);rect(x+1,y+2,1,14,d3);
    rect(x+2,y+2,2,1,d4);rect(x+14,y+14,2,1,d1);
    if((i+j)%2===0){px(x+1,y+1,trim);px(x+2,y+1,mid);px(x+1,y+2,mid)}
    if(r%11===0)path(d1,1,x+4,y+11,x+7,y+8,x+7,y+6,x+12,y+1)
   }else if(blue){
    rect(x,y,16,16,d1);
    for(let q=0;q<2;q++)for(let z=0;z<2;z++){
     let u=x+q*8,v=y+z*8;
     rect(u,v,8,7,d2);rect(u,v,8,1,d3);
     if((q^j^z)===1)rect(u+3,v+5,2,1,d1);
     let s=(((j+z)&1)*5+2)%8;
     rect(u+s,v,1,7,d1);px(u+s+1,v+1,d3);
    }
    if(r%8===0){rect(x+4,y+4,8,8,d2);path(d1,1,x+4,y+8,x+8,y+4,x+12,y+8,x+8,y+12,x+4,y+8);px(x+8,y+8,d4)}
   }else if(war){
    rect(x,y,16,16,d2);
    for(let q=0;q<5;q++){
     const u=x+1+((r>>q*3)&7)*1.5|0,v=y+1+((r>>(q+1)*4)&7)*1.75|0;
     rect(u,v,3,1,d1);rect(u+1,v+1,2,1,d3)
    }
    if((t===','&&r%6===1)||r%17===8){
     path(d1,1,x+2,y+2,x+8,y+5,x+7,y+8,x+14,y+12);
     path(d1,1,x+8,y+5,x+11,y+4,x+12,y+1)
    }
   }else{
    rect(x,y,16,16,d1);rect(x+1,y+1,15,15,(i+j)&1?d2:d3);
    rect(x+2,y+1,13,1,d4);rect(x+1,y+2,1,13,d4);
    for(let a of [2,13])for(let b of [2,13])px(x+a,y+b,d1);
    if((i+j)%2===0)path(d3,1,x+4,y+8,x+8,y+4,x+12,y+8,x+8,y+12,x+4,y+8);
   }
  }
 }
 function paving(){
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const k=x+y*w,b=hash(x,y),s=at(x>>4,y>>4)===','?1:0;
   let u=x,v=y,sw=24,sh=13;
   if(holy){u=x+16-cx;v=y+16-cy;sw=sh=16;u+=w*2;v+=h*2}
   else{if(war){sh=11;sw=21}u+=floor(y/sh)%2*(sw>>1)}
   const i=floor(u/sw),j=floor(v/sh),a=u%sw,e=v%sh,r=hash(i,j,51);
   const f=noise(x*.039,y*.054,3),g=noise(x*.2,y*.32,72),m=noise(x/10,y/6,70);
   let t=.53+((r&31)/31-.5)*.28+(f-.5)*.39+(g-.5)*.17+(m-.5)*.12+s*.045;
   t+=((b&7)-3.5)*.016;
   if(aurum)t+=.055*sin(y*.083+x*.05)+.048*(noise(x/4,y/2,33)-.5);
   if(blue)t+=.08*sin(y*.12+x*.028)+.09*(noise(x*.12,y*.76,15)-.5);
   if(holy){
    t+=.12*(((i+j)%2)-.5);
    const veins=sin(x*.24+y*.32+5*m+2*g+f*4);
    if(veins<-.88)t-=veins<-.96?.06:.028;
    const ray=(x+y*.55+seed%1000+2000)%104;
    if(ray<42)t+=.23*(1-abs(ray-21)/32);
   }
   if(war)t=.39+(f-.5)*.46+(m-.5)*.46+(g-.5)*.22+(b%16)*.012+
     .11*noise(x/6,y/2,17)-.09*s+.08*sin(y/13+x/34);
   const c=t>.5?blend(d2,d4,min(1,(t-.5)*1.34)):blend(d1,d2,max(0,t*2));
   let strength=war?max(0,(f-.31)*1.95)*(1-s*.45):holy?.89:.65+g*.33;
   let color=c;
   if(!a||!e||((a===1||a===sw-1)&&(e===1||e===sh-1)))color=blend(c,d0,(holy?.31:.53)*strength);
   else if(e===1||a===1)color=blend(c,d5,(holy?.37:.28)*strength);
   else if(e===sh-1||a===sw-1)color=blend(c,d1,.28*strength);
   if(holy&&abs(8-a)>=6&&abs(8-e)>=6&&abs(8-e)+abs(8-a)>=14)color=blend(color,(e+a)%2?trim:shine,.48);
   if(!holy&&b%174===0)color=blend(color,d0,.28);
   if(aurum&&a+e<3)color=blend(color,a+e===2?shine:trim,.52);
   P[k]=color
  }
  if(!holy)for(let i=0;i<w*h/(war?550:1700);i++){
   const r=hash(i,50),x=r%w,y=(r>>>8)%h;
   let u=x,v=y;
   for(let j=0;j<(war?6:4);j++){
    const p=hash(i,j,7),a=u+(p%7)-2,b=v+((p>>>4)%5);
    line(u,v+1,a,b+1,d4,.32);line(u,v,a,b,d0,war?.62:.46);u=a;v=b;
   }
  }
 }


 // Flat inlays on walkable paving. Never used to place an item or an encounter.
 function engraving(){
  const alt=room.mineMark?1:((room.seed>>>0)%5);
  if(aurum){
   const radius=room.mineMark?40:alt===1?35:24,base=classic?.46:.58;
   for(let i=0;i<4;i++){
    const vertical=i%2===0,sign=i<2?-1:1;
    for(let j=radius+5;j<(vertical?cy:cx);j++)for(let side of [-1,1]){
      const p=(v,c,a)=>px(cx+(vertical?v*side:j*sign),cy+(vertical?j*sign:v*side),c,a);
      p(6,d0,.57);p(7,trim,base);if(!classic)p(8,shine,.26);
      if(j%16===0){p(5,shine,base);p(4,trim,base);p(7,shine,.93)}
    }
   }
   function rim(r,c,a){
    for(let i=0;i<r*8;i++)px(cx+cos(i*tau/(r*8))*r,cy+sin(i*tau/(r*8))*r,c,a)
   }
   rim(radius+1,d0,.69);rim(radius,trim,base);rim(radius-3,shine,base-.13);
   if(!classic)rim(radius-5,trim,.39);
   const count=alt===0?4:8;
   for(let i=0;i<count;i++){
    let theta=i*tau/count,X=cos(theta),Y=sin(theta),length=(radius-4)*(i%2?.68:1);
    for(const s of [-1,1]){
     const t=theta+PI*s/count;
     line(cx+X*length,cy+Y*length,cx+cos(t)*radius*.26,cy+sin(t)*radius*.26,s>0?trim:shine,base);
     if(!classic)line(cx,cy,cx+X*length,cy+Y*length,d0,.48)
    }
    const x=cx+X*radius,y=cy+Y*radius;
    path(trim,.91,x-3,y,x,y-3,x+3,y,x,y+3,x-3,y);px(x,y,fire,.88);
    if(!classic)glow(round(x),round(y),6,6,shine,.22)
   }
   return
  }
  if(alt===0||alt===2||alt===3){
   // Other chambers get open floors and lower-key marks, rather than a seal at every step.
   if(war){
    for(let k=0;k<(alt===2?3:1);k++){
     let u=cx+(k-1)*56,v=cy+((hash(k,1)%61)-30);
     for(let z=0;z<3;z++)for(let i=0;i<27;i++){
      const x=u+i+z*5,y=v-i*.55+z*3+sin(i*.17);
      px(x,y,ink,.63);if(i>6&&i<19)px(x,y+1,pit,.69);
      if(!classic)px(x,y+2,hi,.51)
     }
    }
   }else if(blue){
    for(let i=0;i<w;i++){
     const y=cy+sin(i*.032+alt)*25;
     for(let j=0;j<(classic?1:3);j++)px(i,y+j*3,d5,j?.30:.54);
     if(!classic&&hash(i,3)%5===0)px(i,y+hash(i,4)%23-8,fire,.5)
    }
   }else{
    for(let j=-1;j<2;j+=2)for(let x=0;x<w;x++){
     let v=cy+sin(x*.041)*9*j,y=cy+j*32;
     if(alt!==0)y=v;
     px(x,y,trim,.76);px(x,y+1,shine,.72);
     if(!classic)px(x,y-1,d1,.56)
    }
   }
   return;
  }
  const under=P.slice(),R=min(cx-40,cy-36,classic?41:61),scale=R/60;
  const silver=blue?0x9dd5db:war?0xd69558:0xfce29e, bronze=blue?0xc89856:war?0xa75e43:0xab703c;
  const xy=(i,j)=>[cx+round(i*scale),cy+round(j*scale*.81)];
  const dot=(i,j,c)=>px(...xy(i,j),c);
  function engrave(c,...pts){for(let a=2;a<pts.length;a+=2)line(...xy(pts[a-2],pts[a-1]),...xy(pts[a],pts[a+1]),c)}
  function wheel(r,c,a=0,b=tau){
   const len=round((b-a)*r*2);
   for(let t=0;t<=len;t++){
    const u=a+(b-a)*t/len;dot(cos(u)*r,sin(u)*r,c)
   }
  }
  function rays(r,k,len,col,a=0){
   for(let q=0;q<k;q++){
    let t=q*tau/k+a,l=q%3?len*.56:len;
    engrave(col,r*cos(t),r*sin(t),(r-l)*cos(t),(r-l)*sin(t));
   }
  }
  function gem(x,y,r,c){
   for(let j=-r;j<=r;j++){const m=round((1-abs(j/r))**2*r);
    engrave(c,x-m,y+j,x+m,y+j)}
  }
  if(blue){
   if(!classic){
    for(let side of [-1,1]){
     for(let t=0;t<=cx+24;t++){
      const y=14*sin(t*.034)+3*sin(t*.08);
      px(cx+t*side,cy+y,0x90dae4);px(cx+t*side,cy+y+3,0x6097bb);
      if(t%22===8)rect(cx+t*side-1,cy+y-1,3,3,0xc4edfe)
     }
    }
    wheel(60,bronze);wheel(59,bronze);rays(57,48,4,silver);wheel(51,0x6b94ad);
    for(let i=0;i<8;i++)gem(60*cos(i*PI/4),60*sin(i*PI/4),i%2===0?6:4,0xffdb89);
   }else wheel(56,d4);
   for(let q=0;q<2;q++)for(let i=0;i<450;i++){
    const t=i/450,r=6+44*t,a=q*PI+t*PI*1.53;
    const x=r*cos(a),y=r*sin(a);
    dot(x,y,0x8fe0ed);dot((r+1)*cos(a),(r+1)*sin(a),0x7bd5ee);
    if(!classic){
     dot((r+5)*cos(a),(r+5)*sin(a),bronze);
     if(i%13===0)engrave(silver,x,y,(r+4)*cos(a),(r+4)*sin(a))
    }
   }
   gem(0,0,9,silver)
  }
  if(war){
   if(!classic){
    wheel(54,bronze);wheel(53,silver);wheel(48,bronze);rays(51,32,4,silver);
    for(let i=0;i<12;i++){
     const a=i*PI/6;engrave(bronze,25*cos(a-.18),25*sin(a-.18),44*cos(a),44*sin(a),25*cos(a+.18),25*sin(a+.18))
    }
    wheel(25,silver);wheel(22,silver)
   }
   // Three enormous weathered gouges.
   for(let q=-1;q<=1;q++){
    for(let i=0;i<110;i++){
     let t=i/110,u=(t-.5)*100+q*15,v=24-67*t+29*t*t+q*11+7-13*t;
     const b=sin(t*PI),x=u-4+q*2,y=v-8*t;
     const thick=1+round(3*b)+hash(i,q)%2;
     for(let f=0;f<thick;f++)dot(x,y+f,0x170b19);
     if(!classic){dot(x,y+thick,0xf09554);if(hash(i,q,87)%3===1)dot(x,y+thick+2,0xbc5132)}
    }
   }
  }
  if(holy){
   if(!classic){
    for(let side of [-1,1]){
     for(let t=0;t<=cx;t++){
      let y=(2+min(1,t/100)*10)*sin(t*.071);
      for(let v of [-1,1]){px(cx+side*t,cy+v*y,0xffefb7);px(cx+side*t,cy+v*y+1,0xce8833)}
     }
    }
    wheel(60,bronze);wheel(58,silver);wheel(56,bronze);
    for(let i=0;i<8;i++){
     const a=i*PI/4,b=a+PI/4;engrave(bronze,54*cos(a),54*sin(a),54*cos(b),54*sin(b));
     gem(58*cos(a),58*sin(a),5,0xffdf84)
    }
   }
   wheel(48,classic?d1:bronze);
   const vein=classic?d1:0x995c32;
   for(let side of [-1,1]){
    const branch=(...v)=>engrave(vein,...v.map((a,b)=>b%2?a:a*side));
    for(let f=0;f<3;f++)branch(26,34,10,26+f,3-f,19,3-f,8,-4+f,-6,0,-25);
    branch(0,8,8,-1,20,-5,26,-16,27,-25);branch(7,0,13,-9,15,-24,21,-32);
    branch(16,-15,27,-15,34,-20);branch(19,-5,31,-4,39,-9);
    branch(2,-11,9,-19,7,-31);branch(2,21,20,19,31,12);branch(4,20,11,33,18,38);
    for(let [x,y] of [[27,-26],[20,-32],[34,-21],[39,-10],[7,-32],[15,-16],[27,-4],[9,-19]]){
     if(classic)dot(x*side,y,vein);else{
      for(let v=-4;v<=4;v++)for(let a=0;a<=round((4-abs(v))*.8);a++)dot((x+a-v*.62)*side,y+v,a<1?vein:silver)
     }
    }
   }
   engrave(vein,0,17,0,40);gem(0,-39,6,vein)
  }
  for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k++){
   if(P[k]===under[k])continue;
   let f=classic?.72:war?.75:.66;
   if(!classic){
    f*=.38+.76*noise(x*.085,y*.12,29);
    if(war&&hash(x,y,30)%5===0)f*=.23;
    if(abs(x-cx)>R+5)f*=.68
   }
   P[k]=blend(under[k],P[k],classic?(war?.78:.60):min(1,f))
  }
 }
 function trimFloor(i,j){
  const x=i*16,y=j*16;
  const N=isWall(i,j-1),S=isWall(i,j+1),W=isWall(i-1,j),E=isWall(i+1,j);
  if(!N&&!S&&!W&&!E)return;
  const corner=(N||S)&&(W||E);
  for(let a=0;a<4;a++){
   if(![N,S,W,E][a])continue;
   function p(t,d,c,op){px(x+(a<2?t:a===2?d:15-d),y+(a<2?a===0?d:15-d:t),c,op)}
   for(let t=0;t<16;t++){
    const r=hash(x+t,y,a+354);
    const dist=classic?2:[10,5,5,7][a];
    for(let h=0;h<dist;h++)p(t,h,ink,classic?.36:.62*(1-h/dist)**1.5);
    if(!war){
     if(a<2&&(W&&t<4||E&&t>11)||a>1&&(N&&t<4||S&&t>11))continue;
     p(t,3,classic?d0:pit,.68);p(t,4,classic?d4:trim,classic?1:.8);
     if(!classic){
      p(t,5,shine,.5);if(t>5&&t<10){p(t,4,trim,.96);p(t,6,trim,.77)}
      if(t===7||t===8)p(t,5,holy?white:fire,.92)
     }
    }else if(!classic){
     if(r%2)p(t,(r>>5)&7,pit,.6);
     if(r%7===0)p(t,2+(r>>>8)%10,edge,.78);
    }
   }
  }
  if(!classic&&corner&&!war){
   const a=x+(W?4:11),b=y+(N?4:11);
   for(let s=0;s<3;s++)for(let t=0;t<3;t++)px(a+(W?s:-s),b+(N?t:-t),s===t?shine:trim,.86)
  }
 }


 // Wall mass stays wholly in # cells. Larger recesses take exactly four # tiles.
 function masonry(x,y){
  rect(x,y,16,16,ink);
  for(let j=0;j<4;j++){
   for(let i=0;i<16;i++){
    let u=(j%2*4+i)%8,v=(x+i+(j%2)*4)>>3,b=hash(v,y+j);
    if(!u)continue;
    const c=classic?lo:blend(pit,mid,.26+(b%13)/22);
    px(x+i,y+4*j,classic?mid:blend(c,hi,.45));
    px(x+i,y+4*j+1,u===1?mid:c);px(x+i,y+4*j+2,c);
    if(!classic&&b%4)px(x+i,y+4*j+3,blend(c,pit,.66))
   }
  }
 }
 function pier(x,y,kind){
  const gold=classic?edge:trim;
  rect(x+2,y,12,16,ink);rect(x+3,y,10,16,pit);
  for(let [u,c] of [[4,lo],[5,mid],[6,hi],[8,mid],[10,mid],[11,lo]])rect(x+u,y,1,16,c);
  if(!classic){
   rect(x+4,y+3,8,10,pit);rect(x+5,y+4,6,8,lo);
   for(let u of [4,11])rect(x+u,y+3,1,10,mid)
  }
  if(kind){
   if(blue){
    for(let j=-4;j<=4;j++)rect(x+7-(j===0?2:0),y+8+j,j===0?6:2,1,j%2?fire:white);
    for(let a of [-1,1])for(let b of [-1,1])px(x+(a===-1?6:9),y+8+b,fire);
   }else if(war){
    for(let i=0;i<10;i++){
     rect(x+3+i,y+3,1,9+floor(4-abs(i-4.5))-(i===6?3:0),[0x63132a,0x92202b,0xad2824,0x811422][i%4])
    }
    path(shine,1,x+5,y+6,x+7,y+9,x+10,y+6);rect(x+7,y+6,1,6,trim)
   }else{
    for(let j=-4;j<=4;j++){
     let r=round(2*(1-abs(j)/4));rect(x+7-r,y+8+j,2*r+2,1,fire);px(x+7-r,y+8+j,white);px(x+8+r,y+8+j,aurum?0x0b867d:0x9158cb)
    }
    rect(x+7,y+6,1,4,edge)
   }
  }
  for(let z of (war&&kind?[0]:[0,13])){
   rect(x+1,y+z,14,3,ink);rect(x+2,y+z,12,1,kind?shine:edge);rect(x+2,y+z+1,12,1,kind?gold:mid);
   if(!classic)rect(x+4,y+z,4,1,kind?white:hi)
  }
 }
 function north(x,y,i,j){
  if(aurum){
   if(!classic){sprite(24+(i%4===3?2:i%2),x,y);return}
   rect(x,y,16,16,pit);
   for(const offset of [0,12]){
    rect(x,y+offset,16,1,edge);rect(x,y+offset+1,16,2,mid);rect(x,y+offset+2,16,1,lo)
   }
   for(let a of [4,12]){
    path(trim,1,x+a-3,y+7,x+a,y+4,x+a+3,y+7,x+a,y+10,x+a-3,y+7);
    px(x+a,y+7,i%3?hi:fire)
   }
   return
  }
  const type=holy?(i%2===0?2:3):n;
  if(!classic&&(i%4===2||holy&&i%4===0)){
   sprite(12+type*2,x,y);return
  }
  if(!classic&&!war){
   rect(x,y,16,1,edge);rect(x,y+1,16,1,mid);rect(x,y+2,16,1,lo);
   rect(x,y+12,16,2,lo);rect(x,y+12,16,1,hi);rect(x,y+14,16,1,pit);
   for(let u of [2,9]){
    rect(x+u,y+5,5,7,ink);rect(x+u+1,y+4,3,1,ink);
    rect(x+u+1,y+6,3,6,pit);
    if(holy)rect(x+u+2,y+6,1,5,trim);else{px(x+u+1,y+8,fire);px(x+u+3,y+10,mid)}
   }
   return
  }
  if(war){
   for(let a=0;a<2;a++){
    let b=x+a*8,r=hash(b,y);
    rect(b,y,8,5,pit);rect(b,y,7,4,mid);rect(b,y,7,1,edge);
    rect(b+(r%3),y+2,3,1,lo)
   }
   if(i%4===0)pier(x,y,1);
   else if(!classic){rect(x,y+12,16,1,mid);rect(x,y+13,16,2,pit)}
   return
  }
  rect(x,y,16,16,ink);rect(x,y,16,1,edge);rect(x,y+1,16,1,mid);
  for(let z=0;z<2;z++){
   const k=x+z*8;rect(k+2,y+4,5,10,pit);
   path(hi,1,k,y+13,k,y+7,k+3,y+3,k+5,y+3,k+7,y+6,k+7,y+13);
   if(holy){
    rect(k+3,y+7,2,5,trim);rect(k+2,y+8,4,1,shine);px(k+3,y+6,shine);
   }else {px(k+3,y+6,fire);px(k+5,y+10,edge);rect(k+1,y+12,6,1,mid)}
  }
  rect(x,y+14,16,1,hi)
 }
 const lamps=[];
 function walls(){
  let filled=new Uint8Array(room.w*room.h);
  for(let j=0;j<room.h;j++)for(let i=0;i<room.w;i++){
   if(!isWall(i,j)||filled[i+j*room.w])continue;
   const x=i*16,y=j*16,N=!isWall(i,j-1),S=!isWall(i,j+1),W=!isWall(i-1,j),E=!isWall(i+1,j);
   if(!classic&&j<room.h-2&&i>0&&i<room.w-2&&isWall(i+1,j)&&isWall(i,j+1)&&isWall(i+1,j+1)&&(!isWall(i,j+2)||!isWall(i+1,j+2))){
    sprite(aurum?27:13+2*(holy?(i<room.w/2?2:3):n),x,y);
    filled[i+1+j*room.w]=filled[i+(j+1)*room.w]=filled[i+1+(j+1)*room.w]=1;
    continue;
   }
   masonry(x,y);
   const side=(i===0||i===room.w-1),edgeY=j===0||j===room.h-1;
   let lum=false;
   if(S&&!side){
    if(i%4===1&&!war){pier(x,y,1);lum=true}
    else north(x,y,i,j)
   }else if(edgeY&&side){
    pier(x,y,1)
   }else if(side||W||E){
    const a=i===0||E?13:0;
    rect(x+a,y,3,16,ink);rect(x+a+1,y,1,16,mid);
    rect(x+a+1,y,1,6,hi);rect(x+a+1,y+8,1,5,lo);
    if(j%4===2){pier(x,y,1);lum=true}
    else if(!classic&&!war){
     rect(x+(a?1:12),y,2,16,trim,.76);
     rect(x+(a?1:12),y+4,2,1,shine);rect(x+(a?1:12),y+11,2,1,shine);
     if(j%2)rect(x+5,y+5,6,6,pit,.42)
    }
   }else if(N||j===room.h-1){
    rect(x,y,16,1,ink);rect(x,y+1,16,3,mid);rect(x,y+1,16,1,edge);rect(x,y+4,16,1,pit);
    if(!war)rect(x,y+3,16,1,trim);
    if(i%4===1){pier(x,y,1);lum=true}
    if(!classic&&war){
     for(let k=0;k<8;k++){const r=hash(k,x);px(x+(r&15),y+6+((r>>>5)%10),r%4?pit:edge,.72)}
    }
   }
   if(lum)lamps.push([x+8,y+8]);
  }
 }
 function water(x,y){
  for(let j=0;j<16;j++)for(let i=0;i<16;i++){
   const a=x+i,b=y+j;
   const top=!j&&at(a>>4,(b-1)>>4)!=='~',bottom=j===15&&at(a>>4,(b+1)>>4)!=='~',
    left=!i&&at((a-1)>>4,b>>4)!=='~',right=i===15&&at((a+1)>>4,b>>4)!=='~';
   let c=ink;
   if(classic)c=(j+floor((a%8)/4))%5===2?lo:ink;
   else{
    const r=noise(a/12,b/6,8),p=noise(a/5,b/3,14),l=sin((b+2*sin(a*.36)+r*5)*1.15);
    c=blend(ink,lo,r*.7);if(l>.87)c=blend(c,fire,.32+p*.3);
    if(hash(a,b)%28===1)c=war?shine:edge
   }
   if(top||left)c=ink;else if(bottom||right)c=classic?hi:edge;
   px(a,b,c)
  }
 }


 // Chunkier classic tile sprites. Shape and internal details are drawn independently.
 function classicProp(x,y,k){
  const p=(u,v,c)=>px(x+u,y+v,c),b=(u,v,a,d,c)=>rect(x+u,y+v,a,d,c);
  const l=(c,...pts)=>path(c,1,...pts.map((v,i)=>v+(i%2?y:x)));
  const shadow=()=>{b(2,13,12,2,ink);b(4,15,8,1,ink)};
  shadow();
  if(aurum){
   if(k===20)pier(x,y,1);
   if(k===21)for(let [u,v] of [[4,4],[1,8],[8,9],[5,10]]){
    b(u,v,7,5,ink);b(u+1,v,5,4,mid);b(u+1,v,5,1,shine);b(u+1,v+2,5,1,edge);p(u+1,v,white)
   }
   if(k===22)for(let [u,v] of [[8,1],[4,7],[12,5]]){
    for(let z=v;z<14;z++){let w=min(z-v,2);b(u-w,z,w*2+1,1,ink);if(w>0)b(u-w+1,z,w*2-1,1,trim);p(u,z,shine)}
   }
   if(k===23){
    b(6,8,4,6,mid);b(4,13,8,1,edge);b(3,7,10,3,mid);b(3,7,10,1,shine);
    l(fire,4,6,6,3,6,5,9,1,9,5,11,3,11,6);b(5,5,6,2,fire);b(7,4,2,3,white)
   }
   return
  }
  if(k===0||k===8){
   b(3,1,10,13,ink);b(4,2,8,11,mid);b(5,2,2,11,edge);b(8,2,1,11,hi);b(10,2,1,11,lo);
   for(const a of [2,12]){
    b(2,a-1,12,4,ink);b(3,a,10,2,holy?trim:hi);b(3,a,7,1,holy?shine:edge)
   }
   if(blue){b(2,0,6,3,d2);l(ink,3,4,6,2,8,2,10,0);l(hi,4,4,6,3,8,3,10,1)}
  }else if(k===1){
   for(let j=0;j<12;j++){
    const r=min(5,1+min(j,11-j)*2);
    b(8-r,j+1,r*2,1,ink);if(r>=2)b(9-r,j+1,2*r-2,1,j<4?hi:mid)
   }
   b(5,7,6,1,fire);b(7,5,2,5,fire);p(7,7,white);b(0,8,3,3,ink);b(0,7,2,2,hi);b(13,2,3,3,ink);b(13,2,2,1,edge)
  }else if(k===2){
   b(1,4,14,5,ink);b(2,5,12,2,mid);b(2,5,12,1,hi);
   for(let a of [1,11]){b(a,6,4,8,ink);b(a+1,7,2,6,mid);b(a+1,7,1,4,edge)}
   l(hi,4,9,6,7,9,7,11,9);b(6,3,4,3,trim);b(7,3,2,2,shine)
  }else if(k===3){
   b(6,9,4,5,ink);b(7,10,2,4,trim);
   l(ink,1,5,5,1,10,1,14,5,14,7,10,11,5,11,1,7,1,5);
   l(trim,2,5,5,2,10,2,13,5,13,7,10,10,5,10,2,7,2,5);
   l(shine,1,9,14,3);b(6,5,4,3,fire);b(7,4,2,5,white)
  }else if(k===4){
   for(const [s,t] of [[3,4],[0,9],[8,8]]){
    b(s,t,8,6,ink);b(s+1,t+1,6,4,mid);b(s+1,t+1,6,1,edge);b(s+1,t+2,1,2,hi)
   }
   // A snapped blade lodged in the rubble.
   l(ink,6,10,11,0);l(edge,7,9,11,1);l(shine,8,8,11,2);l(ink,7,2,13,5);l(trim,7,1,13,4)
  }else if(k===5){
   b(3,5,10,6,ink);b(4,5,8,5,edge);b(1,8,8,5,ink);b(1,8,6,3,shine);
   b(6,6,4,3,ink);b(2,9,2,1,pit);l(ink,2,13,10,13,13,10);
   l(shine,3,12,3,10);l(shine,5,12,5,10);l(edge,9,5,13,3,14,1,14,4,11,7);l(hi,4,5,1,2,2,5,4,6)
  }else if(k===6){
   b(3,1,3,13,ink);b(4,2,1,11,trim);b(4,0,1,2,shine);b(6,2,4,7,0x7b1227);b(6,2,4,2,0xdf402b);b(10,4,4,6,0x701428);b(10,4,4,2,0xbf2722);b(13,7,3,2,fire);b(6,7,3,1,0xb32326);b(3,12,6,2,lo)
  }else if(k===7){
   for(let s of [1,5,9]){
    const t=7-(s-1)/2;
    l(ink,s,t+2,s+2,t,s+4,t,s+5,t+3,s+4,12,s+2,13);
    l(edge,s,t+1,s+2,t,s+3,t+1,s+3,11,s+2,12);
    l(shine,s,t+1,s+2,t,s+2,10,s+1,12)
   }
  }else if(k===9||k===10){
   for(let t=1;t<14;t++){const r=min(5,t+1);b(7-r,t,2*r+2,1,ink);b(8-r,t,2*r,1,hi);if(t>3)b(4,t,8,1,lo)}
   b(2,12,12,2,edge);b(3,13,10,1,trim);
   if(k===9){b(7,4,2,8,trim);l(shine,4,6,7,9,8,9,11,6);l(shine,5,4,7,6,8,6,10,4);b(7,3,2,2,shine)}
   else{l(edge,5,6,8,4,10,6,10,8,7,10,5,10);l(hi,6,7,8,6,8,10,10,11);p(7,5,pit)}
  }else{
   for(let t=0;t<12;t++){
    const a=min(4,min(t,11-t));b(7-a,t,2*a+2,1,ink);
    if(a>0){b(8-a,t,a*2,1,fire);b(8-a,t,a,1,0xe4a7fd)}
   }
   b(7,3,1,5,white);b(5,5,5,1,white);
   l(shine,2,10,5,12,10,12,13,10);b(4,13,8,1,trim)
  }
 }
 const objects=[];
 if(classic)classicFloor();else paving();
 engraving();
 for(let j=0;j<room.h;j++)for(let i=0;i<room.w;i++){
  const t=at(i,j),u='TOCF'.indexOf(t),x=i*16,y=j*16;
  if(t==='~')water(x,y);
  else if(floorAt(i,j)){
   trimFloor(i,j);
   if(t==='+'&&classic){
    rect(x,y,16,16,ink);const v=i===0?-1:i===room.w-1?1:0,a=j===0?-1:j===room.h-1?1:0;
    for(let z=0;z<3;z++)for(let s of [-1,1])px(x+8+(v?v*(6-z):s*z),y+8+(a?a*(6-z):s*z),shine)
   }
   if(u!==-1){
    if(!classic)glow(x+8,y+13,12,6,ink,.8);
    objects.push([x,y,aurum?20+u:u+n*4]);
   }
  }
 }
 walls();
 if(!classic){
  for(const [x,y] of lamps)glow(x,y,23,22,fire,war?.19:.21);
  for(const [x,y,k] of objects)if([1,3,11,23].includes(k))glow(x+8,y+7,22,20,fire,.27);
  if(war){
   for(let i=0;i<(w*h>>10);i++){
    const x=hash(i,0)%w,y=hash(i,1)%h;
    if(floorAt(x>>4,y>>4)){
     if(i%3===0){px(x,y,shine,.84);px(x-1,y+1,fire,.72);glow(x,y,4,4,fire,.22)}
     else{px(x,y,ink,.53);px(x+1,y,mid,.5)}
    }
   }
  }
 }
 for(const [x,y,k] of objects){
  if(classic)classicProp(x,y,k);
  else{
   const {w:a,h:b}=art[k];
   const flippable=[1,2,4,5,7].includes(k);
   const flip=flippable&&x<cx;
   const src=art[k].pixels;
   for(let t=0;t<b;t++)for(let u=0;u<a;u++){
    const c=src[t*a+(flip?a-1-u:u)];if(c<0)continue;
    const X=x+((16-a)>>1)+u,Y=y+16-b+t;
    if(u>0&&src[t*a+(flip?a-u:u-1)]<0)px(X-1,Y,ink,.7);
    if(u<a-1&&src[t*a+(flip?a-2-u:u+1)]<0)px(X+1,Y,ink,.7);
    if(t<b-1&&src[(t+1)*a+(flip?a-1-u:u)]<0)px(X,Y+1,ink,.8);
    px(X,Y,c)
   }
   if(k===4){
    path(ink,1,x+6,y+10,x+11,y+1,x+13,y+1,x+9,y+10);
    line(x+7,y+9,x+11,y+2,0xd8c9b8);line(x+8,y+9,x+12,y+2,0x897d81);
    line(x+7,y+2,x+14,y+5,ink);line(x+7,y+1,x+14,y+4,trim);px(x+12,y,edge)
   }
   if(k===3||k===11){const v=k===3?y+6:y+7;px(x+8,v,white);px(x+7,v,white);px(x+8,v-1,white)}
  }
 }
 const out=ctx.createImageData(w,h);
 for(let k=0,i=0;k<P.length;k++,i+=4){
  const c=P[k];out.data[i]=c>>16;out.data[i+1]=c>>8&255;out.data[i+2]=c&255;out.data[i+3]=255
 }
 ctx.putImageData(out,0,0);return true
}
window.R45SpecialArt=Object.freeze({paint});
})();
