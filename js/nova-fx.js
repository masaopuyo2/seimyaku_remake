// 星脈Ⅱ  ★演出　第３稿。描画の乱数は戦闘処理から独立。
window.NovaFX=(()=>{
'use strict';
const cuts=Object.create(null), W=272, {round,abs,floor,max,min,ceil,cos,sin,PI,sqrt}=Math;
const reprise={
 signature1107:[2050,1271],signature800:[1930,1197],fin_signature800:[2270,1407],
 signature854:[2170,1345],fin_signature854:[2510,1556],
 signature1093:[2110,1308],fin_signature1093:[2450,919,1352,1801],
 signature1231:[1990,1234],fin_signature1231:[2330,1445],
 fin_signature834:[2510,1556],signature1102:[2050,1271],fin_signature1102:[2390,1049,1702]
};
const ids=Object.freeze(['fin_signature1241','fin_signature1107','fin_signature1237','fin_signature1238','fin_signature1240','fin_signature1236','fin_signature1235','fin_signature1239','novaFour','signature1241','novaCrack','novaFang','novaWard','signature1237','signature1238','signature1240','signature1236','signature1235','signature1239',...Object.keys(reprise)]);
const scores={
 ...reprise,
  fin_signature1107:[2390,1482],
  signature1235:[1111,611],signature1236:[1111,611],
  fin_signature1236:[1250,393,693,943],signature1237:[1250,390,700,950],
  novaFour:[1250,282,489,700,919],novaFang:[700,350],novaCrack:[850,450]
};
// Artist's timeline in milliseconds. Extend the approach and aftermath separately.
// The timing of the contact cluster is locked to the sound, even in a four-hit attack.
const runTimes={
 // [length excluding portrait, delay before the original score]
 fin_signature1241:[2400,735],fin_signature1107:[2390,0],
 fin_signature1235:[2110,508],fin_signature1236:[2180,610],fin_signature1237:[2350,696],
 fin_signature1238:[2250,653],fin_signature1239:[2140,525],fin_signature1240:[2320,734],
 signature1235:[1570,266],signature1236:[1690,327],signature1237:[1820,345],
 signature1238:[1860,414],signature1239:[1720,272],signature1240:[1920,460],signature1241:[2040,480],
 novaCrack:[1460,360],novaFang:[1290,279],novaFour:[1890,350],novaWard:[1710,255]
};
function timing(key){
 const [base,...contacts]=scores[key]||[1250,700], [duration,delay]=runTimes[key]||[base,0];
 const beats=contacts.map(m=>m+delay);
 return {duration,beats,base,contacts,lead:!reprise[key]&&key.startsWith('fin_')?600:0,delay};
}
function exposure(score,age){
 const {base,contacts,delay,duration}=score;
 if(!delay&&duration===base)return age;
 const pre=contacts[0]-105,post=contacts.at(-1)+97;
 if(age<pre+delay)return age*pre/(pre+delay);
 if(age<=post+delay)return age-delay;
 const release=(age-post-delay)/(duration-post-delay);
 return post+(base-post)*release;
}
const clamp=x=>min(1,max(0,x));
function rnd(i){let n=Math.imul((i*1031+7919)|0,0x7feb352d);n=Math.imul(n^(n>>>16),0x846ca68b);return ((n^(n>>>15))>>>0)/4294967296}
// All edges are integer spans, including a tilted polygon and an elliptical rim.
function tools(c,w,h){
 const box=(col,x,y,b=1,d=1)=>{c.fillStyle=col;c.fillRect(round(x),round(y),round(b),round(d))};
 function line(col,a,b,x,y,k=1){
  a=round(a);b=round(b);x=round(x);y=round(y);k=max(1,round(k));
  const dx=abs(x-a),dy=abs(y-b),n=max(dx,dy),o=k>>1;
  if(!Number.isFinite(n)||n>6000)return;
  if(!dx||!dy)return box(col,min(x,a)-o,min(y,b)-o,dx+k,dy+k);
  c.fillStyle=col;
  for(let i=0;i<=n;i++)c.fillRect(round(a+(x-a)*i/n)-o,round(b+(y-b)*i/n)-o,k,k);
 }
 function poly(col,p){
  let lo=h,hi=0;
  for(const [,y] of p){lo=min(lo,y);hi=max(hi,y)}
  c.fillStyle=col;
  const xs=[];
  for(let y=max(0,ceil(lo));y<min(h,hi);y++){
   xs.length=0;
   for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [a,b]=p[i],[u,v]=p[j];if((b>y)!==(v>y))xs.push(round(a+(u-a)*(y-b)/(v-b)));
   }
   if(xs.length>2)xs.sort((a,b)=>a-b);
   for(let i=0;i+1<xs.length;i+=2)c.fillRect(min(xs[i],xs[i+1]),y,abs(xs[i+1]-xs[i])+1,1);
  }
 }
 function oval(col,x,y,r,s=r){
  r=abs(round(r));s=abs(round(s));x=round(x);y=round(y);c.fillStyle=col;
  for(let i=max(-y,-s);i<=min(h-y-1,s);i++){
   const a=round(r*sqrt(1-i*i/(s*s||1)));c.fillRect(x-a,y+i,2*a+1,1);
  }
 }
 function arc(col,x,y,r,s,a,b,k=1){
  const n=min(900,ceil(abs(b-a)*max(abs(r),abs(s))*.42)+1);
  let u=x+r*cos(a),v=y+s*sin(a);
  for(let i=1;i<=n;i++){
   const z=a+(b-a)*i/n,X=x+r*cos(z),Y=y+s*sin(z);
   line(col,u,v,X,Y,k);u=X;v=Y;
  }
 }
 const ring=(col,x,y,r,s=r,k=1)=>arc(col,x,y,r,s,0,2*PI,k);
 function star(col,x,y,r){
  if(r<.4)return;
  if(r<3){box(col,x-r,y,r*2+1);box(col,x,y-r,1,r*2+1);return}
  const q=max(1,r*.21);
  poly(col,[[x,y-r],[x+q,y-q],[x+r*.82,y],[x+q,y+q],[x,y+r+1],[x-q,y+q],[x-r*.82,y],[x-q,y-q]]);
 }
 function alpha(f,fn){if(!(f>0))return;const prev=c.globalAlpha;c.globalAlpha=prev*clamp(f);fn();c.globalAlpha=prev}
 return {w,h,box,line,poly,oval,arc,ring,star,alpha,clamp,rnd,puppet:puppeteer(c)};
}
function fineBrush(c,w,h){
 const {line,poly,oval}=tools(c,w*2,h*2);
 const push=fn=>{c.save();c.scale(.5,.5);fn();c.restore()};
 return {
  line(col,a,b,x,y,k=1){push(()=>line(col,a*2,b*2,x*2,y*2,k*2))},
  oval(col,a,b,r,s=r){push(()=>oval(col,a*2,b*2,r*2,s*2))},
  poly(col,p){push(()=>poly(col,p.map(([x,y])=>[x*2,y*2])))}
 };
}
function plate(c,w,h,key,src,pts){
 const score=timing(key),{base:duration,contacts:beats}=score,g=tools(c,w,h),mid={x:0,y:0};
 for(const p of pts){mid.x+=p.x/pts.length;mid.y+=p.y/pts.length}
 const ease=(a,b,x=g.ms)=>{const k=clamp((x-a)/(b-a||1));return k*k*(3-2*k)};
 const fade=(a,b,d,x=g.ms)=>ease(a,b,x)*ease(d,b,x);
 Object.assign(g,{fine:fineBrush(c,w,h),duration,beats,src,pts,mid,all:pts.length>1||!!window.BattleData?.ACTIONS?.[key]?.all,ease,fade});
 const fin=key.startsWith('fin_'),theme=key.split('signature').at(-1),color=({'800':'#ffa956','854':'#a8efff','1093':'#d18bff','1231':'#fbcbff','834':'#ea99ff','1102':'#ffc654','1107':'#ffac56','1235':'#80ffef','1236':'#deb0ff','1237':'#ff8135','1238':'#ffcb83','1239':'#ffdb78','1240':'#e7a5ff'})[theme]||'#8bfaff';
 c.imageSmoothingEnabled=false;
 return function paint(age,reduced=false){
  const ms=exposure(score,age);g.age=age;g.impact=score.beats[0];g.length=score.duration;
  c.clearRect(0,0,w,h);
  if(reduced){
   for(const {x,y,boxW} of pts){const r=max(16,min(39,boxW*.52||25));g.ring(color,x,y,r,r*.76);g.star('#fff6bc',x+r,y,7);g.star(color,x-r,y,5)}
   return;
  }
  g.ms=ms;g.t=clamp(ms/duration);
  const op=ease(0,90)*ease(duration,duration-135);
  g.alpha(op*(fin?.62:.4),()=>g.box('#0a0826',0,0,w,h));
  g.alpha(op,()=>{
   for(let i=0;i<(fin?96:44);i++){
    const x=w*rnd(i),y=(h*rnd(i+116)+h-ms*(.004+.024*rnd(i+312)))%h;
    if(i%9===0)g.star(color,x,y,1.3+1.25*sin(i+ms/117));else g.box(i%2?color:'#fff5cb',x,y);
   }
  });
  g.alpha(ease(duration,duration-95),()=>cuts[key](g));
 };
}
function surface(c,width,height){
 const bmp=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(width,height):
    c.canvas?.constructor?.name==='CanvasElement'?new c.canvas.constructor(width,height):document.createElement('canvas');
 bmp.width=width;bmp.height=height;
 return bmp;
}
// Grade only large cells where one source texel spans several stage pixels.
// Follow staircase contours in the palette of the source. No softened edges.
function engrave(c,base){
 const w=base.width,h=base.height,x2=w*2,h2=2*h;
 const bmp=surface(c,x2,h2),gc=bmp.getContext('2d'),grid=gc.createImageData(x2,h2);
 const out=new Uint32Array(grid.data.buffer),data=new Uint32Array(base.data.buffer);
 const at=(x,y)=>x<0||y<0||x>=w||y>=h?0:data[y*w+x];
 function contrast(a,b){
  if(a===b)return 0;
  if(!a||!b)return 1300;
  return 2*abs((a&255)-(b&255))+3*abs((a>>>8&255)-(b>>>8&255))+abs((a>>>16&255)-(b>>>16&255));
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const m=at(x,y);
  const up=at(x,y-1),down=at(x,y+1),left=at(x-1,y),right=at(x+1,y);
  const k=2*(x+y*x2);
  out[k]=out[k+1]=out[k+x2]=out[k+x2+1]=m;
  if(contrast(up,down)<86||contrast(left,right)<86)continue;
  for(let j=0;j<4;j++){
   const a=j&1?right:left,b=j&2?down:up,d=j&1?left:right,e=j&2?up:down;
   if(contrast(a,b)>118||contrast(m,a)<114||contrast(m,b)<114)continue;
   const far=at(x+(j&1?1:-1),y+(j&2?1:-1));
   if(contrast(m,far)<62&&contrast(a,d)>228&&contrast(b,e)>228)continue;
   if(contrast(a,d)<contrast(a,b)*1.35||contrast(b,e)<contrast(a,b)*1.35)continue;
   const pick=contrast(a,far)<contrast(b,far)?a:b;
   out[k+(j&1)+(j&2?x2:0)]=pick;
  }
 }
 gc.putImageData(grid,0,0);return bmp;
}
// Pivots are in original sprite pixels. Keep unlit layers in memory, with
// discrete colour steps during attacks. Paths refer to the canonical bestiary.
const actors=new Map();
function actorRig(n){
 const [w,h,pal,indices,layers]=cast[n],cols=atob(pal),raw=atob(indices);
 const rgba=new Uint8ClampedArray(w*h*4);
 for(let j=0,i=0;j<raw.length;){
  let k=raw.charCodeAt(j++);
  if(k===0){i+=4*raw.charCodeAt(j++);continue}
  if(k===255)k=raw.charCodeAt(j++)+(raw.charCodeAt(j++)<<8);
  for(let channel=0;channel<4;channel++)rgba[i++]=cols.charCodeAt(k*4+channel);
 }
 const info={w,h,rgba,layers:{full:{pivot:[w/2,h/2]},...layers},cells:new Map()};
 actors.set(n,info);return info;
}
function cel(c,a,part,light){
 const {w,h,rgba,layers,cells}=a,m=layers[part];
 if(!m)throw new Error('Missing battle animation part: '+part);
 const {pivot=[w/2,h/2],keep,cut=[]}=m;
 const inside=(p,x,y)=>{
  let odd=false;
  for(let i=0,j=p.length-1;i<p.length;j=i++){
   const [x1,y1]=p[j],[x2,y2]=p[i];
   if((y1>y)!==(y2>y)&&x<x1+(x2-x1)*(y-y1)/(y2-y1))odd=!odd;
  }
  return odd;
 };
 let mask=cells.get(part);
 if(!mask){
  let left=w,top=h,right=0,bottom=0,px=[];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const k=4*(x+y*w);if(!rgba[k+3])continue;
   if(keep&&!inside(keep,x+.5,y+.5)||cut.some(p=>inside(p,x+.5,y+.5)))continue;
   left=min(left,x);top=min(top,y);right=max(right,x);bottom=max(bottom,y);
   px.push(x,y,k);
  }
  if(!px.length)throw new Error('Empty battle animation part: '+part);
  mask={px,left,top,width:right-left+1,height:bottom-top+1,frames:new Map()};cells.set(part,mask);
 }
 const {left,top,width,height,px,frames}=mask;
 if(frames.has(light))return frames.get(light);
 const bmp=surface(c,width,height);
 const ctx=bmp.getContext('2d'),img=ctx.createImageData(width,height),dst=img.data;
 for(let i=0;i<px.length;i+=3){
  const k=px[i+2],index=4*(px[i]-left+(px[i+1]-top)*width);
  for(let j=0;j<3;j++){
   const v=rgba[k+j];
   dst[index+j]=v+(light>=0?255-v:v)*light/8;
  }
  dst[index+3]=rgba[k+3];
 }
 ctx.putImageData(img,0,0);
 const frame={bmp,img,x:left-pivot[0],y:top-pivot[1]};frames.set(light,frame);return frame;
}
function puppeteer(c){
 return function puppet(n,part,x,y,scale=1,angle=0,flip=1,brightness=0){
  if(!scale||!flip)return;
  const a=actors.get(n)||actorRig(n),p=cel(c,a,part,max(-8,min(8,round(brightness*8))));
  c.save();c.imageSmoothingEnabled=false;
  c.translate(round(x*2)*.5,round(y*2)*.5);c.rotate(angle);
  c.scale(scale*flip,scale);if(scale>=1.02) {p.hi ||= engrave(c,p.img);c.drawImage(p.hi,p.x,p.y,p.bmp.width,p.bmp.height)}else c.drawImage(p.bmp,p.x,p.y);c.restore();
 };
}
const cast={"800":[106,88,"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",{"wingBack":{"pivot":[30,46],"keep":[[6,34],[10,26],[23,17],[35,11],[42,10],[38,15],[34,17],[33,21],[27,32],[30,39],[33,44],[30,48],[29,52],[26,51],[19,54],[13,49],[8,63],[5,64]]},"wing":{"pivot":[45,53],"keep":[[42,56],[47,49],[55,45],[58,43],[61,37],[64,32],[66,29],[65,24],[62,21],[58,20],[55,22],[55,19],[59,17],[71,17],[80,21],[90,23],[94,31],[99,45],[95,49],[94,64],[91,65],[87,57],[85,57],[80,52],[76,53],[69,57],[67,53],[61,56],[56,56],[57,59],[52,58],[50,55]]},"body":{"pivot":[42,55],"keep":[[25,55],[29,47],[35,42],[40,38],[51,38],[56,43],[54,50],[50,57],[54,60],[69,60],[74,68],[74,74],[73,76],[54,84],[28,85],[32,69],[26,70]],"cut":[[[6,34],[10,26],[23,17],[35,11],[42,10],[38,15],[34,17],[33,21],[27,32],[30,39],[33,44],[30,48],[29,52],[26,51],[19,54],[13,49],[8,63],[5,64]],[[42,56],[47,49],[55,45],[58,43],[61,37],[64,32],[66,29],[65,24],[62,21],[58,20],[55,22],[55,19],[59,17],[71,17],[80,21],[90,23],[94,31],[99,45],[95,49],[94,64],[91,65],[87,57],[85,57],[80,52],[76,53],[69,57],[67,53],[61,56],[56,56],[57,59],[52,58],[50,55]],[[32,85],[32,78],[37,75],[40,69],[45,64],[46,59],[49,56],[54,55],[58,58],[59,62],[58,66],[53,68],[49,73],[48,77],[49,84],[40,86]],[[5,83],[7,74],[16,70],[23,61],[23,51],[28,49],[29,54],[30,60],[32,63],[31,69],[26,73],[27,80],[21,84]],[[51,60],[59,54],[75,54],[85,56],[89,60],[93,72],[89,82],[81,85],[51,87],[50,78],[60,75],[74,76],[72,72],[65,65],[59,64]],[[36,44],[42,38],[39,37],[44,31],[51,28],[56,33],[58,40],[54,44],[51,47],[47,48],[43,52],[41,57],[37,57],[35,55],[31,50]]]},"neck":{"pivot":[42,48],"keep":[[36,44],[42,38],[39,37],[44,31],[51,28],[56,33],[58,40],[54,44],[51,47],[47,48],[43,52],[41,57],[37,57],[35,55],[31,50]],"cut":[[[42,56],[47,49],[55,45],[58,43],[61,37],[64,32],[66,29],[65,24],[62,21],[58,20],[55,22],[55,19],[59,17],[71,17],[80,21],[90,23],[94,31],[99,45],[95,49],[94,64],[91,65],[87,57],[85,57],[80,52],[76,53],[69,57],[67,53],[61,56],[56,56],[57,59],[52,58],[50,55]],[[27,33],[29,24],[33,18],[36,17],[39,15],[44,16],[46,20],[49,23],[51,21],[48,17],[49,16],[54,19],[54,26],[52,27],[56,27],[56,30],[54,32],[57,34],[56,35],[52,33],[55,36],[54,37],[48,34],[46,35],[44,33],[40,33],[38,32],[33,32]],[[29,35],[34,33],[37,32],[42,31],[46,34],[45,37],[38,39],[34,41],[29,39]]]},"head":{"pivot":[44,31],"keep":[[27,33],[29,24],[33,18],[36,17],[39,15],[44,16],[46,20],[49,23],[51,21],[48,17],[49,16],[54,19],[54,26],[52,27],[56,27],[56,30],[54,32],[57,34],[56,35],[52,33],[55,36],[54,37],[48,34],[46,35],[44,33],[40,33],[38,32],[33,32]]},"jaw":{"pivot":[44,32],"keep":[[29,35],[34,33],[37,32],[42,31],[46,34],[45,37],[38,39],[34,41],[29,39]],"cut":[[[27,33],[29,24],[33,18],[36,17],[39,15],[44,16],[46,20],[49,23],[51,21],[48,17],[49,16],[54,19],[54,26],[52,27],[56,27],[56,30],[54,32],[57,34],[56,35],[52,33],[55,36],[54,37],[48,34],[46,35],[44,33],[40,33],[38,32],[33,32]]]},"arm":{"pivot":[52,61],"keep":[[32,85],[32,78],[37,75],[40,69],[45,64],[46,59],[49,56],[54,55],[58,58],[59,62],[58,66],[53,68],[49,73],[48,77],[49,84],[40,86]],"cut":[[[42,56],[47,49],[55,45],[58,43],[61,37],[64,32],[66,29],[65,24],[62,21],[58,20],[55,22],[55,19],[59,17],[71,17],[80,21],[90,23],[94,31],[99,45],[95,49],[94,64],[91,65],[87,57],[85,57],[80,52],[76,53],[69,57],[67,53],[61,56],[56,56],[57,59],[52,58],[50,55]]]},"armBack":{"pivot":[29,57],"keep":[[5,83],[7,74],[16,70],[23,61],[23,51],[28,49],[29,54],[30,60],[32,63],[31,69],[26,73],[27,80],[21,84]],"cut":[[[6,34],[10,26],[23,17],[35,11],[42,10],[38,15],[34,17],[33,21],[27,32],[30,39],[33,44],[30,48],[29,52],[26,51],[19,54],[13,49],[8,63],[5,64]]]},"tail":{"pivot":[59,63],"keep":[[51,60],[59,54],[75,54],[85,56],[89,60],[93,72],[89,82],[81,85],[51,87],[50,78],[60,75],[74,76],[72,72],[65,65],[59,64]],"cut":[[[42,56],[47,49],[55,45],[58,43],[61,37],[64,32],[66,29],[65,24],[62,21],[58,20],[55,22],[55,19],[59,17],[71,17],[80,21],[90,23],[94,31],[99,45],[95,49],[94,64],[91,65],[87,57],[85,57],[80,52],[76,53],[69,57],[67,53],[61,56],[56,56],[57,59],[52,58],[50,55]],[[32,85],[32,78],[37,75],[40,69],[45,64],[46,59],[49,56],[54,55],[58,58],[59,62],[58,66],[53,68],[49,73],[48,77],[49,84],[40,86]]]}}],"834":[74,67,"AAAAACEQJ/8wGDX/uGnB/+SZ1f/3tNv/zYDQ/5lVrP98U5v/USli/y4YMv/Hqtn/gEWT/0AgTv85IDr/RyhE/3pBZP9bM0T/qIjA//Xq9P+4l9H/iWCp/2Mzev9SMVH/jk5x/2I5Wv/o2u3/cUqQ/9PG2f/NrIf/vYdj/5JeXf/52KD/p25T/5tzuv+5dlL/aUCH/+u9gv//2un/nll7/9CSZ/+iYUj/i1dJ/3dGQf/fpXD/HQwj/zATL/+nTIX/13Gi//+rwv/rjbL/vlyQ/1cmS/9DHT3/il+D/3AxXv+KPHD/rmaF/6V7m//DfJL/xK/F/72asP+0h6f/s3Bu/9aZlP99T3L/7ca4/96vpv/6287/bEVn///Lv/+ab5H/28G4/80ua/+VJUH/qjNL/8qAe/8=","AJwBAQEBAQBFAgMEBQYHAgAdCAAlAgACAgkDBgIACwoKCgoADQsAKQIJDAYNAAgODxAQEBARDgAKEhMUFQAOCAgAFwINFgMCAAcKERcPDxAYGBkPAAoaFQAPGxQcABYCCQwDAAgXCgoKDw8ZGBgQDwAJCwAKCgAHCxwAFAIJDAcMAAcODgADDhcXEBgQGQ4AEBEdHg8ABxUaCAAQAgIJDAcHDBYAARIIAAQOAAUPDxkQGBAZCgAOHyAhAAkbFBIADwIDBgYDDBYWBwABCyIABQoABAoPGRgZEBERCgAMDyAjDgAFFBsAAiQUFQAPAgABAgkWDAcDBwANChcRGRgYEBkPAAcKCgoAAQolJSMABhsAAxsiABICCRYHAyYFBwwCDQAJFw8RGRkQGREREQAEDicQChkAAQ8gKCkAChsAEgINFgwHJgwWCQcMFgIACA8PKiUeJR4eKSsKAAEKGBAKDg8RAAErLCUjEQAbAgkNFhYHBRYWFgkMDAMNAAYOIyMsDx8lKyghCg8YJwoODg8PDgABESwsKA4ABgoAEy0tLS0tFgwGJgUMFhYWDAMNAAUPKikjIRElChEQJycOCg4ODw8RCgABDigoJSAhCgACDiEKABAuLi8wMTEyMDM0LjU1DAwWFgkWBg0AAwoODxkPKxAQGCcZDjYKDg4PDxcOAAMhIyAgIyUeKCUrABAuLjMyLzc3OC8wMTIzNzU1BwMHDAwKChAQJycYJycnORAONjo7PD0ODw8XDgAEDiMoLCUlJSMpABEuNwACLjU3Nzc4LzAxMjA3NTUDChAYDwoKCgoKCgoKNhIcHD4/QBo2DxcKAAQeKiopKikpKQ8AEi4ABC43OC84ODc4MzAyMzg1NQoODg4ODg4KQToSHBoaPD0OQjw6DgAFDgorIyEKCg4AGC43MzMvNzg4NzQ4LzMyMDg1NQ8PDw8KNj0cGhwTHENEQ0Q2CgAICiwhJSoAGC44MDAvODgvLzMzNDQ3ODMyMDg1NA8XPBw8GhwcEjZEREREEEUACA8jKwABDgAXLi8yMzc4LzAxRjM4ODc0NDc4MzIzMDc1DjoTGhI8FzZCRERERw8ABwolKgoAGC4zMDg3NS8vMTg3NzgvMDMvODc3ODczMjBFGjwcGxwnHD8fQxk2AAkpHhEAFy44AAIuNTQ3LzI4NDgzNzgvMzAvODc0NDgwMj09Ehk8JzwZERkACyMOABwuNTc4LzAxMRlIQkgPGQ8zMDNFOjQ3MzIcR0cORworKw5FRQ4ABwooCgAcLjc4LzMzMzg4RURIQj0XDj1CQkNIDjc4MA8ORRlCQ0crQEJDHwAGCiwZABsuNzMwMC84NzgKDxk6QkJHSEJCQRFBFzQ0LzAQQ0REQUM7QhMPHwoKAAMOESEPABouODMyMzg3Ny8zMBErERdIQz5FEBkRKkU1LjcKQERCPw8nPyVCOygnDgADDyERABouLzAwLzg4MzAwMjMOKisPHysPEREqIREZCi40Px0gQw4PGRgQKUlKEA4AAw8sDgAZLjgzMDg0ODMwMjAvOA4RKxEPISsPESsjKRkXLi4OFwofCg8PDw8OSyEPCgADDyUOABkuMDc1NC8zMDIzLzc3Lw4qKxcqIQ8RKysrERkuLg8QGQoAAQoPDhkYEBAKAAMOGSMZABkuOAABLjgzMDIzODQ3MzAPESsOQEg/DxEqKhERCgABEBAXAAMOFxA/GBAKAAIOSD9DGQAZLgABLjgzMDM4NzU4MDIwLw4KDztAPQ4REQ4OCgABDhBBCgADDw8ZHxAZFwoAAQpCTEIPABsuMzAzLzQ0ODMwMzg3OC4KQEBCPT8KAAIKDhkYGQ4AAgoRHx4PHREXDxkPQENDCgAbNTMvODQ0LzAwLzc0LzMvLg5BQ0JEDxgZGScnGBcAAgorIRkRJSEsChAZDw4REQAbLjc4ODU3MzAwLzc0LzM4NQACFwoZQA8OPycYGBkKFxcQHyoqLCgPKQ4XGQ8KIw4AGy4vODc0LzAwMzg3ODMwNC4AAQoKFw4KRRcqGBAZDkEKGREfGQ4OHiMOCg8REA4oCgAbLi8wODcvMDA4NDgzMzg3NAACDg8OChAXDycZGQ4KFxEoLBElDxEoKwoPFxAKJQ4AGy4zMzg0LzAzODQ3MzM4NC4AAgoPDw8ZFw8nEA4OCh4RHysoDxcXKg4KDhcXCigXDwAZLi8wLzc0MDM4NDcvMzg0LgADGQ8OJxkXD0EKDwopDg8hISsZGRcjHw4ODxcKIxlFCgAYLjMwODQ4My83NTQvMzQuAAMKEA8PGBAKGBkPDwoOGBEqDyMZJz8OIwoOChkRERcZGA8KAAUICwAPLjMwODU3My81AAEuODQuAAMKRRgOJxAODhAODwABCg4fGSgPP0UnIQ8RCg8PDiEPD0UQGEEKAAMiGhMUGwANLjMzNzUAAS4ABC4uAAMKEEUYJxgODw8RDwoAAQoOQRAsDh8nGBcXFwoPDw4oDxlBEEEYJw4AAxsVAA8uLy80LgADGwAGChAQGRAnDw4XDw8XAAIODxAXKA8OPxA5FxcKDxcOLApFCic2JydHCgATLi84NAACGyITGiIAAwpBEBkYOQ4OFxcXFwoAAg8QQQ8dDxdMECcOGQoKFw4sCg4ZDgoKChlFABMuODg1AAQSIgADChAYQRg5Dw4PFxcKDgoAAg8nFyUgIRc/J0FBFwACDwooDg8XCg8PDw8XABMuNzguAAQkAARFQUEPDg4PFxcXCgAECg45GSMsDhcKOUE5DwADKygOFxcPDg8XFw4KAAQSGggACy40Ny4ACAoQFw4ODg8XFxcKAAUPDycQDw8OGRcoJxhFAAMfKwACChkOFxcZFwoAAiQkGyIVAAsuNTcACUUODgoKDxcZGQ8ABQ4XGBgQEREXGRk/ORAQCgACHg8AAxkKDhcZGQAGJAAMLjQACQoXDgADDhkZFwAFDhkOOUFBHxEZGRAKTCcYDwACLA8AAwoAAgoZFwATLjUAAxsUIiQAAg4KAAQKFxkKAAMKF0UXGTkQECgPEBkYCh9MGBgXCiUKAAcODgAULgACCxMVAAQKAAcOAAMKGRkZDzknGBAeD0EQJw8ZTD8YGA4sCgAICgAEGxULCxQbAAwiEyIAERdBEBcYOxgYPw4ZQRg5DxAOPzkYESgZFwAPGyIaFQALGhQADA4KCgoOEBgQFxA7Jxg/Kg4YECc5Fw4YDkw5ESEZEA4AEBIaCAAKEiIACg4YJyc5JzknEBlBOzkYJz8KGScQJzkZDzkZCkwhKhAQEA4ADxUaIgAKIhUACQ8ODg8nOScYEBAnOzknJ0wKDhgYGCc5Jw8RJxcOKA4nGBgQCgAOFRIiAAsVAAgKCg8PDw4ZORgYORkKFyc/Dw4OJxkKGTknDxk/QQosD0w/GBgYDwADFwoACBQSGwAOEhsABgoXFw8KDycYCg4PDjkQDg8ODhErDwpBFxkZPw4lDgoROTlBGBAZFxkZFwoABRUIAA8VGhQbAAYKDgAEChcXFw8ZDg8PCiopISkKChkQGRgrIRkQDw4KOScQEEEQDw4AGCISHAsUGyQABw4ZEBkXDg8PFw8KDysoHg4PChkQDh0jDxgnFw8PFw8PDg4ABBsLFQAUGwgbJAAGCg4PEBgQDwoKCgoKAAIPCikoHwoAAwosKgoKCgoKCgoACAsSGwAsDgABDx4lIQ4AAyoOAAokJCQiIhUAMQ4PEQoA/w==",{"wing":{"pivot":[30,28],"keep":[[1,16],[11,14],[18,11],[22,16],[35,24],[30,30],[24,31],[20,37],[14,45],[7,44],[3,53],[0,51]]},"hair":{"pivot":[36,21],"keep":[[25,16],[39,14],[42,24],[35,25],[29,28],[26,23]]},"bust":{"pivot":[38,36],"keep":[[22,18],[22,4],[34,2],[41,10],[42,13],[49,11],[49,19],[46,23],[41,25],[45,29],[46,39],[44,42],[31,42],[30,32],[32,27],[28,22]]},"skirt":{"pivot":[39,37],"keep":[[34,33],[41,32],[46,37],[49,42],[58,46],[57,52],[59,56],[60,60],[53,61],[49,66],[14,66],[14,53],[24,51],[30,46]]},"arm":{"pivot":[35,29],"keep":[[16,22],[29,24],[33,30],[36,28],[34,38],[31,45],[21,54],[11,54],[19,43],[20,35],[14,27]]},"staff":{"pivot":[48,34],"keep":[[47,30],[50,20],[49,15],[49,6],[60,6],[61,16],[55,22],[50,33],[49,36],[47,48],[46,64],[44,64],[46,43],[45,34]]},"tippet":{"pivot":[39,42],"keep":[[16,47],[34,41],[42,40],[44,47],[37,60],[26,62],[14,58]]}}],"854":[90,77,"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",{"sail":{"pivot":[38,39],"keep":[[4,57],[4,26],[15,21],[24,15],[39,14],[45,16],[48,23],[46,32],[47,38],[43,43],[36,46],[32,50],[24,50],[20,54],[14,65],[12,60],[12,51],[9,55]]},"tail":{"pivot":[17,68],"keep":[[3,65],[7,56],[14,52],[19,55],[21,66],[20,74],[4,74]],"cut":[[[4,57],[4,26],[15,21],[24,15],[39,14],[45,16],[48,23],[46,32],[47,38],[43,43],[36,46],[32,50],[24,50],[20,54],[14,65],[12,60],[12,51],[9,55]]]},"neck":{"pivot":[63,34],"keep":[[48,12],[67,10],[79,17],[88,34],[87,46],[75,42],[67,36],[63,39],[59,36],[60,29],[54,25],[47,24]]},"fore":{"pivot":[44,48],"keep":[[37,48],[44,42],[50,42],[53,53],[51,58],[54,65],[60,66],[60,75],[43,75],[42,65],[39,59],[36,54]],"cut":[[[4,57],[4,26],[15,21],[24,15],[39,14],[45,16],[48,23],[46,32],[47,38],[43,43],[36,46],[32,50],[24,50],[20,54],[14,65],[12,60],[12,51],[9,55]]]},"aft":{"pivot":[65,55],"keep":[[61,54],[67,51],[74,53],[78,63],[84,67],[84,73],[68,72],[64,65],[56,59]]},"body":{"pivot":[45,44],"keep":[[12,57],[14,32],[45,27],[57,25],[66,29],[72,38],[70,51],[66,54],[67,66],[61,73],[46,69],[39,65],[36,72],[18,74],[18,68]],"cut":[[[4,57],[4,26],[15,21],[24,15],[39,14],[45,16],[48,23],[46,32],[47,38],[43,43],[36,46],[32,50],[24,50],[20,54],[14,65],[12,60],[12,51],[9,55]],[[3,65],[7,56],[14,52],[19,55],[21,66],[20,74],[4,74]],[[48,12],[67,10],[79,17],[88,34],[87,46],[75,42],[67,36],[63,39],[59,36],[60,29],[54,25],[47,24]],[[37,48],[44,42],[50,42],[53,53],[51,58],[54,65],[60,66],[60,75],[43,75],[42,65],[39,59],[36,54]],[[61,54],[67,51],[74,53],[78,63],[84,67],[84,73],[68,72],[64,65],[56,59]]]}}],"1093":[128,104,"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",{"coil":{"pivot":[64,77],"keep":[[15,72],[19,71],[31,61],[40,61],[43,71],[49,69],[62,65],[73,64],[83,70],[88,72],[89,62],[103,63],[114,77],[114,86],[106,97],[64,103],[48,100],[27,100],[12,95]],"cut":[[[104,94],[109,92],[109,100],[104,100]],[[25,58],[42,59],[40,72],[36,76],[29,74],[24,72]],[[49,61],[71,61],[69,65],[59,69],[51,67]]]},"sunset":{"pivot":[36,52],"keep":[[8,41],[14,33],[19,26],[31,25],[37,24],[41,29],[47,31],[51,41],[54,44],[55,53],[51,57],[47,51],[37,49],[28,50],[25,49],[12,56],[8,55]],"cut":[[[46,24],[49,24],[49,34],[46,34]],[[10,34],[13,34],[13,38],[10,38]],[[52,41],[56,41],[56,50],[52,50]]]},"sunsetJaw":{"pivot":[25,48],"keep":[[15,54],[20,52],[25,47],[32,47],[34,49],[29,51],[23,53],[18,60],[16,59]]},"midnight":{"pivot":[63,33],"keep":[[36,8],[60,1],[85,2],[92,24],[86,32],[79,32],[81,43],[76,41],[72,34],[72,39],[66,32],[57,32],[53,30],[54,25],[40,25],[36,20]],"cut":[[[79,41],[82,41],[82,45],[79,45]]]},"midnightJaw":{"pivot":[56,26],"keep":[[45,30],[53,26],[58,23],[61,27],[56,30],[50,36],[45,34]]},"dawn":{"pivot":[87,51],"keep":[[81,33],[88,26],[104,27],[110,30],[115,32],[120,44],[120,55],[108,52],[104,50],[94,51],[83,52],[76,57],[73,54],[77,49],[74,49],[80,43]],"cut":[[[71,50],[74,50],[74,55],[71,55]]]},"dawnJaw":{"pivot":[102,50],"keep":[[91,50],[101,48],[111,51],[114,56],[111,62],[105,57],[100,54],[95,56]]},"sunsetScale":{"pivot":[37,59],"keep":[[32,56],[46,56],[47,62],[32,62]]},"midnightScale":{"pivot":[62,42],"keep":[[52,39],[69,39],[69,45],[52,45]]},"dawnScale":{"pivot":[86,62],"keep":[[77,59],[91,59],[91,65],[77,65]]},"wisp":{"pivot":[17,64],"keep":[[9,60],[24,59],[24,62],[10,70]]},"glint":{"pivot":[31,13],"keep":[[26,9],[35,9],[35,18],[26,18]]}}],"1102":[74,67,"AAAAANuOHP/65pP/+vC4/8eDEf9xNDX/Iw8m/8RsOf/Vfzr/8qtB/3RMN//llj3/NBcr/1tKWf/IwcP/Kx06/0oiMP/OlET/+L5L/+jo7/+wWTj/bmJ1//n5+P/R1+T/PTdg/+CqTv/5zF3/kUM3/2EhNv81Kkv/tr7V/691Pf/52XH/12sc/6auyv9VNjT/lJy+/5ZdOf+yjVL/M6O0/z2DpP+Udk3/sJ+I/4RjWP/bt3j/UE6A/3F2q/9cXpP/jyk6/4zQ2/+1Mz3/wlcc/9NIO/8=","APUBAEkCAEgBAwQAEgUAMgEDAwMDAwEADwYHBgALCAEAFwYADQEJAwEADAYAAwYKCwwMACMNDg8ADAECAAwFEAACDBESCwUGACMNEw0ADRIACwwUEAYKEhISFAUGAAMGBgAeFRYXGAAXDAkHBRkaEgkUGxwGAAIQFAUACQsBABIdFhYXHh0AEQwGAAMfCQcHEhIIFBscERERGQgFDAAJAyAAEhgWFhYeEw8ABwkhAAcFDAYAAQYIGgsSEggUBxkaEhIJCxsFBgAHIAMDAwMaABAdFhYWFx4eBgAOBhIIEAwKGhoJEggHEhoaEgkIGwUFDAADBgAFBCACABIdExYWExcXDwAODAkSCwUaAwIaBxsCAhoLCAcUBRwMDAYGHAYABgsBABMNFhYWHiITBgAMBhsUAwkIAgMSCAgCAhoICwsbGwgRERQFHBAMABsNFhYWHh4eHgYADBwbERILEhoICxoaCyMjIwsJEhISEhIJBQwGBgYQABgdFhYWFiIkFwYACwYQCgwbEggLGgsUFBAlGhAKEgcUBwkSEhISCwsbEAAYHRYWFhYiJCQeDwAHBgYMJSAJCAwlGiUQJSUQJiUIGhwUBwkLBwcHCwsLFBAGABgYFhYTExMkJB4GAAcQFAkSCQgFGR8bHxoaEgslBRIfEAcSEhISFAUbGwUFBgAaIxMTExYkJB4PAAgGEBsJCCYCGhkaAgIaCxQLHwwIGxsUFAUFGwUFDAYAGyMWExMWIiQkJAAJDBsUIyMCEhICGQoPFAgbIxQJCR8FBRsHBxAMBgAdIhYTExMkJCQGAAYGHxkJCBsnDBoaFA8oKRoICgkLGxESBRQHCxIJJRwMAAshAQAPKhYTExYkJCQGAAUjCRIJCBQUCAICGgsRGhoJCAUJEhkQGwsSCwcHCwkJBQYAAgYAByEAEAYXExMTHiQiGAADBgUICBQUBwkFDAwMBiAaEgkIFAUUCRIlBwkSEhIUGx8HBxsFEAAaDhMTExckIg0AAwYGDAwGCBIIIwMMIwMDGhkIBxAHCxQRCQcHCAkSEgcMHAUcDAwAGgYOExMTJCIkBgAFDBISCQUQAgIqAwIaEQwMGwgaCAUbCRkbBRsLCQUGBgYQAAchABQOExMTHiQeBgAEBggSCxsbBwwqKisMBhAFFAsJEhIUFBISHxAQBQUbBQYACQkAFAYWExMXJB4GAAMGBwsbHAUSCCMDAwMDJRwIBxoJFBIUBhslCh0dHQYQBRAGAB0GDhYTEyQkFQADBhsFBQwaCRQQLCwsJgwHCQgaEgUIFBAGHRgYGBgYDwYQBgAeBhYTEyQkFwYABAwGJRIUCAsbBQUFBxIIBxoIDBsQHS0tGBgGDyomJiYKBgYAHAYTExMTJBcGBgADBh0pBxwSEggHCAgSEhsHCRsGDB0tGBgdHRMDICAaGhISHwYAHAYWExMuJAwSBQABBh0YBRwGEgkIGhIICxsGCwccDxgtDRgPFRYWKhAdHQ8PKRkJDAAaDwYTEysjIxkRCgABBhgYHR0GBxsaGgkUGwYPFBwPGBgmEQwOFg4YLS4uLRgYHR0fCxAABxIAEAYqEQYjLAIaCAcGAAEGHw0YLR0QBhQSGwUGHR0cHRgdGREGDhYOGC4uLi0tKQ0YHR0jCwwABhIACiEgIQADKQIgAiAaCAgQBgADBgUrGC0YDxAHEB0tLy0dGA0JBQYpAyYYLi4uLS0YIBEYGB0dCggGABEhAAQpEhISGSMMBgYQBgABDAcGHREYGC0dGw8YLxgYLR8fDAYGAwMdLy8uLS0tKwMSDxgYHQ8IBgAWBgolIwYjGhofJQkGICAHDAwfLy0YDxgtGA0tHxAGEBAKICYYLy0tLRgNAgMSJRgdHR0jIwYAGQoaGgkUIwgGGhoJJQwMDw0fLS0VHyMQDBAcEBAKIA0vLy0tGSADAwMCIBoRHR0dHwYAGSkaBx8REBsMFAkIFAwFBQwGChEQBgYcHDAwHAYsGi0tLSktGAsaGiASCQkjHR0dCwYAGSUJICASBQYcBQcHGwYMBSYmGh0aJiYfJQwMDAYaGRgtKyANLRgdEiAJJR0dJh8dCwYAGSMLCQcbBwYQEBsbEAYLGhoaHxclGhoSCwslJQYSGRggAwMCERgYHyAJIx0SAiAfCwYAGiMLGhIIBgYMEAYGBggJEhooMSgZEgsLCBslBgkRGBgNEh0YGBgdGgkdHR0fJR0IBgAaDAUFEAYMAAQGDAwMBhINJw0SCgwMEBAMBhERHRgdJRgYGBgPEgkPHR0dHQ8IBgAcBgUHIwADBgwwMjAcChkdGREQMAUwHBwQIwsjGBgYGBgYGB0fHx0dHR0dCgwAHgwMBgACBgYwMjAHMBAZCRkGMBQbMDAcHCMJHw8YGBgYGBgdJSUdHR0dDwcGABcGBgYGBgYABQYGMDIyMBIyMBASBjAwCyUwMDAcDBELEBgYGBgYGB0KIx0dHR0KJQYAFhwyMjIyMjIwDAYGEAwcMjIyGxoyMjAQMDIyCSUwMDAFHAwICx0YGBgYGB0KIx0dHR0RBgASMzMAAhAyMjIyMjAwMDAcHBwQMjIyMBQaMjIyMjIyMholHDAwMhwQIwsLIx0YHR0dIx0dHRAIDAARMyEAAwYyMjIyMAYGEBwcHBwGMjIyMBwaGjIyMjIyMjIaKRwwMDAICBAQCwsLBg8dHR0dDx8LEAwMAAUhAAozAAMGMDIyHAYGEBwcHBwcDAoUFBQLGxoaEhQyMjIyMiApHBsIEgsHGwYGBQsLHx8fHx8LHxAQMAYABiEACTMAAwwwMAYAAwYcHBwcHAwgAiAgEggGGRoaFDIyMjIaJiUaGhEGDw8dHQYGDAgICAgfBgYcMDAwBgAFIQANBjAMEAAFBhwcHAYZGiAaIwYPDyMaGhkyMjIaJiUSIw8dGBgYHR0dBgYGDAYMHBAwMDAyMhwGABEGDAAIBgYGBgYGBgYdHRgdDwYaGhoZMhopJQYGHRgYGAcHBxQGAAEQHAwGHBwcNDAyMjQ0DAALIQAEBgYADAYHFBQIDRgdHR0GJhIaCBopBgYdHRgICwgHBxQGAAIGAAEGDBwcHDI0NDQUMgYACgEhABEGCQgUBwgHIw8GAAIjGhoSCgACBg8UCAgICAsHEAAGBgYGDBAMDAwMBgAKIRIJISEADQwKGhoLBwcUGwYABAYjIwwAAwYUFAgJGhoaHxAACQwcHAYADSEaGgkADQwaGhoaCBQbBgANDBQLGhoaGhIGAAkcHAYABAsACiESEgEACRAjIwsJCwkSCAcGAA4GBQkSCQsJCwgjAAcGBgYABCEhAAshISEhIQAGJhoaAiAaIBEIBxQGAA8GCBQaICAaIBoREQYACDMzCSEAEDMzAAQFIAssAhkmAhobFAwGAA8GFAsCIAcgAgcgGiMABiEhEgshABYjBQkQGRIjKyALEBsAEQYFCxoaDwgSDAcZBwwAAzMzMyEhABgQDBQdHwcPBQgUBgwAEgwHCAcdIwcQChsFBgAhBgYGDAwPBgwMABUMDAYGBgYGDAYG",{"face":{"pivot":[36,29],"keep":[[21,19],[27,10],[32,13],[38,2],[48,2],[49,9],[58,11],[58,29],[50,28],[39,35],[33,36],[26,29],[20,31]]},"armor":{"pivot":[34,41],"keep":[[27,30],[46,29],[43,33],[42,40],[45,47],[48,50],[45,54],[37,57],[22,54],[21,46],[26,42],[28,34]]},"leg":{"pivot":[28,51],"keep":[[23,51],[33,50],[31,57],[25,66],[14,66],[15,60]]},"stride":{"pivot":[42,51],"keep":[[41,52],[48,50],[51,55],[58,61],[58,66],[43,66],[40,56]]},"cape":{"pivot":[30,46],"keep":[[8,46],[21,47],[30,43],[30,48],[19,53],[8,54]]},"back":{"pivot":[46,49],"keep":[[46,45],[50,50],[57,49],[66,53],[67,63],[55,57],[46,53]]},"blade":{"pivot":[24,39],"keep":[[4,6],[11,6],[19,20],[22,31],[26,35],[28,39],[25,44],[18,46],[14,42],[10,36],[14,33],[6,16]]},"guard":{"pivot":[48,39],"keep":[[42,34],[50,27],[57,29],[65,36],[64,47],[57,53],[49,52],[42,48]]}}],"1107":[90,77,"AAAAALYiJP9PK0X/PBU2/9VCIv9HHD3/2KF0/+luLf/gVCX/wotk//jhtf/516P/8siQ/+azf/+qd1v/7ok2/8cwI//4w1b/z5Zr/+3Uyf+SYVD/58ui/++HZP/znHH/6XZb/95mVf/35NP/fSpJ/8RNT//UVVD/sT9O//izgv9zQ0f/Xh9A/81iW/8hEiz/biRF/5UxS//ypEn/+9xu/5JreP99U2L/XzZP/7qHhf/hwrz/4oh6//nt4f/Ko6T/uZOY///pj//YtLD/qIKO/+iobv/OjWr/nWBY/5g0Qv/KRUj//VtM/9Y5Q/+tJUH/3UhH/9pDRv+qIT//eTpA/4woOv+yL0D/4k1H//9fT//dRkr/zzRC/8kxQv+yJEH/kRk8/5MbO/+rL0T/1UJF//9sVf/dREj/xC1B/4weO/95HTf/iiQ5/3MXNf9+FTf/hhY8//9oU//XP0b/wS5C/8EuQ/95GDf/mDY+/+5gUP/eUkr/xTQ//20SM/9ICjH/Rwou/zYJK//CM0T/2TxE/8svQ/9kDjP/kTNB//9qVf/qTkn/yzVF/94+R/+3Lz3/QQ0r/zYIK//XN0L/wSxC/2YUNf9uGDb/4kRH/9tBSP+yJT7/401M//l0Wv/zalP/1ztF/1wRMv8rBCb/wy8//5obPf8/CC//gR42/84wQ/+VHDz/vis//+ZDRP/1X0//8WdX/9xITP9RES//YxE0/5AYPv+FFDz/Rwow/2YRM/+cGj3/Wg8z/44dOf/RMkP/3j5E/+1ZTv//dlj/xUJG/0sOL/+oJTv/jB45/1MQMv9uEDf/WQw0/z8JLv81By3/XA4y/0YLL/8+Cy3/hho7/88zQ//xV03//l5P/3kfNv/bR0n/7mtZ/zUHLv82Bi3/OAcs/ywEKv8wBir/OAkt/z8LLv+rMUL/1D9H/+ZJSf/VOkX/zTNE/0QLLv/QUEv//4Bh/5IzRP/sTkr/6k1K/8YvQ/+MGzr/Uwow/zYBLP89BC7/NQks/z8NMP8XACL/VxYw/6pCRP/iXE3/4V9P//ZjT//vWE3/1jxG/6cjQP/CK0L/Tg8w/58pPv/bN0T/jxc6/+RJSv/BMEP/fRY5/zkELf9MFjD/nUlG/5U+P/+LKz3/OQkv/xcAI/9ABy3/iyc8/95bTP//ZVL/4kpK/89FSv/UOUL/vyo//5wfPv+iHz//exc3/4UYOP+kIT7/mRwf/7YlPf/UN0L/rCA//1UNMv9fIzX/1F1R//96Wv/zXFP/7U5N/688Qf+hQET/ukRG//9gUf/oUEz/wTFE/74nQf+XGj7/lx1A/6AfP/91FTn/Vg8w/zgILf+OKD3/5EpI/7gvQf/vTUn/yTBD/3oXOf8xBSj/ii8//+JPVP/SO0f/mB89/7srPf//b1b/919T//hbTv/yW07/uixB/10QNP9eEzP/UhAy/0QMMP9QDTT/PAku/z8KLf+PHzn/4EBH/99ISv/nTkr/1z5F/6MgQP9aBSz/Z0pf/+XNxP/kt7P/kTNO/0YOMf+fNE3/5E5P/7QoP//TPEb/+F9P/7MqQ/80Byz/OQku/0oMMf9VDzL/fRk6/4kcOv+jIj3/1zND/7UnP/+1J0H/71hM/84yQ/+bHj3/Vhg7/8Syr///9+T/tI6U/zYKLf+znJ//+ePU/8dpdP9sBy3/wkdS/9JFUv+XHTj/NAgu/3cWOv+1Jj//vSpB/64jQP+HEzr/iRQ5/5AYOf+qIj//0TND/+9SSf/VNkb/lxw0/1s+Vf//9eT/uJKZ/1EgP/9tTGD/7dLI/4FRZv9UKkr/5dLI/+Onn/9mHT3/Qgot/5QaPf+LFTr/exA2/4cnPf+iWU//nlVM/5VJSP+KHTz/mB48/8QvQ/+YGj7/lBk1/1k5Uv/yzcX/YDVO/xkAGP92V2n///Lg/7yTm/8lACP/m4SJ////7P/sy8H/gVtu/08ELP+oO0b/olRK/5c5Rv+BDzj/Xhcz/5h2g/9pRF3/MQAb/4Njc//x1sv/YjRQ/0sHLf9SJEL/1sC5/+rUx/9HID//UxMy/75pT//dk13/sWVO/5U7Qv+KFDr/YhQ3/1QVNP96ETL/WjBI/82oqP9TKUb/dQs2/zsAIP+lhof/wKGi/04gLv/CeVb/vWxR/9WIW//MgFn/25Nf/6BQTP90Dzb/gRM4/30UOP9JBCr/WzZR/z0WOv+NOD3/ZiMw/31bbv9mOFP/k1NE/+SYYf+qX0z/wXdT/9yTYP/clWH/uGtS/6NYTP+zZ1H/sWVP/6VPSf+ZVUP/m1xH/9GFWP+GSEH/PxMx/5dZSP/ckV3/vm9R/1ghNf8/Ei//35Zf/9WKXP+xY0z/yYBX/8+EWP9+Pj3/RBMw/zoOKv/XjV3/qV9N/7lpT/+CRkD/QRMw/z4PLP+dWUr/RRMv/0ARLv86DS3/","AP8AJwEBAAUBABICAwA9AQQABAEBAAcDAAQDAwMDAwUCBgMANgEABQEHCAEAAgEHAQAFBQkFAAIFAgoLCwwNBg4DADYBAQAFAQ8QAAMQEQEABAISAwACAhMLBhQCAgIDBQAHBQUFAwArAQEABgEQAAQQBAAEAwwCAAICFQsJAwAEAwMDAAQDFhcXGBkDACkBEBAADwMAAgIMAwACBRoGBQADBRscHR4FAAIDGR8WHAUDBQMAKRAQAQANAxIAAgUMDgMCDQwOAAMDGRcZHgUDAwABGx8XGQUABQMDBQAhAQEAAgEEEAEACgUCBgMAAgMNCRQCCg0gBSEFIh8ZHgUDAAIDGB8WHAMABAUWFxccAwAfARAAAQEQBAQQAAkFCwkDAAIFDQkDIwoMCQUeHiQWFxkhJSUlJRkfHxkcBQADBR8fGBwFHAMAHQEQCBAECCYREAAIAxoSAwADBQ4KCgoMEiAbJSQZHxgZJB4cHR0YHxgcHB4hBQUWHxYcAwACAwAIAQAUAQQIBAcPJwQACRULDgACBSgKCgsNBg4gAyQhHRcXFhwlHh4eIhcWHx8WGRwdGB8fGSUADAEBABMEByYREQcACgMMDA4FBRULDAkOAwUhIhgXFhYWHxckJSUiFh8fHx8XHx8YGBYfHxkeBQALARABABIEDycnCAEACgMNDQkpFQoNDgUkJRwWHx8fHx8fFh4bHBYWFhYYGB4eHhYfHxcfFxgcGRgYAwAIAQQBABMHJwcADQISDgMKDQ4DGxsqHR8YIhsbHB4kJBwZGSQFBSElHhkZGRgYHx8YGR8fHx8WAwAGAQQQABQIBwAMAysOFAUMDAkgJCUsAhgWHiQlHRkiHhwZGCUlHh4eJQUeFh8XHx8XGRcdHBkYHxYFAAQBEAQBAAIBABEBBAALBR4iLRMuFA4DBQUDGgIZHCEeHBwiGB8XFyIkHhkeHBkcJSEZFx8WGRklHBgdGRgXHAUAAxAECBAAAQEBABIBAAkDLRkaGi4TAiMjIyUqLi8FBRMTEwUhISEcHCQhHhwcGSUZHB0eBRwZGB0kJRweIQUlGRgDAAMIBxEIAQQAHS0iLhMwAgMjMS4TLi4yBRMuEzIyLAIlJSQkGyUbJR4dGB4dJSIeBSQhJR4cHiEAAwUZBQADAQcnEQQEEAAXAwMDAAIFHiwFAg0jIy4jGiwvAjIaMgIFAwMDJR4eHB4hDgkDIR4eGRgdHh4FHh4cHiQDAAQdBQAECCYnCAQEAQAVAx8fGBkgGS0eGwIbGBYtHC8vMhouLCosGi4TMCEkJCEJDgYGFA0CGxwXGRkeJCQeHRwcHBwDAAIkAwAGESYnCAEAFAMiFiIFGS0uGh0YFxcYHC8aGi4aGiwwExMyLywTMBQOEhIOBgYODQ0DHRkeFh4eBSUlHBkWFxYhAAEDAAcQJxEQABYkHBwtGhMyMhMyGykyMAIvMiwsLywTLzMqAwUwMgMFBQUOEhQGDQ0SGx4YHRkeAxslJR4eHRYXBQAIAScPABcaExoTMAMFBQUzLC8pMCwTGiwsExoaGi4TBQUDLyoABAIGDQ0JDSAlFhkeHgUlGyUlJSUcFhkACAEPEAAXBSgDAywDAAEhGwIwMDIaLhoaGhooMzAwLxMTBQABBTArAwADAg4SDQwOHhweHCUFHh4FAwABAyEcGQMABw8AGQUvAAICAAIlJRoTMiwvLywTGhMsBSEDBSgsAgACAwAFFAwMDAwgHBglHR4FJR0eBQADGxgDACIDAAQCHRMaMAIFAwUpMBMaEwIAAwMwKgAHBQkOChUOAiUcHR4bBSUdFhwFAAIDHQMAJQUFKSQaMioABQUwGiwFAAMFKgAGAgUMCwsNDQ0bHhgZJRsDGyUdFiEAAgMFACUDMioTLhMsMgMABQITLwUACQMFCQoLCwsLDAUZHSIlJRsDIRseGBsAAgMAJgMpAhMTMgUCBQAFBRMvAwACAwUFAwUDAxULCwYUGhUJAxsYHB4eJSEDAAEDJRgbACkCEy4TGigCAAUqKTIwBQACAyElJRsCDgsLCgoLDA0SISUeHh4cHiEhAAMlHAMAKQMFGjAzLwAHBQIDAAQCAwUpCwsSMhULNDU2Nzg5Ojs8PT4kAwACBSUDACsFLAIAAQIACwUbHiUFCwsLCgsMEgk/QEFCQ0RFRkdISQMAMQMvBQALBSUWHSUFFAoKCwsLDAwqSktMTU5PUFFSU1QABQMDAwArBQUAAwUlGB0hAAMFFh0eAhUNEgoKCxIOGxhVVldYWVpbXF1eX2BhAAEDHhYXFiIkAC0DLRYYGRkcAyIdHh0FCwsLDA0NDSAlHiViY2RlZmdoaWprbG0AAQMYHx8WGB0dHAAsGxgdHBweGR4eGB4kFQsLCwoLDA4iGR4Ybm9wcXJzdHV2d3h5eiIfHxYYHAMgAwMAKgUWFh0eJRsdGBwcJQUKCwoLCwsJJBYYJRl7fH1+f4CBgoOEhYaHFx8fGB0bACgDBQUDAyQYGRklGyEbHh0cJQUMCRUaCgYOIR4iHCUeiImKi4yNjo+QkZKTlJWWlxkcHgUAJgUfHxghIRwZGR4bAwUbJR4eGykLDA0SBg0CHB0YHSUbmJmam5ydnp8+oKGio3GkpR4cGRYWFhkbAwAhBSoYHi0MFh0eHCEAAgUbGyUFDQsLCwsMDAMZGBwlJSGapqeoqaqrrK2ur7CxsrO0GBcfHx8fHxYZAwAfIC4sGyEgIhklHRYeBQACISQbBQsLCgsLtba3uLm6u7ypvb4AAb/AwcLDxMXGx8jJyssiFx8fGBYXHxYhAB4FLhMvBS4uLxwbHiUuEwUAAgMFBQ4LCgsLzM3Oz9DR0tPU1dbX2Nna29zd3t/g4Zvi4xskGBgYGRkWHxkDABjkAAQFGjIqAy4TMBsDIQUTLgUABAIGDhQUDuXm5+jp6uvs7e7v8PHy8/T19vf4+fr7/P0ZJSEdHBweHhkWIQAYAQAEAiwpAAEFGjICAAMDMhoFAAQFDQ0GEgb+//8A/wAB/wEB/wIB/wMB/wQB/wUB/wYB/wcB/wgB/wkB/woB/wsB/wwB/w0B/w4B/w8B/xAB/xEB/xIB/xMB/xQB/xUB/xYBHh0eIR0eJQMhGQUAFwEBAAQDLwIAAQMaKAAFMDIDAAQDDQ0NDQ3/FwH/GAH/GQH/GgH/GwH/HAH/HQH/HgH/HwH/IAH/IQH/IgH/IwH/JAH/JQH/JgH/JwH/KAH/KQH/KgH/KwH/LAH/LQH/LgH/LwElHh4hHB0hAAIFAwAWARABAAUCAgABAywqAAQFMgUABgUNDQ0N/zAB/zEB/zIB/zMB/zQB/zUB/zYB/zcB/zgB/zkB/zoB/zsB/zwB/z0B/z4B/z8B/0AB/0EB/0IB/0MB/0QB/0UB/0YB/0cB/0gBGRkdJSEZHAUAAQMAFwEEBAEABQMAAiooAAQFBQACBQMAAwMUDAwM/0kB/0oB/0sB/0wB/00B/04B/08B/zQB/1AB/1EB/1IB/1MB/1QB/1UB/1YB/1cB/1gB/1kB/1oB/1sB/1wB/10B/14B/18B/2ABHRkeHgUZFiUAGhAIAQARGxkWFAMAAg4OFA7/YQH/YgH/YwH/ZAH/ZQH/ZgH/ZwH/aAH/aQH/agH/awH/bAH/bQH/bgH/bwH/cAH/cQEJEgYNCQ0DHhgdHhwkHhkWJAAKAQAOAQgEAQAPAwMFGB8YBQABAwkSEv9yAf9zAf90Af91Af92Af93Af94Af95Af96Af97Af98Af99Af9+Af9/Af+AAf+BAf+CARQJBg4GDAYbFhwcHCQlGRkZAwAJEAAOAQgIBAEACQMCBQUABCQWHxwAAgUJEv+DAf+EAf+FAf+GAf+HAf+IAf+JAf+KAf+LAf+MAf+NAf+OAf+PAf+QAf+RAf+SAf+TAQMDAgYMDA4FHhkdJSUhGRsWAwAIEAEADhAIJggBAAcDGRgYFiIhAAMkGB8XBQACAw7/lAH/lQH/lgH/lwH/mAH/mQH/mgH/mwH/nAH/nQH/ngH/nwH/oAH/oQH/ogH/owH/pAEAAgMSGg4SBRkcHB4lAx0kGB4ABwQBAA0BBAgREQcBAAUDBRYfHx8fHxccAwMeHRYfHAMZAwAB/6UB/6YB/6cB/6gB/6kB/6oB/6sB/6wB/60B/64B/68B/7AB/7EB/7IB/7MB/7QB/7UBAAMUDQwMJBYeJRwbBR0FHB4ABgEIEAAMAQQIEScPEAAGGRcfHx8fHx8fFxkZGR4eHxcFJRkDAAIFBQUCDgn/tgH/twH/uAH/uQH/ugH/uwH/vAH/vQEAAQMAAg4LCw4eHhkcHCQFHgMeHgAGCA8IAQALAQgRJyYQAAYbFxcfFhgYGBgWHx8YHBwZHh8WHB8FAAj/vgH/vwH/wAH/wQH/wgH/wwEAAhweAwMSLg4DGRwWHiUkJAUAASEDAAYEJwgQAAwIJxEABwMWFxcWGR0cHB0ZGBcfHx8fFxcfFxcWBQAFBQP/xAH/xQH/xgH/xwEAAwMbHhsqDAwgJRwlHh4lBQUAAiEDAAYEJxEQAAwBJxAABxwXGBglBQUFGx4YFx8fFhwlGxscFhcfGQMAAyEeHh4hBQACAwACBRspCwsGJRwZHRweGwMDAAEDAAkRBAAODwAIHRYdBQADJBYfHxcZHiUbJRwdHh4bGR8WIQUAAQMDJB4dJQMABAMCDRIUGxgZGBwlGwUhAAwmABcFHRkFAAMhHwwfFhkeHgUkJCQlHhweHiEZHw0FAwABICQlHCUFAwUDFQsMAh4lHB4cHCUbBSUDAAoQABgDHR4AAwUXFx8WGR4eJBskGyEFBRseGRwlGw4NDQ4UBQICAhQODAsMDiEcGRwZHBkeGwMbHgMAJB4hAAMbFxcfGB0eJAMDAwMbFhgeIR4dGRklGw4GDQwMCwsMCwYUBR4eIiIlIiUlJAUkHh4DABoBAAobAAMZGRcXGR4FAAQDFxgdGBwhJR4cHhwZHB4qBQIFAiQcHhwYHBkcHh4bGwUFGxwFABsQEAANGSUXHx0hAAUiHAUDJR0lBRscHSIdHhYYHBwZHBcYHBweJRkeHiUhAwABAx4kABwHBAANHiQYFxwDAAUeJAADJBwlBSQeJSUdHh0eHBkeHBweGR4eJRskBQMAAQMhAwAcBCYBAA0kBR0XHQUABQMhAAQhHiUhBSQlHh4lHB4lHBwlJR4bJSQDISQAIgQADwMlHRglBQABAwAJAwMDAwMDIRsbGxslGxslJCEFAwMlHgMAMwMbHRkdJQUACgMAAQMkJRshIQUDAwUFBQMDAAEFJB4hADYDAwMDAAsFHhwdHB4bAwMAAQMkBQMAAyQbBQBHAwMFAwMA/wD/",{"crown":{"pivot":[27,25],"keep":[[14,22],[20,21],[22,18],[24,16],[25,11],[32,8],[34,3],[55,1],[54,7],[46,9],[41,12],[40,15],[38,17],[39,19],[42,20],[43,22],[48,27],[44,31],[34,31],[33,29],[30,28],[28,26],[26,25],[24,25],[20,26],[20,28],[15,29]]},"jaw":{"pivot":[27,25],"keep":[[17,36],[17,28],[21,27],[24,25],[28,25],[28,28],[24,32],[20,37]]},"manes":{"pivot":[37,20],"keep":[[35,16],[39,10],[44,10],[54,7],[59,5],[70,6],[75,13],[76,27],[71,24],[60,20],[57,21],[54,20],[48,22],[44,24],[38,22]]},"cheek":{"pivot":[46,19],"keep":[[38,20],[48,16],[58,16],[74,19],[75,34],[64,34],[60,30],[59,24],[57,22],[50,22],[47,24],[43,25]]},"tail":{"pivot":[62,48],"keep":[[30,61],[41,61],[48,63],[54,62],[59,60],[59,54],[57,51],[56,48],[58,45],[60,35],[77,34],[77,67],[54,74],[34,68]]},"tuft":{"pivot":[43,63],"keep":[[14,51],[24,50],[30,50],[34,49],[37,53],[41,58],[47,61],[48,65],[42,68],[29,72],[14,69]]},"far":{"pivot":[39,37],"keep":[[14,42],[24,38],[30,35],[33,36],[39,31],[42,32],[35,40],[34,45],[30,43],[30,51],[14,51]]},"near":{"pivot":[54,36],"keep":[[40,45],[46,43],[50,43],[52,38],[52,36],[58,35],[61,42],[57,45],[53,49],[52,54],[50,54],[48,54],[45,53],[43,52],[41,51],[40,49]]},"spine":{"pivot":[48,23],"keep":[[39,16],[53,13],[62,22],[62,31],[59,34],[56,36],[50,35],[45,43],[43,48],[41,52],[35,51],[33,45],[33,42],[39,36],[43,32],[46,30],[49,28],[47,25],[42,24]]}}],"1231":[106,88,"AAAAAC4aL/86Izz/qnuF//rn9v/jg+D/t6DI//G27v/ql+f/ynzH//nO9v+aY3D/XypR/3g+X//ip6r/wn+Q/7RRsv9/NIH/9tvS/9Ns0P+dPpv/UDNf/+3Ktf/5587/zZ2Y/96ypP8gGyf/ZkRb/04xQf+8jI//f1hr/5Zref/trFT/3pdN/15EeP+TfLf/jlI7/+S4c//3xGb/c0E3//raif+9dUL/zIRG/6djPv9tVY7/f2il/8FnJ/+1Rx7/+s49//adH//ohB//0V5a/+2PeP8=","AP8AgwECAQBmAQMEBQEAZQYHBAgJAgBjAgcKBAQFCQEAQQsLAB4BCAcKBAQFBQUCAC8MDQAPDg8AHQIFCAcIBwQQBQURAQAtDRIPAA0PDhISDg8AGgITCAUICAgEFBAFBQIALA0SEg8ADQsPEhILCwATAQEBAAQVBQgICAgIBBQUFAUQAAwNAB4LEhISDw0ADg8LABQBFhcWAQEAAgkFBQUICAgEFBQUFBAACw0SDQAcCxISEg8PDQAOCwsADQIBAQADAhgWFhcXGQEVEAUFBQUIBwcUFBQUEAALCw4NABsNEhISEgsPDQAdGhcXGwIcAhgWFhcXGRgBFBQFBQgHBRQQFBAQEAIACg0PDAAbDRISEg8ODg0AHRoWFxcXGAIdGBYWFhYYHhQUFAUIBxQUBRQUEBAZHAEAAwICAQADDAAcDg8PEgsLDwwABQ0OABYaGRYXFxYfHAICHRkZHR4RFBQUFBQUFAUTFBMUGBYfAQEcBwQcACAODg4PDw8MAAUMEg8AFgIdGRkWGRwICggCAgMeGxEUFBQQFBQUBRMTEBQdGBgBCAoEBBABAB4MDg4SDw8NAAYMDw0AFQEaHCAhGRgiEwoKCCMBISQVFBQUFBQUFAUTExARHh0eCQcKCgcQAQAeDQ4ODg8NAB4BHyUEJiEDHBAQEwQHBQknJiQVFBQUFBQUExMTEBEnGgITBQUEEBARAB4NDhIPDQAfHB0YICggKQIQExAUBRMTAiAoJREUFBQUFAUTEBARKioCFBMFCBEQFQAGGgAXDRILDAAZBwcHBwcfIx8fAgIqICYhFBQUFBAFExEqKCYlERQUFBQTExQUFSAmHBQQExERFBUABQEXABcNDQAbEAcKCgoKCgoHBwkCKiAmGhQUFBETExQBJhcmJxEUFBQTEBQUASYoIRUUFBERFAEBAAMCFxkANBUQEAgECgoKCgQHEwIrICYCFBQRFBAUASYXFyYmAREREBQUEQEoKCYcFBEUFBEcGQEAAQEXFxgANAEQEBATBAQKCgoFBRMCKSAmHBQRERARJSgXICgmIBwRFBQUAiUoISAgAREUFAIdGR8CFxcZAQA0AREQFBAQCQQEBwUFBRABKiYmHBEREQImKCAkISYmIAEREREpFyEnKSAgFRECHh0ZARcXFxgBADUCEBQQEBAQEAgTExMQFAEhJiYcFQIgFyYqAgIpICYmJBscKCYkAgEpISEBJycCBhcXFxkbABsLDAAZAREQFBAQEBQRCAUTEBARJyYoJgEmFyghARUVASQhJiYnICghASIiHCogIRwcFxcXFxYYAQAaDA8AGQEeARAUEBAQEREUBQUTExQCKiYXJiAoIBwVLCwiAhwhJigoICkVLCwVJCcCGBcXFxcWGBwANQIdHRsCEBAQERERERQFBRAUERwhKBcmJioCIi0jLSIcAiAoJiEBIiwiAhwXFxcXFxcWGR8BADEBBgYBARgDAR4cEBAREREREREUExAUAikgKCghAiIsLSMjIywCKiAgKgIVAhUWFxcXFxcXFhgdARgZAgAuAggECgUVAhgWGR8VFBQRFBQUFBERFBQVASAmKCoCLS0sLSMjLCIcISEBARYXFxcXFxcXFhYZHQEfGRcWAgAFGwEADAsMABcCBwoECAIcFxcXFhgCAhQUFBQUFBERERQRASEmJicVLSMtLCMjLSwCKQECFxcXFxcXFxcWGRgYARwDGRcWHAADAgEXAQALDxIMABcBCAcECBEBGRkWFygqLgEVFBQUFBQRERERASEgIQIsIyMGLC0jLSwCAhcXFxcXFxcXFhkYGB0BEBQeAxkZGwACAQYXGQEACw8PDAATHBsCAQUICAcTExUCGBggISggISsCAgIRERERFQICICYhASwtIwYjLC0sIgIXFxcXFxcXFhYZGBgeARQFEwIDHQMBHAIEFxYCAAwNABQCBAQFAhMFCREQEBECAhgYKiEqICYmJiYlJQECJyYoFyYhASItLSMjLSwVAhYXFxcXFxYWGRgYGAIBERQUFBEDAwECFxcXFxgBACABCQoHBQITBRQRERAREQICHx8YGCQpKiEgICAmKCgXFyAhICsVLS0tIywBGB4XFxcXFxYZGBgYAwEkGxERFBUcAgIbFxcXFxkBACEBBQgIEAITEBQRERERAQECGgMdGRkdJwIBAQIBKiAmKCghISABIiwtLQIZGB4WFhcWFhkYGBgdASskFRERFQECFhcXFxcWGQEBACACBhQTEBQBEBQUFBERARYZGAECFhYZGgkHCgcFFAEkKiEgJiYmICccIhUYFhYbFhcWGRgYGBgYASshJAICAhcXFxcXFxcZGB8BACABCgoIFBQRAhEUERUCAhcXFxkBGRYXAQgKCgQHBRAUFQIaHCoqICYgKgIBGRYXAxkWGRgYGBgdASIrKxofFhcXFxcXFxYZGB4BACEJBwoFERECFxsBARkfGRcXFgMcFhclFRAQEBAUBRMQERUVFQEBKyogISkBGRYXFgEdGBgYGB0BHwIiHB4YFhcXFxcWGRgYGwEABAwAFQEBAQAFCRMQEBEaFhcXFxYZHBYXFxYBJRcmJikcFBQUFBERERQRIiIVHAEBKSopGhgZFhcWHAIdAwMcHB0dAhUfGBYXFxYZGRgdHAAFDRIMABEBAiwtLSwBAAQbFBQUAhcXFxcXFx0CFhcXFgInKiohICECFBQUERERFREQECwsFRUBGhwBGBgWFhcXFgMfHh4DGRkYHAIYGRkZGBgYHwEABQ0SDgwADwECLSMjLCIBAAUBFREcFhcXFxcXGR0CGRYZGRgbARwpISEhKxsUFBUVEBMQEBAsIhUCAQECAR0ZGRkXFxcXFxYYGBYXGQEDGBgYGB0CAQAGCw8LAA8BIiMjLSwiAQAEGhEEBwICFhYXFxcWGR8aGxgZGBYYAxsBASkhISonAhETExMQFBscJyErKwEVFQIDHRgYGRYXFxcXFhgXFhkCAx0YHQEACAsLAA8BLAYGLSwiAQAEAggKBAcJAhkZFhYZGBgCFhcZAxYZGBgDGwEBKyEhICcUEBAQGyUoKCYgKiokFSIVAgICAgECGBYXFxcWGBcZGx4dHwEBAAMCAgEAAgwADwEsIwYtLCIVAQAEFQgKBwgTER0ZFhkYGAIZFxcXGR0YGBgdHAEBASchJhwRERsoFygmISocAgICIi0sLBUVFRoCAgIZFxcXHxYZHQIfGgABGgACARYWAQARAgIDAy0iLCIBAAQBEBMUCBMQEQIYGBgYAwEXFxcWFgMdHR8BAgICAgEgJiEgJigoJiEqHAEBFSIiLSMjIyItLBUvIC8BGRYWHhkXFhkBGwACHBwEFxgBABECFhcXLC0sFRoAAgEGARAQEREUFAIBHRgYGBsfFhYZGRkYAgECFRUVAgIcJigmKCgmICoCGgIiLCwtLC0jIyMtLSMiLjAxMgIdHR4WFxcWGQECAhcXFxccABEBGRYXFiIsIgEAAgEKBxACEBERERUfFhwYGAIBGBkZGRkYAhUsLS0sIiICKygXJiYgKQEBHAIsLS0jLSwsLCMGIy0GGSIuMi4BARUYFhYXFxsXFxcXFxcZAgARAhkXFxkiLCIBAAIJCAUQARQUERUeFxcZAQECAhgZGRkYARUsIwYGLSwiAiAoICErHAEbHh4CLSMjIywcGBYfLSMtLQYGLSwtLCwfGBkWFhkWFxcXFxcWHQEAEBoYFhcWGSwsIgEAAhQQFBUcAQICGxcXFhgfAhUCGBgYHQEcLC0GBiMjLSwCJCokAQEBAR4fHgMtIy0iAhcXFxYeLC0sLCMtLSIiHRgfGBkZHRkXFxcWGRgcABEBHRkWFhgeIiIVAQABFRQRGBcWFxYZFhcWGRsiLBUCAgEBASwtIwYtIy0tLCwCAQICAQIBARsZFh4sLCICFxcWGRgiLCwsFRUbGRYXFxcZHx8YAxYWGRkYGAEAEQEYGBgdFxcDAgIBAhwVARYWFxcWAxkWGRgCIiwiFQICAgIsLS0tLS0tLCwtLCIiFQECAgIeFhcWGQMBGRcWGRgDAhUbHwMWFhYZFhYXFxYVHR8YGRgYHwEAEgIDHQMWFxcXGRYWFhgcHRYXFxYWGR8YGR0BLC0sLCIVAQICFRUVLC0tIiMjLSwiIhUCAgIeFxcZGB0BGRkYGB0BHhkZHRkWGBwBARwYGRYZFQMCHR0bAQATAiIfGRYXFxkXFxYWHQIWFxkWFhYYAQEdHAIsLSwiIhUBHxcXFxYcFRUiLS0tLSwiFQEVAR4XGRgdAgEcGBgBAR8ZFhcfGBgaHAEBAQECGRYZHRkdHh4AFAEVLBkZGRkWFxYWGAEYGRkZGBkYARwVAgEVLCwsIiICHRcXFxcXGBcXFx4tLS0sIiIBFRUeGB0cAQECAgEBAQEYFhcZAx0CJyQkJwEBAgIZFhYWFhgDAAMMEg8ADgEVIgMYGAMYGRgdHgIYGBgYGB4BFSIiFQIVIiwsIiICFhYXFxcWGBcXFxYdLS0sIiIBIhUBAQEBAgICAgICARwZFhkZHh0YAiszJycBAgICGRYWFxkCAAINDxIODwANARUiIgMdHRgYGB8fAhwdHBsBAiIsLSwiFQEVIiIiAgMWFhYWFhgWFxcXFhYeLCwiFQEeHhscAQIVGxsCAgICHBgYGAMeGBkWAjQ0MwIBHAEcFhkXGQEAAwwPEhIMAA0BIiwiIh8YGB0eHhUBAQIVIiwtIyMtLCICFSIVAgEDGRYWFhYYFhYWFhYWHRUiIhUbAx8eHAIeHh4eGxUCAgEBARoBGxgZFhkcNDMcHAACARgZFgMCAAQNDw4MAA0BAiIiLCIiIiIiFRUCIiIiLCMGIy0tLCIVAhUVHBYWHxkWFh0iFRsZFhYYGB8iFQEfAx0DAR4DHh8eHh4eAQEBAQEBAQIdGRYbGDQnAgADAhkYAQAGDAsADwEVFRUiIiIiFRUBFRsWLC0jLSMtLSwiFQECAhYXFxYDGCIsLSMtIhsYGB0DAhUBAx0dAxoDHR0fHx8eHgEBAQEBAQEBAR0WFxwcAQMAAwEYAQAZARUVFSIiFSIcARkXFxYsIyMjLSIsIhUBAh4WFxcWGSIjBgYGLS0sFQMDAxwBHgMDAwIfHR0dHR8fAgEBAQECAgICAgEBGBkXFhkbAAQBABsBAhUVFRUVAR0WFhcWGC0sLC0iLCIiAQEYGRcWFiwtIyMGBiMtLSwiAwMBHAMDHgEeHR0dHR0DHAEBAQECAgIVFQICAgEeHR0bAQAhAQECAgIBGx0WFhYWGSIjIy0sIiIVAQEdGBgWHSwtLSMGIy0tLCwiFQMBGx4BGh4DAx0dHR8BAQEBAQICHBUVFRUcAgIBAQECAAwNABkBARgZGBkZGR0tLS0sLBUiFQEBHxgYHSwtLC0tIy0tLCwsLBUcAQEBAQEBHgMDGwIBAQEBAQICFRUVIhUVIiIiFRwBAAwPDwAaGx0YAx0YHSIsLCwsIhUVAgEBAh0dLCwtLCwVAQICAgICAhUBAQEBAQEBAQEBAQEBAQEBAgICFRUiIiIsLCwsIiICAAwLABoaGwEBAQEBGgEiLCwiFRUVAQECAQMiLCwiAhwXFxcoKCYmICEBAQEBAQEBAQEBAQEAAwEBAhUVFSIVIiIsLSwiAgEBGgEAIwIBKiYXFxcoJiYrAhUVFRUBAQICARwiIhwnJigoFygmICAhICEqAQEBAQEBAQECAQAFARUVFRUiIhUiIgIYKBcoJiEpAgAiKiEgKiopKiAmICAhJwEVAQEBAgICASICISYmICkpKQIVKSkBKyEpAQEBAQICAhwBAAUBAhUVFRUiFQIcICYoKCAkKSskACEaKiQBHCYCFScqJCsqKikBAQACAQEaAQEhICErARwmFxssKiYcASQpAQEBAQIcGxsBAAYBHBUVFRUBKiEgISspHBUhKgIAIQEkKRspJhwiJSAkFScrKyQABgErISsaISEiISghGysgKRwqJAEBAQIVGx4eAQAHAQIVHAEpISEkAhUgJhUnISsBACABJCsmKBcXKCYqHBUrJyQCAAYaKSsCFSAgHCQoBBcoJiYhKSQBAgICFRseHgIACAEBAikqKyQqGyIpJhcXJiYqHAAeASohICYmKCgmJiAhKiQkAgEABgEkJysVKyAoKCgmJiYmICAhKikBAhUcAgICAQEACAErKycBJCopICYoJiAgISEpAQAdASkkAQEBAQEaARopKikrAQAIAScrISYmJiEcGhoBAQEBGisrGgEBAgICHBwCAQAHASskKwIcISEgKgEBGhwVAgEbAB0BARUiIiwsLCwiFRUBJyscAAkBKSEhJwECFSIsLS0sIhUCAQECAhwDHRwDGAMBAAcBAiQkKSkrAQIVLCwsLC0iFQEAGwEeGB4tIh0XFh4sIh8eAgEBAAkBKSsBFSIiLCwjIyMiIiwsIgEBAh4DGBgbHRkcAQAHARwpKwECFSIfFhYbLB8XFxkBABkBARcXFiIeFxcXFhseFxYdFQIBAAQLAAMBJwEiLB4WHiIsLR4XFxYiHhYcAh4eAxgBHx0DAQAHASkkAQIVIhsWFxcXGx0WFxcBAQAYARkXFxkCFhcXFxYdHxYWGBUVAQADDQ4AAwEcIiwdFxcXGSIsFhcXFwMYFxYBAhUeHQEbHwIBAAgaAQIVIiIZGRYXFxkCGRYXGQEAGAEZGRkdAhkWFxkZGAIYGBgCFQEAAgsOEgsAAgEiLBUWFxcXFhwfGRYXFxkCGRYdAQEBGgEBAQEACRoCAhUVIh0ZGRYWGQEdGRkYAgAYGh0YGB8CGRkZGRkdAR8dHwEBAQABCw8SEg8LAAEcIiIDGRYXFxkDHhgWFhYZARgZGAEAEQECAhUbAx0YGRkZAR8YGR0aABkaGhoaAR4eHx4bAQEBGgEABg0OAAMCFRUDGRYWFhkDGxgZFhkYAQMYHQEAEgEaGgECGx4eHhsBARoaGgAVDAwAGQsAAxoCHAMdGRkZGB4CHx0YGB8BAQEBADYMDg4LAB8BAQICAgICAAEBAgICAgAcDQwMDQAaCw8PDQwARg0SDg4LDAAaDAwASA4ODwwA/w==",{"tail":{"pivot":[16,55],"keep":[[4,65],[3,36],[17,35],[24,39],[21,45],[18,49],[19,55],[17,61],[15,64]]},"rear":{"pivot":[26,57],"keep":[[9,80],[9,60],[19,55],[27,50],[33,51],[30,61],[29,72],[28,82]],"cut":[[[4,65],[3,36],[17,35],[24,39],[21,45],[18,49],[19,55],[17,61],[15,64]]]},"hind":{"pivot":[70,64],"keep":[[67,55],[81,56],[84,65],[92,76],[92,81],[75,81],[68,72],[64,63]],"cut":[[[39,18],[44,17],[48,10],[58,6],[63,8],[68,1],[84,14],[87,19],[95,18],[96,30],[102,27],[100,37],[94,42],[98,43],[93,60],[89,64],[79,64],[73,63],[70,58],[69,61],[64,56],[58,55],[54,51],[51,51],[47,48],[44,43],[46,37],[39,31]],[[73,53],[76,54],[82,56],[85,63],[81,65],[77,63],[74,60],[72,59]]]},"fore":{"pivot":[43,55],"keep":[[34,53],[42,47],[53,50],[55,57],[52,62],[54,74],[58,78],[58,84],[35,84],[36,77],[31,69],[31,58]],"cut":[[[39,18],[44,17],[48,10],[58,6],[63,8],[68,1],[84,14],[87,19],[95,18],[96,30],[102,27],[100,37],[94,42],[98,43],[93,60],[89,64],[79,64],[73,63],[70,58],[69,61],[64,56],[58,55],[54,51],[51,51],[47,48],[44,43],[46,37],[39,31]]]},"crown":{"pivot":[64,48],"keep":[[39,18],[44,17],[48,10],[58,6],[63,8],[68,1],[84,14],[87,19],[95,18],[96,30],[102,27],[100,37],[94,42],[98,43],[93,60],[89,64],[79,64],[73,63],[70,58],[69,61],[64,56],[58,55],[54,51],[51,51],[47,48],[44,43],[46,37],[39,31]],"cut":[[[73,53],[76,54],[82,56],[85,63],[81,65],[77,63],[74,60],[72,59]]]},"jaw":{"pivot":[75,56],"keep":[[73,53],[76,54],[82,56],[85,63],[81,65],[77,63],[74,60],[72,59]]},"body":{"pivot":[53,51],"keep":[[17,58],[17,45],[31,30],[41,27],[59,19],[72,45],[81,61],[68,64],[63,69],[66,80],[53,80],[50,72],[20,69]],"cut":[[[4,65],[3,36],[17,35],[24,39],[21,45],[18,49],[19,55],[17,61],[15,64]],[[9,80],[9,60],[19,55],[27,50],[33,51],[30,61],[29,72],[28,82]],[[67,55],[81,56],[84,65],[92,76],[92,81],[75,81],[68,72],[64,63]],[[34,53],[42,47],[53,50],[55,57],[52,62],[54,74],[58,78],[58,84],[35,84],[36,77],[31,69],[31,58]],[[39,18],[44,17],[48,10],[58,6],[63,8],[68,1],[84,14],[87,19],[95,18],[96,30],[102,27],[100,37],[94,42],[98,43],[93,60],[89,64],[79,64],[73,63],[70,58],[69,61],[64,56],[58,55],[54,51],[51,51],[47,48],[44,43],[46,37],[39,31]],[[73,53],[76,54],[82,56],[85,63],[81,65],[77,63],[74,60],[72,59]]]}}],"1235":[106,88,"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",{"plume":{"pivot":[45,41],"keep":[[1,65],[1,36],[9,32],[11,30],[10,24],[25,15],[39,11],[44,11],[44,21],[40,22],[40,31],[49,39],[52,42],[46,44],[46,48],[40,52],[42,59],[33,61],[31,54],[15,54],[12,64]]},"mantle":{"pivot":[77,55],"keep":[[58,80],[61,67],[64,61],[67,56],[71,52],[81,47],[86,41],[89,36],[86,31],[94,31],[102,41],[102,58],[97,61],[94,68],[88,67],[84,66],[81,67],[76,70],[70,72],[63,79]]},"curl":{"pivot":[31,70],"keep":[[5,69],[10,59],[19,53],[31,53],[34,60],[36,65],[35,68],[30,71],[26,75],[23,81],[9,82]]},"head":{"pivot":[62,39],"keep":[[43,4],[56,1],[66,5],[77,8],[82,14],[91,17],[94,31],[79,31],[72,30],[68,33],[75,38],[75,40],[69,40],[66,42],[57,36],[51,34],[47,35],[47,27],[52,23],[52,20],[42,17]]},"foot":{"pivot":[85,70],"keep":[[74,76],[75,70],[84,66],[94,66],[95,72],[104,78],[104,86],[84,86],[83,80]],"cut":[[[58,80],[61,67],[64,61],[67,56],[71,52],[81,47],[86,41],[89,36],[86,31],[94,31],[102,41],[102,58],[97,61],[94,68],[88,67],[84,66],[81,67],[76,70],[70,72],[63,79]]]},"claw":{"pivot":[55,54],"keep":[[50,47],[57,46],[63,53],[60,66],[60,76],[68,81],[67,86],[45,86],[43,78],[46,68],[45,56]],"cut":[[[58,80],[61,67],[64,61],[67,56],[71,52],[81,47],[86,41],[89,36],[86,31],[94,31],[102,41],[102,58],[97,61],[94,68],[88,67],[84,66],[81,67],[76,70],[70,72],[63,79]]]},"body":{"pivot":[53,50],"keep":[[34,20],[47,20],[53,23],[72,36],[85,31],[91,41],[96,56],[88,69],[96,87],[79,87],[73,75],[72,71],[65,78],[58,80],[31,87],[18,84],[19,69],[32,55]],"cut":[[[1,65],[1,36],[9,32],[11,30],[10,24],[25,15],[39,11],[44,11],[44,21],[40,22],[40,31],[49,39],[52,42],[46,44],[46,48],[40,52],[42,59],[33,61],[31,54],[15,54],[12,64]],[[58,80],[61,67],[64,61],[67,56],[71,52],[81,47],[86,41],[89,36],[86,31],[94,31],[102,41],[102,58],[97,61],[94,68],[88,67],[84,66],[81,67],[76,70],[70,72],[63,79]],[[5,69],[10,59],[19,53],[31,53],[34,60],[36,65],[35,68],[30,71],[26,75],[23,81],[9,82]],[[43,4],[56,1],[66,5],[77,8],[82,14],[91,17],[94,31],[79,31],[72,30],[68,33],[75,38],[75,40],[69,40],[66,42],[57,36],[51,34],[47,35],[47,27],[52,23],[52,20],[42,17]],[[74,76],[75,70],[84,66],[94,66],[95,72],[104,78],[104,86],[84,86],[83,80]],[[50,47],[57,46],[63,53],[60,66],[60,76],[68,81],[67,86],[45,86],[43,78],[46,68],[45,56]]]}}],"1236":[128,104,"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",{"head":{"pivot":[73,60],"keep":[[54,36],[58,36],[63,25],[69,25],[74,16],[84,13],[95,19],[97,29],[103,35],[103,39],[119,24],[127,32],[126,69],[111,76],[108,79],[101,76],[99,77],[95,76],[91,78],[88,79],[83,80],[79,72],[74,70],[64,71],[65,68],[68,63],[58,60],[55,55],[57,52],[54,47],[51,44],[54,40],[54,37]],"cut":[[[90,72],[94,72],[97,72],[101,73],[102,77],[101,80],[100,82],[96,82],[94,80],[92,78],[90,75]],[[97,7],[119,6],[127,20],[120,29],[112,29],[110,34],[107,39],[101,39],[95,30]]]},"jaw":{"pivot":[92,74],"keep":[[90,72],[94,72],[97,72],[101,73],[102,77],[101,80],[100,82],[96,82],[94,80],[92,78],[90,75]]},"paw":{"pivot":[56,68],"keep":[[49,64],[56,62],[62,68],[68,69],[73,74],[82,79],[87,88],[87,95],[80,98],[68,104],[60,104],[55,94],[49,87],[46,77]]},"body":{"pivot":[64,62],"keep":[[0,76],[10,57],[20,45],[37,37],[40,36],[49,39],[55,37],[63,34],[88,62],[94,71],[110,79],[110,89],[104,94],[89,92],[63,104],[16,104],[0,99]],"cut":[[[54,36],[58,36],[63,25],[69,25],[74,16],[84,13],[95,19],[97,29],[103,35],[103,39],[119,24],[127,32],[126,69],[111,76],[108,79],[101,76],[99,77],[95,76],[91,78],[88,79],[83,80],[79,72],[74,70],[64,71],[65,68],[68,63],[58,60],[55,55],[57,52],[54,47],[51,44],[54,40],[54,37]],[[90,72],[94,72],[97,72],[101,73],[102,77],[101,80],[100,82],[96,82],[94,80],[92,78],[90,75]],[[49,64],[56,62],[62,68],[68,69],[73,74],[82,79],[87,88],[87,95],[80,98],[68,104],[60,104],[55,94],[49,87],[46,77]]]}}],"1237":[128,104,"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",{"wingL":{"pivot":[52,52],"keep":[[0,41],[9,33],[9,29],[20,15],[14,17],[18,10],[26,10],[30,2],[52,3],[52,15],[44,17],[40,25],[40,31],[42,36],[50,44],[48,47],[49,52],[45,52],[45,57],[39,58],[38,59],[26,58],[21,63],[17,75],[17,88],[10,84],[0,70]],"cut":[[[28,4],[32,4],[31,9],[28,9]],[[12,12],[16,12],[16,17],[12,17]],[[28,58],[33,58],[33,63],[28,63]],[[24,63],[35,63],[35,68],[24,68]]]},"wingR":{"pivot":[73,52],"keep":[[77,45],[86,36],[81,27],[88,17],[79,11],[79,4],[102,4],[104,11],[111,19],[118,25],[128,31],[128,73],[115,89],[109,89],[106,65],[100,60],[92,58],[80,57],[84,55],[79,53],[84,49],[79,49]],"cut":[[[80,15],[88,15],[88,35],[81,35]]]},"chest":{"pivot":[63,55],"keep":[[46,47],[49,45],[54,43],[54,39],[59,42],[66,40],[76,42],[82,46],[85,57],[87,59],[96,60],[95,65],[82,67],[73,68],[69,77],[61,85],[58,76],[57,69],[46,68],[45,61],[46,54]]},"neck":{"pivot":[70,46],"keep":[[40,22],[46,22],[54,15],[61,12],[81,12],[80,18],[87,17],[85,25],[86,31],[81,33],[85,37],[78,43],[75,42],[72,36],[66,44],[62,39],[58,37],[56,34],[53,33],[53,31],[48,32],[40,33]]},"lower":{"pivot":[56,31],"keep":[[44,36],[49,33],[54,30],[57,32],[56,35],[50,40],[47,41],[44,38]]},"legL":{"pivot":[54,66],"keep":[[45,62],[50,62],[55,65],[61,68],[57,80],[50,85],[48,88],[53,99],[46,104],[19,104],[20,92],[29,92],[36,89],[39,81],[38,78],[41,71]]},"legR":{"pivot":[74,66],"keep":[[72,64],[77,63],[87,67],[91,75],[91,85],[84,88],[91,91],[100,92],[101,104],[70,104],[73,95],[78,94],[72,89],[71,84],[76,84],[73,79]]},"tail":{"pivot":[35,89],"keep":[[19,71],[26,66],[29,60],[44,60],[47,66],[38,72],[34,79],[34,83],[39,84],[33,91],[28,92],[19,87]]},"base":{"pivot":[63,55],"keep":[[46,67],[82,67],[78,78],[69,89],[58,96],[51,97],[46,94],[49,87],[53,89],[56,85],[45,76]]},"fin":{"pivot":[86,73],"keep":[[86,66],[101,65],[107,72],[107,91],[103,96],[101,96],[99,86],[91,81],[86,75]]},"flame":{"pivot":[114,12],"keep":[[109,1],[116,0],[120,10],[117,16],[111,17],[109,13]]}}],"1238":[128,104,"AAAAAH9RMf9zQRz/e0EY/6NvQ//Nl2L/7sCH/6JsQf+FShz/9tqx/5VqYP+8fi//RSkh/9vCn//rynj/+eXG//K+SP9RMiX/8M+L/+2wOP9mPyD/4rhM/2AwHf/VsWP/k2ZG/+SwWf/nr0n/NR8h/4BYLv9wOBn/8dac/3NKK/9eOiv/yr68/+POr//016z/zqyC/004Ov9zVk7/2aFM/4VaPv/tx2v/35Yx/969ef+WVRn/5Z87/+W9Y//768//040y/9F+I/+xbCP/m18c/8d7Kf+pZh7/PCcr/0cxL/+Aal//Qys1/8agU//00mj/vnEj/7N3Kf+NWCj/YUZA//jgt/+saTL/pISC/3VdYv+veDz/xYo4/6FiLP9OO1P/zptA/zIiLP/XoCr/9t6O/2RFLv9KN1z/alF3/3xfff92XnT/8tS5/5JeM/9YRVb/xZ9w/zspRv/446X/8MlX/z0tPf8yIjT/im2D/2RLTP+JW1f/Khsy/1Y2NP/Ok1f/eZ2d/2Kz5f9TRE3/KRon/3VPOv+LUxz/uohR/01Ekv8+c8n/Zldk/86xoP+1fmH/9Np6/9urNP/kt4v/5c/Q/9/Fx/9ALU7/xai4/1pEbf/Vucf/wp6m/1dFhf9oV5n/u5GL/0g5f/9TPGv/Y1Bb/72ivP+Ia47/NiU7/6dwX/8uHkP/x67D/82tuv9wWWz/IBo8/8u1yP/y5uj/aE6K/0U0Rf9qQlP/WCg+/761vv/l29z/q5+n/0s2TP9FMVX/3MbV/15FYP9dQZj/GxIq///98/9UOkb/7tzb/8/Eyf/Vv8//4tDe/7OZqP8vIDv/yPb////eev/t3OX/mHJ8/6SLnf/37u3/3L27/7issf/58/L/9OTd/9rO0f9kS2f/IhUh/4Jmhf+kiKb/+u3f/0YxY//TtLD/NCJF/yQWLv84JVD/qoiV/1Q+X/+WeZX/Pytb/ygZPP+0kqj//fn3/3NXe/8gEyn/spq1/6qOrf+ti6H/6KY9/5Nwi//EpLH/STZu/72dsP9jSXT/c16H/yMVNv/23cL/QTF2/y8hUP84KWX/eGKT/0AujP/Gn5b/4cCv/8qqrf/p0MX/7djU/z0sbP/89e3/9t/O/6B9jf/au8T/m32e/ycaRv/z18j/pmTF/0whbv+Ye7v/1LW//zMlXP8qHE//tpec/+jIuv9eJIj/vIjV/5RMr/+igp7/gDia/0MgXf8sH1b/jXGZ/5N6pf9gM67/w6Tq/6153P93OcD/hkPL/2dlrv+93vL/+/Lm/z4wov/gqv//hFB0/1JDrv+1j23/OCl4/zopg/8xI2X/MyVv/y0fXf9FNJn/Pi2W/1pDuv+Lfdb/TTim/0Y7v//55tT/Rzaw/1Q5uP9qV8X/dmje/0szlf9dWtD/UUPI/11U3v9vVdb/nojp/0ZM1f+Nb+L/dEbR/w==","AP8A/wAuAQEBAQAPAgMAaAQFBQYGBQQAAgUADAcIAA4BAFcEBgkJBgEBAAMECQAMCgsADAYJCQkBAQBDBAUEAAwECQkJBgEABAEGCQkJBAAJDA0ODAANBQYJCQkBAQA/BgkEAAwECQkGBgEABwEJAQAKDA8QEQAOAQEGCQkJBAQADQEALgUJCQEACgQJCQkGAQAKBQACAwsABxESExQABggVFgAHAQUGCQkFAQALBQkJBQArBQkJBAEAAgkGAAUFCQkGBgEADxcYAAQMDBcZExobAAQWGBwACgUGCQkJBAAEAQEABQEGCQUAKgUJBgYJCQUABgQJCQYGAQAQHR4fDBsgISISIxMaJA0lGwwmIxEACwQFBgkJBgEAAQEGCQYABQEJCQkBACYFAQkGBgYBAAgJCQkJAQYAEAwnHigiKRoqKg0rKiwtLg0kLzAADQEGCQkJCQACAQEFBgAEAQYJCQQAJQQJCQYFAQAJBAkJBgYGAQAQDBQtIzEyMjIUKxACMzI0MR4qFgwADQEJBgkJAQAEBAUBAQEFBQYGCQEAJAYJBQUEAAkBCQYGBAEACTUsAAYbJh4xGgsMNiY3KxMMODkMOjs8FygMAAUDMBYABQEGBgkJAQAFBAUFBAQFBgYJAQAiBAYBBAQACQEGCQYBAAsIPSI+AwADP0AwQT0NNkJCQxwnN0JCNysLREUnJAwAARYDDS4WAAYFBAkGBgUABwEFBQQEBgYJAQAhAQQAAQQEAAkFBgUADzMtQCsRNx40Rjc/OjolODcgFCZHJRdINklENC04IB4aSgwACAQEBgYGBQAIBAUEAQQGBQAkBAAKBgUEABAUMC1LQDRBSTg4TCpMTT8kJzdONhcgT1A2MjFRHjEDGwALBAQACwQFBQUBBgAjBQUACgEAEwxSMxlLHzc4OFMMVFVMVlcnWDYoWVpaWxceLTwMGwAPAQEBAQAHBAQAJQYGACAbF0Y1PA4cN0cMEDopLlwQHysLXVheKyoyCF8bABAGCQkGAQAHAQUAJAUBAB82DBJEGzdGQVc6EUgTJ2BhPzBXMiYiRhZiY1IwZAARBAUJCQkEAQAFBAYAIgQBAA9lZT4+AA0bZjBESVpPYz5FLRU9LmdoTBI0GS4IG2JpYgdFJzYAEgUGCQkJBgUABAYJACEEAA09CzI9PT09Sko1AAcWHQJUMDwIXj8/Pzdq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",{"robe":{"pivot":[64,50],"keep":[[51,54],[59,49],[65,50],[71,48],[78,54],[83,57],[88,64],[97,69],[113,72],[113,86],[102,93],[85,94],[73,95],[67,103],[62,103],[58,94],[43,95],[24,92],[17,83],[17,71],[27,70],[38,68],[45,61]],"cut":[[[17,87],[22,87],[28,93],[27,98],[15,92]],[[101,91],[107,88],[111,89],[112,95],[101,95]]]},"body":{"pivot":[64,50],"keep":[[51,33],[77,33],[80,37],[75,41],[79,52],[82,63],[78,66],[71,58],[66,57],[64,62],[62,58],[56,57],[48,64],[49,57],[55,42],[50,39]]},"face":{"pivot":[64,34],"keep":[[46,24],[80,24],[86,37],[84,40],[69,34],[65,33],[59,34],[49,39],[44,38]]},"crown":{"pivot":[64,23],"keep":[[45,15],[53,14],[54,8],[62,8],[65,2],[69,11],[77,8],[76,13],[84,13],[87,22],[84,26],[71,25],[65,26],[55,24],[44,26]]},"upperL":{"pivot":[52,39],"keep":[[44,37],[48,39],[52,38],[53,41],[48,46],[43,48],[39,44],[38,40]]},"foreL":{"pivot":[44,44],"keep":[[31,25],[41,25],[42,31],[39,34],[47,42],[45,47],[39,45],[36,40],[35,36],[32,35],[31,31]]},"upperR":{"pivot":[77,39],"keep":[[74,37],[77,37],[83,41],[87,38],[90,43],[87,47],[83,46],[77,43]]},"foreR":{"pivot":[85,44],"keep":[[84,41],[88,31],[88,26],[93,24],[101,24],[97,32],[92,34],[89,45],[86,47],[83,45]]},"lowerL":{"pivot":[54,43],"keep":[[48,50],[52,43],[55,41],[58,42],[54,50],[49,55],[44,55],[45,51]]},"wristL":{"pivot":[48,53],"keep":[[24,43],[34,42],[47,50],[51,51],[50,55],[45,56],[34,51],[27,52]]},"lowerR":{"pivot":[76,43],"keep":[[73,42],[76,42],[80,49],[85,51],[85,57],[78,55],[75,51]]},"wristR":{"pivot":[82,53],"keep":[[78,49],[87,51],[92,52],[98,51],[104,53],[106,53],[106,60],[94,61],[81,56]]},"star":{"pivot":[28,50],"keep":[[27,51],[30,51],[30,56],[36,59],[36,68],[22,69],[19,59],[27,55]]},"orb":{"pivot":[100,49],"keep":[[91,39],[111,39],[111,54],[104,54],[102,52],[97,51],[92,52]]},"arcL":{"pivot":[64,48],"keep":[[10,12],[19,1],[53,1],[53,6],[33,19],[12,26]]},"arcR":{"pivot":[64,48],"keep":[[76,4],[91,1],[117,9],[117,39],[101,39],[97,32],[101,23],[88,18]]}}],"1239":[128,104,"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",{"near":{"pivot":[39,55],"keep":[[7,79],[4,66],[8,49],[8,35],[15,30],[20,28],[21,13],[29,9],[34,10],[42,2],[47,11],[55,16],[54,32],[50,45],[45,69],[36,79],[26,98],[20,86],[14,79]]},"far":{"pivot":[94,55],"keep":[[77,20],[81,10],[89,4],[96,11],[102,15],[105,24],[112,29],[117,41],[121,77],[115,91],[109,86],[97,75],[92,69],[91,57],[90,47],[83,39],[80,32]],"cut":[[[55,13],[67,18],[69,15],[76,18],[81,34],[89,41],[92,49],[89,49],[87,48],[87,53],[84,55],[80,55],[78,51],[74,51],[72,54],[74,58],[77,60],[72,61],[68,59],[65,56],[60,52],[60,49],[58,48],[56,47],[55,42],[49,40],[49,28],[55,28]]]},"head":{"pivot":[66,55],"keep":[[55,13],[67,18],[69,15],[76,18],[81,34],[89,41],[92,49],[89,49],[87,48],[87,53],[84,55],[80,55],[78,51],[74,51],[72,54],[74,58],[77,60],[72,61],[68,59],[65,56],[60,52],[60,49],[58,48],[56,47],[55,42],[49,40],[49,28],[55,28]],"cut":[[[7,79],[4,66],[8,49],[8,35],[15,30],[20,28],[21,13],[29,9],[34,10],[42,2],[47,11],[55,16],[54,32],[50,45],[45,69],[36,79],[26,98],[20,86],[14,79]]]},"claw":{"pivot":[50,76],"keep":[[38,77],[49,69],[56,72],[60,76],[64,88],[69,96],[66,102],[32,103],[33,89]],"cut":[[[7,79],[4,66],[8,49],[8,35],[15,30],[20,28],[21,13],[29,9],[34,10],[42,2],[47,11],[55,16],[54,32],[50,45],[45,69],[36,79],[26,98],[20,86],[14,79]]]},"body":{"pivot":[68,64],"keep":[[4,100],[9,65],[22,49],[40,29],[68,27],[106,33],[118,71],[124,101],[85,101],[79,96],[65,99],[36,103]],"cut":[[[7,79],[4,66],[8,49],[8,35],[15,30],[20,28],[21,13],[29,9],[34,10],[42,2],[47,11],[55,16],[54,32],[50,45],[45,69],[36,79],[26,98],[20,86],[14,79]],[[77,20],[81,10],[89,4],[96,11],[102,15],[105,24],[112,29],[117,41],[121,77],[115,91],[109,86],[97,75],[92,69],[91,57],[90,47],[83,39],[80,32]],[[55,13],[67,18],[69,15],[76,18],[81,34],[89,41],[92,49],[89,49],[87,48],[87,53],[84,55],[80,55],[78,51],[74,51],[72,54],[74,58],[77,60],[72,61],[68,59],[65,56],[60,52],[60,49],[58,48],[56,47],[55,42],[49,40],[49,28],[55,28]],[[38,77],[49,69],[56,72],[60,76],[64,88],[69,96],[66,102],[32,103],[33,89]]]}}],"1240":[128,104,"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",{"wing":{"pivot":[67,60],"keep":[[49,9],[53,2],[97,4],[109,7],[113,17],[120,31],[122,44],[120,76],[117,73],[114,64],[106,55],[100,48],[97,54],[92,54],[87,58],[74,58],[68,63],[65,59],[80,48],[85,44],[85,34],[80,30],[70,26],[65,16]],"cut":[[[96,1],[109,1],[109,10],[96,7]]]},"neck":{"pivot":[71,58],"keep":[[8,38],[23,39],[37,39],[42,35],[51,27],[60,23],[66,24],[70,28],[76,28],[79,32],[84,36],[85,46],[78,52],[71,57],[64,58],[65,51],[65,47],[53,46],[45,46],[39,48],[36,48],[34,46],[35,43],[25,43],[17,42],[8,41]],"cut":[[[37,37],[43,32],[47,29],[48,30],[39,38],[37,38]],[[8,36],[37,36],[37,39],[8,39]]]},"lower":{"pivot":[47,45],"keep":[[39,47],[43,46],[49,44],[56,47],[49,49],[42,56],[36,55]]},"armL":{"pivot":[66,62],"keep":[[60,51],[64,50],[69,64],[67,67],[59,65],[53,66],[51,72],[44,72],[44,64],[48,55],[56,52]]},"armR":{"pivot":[78,62],"keep":[[55,81],[64,75],[68,72],[73,63],[77,62],[83,62],[82,67],[75,72],[79,76],[70,79],[66,81],[64,88],[54,88]],"cut":[[[55,87],[59,86],[64,88],[55,88]]]},"chest":{"pivot":[70,61],"keep":[[62,54],[66,58],[71,53],[78,57],[87,57],[93,58],[88,69],[79,70],[75,77],[68,76],[56,78],[56,72],[62,68],[65,67]],"cut":[[[64,76],[68,72],[71,70],[77,71],[76,79],[64,79]]]},"coil":{"pivot":[83,67],"keep":[[75,57],[91,57],[104,54],[112,60],[116,70],[116,77],[111,80],[110,89],[104,95],[92,96],[83,99],[71,96],[68,90],[72,87],[65,83],[64,79],[69,78],[76,78],[76,76],[85,72],[87,73],[88,70],[81,70],[71,68]],"cut":[[[76,73],[80,73],[80,77],[76,77]]]},"tail":{"pivot":[75,89],"keep":[[16,72],[29,69],[41,71],[47,73],[50,73],[54,74],[57,75],[64,77],[67,85],[78,88],[84,90],[84,96],[79,102],[60,104],[31,102],[21,98],[19,91],[14,85]],"cut":[[[55,81],[59,77],[67,77],[69,89],[55,89]],[[43,66],[58,66],[57,72],[43,72]]]}}],"1241":[128,104,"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",{"head":{"pivot":[64.5,31],"keep":[[49,15],[57,10],[56,9],[60,7],[69,7],[72,10],[79,14],[79,38],[77,38],[74,39],[71,38],[67,39.6],[64.5,41],[62,39.6],[60,39],[58,38],[54,39],[53,38],[49,38]],"cut":[[[44,9],[53,1],[74,1],[86,10],[86,19],[81,19],[79,12],[75,11],[75,9],[71,9],[68,6],[61,6],[56,9],[53,9],[49,17],[49,20],[43,20]]]},"halo":{"pivot":[64.5,31],"keep":[[44,9],[53,1],[74,1],[86,10],[86,19],[81,19],[79,12],[75,11],[75,9],[71,9],[68,6],[61,6],[56,9],[53,9],[49,17],[49,20],[43,20]]},"body":{"pivot":[64.5,56],"keep":[[13,102],[13,92],[27,85],[36,74],[42,60],[41,54],[48,50],[49,40],[52,40],[55,44],[55,33],[74,33],[74,44],[77,40],[80,40],[81,50],[88,54],[87,60],[93,74],[102,85],[116,92],[116,102],[59,103]],"cut":[[[45,58],[52,57],[57,61],[55,73],[57,77],[56,81],[53,86],[53,90],[58,94],[60,101],[50,103],[25,104],[27,94],[34,88],[35,85],[39,79],[38,73],[42,66],[43,60]],[[84,58],[77,57],[72,61],[74,73],[72,77],[73,81],[76,86],[76,90],[71,94],[69,101],[79,103],[104,104],[102,94],[95,88],[94,85],[90,79],[91,73],[87,66],[86,60]],[[7,46],[7,40],[11,28],[7,26],[11,19],[19,11],[34,2],[43,0],[42,33],[49,38],[53,40],[51,49],[46,48],[39,44],[35,43],[27,40],[22,35],[18,38]],[[122,46],[122,40],[118,28],[122,26],[118,19],[110,11],[95,2],[86,0],[87,33],[80,38],[76,40],[78,49],[83,48],[90,44],[94,43],[102,40],[107,35],[111,38]],[[0,50],[16,41],[28,40],[37,43],[44,47],[47,48],[50,50],[43,54],[43,57],[34,60],[19,61],[14,58],[9,57],[2,60],[0,60]],[[129,50],[113,41],[101,40],[92,43],[85,47],[82,48],[79,50],[86,54],[86,57],[95,60],[110,61],[115,58],[120,57],[127,60],[129,60]],[[0,98],[1,81],[14,73],[16,61],[32,60],[39,59],[44,59],[43,66],[39,69],[38,74],[34,76],[29,81],[14,91],[11,93],[5,99]],[[129,98],[128,81],[115,73],[113,61],[97,60],[90,59],[85,59],[86,66],[90,69],[91,74],[95,76],[100,81],[115,91],[118,93],[124,99]]]},"highL":{"pivot":[50,45],"keep":[[7,46],[7,40],[11,28],[7,26],[11,19],[19,11],[34,2],[43,0],[42,33],[49,38],[53,40],[51,49],[46,48],[39,44],[35,43],[27,40],[22,35],[18,38]],"cut":[]},"highR":{"pivot":[79,45],"keep":[[122,46],[122,40],[118,28],[122,26],[118,19],[110,11],[95,2],[86,0],[87,33],[80,38],[76,40],[78,49],[83,48],[90,44],[94,43],[102,40],[107,35],[111,38]],"cut":[]},"midL":{"pivot":[47,52],"keep":[[0,50],[16,41],[28,40],[37,43],[44,47],[47,48],[50,50],[43,54],[43,57],[34,60],[19,61],[14,58],[9,57],[2,60],[0,60]],"cut":[]},"midR":{"pivot":[82,52],"keep":[[129,50],[113,41],[101,40],[92,43],[85,47],[82,48],[79,50],[86,54],[86,57],[95,60],[110,61],[115,58],[120,57],[127,60],[129,60]],"cut":[]},"lowL":{"pivot":[41,63],"keep":[[0,98],[1,81],[14,73],[16,61],[32,60],[39,59],[44,59],[43,66],[39,69],[38,74],[34,76],[29,81],[14,91],[11,93],[5,99]],"cut":[]},"lowR":{"pivot":[88,63],"keep":[[129,98],[128,81],[115,73],[113,61],[97,60],[90,59],[85,59],[86,66],[90,69],[91,74],[95,76],[100,81],[115,91],[118,93],[124,99]],"cut":[]},"armL":{"pivot":[48,61],"keep":[[45,58],[52,57],[57,61],[55,73],[57,77],[56,81],[53,86],[53,90],[58,94],[60,101],[50,103],[25,104],[27,94],[34,88],[35,85],[39,79],[38,73],[42,66],[43,60]],"cut":[[[0,98],[1,81],[14,73],[16,61],[32,60],[39,59],[44,59],[43,66],[39,69],[38,74],[34,76],[29,81],[14,91],[11,93],[5,99]],[[0,50],[16,41],[28,40],[37,43],[44,47],[47,48],[50,50],[43,54],[43,57],[34,60],[19,61],[14,58],[9,57],[2,60],[0,60]]]},"armR":{"pivot":[81,61],"keep":[[84,58],[77,57],[72,61],[74,73],[72,77],[73,81],[76,86],[76,90],[71,94],[69,101],[79,103],[104,104],[102,94],[95,88],[94,85],[90,79],[91,73],[87,66],[86,60]],"cut":[[[129,98],[128,81],[115,73],[113,61],[97,60],[90,59],[85,59],[86,66],[90,69],[91,74],[95,76],[100,81],[115,91],[118,93],[124,99]],[[129,50],[113,41],[101,40],[92,43],[85,47],[82,48],[79,50],[86,54],[86,57],[95,60],[110,61],[115,58],[120,57],[127,60],[129,60]]]}}]};
// 星脈Ⅱ　リスヴェリア・ガルディザ・レガリアス
(()=>{
  const {sin,cos,PI,min,max,abs}=Math, TAU=2*PI, both=[-1,1];
  const ink='#231b45', plum='#5b327c', amethyst='#a954da', lilac='#f5baff',
    bark='#a05644', gold='#ffb838', honey='#ffe788', light='#fffde4',
    azure='#2546a8', blue='#397afa', sky='#5bdbff', foam='#cdffff',
    stone='#615782', slate='#9a9cba', pearl='#ede4d7', sea='#24b8be';
  const drift=(a,b,k)=>a+(b-a)*k, fit=(x,a,b)=>max(a,min(b,x));
  function brush(g,x,y,sx=1,sy=sx,a=0){
    const dx=sx*cos(a),dy=sx*sin(a),ux=-sy*sin(a),uy=sy*cos(a);
    return (fill,...path)=>{
      const coords=[];
      for(let i=0;i<path.length;i+=2)
        coords.push([x+path[i]*dx+path[i+1]*ux,y+path[i]*dy+path[i+1]*uy]);
      g.poly(fill,coords);
    };
  }
  const umber='#622e51', ochre='#c87b38', jade='#127875',
    deep='#122553',steel='#536692',tile='#bbd1d4';
  const age=g=>g.age??g.ms;
  // A hand-inked stem, conduit or rib with varying thickness.
  function rib(g,anchors,shade,body,rim){
    for(let i=1;i<anchors.length;i++){
      const [x,y,w]=anchors[i-1],[X,Y,W]=anchors[i];
      const len=Math.hypot(Y-y,X-x)||1,a=(y-Y)/len,b=(X-x)/len;
      const strip=(c,m,n)=>g.poly(c,[[x+a*w*m,y+b*w*m],[X+a*W*m,Y+b*W*m],[X+a*W*n,Y+b*W*n],[x+a*w*n,y+b*w*n]]);
      strip(shade,-1,1);strip(body,-.82,.38);
      if(w>1.9)strip(rim,-.76,-.47);
    }
  }
  function jewel(g,x,y,w,h,dark,mid,hi,a=0){
    const p=brush(g,x,y,w,h,a);
    p(ink, 0,-1.1, 1.1,-.2, .85,.58, 0,1.13, -.85,.58, -1.1,-.2);
    p(dark,0,-1,1,-.2,.75,.48,0,1,-.75,.48,-1,-.2);
    p(mid,0,-1,.6,-.15,0,.84,-1,-.2);
    p(hi,0,-1,-.29,-.05,0,.84,-.9,-.24);
    p(light,0,-1,-.29,-.05,-.9,-.24);
    p(hi,.6,-.15,1,-.2,.75,.48,0,1);
  }
  // Expanding, broken rays leave the target clear in the middle.
  function rays(g,x,y,k,n,r,c,d,ys=1){
    if(k<=0||k>=1)return;
    const v=k*(2-k);
    for(let i=0;i<n;i++){
      const angle=TAU*(i+.35*g.rnd(i+59))/n, len=r*(.54+.6*g.rnd(i+17));
      const p=brush(g,x,y,1,1,angle), wide=(1-k)*(2+g.rnd(47+i)*5)*ys;
      p(i%2?c:d, len*k*k,0, len*v*.82,-wide, len*v,0, len*v*.82,wide);
    }
  }
  function chips(g,x,y,k,pal,n=22,span=115){
    if(k<=0||k>=1)return;
    for(let i=0;i<n;i++){
      const a=TAU*g.rnd(i+117), r=span*(.45+.68*g.rnd(i+35))*k*(2-k);
      const v=(1-k*k)*(1.5+6*g.rnd(i+56)), px=x+cos(a)*r, py=y+sin(a)*r*.69-54*k+81*k*k;
      const p=brush(g,px,py,v,v,a+7*k);
      p(pal[0],-1,-.4,.1,-1,1,.1,.5,.9,-.7,.7);
      p(pal[1],-1,-.4,.1,-1,1,.1,.2,.37,-.7,.7);
      p(pal[2],-1,-.4,.1,-1,1,.1,-.1,-.24);
      if(i%4===0)g.star(light,px,py,3*sin(PI*k));
    }
  }
  // Native cel pivots. Bind the effects to moving fingertips, horns and pendants.
  function figure(g,n,x,y,s,d,angle,u,v){
    const a=s*cos(angle),b=s*sin(angle);
    const at=(i,j)=>[x+a*d*(i-u)-b*(j-v),y+b*d*(i-u)+a*(j-v)];
    const part=(name,i,j,theta=0,light=0)=>g.puppet(n,name,...at(i,j),s,angle+d*theta,d,light);
    const patch=(col,i,j,r,h)=>g.oval(col,...at(i,j),s*r,s*h);
    const joint=(i,j,theta)=>(p,q)=>[i+(p-i)*cos(theta)-(q-j)*sin(theta),j+(p-i)*sin(theta)+(q-j)*cos(theta)];
    return {at,part,patch,joint};
  }
  function dawn(g,x,y,s,d,a,flap,nod,reach,glow){
    const {at,part,patch,joint}=figure(g,1235,x,y,s,d,a,53,50);
    const swing=-1.27*reach+.08*flap,tilt=-.07+.17*flap;
    // The exposed shoulder folds behind the breast as the near claw comes up.
    patch(ink,52,54,16,13);
    patch('#362253',58,61,16,8);
    patch('#523468',60,56,17,7);
    patch('#916882',58,53,15,5);
    patch('#795182',61,46,13,9);
    patch('#ffdabd',63,41,7,5);
    patch(ink,76,58,12,15);
    patch('#64427d',80,59,10,11);
    patch('#ffe5c7',81,66,5,7);
    patch(ink,32,64,6,7);
    part('foot',85,70,reach*.15,-.14);
    part('curl',31,70,-.13+.28*sin(age(g)*.009)-.2*reach);
    part('plume',45,41,.26*flap-.22*reach);
    part('body',53,50);
    part('head',62,39,nod);
    part('mantle',77,55,tilt,.14*glow);
    part('claw',55,54,swing,.14*glow);
    return {fruit:at(73,46),paw:at(...joint(55,54,swing)(55,81))};
  }
  function quake(g,x,y,s,d,a,head,step,roar,charge){
    const {at,part,patch,joint}=figure(g,1236,x,y,s,d,a,64,62);
    const neck=joint(73,60,head),jaw=neck(92,74);
    // A collar sits beneath the crown and keeps the shoulder whole during recoil.
    patch('#261635',61,57,20,16);
    patch('#50263e',62,55,16,13);
    patch('#a3592e',58,60,17,6);
    patch('#ffca60',56,58,14,3);
    patch('#231536',82,69,13,11);
    patch('#3b2146',89,75,9,7);
    patch('#5b3155',94,79,6,4);
    part('body',64,62);
    part('paw',56,68,-.7*step);
    patch('#33142e',...neck(95,74),5,4);
    patch('#a72c47',...neck(96,75),3,3);
    part('jaw',...jaw,head+.29*roar);
    part('head',73,60,head,charge*.16);
    return {horns:[[114,29],[122,42],[124,57]].map(p=>at(...neck(...p))),paw:at(...joint(56,68,-.7*step)(75,95))};
  }
  function palace(g,x,y,s,d,a,lift,fold,step,light){
    const {part,patch}=figure(g,1239,x,y,s,d,a,68,64);
    const turn=.31*fold;
    // The two shields open around the neck, with a dark blue lining.
    patch(ink,71,55,34,23);
    patch('#20206e',74,52,25,18);
    patch('#433387',52,55,17,19);
    patch('#24499f',94,56,11,20);
    patch(ink,48,75,12,13);
    patch('#543167',48,72,10,12);
    patch('#e08335',52,70,7,5);
    patch('#a77685',65,54,8,7);
    patch('#ffe0c4',68,56,5,5);
    part('far',94,55,turn,-.125);
    part('body',68,64);
    part('claw',50,76,-.54*step);
    part('head',66,55,-.23*lift);
    part('near',39,55,-turn,.13*light);
  }
  // リスヴェリア　翼の薄氷が三枚の爪へ。
  function talon(g,x,y,d,r,sweep){
    // Thumb-side first. The third talon closes in front of the others.
    for(let j=1;j>=-1;j--){
      const span=15+7*r, scale=.64+.43*r;
      const p=brush(g,x+d*span*j,y+4*abs(j)+6*r,d*scale,scale,(j*(.32-.16*sweep)-.43*sweep)*d);
      p(ink,-12,-9,-5,-18,6,-13,12,-3,11,15,9,23,3,31,-8,38,-4,25,-11,8);
      p(plum,-11,-7,-4,-16,7,-10,10,1,8,18,0,10,-7,9);
      p('#928deb',-10,-7,0,-12,6,-6,5,7,-8,8);
      p(foam,-9,-7,-1,-13,7,-10,-2,-6);
      p(azure,-7,5,6,0,10,9,8,20,-6,35,-1,24);
      p(sky,-7,5,6,0,7,9,3,20,-6,35,-1,24);
      p(foam,-7,5,2,2,3,15,-2,25);
      p(light,-6,5,-3,4,0,19,-2,24);
      p(blue,3,8,7,10,2,22);
      p(honey,-10,0,-3,-5,7,-4,10,3,4,-1,-6,2,-7,7);
    }
  }
  function foamRun(g,x,y,d,k){
    if(k<=0||k>=1)return;
    const r=sin(PI*k),p=brush(g,x+d*k*89,y-10*k,d*r,r);
    p(deep,-69,5,-24,-3,-9,-11,1,-26,14,-31,30,-27,39,-16,25,-20,21,-14,36,-4,55,0,38,7,0,13);
    p(azure,-66,4,-22,-2,-5,-14,4,-25,17,-29,32,-24,22,-18,12,-9,42,1,0,9);
    p(sea,-42,4,-9,-9,3,-24,18,-29,29,-23,17,-21,10,-8,21,-2,6,2);
    p(sky,-49,4,-11,-8,6,-27,21,-29,29,-23,14,-23,4,-16,-8,-4);
    p(foam,-31,0,-10,-10,4,-28,16,-32,31,-27,36,-19,22,-24,17,-21,12,-24,1,-18,-3,-11,-12,-7);
    p(foam,-2,5,10,1,20,2,27,-1,40,2,13,4);
    for(let i=0;i<7;i++){
      const a=g.rnd(i+233);
      g.oval(i%2?foam:sky,x+d*(76+54*a)*k,y+6-66*r*g.rnd(i+220),r*(1+a*2),r*1.4);
    }
  }
  function growth(g,x,y,r,sign){
    const p=brush(g,x,y,sign*r,r);
    p(umber,0,0,-6,-12,-11,-24,-13,-43,-10,-57,-24,-69,-39,-77,-51,-89,-67,-92,-43,-98,-16,-84,0,-74,11,-63,16,-43,11,-27,16,-12,42,-6,56,2,26,1,8,0);
    p(bark,2,0,-4,-16,-9,-30,-4,-52,-16,-71,-41,-83,-58,-94,-38,-94,-15,-82,-2,-73,9,-64,14,-43,8,-25,14,-10,34,-6,47,0);
    p(ochre,-4,-15,-9,-29,-5,-46,-11,-63,-26,-77,-45,-88,-30,-87,-8,-73,4,-62,9,-42,4,-24,11,-10,25,-3,5,-5);
    p(gold,-1,-23,-3,-45,-13,-66,-32,-81,-13,-72,-3,-61,4,-43,2,-26,8,-12);
    p(honey,3,-47,-9,-66,-21,-77,-12,-73,0,-59);
    p(umber,7,-28,10,-44,6,-57,12,-48,11,-32);
    p(ochre,2,-3,9,-7,12,-6,23,-2);
    p(honey,6,-15,18,-8,38,-4,20,-4,11,-8);
    p(umber,-2,-8,-11,-16,-20,-10,-42,0,-56,2,-17,1,4,-3,10,-8);
    p(ochre,-4,-11,-20,-9,-42,0,-22,-4,-8,-4,2,-8);
    p(gold,-4,-11,-20,-10,-33,-4,-17,-8,-8,-6);
  }
  function crown(g,x,y,r,d,id){
    if(r<.12)return;
    const sway=sin(age(g)*.006+id)*.09;
    const p=brush(g,x,y,r*d,r,sway);
    p('#123756',-22,4,-27,-3,-19,-11,-12,-10,-7,-19,4,-23,10,-17,16,-18,22,-14,22,-7,29,-5,23,2,12,3,9,10,-5,7,-18,13,-13,5);
    p('#116569',-23,3,-18,-9,-8,-9,-4,-17,4,-21,10,-13,17,-15,22,-8,26,-4,11,-2,9,7,-3,3,-15,8,-12,1);
    p('#289479',-20,-3,-13,-9,-6,-6,-4,-15,4,-20,10,-12,16,-13,23,-8,12,-9,2,-1,-2,-7,-6,-1);
    for(let i=0;i<8;i++){
      const u=i*6-20,v=-16+abs(u)*.44+5*g.rnd(id*8+i),T=i%2?5:-6;
      p(i%3?'#60c67e':gold,u,v+7,u-2,v+2,u+T,v-3,u+T*.7,v+3);
      p(i%2?'#c0db83':honey,u-2,v,u+T,v-3,u+T*.7,v);
    }
    p('#9bce79',-17,4,-12,-1,-7,-1,-12,1);
    p('#4aab91',6,3,12,-4,19,-3,9,1);
  }
  function ygg(g,x,y,k,ms){
    const grow=g.ease(224,407),leaves=g.ease(298,445),r=fit(y/119,.79,1.14);
    const base=y-50*r*grow;
    // Branches meet at the fork before the outer crown opens.
    for(const d of both){
      const a=d*k;
      for(let j=0;j<4;j++){
        const lx=x+a*[92,70,32,108][j],ly=base-[14,37,46,31][j]*k*r;
        crown(g,lx,ly,leaves*(j===2?.88:1.03),d,7+j*d);
      }
      const sites=[[0,0,8],[24,-9,7],[51,-13,6],[76,-27,4],[104,-29,2],[125,-45,.3]];
      for(const stem of [sites,[[45,-12,6],[59,-23,4],[63,-45,2],[55,-59,.7]],[[70,-25,3],[83,-42,2],[101,-57,.1]],
        [[80,-27,2],[105,-11,2],[123,-15,.4]],[[20,-11,4],[38,-28,3],[43,-43,1],[33,-50,.4]],
        [[18,-6,4],[48,4,2],[61,0,.4]]]){
        rib(g,stem.map(([u,v,w])=>[x+u*a,base+v*k*r,w*k]),umber,ochre,gold);
      }
    }
    if(grow>.4)crown(g,x-40*r*grow,y-87*r*grow,leaves*.92,-1,31);
    growth(g,x,y,grow*r,1);
    const p=brush(g,x,y,r*grow,r*grow);
    p(umber,-29,-1,-20,-11,0,-18,10,-34,17,-45,32,-50,46,-51,28,-44,16,-33,8,-17,-1,-10);
    p(ochre,-27,-2,-19,-10,-2,-17,8,-31,19,-44,34,-48,18,-40,6,-23,0,-14);
    p(gold,-16,-10,-2,-17,11,-35,19,-42,11,-31,1,-15);
    p(gold,-9,-31,-5,-43,-7,-52,-3,-44,-5,-31);
    for(const d of both){
      for(let j=0;j<3;j++){
        const ax=x+d*k*[43,79,109][j],ay=base-[5,16,13][j]*k*r;
        crown(g,ax,ay,leaves*(.6+.21*j),d,j+14);
        g.line(ochre,ax,ay-3,ax+d*3,ay+12*leaves,2);
      }
    }
    return {base,r};
  }
  function fruit(g,x,y,r){
    g.oval(bark,x,y,r,r+1); g.oval('#ec7629',x,y,r-1,r);
    g.oval(gold,x-.3*r,y-.24*r,.74*r);
    g.oval(honey,x-.34*r,y-.43*r,.55*r,.44*r);
    g.box(light,x-.4*r,y-.67*r,2,2);
    const p=brush(g,x,y,r,r);
    p('#126e75',0,-.83,.4,-1.49,1.46,-1.46,.87,-.87);
    p('#77e4ae',0,-.83,.4,-1.49,1.46,-1.46);
  }
  Object.assign(cuts,{
    signature1235(g){
      const {w,h,mid:{x,y},ease,alpha,ms,beats:[b]}=g,dir=x<w/2?-1:1;
      const glide=ease(0,207),rise=ease(149,b-158),swipe=ease(b-154,b+21),exit=ease(b,b+478);
      const trail=ease(b-163,b+142),r=.99+.32*glide+.15*rise,flap=sin(age(g)*.01-.94);
      const X=drift(w*.5-dir*(126-71*glide+16*rise),x-dir*25,swipe)+dir*exit*68;
      const Y=drift(fit(y+7,77,h-49)+28*(1-glide)-15*rise,y-17,swipe)-6*flap+27*exit;
      alpha(ease(0,101)*(1-ease(b-65,b+109)),()=>{
        const ring=ease(74,b-213);
        for(let i=0;i<3;i++){
          const a=ms*.01+i*TAU/3;
          g.arc(i===1?foam:sky,X,Y,65*ring,48*ring,a,a+1.52,2);
          g.star(light,X+65*ring*cos(a),Y+48*ring*sin(a),4*ring);
        }
        const {paw:[u,v]}=dawn(g,X,Y,r,dir,dir*(.06-.26*rise+.45*swipe),flap,-.14*glide+.28*swipe,rise-.48*swipe,rise);
        alpha(ease(300,b-161),()=>{
          const cx=u+dir*(rise*8+swipe*7),cy=v+2*swipe;
          talon(g,cx,cy,dir,rise*.59+trail*.61,swipe);
          jewel(g,cx,cy,8,11,azure,sky,foam,-dir*.5);
          g.star(light,cx,cy,3+g.fade(b-221,b-147,b-46)*9);
        });
      });
      for(let j=-1;j<=1;j++){
        const r=ease(b-154+j*24,b+91+j*24),l=ease(b+30+j*24,b+351+j*24);
        if(r<=l)continue;
        const pt=(u,v)=>[x+dir*(238*(u-.5)+20*j-39*(u-.5)**2+v),y+165*(u-.5)-10*j-v];
        const blade=(color,k,v)=>{const arr=[];
          for(let i=0;i<=12;i++){
            const u=drift(l,r,i/12),width=k*sin(PI*u)**.63;
            arr.push(pt(u,v+width));
          }
          for(let i=12;i>=0;i--)arr.push(pt(drift(l,r,i/12),v));
          g.poly(color,arr);
        };
        blade(azure,13,-7); blade(sky,10,-4); blade(foam,7,-1); blade(light,3,2);
        const [tx,ty]=pt(r,0);
        g.star(light,tx,ty,9*(1-l));
      }
      for(const d of both)foamRun(g,x,y+20,d,ease(b-25,b+474));
      rays(g,x,y,ease(b-42,b+287),22,150,foam,honey);
      chips(g,x,y,exit,[azure,sky,light],31,149);
      for(let i=0;i<15;i++){
        const u=ease(b+i*9,b+490), a=g.rnd(i+114)*TAU+u*.65;
        if(!u||u===1)continue;
        const px=x+124*cos(a)*u,py=y+64*sin(a)*u-28*u;
        g.ring(i%2?foam:sky,px,py,(2+i%5)*sin(u*PI)); g.box(light,px-1,py-2,2);
      }
    },
    fin_signature1235(g){
      const {w,h,mid,ease,alpha,ms,beats:[b]}=g;
      const x=w*.5,y=fit(mid.y+22,min(119,h-13),h-13),k=ease(227,433);
      let base,r;
      alpha((1-ease(b-85,b+336)),()=>{
        const z=y-76*fit(y/119,.79,1.14)*k;
        if(k>0){
          g.oval(ink,x,y,76*k,8*k);g.ring(gold,x,y,80*k,9*k);
          for(const [rad,c] of [[35,bark],[32,gold],[27,honey],[20,light]])g.oval(c,x,z,rad*k);
          g.ring(honey,x,z,39*k);
          for(let i=0;i<12;i++){
            const p=brush(g,x,z,k,k,i*TAU/12+ms*.0007);
            p(gold,38,-3,49,0,38,3);
          }
        }
        ({base,r}=ygg(g,x,y,k,ms));
      });
      // The seed comes from the actual fruit on the dragon's breast.
      const bear=ease(0,149),cast=ease(121,287),away=ease(227,399);
      alpha(ease(0,74)*(1-away),()=>{
        const f=sin(age(g)*.0103-1.34);
        const X=x-29-51*(1-bear)-51*away,Y=y-34-12*bear-4*f-21*away;
        const {fruit:[u,v]}=dawn(g,X,Y,1.28+.23*bear,1,.08-.11*cast,f,.11-.29*cast,.15+.27*cast,cast);
        const J=drift(u,x,cast)+32*sin(PI*cast),K=drift(v,y-8,cast)-31*sin(PI*cast);
        if(cast>0){
          g.ring(honey,J,K,13+24*cast,13+24*cast,1);
          fruit(g,J,K,8+5*sin(PI*cast));
          for(let j=0;j<7;j++){
            const a=j*TAU/7+age(g)*.005,p=brush(g,J,K,cast,cast,a);
            p(j%2?gold:jade,18,-2,26,-5,34,1,24,3);
            p(j%2?light:'#6befa9',18,-2,26,-5,34,1);
          }
        }
      });
      if(ms<b+68){
        for(let i=0;i<6;i++){
          const d=i%2?1:-1,j=i>>1,z=g.pts[i%g.pts.length]||mid;
          const a=ease(322+29*j,427+30*j),fly=ease(b-217+j*23,b+18);
          const px=drift(x+d*(k*[43,79,109][j]+3),z.x,fly);
          const py=drift(base-[5,16,13][j]*k*r+14,z.y,fly)-25*sin(fly*PI);
          const size=8*a*(1-ease(b-6,b+63));
          if(size>1)fruit(g,px,py,size);
        }
      }
      for(const z of g.pts){
        const u=ease(b-35,b+297);
        alpha(1-ease(b+269,b+550),()=>{
          if(u===0)return;
          g.ring(honey,z.x,z.y+16,46*u,10*u,2);
          for(let i=-3;i<=3;i++){
            const p=brush(g,z.x,z.y+16,u,u,i*.39);
            p(i%2?gold:sea,-4,-9,-7,-26,0,-49,7,-26,4,-9,0,-1);
            p(i%2?light:foam,-4,-9,-7,-26,0,-49,0,-15);
          }
          g.star(light,z.x,z.y,23*(1-u)+5);
        });
      }
      for(let i=0;i<33;i++){
        const u=ease(b-92+i*6,b+544);
        if(u>0&&u<1){
          const a=sin(PI*u)*(2+i%5),p=brush(g,w*g.rnd(i+21)+13*sin(i+6*u),y-87+u*(67+53*g.rnd(i+97)),a,a,i+u*6);
          p(i%2?gold:jade,-1,0,0,-.6,1,0,0,.6);
          p(i%2?honey:'#7bde91',-1,0,0,-.6,1,0);
        }
      }
    }
  });
  // ガルディザ　結晶の甲殻、琥珀の三尖。
  function horn(g,x,y,s,angle,bright){
    const p=brush(g,x,y,s,s,angle);
    p(ink,-16,1,-15,-26,-12,-50,-5,-66,7,-79,16,-82,8,-65,6,-43,14,-27,17,1);
    p(bark,-13,0,-13,-24,-9,-48,-3,-64,13,-80,6,-63,4,-43,12,-26,14,0);
    p(gold,-12,-7,-13,-22,-9,-49,-3,-64,13,-80,1,-60,0,-43,6,-22,8,-4);
    p(honey,-12,-11,-11,-39,-4,-62,13,-80,1,-59,-4,-39,1,-10);
    p(light,-13,-22,-9,-49,-3,-64,13,-80,-1,-62,-8,-42);
    p(bark,-13,-25,-6,-32,6,-34,-5,-30);
    p(bark,-10,-47,-4,-52,4,-51,-4,-50);
    for(const [u,v,w] of [[-4,-62,9],[-8,-51,12],[-11,-41,16],[-13,-31,20]]){
      p(ochre,u,v,u+w*.4,v-5,u+w,v-6,u+w,v-4,u+w*.47,v-3,u,v+3);
      p(honey,u,v-2,u+w*.5,v-6,u+w*.76,v-6,u+w*.25,v);
      p(umber,u+w*.68,v-3,u+w,v-5,u+w,v-2);
    }
    p(ink,-24,0,-19,-22,0,-14,18,-21,23,1,8,14,-13,13);
    p(amethyst,-22,-1,-18,-18,0,-12,16,-18,20,1,8,11,-13,10);
    p(plum,-22,-1,-18,-18,-11,-12,-9,2,12,-1,8,11,-13,10);
    p(lilac,-22,-1,-18,-18,0,-12,16,-18,20,1,14,-14,1,-7,-15,-13);
    for(const j of both){
      p(ochre,j*19,6,j*20,-9,j*10,-6,j*12,10);
      p(honey,j*19,-7,j*12,-3,j*11,1,j*18,-2);
      p(ink,j*17,-1,j*11,1,j*13,7,j*17,4);
    }
    jewel(g,x,y,11*s,16*s,plum,bright?light:amethyst,lilac,angle);
  }
  function shale(g,x,y,r,h,a){
    const p=brush(g,x,y,r,h,a);
    p(ink,-1,.66,-.94,-.43,-.14,-1,.72,-.81,1,-.24,.63,.8,-.24,1);
    p('#4d4164',-.89,.48,-.8,-.4,-.09,-.88,.67,-.76,.89,-.2,.49,.74,-.16,.9);
    p(steel,-.89,.48,-.8,-.4,-.23,-.35,-.01,.41,-.16,.9);
    p('#807595',-.85,-.45,-.09,-.88,.67,-.76,.42,-.22,-.16,-.04);
    p(tile,-.85,-.45,-.09,-.88,.55,-.76,-.2,-.67);
    p(ink,-.42,-.1,-.05,.14,.33,-.15,-.03,.31);
    p(plum,.41,-.22,.67,-.76,.89,-.2,.48,.51);
  }
  function arclet(g,x,y,X,Y,seed,color,width){
    const len=Math.hypot(X-x,Y-y), ang=Math.atan2(Y-y,X-x);
    const q=(u,v)=>[x+len*(u*cos(ang)-v*sin(ang)),y+len*(u*sin(ang)+v*cos(ang))];
    let old=[x,y];
    for(let i=1;i<=6;i++){
      const end=q(i/6,i===6?0:(.5-g.rnd(i+seed))*.31);
      g.line(color,...old,...end,width);
      if(i===2||i===4){
        const turn=(i===2?1:-1)*(.5+g.rnd(i+19+seed));
        const inner=q(i/6+.09,.18*turn),outer=q(i/6+.24,.26*turn);
        g.line(color,...old,...inner);g.line(color,...inner,...outer);
      }
      old=end;
    }
  }
  function bolt(g,x,y,X,Y,id,w,hot=false){
    const ps=[[x,y]], l=Math.hypot(X-x,Y-y)||1, a=(Y-y)/l, b=(x-X)/l;
    for(let j=1;j<8;j++){
      const t=j/8,off=(j%2?1:-1)*(.23+.77*g.rnd(id+j))*min(12,l*.15);
      ps.push([drift(x,X,t)+off*a,drift(y,Y,t)+off*b]);
    }
    ps.push([X,Y]);
    const cs=hot?[bark,gold,light]:[plum,amethyst,lilac];
    for(let z=0;z<3;z++){
      const width=max(1,[w*1.7,w,w*.44][z]);
      for(let j=1;j<9;j++)g.line(cs[z],...ps[j-1],...ps[j],width);
    }
  }
  Object.assign(cuts,{
    signature1236(g){
      const {w,h,mid,pts,ms,ease,beats:[b],alpha}=g;
      const y=min(h-13,max(min(103,h-13),mid.y+38)), x=fit(mid.x,89,w-89), s=min(1.28,y/84);
      const u=ease(0,b-130),e=ease(b+133,b+464);
      alpha(1-e,()=>{
        g.oval(ink,x,y,145*u,11*u);
        g.oval(plum,x,y,128*u,8*u);
        for(let i=-7;i<=7;i++){
          const q=ease(20+abs(i)*31,348+abs(i)*32);
          if(!q)continue;
          const f=.65+g.rnd(602+i)*.88,xx=x+i*19;
          const yy=y-q*f*14+3*sin(age(g)*.009+i);
          shale(g,xx,yy,16*q,23*q*f,i*.053);
          const hop=g.fade(245+i*14,b+10,b+388);
          if(hop>0){
            const v=g.rnd(i+72),py=y-21-hop*(38+42*v);
            shale(g,xx+hop*12,py,10*q*v,9*q*v,age(g)*.002+i);
          }
        }
        for(const d of both){
          let lx=x,ly=y;
          for(let i=1;i<=9;i++){
            const X=drift(x,d===1?w:0,i*u/9),Y=y+(i%2?1:-1)*u*(3+9*g.rnd(i+25));
            if(u>0){
              g.line(ink,lx,ly,X,Y,1+9*u);g.line(amethyst,lx,ly,X,Y,1+5*u);g.line(honey,lx,ly,X,Y,1+u);
              if(i%2&&(d===-1||i!==1)){
                const jolt=g.rnd(72+i+13*d),a=.46+.83*jolt;
                const ends=[[lx,ly],[lx-9*d*a,ly-21*u*a],[lx+6*d,ly-28*u*a],[lx-6*d*a,ly-53*u*a],[lx+d*(28*jolt-8),ly-75*u*a]];
                for(let j=1;j<ends.length;j++){
                  g.line(ink,...ends[j-1],...ends[j],6-j);
                  g.line(j%2?amethyst:lilac,...ends[j-1],...ends[j],4-j);
                }
                g.line(amethyst,...ends[2],lx+18*d,ly-37*u*a,2);
                g.line(lilac,lx+18*d,ly-37*u*a,lx+16*d,ly-43*u*a);
              }
            }
            lx=X;ly=Y;
          }
        }
        const rise=ease(b-142,b+41),push=ease(0,188),jab=ease(b-239,b-105),recoil=ease(b-105,b+64);
        alpha(ease(0,81)*(1-ease(b-135,b+22)),()=>{
          const d=mid.x<w*.5?-1:1,co=g.fade(99,b-252,b-119);
          const X=x-d*(76-34*push-29*jab+15*co),Y=max(71,y-44-13*co+9*jab-9*recoil);
          g.oval(ink,X,y-2,73,6);
          const {paw:[ax,ay]}=quake(g,X,Y,1.28+.13*push,d,d*(.04-.23*co+.12*jab),-.28*co+.12*jab,co,co,co);
          for(let j=0;j<6;j++){
            const a=j*1.25+age(g)*.003,v=sin(PI*jab);
            if(v>0)shale(g,ax+v*49*cos(a),min(y,ay)-v*(18+13*sin(a)),v*6,v*9,a);
          }
        });
        for(let i=-5;i<=5;i++){
          const v=ease(109+abs(i)*43,b-69);
          if(v===0)continue;
          const r=(13+12*g.rnd(7+i))*v,xx=x+i*20,yy=y-r*.48;
          jewel(g,xx,yy,r*.63,r,plum,amethyst,lilac,i*.11);
          if(!rise)g.star(light,xx+i*2,yy-r,2+4*sin(v*PI));
        }
        for(let i=-1;i<=1;i++){
          const v=ease(b-154+abs(i)*37,b+62);
          if(v>0)horn(g,x+i*45,y+4, s*v*(i?.92:1.16),i*.43-.13,v<.74);
        }
        for(const q of pts){
          const v=ease(b-98,b+100);
          if(v)jewel(g,q.x,q.y+19,12*v,31*v,plum,amethyst,lilac,.17);
          rays(g,q.x,q.y,ease(b-36,b+267),12,92,honey,lilac);
        }
        for(let i=-6;i<=6;i++){
          const f=ease(280+abs(i)*26,b+66);
          if(!f)continue;
          const xx=x+i*22,rr=8+9*g.rnd(i+617);
          shale(g,xx,y+7,16*f,.71*rr*f,.28*i);
          g.line(i%2?gold:lilac,xx-9,y+6,xx+4*f,y+2);
        }
      });
      chips(g,x,y-45,ease(b-54,b+493),[ink,stone,pearl],41,176);
      for(let i=0;i<16;i++){
        const v=ease(b-20+i*5,b+464);
        if(!v||v===1)continue;
        const xx=x+(i%2?1:-1)*(42*g.rnd(i+123)+134*v), yy=y-42*g.rnd(i+17)*v, r=(8+i%6)*sin(v*PI);
        g.oval(stone,xx,yy,r,r*.8);g.oval(slate,xx-1,yy-r*.25,r*.91,r*.6);
        g.oval(tile,xx+2,yy-r*.51,r*.54,r*.27);
        g.oval(stone,xx-r,yy+r*.3,r*.56,r*.41);
      }
    },
    fin_signature1236(g){
      const {w,h,mid:{x,y},ms,beats,ease,alpha}=g;
      const mx=fit(x,103,w-103), my=fit(y,53,h-56), whirl=ease(0,302);
      const seed=Math.floor(age(g)/77)*35, show=whirl*(1-ease(beats[2]+65,1239));
      const d=x<w*.5?-1:1;
      const pins=[[5,-45],[83,-27],[40,42]].map(([dx,dy],i)=>[d*dx*(1.31-whirl*.31)+6*sin(i+age(g)*.008),dy+4*cos(age(g)*.007+i)]);
      alpha(show,()=>{
        g.arc(plum,mx,my+4,110*whirl,57*whirl,PI,TAU,5);
        for(const d of both){
          for(let i=0;i<5;i++){
            const n=i+(d>0?17:23),r=6+15*g.rnd(n);
            const px=mx+d*(17+i*26),py=my-47-8*whirl+3*sin(age(g)*.006+i);
            g.oval('#26183f',px,py,r*1.6,r*.95);
            g.oval('#49325e',px,py+2,r*1.4,r*.8);
            g.oval(plum,px-9,py+5,r*.78,r*.49);
            g.oval('#85549a',px-6,py+9,r*.66,r*.25);
            if(i===3){
              const k=seed+7*n;
              arclet(g,px,py+6,px+d*(19+17*g.rnd(k+33)),my+8+33*g.rnd(k),k,amethyst,1);
            }
          }
        }
        for(let i=0;i<30;i++){
          const a=i*TAU/30+ms*.001,co=cos(a),si=sin(a);
          const px=mx+112*co*whirl,py=my+56*si*whirl;
          if(i%5===0)jewel(g,px,py,5,10,plum,amethyst,honey,a+PI*.5);
          else g.line(i%2?lilac:gold,px,py,px+8*co,py+5*si,2);
        }
        for(let j=0;j<3;j++){
          const [dx,dy]=pins[j], [X,Y]=pins[(j+1)%3];
          const px=mx+dx,py=my+dy;
          bolt(g,px,py,mx+X,my+Y,seed+j*7,1.55);
          const rot=age(g)*.004+j*TAU/3;
          const px1=mx+116*cos(rot),py1=my+54*sin(rot);
          if(ms<beats[j]&&ms>beats[j]-310)arclet(g,px,py,px1,py1,seed+17*j,j===2?honey:lilac,j===2?2:1);
          const p=brush(g,px,py,.64,j===2?.7:.51);
          p(ink,-30,3,-27,-10,-9,-17,10,-18,28,-10,31,8,17,19,-12,18);
          p(ochre,-28,2,-25,-7,-11,-11,17,-12,29,6,13,16,-15,14);
          p(gold,-28,2,-22,-9,-12,-15,13,-12,26,-6,18,4,-20,7);
          p(umber,-21,6,-11,-9,21,-6,15,7,-15,12);
          for(let i=-1;i<=1;i++)jewel(g,px+9*i,py,7,i===0?14:8,plum,amethyst,lilac,i*.61);
        }
        g.ring(lilac,mx,my,108*whirl,56*whirl);
        for(let i=0;i<3;i++){
          const [dx,dy]=pins[i],px=mx+dx,py=my+dy,b=beats[i];
          const wind=ease(b-245,b-53), thrust=ease(b-84,b+11),recoil=ease(b+19,b+160);
          const len=fit(Math.hypot(x-px,y-py),48,104);
          horn(g,px,py,(.38+.11*wind+.51*thrust-.75*recoil)*len/80,Math.atan2(x-px,py-y)-.15,wind>.65&&recoil<1);
          if(wind>0&&thrust<1){
            const a=age(g)*.014+i;
            arclet(g,px+30*cos(a),py+20*sin(a),px,py,seed+24,gold,2);
            g.star(light,px,py,wind*14);
          }
        }
      });
      // Charge, ram and recoil are staggered per actual horn.
      const inrush=ease(0,175),release=ease(beats[2]+51,1213);
      let tension=0,strike=0,flinch=0,charge=0;
      for(const [i,b] of beats.entries()){
        tension+=g.fade(b-184,b-74,b+2);
        strike+=g.fade(b-87,b+3,b+85)*(i===2?1.2:.82);
        flinch+=g.fade(b+6,b+98,b+179);
        charge+=g.fade(b-67,b,b+37);
      }
      let points;
      alpha(ease(0,71)*(1-release),()=>{
        const x0=w*.5-d*(62+41*(1-inrush)+6*tension-6*strike+4*flinch+13*release);
        const y0=fit(my+4,81,h-52)+4*strike-6*tension+6*flinch+2*sin(age(g)*.008);
        const a=d*(.03-.08*tension+.07*strike);
        points=quake(g,x0,y0,1.04+.19*inrush+.06*strike,d,a,-.14*tension+.095*strike-.086*flinch,.14+.28*tension,tension+.65*strike,charge).horns;
        for(let i=0;i<3;i++){
          const [hx,hy]=points[i],b=beats[i],f=g.fade(b-282,b-68,b+64);
          if(f>0){
            alpha(f,()=>bolt(g,hx,hy,mx+pins[i][0],my+pins[i][1],seed+i,1.8));
            g.star(honey,hx,hy,9*f);
          }
        }
      });
      if(!points)return;
      for(let j=0;j<3;j++){
        const b=beats[j],st=ease(b-74,b),end=ease(b,b+(j===2?296:216));
        if(!st||end===1)continue;
        const [px,py]=points[j];
        const tx=drift(px,x,st),ty=drift(py,y,st);
        alpha(1-end,()=>{
          for(const d of both){
            bolt(g,px,py+7*d,tx+13*d,ty+16,seed+d*47,2.2);
            arclet(g,tx,ty,tx+d*(69+74*end),ty-37*(1-end),seed+d*12,honey,2);
          }
          bolt(g,px,py,tx,ty,seed+23,j===2?11:8,true);
          for(let i=0;i<5;i++){
            const a=i*TAU/5+seed*.01;
            bolt(g,tx,ty,tx+58*cos(a),ty+44*sin(a),seed+8*i,1.7,true);
          }
          g.star(light,tx,ty,22);
        });
        rays(g,x,y,end,18,j===2?168:105,honey,light);
        chips(g,x,y,end,[plum,amethyst,honey],j===2?22:9);
      }
    }
  });
  // レガリアス　白石の双塔と胸の海。
  function rampart(g,x,y,d,s,tall){
    const p=brush(g,x,y,d*s,s),a=tall?29:17;
    p(ink,0,1,0,-a-11,50,-a+2,50,-2);
    p(stone,0,0,0,-a-8,50,-a+4,50,-3);
    p(steel,0,-2,0,-a-8,50,-a+4,50,-8);
    for(let i=0;i<5;i++){
      const u=i*10,v=-a-8+i*2;
      p(tile,u,v+5,u,v-2,u+7,v-1,u+7,v+4);
      p(pearl,u,v-2,u+7,v-1,u+6,v+1,u,v);
      p(slate,u,v+5,u+10,v+7,u+10,v+11,u,v+9);
      p(ink,u+2,v+10,u+7,v+11,u+7,v+15,u+2,v+15);
      p(gold,u+4,v+11,u+6,v+11,u+6,v+14,u+4,v+14);
      if(tall){
        p('#2c325e',u+1,v+21,u+5,v+17,u+9,v+21,u+9,-3,u+1,-3);
        p(slate,u+1,v+21,u+3,v+20,u+3,-4,u+1,-4);
      }
    }
    p(ochre,0,-a+2,50,-a+12,50,-a+14,0,-a+4);
    p(honey,0,-a+2,50,-a+12,32,-a+10,0,-a+4);
  }
  function turret(g,x,y,s,d,ms,banner){
    const p=brush(g,x,y,s*d,s);
    p(ink,-16,0,-13,-42,-17,-44,-17,-56,-13,-56,0,-82,13,-56,17,-56,17,-44,13,-42,16,0);
    p(stone,-14,-1,-11,-47,11,-47,14,-1);
    p(slate,-13,-2,-11,-47,5,-47,6,-3);
    p(pearl,-10,-1,-9,-47,0,-47,0,-1);
    // Coursed masonry. Narrower, darker stones on the receding sides.
    if(s>.46)for(let j=0;j<8;j++){
      const v=-43+5*j,w=11+.21*j;
      p('#827e96',-w,v,1,v+1,w,v-1,3,v+2,-w,v+1);
      const u=j%2?6:9,m=j%2?-8:-4;
      p('#888699',u,v,u+1,v,u+1,v+5,u,v+5);
      p(slate,m,v,m+1,v,m+1,v+5,m,v+5);
      if(j%2===0)p(tile,-w+1,v+2,-6,v+2,-8,v+3,-w+1,v+3);
    }
    p(azure,-13,-56,0,-80,13,-56);p(blue,-11,-56,0,-80,3,-56);
    p(sky,-8,-56,0,-80,-3,-56);
    for(let j=1;j<5;j++){
      const u=j*2.3,v=-79+j*4.5;
      p(deep,-u,v,2,v+1,u,v-1,u+1,v,2,v+2,-u-1,v+1);
      p(sky,-u-.5,v,-u*.36,v+1,-u*.36,v+2,-u-.5,v+1);
    }
    p(gold,0,-85,4,-80,1,-75,-3,-80);
    p(light,0,-85,0,-78,-3,-80);
    p(honey,0,-78,-8,-56,-6,-56);
    p(steel,0,-78,7,-56,10,-56);
    p(ink,-15,-43,-15,-46,15,-46,15,-42,8,-40,-6,-40);
    p(gold,-15,-44,-15,-55,15,-55,15,-44);
    p(light,-14,-48,-14,-54,7,-54,7,-48);
    for(let i=-1;i<=1;i++){
      const r=9*i;
      p(stone,r-2,-55,r+2,-55,r+2,-49,r-2,-49);
      p(ink,r-2,-55,r+2,-55,r+1,-52,r-2,-51);
      p(ochre,r-2,-45,r+2,-45,r+2,-41,r-2,-42);
      p(pearl,r-2,-45,r,-45,r,-42,r-2,-42);
    }
    p(ink,-6,-21,-6,-36,-2,-40,2,-36,2,-21);
    p(blue,-5,-22,-5,-35,-2,-38,-1,-35,-1,-22);
    p(foam,-4,-23,-4,-35,-2,-37,-3,-23);
    p(gold,-7,-21,-6,-36,-2,-41,3,-36,3,-22,1,-23,1,-35,-2,-38,-5,-35,-6,-22);
    p(ink,6,-22,6,-33,8,-37,10,-34,10,-23);
    p(ochre,7,-24,7,-34,8,-35,8,-23);
    p(gold,-5,-30,1,-30,1,-29,-5,-29);
    p(gold,-13,-17,-13,-20,13,-20,13,-17);
    p(gold,-14,-4,-14,-8,14,-8,14,-4);
    p(ochre,4,-8,14,-8,14,-4,4,-4);
    p(steel,-14,-3,-15,-1,14,-1,14,-3);
    p(stone,6,-18,12,-19,12,-16,6,-16);
    p(honey,-13,-8,-2,-8,-1,-7,-13,-6);
    p(azure,-7,-19,3,-19,3,-10,-2,-5,-7,-10);
    p(gold,-5,-15,-2,-19,1,-15,-2,-9);
    p(light,-3,-15,-2,-18,-1,-15,-2,-13);
    if(banner){
      const q=3*sin(ms*.019);
      p(gold,-1,-77,-1,-95,1,-95,1,-77);
      p(azure,1,-92,14,-92+q,32,-92-q,26,-85-q,33,-79-q,13,-80+q,1,-80);
      p(blue,1,-90,12,-91+q,15,-84+q,11,-80+q,1,-80);
      p(deep,13,-90+q,21,-91,16,-86+q,20,-81,13,-80+q);
      p(gold,1,-92,14,-92+q,32,-92-q,14,-89+q,1,-89);
      p(light,9,-88+q,12,-85+q,9,-82+q,6,-85+q);
    }
  }
  function crest(g,x,y,s,a){
    const p=brush(g,x,y,s,s,a);
    p(ink,-30,-21,0,-34,30,-21,24,13,0,38,-24,13);
    p(gold,-27,-20,0,-32,27,-20,22,12,0,35,-22,12);
    p(honey,-27,-20,0,-32,0,35,-22,12);
    p(azure,-23,-18,0,-28,23,-18,18,10,0,29,-18,10);
    p(blue,-23,-18,0,-28,0,29,-18,10);
    p(sky,-23,-18,0,-28,-12,-18,-18,10);
    p(gold,-21,-7,-5,-10,0,-27,5,-10,21,-7,5,-2,0,25,-5,-2);
    p(light,-21,-7,-5,-10,0,-27,0,-6);
    p(honey,0,25,-5,-2,0,-8);
    for(const d of both){
      p(deep,d*19,-4,d*9,-1,d*5,17,d*14,8);
      p(sky,d*16,-3,d*10,1,d*6,13,d*11,5);
      p(ochre,d*24,-16,d*26,-11,d*20,13,d*2,31,d*18,10);
      p(foam,d*14,-16,d*4,-21,d*3,-24,d*18,-18);
      p(honey,d*19,-16,d*14,-11,d*18,-13,d*22,-12);
      p(gold,d*4,16,d*9,4,d*15,2,d*11,9,d*10,6);
      p(honey,d*4,16,d*9,4,d*15,2,d*10,6);
    }
    jewel(g,x+5*s*sin(a),y-5*s*cos(a),5*s,9*s,azure,sea,foam,a);
  }
  Object.assign(cuts,{
    signature1239(g){
      const {w,h,ms,mid:{x,y},beats:[b],alpha,ease}=g;
      const build=ease(0,323),strike=ease(b-197,b+45),fall=ease(b,b+514);
      const cx=fit(x,60,w-60),cy=fit(y+33,91,h-13);
      const middle=cy-38;
      for(const d of both){
        const ax=cx+d*(18*(1-build)+128*fall),ay=cy+64*(1-build)+fall*(115*fall-57);
        alpha(build*(1-ease(b+91,b+386)),()=>{
          const p=brush(g,ax,ay,d,1);
          rampart(g,ax+48*d,ay-4,d,1.15,true);
          turret(g,ax+96*d,ay-5,.62,d,ms,false);
          p(ink,0,0,0,-75,47,-64,47,0);
          p(stone,0,0,0,-72,46,-62,46,0);
          p(deep,0,-3,0,-65,24,-56,36,-43,36,-3);
          for(let j=0;j<4;j++){
            const u=j*8,v=-74+2*j;
            p(tile,u,v+6,u,v-6,u+5,v-5,u+5,v+5);
            p(slate,u+4,v+2,u+7,v+4,u+7,v+7,u,v+7);
            p(steel,u+1,v+15,u+7,v+18,u+7,-8,u+1,-8);
          }
          for(let i=0;i<4;i++){
            const t=4+8*i;
            p(ink,t-3,0,t-3,-62+4*i,t+3,-62+4*i,t+3,0);
            p(slate,t-2,0,t-2,-62+4*i,t,-62+4*i,t,0);
          }
          p(gold,0,-63,0,-72,24,-66,38,-53,34,-47,22,-57);
          p(honey,0,-69,0,-72,24,-66,38,-53,24,-63);
          p(gold,0,-9,0,-13,40,-13,40,-9);
          for(let j=0;j<3;j++){
            const v=-33+12*j;
            p(umber,0,v-3,34,v-3,34,v+1,0,v+1);
            p(ochre,0,v-3,34,v-3,34,v-1,0,v-1);
            for(let u=4;u<31;u+=8)p(honey,u,v-3,u+2,v-3,u+2,v-1,u,v-1);
          }
          p(ochre,0,-68,16,-65,11,-52,4,-49,0,-37);
          p(honey,0,-64,9,-62,6,-53,0,-44);
          p(blue,0,-61,5,-58,0,-48);
          turret(g,ax+43*d,ay,1.08,d,ms,true);
          if(ms>b-192){
            const c=ease(b-192,b);
            p(honey,0,-36,12*c,-44,20*c,-38,53*c,-64,22*c,-33,12*c,-39,0,-28);
            p(light,0,-32,14*c,-21,30*c,-20,42*c,0,30*c,-16,10*c,-17);
          }
        });
      }
      if(ms<b+245){
        const d=x>w*.5?1:-1,prep=ease(40,258),crouch=g.fade(203,b-209,b-56);
        const lunge=ease(b-226,b+81),follow=ease(b+33,b+245);
        const X=drift(w*.5-d*(128-69*prep+8*crouch),x-d*34,lunge)+d*59*follow;
        const Y=fit(y+4,70,h-54)+11*crouch-14*sin(PI*lunge)+9*follow;
        alpha(ease(15,124)*(1-follow),()=>{
          const ward=ease(b-340,b-78),r=1.02+.19*prep+.16*strike;
          for(const side of both){
            const p=brush(g,X,Y,-d*ward,ward);
            p(honey,4,side*26,147,side*36,15,side*18);
            p(sky,16,side*12,123,side*27,17,side*8);
          }
          palace(g,X,Y,r,d,d*(-.16*crouch+.18*lunge),crouch-.44*strike,.79-1.44*ward,.88*sin(PI*lunge),ward);
          const front=drift(X+d*(73+18*ward),x,strike);
          alpha(ward,()=>crest(g,front,Y+12-8*strike,(.53+.46*strike)*ward,.32*d));
        });
      }
      rays(g,x,y,ease(b-47,b+290),34,187,honey,pearl);
      if(fall>0&&fall<1){
        for(let j=0;j<12;j++){
          const d=j%2?1:-1,k=g.rnd(j+12),r=1.3*(1-fall*fall);
          const xx=cx+d*(22+146*k)*fall*(2-fall),yy=cy-38+fall*(229*fall-132-85*k);
          const p=brush(g,xx,yy,d*r,r,j+3*fall);
          p(ink,-8,-4,2,-6,10,-2,7,6,-7,4);
          p(stone,-7,-4,1,-4,8,-1,7,5,-6,3);
          p(slate,-7,-4,1,-4,0,3,-6,3);
          p(pearl,-7,-4,1,-5,8,-2,0,-1);
        }
      }
      chips(g,cx,middle,fall,[stone,slate,pearl],47,170);
      for(let i=0;i<11;i++){
        const v=ease(b-11+i*8,b+462);
        if(v>0&&v<1)g.star(i%2?gold:light,x+(i%2?1:-1)*166*v*g.rnd(i+47),y-280*v*(1-v)+61*g.rnd(i+15),7*sin(PI*v));
      }
    },
    fin_signature1239(g){
      const {w,h,ms,mid:{x,y},ease,alpha,beats:[b]}=g;
      const cx=fit(x,78,w-78),base=fit(y+32,99,h-14),rise=ease(80,543);
      const q=ease(b-234,b+22),exit=ease(b+277,b+533);
      alpha(ease(0,221)*(1-exit),()=>{
        for(let i=0;i<3;i++){
          const v=ease(0,319+91*i);
          g.ring(i===1?sea:foam,cx,base,(75+24*i)*v,(9+4*i)*v,2);
        }
        const archY=base-10;
        if(rise>0){
          g.arc(gold,cx,archY,88*rise,94*rise,PI,TAU,3);
          g.arc(honey,cx,archY,83*rise,89*rise,PI,TAU);
          for(let i=1;i<12;i++){
            const a=PI*i/12;
            g.star(light,cx+88*cos(a)*rise,archY-94*sin(a)*rise,3+(i%3===0?4:0));
          }
        }
        for(const d of both){
          const bridge=ease(81,402);
          if(bridge){
            rampart(g,cx+4*d,base-7,d,1.21*bridge,true);
            rampart(g,cx+64*d,base-10,d,bridge,false);
            const a=brush(g,cx,base-17,d*bridge,bridge);
            a(ink,0,-64,13,-66,32,-55,52,-37,52,-25,26,-48,0,-57);
            a(steel,0,-65,13,-63,29,-55,50,-35,50,-28,21,-52,0,-58);
            a(pearl,0,-66,14,-63,28,-55,50,-34,28,-50,14,-60,0,-62);
            for(let j=0;j<4;j++){
              const u=7+10*j,v=-60+j*6;
              a(ochre,u,v,u+3,v+1,u+4,-16,u+1,-16);
              a(pearl,u,v,u+1,v+1,u+2,-16,u,-16);
            }
          }
          for(let i=2;i>=0;i--){
            const s=ease(103+86*i,483+86*i);
            if(!s)continue;
            const tx=cx+d*(58+23*i)*s,ty=base-4*i;
            turret(g,tx,ty,(1.08-.31*i)*s,d,ms,!i);
          }
          const p=brush(g,cx,base,d,1);
          p(azure,0,-3,18,-15,44,-8,85,-10,104,-31,103,-17,116,-22,91,-4,44,6);
          p(sea,0,-3,18,-15,44,-8,85,-10,104,-31,96,-12,68,-3,37,-1);
          p(foam,0,-3,18,-15,44,-8,85,-10,104,-31,86,-7,43,-5,18,-11);
          for(let j=0;j<5;j++){
            const a=age(g)*.007+j*1.4,z=39+j*14,u=-2-3*sin(a);
            p(j%2?blue:sky,z,u,z+5,u-3,z+15,u-2,z+9,u-1,z+4,u);
          }
          foamRun(g,cx+22*d,base-4,d,ease(123,741));
          const r=brush(g,cx,base-9,d*q,q);
          r(gold,0,-10,19,-27,32,-15,55,-19,82,-35,57,-9,31,-5);
          r(honey,0,-10,19,-27,32,-15,55,-19,82,-35,56,-15,31,-10,20,-20);
        }
        const lift=ease(0,312),settle=ease(293,562),close=ease(b-104,b+147);
        alpha(ease(0,124)*(1-ease(b+9,b+316)),()=>{
          const X=cx-6,Y=base-29-12*lift-6*settle+5*close;
          const open=-.39*(1-lift)+lift-1.5*close;
          palace(g,X,Y,.74+.37*lift-.16*settle,1,.06-.12*lift+.07*close,lift-.76*close,open,.55*(1-lift),q);
          for(const d of both)foamRun(g,cx+22*d,base-3,d,ease(374,923));
        });
        if(q>0){
          crest(g,cx,base-14-10*close,(.6+.31*close)*q,0);
          g.star(light,cx,base-29,5+16*g.fade(b-87,b,b+151));
        }
      });
      rays(g,cx,base-28,ease(b-63,b+284),27,136,foam,honey);
      for(let i=0;i<26;i++){
        const u=ease(b-112+i*8,b+548);
        if(u>0&&u<1){
          const px=cx+(g.rnd(i+61)-.5)*211+sin(i+u*5)*6,py=base-u*(58+g.rnd(i+42)*88);
          g.line(i%2?sky:gold,px,py,px,py+12*sin(u*PI));
          g.star(light,px,py,5*sin(u*PI));
        }
      }
    }
  });
})();
// 黒陽竜・創滅神・虚無神竜。絵を組み立てる座標はすべて戦闘画面のドット単位。
(()=>{
  const pi=Math.PI,tau=2*pi,C=Math.cos,S=Math.sin,dirs=[-1,1];
  const night='#100b23',ink='#200e34',ruby='#931843',scarlet='#f53b38',fire='#ff8938',gold='#ffcf60',white='#fff9d6',
        bronze='#9c552f',blue='#503575',silk='#ab9cff',purple='#853acf',lilac='#d485ff',ice='#c4f5ff';
  const solar=[ink,ruby,scarlet,fire,gold,white],voids=[night,blue,purple,lilac,ice,'#ffffff'];
  const bound=(x,l,r)=>Math.max(l,Math.min(r,x));
  function local(g,x,y,a=0,s=1,flip=1){
    const u=C(a)*s,v=S(a)*s;
    const p=(X,Y)=>[x+u*X-v*Y*flip,y+v*X+u*Y*flip];
    return {
      p,fill:(col,...ps)=>g.poly(col,ps.map(q=>p(...q))),
      draw:(col,A,B,w)=>g.line(col,...p(...A),...p(...B),w)
    };
  }
  function jewel(g,x,y,r,col=gold){
    const {fill}=local(g,x,y,0,r);
    fill(night,[0,-1.4],[.85,0],[0,1.4],[-.85,0]);
    fill(col,[0,-1.2],[.65,0],[0,1.2],[-.65,0]);
    fill(white,[0,-1.1],[0,.45],[-.52,0]);
  }
  function nebula(g,x,y,q,colors){
    if(q<=0)return;
    g.alpha(q,()=>{
      for(let i=0;i<52;i++){
        const a=g.rnd(i+300)*tau,t=10+g.rnd(i+220)*180;
        const X=x+C(a)*t,Y=y+S(a)*t*.72;
        if(i%6===0)g.star(colors[5],X,Y,1+2*(1+C(g.ms*.016+i))*.5);
        else g.box(colors[2+i%3],X,Y);
      }
    });
  }
  // 飛び散る破片。各破片の軌道と回転を固定してフレームの飛びを防ぐ。
  function scatter(g,x,y,q,r,n,colors,angle=0,spread=tau){
    if(q<=0||q>=1)return;
    for(let i=0;i<n;i++){
      const a=angle+spread*(g.rnd(i+63)-.5),b=a+.38*S(i+q*5),d=(.26+g.rnd(i+131)*.92)*r*q*(1.8-.8*q);
      const X=x+C(a)*d,Y=y+S(a)*d*.8+q*q*16;
      const l=(1-q)*(.22+g.rnd(i+42))*(r*.13);
      if(i%6===1)g.star(colors[4],X,Y,l*.32);
      else if(l>2){
        const {fill}=local(g,X,Y,b,l);
        fill(colors[1+i%4],[-.5,0],[.25,-.21],[1,0],[.12,.23]);
        fill(colors[3+i%3],[-.5,0],[.25,-.21],[1,0]);
      }else g.box(colors[3],X,Y);
    }
  }
  function flash(g,x,y,q,r,colors,a=0){
    if(q<=0)return;
    const {fill}=local(g,x,y,a,r*q);
    for(let i=0;i<12;i++){
      const b=tau*i/12,u=C(b),v=S(b),l=i%3===0?1:i%2?.37:.58;
      fill(colors[3],[-.09*v,.09*u],[l*u,l*v],[.09*v,-.09*u]);
      fill(colors[5],[-.055*v,.055*u],[.83*l*u,.83*l*v],[.055*v,-.055*u]);
    }
    g.oval(colors[5],x,y,q*r*.13);
  }
  // 一段ごとに稜線の太さを変えた牙、宝石、目のドット原画。
  // 回転のあるパーツにも使うため、同色の横の並びを一筆で描く。
  function pixels(g,p,x,y,rows,colors,dx=1,dy=1){
    for(let j=0;j<rows.length;j++){
      const row=rows[j];
      for(let i=0,b;i<row.length;i=b){
        b=i+1;while(row[i]===row[b])b++;
        const c=colors[row[i]];if(c)g.line(c,...p(x+dx*i,y+dy*j),...p(x+dx*(b-1),y+dy*j));
      }
    }
  }
  const steel=[null,night,'#532d46',bronze,'#de8741',gold,white,silk,blue,lilac];
  const gem=[
    '....111....','...15641...','..1577741..','.157677741.','15766799441','14677888431',
    '.147798431.','..1488431..','...13431...','....131....','.....1.....'
  ];
  // 図鑑と同じ画素で関節を構成。子部位の座標を親の支点から求める。
  function joint(g,n,x,y,s,turn,face,u,v,light=0){
    const c=C(turn)*s,b=S(turn)*s;
    function pt(i,j){const dx=(i-u)*face,dy=j-v;return [x+dx*c-dy*b,y+dx*b+dy*c]}
    function child(i,j,angle=0,raise=0,m=1){return joint(g,n,...pt(i,j),s*m,turn+angle*face,face,i,j,light+raise)}
    function draw(part,delta=0){g.puppet(n,part,x,y,s,turn,face,light+delta)}
    function path(col,...points){g.poly(col,points.map(([i,j])=>pt(i,j)))}
    function stroke(col,i,j,a,d,w=1){g.line(col,...pt(i,j),...pt(a,d),w)}
    return {pt,child,draw,path,stroke};
  }
  // 黒陽竜。上顎と首を先に傾け、首の付け根から肩と下顎の位置を逆算する。
  function eclipticDragon(g,H,bend,mouth,spread,swoop,shine){
    const wave=S(g.age*.012);
    const body=H.child(70,46,-bend);
    const tail=body.child(35,89,.067*wave-.04*swoop,-.12);
    body.path('#41152f',[81,67],[91,72],[88,79],[79,74]);
    tail.draw('tail');
    body.child(86,73,-.11*wave+.13*swoop,-.12).draw('fin');
    body.child(63,55).draw('base');
    // 翼の付け根と首の下に、どの角度でも飛膜が続くよう奥側の鱗を添える。
    body.path('#381129',[41,37],[62,44],[81,35],[85,55],[75,64],[48,64],[40,53]);
    for(const d of dirs){
      const left=d<0;
      const wing=body.child(left?52:73,52,d*(.14-.42*spread+.18*swoop),-.12-.26*swoop,1+.08*spread);
      wing.draw(left?'wingL':'wingR');
      const leg=body.child(left?54:74,66,d*(.14*swoop-.05*wave+.07*spread));
      leg.draw(left?'legL':'legR');
    }
    body.child(63,55).draw('chest');
    const neck=H.child(70,46),chin=neck.child(56,31,mouth);
    // 牙を閉じる時は口内の奥行きも縮める。
    const q=chin.pt(47,36);
    g.poly('#2e0b22',[neck.pt(46,30),neck.pt(56,29),chin.pt(55,34),q]);
    g.poly('#b33238',[neck.pt(54,32),chin.pt(53,34),q]);
    chin.draw('lower');
    neck.draw('neck');
    if(mouth<.3){
      for(const i of [44,47,49]){
        neck.path('#f0aa65',[i,31],[i+1.5,31],[i+.8,i===44?33.4:32.5]);
      }
    }
    if(shine>0){
      const eye=neck.pt(52,26.5);
      g.star('#fffed7',...eye,2+5*shine);
      g.alpha(shine,()=>neck.stroke('#ff9d3a',53,26.5,62,26.5,1.25));
    }
    return body;
  }
  function solarBite(g,x,y){
    const {ms,age,ease,fade,beats}=g;
    const d=x<115?-1:x>157?1:(g.src.x<x?1:-1);
    const start=ease(0,229),last=ease(966,1152),climb=ease(378,639),surge=ease(698,926);
    // 同じ個体が三度、上、下、正面から噛みつく。反動は一撃ずつ小さく。
    let recoil=0,shut=0,spark=0,lunge=0;
    for(const b of beats){
      recoil+=fade(b,b+91,b+215);
      shut+=fade(b-68,b+5,b+78);
      spark+=fade(b-139,b-69,b-13);
      lunge+=fade(b-137,b-10,b+64);
    }
    const headTilt=(-.21+.44*climb-.28*surge+.09*lunge)*d;
    const s=.84+.97*start+.46*climb+.45*surge+.51*lunge+.12*shut;
    const Y=y+bound((g.h*.5-y)*.48,-47,47)*(1-lunge)+S(ms*.016)*5*(1-shut)-recoil*14*C(ms*.012);
    const X=x-d*(102*(1-start)+40*(1-lunge)+28*recoil-22*last);
    const bend=.22-.4*climb+.27*surge+.14*recoil;
    g.alpha(ease(0,108)*(1-last),()=>{
      const H=joint(g,1237,X,Y,s,headTilt,-d,44.5,32.2,.18*shut);
      eclipticDragon(g,H,bend,-.27+.95*shut,.34+.49*recoil,1,spark);
      const mouth=H.pt(43,33);
      if(spark>.03){
        for(let i=0;i<11;i++){
          const t=(age*.005+g.rnd(i+63))%1,r=5+(1-t)*42;
          const a=i*2.4+.7*t;
          g.line(i%2?gold:scarlet,mouth[0]+r*C(a),mouth[1]+r*S(a),mouth[0]+(r+6)*C(a-.18),mouth[1]+(r+6)*S(a-.18));
        }
      }
    });
  }
  // コロナの円周から火舌が立ち上がり、ループを描いて影の側へ沈む。
  function eclipse(g,x,y,r,large=false){
    if(r<1)return;
    const age=g.age??g.ms,spin=age*.002;
    for(let i=0;i<28;i++){
      const a=tau*i/28+spin*.55,phase=i*2.39+age*.018,sz=.2+.1*S(phase)+(i%3===1?.29:0);
      const {fill}=local(g,x,y,a,r);
      fill(i%2?ruby:'#d12932',[.8,-.24],[1.23,-.23],[1+sz,-.12],[1.1+sz,-.29],[1+sz*.89,.03],[1.2,.05],[1.24,.16],[.93,.19]);
      fill(scarlet,[.8,-.23],[1+sz*.81,-.13],[1+sz,-.22],[1+sz*.69,.03],[1,.08]);
      fill(fire,[.87,-.18],[1.12,-.16],[1+sz*.9,-.12],[1.1,0],[1.17,.04],[.95,.12]);
      if(i%3===1)fill(gold,[1,-.07],[1+sz*.66,-.12],[1,.09]);
    }
    if(large&&r>17){
      for(let i=0;i<6;i++){
        const a=i*tau/6+spin*.67,s=r*(.17+.09*S(i*8+spin*6)),X=x+C(a)*r*1.22,Y=y+S(a)*r*1.22;
        g.arc('#df2833',X,Y,s,s,a-2.13,a+1.57,3);
        g.arc(fire,X,Y,s-1,s-1,a-1.9,a+.78);
        for(let j=0;j<5;j++){
          const b=a+j*.045,rad=r*(1.48+g.rnd(i*6+j)*.35);
          g.box(j%2?fire:ruby,x+C(b)*rad,y+S(b)*rad,1+j%2,2);
        }
      }
    }
    g.oval(gold,x,y,r*1.09);g.oval(white,x,y,r*1.03);
    g.oval('#590e32',x,y,r*.96);g.oval('#190c25',x,y,r*.91);
    g.oval('#080419',x,y-r*.06,r*.83);
    if(large){
      for(let j=0;j<11;j++){
        const a=spin+j*.57,l=.15+.18*S(j+spin);
        g.arc(j%3?fire:gold,x,y,r*.98,r*.98,a,a+l+.12,2);
        g.arc(j%2?'#3a1034':'#5d1131',x,y,r*.91,r*.91,a-.09,a+l+.13);
      }
      for(let i=0;i<3;i++){
        const a=-spin*.8+i*tau/3;
        g.arc('#281032',x,y,r*.69,r*.69,a,a+.55);
        g.arc('#300f2a',x,y,r*.76,r*.76,a+.68,a+1.4);
      }
    }
    g.arc(ruby,x,y,r*.9,r*.9,.28,2.6);
    g.star(white,x+C(spin*2)*r,y+S(spin*2)*r,r*.22);
  }
  // 火柱の表面が崩れ、炭化した塊が炎の中から転がり落ちる。
  function lava(g,x,y,r,a){
    const {fill,draw}=local(g,x,y,a,r);
    fill(ruby,[-1,0],[-.7,-.8],[.2,-1],[.91,-.7],[.97,.4],[.43,1],[-.72,.8]);
    fill(fire,[-.95,0],[-.71,-.78],[.1,-.96],[.8,-.62],[.38,-.45],[.07,.37],[-.58,.7]);
    fill('#49203a',[-.86,-.1],[-.41,-.58],[.18,-.51],[.73,-.65],[.84,.5],[.13,.94],[-.36,.65]);
    fill(night,[-.64,.05],[.18,-.26],[.71,-.23],[.84,.36],[.13,.94],[-.16,.44]);
    draw(gold,[-.93,-.11],[-.72,-.64]);draw(scarlet,[.09,-.43],[.07,.08]);
  }
  // 四つの手を肩、肘の順で動かす。糸と分銅は手首の移動先を始点にする。
  function arkeion(g,x,y,s,open,cast,solemn){
    const {age,ms}=g,t=age*.006,wind=S(t),nod=solemn?g.fade(260,472,626):g.fade(470,578,713);
    const body=joint(g,1238,x,y,s,0,1,64,50,.13*cast);
    const shoulders=body.child(64,50,.023*wind);
    const hands=[];
    for(const d of dirs){
      const side=d<0?'L':'R';
      body.child(64,48,d*(.08*S(t*.67)+cast*.59),0,1+.07*S(t*.8)).draw('arc'+side);
      const hi=d<0?52:77,elbow=d<0?44:85,lo=d<0?54:76,wrist=d<0?48:82;
      const hTurn=-d*(.11+.32*open+.083*wind-.53*cast);
      const elbowTurn=d*(.58*open-.21+.11*wind+.45*cast);
      const lTurn=d*(.02-.22*open-.08*wind+.49*cast);
      const wristTurn=d*(.53-.59*open+.19*C(t+d*.4)+.37*cast);
      const upper=shoulders.child(hi,39,hTurn),fore=upper.child(elbow,44,elbowTurn);
      const lower=shoulders.child(lo,43,lTurn),palm=lower.child(wrist,53,wristTurn);
      upper.draw('upper'+side);fore.draw('fore'+side);
      lower.draw('lower'+side);palm.draw('wrist'+side);
      const up=fore.pt(d<0?36:94,29),down=palm.pt(d<0?29:100,d<0?49:54);
      hands.push({up,down,d});
      if(solemn){
        const raise=g.ease(d<0?149:230,d<0?362:450);
        const [x,y]=down;
        const X=x+d*s*6*raise,Y=y+s*((d<0?9:-6)-24*raise);
        g.alpha(1-raise,()=>{
          if(d<0)g.line(gold,x,y,X,Y);
          g.puppet(1238,d<0?'star':'orb',X,Y,s*(1+.4*raise),d*.43*wind,1,.16*raise);
        });
      }
    }
    body.child(64,50,-.057*S(t-.55)-.032*cast).draw('robe');
    shoulders.draw('body');
    const face=shoulders.child(64,34,-.035*wind+.06*nod);
    face.draw('face');
    const crown=face.child(64,23,.014*S(t-.9),.12*open);
    crown.draw('crown');
    if(nod>.02){
      g.alpha(nod,()=>{
        face.stroke('#f9dc81',61,27,62,27);
        face.stroke('#caf7ff',66,27,67,27);
      });
    }
    return hands;
  }
  // 象嵌細工の梁と交互に向きの異なる鎖の環。鉢は梁より遅れて振れる。
  function scales(g,x,y,d,k,tilt,release){
    const arm=20+49*k;
    const X=x+d*C(tilt)*arm,Y=y+d*S(tilt)*arm;
    const {draw,fill}=local(g,x,y,tilt,d,d);
    fill(night,[0,-10],[arm*.6,-4],[arm-6,-12],[arm+12,-9],[arm+5,5],[arm*.78,4],[arm*.56,9],[0,4]);
    fill(bronze,[0,-9],[arm*.62,-3],[arm,-11],[arm+10,-8],[arm+4,4],[arm*.75,2],[arm*.5,7],[0,3]);
    fill('#d78149',[0,-8],[arm*.62,-2],[arm,-10],[arm+6,-9],[arm*.76,0],[arm*.48,4],[0,0]);
    fill('#5e3240',[8,-4],[arm*.55,-1],[arm-5,-5],[arm*.49,3],[12,0]);
    draw(gold,[0,-8],[arm*.61,-3],2);draw(gold,[arm*.61,-3],[arm,-11],2);
    draw(white,[5,-8],[arm*.35,-6]);draw(gold,[2,0],[arm*.55,5]);draw('#dd8540',[arm*.55,5],[arm-1,-5]);
    draw(white,[arm,-11],[arm+7,-9]);draw('#fead49',[arm+7,-9],[arm+4,0],2);
    for(let i=0;i<4;i++){
      const a=arm*(.3+.12*i);
      draw(bronze,[a,-3],[a+3,2],2);draw(gold,[a,-2],[a+3,1]);
    }
    const swing=7*C(g.ms*.015+d*.29)*(1-g.ease(395,598))+d*release*21;
    const u=X+swing,b=Y+43-Math.abs(swing)*.27+28*release;
    g.oval(night,u,b,28,7);g.oval('#da8842',u,b,26,5);
    g.oval('#804447',u,b,23,4);g.oval('#482748',u,b,18,3);
    for(const side of dirs){
      for(let i=0;i<9;i++){
        const f=(i+1)/9,A=X+(u-X+side*25)*f,B=Y+1+(b-Y-1)*f;
        g.oval('#422138',A,B,2,3);
        if(i%2){
          g.ring(bronze,A,B,2,2);g.box(gold,A-1,B-2,3,1);g.box(white,A-2,B-1);
        }else{
          g.line('#e89c44',A-side,B-2,A+side,B+2,2);g.box(white,A-side,B-2,2);
        }
      }
    }
    pixels(g,(a,b)=>[X+a,Y+b],-5,-5,gem,steel);
    const r=g.ease(d<0?55:216,d<0?227:391)*12,orbY=b-13+S(g.ms*.028+d)*1.5-release*49;
    if(r>1){
      if(d<0)for(let i=0;i<12;i++){
        const a=g.ms*.005+i*tau/12;
        const {fill}=local(g,u,orbY,a,r);
        fill('#f98334',[.9,-.36],[1.48,-.15],[1.12,.04],[1.25,.26],[.87,.2]);
        fill(gold,[.9,-.22],[1.32,-.13],[.95,.11]);
      }
      g.oval(d<0?gold:purple,u,orbY,r);g.oval(d<0?'#ffa242':'#3c225b',u,orbY,r*.87);
      g.oval(d<0?'#ffe881':night,u-1,orbY-1,r*.76);
      if(d<0){
        g.oval(white,u-r*.23,orbY-r*.27,r*.4);
        g.arc(gold,u,orbY,r*.7,r*.7,.1,2.1,2);
      }else{
        g.arc(lilac,u,orbY,r*1.57,r*.4,0,tau);g.arc(ice,u,orbY,r*1.35,r*.34,.6,2.3);
        g.oval(night,u,orbY-r*.18,r*.75,r*.5);
        g.arc(lilac,u,orbY,r*.83,r*.83,3.22,5);
        const a=g.ms*.007;
        g.oval(ice,u+C(a)*r*1.52,orbY+S(a)*r*.43,1.6);
      }
    }
    g.oval(night,u,b+11,8,5);
    g.arc('#d87d41',u,b+11,7,4,.22,3,2);
    const pan=local(g,u,b);
    pan.fill(night,[-28,-2],[-16,11],[0,14],[16,11],[28,-2],[19,2],[0,3],[-19,2]);
    pan.fill(bronze,[-26,0],[-15,10],[0,13],[15,10],[26,0],[14,4],[-14,4]);
    pan.fill('#db883f',[-19,4],[-9,10],[1,12],[16,7],[18,4]);
    pan.fill(gold,[-20,3],[-13,8],[-6,10],[0,10],[-5,4]);
    g.arc('#6d3537',u,b+2,26,5,.03,3.1,2);g.arc(gold,u,b,27,5,0,pi,2);
    g.arc(white,u,b-1,27,5,1.7,2.8);
    for(const side of dirs)g.line('#8a4b3c',u+9*side,b+5,u+6*side,b+11);
    pixels(g,(a,c)=>[u+a,b+c],-5,5,gem,steel);
  }
  // 文字盤は回転し、針だけが標的に向き続ける。
  function astrolabe(g,x,y,r,a){
    if(r<5)return;
    g.ring('#432f62',x,y,r,r,4);
    g.ring('#ca8650',x,y,r+2,r+2);
    g.ring(bronze,x,y,r-3,r-3);
    g.arc(gold,x,y,r+2,r+2,a,a+1.4);
    g.arc(gold,x,y,r-3,r-3,a+pi,a+4.2);
    for(let i=0;i<36;i++){
      const q=a+i*tau/36,long=i%3===0;
      const end=r-(long?8:2);
      g.line(long?gold:'#b1785a',x+C(q)*end,y+S(q)*end,x+C(q)*r,y+S(q)*r);
      if(long){
        const {fill}=local(g,x,y,q);
        fill('#965840',[r-4,0],[r+2,-4],[r+6,0],[r+2,4]);
        fill(gold,[r-4,0],[r+2,-4],[r+6,0]);fill(white,[r-1,0],[r+2,-3],[r+2,0]);
      }
    }
    for(let j=0;j<2;j++){
      const d=j?-1:1;
      g.arc(silk,x,y,r*.85,r*.43,-a*d,2.2-a*d);
      const X=x+C(-a*d)*r*.85,Y=y+S(-a*d)*r*.43;
      g.oval(blue,X,Y,4);g.oval('#dfcafa',X-1,Y-1,2);
    }
    g.line(blue,x-3,y-r+7,x+3,y+r-7,2);
    g.line(gold,x,y-r+9,x,y+r-9);
    jewel(g,x,y,8,lilac);
  }
  function moon(g,X,Y,r,phase){
    if(r<1)return;
    const u=Math.sign(phase);
    g.oval('#382345',X,Y,r+2);g.oval('#746591',X,Y,r+1);
    g.oval(silk,X,Y,r);g.oval(ice,X-r*.08,Y-r*.1,r*.88);
    g.oval('#ffffe9',X-r*.18,Y-r*.18,r*.7);
    if(r>=5)for(const [dx,dy,s] of [[-.35,-.24,.22],[-.18,.42,.2],[.39,-.33,.16],[.48,.2,.23],[-.29,-.51,.09],[-.53,.13,.09],[.08,.04,.09],[.14,.64,.09],[.66,.13,.07]]){
      const x=X+dx*r,y=Y+dy*r;
      g.oval('#d3d2e2',x,y,r*s,r*s*.83);
      if(r>12){
        g.arc('#b5bfe3',x,y,r*s,r*s*.83,3.2,5.4);
        g.arc(white,x,y,r*s,r*s*.83,.17,1.9);
      }
    }
    if(phase){
      for(let j=-Math.floor(r);j<=r;j++){
        const w=Math.sqrt(r*r-j*j),dark=w*Math.abs(phase)*.52;
        g.line('#221942',X-u*w,Y+j,X+u*(dark-w),Y+j);
        if(dark>3)g.box('#45316b',X+u*(dark-w),Y+j);
      }
    }
    g.arc(white,X,Y,r,r,3.78,5.32);
  }
  // 角の先端を先に決め、そこから首、肩、翼、尾へと捻りを伝える。
  function voidRex(g,H,bend,sweep,snap,charge,slash){
    const {age}=g,wingBeat=S(age*.009+.3),wave=C(age*.008);
    const neck=H.child(71,58),body=neck.child(71,58,-bend);
    const turn=.13*wingBeat-.19*sweep+.14*charge;
    const wing=body.child(67,60,turn);
    const coil=body.child(83,67,.07*wave-.11*sweep);
    const tail=coil.child(75,89,.047*wingBeat+.08*sweep-.06*charge);
    const armL=body.child(66,62,.28*wave+.34*snap,-.09);
    const armR=body.child(78,62,-.19*wave-.41*charge+.62*snap);
    const jaw=neck.child(47,45,.43-.57*charge+.48*snap);
    // 首や翼の後ろに隠れていた部分に影色を置き、動きに追従させる。
    body.path('#2b1641',[51,76],[59,69],[66,67],[71,60],[82,65],[72,75],[61,81],[48,81]);
    body.path('#462064',[56,73],[62,69],[64,70],[59,76]);
    const A=tail.pt(49,76),B=tail.pt(50,81);
    g.poly('#361959',[A,body.pt(59,75),coil.pt(71,77),coil.pt(80,81),coil.pt(76,88),body.pt(62,81),B]);
    g.line('#563277',...A,...body.pt(60,77),1.2);
    coil.path('#301d4a',[78,87],[85,85],[86,91],[82,94],[73,94]);
    armL.draw('armL');
    tail.draw('tail');
    coil.draw('coil');
    g.poly('#33102a',[neck.pt(37,45),neck.pt(48,43),jaw.pt(46,48),jaw.pt(39,53)]);
    g.poly('#a62c51',[neck.pt(44,46),jaw.pt(46,48),jaw.pt(39,53)]);
    jaw.draw('lower');
    neck.draw('neck');
    wing.draw('wing');
    body.child(70,61).draw('chest');
    armR.draw('armR');
    const wrist=armR.pt(59,78);
    if(charge>.08)g.alpha(charge,()=>{
      // 原画の角の面に沿って刃紋が走る。瞳は照り返しだけを一拍。
      const f=(age*.0024)%1,u=34-f*20;
      neck.stroke('#ffe0fa',u,41,u-7,40.3,1);
      neck.stroke('#f647a7',43,42.2,48,41.1,1);
      g.box('#fff7f3',...neck.pt(43,42),1.6,1.5);
      const x=slash?wrist[0]:H.pt(9,40)[0],y=slash?wrist[1]:H.pt(9,40)[1];
      g.star(ice,x,y,2+3.1*charge);
      g.arc(lilac,x,y,11,11,age*.007,age*.007+1.3);
      g.arc(silk,x,y,9,9,-age*.007,-age*.007+1.85);
    });
  }
  Object.assign(cuts,{
    signature1237(g){
      const {mid:{x,y},ms,ease,fade}=g;
      nebula(g,x,y,fade(0,225,1210),solar);
      const suck=fade(0,159,314);
      if(suck>0)g.alpha(suck,()=>{
        for(let i=0;i<18;i++){
          const a=i*tau/18,r=102-((ms*0.33+i*71)%94);
          g.line(i%2?ruby:fire,x+C(a)*r,y+S(a)*r,x+C(a+.1)*(r+18),y+S(a+.1)*(r+18));
        }
      });
      solarBite(g,x,y);
      for(let i=0;i<3;i++){
        const b=g.beats[i],d=ms-b,a=[-.48,.58,-.12][i],s=[.86,1,1.29][i];
        flash(g,x,y,fade(-27,4,108,d),68*s,solar,a);
        if(g.pts.length>1)for(const p of g.pts){
          flash(g,p.x,p.y,fade(-24,5,128,d),39*s,solar,a);
          scatter(g,p.x,p.y,ease(0,204,d),43,8,solar);
        }
        scatter(g,x,y,ease(-6,280,d),85*s,20,solar);
        const r=ease(0,200,d);
        if(r>0&&r<1)g.alpha(1-r,()=>g.ring(gold,x,y,104*r*s,36*r*s,2));
      }
    },
    fin_signature1237(g){
      const {w,h,mid,ms,ease,fade,alpha,pts}=g;
      const k=ease(0,315),drop=ease(454,705),burst=ease(678,1140),flare=ease(337,590);
      const wingBeat=S(g.age*.009);
      const s=(.62+1.11*k+.25*flare-.65*drop)*Math.min(1,h/153);
      const cx=w*.5+S(g.age*.004)*3,cy=bound(mid.y+(h*.49-mid.y)*.73,78,h-49)+12*(1-k)-3*wingBeat-17*drop;
      const bend=.04+.22*ease(184,425)-.32*drop;
      const center=joint(g,1237,cx,cy,s,0,mid.x<w*.5?1:-1,63,55);
      const x=cx+(mid.x-cx)*drop;
      const y=cy+(mid.y-cy)*drop+13*flare*(1-drop)-18*S(drop*pi);
      nebula(g,x,y,fade(0,380,1000),solar);
      if(ms<831)alpha(ease(0,154)*(1-ease(690,831)),()=>{
        alpha(1-ease(551,686),()=>{
          const H=center.child(70,46,bend);
          eclipticDragon(g,H,bend,.53-.63*ease(195,338)+.3*drop,.15+.31*wingBeat+.56*flare,0,fade(294,415,518));
        });
        for(let i=0;i<14;i++){
          const dx=g.rnd(i+41)>.5?1:-1,q=(g.age*.00092+g.rnd(i+427))%1;
          const X=cx+dx*(116+9*C(g.age*.008+i)-q*72*flare),Y=cy+74-q*155;
          alpha(4*q*(1-q),()=>g.puppet(1237,'flame',X,Y,.56+g.rnd(i+131)*.62,.25*S(q*10),dx));
        }
        const r=8*s+flare*(23+2*S(g.age*.018))+drop*14+burst*38;
        if(flare>0)alpha(flare,()=>eclipse(g,x,y,r,true));
      });
      if(burst>0&&burst<1){
        const R=22+burst*w*.87;
        alpha(1-burst,()=>{
          g.ring(fire,mid.x,mid.y,R,R*.58,5);g.ring(white,mid.x,mid.y,R-4,R*.58-3,2);
        });
        for(let i=-13;i<14;i++){
          const X=mid.x+i*14,delay=Math.abs(i)*6;
          if(X < -35 || X > w+35)continue;
          const l=fade(664+delay,745+delay,1085+delay)*(45+g.rnd(i+41)*89);
          if(l<1)continue;
          const phase=i*1.7+g.age*.017;
          const {fill,draw}=local(g,X,mid.y+18+6*S(phase),i*.028+S(phase)*.13,1);
          const wind=9*S(ms*.034+i*8),foot=4*C(i*9+ms*.019);
          for(const [c,f] of [[ruby,1],[scarlet,.86],[fire,.64],[gold,.51],[white,.31]]){
            const w=wind*f,swirl=f*5*C(phase+f*1.8),H=l*f;
            fill(c,[-17*f,0],[-14*f,-H*.18],[-10*f,-H*.32],[-14*f,-H*.52],
              [-13*f,-H*.64],[-9*f,-H*.56],[-3*f,-H*.49],
              [w-5,-H*.72],[w-4+swirl,-H*.86],[w,-H],
              [w+2+swirl,-H*.75],[w+7,-H*.65],[w+6,-H*.47],[9*f,-H*.42],
              [14*f,-H*.55],[12*f,-H*.29],[16*f,-H*.12],[14*f,4*f],[foot,11*f]);
          }
          draw(scarlet,[wind-1,-l-3],[wind+3,-l-7],2);
          draw(gold,[9,-l*.36],[5,-l*.42],2);
          draw(fire,[8,-l*.31],[5,-l*.36]);
        }
      }
      for(let i=0;i<22;i++){
        const q=ease(704+g.rnd(i+316)*89,1165+g.rnd(i+78)*81);
        if(!q||q>=1)continue;
        const dx=(g.rnd(i+111)-.5)*2,X=mid.x+dx*(14+q*224),
              Y=mid.y+7-(1.4-Math.abs(dx)*.49)*(31+g.rnd(i+47)*58)*S(q*pi)+q*q*63;
        const r=(.37+g.rnd(i+24))*(1-q)*10;
        if(r<2)g.box(fire,X,Y,2,2);
        else lava(g,X,Y,r,q*9+i);
      }
      for(const p of pts){
        flash(g,p.x,p.y,fade(666,710,865),72,solar);
        scatter(g,p.x,p.y,ease(714,1248),122,19,solar,-pi/2,pi*1.35);
      }
    },
    // 四つの手が星を引き結び、一本の断ち線でいっせいにほどく。
    signature1238(g){
      const {mid,pts,w,h,ms,ease,fade}=g;
      const k=ease(46,420),split=ease(668,931),spin=g.age*.0018;
      const x=w*.5+(mid.x-w*.5)*.23;
      const y=bound(mid.y+(h*.50-mid.y)*.68,77,h-58)+11*(1-k)+S(g.age*.006)*3-19*split;
      const s=(.76+.86*k-.31*split)*Math.min(1,h/154);
      nebula(g,x,y,fade(0,350,1090),[night,blue,silk,gold,ice,white]);
      if(ms<950)g.alpha(ease(0,133)*(1-split),()=>{
        g.alpha(.77,()=>astrolabe(g,x,y-12*s,54*s,spin));
        for(const d of dirs){
          g.arc(d<0?gold:lilac,x,y-12*s,60*s,60*s,d*spin,d*spin+1.87);
          g.arc(d<0?silk:bronze,x,y-12*s,58*s,58*s,d*spin-.61,d*spin+.62);
        }
        const hands=arkeion(g,x,y,s,k,split,false);
        const narrow=ease(337,620);
        for(const {d,up,down} of hands){
          for(const [a,b,side] of [[...up,-1],[...down,1]]){
            const threadX=mid.x+(x-mid.x)*(1-narrow);
            const threadY=y+10+(Math.max(mid.y,y+3)-y-10)*narrow;
            for(let j=0;j<5;j++){
              // 敵の上下に広がった糸が収束し、切れた端から手の方へ戻る。
              const h=(j-2)*15;
              const X=threadX+h+(a-threadX-h)*split,Y=threadY+side*(23+3*S(j+spin*6))*(1-narrow)+(b-threadY)*split;
              const bend=(1-narrow)*S(j*1.61+spin*3)*9;
              const U=(X+a)*.5+d*bend+d*6,V=(Y+b)*.5+14*(1-k)+bend;
              const F=j%2===0?gold:silk;
              g.line(j%2?blue:bronze,a,b+1,U,V+1);g.line(j%2?blue:bronze,U,V+1,X,Y+1);
              g.line(F,a,b,U,V);g.line(F,U,V,X,Y);
              const z=(g.age*.0022+j/5)%1;
              const L=z<.5?[a,b]:[U,V],R=z<.5?[U,V]:[X,Y],f=(z*2)%1;
              g.box(white,L[0]+(R[0]-L[0])*f,L[1]+(R[1]-L[1])*f,1.5,1.5);
              if(side>0&&d>0)jewel(g,X,Y,3+narrow);
            }
            if(side<0)g.ring(gold,a,b,9*s,5*s);
            else g.puppet(1238,d<0?'star':'orb',a,b-7,.86+.15*S(spin*3),spin);
          }
        }
      });
      const L=ease(520,697),B=fade(500,702,904);
      if(B>0){
        const {fill}=local(g,mid.x,mid.y,-.21);
        for(const [col,sz] of [[purple,11],[gold,7],[white,3]]){
          fill(col,[-238,0],[-125,-sz*B],[0,-sz*.73*B],[-244+486*L,0],[-128,sz*B]);
        }
      }
      pts.forEach((p,j)=>{
        flash(g,p.x,p.y,fade(672,708,879),72,[ink,blue,silk,gold,ice,white],-.21);
        scatter(g,p.x,p.y,ease(674,1190),92,20,[night,blue,silk,gold,ice,white]);
        for(let i=0;i<9;i++){
          const q=ease(691+i*3,1100+i*15);
          if(q<=0||q>=1)continue;
          const a=(i-.5)*2.42+j,b=22+g.rnd(i+27)*65;
          let X=p.x,Y=p.y;
          for(let m=1;m<=5;m++){
            const d=q+(m-5)*q*(1-q)*.49,U=p.x+C(a)*b*d+S(d*13)*4,V=p.y+S(a)*b*d+44*d*d;
            g.line(m%2?silk:gold,X,Y,U,V);X=U;Y=V;
          }
          if(q<.83)g.star(white,X,Y,3*(1-q));
        }
      });
    },
    fin_signature1238(g){
      const {mid,ms,w,h,ease,fade}=g;
      const k=ease(0,290),q=ease(505,697),release=ease(705,1013);
      const x=bound(mid.x,114,w-114),y=bound(mid.y+(h*.50-mid.y)*.70,79,h-68),tilt=.23*S(ms*.013)*(1-ease(308,560));
      const s=(.77+.81*k+.16*q)*Math.min(1,h/157);
      nebula(g,mid.x,mid.y,fade(0,311,1235),voids);
      if(ms<812)g.alpha(ease(0,128)*(1-ease(411,612)),()=>{
        g.alpha(.84,()=>astrolabe(g,x,y-7*s,54*s,ms*.003));
        arkeion(g,x,y-3*s+S(g.age*.005)*3,s,k,q,true);
      });
      if(ms<1013)g.alpha(ease(197,340)*(1-release),()=>{
        for(const d of dirs)scales(g,x,y,d,k,tilt,release);
        g.line(bronze,x,y-24,x,y+26,7);g.line(gold,x,y-23,x,y+26,3);
        for(let i=0;i<8;i++){
          const {fill}=local(g,x,y,i*pi/4);
          fill(gold,[-4,0],[0,i%2?17:27],[4,0]);
        }
        g.oval(bronze,x,y,15);g.ring(gold,x,y,15,15,2);g.oval(night,x,y,11);
        for(let i=0;i<8;i++)g.box(gold,x+12*C(i*pi/4),y+12*S(i*pi/4),2,2);
        jewel(g,x,y,10,lilac);pixels(g,(u,v)=>[x+u,y+v],-5,-5,gem,steel);
      });
      const X=x+(mid.x-x)*q,Y=y-61+(mid.y-y+38)*q;
      if(ms>505&&ms<978)g.alpha(ease(505,595)*(1-ease(711,978)),()=>{
        const {p,fill,draw}=local(g,X,Y,0,.57+.76*q);
        fill(night,[0,18],[-16,-20],[-10,-88],[0,-102],[11,-88],[16,-20]);
        fill(gold,[0,18],[-14,-20],[-9,-85],[2,-89],[14,-20]);
        fill('#bf6642',[0,15],[2,-89],[12,-20]);
        fill('#f8ad48',[0,15],[1,-39],[8,-21]);
        fill(white,[0,15],[-12,-20],[-8,-51],[-6,-19]);
        fill('#634281',[0,9],[-6,-17],[0,-36],[6,-17]);
        fill(blue,[0,6],[0,-36],[5,-17]);
        draw(lilac,[0,6],[-5,-17]);draw(ice,[0,3],[0,-30]);
        for(const d of dirs){
          fill('#512646',[0,-45],[d*36,-65],[d*23,-40],[d*9,-25]);
          fill(bronze,[0,-45],[d*34,-63],[d*22,-41],[d*9,-26]);
          fill(gold,[0,-44],[d*31,-60],[d*21,-42],[d*9,-28]);
          draw(white,[d*9,-48],[d*28,-58]);draw(bronze,[d*13,-41],[d*28,-55],2);
          draw('#753c3e',[d*9,-14],[0,15]);
          draw(gold,[d*4,-15],[0,-7]);
          draw(gold,[d*4,-15],[0,-23]);
        }
        jewel(g,...p(0,-43),10,lilac);
        pixels(g,p,-5,-49,gem,steel);
      });
      flash(g,mid.x,mid.y,fade(660,711,912),98,[ink,blue,lilac,gold,ice,white],pi/4);
      for(const d of dirs){
        const t=ease(682,1230);
        scatter(g,mid.x,mid.y,t,128,28,d<0?[ink,bronze,fire,gold,white,white]:voids,d>0?0:pi,pi);
        if(t>0&&t<1)g.alpha(1-t,()=>g.arc(d<0?gold:lilac,mid.x,mid.y,114*t,80*t,d*pi/2,d*pi/2+pi,3));
      }
    },
    // 月相を重ね、研ぎ澄ました三日月の刃で戦場を横断する。
    signature1240(g){
      const {w,h,mid,src,pts,ease,fade,ms}=g;
      const d=src.x<mid.x?1:-1,x=mid.x,y=mid.y,mx=bound(x,95,w-95),my=bound(y-39,35,h-76);
      nebula(g,mx,my,fade(0,427,1236),voids);
      const split=ease(597,920);
      const rise=ease(0,290),snap=ease(495,688),sweep=ease(635,891),charge=fade(128,451,693);
      if(ms<920)g.alpha(1-split,()=>{
        for(let i=-3;i<=3;i++){
          const a=i*.49,m=ms-39*(i+3),r=ease(0,119,m)*(i===0?21:9);
          if(r<=0)continue;
          const X=mx+S(a)*(88+split*94),Y=my-C(a)*(24+split*62)+13;
          moon(g,X,Y,r,i);
          g.arc(lilac,X,Y,r+3,r+3,a+ms*.005,a+ms*.005+2.73);
          if(!i){
            for(const q of dirs){
              const {fill,draw}=local(g,X,Y,q*.24,q,q);
              fill(blue,[7,20],[19,15],[29,-3],[31,14],[46,6],[37,19],[15,27]);
              fill(purple,[12,20],[21,15],[28,1],[28,14],[38,11],[30,21],[17,25]);
              draw(lilac,[11,19],[18,16],2);draw(ice,[18,16],[28,1]);
              draw(lilac,[21,24],[35,16]);draw(ice,[26,16],[44,7]);
            }
            jewel(g,X,Y+23,7,lilac);
          }
        }
      });
      const launchX=w*.5+d*(2-28*(1-rise)-16*charge);
      const launchY=bound(y+(h*.5-y)*.61*(1-snap),68,h-64)+6*(1-rise)+4*S(g.age*.008);
      const tipX=launchX+d*(21*snap+159*sweep),tipY=launchY-23*snap+16*sweep;
      const facing=d*(.15*charge-.36*snap+.45*sweep);
      const s=(.79+.43*rise+.14*charge+.13*sweep)*Math.min(1,h/152);
      if(ms<891)g.alpha(ease(0,139)*(1-sweep),()=>{
        const H=joint(g,1240,tipX,tipY,s,facing,-d,9,40,.12*snap);
        voidRex(g,H,-.11*charge+.18*snap,sweep,snap,charge,true);
      });
      const move=ms<700?ease(461,700):1+ease(700,935);
      const base=move<=1?launchX+(x-launchX)*move:x+d*(move-1)*180;
      const angle=-d*.19+S(move*pi)*.43;
      for(let i=3;i>=0;i--){
        const k=fade(380+i*57,702+i*14,1000+i*24);
        if(!k)continue;
        const X=base-i*d*24,Y=y+(base-x)*(-d*.13);
        const R=(106-i*6)*k,H=(i===0?37:14)*k;
        const {p}=local(g,X,Y,angle,d,d);
        // 三日月の外周と内周を同じ二頂点で閉じ、刃先を鋭く残す。
        const blade=(color,out,inside)=>{
          const path=[];
          for(let j=0;j<=24;j++){
            const a=pi*j/24;
            path.push(p(-R*.78+(R*.78-out*H)*S(a),R*C(a)));
          }
          for(let j=23;j>0;j--){
            const a=pi*j/24;
            path.push(p(-R*.78+(R*.78-inside*H)*S(a),R*C(a)));
          }
          g.poly(color,path);
        };
        g.alpha(i===0?1:.68-i*.11,()=>{
          blade(blue,-.07,1.16);blade(purple,0,1);
          blade(lilac,0,.71);blade(ice,.08,.28);blade(white,0,.12);
          if(i===0){
            blade(blue,.45,.89);blade('#351e59',.51,.83);
            for(let j=2;j<19;j++){
              const a=pi*j/20,r=H*S(a),X=-R*.78+(R*.78-H*.69)*S(a),Y=R*C(a);
              const U=p(X,Y),V=p(X+r*.17,Y-4*k),T=p(X-r*.18,Y-6*k);
              g.line(lilac,...U,...V);g.line(ice,...U,...T);g.line(purple,...V,...T,2);
              if(j%3===1)g.box(white,U[0],U[1],2,2);
              const dx=X+r*.41,dy=Y+7*k;
              g.line(silk,...p(dx,dy),...p(dx+r*.12,Y),2);
            }
            jewel(g,...p(-H*.68,0),7*k,lilac);
          }
        });
      }
      for(let i=0;i<17;i++){
        const q=fade(472+i*6,692+i*5,898+i*7);
        if(!q)continue;
        const Y=y+(g.rnd(i+17)-.5)*121,X=base+d*40*g.rnd(i+57);
        g.line(i%2?purple:ice,X,Y,X-115*q*d,Y+14*q);
      }
      for(const p of pts){
        const offset=d*(p.x-x)*.46;
        flash(g,p.x,p.y,fade(651,705,858,ms-offset),77,voids,-.12*d);
        scatter(g,p.x,p.y,ease(693,1247,ms-offset),108,22,voids,d>0?0:pi,pi*1.5);
      }
    },
    // 星を吸う穴の前で一度静止。竜の角が貫通したあとに空の亀裂だけが残る。
    fin_signature1240(g){
      const {mid:{x,y},src,ease,fade,ms}=g;
      const dir=x<106?-1:x>166?1:src.x<=x?1:-1;
      const slant=bound((y-g.h*.5)*.003,-.09,.09)+(y<g.h*.5?-.26:.26),A=dir===1?slant:pi-slant;
      const open=ease(0,517),snap=ease(574,700),through=ease(700,877),charge=fade(0,414,867);
      nebula(g,x,y,fade(0,325,996),voids);
      if(ms<899)g.alpha(1-ease(715,899),()=>{
        for(let i=0;i<48;i++){
          const a=i*2.4+ms*.005,q=(g.rnd(i+392)+ms*.0016)%1,r=26+(1-q)*146;
          g.line(i%3?purple:ice,x+C(a)*r,y+S(a)*r*.83,x+C(a-.24)*r*1.17,y+S(a-.24)*r*.97);
        }
        const R=46*open*(1-.74*snap);
        g.oval(purple,x,y,R,R*.93);
        g.oval('#070314',x,y,R*.92,R*.88);
        for(let i=0;i<5;i++){
          const a=i*tau/5+ms*.007,r=R+2*(i%2);
          g.arc(i%2?ice:lilac,x,y,r,r*.93,a,a+.92,2);
          const {fill}=local(g,x,y,a,open);
          fill(purple,[R-3,0],[R+17,17],[R+10,31],[R-14,44],[R+4,27]);
          fill(lilac,[R,0],[R+17,17],[R+10,31],[R+12,16]);
          g.star(ice,x+C(a)*r,y+S(a)*r*.93,4);
        }
        g.oval(blue,x,y,4*open,22*open);g.star(lilac,x,y,8*open);
      });
      // 溜めの後、角の先端が命中位置まで進む。
      const come=ease(0,368),z=(-75+34*come-7*charge)*(1-snap)+233*through;
      const tipX=x+C(A)*z,tipY=y+S(A)*z+(8*S(g.age*.006)+.33*(g.h*.5-y))*(1-snap);
      const reach=dir>0?x:g.w-x;
      const s=bound(reach/171,.8,1.14)*(.83+.72*come+.69*ease(290,680)+.33*through);
      const pose=(dir===1?A:A-pi)+dir*(.17*charge-.06*snap);
      if(ms<947)g.alpha(ease(27,200)*(1-ease(726,895)),()=>{
        const H=joint(g,1240,tipX,tipY,s,pose,-dir,9,40,.11*through);
        voidRex(g,H,.09*charge-.19*snap,through,snap,charge,false);
      });
      const beam=fade(659,710,903);
      if(beam>0){
        const {fill}=local(g,x,y,A);
        for(const [color,r] of [[purple,21],[lilac,11],[ice,5],[white,3]]){
          fill(color,[-280,0],[0,-r*beam],[260,0],[0,r*beam]);
        }
      }
      flash(g,x,y,fade(677,709,836),118,voids,A);
      if(ms>706)g.alpha(1-ease(911,1220),()=>{
        const k=ease(706,889);
        for(let i=0;i<11;i++){
          const a=i*2.4,r=(56+114*g.rnd(i+93))*k;
          const {draw}=local(g,x,y,a,r*.01);
          const bend=i%2?9:-13;
          for(const [c,l] of [[ink,5],[purple,3],[ice,1]]){
            draw(c,[0,0],[29,bend],l);
            draw(c,[29,bend],[36,bend*.2],l);
            draw(c,[36,bend*.2],[56,bend*1.6],l);
            draw(c,[56,bend*1.6],[99,bend],l);
            draw(c,[36,bend*.2],[48,-bend*.6],l);
          }
        }
      });
      scatter(g,x,y,ease(697,1242),152,48,voids);
    }
  });
})();
// 万星竜グランアステリア　金の三本角と六枚の星空の翼
(()=>{
const indigo='#17102f',black='#07071e',night='#282053',amethyst='#7443b9',purple='#ca78ff',azure='#2856cb',blue='#38bafa',ice='#a2fcff',amber='#cb6929',gold='#ffbf46',pearl='#ffe998',white='#fffdef';
const tau=PI*2,sides=[-1,1],palette=[gold,ice,white,blue,purple,pearl];
function flare(g,x,y,R,col=gold){
 if(R<=0)return;
 for(const [a,c] of [[1,col],[.72,pearl],[.48,white]]){
  g.poly(c,Array.from({length:16},(_,i)=>{const t=i*PI/8,r=R*a*(i%2?.13:i%4?.58:1);return [x+r*cos(t),y+r*sin(t)]}));
 }
}
function fragments(g,x,y,t,r,n=42,set=palette,arc=0){
 const {rnd,poly,line,star}=g;
 if(!(t>0&&t<1))return;
 for(let i=0;i<n;i++){
  const a=tau*rnd(i+52),u=cos(a),v=sin(a),d=(1-(1-t)**2)*r*(.38+.78*rnd(i+11)),q=(.6+4*rnd(i+30))*(1-t);
  const X=x+d*u,Y=y+d*v+arc*t*t,c=set[i%set.length];
  if(i%5===1){star(c,X,Y,q*1.7);continue}
  if(i%3){line(c,X-u*q*6,Y-v*q*6,X,Y,q*.6);line(white,X-u*q,Y-v*q,X,Y);continue}
  poly(c,[[X+2*q*u,Y+2*q*v],[X-q*v,Y+q*u],[X-3*q*u,Y-3*q*v],[X+q*v,Y-q*u]]);
  line(white,X+2*q*u,Y+2*q*v,X-q*v,Y+q*u);
 }
}
function dial(g,x,y,r,a,stars=12){
 const {ring,line,star,poly}=g;
 if(r<3)return;
 ring(amber,x,y,r+2);ring(pearl,x,y,r);ring(gold,x,y,r*.85);
 for(let i=0;i<stars*5;i++){
  const t=a+i*tau/(stars*5),u=cos(t),v=sin(t),b=r*(i%5?.94:.78);
  line(i%5?gold:white,x+u*b,y+v*b,x+u*r,y+v*r);
  if(i%5)continue;
  const X=x+u*r,Y=y+v*r;
  poly(pearl,[[X+7*u,Y+7*v],[X-4*v,Y+4*u],[X-7*u,Y-7*v],[X+4*v,Y-4*u]]);
  star(i%10?amethyst:azure,X,Y,3);
  line(gold,x+.85*r*u,y+.85*r*v,x+.85*r*cos(t+tau*3/stars),y+.85*r*sin(t+tau*3/stars));
 }
}
// Pivot points follow the original remaster cells. The membrane pairs fold
// separately. Their far joints disappear behind the shoulder guards.
const index=1241;
function sails(g,x,y,s,fold,light=0,pairs=3){
 const {puppet,star,ms}=g;
 const poses=[['high',14.5,-11,.47,-12,-37],['mid',17.5,-4,.39,-22,-4],['low',23.5,7,.28,-20,10]];
 for(let j=pairs-1;j>=0;j--){
  const [tag,dx,dy,travel,u,v]=poses[j];
  const phase=ms*.0107-j*.78,turn=fold*travel+.047*sin(phase),reach=s*(1+.035*cos(phase));
  for(const d of sides){
   const a=d*turn,X=x+d*dx*s,Y=y+dy*s;
   puppet(index,tag+(d<0?'L':'R'),X,Y,reach,a,1,light);
   // Spark follows the same joint as the membrane.
   const tx=-u*d,ty=v;
   const px=X+(tx*cos(a)-ty*sin(a))*reach,py=Y+(tx*sin(a)+ty*cos(a))*reach;
   const glint=Math.max(0,sin(phase+1.1*d))**6;
   star(j?ice:pearl,px,py,glint*2.2*reach);
  }
 }
}
// Oriented sprite, with removable underjaw. The original eye placement, three
// swept horns and nose stay put as the jaw and tongue move independently.
function crownedHead(g,x,y,s,open,roll,light,halo=1){
 const {puppet,star,alpha,ms}=g,{poly,line}=g.fine;
 const ca=cos(roll),sa=sin(roll);
 const q=(u,v)=>[x+s*(u*ca-v*sa),y+s*(u*sa+v*ca)];
 const p=(c,...xy)=>poly(c,xy.map(([u,v])=>q(u,v)));
 if(halo)puppet(index,'halo',...q(0,-.7*sin(ms/81)),s*(1+.08*halo),roll-.16*halo,1,light);
 if(open>.02){
  const t=8.7*open,h=9+t;
  p('#140d27',[-8,4],[-7,10],[-4,h-1],[0,h+1],[4,h-1],[7,10],[8,4]);
  p('#4e1c42',[-5.6,6],[-4,h-2],[0,h],[4,h-2],[5.6,6]);
  p('#1b102b',[-5,7],[-3,h-3],[0,h-1],[3,h-3],[5,7]);
  p('#a04163',[-3,h-2],[-2,h-4],[1,h-5],[3,h-2],[0,h]);
  p('#e07985',[-2,h-3],[0,h-4],[2,h-4],[1,h-3]);
  for(const d of sides){
   const f=(c,...path)=>p(c,...path.map(([u,v])=>[d*u,v]));
   f('#2e1b42',[0,h+2],[4.1,h],[7.4,9],[8,5],[6.2,11],[4.1,h-2],[0,h-1]);
   f('#674581',[0,h+1],[3.7,h],[7.5,8],[4.3,h-2],[0,h-.7]);
   f('#b58ea1',[0,h],[3.1,h-1],[5.8,h-5],[3.1,h-2],[0,h-1.2]);
   if(open>.25){
    f('#efc393',[3.1,h-1.7],[3.2,h-4.6*open],[4.6,h-3.5]);
    f('#fff3dd',[3.1,h-1.7],[3.2,h-4.6*open],[3.8,h-2.2]);
   }
  }
 }
 puppet(index,'head',x,y,s,roll,1,light);
 if(open>.11)for(const d of sides){
  const f=(c,...path)=>p(c,...path.map(([u,v])=>[d*u,v]));
  f('#c59085',[3.5,8],[5.5,7.3],[4.5,9.2+3.4*open]);
  f('#fff7de',[3.5,8],[5,7.6],[4.55,9.2+3.4*open]);
  if(open>.36)f('#ffddbc',[1.8,9],[3.2,8.7],[2.7,10.2]);
 }
 // Keep the alternating ivory and honey facets of the crown when seen close.
 if(s>2.35)for(const d of sides){
  const f=(c,...path)=>p(c,...path.map(([u,v])=>[d*u,v]));
  f('#8c4e32',[3.2,-4.5],[8.1,-6.9],[11.5,-11],[9.4,-7.1],[5,-4.6]);
  f('#ffdf8c',[4.2,-6.6],[9,-9.4],[10,-13.3],[9.6,-10],[8,-8.3]);
  f('#704676',[5.4,1.7],[11,1],[8.2,2.7],[6,3.4],[7.5,2.5]);
  f('#35223f',[0,2.7],[2.8,5],[4.4,6],[2.6,6]);
  f('#5a385e',[.1,4],[2.7,5],[3.5,6],[.1,5.4]);
  f('#21142b',[.9,5.9],[2.2,5.8],[2.9,6.4],[1.8,6.3]);
  f('#a7809d',[.05,1],[1.35,4],[.05,3.8]);
  f('#322040',[2,-.1],[5.7,-2],[8.7,-2.3],[5.5,-1.1]);
  f('#94ceff',[2.7,1.0],[3,-.3],[5.3,-.8],[6.2,-.6],[4.9,.9]);
  f('#fffdf3',[3,.4],[3.4,-.2],[5,-.65],[4.5,.3]);
 }
 if(light>.06){
  const beam=light*13;
  for(const d of sides)alpha(min(1,light*3),()=>{
   star(white,...q(d*4,0),s*(.68+1.15*light));
   line(ice,...q(d*3,0),...q(d*(6+beam),-beam*.18),.78);
  });
 }
}
function apparition(g,x,y,s,fold,raise,open,light,roll=0){
 const {puppet,poly,ms}=g;
 const q=(u,v)=>[x+s*u,y+s*v];
 sails(g,x,y,s,fold,light*.37);
 // The haunch turns into shadow behind the lifted gauntlets. The extra
 // overlapping guard keeps the armour closed during the largest shoulder turn.
 for(const d of sides){
  const f=(c,...points)=>poly(c,points.map(([u,v])=>q(d*u,v)));
  f('#1b122d',[7,0],[18,0],[24,12],[31,24],[38,29],[31,36],[11,36],[7,26]);
  f('#2f1c4a',[12,5],[21,7],[23,18],[32,27],[29,33],[11,32]);
  f('#58365c',[11,10],[18,5],[13,27],[8,32]);
  f('#47315d',[18,21],[28,23],[32,27],[25,28],[17,25]);
  f('#be8040',[11,18],[14,23],[16,28],[10,24]);
  f('#664195',[8,-14],[19,-8],[22,0],[15,8],[8,10]);
 }
 puppet(index,'body',x,y,s,0,1,light*.34);
 for(const d of sides){
  const swing=.07*fold+.16*raise+.031*sin(ms/92+d*.24);
  const dx=16.5+raise*.8,dy=5-raise*2.2;
  puppet(index,d===-1?'armL':'armR',...q(d*dx,dy),s*(1+.016*raise),d*-swing,1,light*.38);
 }
 const hy=y+(-25-raise*3.4+2.1*open)*s;
 // A narrow collar under the mobile head.
 g.oval('#2a193e',x,hy+5.7*s,6.7*s,5.4*s);
 crownedHead(g,x,hy,s*(1+.115*raise+.09*open),open,roll,light);
 return {eye:hy,throat:hy+(9+4.8*open)*s};
}
// A gate above the strike opens outward. Its near edge passes over the
// bracer while the back edge stays behind it, even in a very tall arena.
function strikeClaw(g,tx,ty,s,a,d,light,tint=ice){
 const ca=cos(a),sa=sin(a),q=(u,v)=>[tx+s*(u*ca-v*sa),ty+s*(u*sa+v*ca)];
 const p=(c,...path)=>g.fine.poly(c,path.map(([u,v])=>q(u,v)));
 const b=-5*d;
 const rim=(angle,n=1)=>q(b+n*21*cos(angle),-45+n*6.8*sin(angle));
 const arc=(clr,n,start,end,weight=1)=>{
  let prev=rim(start,n);
  for(let j=1;j<=24;j++){
   const point=rim(start+(end-start)*j/24,n);
   g.fine.line(clr,...prev,...point,weight);
   prev=point;
  }
 };
 if(ty>20*s){
  p(indigo,...Array.from({length:36},(_,i)=>[b+21*cos(tau*i/36),-45+6.8*sin(tau*i/36)]));
  arc(black,1,PI,tau,3);arc(tint,1,PI,tau,1.3);arc(white,.86,PI,1.73*PI,.65);
  for(let i=0;i<12;i++){
   const a=tau*i/12+g.ms*.006,U=rim(a,1.13),V=rim(a,1.22);
   g.fine.line(i%3?pearl:ice,...U,...V,1.3);
   if(i%3===0)g.star(white,...V,2.55);
  }
 }
 p('#160f29',[b-9,-32],[b-11,-47],[b+10,-47],[b+9,-33],[b+4,-29],[b-6,-29]);
 p('#422659',[b-7,-31],[b-9,-46],[b+8,-46],[b+6,-34]);
 p('#674886',[b-4,-32],[b-5,-46],[b+2,-46],[b+2,-36]);
 g.puppet(index,d<0?'armL':'armR',...q(b,-37),s,a,1,light);
 p('#251331',[b-11,-44],[b,-39],[b+11,-44],[b+9,-38],[b,-34],[b-10,-38]);
 p('#c57e37',[b-11,-44],[b,-39],[b+11,-44],[b+9,-39],[b,-35],[b-10,-39]);
 p(pearl,[b-11,-44],[b,-39],[b+11,-44],[b,-37]);
 p(amber,[b,-31],[b-4,-36],[b,-42],[b+4,-36]);
 p(tint,[b,-33],[b-2,-36],[b,-40],[b+2,-36]);
 if(ty>20*s){
  arc(indigo,1,0,PI,3);arc(tint,1,0,PI,1.6);arc(white,1,0,PI*.72,.77);
  arc(pearl,1.2,0,.82*PI,.6);
  g.star(white,...rim(g.ms*.009%PI),4.4);
 }
}
function beam(g,x,y,u,v,L,T,c){
 const q=(a,b)=>[x+u*a-v*b,y+v*a+u*b];
 for(const [col,f] of [[c,1],[pearl,.53],[white,.26]]){
  const t=T*f;
  g.poly(col,[q(-L,0),q(-.27*L,-t*.8),q(0,-t),q(.52*L,-t*.51),q(L,0),q(.27*L,t*.74),q(0,t),q(-.51*L,t*.52)]);
 }
}
Object.assign(cuts,{
 fin_signature1241(g){
  const {w,h,ms,t,mid,pts,box,oval,ring,star,line,poly,alpha,fade,ease,rnd}=g;
  const collapse=ease(457,663),blast=ease(658,996),x=w/2+(mid.x-w/2)*collapse*.55,y=h*.49+(mid.y-h*.49)*collapse*.88;
  const r=min(62,h*.36);
  alpha(.94*fade(0,145,1220),()=>{
   box(black,0,0,w,h);
   // Fractured horizon, far and near. Sweep the star belt upwards as the core falls.
   for(let j=2;j>=0;j--){
    const edge=h-(h*.055+j*8),color=['#100f2d','#251b52','#36235e'][j];
    for(let n=0;n<34;n++){
     const a=n*8,y=edge-9*rnd(n+128*j)-j*7;
     const b=edge-12*rnd(n+12+128*j)-j*6;
     poly(color,[[a,y],[a+8,b],[a+8,h],[a,h]]);
     line(j===2?'#745dac':'#52368e',a,y,a+8,b);
    }
   }
   if(ms<724){
    for(let d of sides)for(let i=0;i<92;i++){
     const a=i*.041+ms*.0011,dst=i*1.75*(1-collapse),u=x+d*dst*cos(a),v=y+d*dst*sin(a)*.48;
     const shade=i%3?'#4c3194':'#334da5';
     oval(shade,u,v,3+rnd(i+74)*6,2+rnd(i+37)*2);
     line(i%5?azure:purple,u-1,v-2,u+2,v-2);star(white,u,v,1.4);
    }
   }
   for(let i=0;i<235;i++){
    const a=rnd(i)*tau+ms*.0009,d=(5+170*rnd(i+437))*(1-collapse*.94+blast*2.8),X=x+d*cos(a),Y=y+d*(.57*sin(a)-.22*cos(a));
    if(i%7)line(palette[i%6],X,Y,X+(x-X)*(.03+.19*collapse),Y+(y-Y)*(.03+.19*collapse));
    else star(white,X,Y,1+3*rnd(60+i));
   }
  });

  const opening=ease(0,144)*(1-ease(458,603));
  if(opening>0){
   const raise=fade(94,342,497),roar=fade(217,411,536),turn=fade(0,94,390);
   const s=min(1.96,h/112)*(.63+.37*ease(0,249))*(1-.65*collapse);
   const cx=w*.5,cy=h*.526+5*(1-ease(0,199))-1.6*raise;
   alpha(opening,()=>{
    dial(g,cx,cy,r*1.25*(.64+.36*raise),ms/840);
    // The breast star gathers the outer halo as the wings open.
    for(let i=0;i<28;i++){
     const a=i*tau/28+ms/406,q=(248-(ms*.58+i*3.4)%246)*(.43+.46*rnd(i));
     const Y=cy+sin(a)*q*.56,X=cx+q*cos(a);
     line(i%3?ice:gold,X,Y,X+5*cos(a),Y+3*sin(a));
     star(white,X,Y,(i%4===0?2:1)*raise);
    }
    const fold=.75*turn-.18*raise+.64*collapse;
    apparition(g,cx,cy,s,fold,raise,roar,fade(253,353,439)*.22,-.033*sin(ms*.015));
    const charge=ease(230,455),x1=cx,y1=cy;
    if(charge>0){
     for(let i=0;i<4;i++){
      const a=.4*i+ms*.008,b=a+PI*.75,rr=s*(4+9*charge);
      g.arc(i%2?ice:gold,x1,y1,rr,rr,a,b,.64);
     }
     flare(g,x1,y1,s*(2+11*charge));
     star(white,x1,y1,s*(2+8*charge));
    }
   });
  }
  alpha(fade(445,610,732),()=>{
   const R=46*(1-.72*collapse);
   oval(azure,x,y,R+4);oval(ice,x,y,R+2);oval(black,x,y,R);
   ring(pearl,x,y,R*2.6,R*.43,2);star(white,x,y,R*.76);
  });
  if(ms>580&&ms<737){
   alpha(fade(580,647,719),()=>{
    box('#020117',0,0,w,h);
    ring(amethyst,x,y,19,19);ring(ice,x,y,17,17);
    beam(g,x,y,1,-.024,155,1.7,ice);
    star(white,x,y,12*ease(704,576));
   });
  }
  if(ms>652){
   const L=fade(624,697,1040),B=fade(671,774,1128);
   alpha(L*.86,()=>box(night,0,0,w,h));
   if(B>0)for(let j=0;j<21;j++){
    const a=tau*j/21,u=cos(a),v=sin(a),d=28+blast*95;
    const q=(r,b)=>[x+r*u-b*v,y+r*v+b*u],k=B*(j%2?19:10);
    g.poly([amethyst,azure,blue,indigo][j%4],[q(3,0),q(d,k),q(d*2,0),q(d,-k)]);
    line(j%3?ice:purple,...q(2,0),...q(d*2,0),j%2+1);
   }
   if(B>0){
    ring(gold,x,y,blast*176,blast*64,3);ring(white,x,y,blast*155,blast*56);
    beam(g,x,y,.91,-.41,225,B*9,blue);beam(g,x,y,.91,.41,225,B*9,purple);
   }
   if(L>.04){
    beam(g,x,y,0,1,h*1.4,38*L,blue);beam(g,x,y,1,0,252,11*L,gold);
    flare(g,x,y,L*79);star(white,x,y,L*51);
   }
   const shatter=ease(680,1188);
   alpha(fade(679,795,1202),()=>{
    for(let i=0;i<19;i++){
     const a=i*tau/19,u=cos(a),v=sin(a),R=42+shatter*(96+88*rnd(i));
     const q=(r,b)=>[x+r*u-b*v,y+r*v+b*u];
     const path=[q(2,0),q(R*.25,7),q(R*.52,-3),q(R*.75,6),q(R,-5)];
     for(let j=1;j<path.length;j++){
      line(indigo,...path[j-1],...path[j],4-j*.6);
      line(i%2?ice:pearl,...path[j-1],...path[j]);
     }
    }
   });
   if(ms>770)alpha(fade(770,842,1160),()=>{
    for(let i=0;i<24;i++){
     const a=i*tau/24+.69*blast,R=50+shatter*92,v=a-.18;
     g.arc(i%2?purple:gold,x,y+sin(i*173)*shatter*14,R,R*.63,v,a,3);
     g.arc(white,x,y+sin(i*173)*shatter*14,R+2,R*.63+2,v,a);
    }
   });
   fragments(g,x,y,ease(693,1245),172,87);
   for(const p of pts){
    const k=fade(715,893,1180);
    if(k){beam(g,p.x,p.y,0,1,h,k*6,ice);star(white,p.x,p.y,13*k)}
   }
  }
 },
 signature1241(g){
  const {mid,ms,h,w,ease,fade,alpha,ring,star}=g;

  // The dragon arches its neck and lunges; the rings leave the open throat.
  const x=w*.5+(mid.x-w*.5)*.44,y=mid.y;
  const center=max(45,min(h*.55,y-26)),draw=fade(36,388,584);
  const into=ease(70,425),thrust=ease(409,535);
  const S=min(3.65,h/54)*(.54+.25*into+.27*thrust);
  const yr=max(23.4*S,min(h*.6,center+(.2*draw+3.7*thrust)*S));
  const jawY=yr+12*S;
  const presence=ease(12,117)*ease(832,529);
  if(presence>0)alpha(presence,()=>{
    // Streaks spread from the jaw, and the crown remains clear against the dark sky.
    g.oval('#17102e',x,yr+16*S,46*S,38*S);
    for(let j=0;j<84;j++){
      const a=tau*j/84,l=(g.rnd(8+j)+ms*.00135)%1,dist=(.46+l)*22*S;
      const q=(n)=>[x+1.36*n*cos(a),yr+12*S+n*sin(a)];
      g.fine.line(j%3===0?'#50316a':'#262556',...q(dist*.58),...q(dist),1.4);
      if(j%4===1)star(ice,...q(dist),1.64*l);
    }
    dial(g,x,yr+9*S,28*S,ms/610,9);
    const cy=yr+22*S;
    sails(g,x,cy,.95*S,draw*.48-.12*thrust,-.19);
    g.puppet(index,'body',x,cy,.95*S,0,1,-.16);
    for(const d of sides)g.puppet(index,d<0?'armL':'armR',x+d*16*S,cy+4*S,.97*S,d*(-.24+draw*.11),1,-.22);
    const open=ease(330,504)*ease(805,644);
    crownedHead(g,x,yr,S,open,-.067*draw+.015*thrust,.28*fade(277,437,643));
    const sparkY=yr+S*(9+open*4);
    flare(g,x,sparkY,S*4.65*fade(378,518,661),ice);
    if(open>.4){
      const scale=fade(378,524,632);
      for(let d of sides){
       const X=x+d*S*3.8;
       g.line(white,X,yr,X+d*S*13*scale,yr-1,1);
       star(ice,X,yr,3.4*scale);
      }
    }
  });
  for(let i=0;i<5;i++){
   const t=ease(488+i*70,964+i*70);
   if(t>0&&t<1)alpha(1-t*t,()=>{
    const X=x+(w/2-x)*t*.5,Y=jawY+(y-jawY)*t;
    ring(i%2?gold:blue,X,Y,t*166,t*100,8-6*t);ring(white,X,Y,t*166+3,t*100+2,2);
    for(let j=0;j<14;j++)star(i%2?pearl:ice,X+166*t*cos(j*tau/14),Y+100*t*sin(j*tau/14),3);
   });
  }
  for(const p of g.pts){
   fragments(g,p.x,p.y,ease(640,1230),101,29,[night,amethyst,amber,gold,pearl],64);
   flare(g,p.x,p.y,35*fade(615,704,918),ice);
  }
 },
 novaFour(g){
  // The two forepaws rake down in alternating directions behind the blades.
  // All enemies see the same four strokes, in the same beat order.
  for(let i=0;i<4;i++){
   const m=g.beats[i],reach=g.ease(m-148,m+104),on=g.fade(m-153,m-32,m+91);
   if(on<=0)continue;
   const s=min(1.8,g.h/107)*(1.19-.38*reach);
   const y=g.mid.y+(reach-.55)*92,x=g.mid.x;
   const col=[blue,gold,purple,ice][i];
   const units=i===3?sides:[i%2?-1:1];
   for(const d of units){
    const xx=x-d*(reach-.5)*104+(i===3?d*17:0);
    const angle=d*.48;
    g.alpha(.96*on,()=>{
     strikeClaw(g,xx,y,s,angle,d,on*.16,col);
     for(let j=-1;j<=1;j++){
      const x1=xx+j*9*s*cos(angle),y1=y+j*9*s*sin(angle);
      g.line(col,x1,y1,x1+sin(angle)*49,y1-cos(angle)*49,.8);
      g.star(white,x1,y1,3.4);
     }
    });
   }
  }
  for(const p of g.pts){
   const {x,y}=p;
   // Four blades converge around an engraved sight. Break one seal per strike.
   if(g.ms<960)g.alpha(g.fade(0,142,932),()=>{
    const s=g.ease(0,156),R=54-13*s;
    for(let i=0;i<4;i++){
     if(g.ms>g.beats[i])continue;
     const a=tau*i/4-g.ms*.003,c=[blue,gold,purple,ice][i];
     g.arc(c,x,y,R,R,a+.2,a+1.31);
     const q=(l,w)=>[x+l*cos(a)-w*sin(a),y+l*sin(a)+w*cos(a)];
     const r=R+37*(1-s);
     g.poly(indigo,[q(r-25,0),q(r,7),q(r+16,0),q(r,-7)]);
     g.poly(c,[q(r-24,0),q(r,5),q(r+12,0),q(r,-5)]);
     g.poly(white,[q(r-22,0),q(r,4),q(r+10,0)]);
     
     g.line(amber,...q(r+5,-9),...q(r+5,9),3);
     g.line(pearl,...q(r+4,-9),...q(r+4,9),1);
     g.line(indigo,...q(r-8,0),...q(r+3,0),.7);
     g.poly(amber,[q(r+5,0),q(r-1,3),q(r-4,0),q(r-1,-3)]);
     g.poly(c,[q(r+3,0),q(r-1,1.5),q(r-3,0),q(r-1,-1.5)]);
     for(const d of sides){
      g.poly(gold,[q(r+5,d*4),q(r,d*9),q(r+6,d*7)]);
      g.star(c,...q(r,d*9),2.5);
     }
     g.star(white,...q(r+11,0),4);
    }
   });
   for(let i=0;i<4;i++){
    const m=g.beats[i],a=[-.57,.67,-1.32,.07][i],u=cos(a),v=sin(a),c=[blue,gold,purple,ice][i],s=g.ease(m-130,m+105),k=g.fade(m-116,m,m+217);
    if(g.ms<m-136)continue;
    const off=128*(s-.5)*(i%2?1:-1),X=x+off*u,Y=y+off*v;
    if(k>0){
     const q=(a,b)=>[X+a*u-b*v,Y+a*v+b*u];
     for(const d of sides){
      const cut=[q(-88,1),q(-52,19*k*d),q(-14,15*k*d),q(57,-3*d),q(32,12*k*d),q(-57,10*d*k)];
      g.poly(i%2?'#a54152':'#4838a4',cut);
      g.line(c,...cut[0],...cut[1]);g.line(pearl,...cut[1],...cut[2]);
     }
    }
    if(s>.42&&g.ms<1120)g.alpha(g.ease(1120,945),()=>beam(g,x,y,u,v,122,1.8,c));
    if(k){
     beam(g,X,Y,u,v,143,12*k,c);g.star(white,X,Y,19*k);
     for(const d of sides)g.line(c,X-72*u+d*11*v,Y-72*v-d*11*u,X+69*u+d*11*v,Y+69*v-d*11*u);
    }
    fragments(g,x,y,g.ease(m-5,m+302),i===3?110:59,i===3?38:16,[white,c,pearl]);
   }
   flare(g,x,y,46*g.fade(856,920,1124),purple);
  }
 },
 novaWard(g){
  const {ms,ring,star,fade,ease,alpha}=g;
  for(const {x,y,boxW} of g.pts){
   const k=ease(0,520),r=max(42,min(68,boxW*.88))*k;
   if(r<1)continue;
   alpha(.28,()=>g.oval(blue,x,y,r));
   dial(g,x,y,r,ms/940,7);
   // The six wings unfold from the chest emblem as the seal is set.
   const spread=ease(44,463)*ease(1160,919),whirl=fade(231,670,1106);
   if(spread>0)alpha(spread,()=>{
    const wingSize=min(1.52,max(.79,boxW/48))*k;
    const y0=y+3*k;
    sails(g,x,y0,wingSize,.91*(1-spread)-.25*whirl,whirl*.12);
    // Six pinpoints follow curved golden traces on the outside of the ward.
    for(let d of sides)for(let j=0;j<3;j++){
     const b=(.67*j-.76)+sin(ms*.009+j)*.19;
     const X=x+d*58*wingSize*cos(b),Y=y0+48*wingSize*sin(b);
     star(j?pearl:ice,X,Y,2+2*whirl);
    }
   });
   for(let j=0;j<3;j++){
    const a=.43+j*PI/3,pt=b=>[x+r*(1.5*cos(b)*cos(a)-.32*sin(b)*sin(a)),y+r*(1.5*cos(b)*sin(a)+.32*sin(b)*cos(a))];
    for(let i=0;i<52;i++)g.line(j%2?gold:ice,...pt(i*tau/52),...pt((i+1)*tau/52));
    flare(g,...pt(ms/176+j*2.1),8);
   }
   const u=fade(377,682,1220);
   const point=(a,b)=>[x+a*r*u,y+b*r*u];
   if(u){
    const shield=[[0,-.73],[.57,-.51],[.49,.24],[0,.77],[-.49,.24],[-.57,-.51]];
    alpha(.77,()=>g.poly(azure,shield.map(p=>point(...p))));
    for(let i=0;i<6;i++)g.line(pearl,...point(...shield[i]),...point(...shield[(i+1)%6]),3);
    const P=(c,...p)=>g.poly(c,p.map(z=>point(...z)));
    P('#34469e',[0,-.68],[.49,-.47],[.39,.2],[0,.68]);
    P('#1c3159',[0,-.68],[-.49,-.47],[-.39,.2],[0,.68]);
    for(const d of sides){
     for(let i=0;i<4;i++){
      const z=.1*i;
      P(i%2?gold:pearl,[0,z-.15],[.43*d,z-.4],[.31*d,z-.17],[0,z-.04]);
     }
     g.line(gold,...point(0,.51),...point(.31*d,.24),2);
     g.star(gold,...point(d*.53,-.48),3*u);
    }
    const outer=shield.map(([a,b])=>point(a*.89,b*.89));
    for(let i=0;i<6;i++)g.fine.line(amber,...outer[i],...outer[(i+1)%6],.8);
    for(const d of sides){
     P('#965435',[0,-.22],[.23*d,-.58],[.10*d,-.29],[.34*d,-.36],[.18*d,-.21],[0,-.13]);
     P(pearl,[0,-.20],[.23*d,-.58],[.10*d,-.31],[.27*d,-.36],[.15*d,-.23],[0,-.15]);
     for(let j=0;j<3;j++)g.fine.line(amber,...point(.17*d,j*.1+.043),...point(.32*d,j*.1-.047),.63);
     P(gold,[0,.51],[.23*d,.27],[.14*d,.45],[0,.61]);
     P(white,[0,.5],[.19*d,.32],[0,.56]);
    }
    P('#dea040',[0,-.58],[.05,-.34],[0,-.16],[-.05,-.34]);
    P(white,[0,-.58],[.05,-.34],[0,-.16]);
    g.oval(indigo,x,y,r*.18*u,r*.29*u);
    flare(g,x,y,r*.32*u,blue);
   }
   ring(ice,x,y,r*1.2,r*.95);star(white,x,y-r,7*k);
  }
 },
 novaFang(g){
  const {ms,h,w,mid,src,alpha,ease,fade}=g;
  const rise=ease(0,173),snap=ease(250,351),pull=ease(354,531),show=ease(0,145)*ease(534,376);
  const bite=ease(46,224)*(1-snap);
  const ratio=min(3.55,h/43)*(1-.41*(1-rise)+.13*snap-.59*pull);
  const cx=max(19*ratio,min(w-19*ratio,mid.x));
  const cy=max(23.5*ratio,min(h-10*ratio,mid.y-9.3*ratio));
  const X=cx+(src.x-cx)*(.18*(1-rise)+.22*pull);
  const Y=cy+ratio*(3.6-6*rise+4.3*snap-1.9*pull);
  alpha(show,()=>{
   const hole=14*ratio;
   g.oval(indigo,X,Y+5*ratio,hole*1.35,hole*1.18);
   for(let j=0;j<34;j++){
    const a=j*tau/34+ms*.002;
    const f=(r)=>[X+hole*1.35*r*cos(a),Y+ratio*5+hole*1.18*r*sin(a)];
    g.fine.line(j%2?'#70468e':'#375aaa',...f(.76),...f(1.1+.24*sin(a*3+ms*.02)),1);
    g.star(white,...f(.83),.9+sin(a*4+ms*.01));
   }
   dial(g,X,Y+9*ratio,ratio*18,ms/336,9);
   for(const d of sides){
    g.puppet(index,d<0?'highL':'highR',X+d*8.4*ratio,Y+6*ratio,.53*ratio,-.38*d*rise+.16*d*snap,1,-.24);
   }
   crownedHead(g,X,Y,ratio,bite,.10*(1-rise)-.037*snap,.12*rise);
  });
  for(const {x,y} of g.pts){
   const t=ease(53,227)*(1-ease(323,478));
   if(t>0)alpha(t,()=>{
    const side=g.pts.length>1?1:.86;
    // Pinpoint the actual target, even if the large spectral snout had to
    // stay above it in order to keep the golden horns in the frame.
    const R=min(19,h/10),gap=(18-16*snap)*side;
    for(const d of sides){
     const Y=y+d*gap;
     const tooth=(c,...path)=>g.poly(c,path.map(([u,v])=>[x+u*R,Y+v*R*d]));
     for(let i of [-1,1]){
      const f=(c,...pts)=>tooth(c,...pts.map(([u,v])=>[u*i,v]));
      f(indigo,[.7,.29],[1.35,.43],[1.14,-.16],[.74,-.72]);
      f(gold,[.8,.28],[1.27,.38],[1.07,-.17],[.74,-.72]);
      f(white,[.8,.28],[1.1,.15],[.74,-.72]);
      g.star(white,x+i*R*1.14,Y+d*R*.32,t*3);
     }
    }
   });
   flare(g,x,y,35*g.fade(280,351,449),purple);
   for(let i=0;i<21;i++){
    const t=g.ease(335+i*6,574+i*6),u=sin(PI*t),a=t*6+i;
    const X=x+(g.src.x-x)*t+13*u*cos(a),Y=y+(g.src.y-y)*t+u*(13*sin(a)+(i%2?-34:28));
    g.star(i%2?'#ff7495':ice,X,Y,5*u);g.star(white,X,Y,2*u);
   }
   flare(g,g.src.x,g.src.y,21*g.fade(472,602,700),ice);
  }
 },
 novaCrack(g){
  const {ease,fade,mid,h,w}=g;
  const push=ease(258,459),release=ease(463,719),on=ease(80,301)*(1-release);
  const d=mid.x>=w*.5?-1:1;
  const X=mid.x+d*(69-66*push+42*release),Y=mid.y-min(64,h*.36)*(1-push)-3-33*release;
  const size=min(2.18,h/77)*(1-.22*push);
  // A fixed constellation gives the crystal a blue rim well before impact.
  for(const {x,y} of g.pts){
   const orbit=ease(0,275),lit=ease(0,129)*(1-ease(406,553));
   if(lit)g.alpha(lit,()=>{
    const r=orbit*53;
    g.oval('#202154',x,y,r*.92);g.ring(azure,x,y,r);g.ring(pearl,x,y,r+3.5);
    for(let i=0;i<15;i++){
     const t=i*tau/15-.5*g.t,U=x+r*cos(t),V=y+r*sin(t);
     g.fine.line(blue,U,V,x+r*cos(t+tau*4/15),y+r*sin(t+tau*4/15),.62);
     g.star(i%3?ice:pearl,U,V,i%3?1.7:3.7);
    }
   });
  }
  // Plant the talons into the cracks, then pull the forelimb back.
  if(on>.01)g.alpha(on,()=>{
   const a=d*(.16+.49*push);
   strikeClaw(g,X,Y,size,a,d,.11*push);
   for(let j=0;j<4;j++){
    const dx=(j-1.5)*size*8,tx=X+dx*cos(a),ty=Y+dx*sin(a);
    g.star(ice,tx,ty,2+push*2);
    g.line(pearl,tx,ty,tx+sin(a)*30,ty-cos(a)*30);
   }
  });
  for(const {x,y} of g.pts){
   const s=g.ease(0,284),t=g.ease(431,835),a=-.5*PI-(1-s)*1.4;
   for(let i=0;i<10;i++){
    const b=a+i*tau/10,c=b+tau/10,u=(b+c)/2,d=t*(90+g.rnd(i)*74);
    const q=(z,R)=>[x+d*cos(u)+R*cos(z+t*2)*s*(1-t),y+d*sin(u)+R*sin(z+t*2)*s*(1-t)];
    const A=q(b,i%2?27:66),B=q(c,i%2?66:27),O=q(0,0);
    g.poly([amber,gold,pearl,amethyst][i%4],[A,B,O]);

    const inner=q(u,19),h1=q(b+.07,22),h2=q(b-.04,18);
    g.fine.poly(i%2?'#965035':'#d28033',[A,B,inner]);
    g.fine.poly(i%2?'#f4a039':'#efb152',[A,inner,O]);
    g.fine.poly(i%2?'#fff3b5':'#eaa852',[inner,B,O]);
    g.fine.line(pearl,...A,...B,1.5);
    g.fine.line(white,...A,...inner,.83);
    if(t<.2&&s>.7)g.fine.line(amber,...B,...inner,.7);
    // Staggered break lines follow the ten radial facets.
    const z=g.ms>308+i*11?indigo:white;
    g.fine.line(z,...A,...h1,1);
    g.fine.line(z,...h1,...h2,1);
    g.fine.line(z,...h2,...O,1);
    if(z===indigo&&t<.48)g.star(white,...h1,1.86);
   }
   if(t<.7){
    g.alpha(1-t/.7,()=>{
     for(let j=0;j<10;j++){
      const b=a+j*tau/10,c=b+tau/10;
      const Q=(q,r)=>[x+s*r*cos(q),y+s*r*sin(q)];
      const A=Q(b,j%2?19:49),B=Q(c,j%2?49:19);
      g.line('#743654',...A,...B,2);g.line(white,...A,...Q((b+c)/2,24));
      const T=Q(b,j%2?16:30);
      g.poly(j%2?indigo:amethyst,[Q(0,0),T,Q(c,j%2?30:16)]);
      if(j%2)g.star(white,...T,3*s);
     }
     flare(g,x,y,s*14,ice);
    });
   }
   const crack=g.fade(348,451,632);
   if(crack)beam(g,x,y,.6,-.8,148,13*crack,blue);
   flare(g,x,y,crack*47);fragments(g,x,y,t,112,48);
  }
 }
});
})();
// 焔天竜アカツキ　落日竜牙。火の粉より一段暗い赤で鱗を、象牙色で鬚を描く。
(()=>{
 const ink='#270f26',wine='#571334',rust='#98203d',red='#d93630',coral='#ff693d',
       brass='#b44b32',gold='#ffab46',cream='#ffdc99',snow='#fff6d3',plum='#422042';
 const fire=[wine,rust,red,coral,gold,cream,snow];
 function sky(g,x,y,r,k){
  const {box,oval,line,poly,w,h,rnd,ms}=g;
  const hor=y+r*.69;
  const strata=[[0,'#1c1239'],[.08,'#302050'],[.17,'#482151'],[.27,'#6c234d'],[.36,'#a23142'],[.44,'#cf4036'],[.51,'#f16637'],[.6,'#fb8e3b'],[.74,'#ffb54c']];
  for(const [q,c] of strata)box(c,0,q*hor,w,hor*(1-q)+1);
  box('#4b1536',0,hor,w,h-hor+1);
  for(let i=0;i<8;i++){
   const X=rnd(i)*w+(i%2?-1:1)*ms*.009,Y=rnd(i+41)*hor*.83;
   for(let j=0;j<6;j++){
    const a=X-22+j*9,b=Y-rnd(i+40*j)*6;
    box(i%2?'#5a234b':'#932842',a,b,17,Y-b+1);line(coral,a,Y+1,a+9,Y+1);
   }
  }
  for(const [c,v] of [[red,1.15],[gold,1.07],[cream,1],[snow,.91]])oval(c,x,y,r*v);
  for(let i=0;i<6;i++)line(i%2?coral:gold,x-r*1.3+rnd(i)*r,y+(i-2)*.17*r,x+r*(.94-rnd(i+9)),y+(i-2)*.17*r,1+i%2);
  for(let i=0;i<37;i++){
   const a=rnd(i+751),d=rnd(i+42),u=hor+1+a*(h-hor);
   box([red,coral,brass,gold][i%4],x+(d-.5)*(r*1.5+a*118)-12,u,5+25*rnd(i),i%4?1:2);
  }
  // Distant rows of the arena and the pennants at the ends of the stands.
  for(const d of [-1,1]){
   const wall=(a,b)=>[136+d*a,hor+4-39*(a/136)**2+b];
   for(let j=0;j<14;j++){
    const a=j*10,[X,Y]=wall(a,0);
    const u=d>0?X:X-10;
    box(plum,u,Y,11,36);box(rust,u,Y,10,2);line(coral,u,Y-1,u+10,Y-1);
    oval(ink,u+5,Y+10,3,5);box(ink,u+2,Y+10,7,8);
    if(j%4===0&&j>2){
     line(ink,X,Y,X,Y-19);
     const b=2*sin(ms*.013+j);
     poly(red,[[X,Y-19],[X-10,Y-19+b],[X-18,Y-15],[X-10,Y-13+b],[X,Y-12]]);
     line(gold,X,Y-19,X-10,Y-19+b);
    }
   }
   for(let j=0;j<8;j++){
    const a=j*18,[X,Y]=wall(a,26);
    box(ink,d>0?X:X-18,Y,19,h-Y+1);
   }
  }
 }
 // The hinge sits just beneath the red eye. The two elbows and tail follow
 // the direction of the attack with separate timing, ahead of the mane.
 function dragon(g,ax,ay,dir,sc,angle,jaw,f){
  const {puppet,ms,ease,fade,alpha,star}=g,{poly,line}=g.fine;
  const lunge=ease(1110,1450);
  const flash=fade(1240,1440,1490);
  const C=cos(angle),S=sin(angle);
  const pt=(u,v)=>[ax+dir*sc*(-u*C-v*S),ay+sc*(v*C-u*S)];
  const XY=(x,y)=>pt(x-27,y-25);
  const layer=(name,x,y,r=0,s=1,b=0)=>puppet(1107,name,...XY(x,y),s*sc,dir*(angle+r),-dir,b);
  const paint=(color,...ps)=>poly(color,ps.map(p=>XY(...p)));
  const vein=(color,w,...ps)=>{for(let i=1;i<ps.length;i++)line(color,...XY(...ps[i-1]),...XY(...ps[i]),w*sc)};
  const lag=sin(f*.51),sweep=sin(f*.51+.75);
  const dark='#37132e',russet='#892944',maroon='#571734',pink='#e1685b',shell='#fea563',peach='#fac58e';
  // Outer elbow behind the red trunk. Underpaint the scales that are normally hidden.
  layer('far',37.9+1.9*lag,37.1+sin(f)*.7, -.17-.22*sweep+.21*lunge,1.09,-.08);
  layer('tuft',42+lag*1.8,63+sweep*1.6,.12*lag-.18*lunge,1.05);
  layer('tail',62,48+lag*.7,.051*lag,.99);
  // Continue the inside of the tail under the breast. It narrows into a coil.
  for(const [width,shade] of [[6.4,dark],[4.9,'#843042'],[3.25,'#c15e52']]){
   vein(shade,width,[60,59],[62.55,55],[62,52],[60,49]);
  }
  vein('#e1a56d',1.7,[58,59],[60,56],[60,52]);
  vein('#fbc989',1.3,[57,60],[58.7,57],[59,55]);
  paint(dark,[33,39],[39,34],[43,33],[42,38],[38,42],[36,45],[34,44]);
  paint(maroon,[34,39],[38,35],[42,34],[39,37],[36,43],[34,43]);
  paint(dark,[36,43],[51,28],[57,32],[61,38],[66,43],[63,53],[58,57],[50,59],[42,57],[35,53]);
  paint(russet,[37,43],[52,29],[57,33],[60,39],[64,43],[62,52],[56,55],[51,56],[43,55],[36,51]);
  paint(maroon,[36,45],[45,40],[54,31],[59,38],[54,47],[63,46],[60,52],[51,56],[42,54]);
  vein('#e59b64',2.8,[36,47],[40,53],[47,55],[53,55],[59,52]);
  vein('#9b5a47',1.1,[39,52],[43,54],[49,55],[55,54]);
  for(let i=0;i<6;i++){
   const x=43+i*2.6,y=44-i*.72;vein(russet,1,[x-1,y],[x,y-2],[x+1.5,y-2]);
  }
  vein('#f6be8a',1.6,[36,45],[38,49],[40,51],[43,53],[46,54]);
  for(let j=0;j<6;j++)vein('#9b5a47',.52,[37+2.7*j,48+3.7*sin(j*.59)],[36.4+j*2.9,50.8+4.4*sin(j*.59)]);
  paint(maroon,[36,16],[48,13],[57,20],[53,26],[47,25],[37,25],[30,21]);
  // Split scales behind the raised forelimb.
  for(let k=0;k<5;k++)for(let i=0;i<4;i++){
   const x=53-k*.25+i*1.85,y=42+k*2.4-Math.abs(i-2)*.65;
   paint(i<2?'#651836':'#872441',[x-1,y],[x+1.7,y-.5],[x+1,y+1.4],[x-.4,y+2.7],[x-1.6,y+1.3]);
   vein(i===2?'#ba394e':'#9b2f47',.58,[x-1.4,y+.56],[x-.35,y+1.66],[x+1.4,y+.4]);
  }
  for(let i=0;i<8;i++){
   const t=i*.25-.98,x=48+11*sin(t),y=46+9*cos(t);
   vein('#dea069',2.2,[x-1.48,y+sin(t)],[x+.21,y],[x+1.3,y-.9*sin(t)]);
   vein('#b5684f',.48,[x-1,y-.7],[x+.16,y+1],[x+.8,y+1.66]);
  }
  // Conceal any exposed seam behind the far shoulder during its reach.
  paint(maroon,[33,39],[37,34],[43,32],[44,39],[37,43]);
  paint('#ba394e',[34,38],[38,34],[42,33],[39,37],[37,40]);
  layer('spine',48,23,0,1);
  layer('near',54,36+sin(f+.2)*.7,.11*lag+.27*lunge,1.08,flash*.16);
  layer('cheek',46,19,.06*sin(f+.67)-.17*lunge,1+.14*lunge);
  layer('manes',37,20,.071*sin(f*.8)-.07*lunge,1+.15*lunge);
  // The whiskers bow with the current and trail the gliding motion.
  function whisker(x,y,n,d){
   const P=[];for(let i=0;i<=31;i++){
    const t=i/31;
    P.push([x+(29+n)*t,y+sin(PI*t*1.25)*d+sin(t*6+f*.4)*2.5*t-lunge*t*4]);
   }
   vein('#6f293b',.94,...P);vein(n?peach:'#ffdc9e',.46,...P);
  }
  whisker(19,24,1,-7);
  // Bite arc. The teeth nest inside the long white jaw at rest.
  const gap=jaw*5.35;
  const J=(x,y)=>[x+1.46*jaw,y+gap];
  paint(dark,[16,25],[26,23],[30,25],J(24,27),J(19,30),J(17.6,30),J(19.2,28),[21,27],[20,26]);
  paint('#771934',[18.6,25.6],[27,24],[27,26],J(23.6,26.5),J(19.55,28.9),J(20,28),[22,26.5]);
  paint('#c43e49',J(18.5,29),J(20,27.5),[25.8,26.5],J(23.5,26.7),J(21.1,28.4));
  paint('#ff7960',J(19.25,28.4),J(21,27.1),J(23.8,26.1),J(20.3,28.9));
  vein(dark,1.6,J(18,29),J(21.3,28.1),J(24,26.8),[28.5,24.6]);
  vein('#d4a89a',1.2,J(18,29),J(21.7,28.4),J(25,26.8),[28.5,25.1]);
  vein('#ffe6bf',.6,J(18,29),J(21.7,28.4),J(25,26.8));
  layer('jaw',27+1.1*jaw,24.8+gap*.6,-.16*jaw,1+.06*jaw);
  paint('#f8dbc0',J(18,28.5),J(20.1,28.7),J(19.2,30.8),J(16.75,32.4));
  layer('crown',27,25,-.03*jaw,1);
  vein('#63223b',.6,[19,30+gap],[21,30.5+gap],[23.6,28.4+gap],[26.1,26.7+gap*.7]);
  vein('#fff1d9',.54,[18.3,30+gap],[20,29.45+gap],[21.5,28.9+gap]);
  // Two tufts beneath the hinge lag the jaw.
  paint('#572139',[26,26.2],[29.5,27],[31.1,29.1],[31.3,31.7+jaw],[29.1,29.9]);
  paint('#edc9af',[26,26.1],[29.4,27.1],[30.4,29.4],[30.9,30.9+jaw],[28.7,29.15]);
  paint('#fff1d8',[28.2,26.6],[29,27.3],[29.8,29.5],[28.5,28.2]);
  // Long canines at the front, shorter teeth at the hinge.
  for(let j=0;j<4;j++){
   const x=16+j*1.75, y=25.75-.16*j, l=(j===0?3.1:j===2?1.9:1.45);
   paint('#63263a',[x-.32,y],[x+2,y-.25],[x+.65,y+l+.55],[x+.17,y+l*.61]);
   paint('#ffebd4',[x,y],[x+1.58,y],[x+.59,y+l],[x+.22,y+l*.48]);
   if(j<3&&gap>.6)paint('#ffe7c4',J(x+2.7,28.7-.42*j),J(x+4,28.4-.42*j),J(x+2.9,27-.34*j));
  }
  // The pupil sits at native (29, 21), under the long cream brow ridge.
  paint('#631e2c',[25,20.6],[27.5,20.35],[32.4,18.75],[31.3,21.4],[29.7,22.45],[27.4,22.8]);
  paint('#37132c',[25.1,20.9],[28.3,20.4],[32.45,18.9],[31,21.35],[29.55,22.1],[27.9,22.34]);
  paint('#f8702f',[26.2,21],[29.3,20.5],[31.2,19.9],[30.3,21.08],[28.4,21.8]);
  paint('#ffda73',[27.1,21.15],[30.3,20.42],[29.45,21.15],[28.55,21.6]);
  paint('#3a1025',[27.7,20.85],[28.63,20.69],[28.3,21.78]);
  vein('#fff8e2',.4,[28.7,20.6],[29.24,20.47]);
  vein('#97534c',.6,[25.4,20.7],[28.3,20.1],[31.4,18.72]);
  vein('#fff0d7',.88,[24.8,20.1],[27.25,19.69],[31.3,17.71],[33,15.7]);
  vein('#ffe7da',.51,[23.5,19.8],[25.8,18.7],[29.1,17.9]);
  paint('#762e3b',[15,23.64],[16.21,23.05],[17.5,23.49],[16.61,24.08],[15.11,24]);
  vein('#ffe0bf',.54,[16,22.61],[17.25,22.48],[18.1,22.9]);
  vein('#ffdebe',.48,[18.1,24.1],[19.58,24.3],[21.4,23.3]);
  whisker(19.1,24.45,3,.9+2*jaw);
  alpha(fade(790,940,1045),()=>star(snow,...XY(28.7,21.2),sc*2.4));
 }
 cuts.fin_signature1107=g=>{
  const {w,h,ms,alpha,mid,pts,ease,fade,rnd,star,ring,box,line,oval,poly}=g;
  const side=mid.x>=w/2?1:-1,charge=ease(15,793),dive=ease(1025,1482),leave=ease(1534,1970);
  const x=mid.x,y=mid.y, H=h*.44+(y-h*.44)*dive;
  const sunX=136+(x-136)*dive,sunY=H-(1-charge)*18,r=(26+charge*16)*(1-.86*dive);
  alpha(ease(0,227)*ease(2015,1430),()=>sky(g,sunX,sunY,r,1));
  const appear=ease(115,704),rise=ease(482,1040),pull=ease(868,1236),strike=ease(1226,1482);
  const X=136+side*(-177+appear*161+rise*30-19*pull)+(x-136)*strike+side*(leave*320-18*strike);
  const Y=h*.426+13-13*rise-10*pull+(y-h*.426-9)*strike+leave*101;
  const size=min(h/88,2.6)*(.65+.34*appear+.38*rise+.41*pull+.14*strike);
  const pitch=.04-.08*rise-.13*pull+.49*strike;
  if(ms>120&&ms<1880)alpha(ease(123,288),()=>dragon(g,X,Y,side,size,pitch,fade(716,1248,1496),ms*.009));
  alpha(ease(2390,1980)*ease(0,220),()=>{for(let i=0;i<90;i++){
   const u=(rnd(i)*1.2+ms*.00039)%1;
   const px=(w*rnd(i+250)+side*ms*.06+2*w)%w,py=(1-u)*h;
   const col=fire[i%4+2];line(col,px,py,px+side*2,py-5*u);
   if(i%7===0)star(gold,px,py,3*u);
  }
  });if(ms<1160)return;
  const hit=fade(1410,1482,1683),wave=ease(1480,2175);
  if(hit)alpha(.36*hit,()=>box('#ffe199',0,0,w,h));
  for(const p of pts){
   const mark=fade(1372,1464,1720),a=p.x,b=p.y;
   for(const d of [-1,1]){
    const L=145*mark,V=25*mark;
    const q=(l,k)=>[a+side*(l*.8-k*.6),b+l*.6+k*.8];
    if(mark>0&&d===1){
     poly(red,[q(-L,0),q(-19,-V),q(L,0),q(-22,V)]);
     poly(gold,[q(-L,0),q(-16,-.58*V),q(L,0),q(0,.58*V)]);
     line(snow,...q(-L,0),...q(L,0),6*mark);
    }
    for(let i=0;i<18;i++){
     const D=wave*(13+126*rnd(i+16)),delta=b+wave*wave*101-(.1+1.13*rnd(i))*wave*159;
     const px=a+d*D,sz=(1-wave)*5;
     if(wave>0&&wave<1)poly(fire[2+i%4],[[px,delta-sz*2],[px+sz,delta+1],[px,delta+sz],[px-.72*sz,delta]]);
    }
   }
   const hot=fade(1460,1684,2230);
   if(hot>0){
    ring(coral,a,b+6,131*wave,33*wave,4*hot);ring(gold,a,b+6,133*wave,31*wave,2*hot);
    for(let i=-8;i<=8;i++){
     const u=(ms*.004+rnd(i+80))%1,z=hot*(1-u),x=a+i*9*wave,v=b+12-u*hot*(28+83*rnd(i+35)),w=11*z;
     poly(i%2?red:rust,[[x-w,v+20],[x-2,v-7],[x+6*sin(i+ms*.02),v-24*z],[x+2*w,v+6],[x+w,v+22]]);
     line(gold,x,v-9*z,x+w,v+10,z*4);
    }
   }
   star(snow,a,b,hit*39);
  }
 };
 // 火の川　A crest of embers winds under the combatants, followed by the flood.
 cuts.signature1107=g=>{
  const {w,h,ms,alpha,mid,src,pts,ease,fade,rnd,star,ring,box,line,oval,poly}=g;
  const side=src.x<mid.x?1:-1,near=src.y>mid.y?1:-1,base=mid.y;
  const drift=ease(10,1240),stream=ease(103,1175),spill=ease(940,1300),out=ease(1308,1950);
  const pt=u=>[136+side*(u-.5)*350,base+near*((1-spill)*32+sin(u*9-ms*.0011)*21)*(1-.72*spill)+16*out];
  const dune=(col,row,deep,seed)=>{
   const up=[],dn=[];let k=0;
   for(let i=0;i<=86;i++){
    const z=stream*i/86,[x,y]=pt(z);
    const a=deep*(.22+sin(z*PI)*.73),v=sin(z*21-ms*.002+seed)*5;
    up.push([x,y+v+row-a]);dn.push([x,y+v+row+a]);
   }
   poly(col,[...up,...dn.reverse()]);
  };
  alpha(ease(0,135)*(1-out),()=>{
   box('#29102a',0,0,w,h);
   for(let i=0;i<26;i++){
    const x=i*12-12,y=base+36+rnd(63+i)*24+(1-drift)*25;
    for(const [col,d] of [[rust,0],[wine,2],[ink,7]]){
     poly(col,[[x-10,y+13+d],[x,y+d],[x+9,y+2+d],[x+31,y+24+d],[x+27,h],[x-10,h]]);
    }
   }
   const r=14+spill*28;
   dune('#571231',0,r*1.6,0);dune('#a92640',0,r*1.3,1);
   dune(red,1,r,1);dune('#fa6832',3,r*.69,2);dune(gold,0,r*.38,3);
   for(let i=0;i<123;i++){
    const j=(rnd(i+317)+ms*.00089)%1;
    if(j>stream)continue;
    const [x,y]=pt(j),dy=(rnd(11+i)-.5)*r*2;
    line(i%3?coral:cream,x,y+dy,x+side*(4+rnd(i)*15),y+dy+1);
   }
   const [x,y]=pt(drift);
   const rise=sin(drift*PI),size=min(2.05,h/112);
   const pitch=-.09-.21*rise+.61*ease(744,1065);
   if(ms<1205)dragon(g,x+side*13,y-29-24*rise,side,size,pitch,fade(394,760,1068),ms*.0103);
   // Short jets spread from the same line and reach every enemy together.
   for(const p of pts){
    const q=fade(989,1280,1830),heat=fade(1195,1271,1485);
    if(q<.01)continue;
    for(let i=-3;i<=3;i++){
     const X=p.x+7*i,Y=p.y+12,fl=(53-i*i*3.4)*q;
     const K=sin(i*4+ms*.015)*8,R=(6+rnd(i)*5)*q;
     for(const [col,S] of [[rust,1.4],[red,1.21],[coral,1],[gold,.76],[cream,.5]]){
      poly(col,[[X-R*S,Y+7],[X-R*S*1.16,Y-fl*.4*S],[X-R*.4*S+K,Y-fl*.71*S],[X+K*2,Y-fl*S],[X+R*S+3,Y-fl*.54*S],[X+R*S,Y+4]]);
     }
    }
    star(snow,p.x,p.y,heat*31);
    ring(gold,p.x,p.y+12,10+q*27,5+q*8,2);
   }
   for(let i=0;i<83;i++){
    const t=(ms*.00067+rnd(i+17))%1,X=rnd(i+351)*w+side*38*t,Y=base+29-145*t;
    line(i%3?gold:coral,X,Y,X+side*t*3,Y-t*6,1.1);if(i%11===0)star(cream,X,Y,2.8*t);
   }
  });
 };
})();
// 日蝕竜ソルヴァン / 皆既熔界・日輪の残火
// FX06 supplies the point of impact and the unchanged stereo score.
(()=>{
 const tau=2*PI,black='#130d22',wine='#481532',red='#981f3a',orange='#db462a',amber='#ff8731',gold='#ffd462',cream='#ffedb1',white='#fffced',sides=[-1,1];
 const mix=(a,b,k)=>a+(b-a)*k;
 // All local coordinates in this pose correspond to Solvan's 106 x 88 sprite.
 // The shoulder, hip and jaw overlap the adjoining cells even on the upstroke.
 function solvan(g,x,y,s,dir,beat,lift,bite,glow){
  const {puppet,ms,fine,star}=g;
  const q=(a,b)=>[x+(a-42)*s*dir,y+(b-55)*s];
  const put=(tag,a,b,angle=0,br=0,ratio=1)=>puppet(800,tag,...q(a,b),s*ratio,dir*angle,dir,br);
  const fill=(clr,...path)=>fine.poly(clr,path.map(([u,v])=>q(u,v)));
  put('wingBack',30,46,.3*beat-.21*lift,-.125);
  put('tail',59,63,.044*sin(ms*.007)-.1*lift);
  put('armBack',29,57,.03*beat-.11*lift);
  fill('#220e21',[26,58],[31,44],[40,38],[49,38],[55,48],[60,50],[66,59],[71,73],[65,76],[50,76],[38,69]);
  fill('#5d1c36',[27,55],[35,44],[47,40],[53,46],[59,54],[64,67],[56,70],[39,67]);
  fill('#97253e',[31,55],[32,47],[42,41],[50,43],[41,57],[34,61]);
  put('body',42,55);
  // The nape carries the moving skull. Lift the neck before throwing the jaw.
  const tilt=.33*lift-.05*beat;
  const nx=42+2*cos(tilt)+17*sin(tilt),ny=48+2*sin(tilt)-17*cos(tilt);
  const a=.33*lift-.15*bite+.012*sin(ms/48);
  const grow=1+.075*lift;
  put('neck',42,48,tilt,glow*.12);
  const face=(u,v)=>q(nx+(u*cos(a)-v*sin(a))*grow,ny+(u*sin(a)+v*cos(a))*grow);
  const jaw=a+.32-.61*bite;
  const J=(u,v)=>q(nx+.43+(u*cos(jaw)-v*sin(jaw))*grow,ny+.8+(u*sin(jaw)+v*cos(jaw))*grow);
  const top=(c,...p)=>fine.poly(c,p.map(z=>face(...z)));
  const lower=(c,...p)=>fine.poly(c,p.map(z=>J(...z)));
  fine.poly('#200c1c',[face(-12,-1),face(-3,-2),face(3,4),J(-5,3),J(-11,6),J(-9,3)]);
  lower('#ca4452',[-10,5],[-9,3],[-6,2],[-4,2],[-7,4]);
  puppet(800,'jaw',...J(0,0),s*grow,dir*jaw,dir,glow*.15);
  puppet(800,'head',...face(0,0),s*grow,dir*a,dir,glow*.15);
  top('#e09b59',[-16,-2],[-12,-4],[-6,-3],[-15,-3]);
  top('#521429',[-10,-3],[-7,-5],[-3,-6],[-6,-4]);
  top('#ffeda9',[-8,-4],[-4.8,-4.9],[-6.7,-3.5]);
  top('#d37341',[-4,-1],[-1.5,-3],[3,-3],[1,-2.6]);
  top('#f6dc9e',[-11,-1.2],[-9.7,-.8],[-10.9,2]);
  top('#ffd498',[-7.5,-1.3],[-6.4,-1],[-7.1,.62]);
  lower('#fff1be',[-9.5,5.3],[-9.4,3.4],[-8.3,4.5]);
  const eye=face(-6.7,-3.95);
  if(glow>.04){star(white,...eye,s*(.56+1.08*glow));fine.line(gold,...eye,...face(-6-9*glow,-4.6),.55)}
  put('arm',52,61,.15*lift-.06*beat);
  put('wing',45,53,-.41*beat-.24*lift,.07*glow);
  // Traveling embers follow the silhouette of the near wing.
  const wingTurn=-.41*beat-.24*lift;
  for(let j=0;j<9;j++){
   const X=16+j*3.55,Y=-34+Math.max(0,j-2)*2.9;
   const xy=q(45+X*cos(wingTurn)-Y*sin(wingTurn),53+X*sin(wingTurn)+Y*cos(wingTurn));
   const u=.5+.5*cos(j*1.1+ms*.019);
   star(j%2?cream:orange,...xy,s*u*u*1.35);
  }
  return face(-13,2+3*bite);
 }
 function ember(g,x,y,h,lean,seed){
  if(!(h>1))return;
  const {fine,ms}=g,a=ms*.017+seed,d=sin(a)*.18+lean;
  const pos=(u,v)=>[x+h*(u+d*v+.12*sin(v*8+a)*v),y-v*h];
  const f=(c,...p)=>fine.poly(c,p.map(([u,v])=>pos(u,v)));
  f(red,[-.10,0],[-.19,.16],[-.22,.36],[-.14,.32],[-.16,.61],[-.04,.49],[-.05,.74],[.04,1],[.09,.54],[.21,.69],[.17,.32],[.21,.21],[.13,.02]);
  f(orange,[-.09,0],[-.18,.19],[-.1,.4],[-.05,.25],[.042,.85],[.072,.4],[.15,.49],[.11,.1]);
  f(amber,[-.1,0],[-.14,.2],[-.05,.32],[0,.17],[.045,.6],[.13,.18],[.08,0]);
  f(gold,[-.065,0],[-.08,.12],[-.03,.2],[.02,.35],[.07,.14],[.04,0]);
  g.star(cream,...pos(-.065,.93+.1*sin(a)),.052*h);
 }
 function bolt(g,x,y,u,v,r){
  if(!(r>.01))return;
  const length=Math.hypot(u-x,v-y)||1;
  const a=(u-x)/length,b=(v-y)/length;
  const q=(t,d)=>[mix(x,u,t)-b*d,mix(y,v,t)+a*d];
  for(const [c,w] of [[red,1.65],[orange,1.32],[amber,.91],[gold,.72],[white,.35]]){
   const h=r*w;
   g.fine.poly(c,[q(0,-h*.36),q(.17,-h),q(.78,-h*.68),q(1,-h*.41),q(1,h*.44),q(.62,h),q(.38,h*.78),q(.22,h),q(0,h*.41)]);
  }
 }
 // A corona formed of moving loops, flares and the nine original orbiting gems.
 function sun(g,x,y,r,occult,shine){
  if(r<.4)return;
  const {ms,fine,arc,ring,star}=g;
  const disk=(a,u)=>[x+cos(a)*r*u,y+sin(a)*r*u];
  for(let j=0;j<43;j++){
   const a=j*tau/43+ms*.0006,spread=.054+.024*sin(ms*.008+j),high=1.16+g.rnd(j+38)*.32+.21*sin(j*6.19+ms*.013);
   fine.poly(j%2?red:orange,[disk(a-spread,.89),disk(a+.025,high-.16),disk(a+.16,high),disk(a+spread,.91)]);
   fine.line(j%3?amber:gold,...disk(a,.95),...disk(a+.027,high-.24),.77);
  }
  for(let i=0;i<7;i++){
   const a=i*tau/7-ms*.00117;
   const L=.2+.22*g.rnd(i+54),p=(z)=>disk(a+L*z,.94+(.25+.16*sin(ms*.009+i))*sin(PI*z));
   for(let k=0;k<12;k++)fine.line(i%2?amber:orange,...p(k/12),...p((k+1)/12),.88);
  }
  fine.oval(orange,x,y,r*1.064);fine.oval(gold,x,y,r*1.032);fine.oval(cream,x,y,r);
  fine.oval(amber,x,y,r*.894);fine.oval(orange,x,y,r*.71);
  if(occult>.01){
   const d=r*(1-occult);
   fine.oval('#311026',x+.57*d,y-.12*d,r*.948*occult);
   fine.oval('#110d20',x+.57*d,y-.09*d,r*.873*occult);
   for(let j=0;j<13;j++){
    const a=(j-6)*.096+ms*.0051;
    const px=x+.57*d+r*.949*occult*cos(a),py=y-.12*d+r*.949*occult*sin(a);
    star(j%3?cream:white,px,py,(1.14+.9*cos(ms*.022+j*.54))*occult);
   }
  }
  const pt=a=>[x+1.59*r*cos(a),y+r*(.38*sin(a)-.23*cos(a))];
  for(let j=0;j<54;j++){
    const a=tau*j/54;if(sin(a)<0&&abs(cos(a))<.62)continue;
    fine.line(j%3?gold:cream,...pt(a),...pt(a+tau/54),.68);
  }
  for(let i=0;i<9;i++){
   const a=tau*i/9+ms*.004,[u,v]=pt(a),s=.044*r*(1.42+.43*sin(a));
   if(sin(a)<0&&abs(cos(a))<.64)continue;
   fine.poly(red,[[u-s,v],[u,v-s*2],[u+s,v],[u,v+s*2]]);
   fine.poly(cream,[[u-s,v],[u,v-s*2],[u+.29*s,v],[u,v+s*1.7]]);
   star(white,u,v,.78*s);
  }
  const A=-.80+ms*.0016;
  for(let [a,n] of [[A,1],[A+PI,.49],[-A+.8,.23]]){
    const [u,v]=disk(a,.987);
    star(white,u,v,(.08+.29*shine)*n*r);
    if(shine>.16)fine.line(white,u-20*shine*n,v,u+18*shine*n,v,.78);
  }
 }
 function backdrop(g,phase){
  const {ms,w,h,alpha,box,fine,rnd,star}=g;
  alpha(phase,()=>{
   box('#160d24',0,0,w,h);
   const horizon=h*.76;
   for(const [k,c] of [[.26,'#28112d'],[.57,'#3c122d'],[.76,'#6b1833'],[.91,'#b92930'],[.99,'#f05829']])
    box(c,0,horizon*k,w,h-horizon*k);
   for(let i=0;i<42;i++){
    const x=(rnd(i+3)*345+ms*.018)%345-41,y=horizon*(.28+rnd(i+12)*.69),z=8+rnd(i)*26;
    fine.line(i%2?'#8f223d':'#662040',x,y,x+z,y,1+(i%3)*.52);
    if(i%3===0)fine.line('#d34231',x+z*.73,y+1,x+z*1.34,y+1,.8);
   }
   for(let j=0;j<3;j++)for(let i=0;i<35;i++){
    const x=i*8,a=horizon+j*h*.084,top=n=>a-rnd(58+j*45+n)*(12+j*4);
    const y=top(i),v=top(i+1);
    fine.poly(['#591933','#34142e','#170d21'][j],[[x,y],[x+8,v],[x+8,h],[x,h]]);
    if(!j||i%2)fine.line(j===0?amber:'#902339',x,y,x+8,v,1);
   }
   for(let j=0;j<85;j++){
    const x=(rnd(174+j)*w+ms*.013+16*sin(j+ms*.004))%w,y=h*(1-((rnd(j+16)+ms*(.00024+.00021*rnd(j)))%1));
    if(j%4)fine.line(j%2?gold:orange,x,y,x+1.25,y-2,.6);
    else star(j%3?red:cream,x,y,1.36+.69*sin(j+ms*.02));
   }
  });
 }
 function burst(g,x,y,t,r){
  if(!(t>0&&t<1))return;
  for(let j=0;j<32;j++){
   const a=j*tau/32+sin(j)*.15,dist=r*(.62+.59*g.rnd(j))*(1-(1-t)**3);
   const q=(k,b=0)=>[x+dist*k*cos(a)-b*sin(a),y+dist*k*sin(a)+b*cos(a)+r*.42*t*t];
   const u=(1-t)*(.63+2.7*g.rnd(j+33));
   g.fine.poly([wine,orange,amber,gold][j%4],[q(.65,0),q(1,u),q(1.23,0),q(1,-u)]);
   g.fine.line(cream,...q(.86,0),...q(1.16,0),1-t*.68);
  }
 }
 function eclipse(g,fin){
  const {ms,mid,pts,w,h,src,alpha,ease,fade,star,ring}=g;
  const hit=g.beats[0],u=ms/hit,life=ease(0,.16,u)*ease(hit+429,hit+116);
  const turn=ease(.09,.59,u),take=ease(.50,.77,u),spit=ease(.72,1,u),fly=ease(.68,1,u);
  const scale=min(1.52,h/114)*(.91+.08*turn+.045*ease(.64,.78,u));
  const side=src.x>w*.68?1:-1, orient=side<0?-1:1;
  const dragonX=side<0?86:w-86,baseY=min(h*.73,max(h*.56,mid.y+17));
  const dx=dragonX+side*(17*(1-turn)+5*take-14*spit),dy=baseY+3*sin(ms*.006)-2*take;
  const a=fade(.11,.39,.62,u),jolt=fade(.53,.87,1.13,u);
  const wing=-.20+.84*a+.57*take-.74*spit,open=ease(.29,.78,u)*ease(1.08,.87,u);
  backdrop(g,life*.89);
  const radius=min(fin?42:48,h*.249);
  const startX=w*.5-side*41,startY=min(h*.55,max(radius*1.1,h*.40));
  const bx=mix(startX,mid.x,spit),by=mix(startY,mid.y,spit);
  const eclipseRadius=radius*ease(0,.33,u)*(1-.83*fly);
  // The dragon enters on the far side of the eclipsed sun.
  alpha(life,()=>{
    const ground=dy+25.8*scale;
    g.fine.oval('#26112c',dx,ground+1,49*scale,4.5*scale);
    g.fine.line('#823044',dx-34*scale,ground+5*scale,dx+31*scale,ground+4*scale,1.25);
    for(let j=0;j<17;j++){
     const px=dx+scale*(j-8)*6.8,py=ground+scale*(4*g.rnd(j+144)-1.8);
     g.fine.line(j%4===0?gold:orange,px,py,px+6*scale,py-1,.69);
     if(j%4===1)ember(g,px,py,scale*(8+5*sin(ms*.015+j)),.13*cos(ms*.003),j);
    }
    const mouth=solvan(g,dx,dy,scale,orient,wing,.46*a-.46*spit+.09*turn,open,jolt*.24);
    if(open>.04){
      const r=.8+2.9*open;
      for(let k=0;k<14;k++){
       const k0=(ms*.0025+k/14)%1,X=mix(mouth[0],bx,k0),Y=mix(mouth[1],by,k0)-10*sin(k0*PI)+3*sin(k+ms*.01);
       star(k%3?gold:white,X,Y,r*(1-.6*k0));
      }
      bolt(g,...mouth,bx,by,open*1.9);
      star(white,...mouth,4*open);
    }
    sun(g,bx,by,eclipseRadius,turn,jolt);
    if(fin){
     for(const d of sides){
      const gape=.5+.5*(1-fly);
      const point=(x,y)=>[bx+d*eclipseRadius*(x+.2*gape),by+eclipseRadius*y];
      const f=(c,...q)=>g.fine.poly(c,q.map(p=>point(...p)));
      f(black,[.92,-1.04],[.47,-.62],[.7,-.39],[.82,-.06],[.69,.24],[.97,.05],[1.06,-.69]);
      f('#a84b32',[.91,-1],[.54,-.62],[.83,-.41],[.86,-.12],[.71,.23],[.98,-.11],[1.03,-.67]);
      f(cream,[.91,-.94],[.76,-.76],[.93,-.48],[.91,-.11],[.71,.23],[.98,-.13]);
      f(gold,[.91,-.94],[.61,-.65],[.81,-.49],[.94,-.52]);
     }
     ember(g,bx,by+eclipseRadius*.73,eclipseRadius*.95*turn,.02,4);
    }
  });
  if(!fin){
    // The corona stretches into a single horizontal blade, then eleven fires.
    const bloom=fade(hit-364,hit,hit+285),length=(w+43)*fly;
    const y=mix(startY,mid.y,fly);
    if(length>0&&bloom>0){
      bolt(g,bx-length,y,bx+length,y,bloom*9);
      for(let j=0;j<11;j++){
       const X=w*(j+.5)/11,T=ease(hit-180+abs(j-5)*12,hit+97);
       const Y=y+16;
       ember(g,X,Y,T*(1-ease(hit+183,hit+683))*(45+21*sin(ms*.014+j*121)),.09*cos(j),j);
      }
    }
  }else{
    const streak=fade(hit-262,hit-24,hit+3);
    if(streak>0){
      const lx=mix(startX,mid.x,ease(.57,.90,u)),ly=mix(startY,mid.y,ease(.57,.90,u));
      bolt(g,lx,ly,bx,by,streak*6);
    }
    const impact=fade(hit-66,hit+37,hit+268);
    if(impact>0){
      ring(gold,mid.x,mid.y,ease(hit-87,hit+226)*61,ease(hit-87,hit+226)*48,2.6*impact);
      bolt(g,mid.x-54*impact,mid.y-33*impact,mid.x+54*impact,mid.y+33*impact,impact*5);
    }
    // Boss drain animates along a bent path, returning the last ember to the caster.
    const drained=!src.outcomes||src.outcomes.some(o=>(o.type==='heal'||o.fxType==='drain')&&o.success!==false);
    if(drained)for(let k=0;k<33;k++){
     const t=ease(hit+42+k*6,hit+540+k*6);
     if(t<=0||t>=1)continue;
     const rise=sin(t*PI),a=ms*.017+k*2.39;
     const x=mix(mid.x,src.x,t)+rise*(19*cos(a)-23),y=mix(mid.y,src.y,t)+rise*(17*sin(a)-33);
     ember(g,x,y,8+rise*11,-.14,k);
     star(k%3?gold:white,x,y,rise*3.1);
    }
    const after=fade(hit+446,hit+625,hit+861);
    if(drained&&after>0){
      const R=32*after;ring(amber,src.x,src.y,R*1.44,R*.43,1.8);
      ring(cream,src.x,src.y,R*1.27,R*.38);
      for(let i=0;i<7;i++)star(i%2?gold:cream,src.x+sin(i*5+ms*.009)*R*.89,src.y-R*sin(i*1.3+ms*.009),after*5);
    }
  }
  for(const {x,y} of pts){
    const t=ease(hit-27,hit+522),peak=fade(hit-58,hit+8,hit+178);
    if(peak>.01){
     star(gold,x,y,54*peak);star(white,x,y,38*peak);
     bolt(g,x,y-72*peak,x,y+51*peak,peak*4);
    }
    burst(g,x,y,t,fin?88:53);
  }
 }
 cuts.signature800=g=>eclipse(g,false);
 cuts.fin_signature800=g=>eclipse(g,true);
})();
// 三夜冥竜ヴァルノクス。日没、夜明け前、真夜中の三首を一本の胴に繋ぐ。
(()=>{
  const tau=2*Math.PI,{cos:C,sin:S,atan2,hypot}=Math;
  const ink='#130c21',violet='#57266c',lilac='#be8be7',ivory='#fff4eb';
  const dusk=['#5d243d','#c44558','#fa7959','#ffbc66','#fff6bc'];
  const night=['#242057','#453591','#7966de','#b3a5fb','#edfbff'];
  const dawn=['#502253','#943f8d','#d35ba4','#ffafce','#fff3ed'];
  const heads=[
    {key:'sunset',tint:dusk,base:[36,52],jaw:[25,48],fang:[13,50],tooth:[18,55],eye:[21,44],root:[34,71],side:-1},
    {key:'dawn',tint:dawn,base:[87,51],jaw:[102,50],fang:[117,51],tooth:[111,57],eye:[105,45],root:[84,71],side:1},
    {key:'midnight',tint:night,base:[63,33],jaw:[56,26],fang:[44,24],tooth:[49,32],eye:[54,20],root:[64,67],side:-1}
  ];
  const bound=(x,l,h)=>Math.max(l,Math.min(x,h));
  const mix=(a,b,k)=>a+(b-a)*k;
  function ceruleanMoon(g,x,y,r,phase,shade){
    if(r<2)return;
    const t=g.ms/1700;
    // 天体の輪郭・海・クレーター。黒い月が半周かけて白い月を呑む。
    const disk=g.fine.oval;
    disk(ink,x,y,r+2);disk('#684297',x,y,r+1);
    disk('#a885ed',x,y,r);disk('#989fe9',x-1,y-r*.05,.93*r);
    disk('#ced1f4',x-1,y-r*.15,.8*r);
    for(let i=0;i<28;i++){
      const a=i*2.4,h=Math.sqrt(g.rnd(i+113))*.77*r,sz=r*(.03+.1*g.rnd(i+29));
      const X=x+C(a)*h,Y=y+S(a)*h;
      disk(i%4===0?'#ededff':'#aaa2d3',X,Y,sz,sz*.8);
      if(sz>2)g.arc(i%2?'#8e86c6':'#c1c6ef',X,Y,sz,sz*.8,a,a+2.4);
    }
    const shadowX=x+(1-phase)*r*1.65,shadowY=y-r*(1-phase)*.45;
    for(let j=-r;j<r;j++){
      const w=Math.sqrt(Math.max(0,r*r-j*j)),v=r*r-(j+y-shadowY)**2;
      if(v<0)continue;
      const b=bound(shadowX-Math.sqrt(v),x-w,x+w),u=bound(shadowX+Math.sqrt(v),x-w,x+w);
      if(u-b>.5){
        g.box(j<r*.4?'#1c102f':'#25113f',b,y+j,u-b,1);
        if(j%4===0&&u-b>12)g.box('#42205a',b+g.rnd(Math.floor(j))*6,y+j,1,1);
      }
    }
    g.ring(shade[2],x,y,r,r,1);g.arc(shade[4],x,y,r+1,r+1,-2.85,-1.23);
    for(let j=0;j<3;j++){
      const a=t*1.8+j*tau/3;
      g.arc(heads[j].tint[2],x,y,r+5,r+5,a,a+1.57);
      g.arc(heads[j].tint[3],x,y,r+4,r+4,a,a+.48);
    }
  }
  function horizon(g,x,y,r,tint,opacity){
    if(opacity<=0||r<2)return;
    g.alpha(opacity,()=>{
      const t=g.ms*.0014;
      for(let i=0;i<16;i++){
        const k=i/16,h=2*k*r-r,X=x+(g.rnd(i+342)-.5)*.47*r,Y=y+h;
        const side=i%2?-1:1,length=r*(.35+.35*g.rnd(i+72));
        const A=X+side*(r*.75+S(t+i)*5),B=A+side*length;
        const rows=1+(i%3);
        for(let m=0;m<rows;m++){
          const f=(m+1)/rows;
          g.line(tint[m],A-side*length*f*.5,Y+m,B+side*length*f*.15,Y+m,1);
        }
        g.line(tint[3],A,Y,B-.27*side*length,Y);
      }
      for(let i=0;i<7;i++){
        const a=i*tau/7-t;
        g.puppet(1093,i%2?'wisp':'glint',x+C(a)*r*1.3,y+S(a)*r*1.26,i%2?.8:.69,a*.75,1);
      }
    });
  }
  // 首は三次曲線。断面ごとに図鑑から採った腹板と背鱗を配置し、伸縮に応じて枚数を変える。
  function neck(g,a,b,i,sc,k,tension){
    const {key}=heads[i],d=i===0?-1:i===1?1:0;
    const span=Math.max(0,a[1]-b[1]),distX=b[0]-a[0],mag=hypot(span,distX)||1;
    const bend=(9+5*S(g.ms*.005+i))*sc+Math.min(26,mag*.30)*tension;
    const nx=(d||-1)*span/mag*bend,ny=(d||-1)*distX/mag*bend;
    const A=[mix(a[0],b[0],.19)-nx,a[1]-span*.38-ny];
    const B=[mix(a[0],b[0],.76)+nx,b[1]+span*.37+ny];
    const dist=hypot(A[0]-a[0],A[1]-a[1])+hypot(B[0]-A[0],B[1]-A[1])+hypot(b[0]-B[0],b[1]-B[1]);
    const count=Math.max(4,Math.ceil(dist/((sc+k)*2.04)));
    let last=a;const slices=[];
    for(let j=0;j<=count;j++){
      const t=j/count,h=1-t,T=h*h*h,U=3*t*h*h,V=3*t*t*h,W=t*t*t;
      const X=T*a[0]+U*A[0]+V*B[0]+W*b[0],Y=T*a[1]+U*A[1]+V*B[1]+W*b[1];
      const tx=3*h*h*(A[0]-a[0])+6*t*h*(B[0]-A[0])+3*t*t*(b[0]-B[0]);
      const ty=3*h*h*(A[1]-a[1])+6*t*h*(B[1]-A[1])+3*t*t*(b[1]-B[1]);
      const ang=atan2(tx,-ty),scale=mix(sc,k,t)*(.99-t*.13);
      const w=scale*(i===0?7.7:i===1?7:8.3);
      g.fine.oval('#210f2f',X,Y,w,w*.97);
      slices.push([X,Y,scale,ang]);
      if(j%2===0&&j<count-2&&j>0&&dist>38){
        const F=d||1;
        const nx=C(ang)*F*w,ny=S(ang)*F*w;
        g.fine.poly('#230e32',[[X+nx*.76,Y+ny*.76],[X+nx*1.4-ny*.36*F,Y+ny*1.4+nx*.36*F],[last[0]+nx*.76,last[1]+ny*.76]]);
        g.fine.line('#794770',X+nx*.76,Y+ny*.76,X+nx*1.25-ny*.31*F,Y+ny*1.25+nx*.31*F,.8);
      }
      last=[X,Y];
    }
    for(const [X,Y,scale,ang] of slices)g.puppet(1093,key+'Scale',X,Y,scale,ang,1,-.125*(1-tension));
  }
  function point(origin,x,y,s,a,f){
    const u=C(a)*s,v=S(a)*s;
    return (i,j)=>[origin[0]+u*(i-x)*f-v*(j-y),origin[1]+v*(i-x)*f+u*(j-y)];
  }
  function head(g,pose){
    const {i,k,angle,mirror,light,pos,shut,charge}=pose;
    const {key,base,jaw,fang,tooth,eye,tint,side}=heads[i];
    const p=point(pos,...base,k,angle,mirror),anchor=p(...jaw);
    const jawAngle=angle+side*mirror*(.22+.20*charge-.99*shut);
    const j=point(anchor,...jaw,k,jawAngle,mirror);
    const snout=p(...fang),teeth=j(...tooth),hinge=p(jaw[0]+side*3,jaw[1]);
    g.fine.poly(ink,[snout,anchor,teeth]);
    g.fine.poly('#752141',[hinge,anchor,teeth]);
    g.fine.poly('#dd4760',[hinge,j(tooth[0]-side*4,tooth[1]),teeth]);
    g.puppet(1093,key+'Jaw',...anchor,k,jawAngle,mirror,light);
    g.puppet(1093,key,...pos,k,angle,mirror,light);
    if(shut<.65){
      for(let n=0;n<3;n++){
        const z=fang[0]-side*(3+2*n),v=fang[1]+(i===2?0:-1.3*n);
        g.fine.poly(n%2?'#cf908b':'#fadacf',[p(z,v),p(z-side,v-.1),p(z-.65*side,v+1.1+(n===0?.81:0))]);
      }
    }
    const pupil=p(...eye);
    if(charge>.01)g.alpha(charge,()=>{
      g.fine.line(tint[3],pupil[0],pupil[1],...p(eye[0]-side*6,eye[1]-.9));
      g.star(tint[4],...pupil,2.6*charge+1);
    });
    return [mix(snout[0],teeth[0],.5),mix(snout[1],teeth[1],.5)];
  }
  function hydra(g,fin,act){
    const {w,h,mid,ms,ease,fade,beats}=g;
    const appear=ease(0,fin?554:738),retreat=ease(fin?1833:1352,fin?2204:1666);
    const cx=w*.5+(mid.x-w*.5)*(fin?.04:-.13);
    const cy=bound(h*.47+mid.y*.17,73,h-37);
    const s=(.93+.45*appear+.10*act)*Math.min(1,h/153);
    const attacks=fin?beats.map(b=>fade(b-274,b,b+225)):[0,0,0],recoil=attacks[0]+attacks[1]+attacks[2];
    const X=cx+S(ms*.0038)*4+.13*(mid.x-cx)*recoil;
    const Y=cy+24*s+(1-appear)*17+11*retreat+S(ms*.006)*2+.29*(mid.y-cy)*recoil;
    const body=point([X,Y],64,77,s,.033*S(ms*.005),1);
    const poses=heads.map(({base,fang,side,root},i)=>{
      const d=[-1,1,0][i],b=fin?beats[i]:beats[0],lunge=fin?fade(b-242,b,b+193):0;
      const windup=fade(b-(fin?475:772),b-(fin?202:209),b-9);
      const shut=fin?fade(b-80,b,b+92):fade(1154,1308,1527);
      const edge=mid.x<79?-1:mid.x>w-79?1:0;
      const mirror=i===2?(mid.x<cx?1:-1):fin?(edge?edge*side:-1):1;
      const tilt=i===2?(mid.x<cx?-.20:.20):d*.06;
      const back=recoil-attacks[i],k=(i===2?1.05:1)*s*(1+windup*.13+lunge*(i===2?.54:.35)-.33*back);
      const restingX=X+d*(35*s+windup*4)+S(ms*.004+i)*4-(mid.x-cx)*.4*back;
      const restingY=Y-(d?23:43)*s+S(ms*.006+i)*3-(d?6:4)*windup-(d?6:3)*back;
      const angle=tilt+.09*C(ms*.008+i)+(d||mirror)*(.18*windup-.21*lunge)+(i===1?-.14*lunge:0);
      const fangAt=point([0,0],...base,k,angle,mirror)(...fang);
      const pos=[mix(restingX,mid.x-fangAt[0],lunge),mix(restingY,mid.y-fangAt[1],lunge)];
      return {i,k,angle,mirror,pos,root:body(...root),light:.08*shut-.56*back,charge:windup+lunge*.61,shut,lunge};
    });
    const mouths=[];
    const order=poses.slice().sort((a,b)=>a.lunge-b.lunge||b.i-a.i);
    for(const p of order){
      neck(g,p.root,p.pos,p.i,s,p.k,p.lunge);
      mouths[p.i]=head(g,p);
    }
    g.puppet(1093,'coil',X,Y,s,.033*S(ms*.005));

    return mouths;
  }
  function spray(g,x,y,r,q,tint,bias){
    if(!(q>0&&q<1))return;
    for(let i=0;i<21;i++){
      const a=tau*i/21+bias,dx=C(a),dy=S(a),l=q*r*(1.4-.4*q)*(.53+g.rnd(i+135)*.64);
      const sz=(1-q)*r*(.04+g.rnd(i+421)*.12);
      const X=x+dx*l,Y=y+dy*l*.63+q*q*25;
      if(i%4===2)g.puppet(1093,'wisp',X,Y,.92*(1-q),a+q*4);
      else{
        g.fine.poly(tint[1],[[X-dx*sz,Y-dy*sz],[X-dy*sz*.31,Y+dx*sz*.31],[X+dx*sz,Y+dy*sz],[X+dy*sz*.16,Y-dx*sz*.16]]);
        g.fine.line(tint[3],X-dx*sz,Y-dy*sz,X+dx*sz,Y+dy*sz,.75);
      }
    }
  }
  function contact(g,x,y,b,j){
    const tint=heads[j].tint,flare=g.fade(b-37,b+8,b+149),q=g.ease(b,b+(j===2?565:391));
    if(flare){
      for(let i=0;i<8;i++){
        const a=i*tau/8+[.42,-.42,0][j],dx=C(a),dy=S(a),l=flare*(i%2?25:j===2?73:50);
        const left=[x-dy*l*.135,y+dx*l*.135],right=[x+dy*l*.135,y-dx*l*.135];
        g.fine.poly(tint[2],[left,right,[x+dx*l,y+dy*l]]);
        g.fine.poly(ivory,[left,[x,y],[x+dx*l*.89,y+dy*l*.89]]);
      }
    }
    if(q>0&&q<1)g.alpha(1-q,()=>{
      const r=(j===2?98:64)*q;
      g.ring(tint[3],x,y,r,r*.52,2);
      g.ring(tint[1],x,y,r*.9,r*.52);
    });
    spray(g,x,y,j===2?127:85,q,tint,j*.32);
  }
  function threads(g,A,B,k,tint,phase){
    if(k<.002)return;
    let last=A;
    for(let i=1;i<=22;i++){
      const q=i*k/22,bow=S(q*Math.PI);
      const X=mix(A[0],B[0],q)+9*bow*S(q*7+phase);
      const Y=mix(A[1],B[1],q)+13*bow*C(q*10+phase);
      const w=1+2*S(q*Math.PI);
      g.fine.line(tint[1],...last,X,Y,w+1.8);
      g.fine.line(tint[3],...last,X,Y,w);
      g.fine.line(tint[4],...last,X,Y,.6);
      last=[X,Y];
    }
    g.star(tint[4],...last,4);
  }
  Object.assign(cuts,{
    signature1093(g){
      const {ms,ease,fade,w,h,mid:{x,y}}=g;
      const k=ease(0,740),act=fade(573,1193,1588),release=ease(1308,2038);
      const Cx=w*.5-(x-w*.5)*.13,Cy=bound(h*.45+y*.08,56,h-53);
      g.alpha(ease(0,214)*(1-ease(1352,1881)),()=>{
        horizon(g,Cx,Cy,61*k,night,.75);
        ceruleanMoon(g,Cx,Cy,51*k,ease(370,1277),night);
      });
      let mouths;
      if(ms<1677)g.alpha(ease(18,319)*(1-ease(1284,1677)),()=>{mouths=hydra(g,false,act)});
      const gem=[mix(Cx,x,.45),Cy+17-15*act],focus=fade(603,1082,1361);
      if(mouths&&focus>0)g.alpha(focus,()=>{
        for(let j=0;j<3;j++)threads(g,mouths[j],gem,ease(651+j*47,1001+j*37),heads[j].tint,ms*.009+j*2.1);
        ceruleanMoon(g,...gem,19*focus,1,night);
      });
      const q=ease(1053,1308);
      if(q>0&&ms<1602)g.alpha(1-ease(1315,1602),()=>{
        const A=[mix(gem[0],x,ease(1315,1557)),mix(gem[1],y,ease(1315,1557))];
        const B=[mix(gem[0],x,q),mix(gem[1],y,q)];
        for(const [w,col] of [[15,ink],[11,violet],[7,lilac],[3,ivory]])g.fine.line(col,...A,...B,w);
        g.fine.oval(violet,...B,12);g.fine.oval(ink,...B,8);
      });
      if(ms>=1290)g.alpha(1-release,()=>{
        const stage=ease(1275,1518),r=stage*47;
        g.fine.oval(ink,x,y+22,r,r*.29);
        g.ring(lilac,x,y+22,r,r*.29,2);
        for(let j=0;j<3;j++){
          const a=ms*.002+j*tau/3;
          g.arc(heads[j].tint[3],x,y+21,r*1.1,r*.38,a,a+1.77);
          const A=[x+C(a)*r,y+22+S(a)*r*.29];
          const B=[x+C(a+1.48)*r*.57,y+21-stage*59+S(a+1.48)*r*.27];
          threads(g,A,B,stage,heads[j].tint,ms*.007+j*tau/3);
        }
        const weakened=g.pts.some(p=>p.outcomes?.some(o=>o.type==='state'&&o.status==='weak'&&o.success!==false&&!o.blocked&&!o.cleared));
        if(weakened&&stage>.95)for(let i=0;i<3;i++){
          const Y=y-41+release*66-i*9;
          g.fine.line(night[2],x-10,Y,x,Y+7,3);g.fine.line(night[3],x,Y+7,x+10,Y,3);
        }
      });
      contact(g,x,y,1308,2);
    },
    fin_signature1093(g){
      const {mid:{x,y},ms,w,h,ease,fade,beats}=g;
      const rise=ease(5,647),sweep=ease(1742,2166);
      const cx=w*.5+(x-w*.5)*.06,cy=bound(h*.45+y*.09,58,h-45);
      const act=fade(357,851,1276)+fade(1214,1757,2019);
      const tints=[dusk,dawn,night],tx=ease(880,1071)+ease(1328,1516);
      g.alpha(ease(0,163)*(1-sweep),()=>{
        const n=Math.round(tx);
        horizon(g,cx,cy,66*rise,tints[n],.86);
        ceruleanMoon(g,cx,cy,57*rise,.09+.435*tx,tints[n]);
        for(let i=0;i<3;i++){
          const phase=ms*.0028+i*tau/3,X=cx+99*C(phase),Y=cy+49*S(phase);
          const visible=ease(165+i*93,412+i*93)*(1-ease(beats[i]-94,beats[i]+47));
          ceruleanMoon(g,X,Y,12*visible,i*.46,tints[i]);
        }
      });
      if(ms<2204)g.alpha(ease(58,364)*(1-ease(1837,2204)),()=>hydra(g,true,act));
      for(let j=0;j<beats.length;j++)contact(g,x,y,beats[j],j);
      if(ms>1801)g.alpha(1-ease(1888,2432),()=>{
        const q=ease(1801,2127);
        for(let j=0;j<3;j++){
          const a=j*tau/3+2.8*q;
          g.arc(heads[j].tint[2],x,y,124*q,77*q,a,a+1.27,3);
          g.arc(heads[j].tint[4],x,y,123*q,76*q,a,a+.91);
        }
      });
    }
  });
})();
// 深晶竜ヴェルナード / 晶砦竜トリガルド
(()=>{
 const {PI,sin,cos,min,max,abs}=Math,full=2*PI,lr=[-1,1];
 const navy='#131632',deep='#222859',indigo='#384384',azure='#5078bd',blue='#518ed9',
  aqua='#5ad6ed',ice='#cdf8ff',snow='#fffbed',teal='#207a97',
  dark='#321931',wine='#693467',violet='#914395',pink='#f197e8',peach='#ffdddf',
  bronze='#995341',amber='#faac4d',cream='#fff2b1',granite='#594664',shale='#926788',marble='#dcacac';
 const ocean=[navy,deep,indigo,blue,aqua,ice],quartz=[dark,wine,violet,'#d062ca',pink,peach];
 const lerp=(v,w,t)=>v+(w-v)*t,fit=(x,l,r)=>max(l,min(r,x));
 const restored=(p,t,k)=>p?.outcomes?.some(o=>o.type===t&&(!k||o.status===k)&&!o.cleared&&!o.blocked&&o.success!==false&&o.amount!==0);
 function transform(g,x,y,w,h,a=0){
   const co=cos(a),si=sin(a);
   return (c,...coords)=>{
    const p=[];
    for(let i=0;i<coords.length;i+=2){
     const u=w*coords[i],v=h*coords[i+1];
     p.push([x+u*co-v*si,y+u*si+v*co]);
    }
    g.poly(c,p);
   };
 }
 function figure(g,n,x,y,s,f,a,u,v){
  const q=s*cos(a),r=s*sin(a);
  const dot=(i,j)=>[x+q*f*(i-u)-r*(j-v),y+r*f*(i-u)+q*(j-v)];
  const cover=(c,i,j,b,h)=>g.oval(c,...dot(i,j),s*b,s*h);
  const show=(k,i,j,t=0,l=0)=>g.puppet(n,k,...dot(i,j),s,a+f*t,f,l);
  const rot=(x,y,t)=>(i,j)=>[x+(i-x)*cos(t)-(j-y)*sin(t),y+(i-x)*sin(t)+(j-y)*cos(t)];
  return {dot,cover,show,rot};
 }
 // The offset wing follows a half-beat behind the nearer one.
 function verne(g,x,y,s,d,bank,lift,neck,reach){
  const {dot,cover,show,rot}=figure(g,854,x,y,s,d,bank,45,44);
  cover(navy,43,44,15,12);cover(deep,33,45,14,7);
  cover(indigo,52,40,11,10);cover(azure,61,34,5,5);
  cover(deep,63,54,6,5);cover(deep,43,51,7,6);
  show('sail',42,37,.23+.36*lift,-.32);
  show('aft',65,55,.17-.53*reach,-.11);
  show('tail',17,68,.22*sin(g.ms*.009)+.16*lift);
  show('body',45,44);
  show('neck',63,34,neck);
  show('fore',44,48,.09-.64*reach);
  show('sail',38,39,.04+.45*lift,reach*.12);
  return dot(...rot(63,34,neck)(84,38));
 }
 // Front-foot plant and counter-rotating jaw under the crystal crown.
 function tor(g,x,y,s,d,bank,head,step,cry,pulse){
  const {dot,cover,show,rot}=figure(g,1231,x,y,s,d,bank,53,51);
  cover(dark,47,53,28,13);cover(granite,52,49,26,11);
  cover(wine,67,58,11,6);cover('#624760',69,60,8,5);cover('#35213d',24,54,9,8);
  cover('#cd938c',39,54,7,7);
  show('tail',16,55,.25*sin(g.ms*.011)-step*.21);
  show('rear',26,57,.25*step);show('hind',70,64,.44*step,-.12);
  show('body',53,51);
  show('fore',43,55,-.53*step);
  const pitch=rot(64,48,head),[j,k]=pitch(75,56);
  cover('#541d36',...pitch(78,55),5,3);
  show('jaw',j,k,head+.36*cry);
  show('crown',64,48,head,pulse*.12);
  return [dot(...pitch(93,20)),dot(...pitch(100,31)),dot(...pitch(95,45))];
 }
 // A truncated hexagonal prism with a second, reflected face.
 function gem(g,x,y,r,h,a,pal=ocean){
  if(r<.35||h<.4)return;
  const p=transform(g,x,y,r,h,a),[k,w,b,c,l,z]=pal;
  p(k,-1,.54,-1,-.48,-.22,-1.08,.92,-.56,1,.55,.04,1);
  p(w,-.88,.49,-.88,-.38,-.28,-.83,.83,-.49,.87,.55,.03,.9);
  p(b,-.88,-.38,-.21,-.89,.14,-.38,.08,.89,-.47,.62);
  p(c,-.82,-.39,-.19,-.97,.25,-.47,.06,.6,-.31,.06);
  p(l,-.82,-.39,-.19,-.97,.81,-.51,.25,-.37,-.29,-.2);
  p(z,-.82,-.39,-.19,-.97,-.29,-.2);
  p(b,.25,-.37,.81,-.51,.78,.43,.13,.68);
  p(c,.31,.24,.74,-.31,.78,.41,.16,.61);
  p(l,.27,.27,.75,.01,.44,.25,.23,.5);
  p(z,-.77,-.31,-.46,.02,-.15,.53,-.47,.21);
  if(r>=6){
   p(w,.24,-.36,.13,.67,.39,.01);
   p(z,.25,-.37,.83,-.51,.62,-.33);
   p(l,.05,.78,.8,.38,.33,.74);
  }
 }
 function fragments(g,x,y,t,pal,depth=85,n=17){
  if(t<=0||t>=1)return;
  for(let j=0;j<n;j++){
   const v=g.rnd(875+j),a=g.rnd(j+477)*full,q=(2*t-t*t)*depth*(.48+v);
   const X=x+q*cos(a),Y=y+q*.73*sin(a)+t*(89*t-56);
   const w=(2.2+v*3.2)*sin(PI*t);
   gem(g,X,Y,w,w*1.88,a+t*5,pal);
  }
 }
 function abyss(g,y,t){
  const {ms,w,h}=g;
  g.alpha(t,()=>{
   g.alpha(.57,()=>g.box('#091f40',0,0,w,h));
   for(let j=0;j<6;j++){
    const x=32+j*57+15*sin(j+ms*.002);
    const p=transform(g,x,0,1,1);
    g.alpha(.13,()=>{p(aqua,0,0,21,0,-33,y,-73,y);p(ice,28,0,32,0,-21,y,-27,y)});
   }
   for(let i=0;i<23;i++){
    const v=g.rnd(871+i),u=(g.rnd(981+i)+ms*(.00024+.00036*v))%1;
    const X=w*g.rnd(43+i)+8*sin(7*u+i),Y=y-u*(y+31),r=(1+3*v);
    g.ring(i%2?azure:teal,X,Y,r);g.box(ice,X-r*.42,Y-r,1+v,1);
   }
   g.oval(navy,w*.5,y,117,8);
   for(let i=0;i<4;i++){
    const p=(i*.25+ms*.00079)%1;
    g.alpha(1-p,()=>g.ring(i%2?ice:aqua,w*.5,y,41+101*p,3+14*p,1));
   }
  });
 }
 function seal(g,z,b,fin){
  const {x,y}=z,k=g.ease(b-147,b+88),q=g.ease(b+296,b+779);
  if(!k||q>=1)return;
  const r=fit((z.boxW||46)*.62,22,36),h=r*1.22;
  const guard=fin&&restored(z,'state','guard');
  g.alpha(1-q,()=>{
   g.arc(ice,x,y,r,h,-PI/2,-PI/2+k*full,1.5);
   if(guard)g.arc(amber,x,y,r-4,h-4,PI/2,PI/2+k*full,2);
   for(let j=0;j<7;j++){
    const a=PI/2+j*full/7+.9*(1-k)+q*.69;
    const X=x+r*cos(a),Y=y+h*sin(a);
    gem(g,X,Y,k*(fin?4:3),k*(fin?8:6),a+PI/2);
    if(guard)g.star(cream,X,Y,k*3);
   }
   const p=transform(g,x,y+h*.69,k,k);
   p(navy,-13,-12,0,-8,13,-12,11,2,0,12,-11,2);
   p(guard?amber:aqua,-11,-10,0,-6,11,-10,9,1,0,9,-9,1);
   p(guard?cream:ice,-11,-10,0,-6,11,-10,0,-3,-9,-7);
   p(guard?bronze:indigo,-8,-6,0,-2,8,-6,7,0,0,7,-7,0);
   p(guard?cream:snow,-3,0,0,-2,3,0,0,5);
   if(!fin&&restored(z,'cleanse')){
    const v=g.ease(b,b+491);
    for(let j=0;j<3;j++)g.star(snow,x+(j-1)*11,y+12-(59+j*4)*v,5*sin(v*PI));
   }
  });
 }
 function wall(g,y,b){
  const {ease,ms}=g;
  for(let i=0;i<11;i++){
   const j=i-5,rise=ease(134+74*i,512+69*i),after=ease(b+28+16*abs(j),b+576);
   if(!rise||after>=1)continue;
   const x=136+j*23,k=rise*(1-after);
   const base=y-abs(j)*1.3,H=(37+11*cos(j*.56)+5*(i%2))*k;
   gem(g,x,base-H*.73,16*k,H,.049*j);
   const p=transform(g,x,base,1,k,.049*j);
   p(deep,-14,-20,-12,-33,0,-41,12,-32,14,-20,9,-9,0,-2,-8,-8);
   p(azure,-12,-24,-10,-32,0,-37,10,-32,11,-18,0,-6);
   p(teal,-10,-12,0,-6,10,-12,0,0);
   p(amber,-14,-30,0,-43,13,-30,0,-38);
   p(cream,-14,-30,0,-43,-2,-38);
   gem(g,x+j*.91,base-23*k,6*k,11*k,j*.049);
   const glow=g.fade(393+63*i,583+61*i,810+52*i);
   if(glow>0)g.star(snow,x+H*j*.08,base-H*1.54,glow*7);
   if(i>0)g.line(aqua,x-24,base-8*k,x,base-8*k,2);
  }
 }
 Object.assign(cuts,{
  signature854(g){
   const {h,mid,ms,ease,beats:[b]}=g;
   const y=fit(mid.y+30,109,h-13),u=ease(0,237),down=ease(b+199,b+747);
   abyss(g,y,u*(1-down));
   g.alpha(1-ease(b-58,b+419),()=>wall(g,y,b));
   g.alpha(ease(0,143)*(1-ease(b-119,b+168)),()=>{
    const t=ease(0,b+119),f=sin(ms*.011-.7),rise=g.fade(36,615,1249);
    const X=lerp(47,207,t),Y=y-47-rise*17-6*f;
    const [x0,y0]=verne(g,X,Y,1.48+.19*rise,1,.17-.32*rise,f*.88,-.13+.22*t,.27+.33*rise);
    for(let j=0;j<4;j++){
     const v=(ms*.002+j*.25)%1;
     const x=lerp(x0,X-97,v),k=sin(PI*v);
     gem(g,x,y0+24*k+6*j-21*v,3.3*k,7*k,1.41+v);
    }
   });
   for(const z of g.pts)seal(g,z,b,false);
  },
  fin_signature854(g){
   const {mid,ms,h,ease,beats:[b]}=g,x=136,y=fit(mid.y+26,111,h-17);
   const wake=ease(0,249),swell=ease(169,917),clasp=ease(894,b+19),ebb=ease(b+38,b+604);
   abyss(g,y,wake*(1-ebb));
   g.alpha(wake*(1-ebb),()=>{
    const cy=y-46-5*swell,r=63+54*swell;
    g.ring(teal,x,cy,r,r*.48,2);g.ring(ice,x,cy,r-3,r*.48-3);
    for(const d of lr){
     for(let i=0;i<6;i++){
      const u=ease(123+83*i,486+81*i),v=ease(899+45*i,b+89);
      const a=lerp(.17+i*.22,1.65+i*.20,v);
      const X=x+d*(31+78*u)*sin(a),Y=cy-min(55,max(31,cy-34))*cos(a);
      gem(g,X,Y,(10+i*.54)*u,(32-i*1.5)*u,d*a);
      const p=transform(g,X,Y,d*u,u,a*d);
      p(cream,-10,5,0,11,10,5,0,15);
     }
    }
    g.alpha(1-ease(b-73,b+311),()=>{
     const flap=sin(ms*.008),q=g.fade(653,1090,b+73);
     verne(g,x-6,cy+22*(1-wake)-7*q-3*flap,1.56+.27*swell-.23*clasp,1,-.13+.19*clasp,flap*.36+.51*q,-.26*q+.19*clasp,.53*q);
    });
    for(const d of lr)for(let i=0;i<5;i++){
     const v=ease(893+67*i,b+69),a=.19+i*.24;
     const X=x+d*lerp(119,83*cos(a),v),Y=y-14-71*(1-v)+16*sin(a);
     gem(g,X,Y,9*v,32*v,d*(1.24-a));
    }
   });
   fragments(g,x,y-17,ease(b,b+749),ocean,112,22);
   for(const z of g.pts)seal(g,z,b,true);
  }
 });
 function keep(g,x,y,s,j,breach,stamp){
  if(s<.03)return;
  const d=j<0?-1:1,p=transform(g,x,y,d*s,s,j*.039*(1-stamp));
  const H=37+(j%2?7:0);
  p(dark,-15,0,-11,-H,10,-H,15,1);
  p(granite,-13,-1,-10,-H,9,-H,13,-1);
  p(shale,-6,-2,-5,-H,8,-H,9,-2);
  for(let i=0;i<4;i++){
   const v=-7-i*7;
   p(dark,-12,v,10,v,12,v+1,-12,v+1);
   p(marble,-4,v-1,7,v-1,8,v,-4,v);
   p(granite,i%2?5:-2,v-6,i%2?6:-1,v-6,i%2?6:-1,v,i%2?5:-2,v);
  }
  p(dark,-5,-25,1,-30,6,-25,7,-8,-6,-8);
  p(violet,-3,-24,1,-28,4,-24,5,-10,-4,-10);
  p(pink,-2,-24,1,-28,1,-12,-3,-10);
  p(amber,-12,-8,-4,-11,0,-6,5,-11,13,-8,13,-5,6,-7,0,-2,-6,-7,-12,-5);
  p(cream,5,-11,13,-8,13,-7,5,-9,0,-4);
  p(dark,-15,-H+4,-16,-H-7,15,-H-7,14,-H+3,0,-H+8);
  p(bronze,-13,-H+3,-14,-H-6,12,-H-7,13,-H+2,0,-H+6);
  p(amber,-10,-H-4,11,-H-4,11,-H+1,0,-H+4,-11,-H);
  p(cream,-11,-H-4,12,-H-4,11,-H-2,-12,-H-2);
  for(let n=-1;n<=1;n++){
   const v=n*9;
   p(granite,v-4,-H-4,v-4,-H-13,v+3,-H-13,v+3,-H-4);
   p(marble,v,-H-4,v,-H-12,v+3,-H-12,v+3,-H-4);
   p(peach,v-4,-H-13,v+3,-H-13,v+3,-H-11,v-4,-H-11);
  }
  gem(g,x,y-(H+14)*s,10*s,(j%2?19:24)*s,j*.063,quartz);
  p(bronze,-12,-H-12,-9,-H-4,0,-H+3,9,-H-4,12,-H-12,0,-H-6);
  p(amber,-12,-H-12,0,-H-6,12,-H-12,0,-H-2);
  if(breach>0){
   const k=breach;
   p(dark,-1,-H-8,-7*k,-H+2,0,-27,-9*k,-17,-5*k,-9,-10*k,-2,0,-11,-5*k,-17,4*k,-27,0,-H+3,4*k,-H-8);
   p(cream,-1,-H-8,-7*k,-H+2,0,-27,-4*k,-H+2);
  }
 }
 function tusk(g,x,y,s,a,crack){
  if(s<=0)return;
  const p=transform(g,x,y,s,s,a);
  p(dark,-16,0,-15,-19,-9,-34,0,-46,6,-58,8,-73,13,-60,14,-34,17,-8,15,0);
  p(bronze,-14,-4,-13,-18,-5,-34,2,-45,8,-63,11,-56,12,-26,15,-6);
  p(marble,-12,-5,-10,-23,4,-42,9,-65,10,-40,8,-30,12,-10);
  p('#f5bfac',-12,-5,-8,-25,3,-43,8,-59,6,-36,3,-25,4,-8);
  p(snow,-11,-7,-10,-22,2,-46,9,-68,6,-47,-5,-21);
  p(peach,-2,-20,4,-44,6,-25);
  p(bronze,-9,-25,-4,-23,9,-26,10,-24,-6,-21);
  p(cream,-9,-25,-5,-25,8,-28,-4,-23);
  p(marble,-4,-34,5,-33,9,-38,5,-35);
  if(crack>0){
   const b=crack;
   p(dark,-7,-26,4*b,-33,1,-40,8*b,-45,3*b,-40,7*b,-33,2*b,-30);
  }
  p(dark,-19,4,-19,-10,-6,-15,0,-11,9,-15,18,-10,18,3,0,13);
  p(amber,-17,2,-17,-9,-7,-13,1,-9,10,-13,16,-9,16,1,0,11);
  p(bronze,-14,0,-16,-9,0,-5,15,-9,14,-1,0,7);
  p(cream,-16,-9,-8,-13,0,-8,9,-13,16,-9,0,-4);
  gem(g,x,y,7*s,13*s,a,quartz);
 }
 function burst(g,x,y,t,w){
  if(t<=0||t>=1)return;
  for(let i=0;i<21;i++){
   const a=i*full/21,s=sin(PI*t),r=w*(.33+g.rnd(i+33)*.63);
   const p=transform(g,x,y,1,1,a),u=t*t*r,v=(2*t-t*t)*r;
   p(i%3?amber:pink,u,0,u+6,-3*s,v,0,u+8,3*s);
   p(i%3?cream:peach,u,0,u+6,-2*s,v-4,0);
  }
 }
 function wake(g,x,y,d,t,seed){
  if(!t)return;
  for(let j=0;j<7;j++){
   const u=(j/7+g.ms*.0021+seed)%1,X=x-d*u*119,Y=y-8*u-16*u*g.rnd(j+2);
   const r=(5+9*g.rnd(j+3))*t*sin(PI*u);
   g.oval(granite,X,Y,r,r*.61);
   g.oval(shale,X,Y-r*.3,r*.95,r*.58);
   g.oval(marble,X-3,Y-r*.58,r*.65,r*.31);
  }
 }
 function repoint(g,x,y,t){
  if(!(t>0&&t<1))return;
  const q=sin(PI*t),h=37*t;
  for(const d of lr){
   const p=transform(g,x,y-h,d*q,q);
   p(amber,-1,-10,14,-15,18,-6,13,7,-1,16);
   p(cream,-1,-10,14,-15,18,-6,15,-9,0,-5);
   p(wine,0,-5,14,-10,11,4,0,12);
   p(pink,0,-3,9,-6,6,3,0,9);
  }
  g.star(snow,x,y-h,7*q);
 }
 Object.assign(cuts,{
  signature1231(g){
   const {w,h,mid:{x,y},ms,ease,beats:[b]}=g,d=x>=136?1:-1;
   const base=fit(y+32,102,h-14),enter=ease(0,329),lift=ease(192,788);
   const brace=g.fade(371,876,b-78),thrust=ease(b-355,b+32),recoil=ease(b+42,b+411),repair=ease(b-116,b+143);
   g.alpha(enter*(1-ease(b+185,b+571)),()=>{
    g.oval(navy,w*.5,base+2,w*.45,10);
    for(let i=-4;i<=4;i++){
     const z=ease(100+58*abs(i),593+84*abs(i)),X=136+i*26;
     const sc=(1.22-abs(i)*.146)*z;
     keep(g,X,base-6+11*(1-repair)*abs(i%2),sc,i,1-repair,lift);
     if(repair>0&&repair<1)g.star(cream,X,base-36*sc,6*sin(PI*repair));
    }
   });
   g.alpha(ease(12,227)*(1-ease(b+63,b+351)),()=>{
    const X=lerp(136-d*(115-55*enter+10*brace),x-d*53,thrust)-d*22*recoil;
    const Y=base-40+3*brace-9*sin(PI*thrust);
    const horns=tor(g,X,Y,1.27+.18*lift,d,d*(.08*brace-.14*thrust),.14*brace-.16*thrust,.54*sin(ms*.011)*(1-lift)+.56*brace,thrust,repair);
    wake(g,X-12*d,base,d,brace+.62*thrust,0);
    const [ix,iy]=horns[1],k=ease(b-452,b-86);
    const X1=lerp(ix,x,thrust),Y1=lerp(iy+15,y+34,thrust);
    tusk(g,X1,Y1,k*(.66+.64*thrust),d*(1.31-1.15*thrust),1-repair);
   });
   burst(g,x,y,ease(b-69,b+344),151);
   fragments(g,x,y,ease(b-22,b+732),quartz,107,27);
   if(restored(g.src,'cleanse'))repoint(g,g.src.x,g.src.y,ease(b,b+683));
  },
  fin_signature1231(g){
   const {w,h,mid,pts,src,ms,ease,beats:[b]}=g;
   const d=src.x<=mid.x?1:-1,base=fit(mid.y+35,112,h-14);
   const rise=ease(0,552),brace=g.fade(237,817,b-228),run=ease(764,b+361),flight=ease(b-174,b+184);
   const fall=ease(b+57,b+681);
   const X=136+d*(-127+75*rise-12*brace+73*run+40*flight+136*ease(b,b+276));
   g.alpha(ease(0,218)*(1-fall),()=>{
    g.oval(navy,w*.5,base,131*rise,8*rise);
    for(let i=-4;i<=4;i++){
     const z=ease(121+54*abs(i),560+94*abs(i)),n=abs(i),u=ease(b-221+32*n,b+88+28*n);
     const x=136+i*27+d*18*run;
     const s=(1.36-n*.17)*z*(1+.29*u);
     keep(g,x,base+u*(93*u-74),s,i,0,rise);
     if(u>0&&u<1)gem(g,x,base-u*104,s*11,s*31,i*.11,quartz);
    }
   });
   g.alpha(ease(0,254)*(1-ease(b+10,b+278)),()=>{
    const gait=sin(ms*.022)*(.42+run*.46),Y=base-42-8*abs(gait)+8*brace;
    wake(g,X-16*d,base+3,d,rise,0);
    for(let j=0;j<7;j++){
     const k=ease(715+j*23,b-153),px=X-d*(32+89*((j/7+.002*ms)%1));
     const py=Y-53+j*12;
     const p=transform(g,px,py,d*k,k);
     p(j%3?pink:amber,0,-1,78,0,28,3);
    }
    tor(g,X,Y,1.29+.23*rise,d,d*(.15*brace-.07*run),.21*brace-.23*run,gait,run,flight);
   });
   for(const z of pts){
    const strike=ease(b-173,b+34),e=ease(b+31,b+351);
    g.alpha(1-e,()=>{
     for(const i of lr){
      const x=z.x-i*(64-55*strike),y=z.y+51-20*strike;
      tusk(g,x,y,(.56+.41*strike)*strike,i*(1.16-.58*strike));
     }
    });
    burst(g,z.x,z.y,ease(b-33,b+428),99);
    fragments(g,z.x,z.y,ease(b,b+761),quartz,80,10);
   }
   const line=g.fade(b-69,b,b+199);
   if(line>0){
    const p=transform(g,136,mid.y,1,line);
    p(pink,-136,0,-16,-8,132,-3,36,7);
    p(snow,-136,0,-16,-4,132,-3,36,3);
   }
  }
 });
})();
// 宵月魔后イリュゼ　残月の烙印。杖の三日月が離れ、食の影が相手を追う。
(()=>{
 const ink='#120e2a',plum='#33163d',night='#23173c',wine='#752957',rose='#d15c92',pink='#ffb9ce',
       chalk='#fff1d0',gold='#f9be63',amber='#ba7045',orange='#e96426',red='#ad3032',hot='#ffdf78',
       violet='#8553aa',lilac='#c298ee',ice='#faf1ff',twilight='#442466';
 const TAU=PI*2;
 function moon(g,x,y,r,rot){
  const {oval,ring,arc,poly,star}=g.fine;
  const P=(i,a)=>[x+cos(a+rot)*r*i,y+sin(a+rot)*r*i];
  const arcband=(col,r0,r1,start,end,cusp)=>{
   const rim=[];
   for(let j=0;j<=40;j++){const q=j/40;rim.push(P(r1,start+(end-start)*q))}
   for(let j=40;j>=0;j--){const q=j/40;rim.push(P(r1-(r1-r0)*sin(PI*q)**cusp,start+(end-start)*q))}
   poly(col,rim);
  };
  arcband(ink,.42,1.09,-1.1,3.25,.72);
  arcband(amber,.48,1.02,-1.1,3.25,.7);
  arcband(gold,.57,.99,-1.05,3.16,.69);
  arcband(chalk,.82,.97,-.95,2.97,.73);
  arcband('#fff9ea',.87,.99,1.12,2.9,.87);
  arcband('#ffda91',.69,.76,.67,1.73,.72);
  g.star(ice,...P(.92,2.05),r*.19);
 }
 function vault(g,x,y,k){
  const {w,h,box,poly,arc,line,rnd,alpha,oval,star}=g;
  alpha(k,()=>{
   box('#19112c',0,0,w,h);
   for(let j=0;j<9;j++){
    const X=136+52*(j-4),Y=y-13*(j%2);
    box(night,X-24,0,49,h);box('#2c193f',X-21,Y-37,43,h);box(plum,X-16,Y+2,31,h);
    for(const [r,col] of [[25,'#4e274f'],[22,wine],[20,'#38214e']]){
     arc(col,X,Y,r,50,-PI,0,2);for(const d of [-1,1])line(col,X+d*r,Y,X+d*r,h,2);
    }
    for(const d of [-1,1]){
     line('#63405e',X,Y-49,X+d*14,Y+5,1);line('#63405e',X+d*14,Y+5,X,h,1);
    }
    star(rose,X,Y-49,4);star(violet,X,Y+7,6);
   }
   box('#231433',0,y+54,w,h);
   for(let j=0;j<5;j++)line(j%2?'#5d3155':'#35193c',0,y+54+6*j,w,y+54+6*j,1);
   oval('#160d2b',x,y+54,53,8);
   for(let i=0;i<76;i++){
    const u=(g.ms*.00029+rnd(i))%1;star(i%3?rose:lilac,rnd(i+116)*w,h*(1-u),i%6?1:3);
   }
  });
 }
 cuts.fin_signature834=g=>{
  const {w,h,ms,pts,src,mid,ease,fade,alpha,box,star,poly,ring,line,arc,oval,puppet,rnd}=g;
  const flip=src.x>mid.x?-1:1,tx=mid.x,ty=mid.y,T=ms*.001;
  const float=ease(110,870),rising=ease(310,940),release=ease(944,1474),fall=ease(1610,2200);
  const glow=fade(1340,1556,1775),fadeOut=ease(2220,2490),f=.53*sin(T*6);
  const X=136-flip*(54+12*(1-float)+6*fall),Y=h*.515+12*(1-float)+2*sin(5*T);
  const sc=min(2.06,h/86)*(.89+.17*float);
  const px=(x,y)=>[X+flip*sc*(x-37),Y+sc*(y-35)];
  const layer=(part,x,y,a=0,v=1)=>puppet(834,part,...px(x,y),sc*v,flip*a,flip);
  vault(g,X,Y,ease(0,320)*(1-fadeOut));
  const twist=.27-.51*rising+.58*ease(929,1322);
  const staff=px(47.5,34+f-3.1*rising);
  const head=[staff[0]+flip*sc*(7*cos(twist)+20*sin(twist)),staff[1]+sc*(7*sin(twist)-20*cos(twist))];
  alpha(ease(80,408)*(1-ease(1740,2160)),()=>{
   for(let i=0;i<2;i++){
    const r=46+i*6;arc(i?wine:rose,X,Y+52,r,r*.24,-T*3,-T*3+PI*1.68,i?2:1);
   }
   layer('wing',30,28,.15*f-.13*rising+.18*release,1+.08*rising);
   layer('skirt',39,37,.033*sin(T*4));
   layer('arm',35,29,.12*float+.03*f);
   layer('hair',36,21,-.08*sin(6*T));
   layer('bust',38,36, .027*f-.055*rising+.07*release);
   layer('staff',47.5,34+f-3.1*rising,twist);
   for(let j=0;j<8;j++){
    const a=4*T+j*.785+2.8,r=16-11*release;
    star(j%2?gold:lilac,head[0]+cos(a)*r,head[1]+sin(a)*r,1.89);
   }
   star(chalk,...head,fade(220,903,1100)*10);
  });
  const X2=head[0]+(tx-head[0])*release+flip*15*sin(PI*release),Y2=head[1]+(ty-head[1])*release-sin(PI*release)*min(32,h*.11);
  for(let j=0;j<28;j++){
   const q=release-j*.018;
   if(q<0||release>=1)continue;
   const x=head[0]+(tx-head[0])*q+flip*15*sin(PI*q),y=head[1]+(ty-head[1])*q-sin(PI*q)*min(32,h*.11);
   star(j%3?gold:rose,x+3*sin(j*.87),y+6*cos(j*.67),3.6*(1-j/28));
  }
  const r=(10+35*ease(842,1382)-12*ease(1460,1556))*(1-fall*.76);
  alpha(ease(628,947)*(1-fall),()=>{
   oval(ink,X2,Y2,r*.93,r*.93);
   ring(rose,X2,Y2,r*1.03,r*1.03);moon(g,X2,Y2,r,2.72*release+.2);
   for(let j=0;j<14;j++){
    const a=j*TAU/14-2.3*T,u=X2+cos(a)*(r+5),v=Y2+sin(a)*(r+5);
    star(j%2?gold:lilac,u,v,j%2?3.7:2.2);
   }
  });
  const scar=fade(1490,1556,1880);
  if(scar>0){
   const marks=(a,b,col)=>{
    const p=(x,y)=>[tx+x*a*.65-y*b*.76,ty+x*a*.76+y*b*.65];
    poly(col,[p(-1,0),p(-.1,-1),p(1,0),p(.16,1)]);
   };
   marks(112*scar,8*scar,rose);marks(87*scar,4*scar,ice);star(chalk,tx,ty,18*scar);
  }
  for(let j=0;j<12;j++){
   const a=.54*j-T*3,n=19+fall*31;
   alpha(fade(1470,1580,2205),()=>star(j%2?gold:rose,tx+cos(a)*n,ty+sin(a)*n,3.25));
  }
  if(src.outcomes?.some(o=>o.type==='heal')||!src.outcomes)for(let i=0;i<6;i++){
   const q=ease(1590+i*43,2105+i*41);if(!q||q>=1)continue;
   const x=tx+(src.x-tx)*q,y=ty+(src.y-ty)*q+sin(PI*q)*(25-9*i);
   star(rose,x,y,6);star(pink,x,y,3);
  }
 };
 // 金獅闘士レオガルド　双断では刃が先に、盾と裾が遅れて止まる。
 function lion(g,two){
  const {ms,src,mid,w,h,alpha,ease,fade,beats,star,poly,oval,arc,box,ring,line,rnd,puppet}=g;
  const [one,second]=beats,last=beats.at(-1),a=ms*.001;
  const step=ease(35,510),lift=ease(259,one-162),strike=ease(one-165,one+8),counter=two?ease(second-166,second+8):0;
  const first=fade(one-73,one,one+185),end=two?fade(second-73,second,second+185):0;
  const trail=ease(last+115,last+532),fadeout=ease(last+310,g.duration);
  const d=mid.x>=w*.5?1:-1, size=min(2.12,h/87)*(1-.19*(1-step));
  const x=136-54*d*(1-.86*strike+.25*counter)-d*11*(1-step)+(mid.x-136)*strike;
  const y=h*.515+7*(1-step)+12*strike-8*lift-4*counter+(mid.y-h*.515)*strike*.48;
  const face=(x0,y0)=>[x-d*(x0-35)*size,y+(y0-35)*size];
  const layer=(part,x0,y0,r=0,s=1,b=0)=>puppet(1102,part,...face(x0,y0),size*s,r*d,-d,b);
  const bladeR=-.94*lift+2.27*strike-2.41*counter;
  const ball=[136*(1-strike)+mid.x*strike,h*.494*(1-strike)+mid.y*strike];
  alpha(ease(43,369)*(1-fadeout),()=>{
   box('#211633',0,0,w,h);
   for(let i=0;i<19;i++){
    const X=i*16,y0=h*.48+(38+17*sin(i*7.82));
    box('#492038',X,y0,18,h-y0);
    box('#7d2a3a',X-1,y0,20,2);
    for(let j=0;j<4;j++)box('#331532',X+3,y0+5+j*8,9,6);
   }
   for(let k=0;k<64;k++){
    const X=rnd(k+55)*w,Y=h*(1-(rnd(k+18)+ms*.00062)%1);
    line(k%4?orange:gold,X,Y,X+d*3,Y-4,1);
   }
   const r=(58+15*lift)*(.4+.6*step)+trail*54;
   const [u,v]=ball;
   for(let k=0;k<18;k++){
    const phi=a*2.3+k*TAU/18,pt=(r0,angle)=>[u+cos(angle+phi)*r*r0,v+sin(angle+phi)*r*r0*.95];
    poly(k%2?red:orange,[pt(.83,0),pt(1.01,.15),pt(1.3,-.58),pt(1,-.24)]);
    poly(k%2?orange:gold,[pt(.88,0),pt(.96,.09),pt(1.18,-.43),pt(1,-.19)]);
   }
   ring(gold,u,v,r*.91,r*.865,2);ring(orange,u,v,r*.85,r*.81);
   for(let k=0;k<12;k++){
    const phi=k*TAU/12-a*2;
    star(chalk,u+cos(phi)*r*.91,v+sin(phi)*r*.865,2.4);
   }
  });
  alpha(ease(71,386)*(1-ease(last+54,last+418)),()=>{
   const lunge=two?strike-counter:0;
   const stance=sin(step*PI)+lift*.6;
   oval('#190f24',x,y+size*28,38*size,4*size);
   layer('back',45,48,-.08+.13*sin(a*8)-lunge*.38);
   layer('cape',30,46,.32*sin(a*8)-.23*stance);
   layer('leg',28-stance*.8,51,.11*lift+.13*lunge+.44*sin(strike*PI));
   layer('stride',42,51,-.15*lift-.17*lunge);
   const ax=23-2.5*lift-4*strike,ay=38-7*lift+8*strike-4*counter;
   const arm=(c,s)=>line(c,...face(30,37),...face(ax,ay),s*size);
   arm('#36142c',7);arm('#b93d2a',5);arm(gold,2);
   layer('armor',34,41,.06*strike);
   layer('face',36-lunge,29+.58*sin(7*a)+1.17*strike,.097*strike-.063*counter-.056*lift,1.04);
   if(!two)layer('blade',ax,ay,bladeR*.26);
   layer('guard',47-4*lift,39-3*lift-2*strike,.2*lift-.33*strike,1+.11*lift);
   if(two)layer('blade',ax,ay,bladeR);
   const pt=(u,v)=>[...face(ax+u*cos(bladeR)+v*sin(bladeR),ay-u*sin(bladeR)+v*cos(bladeR))];
   const glint=two?pt(-16,-30):face(48-4*lift,39-3*lift);
   star(chalk,...glint,fade(480,one-239,one-70)*10);
  });
  if(!two){
   const u=x+(mid.x-x)*ease(726,1271),v=y+(mid.y-y)*ease(726,1271);
   alpha(fade(750,1155,1571),()=>{
    for(let i=0;i<6;i++)arc(i%2?hot:orange,u,v,37-i*3,34-i*3,a*17+i,a*17+i+4,3);
    star(chalk,u,v,19*strike);
   });
  }
  for(const [i,B] of beats.entries()){
   const q=ease(B-138,B+24),z=ease(B+6,B+284),p=fade(B-151,B+4,B+310);
   if(!p)continue;
   const sign=(i?-1:1)*d,xy=(r,s)=>[mid.x+sign*(r*.88-s*.48),mid.y+r*.48+s*.88];
   for(const [col,v] of [[red,1.48],[orange,1],[hot,.67],[chalk,.3]]){
    poly(col,[xy(-139*q+98*z,0),xy(-24,-p*15*v),xy(163*q,0),xy(17,p*16*v)]);
   }
   star(chalk,mid.x,mid.y,p*24);
   for(let n=0;n<21;n++){
    const r=rnd(n)*77*z,angle=n*2.39;
    line(n%2?gold:chalk,...xy(r*cos(angle),r*sin(angle)),...xy((r+8)*cos(angle),(r+8)*sin(angle)),2*p);
   }
  }
 }
 cuts.signature1102=g=>lion(g,false);
 cuts.fin_signature1102=g=>lion(g,true);
})();
// A 600 ms shutter before an ultimate. Use the actual caster, including pinned artwork.
// No external images and no additional audio tracks are required.
let kingImage;
function prepareRoyal(){
 if(!kingImage&&typeof Image!=='undefined'){
  kingImage=new Image();
  kingImage.src=window.WhistleSheets?.cloak||'assets/story/cloak.webp';
 }
 return kingImage;
}
const heralds={
  1107:['#821937','#ffa750',.34,.34],
  1235:['#17488a','#86ffff',.70,.32],1236:['#73206e','#edabff',.62,.52],
  1237:['#90152e','#ff6a36',.51,.36],1238:['#513485','#eac4ff',.5,.3],
  1239:['#154494','#ffd25b',.56,.44],1240:['#502184','#dc80ff',.40,.45],
  1241:['#292572','#88daff',.50,.38]
};
function intro(canvas,key,ms,image,king){
 const c=canvas.getContext('2d'),h=round(W*canvas.height/canvas.width),[low,edge,fx,fy]=heralds[key.slice(-4)];
 c.clearRect(0,0,canvas.width,canvas.height);
 if(ms<0||ms>=600)return;
 const t=clamp(ms/600),a=1-(1-clamp(t/.28))**3,z=clamp((t-.73)/.27)**2,k=a*(1-z);
 const y=h*.48,b=min(53,h*.31)*k,offset=(1-a)*105-z*84;
 const {line,star,box,alpha,poly,rnd}=tools(c,W,h);
 const band=x=>y-(x-136)*.135;
 const duet=king?.complete!==false&&(king?.naturalWidth||king?.width)>0;
 const pulse=Math.max(0,1-abs(ms-272)/95);
 c.save();c.scale(canvas.width/W,canvas.height/h);c.imageSmoothingEnabled=false;
 alpha(.86*k,()=>box('#07051c',0,0,W,h));
 for(const d of [-1,1]){
  const n=8+round(k*27);
  for(let i=0;i<n;i++){
   const X=round((rnd(i+d*41)*W+ms*(i%6)*.14)%W);
   const v=band(X)+d*(b+5+rnd(i+15)*.63*h*t);
   line(i%3?low:edge,X,v,X+(i%7+1)*d,v-d);
  }
 }
 c.save();
 c.beginPath();c.moveTo(0,band(0)-b);c.lineTo(W,band(W)-b);c.lineTo(W,band(W)+b);c.lineTo(0,band(0)+b);c.closePath();c.clip();
 box('#0b0c25',0,0,W,h);
 poly(low,[[0,band(0)-b],[236,band(236)-b],[90,band(90)+b],[0,band(0)+b]]);
 for(let i=0;i<100;i++){
  const x=(rnd(i)*381+ms*(.3+1.4*rnd(i+305)))%381-51;
  const v=band(x)+(rnd(151+i)-.5)*120,r=11+72*rnd(143+i);
  line([edge,'#fff3bc',low,low][i%4],x,v,x+r,v-r*.135,i%8?1:2);
 }
 if(image?.width&&image?.height&&image.complete!==false){
  const width=round((image.naturalWidth||image.width)*(2.45+.35*t)),height=round(width*(image.naturalHeight||image.height)/(image.naturalWidth||image.width));
  const left=round((duet?188:138)-width*fx+offset+(t-.5)*31),top=round(y-height*fy+(duet?-6:4));
  c.drawImage(image,left,top,width,height);
  if(t<.45)alpha(.78*(1-clamp(t/.45)),()=>box('#060822',0,0,W,h));
  if(pulse>0){
   const X=round(left+width*fx),Y=round(top+height*fy);
   alpha(.55*pulse,()=>line(edge,X-49,Y+5,X+47,Y-5,2));
   star('#fffad3',X,Y,6*pulse);
  }
 }
 if(duet){
  const edgeX=round(88+(1-clamp(t/.65))*59),u=edgeX+40,v=edgeX-40;
  c.save();c.beginPath();c.moveTo(0,y-90);c.lineTo(u,y-90);c.lineTo(v,y+90);c.lineTo(0,y+90);c.closePath();c.clip();
  c.drawImage(king,256,0,256,144,round(edgeX-185-9*t),round(y-58),245,140);c.restore();
  line('#3a1436',u,y-90,v,y+90,5);line('#ffdf9c',u,y-90,v,y+90,2);
 }
 c.restore();
 for(const d of [-1,1]){
  const v=d*b;
  line(low,0,band(0)+v,W,band(W)+v,5);
  line(edge,0,band(0)+v,W,band(W)+v,2);
  line('#fff6c7',0,band(0)+v+3*d,W,band(W)+v+3*d);
  for(let j=0;j<4;j++){
   const l=d>0?12+j*14:W-12-j*14,V=band(l)+v+d*9;
   if(k>.52)poly(j===0?'#fff5cf':edge,[[l-6,V],[l-1,V-4],[l+6,V-1],[l+1,V+4]]);
  }
  const cx=d>0?W*t:W*(1-t);
  star('#fffceb',cx,band(cx)+v,k*13);
  for(let i=0;i<21;i++){
   const x=W*rnd(i+d*88),Y=band(x)+v+d*rnd(i+9)*h*.28*t;
   star(i%2?edge:'#ffe196',x,Y,k*(1+3*rnd(i+69)));
  }
 }
 c.restore();
}
function draw(canvas,key,ms,opts={}){
 const w=canvas.width,h=canvas.height,c=canvas.getContext('2d'),s=w/W,H=round(h/s);
 c.save();c.scale(s,h/H);
 const norm=p=>({...p,x:p.x/s,y:p.y*H/h,boxW:(p.boxW||w*.18)/s,boxH:(p.boxH||w*.18)*H/h});
 const pts=(opts.pts?.length?opts.pts:[{x:w*.6,y:h*.48}]).map(norm);
 plate(c,W,H,key,norm(opts.src||{x:w*.23,y:h*.73}),pts)(ms,opts.reduced);
 c.restore();
}
function play(field,event,opts,{running,settle,describe,targetNode}){
 const key=opts.royalCall?"fin_signature1107":event.skill||event.id,actor=opts.actor||event.actor,outcomes=event.outcomes||[];
 const desc=describe(key,actor,opts.action||window.BattleData?.ACTIONS?.[key],opts.normalStyle);
 const {duration,beats,base,delay}=timing(key),rect=field.getBoundingClientRect();
 const h=max(100,min(490,round(W*rect.height/rect.width)));
 const locate=unit=>{
  const node=targetNode(field,unit);if(!node)return;
  const r=(node.closest?.('.bf-figure')||node.querySelector?.('.bf-figure')||node).getBoundingClientRect();
  if(r.width&&r.height)return {key:typeof unit==="object"?unit.key:unit,x:(r.left+r.width*.5-rect.left)*W/rect.width,y:(r.top+r.height*.51-rect.top)*h/rect.height,boxW:r.width*W/rect.width,boxH:r.height*h/rect.height};
 };
 const src=locate(event.actor)||locate(actor)||{x:W*.25,y:h*.70,boxW:50,boxH:50};
 const units=opts.targets?.length?opts.targets:event.targets?.length?event.targets:[...new Set(outcomes.map(o=>o.target).filter(x=>x!=null))];
 const pts=(units.length?units:[actor]).map(locate).filter(Boolean);
 for(const p of [src,...pts])p.outcomes=outcomes.filter(o=>o.target===p.key);
 const canvas=document.createElement('canvas');canvas.width=W;canvas.height=h;
 const c=canvas.getContext('2d');
 if(!c||!pts.length||rect.width<2||rect.height<2){settle();return Promise.resolve()}
 // The original 272px cut-in is preserved. Change resolution once, on
 // the first exposure of the action itself. All stage coordinates are logical.
 let paint;
 canvas.className='bf-effect-canvas';canvas.dataset.nova=key;canvas.setAttribute('aria-hidden','true');
 Object.assign(canvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',imageRendering:'pixelated',pointerEvents:'none',zIndex:'3'});
 const reduced=opts.reduced??window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches??false;
 const speed=max(.25,min(6,+opts.speed||1)),span=(reduced?220:duration)/speed;
 const lead=reduced?0:timing(key).lead/speed;
 const stock=reprise[key]&&!reduced&&window.LiveSkillFX?.cueSheet&&window.FX06;
 const sheet=stock?LiveSkillFX.cueSheet(field,{...event,outcomes},FX06.byId(key),pts):null;
 const card=targetNode(field,event.actor)||targetNode(field,actor);
 const portrait=card?.matches?.('img')?card:card?.querySelector?.('img.bf-creature, img');
 const recovery=!sheet&&window.HealingSound?.kind(desc,outcomes,{legacyCleanse:opts.legacyCleanse});
 // Per-target and incidental outcomes inherit the current swing. Never roll damage here.
 let swing=1;
 const groups=outcomes.map(o=>swing=min(beats.length,max(1,Number(o.hitIndex||o.beat)||swing)));
 field.appendChild(canvas);
 return new Promise((resolve,reject)=>{
  let done=false,handle,timeout,stop,call,step=0,exposure=-1,start=performance.now();
  const abort=()=>finish(),hidden=()=>{if(document.hidden)finish()};
  let mark=0;
  function cues(time){
   if(sheet)while(mark<sheet.cues.length&&sheet.cues[mark].at<=time) {
    const {i}=sheet.cues[mark++];opts.onResult?.(i);
   }
  }
  function results(n){
   if(sheet)return;
   if(opts.onResult)groups.forEach((j,i)=>{if(n===j)opts.onResult(i)});
  }
  function finish(error){
   if(done)return;done=true;
   clearTimeout(timeout);cancelAnimationFrame(handle);if(running.get(field)?.finish===finish)running.delete(field);
   document.removeEventListener('visibilitychange',hidden);opts.signal?.removeEventListener('abort',abort);
   canvas.remove();
   try{call?.();stop?.();cues(1);while(step<beats.length)results(++step);settle()}catch(e){reject(e);return}
   if(error)reject(error);else resolve();
  }
  function frame(now){
   if(done)return;
   try{
    if(!field.isConnected||document.hidden)return finish();
    if(now-start<lead){
     const pos=(now-start)*speed,n=-1-floor(pos*.032);
     if(n!==exposure){intro(canvas,key,pos,portrait,opts.royalCall?kingImage:null);exposure=n}
     handle=requestAnimationFrame(frame);return;
    }
    const ms=duration*clamp((now-start-lead)/span);
    if(!started&&(reduced||ms>=delay)){
     started=true;
     if(sheet)stop=sheet.start(speed);
     else if(!reduced&&key==='fin_signature1107'){
      const bus=window.GameSound?.channel?.(),score=window.FX06?.byId(key);
      if(bus&&score&&window.FXSound){
       const locations=pts.map((p,i)=>({...p,outcomes:outcomes.filter(o=>o.target===(units[i]?.key??units[i]))}));
       stop=FXSound.play(bus.context,{c:score,pts:locations,resources:{outcomes},opts:{}},0,speed,bus.output);
      }
     }else if(!reduced&&!recovery&&!['heal','revive'].includes(desc.kind))stop=window.MaterialFoley?.start(desc,base/speed,outcomes);
     opts.onNovaStart?.();
    }
    cues(ms/duration);
    while(!done&&step<beats.length&&ms>=beats[step]){
     if(!step){
      if(recovery)window.HealingSound.play(recovery);
      else if(reduced)stop=window.MaterialFoley?.contact(desc,outcomes);
     }
     results(++step);
     if(!opts.onResult)[opts.onImpact,opts.onFollowup,opts.onThird][step-1]?.();
    }
    if(done)return;
    if(ms>=duration)return finish();
    const n=reduced?0:floor(ms*.032);
    if(n!==exposure){
     if(!paint){
      if(!reduced){canvas.width=W*2;canvas.height=h*2;c.scale(2,2)}
      paint=plate(c,W,h,key,src,pts);
     }
     paint(ms,reduced);exposure=n;
    }
    handle=requestAnimationFrame(frame);
   }catch(e){finish(e)}
  }
  running.set(field,{finish});document.addEventListener('visibilitychange',hidden);opts.signal?.addEventListener('abort',abort,{once:true});
  let started=false;
  timeout=setTimeout(abort,lead+span+500);
  if(opts.royalCall&&!reduced&&speed<=1.5)call=window.WhistlePlayer?.audition('whistle');
  frame(start);
 });
}
return Object.freeze({reprise:key=>Object.hasOwn(reprise,key),has:key=>Object.hasOwn(cuts,key),ids,timing,draw,intro,play,prepareRoyal});
})();
