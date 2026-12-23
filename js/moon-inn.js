/* 星脈の継ぎ手Ⅱ　灯台街ルノの屋外描画。部屋ごとにバッファと描画用の乱数を初期化。 */
window.TownKit=function TownKit(ctx,room){
    'use strict';
    const W=304,H=208;
    const terrain=room.ground||room.tiles, map=(x,y)=>terrain[y>>4]?.[x>>4], state=new Uint32Array(W*H);
    const {abs,floor,round,sqrt,sin,cos,PI,max,min}=Math;
    let seed=room.seed>>>0;
    function rnd(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return floor(seed/4294967296*n);}
    function pick(a){return a[rnd(a.length)]}
    function mix(a,b,f){
      const c=(i)=>round(((a>>i)&255)*(1-f)+((b>>i)&255)*f);
      return c(16)<<16|c(8)<<8|c(0);
    }
    function dot(x,y,c,t=1){
      x=round(x);y=round(y);if(x<0||x>=W||y<0||y>=H)return;
      const i=x+y*W;state[i]=t===1?c:mix(state[i],c,t)
    }
    function bar(x,y,w,h,c,t=1){
      x=round(x);y=round(y);
      for(let j=0;j<h;j++)for(let i=0;i<w;i++)dot(x+i,y+j,c,t)
    }
    function line(x,y,b,d,c,t=1){
      const n=max(abs(x-b),abs(y-d),1);
      for(let i=0;i<=n;i++)dot(x+(b-x)*i/n,y+(d-y)*i/n,c,t)
    }
    function oval(x,y,w,h,c,t=1){
      for(let i=-h;i<=h;i++){
        let r=round(w*sqrt(1-(i/(h+.22))**2));bar(x-r,y+i,2*r+1,1,c,t);
      }
    }
    function glow(x,y,rx,ry,c,t){
      for(let i=-ry;i<=ry;i++)for(let j=-rx;j<=rx;j++){
        const d=(i/ry)**2+(j/rx)**2;
        if(d<1)dot(x+j,y+i,c,t*(1-sqrt(d))**2)
      }
    }
    function shadow(x,y,w,h,len,dy){
      for(let j=-h;j<=dy+h;j++)for(let i=-w;i<=len+w;i++){
        const k=max(0,min(1,(len*i*h*h+dy*j*w*w)/(len*len*h*h+dy*dy*w*w)));
        const r=((i-k*len)/w)**2+((j-k*dy)/h)**2;
        if(r<1.12) dot(x+i,y+j,0x252247,(r>1?.25:.51)-k*.20);
      }
      oval(x,y,w,h-1,0x181c36,.47);
    }
    const ink=0x251d30,navy=0x273048,dark=0x53333a,clay=0xa35636,
      ochre=0xe99b4a,pear=0xffd280,white=0xfff7c5,foam=0x9bd7c5;
    function ground(){
    const isRoad=(x,y)=>['t','+'].includes(map(x,y));
    const grass=[0x4e7351,0x5b7950,0x65824c,0x758a4c,0x85964e];
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const n=sin(x/18+sin(y/7))+sin(y/13-x/11)+.4*(sin(x/3)+sin(y/4));
      dot(x,y,grass[max(0,min(4,round(1.9+n*.78)))]);
    }
    for(let i=0;i<4400;i++){
      let x=rnd(W),y=rnd(H),c=pick([0x2b5941,0x3c6640,0xb0ac4f,0xd2b251]);
      bar(x,y,1+rnd(5),1,c,.39);if(rnd(5)===0){dot(x+1,y-1,c,.65);dot(x+3,y-2,c,.65)}
    }
    for(let j=0;j<27;j++){
      let x=-(j%2)*8-rnd(4),y=j*8;
      while(x<W){
        const width=11+rnd(8),base=pick([0xc79370,0xc59475,0xbe8d71,0xd19e79,0xc69373,0xc39574,0xb78b71,0xc99772]);
        for(let v=0;v<8;v++)for(let u=0;u<width;u++){
          let a=x+u,b=y+v;
          if(a<0||a>=W||b>=H||!isRoad(a,b))continue;
          let color=base;
          if(!u||v===7)color=mix(base,0x644a51,.52);
          else if(!v||u===1)color=mix(base,0xffd387,.56);
          else if(v===6||u===width-1)color=mix(base,0x8d5e54,.24);
          if(rnd(18)===0)color=mix(color,rnd(4)?0x7e5153:0xffda99,.25);
          if(!isRoad(a,b+1)||!isRoad(a-1,b))color=mix(color,0x412e39,.5);
          if(!isRoad(a,b-1)||!isRoad(a+1,b))color=mix(color,0xffcb79,.54);
          dot(a,b,color);
        }
        x+=width;
      }
    }
    for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
      if(isRoad(x,y))continue;
      if(!isRoad(x-1,y)&&!isRoad(x+1,y)&&!isRoad(x,y-1)&&!isRoad(x,y+1))continue;
      if(rnd(3))bar(x-rnd(2),y,2+rnd(3),1,0x435740,.7);
      if(rnd(4)===1)bar(x-1,y-1,2,1,0xb1a54d);
    }
    // Short, irregular patches of edging along the sandstone curb.
    {
      const old=seed;
      for(let y=3;y<H-3;y++)for(let x=3;x<W-3;x++){
        if(isRoad(x,y))continue;
        const above=isRoad(x,y-1),below=isRoad(x,y+1),side=isRoad(x-1,y)||isRoad(x+1,y);
        if(!above&&!below&&!side)continue;
        if(y===192||y<16||x<14||x>=290) continue;

        if(!side) {
          let v=above?y:y-3;
          bar(x,v,1,4,0x74434a);bar(x,v,1,3,0xa26c51);
          if(x%9)bar(x,v,1,1,0xf4b76a);
          if(above)bar(x,v+4,1,1,0x292640,.48)
        }else {
          let u=isRoad(x-1,y)?x:x-3;
          bar(u,y,4,1,0x714244);if(y%9)bar(u,y,3,1,0xbc8459);dot(u,y,0xf0b76b)
        }
        if(!rnd(4)){
          let u=side?x+(isRoad(x-1,y)?3:-3):x,v=above?y+3:below?y-3:y;
          bar(u-2,v,5,2,0x405c38,.85);bar(u-1,v-1,2,1,0x9eaa43);dot(u+1,v-2,0xcbbe55)
        }
      }
      for(let j=0;j<24;j++){
        let u=rnd(290)+8,v=rnd(173)+12;
        if(!isRoad(u,v)||!isRoad(u+3,v+3))continue;
        for(let i=0;i<4;i++){bar(u,v+i,1,1,0x744844,.51);dot(u+1,v+i,0xffcf83,.45);u+=rnd(3)-1}
      }
      seed=old;
    }
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      if(map(x,y)!=='p')continue;
      const v=sin(x/9+sin(y/13))+sin(y/7+x/6)*.45;
      const col=v>.6?0xc19762:v<-.55?0xa27b56:0xb08c60;
      let edge=map(x-1,y)===','||map(x+1,y)===','||map(x,y-1)===','||map(x,y+1)===',';
      dot(x,y,edge?0x7e7548:col,edge?.61:.95);
      if(!rnd(21))bar(x,y,1+rnd(3),1,pick([0x735044,0xffda7d]),.4)
    }
    }
    function compass(x,y){
      for(let v=-24;v<=24;v++)for(let u=-24;u<=24;u++){
        const r=round(sqrt(v*v+u*u));
        if(r>24)continue;
        const col=r===24?0x715044:r===23?0xffce78:r>19?0x396364:r===19?0xf5ba66:r===18?0x79544b:0x526567;
        dot(x+u,y+v,col,r<18?.76:1);
        if(r<18&&r%6===1)dot(x+u,y+v,0x41515b,.5)
      }
      for(let i=0;i<32;i++){
        const a=i*PI/16;
        line(x+21*sin(a),y+21*cos(a),x+(i%4?21:22)*sin(a),y+(i%4?21:22)*cos(a),i%4?0xac9160:0xffda7f)
      }
      for(let i=0;i<4;i++){
        const dx=[0,1,0,-1][i],dy=[1,0,-1,0][i];
        for(let p=1;p<=12;p++){
          const w=round(3*(1-p/12));
          for(let q=-w;q<=w;q++)dot(x+p*(dx+dy)+q*(dx-dy),y+p*(dy-dx)+q*(dy+dx),q<0?0xc68442:0xffd679);
        }
      }
      for(let i=0;i<4;i++){
        const dx=[0,1,0,-1][i],dy=[1,0,-1,0][i];
        for(let p=0;p<=20;p++){
          const w=round(5*(1-p/20)**1.45);
          for(let q=-w;q<=w;q++)dot(x+p*dx+q*dy,y+p*dy-q*dx,q===w||q===-w?0x714541:q<0?0xcd7b3f:0xffd680);
        }
      }
      oval(x,y,4,4,0x643747);oval(x,y,3,3,pear);oval(x,y,2,2,0x305264);bar(x-1,y-1,2,1,0x90bc9a)
    }
    function quay(x,y,w,h){
      bar(x,y,w,h,0x302838);bar(x,y+h,w,3,0x233346,.65);
      for(let v=1;v<h;v+=5)for(let u=0;u<w;u+=8){
        const c=pick([0x6c5452,0x805d53,0x574552,0x594555]);
        bar(x+u,y+v,7,4,c);bar(x+u,y+v,6,1,0xcc8557,.55);bar(x+u,y+v+3,8,1,0x41334a,.6)
      }
      for(let i=0;i<w;i+=8){
        bar(x+i,y-3,8,4,0x714651);bar(x+i,y-4,7,3,0xbe8158);bar(x+i,y-4,7,1,0xf4ba6b);
        bar(x+i,y+h+2+rnd(2),4+rnd(5),1,foam,.78);
        bar(x+i+3,y+h+4+rnd(3),2+rnd(3),1,0xa0d6ca,.65);
      }
    }
    function wall(x,y,w){
      bar(x,y,w,13,0x352a3c);
      for(let j=0;j<2;j++)for(let i=0;i<w;i+=8){
        const col=pick([0x815954,0x76525a,0x936757]);
        bar(x+i,y+j*5+3,7,4,col);bar(x+i,y+j*5+3,7,1,0xbf7f5c);
      }
      for(let i=0;i<w;i+=12){
        bar(x+i,y-1,min(12,w-i),4,0x7b5050);bar(x+i,y-2,min(11,w-i),4,0xcd9067);bar(x+i,y-2,min(11,w-i),1,0xf2bd72);
      }
    }
    // Multi-level leaf clusters
    const bush=[0x192b38,0x1f4140,0x2c5b45,0x4a7646,0x75a04d,0xb9ae51,0xe4bd61];
    function leaf(x,y,r,shade=0){
      const h=round(r*.73);
      for(let j=-h;j<=h;j++)for(let i=-r;i<=r;i++){
        const l=(i/r)**2+(j/h)**2;
        if(l>1+rnd(4)*.07)continue;
        const k=1.75-(j/h+i/r*.55)*1.75+shade+rnd(3)*.48;
        dot(x+i,y+j,bush[max(0,min(6,round(k)))])
      }
      for(let i=0;i<r*2;i++){
        const u=rnd(r*2)-r,v=rnd(h*2)-h;
        if((u/r)**2+(v/h)**2>1)continue;
        let k=round(1.6-(v/h+u/r*.62)*1.65+shade+rnd(3));
        bar(x+u,y+v,1+rnd(3),1,bush[max(0,min(6,k))])
      }
    }
    function hedge(x,y,r){
      oval(x,y+3,r+1,round(.58*r),0x182d35,.74);
      leaf(x,y,r,-1);leaf(x-2,y-2,round(.7*r));
    }
    function edge(){
      for(let x=0;x<W;x+=16){
        if(map(x,0)==='#')wall(x,2,16);
        if(map(x,H-1)==='#')wall(x,H-14,16);
      }
      for(let x=0;x<W;x+=6){
        if(map(x,0)==='#' && !(map(152,0)==='+'&&Math.abs(x-152)<15))hedge(x,2+rnd(3),6+rnd(4));
        if(map(x,H-1)==='#' && !(map(152,H-1)==='+'&&Math.abs(x-152)<15))hedge(x,199+rnd(6),6+rnd(4));
      }
      for(let y=4;y<H;y+=6){
        if(map(0,y)==='#' && !(map(0,104)==='+'&&Math.abs(y-104)<15))hedge(5+rnd(4),y,6+rnd(5));
        if(map(W-1,y)==='#'&&!(map(W-1,104)==='+'&&Math.abs(y-104)<15))hedge(295+rnd(5),y,7+rnd(5))
      }
    }
    function flowers(x,y,n,col){
      for(let i=0;i<n;i++){
        const u=x+rnd(26)-13,v=y+rnd(9)-4;
        bar(u-2,v+2,5,1,0x3b5f3b);bar(u,v,1,2,0x2c4b38);
        bar(u-1,v-1,3,1,0xb75242);bar(u-1,v-2,2,1,col);dot(u+1,v-1,pear);
        dot(u+2,v+1,0xc7b642);
      }
    }
    function exit(x,y,dx,dy){
      for(let i=-4;i<=4;i++){
        let u=x+dx*(2-abs(i))+dy*i,v=y+dy*(2-abs(i))+dx*i;
        bar(u-1,v-1,3,4,0x693e3b)
      }
      for(let i=-4;i<=4;i++){
        let u=x+dx*(2-abs(i))+dy*i,v=y+dy*(2-abs(i))+dx*i;
        bar(u,v,dx?2:1,dy?2:1,white)
      }
    }
    function exits(){
    for(let y=0;y<13;y++)for(let x=0;x<19;x++)if(terrain[y][x]==='+')exit(16*x+8,16*y+8,x===0?-1:x===18?1:0,y===0?-1:y===12?1:0);
    }
    function slit(x,y,w,h,door=false){
      oval(x,y,w+1,w+1,dark);bar(x-w-1,y,w*2+3,h,dark);
      oval(x,y,w,w,ink);bar(x-w,y,w*2+1,h,ink);
      oval(x,y,w-1,w-1,ochre);bar(x-w+1,y,w*2-1,h-1,door?0x84402c:pear);
      bar(x-w+1,y-1,w*2-1,1,white);bar(x,y-w+1,1,w,clay);
      if(door){
        for(let i=-w+1;i<w;i+=3){bar(x+i,y,1,h-1,dark);bar(x+i+1,y,1,h-2,0xad5b34)}
        for(let j of [0,h-4])bar(x-w,y+j,w*2+1,1,ink);
        bar(x+w-3,y+floor(h/2),2,2,pear);dot(x+w-2,y+floor(h/2),white)
      }else{
        bar(x-w+1,y+2,w*2-1,1,clay);bar(x,y,1,h-1,clay);glow(x,y,9,9,0xff9e37,.46)
      }
    }
    // Overlapping rows of fired clay tiles
    function roof(x,y,w,h,flair=7){
      const colors=[0xb74c32,0xc35434,0xcf5f37,0xac4636,0xb65239,0xdb6936];
      for(let j=0;j<h;j++){
        const r=w-round(flair*(1-j/h)),v=j%4;
        bar(x-r-1,y+j,2*r+3,1,ink);
        for(let i=-r;i<=r;i++){
          const n=i+48+(floor(j/4)%2)*2,m=n%5;
          let c=colors[(floor(n/5)*13+floor(j/4)*7+floor(n/15)*3)%colors.length];
          if(v===0)c=0x742e34;else if(!m)c=0x81303a;else if(m===1)c=0xeb8946;else if(v===3)c=mix(c,dark,.32);
          if(i< -r+3)c=i===-r?0x813441:0xffaf58;
          else if(i>r-6)c=mix(c,0x351936,.38);
          dot(x+i,y+j,c)
        }
      }
      bar(x-w-1,y+h,w*2+3,3,ink);bar(x-w,y+h,2*w+1,1,clay);
      bar(x-w+flair-2,y-1,(w-flair)*2+5,3,dark);bar(x-w+flair-2,y-1,(w-flair)*2+4,1,0xffbb64)
    }
    function villa(x,y){
      // chimney and facade
      bar(x+15,y-74,10,25,ink);bar(x+16,y-73,8,20,0x95504b);bar(x+16,y-72,5,20,0xf0a055);
      for(let i=0;i<4;i++)bar(x+16+(i%2)*2,y-70+4*i,3,2,0xb05035);
      bar(x+14,y-74,12,4,ink);bar(x+15,y-73,10,2,0xf9984e);
      bar(x-35,y-36,71,34,ink);bar(x-33,y-33,67,30,0xc98050);
      bar(x-32,y-30,56,25,0xf4b963);bar(x-31,y-28,51,22,0xf9cc83);
      for(let i=0;i<39;i++)bar(x-31+rnd(60),y-28+rnd(22),3,2,clay,.28);
      for(let i=0;i<10;i++){
        bar(x-34+i*7,y-8,6,5,0x875052);bar(x-34+i*7,y-8,6,2,0xb87455);
      }
      for(const d of [-1,1]){
        const u=x+22*d;
        for(let z of [10,32]){
          bar(x+d*z-1,y-30,3,22,dark);bar(x+d*z-1,y-27,1,18,clay)
        }
        for(let z of [-9,6]){
          bar(u+z,y-21,4,10,navy);bar(u+z,y-20,3,8,0x396567);
          for(let j=0;j<4;j++)bar(u+z,y-19+j*2,3,1,0x32505d)
        }
        slit(u,y-19,5,8);
        bar(u-7,y-12,15,4,dark);bar(u-6,y-11,13,2,clay);
        for(let i=0;i<6;i++){bar(u-6+i*2,y-13+rnd(2),3,2,0x456035);bar(u-6+i*2,y-14+rnd(2),2,1,pick([0xde563a,0xff9956,0xffdb79]))}
      }
      slit(x,y-18,7,14,true);bar(x-9,y-5,19,5,dark);bar(x-9,y-5,18,2,0xf5b26c);bar(x-10,y-2,21,1,0xffce76);
      bar(x-34,y-34,69,8,0x492033,.54);
      roof(x,y-62,38,29);
      // Raised dormer, timber frame
      for(let i=0;i<13;i++){
        bar(x-i,y-57+i,2*i+1,1,dark);if(i>2)bar(x-i+2,y-57+i,2*i-3,1,0xf4ac67)
      }
      bar(x-12,y-45,25,13,dark);bar(x-10,y-46,21,12,0xf3b769);
      for(let d of [-1,1]){
        for(let i=0;i<5;i++)line(x,y-61+i,x+d*16,y-45+i,ink);
        line(x,y-60,x+d*16,y-44,d===1?0xc75538:0xffac56);
        line(x,y-59,x+d*16,y-43,clay);
        bar(x+d*9,y-46,2,12,dark)
      }
      slit(x,y-43,5,7);
      bar(x-12,y-34,25,2,dark);bar(x-10,y-34,21,1,ochre)
    }
    function lamp(x,y){
      bar(x-1,y-23,3,21,ink);bar(x-1,y-18,1,12,0xb8764a);bar(x-2,y-6,5,4,navy);
      bar(x-4,y-3,9,3,ink);bar(x-3,y-3,7,1,0xab7755);
      bar(x-4,y-27,9,11,ink);bar(x-3,y-26,7,8,ochre);bar(x-2,y-25,5,6,white);
      bar(x,y-32,1,5,ink);dot(x,y-32,pear);
      for(let i=0;i<4;i++)bar(x-i-1,y-30+i,2*i+3,1,navy);
      bar(x-5,y-27,11,1,0xb08552);bar(x-5,y-26,11,1,ink);
      glow(x,y-22,15,16,0xff9629,.62)
    }
    function well(x,y){
      oval(x,y-6,16,6,ink);bar(x-16,y-10,33,6,ink);
      for(let i=-3;i<=3;i++){
        const u=x+i*4,v=y-6-round(i*i*.4);
        bar(u-2,v,4,5,i<1?0xac6d55:0x663b48);bar(u-2,v,4,1,0xf1b166)
      }
      oval(x,y-11,16,5,0xb66950);oval(x,y-12,16,5,0xf1b26f);oval(x,y-12,13,4,ink);
      oval(x,y-11,11,2,0x24475d);bar(x-5,y-11,10,1,0x408e97);
      for(let d of [-1,1]){
        bar(x+14*d-2,y-26,4,19,ink);bar(x+14*d-1,y-25,2,17,0xa45536);bar(x+14*d-1,y-22,1,14,0xde8b44)
      }
      bar(x-15,y-20,31,2,dark);bar(x-10,y-20,21,1,clay);bar(x+1,y-20,1,9,0xbe8446);bar(x-2,y-21,5,4,0xc38446);
      roof(x,y-32,19,9)
    }
    function tree(x,y){
      for(let k=0;k<8;k++)line(x-3+k,y-26,x+(k-4)*2,y-2,k<2?0x9a5636:0x482933);
      for(let d of [-1,1]){
        for(let i=0;i<3;i++)line(x-i,y-11,x+13*d,y-24+i,i===0?0x322030:0x6e3b31)
      }
      for(let a of [[-10,-24,10,-1],[9,-23,11,-2],[1,-21,10,-2],[-15,-31,9,0],[13,-31,11,-1],[5,-30,8,0],[-5,-27,8,-1],[5,-38,10,-1],[-6,-38,10,0],[-14,-36,7,0],[0,-44,8,1],[-7,-32,6,0]])leaf(x+a[0],y+a[1],a[2],a[3]);
    }
    function sign(x,y){
      bar(x-2,y-10,5,10,ink);bar(x-1,y-9,3,8,clay);bar(x-1,y-5,1,4,ochre);
      bar(x-8,y-15,16,11,ink);bar(x-7,y-14,14,8,clay);bar(x-7,y-14,14,6,0xf3b663);
      bar(x-7,y-14,14,1,pear);bar(x-4,y-12,8,1,dark);bar(x-4,y-10,5,1,dark);dot(x+3,y-10,dark);dot(x-6,y-11,dark);dot(x+5,y-11,dark);bar(x-6,y-7,9,1,0x873f33);bar(x-2,y-17,4,2,dark);bar(x-1,y-17,2,1,pear)
    }
    function finish(grade=true){
    // Cast a cool wash over the far edge. Preserve lamp cores.
    const out=ctx.createImageData(W,H);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const i=x+y*W,edge=min(x,W-x,y,H-y),s=state[i];
      const col=!grade?s:mix(mix(s,0xffbd64,min(.17,max(0,1-(x+1.7*abs(y-75))/174)*.16)),0x131939,.11*x/W+max(0,1-edge/31)*.23);
      out.data[i*4]=col>>16;out.data[i*4+1]=(col>>8)&255;out.data[i*4+2]=col&255;out.data[i*4+3]=255;
    }
    ctx.putImageData(out,0,0)
    }
    return {W,H,dot,bar,line,oval,glow,shadow,mix,rnd,pick,leaf,tree,flowers,lamp,hedge,sign,roof,slit,wall,quay,compass,villa,well,ink,navy,dark,clay,ochre,pear,white,foam,state,map,ground,edge,exits,exit,finish}
};

/* 星脈の継ぎ手Ⅱ • 灯台広場 / グラフィック試作
 * 描画専用。元の固定地図の地面・配置を参照し、ゲームの乱数や状態に触れない。 */
