/* Every stroke sits on a low-resolution, transparent effects plate. Coordinates are
   attached to the struck unit's image. Combat rolls and monster art stay independent. */
window.BattleFX = (() => {
  'use strict';
  const normals=Object.freeze({claw:'爪撃',bite:'噛みつき',blunt:'打撃',slash:'斬撃',thrust:'刺突',tackle:'体当たり',arcane:'魔力弾',special:'特殊攻撃',wing:'翼撃'});
  const formNormal={fox:'bite',seed:'tackle',bird:'thrust',beetle:'slash',dragon:'bite',ram:'tackle',bat:'wing',golem:'blunt',mush:'special',snail:'arcane',cat:'claw',ghost:'special',crab:'slash',fish:'thrust',eye:'arcane',devil:'claw',angel:'arcane',ifrit:'blunt'};
  const speciesOverrides=Object.freeze({1:'claw',2:'tackle',3:'wing',4:'slash',5:'bite',6:'tackle',7:'thrust',8:'blunt',9:'special',15:'arcane',826:'slash',834:'special',851:'arcane'});
  const finishers=Object.freeze({signature826:'starShear',signature834:'moonVeil',signature851:'sunFox',eclipse:'blackSun',magma:'meteor',monsoon:'squall',nova:'starfall',renewal:'lotus'});
  const norm=(a,b,t)=>Math.min(1,Math.max(0,(t-a)/(b-a)));
  const clamp=(lo,hi,x)=>Math.min(hi,Math.max(lo,x));
  const mix=(a,b,t)=>a+(b-a)*t;
  const peak=(t,start,crest,end)=>t<crest?norm(start,crest,t):1-norm(crest,end,t);
  const TAU=2*Math.PI;
  function hash(x,seed=0){let v=Math.imul(x+19,1597334677)^(seed|0);v=Math.imul(v^v>>>16,2246822519);return ((v^v>>>13)>>>0)/4294967296;}
  let visualSerial=0;
  const keyOf=u=>typeof u==='string'||typeof u==='number'?String(u):String(u?.key??u?.dataset?.battleUnit??u?.uid??'');
  function describe(id='hit',actor={},action=window.BattleData?.ACTIONS?.[id]||{},normalStyle){
    action=action||{};const entry=window.BattleData?.SPECIES?.[actor?.species]||{};
    const size=Number(actor?.size||entry.size)||1;
    const selected=normalStyle||actor?.normalAttackStyle||actor?.normalStyle||entry.normalAttackStyle||speciesOverrides[actor?.species]||formNormal[actor?.form||entry.form]||'tackle';
    const normal=Object.hasOwn(normals,selected)?selected:'tackle';
    const cut=signatureCut(id);
    if(cut)return {id,name:action.name,action,kind:action.kind,all:!!action.all,size,tier:3,
      group:id==='signature826'?'earth':'dark',style:finishers[id],material:finishers[id],channel:'atlas',
      strength:'ultimate',sound:finishers[id],duration:cut.duration,impact:cut.impact};
    const score=BattleFXScore.compose(id,action,normal,size);
    score.cameo=BattleCameos.casts[id]||null;
    if(score.channel==='element')score.motif=PixelElements.profile(score);
    return score;
  }

  class PixelInk {
    constructor(ctx,x=0,y=0,scale=1){this.ctx=ctx;this.x=x;this.y=y;this.s=scale;}
    child(x,y,scale=1){return new PixelInk(this.ctx,this.x+x*this.s,this.y+y*this.s,this.s*scale);}
    box(col,x,y,w=1,h=1){
      const a=Math.round(this.x+x*this.s),b=Math.round(this.y+y*this.s);
      this.ctx.fillStyle=col;this.ctx.fillRect(a,b,Math.max(1,Math.round(this.x+(x+w)*this.s)-a),Math.max(1,Math.round(this.y+(y+h)*this.s)-b));
    }
    line(col,x0,y0,x1,y1,weight=1){
      let x=Math.round(this.x+x0*this.s),y=Math.round(this.y+y0*this.s);
      const ex=Math.round(this.x+x1*this.s),ey=Math.round(this.y+y1*this.s),w=Math.max(1,Math.round(weight*this.s));
      const dx=Math.abs(ex-x),dy=-Math.abs(ey-y),sx=x<ex?1:-1,sy=y<ey?1:-1;
      let e=dx+dy;this.ctx.fillStyle=col;
      for(;;){this.ctx.fillRect(x-Math.floor(w/2),y-Math.floor(w/2),w,w);if(x===ex&&y===ey)break;const e2=2*e;if(e2>=dy){e+=dy;x+=sx;}if(e2<=dx){e+=dx;y+=sy;}}
    }
    poly(col,points){
      const pts=points.map(([x,y])=>[this.x+x*this.s,this.y+y*this.s]);const yy=pts.map(p=>p[1]);
      this.ctx.fillStyle=col;
      for(let y=Math.floor(Math.min(...yy)),end=Math.ceil(Math.max(...yy));y<end;y++){
        const at=y+.5,hits=[];
        for(let i=0,j=pts.length-1;i<pts.length;j=i++){
          const a=pts[j],b=pts[i];
          if((a[1]<=at&&at<b[1])||(b[1]<=at&&at<a[1]))hits.push(a[0]+(at-a[1])*(b[0]-a[0])/(b[1]-a[1]));
        }
        hits.sort((a,b)=>a-b);for(let i=0;i+1<hits.length;i+=2){const x=Math.ceil(hits[i]-.5),endX=Math.ceil(hits[i+1]-.5);if(endX>x)this.ctx.fillRect(x,y,endX-x,1);}
      }
    }
    oval(col,x,y,rx,ry=rx){
      rx=Math.max(.5,rx);ry=Math.max(.5,ry);
      const cx=this.x+x*this.s,cy=this.y+y*this.s,a=rx*this.s,b=ry*this.s;this.ctx.fillStyle=col;
      for(let yy=Math.floor(cy-b);yy<Math.ceil(cy+b);yy++){
        const u=(yy+.5-cy)/b;if(Math.abs(u)>=1)continue;
        const dx=a*Math.sqrt(1-u*u),l=Math.ceil(cx-dx-.5),r=Math.ceil(cx+dx-.5);
        if(r>l)this.ctx.fillRect(l,yy,r-l,1);
      }
    }
    path(col,points,weight=1){for(let i=1;i<points.length;i++)this.line(col,...points[i-1],...points[i],weight);}
    arc(col,x,y,rx,ry,a,b,w=1){
      if(b<=a||rx<.1)return;const n=Math.max(4,Math.min(64,Math.ceil((b-a)*Math.max(rx,ry)*this.s*.62)));
      const points=[];for(let i=0;i<=n;i++){const u=mix(a,b,i/n);points.push([x+Math.cos(u)*rx,y+Math.sin(u)*ry]);}this.path(col,points,w);
    }
  }
  function star(g,x,y,r,p){
    if(r<.5)return;g.poly(p[2],[[x,y-r],[x+r*.21,y-r*.25],[x+r,y],[x+r*.23,y+r*.2],[x,y+r],[x-r*.23,y+r*.24],[x-r,y],[x-r*.21,y-r*.22]]);
    if(r>2){g.line(p[4],x,y-r*.66,x,y+r*.66);g.line(p[4],x-r*.62,y,x+r*.62,y);}
  }
  function fitScale(scale,x,y,width,height,side,above,below){
    const available=Math.min((Math.min(x,width-x)-1)/side,(y-1)/above,(height-y-1)/below);
    return Math.min(scale,Math.max(.16,available));
  }
  // Medicine is painted on the same integer-pixel plate as skills. These small
  // silhouettes distinguish a pouch of herbs, a glass vial, and a revival stone.
  const medicineIcons={
    herb:[
      '  01   0  ',' 0120 120 ','  1221230 ','   014310 ','   011000 ','   544550 ',
      '  011210  ',' 01243210 ','0123332110','0123432110',' 01222110 ','  000000  '
    ],
    vial:[
      '   555   ','   151   ','  03330  ','   030   ','  03410  ',' 0343210 ',
      '034113210','031222210','034322110','033222110',' 0122110 ','  00000  '
    ],
    stone:[
      '    0    ','   040   ','  03430  ',' 0344330 ','034433210','043443210',
      '033243210',' 0323310 ','  03210  ','   010   ','    0    '
    ]
  };
  const greenMedicine=['#173c39','#21734e','#43ad65','#97e895','#f1ffce','#be9959'];
  const blueMedicine=['#192f55','#265784','#3e9acf','#83dcf1','#ecffff','#b78a56'];
  const amberMedicine=['#4a3542','#86553b','#c7914f','#f4d681','#fff6cb','#c18d56'];
  const violetMedicine=['#382d50','#705389','#ae7ebc','#e6b7de','#fff1df','#bd915e'];
  const medicine={
    heal:{ink:greenMedicine,icon:'herb',duration:720},
    mp:{ink:blueMedicine,icon:'vial',duration:730},
    mix:{ink:blueMedicine,icon:'vial',duration:850},
    revive:{ink:amberMedicine,icon:'stone',duration:970},
    buff:{ink:amberMedicine,icon:'vial',duration:740},
    cure:{ink:violetMedicine,icon:'vial',duration:760}
  };
  const feedingTime={duration:1220,impact:.56};
  const meatCuts={
    // The herb sprig, grilled steak, honey glaze, and star seal read at battle scale.
    meat:[
      '         gg  ', '      gg Glg ', '    ddGlGggd ', '  ddhhGHhssd ',
      ' dhhHHHhhsssd', 'dhhHHhmhhmssd', 'dhHHhmmmhmsdd', ' dhhmmhmmsd  ',
      '  dsshhssd   ', ' ddccsddd    ', 'dcwwcd       ', 'dwwcccd      ', ' ddccd       ', '   dd        '
    ],
    steak:[
      '    ddddd    ', '  ddhhHHhdd  ', ' dhHHHHHhmmd ', 'dhHHssHHhhmmd',
      'dhhsHhhsHHmsd', 'dhHHhhsHHhsmd', ' dHhhsHhhsmsd', '  dHHhHhsHmsd',
      '   dhhHHhmssd', '    dhhmmssd ', '     dssssd  ', '      dddd   '
    ],
    prime:[
      '        dddd ', '     dddHHhhd', '   ddhhHHHYhd', '  dhHHHhYhYmd',
      ' dhHYYhhYhmmd', 'dHHYhYhHYhmsd', 'dhYhhYhYhmssd', ' dHmhYHhmssd ',
      '  dhmYhmsdd  ', '  dccssdd    ', ' dcwwcd      ', ' dwwcccd     ', '  ddccd      ', '    dd       '
    ],
    royalMeat:[
      '       dggdd ', '    ddGllGHhd', '  ddhHGhhHmmd', ' dhhHHhYYhmsd',
      'dhhHHhYwYhmsd', 'dhHhYYYwYYYsd', 'dhHhhYwwwYmsd', ' dhmmYYwYYsd ',
      '  dhmhYwYsd  ', ' ddccshYdd   ', 'dcwwcddd     ', 'dwwcccd      ', ' ddccd       ', '   dd        '
    ],
    divineMeat:[
      '    w   w   w', '    Yw wYw wY', '    YYYYYYYYY', '  ddhYwYvYwYd',
      ' dhHHhvwwvhmd', 'dhHhhvvwwvvmd', 'dhhvvwwwwwwvd', ' dhmhvvwwvvmd',
      '  dhmhvwwvmd ', ' ddccshvvmd  ', 'dcwwcddddd   ', 'dwwcccd      ', ' ddccd       ', '   dd        '
    ]
  };
  const roastInk={d:'#392632',s:'#692f37',m:'#a64a3c',h:'#db7350',H:'#ffa663',Y:'#f7c849',
    c:'#bd9873',w:'#fff0bf',g:'#364d3e',G:'#568756',l:'#afd175',v:'#b48dff'};
  function roastSprite(g,id,turn){
    const rows=meatCuts[id]||meatCuts.meat;
    for(let row=0;row<rows.length;row++){
      for(let col=0;col<rows[row].length;col++){
        const ink=roastInk[rows[row][col]];if(!ink)continue;
        const x=col-6,y=row-6;
        if(turn===0)g.box(ink,x,y);
        else if(turn===1)g.box(ink,-y,x);
        else if(turn===2)g.box(ink,-x,-y);
        else g.box(ink,y,-x);
      }
    }
  }
  function feedingOrigin(field,fieldRect,rx,ry){
    const hand=field.querySelector('.bf-ally .bf-figure');
    const box=hand?.getBoundingClientRect();
    if(!box?.width||!box.height)return {x:fieldRect.width*rx*.26,y:fieldRect.height*ry*.83};
    return {x:(box.left-fieldRect.left+box.width*.35)*rx,
      y:(box.top-fieldRect.top+box.height*.53)*ry};
  }
  function feedingScene(ctx,width,height,id,point,origin,time,reduced){
    ctx.clearRect(0,0,width,height);
    const g=new PixelInk(ctx),s=clamp(.94,1.55,Math.min(width/190,height/128));
    const pad=9*s;
    // A decoded ally or enemy portrait can reflow the entire formation mid-throw.
    // Follow the receiving figure even when the field resizes during playback.
    const plate=ctx.canvas.getBoundingClientRect(),face=point.figure?.getBoundingClientRect();
    const live=face?.width&&face.height&&plate.width&&plate.height;
    const tx=live?(face.left-plate.left+face.width*.50)*width/plate.width:point.x;
    const ty=live?(face.top-plate.top+face.height*.44)*height/plate.height:point.y-point.boxH*.07;
    const sx=clamp(pad,width-pad,origin.x),sy=clamp(pad,height-pad,origin.y);
    // A quadratic arc has a visible sideways toss even in a single-file formation.
    const bow=tx<width*.5?1:-1;
    const cx=clamp(pad,width-pad,(sx+tx)/2+bow*Math.min(44,width*.19));
    const cy=Math.max(pad,Math.min(ty,sy)-Math.min(49,height*.24));
    function flight(u){
      const a=1-u;
      return [a*a*sx+2*a*u*cx+u*u*tx,a*a*sy+2*a*u*cy+u*u*ty];
    }
    const caught=time>=feedingTime.impact;
    if(!caught){
      const u=norm(.065,feedingTime.impact,time),[px,py]=flight(u);
      if(!reduced&&u>.07){
        for(let i=2;i>=0;i--){
          const end=Math.max(0,u-.055-i*.065),start=Math.max(0,end-.034);
          if(end<=start)continue;
          const a=flight(start),b=flight(end);
          a[1]+=(i%2?2:-2)*s;b[1]+=(i%2?2:-2)*s;
          g.line(['#ffdc98','#d79c69','#9e6d5c'][i],...a,...b,1);
        }
      }
      const turn=reduced?0:Math.min(3,Math.floor(u*3.7));
      roastSprite(g.child(reduced?tx:px,reduced?ty:py,s),id,turn);
      return;
    }
    const hit=norm(feedingTime.impact,.88,time);
    if(hit>=1)return;
    const burst=g.child(tx,ty,s),r=4+hit*10;
    if(hit<.62){
      // Two little jaw-shaped glints snap shut around the contact point.
      const gap=(1-hit/.62)*4;
      burst.path('#6e3b41',[[-4,-gap-2],[0,-gap],[4,-gap-2]]);
      burst.path('#fff2b8',[[-4,-gap-3],[0,-gap-1],[4,-gap-3]]);
      burst.path('#fed183',[[-3,gap+2],[0,gap],[3,gap+2]]);
    }
    for(let i=0;i<6;i++){
      const angle=i*TAU/6+.19,dx=Math.cos(angle),dy=Math.sin(angle);
      const x=dx*r,y=dy*r*.68;
      if(hit<.8)burst.line('#ad6b4a',x,y,x+dx*2,y+dy*2);
      burst.box(i%2?'#f9c878':'#ffefc3',x,y,hit<.38?2:1,1);
    }
  }
  function medicineMark(g,kind,y){
    const {icon,ink}=medicine[kind],rows=medicineIcons[icon];
    for(let row=0;row<rows.length;row++){
      for(let col=0;col<rows[row].length;col++){
        const shade=rows[row][col];
        if(shade!==' ')g.box(ink[shade],col-5,row+y-7);
      }
    }
  }
  function gatherHerbs(g,t,seed){
    for(let i=0;i<9;i++){
      const u=norm(.06+(i%3)*.055,.68+(i%3)*.045,t);
      if(u<=0||u>=1)continue;
      const a=(i+hash(i,seed)*.35)*TAU/9+.9*u,r=(22+i%3)*(1-u*u);
      const x=Math.cos(a)*r,y=Math.sin(a)*r*.70-1;
      g.box(greenMedicine[1],x+1,y,2,2);
      g.box(greenMedicine[3],x,y,2,1);g.box(greenMedicine[4],x,y-1);
      if(i%3===0)g.box(greenMedicine[2],x+Math.cos(a)*3,y+Math.sin(a)*3);
    }
    const cross=peak(t,.55,.71,.96);
    if(cross>0){
      const arm=1+Math.round(cross*4),y=-1;
      g.line(greenMedicine[1],-arm,y,arm,y,3);g.line(greenMedicine[1],0,y-arm,0,y+arm,3);
      g.line(greenMedicine[3],-arm,y,arm,y);g.line(greenMedicine[4],0,y-arm,0,y+arm);
    }
  }
  function riseDew(g,t){
    for(let i=0;i<8;i++){
      const u=norm(.03+i*.046,.58+i*.053,t);
      if(u<=0||u>=1)continue;
      const a=i*2.4+u*1.5,x=Math.sin(a)*(6+i%3*3),y=14-u*(26+4*(i%3));
      const p=blueMedicine;
      g.box(p[0],x-1,y,3,2);g.box(p[1],x,y+2,1,3);
      g.box(p[2],x-1,y-1,3,2);g.box(p[3],x,y-2,1,3);g.box(p[4],x-1,y);
      if(i%2===0)g.box(p[2],x,y+6);
    }
    const light=peak(t,.40,.68,.97);
    if(light>0)star(g,0,-4-Math.round(norm(.40,.97,t)*7),6*light,blueMedicine);
  }
  function medicineScene(ctx,width,height,kind,points,time,seed){
    ctx.clearRect(0,0,width,height);
    if(time<=0||time>=1)return;
    const root=new PixelInk(ctx),p=medicine[kind].ink;
    // Hold each drawing for a short beat like the hand-stepped walking sprites.
    const t=Math.round(time*21)/21;
    for(const [index,point] of points.entries()){
      const targetScale=clamp(.52,2.3,Math.min(point.boxW,point.boxH)/28);
      const s=fitScale(targetScale,point.x,point.y,width,height,26,28,22);
      const g=root.child(point.x,point.y,s);
      if(kind==='heal'||kind==='mix')gatherHerbs(g,t,seed+index);
      if(kind==='mp'||kind==='mix')riseDew(g,t);
      if(kind==='buff'){
        // Gold chevrons climb beside the vial and meet in a glint.
        for(let i=0;i<3;i++){
          const u=norm(.05+.1*i,.76+.1*i,t);
          if(u<=0||u>=1)continue;
          const y=12-26*u,x=14-11*u*u;
          for(const side of [-x,x]){
            g.path(p[1],[[side-3,y+3],[side,y],[side+3,y+3]]);
            g.path(p[3],[[side-3,y+2],[side,y-1],[side+3,y+2]]);
          }
        }
        const light=peak(t,.5,.75,.98);
        if(light>0)star(g,0,-15,7*light,p);
      }
      if(kind==='revive'){
        for(let i=0;i<3;i++){
          const u=norm(.05+i*.10,.71+i*.09,t);
          if(u<=0||u>=1)continue;
          const y=13-26*u,r=10+7*Math.sin(Math.PI*u);
          g.arc(p[1],0,y+1,r,4,0,TAU);
          g.arc(p[3],0,y,r,4,0,TAU);
          g.arc(p[4],0,y,r,4,.40,1.46);
        }
        const flare=peak(t,.53,.73,.97);
        if(flare>0){
          star(g,0,-4,12*flare,p);
          for(let i=0;i<6;i++){
            const a=i*TAU/6,r=9+8*norm(.53,.97,t);
            star(g,Math.cos(a)*r,-4+Math.sin(a)*r*.78,3*flare,p);
          }
        }
      }
      if(kind==='cure'){
        // A lavender wrap moves up the body, opening into small silver flecks.
        for(let i=0;i<2;i++){
          const u=norm(.07+i*.12,.71+i*.12,t);
          if(u<=0||u>=1)continue;
          const y=10-21*u,r=10+4*Math.sin(Math.PI*u),a=i*Math.PI+u*TAU;
          g.arc(p[1],0,y+1,r,4,a,a+Math.PI*1.36,2);
          g.arc(p[3],0,y,r,4,a,a+Math.PI*1.36);
          star(g,Math.cos(a)*r,y+Math.sin(a)*4,2.8,p);
        }
        const u=norm(.52,1,t);
        if(u>0&&u<1){
          for(let i=0;i<7;i++){
            const a=i*TAU/7+.25,r=7+13*u;
            star(g,Math.cos(a)*r,Math.sin(a)*r*.68-5,3*(1-u),p);
          }
        }
      }
      if(t<.55)medicineMark(g,kind,Math.round(-6-5*norm(0,.46,t)));
    }
  }
  function strikeScene(ctx,width,height,desc,points,elapsed,seed,reduced=false){
    ctx.clearRect(0,0,width,height);
    if(!points.length || elapsed<=0 || elapsed>=1)return;
    const root=new PixelInk(ctx);
    const t=reduced ? (desc.followup ? .32 : .71) : BattleFXScore.exposure(desc,elapsed);
    const score=reduced ? {...desc,reduced:true} : desc;
    if(t<=0)return;

    // The sign is read once for the whole formation. The lit material then visits each recipient.
    if(!reduced && (score.tier>=3 || score.all)){
      const aim=points.reduce((v,p)=>({x:v.x+p.x,y:v.y+p.y,s:v.s+p.scale}),{x:0,y:0,s:0});
      const middleX=aim.x/points.length,middleY=aim.y/points.length;
      const span=Math.max(...points.map(p=>p.x))-Math.min(...points.map(p=>p.x));
      let sceneScale=Math.max(aim.s/points.length*1.28,span/53);
      sceneScale=Math.min(sceneScale,2.15,width/72,height/65);
      const anchor=root.child(clamp(34*sceneScale,width-34*sceneScale,middleX),
        clamp(31*sceneScale,height-22*sceneScale,middleY),sceneScale);
      BattleStageArt.paint(anchor,score,t);
    }
    if(score.cameo && !reduced){
      const center=points.reduce((acc,p)=>({x:acc.x+p.x,y:acc.y+p.y,s:acc.s+p.scale}),{x:0,y:0,s:0});
      const scale=Math.min(center.s/points.length*1.15,width/60,height/68);
      const x=center.x/points.length,y=center.y/points.length;
      const side=x<width/2?1:-1;
      const local=root.child(clamp(24*scale,width-24*scale,x+side*18*scale),
        clamp(35*scale,height-7*scale,y-3*scale),scale);
      BattleCameos.play(local,score.cameo,t,score.impact);
    }

    points.forEach((p,i)=>{
      const outcomes=p.outcomes||[];
      // Limit each silhouette to its lane; tier and size still affect poses and debris.
      let scale=p.scale*(desc.tier>=3?1.20:desc.tier===0?1.04:1.12);
      for(const q of points){
        if(q!==p && Math.abs(q.y-p.y)<22*scale){
          const gap=Math.abs(q.x-p.x);
          if(gap>0)scale=Math.min(scale,Math.max(.40,gap/52));
        }
      }
      scale=fitScale(scale,p.x,p.y,width,height,31,36,24);
      const body=root.child(p.x,p.y,scale);
      const missed=outcomes.some(o=>o.type==='miss')&&!outcomes.some(o=>o.type==='damage');
      const local=missed && score.material!=='double'?body.child(p.x>width/2?-7:7,-3):body;
      if(score.channel==='contact'){
        PixelContact.draw(local,score,t,seed+i,outcomes);
      }else{
        PixelElements.draw(local,score,t,seed+i);
        if(score.mark && !reduced && t>=score.impact-.15 && t<score.impact+.19){
          const strike=clamp(0,.99,.5+(t-score.impact)*2.6);
          PixelContact.draw(local.child(0,1,.72),{...score,material:score.mark,impact:.5},strike,seed+i,outcomes);
        }
      }
      PixelContact.reaction(body,outcomes,t,seed+i,score);
    });
  }
  function targetNode(field,unit){
    let el=unit?.nodeType===1?unit:null;
    if(!el){const key=keyOf(unit);el=Array.from(field.querySelectorAll('[data-battle-unit]')).find(n=>n.dataset.battleUnit===key);}
    return el;
  }
  function rectFor(el){
    if(!el)return null;
    const figure=el.matches('img,.bf-creature,.bf-figure')?el:el.querySelector('.bf-figure .bf-creature, .bf-figure img, .bf-creature, .bf-figure, img')||el;
    const rect=figure.getBoundingClientRect();if(rect.width&&rect.height)return rect;
    // Newly inserted local portraits can be waiting for their intrinsic image size.
    const fallback=el.querySelector('.bf-figure')||el.closest('.bf-figure')||el;
    const r=fallback.getBoundingClientRect();return r.width&&r.height?r:null;
  }
  // Images are in the document (embedded in the standalone edition). The first
  // playback waits for decoding before starting its audio and animation clocks.
  const atlases=Object.create(null);
  const decoded=new Map();
  function signatureCut(id) {
    if(id==='signature826')return window.StarforgeFX;
    if(id==='signature834')return window.MoonveilFX;
    return null;
  }
  // Kachivaru is 46 × 42 source pixels. Its visible object-fit image in the
  // theatre can be much smaller than the figure box around it.
  function signaturePixelPitch(field,actor) {
    const portraits=Array.from(field.querySelectorAll('.bf-figure img'));
    const kachivaru=portraits.find(im=>im.dataset.species==='826');
    if(kachivaru){
      const r=kachivaru.getBoundingClientRect();
      if(r.width&&r.height)return Math.min(r.width/46,r.height/42);
    }
    const actorNode=targetNode(field,actor);
    if(field.dataset.formation==='ranked'){
      const side=actorNode?.closest('.bf-enemy')?'enemySmallPitch':'allySmallPitch';
      const pitch=Number(field.dataset[side]);
      if(pitch>0)return pitch;
    }
    const slot=actorNode?.querySelector('.bf-figure')||portraits[0]?.parentElement;
    if(!slot)return 1;
    // In the theatre portraits retain their intrinsic width. In combat both
    // teams fit their portraits to their slots, including a hypothetical 826.
    if(field.id==='labField'){
      const im=slot.querySelector('img');
      if(im?.naturalWidth&&im.naturalHeight){
        const r=im.getBoundingClientRect();
        if(r.width&&r.height)return Math.min(r.width/im.naturalWidth,r.height/im.naturalHeight);
      }
      return 1;
    }
    const r=slot.getBoundingClientRect();
    return r.width&&r.height?Math.min(r.width/46,r.height/42):1;
  }
  function drawSignature(ctx,cut,width,height,time,points,resources,reduced){
    ctx.save();
    try{
      // Keep stage coordinates and choreography independent of raster density.
      ctx.setTransform(ctx.canvas.width/width,0,0,ctx.canvas.height/height,0,0);
      ctx.clearRect(0,0,width,height);
      ctx.imageSmoothingEnabled=false;
      cut.draw(ctx,width,height,reduced?cut.impact:time,points,resources,reduced);
      // The atlas remains the original performance. Read the actual outcome to add a small
      // per-target status seal on the release beat, after the pictured moon has struck.
      const tick=reduced ? .78 : Math.floor(time*42)/42;
      if(tick>cut.impact){
        for(const p of points){
          const states=(p.outcomes||[]).filter(e=>e.type==='state' && e.status && !e.cleared && !e.blocked);
          if(!states.length)continue;
          const g=new PixelInk(ctx,p.x,p.y-(p.boxH||20*p.scale)*.18,p.scale);
          PixelContact.reaction(g,states,tick,0,{impact:cut.impact});
        }
      }
    }finally{ctx.restore();}
  }
  function prepare(id){
    const prefix=id==='signature826'?'starforge':id==='signature834'?'moonveil':null;
    if(!prefix)return Promise.resolve(true);
    if(!decoded.has(prefix)){
      const elements=Array.from(document.querySelectorAll('#signatureArt [data-atlas]')).filter(im=>im.dataset.atlas.startsWith(prefix));
      const load=async image=>{
        if(image.decode)await image.decode();
        else if(!image.complete)await new Promise((resolve,reject)=>{
          image.addEventListener('load',resolve,{once:true});
          image.addEventListener('error',reject,{once:true});
        });
        if(!image.naturalWidth)throw new Error('演出画像を読み込めません');
        atlases[image.dataset.atlas]=image;
      };
      decoded.set(prefix,Promise.all(elements.map(load)).then(()=>elements.length>0,()=>false));
    }
    return decoded.get(prefix);
  }
  const running=new WeakMap();
  function skip(field){const active=running.get(field);if(active)active.finish();}
  function play(field,event={},opts={}){
    skip(field);
    let impacted=false,followed=false;
    const impact=()=>{if(!impacted){impacted=true;opts.onImpact?.();}};
    const followup=()=>{if(!followed){followed=true;opts.onFollowup?.();}};
    let thirdDone=false;
    const third=()=>{if(!thirdDone){thirdDone=true;opts.onThird?.();}};
    const settle=()=>{impact();followup();third();};
    if(!field?.isConnected||opts.signal?.aborted||document.hidden){settle();return Promise.resolve();}
    const key=event.skill||event.id||'hit',actor=opts.actor||event.actor||{};
    if(event.type==='action' && !opts.legacyFX && (window.NovaFX?.has(key)||opts.royalCall&&window.NovaFX)){
      return NovaFX.play(field,event,{...opts,onImpact:impact,onFollowup:followup,onThird:third},{running,settle,describe,targetNode});
    }
    if(event.type==='action' && window.LiveSkillFX?.has(key)){
      return LiveSkillFX.play(field,event,opts,{running,prepare,atlases,settle});
    }
    const isMeat=event.type==='item'&&event.kind==='meat';
    const itemKind=isMeat?'meat':event.type==='item'&&Object.hasOwn(medicine,event.kind)?event.kind:null;
    const desc=isMeat?feedingTime:itemKind?{duration:medicine[itemKind].duration,impact:.64}:
      describe(key,actor,opts.action||window.BattleData?.ACTIONS?.[key],opts.normalStyle);
    const cut=signatureCut(key);
    const scored=!cut&&!isMeat&&!itemKind;
    const outcomes=Array.isArray(event.outcomes)?event.outcomes:[];
    if(desc.action?.thirdHitChance && outcomes.some(o=>o.hitIndex===3)){
      desc.frameCount=Math.ceil(desc.frameCount*1.35);
      desc.duration=Math.round(desc.frameCount*1000/desc.fps);
      desc.impact=.23;desc.followup=.5;desc.third=.77;
    }
    const restorative=desc.kind==='heal'||desc.kind==='revive';
    const recovery=scored && window.HealingSound?.kind(desc,outcomes,{legacyCleanse:opts.legacyCleanse});
    let targets=Array.isArray(opts.targets)?opts.targets.slice():[];
    if(!targets.length)targets=Array.isArray(event.targets)?event.targets.slice():[];
    if(!targets.length)targets=Array.from(new Set(outcomes.map(o=>o.target).filter(k=>k!=null)));
    if(!targets.length)targets=[actor];
    if(isMeat)targets=targets.slice(0,1);
    const fieldRect=field.getBoundingClientRect();
    if(fieldRect.width<2||fieldRect.height<2){settle();return Promise.resolve();}
    const grid=cut?Math.max(1,fieldRect.width/576,fieldRect.height/456):Math.max(1.25,fieldRect.width/400,fieldRect.height/214);
    const sceneWidth=Math.max(1,Math.round(fieldRect.width/grid)),sceneHeight=Math.max(1,Math.round(fieldRect.height/grid));
    const canvas=document.createElement('canvas');canvas.width=sceneWidth;canvas.height=sceneHeight;
    canvas.className='bf-effect-canvas';canvas.setAttribute('aria-hidden','true');
    if(cut)canvas.dataset.signature=key;
    if(itemKind)canvas.dataset.itemFx=itemKind;
    Object.assign(canvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',imageRendering:'pixelated',pointerEvents:'none',zIndex:'3'});
    const ctx=canvas.getContext('2d');if(!ctx){settle();return Promise.resolve();}
    const rx=canvas.width/fieldRect.width,ry=canvas.height/fieldRect.height;
    const origin=isMeat?feedingOrigin(field,fieldRect,rx,ry):null;
    const ranked=field.dataset.formation==='ranked',points=[];
    const portraits=[];
    for(const u of targets){
      const el=targetNode(field,u);
      // The ranked stage aligns visible feet. Transparent source padding and
      // the width of the formation slot must not displace a hit from the body.
      const figure=ranked && (el?.closest('.bf-figure')||el?.querySelector('.bf-figure'));
      const r=figure?figure.getBoundingClientRect():rectFor(el);if(!r||!r.width||!r.height)continue;
      const outcomesAt=outcomes.filter(o=>String(o.target)===keyOf(u));
      const x=(r.left-fieldRect.left+r.width*.50)*rx,y=(r.top-fieldRect.top+r.height*.51)*ry;
      let scale=clamp(.56,1.57,Math.min(r.width*rx,r.height*ry)/36);
      // A small target at a rank's edge can still receive a full shock ring
      // or spell glyph without moving the strike away from its center.
      if(ranked)scale=fitScale(scale,x,y,sceneWidth,sceneHeight,28,27,24);
      const point={x,y,scale,boxW:r.width*rx,boxH:r.height*ry,outcomes:outcomesAt,ranked};
      if(isMeat)point.figure=figure||el;
      points.push(point);
      if(cut){
        const sprite=el.matches('img')?el:el.querySelector('.bf-figure img, img.bf-creature');
        if(sprite)portraits.push({sprite,point});
      }
    }
    if(!points.length){settle();return Promise.resolve();}
    if(points.length>1)desc.all=true;
    const reduced=opts.reduced??window.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
    const speed=Number(opts.speed)||1,duration=(reduced?(isMeat?460:cut?360:190):desc.duration)/clamp(.25,6,speed);
    const seed=++visualSerial*7919;ctx.imageSmoothingEnabled=false;field.appendChild(canvas);
    return new Promise((resolve,reject)=>{
      let handle=0,done=false,start=0,stopFoley,lastExposure=-1;
      const visibility=()=>{if(document.hidden)finish();};
      function finish(err){
        if(done)return;done=true;cancelAnimationFrame(handle);if(running.get(field)?.finish===finish)running.delete(field);
        document.removeEventListener('visibilitychange',visibility);opts.signal?.removeEventListener('abort',abort);canvas.remove();stopFoley?.();
        try{settle();}catch(e){reject(e);return;}if(err)reject(err);else resolve();
      }
      const abort=()=>finish();
      running.set(field,{finish});document.addEventListener('visibilitychange',visibility);opts.signal?.addEventListener('abort',abort,{once:true});
      function frame(now){
        if(done)return;
        try{
          const t=clamp(0,1,(now-start)/duration);
          if(t>=desc.impact && !impacted){
            if(recovery)window.HealingSound.play(recovery);
            else if(isMeat)window.GameSound?.play('talk');
            else if(cut && reduced)stopFoley=window.SignatureFoley?.contact(key);
            else if(reduced&&!itemKind&&!restorative)stopFoley=MaterialFoley.contact(desc,outcomes);
            impact();
          }
          if(desc.followup&&t>=desc.followup&&!followed){
            followup();
          }
          if(desc.third&&t>=desc.third&&!thirdDone)third();
          if(t>=1){finish();return;}
          // Reduced motion holds one legible pixel illustration rather than moving the target.
          if(cut){
            drawSignature(ctx,cut,sceneWidth,sceneHeight,t,points,atlases,reduced);
          }else if(isMeat){
            feedingScene(ctx,sceneWidth,sceneHeight,key,points[0],origin,t,reduced);
          }else if(itemKind){
            medicineScene(ctx,canvas.width,canvas.height,itemKind,points,reduced ? .43 : t,seed);
          }else {
            const exposure=reduced ? 0 : BattleFXScore.exposure(desc,t);
            if(exposure!==lastExposure){
              strikeScene(ctx,canvas.width,canvas.height,desc,points,reduced ? .71 : t,seed,reduced);
              lastExposure=exposure;
            }
          }
          handle=requestAnimationFrame(frame);
        }catch(e){finish(e);}
      }
      function begin(ready){
        if(done)return;
        if(!ready || document.hidden){finish();return;}
        // object-fit:contain may letterbox the pixel portrait inside its CSS
        // box. The rear FX layer uses these exact pixels as its occlusion mask.
        for(const {sprite,point} of portraits){
          if(!sprite.naturalWidth||!sprite.naturalHeight)continue;
          const box=sprite.getBoundingClientRect();
          const fit=Math.min(box.width/sprite.naturalWidth,box.height/sprite.naturalHeight);
          if(!fit)continue;
          Object.assign(point,{sprite,
            spriteX:(box.left-fieldRect.left+box.width/2)*rx,spriteY:(box.top-fieldRect.top+box.height/2)*ry,
            spriteW:sprite.naturalWidth*fit*rx,spriteH:sprite.naturalHeight*fit*ry
          });
        }
        if(cut){
          const pitch=Math.max(.75,signaturePixelPitch(field,actor));
          canvas.width=Math.max(1,Math.round(fieldRect.width/pitch));
          canvas.height=Math.max(1,Math.round(fieldRect.height/pitch));
          if(!reduced)stopFoley=window.SignatureFoley?.start(key,duration,cut.impact);
        }
        if(scored && !reduced && !restorative && !recovery)stopFoley=MaterialFoley.start(desc,duration,outcomes);
        start=performance.now();frame(start);
      }
      if(cut){
        const pending=portraits.filter(({sprite})=>!sprite.complete&&sprite.decode).map(({sprite})=>sprite.decode().catch(()=>{}));
        Promise.all([prepare(key),...pending]).then(([ready])=>begin(ready)).catch(finish);
      }else begin(true);
    });
  }
  // Same choreography used by the review contact sheets and replayable previews.
  function drawFrame(canvas,id,progress,opts={}){
    if(!opts.legacyFX && window.NovaFX?.has(id)){
      return NovaFX.draw(canvas,id,clamp(0,1,progress)*NovaFX.timing(id).duration,{...opts,pts:opts.points});
    }
    const desc=describe(id,opts.actor,opts.action||window.BattleData?.ACTIONS?.[id],opts.normalStyle);
    const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
    const points=opts.points||[{x:canvas.width/2,y:canvas.height*.55,scale:Math.min(canvas.width/90,canvas.height/76),outcomes:[]}];
    const cut=signatureCut(id);
    if(cut){
      drawSignature(ctx,cut,canvas.width,canvas.height,clamp(0,1,progress),points,opts.resources||atlases,!!opts.reduced);
      return;
    }
    strikeScene(ctx,canvas.width,canvas.height,desc,points.map(p=>({...p,outcomes:p.outcomes||[]})),clamp(0,1,progress),opts.seed??7,!!opts.reduced);
  }
  function playItem(field,preview,opts={}){
    if(!preview||(!Object.hasOwn(medicine,preview.kind)&&preview.kind!=='meat')||!preview.targets?.length)return Promise.resolve();
    return play(field,{type:'item',id:preview.id,kind:preview.kind,targets:preview.targets},opts);
  }
  return Object.freeze({describe,play,playItem,skip,drawFrame,prepare,normals,finishers,speciesOverrides});
})();
