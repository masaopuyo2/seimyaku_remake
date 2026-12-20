/* 星脈の継ぎ手Ⅱ R41-3 + 工房07
   Paint-only bridge. No access to inventory, saves or expedition random streams. */
window.DungeonRemaster=(()=>{
  'use strict';
  // 星脈の継ぎ手Ⅱ・苔灯りの坑道　描画試作。入力の部屋・乱数・通行情報には触れない。
const RMMine=(()=>{
'use strict';
const dark=0x091321;
function draw(ctx,room,depth){let z=0;
 const w=room.w*16,h=room.h*16,seed=room.seed|0;
 const image=ctx.createImageData(w,h),out=image.data,P=new Uint32Array(w*h);
 function hash(x,y,s=0){let v=Math.imul(x+819,0x1a217593)^Math.imul(y+39,0x574b47d5)^seed^Math.imul(s,0xa44b74a3);v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);return (v^(v>>>16))>>>0}
 let n=hash(14,2);
 function rand(mx){n=(Math.imul(1664525,n)+1013904223)>>>0;return Math.floor(n/4294967296*mx)}
 function rgb(a,b,c){return ((a<0?0:a>255?255:a)<<16)|((b<0?0:b>255?255:b)<<8)|(c<0?0:c>255?255:c)|0}
 function mix(a,b,t){return rgb((a>>16)*(1-t)+(b>>16)*t,((a>>8)&255)*(1-t)+((b>>8)&255)*t,(a&255)*(1-t)+(b&255)*t)}
 const at=(x,y)=>room.tiles[y]?.[x]||'#';
 const wall=(x,y)=>at(x>>4,y>>4)==='#';
 function pix(x,y,col){if(x>=0&&x<w&&y>=0&&y<h){P[x+w*y]=col;if(z&&depth)depth[x+w*y]=z}}
 function rect(x,y,W,H,col){for(let v=Math.max(0,y);v<Math.min(h,y+H);v++)for(let u=Math.max(0,x);u<Math.min(w,x+W);u++){P[v*w+u]=col;if(z&&depth)depth[v*w+u]=z}}
 function line(x,y,a,b,col){let t=Math.max(1,Math.abs(a-x),Math.abs(b-y));for(let i=0;i<=t;i++)pix(Math.round(x+(a-x)*i/t),Math.round(y+(b-y)*i/t),col)}
 function poly(col,...p){
  let a=h,b=0;for(let j=1;j<p.length;j+=2){a=Math.min(a,p[j]);b=Math.max(b,p[j])}
  for(let y=Math.max(a,0);y<b&&y<h;y++){
   let k=[];for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){let ax=p[j],ay=p[j+1],bx=p[i],by=p[i+1];if((ay>y)!=(by>y))k.push(Math.round(ax+(y-ay)*(bx-ax)/(by-ay)))}
   k.sort((u,v)=>u-v);for(let i=1;i<k.length;i+=2)rect(k[i-1],y,k[i]-k[i-1],1,col)
  }
 }
 function oval(x,y,rx,ry,col){for(let j=-ry;j<=ry;j++){let a=Math.round(rx*Math.sqrt(1-j*j/(ry*ry)));rect(x-a,y+j,2*a+1,1,col)}}
 function tint(x,y,rx,ry,col,strength){for(let yy=Math.max(0,y-ry);yy<=Math.min(h-1,y+ry);yy++)for(let xx=Math.max(0,x-rx);xx<=Math.min(w-1,x+rx);xx++){let d=1-((xx-x)/rx)**2-((yy-y)/ry)**2;if(d>0){let i=xx+yy*w;P[i]=mix(P[i],col,Math.round(d*d*strength*40)/40)}}}
 function noise(x,y,r,s){
  const a=Math.floor(x/r),b=Math.floor(y/r),u=x/r-a,v=y/r-b;
  let f=(i,j)=>(hash(i,j,s)&1023)/1023;
  return ((1-u)*f(a,b)+u*f(a+1,b))*(1-v)+((1-u)*f(a,b+1)+u*f(a+1,b+1))*v;
 }
 const spots=[],decor=[],lanterns=[];
 // Broad broken flagstones, half-buried under silt.
 P.fill(0x283843);
 for(let y=-7;y<h;){
  let ht=7+rand(7);
  for(let x=-rand(25);x<w;){
   let W=11+rand(20),b=x+W,r=y+ht,v=rand(5);
   let col=[0x384952,0x344852,0x3a4b56,0x30424e,0x334750][v];
   let dx=rand(4),dy=rand(3),f=rand(3);
   poly(col,x+2+dx,y,b-2,y,b,y+2+f,b-1,r-2,b-4,r,x+1+dy,r-1,x,r-3,x,y+3);
   rect(x+3+dx,y+1,3+rand(W-7),1,mix(col,0x768e92,.24));
   if(rand(3)==0){let X=x+rand(W-6)+2;line(X,y,X+3,y+2,0x293d47);line(X+3,y+2,X+1,y+4,0x293d47)}
   for(let k=0;k<5;k++)rect(x+rand(W-6)+1,y+rand(ht-3)+1,1+rand(5),1,mix(col,rand(2)?0x828d8d:0x102939,.1));
   x=b;
  }
  y+=ht;
 }
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
  let patch=noise(x,y*1.45,23,7)*.52+noise(x,y*1.6,8,5)*.33+noise(x,y,3,0)*.15;
  let moss=(at(x>>4,y>>4)===','?.17:0);
  let a=patch+moss+.05*noise(x,y,1,9);
  if(a>.53)P[i]=mix(P[i],a>.8?0x3d6258:0x2f534f,Math.min(.84,(a-.53)*4));
  if(a>.72&&noise(x,y*2,4,91)>.56)P[i]=a>.88?0x466e5c:0x406259;
  if(patch<.32)P[i]=mix(P[i],0x142b3a,.33);
  if(noise(x,y*2.7,26,180)*.65+.35*patch<.255){
   let s=noise(x,5*y,7,2);P[i]=s>.68?0x436570:s>.5?0x244759:0x203c4d;
  }
 }
 // Worn radial inlay echoes the compass in Luno.
 if(['shrine','court'].includes(room.theme)){
  let X=w/2,Y=h/2;
  const motif=(x,y,R,k)=>{for(let i=0;i<8;++i){let a=i*Math.PI/4+Math.PI/8,b=a+Math.PI/4;line(x+Math.round(Math.cos(a)*R),y+Math.round(Math.sin(a)*R),x+Math.round(Math.cos(b)*R),y+Math.round(Math.sin(b)*R),k)}};
  let base=P.slice();
  motif(X,Y+1,26,0x172d3a);motif(X,Y,26,0x859989);motif(X,Y,23,0x718980);
  for(let j=0;j<4;j++){
   const u=[1,0,-1,0][j],v=[0,1,0,-1][j];
   poly(0x849183,X+u*21,Y+v*21,X+4*u-4*v,Y+4*v+4*u,X,Y);
   poly(0x20353d,X+u*21,Y+v*21,X+4*u+4*v,Y+4*v-4*u,X,Y);
   line(X+u*14-v*14,Y+v*14+u*14,X+u*6-v*4,Y+v*6+u*4,0x718579);
   line(X+u*14-v*14,Y+v*14+u*14,X+u*4-v*6,Y+v*4+u*6,0x718579);
  }
  for(let i=0;i<P.length;i++)if(P[i]!==base[i])P[i]=mix(base[i],P[i],Math.min(.55,noise(i%w,Math.floor(i/w),8,7)*.6));
 }
 for(let i=0;i<w*h/88;i++){
  let x=rand(w),y=rand(h),r=rand(3);
  rect(x,y,2+r,1,0x233640);rect(x+1,y-1,1+r,1,0x52636a);if(rand(2))pix(x+5,y+1,0x233845);
  if(at(x>>4,y>>4)===','&&rand(3)==1){
   for(let a=-1;a<=1;a++)line(x,y,x+a*2,y-1-rand(3),[0x284746,0x588065,0x3d5a4f][a+1]);
  }
 }
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
  if(wall(x,y))continue;
  let s=0;
  for(let r=1;r<=12;r+=2){
   if(wall(x,y-r)||wall(x-r,y)||(r<6&&(wall(x+r,y)||wall(x,y+r)))||wall(x-r,y-r)){s=(13-r)/17;break}
  }
  if(s)P[i]=mix(P[i],0x0b1525,s*(.82+hash(x>>1,y>>2)%18*.01));
 }
 let floor=P.slice();P.fill(dark);
 const rocks=[
 [0x060e1b,0x0d1b2a,0x142538,0x1d3243,0x2b4353,0x3a5660],
 [0x0e1929,0x132235,0x192d3f,0x253950,0x324d61,0x48656f],
 [0x071827,0x0e2430,0x14303b,0x1b3d47,0x245059,0x366a68],
 [0x0d1827,0x172337,0x223449,0x2f4757,0x42616a,0x567979]
 ];
 // Connected shale. Tapered front faces branch across tile edges.
 function rock(x,y,s,t,v,flip=false){
  const c=rocks[v],L=x-(s>>1),R=L+s,B=y-1,T=y-t,d=1+rand(3),j=rand(3),
     u=Math.round(.24*s),m=L+Math.round(s*.58),k=T+Math.round(t*.32),o=T+Math.round(t*.6);
  if(flip){x=L+u}else{x=m}
  poly(c[0],L-1,k,L+u,T+1,m,T,R+1,k,R-1,B-2,m,B+1,L+1,B);
  poly(c[1],L,k,L+u,T+2,m,T+1,R,k,R-2,B-2,m,B-1,L+2,B);
  poly(c[2],L,k,L+u,T+2,m,T+1,R-1,k,m,o,m-d,B-2,L+2,B-1);
  poly(c[3],L,k,L+u,T+1,m,T,R-1,k,m,k+d,L+1,o);
  poly(c[4],L+1,k,L+u,T+1,m-1,T,m-3,k-j,L+u,k+1);
  line(L+u,T+1,m-1,T,c[5]);
  if(t>10){line(m-1,o-2,m-d,B-4,c[1]);line(m-2,o-2,m-d-1,B-5,c[3]);line(L+1,k+1,L+u-1,T+3,c[3]);rect(L+2,k+3,1,2,c[4])}
  if(s>12){line(R-2,k+1,R-3,k+d+1,c[2]);line(L+u,T+2,L+u-3,k,c[3]);rect(L+u+1,T+1,3,1,c[4])}
 }
 for(let y=6;y<h+17;y+=9){
  for(let x=-4;x<w+19;){
   let s=10+rand(22);rock(x,y+rand(6),s,14+rand(13),rand(3));x+=Math.floor(s*.62)
  }
 }
 function frond(x,y,len,glow){
  let cols=glow?[0x0c3d42,0x136057,0x1a9174,0x3fbc87,0x91e3a3]:[0x0b242f,0x143c3f,0x23594c,0x3d7755,0x72925c];
  for(let i=0;i<len;i++){let px=x+Math.round(Math.sin(i/3)),py=y+i;
   pix(px+1,py,0x081723);pix(px,py,cols[1]);if(i%2===0){let side=rand(2)?1:-1;rect(px+side-1,py,2,2,cols[2]);pix(px+side,py,cols[3+rand(2)])}
  }
 }
 function moss(x,y,r,light,sz=9){
  let cols=light?[0x10504e,0x146b59,0x218869,0x37aa77,0x79d88f,0xb0e5a1]:[0x153436,0x1e4841,0x2e5f4d,0x477855,0x619460,0x8baa68];
  for(let i=0;i<r;i++){
   let dx=x+rand(2*r)-r,dy=y+rand(4)-2;
   if(rand(4)===0)frond(dx,dy,4+rand(sz),light);
   rect(dx,dy+1,4,2,cols[rand(2)]);rect(dx,dy,3,2,cols[1+rand(3)]);rect(dx+1,dy-1,2,1,cols[2+rand(3)]);if(rand(4)===1)pix(dx+3,dy,cols[5]);
  }
  if(light)spots.push([x,y,23,21,0x0bcbab,.15]);
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let i=x+w*y;if(!wall(x,y))continue;
  let f=noise(x,y,37,18);
  P[i]=mix(P[i],0x040a19,.24+f*.54)
 }
 // Edge runs are continuous so the 16-pixel grid is not stamped on the stone.
 for(let ty=0;ty<room.h;ty++){
  for(let tx=0;tx<room.w;tx++){
   if(at(tx,ty)!=='#')continue;
   let x=tx*16,y=ty*16;
   if(at(tx-1,ty)!=='#'||at(tx+1,ty)!=='#'){
    let right=at(tx-1,ty)!=='#';let u=x+(right?3:13);
    rock(u,y+9,15+rand(9),16+rand(9),rand(3));rock(u+rand(5)-2,y+17,11+rand(8),9+rand(6),rand(3));
    if(rand(4)==0)moss(u-3,y+5,5,rand(3)==0,11);
   }
   if(at(tx,ty-1)!=='#'){
    for(let i=0;i<2;i++)rock(x+i*9,y+14+rand(5),13+rand(13),14+rand(7),rand(3));
    if(rand(3)==0)moss(x+6,y+3,6,rand(3)==1)
   }
  }
 }
 function beam(X,Y,W){
  const wood=[0x100f1d,0x372430,0x573635,0x86503b,0xac7249,0xd39052];
  let H=24;
  for(let j=0;j<2;j++){
   const x=X+(j?W-8:2),u=j?-1:1;
   rect(x-1,Y+2,8,H,wood[0]);rect(x,Y+3,6,H-2,wood[2]);rect(x+1,Y+4,2,H-4,wood[3]);rect(x,Y+7,1,H-10,wood[4]);
   for(let k=0;k<6;k++)rect(x+rand(5),Y+rand(16)+6,1,rand(5)+1,wood[1]);
   for(let k=0;k<6;k++)line(x+k,Y+17,x+k+12*u,Y+4,wood[k===0?0:k===1?4:k===5?1:2]);
   rect(x-1,Y+H-4,8,4,0x16202a);rect(x-1,Y+H-3,7,2,0x395058);
   rect(x+1,Y+H-3,2,1,0x81907a)
  }
  rect(X-2,Y-2,W+4,9,wood[0]);rect(X-1,Y-1,W+2,6,wood[2]);rect(X-1,Y-1,W+2,2,wood[3]);
  for(let k=0;k<30;k++)rect(X+rand(W-8),Y-1+rand(6),2+rand(7),1,wood[1+rand(4)]);
  for(let x of [X+1,X+W-6]){rect(x,Y-1,5,7,0x16202b);rect(x+1,Y-1,3,6,0x394554);rect(x+1,Y+1,2,2,0x9c8b65)}
  lanterns.push([X+9,Y+12]);
 }
 function lamp(x,y){
  rect(x,y-8,1,5,0x0e111c);
  rect(x-3,y-3,7,9,0x1c1520);rect(x-4,y-3,9,2,0x372637);rect(x-2,y-4,5,2,0x644331);
  rect(x-2,y-1,5,5,0xd97334);rect(x-1,y-1,3,5,0xffc357);rect(x-1,y,2,3,0xfff8b9);
  rect(x-3,y+4,7,1,0xb86334);pix(x,y+7,0xffba47);
  spots.push([x,y,36,33,0xf78431,.235],[x,y,15,14,0xffad37,.19]);
 }
 for(let y=16;y<h;y+=16)for(let xx=0;xx<w;xx+=16){
  if(!wall(xx,y-1)||wall(xx,y)||at(xx>>4,y>>4)==='+')continue;
  let left=xx;while(xx<w&&wall(xx,y-1)&&!wall(xx,y)&&at(xx>>4,y>>4)!=='+')xx+=16;
  let right=xx;xx-=16;
  let deep=0;for(let u=left;u<right;u+=16)if(y>32&&wall(u,y-17)&&wall(u,y-33))deep+=16;
  let tall=y>32&&deep>=48;
  for(let u=left-5;u<right+10;u+=8+rand(6)){
   if(tall)rock(u,y-14,22+rand(17),21+rand(18),rand(3));
   rock(u,y+1,15+rand(11),(tall?21:13)+rand(10),rand(3));
  }
  if(tall){
   for(let u=left+2;u<right;u+=13+rand(15)){
    moss(u,y-25-rand(9),8+rand(8),rand(2),17);
   }
   let start=left;
   while(start<right-44&&(!wall(start,y-25)||!wall(start+24,y-25)||!wall(start+43,y-25)))start+=16;
   if(start<=right-44){beam(start+1,y-27,44);moss(start+10,y-32,11,false,8)}
  }
  for(let u=left;u<right;u+=6+rand(8)){
   rock(u,y+2,9+rand(11),4+rand(6),rand(3));
   if(rand(3)==0)moss(u,y-10-rand(6),5+rand(5),rand(3)===1,10)
  }
 }
 // Restore the walkable surface; roughen only the first couple of pixels.
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
  if(!wall(x,y)){
   let dk=noise(x,y,3,4);
   if((wall(x,y-1)&&dk>.22)||(wall(x,y-2)&&dk>.68)||(wall(x+1,y)&&dk>.45)||(wall(x-1,y)&&dk>.35)||(wall(x,y+1)&&dk>.5))continue;
   P[i]=floor[i];
  }
 }
 for(let y=1;y<h-1;y+=2)for(let x=1;x<w-1;x+=2){
  if(!wall(x,y)||rand(22)!==0)continue;
  if(wall(x-4,y)&&wall(x+4,y)&&wall(x,y+4)&&wall(x,y-4))continue;
  moss(x,y-1,3+rand(4),rand(3)===1,4)
 }
 for(const [a,b] of lanterns)lamp(a,b);
 function geo(x,y,s,d,light){
  const colors=light?[0x0a222e,0x125066,0x167287,0x279999,0x5dc8af,0x89dec6]:[0x0c1826,0x1d3645,0x29505a,0x346c70,0x46908a,0x6aa79a];
  let X=x+d,Y=y-s;
  poly(colors[0],x-4,y-1,X-3,Y+4,X,Y,X+4,Y+6,x+4,y-1,x,y+2);
  poly(colors[2],x-3,y-2,X-2,Y+5,X,Y+1,X+3,Y+6,x+3,y-1,x,y+1);
  poly(colors[1],X+1,Y+6,X+3,Y+6,x+3,y-1,x,y+1);
  poly(colors[4],X,Y+1,X+3,Y+6,X,Y+7,X-2,Y+5);
  line(X-1,Y+5,x-2,y-4,colors[3]);line(X,Y+7,x,y-5,colors[4]);line(X,Y+2,X+1,Y+4,colors[5])
 }
 for(let ty=0;ty<room.h;ty++)for(let tx=0;tx<room.w;tx++){
  const v=at(tx,ty),x=tx*16,y=ty*16;
  if('FOTC'.includes(v)){decor.push([v,x+8,y+14]);tint(x+9,y+14,16,6,0x061423,.83)}
  if(v==='C')spots.push([x+8,y+6,30,25,0x11c7b8,.22]);
  if(v==='F')spots.push([x+8,y+5,37,32,0xf39540,.27],[x+8,y+3,15,13,0xffbb5c,.30]);
  if(v==='~'){
   for(let v=0;v<16;v++)for(let u=0;u<16;u++){let t=noise(x+u,(y+v)*4,11,83);pix(x+u,y+v,t>.8?0x43838a:t>.6?0x1b5b68:t<.28?0x143645:0x184654)}
   if(at(tx,ty-1)!=='~')rect(x,y,16,2,0x162937);
   if(at(tx,ty+1)!=='~')rect(x,y+15,16,1,0x47857d);
  }
 }
 for(let [v,x,y] of decor){z=y+1;
  oval(x+1,y-1,10,3,0x142331);
  if(v==='T'){
   rock(x,y,17,12,1);rock(x-5,y-1,10,7,2);
   for(let j=-3;j<4;j++){
    let px=x+j*2,py=y-3-rand(6);
    line(x,y-3,px,py-5,0x294d49);line(x,y-4,px+j,py-6,0x0d202c);
    for(let i=0;i<5;i++){let a=px+Math.round(i*j*.24),b=py-i*2;line(a,b,a-3,b-1,0x173f3e);line(a,b-1,a+3,b-3,i>3?0x528755:0x2e6955);pix(a-1,b-1,0x76a456)}
    poly(0x0c323a,x,y-5,px+j*2-2,py-9,px+j*2,py-12,px+j*2+2,py-7);
    line(x,y-5,px+j*2,py-10,0x337761);line(px+j*2-1,py-8,px+j*2,py-11,0x73aa62)
   }
   moss(x-2,y-4,6,false,4);
  }else if(v==='C'){
   geo(x-4,y-1,14,-4,true);geo(x+4,y-2,12,4,false);geo(x,y-1,21,1,true);
   rock(x-4,y,11,5,2);rock(x+4,y,8,5,1);
  }else if(v==='O'){
   let l=rand(2)*4,Y=y-20+l;
   rect(x-8,y-4,16,5,0x111d2a);rect(x-7,y-6,14,5,0x3b525c);rect(x-7,y-6,11,2,0x638083);
   rect(x-5,Y,11,16-l,0x0f222f);rect(x-4,Y,8,16-l,0x314557);rect(x-4,Y,5,15-l,0x506972);rect(x-3,Y,1,14-l,0x6b8486);
   rect(x-7,Y-1,14,5,0x112330);rect(x-6,Y-3,12,5,0x465864);rect(x-6,Y-3,10,2,0x92a396);line(x-2,Y+5,x+1,Y+8,0x263c4d);
   moss(x+1,Y-2,7,false,10);rock(x+4,y+1,10,7,1);
  }else {
   rect(x-6,y-5,12,5,dark);rect(x-5,y-4,10,3,0x7f6660);rect(x-4,y-11,8,8,0x1b2632);rect(x-3,y-11,5,6,0x84614b);rect(x-3,y-11,2,5,0xcca56a);
   poly(0x201e2b,x-8,y-13,x+9,y-13,x+5,y-8,x-5,y-8);
   rect(x-6,y-12,12,2,0x935636);rect(x-7,y-14,14,2,0xffbd55);
   poly(0xd76127,x-6,y-14,x-7,y-19,x-3,y-17,x,y-25,x+2,y-19,x+5,y-21,x+5,y-15,x+2,y-13);
   poly(0xffb734,x-5,y-15,x-4,y-18,x-2,y-16,x,y-22,x+2,y-16,x+4,y-18,x+3,y-14,x-3,y-13);
   oval(x,y-15,2,2,0xfff4ac);pix(x+4,y-24,0xffaa50)
  }
 }
 z=0;for(let l of spots)tint(...l);
 for(let [lx,ly] of lanterns){
  rect(lx-3,ly-3,7,8,0x593124);rect(lx-4,ly-3,9,1,0x31202a);
  rect(lx-2,ly-2,5,6,0xee8834);rect(lx-1,ly-2,3,6,0xffcb69);rect(lx-1,ly-1,2,4,0xfff7bc);
  rect(lx-3,ly+4,7,1,0xbe6d31);rect(lx-2,ly+5,5,1,0x6a392a);
 }
 for(let [v,x,y] of decor) if(v==='F'){oval(x,y-15,2,2,0xffeda6);pix(x,y-18,0xffe681);rect(x-4,y-11,8,1,0xd79755);}
 
 // A shallow rim on the stone takes the color of the glowing moss.
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let i=y*w+x;
  let l=noise(x,y,44,48),a=wall(x,y);
  let d=(a?.14:.1)*(l-.4)*2;
  let v=P[i];
  if(d>0)P[i]=mix(v,a?0x009a93:0x379792,d);
  if(d<0)P[i]=mix(v,0x0f0e29,-d*1.4);
 }
 
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=x+y*w,o=P[i],z=i*4;
   out[z]=o>>16;out[z+1]=(o>>8)&255;out[z+2]=o&255;out[z+3]=255;
 }
 ctx.putImageData(image,0,0);
 for(let ty=0;ty<room.h;ty++)for(let tx=0;tx<room.w;tx++){
  const v=at(tx,ty),x=tx*16,y=ty*16;
  if(v==='>')stairs(ctx,x,y);
  if(v==='+')exit(ctx,x,y,tx===0?-1:tx===room.w-1?1:0,ty===0?-1:ty===room.h-1?1:0);
 }
}
function exit(c,x,y,s,t){
 const p=(u,v,col,w=1,h=1)=>{c.fillStyle=col;c.fillRect(x+u,y+v,w,h)};
 p(0,0,'#142231',16,16);
 for(let i=0;i<3;i++){if(t){p(1,1+5*i,'#665948',14,4);p(2,1+5*i,'#968466',12,1)}else{p(1+5*i,1,'#665948',4,14);p(1+5*i,2,'#968466',1,12)}}
 for(let a=-4;a<=4;a++){
  let u=7+(t?a:s*(2-Math.abs(a))),v=7+(s?a:t*(2-Math.abs(a)));
  p(u-1,v-1,'#0f2130',3,4);
 }
 for(let a=-4;a<=4;a++)p(7+(t?a:s*(2-Math.abs(a))),7+(s?a:t*(2-Math.abs(a))),'#ffe299',1,2)
}
function stairs(c,x,y){
 const p=(u,v,col,w=1,h=1)=>{c.fillStyle=col;c.fillRect(x+u,y+v,w,h)};
 p(0,0,'#0a101c',16,16);p(1,1,'#92a297',14,13);p(2,2,'#384050',12,12);p(3,2,'#101927',10,11);
 for(let i=0;i<4;i++){p(3,2+i*3,['#dddcba','#b2bdac','#85989a','#506971'][i],10-i,1);p(3,3+i*3,['#667885','#4f616b','#384653','#182435'][i],10-i,1)}
 p(1,13,'#9daba6',14,1);p(7,7,'#101927',9,4);p(9,4,'#101927',5,9);p(11,5,'#ffe690',2,6);
 for(let i=0;i<3;i++)p(8+i,8+i,'#ffda6e',8-2*i,1);
}
return Object.freeze({draw,stairs,exit});
})();