window.RMLuno=(()=>{
  'use strict';
  const W=304,H=208;
  function draw(ctx,room){
    if(!room || room.key!=='square' || room.w*16!==W || room.h*16!==H) throw Error('灯台広場専用の描画です');
    const terrain=room.ground||room.tiles, map=(x,y)=>terrain[y>>4]?.[x>>4], state=new Uint32Array(W*H);
    const {abs,floor,round,sqrt,sin,cos,PI,max,min}=Math;
    let seed=room.seed>>>0;
    function rnd(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return floor(seed/4294967296*n);}
    function pick(a){return a[rnd(a.length)]}
    function mix(a,b,f){
      const c=(i)=>round(((a>>i)&255)*(1-f)+((b>>i)&255)*f);
      return c(16)<<16|c(8)<<8|c(0);
    }
    function dot(x,y,c,t=1){
      x=round(x);y=round(y);if(x<0||x>=W||y<0||y>=H)return;
      const i=x+y*W;state[i]=t===1?c:mix(state[i],c,t)
    }
    function bar(x,y,w,h,c,t=1){
      x=round(x);y=round(y);
      for(let j=0;j<h;j++)for(let i=0;i<w;i++)dot(x+i,y+j,c,t)
    }
    function line(x,y,b,d,c,t=1){
      const n=max(abs(x-b),abs(y-d),1);
      for(let i=0;i<=n;i++)dot(x+(b-x)*i/n,y+(d-y)*i/n,c,t)
    }
    function oval(x,y,w,h,c,t=1){
      for(let i=-h;i<=h;i++){
        let r=round(w*sqrt(1-(i/(h+.22))**2));bar(x-r,y+i,2*r+1,1,c,t);
      }
    }
    function glow(x,y,rx,ry,c,t){
      for(let i=-ry;i<=ry;i++)for(let j=-rx;j<=rx;j++){
        const d=(i/ry)**2+(j/rx)**2;
        if(d<1)dot(x+j,y+i,c,t*(1-sqrt(d))**2)
      }
    }
    function shadow(x,y,w,h,len,dy){
      for(let j=-h;j<=dy+h;j++)for(let i=-w;i<=len+w;i++){
        const k=max(0,min(1,(len*i*h*h+dy*j*w*w)/(len*len*h*h+dy*dy*w*w)));
        const r=((i-k*len)/w)**2+((j-k*dy)/h)**2;
        if(r<1.12) dot(x+i,y+j,0x252247,(r>1?.25:.51)-k*.20);
      }
      oval(x,y,w,h-1,0x181c36,.47);
    }
    const ink=0x251d30,navy=0x273048,dark=0x53333a,clay=0xa35636,
      ochre=0xe99b4a,pear=0xffd280,white=0xfff7c5,foam=0x9bd7c5;
    // Ground mosaic. Routes stay warm and quiet for player and object readability.
    const isRoad=(x,y)=>['t','.','+'].includes(map(x,y))&&(map(x,y)!=='.'||x>111&&x<192&&y>127);
    const grass=[0x4e7351,0x5b7950,0x65824c,0x758a4c,0x85964e];
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const n=sin(x/18+sin(y/7))+sin(y/13-x/11)+.4*(sin(x/3)+sin(y/4));
      dot(x,y,grass[max(0,min(4,round(1.9+n*.78)))]);
    }
    for(let i=0;i<4400;i++){
      let x=rnd(W),y=rnd(H),c=pick([0x2b5941,0x3c6640,0xb0ac4f,0xd2b251]);
      bar(x,y,1+rnd(5),1,c,.39);if(rnd(5)===0){dot(x+1,y-1,c,.65);dot(x+3,y-2,c,.65)}
    }
    for(let j=0;j<27;j++){
      let x=-(j%2)*8-rnd(4),y=j*8;
      while(x<W){
        const width=11+rnd(8),base=pick([0xc79370,0xc59475,0xbe8d71,0xd19e79,0xc69373,0xc39574,0xb78b71,0xc99772]);
        for(let v=0;v<8;v++)for(let u=0;u<width;u++){
          let a=x+u,b=y+v;
          if(a<0||a>=W||b>=H||!isRoad(a,b))continue;
          let color=base;
          if(!u||v===7)color=mix(base,0x644a51,.52);
          else if(!v||u===1)color=mix(base,0xffd387,.56);
          else if(v===6||u===width-1)color=mix(base,0x8d5e54,.24);
          if(rnd(18)===0)color=mix(color,rnd(4)?0x7e5153:0xffda99,.25);
          if(!isRoad(a,b+1)||!isRoad(a-1,b))color=mix(color,0x412e39,.5);
          if(!isRoad(a,b-1)||!isRoad(a+1,b))color=mix(color,0xffcb79,.54);
          dot(a,b,color);
        }
        x+=width;
      }
    }
    for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
      if(isRoad(x,y))continue;
      if(!isRoad(x-1,y)&&!isRoad(x+1,y)&&!isRoad(x,y-1)&&!isRoad(x,y+1))continue;
      if(rnd(3))bar(x-rnd(2),y,2+rnd(3),1,0x435740,.7);
      if(rnd(4)===1)bar(x-1,y-1,2,1,0xb1a54d);
    }
    // Short, irregular patches of edging along the sandstone curb.
    {
      const old=seed;
      for(let y=3;y<H-3;y++)for(let x=3;x<W-3;x++){
        if(isRoad(x,y))continue;
        const above=isRoad(x,y-1),below=isRoad(x,y+1),side=isRoad(x-1,y)||isRoad(x+1,y);
        if(!above&&!below&&!side)continue;
        if(y===192||y<16||x<14||x>=290) continue;

        if(!side) {
          let v=above?y:y-3;
          bar(x,v,1,4,0x74434a);bar(x,v,1,3,0xa26c51);
          if(x%9)bar(x,v,1,1,0xf4b76a);
          if(above)bar(x,v+4,1,1,0x292640,.48)
        }else {
          let u=isRoad(x-1,y)?x:x-3;
          bar(u,y,4,1,0x714244);if(y%9)bar(u,y,3,1,0xbc8459);dot(u,y,0xf0b76b)
        }
        if(!rnd(4)){
          let u=side?x+(isRoad(x-1,y)?3:-3):x,v=above?y+3:below?y-3:y;
          bar(u-2,v,5,2,0x405c38,.85);bar(u-1,v-1,2,1,0x9eaa43);dot(u+1,v-2,0xcbbe55)
        }
      }
      for(let j=0;j<24;j++){
        let u=rnd(290)+8,v=rnd(173)+12;
        if(!isRoad(u,v)||!isRoad(u+3,v+3))continue;
        for(let i=0;i<4;i++){bar(u,v+i,1,1,0x744844,.51);dot(u+1,v+i,0xffcf83,.45);u+=rnd(3)-1}
      }
      seed=old;
    }
    // Inlaid star compass
    function compass(x,y){
      for(let v=-24;v<=24;v++)for(let u=-24;u<=24;u++){
        const r=round(sqrt(v*v+u*u));
        if(r>24)continue;
        const col=r===24?0x715044:r===23?0xffce78:r>19?0x396364:r===19?0xf5ba66:r===18?0x79544b:0x526567;
        dot(x+u,y+v,col,r<18?.76:1);
        if(r<18&&r%6===1)dot(x+u,y+v,0x41515b,.5)
      }
      for(let i=0;i<32;i++){
        const a=i*PI/16;
        line(x+21*sin(a),y+21*cos(a),x+(i%4?21:22)*sin(a),y+(i%4?21:22)*cos(a),i%4?0xac9160:0xffda7f)
      }
      for(let i=0;i<4;i++){
        const dx=[0,1,0,-1][i],dy=[1,0,-1,0][i];
        for(let p=1;p<=12;p++){
          const w=round(3*(1-p/12));
          for(let q=-w;q<=w;q++)dot(x+p*(dx+dy)+q*(dx-dy),y+p*(dy-dx)+q*(dy+dx),q<0?0xc68442:0xffd679);
        }
      }
      for(let i=0;i<4;i++){
        const dx=[0,1,0,-1][i],dy=[1,0,-1,0][i];
        for(let p=0;p<=20;p++){
          const w=round(5*(1-p/20)**1.45);
          for(let q=-w;q<=w;q++)dot(x+p*dx+q*dy,y+p*dy-q*dx,q===w||q===-w?0x714541:q<0?0xcd7b3f:0xffd680);
        }
      }
      oval(x,y,4,4,0x643747);oval(x,y,3,3,pear);oval(x,y,2,2,0x305264);bar(x-1,y-1,2,1,0x90bc9a)
    }
    compass(152,104);
    // Sea, quay and the last bands of sunset reflected at low tide.
    for(let y=160;y<H;y++){
      for(let x=0;x<112;x++)if(map(x,y)==='~'){
        dot(x,y,mix(0x288589,0x193d63,(y-160)/58));
      }
      for(let i=0;i<20;i++){
        let x=rnd(112);if(map(x+5,y)!=='~')continue;
        bar(x,y,1+rnd(5),1,pick([0x3a9e9e,0x244e68,0x23627b,0x7db7aa]),.62)
      }
      const x=16+rnd(18)-rnd(17);
      if(y%2&&y>165)bar(x,y,2+rnd(10),1,pick([0xfcae5a,0xeda675,0xffde84]),.54)
    }
    function quay(x,y,w,h){
      bar(x,y,w,h,0x302838);bar(x,y+h,w,3,0x233346,.65);
      for(let v=1;v<h;v+=5)for(let u=0;u<w;u+=8){
        const c=pick([0x6c5452,0x805d53,0x574552,0x594555]);
        bar(x+u,y+v,7,4,c);bar(x+u,y+v,6,1,0xcc8557,.55);bar(x+u,y+v+3,8,1,0x41334a,.6)
      }
      for(let i=0;i<w;i+=8){
        bar(x+i,y-3,8,4,0x714651);bar(x+i,y-4,7,3,0xbe8158);bar(x+i,y-4,7,1,0xf4ba6b);
        bar(x+i,y+h+2+rnd(2),4+rnd(5),1,foam,.78);
        bar(x+i+3,y+h+4+rnd(3),2+rnd(3),1,0xa0d6ca,.65);
      }
    }
    quay(0,160,48,11);quay(40,171,8,11);quay(48,176,32,11);quay(72,187,8,11);quay(80,192,32,11);
    // Low walls. All decoration stays on original impassable tiles.
    function wall(x,y,w){
      bar(x,y,w,13,0x352a3c);
      for(let j=0;j<2;j++)for(let i=0;i<w;i+=8){
        const col=pick([0x815954,0x76525a,0x936757]);
        bar(x+i,y+j*5+3,7,4,col);bar(x+i,y+j*5+3,7,1,0xbf7f5c);
      }
      for(let i=0;i<w;i+=12){
        bar(x+i,y-1,min(12,w-i),4,0x7b5050);bar(x+i,y-2,min(11,w-i),4,0xcd9067);bar(x+i,y-2,min(11,w-i),1,0xf2bd72);
      }
    }
    wall(0,2,144);wall(160,2,144);wall(112,194,192);
    // Multi-level leaf clusters
    const bush=[0x192b38,0x1f4140,0x2c5b45,0x4a7646,0x75a04d,0xb9ae51,0xe4bd61];
    function leaf(x,y,r,shade=0){
      const h=round(r*.73);
      for(let j=-h;j<=h;j++)for(let i=-r;i<=r;i++){
        const l=(i/r)**2+(j/h)**2;
        if(l>1+rnd(4)*.07)continue;
        const k=1.75-(j/h+i/r*.55)*1.75+shade+rnd(3)*.48;
        dot(x+i,y+j,bush[max(0,min(6,round(k)))])
      }
      for(let i=0;i<r*2;i++){
        const u=rnd(r*2)-r,v=rnd(h*2)-h;
        if((u/r)**2+(v/h)**2>1)continue;
        let k=round(1.6-(v/h+u/r*.62)*1.65+shade+rnd(3));
        bar(x+u,y+v,1+rnd(3),1,bush[max(0,min(6,k))])
      }
    }
    function hedge(x,y,r){
      oval(x,y+3,r+1,round(.58*r),0x182d35,.74);
      leaf(x,y,r,-1);leaf(x-2,y-2,round(.7*r));
    }
    for(let x=0;x<W;x+=6){
      if(x<136||x>165)hedge(x,2+rnd(3),6+rnd(4));
      if(x>114)hedge(x,198+rnd(8),6+rnd(4))
    }
    for(let y=6;y<205;y+=6){
      if(y>90&&y<117)continue;
      if(y<152)hedge(5+rnd(4),y,6+rnd(5));
      hedge(295+rnd(5),y,7+rnd(5))
    }
    function flowers(x,y,n,col){
      for(let i=0;i<n;i++){
        const u=x+rnd(26)-13,v=y+rnd(9)-4;
        bar(u-2,v+2,5,1,0x3b5f3b);bar(u,v,1,2,0x2c4b38);
        bar(u-1,v-1,3,1,0xb75242);bar(u-1,v-2,2,1,col);dot(u+1,v-1,pear);
        dot(u+2,v+1,0xc7b642);
      }
    }
    function exit(x,y,dx,dy){
      for(let i=-4;i<=4;i++){
        let u=x+dx*(2-abs(i))+dy*i,v=y+dy*(2-abs(i))+dx*i;
        bar(u-1,v-1,3,4,0x693e3b)
      }
      for(let i=-4;i<=4;i++){
        let u=x+dx*(2-abs(i))+dy*i,v=y+dy*(2-abs(i))+dx*i;
        bar(u,v,dx?2:1,dy?2:1,white)
      }
    }
    for(let y=0;y<13;y++)for(let x=0;x<19;x++)if(terrain[y][x]==='+')exit(16*x+8,16*y+8,x===0?-1:x===18?1:0,y===0?-1:0);
    function slit(x,y,w,h,door=false){
      oval(x,y,w+1,w+1,dark);bar(x-w-1,y,w*2+3,h,dark);
      oval(x,y,w,w,ink);bar(x-w,y,w*2+1,h,ink);
      oval(x,y,w-1,w-1,ochre);bar(x-w+1,y,w*2-1,h-1,door?0x84402c:pear);
      bar(x-w+1,y-1,w*2-1,1,white);bar(x,y-w+1,1,w,clay);
      if(door){
        for(let i=-w+1;i<w;i+=3){bar(x+i,y,1,h-1,dark);bar(x+i+1,y,1,h-2,0xad5b34)}
        for(let j of [0,h-4])bar(x-w,y+j,w*2+1,1,ink);
        bar(x+w-3,y+floor(h/2),2,2,pear);dot(x+w-2,y+floor(h/2),white)
      }else{
        bar(x-w+1,y+2,w*2-1,1,clay);bar(x,y,1,h-1,clay);glow(x,y,9,9,0xff9e37,.46)
      }
    }
    function steeple(x,y){
      // Flared stone base. East face stays violet in the evening.
      for(let i=-54;i<=-5;i++){
        const w=13+round((i+54)*.22);
        const band=(i>=-41&&i<=-35)||(i>=-23&&i<=-18);
        const p=band?[0x549ea0,0x3f8490,0x306579,0x284358,0x1e3045]:[0xffe6a7,0xfad08b,0xe2a069,0xb36b52,0x73404a];
        bar(x-w-1,y+i,w*2+3,1,ink);
        for(let k=-w;k<=w;k++){
          const a=k/w;
          let z=a<-.65?0:a<-.12?1:a<.28?2:a<.65?3:4;
          let color=p[z];
          const row=(i+54)%4,bn=(k+30+floor((i+54)/4)%2*4)%8;
          if(!row||!bn)color=mix(color,ink,.12);
          if(bn===1&&row===1)color=mix(color,white,.24);
          if(rnd(13)===1)color=mix(color,dark,.28);
          if(i<-48)color=mix(color,ink,.57);
          if(k===-w)color=pear;
          dot(x+k,y+i,color);
        }
      }
      for(const i of [-44,-27]){slit(x,y+i,2,3);bar(x-3,y+i+3,7,1,0x522937);bar(x-3,y+i+3,5,1,0xffb95f)}
      for(let k=-2;k<=2;k++){
        let u=x+k*9;
        bar(u-4,y-10,9,7,0x774954);bar(u-4,y-10,8,4,k<0?0xb97a52:0x925955);
        bar(u-4,y-10,8,1,k<0?pear:0xd69253);bar(u-3,y-5,7,1,0xab6a53);
      }
      bar(x-26,y-5,53,4,ink);bar(x-25,y-5,51,2,0x945954);bar(x-25,y-5,36,1,0xf9bc6d);
      slit(x,y-14,6,11,true);
      for(let i=0;i<3;i++){
        bar(x-8-i,y-6+i*2,17+2*i,2,0x613942);bar(x-8-i,y-6+i*2,16+2*i,1,0xffbd73);
      }
      // Balcony with braces, iron railing and brass studs
      for(let d of [-1,1]){
        for(let i=0;i<3;i++)line(x+d*12,y-44-i,x+d*17,y-51-i,ink)
      }
      bar(x-21,y-55,43,4,ink);bar(x-20,y-54,41,1,clay);bar(x-20,y-55,35,1,pear);
      bar(x-14,y-71,29,15,ink);bar(x-12,y-70,25,14,0xff983b);
      bar(x-12,y-68,25,9,pear);bar(x-10,y-66,21,5,white);
      for(const dx of [-12,-6,6,12]){
        bar(x+dx,y-70,2,14,dark);bar(x+dx,y-67,1,11,ochre)
      }
      for(let i=-20;i<21;i+=4){
        bar(x+i,y-61,1,6,ink);dot(x+i,y-62,ochre);
      }
      bar(x-21,y-60,43,1,ink);
      // Copper conical roof
      for(let i=0;i<=11;i++){
        const w=floor(1+i*1.55);
        bar(x-w,y-82+i,w*2+1,1,ink);bar(x-w+2,y-82+i,w*2-3,1,0x274057);
        bar(x-w+2,y-82+i,w,1,0x3f7c84);
        bar(x-w+2,y-82+i,round(w*.45),1,0x6cac98)
      }
      for(let i of [-12,-4,5,12])line(x,y-82,x+i,y-72,i<0?0xb8c995:0x1d2c42);
      bar(x-18,y-71,37,3,ink);bar(x-18,y-71,37,1,0xa76b42);
      bar(x-17,y-71,20,1,pear);
      bar(x,y-93,1,12,ink);bar(x-1,y-93,3,3,ochre);dot(x,y-93,white);
      for(let i=0;i<12;i++){
        const v=y-90+round(sin(i*.5));
        bar(x-1-i,v,1,i<8?5:3,0x923237);bar(x-1-i,v,1,i<8?3:2,0xe85332);dot(x-1-i,v,pear)
      }
      glow(x,y-64,39,27,0xff9f29,.55);glow(x,y-64,14,10,0xffef98,.81);bar(x-4,y-65,9,3,white);bar(x-1,y-67,3,7,white);for(let s of [-6,6])bar(x+s,y-68,1,11,dark,.65);
    }
    // Overlapping rows of fired clay tiles
    function roof(x,y,w,h,flair=7){
      const colors=[0xb74c32,0xc35434,0xcf5f37,0xac4636,0xb65239,0xdb6936];
      for(let j=0;j<h;j++){
        const r=w-round(flair*(1-j/h)),v=j%4;
        bar(x-r-1,y+j,2*r+3,1,ink);
        for(let i=-r;i<=r;i++){
          const n=i+48+(floor(j/4)%2)*2,m=n%5;
          let c=colors[(floor(n/5)*13+floor(j/4)*7+floor(n/15)*3)%colors.length];
          if(v===0)c=0x742e34;else if(!m)c=0x81303a;else if(m===1)c=0xeb8946;else if(v===3)c=mix(c,dark,.32);
          if(i< -r+3)c=i===-r?0x813441:0xffaf58;
          else if(i>r-6)c=mix(c,0x351936,.38);
          dot(x+i,y+j,c)
        }
      }
      bar(x-w-1,y+h,w*2+3,3,ink);bar(x-w,y+h,2*w+1,1,clay);
      bar(x-w+flair-2,y-1,(w-flair)*2+5,3,dark);bar(x-w+flair-2,y-1,(w-flair)*2+4,1,0xffbb64)
    }
    function villa(x,y){
      // chimney and facade
      bar(x+15,y-74,10,25,ink);bar(x+16,y-73,8,20,0x95504b);bar(x+16,y-72,5,20,0xf0a055);
      for(let i=0;i<4;i++)bar(x+16+(i%2)*2,y-70+4*i,3,2,0xb05035);
      bar(x+14,y-74,12,4,ink);bar(x+15,y-73,10,2,0xf9984e);
      bar(x-35,y-36,71,34,ink);bar(x-33,y-33,67,30,0xc98050);
      bar(x-32,y-30,56,25,0xf4b963);bar(x-31,y-28,51,22,0xf9cc83);
      for(let i=0;i<39;i++)bar(x-31+rnd(60),y-28+rnd(22),3,2,clay,.28);
      for(let i=0;i<10;i++){
        bar(x-34+i*7,y-8,6,5,0x875052);bar(x-34+i*7,y-8,6,2,0xb87455);
      }
      for(const d of [-1,1]){
        const u=x+22*d;
        for(let z of [10,32]){
          bar(x+d*z-1,y-30,3,22,dark);bar(x+d*z-1,y-27,1,18,clay)
        }
        for(let z of [-9,6]){
          bar(u+z,y-21,4,10,navy);bar(u+z,y-20,3,8,0x396567);
          for(let j=0;j<4;j++)bar(u+z,y-19+j*2,3,1,0x32505d)
        }
        slit(u,y-19,5,8);
        bar(u-7,y-12,15,4,dark);bar(u-6,y-11,13,2,clay);
        for(let i=0;i<6;i++){bar(u-6+i*2,y-13+rnd(2),3,2,0x456035);bar(u-6+i*2,y-14+rnd(2),2,1,pick([0xde563a,0xff9956,0xffdb79]))}
      }
      slit(x,y-18,7,14,true);bar(x-9,y-5,19,5,dark);bar(x-9,y-5,18,2,0xf5b26c);bar(x-10,y-2,21,1,0xffce76);
      bar(x-34,y-34,69,8,0x492033,.54);
      roof(x,y-62,38,29);
      // Raised dormer, timber frame
      for(let i=0;i<13;i++){
        bar(x-i,y-57+i,2*i+1,1,dark);if(i>2)bar(x-i+2,y-57+i,2*i-3,1,0xf4ac67)
      }
      bar(x-12,y-45,25,13,dark);bar(x-10,y-46,21,12,0xf3b769);
      for(let d of [-1,1]){
        for(let i=0;i<5;i++)line(x,y-61+i,x+d*16,y-45+i,ink);
        line(x,y-60,x+d*16,y-44,d===1?0xc75538:0xffac56);
        line(x,y-59,x+d*16,y-43,clay);
        bar(x+d*9,y-46,2,12,dark)
      }
      slit(x,y-43,5,7);
      bar(x-12,y-34,25,2,dark);bar(x-10,y-34,21,1,ochre)
    }
    function lamp(x,y){
      bar(x-1,y-23,3,21,ink);bar(x-1,y-18,1,12,0xb8764a);bar(x-2,y-6,5,4,navy);
      bar(x-4,y-3,9,3,ink);bar(x-3,y-3,7,1,0xab7755);
      bar(x-4,y-27,9,11,ink);bar(x-3,y-26,7,8,ochre);bar(x-2,y-25,5,6,white);
      bar(x,y-32,1,5,ink);dot(x,y-32,pear);
      for(let i=0;i<4;i++)bar(x-i-1,y-30+i,2*i+3,1,navy);
      bar(x-5,y-27,11,1,0xb08552);bar(x-5,y-26,11,1,ink);
      glow(x,y-22,15,16,0xff9629,.62)
    }
    function well(x,y){
      oval(x,y-6,16,6,ink);bar(x-16,y-10,33,6,ink);
      for(let i=-3;i<=3;i++){
        const u=x+i*4,v=y-6-round(i*i*.4);
        bar(u-2,v,4,5,i<1?0xac6d55:0x663b48);bar(u-2,v,4,1,0xf1b166)
      }
      oval(x,y-11,16,5,0xb66950);oval(x,y-12,16,5,0xf1b26f);oval(x,y-12,13,4,ink);
      oval(x,y-11,11,2,0x24475d);bar(x-5,y-11,10,1,0x408e97);
      for(let d of [-1,1]){
        bar(x+14*d-2,y-26,4,19,ink);bar(x+14*d-1,y-25,2,17,0xa45536);bar(x+14*d-1,y-22,1,14,0xde8b44)
      }
      bar(x-15,y-20,31,2,dark);bar(x-10,y-20,21,1,clay);bar(x+1,y-20,1,9,0xbe8446);bar(x-2,y-21,5,4,0xc38446);
      roof(x,y-32,19,9)
    }
    function tree(x,y){
      for(let k=0;k<8;k++)line(x-3+k,y-26,x+(k-4)*2,y-2,k<2?0x9a5636:0x482933);
      for(let d of [-1,1]){
        for(let i=0;i<3;i++)line(x-i,y-11,x+13*d,y-24+i,i===0?0x322030:0x6e3b31)
      }
      for(let a of [[-10,-24,10,-1],[9,-23,11,-2],[1,-21,10,-2],[-15,-31,9,0],[13,-31,11,-1],[5,-30,8,0],[-5,-27,8,-1],[5,-38,10,-1],[-6,-38,10,0],[-14,-36,7,0],[0,-44,8,1],[-7,-32,6,0]])leaf(x+a[0],y+a[1],a[2],a[3]);
    }
    function sign(x,y){
      bar(x-2,y-10,5,10,ink);bar(x-1,y-9,3,8,clay);bar(x-1,y-5,1,4,ochre);
      bar(x-8,y-15,16,11,ink);bar(x-7,y-14,14,8,clay);bar(x-7,y-14,14,6,0xf3b663);
      bar(x-7,y-14,14,1,pear);bar(x-4,y-12,8,1,dark);bar(x-4,y-10,5,1,dark);dot(x+3,y-10,dark);dot(x-6,y-11,dark);dot(x+5,y-11,dark);bar(x-6,y-7,9,1,0x873f33);bar(x-2,y-17,4,2,dark);bar(x-1,y-17,2,1,pear)
    }
    const sorted=room.props.map(p=>({p,x:p.x*16+8,y:(p.y+1)*16-1})).sort((a,b)=>a.y-b.y);
    const shadows={tree:[14,5,24,8],lighthouse:[24,5,35,12],house:[36,6,26,11],well:[16,4,15,5],lamp:[4,2,16,4],sign:[3,2,7,2]};
    for(let {p,x,y} of sorted){
      const vals=shadows[p.kind];if(vals)shadow(x,y-3,...vals);
      if(p.kind==='lamp')glow(x,y-2,24,15,0xffb344,.49)
    }
    for(let {p,x,y} of sorted){
      switch(p.kind){
        case 'tree':tree(x,y);break;
        case 'lamp':lamp(x,y);break;
        case 'lighthouse':steeple(x,y);break;
        case 'house':villa(x,y);break;
        case 'well':well(x,y);break;
        case 'flowers':flowers(x+6,y-6,17,p.variant==='pink'?0xff92a0:0xfff9b5);break;
        case 'sign':sign(x,y);break;
      }
    }
    for(const [x,y,r] of [[70,82,6],[77,88,5],[67,89,6],[133,90,6],[200,72,7],[259,74,6],[266,71,7],[241,171,5],[254,172,4],[100,155,4]])hedge(x,y,r);
    for(const [x,y,n] of [[72,91,6],[264,76,6],[246,172,5]])flowers(x,y,n,0xff9755);
    // A few bright petal clusters catch the last sunlight by the low wall.
    for(const [x,y,n] of [[29,33,8],[37,34,5],[33,39,6],[38,39,4],[100,177,4],[202,183,5]]){
      for(let i=0;i<n;i++){
        const u=x+rnd(16)-8,v=y+rnd(8)-4;
        bar(u-1,v+1,4,1,0x355238);bar(u-1,v,3,1,0x688647);dot(u-1,v-1,0xe6ba5f);
        if(!rnd(2))bar(u,v-1,2,1,pick([white,0xfab362,0xff9364]))
      }
    }
    for(let x of [24,43]){
      bar(x,153,4,9,ink);bar(x+1,153,2,8,0x8d553b);bar(x,153,4,2,0xffbf67);
    }
    line(27,155,35,157,0x522c36);line(35,157,43,155,0x522c36);line(27,154,35,156,0xcf8e53);line(35,156,43,154,0xcf8e53)
    for(let i=0;i<16;i++){
      let x=240+rnd(22),y=132+rnd(19);
      bar(x,y,2,1,0x709e47,.6);bar(x+1,y-1,2,1,0xb5b846,.55)
    }
    // Cast a cool wash over the far edge. Preserve lamp cores.
    const out=ctx.createImageData(W,H);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const i=x+y*W,edge=min(x,W-x,y,H-y),s=state[i];
      const col=mix(mix(s,0xffbd64,min(.17,max(0,1-(x+1.7*abs(y-75))/174)*.16)),0x131939,.11*x/W+max(0,1-edge/31)*.23);
      out.data[i*4]=col>>16;out.data[i*4+1]=(col>>8)&255;out.data[i*4+2]=col&255;out.data[i*4+3]=255;
    }
    ctx.putImageData(out,0,0)
  }
  return Object.freeze({draw})
})();

/* 星脈の継ぎ手Ⅱ　職人通り
 * All four storefronts remain centred on their original interaction tile.
 * Roof ridges and cast shadows are cosmetic and leave the four exits intact.
 */
window.RMShops=(()=>{
  'use strict';
  function draw(ctx,room){
    const {dot,bar,line,oval,glow,shadow,mix,rnd,pick,leaf,flowers,lamp,hedge,sign,
      roof,slit,ink,navy,dark,clay,ochre,pear,white,ground,edge,exits,finish}=TownKit(ctx,room);
    const {round,sqrt,sin,cos,PI,abs,floor}=Math;
    const brass=0xd27c3d, brassShade=0x874533, wood=0x86412f, brown=0x64333a, glowGold=0xffe598;
    const glyphs={
      item:[
        '....bbbbo....',
        '....gooog....',
        '...wwwwwww...',
        '....mwwwm....',
        '....m...m....',
        '...mm...mm...',
        '..mw.....wm..',
        '.mwtttttttdm.',
        '.mwqqqtqqqdm.',
        '.mtqwtqqqadm.',
        '.mtqqqqaaddm.',
        '..mqqaaaddm..',
        '...mddddd....'
      ],
      weapon:[
        '..........ww.',
        '.........wwm.',
        '........wwmm.',
        '.......wwmm..',
        '......wwmm...',
        '..g..wwmm....',
        '..wgwwmm.....',
        '...wgmm......',
        '....og.......',
        '...rogg......',
        '..ro..ow.....',
        '.go..........',
        '.wg..........'
      ],
      ranch:[
        '.............',
        '....gg.ww....',
        '...gww.wwg...',
        '...gww.wwg...',
        '.gg.g...g.gg.',
        'gwg.......gwg',
        'gww..www..wwg',
        '.gg.gwwwg.gg.',
        '...gwwwwwg...',
        '..gwwwwwwwg..',
        '..gwwwgwwwg..',
        '...ggg.ggg...',
        '.............'
      ],
      breed:[
        '......w......',
        '......w......',
        '..t..gwg..t..',
        '.....gwg.....',
        '....gwwwg....',
        '..ggwwwwwgg..',
        'wwwwwgggwwwww',
        '..ggwwwwwgg..',
        '....gwwwg....',
        '.....gwg.....',
        '..t..gwg..t..',
        '......w......',
        '......g......'
      ],
    };
    const colors={b:wood,o:brass,r:0xa33b32,g:pear,w:0xfff7ce,m:0x9bcee0,d:0x185788,a:0x1589ad,q:0x25d4de,t:0x70ffff};
    const plaqueBase={item:0x1e3943,weapon:0x342237,ranch:0x43303e,breed:0x25335b};
    function emblem(x,y,type){
      // Matching hanging plaques keep every storefront legible from the square.
      bar(x-11,y-12,23,3,ink);bar(x-10,y-12,21,1,ochre);
      for(let dx of [-6,6]){
        bar(x+dx-1,y-12,3,6,brown);
        bar(x+dx,y-12,1,6,pear);dot(x+dx,y-11,white);
      }
      bar(x-10,y-7,21,15,ink);bar(x-9,y-8,19,17,ink);bar(x-8,y-9,17,19,ink);
      bar(x-9,y-7,19,15,brassShade);bar(x-8,y-8,17,17,brassShade);
      bar(x-8,y-8,16,16,brass);bar(x-9,y-6,18,13,brass);
      bar(x-8,y-8,16,1,glowGold);bar(x-9,y-6,1,13,pear);
      bar(x-8,y-6,17,13,navy);bar(x-7,y-7,15,15,plaqueBase[type]);
      for(let a of [-7,7])for(let b of [-7,7])dot(x+a,y+b,pear);
      glyphs[type].forEach((row,v)=>{
        for(let u=0;u<13;u++)if(colors[row[u]])dot(x+u-6,y+v-6,colors[row[u]]);
      });
    }
    function timber(x,y,h){
      bar(x-2,y,5,h,ink);bar(x-1,y,3,h-1,wood);bar(x-1,y,1,h-3,0xce7742);
      bar(x-2,y+2,4,3,0x63343c,.73);bar(x-2,y+h-5,5,3,0x4c303c);dot(x,y+h-4,pear);
    }
    function step(x,y,solid=false){
      for(let j=0;j<3;j++){
        bar(x-9-j,y-5+j*2,19+j*2,2,solid?0x393343:brown);
        bar(x-9-j,y-5+j*2,17+j*2,1,solid?0x97827b:0xdf9260);
        bar(x-9-j,y-5+j*2,8+j,1,solid?0xffce8a:pear);
      }
      bar(x-10,y,20,1,ink,.47)
    }
    function base(x,y,bg,sun){
      bar(x-34,y-30,69,29,ink);
      bar(x-33,y-29,67,27,bg);
      bar(x-32,y-25,52,20,sun);
      for(let k=0;k<40;k++)bar(x-31+rnd(59),y-26+rnd(20),3,1,pick([white,wood]),.18);
      for(let j=0;j<2;j++)for(let u=0;u<9;u++){
        let a=x-33+u*7+j*3,b=y-7+3*j;
        bar(a,b,7,3,0x583841);bar(a,b,6,2,pick([0x895257,0xad6554,0xc57850]));bar(a,b,5,1,0xe89154,.65);
      }
      for(let u of [-32,-10,10,32])timber(x+u,y-28,27);
      bar(x-34,y-27,69,5,ink,.35)
    }
    function chimney(x,y,w,h,metal){
      const b=metal?0x596171:0xaa5940,a=metal?0x8c8479:0xde8656;
      bar(x,y,w,h,ink);bar(x+1,y+2,w-2,h-2,b);
      for(let j=2;j<h-2;j+=4){
        for(let i=1+(j%8===2?0:3);i<w-2;i+=6){
          bar(x+i,y+j,Math.min(5,w-i-1),3,i<w*.5?a:b);
          bar(x+i,y+j,Math.min(4,w-i-1),1,pear,.35)
        }
        bar(x+w-4,y+j,3,4,ink,.47);
      }
      bar(x-2,y-1,w+4,5,ink);bar(x-1,y,w+2,2,b);bar(x-1,y,w+2,1,a);bar(x-1,y,w-3,1,pear);
      bar(x-1,y+4,w+2,2,ink,.44);
    }
    function herb(x,y){
      bar(x-3,y-3,7,5,ink);bar(x-2,y-3,5,4,clay);bar(x-2,y-2,2,2,ochre);
      bar(x-4,y-5,9,3,wood);bar(x-3,y-5,7,1,pear);
      for(let k=0;k<10;k++){
        let dx=rnd(9)-4,dy=4+rnd(5);
        line(x,y-4,x+dx,y-dy-3,0x294e39);line(x+dx,y-dy-2,x+dx-1,y-dy-4,pick([0x86ac41,0x6a9b38,0xd2ba52]));
      }
    }
    function apothecary(x,y){
      chimney(x+17,y-61,8,23,false);
      base(x,y,0xcd8b57,0xf6cb82);
      slit(x,y-16,7,13,true);step(x,y);
      roof(x,y-49,38,22,7);
      // A peaked garret and a canvas shopfront.
      let u=x-13;
      for(let j=0;j<11;j++){
        bar(u-j-1,y-51+j,3+j*2,1,ink);
        if(j>2)bar(u-j+1,y-50+j,2*j-1,1,0xe59b55);
      }
      bar(u-10,y-41,21,10,ink);bar(u-8,y-41,17,8,0xe79f59);
      for(let dx of [-1,1]){
        for(let j=0;j<3;j++)line(u,y-53+j,u+dx*12,y-41+j,ink);
        line(u,y-52,u+dx*12,y-40,dx<0?pear:brass)
      }
      slit(u,y-41,4,7);
      bar(u-10,y-34,21,2,dark);bar(u-9,y-34,18,1,pear);
      // Amber-lit shelves, tinted medicine flasks and hanging canvas.
      bar(x-31,y-23,20,17,ink);bar(x-30,y-22,18,14,0x854438);
      bar(x-29,y-21,16,12,0xffbd5a);
      for(let j=0;j<3;j++){
        let a=x-27+j*6,s=j===1?2:0;
        bar(a-1,y-14-s,3,3,ink);bar(a,y-14-s,1,3,white);
        bar(a-2,y-11-s,5,5+s,ink);
        bar(a-1,y-11-s,3,4+s,[0x38c4cb,0xba3258,0x87b540][j]);
        bar(a-1,y-11-s,1,2,white);
      }
      bar(x-34,y-6,25,3,dark);bar(x-33,y-6,22,1,pear);
      for(let j=0;j<8;j++){
        let off=round(j*.44);
        bar(x-34-off,y-26+j,26+off,1,ink);
        for(let k=0;k<5;k++){
          let w=round((24+off)*k/5),end=round((24+off)*(k+1)/5);
          bar(x-33-off+w,y-26+j,end-w,1,k%2?0xffe7a8:0xea3637);
          dot(x-33-off+w,y-26+j,k%2?0xe6a051:0xa32b33);
        }
      }
      for(let k=0;k<5;k++){
        const a=x-34+k*5;
        oval(a,y-18,3,3,ink);oval(a,y-19,2,3,k%2?0xe89b61:0x9b2531);
        bar(a-2,y-19,5,2,k%2?0xffeaa0:0xe73439);
      }
      bar(x-37,y-26,29,2,dark);bar(x-37,y-26,28,1,pear);
      emblem(x+22,y-14,'item');
      herb(x-35,y-1);herb(x+35,y-1);
    }
    function slates(x,y,w,h){
      for(let j=0;j<h;j++){
        const width=round(w-6+j*6/h);
        bar(x-width-1,y+j,width*2+3,1,ink);
        for(let i=-width;i<=width;i++){
          const v=j%5,u=(i+42+(j%10<5?3:0))%7;
          let c=(v===0||u===0)?0x22304e:v===1?0x607e91:v===4?0x395475:u===1?0x536c8a:[0x496083,0x465879,0x465a80][floor((i+43)/7)%3];
          if(i< -width+2)c=0xc79354;
          else if(u===1&&v===1)c=0x9dbcc0;
          if(i>width-6)c=mix(c,ink,.4);
          dot(x+i,y+j,c)
        }
      }
      bar(x-w-1,y+h,2*w+3,3,ink);bar(x-w,y+h,2*w+1,1,0x798695);
      bar(x-w+3,y-1,2*w-5,3,ink);bar(x-w+4,y-1,2*w-7,1,0xffb55b);
    }
    function smithy(x,y){
      // Faint coal-smoke, above a stone stack with iron bands.
      for(let j=0;j<5;j++)oval(x+19+round(2.6*j),y-65-3*j,3+j,4,0xd2bda6,.29-j*.032);
      chimney(x+12,y-64,13,42,true);
      bar(x+11,y-56,15,3,ink);bar(x+12,y-56,13,1,0xa88b65);
      base(x,y,0x747283,0xa58c78);
      const stones=[0x636373,0x7f7374,0x967865,0x8c7270];
      for(let j=0;j<6;j++)for(let i=0;i<8;i++){
        let a=x-32+i*8+(j%2)*2,b=y-26+j*4;
        bar(a,b,8,4,navy);bar(a,b,7,3,pick(stones));bar(a,b,6,1,0xefbe88,.38)
      }
      slit(x,y-16,7,14,true);step(x,y,true);
      bar(x-7,y-14,15,2,navy);bar(x-7,y-8,15,2,navy);
      for(let dx of [-6,5])for(let dy of [-14,-8])dot(x+dx,y+dy,pear);
      slates(x,y-44,37,17);
      // Winged roof ornament over the central door.
      for(let d of [-1,1])for(let j=0;j<3;j++){
        line(x+d*13,y-41+j,x,y-51+j,ink);
        line(x+d*13,y-39+j,x,y-29+j,ink);
      }
      for(let j=0;j<=16;j++) {
        let w=round(11*(1-abs(j-8)/8));
        bar(x-w,y-48+j,2*w+1,1,j===0?pear:brass);
        if(w>1)bar(x-w+2,y-48+j,2*w-3,1,0x283350)
      }
      // Heraldic anvil.
      bar(x-6,y-42,12,2,pear);bar(x-4,y-40,7,1,0xc88446);bar(x-2,y-39,4,2,0xf2c16d);bar(x-4,y-37,8,1,pear);
      for(let a of [-31,30]){
        for(let p=0;p<4;p++){bar(x+a,y-41+p*4,2,3,0x263848);dot(x+a,y-41+p*4,0xdea14b)}
      }
      // Right-hand façades keep their plaques facing the crossroads.
      emblem(x-22,y-14,'weapon');
      const fx=x+42;
      // The open forge.
      oval(fx-21,y-14,11,10,ink);bar(fx-32,y-14,23,10,ink);
      oval(fx-21,y-14,10,9,0x5e4146);oval(fx-21,y-14,8,7,ink);bar(fx-29,y-14,17,9,ink);
      for(let k=0;k<8;k++){
        let a=k*PI/8;
        bar(fx-22+round(10*cos(a)),y-15-round(8*sin(a)),3,3,k<4?0x6f6670:0xae8569)
      }
      for(let i=0;i<13;i++){
        let h=[2,3,7,4,6,8,11,9,5,3,6,3,2][i];
        bar(fx-27+i,y-8-h,1,h,0xd8411f);if(h>1)bar(fx-27+i,y-8-round(h*.66),1,round(h*.66),0xff951e);
        if(h>3)bar(fx-27+i,y-8-round(h*.36),1,round(h*.36),0xffec82)
      }
      bar(fx-30,y-8,19,4,0x493a4c);bar(fx-29,y-8,17,1,0xff8332);bar(fx-28,y-7,14,1,0xb64425);
      glow(fx-21,y-11,17,17,0xff5915,.52);glow(fx-21,y-11,9,8,0xffe366,.64);
      for(let k of [[-25,-18],[-18,-20],[-20,-16]])dot(fx+k[0],y+k[1],pear);
      glow(fx-21,y+1,23,12,0xff8f21,.34);
      
      bar(fx-36,y-8,10,2,ink);bar(fx-35,y-8,8,1,0x98a5a6);bar(fx-34,y-6,6,5,ink);bar(fx-35,y-3,9,2,navy);
    }
    function stable(x,y){
      base(x,y,0xb2713a,0xf3bc6c);
      // Four courses of hand-bound straw, with a low wooden ridge.
      for(let j=0;j<18;j++){
        let w=29+round(9*j/17);
        bar(x-w-1,y-42+j,2*w+3,1,ink);
        for(let i=-w;i<=w;i++){
          let k=j%6, col=[0xbf7132,0xf5b74a,0xf7ba57,0xd18636,0xe9a548,0xb36c33][k];
          if(i>w-10)col=mix(col,brown,.37);
          if(i<-w+3)col=pear;
          dot(x+i,y-42+j,col);
        }
      }
      for(let j=0;j<3;j++){
        for(let k=0;k<70;k++){
          let u=x-29-3*j+rnd(58+j*6),v=y-41+6*j;
          line(u,v,u+round((u-x)/18),v+3+rnd(4),pick([0x81402d,0xffdf6d,0xbd6a26,0xf8af42]),.68)
        }
      }
      for(let a of [-1,1])for(let j of [0,1,2]){
        line(x+a*(25-j),y-42,x+a*(31-j),y-25,j===1?0xaa5934:brown)
      }
      bar(x-30,y-43,61,4,ink);bar(x-29,y-43,59,3,wood);bar(x-27,y-43,50,1,pear);
      bar(x-37,y-25,75,2,ink);bar(x-35,y-25,70,1,wood);
      // Gabled hayloft over the stable doors.
      for(let j=0;j<=12;j++){
        let w=round(j*1.15);
        bar(x-w,y-49+j,w*2+1,1,dark);
        if(w>=2)bar(x-w+1,y-49+j,w*2-1,1,0xb55931)
      }
      bar(x-14,y-37,29,11,ink);bar(x-12,y-38,25,12,0xbb572e);
      for(let a of [-1,1]){
        for(let j=0;j<5;j++)line(x,y-50+j,x+a*17,y-36+j,j===0||j===4?ink:j===1?pear:0xbc7938);
        timber(x+a*11,y-34,11);
      }
      bar(x-7,y-38,15,12,ink);bar(x-6,y-37,13,10,0xffa53e);
      for(let i=-5;i<6;i+=5)bar(x+i,y-37,1,10,wood);
      bar(x-12,y-28,25,4,brown);bar(x-11,y-28,21,1,pear);
      for(let j=0;j<20;j++){
        let a=x-4+rnd(10),b=y-28-rnd(4);
        line(a,b,a-2+rnd(5),b+1,pick([0xc16b2c,0xffcb62]));
      }
      bar(x-10,y-24,21,20,ink);bar(x-8,y-22,17,17,0x6d272b);
      for(let j=0;j<8;j++)bar(x-8+j*2,y-21,1,15,pick([0xce4a2a,0xb03828]));
      for(let a of [-1,1]) {
        line(x+a*8,y-20,x,y-6,0x702832);line(x+a*8,y-19,x,y-5,0xea9e53);
        line(x+a*8,y-7,x,y-19,0x702832);line(x+a*8,y-6,x,y-18,0xea9e53);
      }
      bar(x-8,y-21,17,2,0xffbf70);bar(x-8,y-7,17,2,0xf6ad57);
      bar(x-1,y-19,3,12,brown);dot(x-2,y-12,pear);dot(x+2,y-12,pear);step(x,y);
      // Resident horned lamb peeking out over the half-door.
      const a=x-21,b=y-15;
      bar(a-10,b-7,20,16,0x362133);
      for(let i=0;i<7;i++)oval(a+round(5*cos(i*PI/3.5)),b+round(4*sin(i*PI/3.5)),3,3,0xefbc74);
      for(let d of [-1,1]){
        oval(a+d*7,b-1,3,3,wood);
        oval(a+d*7,b-1,2,2,ochre);
        dot(a+d*7,b,wood);
      }
      oval(a,b,5,5,0x56323b);oval(a,b+3,4,3,0x875146);
      for(let i of [-3,0,3])oval(a+i,b-4,2,2,white);
      for(let i of [-2,2]){dot(a+i,b,white);dot(a+i,b+1,ink)}
      dot(a,b+2,ink);
      for(let i=0;i<2;i++){bar(a-11,b+6+4*i,21,3,wood);bar(a-10,b+6+4*i,19,1,pear)}
      emblem(x+22,y-14,'ranch');
      // Split-rail wing of the little paddock.
      for(let dx of [-1,1]){
        for(let k of [32,39]){
          const X=x+k*dx;
          bar(X-1,y-10,3,9,brown);bar(X-1,y-11,3,2,pear);bar(X-1,y-8,1,7,ochre);
        }
        for(let v of [-9,-5]){
          let X=x+(dx<0?-40:31);
          bar(X,y+v,10,3,brown);bar(X+1,y+v,8,2,wood);bar(X,y+v,9,1,0xf6b969);
          dot(X+1,y+v+1,ink);dot(X+8,y+v+1,ink);
        }
      }
      leaf(x+29,y-2,4,0);
      for(let j=0;j<21;j++)bar(x-38+rnd(21),y-3+rnd(4),2+rnd(3),1,pick([0xffd278,0xb57036]));
    }
    function gem(x,y,r,t){
      const p=t?[0x16457b,0x2674a9,0x34c8d9,0x85ffe7,0xfaffdf]:
        [0x3c2364,0x5b4cc3,0xab78e1,0xf696e6,0xffedff];
      for(let j=-r;j<=r;j++){
        const w=round((r-abs(j))*.58);
        bar(x-w-1,y+j,w*2+3,1,ink);bar(x-w,y+j,2*w+1,1,p[j<0?2:1]);
        bar(x-w,y+j,w,1,p[j<0?3:2]);dot(x,y+j,p[j<=0?4:3]);
      }
    }
    function atelier(x,y){
      const greens=[0x1d3348,0x235369,0x266c74,0x308c80,0x57b794,0x9ed5a7];
      base(x,y,0x956a59,0xf3c97f);
      // Verdigris copper flanking eaves.
      for(let j=0;j<11;j++){
        let w=31+round(j*.7);
        bar(x-w-1,y-37+j,w*2+3,1,ink);
        for(let i=-w;i<=w;i++){
          let c=greens[j%4===3?1:(i+40)%6===1?4:3];
          if(i>0)c=mix(c,navy,.3);
          dot(x+i,y-37+j,c)
        }
      }
      bar(x-38,y-26,77,3,ink);bar(x-37,y-26,75,1,ochre);bar(x-36,y-26,47,1,pear);
      for(let a of [-1,1]){
        let u=x+a*31;
        bar(u-3,y-40,7,5,dark);bar(u-2,y-40,5,4,brass);bar(u-2,y-40,2,4,pear);
        gem(u,y-42,3,1);
      }
      // Curved ribs converge on a star finial.
      for(let j=0;j<=21;j++){
        const w=round(21*sqrt(1-(1-j/21)**2));
        bar(x-w-1,y-48+j,w*2+3,1,ink);
        for(let i=-w;i<=w;i++){
          const percent=w?i/w:0, k=percent<-.86?3:percent<-.6?5:percent<-.15?4:percent<.32?3:percent<.77?2:1;
          let col=greens[k];
          if(((j-round(2*percent*percent)+4)%5)===0)col=mix(col,ink,.3);
          if(i<0&&j<8)col=mix(col,pear,.26);
          dot(x+i,y-48+j,col)
        }
        for(let q of [-.8,-.34,.34,.8]){
          const a=x+round(q*w);
          bar(a,y-48+j,2,1,greens[0]);dot(a,y-48+j,q<0?0xe7b768:0xb07650)
        }
      }
      // A few reflections on the curved patina.
      for(let i=0;i<4;i++){
        bar(x-13-i,y-42+i*2,3,1,0xd7f8c8,.8);
        dot(x-17+i*7,y-30,0xffda78);dot(x+4+i*4,y-30,0xe5af65);
      }
      bar(x-21,y-28,43,4,ink);bar(x-20,y-28,41,2,brass);bar(x-19,y-28,33,1,pear);
      bar(x-4,y-48,9,3,ink);bar(x-3,y-49,7,3,ochre);bar(x-2,y-49,3,3,white);
      bar(x-1,y-54,3,6,dark);bar(x,y-54,1,6,pear);
      for(let i=-4;i<=4;i++){
        let w=[4,2,1,0,0][abs(i)];bar(x-w-1,y-54+i,w*2+3,1,brown);bar(x-w,y-54+i,w*2+1,1,0xffb458);
      }
      bar(x-2,y-54,5,1,white);bar(x,y-57,1,7,white);
      glow(x,y-54,10,10,0xffdb60,.44);
      slit(x,y-17,8,15,true);bar(x-6,y-17,13,11,0x293857);
      for(let u of [-6,-3,0,3,6])bar(x+u,y-17,1,11,0x466c70);
      bar(x,y-16,1,10,0xb87942);dot(x+2,y-11,pear);
      gem(x,y-18,4,1);step(x,y,true);
      const cx=x+43;
      // Dual crystals share a brass stand over an indigo alcove.
      bar(cx-31,y-23,20,17,navy);bar(cx-30,y-22,18,15,0x252644);
      gem(cx-25,y-15,6,0);gem(cx-18,y-15,6,1);
      glow(cx-25,y-15,12,13,0xb34dff,.36);glow(cx-18,y-15,11,13,0x4de5ff,.38);
      bar(cx-29,y-9,16,2,0xb57841);bar(cx-27,y-8,11,1,pear);
      bar(cx-25,y-7,8,3,navy);bar(cx-28,y-5,14,2,brass);bar(cx-27,y-5,12,1,pear);
      emblem(x-22,y-14,'breed');
      herb(x-34,y-1);
    }
    function crate(x,y){
      bar(x-7,y-13,15,14,ink);bar(x-6,y-12,13,12,wood);
      for(let u=-5;u<6;u+=3)bar(x+u,y-12,1,11,dark);
      for(let a of [-1,1]){bar(x+5*a,y-12,1,11,ochre);bar(x-6,y-6+a*5,13,1,pear)}
      line(x-5,y-2,x+5,y-10,0xd68249);line(x-5,y-3,x+5,y-11,0xffc16a)
    }
    function cask(x,y){
      oval(x,y-3,7,3,ink);bar(x-7,y-13,15,11,ink);bar(x-6,y-12,13,10,0x844836);
      for(let i=-5;i<=5;i+=3)bar(x+i,y-12,1,11,0xb36236);
      for(let j of [-9,-4]){bar(x-7,y+j,15,2,0x282d3b);bar(x-5,y+j,6,1,0x988571)}
      oval(x,y-13,7,3,ink);oval(x,y-13,6,2,0xcf7e42);oval(x,y-13,4,1,0x8e4632);bar(x-1,y-13,2,1,pear)
    }
    ground();edge();
    // Faded four-way brass inlay in the crossing. Keep the middle quiet.
    for(const dx of [-1,1])for(const dy of [-1,1]){
      const mark=(u,v,w,r,col,t)=>line(152+u*dx,104+v*dy,152+w*dx,104+r*dy,col,t);
      for(let i=0;i<3;i++){
        const a=20-i,b=9-i,color=[0x6e3d40,0xfccd83,0x835446][i];
        mark(3,a,b,a,color,.52);mark(b,a,a,b,color,.52);mark(a,b,a,3,color,.52)
      }
      mark(10,10,13,10,0x835446,.6);mark(10,10,10,13,0x835446,.6);
      mark(9,9,12,9,0xeca05d,.75);mark(9,9,9,12,0xeca05d,.75);
      dot(152+dx*11,104+dy*11,0xffdf95,.74)
    }
    for(let j=0;j<4;j++){
      const a=[1,0,-1,0][j],b=[0,1,0,-1][j],x=152+19*a,y=104+19*b;
      for(let i=-3;i<=3;i++){
        const r=3-abs(i);
        bar(x-r,y+i,2*r+1,1,0x73443f,.68);
        if(r>0)bar(x-r+1,y+i,2*r-1,1,0xffcb75,.83)
      }
      dot(x,y,0x8b5d4a,.92)
    }
    const props=room.props.map(p=>({kind:p.kind,type:p.variant,x:p.x*16+8,y:p.y*16+15}));
    const shops={item:apothecary,weapon:smithy,ranch:stable,breed:atelier};
    const shapes={shop:[34,5,24,10],lamp:[4,2,12,5],barrel:[6,2,9,4],sign:[7,2,10,5],crates:[6,2,8,4]};
    for(let {kind,x,y} of props){
      if(shapes[kind])shadow(x,y-2,...shapes[kind]);
      if(kind==='shop')glow(x,y+1,16,10,0xffba49,.31);
      if(kind==='lamp')glow(x,y-2,18,18,0xffb657,.51);
    }
    for(let {kind,x,y,type} of props)if(kind==='flowers')flowers(x+5,y-9,18,type==='pink'?0xff8792:0xfff2bc);
    for(let {kind,x,y,type} of props){
      if(kind==='shop')shops[type](x,y);
      if(kind==='lamp')lamp(x,y);
      if(kind==='barrel')cask(x,y);
      if(kind==='crates')crate(x,y);
      if(kind==='sign')sign(x,y);
    }
    for(let [x,y,r] of [[23,74,6],[278,74,5],[28,171,5],[267,173,4],[204,173,3],[118,172,4]])hedge(x,y,r);
    for(let [x,y] of [[27,76],[111,183],[267,184],[114,19]])flowers(x,y,6,0xffec98);
    exits();finish();
  }
  return Object.freeze({draw});
})();

