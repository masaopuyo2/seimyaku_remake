/* Static town scenes are rasterized on a 16-pixel grid. Each object has its own
   transparent sprite and a ground footprint used to sort it with the travelers. */
window.TownArt = (() => {
  'use strict';
  const TILE = 16;
  const interiors = new Set(['hall','corridor','throne','arenaInterior','arenaFloor']);
  const ink='#263641', dark='#1c2e3c', cream='#f7d59b', gold='#d9a557', pale='#fae9b1';
  const images = new WeakMap();
  function rect(c, color, x, y, w=1, h=1) {
    x=Math.round(x); y=Math.round(y); w=Math.round(w); h=Math.round(h);
    if(w>0 && h>0){ c.fillStyle=color; c.fillRect(x,y,w,h); }
  }
  function line(c,color,x0,y0,x1,y1){
    x0=Math.round(x0); y0=Math.round(y0); x1=Math.round(x1); y1=Math.round(y1);
    const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;
    let err=dx+dy;
    for(;;){rect(c,color,x0,y0); if(x0===x1&&y0===y1)break;
      const e=2*err;
      if(e>=dy){err+=dy;x0+=sx;} if(e<=dx){err+=dx;y0+=sy;}
    }
  }
  // Scanlines keep sloped roofs, banners and arches sharp at integer resolution.
  function shape(c,color,vertices){
    const pts=vertices.map(([x,y])=>[Math.round(x),Math.round(y)]);
    const ys=pts.map(pt=>pt[1]),bottom=Math.max(...ys);
    for(let y=Math.min(...ys);y<bottom;y++){
      const hits=[];
      for(let i=0,j=pts.length-1;i<pts.length;j=i++){
        const a=pts[j],b=pts[i],cut=y+0.5;
        if((a[1]<=cut&&cut<b[1])||(b[1]<=cut&&cut<a[1]))hits.push(a[0]+(cut-a[1])*(b[0]-a[0])/(b[1]-a[1]));
      }
      hits.sort((a,b)=>a-b);
      for(let i=0;i+1<hits.length;i+=2)rect(c,color,Math.ceil(hits[i]),y,Math.ceil(hits[i+1])-Math.ceil(hits[i]));
    }
  }
  function oval(c,color,x,y,rx,ry){
    const ryInt=Math.max(1,Math.round(ry));rx=Math.max(1,Math.round(rx));
    for(let dy=-ryInt;dy<=ryInt;dy++){const half=Math.round(rx*Math.sqrt(1-dy*dy/ryInt**2));rect(c,color,x-half,y+dy,half*2+1);}
  }
  function hash(x,y,s=1){
    let t=Math.imul(x+17,2654435761)^Math.imul(y+7,1597334677)^(s|0);
    t=Math.imul(t^t>>>16,2246822519);return(t^t>>>13)>>>0;
  }
  function speck(c,col,x,y,width,height,count,seed){
    for(let i=0;i<count;i++){const n=hash(i+4,seed,71);rect(c,col,x+n%width,y+(n>>>11)%height,1+(n>>>19)%2);}
  }
  function star(c,x,y,r,col,mid){
    for(let i=-r;i<=r;i++){const a=Math.abs(i);const w=Math.max(1,Math.round((r-a)**2/(r*r)*r));rect(c,col,x-w+1,y+i,w*2-1);}
    if(mid){rect(c,mid,x,y-1,1,3);rect(c,mid,x-1,y,3);}
  }
  function plank(c,x,y,w,h,vertical=false){
    rect(c,'#795a49',x,y,w,h);
    const length=vertical?w:h;
    for(let a=0;a<length;a+=5){
      const t=hash(x+a,y);
      if(vertical){
        rect(c,'#b48b60',x+a,y,1,h);rect(c,'#634b42',x+a+4,y,1,h);
        rect(c,'#976e50',x+a+2,y+3,1,Math.max(2,h-7));
      }else{
        rect(c,'#be9568',x,y+a,w,1);rect(c,'#5b4a41',x,y+a+4,w,1);
        rect(c,'#987756',x+2+t%4,y+a+2,w-8,1);
      }
    }
  }
  function masonry(c,x,y,w,h,scheme,step=6){
    const [base,edge,light,low]=scheme;
    rect(c,base,x,y,w,h);
    for(let yy=0;yy<h;yy+=step){
      rect(c,edge,x,y+yy+Math.min(step-1,h-yy-1),w);
      for(let xx=-(Math.floor(yy/step)%2)*7;xx<w;xx+=14){
        const start=Math.max(0,xx),end=Math.min(w,xx+14);
        if(end<=start)continue;
        if(xx>=0)rect(c,edge,x+xx,y+yy+1,1,Math.min(step-2,h-yy-1));
        rect(c,light,x+start+1,y+yy,end-start-2,1);
        if((xx+yy)%3===0)rect(c,low,x+start+2,y+yy+1,Math.min(end-start-2,3),1);
      }
    }
  }
  const granite=['#677c86','#4b606b','#879795','#73888e'];
  const stone=['#687c7d','#4f666b','#9ba69a','#7e9290'];
  const ivory=['#c5b797','#9b927e','#e6d1a5','#d5c39e'];
  function carpet(c,room,tx,ty,x,y){
    rect(c,'#773e55',x,y,16,16);
    for(let j=0;j<16;j+=3){
      const n=hash(tx*5+j,ty,12);
      rect(c,'#80475b',x+2+(n%7),y+j,2+(n>>>9)%5);
    }
    const tile=(dx,dy)=>dx && tx===room.passageEdge && (tx+dx<0||tx+dx>=room.w)
      ? 'r' : room.tiles[ty+dy]?.[tx+dx];
    for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
      if(tile(dx,dy)==='r'||tile(dx,dy)==='+')continue;
      if(dx){const sx=x+(dx>0?13:0);rect(c,'#593c4f',sx,y,3,16);rect(c,gold,sx+1,y,1,16);for(let j=2;j<16;j+=4)rect(c,'#f0c882',sx+1,y+j,1,2);}
      else{const sy=y+(dy>0?13:0);rect(c,'#593c4f',x,sy,16,3);rect(c,gold,x,sy+1,16);}
    }
    if((tx===9 && ty%2===1)||(ty===6&&tx%3===0&&tx!==room.passageEdge)){
      const cx=x+8,cy=y+8;
      for(const [ax,ay,bx,by] of [[0,-5,4,0],[4,0,0,5],[0,5,-4,0],[-4,0,0,-5]])line(c,'#a26771',cx+ax,cy+ay,cx+bx,cy+by);
      star(c,cx,cy,2,'#cc9c82');
    }
  }
  function tile(c,room,tx,ty,inside){
    const t=room.tiles[ty][tx],x=tx*16,y=ty*16,n=hash(tx,ty,room.id+12);
    if(t==='~'){
      rect(c,['#316c82','#2d687f','#326e83','#306b81'][(n>>>4)%4],x,y,16,16);
      for(let k=0;k<3;k++){
        const h=hash(tx*9+k,ty-6,room.id);
        const sx=x+1+h%9,sy=y+1+(h>>>6)%13;
        rect(c,k===0?'#75aaad':'#488899',sx,sy,3+(h>>>12)%5);
        if(k===0){rect(c,'#558e9a',sx-1,sy+1,2);rect(c,'#a0bcb1',sx+2,sy,2);}
      }
      const coast=(dx,dy)=>!['~','j',undefined].includes(room.tiles[ty+dy]?.[tx+dx]);
      if(coast(0,-1)){rect(c,'#244e65',x,y,16,2);rect(c,'#65a4ad',x+1,y+2,14);rect(c,'#afc8b6',x+3,y+2,4);}
      if(coast(0,1)){rect(c,'#8db9b7',x,y+14,16);rect(c,'#d1d4bb',x+1,y+15,14);}
      if(coast(-1,0)){rect(c,'#679ca4',x,y,2,16);rect(c,'#aac3b1',x+1,y+6,1,5);}
      if(coast(1,0)){rect(c,'#74abae',x+15,y,1,16);rect(c,'#a9c2b0',x+14,y+7,1,5);}
      return;
    }
    if(t==='j'){
      plank(c,x,y,16,16);rect(c,'#483e3c',x+(ty%2?3:10),y+1,1,3);
      for(const dy of [-1,1])if(room.tiles[ty+dy]?.[tx]==='~'){rect(c,'#523f37',x,y+(dy<0?0:13),16,3);rect(c,'#d6ab6d',x,y+(dy<0?1:13),16);if(tx%2===0){rect(c,ink,x+5,y+(dy<0?0:10),5,6);rect(c,'#ad8361',x+6,y+(dy<0?1:11),3,4);}}
      return;
    }
    if(t==='#'){
      if(inside){
        masonry(c,x,y,16,16,['#4d6273','#394c60','#637885','#536a77'],8);
        const face=room.tiles[ty+1]?.[tx]!=='#';
        if(ty===0||room.tiles[ty-1]?.[tx]!=='#'){rect(c,'#869a9b',x,y+1,16);rect(c,'#5a7480',x,y+2,16);}
        if(face){rect(c,'#33495a',x,y+13,16,3);rect(c,'#ad9875',x,y+13,16);}
        if(ty>0&&tx%4===0)rect(c,'#768689',x+4,y+6,4);
      }else if(room.key==='gate' || room.key==='harbor'){
        masonry(c,x,y,16,16,stone);
        rect(c,'#bcc1ab',x,y+1,16);rect(c,'#4c6266',x,y+12,16);rect(c,'#344b50',x,y+15,16);
      }else{
        rect(c,'#385f54',x,y,16,16);
        for(let i=0;i<7;i++){const a=hash(tx*6+i,ty,21);oval(c,['#416b57','#4e775e','#668561'][i%3],x+2+a%12,y+2+(a>>>6)%12,2+(a>>>11)%3,2);}
        rect(c,'#314f4b',x,y+14,16,2);rect(c,'#789366',x+3+n%5,y+2,3);
      }
      return;
    }
    if(t==='r'){carpet(c,room,tx,ty,x,y);return;}
    if(t===','||t==='p'){
      const lawn=t===',';
      const colors=lawn?['#6c8e73','#5d826b','#83a17b','#a5ac79']:['#aa9672','#97866b','#c7af83','#d1bd92'];
      rect(c,colors[0],x,y,16,16);
      for(let j=0;j<3;j++){
        const h=hash(tx*3+j,ty,43),xx=x+2+h%11,yy=y+3+(h>>>9)%10;
        rect(c,colors[j%2+1],xx,yy,2+(h>>>16)%3);
        if(lawn){rect(c,colors[1],xx+1,yy-2,1,2);rect(c,colors[2],xx-1,yy-1,2);}
      }
      if(lawn&&n%9===1){rect(c,colors[3],x+5,y+4,2);rect(c,'#e1c780',x+10,y+9);}
      return;
    }
    if(inside){
      if(t==='+' && (room.tiles[ty-1]?.[tx]==='r'||room.tiles[ty+1]?.[tx]==='r')){carpet(c,room,tx,ty,x,y);return;}
      const light=t==='t'||(tx+ty)%2===0;
      rect(c,light?'#839193':'#7a8990',x,y,16,16);
      rect(c,'#99a49e',x+1,y+1,14);rect(c,'#647882',x,y+15,16);rect(c,'#74838a',x+15,y,1,16);
      if(n%5===0){rect(c,'#8f9c9e',x+2+n%6,y+6,3);rect(c,'#8f9c9e',x+6+n%5,y+7,3);}
    }else{
      const isTrail=t==='t'||t==='+';
      const pa=isTrail?['#a19d85','#858a79','#b3ae96','#bbb59c']:['#82918a','#6b817e','#939d90','#9fa99a'];
      rect(c,pa[0],x,y,16,16);
      for(let j=0;j<2;j++){
        const offset=((ty*2+j)%2)*8;
        rect(c,pa[1],x,y+j*8+7,16);
        rect(c,pa[1],x+offset,y+j*8+1,1,6);
        rect(c,pa[2],x+offset+1,y+j*8,Math.min(13,15-offset));
        if(offset>0)rect(c,pa[2],x+1,y+j*8,6);
        if(n%7===j)rect(c,pa[3],x+2+n%7,y+j*8+2,3);
      }
    }
  }
  function archWindow(c,x,base,w,h,lit=true){
    const top=base-h,r=Math.round(w*.27);
    shape(c,ink,[[x,base],[x,top+r],[x+r,top],[x+w-r,top],[x+w,top+r],[x+w,base]]);
    shape(c,lit?'#d49758':'#608996',[[x+2,base-2],[x+2,top+r+1],[x+r+1,top+2],[x+w-r-1,top+2],[x+w-2,top+r+1],[x+w-2,base-2]]);
    rect(c,lit?'#ffdc89':'#9ab8b1',x+3,top+r+1,Math.max(2,w/3),h-r-4);
    rect(c,'#6e6359',x+Math.floor(w/2),top+2,1,h-3);rect(c,'#6e6359',x+2,top+h*.5,w-4);
    rect(c,'#d4b58b',x-1,base,w+2);rect(c,'#605653',x,base+1,w);
  }
  const roofStyles = {
    item:['#6e443e','#ad6251','#c98061','#e5a171','#894c44'],
    weapon:['#2c485e','#476980','#658498','#8aa3a0','#355369'],
    breed:['#374f50','#558078','#76a08c','#a4b396','#436f68'],
    ranch:['#805344','#ac744d','#c79761','#e4b877','#915e49'],
    blue:['#324b61','#527387','#688c96','#8ca8a2','#405e75'],
    ochre:['#805344','#a97052','#ce8d65','#eeb17d','#895d49']
  };
  function icon(c,type,x,y){
    if(type==='weapon'){
      line(c,'#48596b',x-3,y+4,x+4,y-4);line(c,'#fff0b5',x-2,y+2,x+4,y-4);
      line(c,'#c29259',x-4,y+1,x+0,y+5);rect(c,'#674f49',x-4,y+4,2,2);
    }else if(type==='breed'){
      star(c,x,y-1,4,'#f2d797','#fff6bb');rect(c,'#718987',x-4,y+3,2);rect(c,'#718987',x+3,y+2,2);
    }else if(type==='ranch'){
      oval(c,'#e2cc9c',x,y,4,3);rect(c,'#6f6150',x+2,y-1,3,3);rect(c,'#6f6150',x-2,y+2,1,2);rect(c,'#6f6150',x+1,y+2,1,2);
    }else{
      rect(c,'#a67d57',x-2,y-4,4,2);rect(c,'#f6de9a',x-1,y-2,2);
      oval(c,'#7bb5a4',x,y+1,3,3);rect(c,'#e3ecd0',x-1,y,1,2);rect(c,'#568779',x-2,y+3,4);
    }
  }
  function house(c,w,h,type,shop=false){
    const roof=roofStyles[type]||roofStyles.blue;
    const top=3, eave=Math.max(17,Math.round(h*.5)),bottom=h-5, doorX=Math.round(w*.48);
    const left=4,right=w-5;
    rect(c,'#525352',left+1,bottom-1,right-left,5);
    rect(c,ink,left,eave-2,right-left,bottom-eave+3);
    rect(c,'#d1bc94',left+2,eave+1,right-left-4,bottom-eave);
    rect(c,'#a6977a',right-8,eave+1,6,bottom-eave);
    rect(c,'#e2cda2',left+4,eave+2,w*.38,4);
    masonry(c,left+1,bottom-5,right-left-2,6,['#8c9180','#6e726b','#b5b49b','#9b9e8b'],4);
    for(const a of [left+2,doorX-10,doorX+9,right-5]){
      rect(c,'#6a5750',a,eave+1,3,bottom-eave-5);rect(c,'#ac8765',a,eave+1,1,bottom-eave-6);
    }
    // Copper chimney with a stone cap, visible over the shingled ridge.
    rect(c,ink,w*.73,0,7,14);rect(c,'#b08870',w*.73+1,1,5,11);rect(c,'#d5a988',w*.73,1,6,2);
    shape(c,roof[0],[[0,eave],[7,top],[w-11,top],[w-1,eave-2],[w,eave+2],[2,eave+4]]);
    for(let yy=top+2;yy<eave;yy++){
      const leftRoof=Math.round(7*(eave-yy)/(eave-top))+1;
      const rightRoof=w-3-Math.round(8*(eave-yy)/(eave-top));
      const offset=(yy-top-2)%5;
      rect(c,offset===4?roof[4]:offset===0?roof[2]:roof[1],leftRoof,yy,rightRoof-leftRoof);
      if(offset===2||offset===3)for(let xx=leftRoof+((Math.floor(yy/5)%2)*4);xx<rightRoof;xx+=9)rect(c,roof[4],xx,yy,1);
    }
    rect(c,roof[3],9,top+1,w-23);rect(c,roof[2],3,eave,w-6,2);
    rect(c,roof[0],3,eave+2,w-6,2);rect(c,'#6d5a4d',5,eave+4,w-11);
    const dw=shop?13:12,dh=Math.min(23,bottom-eave-2),dx=doorX-Math.floor(dw/2),dt=bottom-dh+1;
    archWindow(c,dx-1,bottom,dw+2,dh+1,false);
    rect(c,dark,dx,dt+4,dw,dh-4);rect(c,shop?'#6d5041':'#79654f',dx+1,dt+5,dw-3,dh-5);
    rect(c,'#9a7856',dx+2,dt+6,1,dh-6);rect(c,gold,dx+dw-4,bottom-5,2);
    for(const by of [left+5,right-20]){
      line(c,'#a78a6a',by,eave+5,by+10,bottom-6);
    }
    rect(c,'#bdb79a',dx-2,bottom+1,dw+4,2);rect(c,'#7e8a80',dx-3,bottom+3,dw+6);
    archWindow(c,left+6,bottom-7,10,Math.min(11,bottom-eave-6));
    archWindow(c,right-16,bottom-7,11,Math.min(11,bottom-eave-6));
    // Flower boxes and louvered shutters cast short shadows across the plaster.
    for(const wx of [left+6,right-16]){
      for(const a of [wx-3,wx+11]){
        rect(c,'#736d58',a,bottom-16,2,8);rect(c,'#9c936d',a,bottom-15,1,2);rect(c,'#b9a575',a,bottom-11,1,2);
      }
      rect(c,'#695d4e',wx-1,bottom-5,13,3);rect(c,'#b38e67',wx,bottom-5,11);
      for(let i=0;i<4;i++){const a=wx+i*3;rect(c,'#5a765d',a,bottom-7,3,2);if(!shop)rect(c,i%2?'#ddab86':'#eacaa0',a+1,bottom-7);}
    }
    if(shop){
      // Striped awning set over the display window; a gilded pictogram identifies the shop.
      const ax=left+2,ay=eave-1,aw=19;
      for(let n=0;n<aw;n+=4){
        const col=(n%8===0)?roof[2]:'#e3c797';
        shape(c,col,[[ax+n+2,ay],[ax+n+6,ay],[ax+n+4,ay+7],[ax+n,ay+7]]);
        rect(c,n%8===0?roof[1]:'#bba889',ax+n,ay+7,4,2);
      }
      const sx=right-16,sy=eave+2;
      rect(c,'#4c4845',sx-3,sy-4,17,2);rect(c,'#947b5b',sx-1,sy-3,1,4);rect(c,'#947b5b',sx+10,sy-3,1,4);
      rect(c,ink,sx-2,sy,15,14);rect(c,'#bba170',sx-1,sy+1,13,12);rect(c,'#526362',sx,sy+2,11,10);
      icon(c,type,sx+5,sy+7);
    }else{
      const dd=Math.round(w*.26),yy=eave-5;
      shape(c,roof[4],[[dd-11,yy+2],[dd-10,yy-4],[dd,yy-14],[dd+11,yy-5],[dd+13,yy+1]]);
      shape(c,'#dec6a0',[[dd-8,yy+1],[dd-8,yy-4],[dd,yy-11],[dd+8,yy-4],[dd+8,yy+1]]);
      line(c,roof[3],dd-10,yy-5,dd,yy-14);line(c,roof[2],dd,yy-14,dd+11,yy-5);
      archWindow(c,dd-4,yy,8,7);
    }
  }
  function lighthouse(c,w,h){
    const cx=Math.round(w*.50), y0=3,lan=Math.max(12,Math.round(h*.20)),bal=lan+10,base=h-8;
    oval(c,'#48645f',cx,h-5,w*.45,4);oval(c,'#899185',cx-2,h-7,w*.44,5);
    for(let i=0;i<5;i++){const n=hash(i,3);rect(c,'#b3ac91',4+i*(w-8)/5,h-7-n%3,6,2);}
    const rw=Math.max(9,Math.round(w*.15)),foot=Math.round(w*.28);
    // Deep cobalt cap, brass weather vane and a Fresnel lamp behind three dark mullions.
    line(c,ink,cx,y0,cx,lan);rect(c,gold,cx-1,y0,2,4);rect(c,pale,cx+1,y0+1,4);
    shape(c,ink,[[cx-rw-4,lan+1],[cx-rw+1,lan-5],[cx-3,lan-10],[cx+2,lan-11],[cx+rw+3,lan-4],[cx+rw+5,lan+1]]);
    shape(c,'#406477',[[cx-rw-2,lan-1],[cx-rw+3,lan-6],[cx-2,lan-9],[cx+1,lan-9],[cx+rw,lan-2]]);
    line(c,'#a9b397',cx-rw-2,lan-1,cx-1,lan-8);rect(c,gold,cx-rw-4,lan,rw*2+8,2);
    rect(c,ink,cx-rw+1,lan+2,2*rw-1,10);rect(c,'#e4b66e',cx-rw+3,lan+2,rw*2-5,8);
    rect(c,'#fbe9a1',cx-rw+5,lan+3,rw,6);star(c,cx,lan+5,4,'#fff3bc','#fff9d2');
    for(const dx of [-rw+2,-rw+7,rw-7,rw-2])rect(c,'#49636a',cx+dx,lan+2,1,9);
    const towerLeft=y=>cx-rw-Math.round((y-bal)/(base-bal)*(foot-rw));
    for(let y=bal;y<=base;y++){
      const a=towerLeft(y),span=(cx-a)*2;
      const band=(y>bal+(base-bal)*.26&&y<bal+(base-bal)*.43)||(y>bal+(base-bal)*.68&&y<bal+(base-bal)*.77);
      const co=band?['#b96650','#e59a6c','#8a514d']:['#d5c8a5','#eee0b4','#a2a294'];
      rect(c,ink,a,y,span);rect(c,co[0],a+1,y,span-2);rect(c,co[1],a+3,y,Math.max(3,span*.24));
      rect(c,co[2],a+span*.71,y,span*.26);
      if(y%7===0){rect(c,band?'#995d51':'#b1aa90',a+2,y,span-5);rect(c,co[1],a+span*.2,y,span*.18);}
      if(y%7===1||y%7===2)rect(c,band?'#a15e50':'#b0aa92',a+((Math.floor(y/7)%3)+1)*span/4,y,1);
    }
    rect(c,ink,cx-rw-6,bal+1,2*rw+12,4);rect(c,'#9b9b84',cx-rw-6,bal,2*rw+12,2);
    for(let xx=cx-rw-5;xx<=cx+rw+5;xx+=5)rect(c,ink,xx,bal-3,1,4);
    rect(c,'#6c756e',cx-rw-6,bal-3,2*rw+12);
    archWindow(c,cx-3,bal+12,7,9,false);
    archWindow(c,cx-6,base,13,16,false);rect(c,'#4b4f4b',cx-4,base-10,9,11);
    rect(c,'#766950',cx-3,base-10,3,10);rect(c,gold,cx+1,base-4);
    for(let i=0;i<3;i++){rect(c,i%2?'#7d8b83':'#b1af93',cx-8-i,base+1+i*2,17+2*i,2);}
    for(const s of [-1,1]){const a=cx+s*(foot+5);rect(c,'#525d55',a,base-2,3,6);rect(c,'#c2ae85',a,base-3,3,2);}
  }
  function pennant(c,x,y,w,h,swallow=false){
    const cx=Math.floor(x+w/2),end=y+h;
    shape(c,ink,[[x,y],[x+w,y],[x+w,end-4],[cx+1,end],[x,end-4]]);
    shape(c,'#76465d',[[x+1,y+1],[x+w-1,y+1],[x+w-1,end-5],[cx,end-1],[x+1,end-5]]);
    rect(c,'#986078',x+2,y+1,2,h-6);rect(c,'#4d3f58',x+w-4,y+2,2,h-7);
    rect(c,gold,x+1,y+1,w-2,2);
    for(const a of [x+2,x+w-3])rect(c,'#c49268',a,y+4,1,h-10);
    star(c,cx,y+Math.round(h*.48),Math.max(2,Math.min(5,Math.floor(w/3))),gold,pale);
    if(swallow)shape(c,'#4b586c',[[cx-2,end],[cx,end-4],[cx+2,end]]);
  }
  function battlement(c,x,y,w,h,full=true){
    masonry(c,x+1,y+5,w-2,h-5,granite,6);
    rect(c,'#425568',x+w-5,y+5,4,h-6);rect(c,'#a6ada2',x+2,y+5,2,h-6);
    const step=w>26?10:7;
    for(let xx=x;xx<x+w-2;xx+=step){
      const ww=Math.min(step-2,x+w-xx);
      rect(c,ink,xx,y,ww,7);rect(c,'#8b9897',xx+1,y+1,ww-2,5);rect(c,'#bac0a9',xx+1,y+1,ww-2);
    }
    rect(c,ink,x,y+7,w,2);rect(c,'#99a6a0',x+1,y+7,w-2);
    if(full){rect(c,ink,x,y+h-3,w,3);rect(c,'#a0a69a',x+1,y+h-3,w-2);}
  }
  function gate(c,w,h,simple=false){
    const cx=Math.floor(w/2), wing=Math.round(w*.22), archY=Math.max(5,Math.round(h*.14)), archH=Math.round(h*.67);
    if(simple){
      const open=8,post=Math.max(5,Math.round(w*.11)),rise=Math.round(h*.28);
      for(const [a,b] of [[0,cx-open],[cx+open,w]]){
        masonry(c,a+1,5,b-a-2,h-6,granite,5);
        for(let yy=6;yy<h-5;yy+=11){rect(c,'#526c78',a+post+1,yy,b-a-post-5,2);}
        const px=a===0?b-post:a;
        rect(c,ink,px,4,post,h-5);rect(c,'#a7b0a6',px+1,5,post-2,h-6);
        rect(c,'#748997',px+3,5,post-5,h-6);
        rect(c,'#c1ad84',a+1,h-5,b-a-2);rect(c,ink,a,h-3,b-a,2);
        const wx=Math.round(a+(b-a)*.5);archWindow(c,wx-4,h-14,8,Math.min(15,h*.34),false);
      }
      for(let yy=1;yy<rise;yy++){
        const inner=yy<5?0:Math.round(8*(yy-4)/(rise-5));
        rect(c,'#81919a',2,yy,cx-inner-2);rect(c,'#788c96',cx+inner,yy,w-cx-inner-2);
      }
      rect(c,'#a6aa9a',1,2,w-2);rect(c,gold,cx-2,2,5,3);return;
    }
    const radius=25,start=archY+8,rise=Math.round(h*.23);
    for(let yy=start;yy<h-4;yy++){
      const u=Math.min(1,(yy-start)/rise);
      const aperture=Math.max(2,Math.round(radius*Math.sqrt(1-(1-u)*(1-u))));
      const walk=Math.min(aperture,Math.round(Math.min(24,7+Math.max(0,yy-h*.44)*.69)));
      const aa=cx-aperture,bb=cx+aperture;
      rect(c,'#71838c',wing-1,yy,aa-wing+1);
      rect(c,'#74868e',bb,yy,w-wing+1-bb);
      if(yy%6===0){
        rect(c,'#526772',wing,yy,aa-wing);rect(c,'#526772',bb,yy,w-wing-bb);
      }else if(yy%6===1){
        rect(c,'#8d9899',wing+1,yy,aa-wing-2);rect(c,'#889696',bb+2,yy,w-wing-bb-3);
      }
      // Side walls recede from the front arch into the narrow northern passage.
      rect(c,'#425963',aa,yy,aperture-walk);rect(c,'#536b72',cx+walk,yy,aperture-walk);
      if(yy%8===0){
        rect(c,'#38515e',aa,yy,aperture-walk);rect(c,'#465e67',cx+walk,yy,aperture-walk);
      }
      rect(c,'#4a5c66',aa-5,yy,2);rect(c,yy%7===0?'#858c82':'#a9ad98',aa-3,yy,3);
      rect(c,yy%7===0?'#798582':'#97a398',bb,yy,3);rect(c,'#52666c',bb+3,yy,2);
    }
    battlement(c,wing-3,archY,w-2*wing+6,12,false);
    const tw=wing+1;
    for(const a of [0,w-tw]){
      battlement(c,a+2,2,tw-4,h-3);
      const inset=a+Math.floor(tw/2)-3;
      archWindow(c,inset,Math.round(h*.44),6,11,false);
      pennant(c,a+tw/2-5,Math.round(h*.48),10,Math.min(22,h*.31));
      rect(c,'#647580',a,h-8,tw,5);rect(c,'#9baba1',a+1,h-8,tw-2);
      rect(c,ink,a,h-3,tw,2);
    }
    const sy=archY+2;
    shape(c,ink,[[cx-9,sy],[cx-5,sy-4],[cx+5,sy-4],[cx+9,sy],[cx+7,sy+7],[cx,sy+12],[cx-7,sy+7]]);
    shape(c,'#75617a',[[cx-7,sy],[cx+7,sy],[cx+5,sy+6],[cx,sy+9],[cx-5,sy+6]]);
    star(c,cx,sy+3,4,gold,pale);
  }
  function tree(c,w,h,v=0){
    const cx=Math.floor(w/2), rx=Math.max(5,Math.round(w*.24)),ry=Math.round(h*.22),cy=h*.40;
    oval(c,'#456c5f',cx,h-3,w*.39,3);
    shape(c,'#394b49',[[cx-4,h-2],[cx-3,cy],[cx+5,cy],[cx+4,h-8],[cx+8,h-2]]);
    rect(c,'#9d7955',cx-2,cy+4,3,h-cy-9);line(c,'#c09762',cx-3,h-4,cx-1,h-13);
    line(c,'#685d47',cx+1,cy+10,cx+12,cy+2);
    const leaves=[
      '...........qqmqq........', '.........qqmlmmmd.......', '.....qqqqaaghhlaadd.....', '....dammllhmllmllmad....',
      '...damhhlmmlaamhhllmd...', '..dallllmmmqamlmmmammd..', '..amllmmaaqdmmmmaaqqmd..', '.dallaqqaaamamaallmmaqd.',
      '.damaqallmlmmadhllmmlad.', 'dmmmqdlhllmmdamlmlmlaqqd', 'dmllaaahmmamaqammmaaqqqd','ammhllmmaaqlmlamqqqqddqd',
      'dahmmmamqdamlhmllaqqqqdd','dammqqaaqlhmllmaamdqdqqd','ddqddqammlmmmqqqqamqqqd.','.dqqmmlaamamaqqmmaaqdd..',
      '..dahmmlaqqmmamlaaqqd...','...daamaaadqmllmqqddd...','....dqqaaqqammmqqdd.....','......dddqqamqqdd.......',
      '.........ddqqdd.........'];
    const pal={d:'#294d49',q:'#365d4d',a:'#467155',m:'#5b8965',l:'#789a6c',h:'#98ab75',g:'#a3b181'};
    const sw=w-3,sh=Math.round(h*.80),flip=(v%2)===0;
    for(let j=0;j<leaves.length;j++){
      const row=leaves[j],y0=Math.round(j*sh/leaves.length),y1=Math.round((j+1)*sh/leaves.length);
      for(let i=0;i<row.length;i++){
        const col=pal[row[i]];if(!col)continue;
        const u=flip?23-i:i,x0=Math.round(u*sw/24),x1=Math.round((u+1)*sw/24);
        rect(c,col,1+x0,1+y0,x1-x0,y1-y0);
      }
    }
  }
  function flowers(c,w,h,variant){
    for(let i=0;i<Math.max(5,w/3);i++){
      const n=hash(i,w+h,2),x=2+n%(w-4),y=4+(n>>>9)%(h-5);
      rect(c,'#52705a',x,y,1,Math.min(4,h-y));rect(c,'#849763',x-1,y+1,2);
      const petals=variant==='white'?(i%3?'#e8dbb5':'#c4d6bb'):(i%3?'#e3a1a9':'#f1c8a1');
      rect(c,petals,x-1,y-1,3);rect(c,petals,x,y-2,1,3);rect(c,'#fae4a1',x,y-1);
    }
  }
  function lamp(c,w,h,flame=false){
    const cx=Math.round(w/2),b=h-2,top=flame?4:2;
    oval(c,'#566866',cx,b,Math.max(3,w*.33),2);
    rect(c,'#374b51',cx-1,top+9,3,b-top-8);rect(c,'#af8c5e',cx-1,top+12,1,b-top-13);
    rect(c,'#586469',cx-4,b-2,9,3);rect(c,'#a59a79',cx-3,b-3,7);
    if(flame){
      rect(c,ink,cx-5,top+8,11,3);rect(c,gold,cx-4,top+8,9);
      shape(c,'#d47c47',[[cx-4,top+7],[cx-3,top+1],[cx-1,top+3],[cx+1,top-2],[cx+2,top+3],[cx+4,top+1],[cx+4,top+7]]);
      shape(c,'#ffcb75',[[cx-2,top+7],[cx-1,top+2],[cx+1,top+4],[cx+2,top+2],[cx+2,top+7]]);rect(c,'#fff1aa',cx,top+5,2,3);
    }else{
      rect(c,ink,cx-4,top+4,9,9);rect(c,'#e1a85c',cx-3,top+5,7,6);
      rect(c,'#ffe398',cx-2,top+5,3,5);rect(c,'#8b7a58',cx+1,top+5,1,6);
      shape(c,ink,[[cx-6,top+4],[cx-3,top+1],[cx,top-1],[cx+3,top+1],[cx+6,top+4]]);
      rect(c,'#b69c73',cx-4,top+3,8);rect(c,gold,cx,top);
    }
  }
  function well(c,w,h){
    const cx=Math.round(w/2),cy=h-10;
    oval(c,'#59726c',cx,h-3,w*.43,3);
    rect(c,'#61777b',cx-13,cy-2,26,9);rect(c,'#394e57',cx-13,cy+5,26,2);
    for(let i=0;i<3;i++){rect(c,'#8e9c96',cx-12+i*9,cy+1,7,2);rect(c,'#4e656e',cx-8+i*8,cy+4,1,3);}
    oval(c,ink,cx,cy-2,15,5);oval(c,'#b3b4a0',cx,cy-3,14,4);oval(c,'#456474',cx,cy-3,10,2);
    for(const a of [cx-12,cx+11]){rect(c,'#5e5347',a,5,3,cy-2);rect(c,'#b58d61',a,5,1,cy-3);}
    rect(c,'#756246',cx-10,10,21,2);rect(c,'#d4b37e',cx,11,1,cy-13);
    shape(c,ink,[[cx-18,8],[cx-10,1],[cx+11,1],[cx+18,8],[cx+18,10],[cx-18,10]]);
    shape(c,'#7b6260',[[cx-16,7],[cx-9,2],[cx+10,2],[cx+15,7]]);rect(c,'#c8a078',cx-14,7,29);
  }
  function boat(c,w,h){
    const left=2,right=w-2,cy=Math.round(h*.6);
    oval(c,'#235467',w*.51,cy+3,w*.47,h*.25);
    const outline=[[left,cy-1],[w*.15,cy-h*.24],[w*.67,cy-h*.32],[w*.84,cy-h*.27],[right,cy-h*.40],[w*.88,cy+h*.13],[w*.65,cy+h*.23],[w*.22,cy+h*.22]];
    shape(c,ink,outline);
    shape(c,'#a4784d',[[left+2,cy-1],[w*.18,cy-h*.17],[w*.72,cy-h*.25],[right-3,cy-h*.31],[w*.83,cy+h*.10],[w*.64,cy+h*.16],[w*.23,cy+h*.14]]);
    shape(c,'#645649',[[left+5,cy-1],[w*.22,cy-h*.12],[w*.84,cy-h*.18],[w*.71,cy],[w*.24,cy+h*.07]]);
    for(let i=1;i<4;i++)line(c,'#d0a774',w*(.13+i*.15),cy-3,w*(.16+i*.15),cy+2);
    line(c,'#4b5154',w*.43,cy+2,w*.42,1);line(c,'#f0ce8d',w*.43+1,cy-1,w*.42+1,2);
    shape(c,'#d8bd8f',[[w*.42+3,3],[w*.69,cy-6],[w*.42+4,cy-7]]);
    line(c,'#fff0bb',w*.42+3,3,w*.66,cy-7);
    line(c,'#9e8d6f',w*.42,4,w*.22,cy-2);rect(c,'#bb735b',w*.42+1,1,6,2);
  }
  function pillar(c,w,h){
    const cx=Math.floor(w/2);
    rect(c,ink,cx-5,3,10,h-6);
    rect(c,'#7d929a',cx-4,5,8,h-10);
    rect(c,'#b2b8a6',cx-3,5,2,h-11);
    rect(c,'#586c7e',cx+1,5,2,h-11);
    rect(c,'#96a6a4',cx+2,6,1,h-12);
    for(const yy of [2,h-7]){
      rect(c,ink,cx-7,yy,14,5);rect(c,'#96a2a0',cx-6,yy,12,3);
      rect(c,'#cec1a1',cx-6,yy,12);rect(c,'#617483',cx-5,yy+3,10);
    }
    rect(c,'#b39b71',cx-5,7,10);rect(c,'#a69170',cx-5,h-9,10);
    rect(c,ink,cx-7,h-3,14,3);rect(c,'#9ba89f',cx-7,h-3,14);
  }
  function throne(c,w,h){
    const cx=Math.floor(w/2),b=h-6;
    // Three shallow dais steps and a high wingback with a gilded seven-rayed crest.
    rect(c,'#63717b',2,b-3,w-4,8);rect(c,'#c0b8a1',2,b-2,w-4,2);rect(c,'#8f9a96',0,b+3,w,2);
    for(const a of [-13,12]){rect(c,ink,cx+a-1,7,3,b-6);rect(c,gold,cx+a,7,1,b-8);oval(c,gold,cx+a,6,2,2);}
    const pts=[[cx-12,b-6],[cx-12,14],[cx-9,9],[cx-7,8],[cx,2],[cx+7,8],[cx+9,9],[cx+12,14],[cx+12,b-6]];
    shape(c,ink,pts);shape(c,gold,[[cx-10,b-5],[cx-10,14],[cx,5],[cx+10,14],[cx+10,b-5]]);
    shape(c,'#623f59',[[cx-8,b-7],[cx-8,15],[cx,8],[cx+8,15],[cx+8,b-7]]);
    rect(c,'#a16877',cx-7,16,2,b-25);rect(c,'#815066',cx-4,15,8,b-24);
    for(let j=0;j<3;j++){line(c,'#986573',cx-5,18+j*4,cx+2,13+j*4);line(c,'#986573',cx-2,13+j*4,cx+5,18+j*4);}
    star(c,cx,9,3,pale);
    rect(c,'#473d48',cx-11,b-8,22,8);rect(c,'#b57c80',cx-11,b-9,22,3);rect(c,'#8e596c',cx-11,b-6,22,3);
    for(const dx of [-14,11]){rect(c,ink,cx+dx,b-13,4,14);rect(c,gold,cx+dx+1,b-12,2,12);rect(c,pale,cx+dx,b-14,4,2);}
    rect(c,'#897354',cx-10,b-2,20,2);rect(c,gold,cx-9,b-2,18);
  }
  function statue(c,w,h){
    const cx=Math.round(w/2),b=h-2;
    rect(c,ink,2,b-4,w-4,5);rect(c,'#aab0a3',3,b-5,w-6,2);
    masonry(c,5,b-13,w-10,8,granite,4);rect(c,'#d4b486',4,b-14,w-8,2);
    const cy=Math.round(h*.39),r=Math.round(w*.37);
    oval(c,'#344c5d',cx,cy+1,r,r);oval(c,'#7799a3',cx,cy,r-2,r-2);
    oval(c,'#b5c2b2',cx-2,cy-3,r*.50,r*.53);
    for(let yy=-r+2;yy<r;yy++){
      const dx=Math.round(Math.sqrt(r*r-yy*yy)*.52);
      rect(c,'#c7b180',cx+dx-1,cy+yy,2);rect(c,'#486976',cx-dx,cy+yy,1);
    }
    line(c,'#776751',cx-r,cy+5,cx+r,cy-6);
    line(c,gold,cx-r-1,cy+4,cx+r+1,cy-7);
    line(c,pale,cx-r-1,cy+3,cx-1,cy-2);star(c,cx+4,cy-5,3,'#f9df96');
    rect(c,'#756e59',cx-2,cy+r,5,b-14-(cy+r));rect(c,gold,cx-1,cy+r,2,b-14-(cy+r));
  }
  function furnishings(c,w,h,p){
    const k=p.kind,cx=Math.floor(w/2),b=h-2;
    if(k==='sign'){
      rect(c,'#514d46',cx-2,4,4,h-4);rect(c,'#a78a63',cx-1,4,2,h-4);
      rect(c,ink,1,2,w-2,9);rect(c,p.variant==='stone'?'#9ca999':'#bd9971',2,3,w-4,7);
      rect(c,'#eed3a3',2,3,w-4);
      if(p.variant==='inn'){
        rect(c,'#3a555b',2,4,w-4,6);rect(c,'#f1d69b',4,5,1,4);
        rect(c,'#f1d69b',5,6,3,2);rect(c,'#c3e4db',8,5,4,3);rect(c,'#f1d69b',4,8,8,1);
      }else if(p.variant==='arena'){
        rect(c,'#574450',2,4,w-4,6);
        line(c,pale,4,7,11,7);
        line(c,gold,9,5,11,7);line(c,gold,9,9,11,7);
      }else{
        rect(c,'#766b56',4,6,w-8);rect(c,'#766b56',4,8,w-11);
      }
    }else if(k==='banner'){
      rect(c,ink,cx-1,1,3,h-1);rect(c,'#aa9170',cx,1,1,h-1);rect(c,ink,1,2,w-2,3);rect(c,gold,1,2,w-2);
      if(p.variant==='teal'){
        shape(c,'#2b515c',[[2,5],[w-2,5],[w-2,h-6],[cx,h-2],[2,h-6]]);
        rect(c,'#5a8f92',3,6,2,h-13);rect(c,'#c4ac78',4,5,w-8);
        star(c,cx,h*.47,4,gold,pale);
      }else pennant(c,2,4,w-4,h-7);
      oval(c,gold,cx,1,1,1);
    }else if(k==='bench'||k==='table'){
      const th=k==='bench'?4:Math.round(h*.40),ty=k==='bench'?3:Math.round(h*.27);
      for(const ax of [4,w-7]){rect(c,'#51464a',ax,ty+2,4,h-ty-3);rect(c,'#937357',ax+1,ty+2,1,h-ty-3);}
      rect(c,ink,1,ty,w-2,th+4);
      plank(c,2,ty+1,w-4,th);
      rect(c,'#d0a47a',2,ty,w-4,2);rect(c,'#86674f',2,ty+th+1,w-4,2);
      if(k==='table'){
        shape(c,'#a2907e',[[w*.22,ty+5],[w*.45,ty+3],[w*.46,ty+10],[w*.20,ty+12]]);
        rect(c,'#e6d4ac',w*.19,ty+4,w*.27,6);rect(c,'#8f8275',w*.22,ty+6,w*.15);rect(c,'#a18c78',w*.22,ty+8,w*.11);
        rect(c,'#344456',w*.72,ty+3,4,4);line(c,'#d3cbb1',w*.75,ty+3,w*.83,ty-3);
      }
    }else if(k==='bookcase'){
      rect(c,ink,1,1,w-2,h-1);rect(c,'#765c50',3,2,w-6,h-4);
      const colors=['#ac7c67','#698f8b','#bd9b69','#927987','#526f83','#b0b091'];
      for(let yy=7;yy<h-7;yy+=10){
        let x=4;
        while(x<w-5){const n=hash(x,yy,6),bw=2+n%3,bh=5+(n>>>8)%4;
          rect(c,colors[(n>>>5)%6],x,yy+6-bh,bw,bh);rect(c,'#d4bc91',x,yy+4,bw,1);x+=bw+1;}
        rect(c,'#ab8868',3,yy+7,w-6,2);rect(c,'#57494a',3,yy+9,w-6,1);
      }
      rect(c,'#c1a07d',1,1,w-2,2);rect(c,'#a58a6e',2,h-3,w-4,2);
    }else if(k==='plant'){
      rect(c,'#8a6758',cx-4,b-7,9,7);rect(c,'#c79672',cx-5,b-8,11,3);rect(c,'#e5b985',cx-5,b-8,9);
      for(const [dx,yy] of [[-5,2],[1,0],[5,5],[-4,9],[4,11],[-6,14]]){
        line(c,'#46695e',cx,b-8,cx+dx,yy+4);oval(c,dx<0?'#5d8370':'#6e987a',cx+dx,yy+5,2,4);
        rect(c,'#9dab85',cx+dx-1,yy+3);
      }
    }
  }
  function dockGoods(c,w,h,k){
    const x=Math.floor(w/2);
    if(k==='barrel'||k==='bollard'){
      const b=h-2,r=k==='bollard'?4:6,yy=k==='bollard'?6:3;
      oval(c,'#465b5c',x+1,b,r+2,2);rect(c,'#86694d',x-r,yy,r*2+1,b-yy);rect(c,'#b08a5d',x-r+1,yy,2,b-yy);
      for(let a=x-r+4;a<x+r;a+=3)rect(c,'#655649',a,yy,1,b-yy);
      oval(c,'#4d5553',x,yy,r,2);oval(c,'#c3a278',x,yy-1,r-1,2);
      rect(c,'#556568',x-r,yy+4,2*r+1,2);rect(c,'#a2a18a',x-r+1,yy+4,2*r-2);
      if(k==='barrel'){rect(c,'#5f6967',x-r,b-4,r*2+1,2);rect(c,'#b2a785',x-r+1,b-4,r*2-2);}
    }else if(k==='crates'){
      const crate=(a,b,size)=>{
        rect(c,ink,a,b,size,size);plank(c,a+1,b+1,size-2,size-2,true);
        for(let i=0;i<2;i++){line(c,'#654f42',a+2+i,b+size-3,a+size-3,b+2+i);line(c,'#caa277',a+2,b+size-4-i,a+size-4-i,b+2);}
        rect(c,'#d0a575',a+1,b+1,size-2,2);rect(c,'#a98661',a+1,b+size-3,size-2,2);
      };
      if(w>20){crate(3,7,16);crate(w-16,12,15);crate(1,h-15,14);}else crate(1,h-14,13);
    }else if(k==='fishrack'){
      for(const a of [3,w-6]){rect(c,'#544f48',a,6,3,h-7);rect(c,'#b89971',a,7,1,h-9);}
      rect(c,'#695749',1,6,w-2,3);rect(c,'#cfb28b',1,6,w-2);
      for(let a=7;a<w-5;a+=6){const off=(a%3);rect(c,'#d2b48a',a,9,1,3+off);oval(c,'#79a2a0',a,15+off,2,4);rect(c,'#c8cdb4',a-1,13+off,1,4);rect(c,'#3a6876',a-1,19+off,3,2);}
    }
  }
  function waystone(c,w,h) {
    const x=Math.floor(w/2);
    oval(c,'#666b62',x+1,h-2,7,2);
    masonry(c,x-7,h-7,14,5,['#869483','#586f6a','#b9b896','#a1ae8d'],4);
    rect(c,'#3d5b5c',x-3,h-17,7,10);
    rect(c,'#8f9f8e',x-2,h-17,3,10);
    rect(c,'#dac28c',x-1,h-13,1,4);
    const points=(a,b)=>[[x,3-b],[x+a,10-a],[x+7+b,10],[x+a,10+a],[x,17+b],[x-a,10+a],[x-7-b,10],[x-a,10-a]];
    shape(c,'#364c52',points(3,1));
    shape(c,'#cca36c',points(2,0));
    shape(c,'#f4d88c',[[x,4],[x+1,9],[x+5,10],[x+1,11],[x,16],[x-1,11],[x-5,10],[x-1,9]]);
    rect(c,'#fff0b5',x,7,1,6);rect(c,'#fff0b5',x-2,10,5);
  }
  function tuningAltar(c) {
    oval(c,'#536658',8,14,7,1);
    rect(c,ink,2,12,12,3);
    rect(c,'#7c8c82',3,12,10,2);
    rect(c,ink,3,8,10,5);
    masonry(c,4,9,8,3,['#607a77','#526462','#a1aaa0','#657773'],4);
    shape(c,ink,[[0,7],[3,4],[13,4],[16,7],[15,10],[1,10]]);
    shape(c,'#9cae9d',[[1,7],[4,5],[12,5],[15,7],[14,8],[2,8]]);
    rect(c,'#6e827d',1,8,14);
    rect(c,'#b5b9a5',3,8,3);
    rect(c,'#b5b9a5',10,8,3);
    for(const [x,light,shade] of [[3,'#f0cc84','#9d744d'],[10,'#a1ded0','#528d89']]){
      rect(c,'#454e50',x,6,3,2);
      rect(c,shade,x,5,3,2);
      rect(c,light,x+1,4,1,2);
    }
    shape(c,'#39766f',[[8,0],[11,3],[8,7],[5,3]]);
    shape(c,'#83d4bd',[[8,1],[10,3],[8,6],[6,3]]);
    rect(c,'#e2ffda',8,2,1,2);
    rect(c,'#9fe3c4',7,3,1);
  }
  function crossedBlades(c,x,y,size) {
    for(const side of [-1,1]) {
      line(c,'#765749',x-side*size,y+size,x+side*size,y-size);
      line(c,pale,x-side*(size-3),y+size-3,x+side*size,y-size);
      line(c,gold,x-side*size,y+size-4,x-side*(size-4),y+size);
    }
  }
  function trainingHall(c,w,h) {
    const x=w/2,b=h-4;
    rect(c,'#56635a',5,b-4,w-10,6);
    masonry(c,11,30,w-22,b-32,['#8f8a75','#6b726a','#b3ab8e','#9c9a80'],6);
    shape(c,'#202f37',[[1,36],[14,24],[32,17],[42,9],[x,4],[w-42,9],[w-32,17],[w-14,24],[w-1,36],[w-5,43],[5,43]]);
    shape(c,'#405f60',[[6,35],[19,23],[39,17],[49,11],[x,7],[w-49,11],[w-39,17],[w-19,23],[w-6,35],[w-11,39],[11,39]]);
    for(const [y,inset] of [[14,46],[21,34],[28,22],[35,10]]){
      rect(c,'#537575',inset,y,w-2*inset,2);
      for(let xx=inset+5;xx<w-inset-4;xx+=8)rect(c,'#344f52',xx,y+2,1,4);
    }
    rect(c,'#b89e6f',10,40,w-20,2);
    for(const xx of [16,w-21,x-23,x+18]){
      rect(c,'#414b45',xx,44,5,b-44);
      rect(c,'#b2a787',xx+1,44,2,b-45);
    }
    for(const xx of [27,w-46]){
      rect(c,'#343737',xx,48,19,14);
      rect(c,'#b99556',xx+2,50,15,9);
      rect(c,'#5e5647',xx+9,49,1,12);
      rect(c,'#5e5647',xx+1,54,17);
    }
    rect(c,'#403e38',x-13,51,26,b-51);
    rect(c,'#1c2a2b',x-9,54,18,b-54);
    rect(c,'#b3a17d',x-15,b-3,30,2);
    rect(c,'#d0b995',x-18,b,36,2);
    rect(c,'#2a4749',x-12,40,24,11);
    star(c,x,45,5,'#a98753',pale);
  }
  function arenaFacade(c,w,h) {
    const cx=w/2,b=h-4;
    const body=[[3,b],[3,37],[19,27],[32,27],[32,21],[49,21],[49,15],
      [70,15],[70,10],[w-70,10],[w-70,15],[w-49,15],[w-49,21],
      [w-32,21],[w-32,27],[w-19,27],[w-3,37],[w-3,b]];
    shape(c,'#364d51',body);
    for(const [x,y,wide] of [[6,35,21],[27,28,27],[54,21,29],[83,17,w-166],
      [w-83,21,29],[w-54,28,27],[w-27,35,21]]) {
      masonry(c,x,y,wide,b-y,['#8e8b7f','#696d68','#c0b396','#a29e87'],6);
      rect(c,'#7c8178',x,b-6,wide,4);
      rect(c,'#b4ac8b',x,b-6,wide);
    }
    for(const [left,right,y] of [[8,31,34],[24,59,27],[47,83,20],
      [71,w-71,14],[w-83,w-47,20],[w-59,w-24,27],[w-31,w-8,34]]) {
      rect(c,'#6a635e',left,y+3,right-left,4);
      rect(c,'#d8c49d',left,y,right-left,2);
      rect(c,'#ac9b81',left+2,y+2,right-left-3);
    }
    for(const [x,y,wide] of [[13,54,12],[37,51,14],[62,47,13],[w-25,54,12],[w-51,51,14],[w-75,47,13]]) {
      archWindow(c,x,y,wide,y>52?15:17,false);
      rect(c,'#3e565a',x+3,y-4,wide-6,2);
    }
    for(const [x,y] of [[30,33],[55,26],[w-61,26],[w-36,33]]) {
      rect(c,'#6d7773',x-1,y,7,b-y);
      rect(c,'#d6c39e',x,y+1,3,b-y-3);
      rect(c,'#b5ad92',x+3,y+1,2,b-y-3);
      rect(c,'#ded0af',x-1,b-4,7,2);
    }
    for(const [x,dx] of [[cx-38,-1],[cx+29,1]]) {
      const edges=(dx<0)?['#693e55','#975665']:['#304d62','#58788d'];
      rect(c,ink,x-2,22,13,4);rect(c,gold,x-2,22,13);
      shape(c,edges[0],[[x,25],[x+9,25],[x+9,47],[x+4,44],[x,48]]);
      rect(c,edges[1],x+1,25,2,20);
      star(c,x+4,34,3,gold,pale);
    }
    const arch=(spread,top)=>[[cx-spread,b+2],[cx-spread,top+10],[cx-spread+5,top+4],
      [cx-7,top],[cx+7,top],[cx+spread-5,top+4],[cx+spread,top+10],[cx+spread,b+2]];
    shape(c,'#5e6564',arch(17,27));shape(c,'#d5bd94',arch(15,28));shape(c,dark,arch(12,31));
    rect(c,'#334b52',cx-9,45,18,15);
    for(const dx of [-16,13]) {
      rect(c,'#6d7773',cx+dx,44,4,16);rect(c,'#bfae8b',cx+dx,43,2,15);
      rect(c,'#beaa84',cx+dx-1,57,6,2);
    }
    rect(c,'#7b7e76',cx-12,b,24,3);rect(c,'#d7bd93',cx-11,b,22);
    shape(c,ink,[[cx-9,15],[cx-7,12],[cx+7,12],[cx+9,15],[cx+7,23],[cx,28],[cx-7,23]]);
    shape(c,'#684653',[[cx-7,15],[cx+7,15],[cx+6,22],[cx,26],[cx-6,22]]);
    crossedBlades(c,cx,19,5);
  }
  function arenaDesk(c,w,h) {
    const b=h-2,left=3,width=w-6;
    rect(c,'#42473e',left+3,b-1,width-4,3);
    rect(c,ink,left,b-10,width,10);
    plank(c,left+2,b-8,width-4,6);
    rect(c,'#54524c',left+2,b-4,width-4,3);
    rect(c,'#6c5751',left,b-12,width,4);
    rect(c,'#cda878',left+2,b-13,width-4,3);rect(c,'#e6c793',left+3,b-13,width-6);
    rect(c,'#526c6d',w/2-7,b-9,14,8);rect(c,'#c6aa74',w/2-7,b-9,14);
    crossedBlades(c,w/2,b-5,3);
    rect(c,'#524849',14,b-15,12,4);rect(c,'#e0d0a6',15,b-16,10,4);
    rect(c,'#aa927c',19,b-16,1,4);rect(c,'#f5d9a4',16,b-16,4);
  }
  function arenaStands(c,w,h,variant) {
    const colors=['#a76562','#668995','#8b8865','#876b8e','#637b6d'];
    for(let row=0;row<4;row++) {
      const inset=3+row*2,y=13+row*19,wide=w-inset*2;
      masonry(c,inset,y,wide,17,['#64747a','#475762','#93968d','#798c90'],5);
      rect(c,'#533f45',inset,y+5,wide,7);rect(c,'#997069',inset+2,y+5,wide-4,2);
      rect(c,'#b6a386',inset+1,y+14,wide-2,2);
      for(let seat=0;seat<4;seat++) {
        const n=hash(seat,row,variant==='east'?155:85);
        if(n%5===0)continue;
        const x=inset+8+seat*Math.floor((wide-14)/4),coat=colors[n%5];
        rect(c,ink,x-3,y+1,7,8);rect(c,coat,x-2,y+3,5,4);rect(c,'#bdab88',x-1,y+7,4);
        rect(c,'#55474c',x-2,y-4,5,5);rect(c,'#8b6c59',x-1,y-4,2,2);
        rect(c,'#dcb78e',x-1,y-1,3,3);rect(c,'#514351',x-2,y+8,5,2);
      }
    }
    rect(c,'#465762',8,h-10,w-16,6);rect(c,'#ac9272',6,h-12,w-12,2);
    for(const x of [9,w-14])rect(c,'#917d6a',x,h-12,5,8);
  }
  function crystals(c,w,h){
    const cx=Math.round(w/2),b=h-2;
    oval(c,'#496b67',cx,b,w*.46,2);
    for(const [xx,yy,wide] of [[cx-7,h*.44,5],[cx+5,h*.3,6],[cx-1,1,7],[cx+10,h*.62,4]]){
      shape(c,'#315f68',[[xx-wide,b-2],[xx-wide,yy+7],[xx,yy],[xx+wide,yy+5],[xx+wide,b-4],[xx+2,b]]);
      shape(c,'#6abfb4',[[xx-wide+1,yy+7],[xx,yy+2],[xx+1,yy+6],[xx-1,b-3],[xx-wide+1,b-6]]);
      shape(c,'#459998',[[xx+1,yy+6],[xx+wide-1,yy+5],[xx+wide-1,b-5],[xx,b-2]]);
      line(c,'#b4ead0',xx-wide+2,yy+7,xx,yy+3);rect(c,'#a8e8ca',xx,yy+8,1,Math.max(2,h*.3));
    }
  }
  function makeProp(p){
    let image=images.get(p);
    if(image)return image;
    image=document.createElement('canvas');image.width=p.w*TILE;image.height=p.h*TILE;
    const c=image.getContext('2d'),w=image.width,h=image.height;
    c.imageSmoothingEnabled=false;
    switch(p.kind){
      case 'lighthouse': lighthouse(c,w,h);break;
      case 'house': house(c,w,h,p.variant);break;
      case 'shop': house(c,w,h,p.variant,true);break;
      case 'tree': tree(c,w,h,p.x+p.y);break;
      case 'flowers': flowers(c,w,h,p.variant);break;
      case 'lamp': case 'brazier': lamp(c,w,h,p.kind==='brazier');break;
      case 'well': well(c,w,h);break;
      case 'boat': boat(c,w,h);break;
      case 'crates': case 'barrel': case 'bollard': case 'fishrack': dockGoods(c,w,h,p.kind);break;
      case 'gateArch': case 'arch': gate(c,w,h,p.kind==='arch');break;
      case 'stonewall': battlement(c,0,0,w,h);break;
      case 'pillar': pillar(c,w,h);break;
      case 'statue': statue(c,w,h);break;
      case 'throne': throne(c,w,h);break;
      case 'waystone': waystone(c,w,h);break;
      case 'tuningAltar': tuningAltar(c);break;
      case 'observationStone':
        waystone(c,w,h);
        rect(c,'#31535d',3,7,10,7);
        rect(c,'#72aaa3',4,8,8,5);
        rect(c,'#beeee1',6,6,4,1);
        rect(c,'#beeee1',6,14,4,1);
        rect(c,'#dcffed',7,8,2,5);
        rect(c,'#dcffed',5,10,6,1);
        break;
      case 'arenaFacade': arenaFacade(c,w,h);break;
      case 'trainingHall': trainingHall(c,w,h);break;
      case 'arenaDesk': arenaDesk(c,w,h);break;
      case 'arenaStands': arenaStands(c,w,h,p.variant);break;
      case 'crystal': crystals(c,w,h);break;
      case 'banner': case 'bench': case 'table': case 'bookcase': case 'plant': case 'sign':
        furnishings(c,w,h,p);break;
    }
    images.set(p,image);
    return image;
  }
  function threshold(c,room,x,y){
    const dx=x===0?-1:x===room.w-1?1:0,dy=y===0?-1:y===room.h-1?1:0;
    const sx=x*16,sy=y*16;
    for(const i of [0,15]){
      if(dx){rect(c,'#596f70',sx,sy+i,16);rect(c,'#cbbf91',sx+3,sy+i,4);}
      else{rect(c,'#596f70',sx+i,sy,1,16);rect(c,'#cbbf91',sx+i,sy+4,1,4);}
    }
    for(let i=-3;i<=3;i++){
      const a=sx+8+(dx?-dx*Math.abs(i):i),b=sy+8+(dy?-dy*Math.abs(i):i);
      rect(c,'#62695d',a,b+1,2);rect(c,'#f4d999',a,b);
    }
  }
  function shoreAndLawn(c,room){
    for(let ty=1;ty<room.h;ty++)for(let tx=0;tx<room.w;tx++){
      const t=room.tiles[ty][tx],x=tx*16,y=ty*16;
      if(t===','||t==='p'){
        const grass=t===',',dim=grass?'#73917a':'#a89676',grove=grass?'#5f816b':'#a09175';
        for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
          const next=room.tiles[ty+dy]?.[tx+dx];
          if(!['.','t','p'].includes(next)||next===t)continue;
          for(let i=0;i<16;i+=2){
            const n=hash(tx*21+i,ty*5+dx,dy+2),len=1+n%4;
            const sx=dx===1?x+16:dx===-1?x-len:x+i,sy=dy===1?y+16:dy===-1?y-len:y+i;
            rect(c,n%3===0?grove:dim,sx,sy,dx?len:2,dy?len:2);
          }
        }
      }
      if(t!=='~'||room.tiles[ty-1][tx]==='~'||room.tiles[ty-1][tx]==='j')continue;
      const cliff='#516e70',cliffLit='#81938a';
      rect(c,cliff,x,y-1,16,4);rect(c,cliffLit,x,y-1,16);rect(c,'#375d6b',x,y+3,16);
      rect(c,'#729591',x+2,y+4,12);rect(c,'#a8c6b2',x+4+(tx%3),y+5,4);
      rect(c,'#647e78',x+4+(tx%5),y,3,2);
    }
  }
  function squareMosaic(c,x,y){
    for(const [r,col] of [[24,'#758575'],[23,'#caba94'],[20,'#849081']]){
      const v=[[x-r*.42,y-r],[x+r*.42,y-r],[x+r,y-r*.42],[x+r,y+r*.42],[x+r*.42,y+r],[x-r*.42,y+r],[x-r,y+r*.42],[x-r,y-r*.42]];
      for(let i=0;i<8;i++)line(c,col,...v[i],...v[(i+1)%8]);
    }
    for(const [dx,dy] of [[0,1],[1,0],[0,-1],[-1,0]]){
      const xx=x+dx*19,yy=y+dy*19,ax=x+dx*3-dy*3,ay=y+dy*3+dx*3;
      shape(c,'#ceb987',[[xx,yy],[ax,ay],[x,y]]);
      line(c,'#79887a',xx,yy,x+dx*3+dy*3,y+dy*3-dx*3);
    }
    star(c,x,y,5,'#af996f','#f4d497');
  }
  function arenaCourt(c,room) {
    const x=9*TILE+8;
    if(room.key==='arenaExterior') {
      for(let y=66;y<73;y+=3) {
        rect(c,'#677c79',x-33,y,66,2);
        rect(c,'#d0c09a',x-33,y,66);
      }
      for(const dx of [-31,30]) {
        rect(c,'#8b9883',x+dx,76,2,74);
        for(let y=80;y<150;y+=8)rect(c,'#b7ae89',x+dx,y,2,3);
      }
      return;
    }
    if(room.key!=='arenaFloor')return;
    const ring=(dx,dy)=>[[x-39+dx,36+dy],[x+39-dx,36+dy],[x+59-dx,52+dy],
      [x+59-dx,105-dy],[x+40-dx,122-dy],[x-40+dx,122-dy],[x-59+dx,105-dy],[x-59+dx,52+dy]];
    shape(c,'#5a605e',ring(0,0));shape(c,'#857967',ring(2,2));
    shape(c,'#c0a783',ring(4,4));shape(c,'#a48969',ring(6,6));
    shape(c,'#b69a74',ring(9,8));
    speck(c,'#a58c6e',x-43,54,85,48,54,73);
    speck(c,'#c1a47a',x-40,57,81,51,30,74);
    for(const [dx,dy] of [[0,-18],[18,0],[0,18],[-18,0]]) {
      const y=78;
      line(c,'#8e785f',x,y,x+dx,y+dy);
      line(c,'#cdaf82',x+dx,y+dy,x+dy,y-dx);
    }
    star(c,x,78,6,'#8e765f','#d5ba8c');
    for(let y=123;y<130;y+=2) {
      rect(c,'#726f62',x-15,y,30,2);
      rect(c,'#c6b398',x-15,y,30);
    }
  }
  function architecturalDetails(c,room){
    arenaCourt(c,room);
    if(!interiors.has(room.key))return;
    for(const tx of [2,5,13,16]){
      const x=tx*TILE;
      if(room.ground[0][tx]!=='#')continue;
      archWindow(c,x+2,12,12,12,false);
      rect(c,'#a38f9e',x+5,5,2,6);rect(c,'#c9b7a3',x+8,6,2,4);
    }
    if(room.key==='throne'){
      // Silk canopy, brass tassels and the city crest sit against the north wall.
      const sx=9*16+8;
      rect(c,ink,sx-42,1,84,3);rect(c,gold,sx-42,1,84);
      for(const dir of [-1,1]){
        const x=n=>sx+dir*n;
        shape(c,'#623f58',[[x(0),4],[x(40),4],[x(40),26],[x(35),29],[x(31),24],[x(30),12],[x(21),16],[x(13),15]]);
        shape(c,'#8c536b',[[x(2),4],[x(36),4],[x(31),9],[x(20),13],[x(13),12]]);
        line(c,'#b78082',x(3),4,x(16),11);line(c,'#cca16f',x(16),14,x(34),8);
        line(c,'#a2727d',x(36),8,x(36),23);rect(c,gold,Math.min(x(32),x(40)),22,8);rect(c,'#e4ba76',x(34),23,1,5);
      }
      shape(c,ink,[[sx-9,3],[sx,0],[sx+9,3],[sx+7,12],[sx,17],[sx-7,12]]);
      shape(c,'#456c74',[[sx-7,4],[sx,2],[sx+7,4],[sx+5,11],[sx,14],[sx-5,11]]);
      star(c,sx,8,4,gold,pale);
      // A low stone dais unites the chair, the lamps and the audience space.
      const cx=9*16+8;
      for(const off of [0,1]){
        const x=(5+off)*16,y=(5*16)+off*3;
        rect(c,off?'#acaaa1':'#687e83',x,y,((9-2*off)*16));rect(c,'#c5b998',x,y+1,(9-2*off)*16);
      }
      for(const dx of [-4,4])rect(c,gold,cx+dx,5*16+2,1,2);
    }
  }
  function boxOf(p){
    return {x:(p.x-Math.floor((p.w-1)/2))*TILE,y:(p.y-p.h+1)*TILE,w:p.w*TILE,h:p.h*TILE};
  }
  const orders=new WeakMap();
  function ordered(room){
    let all=orders.get(room);
    if(!all){
      all=room.props.map(p=>({p,...boxOf(p)})).sort((a,b)=>(a.y+a.h)-(b.y+b.h));
      orders.set(room,all);
    }return all;
  }
  function drawRoom(c,room){
    c.save();c.imageSmoothingEnabled=false;
    const inside=interiors.has(room.key);
    const base=room.ground?{...room,tiles:room.ground}:room;
    for(let y=0;y<room.h;y++)for(let x=0;x<room.w;x++)tile(c,base,x,y,inside);
    if(!inside)shoreAndLawn(c,base);
    if(room.key==='square')squareMosaic(c,9*16+8,6*16+8);
    if(room.key==='trail')squareMosaic(c,9*16+8,4*16+8);
    architecturalDetails(c,room);
    for(let y=0;y<room.h;y++)for(let x=0;x<room.w;x++)if(base.tiles[y][x]==='+')threshold(c,room,x,y);
    for(const {p,x,y} of ordered(room))c.drawImage(makeProp(p),x,y);
    c.restore();
  }
  function drawForeground(c,room,feetX,feetY,originX,originY){
    const px=feetX-originX,py=feetY-originY;
    // Crop to the actor's bounds so each redraw can be interleaved with NPCs.
    const left=px-10,right=px+11,top=py-25,bottom=py+2;
    for(const {p,x,y,w,h} of ordered(room)){
      if(p.kind==='flowers'||py>=y+h-2||bottom<=y||top>=y+h||right<=x||left>=x+w)continue;
      if(p.kind==='arenaFacade' && Math.abs(px-x-w/2)<8 && py>y+h-23)continue;
      const a=Math.max(left,x),b=Math.max(top,y),cw=Math.min(right,x+w)-a,ch=Math.min(bottom,y+h)-b;
      if(cw>0&&ch>0)c.drawImage(makeProp(p),a-x,b-y,cw,ch,a+originX,b+originY,cw,ch);
    }
  }
  return Object.freeze({drawRoom,drawForeground});
})();