/* 星脈の継ぎ手Ⅱ ｜ R41-3 マップ試作 01
 * World positions are the top-left of the centre tile. Only paint pixels.
 * Supply the same site kind, bonus flag, timer and receipts as the game.
 */
const RMItems = (() => {
  'use strict';
  const colors = {
    k:'#130f21', v:'#311936', s:'#592536', r:'#a32941', R:'#dc3540', a:'#ff7653',
    b:'#6a332c', B:'#ad5732', g:'#df8737', G:'#ffc258', y:'#ffe899', w:'#fffbdb',
    q:'#583285', l:'#9c57bc', m:'#fc80b2', t:'#f23775',
    c:'#453347', C:'#764755', n:'#996051', N:'#be8460', o:'#deac6c',
    x:'#121f36', d:'#2e3d55', A:'#7c91a0', D:'#505e73',
    u:'#2981d0', U:'#69dffc', h:'#bafaff', H:'#f0fff9',
    z:'#080b1e88'
  };
  const chest = [
    '................',
    '................',
    '...kkkkkkkkkk...',
    '..kygRaaaaRygk..',
    '.kywGaRRRRRGygk.',
    '.kGygRRRRRrGgbk.',
    '.kgGrRrrrrrggbk.',
    '.kBgbssvvssBbbk.',
    '.kyGGGywGGGGggk.',
    '.kBgbkyGgkbbgbk.',
    '.kgGRkGkgkRrgbk.',
    '.kgGRrkkkrrrBbk.',
    '.kGGgrsssssBgBk.',
    '.kgbBBBBBBBBbgk.',
    '..kkkkkkkkkkkk..',
    '..zzzzzzzzzzzzz.'
  ];
  const upper = [
    '.......kk.......',
    '..kk..kwGk..kk..',
    '..kykkymtkkygk..',
    '.kGyGyyGgGGyggk.',
    '.kywGgllqgGywGk.',
    'kyGGqggggggqGGgk',
    'kGgqgGywwGggqggk',
    'kgGggGkmmtkggGbk',
    'kGwyGkmttrkyGyGk',
    'kBbgGgkttkgggbBk',
    'kygqGgGkkGGgqGgk',
    'kGgGqggygBgqGgbk',
    'kggqGgqqqqgGqgbk',
    'kgGgGGGGGggggGbk',
    '.kkbkkkkkkkkbkk.',
    '.zzzzzzzzzzzzzz.'
  ];
  const opened = [
    '...kkkkkkkkkk...',
    '..kNonnnnnnoNk..',
    '..knbssssssbnk..',
    '..knsvvvvvvsnk..',
    '..kbsvvvvvvsbk..',
    '..kbnssssssnbk..',
    '..kNNnnnnnnBbk..',
    '.kNbkkkkkkkkbbk.',
    '.knkkkkkkkkkkbk.',
    '.knkkvvvvvvkkbk.',
    '.konNNNNNnnnnBk.',
    '.knbssNCbsssbBk.',
    '.kNbsbkkkbbssnk.',
    '.kNnnBBBBBBnnNk.',
    '..kkkkkkkkkkkk..',
    '..zzzzzzzzzzzzz.'
  ];
  const purse = [
    '....kkk..kkk....',
    '...kyGGkkGGgk...',
    '...kgGgyGggBk...',
    '....kbgGggbk....',
    '....krRRrrk.....',
    '....kGGyGgrrk...',
    '...kGywwyGkrRk..',
    '..kGywyGGGGkrk..',
    '..kywGgBBBgggk..',
    '.kGyGgbyGybgGBk.',
    '.kGyGgbyGgbgGBk.',
    '.kgGGGgBBBgGBBk.',
    '.kBgGGGGgggBBbk.',
    '..kbBBgggBBbbk..',
    '...kkkkkkkkkk...',
    '...zzzzzzzzzzz..'
  ];
  const star = [
    '.....k.....',
    '....kyk....',
    '....kGk....',
    '...kGyGk...',
    '.kkGywyGkk.',
    'kyGGwwwGGyk',
    '.kkGywyGkk.',
    '...kGyGk...',
    '....kGk....',
    '....kyk....',
    '.....k.....'
  ];
  const shard = [
    '.....x.....',
    '....xhx....',
    '...xhHhx...',
    '..xhHHUux..',
    '.xhHHHUuux.',
    'xHHHHHUuuUx',
    'xUhhHUuuuhx',
    '.xUhhUuuhx.',
    '..xUuUuhx..',
    '...xUuux...',
    '....xUx....',
    '.....x.....'
  ];
  const ink=(ctx,color,x,y,w=1,h=1)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
  function stamp(ctx,rows,x=0,y=0,tones=colors,mirror=false) {
    for(let v=0;v<rows.length;v++){
      const row=rows[v];
      for(let u=0;u<row.length;){
        const ch=row[u], tone=tones[ch];
        let e=u+1;while(row[e]===ch)e++;
        if(tone)ink(ctx,tone,x+(mirror?row.length-e:u),y+v,e-u);
        u=e;
      }
    }
  }
  function segment(ctx,color,x,y,endX,endY) {
    const len=Math.max(Math.abs(x-endX),Math.abs(y-endY))||1;
    for(let i=0;i<=len;i++)ink(ctx,color,x+Math.round((endX-x)*i/len),y+Math.round((endY-y)*i/len));
  }
  function disc(ctx,color,x,y,rx,ry) {
    for(let v=-ry;v<=ry;v++){
      const span=Math.round(rx*Math.sqrt(1-v*v/(ry+.25)**2));
      ink(ctx,color,x-span,y+v,span*2+1);
    }
  }
  function gleam(ctx,x,y,edge,core,arm=1){
    if(arm>0){ink(ctx,edge,x-arm,y,2*arm+1);ink(ctx,edge,x,y-arm,1,2*arm+1);}
    ink(ctx,core,x,y);
  }
  function small(ctx,kind,used,f) {
    const rare=kind==='upperChest';
    if(kind==='chest'||rare){
      stamp(ctx,used?opened:rare?upper:chest);
      if(rare&&used){
        stamp(ctx,['.DooooooD.','oCbqqqqbCo'],3,1);
        stamp(ctx,['ognnnnnnnngo','nqssNCbsssqn','nqqbkkkbqqqn'],2,10);
      }
      if(rare&&!used&&f===1)gleam(ctx,3,4,colors.y,colors.w,2);
      if(rare&&!used&&f===3)gleam(ctx,12,10,colors.y,colors.w);
      return;
    }
    if(used)return;
    if(kind==='gold'){
      stamp(ctx,purse);
      if(f===2)gleam(ctx,13,2,colors.y,colors.w,2);
      return;
    }
    const blue=kind==='fragment', hi=blue?colors.h:colors.y, white=blue?colors.H:colors.w;
    const y=[2,1,1,2][f];
    disc(ctx,colors.z,8,14,5,1);
    ink(ctx,blue?'#44cfeeaa':'#e29035aa',6,14,5);
    disc(ctx,blue?'#2caffc26':'#ffbf3826',8,y+5,7,6);
    stamp(ctx,blue?shard:star,3,y);
    gleam(ctx,3,y+1,hi,white,f===1||f===2?1:0);
    gleam(ctx,13,y+9,hi,white,f===0||f===3?1:0);
    if(f===2)gleam(ctx,8,y+5,white,white,2);
  }
  // 48 x 48 event sites. Keep all painting inside the game-reserved footprint.
  const edge='#111d2e';
  const stone=['#1c3240','#304455','#526477','#7e9298','#a7bba9','#d3d6af','#fff1bc'];
  const moss=['#193839','#326257','#5a9868','#acc76f'];
  const pool=['#123652','#155977','#087a99','#14acb9','#43dbcf','#8efbdf','#e2ffef'];
  const dry=['#1e2d37','#253543','#344453','#49595d','#5e6d6b','#77857d','#9aa097'];
  function crest(ctx,x,y,used) {
    const p={k:edge,b:'#815039',g:'#e39140',G:'#ffd867',w:'#fff5ba',d:used?dry[1]:pool[1],
      f:used?dry[3]:pool[3],h:used?dry[4]:pool[5]};
    stamp(ctx,['....k....','...kGk...','..kGwgk..','.kGghbGk.','kGGhfdbbk','.kggdbgk.','..kggbk..','...kbk...','....k....'],x-4,y-4,p);
  }
  function spring(ctx,used,f) {
    const S=stone, P=used?dry:pool;
    // Weathered, raised circular cut stone and gold braces.
    disc(ctx,'#07111f88',24,30,23,16);
    disc(ctx,edge,23,29,23,16);
    disc(ctx,S[1],23,29,22,15);
    disc(ctx,S[2],23,28,22,15);
    disc(ctx,S[3],22,26,21,15);
    disc(ctx,edge,23,24,23,16);
    disc(ctx,S[5],23,24,22,15);
    disc(ctx,S[4],23,24,21,14);
    disc(ctx,S[3],23,24,20,13);
    for(let i=0;i<16;i++){
      const a=(i+.5)*Math.PI/8,s=Math.sin(a),c=Math.cos(a);
      const x=23+Math.round(c*22),y=24+Math.round(s*15);
      const ix=23+Math.round(c*16),iy=24+Math.round(s*10);
      segment(ctx,S[5],ix-1,iy,x-1,y);
      segment(ctx,S[2],ix,iy,x,y);
      if(s>0){
        ink(ctx,S[1],x,y+1,1,5);ink(ctx,S[3],x+1,y+1,1,3);
        if(i%2&&x>=4)ink(ctx,S[6],x-3,y-1,2);
      }
    }
    disc(ctx,S[0],23,24,18,12);
    disc(ctx,S[1],23,25,17,11);
    disc(ctx,S[2],23,26,17,10);
    disc(ctx,P[0],23,27,17,9);
    disc(ctx,P[1],23,27,16,8);
    disc(ctx,P[2],23,27,15,7);
    disc(ctx,P[3],23,27,12,6);
    disc(ctx,P[4],23,27,9,5);
    if(used){
      segment(ctx,S[0],12,28,21,24);
      segment(ctx,S[0],21,24,24,29);
      segment(ctx,S[0],24,29,31,30);
      segment(ctx,S[0],24,29,19,33);
      ink(ctx,S[3],26,28,3);
    }else{
      // Concentric wavelets. A break in each ring lets the base show through.
      for(let i=0;i<3;i++){
        const r=4+((f+i*4)%12);
        for(let t=0;t<50;t++){
          if((t+f+i)%11<3)continue;
          const x=23+Math.round(r*Math.cos(t*Math.PI/25));
          const y=27+Math.round(.46*r*Math.sin(t*Math.PI/25));
          ink(ctx,r>12?P[4]:i===1?P[6]:P[5],x,y);
        }
      }
      for(const [x,y,l] of [[8,25,3],[13,22,2],[30,22,3],[27,32,4],[11,29,3],[15,32,4],[32,29,2]]){
        ink(ctx,P[5],x+(f%2),y,l);ink(ctx,P[4],x+1,y+1,l-1);
      }
    }
    // Two little sculpted wings and a descending ribbon of spring water.
    const wing=[
      'kk..........','kWkk........','kWWWkk......','.kYWWWkk....',
      '.kLNYWWYk...','..kWYNYWYk..','..kLYWYNYk..','...kNWYLYNk.',
      '...kLNYWNNk.','....kLYYLNk.','....kLNNNYk.','.....kLYLYk.',
      '.....kLLNNk.','......kkLLk.','........kkk.'
    ];
    const tones={k:edge,W:S[6],Y:S[5],N:S[4],L:S[2]};
    for(const sign of [-1,1]){
      stamp(ctx,wing,sign===-1?8:27,4,tones,sign===1);
      const x=23+sign*7;
      ink(ctx,S[1],x-1,18,3,3);ink(ctx,S[3],x-1,18,2,2);
    }
    disc(ctx,edge,23,18,6,3);disc(ctx,S[3],23,17,5,3);disc(ctx,S[5],23,16,5,2);
    disc(ctx,edge,23,13,5,4);disc(ctx,S[2],23,13,4,3);
    crest(ctx,23,12,used);
    if(!used){
      disc(ctx,P[5],23,27,5,2);
      disc(ctx,P[6],23,27,3,1);
      for(let j=0;j<11;j++){
        const wide=j<3?1:j<8?2:3;
        ink(ctx,P[3],23-wide,16+j,2*wide+1);
        ink(ctx,P[5],23-wide,16+j,wide+1);
        ink(ctx,P[6],22,16+j);
        if((j-f+6)%5<2)ink(ctx,P[6],23,16+j);
        if((j-f+6)%4<2)ink(ctx,P[4],24,16+j);
      }
      for(const side of [-1,1]){
        const x=23+side*5;
        ink(ctx,P[5],x,23+(f+1)%3,1,2);
        ink(ctx,P[6],x+side*2,23+f%3);
      }
      for(const [i,[x,y]] of [[23,4],[11,21],[33,25],[17,30]].entries()){
        gleam(ctx,x,y,P[5],P[6],(f+i)%4===0?2:(f+i)%4===2?0:1);
      }
    }
    // Moss along the footing, gold keystone on the front lip.
    for(const [x,y] of [[4,18],[38,15],[41,29],[9,36],[32,38],[2,26]]){
      ink(ctx,moss[0],x,y,4,2);ink(ctx,moss[0],x+1,y+1,2,2);
      ink(ctx,moss[1],x,y,3,2);ink(ctx,moss[2],x+2,y-1,2,2);
      ink(ctx,moss[2],x+1,y+1,1,2);ink(ctx,moss[3],x,y-1,2);
    }
    crest(ctx,23,40,used);
  }
  const straw=['#211622','#3f2428','#673a2f','#935038','#be743d','#e69e54','#f8ce7c'];
  function nest(ctx,used,f){
    const A=straw;
    // High, uneven woven rim behind a low, passable foreground lip.
    disc(ctx,'#0b0d1e99',24,28,23,16);
    disc(ctx,A[0],23,26,23,16);
    disc(ctx,A[1],23,25,22,15);
    disc(ctx,A[3],23,24,21,14);
    disc(ctx,A[1],23,24,17,11);
    disc(ctx,A[0],23,24,15,9);
    function weave(side){
      for(let row=0;row<5;row++){
        for(let j=0;j<9;j++){
          const a=j*Math.PI/9+row*.2+.11;
          const x=23+Math.round((18+row%3)*Math.cos(a));
          const y=24+side*Math.round((12+row%4)*Math.sin(a))+row-2;
          const dx=Math.round(4*Math.sin(a)),dy=-side*Math.round(3*Math.cos(a))+(row+j)%3-1;
          const c=(j*7+row*5)%3;
          segment(ctx,A[1],x-dx,y-dy+1,x+dx,y+dy+1);
          segment(ctx,A[3+c],x-dx,y-dy,x+dx,y+dy);
          segment(ctx,A[c+4],x-dx,y-dy-1,x,y-1);
        }
      }
    }
    weave(-1);
    const leaf=['...kk','..kAk','.kGBk','kGBk.','kBk..','kk...'];
    for(const [x,y,flip] of [[8,6,1],[36,8,0],[38,14,0],[3,17,1],[38,29,0],[5,31,1]]){
      stamp(ctx,leaf,x,y,{k:'#172431',A:'#f3d269',G:'#b5b75c',B:'#697342'},flip);
    }
    for(const [x,y,flip] of [[11,14,true],[26,12,false],[16,18,true]]){
      if(!used)stamp(ctx,[
        '....kkkk....','...kwhhGk...','..kwhyyGGk..','..khMyyymk..',
        '.khyymyyMMk.','.kyyyyyyGGk.','khyymyyyGGok','kyyMMMyGGGok',
        'kyyymyyGmoOk','kyyyyyGmMoOk','kGyGGGGooOOk','.kGGooOOOOk.',
        '..kOOOOOOk..','...kkkkkk...'
      ],x,y,{k:'#251a2b',w:'#fffbd8',h:'#fff2b9',y:'#fcd892',G:'#e8ae74',o:'#bc7754',O:'#844048',m:'#c4564c',M:'#983847'},flip);
      else stamp(ctx,['.k...k..k...','.khkkgkkgk..','.kgowggogk..','..koogook...','...kkkkk....'],x,y+8,{k:A[0],w:'#e0b18b',h:'#eec991',g:'#b48968',o:'#7d5550'},flip);
    }
    if(!used){
      // A shadow peers out of the nest. The two red eyes briefly narrow.
      stamp(ctx,[
        '.k...........k.',
        '.kyk.......kyk.',
        '.kgwkk...kkwgk.',
        '..kgykkkkkygk..',
        '..kkbbbbbbbkk..',
        '..kbsbsssbbsk..',
        '.kbsssssssssbk.',
        '.kssvssvssvssk.',
        '.kssvvvvvvvssk.',
        '.kbbssvvvssbbk.',
        '..kbsssssssbk..',
        '...kkkkkkkkk...'
      ],16,18,{k:colors.k,y:'#f5cb82',g:'#c5764a',w:'#fff3b0',b:'#68334a',s:'#38243a',v:'#161321'});
      for(const sign of [-1,1]){
        const x=23+sign*4;
        ink(ctx,'#ed493a',x-1,25,3);
        ink(ctx,'#ffc053',x-(sign>0?1:0),25,2);
        if(f!==3){ink(ctx,'#fd803c',x-(sign>0?1:0),26,2);ink(ctx,'#fff097',x,25);}
        ink(ctx,'#f7cb8d',23+sign*2,28);
      }
    }
    weave(1);
    for(const [x,y] of [[11,34],[16,36],[32,35],[34,31],[6,28]]){
      segment(ctx,A[1],x,y+1,x+5,y+3);
      segment(ctx,A[5],x,y,x+5,y+2);
      ink(ctx,A[6],x,y-1,2);
    }
  }
  function giant(ctx,used,f){
    const black='#1e1929',dark='#342336',red='#723647',fissure=used?'#725667':'#e45b39';
    const pale=used?'#926f72':f%2?'#ffaf50':'#ffda77';
    disc(ctx,'#0a102099',24,29,23,13);
    disc(ctx,black,23,28,22,13);
    disc(ctx,'#623447',23,27,21,12);
    disc(ctx,dark,23,27,20,11);
    for(let j=0;j<16;j++){
      const a=j*Math.PI/8;
      const x=23+Math.round(20*Math.cos(a)),y=27+Math.round(11*Math.sin(a));
      segment(ctx,black,23+Math.round(16*Math.cos(a)),27+Math.round(8*Math.sin(a)),x,y);
      ink(ctx,'#925054',x,y,2);
      if(j%2===0)ink(ctx,pale,x,y-1);
    }
    for(const [x,y] of [[18,3],[3,14],[33,14]]){
      stamp(ctx,[
        '......k.....','.....kWk....','....kWNLk...','...kWNNLDk..',
        '..kWNLLLDk..','..kNLLLDDBk.','.kNLLDLLDBk.','.kNLLfgLDBk.',
        '.kNLfgffDBk.','.kLLLfLLDBk.','.kLLLfLLDBk.','.kLLLfLDDBk.',
        '.kNLfgfDDBk.','.kLLDLLDDBk.','.kLLLLDDDBk.','kNLLDDDDBBDk',
        'kDLDDDDBBBBk','kkkkkkkkkkkk'
      ],x,y,{k:black,W:'#d9947a',N:'#ac6461',L:'#714451',D:'#483242',B:'#2b2133',f:fissure,g:pale});
    }
    // The eye motif is taken from the original giant event's encounter art.
    for(let v=-7;v<=7;v++){
      const w=Math.round(15-1.2*Math.abs(v)-.12*v*v);
      ink(ctx,black,23-w,27+v,2*w+1);
      if(Math.abs(v)<6)ink(ctx,red,24-w,27+v,2*w-1);
      if(Math.abs(v)<5)ink(ctx,fissure,26-w,27+v,2*w-5);
      if(Math.abs(v)<3)ink(ctx,pale,28-w,27+v,2*w-9);
    }
    if(!used){
      disc(ctx,'#ff8838',23,27,6,5);
      disc(ctx,'#ffe675',23,27,4,5);
      for(let v=-5;v<=5;v++){
        const span=Math.floor((5-Math.abs(v))/2);
        ink(ctx,black,23-span,27+v,2*span+1);
      }
      ink(ctx,'#fff7b5',21,24,2,2);
      ink(ctx,'#fff7b5',26,29);
    }else{
      disc(ctx,dark,23,27,15,6);
      segment(ctx,black,9,27,17,28);segment(ctx,black,17,28,28,28);segment(ctx,black,28,28,37,27);
    }
  }
  const sites={spring,nest,giant};
  const kinds=['chest','upperChest','gold','ground','fragment',...Object.keys(sites)];
  function draw(ctx,kind,x,y,time=0,state='ready'){
    if(!kinds.includes(kind))return false;
    const used=state==='used'||state==='done'||state==='opened'||state==='picked'||state===true;
    const site=sites[kind];
    const f=used?0:Math.floor(Math.max(0,time)/(site?330:250))%4;
    const key=kind+'/'+(used?'used':f);
    const render=c=>site?site(c,used,f):small(c,kind,used,f);
    const left=Math.round(x)-(site?16:0),top=Math.round(y)-(site?16:0);
    if(window.FieldSprites && ctx.canvas){
      const edge=site?48:16;
      ctx.drawImage(FieldSprites.get(ctx.canvas,'item/'+key,edge,edge,render),left,top);
    }
    else {ctx.save();ctx.translate(left,top);render(ctx);ctx.restore();}
    return true;
  }
  return Object.freeze({draw,kinds:Object.freeze(kinds)});
})();