/* 星灯城・城門　星の紋、金具、海色の旗。16px の元座標を参照。 */
window.RMGate=(()=>{
  'use strict';
  function draw(ctx,room){
    const {dot,bar,line,oval,glow,shadow,mix,rnd,pick,tree,flowers,lamp,hedge,sign,ink,navy,dark,ochre,pear,white,state,ground,edge,exits,finish}=TownKit(ctx,room);
    const {abs,sin,cos,round,floor,min,max,sqrt,PI}=Math;
    const gold=0xf0ac4e, hi=0xffe09a, copper=0x995339,stone=0x756177,night=0x23223f;
    ground();edge();
    function gem(x,y,r,t){
      for(let i=-t;i<=t;i++){
        let w=Math.floor(r*(1-Math.abs(i/t)));
        bar(x-w,y+i,w*2+1,1,ink);
        if(w>0){bar(x-w+1,y+i,w,1,i<0?0x79e2d2:0x288d9e);bar(x+1,y+i,w-1,1,i<0?0x2799b0:0x265279)}
      }
      dot(x,y-1,white)
    }
    function star(x,y,r,col=hi){
      for(let j=-r;j<=r;j++){
        const d=Math.round((r-.5)*(1-Math.pow(abs(j)/r,.42))**2);
        bar(x-d-1,y+j,2*d+3,1,copper);
        bar(x-d,y+j,2*d+1,1,col);bar(x,y+j,d+1,1,j>0?gold:pear)
      }
      dot(x,y,white);dot(x,y-1,white)
    }
    const stoneCols=[0xc2a28d,0xbca29b,0xb08f8e,0xb39a92,0xe6bc92,0xc7a69e];
    function masonry(x,y,w,h,shade=0,roundness=0){
      bar(x,y,w,h,ink);
      for(let j=0;j<h;j+=5){
        for(let u=(j%2?-6:0);u<w;u+=11){
          let c=pick(stoneCols),q=rnd(10);
          for(let b=0;b<5&&b+j<h;b++)for(let a=0;a<11;a++){
            const i=u+a;
            if(i<0||i>=w)continue;
            let v=i/w,fold=(max(0,v-.48)*1.7-(v<.24?.22:0))*roundness;
            let t=shade+fold*.78+(j<5?.26:0)+(j>h-9?.12:0);
            if(b===4||!a)t+=.29;
            else if(!b||a===1)t-=.14;
            if(q===a&&b===2)t+=.11;
            let m=t>=0?mix(c,night,min(.93,t)):mix(c,0xffdc98,min(.87,-t*1.8));
            dot(x+i,y+j+b,m)
          }
        }
      }
    }
    function slab(x,y,w,c=0xb97e64){
      bar(x-1,y,w+2,6,ink);bar(x,y+1,w,3,c);bar(x,y,w-1,1,hi);
      bar(x+1,y+1,w*.65,1,0xefa665);bar(x+1,y+4,w-2,1,stone);
      for(let u=6;u<w;u+=10)bar(x+u,y,1,4,ink,.45)
    }
    function windowArch(x,y,h){
      for(let i=-3;i<=3;i++){
       let p=3-Math.abs(i);
       bar(x+i,y-p-1,1,h+p+3,0x5b384d);
       bar(x+i,y-p,1,h+p+1,night);
       if(p>0)bar(x+i,y-p+2,1,h+p-3,abs(i)===2?0xe08547:0xffc66b)
      }
      bar(x,y-2,1,h+3,copper);bar(x-2,y+2,5,1,copper);bar(x-4,y+h,9,2,ink);bar(x-4,y+h,7,1,hi);glow(x,y+2,12,14,0xffa74e,.35)
    }
    function hanging(x,y,w,len){
      for(let a=-w;a<=w;a++){
        let cut=round(Math.abs(a)*.76),k=abs(a);
        bar(x+a+1,y+1,1,len-cut+1,ink,.65);
        bar(x+a,y,1,len-cut,k===w?ink:k===w-1?gold:k===w-2?copper:a< -1?0x1f8290:a<1?0x196078:a>3?0x163f60:0x18546d);
        dot(x+a,y+len-cut-2,gold);dot(x+a,y+len-cut-3,hi);
      }
      bar(x-w-2,y-2,w*2+5,3,ink);bar(x-w-2,y-2,w*2+5,1,hi);
      for(let a of [-w+2,w-2])bar(x+a,y-3,2,4,ochre);
      star(x,y+Math.floor(len*.45),w-1);dot(x,y+len-6,hi);
    }
    function flag(x,y,dir){
      bar(x-3,y-2,7,3,ink);bar(x-2,y-2,5,2,0x8e776f);bar(x-1,y-32,3,31,ink);
      bar(x-1,y-32,1,27,ochre);
      for(let j=0;j<4;j++)line(x-1,y-36+j,x+1,y-36+j,j===0?white:gold);
      hanging(x+dir*8,y-29,6,22)
    }
    // The light from the port reaches the west side of the walls.
    for(let i=0;i<32;i++)bar(0,i,304,1,mix(0x9c658b,0xffb674,i/32));
    for(let k=0;k<2;k++)for(let x=0;x<304;x++){
      let z=round(15+k*7+sin(x/13)*3+sin(x/6+k)*3+sin(x/4)*1.2);
      bar(x,z,1,32-z,k===0?0x966477:0x6a506b);dot(x,z,k===0?0xe7a171:0xb17b77)
    }
    for(const d of [-1,1]){
      const start=d<0?0:200;
      for(let j=0;j<15;j++)bar(start,63+j,104,1,night,.39*(1-j/15));
      masonry(start,29,104,35,.29);
      for(let i=0;i<104;i+=12){
        masonry(start+i,17,8,11,.07);bar(start+i-1,17,10,3,dark);bar(start+i-1,16,10,2,0xffc574)
      }
      slab(start,26,104,0x785967);slab(start,57,104,0x775a6a);
      for(let i=0;i<3;i++){
        const X=152+d*(83+30*i);
        masonry(X-5,31,10,32,.14,.58);slab(X-6,30,12,stone);slab(X-7,58,14,stone);
        windowArch(X+15,38,9)
      }
      for(let j=0;j<6;j++)hedge(152+d*(83+j*12),60+rnd(3),6+rnd(2));
    }
    // Deep reveal. At the threshold the paving is exactly one tile wide.
    for(let v=0;v<=94;v++){
      let w=v<48?9:9+min(16,round((v-48)*.94));
      bar(152-w,v,2*w+1,1,mix(0x24223c,0x645265,v/94),.88-v/125);
      if(v%6===0&&v<62)bar(153-w,v,2*w-2,1,0xdfbf8c,.36)
    }
    for(let d of [-1,1]){
      const x=d===-1?93:161;
      masonry(x,10,50,85,.2,d>0?.38:.1);
      for(let i=0;i<4;i++)masonry(x+1+i*13,2,9,10,.05);
      slab(x-1,11,52);slab(x-1,19,52,0x7e6274);
      for(let j=0;j<7;j++)bar(x+j*8,24,4,5,0x6b4f5a);
      for(let v=0;v<65;v++){
        let width=round(9+15*min(1,v/40)**1.4);
        let X=152+width*d;
        line(X,26+v,152+d*8,26+v,mix(0x191728,0x413451,v/65));
        for(let k=0;k<6;k++)dot(X+k*d,26+v,[ink,0x765066,0xf6c379,0xd79d6c,0x9e6860,0x403046][k]);
        if(v%6===0)line(X,26+v,X+5*d,26+v,night,.5);
        if(v>=33)line(X-d,26+v,152+d*8,26+v,night,0)
      }
      // Recessed doors opened into the walls.
      for(let j=0;j<14;j++){
        const X=152+d*(10+j),v=36+j*2;
        bar(X,v,1,24, j%4===0?0x251c36:j%4===1?0x965442:0x673240);
        for(let i of [0,15]){bar(X,v+3+i,1,3,night);if(j%4===1)dot(X,v+4+i,ochre)}
      }
      for(let v=64;v<96;v++){
        const a=152+d*(v>68?23:19+v-64);
        for(let i=9;i<=abs(a-152);i++){
          const x=152+i*d,edge=abs(a-x);
          dot(x,v,v<70?mix(0x393046,0x8e736e,(v-64)/10):v%7===0?0x645063:v%7===1?0xb4866e:0x93726c);
          if(v>=70)dot(x,v,night,.4*(1-edge/16));
        }
        const x=152+d*24;
        bar(d===-1?x-9:x+1,v,9,1,v%6===0?night:0x705168);
      }
    }
    // Gold keystone in a pointed arch and the winged star crest.
    for(let i=-31;i<=31;i++){
      let top=23+round((abs(i)/31)**1.75*35);
      bar(152+i,top-6,1,9,ink);bar(152+i,top-5,1,6,abs(i)%5?0xd29367:0x805664);
      dot(152+i,top-5,hi);dot(152+i,top,0xffce80)
    }
    for(let d of [-1,1])for(let j=0;j<3;j++){
      let L=25-j*4;
      for(let x=5;x<L;x++){
        let y=26+j*4-round((x-5)*.47);
        bar(152+d*x,y,1,4,0x5d3048);bar(152+d*x,y,1,2,x%3===0?gold:hi)
      }
    }
    for(let v=-10;v<=12;v++){
      let w=round(v<0?10+v*.64:10-v*.8);
      if(w<1)continue;bar(152-w,28+v,w*2+1,1,ink);bar(153-w,28+v,2*w-1,1,v<0?hi:gold);bar(155-w,28+v,w*2-5,1,0x17445d)
    }
    star(152,27,7);gem(152,27,2,3);
    function turret(x,d){
      shadow(x,90,23,5,26,8);
      // Rounded buttresses and conical slate roof.
      bar(x-23,33,47,61,ink);masonry(x-21,32,43,62,.03,.94);
      slab(x-24,88,49,0x936771);slab(x-22,82,45,stone);slab(x-22,48,45,0xa7766b);
      for(let u of [-11,0,11])windowArch(x+u,38,7);
      for(let j=0;j<3;j++)bar(x-18+j*15,55,3,25,0x542d4d,.36);
      hanging(x,55,8,28);
      for(let j=0;j<29;j++){
        let r=1+floor(j*.83);
        bar(x-r-1,j+1,2*r+3,1,ink);
        for(let k=-r;k<=r;k++){
          let v=k/r;
          let c=v<-.65?0x67a6af:v<-.25?0x497796:v<.14?0x395583:v<.66?0x293963:0x232446;
          if(j%5===3)c=mix(c,ink,.55);
          if(j%5===4)c=mix(c,0x7db9c7,.32);
          if((k+floor(j/5)*2)%5===0)c=mix(c,night,.28);
          dot(x+k,j+1,c)
        }
      }
      for(let u of [-21,-9,9,21])line(x,2,x+u,29,u<0?0xefa855:0x69485a);
      bar(x-26,29,53,5,night);bar(x-25,29,51,2,copper);bar(x-25,29,45,1,hi);
      star(x,3,3)
    }
    for(let d of [-1,1])turret(152+48*d,d);
    for(let d of [-1,1]){
      const x=152+96*d;
      shadow(x,141,21,4,22,8);
      for(let i=-3;i<=3;i++)hedge(x+i*5,143+rnd(4),6);
      tree(x,143);
      flowers(x-5,164,25,d>0?0xff91a8:0xfff3be);
      flowers(x+12,167,16,0xffb451);
      flag(152+64*d,143,-d);
      lamp(152+48*d,95);
      glow(152+48*d,97,18,16,0xffb755,.4);
      for(let j=0;j<30;j++){
        const X=152+d*(52+rnd(75)),Y=174+rnd(14);
        bar(X,Y,2,1,rnd(2)?0xfba259:0xffdd80,.7)
      }
    }
    // Stone sign beside the guard.
    bar(176,141,16,3,ink);bar(177,140,14,2,0xbd8d6f);bar(178,131,12,9,ink);
    bar(179,130,10,9,0x807687);bar(180,130,6,8,0xb4998c);bar(177,129,14,3,0x5b4859);bar(178,129,12,1,hi);
    bar(181,133,6,1,night);bar(181,135,4,1,navy);
    exits();finish()
  }
  return Object.freeze({draw})
})();

