/* Event scenery is rasterized at the exploration map's native 16-pixel grid. */
window.DungeonEventArt = (() => {
  'use strict';
  const TILE = 16;
  const scenes = {
    treasure: {
      shadow:'#142126', floor:['#273139','#313d46','#3d4a50','#536164'],
      wall:['#121b26','#262d3b','#39434d','#59605e'], light:'#b98d50', gold:'#e1bb73',
      grout:'#222c34', rug:['#202f3a','#354754','#4c6170'], accent:'#c19054'
    },
    ancient: {
      shadow:'#2c2426', floor:['#4e443e','#5b5045','#6b5d4b','#87765d'],
      wall:['#29242a','#453a36','#6a5847','#9b805e'], light:'#bd7952', gold:'#e8b576',
      grout:'#3d3537', rug:['#543b3d','#624945','#825955'], accent:'#a87b60'
    }
  };
  const rect = (ctx,color,x,y,w=1,h=1) => {
    if(w<=0||h<=0)return;
    ctx.fillStyle=color;ctx.fillRect(x,y,w,h);
  };
  function hash(x,y,seed=0){
    let a=Math.imul(x+37,0x165667b1)^Math.imul(y+53,0x27d4eb2d)^(seed|0);
    a=Math.imul(a^(a>>>15),0x846ca68b);
    return (a^(a>>>16))>>>0;
  }
  function line(ctx,color,x,y,endX,endY) {
    const dx=Math.abs(x-endX), dy=-Math.abs(y-endY), sx=x<endX?1:-1, sy=y<endY?1:-1;
    let err=dx+dy;
    for(;;){
      rect(ctx,color,x,y);
      if(x===endX&&y===endY)return;
      const d=2*err;
      if(d>=dy){err+=dy;x+=sx;}
      if(d<=dx){err+=dx;y+=sy;}
    }
  }
  function polygon(ctx,color,points) {
    const top=Math.min(...points.map(point=>point[1])),bottom=Math.max(...points.map(point=>point[1]));
    for(let y=top;y<bottom;y++){
      const cuts=[];
      for(let i=0;i<points.length;i++){
        const [x1,y1]=points[i], [x2,y2]=points[(i+1)%points.length];
        if((y1<=y&&y<y2)||(y2<=y&&y<y1))cuts.push(Math.ceil(x1+(y-y1)*(x2-x1)/(y2-y1)));
      }
      cuts.sort((a,b)=>a-b);
      for(let i=0;i<cuts.length;i+=2)rect(ctx,color,cuts[i],y,cuts[i+1]-cuts[i]);
    }
  }
  function oval(ctx,color,cx,cy,rx,ry,fill=false) {
    for(let dy=-ry;dy<=ry;dy++){
      const edge=Math.floor(rx*Math.sqrt(Math.max(0,1-dy*dy/(ry*ry))));
      if(fill){rect(ctx,color,cx-edge,cy+dy,2*edge+1);continue;}
      const near=Math.abs(dy)>ry-2 ? 0 :
        Math.floor(rx*Math.sqrt(Math.max(0,1-(dy+(dy<0?-1:1))**2/(ry*ry))));
      rect(ctx,color,cx-edge,cy+dy,Math.max(1,edge-near+1));
      rect(ctx,color,cx+near,cy+dy,Math.max(1,edge-near+1));
    }
  }
  function stamp(ctx,rows,colors,x,y,reverse=false) {
    for(let j=0;j<rows.length;j++){
      const row=rows[j];
      for(let i=0;i<row.length;i++){
        const color=colors[row[i]];
        if(color)rect(ctx,color,x+(reverse?row.length-1-i:i),y+j);
      }
    }
  }

  function stoneTile(ctx,tx,ty,p,g,seed){
    const x=tx*TILE,y=ty*TILE,n=hash(tx,ty,seed);
    rect(ctx,p.grout,x,y,TILE,TILE);
    if(g==='ancient'){
      polygon(ctx,p.floor[1],[[x,y+2],[x+6,y],[x+15,y+1],[x+16,y+12],[x+11,y+15],[x+1,y+14]]);
      polygon(ctx,p.floor[2],[[x+1,y+3],[x+8,y+2],[x+13,y+3],[x+12,y+8],[x+7,y+10],[x+2,y+8]]);
      if(n%3===0){
        line(ctx,p.floor[0],x+10,y+6,x+7,y+12);
        line(ctx,p.floor[3],x+2,y+4,x+5,y+3);
      }
    } else {
      rect(ctx,p.floor[1+(n%2)],x+1,y+1,14,14);
      rect(ctx,p.floor[3],x+2,y+1,11,1);
      rect(ctx,p.floor[0],x+14,y+2,1,12);
      if(n%5!==0)line(ctx,p.floor[(n>>>7)%2],x+2,y+9,x+10,y+6);
      if(n%4===1)line(ctx,p.floor[2],x+4,y+11,x+8,y+14);
    }
    for(let i=0;i<6;i++){
      const r=hash(tx*17+i,ty*11,seed);
      rect(ctx,p.floor[1+(r%3)],x+2+(r>>>9)%11,y+3+(r>>>4)%11,1+(r>>>17)%2);
    }
  }
  function wallTile(ctx,tx,ty,p,seed,rot){
    const x=tx*TILE,y=ty*TILE;
    rect(ctx,p.wall[0],x,y,TILE,TILE);
    for(let course=0;course<3;course++){
      const offset=course%2?4:0;
      const yy=y+course*5+1;
      for(let a=-offset;a<16;a+=8){
        const x1=x+Math.max(0,a),w=Math.min(16,a+7)-Math.max(0,a);
        rect(ctx,p.wall[1],x1,yy,w,4);
        const roll=hash(tx*5+a,ty*3+course,seed);
        rect(ctx,p.wall[2],x1,yy,Math.min(w,4+roll%5));
        if(roll%4===0)rect(ctx,p.wall[3],x1,yy,Math.min(w,2));
        if(roll%7===0)rect(ctx,p.wall[0],x1+1,yy+2,2);
      }
    }
    if(rot)rect(ctx,p.wall[0],x,y+14,16,2);
  }
  function banner(ctx,x,y,p,torn){
    rect(ctx,p.shadow,x-8,y+1,16,24);
    rect(ctx,p.light,x-9,y,18,2);
    rect(ctx,p.gold,x-8,y,16);
    polygon(ctx,p.rug[1],[[x-7,y+2],[x+7,y+2],[x+7,y+19],[x+3,y+24],[x,y+20],[x-4,y+(torn?23:24)],[x-7,y+20]]);
    rect(ctx,p.rug[2],x-5,y+3,2,16);
    rect(ctx,p.rug[0],x+5,y+3,2,16);
    line(ctx,p.gold,x-2,y+10,x,y+7);
    line(ctx,p.gold,x,y+7,x+2,y+10);
    line(ctx,p.gold,x-2,y+10,x,y+13);
    line(ctx,p.gold,x,y+13,x+2,y+10);
    rect(ctx,p.gold,x,y+9,1,3);
  }
  const flame=[
    '......y......','.....yo...o..','.....yho.....','....yhho.....','..o.yhhyy....','...oywyyyo...',
    '..oywhhyyoo..','..oywhhhyy...','...oyyyyyo...','....ooooo....'
  ];
  function lamp(ctx,x,y,p,cold=false){
    const colors=cold ? {o:'#456f76',y:'#6ba2a7',h:'#96d4cd',w:'#d4efce'}
      : {o:'#914f46',y:'#d47d50',h:'#efb66e',w:'#fff1be'};
    // Quantized falloff keeps the lamp rim and flame sharp.
    oval(ctx,p.light+'15',x,y-4,24,12,true);
    oval(ctx,p.light+'18',x,y-5,15,8,true);
    rect(ctx,p.wall[0],x-7,y+2,14,3);
    rect(ctx,p.wall[1],x-6,y+3,12,3);
    rect(ctx,p.light,x-5,y+2,10);
    rect(ctx,p.wall[2],x-3,y+6,6,3);
    rect(ctx,p.wall[0],x-4,y+9,8,2);
    stamp(ctx,flame,colors,x-6,y-8);
  }
  function arch(ctx,cx,top,w,p,vault){
    const x=cx-w/2;
    polygon(ctx,p.wall[0],[[x,top+19],[x+8,top+6],[x+20,top],[x+w-20,top],[x+w-8,top+6],[x+w,top+19],[x+w,top+49],[x,top+49]]);
    for(let side of [-1,1]){
      const sign=side<0?x:x+w-11;
      rect(ctx,p.wall[2],sign,top+17,11,30);
      rect(ctx,p.wall[3],sign+1,top+18,3,26);
      rect(ctx,p.wall[1],sign+8,top+19,3,25);
      rect(ctx,p.light,sign,top+16,11);
      rect(ctx,p.wall[3],sign-2,top+44,15,2);
      for(let a=0;a<8;a++){
        const signX=side<0?x+6+a*2:x+w-6-a*2;
        const yy=top+15-Math.min(12,Math.floor(a*1.8));
        rect(ctx,p.wall[a%2?2:3],signX-3,yy,5,4);
      }
    }
    rect(ctx,p.light,x+20,top+2,w-40,2);
    rect(ctx,p.wall[3],cx-5,top+1,10,6);
    rect(ctx,p.gold,cx-2,top+1,4,3);
    if(vault){
      for(let col=x+14;col<x+w-12;col+=5){rect(ctx,p.wall[1],col,top+14,2,28);rect(ctx,p.wall[2],col,top+15,1,15);}
      rect(ctx,p.wall[2],x+11,top+31,w-22,2);
      rect(ctx,p.light,cx-4,top+26,8,7);
      rect(ctx,p.gold,cx-2,top+26,3,2);
      rect(ctx,p.shadow,cx-1,top+30,2,3);
    } else {
      rect(ctx,p.wall[1],x+12,top+38,w-24,7);
      rect(ctx,p.wall[2],x+12,top+39,w-24,1);
    }
  }

  function floorArt(ctx,room,kind,p,seed) {
    const mid=Math.floor(room.w/2)*TILE+8;
    const cy=Math.floor(room.h/2)*TILE+8;
    const floor=(x,y)=> {
      const tile=room.tiles[Math.floor(y/TILE)]?.[Math.floor(x/TILE)];
      return tile==='.'||tile===','||tile==='+';
    };
    if(kind==='treasure'){
      for(let y=41;y<room.h*TILE-19;y++){
        const spread=20+Math.floor((y-40)/13);
        for(let x=mid-spread;x<=mid+spread;x++){
          if(!floor(x,y))continue;
          const rim=Math.abs(x-mid)>=spread-2;
          const grid=y%17===0||x%13===0;
          const roll=hash(x,y,seed);
          const material=rim?(y%9===0?p.gold:p.light):grid?p.rug[2]:p.rug[roll%11<2?2:1];
          if(rim||grid||roll%4!==0)rect(ctx,material,x,y);
        }
      }
      for(const offset of [-64,0,64]){
        if(!floor(mid+offset,88))continue;
        oval(ctx,p.floor[0],mid+offset,88,15,8,true);
        oval(ctx,p.floor[3],mid+offset,87,14,7);
        oval(ctx,p.light,mid+offset,88,12,5);
        rect(ctx,p.gold,mid+offset-9,89,2);
        rect(ctx,p.gold,mid+offset+8,87,2);
      }
      return;
    }
    const rings=[[61,38,p.rug[1]],[59,36,p.rug[2]],[55,33,p.floor[0]],[51,30,p.floor[3]],[41,22,p.rug[1]]];
    for(const [rx,ry,ink] of rings)for(let y=-ry;y<=ry;y++){
      const width=Math.floor(rx*Math.sqrt(Math.max(0,1-y*y/(ry*ry))));
      for(const side of [-1,1])for(let i=0;i<(Math.abs(y)>ry-2?11:6);i++){
        const x=mid+side*(width-i);
        if(floor(x,cy+y)&&hash(x,cy+y,seed)%5!==0)rect(ctx,ink,x,cy+y);
      }
    }
    for(const shape of [[-21,-16,24,16],[22,-17,-20,15]]){
      const [ax,ay,bx,by]=shape;
      for(let i=0;i<35;i++){
        const x=mid+Math.round(ax+(bx-ax)*i/34),y=cy+Math.round(ay+(by-ay)*i/34);
        if(floor(x,y)&&hash(x,y,seed)%6!==0){
          rect(ctx,p.floor[0],x,y,3,2);
          rect(ctx,p.floor[3],x,y,2,1);
        }
      }
    }
  }
  function challenge(ctx,x,y,p){
    oval(ctx,p.shadow,x,y+4,14,5,true);
    oval(ctx,p.floor[3],x,y+1,13,4);
    rect(ctx,p.wall[0],x-7,y-1,14,5);
    polygon(ctx,p.wall[2],[[x-8,y-2],[x-6,y-13],[x-2,y-19],[x+4,y-20],[x+7,y-14],[x+8,y-2]]);
    rect(ctx,p.wall[3],x-6,y-11,3,9);
    line(ctx,p.gold,x-3,y-9,x+4,y-14);
    line(ctx,p.gold,x-4,y-13,x+3,y-8);
    rect(ctx,p.wall[1],x-5,y+1,10,2);
  }
  function drawRoom(ctx,room,number,kind=room.event?.kind){
    if(kind==='vault')kind='treasure';
    const p=scenes[kind];
    if(!p)return false;
    const seed=hash(room.w,number,room.seed);
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    for(let y=0;y<room.h;y++)for(let x=0;x<room.w;x++){
      const tile=room.tiles[y][x];
      if(tile==='#')wallTile(ctx,x,y,p,seed,y===0);
      else stoneTile(ctx,x,y,p,kind,seed);
    }
    floorArt(ctx,room,kind,p,seed);
    const mid=Math.floor(room.w/2)*TILE+8;
    arch(ctx,mid,0,kind==='treasure'?64:74,p,kind==='treasure');
    for(const side of [-1,1]){
      const x=mid+side*58;
      if(kind==='ancient'){
        for(let j=0;j<3;j++){
          rect(ctx,p.wall[0],x-35+j*4,8+j*7,70-j*8,7);
          rect(ctx,p.wall[1],x-34+j*4,9+j*7,68-j*8,5);
          rect(ctx,p.wall[2],x-33+j*4,9+j*7,66-j*8);
          for(let i=x-29+j*4;i<x+30-j*4;i+=8)rect(ctx,p.wall[2],i,11+j*7,1,2);
        }
      }
      banner(ctx,x+side*12,kind==='ancient'?8:4,p,kind==='ancient');
      lamp(ctx,mid+side*43,30,p,kind==='treasure');
    }
    if(kind==='ancient' && room.event)challenge(ctx,room.event.x*TILE+8,room.event.y*TILE+8,p);
    for(let y=0;y<room.h;y++)for(let x=0;x<room.w;x++){
      if(room.tiles[y][x]==='>')window.WorldArt?.drawStairs(ctx,x*TILE,y*TILE,false,p.wall);
      if(room.tiles[y][x]==='+'){
        rect(ctx,p.grout,x*TILE+2,y*TILE+5,12,6);
        rect(ctx,p.light,x*TILE+3,y*TILE+5,10);
        rect(ctx,p.wall[2],x*TILE+3,y*TILE+10,10);
      }
    }
    ctx.restore();
    return true;
  }

  const cutCorners=(x,y,w,h,step)=>[[x+step,y],[x+w-step,y],[x+w,y+step],[x+w,y+h-step],[x+w-step,y+h],[x+step,y+h],[x,y+h-step],[x,y+step]];
  function spring(ctx,used,frame){
    const stone=['#223039','#3a5356','#587270','#7c9585','#9aa993'];
    polygon(ctx,stone[0],cutCorners(0,2,48,45,7));
    polygon(ctx,stone[1],cutCorners(1,1,46,44,7));
    polygon(ctx,stone[3],cutCorners(2,0,44,43,7));
    polygon(ctx,stone[2],cutCorners(3,3,42,39,6));
    polygon(ctx,stone[0],cutCorners(6,6,36,33,6));
    polygon(ctx,used?'#3b4946':'#274d60',cutCorners(7,7,34,30,6));
    polygon(ctx,used?'#4a5451':'#347683',cutCorners(8,9,32,25,5));
    for(let i=0;i<42;i++){
      const r=hash(i,7,496), x=9+r%30,y=11+(r>>>9)%23;
      rect(ctx,used?(i%2?stone[1]:stone[2]):(i%3?'#438d94':'#72bab2'),x,y,1+(r>>>15)%3);
    }
    if(!used){
      oval(ctx,'#6caaa6',24,24,13,7);
      oval(ctx,'#a9d4ba',24,23,(frame%2)*2+5,3);
      polygon(ctx,'#b5dfc7',[[21,22],[23,10],[24,6],[27,20],[28,23],[25,24]]);
      rect(ctx,'#eff0c8',24,6,1,12);
      rect(ctx,'#4d9caa',22,17,1,5);
      for(const [x,y] of [[14,17],[31,13],[30,28],[17,26]])rect(ctx,'#afe4cc',x,y+(frame%2),2);
    } else {
      line(ctx,stone[0],11,28,27,15);
      line(ctx,stone[0],24,18,34,30);
      line(ctx,stone[2],14,29,21,22);
    }
    for(const [x,y] of [[5,7],[35,5],[5,34],[34,35],[16,2],[26,39]]){
      rect(ctx,stone[4],x,y,5);
      rect(ctx,stone[1],x+1,y+1,6);
      rect(ctx,stone[1],x+4,y+2,1,2);
      if(!used)rect(ctx,'#88a47c',x+2,y+2,2);
    }
    rect(ctx,stone[2],8,41,31,3);
    rect(ctx,stone[1],11,44,25,2);
  }
  function twig(ctx,x,y,angle,used){
    let spread=angle%2?6:8;
    const lastX=x+spread,lastY=y+angle%5-2;
    line(ctx,'#33292d',x,y+1,lastX,lastY+1);
    line(ctx,used?'#6c5744':'#98704b',x,y,lastX,lastY);
    line(ctx,used?'#756044':'#c3955e',x+2,y-1,lastX-1,lastY-1);
    rect(ctx,'#6a4b3c',x+spread-2,lastY,3);
  }
  function nest(ctx,used,frame){
    oval(ctx,'#211d26',24,25,24,20,true);
    oval(ctx,'#4c3632',24,24,23,19,true);
    oval(ctx,'#6e4c3b',24,24,19,15,true);
    oval(ctx,'#36292b',24,24,14,11,true);
    oval(ctx,used?'#4e3935':'#29242d',24,25,10,8,true);
    for(let i=0;i<42;i++){
      const t=i*Math.PI/21;
      const n=hash(i,9,118),rx=16+(n%5),ry=13+(n>>>7)%5;
      const x=Math.max(1,Math.round(22+rx*Math.cos(t))-3),y=Math.round(24+ry*Math.sin(t));
      twig(ctx,Math.min(38,x),y,n,used);
    }
    for(const [x,y] of [[9,14],[33,18],[31,32],[10,30]]){
      rect(ctx,'#d0b593',x,y,6);
      rect(ctx,'#e2d0a5',x,y-1,2);
      rect(ctx,'#a38975',x+1,y+1,4);
      rect(ctx,'#ddc59a',x+5,y-1,1,3);
    }
    if(!used){
      const flicker=frame%2?'#e5ae69':'#bf745b';
      rect(ctx,'#191c24',20,22,9,7);
      rect(ctx,flicker,21,25,2);
      rect(ctx,flicker,26,25,2);
      rect(ctx,'#7d5c58',23,28,3);
    }
  }
  function giant(ctx,used,frame){
    oval(ctx,'#272630',24,26,21,13,true);
    oval(ctx,'#584450',24,25,20,12);
    for(const [x,y] of [[8,24],[23,14],[36,25]]){
      polygon(ctx,'#4f4850',[[x-3,y+2],[x-3,y-4],[x-1,y-7],[x+1,y-8],[x+3,y-5],[x+3,y+1],[x+2,y+3]]);
      rect(ctx,'#685865',x-2,y-4,1,5);
      rect(ctx,'#825f60',x-1,y-6,2,1);
      if(!used)rect(ctx,frame%2?'#f1ab6b':'#d87d61',x,y-3,1,2);
    }
    oval(ctx,used?'#62545d':'#c98161',24,26,12,6);
    line(ctx,'#322833',12,29,35,23);
    line(ctx,'#9d6c5f',22,21,26,30);
    rect(ctx,'#cb956d',21,25,4);
  }
  const siteDrawers={spring,nest,giant};
  const siteCache=new Map();
  function raster(w,h,paint){
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d');
    ctx.imageSmoothingEnabled=false;
    paint(ctx);
    return canvas;
  }
  function drawSite(ctx,kind,x,y,used=false,time=0){
    const paint=siteDrawers[kind];
    if(!paint)return false;
    const frame=used?0:Math.floor(time/330)%2;
    const key=kind+'/'+Number(used)+'/'+frame;
    if(!siteCache.has(key))siteCache.set(key,raster(48,48,cv=>paint(cv,used,frame)));
    ctx.drawImage(siteCache.get(key),Math.round(x)-24,Math.round(y)-24);
    return true;
  }

  const masterColors={k:'#23212c',d:'#2b3a38',m:'#46645a',l:'#6f8870',h:'#9aab82',g:'#d1a769',y:'#f0cb87',
    f:'#edbb91',F:'#aa6d60',w:'#f6d5a2',s:'#543d44',p:'#774c48',R:'#b96950',b:'#624530',O:'#3c393d'};
  const hoodFront=[
    '......kkkkkk......','....kkdmmmhkk.....','...kdmmllhmmdk....','...kdmlhllmmdkk...',
    '..kmmllllllllmk..','..kkgkkkgggkkkkk..','...kdFFFFffFk.....','...kdFwfwfFdk.....',
    '....kfwfwfwdk.....','.....kFffwkk......','......kFFk........'
  ];
  const hoodBack=[
    '......kkkkkk......','....kkdmmmhkk.....','...kdmmllhmmdk....','...kdmlhllmmdkk...',
    '..kmmllllllllmk..','..kkgkkkgggkkkkk..','...kdmmlllmkk.....','...kdmmmlmmkk.....',
    '....kddmmmmkk.....','.....kdmmmkk......','......kkkk........'
  ];
  const hoodSide=[
    '......kkkkkk......','....kkdmmmhkk.....','...kdmmllhmmdk....','...kdmlhllmmdkk...',
    '..kmmllllllllmmk.','..kkgkkkgggkkkkk..','...kdmmFFffk......','....kdFwfwk.......',
    '....kddfwwfk......','.....kdffwkk......','......kFFk........'
  ];
  const cloak=[
    '....kkRRRkkk......','...kdRsRRsgdk.....','..kmdmmmRsgmdk....','..kmmlymmsmdmk....',
    '.kmmmmlmmlddmmk...','.kdmmmmmmddmdmk...','.kdlmmmmmmmmdmk...','..kmdgdggddmdk....',
    '..kmlmgmmmlmdk....','..kdldmmdmdmmk....','.kddmmdmlddddmk...','.kmmddddmddmmk....',
    '..kkmdddddmkk.....','....kkkkkkk.......'
  ];
  const pack=['.kkkkkk.','kgbbbpk.','kbybpRk.','kbbbpRk.','kgkpppk.','kbbpRpk.','.kkkkk..'];
  function drawMaster(ctx,npc,x,y,frame=0){
    const left=npc?.dir==='left',up=npc?.dir==='up',side=left||npc?.dir==='right';
    const dx=Math.round(x)-9,dy=Math.round(y)-27,bob=frame?1:0;
    const shoes=frame===0?['.kkk..kkk.','.kbb..bbk.','kkkk..kkkk']:
      frame%2===0?['.kk....kk.','.kbk...kOk','kkkk...kkk']:['.kkk..kk..','kOk...kbk.','kkk...kkkk'];
    stamp(ctx,shoes,masterColors,dx+4,dy+24,left);
    stamp(ctx,cloak,masterColors,dx,dy+11+bob,left);
    stamp(ctx,pack,masterColors,dx+(left?12:0),dy+16+bob,left);
    stamp(ctx,side?hoodSide:up?hoodBack:hoodFront,masterColors,dx,dy+1+bob,left);
    if(!up){
      rect(ctx,'#f2d099',dx+(left?11:7),dy+19+bob,2);
      rect(ctx,'#7f5f53',dx+(left?10:8),dy+20+bob,2);
    }
  }

  const upperClosed=[
    '................','.......W........','......GrG.......','...kkGGrrGGkk...',
    '..kGsGGGGsGskk..','.kGsHHHHHsGGGk..','.kGsGSGSGsGGGk..','.kGSGWGWSGSGGk..',
    '.kHHHGcGHHHHGk..','.kGGGcWCcGGGkk..','.kGjGGcGGjGGkk..','.kGSGSjGSGSGkk..',
    '.kGGjGGGjGGGkk..','..kHHHGGGGGkk...','...kkkkkkkkk....','.....vvvvvv.....'
  ];
  const upperOpened=[
    '................','....kkkkkk......','...kGsGGGGkk....','..kGsGGsGGGkk...',
    '..kGHHHHGsGGk...','..kkGGGkGGGGkk..','..kkrskkkGGGkk..','..kvvvvvvkkGkk..',
    '.kGvvvvvkGkkGk..','.kGGGGGGGGjkkk..','.kGjGGGGGjGGkk..','.kGSGSjGSGSGkk..',
    '.kGGjGGGjGGGkk..','..kHHHGjGGGkk...','...kkkkkkkkk....','.....vvvvvv.....'
  ];
  const upperTones={k:'#24232d',s:'#8d4f52',S:'#895b53',G:'#c48848',H:'#f0c37c',j:'#81523f',v:'#303737',
    c:'#c27b83',C:'#f2a69a',W:'#ffffd3',r:'#b46b5d'};
  function drawUpperChest(ctx,x,y,opened=false,time=0){
    stamp(ctx,opened?upperOpened:upperClosed,upperTones,x,y);
    if(!opened && Math.floor(time/350)%3===1){rect(ctx,'#ffedc4',x+3,y+4);rect(ctx,'#ead39a',x+12,y+3);}
  }

  const cueCache=new Map();
  function cueImage(kind){
    const key=kind.replace(/^event-/,'');
    if(!['ancient','giant'].includes(key))return null;
    if(cueCache.has(key))return cueCache.get(key);
    const canvas=raster(192,105,ctx=>{
      const ancient=key==='ancient';
      const p=scenes.ancient;
      rect(ctx,ancient?'#29272d':'#222331',0,0,192,105);
      for(let i=0;i<7;i++){
        const y=7+i*11;
        polygon(ctx,ancient?['#302c33','#39343a','#42393b'][i%3]:['#272431','#37303b','#463640'][i%3],
          [[0,y],[30,y-5],[67,y+2],[125,y-2],[153,y+4],[192,y-4],[192,y+14],[0,y+16]]);
      }
      if(ancient){
        arch(ctx,96,2,71,p,false);
        for(const side of [-1,1]){
          const x=96+side*57;
          banner(ctx,x,11,p,true);
          lamp(ctx,96+side*40,66,p);
        }
        for(let j=0;j<6;j++)oval(ctx,['#55454a','#826351','#a58062'][j%3],96,88,48+j*5,8+j*2);
      } else {
        // A single eye and silhouetted horns introduce the silhouette at native resolution.
        polygon(ctx,'#1b1d2b',[[0,100],[10,71],[26,62],[45,30],[38,8],[54,22],[69,38],[84,20],[114,18],[132,33],[154,8],[161,6],
          [153,33],[167,60],[192,72],[192,105],[0,105]]);
        polygon(ctx,'#493744',[[25,87],[55,47],[70,39],[89,27],[122,28],[141,43],[160,74],[173,98],[24,98]]);
        polygon(ctx,'#302735',[[28,86],[66,54],[86,39],[120,41],[144,57],[164,98],[28,98]]);
        polygon(ctx,'#714f53',[[59,61],[77,50],[95,46],[122,49],[138,57],[146,65],[129,73],[113,74],[94,70],[76,71]]);
        polygon(ctx,'#1f202c',[[69,62],[85,55],[104,52],[126,55],[140,63],[120,69],[98,68],[79,68]]);
        polygon(ctx,'#c17a5b',[[78,62],[91,57],[105,56],[125,58],[133,63],[119,67],[99,66],[88,66]]);
        polygon(ctx,'#f4b26a',[[95,61],[106,56],[115,60],[116,65],[104,67],[95,65]]);
        rect(ctx,'#3d2c3a',105,57,2,10);
        rect(ctx,'#ffe5a1',103,57,2,2);
        for(const [x,y] of [[51,46],[66,43],[126,45],[142,50],[103,73],[74,78]])line(ctx,'#86605c',x,y,x+9,y-4);
        for(let i=0;i<54;i++){
          const n=hash(i,53,583);
          rect(ctx,i%7===0?'#bc8a68':'#795a62',n%192,60+(n>>>6)%45,1+(n>>>14)%3);
        }
      }
    });
    const url=canvas.toDataURL('image/png');
    cueCache.set(key,url);
    return url;
  }
  return Object.freeze({drawRoom,drawSite,drawMaster,drawUpperChest,cueImage});
})();