/* 星脈の継ぎ手Ⅱ　ダンジョン工房 07　原寸描画
 * id 0–19 matches R41-3 art IDs. Special floors are dispatched by event kind.
 * The artist's PRNG is local and expendable. No writes to a room or expedition. */
const RMRoute=(()=>{
'use strict';
const TAU=Math.PI*2,{min,max,abs,round,floor,sqrt,sin,cos,PI}=Math;
const ramp=s=>s.split(' ').map(c=>parseInt(c,16));
const profiles=[
'132330 233a46 354953 495958 8b9f90 050e1d 112638 224356 416373 698889 134d55 239778 7bdca0 e4ffb8',
'0f2341 193755 26536f 337595 81bbca 070f25 101d39 203958 376080 5c9ab5 0c527d 138eca 62dcf5 dafff3',
'271523 402233 56303c 704048 ac6960 100c20 20152b 39243b 5e394a 995157 9d2428 ea4222 ff9929 fff49a',
'102c3b 1c4850 2d625e 55806a 89ae8b 0a1b2c 163542 295755 4a8175 91b390 168672 52c396 bbfbc0 f4ffdc',
'22202c 30303a 494852 62656a 9e9483 130f20 292032 413547 675464 957768 774332 bb7146 ecb762 ffebac',
'223044 314455 4e6b77 71888c b1bab1 182038 2e4054 4a6371 718c91 acc2bf 9d4e3c d8804a f3c984 ffeabd',
'141634 232344 363562 554388 837ab6 070b22 101336 221e47 453475 7f60a5 55339c 9754d7 e88cff fff0ff',
'492836 744238 9b6443 bc8850 f0c17b 20152a 442436 75413e a65d42 d98c4c 903630 dd6634 f5be57 ffe393',
'33476b 58789d 83a6bf b1cfd4 f3f6de 0c1d3a 19345c 2d5a87 4686ad 7bb7cd 3187ad 74c5e3 d0f6fa fffff5',
'302136 493047 654053 896058 c5a276 190f25 341d38 502945 875066 ba7969 975137 d19448 ffda78 fff7cd',
'281928 412835 604038 875735 c6904a 120f20 291827 4c2731 843a31 b85932 903523 d86129 ff9f38 ffe58a',
'171932 2f3046 414960 606784 9693a2 080e26 141932 242e50 485376 7685a5 315679 659dbe b9dfeb f8ffff',
'111d2f 202f42 334c53 476662 7d9886 0d122a 161c35 233051 3a4361 565d83 266377 409e9f 86d5bf eeffd0',
'21172a 442630 623634 864233 c97444 120f20 221626 432432 6a373a 985132 9d3018 e2541c ffad36 fff5a8',
'201727 34232f 4c3740 694b50 a97963 0f0a1d 201424 352130 56323a 834f4a 762440 ad3543 e85b3c ffb253',
'112945 1c4360 286079 428ca3 8ec9ca 06112c 112149 153d69 266894 3f9fc2 0a648c 23a9c8 73e7e0 d7fff1',
'1b102d 2e1c43 47305d 674376 a569af 09091f 130e2c 281541 50296a 764592 5521ab a744f1 e08dff ffe8ff',
'20213c 303551 474e72 666c96 a0a5c3 110e29 211c40 353460 545381 8077ae 4061bf 699ff4 b1dcff ffffff',
'211129 391e3d 522d4c 743b5c bb6a6a 100c25 231331 411d42 6a2e5b 9a4665 972045 e23d50 ff884a fff3b0',
'111837 18284e 273d68 385987 7793ae 070c24 13183d 23295d 394687 676ca1 1568ab 3ca5dc 82e9ff fffbc4',
'1c192e 2b2a41 424561 636077 9a886f 0f0b20 241830 402a42 714451 b07648 b76529 ef9d35 ffda63 fffdb7',
'2b1929 462d34 64413a 8b5841 b98a59 140e20 291b2a 493036 734043 a46049 912933 cf4035 f68537 ffd88a'
].map(ramp);
const brass=ramp('301b2a 703932 ae6340 e19b4b ffda79 fff6c7'),bone=ramp('321e30 64444a 9a6760 c69876 e6c59a fff0c5'),
leaf=ramp('0b1d29 113737 235846 48804e 8cb45c c4d476'),iron=ramp('121125 252239 494360 676077 a4988b f1da9f');
const masks=new WeakMap(),tile=16;
function maskOf(ctx,room,d){
 let w=room.w*16,h=room.h*16,cv=document.createElement('canvas');cv.width=w;cv.height=h;
 const c=cv.getContext('2d'),im=ctx.getImageData(0,0,w,h),a=im.data;
 for(let i=0;i<d.length;i++)if(!d[i])a[i*4+3]=0;
 c.putImageData(im,0,0);masks.set(room,{cv,d,w,h});return cv
}
function drawForeground(c,room,x,y,ox=0,oy=0){
 const m=masks.get(room);if(!m)return;
 let u=round(x-ox),v=round(y-oy),l=max(0,u-11),r=min(m.w,u+11);
 if(l>=r)return;
 for(let yy=max(0,v-25);yy<min(m.h,v+3);yy++){
  const k=yy*m.w;let b=-1;
  for(let i=l;i<=r;i++){
   if(i<r&&m.d[k+i]>v){if(b<0)b=i}
   else if(b>=0){c.drawImage(m.cv,b,yy,i-b,1,b+ox,yy+oy,i-b,1);b=-1}
  }
 }
}
// Optional. Room-local coordinates keep all lights anchored during camera slides.
// All samples are explicitly clipped to the solid parts of the map.
function drawAmbient(c,r,ox=0,oy=0,time=0){
 const m=masks.get(r),fx=m?.fx;if(!fx)return;
 const {id,falls}=fx,t=floor(max(0,time)/100),W=m.w,H=m.h;
 const warm=id===2||id===13||id===21,snow=id===8,stars=id===12||id===19,sea=id===15;
 if(!falls.length&&!warm&&!snow&&!stars&&!sea)return;
 const solid=(x,y)=>r.tiles[y>>4]?.[x>>4]==='#';
 const originX=round(ox),originY=round(oy);
 const put=(x,y)=>{if(solid(x,y))c.fillRect(originX+x,originY+y,1,1)};
 c.save();
 for(let f of falls){
  const x=round(f.x),y=round(f.y),w=round(f.W),h=round(f.H)-8;
  if(h<=4)continue;
  c.fillStyle=f.lava?'#fff5af':'#cffcff';
  for(let i=0;i<w;i++){
   let X=x-(w>>1)+i+1,d=(t*(f.lava?1:3+i%2)+i*27+x)%h,Y=y-5-h+d;
   if(i%3===2)continue;
   c.globalAlpha=(i%2?.34:.54)*sin(PI*d/h);
   for(let j=0;j<2+i%4;j++)put(X,Y-j)
  }
  for(let i=0;i<8;i++){
   let d=((t+i*37+x)%9)/9;
   let X=x+round((i%2?1:-1)*(w*.35+d*(w+4)+(i%5))),Y=y-5-round(sin(PI*d)*(3+i%4));
   c.globalAlpha=.78*(1-d);put(X,Y);if(i%2)put(X+1,Y)
  }
 }
 if(warm||stars||sea||snow){
  const seed=(r.seed??0)>>>0;
  c.fillStyle=warm?'#ffbe68':sea?'#94eaff':stars?'#fff3d0':'#e1fbff';
  for(let i=0;i<(snow?120:72);i++){
   const a=(Math.imul(i+3,1345781)^seed)>>>0,b=Math.imul(a,1469239)>>>0;
   let d=(t+(a%61))%(stars?37:29),p=d/(stars?37:29);
   let u=round(a%W+(stars?0:3*sin(p*5+i))),v=b%H+(stars?0:round((snow?1:-1)*(p-.5)*(snow?37:22)));
   if(!solid(u,v)||!solid(u,v+1))continue;
   c.globalAlpha=(warm?.94:.78)*sin(PI*p)**(stars?5:1);
   put(u,v);
   if(sea&&i%3===0){put(u+1,v-1);put(u-1,v+1)}
   if(stars&&i%6===0&&p>.43&&p<.57){c.globalAlpha=.4;put(u-1,v);put(u+1,v);put(u,v-1);put(u,v+1)}
  }
 }
 c.restore()
}

function drawRoom(ctx,source,level=2,def=0){
 const ev=source.event,kind=ev?.kind==='vault'?'treasure':ev?.kind,id=kind==='treasure'?20:kind==='ancient'?21:Number(def?.id??def);
 if(!Number.isInteger(id)||!profiles[id]||id>19&&!['ancient','treasure'].includes(kind))return false;
 const room={...source,tiles:source.tiles.map(row=>Array.from(row))};
 if(kind==='giant')room.tiles[ev.y][ev.x]='.';
 if(kind==='spring')for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)room.tiles[ev.y+j][ev.x+i]='.';
 const w=16*room.w,h=16*room.h,N=w*h,depth=new Uint16Array(N);let z=0;
 if(def?.fragmentArt && kind!=='treasure' && kind!=='ancient' &&
    window.R45SpecialArt?.paint(ctx,room,level,def.fragmentArt,'remaster')){
  for(let ty=0;ty<room.h;ty++)for(let tx=0;tx<room.w;tx++){
   const t=room.tiles[ty][tx],x=tx*16,y=ty*16;
   if(t==='>')RMMine.stairs(ctx,x,y);
   else if(t==='+')RMMine.exit(ctx,x,y,x===0?-1:x===w-16?1:0,y===0?-1:y===h-16?1:0);
  }
  markExit(ctx,room);
  // All art stays inside its cell. A zero-depth mask enables the existing items.
  maskOf(ctx,source,depth);
  return true;
 }
 if(!id){RMMine.draw(ctx,room,depth);markExit(ctx,room);maskOf(ctx,source,depth);return true}
 const falls=[];
 const seed=room.seed^Math.imul(id,123143)^Math.imul(level,471077);
 let gen=seed>>>0;
 const P=new Uint32Array(N), spots=[], objects=[], open=[],runs=[];
 const colors=profiles[id], f=colors.slice(0,5),s=colors.slice(5,10),a=colors.slice(10),ink=s[0];
 const has=(...ids)=>ids.includes(id),castle=has(9,17,18,19,20,21),cold=has(8,15),hot=has(2,13);
 function hash(x,y,k=0){
  let n=Math.imul(x+135,0x31848bab)^Math.imul(y+617,0x719ad5ac)^k*18937^seed;
  n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
  return (n^(n>>>16))>>>0
 }
 function rnd(n){gen=(Math.imul(gen,1664525)+1013904223)>>>0;return (gen/4294967296*n)|0}
 const pick=t=>t[rnd(t.length)];
 function mix(x,y,t){return ((((x>>16)*(1-t)+(y>>16)*t)|0)<<16)|((((x>>8&255)*(1-t)+(y>>8&255)*t)|0)<<8)|((x&255)*(1-t)+(y&255)*t)|0}
 function cloud(x,y,scale,k){
  let i=floor(x/scale),j=floor(y/scale),u=x/scale-i,v=y/scale-j;
  return (((hash(i,j,k)&511)*(1-u)+(hash(i+1,j,k)&511)*u)*(1-v)+((hash(i,j+1,k)&511)*(1-u)+(hash(i+1,j+1,k)&511)*u)*v)/511
 }
 const at=(x,y)=>room.tiles[y]?.[x]??'#', wall=(x,y)=>at(x>>4,y>>4)==='#';
 function pt(x,y,c){x=round(x);y=round(y);if(x>=0&&x<w&&y>=0&&y<h){P[x+y*w]=c;if(z)depth[x+y*w]=z}}
 function box(x,y,W,H,c){x=round(x);y=round(y);W=round(W);H=round(H);let l=max(0,x),r=min(w,x+W);
  if(l>=r)return;for(let j=max(0,y);j<min(h,y+H);j++){let k=j*w;P.fill(c,l+k,r+k);if(z)depth.fill(z,l+k,r+k)}}
 function ln(x,y,X,Y,c){let n=max(1,abs(X-x),abs(Y-y));for(let i=0;i<=n;i++)pt(x+(X-x)*i/n,y+(Y-y)*i/n,c)}
 function path(c,...v){for(let i=2;i<v.length;i+=2)ln(v[i-2],v[i-1],v[i],v[i+1],c)}
 function poly(c,...v){
  let top=h,bot=0;for(let i=1;i<v.length;i+=2){top=min(top,v[i]);bot=max(bot,v[i])}
  for(let y=max(0,round(top));y<bot&&y<h;y++){
   let edges=[];for(let i=0,j=v.length-2;i<v.length;j=i,i+=2){let ax=v[j],ay=v[j+1],bx=v[i],by=v[i+1];if((ay>y)!==(by>y))edges.push(round(ax+(y-ay)*(bx-ax)/(by-ay)))}
   edges.sort((u,v)=>u-v);for(let i=1;i<edges.length;i+=2)box(edges[i-1],y,edges[i]-edges[i-1],1,c)
  }
 }
 function oval(x,y,r,t,c){for(let j=-t;j<=t;j++){let b=round(r*sqrt(1-(j/t)**2));box(x-b,y+j,2*b+1,1,c)}}
 function ring(x,y,r,t,c,tilt=0,start=0,end=TAU){
  let steps=max(12,round(9*max(r,t))),co=cos(tilt),si=sin(tilt);
  for(let j=0;j<=steps;j++){const b=start+(end-start)*j/steps;pt(x+r*cos(b)*co-t*sin(b)*si,y+r*cos(b)*si+t*sin(b)*co,c)}
 }
 function star(x,y,R,c){for(let j=-R;j<=R;j++){let t=round(R*(1-abs(j/R))**3);box(x-t,y+j,2*t+1,1,c)}}
 function glow(x,y,rx,ry,col,alpha){
  for(let j=max(0,round(y-ry));j<min(h,y+ry);j++){
   let v=1-((y-j)/ry)**2;
   for(let i=max(0,round(x-rx));i<min(w,x+rx);i++){
    let q=v-((x-i)/rx)**2;if(q<=0)continue;
    let k=i+j*w;P[k]=mix(P[k],col,round(q*q*alpha*64)/64)
   }
  }
 }
 function light(...args){spots.push(args)}
 function grain(x,y,r,cl,n){for(let j=0;j<n;j++)pt(x+rnd(r*2+1)-r,y+rnd(r+1)-(r>>1),pick(cl))}
 const band=(x,y,W,cl)=>cl.forEach((c,j)=>box(x,y+j,W,1,c));
 for(let ty=0;ty<room.h;ty++)for(let tx=0;tx<room.w;tx++){
  const v=at(tx,ty),x=tx*16,y=ty*16;
  if('FOTC'.includes(v))objects.push([v,x+8,y+14]);
  if(v==='+'||v==='>')open.push([v,x,y]);
  if(ty>0&&v!=='#'&&v!=='+'&&at(tx,ty-1)==='#'){
   let last=runs[runs.length-1];
   if(last&&last.y===y&&last.r===x)last.r=x+16;else runs.push({l:x,r:x+16,y})
  }
 }
 // Artwork is painted at world coordinates, never as a stretched background.
 // Materials are continuous over a whole room. Texture never changes collision.
function paving(x,y,W,H,stone,col){
 const r=x+W,b=y+H;
 if(stone){
  let u=1+rnd(3),v=1+rnd(3);
  poly(col,x+u,y,r-v,y,r-1,y+2,r-1,b-v,r-3,b-1,x+2,b-1,x,b-3,x,y+2);
  box(x+u+1,y+1,3+rnd(W-6),1,mix(col,f[4],.21));
  if(!rnd(3))box(r-3,b-4,2,2,mix(col,f[0],.25));
 }else{
  box(x,y,W-1,H-1,col);box(x,y,1,H-2,mix(col,f[4],.14));box(x+1,y,W-2,1,mix(col,f[4],.22));
  box(x+3,b-2,W-4,1,mix(col,f[0],.45));
  if(!rnd(5)){ln(x+W/2,y,x+W/2+3,y+2,mix(col,f[1],.8));ln(x+W/2+3,y+2,x+W/2+2,y+5,mix(col,f[0],.5))}
 }
 for(let i=0;i<5;i++)box(x+1+rnd(W-5),y+2+rnd(H-4),1+rnd(4),1,mix(col,rnd(2)?f[4]:f[0],.14));
}
function sigil(x,y,R){
 const dest=P.slice(),top=f[4],bot=f[0],g=has(2,7,9,13,18,19,20,21)?brass[4]:a[2];
 const wheel=(r,t,c)=>ring(x,y+t,r,round(r*.8),c);
 wheel(R,1,bot);wheel(R,0,top);wheel(R-3,0,g);wheel(R-7,1,bot);wheel(R-9,0,top);
 for(let j=0;j<32;j++){
  let b=j*PI/16,k=cos(b),v=sin(b)*.8,r=R-4,t=j%4===0?7:3;
  ln(x+k*r,y+v*r,x+k*(r-t),y+v*(r-t),j%2?top:g)
 }
 for(let j=0;j<8;j++){
  let k=cos(j*PI/4),v=sin(j*PI/4),r=j%2?R*.47:R*.74;
  poly(j%2?top:g,x+k*r,y+v*r*.8,x+4*v,y-3*k,x+4*k,y+3*v);
  poly(bot,x+k*r,y+v*r*.8,x-4*v,y+3*k,x+4*k,y+3*v)
 }
 wheel(5,0,g);wheel(3,0,bot);
 for(let j=max(0,y-R-2);j<min(h,y+R+3);j++)for(let i=max(0,x-R-2);i<min(w,x+R+3);i++){
  let n=j*w+i;if(dest[n]===P[n])continue;
  let t=castle?.45:.23;
  P[n]=mix(dest[n],P[n],t*(.18+.92*cloud(i,j,10,29)))
 }
}
function drawFloor(){
 P.fill(mix(f[0],f[1],.7));
 const stone=!castle&&id!==6;
 for(let y=-2;y<h;){
  let H=stone?7+rnd(8):id===6?16:12;
  for(let x=stone?-rnd(20):-((y+2)/H%2)*12;x<w;){
   let W=stone?10+rnd(22):id===6?16:24;
   let c=mix(f[1],f[2],.38+rnd(7)*.099);
   if(id===6&&((x+y+2)>>4)%2===0)c=mix(c,f[0],.24);
   paving(x,y,W,H,stone,c);x+=W
  }y+=H;
 }
 // Large mineral cells, smooth sand drift, salt crust, organic sediment.
 const loose=has(7,8,10,12),slate=has(1,3,5,15),darkRock=has(2,4,11,13,14,16);
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
  if(wall(x,y))continue;
  const v=at(x>>4,y>>4),u=cloud(x,y*1.33,26,13),n=cloud(x,y*1.8,8,44),t=cloud(x,y,3,72),bits=hash(x,y,53);
  let q=.51*u+.3*n+.19*t+(v===','?.057:0),c=P[i];
  if(loose){
   let b=floor(min(3.95,q*5.3-.45));
   c=mix(c,mix(f[max(b,0)],f[2],.52),.8);
   const m=cloud(x,4*y,20,67),bump=sin(y*.85+sin(x*.084)+u*11);
   if(id===7){if(bump>.68&&m<.5)c=mix(c,f[3],.33);if(bump<-.85&&m<.5)c=mix(c,f[1],.53)}
   if(id===8){c=mix(c,f[3],.22);if(bump>.73&&m<.36)c=mix(c,f[4],.55)}
   if(id===12){if(q<.48||m>.64)c=mix(c,m>.84?0x5b85a1:m>.61?0x304b67:0x282d52,.66)}
  }else if(slate){
   let m=cloud(x,y*4,17,74);
   if(m>.56||q>.62)c=mix(c,m>.79?f[3]:f[1],m>.7?.35:.45);
   if(id===3&&q>.59)c=mix(c,0x548353,.34);
   if(id===15){let r=sin(x*.2+y*.1+6*u)*.5+sin(y*.38+4*n)*.5;if(r>.73)c=mix(c,0x79d2bc,.19)}
  }else if(darkRock){
   if(q>.6)c=mix(c,f[3],.16);
   if(q<.42)c=mix(c,f[0],.33);
   if(id===11&&abs(q-.47)<.008)c=mix(c,f[4],.16);
  }else if(id===6||id===19){
   let z=(x*2+y)%112;if(z<11||z>91&&z<95)c=mix(c,f[4],.055)
  }
  c=mix(c,q<.48?f[0]:f[3],min(.47,abs(.48-q)*.92));
  if((bits%27)<3)c=mix(c,bits&1?f[0]:f[4],.12);
  P[i]=c
 }
 // Secondary ornament and aisle borders.
 if(castle){
  const X=w>>1;
  for(let k of [-1,1]){
   let x=X+k*33;
   box(x-2,0,6,h,f[0]);box(x-1,0,4,h,mix(f[2],brass[3],.16));
   box(x,0,1,h,mix(brass[3],f[2],.55));
   for(let j=-6;j<h+9;j+=16){
    let c=mix(f[2],brass[3],.6);
    poly(f[0],x-4,j,x,j-5,x+5,j,x,j+5);
    poly(c,x-2,j,x,j-3,x+3,j,x,j+3);pt(x,j,brass[2])
   }
  }
  if(id===9||id===19||id===17){
   for(let j=0;j<h;j++)for(let x=X-30;x<X+31;x++){
    let p=j*w+x,t=abs(X-x);
    if(id===9)P[p]=mix(P[p],t===26?brass[3]:0xc68350,t===26?.52:.14);
    if(id===19&&t<28&&hash(x,j,55)%73===1)P[p]=mix(P[p],a[2],.52);
    if(id===17&&(t===27||t===26))P[p]=mix(P[p],a[1],.28)
   }
  }
  if(id===20||id===21||id===18){
   for(let j=0;j<h;j++)for(let x=X-30;x<X+31;x++){
    const v=cloud(x,j,7,4);
    if(id===21&&v<.4)continue;
    let t=P[j*w+x];let c=abs(x-X)===27||abs(x-X)===25?brass[3]:abs(x-X)>27?0x5f1e34:id===18?0x64203b:0x91313e;
    P[j*w+x]=mix(t,c,.43+v*.23)
   }
  }
 }
 if(room.theme==='shrine'||room.theme==='court'||castle) sigil(w>>1,h>>1,castle?38:26);
 for(let k=0;k<N/(id===10?68:106);k++){
  let x=rnd(w),y=rnd(h);if(wall(x,y))continue;
  const c=P[x+y*w],l=mix(c,f[3],.85),d=mix(c,f[0],.64),r=1+rnd(4);
  if((id===10&&cloud(x,y*1.5,23,4)>.32)||id===12&&rnd(3)===0){
   let u=pick(id===10?[0x8a432e,0xa25627,0x75432c,0xbb6d31,0x6f5431]:[0x3b6972,0x53705e,0x3c6a61]);
   poly(d,x-2,y,x+r,y-2,x+2,y+1,x-2,y+2);
   ln(x-2,y,x+2,y-1,u);box(x-1,y-1,3,2,u);pt(x+1,y-1,mix(u,f[4],.7));
  }else if(has(1,3,12,15)){box(x,y,2*r,1,l);box(x-1,y+1,3,1,d);pt(x+6,y+1,l)}
  else if(id===8){box(x,y,r+2,1,l);box(x-1,y+1,r,1,mix(d,l,.65));pt(x+4,y-1,f[4])}
  else if(castle){box(x,y,r,1,mix(l,c,.5))}
  else{
   box(x,y,r+1,1,d);box(x+1,y-1,r,1,l);
   if(rnd(2))pt(x-2,y,d);
   if(darkRock&&rnd(8)===0){
    let m=mix(a[1],c,.58);path(d,x,y,x+5,y+2,x+4,y+5,x+9,y+7);
    ln(x+2,y+1,x+5,y+2,m);ln(x+4,y+5,x+6,y+6,m)
   }
  }
 }
 for(let y=0,j=0;y<h;y++)for(let x=0;x<w;x++,j++){
  if(wall(x,y))continue;
  let v=at(x>>4,y>>4);
  if(v==='~'){
   let q=cloud(x,y*4,9,29),t=hash(x,y,9);
   let col=hot?[0x651f2d,0xc43421,0xf3711a,0xffb339]:[0x0a2139,0x123656,0x195876,0x4d99a1];
   let edge=at((x-1)>>4,y>>4)!=='~'||at((x+1)>>4,y>>4)!=='~'||at(x>>4,(y-1)>>4)!=='~'||at(x>>4,(y+1)>>4)!=='~';
   P[j]=edge?ink:col[q>.79?3:q>.60?2:q>.25?1:0];if(!edge&&t%71===3)P[j]=col[3]
  }
  for(let d=1;d<=12;d+=2)if(wall(x-d,y-d)||wall(x,y-d)||wall(x-d,y)||(d<5&&(wall(x+d,y)||wall(x,y+d)))){
   P[j]=mix(P[j],ink,(13-d)*(.043+hash(x>>1,y>>2,4)%4*.003));break;
  }
 }
}

function rock(x,y,l,H,c=s){
 let L=x-floor(l*.5),R=L+l,T=y-H,q=1+rnd(3),m=x+rnd(8)-4;
 let k=T+round(H*.33),b=y-round(H*.23),t=L+round(l*.28),u=L+round(l*.66);
 poly(ink,L-1,k,t,T,u,T,R+1,k,R-1,y-2,m,y+2,L+1,y);
 poly(c[1],L,k,t,T+2,u,T+1,R-1,k,R-2,y-3,m,y,L+2,y-2);
 poly(c[2],L,k,t,T+1,u,T,m+q,k,m-2,b,L+2,y-2);
 poly(c[3],L,k,t,T+1,u,T,R-2,k,m+q,k+1,m-2,k+q,L+1,k+2);
 poly(c[4],L+1,k,t,T+1,u,T,t+2,T+2);
 ln(m+q,k+1,m-2,b,c[1]);ln(L+1,k+2,t+2,k+1,c[2]);
 if(H>16){ln(m+3,k+3,m+1,y-4,c[2]);ln(L+3,k+3,L+4,b-3,c[3]);ln(t,k+2,t+3,k+5,c[1]);pt(t+2,k+5,c[3])}
 if(id===8||id===7){
  let snow=id===8?[0x6390b1,0xb0d4da,0xeeefde]:[0x904c3a,0xbc7343,0xeaad62];
  poly(snow[0],L,k,t,T,u,T,R,k,x,k+4,L,k+2);
  poly(snow[1],L-1,k,t,T,u,T-1,R,k,x,k+2,L,k+1);
  path(snow[2],L+1,k-1,t,T,u,T-1,m,T+2);
  box(x+2,k+1,2,2+rnd(4),snow[0])
 }
}
function strata(x,y,W,H,c=s){
 let X=x+W,Y=y-H;
 box(x,Y,W,H,ink);
 for(let j=Y;j<y;){
  let ht=min(y-j,4+rnd(7)),b=j+ht,k=rnd(2);
  poly(c[k+1],x,j,X-2,j,X,b-2,X-3,b-1,x+1,b);
  poly(c[k+2],x,j,x+W*.65,j,x+W*.42,b,x+1,b-1);
  box(x+1,j,2+rnd(W-3),1,c[4]);box(x+1,j+2,2+rnd(W-3),1,c[2]);
  ln(x+3,j+2,x+4,b-1,c[1]);j=b
 }
}
function basalt(x,y,W,H){
 const T=y-H;
 poly(ink,x,T+2,x+W*.5,T-1,x+W,T+3,x+W-2,y,x+3,y-1);
 poly(s[1],x+1,T+3,x+W-2,T+4,x+W-3,y-1,x+1,y-2);
 poly(s[2],x+1,T+4,x+W*.56,T+5,x+W*.5,y-5,x+2,y-4);
 poly(s[3],x+1,T+2,x+W*.55,T,x+W-1,T+3,x+W*.56,T+5);
 ln(x+1,T+2,x+W*.55,T,s[4]);
 box(x+2,T+4,1,4+rnd(H-5),s[3]);pt(x+3,T+7,s[4]);
 if(hot){ln(x+W-2,T+4,x+W-3,y-3,0x883137);box(x+W-2,T+4,1,1+rnd(5),0xef5831)}
}
function shard(x,y,H,D,width=5,cl=a){
 const X=x+D,Y=y-H,b=Y+min(H*.34,10),l=x-width,r=x+width;
 poly(ink,l-1,y,X-width-1,b,X,Y-1,X+width+1,b,r+1,y-3,x,y+2);
 poly(cl[0],l,y-1,X-width,b,X,Y,X+width,b,r,y-3,x,y+1);
 poly(cl[1],l,y-1,X-width,b,X,Y,X+1,b+1,x,y);
 poly(cl[2],X,Y,X+width,b,X,b+2,X-width,b);
 ln(X,Y,X-width,b,cl[3]);ln(X-width,b,l,y-2,cl[2]);ln(X,b+2,x,y-4,cl[2]);
 if(H>18){ln(X+1,b+4,X+width-2,b+1,cl[1]);ln(x-2,y-5,x-width+1,y-1,cl[0])}
}
function spray(x,y,r,cl=leaf,fine=false){
 for(let j=0;j<r*2;j++){
  let u=x+rnd(2*r+1)-r,v=y+rnd(5)-2,vv=rnd(3);
  if(!fine&&rnd(6)===0){
   for(let i=0,n=5+rnd(12);i<n;i++){
    const px=u+round(sin(i/3));pt(px,v+i,cl[1]);
    if(i%2===0){let d=rnd(2)?-1:1;box(px+d,v+i,2,2,cl[rnd(3)+1]);pt(px+2*d,v+i,cl[4])}
   }
  }
  box(u,v+1,3,2,cl[0]);box(u,v,3,2,cl[1+vv]);box(u+1,v-1,2,1,cl[2+vv]);if(!rnd(8))pt(u+3,v,cl[5]||cl[4])
 }
}
function leaves(x,y,r,cl=s){
 for(let k=0;k<r*2;k++){
  const u=x+rnd(2*r)-r,t=y+rnd(r)-(r>>1),v=2+rnd(6);
  oval(u,t,v+1,v,cl[0]);oval(u,t-1,v,v-1,cl[1]);oval(u-1,t-2,v-1,max(1,v-3),cl[2+rnd(2)]);
  box(u-2,t-v,2+rnd(v),1,cl[4]);pt(u-v+1,t-3,cl[4]);
  grain(u,t-3,4,[cl[2],cl[3],cl[4],cl[2]],6)
 }
}
function reed(x,y,R=15,cl=leaf){
 for(let j=-4;j<=4;j++){
  let X=x+2*j,Y=y-4-rnd(R-3);
  poly(cl[0],x-4,y,X,Y-2,x+3,y);
  ln(x,y,X,Y,cl[1+rnd(2)]);ln(x+j,y-5,X-1,Y,cl[3]);pt(X-1,Y-1,cl[4]);
  if(j%3===0){box(X-1,Y-3,2,5,0x874342);box(X-1,Y-4,1,4,0xd6914c)}
 }
}
function pine(x,y,H){
 const c=[0x102138,0x163349,0x235268,0x5f98ac,0xbbe1e8,0xf6f7ee];
 box(x-2,y-H+6,5,H-6,c[0]);box(x-1,y-7,2,7,0x66525c);
 for(let i=4;i>=0;i--){
  const b=y-H+round(i*H/6),r=round((i+3)*H/25),t=b+round(H*.31);
  poly(c[0],x,b-1,x+r+1,t+2,x,t,x-r-1,t+2);
  poly(c[2],x,b,x+r,t,x,t-2,x-r,t);
  poly(c[1],x,b,x+r,t,x,t-2);
  for(let j=0;j<r;j++){
   let u=b+round((t-b)*j/(r+1))+rnd(3);
   box(x-j,u,2,3,c[4]);box(x-j-1,u+3,2,2+rnd(3),c[2]);box(x+j,u+4,2,1+rnd(3),c[1]);box(x+j,u,2,3,c[3]);pt(x-j,u,c[5]);
  }
 }
}
function coral(x,y,r,bright){
 const cl=bright?ramp('282345 853860 d85a72 ff9a8c ffd5b8'):ramp('0c224a 15567a 3288a6 67cdc9 c7ffef');
 function branch(x,y,t,l,b){
  let X=round(x+sin(t)*l),Y=round(y-cos(t)*l),n=b>1?2:1;
  for(let i=-n;i<n+1;i++)ln(x+i,y,X+i,Y,cl[i===-n?3:i===n?0:b>1?1:2]);
  if(b<=0){box(X-1,Y,2,2,cl[3]);pt(X,Y-1,cl[4]);return}
  branch(X,Y,t-.62,l*.74,b-1);branch(X,Y,t+.65,l*.66,b-1)
 }
 branch(x,y,.15,r*.37,2);branch(x-1,y-1,-1,r*.32,2);branch(x+1,y-1,.97,r*.3,2)
}
function mushroom(x,y,r){
 box(x-1,y-r,3,r,0x6d4940);box(x-1,y-r+2,1,r-2,0xffbc72);
 oval(x,y-r,r+1,round(r*.5)+1,0x3c1424);oval(x,y-r-1,r,round(r*.5),0xc73722);
 box(x-r,y-r,r*2,1,0xea7432);box(x-r+1,y-r+1,r*2-3,1,0xffac51);
 box(x-2,y-r-2,2,1,0xffe0a3);pt(x+2,y-r-1,0xffdaaa)
}
function root(x,y,X,Y,l,cl=brass){
 let k=10+rnd(9),seed=rnd(8),v=y;
 for(let j=0;j<=k;j++){
  const t=j/k,u=x+(X-x)*t+sin(t*7+seed)*5*sin(PI*t),b=y+(Y-y)*t+sin(t*8+seed)*6*sin(PI*t),r=max(1,round((1-t)*l));
  if(j)for(let d=r;d>=-r;d--){
   let col=d===r||d===-r?ink:d<0?cl[2]:cl[1];if(d===1-r)col=cl[3];ln(px+d*.6,v+d,u+d*.6,b+d,col)
  }
  var px=u;v=b;
 }
}
function falling(x,y,W,H,lava=false){
 falls.push({x,y,W,H,lava});
 const cl=lava?ramp('541628 a32b23 e94817 ff8823 ffe474 fff8b3'):ramp('133a5b 145e89 218ab5 3eb6d2 89e5ef dffffb');
 const t=y-H;
 oval(x,y-3,W+8,4,cl[0]);oval(x,y-4,W+4,3,cl[1]);
 for(let j=0;j<W;j++){
  const b=x+j-(W>>1),k=1+rnd(3),start=t+rnd(3),d=j===0?-1:j===W-1?1:0;
  ln(b,start,b+d,y-4,cl[k]);if(!rnd(3))box(b,start+rnd(H*.54),1,1+rnd(H*.38),cl[1+rnd(4)]);ln(b,start,b,start+2,cl[4]);
  let l=start+rnd(H-5);box(b,l,1,1+rnd(min(9,max(2,y-l-4))),cl[k+1]);
  box(b,y-7-rnd(3),1,4,cl[2+rnd(3)])
 }
 for(let j=0;j<24;j++){
  let dx=rnd(W*2)-W,t=y-3-rnd(6);
  box(x+dx,t,1+rnd(4),1,pick(cl.slice(2)));if(!rnd(3))pt(x+dx,t-rnd(7),cl[4])
 }
 for(let j=0;j<13;j++){let dx=rnd(W*3)-W*1.5;box(x+dx,y-rnd(4)-1,1+rnd(4),1,cl[1+rnd(3)])}ring(x,y-5,W+1,3,cl[3],0,0,PI);
 light(x,y-H*.52,W+18,H+10,cl[2],.31);light(x,y-4,W*3+7,16,cl[3],.24)
}
function fracture(x,y,X,Y,L,cl=a){
 const pts=[[x,y]];let n=max(3,floor(Math.hypot(x-X,y-Y)/7));
 for(let i=1;i<n;i++)pts.push([round(x+(X-x)*i/n)+rnd(10)-5,round(y+(Y-y)*i/n)+rnd(8)-4]);
 pts.push([X,Y]);
 for(let i=1;i<pts.length;i++){
  const [u,v]=pts[i-1],[r,t]=pts[i];
  for(let k=-L;k<=L;k++)ln(u+k,v,r+k,t,cl[k===0?3:abs(k)<L?2:0]);
  if(rnd(3)===0){let b=t-5-rnd(6),p=r+3+rnd(6);path(cl[1],r,t,p,b,p+rnd(8)-4,b-7)}
  if(!(i%2))light(r,t,16,18,cl[1],.38)
 }
}
function icicle(x,y,r,d=0){
 poly(ink,x-4,y,x+4,y,x+d,y+r+2);
 poly(s[3],x-3,y,x+3,y,x+d,y+r);
 ln(x-2,y,x+d,y+r-1,a[2]);ln(x,y+1,x+d,y+r-3,s[4]);pt(x+d,y+r,a[3])
}

function column(x,y,H,r=6,c=s,g=brass){
 const Y=y-H,L=x-r,W=2*r+1;
 box(L,Y,W,H,ink);box(L+1,Y,W-2,H-1,c[2]);box(L+1,Y+2,r-1,H-6,c[3]);
 box(L+2,Y+4,1,H-6,c[4]);box(x+1,Y+2,1,H-4,ink);box(x+2,Y+3,1,H-4,c[3]);
 band(L-2,Y,W+4,[ink,g[3],c[3],c[2],ink]);
 band(L-2,y-5,W+4,[g[2],ink,c[3],c[2],ink]);
 if(H>18){box(x-2,Y+5,1,H-11,c[1]);pt(x-3,Y+6,g[3]);box(L,y-8,W,1,g[2])}
}
function chain(x,y,Y,cl=iron){
 for(let b=y;b<Y;b+=5){ring(x,b,1,2,ink);box(x-1,b-1,1,3,cl[2]);pt(x,b-2,cl[4]);box(x,b+1,1,2,cl[1])}
}
function lamp(x,y,cl=brass){
 box(x-3,y-4,7,10,ink);box(x-4,y-4,9,2,cl[1]);box(x-2,y-5,5,1,cl[3]);
 box(x-2,y-2,5,6,cl[3]);box(x-1,y-2,3,5,cl[4]);box(x-1,y-1,2,3,cl[5]);
 box(x-3,y+4,7,1,cl[2]);box(x-1,y+5,3,1,cl[3]);pt(x,y+7,cl[4]);
 light(x,y,22,25,cl[3],.26);light(x,y,9,10,cl[4],.26)
}
function gear(x,y,r){
 for(let j=0;j<10;j++){let q=TAU*j/10;box(x+(r+1)*cos(q)-2,y+(r+1)*sin(q)-2,4,4,brass[1]);pt(x+(r+1)*cos(q),y+(r+1)*sin(q),brass[3])}
 oval(x,y,r+1,r+1,ink);oval(x,y,r,r,brass[1]);ring(x,y,r,r,brass[3],0,PI,TAU);
 oval(x,y,r-3,r-3,ink);
 for(let j=0;j<6;j++){let q=j*PI/3;ln(x,y,x+r*cos(q),y+r*sin(q),brass[2])}
 oval(x,y,3,3,brass[2]);oval(x,y,2,2,iron[1]);pt(x-1,y-1,brass[4])
}
function globe(x,y,r,cl=brass){
 oval(x,y,r,r,0x090f31);oval(x-1,y-1,r-2,r-2,0x12214b);
 oval(x-r*.22,y-r*.2,r*.63|0,r*.58|0,0x1c3865);
 for(let i=0;i<r+5;i++)pt(x+rnd(1.4*r)-.7*r,y+rnd(1.4*r)-.7*r,pick([a[1],a[2],cl[4]]));
 ring(x,y,r,r,cl[2]);ring(x,y,r-1,r-1,cl[4],0,2.7,5.4);
 ring(x,y,r-1,r*.38,0x6892a3,-1.15);
 ring(x,y,r+5,r*.31,cl[3],-.4);ring(x,y+1,r+5,r*.31,cl[1],-.4,0,PI);
 star(x,y,r>=10?4:2,cl[5]);pt(x,y,0xffffff);
 star(x+r-1,y-r*.66,2,cl[4]);light(x,y,r*2+6,r*2+6,0x258df8,.17)
}
function wings(x,y,size,cl=bone){
 for(let d of [-1,1])for(let k=4;k>=0;k--){
  let X=x+d*(.58*size+.39*size*(1-k/5)),Y=y-size*(.66-k*.18),b=y-4+k;
  poly(cl[1],x,b,X,Y,X-3*d,Y+4,x+d*6,b+5,x,b+2);
  poly(cl[3],x,b,X,Y,X-4*d,Y+4,x+6*d,b+2);
  ln(x+d*4,b,X,Y,cl[4])
 }
}
function eclipse(x,y,r,cl=a){
 glow(x,y,2*r+8,2*r+10,cl[1],.32);
 for(let k=0;k<28;k++){let b=k*TAU/28,l=r+2+rnd(6);ln(x+cos(b)*r,y+sin(b)*r,x+cos(b)*l,y+sin(b)*l,cl[1])}
 oval(x,y,r+1,r+1,cl[1]);oval(x,y,r,r,cl[2]);oval(x+1,y-1,r-1,r-1,0x180d2d);ring(x,y,r,r,cl[3],0,.7,2.25);star(x+r*.72,y+r*.65,3,cl[3])
}
function banner(x,y,W,H,cl,fray=false){
 let L=x-(W>>1);
 for(let j=0;j<W;j++){
  let n=Math.round(1.8*sin(9*j/W)),t=round(H-(fray?rnd(7):abs(W/2-j)*.74)),c=j===0||j===W-1?ink:j===2||j===W-3?brass[3]:cl[n<-1?1:n<1?2:3];
  box(L+j,y,1,t,c);pt(L+j,y+t,cl[0]);if(!fray)pt(L+j,y+t-2,brass[3])
 }
 band(L-2,y,W+4,[ink,brass[3],brass[1]]);
 star(x,y+floor(H*.47),min(4,W>>2),brass[4])
}
function crescent(x,y,r){
 oval(x,y,r,r,0xffe3a4);oval(x+3,y-2,r-1,r-1,0x182041);
 star(x+r*.7,y-r*.2,2,0xffffca);light(x,y,r*3,r*3,0xffebb3,.14)
}
function arch(x,y,r,H,kind){
 let k=y-H+r;
 oval(x,k,r+3,r+3,ink);box(x-r-3,k,2*r+7,y-k,ink);
 const col=kind===18?0x502049:kind===9?0xb75843:kind===13?0xb2291e:0x1e336b;
 oval(x,k,r,r,col);box(x-r,k,2*r+1,y-k,col);
 for(let j=k-r;j<y;j++){
  const dx=round(sqrt(max(0,r*r-max(k-j,0)**2)));
  box(x-dx,j,dx*2+1,1,mix(col,kind===13?0xffae2c:kind===9?0xffdd82:ink,(j-k+r)/(y-k+r)*.88))
 }
 if(kind===13){
  for(let i=0;i<r*4;i++){let u=x+rnd(r*2-3)-r+1,l=3+rnd(H-r+2);box(u,y-l,1,l,pick([0xf65014,0xffac28,0xdb390d]));pt(u,y-l-2,0xffda62)}
  glow(x,y-5,r+3,r+4,0xffcc41,.75)
 }
 if(kind===9)for(let i=0;i<3;i++){ring(x,k+8,r-1-3*i,r+5-3*i,i===2?0xffdb87:brass[1]);ring(x,k+9,r-1-3*i,r+5-3*i,brass[3])}
 for(let j=0;j<4;j++)ring(x,k,r+j,r+j,[brass[2],ink,s[3],s[1]][j],0,PI,TAU);
 for(let d of [-1,1])column(x+d*(r+2),y,y-k+4,3);
 if(kind===13){
  for(let j=-r+3;j<=r-3;j+=4)box(x+j,k-2,2,y-k+2,ink);
  band(x-r,k+6,2*r,[brass[3],iron[1],ink]);band(x-r,y-6,2*r,[iron[3],ink,iron[1]]);gear(x,y-9,6);light(x,y-7,28,18,0xfa4d16,.37)
 }else if(kind===9){
  for(let q of [-.6,0,.6])box(x+q*r,k-2,1,y-k+2,brass[1]);
  ring(x,k,r-3,r-3,brass[3]);
  for(let n=0;n<8;n++){let q=PI*n/4;ln(x,k,x+cos(q)*(r-3),k+sin(q)*(r-3),brass[1])}
  star(x,k,5,brass[5]);light(x,k,r*2,H,0xffb746,.27)
 }else{
  for(let j=0;j<20;j++)pt(x+rnd(r*1.45)-r*.7,k+rnd(H-r-2),a[2]);
  for(let j=-1;j<=1;j+=2)box(x+j*round(r*.6),k-5,1,y-k+3,s[2]);
  if(kind===18)eclipse(x,k+2,r-4);else globe(x,k+4,r-4)
 }
 box(x-r,y-3,2*r,1,brass[1])
}
function flagpole(x,y,H,cloth=false){
 let t=y-H;
 box(x-2,t,4,H,ink);box(x-1,t,2,H,brass[1]);box(x-1,t,1,H,brass[3]);
 for(let k=0;k<4;k++)box(x-2,t+5+k*6,4,1,brass[k%2+1]);
 if(cloth){
  for(let i=0;i<H*.7;i++){
   let b=sin(i*.34)*2;
   box(x+i,t+3+b,1,H*.3-rnd(4),i%9<4?0x9f2632:0x721d36);
   pt(x+i,t+b+3,0xe75d3a)
  }
  star(x+7,t+8,2,brass[3]);return
 }
 let L=H*.6;
 path(brass[2],x-L,t+4,x,t+2,x+L,t+3);
 for(let i=-floor(L);i<=L;i++){
  if(i===0||i===1)continue;
  let u=abs(i)/L,j=round(4+u*3),l=round(H*(.6-u*.21))-rnd(4);
  box(x+i,t+j,1,l,i%6===0?bone[2]:u>.7?bone[3]:bone[4]);pt(x+i,t+j,bone[5]);pt(x+i,t+j+l-1,bone[2]);
  if(i%3===1)box(x+i,t+j+l,1,2+rnd(4),bone[3])
 }
 for(let v=0;v<14;v++){let i=rnd(L*1.6)-L*.8;box(x+i,t+7+rnd(H*.2),1,2+rnd(H*.08),0xb3836a)}
 band(x-L+1,t+7,L*2-2,[0xb05041,0x863544]);box(x-1,t,2,H,brass[1]);path(0x432637,x-L,t+3,x-5,y,x+1,y-1,x+L,t+3);
 poly(0xd34638,x,t+2,x+13,t-1,x+9,t-3,x+17,t-6,x,t-3)
}
function coil(x,y,H){
 column(x,y,12,5,iron);
 box(x-2,y-H,5,H-9,ink);box(x-1,y-H,2,H-8,brass[3]);
 for(let b=10;b<H-3;b+=4)band(x-5,y-b,11,[brass[3],brass[1],iron[1]]);
 oval(x,y-H,4,4,ink);oval(x,y-H,3,3,a[1]);star(x,y-H,3,a[3]);
 light(x,y-H,18,17,a[1],.31)
}
function skull(x,y,r){
 const u=r>12?2:1;
 for(let d of [-1,1]){
  poly(bone[1],x+d*r*.55,y-r,x+d*(r+6),y-r-3*u,x+d*(r+8),y-r*2.2,x+d*(r+4),y-r*1.38,x+d*6,y-r*1.2);
  path(bone[4],x+d*(r+8),y-r*2.2,x+d*(r+4),y-r*1.4,x+d*5,y-r*1.2)
 }
 oval(x,y-r,r+1,r,ink);oval(x,y-r-1,r,r-1,bone[2]);oval(x-1,y-r-2,r-2,r-3,bone[3]);
 box(x-r*.55,y-r*.52,1.12*r,r*.64,bone[3]);box(x-2,y-r*.49,3,u+2,ink);
 for(let d of [-1,1]){
  let X=x+d*r*.45;oval(X,y-r+1,round(r*.32),round(r*.25),ink);pt(X-d,y-r+2,0xff6939);
  poly(bone[4],X-2,y-1,X+2,y-1,X-d,y+u*3);
  ln(x+2*d,y-r,X+3*d,y-r*1.2,bone[4])
 }
 path(bone[1],x-2,y-2*r,x+1,y-1.6*r,x-1,y-1.45*r);
 for(let d=-1;d<=1;d++)box(x+d*3,y-1,1,3,ink)
}
function bones(x,y){
 const cl=[0x53313c,0x91605b,0xb18060,0xdeb483,0xffffcc];
 rock(x-3,y+1,15,6);
 path(cl[0],x-9,y-3,x-7,y-8,x+7,y-11);
 for(let i=0;i<4;i++){
  const u=x-5+i*3,l=4+(i%3);
  let H=4+rnd(7);
  for(let t=0;t<3;t++)path(cl[t+1],u+t,y-2,u+t-2,y-H,u+t,y-H-4,u+t+l,y-H-5);
  pt(u,y-H-3,cl[4]);pt(u+2,y-H-4,cl[4]);
 }
 for(let j=-2;j<=2;j++){oval(x+3*j,y-3,2,2,cl[0]);box(x+3*j-1,y-5,2,3,cl[2]);pt(x+3*j-1,y-5,cl[3])}
}

// Backdrop, the lit cut face, silhouettes and individual features.
function drawWalls(){
 const sky=has(5,12,15,17,19),stars=has(6,11,12,16,17,18,19);
 P.fill(ink);
 if(castle||id===13){
  for(let y=-6;y<h;y+=8)for(let x=(y+6)%16?-9:-1;x<w;x+=18){
   let c=mix(s[1],s[2],rnd(7)*.10);
   box(x,y+1,17,7,c);box(x+1,y+1,15,1,mix(c,s[3],.45));
   box(x+2,y+3,3+rnd(11),1,s[1]);pt(x+1,y+4,s[3])
  }
 }else if(!sky){
  for(let y=4;y<h+20;y+=11)for(let x=-2;x<w+18;x+=11+rnd(9)){
   if(id===7||id===11)strata(x,y+4,24,19);
   else if(id===2)basalt(x,y+3,16+rnd(5),23+rnd(14));
   else if(id===10)leaves(x,y,12);
   else rock(x,y+rnd(4),15+rnd(22),17+rnd(11));
  }
 }
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
  if(!wall(x,y))continue;
  let t=cloud(x,y*1.25,27,4);
  if(sky){
   let r=cloud(x,y*2,23,45)*.5+t*.5;
   P[i]=mix(ink,s[3],min(.85,r*(id===5?1.35:.92)));
   if(id===15&&((x+y*.44)%61<8||(x+y*.47)%95<12))P[i]=mix(P[i],0x2b80a6,.21);
   if(id===12&&cloud(x,y*6,29,88)>.78)P[i]=s[3]
  }else P[i]=mix(P[i],ink,(id===10?.11:.34)+.48*t)
 }
 if(id===5||id===17){
  for(let j=7;j<h+40;j+=31)for(let x=rnd(30)-15;x<w+14;x+=13+rnd(25)){
   let y=j+rnd(12),r=10+rnd(9),c=id===5?ramp('304757 4b6578 698392 839eaa a6b9bb'):ramp('191937 343666 4a5082 676e9b 999ec1');
   for(let k=0;k<3;k++){oval(x,y+k*3,r+3*k,round(r*.52),c[3-k]);if(k===0)ring(x,y,r,round(r*.52),c[4],0,PI,PI*1.58)}
  }
 }
 if(stars||id===15){
  for(let j=0;j<N/(id===19?48:100);j++){
   const x=rnd(w),y=rnd(h);if(!wall(x,y))continue;
   if(!rnd(17))star(x,y,1+rnd(2),pick([a[2],s[4]]));else pt(x,y,pick([s[2],s[4],a[1]]))
  }
 }
 if(id===19)for(let k=0;k<8;k++){
  let x=rnd(w),y=rnd(h);for(let j=0;j<5;j++){let X=x+rnd(18)+5,Y=y-14+rnd(29);ln(x,y,X,Y,s[2]);star(x,y,1,brass[4]);x=X;y=Y}
 }
 if(id===11||id===16)for(let x=18;x<w;x+=38+rnd(58)){
  fracture(x,-3,x+22,62,1);fracture(x+5,h-1,x-24,h-37,1);
 }
 if(id===4||id===10)for(let j=0;j<75;j++){
  let x=rnd(w),y=rnd(h);
  if(wall(x,y))root(x,y,x-34+rnd(68),y+23+rnd(29),4,id===4?brass:s)
 }
 // The sides remain inset from every opening.
 for(let y=0;y<h;y+=16)for(let x=0;x<w;x+=16){
  if(!wall(x,y))continue;
  let r=!wall(x-1,y),l=!wall(x+16,y),b=!wall(x,y-1);
  if(!(r||l||b))continue;
  let u=x+(r?3:12);
  if(castle){
   if(b){band(x,y,16,[s[4],s[2],ink,s[3],s[2],s[2],s[1],ink]);box(x+7,y,1,7,ink)}
   if(r||l){
    let X=r?x+6:x+10;
    box(X-5,y,11,16,s[1]);box(X-3,y,7,16,s[2]);box(X-2,y,1,16,s[4]);box(X+2,y,1,16,ink);
    if(!rnd(2))band(X-6,y,13,[ink,s[3],s[2],ink]);
    if(id===20&&rnd(3)!==0)coins(X,y+10,7);
    if(id===21&&rnd(2))strata(X-6,y+13,13,10)
   }
  }else{
   if(b)for(let j=-1;j<2;j++){
    let X=x+8+j*7,Y=y+11+rnd(6);
    if(has(2,13))basalt(X-5,Y,13,13+rnd(8));else if(id===10)leaves(X,Y-6,9);
    else if(id===12)reed(X,Y,11);else if(id===6)shard(X,Y,12+rnd(10),rnd(9)-4,5,[s[1],s[2],s[3],s[4]]);
    else rock(X,Y,12+rnd(13),14+rnd(6))
   }
   if(r||l){
    if(id===10)leaves(u,y+4,13);
    else if(has(11,7))strata(u-6,y+17,15,19);
    else if(has(2,13))basalt(u-6,y+18,13,20+rnd(6));
    else if(id!==12){rock(u,y+6,17,19);rock(u-1,y+16,13,13)}
   }
   let X=b?x+6:u;
   if(id===1&&rnd(3)===0)spray(X,y+5,4,[ink,s[2],s[3],s[4],a[1],a[2]]);
   if(id===3)spray(X,y+3,5,leaf);
   if(id===4&&rnd(2))root(X,y-6,X+(b?23:r?7:-7),y+14,3);
   if(id===6&&rnd(3)===0)shard(X,y+15,20,rnd(9)-4,4,[s[1],s[2],s[4],a[2]]);
   if(id===8&&rnd(3)===0)pine(X,y+14,16+rnd(13));
   if(id===10&&rnd(5)===0)mushroom(X,y+11,4);
   if(id===12){if(!b||rnd(3)===0)reed(X,y+11,14);lily(X,y+9)}
   if(id===14&&rnd(3)===0)for(let i=0;i<3;i++)ln(X-5+i*3,y+3,X-8+i*3,y+10,0xc77151);
   if(id===15&&rnd(2))coral(X,y+11,11+rnd(8),!rnd(3));
   if(hot&&!rnd(3)){box(X,y,1,5+rnd(8),a[1]);light(X,y+5,14,19,a[1],.31)}
  }
 }
 for(const {l,r,y} of runs)face(l,r,y);
 // Avoid bright decorations bleeding onto the first and last ground rows.
 // Exploit continuous masses of rock, including the lower corners of a room.
 let areas=[];
 for(let ty=0;ty<room.h;ty++)for(let tx=0;tx<room.w;tx++){
  if(at(tx,ty)!=='#')continue;
  let W=0;while(tx+W<room.w&&at(tx+W,ty)==='#'&&W<9)W++;
  for(let j=0;j<5&&ty+j<room.h;j++){
   let v=0;while(v<W&&at(tx+v,ty+j)==='#')v++;W=v;
   if(W<3)break;
   if(j>0)areas.push({x:16*tx,y:16*ty,W:W*16,H:(j+1)*16,score:W*(j+1)+(ty<(room.h>>1)?7:0)})
  }
 }
 let chosen=[];
 for(let b of areas.sort((u,v)=>v.score-u.score)){
  if(chosen.some(o=>o.x<b.x+b.W+16&&o.x+o.W+16>b.x&&o.y<b.y+b.H+16&&o.y+o.H+16>b.y))continue;
  if(chosen.length>2)break;
  landmark(b.x,b.y,b.W,b.H,chosen.length);chosen.push(b);
  if(has(1,2,3,5,6,7,10,11,14,15,16)){
   for(let u=1;u<b.W;u+=7+rnd(9)){
    let X=b.x+u,Y=b.y+b.H+1;
    if(id===15){coral(X,Y-3,11,rnd(3)===0);continue}
    if(id===10){spray(X,Y-5,4,s,true);continue}
    if(id===1||id===2){if(abs(u-b.W/2)<18)continue}
    rock(X,Y,11+rnd(10),5+rnd(6));
    if(id===1||id===3)spray(X,Y-6,6,leaf,true)
   }
  }
 }
}
function lily(x,y){
 oval(x,y,5,2,0x102637);oval(x,y-1,4,2,0x296259);box(x-2,y-3,4,1,0x549166);
 if(!rnd(4)){box(x-1,y-4,3,2,0xbe728b);pt(x,y-5,0xffdb9a)}
}
function coins(x,y,R){
 for(let j=0;j<R*3;j++){let u=rnd(R*2)-R,v=y+floor(rnd(5)-.5*(R-abs(u)));
  box(x+u-1,v,4,2,brass[1]);box(x+u-1,v,3,1,brass[3+rnd(2)]);if(!rnd(6))pt(x+u,v,brass[5])}
}
function face(L,R,y){
 const W=R-L;
 if(castle||id===13){
  for(let x=L;x<R;x+=16){
   box(x,y-16,16,16,ink);
   for(let k=0;k<2;k++)band(x+k*8,y-13,7,[s[3],s[2],s[2],s[2],s[1],s[1],s[1],s[1]]);
   band(x,y-16,16,[s[3],s[2],ink]);band(x,y-5,16,[ink,s[3],s[2],s[1],ink]);
   if(id===13)for(let j=1;j<5;j++){box(x+3*j-1,y-11,2,5,a[0]);box(x+3*j-1,y-9,1,3,a[2])}
  }
  for(let x=L+6,n=0;x<R;x+=id===13?48:64,n++){
   column(x,y,16,4);if(x+25>=R)continue;
   if(id===13){gear(x+17,y-9,6);light(x+27,y-6,30,18,a[1],.36)}
   if(id===9){banner(x+18,y-16,13,14,[0x382337,0x592749,0x8c3352,0xbd5546]);lamp(x+36,y-9)}
   if(id===17){if(x+48<R)coil(x+32,y,13);box(x+17,y-5,22,1,a[1]);light(x+32,y-6,28,21,a[1],.19)}
   if(id===18){wings(x+24,y-6,15,[ink,s[1],s[3],s[4],0xe89d72]);eclipse(x+24,y-9,4)}
   if(id===19){globe(x+19,y-8,5);if(x+42<R)star(x+38,y-9,3,brass[4])}
   if(id===20){coins(x+24,y-6,12);lamp(x,y-9)}
   if(id===21){strata(x+13,y-2,24,12);banner(x+22,y-16,10,14,[ink,0x5e2934,0x973039,0xcf5032],true)}
  }
  return
 }
 let cl=[ink,s[1],s[2],s[3],s[4],a[2]];
 for(let x=L-1;x<R+5;x+=8+rnd(7)){
  let T=12+rnd(7);
  if(id===2)basalt(x-7,y,17,T);
  else if(id===6)shard(x,y,T+2,rnd(11)-5,8,[s[1],s[2],s[3],s[4]]);
  else if(id===7||id===11)strata(x-5,y,21,T);
  else if(id===10){leaves(x,y-11,12);rock(x,y,15,7)}
  else if(id!==12)rock(x,y+1,17+rnd(11),T);
  if(id===1||id===3)icicle(x,y-T,5+rnd(6),-1);
  if(id===3)spray(x,y-9,6,leaf,true);
  if(id===4){root(x-6,y-11,x+12,y-6,3);if(rnd(4)===0)root(x,y-14,x-8,y-2,2)}
  if(id===7)box(x,y-1,12,1,f[3]);
  if(id===8){icicle(x,y-12,9+rnd(4));icicle(x+5,y-13,6);box(x-3,y-15,12,3,0xb5dae8)}
  if(id===12){box(x-5,y-2,18,2,0x172d34);reed(x,y-3,12);if(!rnd(2))lily(x+4,y-3)}
  if(id===15){coral(x,y-3,11,!rnd(4));icicle(x-6,y-16,6+rnd(4))}
 }
 for(let x=L+8+rnd(12);x<R-5;x+=36+rnd(39)){
  switch(id){
  case 1:falling(x,y+2,6+rnd(8),19);break;
  case 2:falling(x,y+1,5+rnd(5),19,true);break;
  case 3:icicle(x,y-18,13);oval(x,y-2,4,1,a[0]);pt(x,y-4,a[2]);light(x,y-5,29,20,0x43d486,.21);break;
  case 4:gear(x,y-8,6);break;
  case 5:path(0x331e28,x-6,y-7,x+13,y-3,x+37,y-8);box(x,y-15,2,15,0x644144);poly(bone[4],x+2,y-13,x+19,y-10,x+9,y-4,x+2,y-11);break;
  case 6:shard(x,y-2,17,-4,4,[0x221a4e,0x533385,0x9259cd,0xc789ec]);light(x,y-8,23,20,a[1],.2);break;
  case 7:column(x,y,16,5);box(x-3,y-9,7,3,0x79302a);pt(x,y-8,brass[4]);break;
  case 8:pine(x,y,18);break;
  case 10:mushroom(x,y-2,5);mushroom(x+6,y-1,3);light(x,y-5,19,17,0xe95f21,.22);break;
  case 11:fracture(x-5,y-19,x+8,y-2,1);break;
  case 12:for(let j=0;j<4;j++)pt(x+rnd(12),y-4-rnd(10),a[2]);light(x,y-7,24,15,a[1],.2);break;
  case 14:if(!rnd(5))bones(x,y-2);else for(let j=-1;j<=1;j++){ln(x+j*5+4,y-14,x+j*5-4,y-3,a[0]);ln(x+j*5+5,y-14,x+j*5-3,y-3,a[2])}break;
  case 15:coral(x,y-3,16,true);break;
  case 16:fracture(x,y-22,x+8,y-2,1);break;
  }
 }
}