// 星脈の継ぎ手Ⅱ　星灯城　原寸の一枚絵を固定マップの家具表から描く。
window.RMCastle=(()=>{
 'use strict';
 const W=304,H=208;
 function draw(ctx,room){
  const key=room.key,hall=key==='hall',east=key==='corridor',royal=key==='throne';
  if(!(hall||east||royal)||room.w!==19||room.h!==13) throw Error('星灯城内専用');
  const buf=new Uint32Array(W*H),grid=room.ground||room.tiles;
  const {sin,cos,abs,min,max,sqrt,round,floor,PI}=Math;
  let seed=room.seed>>>0;
  const r=n=>floor(((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)*n);
  const K=0x1c1b31,D=0x27243c,B=0x393650,V=0x544764,T=0x273c58,
    gold=[0x412438,0x703839,0x9e5534,0xda8137,0xffbd52,0xffe792,0xfffbd2],
    stone=[0x1a1b35,0x2c2945,0x424060,0x5b5874,0x74738a,0x96919b,0xbeb3a7,0xede1bb],
    ivory=[0x2c203a,0x554054,0x7e5c59,0xa67c65,0xcd9d77,0xf2cb8d,0xffeab6,0xfff7dc],
    wine=[0x391a36,0x5b1c3c,0x821c3e,0xa82642,0xcf3942,0xff6647,0xffaa5d],
    ink=[0x101634,0x1d2252,0x253c80,0x3166ab,0x3bacc9,0x82ebdb,0xe4fff1],
    sea=[0x172539,0x1c344c,0x1c5262,0x1e7280,0x359999,0x60bca9,0x9bddbd];
  function mix(a,b,f){const s=1-f;return ((a>>>16)*s+(b>>>16)*f)<<16|(((a>>>8)&255)*s+((b>>>8)&255)*f)<<8|((a&255)*s+(b&255)*f)|0}
  function p(x,y,c,t=1){x=round(x);y=round(y);if(x<0||x>=W||y<0||y>=H)return;let i=y*W+x;buf[i]=t===1?c:mix(buf[i],c,t)}
  function b(x,y,w,h,c,t=1){for(let j=0;j<h;j++)for(let i=0;i<w;i++)p(x+i,y+j,c,t)}
  function line(x,y,u,v,c,t=1){let d=max(abs(x-u),abs(y-v),1);for(let i=0;i<=d;i++)p(x+(u-x)*i/d,y+(v-y)*i/d,c,t)}
  function oval(x,y,w,h,c,t=1){for(let i=-h;i<=h;i++){const q=round(w*sqrt(1-i*i/((h+.15)**2)));b(x-q,y+i,q*2+1,1,c,t)}}
  function glow(x,y,w,h,c,t){for(let j=-h;j<=h;j++)for(let i=-w;i<=w;i++){const v=i*i/(w*w)+j*j/(h*h);if(v<1)p(x+i,y+j,c,t*(1-sqrt(v))**2)}}
  function lineRing(x,y,w,h,c,rot=0,a=0,z=2*PI,t=1){
   const l=100;for(let i=0;i<=l;i++){
    const u=a+(z-a)*i/l,dx=w*cos(u),dy=h*sin(u);
    p(x+dx*cos(rot)-dy*sin(rot),y+dy*cos(rot)+dx*sin(rot),c,t)
   }
  }
  function jewel(x,y,q,tones){for(let i=-q;i<=q;i++){let w=q-abs(i);b(x-w,y+i,2*w+1,1,tones[i<0?3:1]);b(x-w,y+i,w+1,1,tones[i<0?5:4]);p(x,y+i,tones[2])}b(x-1,y-1,2,1,tones[6])}
  function star(x,y,q,a=gold[5],d=gold[3],t=1){
   for(let i=-q;i<=q;i++){
    let w=floor(q*.51*(1-abs(i/q))**2.1);
    b(x+i,y-w,1,w+1,a,t);b(x+i,y+1,1,w,d,t);
    b(x-w,y+i,w+1,1,d,t);b(x,y+i,w+1,1,a,t)
   }
   p(x,y,0xffffe9,t); if(q>5)for(let dx of [-1,1])for(let dy of [-1,1])line(x+dx,y+dy,x+dx*2,y+dy*2,d,t*.67)
  }
  function shadow(x,y,w,h,len=15,fall=6){
    for(let j=-h;j<=fall+h;j++)for(let i=-w;i<=len+w;i++){
      const k=max(0,min(1,(i*len*h*h+j*fall*w*w)/(len*len*h*h+fall*fall*w*w)));
      let t=((i-k*len)/w)**2+((j-k*fall)/h)**2;
      if(t<1)p(x+i,y+j,0x151430,(t>.91?.29:.52)-k*.22)
    }
    oval(x,y,w,max(1,h-1),K,.50)
  }
  function glint(x,y){b(x-1,y,3,1,0xfffbc4);b(x,y-2,1,5,0xfffaca);glow(x,y,6,6,0xffcc40,.42)}
  // Veined flagstone. The steps and corner joints retain the original grid.
  for(let y=0;y<H;y+=16)for(let x=0;x<W;x+=16){
   const c=[0x65728e,0x646e89,0x5f6b88,0x55627f,0x65748e,0x697993][r(6)];
   b(x,y,16,16,0x3f4363);b(x,y,15,15,0x595c73);b(x,y,15,14,c);
   b(x,y,15,1,0xc9c2ba,.44);b(x,y,1,15,0xa6a5aa,.6);
   b(x+1,y+1,9+r(5),1,0xaaaabc,.3);
   for(let j=0;j<4;j++){let a=x+2+r(9),v=y+3+r(10);b(a,v,r(4)+1,1,r(2)?0xb2b1bd:0x4f5468,.22)}
   if(!r(6)){let u=x+2+r(8),v=y+2+r(5);for(let a=0;a<4;a++)b(u-a,v+a,2,1,0xc1bcc0,.32)}
  }
  for(let y=16;y<192;y+=32)for(let x=16;x<304;x+=32){
   for(let i=-2;i<=2;i++){let q=2-abs(i);b(x-q,y+i,q*2+1,1,0x43435d)}
   b(x-1,y-1,2,2,0xbca884);p(x-1,y-1,0xe3c695)
  }
  function riser(x,y,w){
   b(x,y,w,5,stone[1]);b(x+1,y,w-2,1,ivory[6]);b(x+1,y+1,w-2,1,stone[5]);b(x+1,y+2,w-2,2,stone[3]);
   for(let i=10;i<w;i+=16){b(x+i,y+1,1,3,stone[2]);p(x+i+1,y+1,stone[6])}
  }
  if(royal){
   for(let i=0;i<4;i++)riser(82-i*2,78+i*5,141+i*4);
   for(let y=28;y<78;y++)for(let x=82;x<223;x++){
    let d=(x+y)%16<2||(x-y)%16<2;
    p(x,y,d?0xf1cf9e:0xf8e8be,d?.4:.26)
   }
   for(let x of [80,222]){b(x,28,3,52,B);b(x,28,1,52,gold[4])}
  }
  const t=(x,y)=>grid[y>>4]?.[x>>4];
  const rug=(x,y)=>t(x,y)==='r'||t(x,y)==='+'||
    (y>=80&&y<128&&((room.passageEdge===0&&x<0)||(room.passageEdge===18&&x>=W)));
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(rug(x,y)){
   let c=[0x891d3c,0x941b39,0x9b1e3f,0xa4203a][r(4)];
   if((x+y)%8===0||(x-y)%8===0)c=0xa32842;
   if(!(x%4)&&!(y%4))c=0x912040;
   let q=8,xy=0;
   for(let i=1;i<=7;i++){
    if(!rug(x-i,y)||!rug(x+i,y)){q=i-1;xy=y;break}
    if(!rug(x,y-i)||!rug(x,y+i)){q=i-1;xy=x;break}
   }
   if(q<7)c=[0x371d35,0xe79943,0x873137,0x6a2234,xy%6<2?0xe79840:0xb04b36,0xdc763e,0x812243][q];
   if(q===7||q===8){
    if((x%4===0||y%4===0)&&(x%4===0||y%4===2)) c=mix(c,wine[4],.5)
   }
   if(royal&&y>=78&&y<98)c=mix(c,(y-78)%5===0?gold[4]:K,[.46,0,.2,.35,.55][(y-78)%5]);
   p(x,y,c);
  }
  function rosette(x,y,s,light){
   for(let i=0;i<=1;i++){
    let q=s-i*3;
    for(let j of [-1,1])for(let k of [-1,1])line(x+j*q,y,x,y+k*q,i?gold[4]:gold[3],light*.68)
   }
   for(let i of [-1,1])for(let j of [-1,1]){
    let a=x+i*round(.65*s),v=y+j*round(.65*s);line(a,v,a-3*i,v,gold[4],light);line(a,v,a,v-j*3,gold[4],light)
   }
   star(x,y,round(s*.57),gold[5],gold[3],light)
  }
  if(royal){rosette(152,107,13,.65);for(let y=137;y<=184;y+=24)rosette(152,y,8,.37)}
  else {
   rosette(152,104,15,.64);
   if(hall)for(let x=114;x>16;x-=28)rosette(x,104,8,.36);
   for(let x=hall?190:26;x<(hall?288:134);x+=28)rosette(x,104,8,.36);
   for(let y=hall?137:30;y<(hall?183:83);y+=24)rosette(152,y,8,.36)
  }
  // Masonry and the horizontal brass courses at the edge of each platform.
  function fascia(x,y,w,h,facing=true){
   b(x,y,w,h,K);
   for(let j=0;j<h;j+=7)for(let i=-(floor(j/7)%2)*7;i<w;i+=14){
    let v=y+j,a=max(0,i),u=x+a,l=min(w,i+13)-a;
    let c=stone[2+r(2)];
    b(u,v,l,min(6,h-j),c);b(u,v,l,1,stone[5],.52);
    if(j+4<h){b(u,v+4,l,2,stone[1],.4);b(u+1+r(4),v+1,2+r(4),1,stone[6],.13)}
   }
   b(x,y,w,2,stone[1]);b(x,y+1,w,1,stone[4]);
   if(facing){
    b(x,y+h-5,w,5,D);b(x,y+h-5,w,1,stone[5]);b(x,y+h-3,w,1,stone[3]);
    b(x,y+h,w,3,K,.36);b(x,y+h+3,w,3,K,.18)
   }else{b(x,y+1,w,3,stone[3]);b(x,y+1,w,1,stone[6]);b(x,y+3,w,1,stone[1])}
  }
  for(let ty=0;ty<13;ty++)for(let tx=0;tx<19;tx++)if(grid[ty][tx]==='#'){
   let x=tx*16,y=ty*16;
   fascia(x,y,16,16,ty===0);if(ty===12||!ty)continue;
   let right=tx>=9;
   b(x+(right?0:12),y,4,16,stone[1]);b(x+(right?1:13),y,1,16,stone[5]);
   if(!right)b(x+16,y,4,16,K,.22)
  }
  if(east){
   for(let x of [0,208]){
    fascia(x,0,96,64);fascia(x<100?0:224,144,x<100?96:80,64,false);
   }
  }else if(royal)for(let x of [0,224])fascia(x,0,80,48);
  function plinth(x,y,w,tone=stone){
   b(x-w-1,y-1,w*2+3,5,K);b(x-w,y,w*2+1,3,tone[3]);b(x-w,y,w*2,1,tone[5]);b(x-w,y,w,1,tone[6]);b(x-w,y+1,2,2,tone[4]);b(x+w-2,y+1,3,2,tone[2])
  }
  function band(x,y,w){
   b(x-w,y,w*2+1,4,K);b(x-w,y,w*2+1,1,gold[2]);b(x-w+1,y+1,w*2-1,1,gold[4]);b(x-w+2,y+1,w-1,1,gold[5]);b(x+w-3,y+1,3,1,gold[3]);b(x-w+1,y+2,w*2-1,1,gold[2])
  }
  function shaft(x,u,v,w){
   b(x-w,u,2*w+1,v-u,K);
   let colors=[4,7,6,4,6,5,3,4,2,3,1,2];
   for(let i=0;i<2*w-1;i++)b(x-w+1+i,u,1,v-u,stone[colors[floor(i/(w*2-1)*12)]]);
   b(x-w+1,u,2*w-1,3,K,.42);b(x-w+1,u+3,w*2-2,2,K,.21)
  }
  function pilaster(x,y,h){
   shaft(x,y+4,y+h-3,5);plinth(x,y,6);plinth(x,y+h-5,6);band(x,y+4,5)
  }
  // Stained lancets. The star in each window is picked out in amber glass.
  function glass(x,y,w,h){
   for(let j=0;j<h;j++){
    let v=y+j,l=w-round(w*max(0,1-j/(w+2))**2);
    b(x-l-2,v,l*2+5,1,stone[1]);b(x-l-1,v,l*2+3,1,stone[5]);b(x-l,v,l*2+1,1,K);
    for(let i=-l+2;i<=l-2;i++){
     let col=ink[max(2,min(5,round(3.8+sin((i-j)*.35)*.6+sin(j*.3)*.8)))];
     if(abs(i)>=l-3)col=j%3?0xf18a55:0xffc872;
     if((i+j+40)%9===0||(i-j+50)%9===0||i===0||j===h-7)col=T;
     p(x+i,v,col)
    }
   }
   let cy=y+round(h*.47);oval(x,cy,w-4,w-4,0x163463);lineRing(x,cy,w-4,w-4,gold[4]);
   for(let i=0;i<4;i++){let a=i*PI*.5+PI*.25;line(x,y+round(h*.47),x+round((w-4)*cos(a)),cy+round((w-4)*sin(a)),gold[3])}
   if(w>8){
    for(let d of [-1,1]){
     line(x+2*d,y+7,x+(w-4)*d,cy,gold[4]);line(x+(w-4)*d,cy,x,y+h-5,gold[3]);
     line(x+d*3,cy+5,x+d*4,y+h-2,ink[1]);
     jewel(x+5*d,y+h-4,2,ink)
    }
    jewel(x,y+6,2,gold);jewel(x,y+h-6,3,ink)
   }
   star(x,cy,w-3,gold[6],gold[4]);b(x-w-2,y+h,w*2+5,3,K);b(x-w-2,y+h,w*2+5,1,stone[6]);glow(x,cy,22,26,0xffde77,.18)
  }
  function sidelight(x,v){
   b(x-6,v-10,13,22,K);b(x-5,v-11,11,20,B);
   b(x-4,v-9,9,19,ink[1]);b(x-3,v-8,7,16,ink[3]);
   for(let i=0;i<3;i++)b(x-2,v-7+i*6,5,4,i===1?gold[3]:ink[5]);
   b(x,v-7,1,16,T);star(x,v,4,gold[5],gold[3]);b(x-6,v+10,13,1,stone[6]);
   glow(x,v,21,20,0xfca43f,.38)
  }
  if(hall){
   fascia(0,0,W,16);
   for(let x of [8,40,72,104,120,184,200,232,264,296])pilaster(x,-6,22);
   for(let x of [24,88,136,152,168,216,280])glass(x,-5,7,18);
  }else{
   for(let offset of [0,W-(east?96:80)]){
    let lift=east?0:-8;
    for(let x of (east?[6,32,64,89]:[6,28,52,74]))pilaster(x+offset,-4,east?67:51);
    for(let x of (east?[19,48,77]:[17,40,63])){
     let center=x===(east?48:40);
     glass(offset+x,(center?4:13)+lift,center?(east?12:10):7,(center?46:37)+lift)
    }
   }
   if(royal){fascia(80,0,144,16);for(let x of [89,215])glass(x,-10,7,22)}
  }
  for(let y=17;y<192;y+=12)for(let x of [2,297]){
   if((x>>4)===room.passageEdge && y>=69 && y<128)continue;
   if((east&&(y<65||y>129))||(royal&&y<47))continue;
   b(x,y,5,11,stone[1]);b(x,y,5,9,stone[2]);b(x,y,4,1,stone[5]);b(x+1,y+1,2,6,stone[3])
  }
  for(let v of [east?83:63,east?126:143])sidelight(7,v);
  if(!east)for(let v of [63,143])sidelight(296,v);
  // Light shafts land on the flagstones. Hard edges follow mullions.
  for(let beam of (east?[[17,75,34,139],[48,60,30,131]]:royal?[[5,58,32,172],[5,141,24,192],[45,47,36,177]]:[[5,58,32,155],[5,133,30,192],[85,16,34,116],[151,16,47,106]])){
   let [x,y,w,end]=beam;
   for(let v=y;v<end;v++){
    let d=(v-y)/(end-y),u=x+(v-y)*.53;
    for(let i=-w;i<=w;i++){
     if(t(u+i,v)==='#')continue;
     let f=1-abs(i/w),m=(i+w)%12===0||(v-y)%68<3?.42:1;
     let flash=(f>.54?.54:f>.1?.34:.14)*(1-d*.76);
     p(u+i,v,f>.65?0xffe193:0xffb44b,m*flash);
     if((v*7+i*13)%313===0&&f>.32)p(u+i,v,0xffefbf,.5)
    
    }
   }
  }
  if(east)for(let offset of [4,230]){
   let dx=offset===4?90:70;
   fascia(offset,146,dx,60,false);
   b(offset+4,151,dx-8,46,K);b(offset+5,152,dx-10,44,stone[2]);
   for(let i=10;i<dx-5;i+=15){shaft(offset+i,153,192,5);band(offset+i,157,5);plinth(offset+i,190,6)}
   fascia(offset,194,dx,14,false);
   for (let x=offset+6;x<=offset+dx-12;x+=9){
    const v=193+r(2);b(x,v,8,4,stone[1]);b(x,v,7,3,stone[4]);b(x,v,7,1,stone[6]);b(x,v+2,4,1,stone[3])
   }
   let u=offset+floor(dx/2);
   b(u-11,151,23,42,K);b(u-10,152,21,39,stone[2]);b(u-7,154,15,35,ink[1]);
   lineRing(u,171,8,14,stone[5]);lineRing(u,171,5,10,ink[3]);star(u,171,6,gold[4],gold[2]);
   for(let m of [-1,1])jewel(u,171+12*m,2,gold)
   
  }
  function pillar(x,y){
   plinth(x,y-5,8);plinth(x,y-8,7);shaft(x,y-31,y-8,6);band(x,y-11,6);
   band(x,y-32,7);plinth(x,y-36,9);
   b(x-8,y-37,17,1,stone[6]);b(x-8,y-39,18,2,stone[5]);b(x-6,y-40,14,1,stone[4]);
   for(let d of [-1,1]){oval(x+6*d,y-32,3,3,gold[1]);oval(x+6*d,y-33,2,2,gold[4]);p(x+6*d,y-33,gold[2]);b(x+4*d,y-29,1,2,gold[2])}
   jewel(x,y-31,3,gold);jewel(x,y-31,2,sea);
   b(x-4,y-25,1,14,ivory[7],.67);b(x-6,y-36,9,1,ivory[6]);
   line(x,y-26,x,y-21,gold[3]);p(x,y-22,gold[5]);b(x-6,y-8,7,1,stone[6]);p(x-7,y-35,gold[6])
  }
  function banner(x,y,teal=false){
   let a=teal?sea:wine;
   let top=y-37;
   for(let i=-8;i<=8;i++){
    let h=36-abs(i),u=x+i;
    b(u,top+2,1,h+1,K);
    b(u,top+2,1,h,a[[0,2,5,2,3,4,3,3,3,2,1,2,3,3,2,1,0][i+8]]);
    b(u,top+1,1,4,a[1]);b(u,top+h-1,1,2,gold[3]);p(u,top+h-1,gold[5]);
    if(abs(i)===7)b(u,top+2,1,h-2,gold[4]);
   }
   for(let d of [-1,1]){
    b(x+d*11-1,top-1,3,10,gold[1]);b(x+d*11,top,1,9,gold[4]);
    jewel(x+11*d,top+10,2,gold)
   }
   lineRing(x,top+17,6,7,gold[3]);star(x,top+17,6,gold[5],gold[3]);
   for(let sign of [-1,1]){
    b(x+sign*4,top+4,1,6,a[5]);b(x+sign*5,top+4,1,3,a[5]);p(x+sign*5,top+27,gold[4])
   }
   b(x,top+23,1,5,gold[4]);jewel(x,top+28,2,gold);
   band(x,top-1,12);
   for(let d of [-1,1])jewel(x+d*12,top,2,gold)
  }
  function brazier(x,y){
   plinth(x,y-4,6);shaft(x,y-14,y-5,4);band(x,y-8,4);
   for(let q=0;q<5;q++)b(x-q-4,y-12-q,9+2*q,1,gold[[1,3,4,2,2][q]]);
   band(x,y-19,8);
   for(let z=0;z<13;z++){
    let w=round(5.7*(1-z/13)**.61),u=x+round(z>5?sin(z*.66)*1.8:0);
    b(u-w,y-19-z,1+w*2,1,z>8?0xf06a30:0xff8524);
    if(w>2)b(u-w+2,y-19-z,w*2-3,1,gold[4]);
    if(z<6)b(u-1,y-19-z,3,1,gold[6]);
   }
   for(let i=0;i<7;i++){
    p(x-6+r(13),y-34+r(11),i%3?gold[4]:gold[6])
   }
   glow(x,y-21,26,25,0xff771d,.5);glow(x,y-22,10,9,0xffc949,.58);
   oval(x,y-21,2,2,0xfff8cb);b(x,y-25,1,4,0xfff5ac);b(x-5,y-17,11,1,gold[5])
  }
  // Observatory armillary, its blue glass cut by two different brass orbits.
  function globe(x,y){
   let v=y-29;
   plinth(x,y-5,15);plinth(x,y-9,12);band(x,y-11,12);
   shaft(x,y-16,y-11,9);band(x,y-16,11);jewel(x,y-11,3,gold);jewel(x,y-11,2,ink);
   lineRing(x,v,18,17,K,-.6);lineRing(x,v,17,16,gold[4],-.6);
   for(let s of [-1,1]){
    lineRing(x,v,20,7,K,s*.59);lineRing(x,v-1,20,7,gold[4],s*.59)
   }
   oval(x,v,13,13,K);
   for(let u=-12;u<=12;u++)for(let j=-12;j<=12;j++){
    if(u*u+j*j>144)continue;
    let k=sqrt((u+6)**2+(j+6)**2);
    p(x+u,v+j,ink[k<3?6:k<6?5:k<9?4:k<13?3:k<18?2:1])
   }
   for(let i=0;i<23;i++){let a=r(100)*.063,d=r(11);p(x+cos(a)*d,v+sin(a)*d,i%3?ink[5]:gold[5])}
   lineRing(x,v,6,12,ink[5],-.4,0,PI,.43);
   lineRing(x,v,12,6,ink[5],-.44,0,PI,.43);
   lineRing(x,v,12,12,ink[5],0,PI,PI*1.6,.71);
   star(x+4,v-4,4,ink[6],ink[5]);glow(x-4,v-2,22,22,ink[4],.24);
   for(let s of [-1,1]){
    lineRing(x,v+1,20,7,gold[1],s*.59,0,PI);
    lineRing(x,v,20,7,gold[3],s*.59,0,PI);
    lineRing(x,v-1,20,7,gold[5],s*.59,0,PI)
   }
   for(let s of [-1,1]){jewel(x+s*17,v+s*10,2,gold);jewel(x-s*17,v+s*10,2,gold)}
   star(x,v-17,5,gold[5],gold[3]);glint(x-6,v-6);glint(x-17,v+9);
   b(x-11,y-5,23,1,gold[4]);b(x-5,y-6,11,2,gold[2]);b(x-4,y-6,9,1,gold[5]);
  }
  function furniture(x,y,kind,register){
   let shelf=kind==='bookcase',seat=kind==='bench',top=y-(shelf?34:seat?11:19),w=22;
   const wood=[0x261e34,0x502636,0x78393a,0xa75238,0xcf7143,0xf99b56,0xfec97a];
   b(x-w-1,top,2*w+3,y-top+1,wood[0]);
   b(x-w,top+1,w*2+1,y-top-2,wood[2]);
   for(let i of [-1,1]){
    let u=x+i*(w-3);
    b(u-2,top+1,5,y-top,wood[1]);b(u-1,top+1,2,y-top-1,wood[4]);
    b(u-1,y-4,3,3,gold[2]);b(u-1,y-4,3,1,gold[5]);
   }
   if(shelf){
    for(let k=0;k<3;k++){
     let v=top+10+10*k;
     b(x-16,v-7,33,7,wood[0]);b(x-16,v,33,1,wood[5]);
     for(let i=-16;i<=14;){
      let q=1+r(3),a=[wine,ink,sea,ivory,wood][r(5)],h=4+r(4);
      b(x+i,v-h,q,h,a[2]);b(x+i,v-h,1,h,a[4]);b(x+i,v-2,q,1,gold[3]);p(x+i,v-h,a[5]);i+=q+1
     }
    }
    b(x-w,top+1,w*2,3,wood[4]);b(x-w,top+1,w*2,1,wood[6]);
    for(let s of [-1,1]){band(x+s*19,top+3,3);band(x+s*19,y-5,3)}
    b(x-10,top-2,20,4,wood[0]);b(x-9,top-2,18,3,wood[3]);jewel(x,top-1,3,gold);
    return;
   }
   if(seat){
    b(x-w+6,y-4,w*2-11,5,stone[2]);b(x-w+6,y-3,w*2-11,3,D);
    for(let i=0;i<2;i++){b(x-w+1,top+1+i*4,2*w-1,3,wood[3]);b(x-w+1,top+1+i*4,2*w-1,1,wood[5]);b(x-w+1,top+4+i*4,2*w-1,1,wood[1])}
    for(let i of [-18,18])p(x+i,top+6,gold[6]);
    for(let i of [-13,-5,3,11]){p(x+i,top+2,wood[2]);b(x+i-2,top+6,4,1,wood[2])}
    for(let i of [-18,18]){b(x+i-1,top-1,4,7,K);b(x+i,top-1,2,6,wood[4]);b(x+i-1,top-2,4,2,wood[1]);b(x+i-1,top-2,3,1,gold[4])}
    return;
   }
   b(x-16,y-8,33,8,D);b(x-16,y-8,32,6,wood[1]);b(x-16,y-8,32,1,wood[4]);
   b(x-14,y-6,28,1,wood[2]);b(x-1,y-5,4,2,gold[3]);b(x,y-5,2,1,gold[5]);
   for(let i=0;i<3;i++){b(x-w,top+i*4,w*2+1,4,wood[2]);b(x-w,top+i*4,w*2+1,3,wood[3]);b(x-w,top+i*4,w*2+1,1,wood[4])}
   b(x-w,top+11,w*2+1,2,K);b(x-w,top+10,w*2+1,1,wood[6]);
   if(register){
    b(x-13,top-1,27,13,ink[1]);b(x-12,top,25,10,gold[3]);b(x-11,top,23,10,sea[1]);
    for(let sign of [-1,1]){
     for(let i=0;i<10;i++){
      let v=top+round((i-4)**2/11)-2;
      b(x+sign*(i+1),v,1,10,ivory[3]);b(x+sign*(i+1),v,1,9,ivory[5]);b(x+sign*(i+1),v,1,8,ivory[7])
     }
     for(let j=1;j<=3;j++)b(x+(sign>0?2:-8),top+2*j-2,5+r(2),1,ivory[2])
    }
    b(x-1,top+7,2,5,wine[5]);
    oval(x+16,top+3,3,2,D);b(x+14,top+1,5,1,ink[4]);
    for(let i=0;i<12;i++){let u=x+16+round(.37*i);b(u,top-i,i>4&&i<10?3:1,1,ivory[7]);if(i>3)p(u-1,top-i,ivory[4])}
    b(x-19,top-4,4,9,ivory[5]);b(x-20,top+4,6,2,gold[3]);
    oval(x-17,top-6,1,2,0xfffbac);glow(x-17,top-6,12,13,0xffb335,.61)
   }else{
    for(let i=0;i<2;i++){
     let u=x-17+i*6;
     b(u,top-1,15,9,ivory[2]);b(u,top-2,14,8,ivory[6]);b(u,top-2,14,1,ivory[4]);b(u+2,top+1,9,1,ivory[2]);b(u+2,top+3,6,1,ivory[2]);
    }
    b(x-3,top+4,5,4,wine[2]);b(x-2,top+3,3,3,wine[4]);p(x-1,top+4,gold[5]);
    for(let i=0;i<3;i++){let u=x+7+i%2*2,v=top+4-i*4;b(u,v,12,4,K);b(u,v+1,11,2,ivory[5]);b(u,v-2,11,3,[ink,wine,sea][i][3]);b(u+2,v-2,1,3,gold[4])}
   }
  }
  function plant(x,y){
   for(let j=0;j<10;j++){let w=4+round(j*.26);b(x-w,y-j,2*w+1,1,K);b(x-w+1,y-j,2*w-1,1,sea[2]);b(x-w+2,y-j,4,1,sea[4]);p(x-w+3,y-j,sea[5])}
   band(x,y-11,7);jewel(x,y-5,2,gold)
   for(let sign of [1,-1])for(let i=0;i<4;i++){
    let u=x+sign*(8-i*2),v=y-15-i*4+r(4);
    line(x,y-10,u,v,0x1d3942);
    for(let j=0;j<9;j++){
     let dx=u+round(sign*2*cos(j*.32)),w=j<2||j>6?1:2;
     b(dx-w,v+j-3,w*2+1,1,0x16343c);b(dx-w,v+j-3,w*2,1,0x276555);b(dx-w,v+j-3,w,1,0x5e9d5f);p(dx-w,v+j-3,0xa2bc64)
    }
   }
  }
  function arch(){
   for(let s of [-1,1]){
    let x=152+s*26;
    fascia(x-13,0,26,61);
    for(let q of [-7,7]){shaft(x+q,11,56,5);band(x+q,52,5);plinth(x+q,57,6);plinth(x+q,10,6)}
    b(x-8,9,17,40,K);b(x-7,10,15,37,ink[1]);
    for(let d of [-1,1]){line(x+d*6,13,x+d*5,45,gold[3]);line(x,14,x+d*6,21,ink[4]);line(x+d*6,21,x,36,ink[4])}
    jewel(x,24,5,ink);jewel(x,24,3,gold);b(x-1,31,3,11,sea[3]);b(x,33,1,6,sea[5]);band(x,44,8)
    
    for(let j=0;j<13;j++){
     let u=152+s*(j+9),v=10+round(j*j*.13);
     b(u,0,1,v,K);b(u,0,1,v-2,stone[3]);b(u,v-5,1,3,stone[5]);p(u,v-2,gold[4])
    }
   }
  }
  function royalCurtain(){
   band(152,1,66);
   for(let s of [-1,1]){
    for(let i=0;i<63;i++){
     let q=i/62,h=round(6+10*sin(PI*q)),k=round(2.9+sin(i/2)*1.05);
     b(152+s*i,4,1,h+2,K);b(152+s*i,4,1,h,wine[k]);if(i%6===2)b(152+s*i,4,1,h-3,wine[5],.46);b(152+s*i,3+h,1,2,gold[2]);p(152+s*i,3+h,gold[5])
    }
    for(let q=0;q<2;q++){
     let x=152+s*(17+q*35);
     b(x,14,1,8,gold[2]);jewel(x,23,2,gold)
    }
   }
   // The same winged stellar seal hangs above the gate.
   for(let d of [-1,1]){
    for(let i=0;i<3;i++) {
     let u=152+d*(18-3*i),v=3+i*4;
     line(152+d*6,10+i*3,u,v,gold[1]);line(152+d*6,9+i*3,u,v-1,gold[3]);line(152+d*6,8+i*3,u,v-2,gold[5])
    }
   }
   jewel(152,9,10,gold);jewel(152,9,8,sea);star(152,9,6);
   glint(148,4)
  }
  function throne(x,y){
   plinth(x,y-4,22,ivory);plinth(x,y-8,20,ivory);band(x,y-10,19);
   for(let i=-15;i<=15;i++){
    let u=x+i,v=y-48+round(abs(i)*.57);
    b(u,v,1,y-v-7,K);b(u,v+1,1,y-v-10,gold[3]);b(u,v+2,1,y-v-12,gold[5]);b(u,v+4,1,y-v-15,gold[2]);
    if(abs(i)<13) b(u,v+7,1,y-v-21,wine[2])
   }
   for(let j=0;j<6;j++)for(let i=-1;i<=1;i++){
    let u=x+i*6,v=y-34+j*4;
    for(let s of [-1,1])line(u,v-2,u+s*3,v,wine[4]);p(u,v-2,gold[3])
   }
   for(let s of [-1,1]){
    let u=x+s*16;
    shaft(u,y-44,y-12,3);band(u,y-44,4);jewel(u,y-46,3,gold);
    b(u-2,y-39,5,23,gold[2]);b(u-1,y-39,2,23,gold[5]);
    for(let n=0;n<3;n++){
     let dx=x+s*(9+n*4),v=y-41-n*2;
     line(dx,v,dx+s*4,v-9,gold[2]);line(dx+s,v,dx+s*5,v-9,gold[4]);line(dx+s*2,v,dx+s*6,v-9,gold[5])
    }
    band(u,y-19,5);b(u-4,y-16,9,6,gold[1]);b(u-3,y-16,7,6,gold[4]);b(u,y-16,4,6,gold[2]);jewel(u,y-21,4,gold);jewel(u,y-21,2,ink)
   }
   b(x-11,y-16,23,6,wine[1]);b(x-11,y-16,23,4,wine[4]);b(x-9,y-15,18,1,wine[5]);
   jewel(x,y-47,8,gold);jewel(x,y-47,6,ink);star(x,y-47,5);glint(x-2,y-51);
   for(let s of [-1,1]){line(x+s*13,y-33,x+s*13,y-22,gold[5]);jewel(x+s*16,y-13,2,gold);b(x+s*14,y-20,1,9,gold[3])}
   b(x-10,y-2,21,1,ivory[5])
  }
  if(royal)royalCurtain();
  if(hall) {
   // Flecks of warm dust around the meridian line.
   for(let [x,y] of [[144,22],[163,26],[134,41],[176,32],[181,36],[109,28],[124,42],[42,73],[183,40],[190,55],[187,36]]){
    p(x,y,gold[5]);p(x,y+1,gold[4],.45)
   }
  }
  if(east)arch();
  const shadows={table:[23,4,12,4],bench:[22,3,10,4],pillar:[9,5,20,9],plant:[7,3,11,6],brazier:[7,3,14,5],statue:[16,4,21,7],throne:[23,5,10,4],bookcase:[22,4,10,4],banner:[6,3,12,5]};
  const props=room.props.map(pr=>({pr,x:16*pr.x+(pr.kind==='statue'?16:8),y:16*pr.y+15})).sort((a,b)=>a.y-b.y);
  for(let {pr,x,y} of props){
   let spec=shadows[pr.kind];
   if(spec)shadow(x,y-2,...spec);
   if(pr.kind==='brazier')glow(x,y-6,34,22,0xff9229,.47)
  }
  for(let {pr,x,y} of props){
   switch(pr.kind){
    case 'banner':banner(x,y,pr.variant==='teal');break;
    case 'pillar':pillar(x,y);break;
    case 'statue':globe(x,y);break;
    case 'brazier':brazier(x,y);break;
    case 'bench':case 'table':case 'bookcase':furniture(x,y,pr.kind,pr.variant==='register');break;
    case 'plant':plant(x,y);break;
    case 'throne':throne(x,y);break;
   }
  }
  for(let v=4;v<304;v+=16){
   if(t(v,199)!=='#')continue;
   b(v-4,193,16,3,stone[1]);b(v-4,193,15,2,stone[4]);b(v-4,193,15,1,stone[5])
  }
  for(let x of [9,71,233,295]){
   b(x-7,190,15,18,K);plinth(x,190,7);shaft(x,194,208,5);band(x,195,6);
  }
  for(let j=0;j<13;j++)for(let i=0;i<19;i++)if(grid[j][i]==='+'){
   let dx=i===0?-1:i===18?1:0,dy=j===0?-1:j===12?1:0,x=i*16+8,y=j*16+8;
   for(let width of [1,0])for(let m=-4;m<=4;m++){
    let u=x+dx*(2-abs(m))+dy*m,v=y+dy*(2-abs(m))+dx*m;
    b(u-width,v-width,(dx?2:1)+width*2,(dy?2:1)+width*2,width?gold[0]:gold[6])
   }
  }
  const out=ctx.createImageData(W,H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   let i=y*W+x,s=buf[i],f=max(0,1-min(x,W-1-x,y,H-1-y)/34);
   let c=mix(s,0xffba6a,max(0,.12*(1-x/W-y/H*.25)));
   c=mix(c,0x0d1136,(.015+.092*x/W+.22*f)*(1-(c>>>16)/490));
   out.data[i*4]=c>>>16;out.data[i*4+1]=(c>>>8)&255;out.data[i*4+2]=c&255;out.data[i*4+3]=255
  }
  ctx.putImageData(out,0,0)
 }
 return Object.freeze({draw})
})();

// 星脈の継ぎ手Ⅱ • 星路の入口 / 修練場・前庭。タイルとオブジェクトの位置は元のルームから取る。
window.RMTrail=(()=>{
 'use strict';
 function draw(ctx,room){
  const {dot,bar,line,oval,glow,shadow,mix,rnd,pick,leaf,tree,flowers,lamp,hedge,ink,navy,dark,clay,ochre,pear,white,foam,state,map,ground,edge,exits,finish}=TownKit(ctx,room);
  const {min,max,floor,round,sin,cos,sqrt,abs,PI}=Math;
  const W=room.w*16,H=room.h*16;
  const props=room.props.map(p=>({...p,x:p.x*16+8+(p.w%2?0:8),y:(p.y+1)*16-1})).sort((a,b)=>a.y-b.y);
  function polygon(points,c,t=1){
   const ys=points.map(p=>p[1]);
   for(let y=min(...ys);y<max(...ys);y++){
    let xs=[];
    for(let i=0;i<points.length;i++){
     const [x0,y0]=points[i],[x1,y1]=points[(i+1)%points.length];
     if((y0<=y)!=(y1<=y))xs.push(round(x0+(y-y0)*(x1-x0)/(y1-y0)));
    }
    xs.sort((a,b)=>a-b);
    for(let i=1;i<xs.length;i+=2)bar(xs[i-1],y,1+xs[i]-xs[i-1],1,c,t);
   }
  }
  function shine(x,y,r,c,w=white){
   bar(x-r,y,2*r+1,1,c);bar(x,y-r,1,2*r+1,c);dot(x,y,w);
  }
  function gem(x,y,a,b,palette){
   let [outline,edge,sun,shadow,night]=palette;
   for(let d=-b;d<=b;d++){
    let s=round((1-abs(d)/b)*a);
    bar(x-s,y+d,s*2+1,1,outline);
    if(s>0){
     bar(x-s+1,y+d,s,1,d<0?edge:sun);
     bar(x+1,y+d,s-1,1,d<0?shadow:night);
    }
   }
   dot(x-1,y-1,white)
  }
  const amber=[0x42243d,0xfffac5,0xffb14e,0xd76b32,0xa6433d];
  const glass=[0x152642,0xebfff8,0x7ffdec,0x21cace,0x20668b];
  function jewels(x,y,gold){
   const p=gold?amber:glass,edge=gold?0xf3b35d:0x69dcee;
   bar(x-7,y-3,15,4,0x181931);bar(x-6,y-5,13,4,0x312f4d);bar(x-6,y-4,12,2,0x6b6579);
   bar(x-7,y-4,14,1,0xbba58c);bar(x-6,y-2,9,1,0xa28372);
   bar(x-4,y-16,9,12,ink);bar(x-3,y-16,7,11,0x3f4262);bar(x-3,y-16,2,11,0x8b82a0);
   bar(x-2,y-16,3,11,0x243451);bar(x+2,y-16,1,11,0x726889);
   bar(x-6,y-14,13,3,ink);bar(x-5,y-14,11,2,0x856365);bar(x-6,y-14,12,1,edge);
   gem(x,y-10,3,4,p);
  }
  function waystone(x,y){
   const z=y-21;
   shadow(x,y-2,10,3,11,5);jewels(x,y,true);
   for(let i=0;i<2;i++){
    let s=i?-1:1;
    polygon([[x+s*3,z+8],[x+s*11,z+3],[x+s*7,z+8],[x+s*2,z+11]],ink);
    line(x+s*3,z+9,x+s*9,z+6,0xf5a852);
   }
   for(let a=0;a<64;a++){
    let u=sin(a*PI/32)*8,v=cos(a*PI/32)*8;
    dot(x+u,z+v,0x452038);dot(x+u*.9,z+v*.9,a%4?0xe58239:pear);
   }
   glow(x,z,23,22,0xff9319,.38);
   for(let t=-10;t<=10;t++){
    let w=round(10*(1-abs(t)/10)**3.4);
    bar(x-w-1,z+t,2*w+3,1,0x753432);bar(x-w,z+t,2*w+1,1,0xffce58);
    if(w)bar(x+1,z+t,w,1,t<0?0xed8522:0xfff4a0);
    if(t>0&&w)bar(x-w,z+t,w,1,0xed8522);
   }
   gem(x,z,4,5,[0xffc549,0xffffe7,0xffefa9,0xffcc50,0xffab42]);
   shine(x,z,4,white,0xffffff);glow(x,z,14,14,0xffffb2,.44);
  }
  function observation(x,y){
   const z=y-21;
   shadow(x,y-2,9,3,9,5);jewels(x,y,false);
   oval(x,z,8,8,0x112141);oval(x,z,7,7,0x51788d);oval(x,z,6,6,0x143463);
   for(let a=0;a<16;a++){
    let t=a*PI/8;
    dot(x+sin(t)*7,z+cos(t)*7,0x89c4cf)
   }
   oval(x-1,z,5,5,0x90f9f2);oval(x+1,z-2,4,4,0x143463);
   line(x-4,z,x-3,z+2,white);line(x-3,z+2,x,z+4,white);
   shine(x+2,z-2,2,0x80ffff,0xe7ffff);
   for(let s of [-1,1]){
    bar(x+s*8-1,z-2,3,5,ink);bar(x+s*8-1,z-1,3,3,0xc78445);dot(x+s*8-1,z-1,0xffda91);
   }
   glow(x,z,19,17,0x34edfa,.31);
  }
  function altar(x,y){
   shadow(x,y-2,10,3,7,4);
   for(let [v,w,h,c] of [[-3,7,4,ink],[-4,6,3,0x6d6478],[-6,5,4,0x373154],[-9,8,5,ink],[-9,7,3,0x936353],[-8,7,1,0xe4a962]]){
    bar(x-w,y+v,w*2+1,h,c);
   }
   oval(x,y-9,8,3,ink);oval(x,y-9,7,2,0xc9b99d);oval(x,y-9,5,1,0x3f3548);
   for(let s of [-1,1]){
    bar(x+s*5-1,y-6,2,5,0x9b9296);bar(x+s*5-1,y-6,1,4,0xf7d298);
    gem(x+4*s,y-12,3,3,s>0?glass:amber);
   }
   gem(x,y-5,3,4,[0x3f2344,0xfdfbff,0xffb7da,0xe9609b,0x7a3869]);
   glow(x,y-9,14,10,0xfb797b,.31);
  }
  function crystals(x,y){
   function quartz(px,py,w,h,d,p){
    const sx=px+d,sy=py-h,hy=sy+round(h*.31),u=px+round(.8*d);
    polygon([[px-w,py-3],[u-w,hy],[sx,sy],[u+w,hy],[px+w,py-3],[px,py]],0x152141);
    polygon([[px-w+1,py-4],[u-w+1,hy],[sx,sy+2],[u+w-1,hy],[px+w-1,py-4],[px,py-1]],p[0]);
    polygon([[px-w+1,py-4],[u-w+1,hy],[u,hy+3],[px,py-1]],p[1]);
    polygon([[sx,sy+2],[u-w+1,hy],[u,hy+3],[u+w-1,hy]],p[2]);
    line(u+1,hy+3,px+1,py-4,p[3]);
    line(u-w+1,hy,sx,sy+2,p[4]);line(u,hy+3,u+w-1,hy,p[4]);
    dot(u-w+2,hy,p[4]);line(u-w+1,hy,px-w+2,py-4,p[2],.68);
   }
   const indigo=[0x302e74,0x554bb4,0x8977e9,0x615cdb,0xcdc9ff];
   const blue=[0x183869,0x2875b0,0x5fbacc,0x3992c7,0xaff2f3];
   shadow(x,y-3,15,4,15,7);
   if(x<152){quartz(x-6,y-4,5,18,-5,blue);quartz(x+7,y-3,5,22,5,indigo);
   quartz(x-1,y-2,7,31,-1,indigo);quartz(x+4,y,4,13,3,blue);
   quartz(x-8,y-1,4,9,0,indigo);}else{quartz(x+8,y-3,5,17,4,blue); quartz(x-5,y-1,6,20,-5,indigo); quartz(x+1,y-2,6,28,3,blue);quartz(x+6,y-1,4,10,3,indigo);quartz(x-9,y-2,3,10,-3,blue)}
   glow(x-1,y-21,24,28,0x4f73fc,.30);
   for(let i=0;i<14;i++)bar(x-15+rnd(28),y-rnd(3),2+rnd(3),1,pick([0x2e4b52,0x456655,0x589463,0x274657]));
  }
  function water(){
   for(let y=110;y<H;y++)for(let x=0;x<112;x++){
    if(map(x,y)!=='~')continue;
    const c=mix(0x194958,0x358e8c,(x+sin(y/5)*10+y-110)/210);
    dot(x,y,c);
   }
   for(let i=0;i<390;i++){
    let x=rnd(111),y=112+rnd(96);
    if(map(x+7,y)!=='~')continue;
    bar(x,y,1+rnd(7),1,pick([0x7fc9bb,0x246c85,0x103b59,0x4b9d96]),.55)
   }
   for(let y=112;y<H;y++)for(let x=0;x<112;x++){
    if(map(x,y)!=='~')continue;
    if(map(x,y-4)!=='~'||map(x+4,y)!=='~')dot(x,y,0x092e43,.77);
    else if((map(x,y-5)!=='~'||map(x+5,y)!=='~')&&rnd(3))dot(x,y,0x83cdb4,.75)
   }
   for(let i=0;i<1450;i++){
    let x=rnd(58)*2,y=110+rnd(50)*2;
    if(map(x,y)!=='~'||map(x+4,y-4)==='~')continue;
    if(!rnd(5))bar(x-6,y+6,6,1,0x79c4c0,.7);
    oval(x,y,4,2,0x112e44);oval(x,y-2,4,3,0x41545a);oval(x-1,y-3,2,1,0x7f886c);
    if(rnd(2))leaf(x+1,y-5,4,-1)
   }
   for(let [x,y] of [[15,158],[26,172],[36,161],[56,197],[77,201],[9,191],[28,186]]){
    oval(x,y+1,5,2,0x102e3a);oval(x,y,5,2,0x45795c);oval(x-1,y-1,3,1,0x809f60);bar(x-4,y,4,1,0x275760);
    if(!rnd(2)){bar(x-2,y-3,5,2,0xcd75a1);bar(x-1,y-4,3,3,0xffb4a8);dot(x,y-3,white)}
   }
  }
  function trail(){
   ground();edge();water();
   for(let y=16;y<193;y++)for(let x=16;x<288;x++){
    if(map(x,y)!=='p')continue;
    for(let [a,b] of [[0,1],[0,-1],[1,0],[-1,0]]){
     if(map(x+a,y+b)!==',')continue;
     let u=x+a*(rnd(6)-2),v=y+b*(rnd(4)-1);
     if(!rnd(6)){
      oval(u,v,3+rnd(4),1+rnd(2),0x73713d,.6);
      bar(u-2,v-1,4,1,0xd1a356,.58);dot(u+1,v-2,0x98af58)
     }else{
      bar(u-1,v,3,1,0x456040,.7);line(u-1,v,u-2,v-rnd(3),0x719442,.77);bar(u,v-1,2,1,0x97ab55,.87)
     }
    }
   }
   for(let i=0;i<180;i++){
    const x=22+rnd(256),y=22+rnd(163);
    if(![',','p'].includes(map(x,y)))continue;
    if(map(x,y)===','){
     bar(x-1,y+1,4,1,0x325038);line(x,y,x-1,y-3,0x719140);line(x+1,y,x+3,y-2,0xaab651);
    }else{
     bar(x,y,4,1,0x745745,.45);bar(x,y-1,3,1,0xffdfa2,.46)
    }
   }
   // A circular brass and blue stone inlay around the gold star.
   for(let v=-18;v<=18;v++)for(let u=-24;u<=24;u++){
    const r=round(sqrt((v*1.38)**2+u*u));if(r>24)continue;
    const col=r===24?0x42374c:r===23?0xffc360:r===20?0xba8057:r===19?0xffcc70:r>18?0x385258:0x567771;
    dot(152+u,72+v,col,r<19?.8:1);
   }
   for(let d=0;d<24;d++){
    let a=d*PI/12;
    line(152+sin(a)*21,72+cos(a)*15,152+sin(a)*22,72+cos(a)*16,0xf5ce6d);
    if(d%3===0)line(152+sin(a)*18,72+cos(a)*13,152+sin(a)*8,72+cos(a)*6,0xbc9460)
   }
   for(let p of props)if(p.kind==='tree')shadow(p.x,p.y-3,16,6,35,12);
   for(let p of props)if(p.kind==='tree'){
    tree(p.x,p.y);
    for(let j=0;j<4;j++)hedge(p.x+pick([-1,1])*(8+rnd(11)),p.y-5-rnd(8),5+rnd(3));
    for(let j=0;j<3;j++){
     let u=p.x-15+rnd(30),v=p.y-28-rnd(13);
     leaf(u,v,rnd(4)+5,-1);
    }
    for(let j=0;j<24;j++){
     let u=p.x-18+rnd(36),v=p.y-38+rnd(18);
     if(!rnd(2))bar(u,v,1+rnd(3),1,pick([0xc9c45f,0x559052,0x69a577]),.68)
    }
   }
   for(let p of props)if(p.kind==='flowers')flowers(p.x,p.y-4,11,p.variant==='pink'?0xffbcea:0xeaffc9);
   // A loose canopy casts a cool hue into the grove. Isolated sun shafts
   // continue across the ground so each beam dissolves between the leaves.
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const s=state[x+y*W],b=1-min(1,sqrt(((x-148)/150)**2+((y-113)/180)**2));
    let k=.14+.21*(1-b)+.06*sin(x/13+y/15);
    let c=mix(s,0x072242,k);
    if(map(x,y)!=='~'&&((s>>8)&255)>=(s>>16)-15)c=mix(c,0x005762,.16);
    dot(x,y,c);
   }
   for(let [a,w,f] of [[12,28,.14],[55,11,.16],[77,32,.17],[157,14,.11],[182,6,.13]]){
    for(let y=0;y<H;y++){
     let x0=a+y*.67,t=1-(y/H)**1.4;
     for(let u=-w;u<w;u++)dot(x0+u,y,0xeaf6b8,t*f*(1-(u/w)**2))
    }
   }
   for(let x=0;x<W;x+=8){let y=1+rnd(5);hedge(x,y,9+rnd(6));if(!rnd(6))leaf(x,y+4,10,-1)}
   for(let y=0;y<110;y+=9){
    if(!rnd(2))leaf(3,y,9+rnd(6),-1);
    if(!rnd(3))leaf(300,y,9+rnd(6),-1);
   }
   for(let i=0;i<4;i++)glow(98+i*9,48+i*16,30,32,0xf9f77d,.063);
   for(let p of props)if(p.kind==='crystal')crystals(p.x,p.y);
   for(let p of props){
    if(p.kind==='waystone')waystone(p.x,p.y);
    if(p.kind==='observationStone')observation(p.x,p.y);
    if(p.kind==='tuningAltar')altar(p.x,p.y);
   }
   for(let i=0;i<48;i++){
    let x=16+rnd(272),y=18+rnd(160);
    if(map(x,y)!==','||abs(x-152)<42)continue;
    dot(x,y,0xfffaaa);glow(x,y,7,7,0xeafa52,.37);
    if(!rnd(3))dot(x+1,y,0xffd870)
   }
   exits();finish(false);
  }
  // A flared ridge with alternating dark gutters and sunlit tile caps.
  function tiledRoof(x,y,cap,w,steps){
   for(let i=0;i<steps;i++){
    const v=i/(steps-1),r=round(cap+(w-cap)*(v**1.35));
    for(let u=-r;u<=r;u++){
     const h=y+i-round(6*(abs(u)/r)**5),
           a=round((u/r+1)*(w-2)),b=a%5;
     let c=[0x102835,0x48848a,0x316970,0x295366,0x244759][b];
     if(u>r*.42)c=mix(c,0x1a1b39,.37);
     if(u< -r*.48)c=mix(c,0x9dd1ac,.32);
     if(i%5===0)c=mix(c,0x1b1932,.67);
     else if(i%5===1)c=mix(c,0xa7ce9e,.16);
     if(abs(u)>r-2)c=abs(u)===r?ink:u<0?0x9ed1a4:0x76866d;
     bar(x+u,h,1,2,c);
    }
   }
   const Y=y+steps;
   for(let u=-w;u<=w;u++){
    const h=Y-round(6*(abs(u)/w)**5);
    bar(x+u,h,1,6,ink);dot(x+u,h,0x132b53);
    dot(x+u,h+1,u%5===0?0x34405e:u<0?0x84ada1:0x417d80);
    dot(x+u,h+3,u%5?0xc47945:0x632f34);
    if(u%5===1)dot(x+u,h+4,0xf6ae51)
   }
   bar(x-cap,y-2,2*cap+1,5,ink);bar(x-cap+1,y-1,cap*2-1,2,0x3f717e);bar(x-cap+1,y-1,cap*2-1,1,0x97b9a5);
   for(let s of [-1,1]){
    const a=x+s*cap;
    for(let i=0;i<8;i++){
     let v=a+s*i,b=round((i/8)**2*5);
     bar(v,y-b-2,1,5,ink);dot(v,y-b-1,0xf9b858);dot(v,y-b,0x9d5036);
    }
    oval(a+s*7,y-6,2,2,ink);dot(a+s*7,y-7,pear);dot(a+s*7,y-6,0xe4964c);
    const xx=x+s*(w-1);
    oval(xx,Y-4,2,3,ink);bar(xx-1,Y-7,3,3,ochre);dot(xx-1,Y-7,white)
   }
  }
  function crest(x,y,r){
   for(let j=0;j<4;j++){
    let d=[0,1,0,-1][j],e=[1,0,-1,0][j];
    for(let k=1;k<=r;k++){
     const w=round((1-k/r)**1.5*r*.47);
     for(let i=-w;i<=w;i++)dot(x+i*e+k*d,y-i*d+k*e,i<0?0xe78d36:0xffdd80)
    }
   }
   gem(x,y,3,3,amber);dot(x,y,white);
  }
  function banner(x,y,w,h){
   bar(x-w-2,y,2*w+5,2,0x401d2d);bar(x-w-2,y,2*w+4,1,0xe49a50);
   for(let u=-w;u<=w;u++){
    const n=h-round(abs(u)*.7);
    bar(x+u,y+2,1,n,ink);
    if(abs(u)<w){
     bar(x+u,y+2,1,n-1,0x912833);
     bar(x+u,y+3,1,n-3,u<0?0xd94535:0xa82a36);
     if((u+w)%6==2)bar(x+u,y+2,1,n-1,0x6e1e32,.42);
     dot(x+u,y+n-1,pear);
     if(abs(u)===w-1)bar(x+u,y+3,1,n-3,0xeea550);
    }
   }
   bar(x-w+1,y+4,2*w-1,1,0xe28842);crest(x,y+11,4);
  }
  function dojo(x,y){
   // Stone footing on the original 9 × 5 footprint.
   bar(x-64,y-42,129,42,ink);
   for(let j=0;j<3;j++)for(let i=0;i<14;i++){
    let u=x-62+i*9,h=y-3-j*4;
    bar(u,h,8,3,pick([0x855953,0x8b6253,0x6d4b4f]));
    bar(u,h,8,1,0xbb835f);
   }
   bar(x-62,y-45,124,33,0xc57949);bar(x-60,y-42,120,29,0xeb9b53);
   bar(x-61,y-39,122,3,dark);
   for(let s of [-1,1]){
    // Shoji paper, low lacquer rail, and a pair of red silk standards.
    const X=x+38*s;
    bar(X-19,y-35,39,21,dark);bar(X-18,y-34,37,18,0xf7953f);bar(X-17,y-31,34,14,0xffca59);
    bar(X-17,y-27,34,8,0xffdf81);
    for(let i=-4;i<=4;i++)bar(X+i*4,y-34,1,18,i%3?0x944028:dark);
    for(let j of [-32,-27,-22,-17])bar(X-18,y+j,37,1,0x934632);
    glow(X,y-23,21,14,0xffc047,.47);
   }
   for(let i of [-61,-44,-20,20,44,61]){
    const u=x+i;bar(u-3,y-43,7,36,ink);
    bar(u-2,y-40,5,32,0x8b3328);bar(u-2,y-34,3,24,0xbe4a2d);
    bar(u-2,y-34,1,25,0xdb763f);bar(u-2,y-36,5,2,0xe9993f);
    bar(u-3,y-10,7,3,0x3d3542);bar(u-3,y-11,7,1,0xb37651);
    bar(u-3,y-7,7,2,0x52393e);bar(u-4,y-6,9,1,0xce986a);
   }
   for(let s of [-1,1]){
    const u=x+40*s;
    bar(u-17,y-16,35,12,ink);
    bar(u-17,y-14,35,8,0x8a3926);
    for(let j=-4;j<=4;j++){bar(u+4*j,y-14,2,9,0x5e2c2d);bar(u+4*j,y-14,1,8,0xe78340)}
    bar(u-18,y-17,37,3,0x48272a);bar(u-18,y-17,37,1,0xeb9953);
    bar(u-18,y-6,37,1,0xf5a45b);
   }
   // The entry sits at the face-interaction square, below the centre gable.
   bar(x-17,y-34,35,31,ink);bar(x-14,y-34,29,27,0x492031);
   bar(x-12,y-27,25,21,0x6a312c);bar(x-10,y-25,21,18,0xcb6136);
   for(let d=-9;d<10;d+=3)bar(x+d,y-24,1,17,0x8e402c);
   bar(x-9,y-29,19,19,0x292131);bar(x-8,y-26,17,14,0x201828);
   for(let d of [-1,1]){
    const u=x+d*14;
    bar(u-1,y-28,3,20,0xa94626);bar(u-1,y-28,1,20,0xe88d43);
   }
   for(let n=0;n<3;n++){
    const w=13+n*3;
    bar(x-w,y-9+n*3,2*w+1,3,0x553544);
    bar(x-w,y-9+n*3,2*w+1,1,0xffce7f);
    bar(x-w,y-8+n*3,2*w,1,0xb97450)
   }
   bar(x-63,y-43,127,13,0x291722,.57);
   for(let s of [-1,1])banner(x+s*44,y-35,6,23);
   tiledRoof(x,y-72,40,70,30);
   // Arched upper tympanum. The star is worked into the timberwork.
   for(let j=0;j<=24;j++){
    const r=round(1+1.35*j);let v=y-73+j;
    bar(x-r,v,r*2+1,1,ink);if(j>2)bar(x-r+4,v,2*r-7,1,0xf3aa55);
    if(j>4)bar(x-r+6,v,2*r-11,1,0x632c2a);
    if(j>5)bar(x-r+7,v,2*r-13,1,0xfbcd81);
    if(j>9)for(let u=-r+8;u<r-8;u+=1)if((u+42)%6===0)dot(x+u,v,0x90422f);
    dot(x-r+2,v,0xc97743);dot(x+r-2,v,0x98533d);
   }
   for(let s of [-1,1])for(let k=0;k<4;k++)line(x+s*5,y-70+k,x+s*33,y-51+k,k===0?0x9ab89a:k===1?0x366772:ink);
   bar(x-34,y-50,69,3,ink);bar(x-33,y-50,67,1,pear);
   oval(x,y-56,10,10,ink);oval(x,y-56,9,9,0xdf8b41);oval(x,y-56,8,8,0x183944);
   crest(x,y-56,7);shine(x,y-56,1,pear);
   tiledRoof(x,y-45,19,31,11);
   bar(x-12,y-30,25,7,ink);bar(x-11,y-29,23,4,0xb04b32);
   bar(x-10,y-28,21,2,0xfbaf54);bar(x-9,y-28,19,2,0x5a2929);
   for(let d of [-1,1]){
    const u=x+d*20;
    bar(u,y-29,1,7,ink);oval(u,y-21,5,7,ink);oval(u,y-21,4,6,0xe25627);
    oval(u,y-21,3,5,0xff9f3c);oval(u,y-21,2,4,0xffec87);
    bar(u-2,y-28,5,2,ink);bar(u-2,y-15,5,2,ink);bar(u,y-13,1,4,0xb83223);
    glow(u,y-21,15,14,0xff9c3b,.52);
   }
  }
  function training(){
   ground();edge();
   // A short eastern footpath bends round the hall and into the main street.
   for(let j=0;j<3;j++)for(let i=0;i<4;i++){
    let x=165+i*13+(j%2===1?0:-4),y=16+j*8;
    if(i===0)continue;
    if(j===2&&i===3)continue;
    bar(x,y,13,8,0x855950);bar(x+1,y,12,7,0xcf936e);bar(x+1,y,12,1,0xe6b87c);
    bar(x+1,y,1,7,0xebb27b);dot(x+2,y+1,0xf6c387);
    bar(x+4,y+3,3,1,0xab6650,.4);bar(x+9,y+2,2,1,0xcb7953,.5)
   }
   for(let i=0;i<18;i++){
    let x=32+rnd(241);if(x>=135&&x<228)continue;
    bar(x,16,5,1,0x365537);bar(x+1,15,3,1,0x94a551);bar(x+1,14,2,1,pick([0xefa75b,0xff774d,0xffef99]))
   }
   // The training ring is worn into the soil. Its paint remains walkable.
   let a=257,b=128;
   for(let j=-31;j<32;j++)for(let i=-32;i<33;i++){
    let d=sqrt(i*i+j*j*1.4);
    if(d>31+rnd(4))continue;
    dot(a+i,b+j,pick([0xc28e5a,0xc09260,0xd7995f,0xb18558]),d<29?.82:.5);
    if(abs(d-25)<1.8)dot(a+i,b+j,0x794138,.7);
    if(abs(d-25)<1.12)dot(a+i,b+j,0xffdca3,.86);
    if(abs(d-23)<.5)dot(a+i,b+j,0x7d4a35,.51)
   }
   for(let j=0;j<32;j++){
    let phi=PI*j/16;
    dot(a+25*sin(phi),b+21*cos(phi),0x95643e)
   }
   for(let s of [-1,1]){
    bar(a+5*s,b-6,2,13,0xfce0b2,.84);
    for(let j=0;j<2;j++){
     const u=a+s*(j?9:13),v=b+(j?6:-5);
     oval(u+s*5,v+1,2,2,0x8d492f,.74);
     bar(u+2*s,v-1,2,3,0x80482d,.51);
     oval(u,v,2,2,0x814327,.75);
     for(let k=0;k<3;k++)dot(u-3*s,v-1+2*k,0x73472d);
     line(u+3*s,v+2,u+6*s,v+3,0xffc77b,.71)
    }
   }
   for(let i=0;i<110;i++){
    let u=a-28+rnd(54),v=b-20+rnd(43);
    bar(u,v,rnd(4)+1,1,pick([0x6c462d,0xd4b174,0xffce7e]),.3)
   }
   for(let j=0;j<4;j++){
    let u=242+j*12,v=186;
    bar(u,v,7,1,0x52653b);bar(u+1,v-1,3,1,0xa8854b);bar(u+2,v-2,3,1,0xffb062)
   }
   for(let n=0;n<2;n++){
    for(let x of [23,262]){
     for(let i=0;i<7;i++){
      let y=18+152*n,u=x+(i%4)*6+rnd(6)-3,v=y+floor(i/4)*8+rnd(6);
      leaf(u,v,5+rnd(5),0);
     }
    }
   }
   // Crests on the outer wall are painted outside the walkable strip.
   for(let x of [32,83,210,261]){
    bar(x-11,192,23,16,ink);bar(x-10,193,21,13,0x4d343f);bar(x-10,194,21,2,0xe5914d);
    bar(x-9,197,19,9,0x962e2e);bar(x-8,197,17,1,0xf29751);crest(x,202,4)
   }
   for(let p of props){
    if(p.kind==='flowers')flowers(p.x,p.y-5,18,p.variant==='white'?0xfff5b3:0xff946e);
    if(p.kind==='lamp'){shadow(p.x,p.y-2,5,3,12,6);glow(p.x,p.y-3,22,15,0xffc464,.46)}
    if(p.kind==='trainingHall')shadow(p.x,p.y-6,61,11,30,16);
   }
   for(let p of props){
    if(p.kind==='trainingHall')dojo(p.x,p.y);
    if(p.kind==='lamp')lamp(p.x,p.y);
   }
   for(let [x,y,r] of [[51,120,6],[62,124,6],[183,121,6],[174,124,4]])hedge(x,y,r);
   for(let [x,y] of [[47,124],[181,123]])flowers(x,y,6,0xffb87a);
   for(let n=0;n<100;n++){
    let u=17+rnd(270),v=20+rnd(165);
    if(map(u,v)!==','||u>=40&&u<194&&v<130||u>220&&abs(v-128)<29)continue;
    bar(u,v,2+rnd(3),1,0x43704a,.7);dot(u+2,v-1,0xd9ae50);dot(u,v-2,0xffe796)
   }
   for(let [x,y] of [[29,73],[39,82],[262,69],[274,85],[89,183],[39,155],[197,179],[28,32],[97,33]]){
    for(let i=0;i<6;i++){
     let u=x-6+rnd(13),v=y-4+rnd(9);
     bar(u-1,v+2,4,1,0x305642);bar(u,v,1,2,0x587c4c);
     bar(u-1,v,3,1,0xd75b4f);bar(u,v-1,2,1,pick([0xffde8c,0xf1845a,0xfabfab]));dot(u-1,v-1,pear)
    }
   }
   exits();finish();
  }
  if(room.key==='trail')trail();
  else if(room.key==='trainingCourt')training();
  else throw Error('RMTrail only draws trail and trainingCourt');
 }
 return Object.freeze({draw});
})();

