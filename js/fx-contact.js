/* Authored pixel cels for close contact, recovery and status. All coordinates are on the
 * figure's local pixel grid. The battle queue supplies outcomes; drawing never rolls a die. */
window.PixelContact = (() => {
  'use strict';
  const colors = {
    steel:['#242833','#454859','#656a78','#8498a0','#b9d0c8','#e4edcf','#fff1b8'],
    talon:['#302532','#572e3a','#874551','#b96558','#e69a68','#ffce87','#fff3c2'],
    ivory:['#302432','#593444','#805149','#af7864','#d9aa7c','#f4d9a0','#fff4cf'],
    dust:['#37303a','#55404a','#795a52','#a67a5c','#c79a73','#e1bb87','#f9dfaa'],
    amber:['#342837','#6c3b3b','#a65c3d','#d38744','#f2b955','#f9db82','#fff3bd'],
    jade:['#193538','#2c534e','#3a7262','#5c9774','#91bd83','#bfe0a0','#edf1c2'],
    water:['#203a49','#285568','#39738a','#52969a','#86bdb6','#b7dfce','#ecf3d9'],
    cloth:[
      '.................1111111','..............1123444541','...........1123455445541',
      '.........124554566545541','......112345665566545541','...112345655545554454541',
      '.1245655455444554345541.','1456544455444554345441..','145655455456554445541...',
      '.1456655455654435541....','.145454454545445541.....','..1454545454545541......',
      '..145454545545541.......','...145455455541.........','...1454545541...........',
      '....14545541............','....145541..............','.....141................'
    ],
    pearl:['#2e374e','#4b526b','#69708b','#8c8eaa','#b6bcc9','#d6e5d9','#fff1d2'],
    wing:['#2c2b49','#464669','#666686','#8694a3','#aeb9b5','#cfdbbc','#f9efce'],
    petal:['#352b47','#694663','#93647b','#bf8490','#e4a6a3','#f1cfb2','#fff1cf'],
    amethyst:['#2f2543','#523754','#744977','#9e65a2','#bd8bc2','#dcb8ce','#ffdfda'],
    ice:['#203344','#2d5364','#397889','#61a5ad','#98cbc5','#cce7da','#f8f6db'],
    storm:['#302d4b','#494467','#786680','#a48980','#dfb578','#f3dc96','#fff7d6']
  };
  // . = clear. 1 = outline, 2..7 = cool shadow through warm rim.
  const cels = {
    tusk:[
      '.....11223333332211','..11234455566542331','.123455666655433221',
      '123456655444233321.','12676543222243321..','12565432213465321..',
      '.1465421..1455331..','.145421...1454321..','..15421....154321..',
      '..15421....15421...','..15421.....1421...','..16521.....151....',
      '...6541......1.....','...1651............','....151............','.....1.............'
    ],
    swipe:[
      '...................123','................123454','..............12356541',
      '............123566541.','...........134566541..','.........1235665541...',
      '........1345665541....','.......1345655541.....','......1455655441......',
      '.....1455655421.......','....1455655421........','...1355655421.........',
      '..1355655421..........','..145655421...........','.13565421.............',
      '.1455421..............','135421................','13421.................',
      '141...................','1.....................'
    ],
    steelArc:[
      '......................1123445','..................11234455641',
      '...............1234455666541.','.............12345566665541..',
      '...........123455667665541...','.........123456666655421.....',
      '.......12345666555421........','......134566554421...........',
      '.....1456655421..............','....145665421................',
      '...14565541..................','..1356541....................',
      '..145541.....................','.145541......................',
      '.13541.......................','1341.........................',
      '141..........................','1............................'
    ],
    lance:[
      '.......................11..','.....................1241..',
      '..................1124541..','................12456541...',
      '..............124566541....','...........11245676541.....',
      '.........123456765421......','.......124566655421........',
      '.....123455544221..........','...1234443321..............',
      '..12433221.................','134221.....................',
      '121........................'
    ],
    hammer:[
      '..............1111.......','............12454411.....','......111112466654431....',
      '.....13443456576554321...','....145565566656553321...','...1456443566555443321...',
      '...1565423455544333321...','..14554223455422334421...','..1454212454322344331....',
      '.1344212344322133321.....','..1321124422112321.......','...111244211.121.........',
      '.....145321..............','....145321...............','...145321................',
      '..144321.................','.134221..................','..121....................'
    ],
    fist:[
      '.........111.11.....','.......1245414511...','.....11245654554111.','....1454456654565451',
      '...14565445654565451','..145654434554454541','..145543222344445541','..144432344433334541',
      '...1212345654433441.','..1123456665543441..','.1245456555444331...','1245543444333331....',
      '145655443333321.....','1455544433221.......','.1344333211.........','..122221............'
    ],
    wingOpen:[
      '......................1','...................1121','.................12541.',
      '..............11245541.','............125566541..','...........145665421...',
      '........112455554211.1.','......1245655444311251.','.....14566543332124541.',
      '....14566543211245641..','...1455655422245441....','..145655421245421......',
      '.145554212455421..1....','1454321345542112541....','145431245542124541.....',
      '13542135442124541......','.144123442124541.......','..131243212441.........',
      '...1212112321..........','....1111121............'
    ],
    wingFold:[
      '..............111','...........112451','..........145641.','........1256541..',
      '......12456541...','....1245665421...','...1456654211....','..14555422141....',
      '.145543214541....','145542124541.....','14542124541......','1354214541.......',
      '.144214541.......','.13213441........','..121231.........','...1111..........'
    ],
    feather:[
      '...........11','.........1451','.......145541','......146541.',
      '....1256541..','...1456541...','...146541....','..145541.....',
      '.125421......','13441........','141..........','1............'
    ],
    crest:[
      '........1..........','.......12....1.....','...1...142..142....',
      '...141.15421421....','....1541652541..11.','.1124556666554321..',
      '..124566776655421..','...13456776655441..','...124566655441....',
      '.124544566554431...','1221..14554321441..','1....1344211...121.',
      '.....1421.......1..','....121............','....1..............'
    ],
    plume:[
      '.....111.......','...12444111....','..1355544541...','.145665544441..',
      '.1455543333431.','14544322344541.','13432234555341.','.134234554421..',
      '..123443221....','...112211......'
    ],
    seed:[
      '....1221.','..124541.','.1456541.','14566541.','14565421.',
      '13554321.','.1344321.','..122221.','....11...'
    ],
    leaf:[
      '.........11..','.......12451.','.....1245651.','...124565541.',
      '..145665541..','.145655421...','145565421....','14565421.....',
      '.145421......','..121........'
    ],
    bud:[
      '.....11....','....1441...','...145641..','.111456411.','14541464141',
      '14554214441','.145544541.','..1355541..','...12221...','....121....'
    ],
    petal:[
      '......11....','....124541..','...14566541.','..145665541.','.1456655421.',
      '1456655421..','145554421...','.1454321....','..13321.....','...121......'
    ],
    lily:[
      '...........11...........','..........1451..........','....11....1561....11....',
      '...1451..145641..1451...','...14651.145641.15641...','.1114654145665414564111.',
      '145414554146651455414541','146654155455555545455641',
      '.1456654456666554456641.','..14566556677766556641..',
      '...134555477777455541...','.....12455566555421.....',
      '.....14554433445541.....','....125421111124521.....','.....11........11.......'
    ],
    droplet:[
      '....1....','...141...','...1541..','..14541..','.1456541.',
      '145765541','146655541','145543341','.1454341.','..12441..','...11....'
    ],
    bell:[
      '.....111.....','....14541....','.....141.....','...1245421...','..145665431..',
      '..156665431..','.14566554341.','.14566543341.','1456655443341',
      '1567666666541','1234444444321','..11.151.11..','.....141.....'
    ],
    cloth:[
      '.................1111111','..............1123444541','...........1123455445541',
      '.........124554566545541','......112345665566545541','...112345655545554454541',
      '.1245655455444554345541.','1456544455444554345441..','145655455456554445541...',
      '.1456655455654435541....','.145454454545445541.....','..1454545454545541......',
      '..145454545545541.......','...145455455541.........','...1454545541...........',
      '....14545541............','....145541..............','.....141................'
    ],
    pearl:[
      '...11111...','.124555421.','14566665541','15677666541','15666655541',
      '14565544441','14544333321','.134433321.','...12221...'
    ],
    plate:[
      '.......11.......','......1451......','...1114655111...','.124554554455421',
      '1456554554556541','1456654554566541','1455544554455541','.14534455443441.',
      '.14543455434441.','..145435543441..','..135444444431..','...1344554431...',
      '....13455431....','.....124421.....','......1211......','.......1........'
    ],
    tower:[
      '.11...11...11.','1451.1451.1451','14541454145441','14554555455541',
      '.145666666541.','.145432234541.','.145221123541.','.145222223541.',
      '.145455544541.','.145432234541.','.145221123541.','14566554555441',
      '14443333333321'
    ],
    drum:[
      '...112222211...','.1245556555421.','145666666655541','145544444444541',
      '124334333433421','.1452343243541.','.1454343443541.','.1434343434341.',
      '.1453444343541.','.1452343243541.','124554444445421','145665555555541',
      '.1245555555421.','...112222211...'
    ],
    ribbon:[
      '......11....','.....1541...','....14541...','...145541...','..1455541...',
      '.14554541...','1454214541..','1421..14541.','11.....1441.','........11..'
    ],
    skull:[
      '....1122211....','..12455555421..','.1456666555541.','145666655554541',
      '145554555445541','145212454121541','145112454111441','.1454441444541.',
      '..14551214541..','...145545541...','....14114141...','....11..1.11...'
    ],
    spark:[
      '.......111','.....12541','...124541.','..145541..','.14565541.','14666541..',
      '.1221541..','...1451...','..1451....','.1451.....','141.......','1.........'
    ],
    frost:[
      '......11......','.....1451.....','..11.1451.11..','.145115511541.',
      '.125645545641.','...145665541..','....1466541...','..11456665411.',
      '.1455545545541','..11214554111.','.....14541....','......121.....'
    ],
    broken:[
      '..111.......1..','.14541....1251.','145541..124541.','1455541.145541.',
      '.145431..14541.','.14541..145541.','..14541..14541.','...14541.1451..',
      '....1431..11...','.....121.......'
    ]
  };
  // Bake adjacent equal pixels into runs once. Rendering uses integer edges without browser filtering.
  const sprites = Object.fromEntries(Object.entries(cels).map(([name,rows])=>{
    const runs=[];
    let width=0;
    rows.forEach((row,y)=>{
      width=Math.max(width,row.length);
      for(let x=0;x<row.length;){
        const tone=row[x], start=x++;
        while(x<row.length && row[x]===tone)x++;
        if(tone!=='.')runs.push([start,y,x-start,Number(tone)-1]);
      }
    });
    return [name,{runs,width,height:rows.length,images:new Map()}];
  }));
  function stamp(g,name,p,x,y,opts={}){
    const s=sprites[name], k=opts.scale??1;
    if(k<.18)return;
    const turned=opts.turn===true,flip=opts.flip===true,up=opts.up===true;
    const w=turned?s.height:s.width,h=turned?s.width:s.height;
    const orientation=Number(turned)*4+Number(up)*2+Number(flip);
    // Tiny immutable cels are rasterized once. Subsequent frames take one nearest-neighbour blit.
    let image=s.images.get(p)?.[orientation];
    const doc=g.ctx?.canvas?.ownerDocument;
    if(!image&&doc&&typeof g.ctx.drawImage==='function'){
      image=doc.createElement('canvas');image.width=w;image.height=h;
      const ctx=image.getContext('2d');
      if(ctx){
        for(const [left,top,len,tone] of s.runs){
          const sx=flip?s.width-left-len:left,sy=up?s.height-top-1:top;
          ctx.fillStyle=p[tone];
          if(turned)ctx.fillRect(sy,sx,1,len);
          else ctx.fillRect(sx,sy,len,1);
        }
        if(!s.images.has(p))s.images.set(p,[]);
        s.images.get(p)[orientation]=image;
      }else image=null;
    }
    if(image){
      const mx=g.x+Math.round(x)*g.s,my=g.y+Math.round(y)*g.s;
      const dw=Math.max(1,Math.round(w*k*g.s)),dh=Math.max(1,Math.round(h*k*g.s));
      g.ctx.imageSmoothingEnabled=false;
      g.ctx.drawImage(image,Math.round(mx-dw/2),Math.round(my-dh/2),dw,dh);
      return;
    }
    const a=g.child(Math.round(x),Math.round(y),k);
    for(const [left,top,length,tone] of s.runs){
      const sx=flip?s.width-left-length:left,sy=up?s.height-1-top:top;
      if(turned)a.box(p[tone],sy-w/2,sx-h/2,1,length);
      else a.box(p[tone],sx-w/2,sy-h/2,length,1);
    }
  }
  const clamp = x => Math.max(0,Math.min(1,x));
  const track = (t,a,b) => clamp((t-a)/(b-a));
  const blend = (a,b,t) => a+(b-a)*t;
  const pop = (t,a,b,c) => t<b?track(t,a,b):1-track(t,b,c);
  const signOf = d => (d.variant||0)%2?-1:1;
  function contactPhase(t,at){
    return t<at ? .5*track(t,0,at) : .5+.5*track(t,at,1);
  }
  function glint(g,p,x,y,r){
    if(r<=0)return;
    const n=Math.max(1,Math.round(r));
    g.box(p[3],x-1,y-n,3,n*2+1);g.box(p[4],x-n,y-1,n*2+1,3);
    g.box(p[6],x,y-n+1,1,Math.max(1,n*2-1));g.box(p[6],x-n+1,y,Math.max(1,n*2-1),1);
  }
  function chips(g,p,q,dir,n=5){
    if(q<=0||q>=1)return;
    const paths=[[-18,-15],[-12,-10],[-4,-19],[6,-13],[21,-12],[17,-6],[8,2]];
    for(let i=0;i<n;i++){
      const [vx,vy]=paths[i],x=(vx*q+2)*dir,y=vy*Math.sin(Math.PI*q*.8)+10*q*q+1;
      g.box(p[i%2+1],x,y,i%3===0?3:2,2);
      if(q<.75)g.box(p[5],x,y,1,1);
    }
  }
  function dust(g,q,dir,large){
    if(q<=0||q>=1)return;
    const n=large?4:2;
    for(let i=0;i<n;i++){
      const z=track(q,i%2*.11,.98),dx=(8+z*(i<2?13:6))*(i%2?-1:1)*dir;
      stamp(g,'plume',colors.dust,dx,11-i-z*4,{scale:pop(z,0,.35,1)*(.6+.13*i),flip:i%2===0});
    }
  }
  function blade(g,style,d,u,dir,miss){
    const large=d.tier>=2,c=style==='claw'?colors.talon:colors.steel;
    const missY=miss?-8:0,side=miss?7:0;
    if(u<.5){
      const wind=track(u,.02,.37);
      if(wind>0){
        const gx=dir*(-19+3*wind),gy=-14+missY/2;
        glint(g,c,gx,gy,3*pop(u,.01,.22,.46));
        if((large||style==='claw')&&u>.19)g.path(c[2],[[gx+dir*2,gy+2],[gx+dir*4,gy+4],[gx+dir*5,gy+3]]);
      }
    }
    if(style==='claw'){
      for(let i=0;i<3;i++){
        const e=track(u,.22+i*.045,.51+i*.023);
        const tail=pop(u,.22+i*.045,.50,.76+i*.025);
        if(!e||tail<=0)continue;
        stamp(g,'swipe',c,dir*(-10+e*13+side+i*3),missY-9+e*13-i*5,{scale:(.46+i*.07+(large?.12:0))*Math.min(e*2,1)*Math.min(1,tail*2),flip:dir>0});
      }
    }else if(style==='thrust'){
      const e=track(u,.18,.5),fade=pop(u,.15,.46,.75);
      if(e&&fade>0){
        const x=dir*blend(-21,4+side,e),y=blend(12,-2+missY,e);
        stamp(g,'lance',c,x,y,{scale:(large?1.02:.86)*Math.min(1,fade*2),flip:dir<0});
        if(large){g.line(c[3],x-dir*10,y+5,x-dir*18,y+8);g.line(c[5],x-dir*8,y+7,x-dir*15,y+10);}
      }
    }else{
      const e=track(u,.18,.53),tail=pop(u,.18,.51,.79);
      if(e&&tail>0){
        stamp(g,'steelArc',c,dir*(-10+e*14+side),-8+e*12+missY,{scale:(large?1.18:1)*Math.min(e*1.8,1)*Math.min(tail*2,1),flip:dir>0});
        if(large&&u>.32&&u<.68)stamp(g,'swipe',c,dir*(-5+e*9+side),-5+missY,{scale:.48,flip:dir>0});
      }
    }
    if(!miss){
      const snap=pop(u,.47,.5,.66);
      if(snap>0)stamp(g,'crest',colors.amber,dir*5,1,{scale:(large?.78:.55)*snap,flip:dir<0});
      chips(g,c,track(u,.5,.96),dir,large?6:4);
    }
  }
  function jaws(g,d,u,dir,miss){
    const p=colors.ivory,clampDown=track(u,.22,.47),open=track(u,.54,.81);
    if(u<.83){
      const k=(.8+(d.tier>=2?.14:0))*Math.min(1,track(u,0,.19)*1.3)*(1-open*.45);
      const space=3+(1-clampDown)*9+open*7;
      stamp(g,'tusk',p,-dir*2,-space-3,{scale:k,flip:dir<0});
      stamp(g,'tusk',p,dir*5,space+2,{scale:k*.83,up:true,flip:dir>0});
      if(u>.25&&u<.5)g.box(p[5],-5*dir,-space+2,2,1);
    }
    if(!miss){
      const n=pop(u,.45,.50,.70);
      if(n>0)stamp(g,'crest',colors.talon,3*dir,0,{scale:n*.8});
      chips(g,p,track(u,.50,1),dir,5);
    }
  }
  function crush(g,d,u,dir,miss,isRam){
    const big=(d.size||1)>1||d.tier>=2,hit=track(u,.22,.5),off=track(u,.52,.83);
    if(isRam){
      const x=dir*blend(-20,-1,hit);
      if(u<.58 && u>.06){
        for(let i=0;i<(big?3:2);i++){
          const xx=x-dir*i*3,yy=6-i*4;
          g.path(colors.dust[1],[[xx-dir*6,yy+3],[xx-dir*2,yy+1],[xx,yy-2]],2);
          g.path(colors.amber[4],[[xx-dir*5,yy+2],[xx-dir*2,yy],[xx,yy-2]]);
        }
        stamp(g,'plume',colors.dust,x-dir*3,8,{scale:.5+hit*.5,flip:dir<0});
      }
    }else if(u>.04&&u<.70){
      const k=(big?1.25:1)*Math.min(1,track(u,.02,.17)*1.5)*(1-off);
      const hammer=/槌|砕|割|鉱|岩|断層/.test(d.name||'');
      stamp(g,hammer?'hammer':'fist',hammer?colors.steel:colors.talon,dir*(10-hit*8+off*6),-18+hit*17-off*6,{scale:k,flip:dir>0});
    }
    if(!miss){
      if(u>=.47&&u<.7)stamp(g,'crest',colors.amber,dir*2,1,{scale:(big?1.12:.86)*pop(u,.47,.5,.70),flip:dir<0});
      dust(g,track(u,.48,1),dir,big); chips(g,colors.dust,track(u,.5,.95),dir,big?7:4);
    }
  }
  function wing(g,d,u,dir,miss){
    const e=track(u,.17,.49),fall=track(u,.50,.84);
    if(u>.03&&u<.78){
      stamp(g,u<.2||u>.61?'wingFold':'wingOpen',colors.wing,dir*(-13+12*e+5*fall),-12+11*e+5*fall,{scale:(.45+.54*e)*(1-fall*.65),flip:dir>0});
    }
    for(let i=0;i<3;i++){
      const q=track(u,.36+i*.05,.96);
      if(q<=0||q>=1)continue;
      stamp(g,'feather',colors.wing,dir*(1+q*(8+i*6)),1-q*(8+i*3)+q*q*10,{scale:(.47+i*.06)*(1-q*.65),flip:dir<0,up:i===1});
    }
    if(!miss)chips(g,colors.wing,track(u,.49,.89),dir,3);
  }
  function sigil(g,d,u,dir,miss){
    const shade=d.material==='special',p=shade?colors.amethyst:colors.water;
    const e=track(u,.12,.49),r=pop(u,.06,.47,.68);
    if(r>0){
      const x=dir*blend(-17,0,e),y=-7+e*8;
      stamp(g,shade?'bud':'pearl',p,x,y,{scale:.4+.58*r});
      if(u>.16)stamp(g,shade?'petal':'droplet',p,x-dir*6,y-2,{scale:.43*r,flip:dir<0});
    }
    if(!miss){
      const q=track(u,.47,1);chips(g,p,q,dir,5);
      if(q>0&&q<.7){stamp(g,shade?'petal':'droplet',p,dir*(2+q*13),1-q*14,{scale:.7*(1-q),flip:true});}
    }
  }
  function splash(g,p,q,wide){
    if(q<=0||q>=1)return;
    for(let i=-1;i<=1;i+=2){
      const x=i*(3+q*(wide?16:11)),rise=Math.sin(Math.PI*q);
      g.path(p[2],[[x-i*4,11],[x-i*2,10-rise*3],[x,10-rise*5]],2);
      g.box(p[5],x,10-rise*5,2,1);
      if(wide)g.box(p[4],x+i*3,8-rise*8,2,2);
    }
  }
  function bearing(g,p,r,y){
    if(r<=1)return;
    for(const side of [-1,1]){
      g.path(p[1],[[side*(r-5),y+2],[side*(r-1),y+1],[side*r,y-1]],2);
      g.path(p[4],[[side*(r-5),y+1],[side*(r-1),y],[side*r,y-1]]);
    }
  }
  function doubleStrike(g,d,t,dir,outcomes){
    const first=d.impact??.3,second=d.followup??.66,ice=d.elementMaterial==='ice'||d.id==='fin_signature825';
    const thunder=d.elementMaterial==='storm'||d.id==='nx_storm_double'||d.id==='fin_signature855';
    const indexed=outcomes.some(o=>Number.isInteger(o.hitIndex));
    const beats=d.third?[first,second,d.third]:[first,second];
    for(let i=0;i<beats.length;i++){
      const outcome=outcomes.find(o=>o.hitIndex===i+1);
      if(indexed&&!outcome)continue;
      const at=beats[i],from=i?(beats[i-1]+at)/2:0,to=i+1<beats.length?(at+beats[i+1])/2:1;
      if(t<=from||t>=to)continue;
      const local=track(t,from,to),u=contactPhase(local,track(at,from,to)),v=i%2?-dir:dir;
      const miss=outcome?.type==='miss';
      const pen=miss?g.child(v*6,-5):g;
      if(ice || d.id==='fin_signature855'){
        const p=ice?colors.ice:colors.storm,e=track(u,.12,.50),aft=track(u,.5,.94);
        if(u<.76)stamp(pen,i?'wingFold':'wingOpen',p,v*(12-e*12-aft*3),-12+e*13,{scale:(.47+.56*e)*(1-aft*.64),flip:v<0,up:i===1});
        if(!miss){
          if(u>.42&&u<.67)stamp(pen,ice?'frost':'spark',p,2*v,0,{scale:pop(u,.42,.51,.67)*.96,flip:v<0});
          chips(pen,p,track(u,.48,1),v,5);
        }
      }else if(thunder){
        const p=colors.storm,e=track(u,.07,.5);
        if(u<.65){
          stamp(pen,'spark',p,v*(14-e*16),-13+e*13,{scale:(.62+e*.68)*Math.min(1,track(u,0,.12))*(1-track(u,.55,.67)),flip:v<0,turn:i===1});
          if(e>.32)pen.path(p[3],[[v*9,-12],[v*6,-8],[v*8,-8],[v*5,-3]],1.4);
        }
        if(!miss)chips(pen,p,track(u,.48,.98),v,5);
      }else jaws(pen,d,u,v,miss);
    }
  }
  function healingTheme(d){
    const n=d.name||'',a=d.action||{};
    if(/瑞光|汲み上げ|泉の輪/.test(n))return 'fountain';
    if(/かけ布|子守唄|雲綿|織歌/.test(n))return 'quilting';
    if(/(真珠|潮汲み|満ち潮|潮宮|巻貝|星潮|泡衣|泉|ひと雫)/.test(n))return 'water';
    if(/(森灯|導灯|極光|火灯|灯びら|ぬくもり)/.test(n))return 'lantern';
    if(/(歌|合唱|鈴|織|繕い|拍|かけ布|子守唄|綿)/.test(n))return 'bell';
    if(/(樹|種|穂|仔守|芽吹|森王|こもれび)/.test(n))return 'grove';
    if(d.motif==='cleanse'||a.cleanse)return 'purify';
    return d.tier>=2?'lotus':'dew';
  }
  function bowedStem(g,p,s,y,dx,h){
    const bend=Math.round(dx*.55),mid=y-h*.45,x=s*dx;
    g.path(p[1],[[s*2,y],[s*4,mid+2],[s*bend,mid-2],[x,y-h]],2);
    g.path(p[3],[[s*2,y-1],[s*4,mid+1],[s*bend,mid-3],[x,y-h]]);
  }
  function ringLeaves(g,q,big){
    if(q<=0||q>=1)return;
    const n=big?5:3;
    for(let i=0;i<n;i++){
      const phase=q*2.4+(i/n)*Math.PI*2;
      const rx=11+q*6,x=rx*Math.cos(phase),y=10+3*Math.sin(phase)-q*(big?24:17);
      stamp(g,'leaf',colors.jade,x,y,{scale:(.33+.15*Math.sin(phase)**2)*(1-track(q,.8,1)),flip:Math.sin(phase)<0,turn:i%3===0});
    }
  }
  function blossom(g,d,u,growOnly=false){
    const big=d.tier>=2,early=track(u,.04,.49),leave=track(u,.60,1),strength=Math.min(1,early*1.5)*(1-leave);
    if(!strength)return;
    const base=11,h=9+early*(big?9:5);
    for(const s of [-1,1]){
      const dx=(big?14:11)*early;
      bowedStem(g,colors.jade,s,base,dx,h*.65);
      stamp(g,'leaf',colors.jade,s*(dx+1),base-h*.58,{scale:(.45+.25*early)*strength,flip:s<0});
      if(big)stamp(g,'bud',colors.petal,s*dx,base-h*.71-1,{scale:.53*strength});
    }
    const top=base-h,c=growOnly?colors.jade:colors.petal;
    if(early>.10){
      g.line(colors.jade[2],0,base,1,top,2);
      g.line(colors.jade[4],1,base-1,2,top);
      if(u<.40)stamp(g,'bud',colors.jade,1,top-1,{scale:strength*.8});
      else stamp(g,'lily',c,1,top-2,{scale:(big?.98:.72)*strength});
    }
    if(u>.47)ringLeaves(g,track(u,.47,1),big);
  }
  function pearlWater(g,d,u){
    const big=d.tier>=2,main=track(u,.04,.5),after=track(u,.49,.98);
    if(u<.53){
      const y=-19+Math.pow(main,1.8)*25;
      stamp(g,'droplet',colors.water,1,y,{scale:(big?1:.78)*Math.min(1,main*4)});
      if(main>.22)g.line(colors.water[3],1,y-6,1,y-10);
    }
    splash(g,colors.water,after,big);
    if(u>.40&&u<.93){
      const e=track(u,.40,.72),fade=1-track(u,.74,.95);
      stamp(g,'pearl',colors.pearl,0,6-10*e,{scale:fade*(big?.85:.57)*Math.min(1,e*3)});
      if(big)for(const s of [-1,1]){
        const x=s*(6+e*8),y=7-Math.sin(Math.PI*e*.7)*8;
        stamp(g,'petal',colors.water,x,y,{scale:.63*fade,flip:s>0,turn:true});
      }
    }
    bearing(g,colors.water,(8+main*8)*(1-track(u,.78,1)),12);
  }
  function fountain(g,d,u){
    const e=track(u,.025,.49),q=track(u,.54,.98),v=Math.min(1,e*2)*(1-q);
    if(!v)return;
    // Two pearl-green water jets clear the middle of the target before dropping to the footline.
    const p=colors.water;
    for(const s of [-1,1]){
      const path=[];
      for(let j=0;j<=9;j++){
        const f=e*j/9;
        path.push([s*(3+17*f),11-Math.sin(f*Math.PI*.92)*22+q*7]);
      }
      g.path(p[1],path,2);
      g.path(p[4],path.map(([x,y])=>[x,y-1]));
      const [x,y]=path[path.length-1];
      stamp(g,'droplet',p,x,y,{scale:.58*v,up:u<.4});
      if(u>.34)stamp(g,'petal',p,s*(7+2*q),9+2*q,{scale:.65*v,flip:s>0,turn:true});
    }
    const rise=track(u,.31,.57);
    stamp(g,'pearl',colors.pearl,0,8-rise*14-q*3,{scale:(.44+.57*rise)*v});
    glint(g,colors.amber,-4,6-rise*15-q*3,4*pop(u,.32,.50,.75));
    splash(g,p,track(u,.50,.96),true);
  }
  function quilting(g,d,u){
    const e=track(u,.04,.50),q=track(u,.54,1),v=Math.min(1,e*2)*(1-q);
    if(!v)return;
    const y=-19+10*e+q*4;
    for(const s of [-1,1]){
      const x=s*(15-3*e+q*3);
      stamp(g,'cloth',s<0?colors.wing:colors.pearl,x,y,{scale:.79*v,flip:s<0});
      stamp(g,'ribbon',colors.petal,x-s*4,y+6,{scale:.52*v,flip:s>0});
    }
    stamp(g,'bell',colors.amber,0,y+5,{scale:.55*v});
    if(u>.42){
      for(let i=-1;i<=1;i++){
        const fall=track(u,.42+.05*Math.abs(i),.97);
        glint(g,colors.pearl,i*(6+3*fall),y+9+10*fall,2.5*Math.sin(Math.PI*fall));
      }
    }
  }
  function lantern(g,d,u){
    const a=track(u,.04,.48),q=track(u,.54,.97),v=Math.min(1,a*2)*(1-q);
    if(!v)return;
    const y=4-a*11-q*7;
    stamp(g,'bud',colors.amber,0,y,{scale:.96*v});
    g.path(colors.jade[1],[[-5,y+2],[-3,y+5],[3,y+5],[5,y+2]],2);
    g.path(colors.jade[4],[[-5,y+2],[-3,y+4],[3,y+4],[5,y+2]]);
    if(a>.55)glint(g,colors.amber,-6,y-6,3*pop(u,.22,.51,.78));
    if(d.tier>=2)for(const s of [-1,1]){
      stamp(g,'bud',colors.amber,s*(9+q*4),y+4,{scale:.53*v});
      bowedStem(g,colors.jade,s,12,9,12*a);
    }
    if(u>.48)ringLeaves(g,track(u,.48,1),false);
  }
  function bellSong(g,d,u){
    const a=track(u,.02,.43),q=track(u,.49,.99),v=Math.min(1,a*1.7)*(1-q*q),s=signOf(d);
    if(!v)return;
    const x=s*(4-a*3),y=1-a*8+q*2;
    stamp(g,'bell',colors.pearl,x,y,{scale:.90*v,flip:u<.4});
    if(u>.17){
      for(const side of [-1,1]){
        const path=[];
        for(let j=0;j<5;j++){
          const f=j/4,spread=(3+f*16)*a;
          path.push([x+side*spread,y+5+f*6+Math.sin(f*6+u*7)*1.7]);
        }
        g.path(colors.amethyst[2],path,2);
        g.path(colors.pearl[4],path.map(([cx,cy])=>[cx,cy-1]));
        if(d.tier>=2)stamp(g,'ribbon',colors.petal,side*(10+a*5),y-1+3*Math.sin(u*5),{scale:.46*v,flip:side<0});
      }
    }
    if(q>0&&q<.90)glint(g,colors.pearl,8*s,y-3-q*9,3*(1-q));
  }
  function purify(g,d,u){
    const a=track(u,.03,.5),q=track(u,.53,1),v=Math.min(1,a*2)*(1-q);
    for(const s of [-1,1]){
      const x=s*(14-10*a+9*q),y=-8+11*a-12*q;
      stamp(g,'feather',colors.pearl,x,y,{scale:.74*v,flip:s<0});
      if(a>.2)stamp(g,'droplet',colors.water,x-s*2,y+6,{scale:.43*v});
    }
    if(u>.45)bearing(g,colors.water,5+q*9,9-q*9);
  }
  function heal(g,d,u){
    switch(healingTheme(d)){
      case 'water':case 'dew':pearlWater(g,d,u);break;
      case 'fountain':fountain(g,d,u);break;
      case 'quilting':quilting(g,d,u);break;
      case 'lantern':lantern(g,d,u);break;
      case 'bell':bellSong(g,d,u);break;
      case 'purify':purify(g,d,u);break;
      case 'grove':blossom(g,d,u,true);break;
      default:blossom(g,d,u);
    }
  }
  function revive(g,d,u){
    const big=d.id==='fin_signature824'||d.tier>=3,p=colors.jade;
    const rise=track(u,.07,.52),bloom=track(u,.39,.66),linger=1-track(u,.71,1);
    // Roots first, then the branches lift the open blossom. The target's face stays visible.
    if(!linger)return;
    if(u<.56)stamp(g,'seed',colors.amber,0,12-3*rise,{scale:Math.min(1,rise*2)*(1-bloom*.5)});
    for(const s of [-1,1]){
      const radius=5+rise*(big?12:8),height=23*rise;
      g.path(p[1],[[s,11],[s*6,10],[s*9,10-height*.3],[s*radius,10-height*.65],[s*(radius-2),10-height]],big?3:2);
      g.path(p[3],[[s*2,10],[s*6,9],[s*10,9-height*.37],[s*(radius+1),9-height*.68],[s*(radius-2),9-height]]);
      if(big&&rise>.25)g.path(colors.amber[3],[[s*7,9],[s*9,5],[s*10,3]],1);
      for(let j=0;j<3;j++){
        const y=9-height*(.4+j*.27);
        stamp(g,'leaf',p,s*(radius-j*.55),y,{scale:.52*rise*linger,flip:s<0,up:j===0});
      }
      if(bloom>0)stamp(g,big?'lily':'bud',big?colors.amber:colors.petal,s*(radius-3),9-height-2,{scale:(big?.64:.73)*bloom*linger});
    }
    if(bloom>0){
      glint(g,colors.amber,0,-6-12*bloom,4*pop(u,.40,.64,.94));
      bearing(g,colors.amber,(7+bloom*8)*linger,10);
    }
    if(u>.62)ringLeaves(g,track(u,.62,1),big);
  }
  function ward(g,d,u){
    const n=d.name||'',isFort=/城|壁|竜|避難|出帆/.test(n),p=isFort?colors.steel:colors.ice;
    const e=track(u,.05,.47),q=track(u,.56,.96),span=Math.min(1,e*1.4)*(1-q);
    if(!span)return;
    if(isFort){
      for(const s of [-1,1]){
        const x=s*(15-3*e),y=16-e*13+q*5;
        stamp(g,'tower',p,x,y,{scale:(d.tier>=3?.96:.75)*span,flip:s<0});
        g.path(p[2],[[s*13,10],[s*9,8],[s*8,6],[s*3,6]],2);
      }
    }else if(d.tier>=2){
      for(const s of [-1,1])stamp(g,'plate',p,s*(14-3*e),9-e*12,{scale:.64*span,flip:s<0});
    }
    const y=12-e*12+q*4;
    stamp(g,'plate',p,0,y,{scale:span*(isFort?.82:d.id==='guard'?.87:1.07)});
    if(u>.43&&u<.72){
      const sweep=track(u,.43,.72);
      glint(g,colors.pearl,-4+8*sweep,y-2-sweep*3,pop(u,.43,.53,.72)*2.6);
    }
    bearing(g,p,(8+6*e)*span,10);
  }
  function empower(g,d,u){
    const n=d.name||'',chorus=/合唱|号令/.test(n),p=chorus?colors.pearl:colors.amber;
    const e=track(u,.04,.46),q=track(u,.54,.98),v=Math.min(1,e*2)*(1-q);
    if(!v)return;
    const y=5-e*8;
    stamp(g,chorus?'bell':'drum',p,0,y,{scale:.85*v});
    if(!chorus){
      for(const s of [-1,1]){
        const swing=pop(u,.14,.48,.69),x=s*(12-6*swing);
        g.line(colors.dust[1],s*13,y-12,x,y-4-swing,2);
        g.line(colors.amber[4],s*13,y-12,x,y-4-swing);
        g.box(p[5],x-1,y-5-swing,2,2);
      }
    }
    if(u>.42)for(const s of [-1,1]){
      const ascent=track(u,.42,.97);
      stamp(g,'ribbon',p,s*(10+4*ascent),6-19*ascent,{scale:.64*(1-ascent*.65),flip:s<0});
    }
  }
  const marks={
    poison:['skull',colors.amethyst], paralysis:['spark',colors.storm], paralyze:['spark',colors.storm],
    freeze:['frost',colors.ice],weak:['broken',colors.dust],stun:['crest',colors.amber],
    sleep:['feather',colors.wing],confusion:['ribbon',colors.amethyst]
  };
  function ailmentCast(g,d,u,dir,outcomes){
    const k=d.material,p=marks[k][1],e=track(u,.08,.47),q=track(u,.5,.88);
    const refused=outcomes.some(o=>o.type==='miss'||o.type==='state'&&o.success===false);
    const source=refused&&u>.5?g.child(dir*q*9,-q*7):g;
    const v=Math.min(1,e*3)*(1-q);
    if(!v)return;
    if(k==='poison'){
      // Pods burst near the feet; the skull appears only on a confirmed application.
      for(const s of [-1,1]){
        stamp(source,'bud',p,s*(14-7*e),8-3*e,{scale:.66*v,flip:s<0});
        const rise=track(u,.24,.63);
        if(rise>0&&rise<1)stamp(source,'droplet',p,s*(8-rise*5),5-rise*13,{scale:.47*v,up:true});
      }
    }else if(k==='freeze'){
      for(const s of [-1,1]){
        stamp(source,'lance',p,s*(14-6*e),6-9*e,{scale:.68*v,flip:s>0});
        source.box(p[5],s*(11-4*e),6-10*e,2,2);
      }
    }else if(k==='paralysis'||k==='paralyze'){
      for(const s of [-1,1])stamp(source,'spark',p,s*(13-8*e),-7+e*5,{scale:.74*v,flip:s<0,up:s===dir});
    }else if(k==='weak'){
      stamp(source,'plate',colors.dust,0,1,{scale:.77*v});
      stamp(source,'lance',colors.steel,-12+9*e,9-6*e,{scale:.72*v});
    }else if(k==='stun'){
      for(let i=0;i<2;i++)stamp(source,'feather',colors.amber,(i?1:-1)*(14-8*e),-9+4*e,{scale:.7*v,flip:i!==0});
    }else{
      stamp(source,marks[k][0],p,dir*(13-10*e),6-13*e,{scale:.8*v,flip:dir<0});
    }
  }
  function reaction(g,outcomes=[],t,seed,d={}){
    const at=d.impact??.5;
    if(t<=at||t>=1||!outcomes.length)return;
    const u=track(t,at,1),show=pop(u,.03,.23,.98);
    if(show<=0)return;
    const state=outcomes.find(o=>o.type==='state'&&marks[o.status]&&!o.cleared&&!o.blocked);
    if(state){
      const y=-8-8*u;
      if(state.success===false){
        // A neutral intact buckler catches the cast. Both splinters travel outwards.
        stamp(g,'plate',colors.steel,0,y,{scale:.55*Math.min(1,2*show)});
        for(const s of [-1,1]){
          g.path(colors.steel[3],[[s*(5+5*u),y],[s*(7+6*u),y-2],[s*(9+7*u),y-2]]);
          g.box(colors.pearl[5],s*(9+7*u),y-3,1,1);
        }
      }else if(state.success===true){
        const [cel,p]=marks[state.status];
        stamp(g,cel,p,0,y,{scale:(state.status==='weak'?.78:.72)*Math.min(1,2*show)});
        if(state.status==='poison'){
          for(let i=0;i<2;i++)stamp(g,'droplet',p,(i?1:-1)*(5+u*4),y+5+3*u,{scale:.33*show});
        }else if(state.status==='freeze'){
          for(const s of [-1,1])stamp(g,'frost',p,s*7,y+9,{scale:.38*show});
        }else if(state.status==='stun'){
          glint(g,p,Math.round(9*Math.cos(4*u)),y+2,show*2);
        }
      }
      return;
    }
    const cleared=outcomes.some(o=>o.type==='state'&&o.cleared);
    if(cleared){
      for(const s of [-1,1])stamp(g,'feather',colors.pearl,s*(5+u*9),-9-u*10,{scale:.49*show,flip:s<0});
      return;
    }
    if(d.material==='double')return;
    const miss=outcomes.some(o=>o.type==='miss');
    if(miss){
      for(let i=0;i<2;i++)g.path(colors.steel[3+i],[[4+i*5+7*u,-2-i*3],[8+i*5+7*u,-4-i*3],[10+i*5+7*u,-7-i*3]]);
      return;
    }
    const hit=outcomes.find(o=>o.type==='damage');
    if(hit?.affinity==='resist')stamp(g,'plate',colors.steel,12,-8-3*u,{scale:show*.44});
    else if(hit?.critical||hit?.affinity==='weak')glint(g,colors.amber,12,-8-4*u,show*(hit.critical?4:2.5));
  }
  function draw(g,d,t,seed,outcomes=[]){
    if(t<=0||t>=1)return;
    const u=contactPhase(t,d.impact??.5),dir=signOf(d),style=d.material;
    const missed=outcomes.some(o=>o.type==='miss');
    const pen=missed?g.child(dir*4,-3):g;
    switch(style){
      case 'slash':case 'claw':case 'thrust': blade(pen,style,d,u,dir,missed);break;
      case 'bite':jaws(pen,d,u,dir,missed);break;
      case 'blunt':case 'tackle':crush(pen,d,u,dir,missed,style==='tackle');break;
      case 'wing':wing(pen,d,u,dir,missed);break;
      case 'arcane':case 'special':sigil(pen,d,u,dir,missed);break;
      case 'double':doubleStrike(g,d,t,dir,outcomes);break;
      case 'revive':revive(g,d,u);break;
      case 'heal':heal(g,d,u);break;
      case 'cleanse':purify(g,d,u);break;
      case 'guard':case 'shield':ward(g,d,u);break;
      case 'buff':case 'might':empower(g,d,u);break;
      default:if(marks[style])ailmentCast(g,d,u,dir,outcomes);
    }
  }
  return Object.freeze({draw,reaction});
})();