// Set pieces are fitted to rectangles composed solely of impassable tiles.
function landmark(L,T,W,H,which){
 let x=L+(W>>1),y=T+H-2,r=min(H/2-4,W/4-1,22),Y=T+floor(H/2)-1;
 if(which>0){secondary(x,y,W,H);return}
 if(id===1||id===2){
  for(let j=0;j<2;j++){
   let b=y-H*.28-j*H*.32;
   for(let i=0;i<W;i+=12)rock(L+i,b+rnd(5),22,18+rnd(8))
  }
  oval(x,y-4,W*.46|0,6,ink);oval(x,y-5,W*.42|0,5,a[0]);
  for(let j=-1;j<=1;j++){
   let u=x+j*floor(W*.24);
   if(j===0||W>60)falling(u,y-1,j===0?floor(W*.16):7,j===0?H-3:H*.62,id===2);
   if(j)rock(u+8*j,y,17,10)
  }
  if(id===1){
   for(let i=0;i<W;i+=10){if(abs(x-L-i)>12)spray(L+i,T+3,6,[s[0],s[1],s[2],0x21817b,0x43acab,0x92d5c5]);}
   for(let j=0;j<7;j++)icicle(L+3+rnd(W-7),T,4+rnd(H/3|0))
  }else{
   for(let d of [-1,1])for(let j=0;j<3;j++)basalt(x+d*(W/2-j*6-3)-5,y-2,11,H/3+4+rnd(H*.4));
   for(let i=0;i<14;i++){let u=L+rnd(W),t=y-7-rnd(H-8);box(u,t,1,2,pick([a[1],a[2],a[2],a[3]]))}
  }
 }
 if(id===3){
  glow(x,Y,W/2,H/2,0x20caa5,.35);
  for(let j=0;j<W-4;j+=6){let u=L+3+j,h=5+rnd(H*.55);
   icicle(u,T,h,1);if(j%4===0){pt(u+1,T+h+5,0xaafcdf);oval(u,y-3,6,1,s[3]);box(u-1,y-4,4,1,a[2])}
  }
  for(let j=0;j<3;j++){let u=x+(j-1)*14;shard(u,y-2,13+rnd(H*.38),(j-1)*6,5);spray(u,y-1,7,leaf,true)}
  for(let j=0;j<W;j+=12)spray(L+j,T+2,8,leaf);
  light(x,y-7,40,24,a[1],.27)
 }
 if(id===10){
  for(let j=0;j<W-5;j+=7)leaves(L+j,Y,8);
  light(x,Y,40,34,0xe86d12,.14)
 }
 if(id===4||id===10){
  for(let k=-1;k<=1;k++){
   let X=x+k*W*.32;
   for(let j=-2;j<=2;j++)root(X+j*4,T-9,X+j*11,y-1,6,id===4?brass:s);
   for(let j=0;j<2;j++)root(X,T-3,X+(-1)**j*23,T+H*.64,3,id===4?brass:s);
   if(id===10){leaves(X,T+5,19);leaves(X-7,T+8,11);leaves(X-6,T+17,11);mushroom(X,y-1,6);mushroom(X+6,y,4);light(X,y,25,26,0xd9651f,.28)}
   else {gear(X,y-10,7);root(X+9,T,X-20,y-2,3,iron)}
  }
  if(id===4){chain(x,T,Y-4);lamp(x,Y);light(x,Y,45,38,brass[3],.14)}
 }
 if(id===5){
  const t=min(52,H-4);
  for(let b of [L,L+W]){path(ink,b,T+2,x,Y+5,x,y);path(0xab754b,b,T+4,x,Y+6)}
  for(let j=0;j<18;j++){let v=Y+rnd(H*.42),u=L+rnd(W);box(u,v,6+rnd(14),1,0x9db1af)}
  flagpole(x,y,t);
  for(let j=-4;j<=4;j++)rock(x+11*j,y+2+rnd(4),19,10+rnd(6));
  for(let j=0;j<5;j++){const X=L+8+rnd(W-18),v=T+4+rnd(H*.6);path(0xcee1da,X-3,v-1,X,v+1,X+2,v-1,X+4,v-1)}
 }
 if(id===6){
  let cl=ramp('241748 493078 815cbe cc9aff');
  for(let j=-3;j<=3;j++){let t=4+rnd(H-16);shard(x+j*W*.118,y,t+10,3*j,6,[s[1],s[2],s[4],a[1]])}
  for(let j of [-1,1,0]){let u=x+j*W*.15;shard(u,y-2,j?H*.67:H-5,j*11-2,j?6:8,cl);if(j===0)star(u-3,T+7,3,0xfae3ff)}
  for(let j=0;j<6;j++)rock(L+rnd(W),y+1,19,9);light(x,Y,38,48,a[1],.28)
 }
 if(id===7){
  for(let j=0;j<6;j++)strata(L+j*W/6,y,W/6+2,H);
  for(let j=-1;j<=1;j++)column(x+j*(W/2-8),y,H-1,7);
  let b=Y-4;wings(x,b,min(28,W*.42),brass);oval(x,b,7,7,brass[1]);oval(x,b,5,5,0xb4342c);star(x,b,4,brass[4]);
  for(let j=-1;j<=1;j++)rock(x+j*W/3,y+2,W*.44,14)
 }
 if(id===8){
  for(let j=0;j<9;j++){let X=L+5+rnd(W-10);pine(X,y-4,14+rnd(H-10))}
  pine(x,y,H);for(let i=0;i<W;i+=12)rock(L+i,y+1,18,11+rnd(5))
 }
 if(id===9||id===18||id===19||id===13){
  let M=min(18,round((H-9)*.46),floor((W-14)/2));
  for(let j of [-1,1])if(W>=85){
   let u=x+j*(M+18);
   if(id===13){
    box(u-5,T,11,H,iron[1]);box(u-3,T,3,H,brass[2]);box(u-3,T,1,H,brass[3]);
    for(let k=0;k<H;k+=12)band(u-7,y-k-4,15,[brass[2],iron[2],ink]);gear(u,Y,10);
   }else{
    let colors=id===9?[ink,0x7b2d42,0xb73e42,0xd95a46]:id===19?[ink,0x183962,0x275396,0x3379af]:[ink,0x641f3c,0x8e1d43,0xb82b4a];
    banner(u,T+1,15,H*.86,colors,id===18)
   }
  }
  arch(x,y,M,H-5,id);
  if(id===9||id===18)wings(x,y-5,M+5,id===9?brass:[ink,s[2],s[3],s[4],0xc57d78]);
  if(id===19){for(let j of [-1,1]){let X=x+j*(M+3);chain(X,T,y-10);lamp(X,y-12)}}
 }
 if(id===11){
  for(let j=0;j<7;j++)strata(L+j*W/7,y,W/7+3,H);
  for(let j=0;j<2;j++){let X=L+rnd(W*.55);fracture(X,T,X+W*.39,y-5,2);}
  for(let j=0;j<4;j++){let u=x-16+j*11;shard(u,y-2,11+rnd(H/3),(j-2)*4,5,[s[2],s[3],a[1],a[3]])}
 }
 if(id===12){
  let b=T+min(H*.4,25),r=min(11,H/5|0);
  crescent(x,b,r);box(x-21,b+r+4,56,1,s[3]);
  for(let i=0;i<24;i++){let u=x-7+rnd(14),v=round(b+r+rnd(H*.36));box(u,v,1+rnd(8),1,pick([a[1],s[3],a[2]]))}
  for(let j of [-1,1]){reed(x+j*W*.32,y-2,H/2|0);lily(x+j*13,y-4);spray(x+j*W*.36,T+2,9,[ink,s[1],s[2],0x225c57,0x347c60,0x83ad62])}
 }
 if(id===14){
  for(let j of [-1,1]){bones(x+j*W*.29,y-6);root(x+j*4,y-10,x+j*W*.35,T+9,3,bone)}
  skull(x,y-6,min(17,floor((H-6)/2.3)));
  for(let j=-1;j<=1;j++)path(a[1],x+5*j-10,T+4,x+5*j-15,T+11,x+5*j-17,Y);
  light(x,y-10,27,17,a[0],.17)
 }
 if(id===15){
  for(let j=0;j<6;j++){let X=L+rnd(W),b=T+rnd(H*.56);
   poly(0x0c2550,X-5,b,X,b-2,X+5,b+1,X,b+2,X-5,b-1,X-8,b+2,X-8,b-3);pt(X+2,b,a[1])}
  for(let j=-2;j<=2;j++){coral(x+j*W*.18,y-2,13+rnd(H*.5),j%2===0);icicle(x+j*W*.19,T,9+rnd(H*.28))}
  for(let i=0;i<12;i++){let r=1+rnd(3);ring(L+rnd(W),T+rnd(H),r,r,a[2],0,2.9,5.5)}
 }
 if(id===17){
  for(let d of [-1,1]){const u=x+d*(W*.33);
   for(let k=0;k<2;k++)path(brass[1+k],u,Y+7+k,x+d*19,Y+11+k,x,Y+k);
   column(u,y,13,7,iron)
  }
 }
 if(id===16||id===17){
  let X=x+8;
  fracture(X,T-3,x-8,y-9,2);
  if(id===16){for(let j of [-1,1])shard(x+j*11,y,round(H*.51),j*13,5);light(x,Y,33,38,a[1],.3)}
  else{for(let j of [-1,1])coil(x+j*W*.34,y,round(H*.49));coil(x,y,round(H*.71));fracture(x,T,x,y-H*.71,1)}
 }
}
function secondary(x,y,W,H){
 let Y=y-H/2,l=x-W/2;
 if(castle){
  for(let j=-1;j<=1;j++){
   let X=x+j*24;
   if(id===17){column(X,y,min(25,H-2),6,iron);chain(X,Y,y-6);continue}
   column(X,y,H-1,5);
   if(j!==1){let u=X+12;chain(u,y-H,Y-6);lamp(u,Y-2,id===19?[ink,s[1],s[2],a[1],a[2],a[3]]:brass)}
  }
  return
 }
 switch(id){
  case 1:case 2:case 3:falling(x,y,7,H*.73,id===2);break;
  case 4:case 10:for(let j=-2;j<3;j++)root(x+3*j,y-H,x+12*j,y,6,id===10?s:brass);break;
  case 5:for(let j=0;j<4;j++)path(bone[5],x+8*j-14,Y-2+j,x+8*j-11,Y+j,x+8*j-8,Y-3+j);break;
  case 6:case 11:case 16:for(let j of [-1,1])shard(x+6*j,y,H*.55,j*7,5,[s[1],s[2],s[4],a[1]]);break;
  case 7:case 14:for(let j=-1;j<2;j++)strata(x-9+j*18,y-6,20,H*.67);if(id===14)bones(x,y-6);break;
  case 8:pine(x,y,H-2);break;
  case 12:for(let i=4;i<W;i+=9){reed(l+i,y,17);lily(l+i,Y+rnd(12))}break;
  case 13:for(let j of [-1,1]){chain(x+j*12,y-H,y);gear(x+j*12,Y,10)}break;
  case 15:for(let j=-2;j<=2;j++)coral(x+j*10,y,H*.56,j%2===0);break;
 }
}