/* 星脈の継ぎ手Ⅱ　格闘場の地形画。部屋の衝突判定・住人・イベントは呼び出し元が管理。 */
window.RMArena=(()=>{
 'use strict';
 function draw(ctx,room){
  const {dot,bar,line,oval,glow,shadow,mix,rnd,pick,tree,flowers,lamp,hedge,ink,navy,dark,clay,ochre,pear,white,foam,state,ground,edge,exits,finish}=TownKit(ctx,room);
  const {round,floor,sin,cos,PI,abs,max,min,sqrt}=Math;
  const W=304,H=208, outside=room.key==='arenaExterior', ring=room.key==='arenaFloor';
  const night=0x17152d,black=0x151322,bronze=0x824535,gold=0xffb345,ivory=0xffe7a5;
  const red=[0x431e33,0x86263a,0xbd343b,0xe4553c,0xff9060],blue=[0x171838,0x213362,0x325993,0x4f90b0,0x7bccc8];
  const travertine=[0x392435,0x75414a,0xac6754,0xd78f5c,0xf6bb75,0xffde92];
  const evening=[0x1c1932,0x30263e,0x4f405d,0x716078,0x9d7b78,0xdf9a6f];
  const shades=outside?travertine:evening;
  function shape(col,pts,alpha=1){
   const bottom=max(...pts.map(p=>p[1]));
   for(let j=min(...pts.map(p=>p[1]));j<bottom;j++){
    let cut=[];
    for(let i=0;i<pts.length;i++){
     const [x,y]=pts[i],[u,v]=pts[(i+1)%pts.length];
     if((j<y)!==(j<v))cut.push(round(x+(j-y)*(u-x)/(v-y)));
    }
    cut.sort((a,b)=>a-b);
    for(let i=0;i+1<cut.length;i+=2)bar(cut[i],j,cut[i+1]-cut[i],1,col,alpha);
   }
  }
  function sparkle(x,y,r=4,light=white,mid=gold,shade=clay){
   for(let j=-r;j<=r;j++){
    let l=round(r*(1-sqrt(abs(j)/r))**2);
    bar(x-l,y+j,l+1,1,j>=0?mid:light);
    if(l)bar(x+1,y+j,l,1,j<0?mid:shade);
   }
   dot(x,y,light);
  }
  function medal(x,y,r,cloth=red){
   oval(x,y,r+1,r+1,ink);oval(x,y,r,r,bronze);oval(x,y-1,r,r-1,gold);
   oval(x-1,y-2,r-2,r-2,ivory);oval(x,y,r-1,r-1,bronze);
   oval(x,y,r-2,r-2,cloth[0]);oval(x,y+1,r-3,r-3,cloth[1]);
   sparkle(x,y,r-2,white,gold,ochre);
  }
  function pennant(x,y,width,height,cloth){
   let l=floor(width/2);
   bar(x-l-3,y-1,2*l+7,4,ink);bar(x-l-3,y,2*l+7,1,gold);
   for(let a=-l;a<=l;a++){
    const drop=height-round(abs(a)/l*4),s=a+l;
    const c=s===0||a===l?cloth[0]:s===2||s===width-2?ochre:s===1?cloth[4]:s<5?cloth[3]:s===5||a>l-4?cloth[1]:cloth[2];
    bar(x+a,y+2,1,drop,c);dot(x+a,y+drop+2,ink);
    dot(x+a,y+drop,gold);dot(x+a,y+drop-2,bronze)
   }
   for(let d of [-1,1]){
    dot(x+d*(l+2),y,white);bar(x+d*(l-2),y-1,1,4,ivory)
   }
   let m=y+floor(height*.47)+1;
   sparkle(x+1,m+1,l-1,cloth[0],cloth[0],cloth[0]);sparkle(x,m,l-1);
   if(height>23){dot(x,m-7,ivory);dot(x,m+8,ivory);}
  }
  function stone(x,y,w,h,pal=shades,scale=6){
   bar(x,y,w,h,pal[0]);
   for(let j=0;j<h;j+=scale){
    let a=(j/scale)%2?-7:0;
    while(a<w){
     let b=a+scale*2-2+rnd(6),l=max(0,a),r=min(w,b),m=min(scale,h-j);
     let t=pick([1,2,2,2,3,3]);
     if(r-l>1&&m>1){
      bar(x+l,y+j,r-l-1,m-1,pal[t]);
      bar(x+l,y+j,r-l-1,1,pal[min(4,t+1)]);
      bar(x+l,y+j,1,m-1,pal[4],.46);
      bar(x+l,y+j+m-2,r-l-1,1,pal[0],.28);
      if(m>=4&&r-l>3){
       dot(x+r-3,y+j+2,pal[4],.5);dot(x+l+2,y+j+2,pal[0],.36);
      }
     }
     a=b;
    }
   }
  }
  function cornice(x,y,w,p=shades){
   bar(x,y,w,5,p[0]);bar(x+1,y,w-2,3,p[2]);bar(x+1,y,w-2,1,p[5]);bar(x+1,y+1,w-4,1,p[4]);
   for(let i=3;i<w-2;i+=8)bar(x+i,y,1,3,p[1],.7);
  }
  function column(x,y,ht,p=shades,w=9){
   const l=x-floor(w/2),a=y-ht;
   bar(l-1,a,w+3,ht+1,p[0]);bar(l,a,w,ht,p[1]);
   bar(l,a,w-2,ht,p[2]);bar(l+1,a,2,ht,p[4]);bar(l+1,a,1,ht,p[5]);
   for(let i=4;i<w-2;i+=3){bar(l+i,a,1,ht,p[1]);bar(l+i+1,a,1,ht,p[3])}
   bar(l,a,w,6,p[0],.45);
   cornice(l-2,a,w+4,p);cornice(l-2,y-4,w+4,p);
   bar(l-1,a+4,w+2,1,bronze);bar(l,a+4,w,1,gold);bar(l,a+5,w,1,p[0]);
   bar(l-1,y-6,w+2,2,p[0]);bar(l,y-6,w,1,ochre);bar(l+1,y-6,2,1,ivory);
  }
  function arch(x,y,w,ht,c){
   const r=floor(w/2);
   for(let i=-r;i<=r;i++){
    let h=ht-r+round(sqrt((r+.15)**2-i*i));
    bar(x+i,y-h,1,h,c);
   }
  }
  function windowArc(x,y,r,height,p,lit){
   arch(x,y,2*r+4,height+2,p[1]);arch(x,y-1,2*r+3,height+2,p[4]);arch(x,y,2*r,height,p[0]);
   arch(x+1,y-1,2*r-4,height-3,lit?0xa94238:0x37263e);
   if(lit){
    arch(x+1,y-2,2*r-6,height-5,ochre);bar(x-r+3,y-6,2*r-4,4,pear);
    bar(x,y-height+5,1,height-5,bronze);bar(x-r+1,y-6,2*r-2,1,bronze);
    glow(x,y-5,r*3,18,0xff933c,.38);
   }
   bar(x-r-1,y,2*r+3,2,p[0]);bar(x-r,y,2*r+1,1,p[4]);bar(x-1,y-height-3,3,3,p[5]);
  }
  function bench(x,y){
   shadow(x,y-2,21,3,9,3);
   for(let d of [-17,17])bar(x+d-1,y-12,4,13,ink);
   for(let i=0;i<3;i++){
    const v=y-14+i*4;
    bar(x-21,v,43,4,ink);bar(x-20,v,41,3,i===2?0xb06040:0x914237);
    bar(x-20,v,41,1,i===2?pear:0xde8852);
    for(let d of [-18,18])dot(x+d,v+1,bronze);
   }
   for(let d of [-20,20]){bar(x+d-1,y-10,3,8,ink);bar(x+d-1,y-10,3,2,ochre)}
  }
  function flame(x,y){
   shadow(x,y-1,8,2,5,2);
   column(x,y,12,evening,7);
   for(let i=0;i<6;i++){
    let w=8-floor(i*.75);
    bar(x-w,y-17+i,2*w+1,1,ink);
    bar(x-w+2,y-17+i,2*w-3,1,bronze);
    bar(x-w+2,y-17+i,2,1,i<2?gold:ochre)
   }
   bar(x-8,y-18,17,2,ink);bar(x-7,y-18,15,1,gold);bar(x-6,y-17,13,1,bronze);
   const points=[[-7,1],[-8,-6],[-4,-4],[-3,-10],[0,-8],[2,-15],[5,-6],[8,-8],[6,0],[4,1]];
   for(let [z,c] of [[1,0xd34525],[.78,0xff8828],[.54,0xffcc4f],[.31,white]]){
    shape(c,points.map(([u,v])=>[x+round(u*z),y-19+round(v*z)]))
   }
   glow(x,y-23,29,32,0xff8435,.56);glow(x,y-22,13,12,0xffbd49,.54);
   for(const [u,v] of [[-4,-12],[5,-15],[7,-11]])dot(x+u,y-19+v,pear);
   oval(x,y-21,2,2,white)
  }
  function crystal(x,y){
   shadow(x,y-2,15,4,15,5);
   oval(x,y-4,14,5,ink);oval(x,y-5,13,4,bronze);
   oval(x,y-6,13,4,ochre);oval(x,y-7,12,3,navy);
   for(let [u,h,s] of [[-6,17,-4],[7,15,5],[1,26,-2]]){
    let tx=x+u+s,ty=y-6-h;
    shape(0x123047,[[tx-5,ty+7],[tx,ty],[tx+5,ty+8],[x+u+5,y-7],[x+u,y-4],[x+u-5,y-7]]);
    shape(0x198082,[[tx,ty+2],[tx+4,ty+7],[x+u+4,y-8],[x+u,y-6],[x+u-4,y-8],[tx-4,ty+7]]);
    shape(0x61d7c1,[[tx,ty+2],[tx-4,ty+7],[x+u-3,y-8],[x+u,y-7],[tx+1,ty+9]]);
    line(tx,ty+2,tx-3,ty+7,0xe4ffdf);line(tx-3,ty+8,x+u-3,y-12,0xbbf6cb);
    line(tx-3,ty+7,tx+1,ty+9,foam)
   }
   glow(x,y-16,22,21,0x63edd2,.22);
  }
  function entrance(){
   const p=travertine;
   // Arcaded tiers bend back toward the two end piers.
   shadow(153,60,104,4,18,10);
   for(let j=-103;j<=103;j++){
    let u=j+152,t=abs(j)/103, b=63-round(7*t*t), a=1+round(12*t*t);
    bar(u,a,1,b-a+1,ink);bar(u,a+1,1,b-a-2,p[2]);
    for(let i=a+3;i<b-4;i++){
     let v=i+round(5*t*t);
     let seam=v%4===0||(u+floor(v/4)%2*5)%9===0;
     dot(u,i,seam?p[1]:j<0?p[3]:p[2]);
     if(!seam&&!rnd(14))dot(u,i,p[4],.43)
    }
    for(let [height,v] of [[6,b-5],[5,29-round(1*t*t)],[5,a]]){
     bar(u,v,1,height,ink);
     bar(u,v+1,1,2,p[4]);dot(u,v+1,p[5]);dot(u,v+3,p[2]);
     if(j%8===0)bar(u,v+1,1,3,p[1],.58)
    }
   }
   for(let d of [-1,1]){
    for(let i=0;i<4;i++){
     let u=152+d*(34+i*18),h=round((u-152)**2/1500);
     windowArc(u,56-h,6,18-h,p,i%2===0);
     windowArc(u,26-round(h*.2),6,16-round(h*1.85),p,false);
    }
    for(let i=0;i<5;i++){
     const u=152+d*(25+i*18),h=round((u-152)**2/1500);
     column(u,59-h,29-h,p,i===4?8:5);
     column(u,30-round(h*.3),26-round(h*1.78),p,i===4?8:5);
    }
    // Projecting end towers
    let u=152+94*d;
    stone(u-10,12,21,49,p);cornice(u-11,11,23,p);cornice(u-11,55,23,p);
    for(let j=-1;j<=1;j++)stone(u+j*7-3,6,6,6,p);
    windowArc(u,49,5,17,p,true);
    pennant(u,13,10,15,d<0?red:blue);
    pennant(152+d*52,9,14,31,d<0?red:blue);
   }
   // The portico centres on the only passable tile, x=9.
   stone(121,6,62,54,p);cornice(120,5,64,p);
   for(let j=-3;j<=3;j++)stone(149+j*9,0,7,6,p);
   arch(152,60,41,51,bronze);arch(152,61,39,51,ivory);arch(152,62,34,48,0x79414a);
   arch(152,62,31,46,ink);arch(152,62,23,39,0x40253a);
   for(let i=0;i<11;i++){
    const a=i*PI/10;
    line(152+round(21*cos(a)),32-round(21*sin(a)),152+round(17*cos(a)),32-round(17*sin(a)),p[2]);
   }
   for(let d of [-1,1]){
    column(152+21*d,62,53,p,9);pennant(152+31*d,12,10,24,d<0?red:blue);
    bar(152+d*13-2,33,5,24,0x5c2b3b);bar(152+d*13-1,33,2,20,0x9f4d39);
    for(let k=0;k<4;k++)bar(152+12*d-1,41+k*4,3,1,bronze)
   }
   for(let j=0;j<8;j++){
    let y=44+j*3,w=8+round(j*.8);
    bar(152-w,y,w*2+1,3,0x231933);bar(152-w,y,w*2+1,1,mix(0x6b3d47,pear,j/9));
    bar(146,y,13,2,red[j>4?2:1]);dot(146,y,ochre);dot(158,y,ochre);
   }
   for(let j=0;j<3;j++){
    let y=63+j*4,w=28+3*j;
    bar(152-w,y,w*2+1,4,p[1]);bar(152-w,y,w*2+1,2,p[4]);bar(152-w,y,w*2+1,1,p[5]);
    bar(143-j,y,19+j*2,3,red[2]);bar(143-j,y,19+j*2,1,red[3]);bar(143-j,y,1,4,gold);bar(161+j,y,1,4,gold)
   }
   for(let u of [140,164])medal(u,16,6,u<152?red:blue);
   bar(146,0,13,15,night);bar(147,0,11,15,red[1]);
   bar(146,0,1,15,ochre);bar(158,0,1,15,ochre);
  }
  function forecourt(){
   ground();edge();
   for(const d of [-1,1]){
    let x=152+d*32;
    bar(x-1,70,3,95,bronze,.83);bar(x-1,70,2,95,pear);bar(x-1,70,1,95,white);
    for(let y=78;y<165;y+=12){
      oval(x,y,3,3,bronze);oval(x,y,2,2,pear);oval(x,y,1,1,d===-1?red[2]:blue[1])
    }
    line(x,164,152+d*17,174,bronze);line(x,163,152+d*17,173,pear)
   }
   // Laurel inlay on the flagstones
   for(let j=-21;j<=21;j++)for(let i=-21;i<=21;i++){
    let r=round(sqrt(j*j+i*i));
    if(r>20)continue;
    let col=r===20?bronze:r===19?ivory:r===17?bronze:r===16?pear:r<16?0xaa6352:0xb85e44;
    dot(152+i,116+j,col,r<16?.44:.75)
   }
   for(let d of [-1,1]){
    let px=152,py=142;
    for(let i=0;i<=10;i++){
     let a=PI*.64*i/10,x=152+d*round(26*sin(a)),y=116+round(26*cos(a));
     line(px,py,x,y,bronze,.64);
     for(let s of [-1,1]){
      let u=x+d*round(3*cos(a)+s*3*sin(a)),v=y+round(-3*sin(a)+s*3*cos(a));
      line(x,y,u,v,bronze,.75);line(x,y-1,u,v-1,s>0?ivory:pear,.9)
     }
     px=x;py=y;
    }
   }
   sparkle(152,116,15,ivory,0xecaf6b,0x9d533c);
   for(let x of [39,253])hedge(x,52,9);
   for(let x of [24,273])hedge(x,29,10);
   for(let x of [18,279])hedge(x,53,12);
   for(let x of [70,110,194,234])hedge(x,65,6);
   entrance();
   for(const q of room.props){
    let x=q.x*16+8,y=q.y*16+15;
    switch(q.kind){
     case 'lamp':shadow(x,y,4,3,15,5);lamp(x,y);glow(x,y-22,29,22,0xffae3b,.22);break;
     case 'tree':shadow(x,y-3,14,4,25,9);tree(x,y);hedge(x+14,y-3,6);break;
     case 'flowers':flowers(x+3,y-7,17,q.variant==='pink'?0xfbaa90:0xffefb8);break;
     case 'bench':bench(x,y);break;
     case 'crystal':break;
    }
   }
   for(const q of room.props)if(q.kind==='crystal') crystal(q.x*16+(q.x<9?16:13),q.y*16+15)
  }
  function tiles(){
   const field=ring?[0x4e475d,0x564b5e,0x53485c,0x4c455d,0x52485e]:[0x716077,0x685f77,0x6a6076,0x765e70,0x725f70];
   for(let y=0;y<H;y+=12)for(let x=-8+(y/12%2)*8;x<W;x+=16){
    const p=pick(field);
    bar(x,y,16,12,mix(p,night,.46));bar(x+1,y,15,11,p);
    bar(x+1,y,14,1,mix(p,0xffda9c,.26));bar(x+1,y,1,10,mix(p,0xf5cb9f,.23));
    bar(x+2,y+10,14,1,mix(p,night,.18));dot(x+15,y,0x57445b);
    for(let i=0;i<7;i++)bar(x+2+rnd(10),y+1+rnd(9),1+rnd(3),1,rnd(2)?0xffc799:night,.12);
    if(!rnd(8)){let k=2+rnd(6);line(x+k,y+1,x+k+4,y+4,0x342438,.35);line(x+k+4,y+4,x+k+3,y+6,0x342438,.4)}
   }
   // Falloff near the walls
   for(let x=0;x<W;x++)for(let y=0;y<H;y++){
    let d=min(x,W-1-x,y,H-1-y);
    if(d<55)dot(x,y,night,.57*(1-d/55))
   }
   for(let j=0;j<3;j++){
    bar(15+j*4,14,5,184,night,.18-j*.045);
    bar(286-j*4,14,5,184,night,.14-j*.03);
   }
  }
  function sidewall(x){
   stone(x,13,16,184,evening);
   bar(x,13,3,183,night);bar(x+1,13,1,183,0x8a7581);
   bar(x+13,13,3,183,night);bar(x+14,13,1,183,0x8a7581);
   for(let y=21;y<194;y+=37){column(x+7,y+13,18,evening,10)}
  }
  function hallWall(){
   stone(0,0,304,15);
   cornice(0,11,W);
   sidewall(0);sidewall(288);
   for(let u of [0,161]){stone(u,193,143,15);cornice(u,192,143)}
   for(let d of [-1,1]){
    const x=d<0?0:224;
    stone(x,0,80,46);cornice(x,0,80);cornice(x,42,80);
    for(let j=0;j<3;j++)windowArc(x+19+j*21,38,7,24,evening,true);
    for(let u of [x+5,x+74])column(u,46,46,evening,10);
    bar(x+8,47,71,6,night,.32);bar(x+12,53,70,4,night,.16);
    for(let j=0;j<3;j++)glow(x+19+j*21,43,25,44,0xff9440,.25);
   }
  }
  function runner(){
   bar(128,4,48,190,night);
   bar(129,4,46,190,red[0]);bar(131,4,42,190,red[1]);bar(135,4,34,190,red[2],.6);
   for(let d of [-1,1]) {
    let u=152+22*d;
    bar(u,4,1,190,ochre);bar(u-d*3,4,1,190,bronze);bar(u-d*4,4,1,190,pear);
    bar(u-d*6,4,1,190,red[3],.68);
    for(let y=54;y<193;y+=10){
     for(let i=0;i<5;i++){dot(u-d*2,y+i,i===2?white:gold);dot(u-d,y+2,ochre);dot(u-3*d,y+2,ochre)}
     line(u-d*8,y,u-d*11,y+3,0xe17955,.4);
     line(u-d*11,y+3,u-d*8,y+6,0xe17955,.4)
    }
   }
   for(let y=76;y<194;y+=24){
    line(140,y,152,y-12,red[3],.68);line(152,y-12,164,y,red[3],.68);
    line(140,y,152,y+12,red[0],.54);line(152,y+12,164,y,red[0],.54);
    sparkle(152,y,6,0xdb7250,0xc55339,red[1])
   }
   for(let j=0;j<250;j++)bar(137+rnd(28),60+rnd(132),1+rnd(2),1,rnd(2)?0xffc480:night,.15)
  }
  function insideGate(){
   shadow(129,61,13,3,11,5);shadow(175,61,13,3,11,5);
   stone(114,0,76,58,evening);
   arch(152,61,56,55,night);arch(152,61,52,53,0xcf8a55);arch(152,61,47,50,pear);
   arch(152,61,43,48,bronze);arch(152,61,37,45,night);arch(152,61,32,40,black);
   for(let j=0;j<13;j++){
    let a=j*PI/12;
    line(152+round(22*cos(a)),34-round(22*sin(a)),152+round(27*cos(a)),34-round(26*sin(a)),0x78404b)
   }
   for(let j=0;j<10;j++){
    let y=34+j*3,w=9+floor(j*.88);
    bar(152-w,y,w*2+1,3,0x302439);bar(152-w,y,w*2+1,1,mix(0x553b4d,0xf5c879,j/10));
    let l=w-3;
    bar(152-l,y,l*2+1,2,mix(0x511f33,red[2],j/10));
    dot(152-l,y,ochre);dot(152+l,y,ochre);
   }
   for(let d of [-1,1]){
    column(152+d*31,62,61,evening,12);
    column(152+d*23,62,32,evening,6);
    medal(152+d*16,14,6,d<0?red:blue);
   }
   bar(146,0,13,15,night);bar(147,0,11,15,red[1]);
   bar(146,0,1,15,ochre);bar(158,0,1,15,ochre)
  }
  function desk(){
   const x=50,y=117;
   shadow(87,142,37,3,12,6);
   bar(x,y,76,26,black);
   bar(x+1,y+1,74,8,bronze);
   bar(x+1,y+2,74,5,0xb26a43);
   for(let i=0;i<12;i++)bar(x+2+rnd(65),y+1+rnd(6),6,1,pear,.38);
   bar(x+1,y+8,74,1,ivory);bar(x+1,y+9,74,1,ochre);
   for(let j=0;j<5;j++){
    let u=x+2+j*15;
    bar(u,y+11,12,13,bronze);bar(u+1,y+12,10,11,0x47263a);bar(u+2,y+13,8,8,red[1]);
    bar(u,y+11,1,13,0xc7804e);bar(u+1,y+12,10,1,0xeba755);
    sparkle(u+6,y+17,3,pear,ochre,bronze)
   }
   bar(x+1,y+23,74,1,ochre);
   // Open ledger and a brass service lamp.
   bar(94,115,18,10,night);
   for(let i of [95,103]){
    bar(i,114,7,9,0x974937);bar(i,114,7,8,ivory);bar(i,114,7,2,white);
    for(let j=0;j<3;j++)bar(i+1,116+j*2,4+j%2,1,0x956950)
   }
   line(114,121,119,110,night);line(114,119,119,109,pear);
   bar(113,119,5,4,navy);bar(113,119,5,1,ochre);
   lamp(61,123);glow(61,107,36,37,0xff9637,.34);
   bar(68,119,9,4,night);bar(68,117,9,4,0x7c3340);bar(68,118,9,2,pear);
   for(let i=0;i<10;i++)dot(69+rnd(7),122+rnd(2),gold)
  }
  function plant(x,y){
   shadow(x,y,6,2,6,2);
   oval(x,y-6,6,6,night);oval(x,y-7,5,5,bronze);
   bar(x-6,y-13,13,5,ink);bar(x-5,y-12,11,2,ochre);bar(x-3,y-7,2,4,gold);
   for(let i=0;i<17;i++){
    let d=i%2===0?1:-1;
    let a=x+d*(1+rnd(7)),b=y-14-rnd(17);
    shape(pick([0x275545,0x50805e,0x305445,0x39634f]),[[x,y-12],[a-2,b+4],[a,b],[a+2,b+5]]);
    line(a,b,a-d*2,b+5,0x91ac67)
   }
  }
  function lobby(){
   tiles();runner();hallWall();insideGate();
   for(let d of [-1,1]){
    let u=152+d*80;
    shadow(u,94,8,2,10,5);
    column(u,94,44,evening,12);pennant(u,25,16,44,d<0?red:blue);
    line(u-6,51,u,57,bronze);line(u,57,u+6,51,bronze);
    bar(u-6,74,13,1,gold);
    for(let i=0;i<3;i++){
     const sx=152+d*(91+21*i);
     for(let k=0;k<40;k++){
      const x=sx-floor(k*.22),y=47+k;
      bar(x-6,y,11,1,0xffb55a,(40-k)*.0052);bar(x-7,y,2,1,0xffbf77,(40-k)*.0018)
     }
     bar(sx,34,1,8,0x813434,.61)
    }
   }
   for(let y of [127,175])bench(248,y);
   plant(40,159);plant(279,159);
   desk();
   for(let x of [120,184])flame(x,190);
   bar(145,191,15,17,red[1]);bar(145,190,1,18,gold);bar(159,190,1,18,gold)
  }
  // Seating faces the ring. Each seat gets a tiny resident in the local colours.
  function watcher(x,y,d,cloth) {
   const hair=pick([[0x47242f,0x895145,0xcf8250],[0x292038,0x373258,0x5e5987],[0x411d35,0x8f3e3e,0xd56540],[0x59343a,0xc6844c,0xf9cd79],[0x3b3047,0x72627b,0x9a93a1]]);
   const coat=pick([cloth,cloth,cloth,[0x282337,0x385365,0x478378,0x6aa084],[0x452437,0x955933,0xc8843d,0xedb958]]);
   const shade=rnd(5)===0,skin=shade?0xbc6c49:0xf3b775;
   bar(x-4,y-6,9,7,night);bar(x-5,y-5,11,4,night);
   bar(x-4,y-4,9,3,coat[1]);bar(x-2,y-4,5,4,coat[2]);
   bar(x-3,y-4,2,1,coat[3]);bar(x+d,y-3,1,3,ivory);
   bar(x-4,y-10,9,6,night);bar(x-3,y-11,7,8,night);
   bar(x-3,y-10,7,5,hair[1]);bar(x-3,y-9,7,2,hair[0]);
   bar(x+min(0,d)-2,y-8,6,3,skin);
   bar(x-1,y-5,3,1,skin);dot(x+d*2,y-7,night);dot(x-d,y-7,night);
   bar(x-(d>0?3:-2),y-8,2,3,hair[1]);
   const style=rnd(4);
   if(style===0){
    bar(x-4,y-12,9,4,night);bar(x-3,y-12,6,3,coat[2]);bar(x-5,y-9,11,1,coat[3]);
    bar(x-1,y-14,3,2,coat[2]);dot(x,y-14,ivory)
   }else{
    bar(x-3,y-10,6,3,hair[1]);bar(x-2,y-11,4,1,hair[2]);bar(x-3,y-10,2,1,hair[2]);
    dot(x-d,y-8,hair[1]);if(style===1)bar(x-3,y-10,7,1,coat[3]);
    if(style===2)bar(x-3*d,y-12,2,2,hair[1]);
   }
   if(!rnd(3)){
    const a=x+d*5;
    bar(a-1,y-8,3,6,night);bar(a,y-6,1,4,coat[2]);bar(a,y-8,2,2,skin)
   }
  }
  function stands(d){
   const x=d<0?16:208;
   let p=d<0?red:blue;
   shadow(x+39,123,39,4,4,8);
   stone(x,33,80,94,evening);
   bar(x+4,34,72,80,night);
   for(let j=0;j<4;j++){
    const b=48+j*19;
    bar(x+2,b-7,76,6,0x4a3040);bar(x+2,b-6,76,2,0x905448);
    stone(x+3,b,74,7,evening);
    bar(x+3,b,74,2,p[2]);bar(x+4,b+2,72,1,bronze);
    for(let n=0;n<5;n++){
     let u=x+11+14*n+(j%2)*2;
     if(rnd(13)!==0)watcher(u,b,d<0?1:-1,p);
    }
    bar(x+3,b+2,74,1,mix(p[2],ivory,.35));bar(x+3,b+3,74,1,night);
    for(let k=0;k<6;k++)dot(x+7+k*13,b+5,bronze)
   }
   cornice(x,31,80);
   for(let a of [x+2,x+76]){
    bar(a-2,31,5,89,night);bar(a-1,31,3,89,evening[2]);bar(a-1,31,1,89,evening[4]);
    for(let j=0;j<5;j++){bar(a-2,32+j*19,5,4,night);bar(a-1,33+j*19,3,2,gold);dot(a-1,33+j*19,ivory)}
   }
   for(let u of [x+9,x+23,x+56,x+69]){
    bar(u-2,110,5,13,night);bar(u-1,110,3,11,0x88474a);bar(u-1,111,1,10,ochre)
   }
   bar(x,111,80,5,night);bar(x,112,80,2,bronze);bar(x+1,112,78,1,gold);
   bar(x,123,80,5,night);bar(x+1,123,78,2,0x81555b);bar(x+2,123,76,1,0xc98b57);
   for(let j=0;j<6;j++){
    let u=x+3+j*12;
    for(let k=0;k<12;k++){
     const h=3+round(sin(k*PI/12)*5);
     bar(u+k,112,1,h,p[1]);bar(u+k,112,1,2,p[2]);dot(u+k,112+h,ochre)
    }
   }
   medal(x+39,118,7,p);
   // Tint the spectators into the shadow so the player reads clearly.
   for(let i=0;i<76;i++)bar(x+2,35+i,76,1,0x191632,.34-i/430)
  }
  function sandCircle(){
   const x=152,y=79,rx=57,ry=47;
   oval(x,y+2,rx+1,ry+1,night);
   oval(x,y,rx+1,ry+1,0x31233d);

   for(let j=-ry;j<=ry;j++)for(let i=-rx;i<=rx;i++){
    let v=j*rx/ry,r=sqrt(v*v+i*i),d=floor(rx-r);
    if(d<0)continue;
    let c;
    if(d<9){
     const arg=Math.atan2(v,i),cut=abs(sin(arg*18))<.12;
     c=d===0?0x513443:d===1?0xffdd85:d<6?cut?night:evening[2]:d===6?0x291c2f:d===7?gold:0x955133;
     if(d>1&&d<6&&sin(arg*18)>.93)c=0xce8543;
     if(d===3&&!cut&&sin(arg*18)<-.95)c=ivory
    }else{
     c=pick([0xcb874d,0xd79653,0xd79653,0xd18c48,0xd18c48,0xca8148]);
     if(d>=11)c=mix(c,0xffcf77,.16+.08*sin(i/5+j/7));
     if(d===11||d===12)c=0xe9af67;
     if(d===13)c=0x965438;
    }
    dot(x+i,y+j,c)
   }
   for(let i=0;i<112;i++){
    let a=rnd(300)/300*PI*2,r=rnd(36)+5;
    bar(x+round(cos(a)*r),y+round(sin(a)*r*.8),1+rnd(4),1,rnd(2)?0x88423b:ivory,.37)
   }
   for(let j=-22;j<=22;j++)for(let i=-31;i<=31;i++){
    let v=j*1.28,r=round(sqrt(i*i+v*v));
    if(r===27||r===24)dot(x+i,y+j,0xa05b3c,.82);
    if(r===26)dot(x+i,y+j,ivory,.67);
    const a=abs(i+v)*.707,b=abs(v-i)*.707;
    if(a+b*3.5<19||b+a*3.5<19)dot(x+i,y+j,0xc77849,.83);
    if(abs(i)+abs(v)*3.5<25||abs(v)+abs(i)*3.5<25)
     dot(x+i,y+j,i*v>0?0xa35338:0xffcb77,.94);
   }
   oval(x,y,7,6,bronze);oval(x,y,6,5,pear);oval(x,y,5,4,0x9e543b);
   sparkle(x,y,4,white,ivory,gold);
   for(let j=0;j<8;j++){
    const a=j*PI*.25,px=x+round(53*cos(a)),py=y+round(44*sin(a));
    oval(px,py,3,3,night);oval(px,py,2,2,bronze);sparkle(px,py,2,white,pear,gold);
   }
  }
  function matchFloor(){
   tiles();
   stone(0,0,304,15,evening);cornice(0,11,304);
   for(let i=0;i<8;i++){
    let x=19+i*38;
    arch(x,11,15,11,0x100f23);arch(x,11,11,9,0x29223c);
    bar(x-2,5,5,5,bronze);bar(x-1,3,3,7,0xfca14a);dot(x,3,white);
    glow(x,7,22,18,0xff9333,.46)
   }
   sidewall(0);sidewall(288);
   for(let u of [0,161]){stone(u,193,143,15);cornice(u,192,143)}
   for(let y=128;y<208;y++){
    let r=22;
    bar(152-r,y,r*2+1,1,red[0]);bar(152-r+2,y,2*r-3,1,red[1]);bar(152-r+6,y,2*r-11,1,red[2],.54);
    for(let d of [-1,1]){
     dot(152+d*20,y,ochre);dot(152+d*17,y,pear);if(y%5<2)dot(152+d*15,y,gold);
    }
   }
   for(let y=141;y<193;y+=19){
    for(let d of [-1,1]){
     line(152+d*13,y,152,y-9,red[3],.61);line(152+d*13,y,152,y+9,red[0],.51)
    }
    sparkle(152,y,4,0xef914f,0xd27140,0x833237)
   }
   for(let d of [-1,1])stands(d);
   sandCircle();
   for(let j=0;j<3;j++){
    let w=18+j*3,y=121+j*3;
    bar(152-w,y,2*w+1,3,night);bar(152-w,y,2*w+1,1,0xeda65e);bar(153-w,y+1,2*w-1,1,bronze)
   }
   for(let d of [-1,1]){
    const u=152+d*112;
    shadow(u,174,7,3,8,3);
    column(u,174,34,evening,9);
    pennant(u,139,14,25,d<0?red:blue);
    flame(152+d*64,158)
   }
   glow(149,74,84,70,0xffc062,.14);
   for(let j=0;j<3;j++){
    let u=94+j*50;
    shape(0xecd696,[[u,0],[u+8,0],[u+24,89],[u-19,89]],.034)
   }
  }
  if(outside)forecourt();else if(!ring)lobby();else matchFloor();
  exits();finish(outside)
 }
 return Object.freeze({draw})
})();

