/* Battle staging reuses the route paintings with an independent near ground. */
(() => {
  'use strict';
  const environments = [
    ['苔灯りの坑道','cave','苔の岩壁と坑道灯'],
    ['水鏡の空洞','water','水面の反射と青い岩の岸',.51,.81],
    ['熾火の裂け目','fire','溶岩に照らされた黒い岩盤',.62,.82],
    ['ささやきの露洞','water','鍾乳石と滝、湿った石床',.39,.81],
    ['鉄根の迷路','cave','鉄の根が張り出した石床',.49,.80],
    ['灰帆の隠れ道','ridge','雲を望む断崖と岩棚',.64,.78],
    ['夜玻璃洞','shadow','夜色の結晶と黒い玻璃床',.52,.79],
    ['鳴砂の回廊','ruin','陽の差す回廊と砂岩床',.57,.80],
    ['雪羽の谷','ice','雪山と吹きさらしの雪棚',.56,.81],
    ['金綿の祠','shrine','朱の鳥居と夕暮れの古い石段',.52,.83],
    ['腐葉の庭','forest','巨木と木漏れ日、落ち葉の広場',.53,.81],
    ['星を割る断層','ridge','地層の崖と段になった岩床',.54,.79],
    ['月映しの沼','water','月影、水草と湿地の岸辺',.43,.82],
    ['赤熱の鉱床','fire','赤熱した岩と廃坑の線路',.59,.80],
    ['影爪の穴','shadow','鋭い岩陰と獣道',.63,.79],
    ['凍れる海底','ice','氷柱と凍りついた海底',.49,.81],
    ['紫電の裂孔','shadow','紫電の裂け目と濡れた岩床',.53,.81],
    ['雷綿の高塔','ridge','嵐雲の下の塔と濡れた足場',.53,.82],
    ['月蝕の翼廊','ruin','月食を望む回廊と古い石畳',.49,.80],
    ['星脈の天測台','shrine','星空と天球儀、観測台の石畳',.65,.82]
  ];
  const routes = environments.map(([name,theme,detail,focus=.5,floor=.8],index)=>{
    const id=index===0?'moss-mine':'route-'+String(index).padStart(2,'0');
    return Object.freeze({id,name,theme,detail,focus,floor,art:index===0?'mine':id});
  });
  const arena=Object.freeze({id:'arena',name:'格闘場',theme:'arena',detail:'夜空の格闘場と篝火',art:'arena'});
  const ancient=Object.freeze({id:'ancient',name:'古戦場',theme:'ruin',detail:'欠けた列柱と古い円形闘場',art:'ancient'});
  const harbor=Object.freeze({id:'story-harbor',name:'灯台街',theme:'town',detail:'灯台と港町の海辺',art:'harbor'});
  const terrace=Object.freeze({id:'story-terrace',name:'星灯城周辺',theme:'shrine',detail:'石造りの高台',focus:.6,floor:.8,art:'route-19'});
  const catalog=Object.freeze([...routes,arena,ancient,harbor,terrace,
    Object.freeze({id:'eldora',name:'黄金郷エルドラ',theme:'ruin',detail:'金をあしらった列柱と青緑の石床',focus:.5,floor:.8,art:'eldora'}),
    Object.freeze({id:'r45-mugen',name:'果てなき螺旋回廊',theme:'ruin',detail:'青い星空に浮かぶ螺旋回廊と古代の石床',focus:.49,floor:.80,art:'r45-mugen'}),
    Object.freeze({id:'r45-senya',name:'時忘れの戦野',theme:'ruin',detail:'夕映えの廃城と荒れた古戦場',focus:.49,floor:.80,art:'r45-senya'}),
    Object.freeze({id:'r45-seiki',name:'始祖の聖域',theme:'shrine',detail:'生命の結晶と白大理石の聖域',focus:.49,floor:.80,art:'r45-seiki'})
  ]);
  const scenes=new Map(catalog.map(scene=>[scene.id,scene]));
  const themes=Object.freeze({
    moss:'moss-mine',cave:'moss-mine',water:'route-01',ember:'route-02',fire:'route-02',
    quartz:'route-04',sky:'route-05',ridge:'route-05',night:'route-06',shadow:'route-06',
    ice:'route-08',ruin:'route-18',shrine:'route-19',forest:'route-10',town:'story-harbor'
  });
  const townRooms=Object.freeze({
    gate:'story-terrace',hall:'story-terrace',corridor:'story-terrace',throne:'story-terrace',
    arenaExterior:'arena',arenaInterior:'arena',arenaFloor:'arena'
  });

  function resolve(battle,location={}) {
    if(battle?.kind==='arena')return arena;
    if(battle?.dungeonEvent?.kind==='ancient')return ancient;
    const route=location?.route;
    const declared=scenes.get(location?.backgroundId) ?? scenes.get(route?.backgroundId) ??
      scenes.get(route?.id) ?? scenes.get(typeof route==='string'?route:'');
    if(declared)return declared;
    const theme=location?.theme ?? route?.definition?.theme ?? route?.theme;
    if(Object.hasOwn(themes,theme))return scenes.get(themes[theme]);
    if(Number.isInteger(battle?.dungeonId) && routes[battle.dungeonId])return routes[battle.dungeonId];
    if(location?.area==='town')return scenes.get(townRooms[location.room]) ?? harbor;
    return routes[0];
  }

  // In the standalone edition the CSS already contains the image. In the
  // split edition start the shared request at reception, before the first wave.
  let arenaImage=null;
  async function arenaUrl(src) {
    const signal=window.AbortSignal?.timeout?.(16000);
    const response=await fetch(src,{signal});
    if(!response.ok)throw Error('Arena background unavailable');
    // A second CSS request can miss even a successfully decoded image when
    // HTTP caching is disabled. Retain just this small PNG for this document.
    const url=URL.createObjectURL(await response.blob());
    try {
      const image=new Image();
      image.src=url;
      await image.decode();
      return url;
    } catch(error) {
      URL.revokeObjectURL(url);
      throw error;
    }
  }
  function prepareArena() {
    if(arenaImage)return arenaImage;
    const sheet=document.querySelector('link[href="css/battle.css"]');
    if(!sheet || location.protocol==='file:' || !window.fetch ||
       !URL.createObjectURL || !HTMLImageElement.prototype.decode)return null;
    const src=new URL('../assets/battle/arena-g.png',sheet.href).href;
    arenaImage=new Promise(resolve=>{
      let finished=false,retried=false,failures=0;
      function request(retry) {
        arenaUrl(retry ? src+'?retry=1' : src).then(url=>{
          if(finished){URL.revokeObjectURL(url);return;}
          finished=true;
          clearTimeout(timer);
          resolve(url);
        },()=>{
          if(finished)return;
          window.SeimyakuDiagnostics?.note('arena-image-error');
          if(++failures===2)resolve(null);
          else again();
        });
      }
      function again() {
        if(finished||retried)return;
        retried=true;
        clearTimeout(timer);
        window.SeimyakuDiagnostics?.note('arena-image-retry');
        request(true);
      }
      const timer=setTimeout(again,2000);
      request(false);
    }).then(image=>{
      if(!image)arenaImage=null;
      return image;
    });
    return arenaImage;
  }

  const loads=new Map();
  function loadPainting(art) {
    if(!loads.has(art)){
      const src=art==='eldora'?DungeonIntro.illustration(art).src:document.getElementById('routeIntroImages')?.content
        .querySelector('[data-dungeon-art="'+art+'"]')?.getAttribute('src');
      loads.set(art,new Promise(resolve=>{
        if(!src){resolve(null);return;}
        const image=new Image();
        image.onload=()=>resolve(image);
        image.onerror=()=>{
          loads.delete(art);
          window.SeimyakuDiagnostics?.note('battle-image-error');
          resolve(null);
        };
        image.src=src;
      }));
    }
    return loads.get(art);
  }
  function canvas(width,height) {
    const plane=document.createElement('canvas');
    plane.width=width;
    plane.height=height;
    return plane;
  }
  function shade(ctx,width,height) {
    const wash=ctx.createLinearGradient(0,0,0,height);
    wash.addColorStop(0,'#10182108');
    wash.addColorStop(.35,'#1017200c');
    wash.addColorStop(.55,'#11162130');
    wash.addColorStop(.8,'#10151a10');
    wash.addColorStop(1,'#10182257');
    ctx.fillStyle=wash;
    ctx.fillRect(0,0,width,height);
  }
  function paintLandscape(plane,image,scene,portrait) {
    const ctx=plane.getContext('2d'), {width,height}=plane;
    const sw=image.naturalWidth,sh=image.naturalHeight;
    const cropWidth=portrait?Math.round(sw*.64):sw;
    const sx=Math.round((sw-cropWidth)*scene.focus);
    const landscapeHeight=Math.round(height*(portrait?.74:.77));
    const nearTop=Math.round(height*.49);
    const sourceTop=Math.round(sh*scene.floor);
    ctx.imageSmoothingEnabled=false;
    // The existing ground pixels make the shore, forest floor, ice, or paving
    // adjacent to both teams. A feather uses the same painting on both passes.
    ctx.drawImage(image,sx,0,cropWidth,sh,0,0,width,landscapeHeight);
    const near=canvas(width,height-nearTop), floor=near.getContext('2d');
    floor.imageSmoothingEnabled=false;
    floor.drawImage(image,sx,sourceTop,cropWidth,sh-sourceTop,0,0,near.width,near.height);
    floor.globalCompositeOperation='destination-in';
    const alpha=floor.createLinearGradient(0,0,0,Math.round(height*.23));
    alpha.addColorStop(0,'transparent');
    alpha.addColorStop(.62,'#0009');
    alpha.addColorStop(1,'black');
    floor.fillStyle=alpha;floor.fillRect(0,0,near.width,near.height);
    ctx.drawImage(near,0,nearTop);
    shade(ctx,width,height);
  }

  function paintAncient(plane) {
    const ctx=plane.getContext('2d'), {width:w,height:h}=plane, horizon=Math.round(h*.43), middle=w/2;
    const rect=(color,x,y,width,height=1)=>{
      ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),Math.round(width),Math.round(height));
    };
    const poly=(color,points)=>{
      ctx.fillStyle=color;ctx.beginPath();
      points.forEach(([x,y],i)=>i===0?ctx.moveTo(x,y):ctx.lineTo(x,y));
      ctx.fill();
    };
    const hash=(x,y)=>((Math.imul(x+10007,1153035691)^Math.imul(y+10009,1274126177))>>>7);
    const stone=['#423a3b','#4b4140','#564944','#60524a','#6b584c'];
    for(let y=0;y<horizon;y+=2){
      const band=y/horizon;
      rect(band<.29?'#202531':band<.65?'#2d2933':'#4b353c',0,y,w,2);
    }
    for(let i=0;i<75;i++){
      const roll=hash(i,15),x=roll%w,y=(roll>>>9)%Math.max(1,horizon-35);
      rect(i%9===0?'#8c7261':'#544950',x,y,i%9===0?2:1);
    }
    // Layer the ridge silhouettes first so the warm stone reads against the cool sky.
    for(let layer=0;layer<2;layer++){
      const color=layer?'#3e363e':'#554248';
      const edge=horizon-h*(layer?.21:.29);
      for(let x=0;x<w;x+=3){
        const wave=Math.sin(x*.05+layer)*.39+Math.cos(x*.021+layer)*.61;
        const top=edge+Math.round(wave*11)+hash(x,42+layer)%4;
        rect(color,x,top,3,horizon-top);
      }
    }
    for(let row=0;row<5;row++){
      const y=horizon-39+row*8;
      for(let i=-1;i<=14;i++){
        const x=i*w/14+(row%2)*w/28, mixed=hash(i,row);
        const height=row===0?4+(mixed%8):8;
        rect(stone[mixed%3],x,y-height,w/14-2,height);
        if((mixed%3)!==0)rect(stone[3],x,y-height,w/14-3,1);
        for(let j=0;j<5;j++){
          const mark=hash(i*9+j,row);
          rect(stone[(mark>>>8)%5],x+mark%Math.round(w/14-5),y-height+(mark>>>5)%height,2);
        }
      }
    }
    // Broken columns and arch in the far stand, built in distinct ash blocks.
    for(const [position,height] of [[.14,.26],[.3,.29],[.7,.23],[.86,.32]]){
      const x=position*w,top=Math.round(horizon-height*h),columnWidth=Math.round(w*.055);
      rect('#3b3235',x-columnWidth*.54,top,columnWidth,horizon-top);
      for(let y=top;y<horizon;y+=6){
        const roll=hash(Math.round(x),y);
        rect(stone[2+roll%3],x-columnWidth*.48,y,columnWidth*.76,5);
        rect('#8c705a',x-columnWidth*.46,y,2,4);
        rect('#4c3d3c',x-columnWidth*.28,y+2,1+roll%3,3);
        rect(stone[4],x+columnWidth*.13,y+1,1,2);
      }
      rect('#51413e',x-columnWidth*.77,horizon-6,columnWidth*1.5,7);
      rect('#786151',x-columnWidth*.69,horizon-7,columnWidth*1.35,1);
      rect('#6b5447',x-columnWidth*.55,top-3,columnWidth*1.09,3);
      rect('#9c7e64',x-columnWidth*.58,top-3,columnWidth*.74,1);
    }
    const archY=horizon-h*.32, archWidth=w*.205, archHeight=h*.18;
    for(let degree=-168;degree<=-12;degree+=7){
      const rad=degree*Math.PI/180,next=(degree+6)*Math.PI/180;
      const at=(x,y,n)=>[middle+Math.cos(n)*archWidth*x,archY+archHeight+Math.sin(n)*archHeight*y];
      poly(stone[2+hash(degree,72)%3],[at(1,1,rad),at(1,1,next),at(.87,.86,next),at(.87,.86,rad)]);
    }
    for(const [position,direction] of [[.21,1],[.79,-1]]){
      const x=w*position,y=horizon-22;
      const glow=ctx.createRadialGradient(x,y,0,x,y,26);
      glow.addColorStop(0,'#f3a56047');glow.addColorStop(1,'#d2682100');
      ctx.fillStyle=glow;ctx.fillRect(x-26,y-26,52,52);
      poly('#674845',[[x-18,y-9],[x-6,y-9],[x-8,y+14],[x-13,y+17],[x-18,y+14]]);
      rect('#9a6655',x-17,y-6,1,19);
      rect('#ad7f63',x-17,y-9,10,1);
      rect('#302629',x-2,y+4,4,21);
      rect('#90715c',x-2,y+6,1,17);
      rect('#58352b',x-5,y+2,10,3);
      poly('#ba6339',[[x-4,y+2],[x-4,y-4],[x+direction,y-9],[x+4,y-2],[x+3,y+2]]);
      poly('#e9b06a',[[x-2,y+1],[x-1,y-4],[x+direction*2,y-6],[x+2,y+1]]);
      rect('#f7d999',x,y-1,2,2);
      rect('#ce875b',x-7,y-13,1);
      rect('#956147',x+5,y-16,1);
    }
    rect('#373031',0,horizon,w,h-horizon);
    const ringCenterY=horizon+h*.31;
    for(let y=horizon,row=0;y<h;row++){
      const depth=(y-horizon)/(h-horizon);
      const size=Math.round(3+depth*11);
      const width=Math.round(w*(.085+depth*.08));
      const offset=(row%2)*width/2;
      for(let x=-width,col=0;x<w;x+=width,col++){
        const roll=hash(col,row), left=x+offset;
        rect(stone[roll%stone.length],left+1,y,width-2,size-1);
        rect(stone[(roll+2)%stone.length],left+2,y,width-4,1);
        for(let j=0;j<(4+Math.round(depth*10));j++){
          const speck=hash(col*14+j,row*11+j);
          rect(stone[(speck>>>5)%5],left+2+speck%Math.max(1,width-5),y+(speck>>>10)%size,j%5?1:3);
        }
        if(roll%3===0){
          const crack=left+(roll>>>4)%(width-8)+3;
          rect(stone[0],crack,y+1,1,Math.max(1,size-4));
          rect(stone[0],crack,y+size-3,3,1);
        }
      }
      y+=size;
    }
    for(let y=Math.ceil(ringCenterY-h*.16);y<ringCenterY+h*.16;y++){
      const dy=(y-ringCenterY)/(h*.16);
      if(Math.abs(dy)>1)continue;
      const edge=Math.sqrt(1-dy*dy)*w*.45;
      const stripe=hash(y,11)%7!==0;
      if(stripe){
        rect('#8b6d58',middle-edge,y,Math.max(1,edge*.014));
        rect('#8b6d58',middle+edge,y,Math.max(1,edge*.014));
      }
    }
    for(const side of [0,1])for(let i=0;i<46;i++){
      const roll=hash(side,i), dx=roll%Math.round(w*.12);
      const x=side?w-1-dx:dx,y=horizon+((roll>>>12)%(h-horizon));
      rect('#322d2d',x,y+2,3+roll%4,2);
      rect(stone[(roll>>>7)%5],x,y,2+roll%4,2);
      if(i%7===0){
        rect('#6b6145',x,y-3,1,3);
        rect('#827254',x+1,y-5,1,3);
      }
    }
    shade(ctx,w,h);
  }

  function apply(field,battle,location) {
    const scene=resolve(battle,location);
    field.dataset.battleBackground=scene.id;
    field.dataset.battleEnvironment=scene.theme;
    if(scene.art==='arena'){
      field.dataset.scene='arena';
      const prepared=prepareArena();
      if(prepared){
        field.style.backgroundImage='none';
        prepared.then(url=>{
          if(url && field.isConnected && field.dataset.scene==='arena'){
            field.style.backgroundImage='url("'+url+'")';
          }
        });
      }
      return scene;
    }
    if(scene.art==='mine')return scene;
    const layer=document.createElement('div');
    layer.className='bf-backdrop';
    layer.setAttribute('aria-hidden','true');
    field.prepend(layer);
    if(scene.art==='harbor'){
      layer.classList.add('vista-photo','bf-backdrop-photo');
      return scene;
    }
    const wide=canvas(448,288),tall=canvas(320,416);
    wide.className='bf-backdrop-wide';tall.className='bf-backdrop-tall';
    layer.append(wide,tall);
    if(scene.art==='ancient'){
      paintAncient(wide);paintAncient(tall);
      layer.dataset.ready='true';
    }else{
      loadPainting(scene.art).then(image=>{
        if(!image || layer.parentNode!==field)return;
        paintLandscape(wide,image,scene,false);
        paintLandscape(tall,image,scene,true);
        layer.dataset.ready='true';
      });
    }
    return scene;
  }
  window.BattleBackgrounds=Object.freeze({apply,resolve,catalog,prepareArena});
})();