function torch(x,y,cl=brass){
 box(x-5,y-5,11,6,ink);box(x-4,y-4,9,3,cl[1]);box(x-3,y-4,6,1,cl[3]);box(x-2,y-11,5,7,ink);
 box(x-1,y-11,2,7,cl[2]);poly(ink,x-7,y-14,x+8,y-14,x+4,y-8,x-3,y-8);
 band(x-5,y-13,11,[cl[2],cl[1],cl[2]]);box(x-6,y-14,13,1,cl[4]);
 poly(cl[1],x-5,y-13,x-6,y-21,x-3,y-18,x+1,y-25,x+3,y-18,x+5,y-21,x+5,y-14);
 poly(cl[3],x-4,y-14,x-3,y-19,x-2,y-17,x+1,y-22,x+2,y-16,x+4,y-18,x+3,y-14);
 oval(x,y-16,2,2,cl[5]);pt(x+4,y-24,cl[3]);light(x,y-14,27,28,cl[3],.26);light(x,y-14,11,11,cl[4],.24)
}
function object(k,x,y){
 const cl=[ink,s[2],a[0],a[1],a[2],a[3]],glint=hot||has(7,10,13,14,18,21)?[ink,0xa23b26,0xd86920,0xff8a30,0xffdc6b,0xfff3b4]:cl;
 if(id===21){
  oval(x,y-4,16,6,ink);oval(x,y-6,15,5,s[3]);oval(x,y-7,12,4,s[1]);ring(x,y-7,12,4,brass[3]);
  flagpole(x-5,y-9,27,true);shield(x+3,y-12,9);light(x,y-8,32,28,0xf65a24,.21);return
 }
 if(k==='F'){
  if(id===17){coil(x,y,24);return}
  if(id===19||id===18){column(x,y,12,5);if(id===19)globe(x,y-18,7);else eclipse(x,y-18,6);return}
  if(has(9,7,4)){column(x,y,15,5);lamp(x,y-20);return}
  if(has(12,10,15)){reed(x,y,11);box(x,y-19,2,18,ink);lamp(x,y-18,id===10?brass:cl);return}
  torch(x,y,glint);return
 }
 if(k==='O'){
  if(id===10){root(x-6,y-17,x+7,y,6,s);mushroom(x-4,y-9,5);mushroom(x+5,y,4);return}
  if(id===14){skull(x,y-3,7);return}
  if(id===5||id===21){flagpole(x,y,23,true);return}
  if(id===12){reed(x,y,20);lily(x,y);return}
  if(id===13){column(x,y,19,5,iron);gear(x,y-13,6);return}
  if(id===8){pine(x,y,25);return}
  if(id===15){rock(x,y,17,12);coral(x,y-5,20,true);return}
  if(id===2){basalt(x-8,y,15,22);basalt(x+1,y,10,11);pt(x+5,y-11,a[2]);return}
  if(id===6){shard(x,y-1,23,-4,7,[s[1],s[2],s[4],a[2]]);return}
  column(x,y,22,5,id===7?s:[ink,s[1],s[2],s[3],s[4]]);
  if(id===4)root(x-4,y-24,x+5,y,3);
  if(has(3,1))spray(x-1,y-20,5,leaf);
  if(id===19||id===9)star(x,y-11,3,brass[3]);
  if(id===18)banner(x,y-21,10,16,[ink,0x551d39,0x853343,0xb33545],true);
  if(id===11||id===16)path(a[2],x-3,y-18,x,y-15,x-2,y-11,x+3,y-7);
  return
 }
 if(k==='C'){
  if(id===19){column(x,y,10,5);globe(x,y-15,7);return}
  if(id===13||id===4||id===17){rock(x,y,19,9);gear(x,y-10,6);if(id===13)light(x,y-6,18,17,a[2],.32);return}
  if(id===14){bones(x,y);return}
  if(id===10){mushroom(x,y,9);mushroom(x+6,y,4);light(x,y,24,19,0xff7d22,.2);return}
  if(id===5){flagpole(x,y,22);return}
  if(id===9||id===18){column(x,y,11,6);wings(x,y-14,12,id===9?brass:bone);if(id===18)eclipse(x,y-14,4);else star(x,y-15,4,brass[4]);return}
  shard(x-3,y,14,-4,4,[s[1],s[3],s[4],a[2]]);shard(x+4,y-1,13,4,4);
  shard(x,y-2,19,2,5);rock(x-4,y+1,9,6);light(x,y-8,19,19,a[1],.2);return
 }
 rock(x,y,15,9);
 switch(id){
  case 1:case 3:case 12:reed(x,y,16);spray(x,y-2,6,leaf,true);if(id===12)lily(x+2,y);break;
  case 2:case 13:basalt(x-6,y,11,14);box(x+4,y-11,1,6,a[1]);light(x,y-7,19,17,a[1],.32);break;
  case 4:root(x-9,y,x+5,y-15,4);root(x+5,y,x-4,y-20,3);break;
  case 6:case 16:for(let j of [-1,1,0])shard(x+j*4,y-1,12+rnd(7),j*6,4,[s[1],s[3],s[4],a[2]]);break;
  case 7:case 5:reed(x,y-1,15,[ink,s[1],s[3],f[3],f[4]]);break;
  case 8:pine(x,y,21);break;
  case 9:case 17:for(let j=-2;j<=2;j++){let u=x+j*4,Y=y-13+abs(j)*3;ln(x,y,u,Y,brass[2]);oval(u,Y,4,4,s[1]);oval(u,Y-1,3,3,0xb5adad);oval(u-1,Y-2,2,2,0xffedd3)}break;
  case 10:leaves(x,y-11,8);mushroom(x-3,y,4);break;
  case 14:for(let d of [-1,1]){ln(x-6,y-6+d*4,x+6,y-6-d*4,bone[3]);oval(x-6,y-6+d*4,2,2,bone[3])}break;
  case 15:coral(x,y-1,19,true);break;
  case 18:case 19:column(x,y,14,4);star(x,y-14,4,a[2]);break;
  default:rock(x+2,y-5,13,12);rock(x-6,y,9,8)
 }
}
function shield(x,y,r){
 for(let j=0;j<4;j++){
  let u=r-j;poly([ink,brass[3],brass[1],0x7a2536][j],x-u,y-u,x+u+1,y-u,x+u,y+2,x,y+u+2,x-u,y+2)
 }
 star(x,y-1,4,brass[4])
}
function special(){
 const X=w>>1;
 for(let j=0;j<270;j++){
  let u=rnd(w-40)+20,v=20+rnd(h-45);
  if(id===21){
   box(u,v,2+rnd(3),1,s[1]);box(u,v-1,2,1,f[3]);
   if(!rnd(35)){path(f[0],u,v,u+4,v-3,u+11,v-4,u+16,v-9);ln(u+6,v-3,u+3,v-7,f[0])}
  }else if(!rnd(3)&&abs(u-X)>36){pt(u,v,0x977452);pt(u+1,v,0x66454b)}
 }
 // Painted relief on the upper ledge. Leave the stair square entirely clear.
 const ca=id===20?brass:bone;
 for(let i=0;i<10;i++)box(X-42,15+i,85,1,mix(ink,f[2],i/11));
 band(X-41,4,83,[ink,ca[3],ca[1],ink,s[2],s[1],s[1],ca[2],s[2],s[1],ink]);
 for(let d of [-1,1]){
  column(X+d*33,19,22,6,iron,ca);
  column(X+d*110,16,18,5,s,ca);
  if(id===20){
   for(let j=0;j<3;j++)coins(X+d*(46+j*31),13,12);
   for(let j=0;j<7;j++){
    let yy=30+j*23;
    box(X+d*138-3,yy,7,2,brass[2]);coins(X+d*146,yy+5,7)
   }
  }else{
   for(let j=0;j<8;j++)rock(X+d*141,20+j*23,15,16);
   for(let j=0;j<7;j++){let u=X+d*(33+14*j);root(u,8,u+d*(8+rnd(15)),15,3,s)}
  }
 }
 wings(X,12,28,ca);
 if(id===20){oval(X,11,9,9,ink);oval(X,10,8,8,brass[2]);ring(X,10,7,7,brass[4]);oval(X,10,5,5,0x751b38);star(X,10,4,0xffeb83)}
 else shield(X,10,10);
 for(let d of [-1,1]){let u=X+d*38;chain(u,0,13);lamp(u,13)}
 
 for(let d of [-1,1]){
  if(id===20){
   for(let x=58;x<w/2-24;x+=43){const u=X+x*d;banner(u,0,17,16,[ink,0x64203b,0x962b38,0xc54137]);}
   for(let v=24;v<h-12;v+=29)lamp(d===1?w-10:10,v)
  }else{
   for(let i=0;i<6;i++){let u=X+d*(50+i*14);flagpole(u,16,12,true)}
   for(let v=20;v<h;v+=41)flagpole(d===1?w-14:6,v,22,true)
  }
 }
 if(id===21){
  const cl=[0x221421,0x4c2029,0x86312c,0xc84432,0xe17831,0xffbf72];glow(X,h/2,74,84,0xc94323,.18);
  for(let j=0;j<5;j++){let y=26+j*35;for(let d of [-1,1]){let x=d===1?w-8:8;light(x,y,38,32,0xff5c1a,.34);box(x-2,y-4,4,5,cl[3]);pt(x,y-5,cl[5])}}
 }
 if(id===20){
  // R41-3 FieldLoot reserves the three seats in row 5.
  for(let x of [88,152,216]){
   const y=92;
   oval(x,y+2,17,6,0x111122);oval(x,y+1,16,6,brass[1]);
   oval(x,y,16,6,brass[3]);oval(x,y-1,15,6,ink);
   ring(x,y-1,13,4,brass[2]);box(x-3,y+4,7,2,brass[4]);
   for(let d of [-1,1]){box(x+14*d-1,y-2,3,4,brass[3]);pt(x+14*d,y-2,brass[5])}
  }
 }
 if(id===20)for(let d of [-1,1])for(let k=0;k<6;k++)coins(X+d*(51+k*15),h-7,9);
}

 drawFloor();const ground=P.slice();P.fill(ink);
 drawWalls();
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
  if(wall(x,y))continue;
  const j=hash(x>>1,y,32);
  if(!castle&&((wall(x,y-1)&&(j&3))||(wall(x,y-2)&&(j%6===0))||(wall(x+1,y)&&j%3===1)||(wall(x-1,y)&&j%3===0)||(wall(x,y+1)&&j%3===2)))continue;
  P[i]=ground[i];
 }
 for(const v of spots)glow(...v);
 spots.length=0;
 if(id===20||id===21)special();
 for(const [k,x,y] of objects){
  glow(x+1,y,15,6,0x080c1d,.7);
  oval(x+1,y,8,2,mix(f[0],ink,.5));z=y+1;object(k,x,y);z=0
 }
 for(const v of spots)glow(...v);
 const im=ctx.createImageData(w,h),data=im.data;
 for(let i=0,j=0;i<N;i++,j+=4){let v=P[i];data[j]=v>>16;data[j+1]=v>>8&255;data[j+2]=v&255;data[j+3]=255}
 ctx.putImageData(im,0,0);
 for(let [v,x,y] of open)if(v==='>')RMMine.stairs(ctx,x,y);else RMMine.exit(ctx,x,y,x===0?-1:x===w-16?1:0,y===0?-1:y===h-16?1:0);
 markExit(ctx,room);maskOf(ctx,source,depth);masks.get(source).fx={id,falls};return true
}
function markExit(c,r){
 if(r.campaignFloor)return;
 const m=r.campaignExit??(r.mineMark?.id==='mineExit'?r.mineMark:null);
 if(!m)return;
 const x=m.x*16,y=m.y*16;RMMine.stairs(c,x,y);
 function p(x1,y1,w,h,f){c.fillStyle=f;c.fillRect(x+x1,y+y1,w,h)}
 p(6,3,9,10,'#13203a');p(9,4,2,8,'#82ffda');
 for(let i=0;i<3;i++)p(9-i,4+i,2+i*2,1,'#aeffde')
}
function animated(r){
 const fx=masks.get(r)?.fx;
 return !!fx && (fx.falls.length>0 || [2,8,12,13,15,19,21].includes(fx.id))
}
return Object.freeze({drawRoom,drawForeground,drawAmbient,animated,painted:r=>masks.has(r),forget:r=>masks.delete(r)})
})();

  const reduced=typeof matchMedia==='function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  // Read the currently loaded adventure, including after a slot change.
  const mode=(story=window.SeimyakuSession?.story)=>story?.dungeonArt==='classic'?'classic':'remaster';
  const active=()=>mode()==='remaster';
  const visible=room=>active() && RMRoute.painted(room);
  const clock=ms=>reduced?.matches?0:ms;
  const sites=new Set(['nest','giant','spring']);
  function room(ctx,r,number,def){
    if(!active() || r.observationDoors){RMRoute.forget(r);return false}
    return RMRoute.drawRoom(ctx,r,number,def);
  }
  function special(ctx,r,number){
    if(!['treasure','vault','ancient'].includes(r.event?.kind))return false;
    return room(ctx,r,number,null);
  }
  function front(ctx,r,x,y,u,v){
    if(!visible(r))return false;
    RMRoute.drawForeground(ctx,r,x,y,u,v);
    return true;
  }
  function item(ctx,r,kind,x,y,ms,used){
    if(!visible(r))return false;
    return RMItems.draw(ctx,kind,x,y,clock(ms),used?'used':'ready');
  }
  function atmosphere(ctx,r,u,v,time=performance.now()){
    if(visible(r))RMRoute.drawAmbient(ctx,r,u,v,clock(time));
  }
  function stamp(r,t){
    if(!r || reduced?.matches || !visible(r))return 0;
    if(RMRoute.animated(r))return 1+Math.floor(t/100);
    return sites.has(r.event?.kind)?1+Math.floor(t/330):0;
  }
  return Object.freeze({mode,room,special,front,item,atmosphere,stamp});
})();