/* 旅の師範。両画風で目・輪郭・鉢巻きの原画を共用。 */
window.TavernTeacher=function teacher(stamp,x,y){
    const rows=[
      '......fff.ff.....',
      '....kfwwfwffk....',
      '...kfwwwwwwwffk..',
      '..kwwwffffwwwffk.',
      '..kwfffafaffffak.',
      '.kfffraffrrrraffk',
      '.kfarrrrrrrrrrafk',
      '.kffawwwfpfwwwafk',
      '.kfaassspwpsssafk',
      '.kffueeuuueeuswfk',
      '.ksfuiupupiuuufsk',
      '..ksfpuuspuupfsk.',
      '..kafpfwwswwfpsk.',
      '...kfwfwwfwwwfk..',
      '....kfwaaaawfk...',
      '...rrkfwffwfkrr..',
      '..krorffwwffrrok.',
      '.krorrrkwwkrrrok.',
      '.krrropbffbporrk.',
      '.krrraapbbpaarak.',
      '..ksskarppraakss.',
      '..kkkkrraaaarkkk.',
      '.....krrrrrrk....',
      '.....kkakkakk....'
    ];
    stamp(x-8,y-25,rows,{k:0x171526,a:0x5e4555,s:0xc78054,p:0xffc281,f:0xc1b7b1,w:0xffecd2,r:0xae3435,o:0xffad47,b:0x262549,e:0x293441,i:0x537477,u:0xffdcab})
  };

/* 星脈の継ぎ手Ⅱ • 灯台街ルノ / 波止場・三日月亭
 * 海・石造りの護岸・桟橋・係留船。元の部屋の座標とデータは読み取り専用。 */
window.RMTavernPort=(()=>{
  'use strict';
  function draw(ctx,room){
    const W=304,H=208;
    if(!room||room.key!=='harbor'||room.w*16!==W||room.h*16!==H)throw Error('波止場専用の描画です');
    const {round,floor,min,max,sin,cos,abs}=Math;
    const {dot,bar,line,oval,glow,shadow,mix,rnd,pick,leaf,flowers,hedge,sign,slit,villa,ink,navy,dark,clay,ochre,pear,white,foam,state,map,ground,edge,exits,finish}=TownKit(ctx,room);
    const waves=0x5db7b2, deep=0x102442;
    const wet=(x,y)=>map(x,y)==='~', pier=(x,y)=>map(x,y)==='j';
    // Broken ribbons of warm light. Each line is dithered on the water only.
    function shimmer(u,v,w,c,t){
      for(let i=0;i<w;i++) if(wet(u+i,v)) dot(u+i,v,c,t);
    }
    function reflection(x,y,w,h,m=1){
      for(let j=0;j<h;j++){
        let strength=m*(1-j/h)**.75, radius=round(w*(1-.42*j/h));
        let u=x+round(2*sin(y+j*.6)+sin((y+j)/7));
        for(let i=-radius;i<=radius;i++){
          if(wet(u+i,y+j))dot(u+i,y+j,0xf06b4a,strength*(1-abs(i)/radius)**2*.58);
        }
        if(!rnd(4))continue;
        for(let a=0;a<3;a++){
          let k=a===2?.33:1,dx=rnd(radius)-rnd(radius);
          shimmer(u+round(dx*k),y+j,1+rnd(1+round(radius/3)),pick([0xff9247,0xfec26e,0xffdea0,0xea6b39]),strength*(a===2?1:.61));
        }
      }
    }
    function sea(){
      for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(wet(x,y)){
        const chop=sin(y*.39+sin(x*.28)*.42)+.42*cos(y*1.3+x*.08);
        const depth=min(1,max(0,.36+.13*chop-.004*x+.0011*y+.07*sin(x*.38+y*.7)));
        let color=mix(0x236c82,0x173259,depth);
        if(x>49&&x<80&&y>0&&y<128)color=mix(color,0x31a49a,(1-(80-x)/31)*.63);
        const shade=!wet(x-3,y-4)&&x>4&&y>5;
        if(shade)color=mix(color,deep,.41);
        dot(x,y,color)
      }
      for(let j=0;j<1150;j++){
        const x=rnd(W),y=rnd(H);
        if(!wet(x,y))continue;
        const len=1+rnd(10),color=pick([0x11345b,0x318b95,0x275478,0x1b90a4,waves]);
        shimmer(x,y,len,color,.53);
        shimmer(x+len-1,y-1,1+rnd(4),color,.42);
        if(!rnd(4))shimmer(x-2,y+1,3,0x86cfba,.52)
      }
      reflection(21,-8,27,156);reflection(17,2,16,88,.84);
      reflection(35,148,13,92,.71);
      reflection(67,55,10,41,.84);
      reflection(101,178,10,34,.83);
      reflection(150,186,11,32,.9);
      reflection(232,178,10,41,.8);
      reflection(273,177,17,36,.84);reflection(250,180,12,45,.85);
      for(let i=0;i<140;i++){
        const x=rnd(78),y=rnd(204);
        shimmer(x,y,1+rnd(3),0xffedb5,.66)
      }
    }
    // Dressed stone retaining wall. Footing, foam and timber reflections
    // project down into the water, leaving the walking surface unchanged.
    function foamLine(x,y,w){
      for(let i=0;i<w;i++){
        let u=x+i,v=y+round(sin(i*.6));
        if(wet(u,v))dot(u,v,foam,.78);
        if(!rnd(3))shimmer(u,v+2+rnd(2),2+rnd(3),waves,.68)
      }
    }
    function wharf(x,y,w,h){
      bar(x,y,w,h+2,0x182037);
      for(let j=0;j<h;j+=5)for(let i=0;i<w;i+=8){
        let v=y+j,u=x+i,t=pick([0x805048,0x935448,0x68515b,0x675367]);
        bar(u,v,7,4,t);bar(u,v,7,1,0xb46c4a);bar(u,v+2,7,2,0x31304b,.44);
        bar(u+rnd(4),v+1,3,1,0x54374d,.38)
      }
      bar(x,y+h-2,w,2,0x213049,.76);bar(x,y+h-1,w,1,0x22617b,.65);
      for(let i=0;i<w;i+=8){
        bar(x+i,y-4,8,4,dark);bar(x+i,y-4,7,3,0xbf7f59);bar(x+i,y-4,7,1,0xffc574)
      }
      foamLine(x,y+h+2,w)
    }
    function post(x,y,h=12,r=3){
      bar(x-r-1,y,2*r+3,h+1,ink);bar(x-r,y,2*r+1,h,0x733d35);
      bar(x-r,y,r,h,0xac5736);bar(x-r+1,y,1,h,0xe59b4c);
      bar(x-r-1,y+3,2*r+3,3,navy);bar(x-r-1,y+3,2*r,1,0x7c8778);
      oval(x,y,r+1,2,ink);oval(x,y-1,r,1,0xffc374);bar(x-1,y-1,2,1,0xcd723c)
    }
    function cable(x,y,u,v,d=3,lit=0xfab865){
      for(let i=0;i<=u-x;i++){
        let t=i/(u-x),yy=y+(v-y)*t+4*d*t*(1-t);
        dot(x+i,yy+1,ink);dot(x+i,yy,i%5===2?0xb26744:lit)
      }
    }
    function pierFoot(x,y,w){
      bar(x,y,w,5,ink);bar(x,y+1,w,2,0x764039);bar(x,y,w,1,0x9e5136);
      bar(x,y+5,w,3,deep,.55);
      for(let u=x+4;u<x+w;u+=16){
        post(u,y-1,10);foamLine(u-4,y+10,8);dot(u-1,y+2,pear)
        for(let j=0;j<8;j++)shimmer(u-2+rnd(5),y+12+j,rnd(5),deep,.68);
      }
    }
    function decking(){
      // Quiet stone paving, golden on the main path, weathered blue elsewhere
      for(let y=0;y<H;y+=8)for(let x=0;x<W;x+=16){
        const warm=pick([0xcf9570,0xc08966,0xc88f6a,0xd29b72]);
        const cool=pick([0x8d7971,0xa0836c,0x867371,0x9e8170]);
        for(let j=0;j<8;j++)for(let i=0;i<16;i++){
          const u=x+i,v=y+j,tile=map(u,v);
          if(!['.','t','+'].includes(tile))continue;
          const line=(i+8*((y>>3)%2))%16;
          const c=tile==='.'?cool:warm;
          dot(u,v,!line||j===7?mix(c,0x372944,.43):j===0||line===1?mix(c,0xffc372,.52):c);
          if(!rnd(14))dot(u,v,pick([0xffdf8e,0x5f4241]),.23)
        }
      }
      // Long west wall with mooring rings.
      for(let y=0;y<96;y+=8){
        bar(76,y,5,8,ink);bar(77,y,4,7,0x935649);bar(79,y,4,7,0xd7905a);
        bar(78,y,2,7,0xe8b16a);
        bar(73,y+1,2,5,waves,.53);bar(74,y+3,2,3,foam,.58)
      }
      // Lower quay
      wharf(112,144,64,10);wharf(176,160,32,10);wharf(240,176,64,10);
      for(let y=144;y<160;y+=8){
        bar(172,y,5,8,ink);bar(173,y,4,7,0x975645);bar(175,y,2,7,0xe3955b)
      }
      for(const [x,y,w] of [[48,112,32],[80,176,32],[208,176,32]])pierFoot(x,y,w);
      for(let y=0;y<208;y+=4)for(let x=0;x<W;x+=16){
        if(!pier(x,y))continue;
        let col=pick([0x96563d,0xa16443,0x914d39,0xb46d44,0xa45c3e]);
        bar(x,y,16,4,0x4d2e36);bar(x,y,16,3,col);bar(x,y,16,1,0xe79355);
        bar(x+rnd(7),y+1,rnd(8),1,0x6b3430,.55);bar(x+rnd(7),y+2,rnd(5),1,0xc77a48,.8);
        if((y+4*floor(x/16))%8===0||!pier(x+16,y)){bar(x+15,y,1,4,dark);dot(x+13,y+1,0x472d35);dot(x+13,y+2,0xd18b50)}
        if(!pier(x-1,y)){bar(x,y,2,4,dark);bar(x+1,y,1,4,0xf3a759)}
        if(!pier(x+16,y)){bar(x+14,y,2,4,0x613237);bar(x+14,y,1,4,0xd18952)}
      }
    }
    function light(x,y){
      bar(x-3,y-4,7,9,ink);bar(x-2,y-3,5,6,ochre);bar(x-1,y-3,3,5,white);
      bar(x-4,y-5,9,2,navy);bar(x-2,y-6,5,1,ink);bar(x-4,y-5,5,1,0xe89950);
      glow(x,y,15,14,0xff9e35,.64);bar(x-1,y-2,3,3,white)
    }
    function barrel(x,y){
      oval(x,y-1,6,2,ink);bar(x-7,y-13,15,13,ink);bar(x-6,y-13,13,13,0x754134);
      for(let i=-6;i<=4;i+=3){bar(x+i,y-12,2,11,i<0?0xac5934:0x8c4a34);bar(x+i,y-12,1,10,i<1?0xe59a52:0xac582f)}
      for(let j=0;j<2;j++){bar(x-7,y-10+7*j,15,3,0x282338);bar(x-7,y-10+7*j,11,1,0x698182);bar(x-5,y-10+7*j,3,1,0xd3ab6d)}
      oval(x,y-13,7,2,ink);oval(x,y-14,6,2,0xd27740);oval(x,y-14,4,1,dark);bar(x-4,y-15,6,1,0xffbc65)
    }
    function crate(x,y,w=14){
      bar(x,y,w,w,ink);bar(x+1,y+1,w-2,w-2,0x924c39);
      for(let i=2;i<w-2;i+=3)bar(x+i,y+2,1,w-3,dark);
      for(let k=0;k<=1;k++){
        line(x+1,y+w-2-k,x+w-2-k,y+1,k?0xc88845:dark);
        line(x+1,y+1+k,x+w-2-k,y+w-2,k?dark:0xdc9551)
      }
      bar(x+1,y+1,w-2,2,0xe3a25b);bar(x+1,y+1,1,w-2,0xe7ab66);bar(x+1,y+w-2,w-2,1,0xbb6335);
      dot(x+2,y+2,dark);dot(x+w-3,y+2,dark)
    }
    function fish(x,y){
      const u=x-15;
      for(let i of [u+2,u+28]){bar(i-1,y-26,4,26,ink);bar(i,y-26,2,24,clay);bar(i,y-25,1,25,0xdf9a4f)}
      bar(u,y-26,32,5,ink);bar(u,y-25,32,2,clay);bar(u+1,y-25,30,1,0xffbc61);
      for(let j=0;j<4;j++){
        const a=u+6+j*6,v=y-19+(j%3);
        bar(a,v-5,1,6,0xffc679);
        oval(a,v+4,3,6,0x213047);oval(a,v+3,2,5,j===1?0x418485:0x68a09e);
        bar(a-1,v+1,1,6,0xffedb6);dot(a,v,ink);dot(a+1,v+3,0xce7343);
        bar(a-1,v+4,2,1,0x45657a);bar(a,v+8,1,3,0x446f7b);
        line(a,v+9,a-2,v+12,0x264b61);line(a,v+9,a+2,v+12,0x264b61);bar(a-1,v+11,3,1,0x84b9ad)
      }
    }
    function boat(x,y,cargo){
      // Painted clinker hull with a belted wale and gilt rubbing strake.
      const mast=x+(cargo?6:-7),top=y-(cargo?45:63);
      oval(x+2,y-2,31,6,deep,.69);
      for(let j=0;j<13;j++)shimmer(x+round(4*sin(j)),y+3+j,1+rnd(8),ink,.47);
      for(let u=-30;u<=30;u++){
        const q=round(u*u/148),v=y-12-q;
        const h=11-round(7*(abs(u)/30)**6);
        bar(x+u,v-5,1,6+h,ink);bar(x+u,v-4,1,5,u%6?0x995137:dark);
        dot(x+u,v-5,0xf7b868);dot(x+u,v,0xffb965);
        bar(x+u,v+2,1,max(1,h-4),u<0?0x995036:0x68343a);
        if(abs(u)<28)dot(x+u,v+3,0xd68943);
        if(abs(u)<24)dot(x+u,v+6,0x3f303a)
      }
      line(x-31,y-26,x-27,y-15,dark);line(x-32,y-27,x-28,y-16,ochre);
      line(x+29,y-21,x+32,y-26,dark);line(x+28,y-21,x+32,y-25,pear);
      for(let k=-16;k<=16;k+=8){bar(x+k-1,y-8,3,3,ink);dot(x+k,y-7,ochre)}
      // Rigging and mast
      cable(x-31,y-25,mast,top+4,2);cable(mast,top+4,x+30,y-24,1);
      bar(mast-1,top,3,y-top-13,ink);bar(mast,top,1,y-top-14,ochre);
      for(let j=0;j<13;j++){
        const v=top+1+round(sin(j*.54));
        bar(mast-j,v,1,j>7?3:5,cargo?0x26526f:0x8f313c);
        bar(mast-j,v,1,j>7?1:3,cargo?0x4ea9ab:0xe65932);
        dot(mast-j,v,pear)
      }
      dot(mast,top-1,white);dot(mast-4,top+3,white);
      if(!cargo){
        // Sails furled toward the sun. Two curved, stitched cloth panels.
        for(let j=0;j<36;j++){
          const f=j/35,v=top+8+j,k=round(3*sin(Math.PI*f));
          const w=round(3+24*f);
          const a=mast+2-k,b=mast+w-k+1;
          for(let u=a;u<=b;u++){
            const h=(u-a)/(b-a);
            const c=h<.05?0x91533d:h<.2?0xde8d4f:h<.62?0xffde86:h<.93?0xffefae:0xde9958;
            dot(u,v,j===35?0xaa6437:c)
          }
          if(j>13&&j<33){
            let r=round(1+(j-13)*.77);
            bar(mast-3-r,v,r,1,0xffd889);dot(mast-3-r,v,0xffeca0);dot(mast-4,v,0xc36c40)
          }
        }
        for(let j=0;j<16;j++){
          let ww=14-round(j*.65);
          bar(mast-15+round(.7*j),y-23-j,ww,1,0x7f2836,.18);
        }
        line(mast-2,top+6,mast+26,y-20,0x97543c);
        line(mast-2,y-19,mast+28,y-21,0x7c4141);
        line(mast-2,y-20,mast+28,y-22,pear);
        // Four-pointed sail insignia
        for(let i=-6;i<=6;i++){let r=round(5*(1-abs(i)/6)**3);bar(mast+8-r,top+32+i,1+r*2,1,0xb63835)}
        dot(mast+8,top+32,pear);
        light(x+24,y-23)
      }else{
        // Rolled canvas, bundled cargo and the aft cabin.
        bar(x-20,y-30,20,13,ink);bar(x-19,y-29,18,11,0x875042);
        bar(x-17,y-28,14,5,0xe3a057);bar(x-16,y-27,12,3,pear);
        for(let i=-17;i<-5;i+=4)bar(x+i,y-28,1,5,dark);
        bar(x-22,y-32,24,4,ink);bar(x-21,y-32,22,2,0x377286);bar(x-20,y-32,21,1,0x87b297);
        crate(x-22,y-23,10);crate(x-10,y-22,9);
        bar(mast-16,top+10,33,3,ink);bar(mast-15,top+11,32,1,ochre);
        for(let j=-14;j<=14;j++){
          let u=mast+j,v=top+12+round(2*sin((j+14)*Math.PI/7)**2);
          bar(u,v,1,4,0xe59457);bar(u,v,1,2,0xffd98c);if(!(j%7))bar(u,v-1,1,4,dark);
        }
        bar(x+10,y-21,12,6,0x276075);bar(x+11,y-22,8,2,0x59a69b);
        light(x+17,y-24)
      }
      // Water catches a broken reflection from the hull and lantern.
      for(let j=0;j<12;j++){
        const w=26-j,dy=y+j;
        for(let i=0;i<9;i++)shimmer(x+rnd(w*2)-w,dy,rnd(5),pick([0xe48041,0x623842,deep]),.61-j*.042);
        shimmer(x+(cargo?15:22)+rnd(5)-2,dy,1+rnd(5),pear,.67-j*.03)
      }
      foamLine(x-27,y-2,10);foamLine(x+16,y-3,9);shimmer(x-18,y,7,foam,.72);shimmer(x+1,y+1,8,foam,.7)
    }
    function harborHouse(x,y){
      villa(x,y);
      // The shipwright's round window and little blue canvas blind.
      oval(x,y-42,8,8,dark);oval(x,y-42,7,7,ochre);
      oval(x,y-42,6,6,ink);oval(x,y-42,5,5,0xf58b42);oval(x,y-43,4,3,pear);
      bar(x-5,y-42,11,1,dark);bar(x,y-47,1,11,dark);
      for(let i=0;i<7;i++){
        const l=x-31-i,w=18+i*2;
        bar(l,y-32+i,w,1,ink);
        for(let j=1;j<w-1;j++){
          const k=floor((j-1)*6/(w-2));
          dot(l+j,y-32+i,k%2?(i<2?0xcc8046:0xffda88):(i<2?0x234463:0x39828d))
        }
      }
      for(let i=0;i<6;i++){
        let u=x-34+i*5;
        bar(u,y-26,5,3,ink);bar(u,y-26,4,2,i%2?0xe89953:0x26485d)
      }
      for(let [dx,dy,r] of [[30,-25,5],[28,-29,4],[32,-19,4],[32,-15,3],[30,-30,4],[25,-30,3],[33,-11,3],[23,-29,3]])leaf(x+dx,y+dy,r);
      for(let j=0;j<13;j++){
        let u=x+27+rnd(6),v=y-31+rnd(12);
        dot(u,v,0xef7348);dot(u-1,v,pear)
      }
    }
    function tavern(x,y){
      // Teal slate roof, heavy timber frame and two dormers over the public house.
      const by=y-38;
      bar(x-36,by-1,73,38,ink);bar(x-34,by,69,35,0xdf9259);bar(x-33,by,52,33,0xffcc82);
      for(let i=0;i<50;i++)bar(x-32+rnd(62),by+2+rnd(26),2+rnd(4),2,clay,.33);
      for(let i=0;i<10;i++){
        let u=x-35+7*i;
        bar(u,by+30,7,6,dark);bar(u,by+31,6,4,0x8b5650);bar(u,by+31,6,1,0xda8e58)
      }
      for(let d of [-1,1]){
        let a=x+23*d;
        for(let z of [11,33]){bar(x+z*d-2,by,4,31,dark);bar(x+z*d-1,by,1,30,clay)}
        line(x+11*d,by+13,x+23*d,by+2,dark);line(x+d*33,by+13,x+23*d,by+1,dark);
        for(let u of [a-4,a+4])slit(u,by+16,4,9);
        bar(a-10,by+24,21,3,dark);bar(a-9,by+24,19,1,0xffb765);
        for(let j=0;j<8;j++){
          let u=a-8+2*j,v=by+24+rnd(2);
          bar(u,v,3,2,0x486541);bar(u,v-1,2,2,pick([0xd9573c,0xff9443,0xffde7d]))
        }
      }
      slit(x,by+18,8,16,true);bar(x-10,y-5,21,5,dark);bar(x-9,y-5,19,1,pear);bar(x-10,y-3,21,1,ochre);bar(x-11,y-1,23,1,0xffcf82);
      bar(x-36,by,73,9,ink,.47);
      bar(x+17,y-76,10,17,ink);bar(x+18,y-75,8,16,0xad6544);bar(x+18,y-75,4,16,0xf9b463);
      bar(x+16,y-75,12,3,dark);bar(x+16,y-75,12,1,0xffd181);
      for(let j=0;j<26;j++){
        const v=y-64+j,r=28+round(j*.42);
        bar(x-r-1,v,2*r+3,1,ink);
        for(let k=-r;k<=r;k++){
          const c=pick([0x256779,0x317485,0x316172]),m=(k+43+2*floor(j/5))%6;
          dot(x+k,v,j%5===0?0x203851:j%5===1?0x569592:m===0?0x254056:m===1?0x408896:c);
          if(k<-r+2||k>r-3)dot(x+k,v,k<0?0xf7af5a:0x2a3e5b)
        }
      }
      bar(x-30,y-65,61,3,dark);bar(x-30,y-65,61,1,0xffc272);bar(x-39,by,79,4,ink);bar(x-38,by,77,1,ochre);
      for(let i=-34;i<=35;i+=7){bar(x+i,by+3,3,2,dark);dot(x+i+1,by+3,ochre)}
      for(let d of [-1,1]){
        let a=x+22*d;
        bar(a-7,y-52,15,13,dark);bar(a-6,y-52,13,12,0xdd9554);
        slit(a,y-47,4,6);
        for(let j=0;j<4;j++){
          line(a,y-61+j,a+10,y-51+j,j===1?0xb4693e:ink);
          line(a,y-61+j,a-10,y-51+j,j===1?0xf6b451:ink)
        }
      }
      // Peak and moon-glass window
      for(let j=0;j<21;j++){
        const r=round(j*.81);
        bar(x-r,y-72+j,2*r+1,1,0x843f37);
        if(r>3)bar(x-r+3,y-72+j,2*r-5,1,0xffbf6e)
      }
      bar(x-13,y-53,27,21,0x783936);bar(x-11,y-53,23,17,0xf7b75f);
      for(let d of [-1,1]){
        for(let j=0;j<7;j++)line(x,y-75+j,x+18*d,y-53+j,[ink,d<0?0xffcc79:0xcb8051,0x316074,0x244560,0x25425a,dark,ink][j]);
        bar(x+12*d-1,y-53,3,19,dark);bar(x+12*d-1,y-52,1,18,0xce7243)
      }
      oval(x,y-48,10,10,ink);oval(x,y-48,9,9,ochre);oval(x,y-48,8,8,0x1c2a50);
      oval(x,y-48,6,6,0xffdd7a);oval(x+2,y-50,5,5,0x1c2a50);
      bar(x+3,y-50,3,1,white);bar(x+4,y-51,1,3,white);
      bar(x-14,y-38,29,4,dark);bar(x-13,y-38,27,1,pear);bar(x-12,y-36,25,1,clay);
      bar(x,y-78,1,7,ink);dot(x,y-77,pear);
      // Warm glass on the two sides of the open entry. All new details
      // use fixed offsets to preserve the old quay's random sequence.
      for(const dx of [-22,22]){
        glow(x+dx,y-21,13,10,0xff8a26,.54);
        bar(x+dx-9,y-14,19,3,dark);bar(x+dx-8,y-14,17,1,pear);
      }
      bar(x-9,y-26,19,22,ink);
      bar(x-8,y-25,17,19,0x7a3a37);bar(x-6,y-25,13,18,0xa2412c);
      bar(x-5,y-25,11,14,0xea7431);bar(x-5,y-12,11,5,0xffae48);
      bar(x-4,y-22,9,4,0xffc867);bar(x-4,y-17,9,3,0xffe198);
      bar(x-1,y-25,1,11,0x9e4225);bar(x-5,y-18,11,1,0x89362f);
      bar(x-5,y-14,11,3,0x67293a);bar(x-5,y-14,11,1,0xbd5933);
      for(const d of [-1,1]){
        const u=x+d*7;
        bar(u-1,y-23,3,17,0x593035);bar(u-1,y-23,1,17,0xa95531);
        bar(u,y-16,1,6,0x804732);dot(u,y-13,pear);
        bar(u-1,y-9,3,1,ink);bar(u-1,y-22,3,1,ink);
      }
      bar(x-6,y-7,13,2,clay);bar(x-6,y-6,13,1,0xffec99);
      bar(x-9,y-5,19,1,0xffd174);bar(x-10,y-3,21,1,0xffb250);
      glow(x,y-9,14,9,0xffb132,.28);
      // Wine-red canvas in nine stitched panels. Brass skirting.
      bar(x-31,y-35,63,3,ink);bar(x-29,y-34,59,1,ochre);
      for(let h=0;h<=7;h++){
        const w=28+h;
        bar(x-w-1,y-33+h,w*2+3,1,ink);
        for(let i=-w;i<=w;i++){
          const slat=(i+w)*9/(2*w+1),d=floor(slat),f=slat-d;
          const swatch=d%2?[0x652339,0x8e2937,0xb2363c,0xe04b3a]:[0x952036,0xc7373e,0xe34b39,0xff8151];
          const hue=f<.15?0:f<.32?3:f<.8?2:1;
          dot(x+i,y-33+h,h===0?swatch[0]:swatch[hue]);
        }
      }
      bar(x-36,y-26,73,2,ink);bar(x-34,y-26,69,1,pear);
      for(let i=0;i<9;i++){
        const u=x-32+i*8;
        for(let v=-3;v<=3;v++){
          const h=5-floor(abs(v)*.7);
          bar(u+v,y-25,1,h+1,ink);
          bar(u+v,y-25,1,h-1,i%2?0x852438:0xb62237);
          dot(u+v,y-26+h,v<1?pear:ochre);
        }
      }
      for(let d of [-1,1]){
        const u=x+12*d;
        light(u,y-15);
        bar(u-1,y-11,3,1,ochre);dot(u,y-10,pear)
      }
      // A cask with an emerald bottle and a bunch of grapes on top.
      barrel(x-23,y-2);
      const b=x-24;
      bar(b-2,y-21,5,6,ink);bar(b-1,y-24,3,4,ink);
      bar(b-1,y-20,3,4,0x15604e);bar(b-1,y-20,1,3,0x61afa0);
      bar(b,y-23,1,4,0x469271);dot(b,y-23,pear);dot(b+1,y-18,white);
      for(const [dx,dy] of [[0,0],[3,0],[1,2],[3,2],[2,4]]){
        oval(x-21+dx,y-16+dy,1,1,ink);bar(x-22+dx,y-17+dy,2,2,0x73294c);dot(x-22+dx,y-17+dy,0xcd6093)
      }
      bar(x-22,y-20,3,2,0x5d934d);bar(x-19,y-19,3,2,0x83b247);
    }
    function mugSign(x,y){
      // The same sign anchor as the inn, now hung from the right-hand eave.
      const sy=y-22;
      bar(x-11,sy+1,24,21,ink,.46);
      bar(x-10,sy,21,20,ink);bar(x-11,sy+2,23,16,ink);
      for(const d of [-1,1]){
        const u=x+d*8;
        bar(u-1,sy-5,3,6,ink);bar(u,sy-4,1,4,ochre);
        dot(u,sy-4,white)
      }
      bar(x-10,sy+2,21,16,0x9e5535);bar(x-9,sy+1,19,18,0xc77e43);
      bar(x-9,sy+2,19,16,0x643037);bar(x-8,sy+2,17,16,0x371e30);
      bar(x-8,sy+1,17,1,pear);bar(x-8,sy+18,17,1,ochre);
      for(let j=4;j<=16;j+=4)bar(x-8,sy+j,17,1,0x4d2730);
      for(const d of [-1,1])for(const j of [3,16])dot(x+d*9,sy+j,pear);
      const rows=[
        '...hh....h.....',
        '..hwwhhhhwh....',
        '.hwwwwwwwwhh...',
        'hwwwwwhwwwwh...',
        'hhwhhshwwsh....',
        '.ghshgassg.gg..',
        '.ygagaaabgyyyg.',
        '.ygwgaaabgg..y.',
        '.ygwgaaabg...y.',
        '.ygagaaabg...g.',
        '.ygagaaabg..yg.',
        '.ygagaaabgyyg..',
        '.ygagaabbggg...',
        '.hyyyyyyyg.....',
        '..ggggggg......'
      ];
      const color={h:0xffebac,w:0xffffec,s:0xffbd58,y:0xffd775,g:0xda8947,a:0xfb9020,b:0xbe4c21};
      for(let j=0;j<rows.length;j++)for(let i=0;i<rows[j].length;i++){
        let c=color[rows[j][i]];
        if(c)dot(x-7+i,sy+j+2,c);
      }
    }
    ground(); edge(); sea(); decking();
    const objects=room.props.map(p=>({kind:p.kind,v:p.variant,x:p.x*16+(p.w%2?8:16),y:(p.y+1)*16-1})).sort((a,b)=>a.y-b.y);
    for(const {kind,x,y} of objects){
      if(kind==='house')shadow(x,y-4,33,5,23,7);
      if(kind==='crates'||kind==='fishrack')shadow(x,y-3,12,3,12,5);
      if(kind==='sign'||kind==='bollard'||kind==='barrel')shadow(x,y-2,5,2,8,3)
    }
    // A few rubbed rail tops and shadowed shore lanterns
    for(let y of [8,42,78])post(79,y,10,3);
    bar(79,18,1,19,0xa16e48);bar(79,52,1,25,0xa16e48);
    light(79,39);
    for(const {kind,v,x,y} of objects){
      if(kind==='house'){
        if(v==='blue')tavern(x,y);else harborHouse(x,y);
      }
      if(kind==='boat')boat(x,y,v==='cargo');
      if(kind==='sign'&&v!=='inn')sign(x,y);
      if(kind==='barrel')barrel(x,y);
      if(kind==='crates'){crate(x-15,y-26,15);crate(x-2,y-15,15);crate(x-14,y-13,14);bar(x+3,y-15,2,14,0xb68a55);bar(x-2,y-9,15,1,0xf7b765)}
      if(kind==='fishrack')fish(x,y);
      if(kind==='bollard')post(x,y-11,10,4)
    }
    // Moorings stay outside the two character footprints.
    cable(56,102,75,136,7);cable(76,137,104,163,9);
    cable(104,163,130,168,6);cable(190,168,232,163,6);
    for(const [x,y] of [[56,104],[104,165],[232,165]]){
      bar(x-4,y,9,2,0xcd8b49);bar(x-4,y,6,1,pear);
    }
    for(const [x,y,r] of [[106,72,8],[115,76,5],[168,73,6],[217,73,5],[278,73,7],[284,68,5]])hedge(x,y,r);
    for(const {kind,v,x,y} of objects)if(kind==='sign'&&v==='inn')mugSign(x+6,y);
    flowers(192,34,10,0xffdd88);flowers(190,69,8,0xff7572);
    for(const [u,v] of [[23,27],[16,39],[28,58],[7,17],[274,198],[34,166],[88,193]]){
      bar(u-2,v,6,1,0xffdf98,.87);dot(u,v,white);dot(u,v-1,0xffcf75,.72)
    }
    exits();finish()
  }
  return Object.freeze({draw})
})();

/* 三日月亭　19×13マス。港の窓、暖炉、カウンター、客と卓は固定。
 * 客の後ろを通るときに、頭と卓の手前側だけを前景にする。 */
window.TavernRoom=(()=>{
 'use strict';
 const W=304,H=208, masks=new WeakMap();
 const guests=Object.freeze([56,152,248].map(x=>Object.freeze({x,y:122,cursorY:92})));
 function draw(ctx,room){
  const {cos,sin,sqrt,PI,round,abs,min,max,floor}=Math;
  const buf=new Uint32Array(W*H),depth=new Uint8Array(W*H);let layer=0;
  let seed=321346696;
  function rand(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return floor((seed/4294967296)*n)}
  function pick(p){return p[rand(p.length)]}
  const ink=0x171526,black=0x100f20,oak=0x723741,honey=0xe29346,
    brass=0xffbd63,light=0xffe7a0,cream=0xfffada,deep=0x392032;
  function mix(a,b,k){
    return (round((a>>16)*(1-k)+(b>>16)*k)<<16)|(round(((a>>8)&255)*(1-k)+((b>>8)&255)*k)<<8)|round((a&255)*(1-k)+(b&255)*k)
  }
  function pt(x,y,c,a=1){
    x=round(x);y=round(y);if(x<0||y<0||x>=W||y>=H)return;
    const i=x+y*W;if(layer&&a===1)depth[i]=layer;buf[i]=a===1?c:mix(buf[i],c,a)
  }
  function box(x,y,w,h,c,a=1){
    x=round(x);y=round(y);
    for(let i=max(0,y);i<min(H,y+h);i++)for(let j=max(0,x);j<min(W,x+w);j++)pt(j,i,c,a)
  }
  function line(x,y,x1,y1,c,a=1){
    let n=max(1,abs(x1-x),abs(y1-y));for(let i=0;i<=n;i++)pt(x+(x1-x)*i/n,y+(y1-y)*i/n,c,a)
  }
  function oval(x,y,r,h,c,a=1){
    for(let v=-h;v<=h;v++){let w=floor((r+.47)*sqrt(1-(v/(h+.25))**2));box(x-w,y+v,2*w+1,1,c,a)}
  }
  function ring(x,y,r,h,c){
    for(let i=0;i<400;i++){const q=2*PI*i/400;pt(x+r*cos(q),y+h*sin(q),c)}
  }
  function glow(x,y,r,h,c,a){
    for(let v=-h;v<=h;v++)for(let u=-r;u<=r;u++){
      let q=1-sqrt((v/h)**2+(u/r)**2);
      if(q>0)pt(x+u,y+v,c,round(a*q*q*48)/48)
    }
  }
  function star(x,y,w,h,c){
    for(let i=-h;i<=h;i++){
      const r=floor(w*(1-abs(i/h))**3);box(x-r,y+i,2*r+1,1,c)
    }
    pt(x,y,light);
  }
  function diamond(x,y,w,h,c){line(x-w,y,x,y-h,c);line(x,y-h,x+w,y,c);line(x+w,y,x,y+h,c);line(x,y+h,x-w,y,c)}
  function stamp(x,y,rows,p){
    for(let [i,row] of rows.entries())for(let j=0;j<row.length;j++){if(p[row[j]]!==undefined)pt(x+j,y+i,p[row[j]])}
  }
  function person(x,y,role){
    const cv=document.createElement('canvas');cv.width=22;cv.height=27;const c=cv.getContext('2d');
    c.imageSmoothingEnabled=false;PeopleArt.drawNPC(c,{role,dir:'down'},11,27);
    const a=c.getImageData(0,0,22,27).data;
    for(let j=0;j<27;j++)for(let i=0;i<22;i++){
      const p=(j*22+i)*4;if(a[p+3])pt(x-11+i,y-27+j,(a[p]<<16)|(a[p+1]<<8)|a[p+2])
    }
  }
  // Stained planks, peg heads and warm light pools.
  function planks(x,y,w,h,face=false){
    const row=face?5:7;
    for(let j=0;j<h;j+=row){
      let u=0;while(u<w){
        let len=min(w-u,18+rand(u===0?25:31));
        let X=x+u,Y=y+j,base=pick(face?[0x422637,0x4d2b39,0x422735,0x512e3b]:[0x81453f,0x763f3d,0x894843,0x6e383c,0x79413e]);
        box(X,Y,len,row,face?0x1b1626:0x371e2b);
        box(X,Y,len-1,row-1,base);
        box(X,Y,len-1,1,0xf6a45a,face ? .14 : .26);
        box(X,Y+row-2,len-1,1,0x4b2434,.45);
        for(let i=0;i<len/3;i++)box(X+rand(max(1,len-5)),Y+1+rand(row-3),1+rand(5),1,rand(2)?0x3d2032:0xf19450,.17);
        if(len>10){pt(X+1,Y+2,deep,.67);pt(X+len-3,Y+row-3,deep,.67)}
        u+=len;
      }
    }
  }
  function timber(x,y,w,h){
    box(x-1,y,w+2,h,ink);box(x,y,w-2,h,0x61313a);
    box(x+1,y,2,h,0x9e5241);box(x+w-2,y,1,h,0x3e2334);
    for(let k=0;k<h/3;k++)box(x+1+rand(w-3),y+rand(h-4),1,2+rand(3),rand(3)?0x361f2d:0xdd7946,.35);
  }
  function ledge(x,y,w){
    box(x-1,y,w+2,5,ink);box(x,y,w,3,0x994738);box(x,y,w-1,1,honey);
    for(let i=0;i<w/8;i++)box(x+rand(w-4),y+1,2+rand(3),1,0x622e34)
  }
  function lamp(x,y){
    line(x,0,x,y-6,black);
    for(let i=0;i<y-6;i+=3)pt(x+1,i,0x9c7047);
    box(x-1,y-8,3,4,ink);box(x-4,y-5,9,12,ink);box(x-5,y-4,11,2,ink);
    box(x-3,y-3,7,8,0xf3772e);box(x-2,y-2,5,6,0xffbc47);
    box(x-3,y-6,7,2,0x964d34);box(x-2,y-7,5,1,honey);box(x-5,y-4,10,1,brass);
    box(x-5,y+4,11,2,ink);box(x-4,y+4,8,1,honey);box(x-1,y+6,3,2,0xb06034);
    box(x-1,y+8,3,1,ink);
    glow(x,y,26,27,0xff771f,.47);glow(x,y,13,15,0xffaa38,.59);
    box(x-1,y-2,3,5,light);box(x,y-1,1,3,cream)
  }
  function bottle(x,y,k,len=8){
    let palette=[[0x205c56,0x43a48b],[0x67314d,0xad4264],[0x94522b,0xe69842],[0x265175,0x4799b8]][k];
    box(x-2,y-len+3,5,len-2,ink);box(x-1,y-len,3,len,ink);
    box(x,y-len,1,4,palette[1]);pt(x,y-len,brass);box(x-1,y-len+4,3,len-4,palette[0]);
    box(x-1,y-len+4,1,len-5,palette[1]);pt(x-1,y-len+4,light);
    if(len>7){box(x-1,y-3,3,2,0xbf8a52);pt(x-1,y-3,light)}
  }
  function mug(x,y){
    box(x+2,y-5,3,4,ink);box(x+2,y-4,2,2,0xc27f49);
    box(x-3,y-6,6,7,ink);box(x-2,y-5,4,5,0xca7134);box(x-2,y-4,1,3,brass);box(x-1,y-2,3,1,0x985034);
    box(x-3,y-6,6,2,light);box(x-2,y-7,3,1,cream);box(x+1,y-5,1,2,cream)
  }
  function candle(x,y){
    oval(x,y,4,1,ink);box(x-2,y-2,5,2,0xbc7946);box(x-1,y-6,3,5,0xd8a66f);box(x-1,y-6,1,4,cream);
    box(x,y-8,1,2,deep);box(x-1,y-9,3,2,0xff812f);box(x,y-11,1,4,brass);pt(x+1,y-11,brass);
    glow(x,y-9,18,14,0xff891e,.50);box(x,y-9,1,2,cream)
  }
  function barrel(x,y,r=8){
    const h=round(1.6*r);
    oval(x+3,y+1,r+3,4,black,.62);
    for(let v=-h;v<=0;v++){
      let w=r-(v> -3||v<4-h?1:0);
      box(x-w,y+v,w*2+1,1,ink);box(x-w+1,y+v,w*2-2,1,0x733337);
      box(x-w+2,y+v,w-1,1,0xac5736);box(x+w-4,y+v,3,1,0x4e2930);
      for(let j=-1;j<=1;j++)pt(x+j*(w-4),y+v,deep,.8)
    }
    for(let p of [3-h,-3]){
      box(x-r,y+p,r*2+1,3,ink);box(x-r+1,y+p,r*2-1,2,0x434359);
      box(x-r+2,y+p,r,1,0x9a8080);pt(x-r+3,y+p,brass)
    }
    oval(x,y-h,r,3,ink);oval(x,y-h,r-1,2,0xb46840);oval(x,y-h,r-2,1,0x6b3431);pt(x+3,y-h,0xd7884b)
  }
  function rope(x,y){
    // A weighted coil on the window-side cargo cask.
    for(let i=0;i<3;i++){
      const v=y-2*i;
      ring(x,v,7,2,deep);ring(x,v-1,7,2,0xb8743f);
      for(let j=-5;j<6;j+=3){pt(x+j,v+1,0xf5b55e);pt(x+j+1,v,0xf5b55e)}
    }
    line(x+4,y-4,x+5,y+8,0xe29c51);line(x+3,y-3,x+4,y+9,0x854333);
    line(x+5,y+8,x+8,y+9,0xc68342)
  }
  function rug(){
    for(let y=56;y<208;y++){
      let w=y<=168?34+floor((y-56)/9):44-floor((y-168)/2);
      for(let u=-w;u<=w;u++){
        let q=w-abs(u);
        let c=q<1?ink:q===1?0xdf9753:q===2?0x702738:q===3?0xb45f43:q===4?0x89293a:q===7?0xe29c58:q===8?0x582236:0x922e3f;
        if(q>8&&((abs(u)+y)%14===0||abs(u-y)%14===0))c=0xa63c43;
        if(q>8&&rand(15)===1)c=mix(c,deep,.23);
        if(q>3&&q<7&&y%7===q-4)c=0xe69b53;
        pt(152+u,y,c)
      }
    }
    for(const y of [81,165,195]){
      diamond(152,y,21,8,0xbf5a40);diamond(152,y,15,6,0xe78d48);star(152,y,9,6,0xbf6648);
      for(let d of [-1,1]){diamond(152+d*26,y,3,3,0xe0914f);pt(152+d*26,y,0xc36640)}
    }
    ring(152,125,29,22,0xb5513f);ring(152,125,26,20,0xc06540)
  }
  function harbor(){
    // View of the lighthouse from the taproom.
    const left=16,bottom=47;
    box(14,7,69,44,black);
    for(let x=left;x<=80;x++)for(let j=0;j<39;j++){
      let y=9+j,t=min(1,j/22);
      let c=t<.56?mix(0x122949,0x49507a,t/.56):mix(0x49507a,0xf29768,(t-.56)/.44);
      if(y>30)c=mix(0x216781,0x173250,(y-30)/17);
      pt(x,y,c)
    }
    for(let j=0;j<16;j++)pt(16+rand(61),10+rand(11),rand(3)?0xf1d392:0xffffce);
    for(let j=0;j<24;j++)box(16+rand(56),24+rand(5),2+rand(7),1,rand(3)?0xffb376:0x61547a,.63);
    for(let j=0;j<88;j++)box(16+rand(62),31+rand(16),1+rand(4),1,rand(3)?0x359695:0x97d4cf,.59);
    glow(36,17,13,13,0xf6bb89,.21);
    for(let u=-6;u<=6;u++)for(let v=-6;v<=6;v++)if(u*u+v*v<31&&(u-2)**2+(v+2)**2>26)pt(35+u,17+v,u+v%3>1?brass:light);
    star(41,17,2,2,light);
    for(let y=31;y<45;y+=2)box(34+rand(4)-rand(3),y,1+rand(5),1,brass,.67);
    for(let x=16;x<81;x++){
      let top=29-round(2*sin(x*.34)+sin(x*.47)*.7+max(0,(x-50)/5));
      box(x,top,1,max(1,31-top),0x383855)
    }
    for(let j=0;j<5;j++){let x=56+j*5,y=29+rand(2);box(x-2,y-4,6,5,0x372032);box(x-1,y-2,2,2,brass);pt(x+2,y-2,honey);box(x,y+3,2+rand(2),1,honey)}
    const x=63;
    for(let i=0;i<11;i++){
     const w=2+floor(i/7);box(x-w,18+i,2*w+1,1,ink);box(x-w+1,18+i,2*w-1,1,i%5===3||i%5===4?0x23576b:0xe9b277);
    }
    box(x-3,13,7,6,ink);box(x-2,14,5,3,brass);box(x-1,12,3,1,ink);pt(x,11,ink);
    box(x-4,18,9,1,ink);glow(x,15,9,8,0xffb33c,.45);box(x-1,14,3,3,cream);
    for(let j=0;j<6;j++)box(x-rand(4),32+j*2,2+rand(4),1,j%2?brass:honey,.79);
    box(26,27,1,11,deep);for(let j=0;j<7;j++)box(27,29+j,1+floor(j*.73),1,0xd4a784);
    box(22,36,11,1,ink);box(24,37,7,1,ink);box(27,30,1,6,0xf6d291);
    for(let x of [16,47,78]){timber(x,6,4,43);box(x,10,1,36,0x87615d)}
    for(let y of [23,43]){box(16,y,65,2,0x27192a);box(16,y,64,1,0x775156)}
    ledge(13,47,71);bottle(73,46,0,8);
  }
  function cabinet(){
    box(97,3,110,49,black);
    for(let [u,w] of [[101,32],[135,34],[171,32]]){
      for(let j=0;j<3;j++){
        box(u,8+j*12,w,11,0x37212f);
        for(let i=0;i<5;i++)box(u+4+i*6,9+j*12,1,9,0x5a2b37);
        ledge(u-2,17+j*12,w+4)
      }
      for(let a of [u-2,u+w-1])timber(a,3,4,42);
      for(let j=0;j<2;j++)if(u!==135)for(let i=0;i<5;i++){
        const x=u+4+i*6;
        if(rand(9))bottle(x,16+j*12,rand(4),6+rand(3))
      }
    }
    for(let x of [117,187]){
      oval(x,35,12,6,ink);oval(x,35,10,5,0x8b4234);ring(x,35,10,5,0xc57b43);
      for(let j=-1;j<=1;j++)box(x+j*4,31,1,9,0x482536);
      box(x-1,35,3,4,ink);box(x-2,35,5,1,brass)
    }
    // Brass crescent tavern sign.
    oval(152,14,18,13,ink);oval(152,14,16,12,0x8b493e);oval(152,14,14,11,honey);oval(152,14,13,10,0x202443);
    for(let u=-8;u<=8;u++)for(let v=-8;v<=8;v++)if(u*u+v*v<65&&(u-3)**2+(v+2)**2>40)pt(151+u,13+v,u+v>2?brass:light);
    star(156,12,3,4,brass);pt(159,17,light);pt(154,7,light);
    for(let d of [-1,1]){star(152+11*d,15,1,2,brass);pt(152+9*d,20,honey)}
    person(152,50,'innkeeper');
    // The bar top and the panelled front.
    oval(152,63,60,7,black,.55);
    box(98,46,109,17,ink);box(100,47,105,15,0x512638);
    for(let u=102;u<204;u+=17){
      box(u,51,16,11,0x8a4136);box(u+1,52,14,9,0xb26138);box(u+2,53,12,7,0x5d2f35);
      box(u+3,54,10,6,0x793d36);pt(u+8,55,0x9b4e3a)
      diamond(u+7,56,3,2,0xa45138);pt(u+7,56,0xe89a47)
    }
    ledge(97,61,111);
    for(let j=0;j<3;j++)ledge(94,40+j*3,117);
    box(94,40,117,9,0xbd713e);
    for(let v of [40,43,46]){box(94,v,117,1,v===40?0xf7aa57:0x8e413a);box(94,v+1,116,1,0xe58c43)}
    for(let k=0;k<35;k++)box(94+rand(110),41+rand(7),1+rand(4),1,pick([0x8c4539,0xffbf64]),.4);
    box(94,48,117,1,0xffb85b);
    mug(125,45);mug(174,44);bottle(106,43,0);bottle(112,44,2,7);
    candle(195,45);bottle(202,44,1);
  }
  function hearth(){
    let x=250;
    for(let j=0;j<12;j++){
      let w=18+min(3,floor(j/3));box(x-w-1,j*5,2*w+3,6,ink);
      for(let i=-w;i<w;i++){
        let u=(i+43+(j%2)*4)%10;
        if(u!==0){
          let c=[0x544152,0x68505a,0x79615c,0x664d58][(j+floor((i+43+(j%2)*4)/10))%4];
          box(x+i,5*j,1,4,c);pt(x+i,5*j,mix(c,honey,.4))
        }
      }
    }
    oval(x,42,15,12,black);box(x-15,41,31,19,black);
    for(let i=0;i<11;i++){
      const a=PI*i/10,X=x+round(17*cos(a)),Y=43-round(14*sin(a));
      box(X-2,Y-2,5,5,ink);box(X-2,Y-2,4,4,i%2?0x987060:0x785967);
      box(X-2,Y-2,4,1,0xb48b77);box(X-1,Y+1,3,1,0xbd6141)
    }
    ledge(x-25,21,51);candle(x-16,20);bottle(x+17,19,0,8);
    // Helm over the chimney.
    for(let j=0;j<8;j++){
      let a=PI*j/4;line(x,12,x+10*sin(a),12+10*cos(a),0x47202a);
      line(x+1,12,x+1+10*sin(a),12+10*cos(a),0xb16a39);
      pt(x+1+10*sin(a),12+10*cos(a),0xffb454);
    }
    ring(x,12,8,8,ink);ring(x,12,7,7,honey);ring(x,12,6,6,0x8e4736);oval(x,12,3,3,ink);oval(x,12,2,2,honey);pt(x,12,brass);
    box(226,58,49,5,ink);box(227,57,47,3,0x8a5552);box(227,57,47,1,honey);
    for(let i=0;i<4;i++){
      let X=x-10+i*6;box(X,55,5,2,0xf96327);box(X+1,56,3,1,light);
    }
    for(let j=0;j<4;j++)for(let i=-11;i<=11;i++){
      let n=round((11-abs(i)*.60+rand(5)+3*sin(i*1.3+j))*(1-j*.235));
      for(let v=0;v<n;v++)pt(x+i+round(sin(v*.54)),54-v,[0xab2c26,0xf25416,0xffb431,0xffe575][j]);
    }
    for(let i=-1;i<=1;i++){let u=x-9+i;line(u,52,u+16,57,0x512432);line(u,57,u+16,51,0x8f3626)}
    for(let [u,v] of [[-9,43],[1,34],[0,38],[8,40],[-6,39]])pt(x+u,v,brass);
    glow(x,49,37,26,0xff5419,.57);glow(x,49,23,18,0xff9722,.68);
    // Hanging copper pans.
    for(let [u,v] of [[280,19],[287,27],[277,36]]){
      line(u,3,u,v,0x180f1c);
      oval(u,v,5,5,ink);oval(u,v,4,4,0x804331);ring(u,v,3,3,0xbd6633);pt(u-2,v-2,light);box(u-2,v+1,3,1,honey)
    }
  }
  function post(x){
    timber(x-5,0,11,64);box(x-6,8,13,3,ink);box(x-5,9,10,1,0x956154);
    for(let j=0;j<2;j++){box(x-6,50+j*7,13,5,ink);box(x-5,51+j*7,11,3,0x564050);box(x-5,51+j*7,8,1,0x8e6963);pt(x-3,52+j*7,brass)}
    for(let d of [-1,1]){
      for(let i=0;i<6;i++)line(x+4*d,i+10,x+15*d,i, [ink,deep,0x814334,0xaa563b,0x62303b,ink][i]);
      pt(x+6*d,11,honey)
    }
  }
  function stool(x,y,r=7){
    oval(x+2,y,r+2,3,ink,.74);
    for(let d of [-1,1]){
      box(x+d*4-1,y-9,4,9,ink);box(x+d*4,y-8,2,7,0xab5632);box(x+d*4,y-8,1,6,honey)
    }
    oval(x,y-7,r+1,4,ink);oval(x,y-8,r,4,0xb36439);oval(x,y-9,r,3,0xdb8848);oval(x,y-9,r-1,2,0x944237);
    box(x-r+2,y-10,r*2-4,1,0xbb5b33);
    for(let d of [-1,1]){pt(x+4*d,y-8,0xe09245);pt(x+3*d,y-5,0xffbc60)}
  }
  function table(x,y,k){
    oval(x+4,y+13,29,8,black,.6);
    for(let d of [-1,1]){
      let u=x+14*d;
      timber(u-3,y+1,7,14);box(u-4,y+12,9,3,ink);box(u-3,y+12,7,1,honey)
    }
    for(let j=3;j>=0;j--){
      oval(x,y+j,26,10,ink);oval(x,y+j,25,9,j===0?0xd68d4c:0x753a30)
    }
    for(let i=-8;i<=8;i++){
      const s=round(24*sqrt(1-(i/9)**2));
      box(x-s,y+i,2*s+1,1,i%4===0?0x8a3d34:i%4===1?0xe69547:0xbd6337);
      for(let u=0;u<4;u++)box(x-s+rand(2*s-4),y+i,1+rand(4),1,pick([0x743333,0xffc164]),.36)
    }
    for(let u=-20;u<=21;u+=8)pt(x+u,y+8-round(u*u*.009)+3,brass);
    box(x-7,y+9,14,1,honey);
    if(k===0){
      // Sailor's map, tiny islands and a winding route.
      box(x-11,y-5,18,10,oak);box(x-10,y-5,16,9,0xf3bf70);
      for(let d of [-1,1]){box(x-2+d*8,y-6,2,11,0xa76437);box(x-2+d*8,y-6,1,10,light)}
      for(let i=0;i<6;i++)pt(x-7+i*2,y-1+round(sin(i*1.4)),0x733336);
      box(x-6,y+1,4,2,0x9a8643);box(x-4,y+1,4,1,0x657346);
      line(x+1,y-4,x+3,y-2,0x9d3133);line(x+3,y-4,x+1,y-2,0x9d3133);
      mug(x+14,y);candle(x-17,y-1)
    }else if(k===1){
      // A speckled egg and its nest.
      oval(x,y,10,5,deep);oval(x,y,9,4,0x75402f);
      for(let i=0;i<29;i++){let a=rand(100)*PI/50;let u=x+round(8*cos(a)),v=y+round(3*sin(a));line(u,v,u+rand(5)-2,v-1,pick([0xfab654,0xc8743f,0xc78b4c]))}
      oval(x,y-4,5,6,ink);oval(x,y-6,4,5,ink);oval(x,y-5,4,5,0xd19951);oval(x-1,y-5,3,5,0xffdf95);
      box(x-3,y-6,2,3,0x43a493);box(x,y-3,3,2,0x2c9d92);box(x+1,y-8,2,2,0x2c9d92);
      box(x-2,y-9,2,2,cream);mug(x-17,y);bottle(x+16,y,0,9);
    }else{
      // Bound lacquered scrolls and an ink brush.
      box(x-10,y-3,17,7,deep);box(x-9,y-3,15,6,0xe6b668);
      for(let i=0;i<3;i++){box(x-7+i*3,y-2,1,3+rand(2),0x70513f)}
      for(let u of [-10,6]){box(x+u,y-5,3,10,ink);box(x+u,y-4,2,8,0xd95c35);box(x+u,y-4,1,8,0xffb65b)}
      box(x+11,y,4,3,deep);line(x+12,y,x+9,y-7,ink);line(x+12,y-2,x+10,y-7,light);
      candle(x+17,y-3);mug(x-17,y)
    }
  }
  // Oil lamps hang from the lower pillars. Tableware stays within the blocked cells.
  function wallLight(x,y){
    timber(x-3,y-11,8,25);
    box(x-5,y-8,11,17,ink);box(x-4,y-6,9,13,0x803833);
    box(x-5,y-7,11,1,0xad6947);box(x-2,y-10,5,3,ink);box(x-1,y-9,3,1,brass);
    box(x-3,y-5,7,11,0xe5702a);box(x-2,y-4,5,9,0xffbb48);
    box(x-1,y-3,3,7,0xffeb99);box(x-5,y+5,11,2,deep);box(x-5,y+5,11,1,0xb76d46);
    glow(x,y,42,33,0xf77325,.47);box(x-1,y-2,2,4,cream);pt(x,y-3,cream);
  }
  function trunk(x,y) {
    oval(x,y+2,13,4,black,.52);
    box(x-10,y-15,21,16,ink);box(x-9,y-14,19,14,0x813a35);
    for(let i=-8;i<9;i+=4){box(x+i,y-14,3,14,0xac5031);box(x+i,y-14,1,14,0xb8693e)}
    for(let i=-14;i<=-3;i+=4)box(x-9,y+i,19,1,0x703031);
    box(x-10,y-15,21,5,ink);box(x-9,y-14,19,3,0xc57a3c);box(x-9,y-14,19,1,0xe8a050);
    for(let d of [-1,1]){box(x+d*7-1,y-14,3,14,0x47273b);box(x+d*7,y-14,2,4,0x876266);pt(x+d*7,y-7,brass)}
    line(x-6,y-2,x+5,y-9,honey);line(x-5,y-2,x+6,y-9,0xac5835)
  }
  // Two low shipside rails define the entrance, with a single traversable sill.
  function rail(x,w){
    box(x,191,w,17,ink);planks(x+1,193,w-2,13,true);
    for(let i=6;i<w-3;i+=14)timber(x+i,190,5,17);
    ledge(x,192,w);box(x,204,w,4,ink);box(x,201,w,2,0x632d36)
  }
  buf.fill(ink);
  planks(0,0,W,60,true);planks(0,56,W,156);rug();
  box(0,52,W,8,ink);box(0,53,W,3,0x633539);box(0,54,W,1,honey);
  for(let y=0;y<17;y++)box(0,60+y,W,1,black,(17-y)/37);
  glow(48,52,62,81,0x4693b0,.34);glow(250,62,56,62,0xff6b22,.55);
  for(let i=0;i<38;i++)box(23+rand(53),59+rand(29),1+rand(5),1,0x88a9cf,.19);
  for(let x of [104,120,184,200])stool(x,78);
  harbor();hearth();for(let x of [5,89,215,299])post(x);
  ledge(0,-1,W);box(0,2,W,2,0x391f2e);box(0,4,W,1,ink);
  cabinet();for(let x of [89,215])lamp(x,32);
  barrel(15,68,9);rope(15,54);barrel(30,74,8);barrel(288,73,9);
  for(let [i,{x,y}] of guests.entries()){
    glow(x,y+4,47,38,0xfe9342,.38);
    oval(x,y-2,14,4,ink,.7);stool(x,y+2);
    layer=119;
    if(i===2)TavernTeacher(stamp,x,y);else person(x,y,i?'breeder':'sailor');
    layer=136;table(x,130,i);
    layer=150;stool(x-16,155);stool(x+16,155);
    layer=0;
  }
  // Stored provisions and a coil of mooring line. The front walkway is two tiles deep.
  layer=183;
  trunk(21,184);barrel(13,189,8);rope(12,174);
  barrel(287,175,10);barrel(274,189,9);barrel(292,189,8);
  layer=0;
  for(let x of [3,297]){
    timber(x-1,0,5,H);box(x-2,9,7,3,ink);box(x-2,119,7,3,ink);
    wallLight(x+(x<30?4:-4),131);
  }
  rail(0,140);rail(165,139);
  for(let d of [-1,1]){
    const x=152+d*16;
    layer=190;box(x-5,184,11,23,ink);timber(x-4,182,9,24);
    box(x-6,181,13,5,ink);box(x-5,182,11,2,0xc9864b);box(x-5,182,11,1,honey);
    candle(x,182);layer=0;
  }
  // Rubbed brass doorstep and an arrow worked into the runner.
  box(142,202,21,6,ink);box(142,202,21,1,0xfeb959);
  box(143,203,19,2,0x95705d);box(143,206,19,2,0x462035);
  for(let x of [144,149,155,160])pt(x,203,brass);
  for(const d of [-1,1])for(let t=0;t<6;t++){
    box(152+(5-t)*d,192+t,1,4,0x4f232f);
    box(152+(5-t)*d,192+t,1,2,t<3?0xffcd69:light)
  }
  const out=ctx.createImageData(W,H),front=ctx.createImageData(W,H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    let idx=x+y*W,i=idx*4,edge=min(x,W-x),k=max(0,1-edge/28)*.42+max(0,(y-159)/49)*.31+max(0,1-y/13)*.36;
    const c=mix(buf[idx],0x130f26,min(.82,k));
    out.data[i]=c>>16;out.data[i+1]=c>>8&255;out.data[i+2]=c&255;out.data[i+3]=255;
    if(depth[idx]){
      front.data[i]=out.data[i];front.data[i+1]=out.data[i+1];front.data[i+2]=out.data[i+2];front.data[i+3]=255;
    }
  }
  ctx.putImageData(out,0,0);
  if(room){
    const ca=document.createElement('canvas');ca.width=W;ca.height=H;
    ca.getContext('2d').putImageData(front,0,0);
    masks.set(room,ca)
  }
 }
 function foreground(c,room,x,y,ox=0,oy=0){
   const m=masks.get(room);if(!m)return;
   const u=x-ox,v=y-oy;
   // All opaque parts above the respective foot line. Do not mask the traveler in front.
   for(const [a,b,z] of [[94,117,119],[117,144,136],[144,157,150],[157,189,181]]){
     if(v<a||v>=z)continue;
     const top=Math.max(a,v-27),bottom=Math.min(b,v+1);
     if(top<bottom)c.drawImage(m,u-10,top,20,bottom-top,x-10,oy+top,20,bottom-top)
   }
 }
 return Object.freeze({draw,foreground,guests})
})();

/* 三日月亭 / クラシック
 * 旧版 TownArt と同じ16ドット格子。描画用の床と看板を実際の移動データから分離。
 * 前景の足元判定もクラシック独自の卓と腰掛けの高さで処理する。 */
window.ClassicTavern=(()=>{
 'use strict';
 const ink='#263641',navy='#1c2e3c',edge='#534442',wood='#795a49',board='#a57a51',
   tan='#c79868',rim='#e6c393',pale='#fae9b1',gold='#d9a557',cream='#f7d59b',
   granite='#4d6273',mortar='#394c60',stone='#677c86',slate='#879795',
   rust='#ad6251',brick='#c98061',sea='#316c82',foam='#a0bcb1';
 const portRooms=new WeakMap(),foregrounds=new WeakMap();
 function pen(c){
   function r(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
   function p(x,y,col){r(x,y,1,1,col)}
   function stamp(x,y,rows,pal){
     rows.forEach((s,i)=>{for(let j=0;j<s.length;j++){
       const col=pal[s[j]];if(col!==undefined)p(x+j,y+i,typeof col==='number'?'#'+col.toString(16).padStart(6,'0'):col)
     }})
   }
   function ticks(x,y,w,n,col){for(let a=0;a<n;a++)r(x+a*w,y,1,1,col)}
   function cross(x,y,col){r(x-1,y,3,1,col);r(x,y-1,1,3,col)}
   function beam(x,y,w,h){
     r(x,y,w,h,ink);r(x+1,y+1,w-2,h-2,wood);r(x+1,y+1,w-2,1,tan);
     if(h>4)r(x+1,y+2,w-2,1,board);
     for(let u=x+4;u<x+w-2;u+=16)p(u,y+2,edge)
   }
   function post(x,y,h){
     r(x,y,6,h,ink);r(x+1,y,4,h,wood);r(x+1,y,1,h,tan);r(x+3,y+2,1,h-4,board);
     for(const v of [y+1,y+h-4]){r(x-1,v,8,3,ink);r(x,v,6,2,stone);r(x,v,4,1,slate)}
   }
   function crescent(x,y){
     stamp(x-5,y-5,[
       '....yy.....','..yyp......','.yyp.......','.yp....p...','yyp...ppp..','yyp....p...',
       'yyyp......y','.yyyp....yy','.yyypppppy.','..yyyyyyy..','....ggg....'
     ],{p:pale,y:'#f1c875',g:gold})
   }
   function cup(x,y){
     stamp(x-3,y-6,['.pppp..','pppppp.','kgtykkk','kgtyk.k','kgtykkk','kggyk..','.kkk...'],{k:edge,t:cream,g:'#aa683c',y:gold,p:pale})
   }
   function bottle(x,y,t=0){
     const [d,m,l]=[['#294d52','#4e8580','#9ec8ad'],['#543c4d','#905367','#dc8d79'],['#423e46','#c58a48','#f7cd81'],[mortar,sea,foam]][t];
     stamp(x-2,y-7,['..g..','.ddd.','.dmd.','ddmdd','dlmmd','dgggd','dmmmd','.ddd.'],{g:rim,d,m,l})
   }
   function torch(x,y){
     stamp(x-4,y-7,[
       '...kkk...','..kyyyk..','.kgggggk.','..kkkkk..','.kgpppgk.','.kgpppgk.',
       '.kgyyygk.','.kgyyygk.','.kgooogk.','.kkkkkkk.','..kgggk..','...kkk...'
     ],{k:ink,p:pale,y:'#f8c767',g:'#bc8547',o:'#eb8f39'})
   }
   function barrel(x,y){
     stamp(x-7,y-14,[
       '...kkkkkkkkk...','.kkttrrrrrttkk.','kttrbwwwwwbbttk','ktttttttttttbwk','kttbbbbbbbbbbwk',
       'ksssssssssssssk','kdddddssssddddk','kwtrwbwbwbwbwwk','kwtrwbwbwbwbwwk','kwtrwbwbwbwbwwk',
       'ksssssssssssssk','kdddddssssddddk','kwtbwbwbwbwbwwk','.kwwbbbbbbwwwk.','..kkkkkkkkkkk..'
     ],{k:edge,w:wood,b:board,t:tan,r:rim,s:'#a4a48c',d:'#556568'})
   }
   return {r,p,stamp,ticks,cross,beam,post,crescent,cup,bottle,torch,barrel}
 }
 // Use the unmodified wharf and blue roof. Suppress the old bed sign on this view only.
 function portRoom(room){
   if(!portRooms.has(room))portRooms.set(room,{...room,props:room.props.filter(p=>p.kind!=='sign'||p.variant!=='inn')});
   return portRooms.get(room)
 }
 function harbor(c,room){
   TownArt.drawRoom(c,portRoom(room));
   const {r,p,stamp,ticks,barrel}=pen(c);
   // Moon in the dormer.
   stamp(224,33,['...kkk...','..knnnk..','.knnynnnk','knnypnnnk','knnypnpnk','knnyppynk','knnnyynnk','kkkkkkkkk'],
    {k:edge,n:'#324b61',p:pale,y:gold});
   // Red canvas over the left window, the same stripe width as the market stalls.
   r(214,47,23,2,edge);
   for(let i=0;i<5;i++){
     let x=214+4*i;
     for(let v=0;v<7;v++)r(x+2-Math.floor(v/3),48+v,4,1,i%2?(v===0?pale:'#e8bf8d'):(v===0?'#ef9773':rust));
     r(x,55,4,2,i%2?'#b98b67':'#87404a')
   }
   // A swinging tankard sign in the blue-and-gold frame used by the other shops.
   r(256,47,22,2,ink);r(257,47,19,1,wood);
   for(const x of [260,272])r(x,48,1,5,gold);
   r(257,51,19,18,ink);r(258,52,17,16,'#be9961');r(259,53,15,14,navy);
   r(260,54,13,12,'#405d67');ticks(258,52,16,2,pale);ticks(258,67,16,2,wood);
   stamp(261,54,['..pp.pp.....','.ppppppp....','ppppppppp...','.pyryyygkt..','.gyryyygk.g.','.gyrygygk.g.','.gyrygygktg.','.gyrygygk...','.gggggggk...','.tttttttk...','..kkkkkk....'],
     {p:'#fff4ce',k:edge,r:pale,y:gold,g:'#b86d3a',t:cream});
   barrel(221,77)
 }
 function interior(c,room){
   const {r,p,beam,post,crescent,bottle,cup,torch,barrel,cross,ticks,stamp}=pen(c);
   const floor=Array.from({length:13},(_,y)=>Array.from({length:19},(_,x)=>
     y===12&&x===9?'+':y<4||!x||x===18||y===12?'#':x>=7&&x<=11?'r':'.'));
   TownArt.drawRoom(c,{...room,key:'corridor',tiles:floor,ground:floor,props:[]});
   // Repeating broad floorboards. The carpet, wall blocks and exit are original town tiles.
   for(let side of [16,192])for(let j=0;j<16;j++){
     const y=64+j*8;
     r(side,y,96,8,['#97755b','#9f7b5c','#96745a','#a47d5d'][j%4]);r(side,y,96,1,'#b38e6a');r(side,y+7,96,1,'#785b4e');
     const offset=j%2===0?0:16;
     for(let u=side+offset;u<side+96;u+=32){
       r(u,y,1,7,'#7d5e4d');p(u+2,y+2,'#79604f');p(u+2,y+5,'#896955');
       if((j+(u>>4))%3===0){r(u+6,y+3,6,1,'#ad8662');r(u+9,y+4,4,1,'#8a6953')}
     }
   }
   for(const x of [16,287])r(x,64,1,128,edge);
   // Low beams tie the window, counter and hearth to the same masonry grid.
   beam(12,0,280,6);r(16,6,272,5,granite);r(16,6,272,1,mortar);r(16,7,272,1,stone);beam(12,55,280,8);
   r(16,63,272,2,edge);r(16,65,96,2,'#86674f');r(192,65,96,2,'#86674f');
   for(const x of [12,84,214,286])post(x,4,59);
   for(const x of [87,217]){r(x,4,1,20,ink);torch(x,27)}
   // Timber window with a little lighthouse and a late boat.
   r(19,10,63,43,ink);r(20,11,61,41,tan);r(21,12,59,39,edge);r(23,13,55,37,'#324b61');
   r(23,24,55,7,'#49647b');r(23,31,55,4,'#6c9091');
   r(23,35,55,15,sea);r(23,35,55,1,foam);
   crescent(35,21);cross(28,18,pale);p(44,15,pale);p(42,23,cream);p(55,19,pale);p(72,23,cream);
   for(const [x,y,w] of [[26,38,4],[33,37,6],[35,42,4],[61,39,6],[63,44,3],[64,47,5],[33,47,3],[41,45,3],[56,42,3],[70,41,5],[26,46,3],[52,48,4]]){
     r(x,y,w,1,(x<=39||x>60&&x<70)?cream:foam)
   }
   r(56,35,22,2,navy);r(59,33,19,2,'#365d60');r(68,31,10,3,navy);
   stamp(59,16,['....k....','...krk...','..krrrk..','.kkkkkkk.','..kpyyk..','..kyypk..','.kkkkkkk.','...ppp...','...rrr...','...rrr...','..ppppp..','..ppkpp..','..ppppp..','..rrrrr..','..rrrrr..','.ppppppp.','.pppkppp.','kpppkpppk'],
    {k:navy,r:rust,p:'#ebd9ae',y:'#ffd465'});
   r(38,30,1,12,ink);
   for(let i=0;i<6;i++)r(39,33+i,i+1,1,i%2?cream:pale);
   r(32,40,14,1,ink);r(34,41,10,1,wood);r(35,42,8,1,ink);
   for(const x of [22,48,77]){r(x,12,3,39,edge);r(x+1,12,1,39,tan)}
   r(21,27,59,2,edge);r(21,27,59,1,tan);beam(18,50,65,5);
   // Bottle racks and crest.
   r(92,6,120,44,ink);
   for(let x of [94,172]){
     r(x,8,38,36,wood);
     for(let n=0;n<3;n++){
       r(x+1,9+n*12,36,10,edge);
       for(let j=0;j<5;j++)if((n+j+(x>150?2:0))%5!==1)bottle(x+5+j*7,18+n*12,(j+n+(x>150?3:0))%4);
       r(x,19+n*12,38,2,board);r(x,19+n*12,38,1,rim)
     }
   }
   for(let x of [92,130,168,206])post(x,5,41);
   r(136,6,32,38,'#405e6b');r(138,6,28,38,navy);r(139,6,26,37,'#365365');
   r(142,6,1,29,gold);r(161,6,1,29,gold);crescent(152,16);
   cross(146,20,pale);cross(158,12,pale);p(156,21,rim);
   // Tavern keeper and bar.
   PeopleArt.drawNPC(c,{role:'innkeeper',dir:'down'},152,50);
   r(96,42,112,22,ink);r(97,44,110,18,wood);
   for(let j=0;j<7;j++){
     const x=97+j*16;
     r(x,51,14,10,edge);r(x+1,52,12,7,board);r(x+2,53,10,5,wood);p(x+6,55,tan)
   }
   beam(95,60,114,4);beam(94,41,116,10);r(96,43,112,4,tan);r(96,43,112,1,rim);r(96,46,112,1,board);
   for(let x of [99,114,128,145,162,181,196])p(x,44,wood);
   bottle(103,45,0);bottle(110,45,1);cup(123,46);cup(179,46);bottle(201,45,2);
   // A compact stone hearth with a brass ship's wheel and two copper pans.
   r(228,5,44,56,ink);r(229,6,42,54,stone);
   for(let y=6;y<55;y+=6){
     r(229,y,42,1,slate);r(229,y+5,42,1,granite);
     for(let u=229+(y%12?0:7);u<270;u+=14)r(u,y,1,5,mortar)
   }
   r(234,33,32,27,mortar);r(236,31,28,28,ink);r(239,29,22,29,ink);
   r(240,32,20,26,navy);r(238,35,24,23,navy);
   beam(224,23,52,6);beam(226,58,48,5);
   for(const [x,y] of [[250,14],[279,15],[280,29]]){
     const helm=x===250;
     if(!helm)r(x,5,1,y-5,ink);
     const dim=helm?6:4;
     for(let j=-dim;j<=dim;j++){
       const w=Math.floor(Math.sqrt(dim*dim-j*j)+.43);
       r(x-w,y+j,2*w+1,1,edge);
       if(w>1)r(x-w+1,y+j,2*w-1,1,helm?board:brick);
       if(w>2&&helm)r(x-w+2,y+j,2*w-3,1,granite)
     }
     if(helm){
       for(let i=-7;i<=7;i++){
         p(x+i,y,gold);p(x,y+i,gold);
         if(Math.abs(i)<6){p(x+i,y+i,gold);p(x-i,y+i,gold)}
       }
       r(x-1,y-1,3,3,cream);p(x,y,wood)
     }else r(x-2,y-2,3,1,cream)
   }
   bottle(266,22,0);torch(233,18);
   stamp(240,38,['.............o......','............oo......','.........r..o.......','.........rr.o..o....','....o....rroo.......','....o...royyo...r...','...or...royyr...r...','...or..royyyor.rro..','..royorroypyooroyr..','..royoooyppyooyyyr..','..royyyypppyoyyyor..','.rooyypypppyppyyyor.','.royypppppppppyyyor.','.royyppppppppppyyor.','..royyyyyyyyyyyyor..','...roooooooooooor...'],
     {r:'#b54e3c',o:'#ed803d',y:'#ffc359',p:pale});
   r(239,54,22,3,edge);r(240,54,20,1,board);r(241,55,4,1,tan);r(256,56,4,1,rust);
   for(const x of [8,295])for(let y of [85,165])torch(x,y);
   barrel(24,70);barrel(38,77);barrel(282,75);
   // A small coil of mooring rope rests on the cask beneath the window.
   stamp(17,51,['..bbbbbbbbb...','.byyppppygyb..','bypbbbbbbbyyb.','bgbbbbbbbbyyb.','.byypyyyggbyb.','bggyyggggbbyb.','.byygggggb.by.','..bbbbbbb..by.','............yb','............bg'],{b:edge,g:board,p:cream,y:gold});
   // Seats at the counter. Leave a three-square opening in front of the keeper.
   function stool(t,x,y){
     t.r(x-6,y-3,13,3,edge);t.r(x-5,y-8,3,8,ink);t.r(x+3,y-8,3,8,ink);
     t.r(x-4,y-4,1,3,board);t.r(x+4,y-4,1,3,board);
     t.r(x-6,y-11,13,7,ink);t.r(x-5,y-10,11,5,wood);t.r(x-5,y-10,11,1,rim);
     t.r(x-5,y-9,11,3,tan);t.r(x-3,y-8,6,1,board)
   }
   for(let x of [104,120,184,200])stool(pen(c),x,78);
   // Independent transparent layers preserve feet and heads as the hero walks by.
   const front=[];
   function group(feet,draw){
     const cv=document.createElement('canvas');cv.width=304;cv.height=208;
     const g=cv.getContext('2d');g.imageSmoothingEnabled=false;
     draw(g,pen(g));c.drawImage(cv,0,0);front.push({feet,cv})
   }
   group(119,(g,t)=>{
     for(let i=0;i<3;i++){
       const x=56+96*i;
       stool(t,x,124);
       if(i===2)TavernTeacher(t.stamp,x,122);
       else PeopleArt.drawNPC(g,{role:i?'breeder':'sailor',dir:'down'},x,122)
     }
   });
   group(137,(g,t)=>{
     for(let i=0;i<3;i++){
       const x=56+96*i,y=127;
       t.r(x-21,y+10,43,3,'#674e49');
       for(const u of [x-19,x+16]){
         t.r(u,y+2,4,12,ink);t.r(u+1,y+3,2,9,wood);t.p(u+1,y+11,tan)
       }
       t.r(x-23,y-8,46,15,ink);t.r(x-22,y-7,44,13,wood);t.r(x-22,y-7,44,9,tan);
       t.r(x-22,y-7,44,1,rim);t.r(x-22,y-3,44,1,board);t.r(x-22,y+1,44,1,board);
       t.r(x-22,y+2,44,1,rim);t.r(x-21,y+4,42,1,board);
       t.ticks(x-20,y+4,13,4,gold);
       if(i===0){
         t.bottle(x-16,y,0);t.cup(x+15,y);
         t.r(x-9,y-6,17,9,edge);t.r(x-10,y-7,17,9,'#edd6a6');
         t.r(x-10,y-7,17,1,pale);t.r(x-9,y-6,1,8,cream);
         t.r(x-7,y-2,4,2,'#91a581');t.r(x+1,y-5,5,2,'#91a581');
         t.p(x-4,y-3,wood);t.p(x-2,y-4,wood);t.p(x,y-2,wood);t.cross(x+3,y-1,rust)
       }else if(i===1){
         t.cup(x-15,y);t.bottle(x+16,y,3);
         t.stamp(x-6,y-10,['.....kkk.....','....kpppk....','...kppppyk...','..kpppggpyk..','..kpppggpyk..','.kpppppppyyk.','.kpggppppyyk.','.kpggpppgyyk.','.kppppgggtyk.','..kyppyyytk..','..ktyyyyytk..','..bktttttkkb.'],{k:ink,p:pale,y:cream,g:'#4a9386',b:wood,t:gold});
         t.r(x-8,y,17,3,edge);t.r(x-7,y,15,3,board);t.r(x-6,y+3,13,1,edge);
         t.ticks(x-7,y,3,5,cream);t.ticks(x-6,y+1,3,5,tan);t.ticks(x-5,y+2,3,4,wood);
         t.r(x-5,y-1,11,1,wood);t.r(x-2,y-1,5,1,gold);
       }else{
         t.cup(x-16,y);t.r(x-9,y-5,19,7,wood);t.r(x-8,y-6,17,7,cream);
         t.r(x-6,y-5,11,1,pale);t.ticks(x-5,y-3,3,4,wood);t.ticks(x-5,y-2,3,3,wood);
         for(let u of [x-10,x+7]){t.r(u,y-8,4,10,edge);t.r(u+1,y-7,2,8,rust);t.r(u+1,y-6,2,2,cream)}
         t.r(x+14,y-4,5,5,ink);
         for(let j=0;j<7;j++){t.p(x+16+(j>>1),y-4-j,edge);t.p(x+17+(j>>1),y-4-j,pale)}
       }
     }
   });
   group(151,(_,t)=>{for(let x of [40,72,136,168,232,264])stool(t,x,155)});
   group(179,(_,t)=>{t.barrel(280,174)});
   group(190,(_,t)=>{
     t.barrel(278,189);t.barrel(292,189);
     t.r(16,174,16,16,ink);t.r(17,175,14,14,wood);
     for(let u=18;u<31;u+=4)t.r(u,176,1,12,board);
     t.r(17,175,14,2,tan);t.r(17,188,14,1,tan);
     for(let i=0;i<10;i++)t.r(19+i,186-i,2,2,tan);
     t.p(19,187,edge);t.p(29,177,edge);
     for(const x of [136,168]){
       t.r(x-4,185,9,7,ink);t.r(x-3,185,7,6,wood);t.r(x-3,185,7,1,rim);t.torch(x,180)
     }
   });
   foregrounds.set(room,front)
 }
 function drawRoom(c,room,level){
   if(room.key==='harbor')return harbor(c,room);
   if(room.key!=='tavern')return TownArt.drawRoom(c,room,level);
   c.save();c.imageSmoothingEnabled=false;interior(c,room);c.restore()
 }
 function drawForeground(c,room,x,y,ox=0,oy=0){
   if(room.key!=='tavern')return TownArt.drawForeground(c,room.key==='harbor'?portRoom(room):room,x,y,ox,oy);
   for(const layer of foregrounds.get(room)||[]){
     const v=y-oy;
     if(v>=layer.feet||v<layer.feet-30)continue;
     c.drawImage(layer.cv,x-ox-11,v-27,22,29,x-11,y-27,22,29)
   }
 }
 return Object.freeze({drawRoom,drawForeground})
})();

/* 星脈の継ぎ手Ⅱ　街マップ試作 05
 * TownArt-compatible painting interface. Existing FixedMaps and actor positions
 * stay authoritative. Use only on the original 19 by 13 town layouts.
 */
window.RMTown=(()=>{
  'use strict';
  const renderers=Object.freeze({
    square:RMLuno,harbor:RMTavernPort,tavern:TavernRoom,shops:RMShops,gate:RMGate,
    hall:RMCastle,corridor:RMCastle,throne:RMCastle,
    trail:RMTrail,arenaExterior:RMArena,arenaInterior:RMArena,arenaFloor:RMArena,
    trainingCourt:RMTrail
  });
  const backdrop=new WeakMap();
  function drawRoom(ctx,room) {
    if(!Object.hasOwn(renderers,room.key)||room.w!==19||room.h!==13){
      return TownArt.drawRoom(ctx,room);
    }
    ctx.save();
    try {ctx.imageSmoothingEnabled=false;renderers[room.key].draw(ctx,room)}
    finally {ctx.restore()}
    backdrop.set(room,ctx.canvas);
  }
  // Only the parts of a high prop that project above a walkable row need
  // repainting. Crop to the individual actor; never mask an entire passage.
  const rims={
    gate:[[152,19,13,20,63,.29],[56,91,12,5,114],[248,91,12,5,114]],
    square:[[248,124,12,4,145],[104,128,4,2,146]],
    shops:[[72,129,10,5,152],[232,121,6,10,153]],
    trainingCourt:[[120,48,12,4,65]],
    arenaExterior:[[56,125,10,4,151],[248,125,10,4,151]],
    trail:[[56,28,10,4,46],[248,28,10,4,46],[248,92,10,4,110],[216,140,10,4,160],[72,76,10,4,95]]
  };
  function drawForeground(c,room,feetX,feetY,originX=0,originY=0){
    if(room.key==="tavern")return TavernRoom.foreground(c,room,feetX,feetY,originX,originY);
    if(!Object.hasOwn(renderers,room.key)||room.w!==19||room.h!==13){
      return TownArt.drawForeground(c,room,feetX,feetY,originX,originY);
    }
    const img=backdrop.get(room),boxes=rims[room.key];
    if(!img||!boxes||img===c.canvas)return;
    const px=feetX-originX,py=feetY-originY;
    for(const [x,y,rx,h,limit,alpha=1] of boxes){
      if(py<y||py>limit||px<x-rx-8||px>x+rx+8)continue;
      const a=Math.max(px-9,x-rx),b=Math.min(px+9,x+rx+1);
      const u=Math.max(py-23,y),v=Math.min(py+1,y+h);
      if(b>a&&v>u){
        c.save();c.globalAlpha*=alpha;
        c.drawImage(img,a,u,b-a,v-u,a+originX,u+originY,b-a,v-u);
        c.restore();
      }
    }
  }
  return Object.freeze({drawRoom,drawForeground})
})();

/* 三日月亭だけを追加する。入口 inn と既存の12区画のIDを維持。
 * 本編の FixedMaps、Exploration や復元処理にパッチを当てない。 */
window.TavernFacility=(()=>{
 'use strict';
 const arrival=Object.freeze({x:9,y:11,dir:'up'}),landing=Object.freeze({x:15,y:5,dir:'down'});
 const seats=['rumorSailor','rumorBreeder','rumorTeacher','tavernHost'];
 const landmarks=[
  {id:seats[0],x:56,y:114,stand:[3,9,'up']},
  {id:seats[1],x:152,y:114,stand:[9,9,'up']},
  {id:seats[2],x:248,y:114,stand:[15,9,'up']},
  {id:seats[3],x:152,y:43,stand:[9,4,'up']},
  {id:'bayWindow',x:50,y:32,stand:[3,4,'up']},
  {id:'hearth',x:249,y:43,stand:[15,4,'up']}
 ];
 function build(id){
   const tiles=Array.from({length:13},(_,y)=>Array.from({length:19},(_,x)=>x<1||x>17||y<4||y===12?'#':'.'));
   const room={id,key:'tavern',gx:0,gy:2,w:19,h:13,fixed:true,name:'三日月亭',region:'灯台街ルノ',theme:'tavern',
     seed:321346696,exits:{},npcs:[],props:[],interactions:[],tiles};
   function point(name,x,y,mode='face'){
     room.interactions.push({id:name,eventId:name,x,y,mode});
     if(mode==='face')tiles[y][x]='B'
   }
   for(const x of [1,2,6,7,11,12,17])tiles[4][x]='B';
   for(const [x,y] of [[1,11],[17,10],[17,11]])tiles[y][x]='B';
   for(const x of [7,8,9,10,11])point(seats[3],x,3);
   for(const x of [6,7,11,12])point(seats[3],x,4);
   for(const x of [2,3,4])point('bayWindow',x,3);
   for(const x of [14,15,16])point('hearth',x,3);
   for(let i=0;i<3;i++){
     const x=3+6*i;
     point(seats[i],x,7);
     for(const u of [x-1,x,x+1])point(seats[i],u,8);
     for(const u of [x-1,x+1])point(seats[i],u,9);
   }
   tiles[12][9]='.';point('tavernOut',9,12,'step');room.ground=tiles.map(r=>r.slice());
   return room;
 }
 function attach(floor){
   if(floor.byKey.tavern!=null)return floor.rooms[floor.byKey.tavern];
   const room=build(floor.rooms.length);
   floor.byKey.tavern=room.id;floor.rooms.push(room);
   return room
 }
 function hit(u,v){
   if(v>=179&&Math.abs(u-152)<20)return 'tavernOut';
   if(v<65){
     if(u>=93&&u<=211)return seats[3];
     if(u>=12&&u<=83&&v<55)return 'bayWindow';
     if(u>=223&&u<=278)return 'hearth'
   }
   for(let i=0;i<3;i++){
     const d=Math.abs(u-landmarks[i].x);
     if((d<=17&&v>=80&&v<122)||(d<=26&&v>=118&&v<144))return seats[i]
   }
   return null
 }
 function transport(g,inside){
   const room=g.floor.rooms[g.floor.byKey[inside?'tavern':'harbor']];
   const pos=inside?arrival:landing;
   if(!room||!g.isWalkable(room,pos.x,pos.y))return false;
   g.finishScript(false);g.clearInput();g.motion=null;g.stride=0;
   g.roomId=room.id;g.player={...pos};g.visited.add(room.id);return true
 }
 return Object.freeze({arrival,landing,seats,landmarks,build,attach,hit,transport});
})();

window.MoonInn=(()=>{
 const cast=[{"id": "01_captain", "name": "酔いどれ船長", "palette": {"k": 2238258, "E": 16577238, "W": 14802640, "V": 10925501, "y": 15716477, "T": 15577678, "B": 4214129, "C": 6650011, "A": 3158863, "H": 13788995, "F": 12012341, "S": 8864819, "f": 15579530, "w": 16768171, "J": 15634003, "e": 2700353, "u": 15961205, "r": 13332054, "z": 16574894, "c": 11302479, "b": 8410177, "o": 9924675, "d": 5712442, "j": 8674112, "t": 12290895, "U": 10961982, "s": 12551263, "D": 8468025, "a": 4535360, "p": 4275785, "v": 6711936}, "seat": {"x": 0, "y": 27, "rows": ["......................", "................kkkkk.", "...............kEEEWWk", "........kkkkk.kEEVWEEk", ".......kyyyyTkkWVWkkk.", "......kyTBCBBTkVkk....", ".....kyBCBBBAATkk.....", "...kkyBBBBAAAAAyykkk..", ".kkyyyBAAkkkkkAABAyTk.", ".kBAAAkkkHHFFSkkAAAk..", "..kkkkVWWfffwffVkkk...", ".....kVHFwffwwfFHJk...", "..kkkkwfeewwwweefwk...", ".kEEEkkuuuwrrwuuwfk...", "kEEWEEkHfwWWWwffHHk...", "kzcbWokHHkeddekHJk....", "kTjcjtkFJHkUrkHkkTk...", "kTjcjokfwHHJHHHkyTyyk.", "kTcjookfsDFHHFSkBBTBk.", ".kTyTkkWDrkDDkBkABBk..", "...kkByBWEDDEWBykTyTk.", "...kBAAABBBBBBAkfwwk..", "...kTyBTyyyTaaBkfsk...", "....kykpTaaTkpvkfk....", ".....kbppkkkkppbk.....", "...ktoook....koootk...", "...kkkkkk....kkkkkk..."]}}, {"id": "02_sage", "name": "謎の老人", "palette": {"k": 2238258, "C": 5276794, "B": 3367517, "A": 2639434, "L": 14006134, "V": 10925501, "f": 15579530, "W": 14802640, "E": 16577238, "w": 16768171, "s": 12551263, "e": 2700353, "i": 5469303, "c": 11302479, "t": 12290895, "b": 8410177, "F": 12169127, "j": 8674112, "a": 4535360, "v": 6711936, "G": 9933390, "H": 5527348, "n": 11958084, "y": 15716477, "l": 6705989, "p": 4275785, "o": 9924675}, "seat": {"x": 22, "y": 27, "rows": ["......................", "......................", "..........kkkk........", "........kkCCCCkk......", ".......kCCCCBBCBk.....", "......kCCCBBAAABCk....", ".....kCCBBBAkkkABk....", "....kCCBBBBAk..kkk....", "...kCCBLLLLBBk........", "...kCBLLAkkALLBk......", "...kBLAVVfffVVLBk.....", "...kLAWEEwfWEEVALk....", "...kAksfeewwweefkAk...", "..kkkkwfiwfwwiwfkABk..", ".kctcbkwwFsfFwwfkABk..", "ktjkajkWEEFWEEWFAABk..", "kbkkjbkWFvFWEEWFBAk...", ".kkjbkVEEEWEFVFAAkkk..", "..kckBAAFWEEWFAAABBAk.", "..ktfwkABFWEFkjkABBkk.", "..kfffkBGkFWFkHbkctjk.", "..kssfkBGHkFkGHkntttjk", "..kckBGBGHAkAGHbjtjbjk", "..kjkBvppkkkvppkjybcck", "..kckbppk...kppbkjjbk.", "..kjktoook..koootkkk..", "..kkkkkkkk..kkkkkkk..."]}}, {"id": "03_whelp", "name": "魔物フードの子", "palette": {"k": 2238258, "z": 16574894, "y": 15716477, "T": 16090940, "C": 10730590, "D": 13622139, "A": 4150842, "B": 7508806, "W": 14802640, "E": 16577238, "J": 7883053, "H": 11168072, "w": 16768171, "n": 11958084, "f": 15579530, "e": 2700353, "i": 5469303, "u": 15961205, "M": 6568266, "P": 8798506, "Q": 14178350, "p": 4275785, "s": 12551263, "j": 8674112, "c": 11302479, "t": 12290895, "o": 9924675}, "seat": {"x": 44, "y": 27, "rows": ["......................", "......................", "......................", "......................", "......................", "....kk..........kk....", "...kzzk........kzyk...", "...kzyk..kkkk..kTyk...", "...kyTk.kCDCCk.kTTk...", "....kTyACCBCCBAyTk....", "....kBkBCCCCBBkCBBk...", "...kBCkBBkBkBBkBBkCBk.", "...kBBABBAAAABABBkBk..", "...kBBkWEJHHJEWkABkk..", "...kAkJwEHJHJEnJkAkBAk", "...kAkffffHJfffwkAABk.", "...kBAkweewwweefkBAk..", "....kAfwiwwfwiwfABk...", "....kAfuwwMMwwufAk....", ".....kAAfwwwwffAk.....", "....kBCkPQTQQQQPkCBk..", "...kCBBkBPQQQQPBkABAk.", "...kCBfwkjkkkjkfwBCk..", "....kBsfkppkkppkfsBkCk", ".....kkoook..koookkCBk", ".....kctok....kotckBk.", ".....kkkkk....kkkkkk.."]}}, {"id": "04_wisp", "name": "幽霊の少女", "palette": {"k": 2570065, "Y": 15124988, "Q": 11638746, "H": 16378111, "P": 8675736, "D": 9953754, "C": 7913159, "L": 11595489, "B": 5082019, "T": 14285567, "f": 11000300, "w": 14612220, "s": 8562897, "e": 2700353, "A": 3693689, "i": 5469303, "u": 12699116, "G": 9278656, "F": 12110316, "W": 14740479}, "seat": {"x": 66, "y": 27, "rows": ["......................", ".....kkk.....kkk......", "....kYYQkk.kkYYQk.....", "....kYHQYYkQYHQYk.....", "....kQYPPQYQPPYQk.....", "....kPQQYkkYYYQkk.....", "....kYQkkDDCkkPk......", "...kQQkDDDDDDCCkk.....", "..kYYkCDLDCBDLDDCk....", "..kQkCDDCDBBDCDDDCk...", "...kBCBBCTTTTBBCCBk...", "..kBCDCTTfwTTfsTBBk...", "..kCDCTweewwweewBAk...", ".kCDBAkwifwwfiwfABAk..", "kkCBBAkfuwwwwufkACBk..", "kCDACBkfwwGGwwkABCCk..", "kDBkCBkkfwwwfkABkBDCk.", "kCBkkBCkkBFTFAkkBkBCk.", "kABkkCDkGWTFWWGkkkCDCk", ".kBBkCBkHFAGAFHkAkACDk", "..kCCkAGHHGFGHHGAkkDCk", "..kDBkWFWHHTHHWFFkDCBk", ".kCDkkGFFTGAFGTFFkCBk.", ".kCBkkFGFWFFFFGFGkkk..", ".kBk.kGGFCDLLDFCkk....", "..kk..kkkBCDDDDDBkk...", ".........kkkkkCDDBk..."]}}, {"id": "05_incognito", "name": "お忍びのリーヴェ", "palette": {"k": 2238258, "E": 16577238, "H": 14735037, "J": 10592419, "N": 6447986, "f": 15579530, "w": 16768171, "s": 12551263, "e": 2700353, "i": 5469303, "C": 11165801, "W": 14802640, "D": 10307414, "A": 4732239, "B": 7945816, "T": 15449184, "y": 15716477, "L": 12379798, "G": 6665353, "g": 2978655, "V": 10925501, "l": 6705989, "p": 4275785, "c": 11302479, "t": 12290895, "o": 9924675, "b": 8410177}, "seat": {"x": 88, "y": 27, "rows": ["......................", "......................", "......................", ".........kkkk.........", "......kkkEHHHkk.......", ".....kEHHEHEHJHkk.....", "....kEHHJJHEHHHHJk....", "...kHJJNNJHJJHEHHk....", "..kHJNJJHHNffJJHHJk...", "...kJJHHJNfwwwfNNJk...", "..kHHHJJffwwwffJNNk...", "...kkNNfswwwfwwwsNk...", ".....kfweewwweefwk....", ".....kfwiwfwwiwfwk....", "....kkJwwwsfwwJkk.....", "..kCCkNHHHWHHJNkCCk...", "..kDCCkJJHHHJJkDCDk...", "..kABBDkkJHHkkBBBBAk..", ".kCDAABBBABBTyTCCDDk..", ".kDDCCADDDTAyLGgTBBDk.", "..kBBDDCCyBATgggTBABk.", "..kAABBByAAAkTTTkBABk.", ".kABBEWWAWTTTAWEWkABk.", ".kABTkEEpkkkkpVEkkABk.", ".kBTklppkTTTTkppbkABk.", ".kkktoook....koootkkk.", "....kkkkk....kkkkk...."]}}, {"id": "06_stranger", "name": "謎の魔族", "palette": {"k": 2170418, "H": 14986683, "P": 11041169, "C": 7883128, "T": 14656079, "y": 15716477, "B": 5780836, "M": 7684967, "A": 3614020, "N": 4794709, "J": 3678268, "f": 13411009, "w": 15255519, "e": 4206669, "L": 16239838, "i": 8939945, "z": 16574894, "r": 14439265, "m": 6899283, "R": 10171208, "d": 6235711, "E": 16577238, "D": 9984394, "W": 14802640, "p": 4275785, "l": 6705989, "c": 11302479, "t": 12290895, "o": 9924675, "b": 8410177}, "seat": {"x": 110, "y": 27, "rows": ["......................", ".....kk........kk.....", "....kHk........kHk....", "...kHPk........kPHk...", "..kHPk...kkk....kPHk..", "..kHPk.kkCCCkk.kPPPk..", ".kTyPkkCCCBBBBkkPyTk..", ".kPMykCCBBBAABByTMk...", "..kkNBCBBAABCBBNkk....", "...kCBBBAABCCJABBCkk..", ".kkCBBBAABBBfwNNAABk..", ".kBBBAABBBBwwwfNNBBk..", "..kAABBBCBkwweewkLLk..", ".kBBBBCBAkwwwiwfkPPk..", "..kBBBBAkwwwwwfkzykk..", "kkrkABkfwwmmwwfkkykkk.", "kRrrkAkkfwwffkRrkykRk.", ".kRRrkRdkkfkkRrrkRkk..", "..kkBRRdEEyEdRRBBkk...", "..kACDBAddrrdABBBAk...", "..kBBAkAWWWdkAkABAk...", ".kCBCBApyyTTypkABABk..", ".kBABfwkkppkkwfBBAAk..", "kCBBAkppkkkkppkBABCk..", "kDBBklppkLLkppbkABDk..", ".kBktoook...koootkB...", "..kkkkkkk...kkkkkk...."]}}];
 const opening=[
    {key:'lantern',lines:[
      'こないだ、[苔灯りの坑道]でな。足元の明かりが、ひょいと逃げたんだ。追いかけてみたら、[宵茸メメノ]の笠だったよ。',
      '[若葉球ポポロ]の相方を探してるの？　うちの子、夜になるとね、いつも同じ場所で眠るんだ。[笠の光るキノコ]の隣でね。',
      'ひとりずつ手当てしてたら、朝になっちまうぞ。[泉の手当て]に計[17 SP]。「泉の輪」で皆をまとめて癒やせるぞ。'
    ]},
    {key:'tide',lines:[
      '[水鏡の空洞]で、水切り石を投げたら向こうから跳ね返ってきてな。よく見たら、[潮跳ねナナク]が水面を跳んでやがった。',
      '[羽雫リュネ]が水面すれすれを飛ぶときは、下も見てごらん。[波を跳ねる魔物]と息がぴったり。あの二匹なら、いい親になりそうだね。',
      '手数の多い相手は、凍らせてみるのも手だ。[潮脈術]に計[22 SP]で「氷晶の鎖」。ただし、凍るかどうかは相手次第だぞ。'
    ]},
    {key:'embers',lines:[
      '[熾火の裂け目]なら、浅いところでも[熾角トルガ]に会えるぜ。あの角、暗がりじゃ船の舳先に灯した火みたいに見えるんだ。',
      '[燈狐コハク]の相方かい？　この前、[燃える角の竜]と並んで昼寝してたよ。こっちは干し草に火が移りゃしないか、ひやひやさ。',
      '同じ「弧を描く牙」でも、[牙の型なら21 SP]、[炎獣の牙なら12 SP]。群れをまとめて相手にしたいなら、覚える早さも比べてみな。'
    ]},
    {key:'iron',lines:[
      '[鉄根の迷路]の奥で、ぱちっと火花が散ったんだ。次の瞬間、[琥雷イグノ]が足の間をすり抜けてったよ。',
      '[鉄殻カチリ]って、あの殻で案外おてんばなんだよ。[琥珀色の雷をまとって走る子]と並べるとね、どこまでも追いかけてくの。',
      '大技が来るって時は、みんなを守りたいよな。[守りの型]に計[19 SP]で「結晶障壁」だ。二ターン、味方全員の受ける傷が浅くなる。'
    ]},
    {key:'stars',lines:[
      '[灰帆の隠れ道]の奥で、星が一つ、こっちを見てたんだ。酔ってたんじゃねえぞ。[星見ネブラ]と目が合ったんだよ。',
      '[綿灯ミノラ]が眠れない晩は、[星を見上げる一つ目]を呼んでくるんだ。二匹でちょこんと座ってさ。あの子たちの仔、見てみたいねえ。',
      '結界が邪魔か？　[星巡の旅路]に計[32 SP]で「破魔の灯火」を覚える。命中すれば、相手の結界を消してから光を叩き込めるぞ。'
    ]},
    {key:'spring',lines:[
      '潜ってて[回復の泉]に出くわしたら、使いどころは考えな。[一度]汲んだら光が消えちまう。倒れた仲間まで起こせる水でもねえ。',
      '[水貝シェリオ]に合う子？　貝殻の上に、ぽんと水しぶきが落ちると嬉しそうにするよ。[波を跳ねる子]と組ませたらどうかな。',
      '毒も守りの弱りもまとめて治したい？　[泉の手当て]に計[55 SP]で「繕いの小光」だ。ひとりの傷も一緒に癒やせるぞ。'
    ]}
  ];
   const extra=[
 '嵐の日は船を出さねえ。……晴れた日は？　そりゃ、ここで一杯やってから考えるさ。',
 '同じ技でも、別の道を通ればもっと早く覚えられることがある。師範の話をよく聞きなされ。',
 'この耳、縫ってもらったの。牧場でね、仲間に入れてもらえるかなって。',
 'あそこの窓から、灯台の灯が見えるでしょう。あの光が消えないうちは、迷わず帰れるの。',
 '今日はただの旅人です。……ふふ、そんなにかしこまっては、お忍びの意味がありません。',
 'あの船長、魔族と飲み比べた話をしていたか？　……勝ったほうは俺だ。'
 ];
 const owner=()=>window.SeimyakuSession?.story;
 const renderer=()=>owner()?.townArt==='classic'?ClassicTavern:RMTown;
 function visitor(s){
   const t=s?.tavernTrip||0;
   if(t%3!==1)return null;
   const i=Math.floor(t/3)%(s.mineCleared?6:3);
   return {i,x:t%2?6:12};
 }
 function drawRoom(c,r,n){
   if(RoyalLibrary.inside(r))return RoyalLibrary.paint(c,r);
   renderer().drawRoom(c,r,n);
   if(r.key==='square')BookshopUI.sign(c,owner()?.townArt==='classic');
   if(r.key==='hall')RoyalLibrary.arch(c,r);
   const guest=r.key==='tavern'&&visitor(owner());
   if(!guest)return;
   const {palette,seat}=cast[guest.i];
   c.save();
   seat.rows.forEach((line,y)=>[...line].forEach((k,x)=>{
     if(k!=='.'){c.fillStyle='#'+palette[k].toString(16).padStart(6,'0');c.fillRect(guest.x*16-3+x,52+y,1,1)}
   }));
   c.restore();
 }
 function talk(s,event){
   const t=s.tavernTrip||0,guest=visitor(s);
   const {SPECIES:M,SKILLS,ACTIONS,RECIPES,ELEMENTS}=BattleData;
   const seat=TavernFacility.seats.indexOf(event.id);
   if(t<opening.length && seat>=0 && seat<3)
     return [['古参の船乗り','牧場の飼育係','旅の師範'][seat],opening[t].lines[seat].replace(/[\[\]]/g,'')];
   switch(event.id){
     case 'tavernHost':
       if(guest && event.x===guest.x && event.y===4)return [cast[guest.i].name,extra[guest.i]];
       return null;
     case 'bayWindow':return ['海辺の窓','波の音に混じって、どこかの船の鐘が二度鳴った。'];
     case 'hearth':return ['暖炉','薪がぱちりと鳴った。火のそばで、師範が干し芋をひっくり返している。'];
     case 'rumorSailor':{
       const places=MasterNotes.places(s),route=places[t%places.length];
       if(!route)return ['古参の船乗り','迷ったら地図を広げてみな。波止場へ帰るまでが旅だぞ。'];
       const d=route,n=1+Math.floor(t/places.length)%Math.max(1,route.engine.floorLimit()-1);
       const pool=DungeonDetailData.localWild(s,route,n).filter(id=>id>3);
       const m=M[pool[Math.floor(t/places.length)%pool.length]];
       return ['古参の船乗り',m?[d.name+'の地下'+n+'階でな。松明を向けたら、向こうでも何かが光った。あれは'+m.name+'の目だったよ。',
         '船長の地図に「'+d.name+'、地下'+n+'階」って書き込みがあってな。宝かと思ったら、'+m.name+'の似顔絵が描いてあったよ。',
         '昨日、'+d.name+'から戻った船員が、地下'+n+'階で'+m.name+'に弁当を持っていかれたってさ。'][(t+Math.floor(t/places.length))%3]:'坑道で迷ったら、まず地図を広げな。帰り道まで忘れちゃいけねえ。'];
     }
     case 'rumorBreeder':{
       const known=new Set(s.owned||[]);
       const pool=RECIPES.filter(([a,b,c])=>!M[c]?.finalBook&&M[a]&&M[b]&&M[c] && M[c].rank<=Math.min(9,3+(s.arenaWins||0)));
       const near=pool.filter(([a,b])=>known.has(a)||known.has(b));
       const list=near.length && t%2===0?near:pool;
       if(!list.length)return ['牧場の飼育係','旅の仲間が増えたら、また寄ってね。相性のいい子を探しておくよ。'];
       const [a,b]=list[(near.length?Math.floor(t/2):t)%list.length];
       const clue=ELEMENTS[M[b].element].name+'属性の'+M[b].family+'の仲間';
       return ['牧場の飼育係',[M[a].name+'の相方を探してる？　うちの牧場じゃ、'+clue+'と、いつも隣り合って眠ってたよ。',
        '聞いてよ。'+M[a].name+'が柵を抜け出してね。探し回ったら、'+clue+'と日なたぼっこしてたの。',
        M[a].name+'と'+clue+'を一緒に育ててごらん。二匹の足音が揃うと、星の光が重なるんだよ。'][t%3]];
     }
     case 'rumorTeacher':{
       if(s.arenaWins>=1&&t%6===0)return ['旅の師範','仲間全員に魔物ハンターを覚えさせたんだ。……一体分しか効かなかったよ。書代、返してくれんかなぁ。'];
       const rows=Object.values(SKILLS).filter(k=>SkillBooks.isOriginal(k)&&!k.hidden&&!k.unique&&!k.name.includes('究極')&&k.category===SKILLS.aid.category)
        .flatMap(k=>k.tiers.filter(v=>v.kind==='action'&&ACTIONS[v.id]&&v.points<=26).map(v=>[k,v]));
       const [k,v]=rows[(t+2)%rows.length],a=ACTIONS[v.id];
       return ['旅の師範','「'+k.name+'」に計'+v.points+' SPで「'+a.name+'」だ。'+(a.desc||('消費MPは'+a.mp+'。長い旅なら、残りの力も考えて使うんだぞ。'))];
     }
   }
 }
 return Object.freeze({drawRoom,drawForeground:(...a)=>RoyalLibrary.inside(a[1])?RoyalLibrary.foreground(...a):renderer().drawForeground(...a),talk,visitor});
})();
