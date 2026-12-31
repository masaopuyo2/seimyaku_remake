/* 二度の口笛　挿絵台帳
 * Each atlas contains one key visual or four independent 256x144 illustrations.
 * Shared compositions are deliberate. The second visit can change the light,
 * the gesture or the context without redrawing the remembered setting.
 * Dynamic companions use the party recorded for this scene, never today's save.
 */
window.WhistleArt=(()=>{
  'use strict';
  const W=320,H=180,TILE=256,TALL=144;
  const plates=new Map(),images=new Map(),pending=new Set();
  function sheet(name,...pages){
    pages.forEach((list,i)=>{
      for(const key of list.split(' ').filter(Boolean)){
        if(plates.has(key))throw Error('Repeated cut '+key);
        plates.set(key,[name,i]);
      }
    });
  }
  sheet('opening','road.alone road.company road.rescue','road.attack road.teeth','road.call','road.morning road.city');
  sheet('guardian-pixel','road.back road.embers');
  sheet('whistler','road.hood','road.shadow','road.man','road.after');
  sheet('harbor','town.welcome','town.hurry','box.closed','town.gate');
  sheet('crate','box.peek box.three','box.offer box.meal','box.moss','court.three');
  sheet('castle','court.report','court.king','','desk.ask desk.book');
  sheet('first','court.partner','','','court.hand court.raised');
  sheet('follow','mine.wait mine.look','mine.pair','','');
  sheet('cavern','mine.red','mine.guard','mine.kneel mine.green','mine.crack');
  sheet('arena','arena.cheer arena.top','arena.rumble','arena.bread','arena.eat');
  sheet('craft','work.greet','','work.chime work.glow','work.black glass.shard');
  sheet('crystals','work.touch','work.ring','work.wait','work.loan');
  sheet('alarm','town.return','card.stars','arena.quake','arena.alarm');
  sheet('rescue','road.herd','road.sword','road.child','road.run');
  sheet('pier','port.ships','port.darken port.last','port.sailor','port.gift');
  sheet('lantern','box.high','box.push box.step','box.signal','box.answer');
  sheet('seams','sail.wind','sail.calm','glass.rock','glass.vein');
  sheet('post','arena.stare arena.show','','town.run','court.walk');
  sheet('workbench','work.knock','work.birth','box.name','box.wave');
  sheet('library','desk.map court.chart','desk.line desk.mark desk.altar desk.flip desk.mark1 desk.mark2 desk.mark3 desk.mark4 desk.mark5 desk.mark6 desk.mark7','journal.glass desk.point','desk.slump');
  sheet('fault','fault.edge','fault.three fault.one fault.right fault.left fault.blink fault.hold','fault.rocks','fault.back');
  sheet('moon','','pond.moons pond.cloud pond.still pond.peek pond.throw pond.dodge pond.ripples pond.under pond.deep','pond.sky','journal.moon journal.stone');
  sheet('ice','ice.far','ice.raise ice.send','ice.still ice.reply ice.lower ice.code','');
  sheet('tower','tower.guard','tower.bright tower.first tower.second tower.third','tower.rim','tower.read');
  sheet('king','port.king port.borrow','port.right','port.left','port.shoulder');
  sheet('royalhall','court.return','court.lamp','court.smile','port.back');
  sheet('observatory','observatory.dark observatory.sleep','observatory.open observatory.nebula','observatory.reply','observatory.faint observatory.alone observatory.flood');
  sheet('meadow','port.memory','grass.play','grass.near','grass.sleep');
  sheet('stars','journal.eye journal.name','observatory.stars','observatory.look','observatory.iris');
  sheet('gesture-boy','court.right','court.left','court.shoulder','court.nod');
  sheet('veins','vein.entry','vein.water','vein.drain','observatory.dawn');
  sheet('discs','disc.one','disc.two disc.awkward','disc.three','disc.align');
  sheet('mine-trio','mine.run','mine.fall','mine.guide','root.flee');
  sheet('views','view.fault','view.stone view.jump','view.lamp','view.black view.flash');
  sheet('guards','disc.guards');
  sheet('astoria','eye.full eye.raise eye.pull eye.overflow eye.wake');
  sheet('sleep','eye.reflection','eye.step eye.blink','eye.heal eye.answer','eye.sleep eye.last');
  sheet('seaside','town.sky','port.moon','road.night card.home','lights.out lights.dark card.more');
  sheet('quiet-boy','port.two','shell.nod','shell.tilt','root.yawn');
  sheet('hometown','court.feast','nursery.sleep','','nursery.play');
  sheet('afterdark','box.alone','box.named','box.small box.second','box.carry box.crack');
  sheet('reports','desk.tired','desk.window','desk.tea','desk.finish');
  sheet('watermark','desk.water','desk.star','desk.king','desk.nagi');
  sheet('turn','','desk.behind','desk.turn','desk.lamp');
  sheet('roots','root.meat','root.elder','root.push','root.water');
  sheet('fruit','root.sit root.sleep','root.nut','root.pet','root.light');
  sheet('shell','shell.wake','shell.hall','shell.five shell.four shell.above','shell.light');
  sheet('tracks','root.point','root.tracks');
  sheet('frost','frost.bird','frost.feather','frost.hand','frost.black');
  sheet('wing','frost.clean','frost.pet','frost.wing frost.path','frost.light');
  sheet('tablet','tablet.strike','tablet.look','tablet.near','tablet.sit');
  sheet('stonework','tablet.open','tablet.three','tablet.fifth','tablet.light');
  sheet('cascade','fall.red','fall.tail','fall.black','fall.light');
  sheet('shadow','fall.pass','fall.alone','fall.rise','fall.run');
  sheet('forge','forge.giant','forge.black','forge.flare','forge.light');
  sheet('forge-needle','forge.out','forge.needle','','core.fist');
  sheet('garden','garden.stars','garden.angel','garden.tide','garden.light');
  sheet('mirror','garden.kneel','garden.mirror','garden.twin','garden.escape');
  sheet('spectators','duel.stands','duel.crown');
  sheet('cloak','duel.hood','duel.call','duel.scratch','duel.leave');
  sheet('stand','duel.back','duel.front','duel.kneel','duel.watch');
  sheet('thanks-boy','duel.bow','duel.nose','duel.wave','court.scratch');
  sheet('return-boy','','','','court.grin');
  sheet('firstgates','gates.fire','gates.ebb','gates.ice','gates.shatter');
  sheet('nextgates','gates.up','gates.halo','gates.serra','');
  sheet('eclipse','gates.claw','gates.sun','gates.behind','core.vortex');
  sheet('council','core.trio','core.smile','core.melt','core.hand');
  sheet('cat','core.cat','core.bow','core.tail','core.groom');
  sheet('devour','core.lamp','core.maw','core.reach','core.push');
  sheet('ashen','core.protect','core.light');
  sheet('beast','beast.shadow','beast.eye beast.word beast.wait','beast.crack','beast.fall');
  sheet('nocturne','beast.full');
  sheet('answer','','','','beast.reply');
  sheet('return-light','thread.one','thread.hurt','thread.blink','thread.gold');
  sheet('threads','thread.hair','thread.wave','thread.lower','thread.farewell');
  sheet('weave-boy','thread.right','thread.left','thread.surprise','thread.both');
  sheet('smile','thread.face');
  sheet('seven','thread.weave','thread.loose','thread.knot','thread.gone');
  sheet('distant-boy','road.dazed','road.glance','road.whistle','road.step');
  sheet('backport','box.give','box.lift','','work.shard');
  sheet('reception','court.party','court.reporter','court.reunion','court.hear');
  sheet('novice','road.novice','road.chase','','card.end');
  sheet('bread','arena.reverse','arena.return');
  sheet('scale','gate.secret','gate.scale','gate.listen','gate.give');
  sheet('tuning','tune.desk','tune.pair','tune.forest','tune.home');
  // Silent beats keep their empty caption on screen. A screen reader and the
  // author's proofing copy can follow the action without any advance reveals.
  const silent=Object.freeze({
    'road.teeth':'白い竜が牙をむき、目の前に迫る。',
    'road.shadow':'街道を大きな影が横切る。',
    'road.back':'白い竜との間に、燃えるような赤い竜の背中が立ちはだかる。',
    'road.dazed':'手を上げたまま、しばらくその場に立ち尽くす。',
    'road.morning':'朝日が昇る。丘の向こうに灯台と帆船が見える。',
    'arena.bread':'パンをひとつ差し出す。ミラが目を丸くする。',
    'fault.blink':'裂け目の光が、すっと細くなる。',
    'observatory.open':'金の環に囲まれた、縦長の瞳が開く。',
    'fault.hold':'暗い裂け目の底で、小さな星がまたたく。',
    'pond.under':'丸い波紋の下に、消えずに残った光。',
    'port.memory':'夜の波止場。倉の戸は閉まっている。',
    'grass.play':'草原で、綿毛の子が一つ目の子を追いかける。',
    'grass.near':'二匹が顔を寄せる。',
    'port.right':'波止場で、王が右手を高く掲げる。手にはランプ。',
    'port.left':'王がランプを左手に持ち替える。',
    'port.shoulder':'空いた右肩を、ぐるぐると回す。',
    'port.back':'波止場に立つ王の後ろ姿。左手の灯の向こうに、海を隔てて灯台が見える。',
    'observatory.sleep':'観測盤の瞳が閉じた。天測台に朝の光が差す。',
    'box.three':'木箱の下から、三匹がそろって顔を出す。',
    'card.dark':'暗転。',
    'fault.one':'真っ暗な底に、たったひとつの光。',
    'eye.pull':'光を包む大きな瞳と、その両脇の金の環が見えてくる。',
    'eye.step':'滝の前で、大きな瞼がゆっくり下りる。',
    'eye.blink':'まばたきの間に、短く一度、光る。',
    'eye.answer':'開いた瞳の下で、灯がひとつ応える。',
    'eye.sleep':'瞼が、今度はすっかり閉じる。',
    'observatory.dawn':'朝の光が水路に映る。向こう岸まで水が通っている。',
    'arena.return':'ミラが両手で、こちらへパンを差し出す。',
    'court.feast':'食卓を囲んで、みんなのジョッキがぶつかる。',
    'work.birth':'工房の職人が、小さな魔物を両手に乗せて笑う。',
    'nursery.sleep':'三匹がひとつのかごで、同じ毛布をかぶって眠る。',
    'port.two':'王と並んで波止場に腰かけ、暮れてゆく海を見る。',
    'road.night':'夜の街道の遠くに、灯台の明かりが見える。',
    'eye.last':'閉じた瞼の奥から、小さく光が漏れる。',
    'root.flee':'黒い波を背に、ポポロが石橋を走ってくる。',
    'lights.out':'並んだ七つの灯が、端から順に消えてゆく。',
    'lights.dark':'最後のひとつも消えた。',
    'frost.bird':'氷の洞窟で、白い大鳥が翼を広げる。',
    'frost.feather':'翼の先から、星の形をした結晶が舞い落ちる。',
    'frost.hand':'落ちてきた一粒を、手のひらで受け止める。',
    'frost.black':'黒い筋が白い翼に絡みつく。大鳥がうずくまる。',
    'frost.clean':'白い鳥が、差し出した手にくちばしを寄せる。',
    'frost.pet':'そっと頭をなでる。鳥が目を閉じる。',
    'frost.wing':'飛び立った翼のあとに白い星が連なる。',
    'frost.path':'星の道は、洞窟のずっと先へ続いている。',
    'road.attack':'夜明け前の街道。白い竜が、翼を広げて飛び出す。',
    'duel.back':'向こうには王。目の前には、あの日と同じ赤い竜の背中。',
    'gates.ice':'氷壁の前で、結晶をまとった大きな蟹がはさみを構える。',
    'gates.shatter':'はさみを打ち合わせると、氷が砕け散った。',
    'gates.up':'氷の水路から、小さな光の粒が上っていく。',
    'tablet.three':'石板には、有翼の姿と小さな獣、三日月を掲げた姿。',
    'road.child':'白い竜が、小さな魔物を草の上に優しく下ろす。',
    'root.water':'押し寄せる水の前で、大きな樹が両腕を広げる。',
    'fall.rise':'赤い水の中から、黒い獣の影が立ち上がる。',
    'core.tail':'黒猫の長い尾の先が、くるりと曲がる。',
    'eye.wake':'祭壇の上で、眠っていた大きな瞳が開く。',
    'beast.reply':'ランプを高く掲げる。返事の光とともに仲間たちが一歩出る。',
    'beast.fall':'崩れ落ちた石の間に、大きな爪が力なく横たわる。',
    'thread.blink':'小さくなった眼が、手のひらの上でまばたきをする。',
    'thread.hair':'金色の長い髪が揺れる。髪には小さな星が連なっている。',
    'thread.right':'右へ一歩。向かいの人も、同じほうへ一歩。',
    'thread.left':'左へ一歩。向かいの人も、左へ。',
    'fault.right':'あの日、裂け目の底の光も右へ動いた。',
    'fault.left':'こちらが左へ動けば、光も左へ。',
    'thread.surprise':'はっと目を見開く。やがて笑みがこぼれる。',
    'thread.wave':'金の髪の人が微笑み、ぎこちなく手を振る。',
    'thread.both':'こちらも腕を伸ばして、大きく手を振る。',
    'thread.weave':'ミオリスが両腕を広げる。指先から金糸が伸びていく。',
    'thread.loose':'左右の手に、途切れた糸の端をひとつずつ。',
    'garden.light':'巡晶眼の星庭。セラフィネが空を仰ぎ、静かに微笑む。',
    'forge.light':'熔陽の空炉。オルガロスの胸にあたたかな炎が戻る。',
    'fall.light':'赫潮の滝壺。青く澄んだ滝をナナシェルが泳ぐ。',
    'tablet.light':'黒壇の座。石板の前で眠るカチヴァルの角に小鳥がとまる。',
    'frost.light':'暮翼の天井。晴れ渡った雲海をシエラネが飛ぶ。',
    'shell.light':'鳴海の空殻。静かな海にシェルアークの螺旋宮が浮かぶ。',
    'root.light':'古葉の地下樹。ポポロたちはみんな眠り、ユグポロはまだ昔話の途中。',
    'thread.knot':'指先で、最後の糸を結ぶ。',
    'thread.farewell':'ミオリスが遠くでもう一度、手を振る。',
    'thread.gone':'朝の水辺には、一本につながった金糸だけが残る。',
    'court.right':'王に向かって、右手を振る。',
    'court.left':'何かを左手に持ち替えるしぐさ。',
    'court.shoulder':'あの晩の王のように、右肩を回す。',
    'court.grin':'そして、にっこりと笑う。',
    'nursery.play':'預かり所のナギに、三匹がいっぺんに飛びつく。',
    'desk.finish':'トアが星の印のついた分厚い本を閉じる。',
    'duel.watch':'格闘場。リーヴェとアカツキが若い挑戦者たちを見守る。',
    'arena.eat':'ミラが両手で持ったパンを、ほっぺたいっぱいに頬張る。',
    'box.wave':'木箱の上から、子どもが海に向かって手を振る。',
    'grass.sleep':'草原でミノラと一つ目の子が寄り添って眠る。',
    'road.company':'あの朝と同じ街道。いまは隣に仲間がいる。',
    'road.novice':'街道の向こうから、羽根のついた帽子の旅人が走ってくる。',
    'road.chase':'旅人の背中に、赤い魔物が迫る。',
    'road.glance':'かがんで、仲間に目配せをする。',
    'road.whistle':'指を口に当てる。今度は自分が、短く一度、長く一度。',
    'road.rescue':'口笛に応え、仲間たちが旅人を助けに駆け出す。'
  });
  function describe(key){return Object.hasOwn(silent,key)?silent[key]:'';}
  function select(key,d={}){
    const form=d.gender==='female'?'girl':'boy';
    if(d.id==='reverse-home'&&plates.get(key)?.[0]==='gesture-boy'&&key!=='court.nod')return ['return-'+form,plates.get(key)[1]];
    if(key==='court.partner')return ['first',Math.max(0,Math.min(2,(d.starter||1)-1))];
    if(key==='mine.pair'){
      const i=[0,5,9,14].indexOf(d.friend);
      return i>0&&d.starter===i?['follow',i]:['cavern',0];
    }
    if(key==='arena.stare'){
      if(d.id==='rank-e')return ['bread',2];
      if(!d.role)return ['bread',3];
    }
    if(key==='town.welcome'&&d.id==='again')return ['backport',2];
    if(key==='court.walk'&&d.id==='partner')return ['harbor',3];
    if(d.gender==='female'&&['gesture-boy','thanks-boy','quiet-boy','return-boy','distant-boy','weave-boy'].includes(plates.get(key)?.[0]))return [plates.get(key)[0].replace(/boy$/,'girl'),plates.get(key)[1]];
    if(key==='ice.code'&&d.role==='トア')return ['ice',3];
    if(key==='desk.flip')return ['turn',0];
    if(key==='desk.mark7'&&d.role==='トア')return ['library',0];
    if(key==='forge.needle'&&d.role==='オルガロス')return ['forge-needle',2];
    if(key==='duel.scratch'&&!d.role)return ['spectators',3];
    if(key==='gates.serra'&&d.line>0)return ['nextgates',3];
    if(key==='court.report'&&d.id!=='hand'){
      if(d.role==='トア')return ['reception',1];
      if(d.role==='ミラ'||d.role==='ナギ')return ['reception',2];
      if(d.id==='report'&&!d.line)return ['post',3];
      if(d.id==='surface-home')return ['royalhall',2];
      return ['reception',3];
    }
    // VARIANTS
    return plates.get(key);
  }
  const failedImages=new WeakSet();
  function getImage(id,mode){
    const k=mode?mode+'/'+id:id;
    if(images.has(k)){
      const img=images.get(k);
      images.delete(k);images.set(k,img);return img;
    }
    const img=mode?window.MonsterArt?.image(id,undefined,{monsterArt:mode}):new Image();
    if(!img)return null;
    if(!mode)img.src=window.WhistleSheets?.[id]||'assets/story/'+id+'.webp';
    images.set(k,img);
    const done=img.decode().catch(async()=>{
      if(img.naturalWidth)return;
      await new Promise(resolve=>setTimeout(resolve,350));
      if(images.get(k)!==img)return;
      img.src=img.src;
      try{await img.decode();}catch{if(!img.naturalWidth)failedImages.add(img);}
    }).finally(()=>pending.delete(done));
    pending.add(done);
    if(images.size>30)images.delete(images.keys().next().value);
    return img;
  }
  function preload(rows,d,start){
    // Keep a failing URL from being fetched on every animation frame.
    // The next explicit paint request, including a manual retry, gets a fresh image.
    for(const [key,img] of images)if(failedImages.has(img))images.delete(key);
    const batch=new Set();
    for(let i=start;i<rows.length&&batch.size<3;i++){
      const spec=select(rows[i].art,{...d,role:rows[i].speaker,line:(d.line??start)+i-start});
      if(spec)batch.add(spec[0]);
      // Old books can remember a scout outside the three illustrated pairs.
      // It need not be in the party. Decode it before the still's final paint.
      if(rows[i].art==='mine.pair'&&spec?.[0]==='cavern')getImage(d.friend,d.mode||'remaster');
      if(rows[i].art==='road.rescue')getImage(5,'remaster');
    }
    for(const key of batch)getImage(key);
    for(const m of d.party||[])getImage(m.species,m.mode||'remaster');
  }
  const {floor,round,min,max,cos,sin,abs,sqrt}=Math;
  const gold='#ffcf63',white='#fff6cb',blue='#83deff',night='#050814';
  let c,t,quiet,sx,sy;
  function rect(x,y,w,h,col){
    // At 256 × 144, two adjacent design rows can share a pixel. Anchor
    // thin strokes on the destination grid so no scan line drops out.
    const a=round(x*sx),b=round(y*sy);
    c.fillStyle=col;c.fillRect(a/sx,b/sy,max(1,round((x+w)*sx)-a)/sx,max(1,round((y+h)*sy)-b)/sy);
  }
  function blend(a,fn){c.save();c.globalAlpha*=min(1,max(0,a));fn();c.restore();}
  function oval(x,y,rx,ry,col){
    rx=round(rx);ry=max(1,round(ry));
    for(let v=-ry;v<=ry;v++){
      const k=round(rx*sqrt(max(0,1-v*v/((ry+.2)*(ry+.2)))));
      rect(x-k,y+v,2*k+1,1,col);
    }
  }
  function flare(x,y,r,col=gold,alpha=.7){
    if(alpha<.01||r<1)return;
    blend(alpha,()=>oval(x,y,max(1,round(r*.19)),max(1,round(r*.13)),col));
  }
  function spark(x,y,s=3,col=white){
    const r=max(1,round(s));rect(x-r,y,r*2+1,1,col);rect(x,y-r,1,r*2+1,col);
    if(r>3){rect(x-1,y-1,3,3,col);rect(x,y-r-2,1,r*2+5,col);}
    rect(x,y,1,1,'#ffffff');
  }
  function shine(x,y,r=4,col=gold){
    oval(x,y,r*.65,r*.65,col);spark(x,y,max(1,r*.42),white);
  }
  function ring(x,y,rx,ry,from,to,col){
    const len=max(1,round(max(rx,ry)*abs(to-from)*1.5));
    for(let i=0;i<=len;i++){
      const a=from+(to-from)*i/len;rect(x+rx*cos(a),y+ry*sin(a),1,1,col);
    }
  }
  function step(start,len){
    if(quiet)return 1;
    const p=min(1,max(0,(t-start)/len));return p*p*(3-2*p);
  }
  function sweep(x,y,dir){
    for(const [o,len] of [[0,.21],[.31,.36]]){
      const a=step(o,len+.16),r=9+o*35+a*9;
      if(!a)continue;
      blend(quiet?.85:1-step(o+len,.65)*.7,()=>{
        ring(x,y,r,r*1.35,dir-.44,dir+.51,white);
        ring(x,y,r+1,r*1.35+1,dir-.46,dir+.55,gold);
      });
    }
  }
  function send(x,y,d,pattern){
    const rhythm=pattern||window.WhistlePlayer?.signals[d.signal||'one']?.pulses||[[0,.27]];
    for(const [i,[at,len]] of rhythm.entries()){
      if(!quiet&&t<at)continue;
      const u=quiet?.87:min(1,max(0,(at+len+.22-t)/.24));
      if(u>.01)blend(u,()=>shine(x,y,len>.6?10:7,white));
      const dist=quiet?12+i*8:(t-at)*21+4;
      if(dist<58)blend(1-dist/58,()=>ring(x,y,dist,dist,0,6.284,'#ffedaa'));
    }
  }
  function sparkle(n,col,speed=4){
    const timer=quiet?0:t;
    for(let i=0;i<n;i++){
      const x=(47+i*53+i*i*13+round(3*sin(i+timer*.73)))%W;
      const y=H-((i*119+i*i*17+timer*speed*(i%5+1)/3)%H);
      blend(.43+.35*sin(i*19+timer*2.4),()=>{
        rect(x,y,i%5?1:2,1,col);
      });
    }
  }
  function animal(m,x,y,size,flip=false){
    const img=getImage(m.species,m.mode||'remaster');
    if(!img?.naturalWidth)return;
    const ratio=size/max(img.naturalWidth,img.naturalHeight);
    const w=round(img.naturalWidth*ratio),h=round(img.naturalHeight*ratio);
    oval(x,y-1,.33*w,.057*w,'#08091e88');
    c.save();c.translate(round(x),round(y));if(flip)c.scale(-1,1);
    c.drawImage(img,-round(w/2),-h,w,h);c.restore();
  }
  // Leave the centre of the composition open for the speaker. A full
  // party fits in two pairs, with the front two a little closer to us.
  const positions=[[],[88],[82,238],[48,272,117],[38,282,110,210]];
  function party(d,y=166,size=76,advance=0,space=null){
    const members=d.party||[];
    const xs=positions[members.length];
    const [left,right]=space||[0,W],stride=(right-left)/members.length;
    for(const [i,m] of members.entries()){
      const x=space?left+stride*(i+.5):xs[i];
      const pos=x+((left+right)/2-x)*advance*.32;
      const scale=[.8,.86,.94,1][window.BattleData?.SPECIES?.[m.species]?.size]||1;
      const dy=advance?abs(sin(advance*13+i))*5:0;
      const limit=space?stride:members.length<=2?118:members.length===3?76:72;
      const side=!space&&members.length>2&&i<2;
      const width=min(size,limit)*(side ? .91 : 1)*scale;
      animal(m,pos,y-(side?9:0)-advance*(47+i*4)-dy,width*(1-advance*.3),x>160);
    }
  }
  function stillFrame(img,index,key){
    const sx=img.naturalWidth===TILE?0:index%2*TILE,sy=img.naturalHeight===TALL?0:floor(index/2)*TALL;
    // Alternate shot sizes are fixed cuts, with no scaling during playback.
    const crop={
      'road.teeth':[98,35,176,99],'road.embers':[48,0,240,135],'road.city':[43,27,224,126],
      'box.peek':[78,56,224,126],'box.meal':[0,48,224,126],'box.moss':[14,26,240,135],
      'court.raised':[59,12,208,117],'mine.look':[13,0,224,126],
      'mine.kneel':[12,0,256,144],'mine.crack':[49,63,208,117],
      'glass.shard':[15,7,192,108],'arena.top':[0,0,272,153],
      'port.last':[90,8,224,126],'port.borrow':[18,6,288,162],'box.step':[74,14,240,135],
      'journal.stone':[104,57,208,117],'journal.name':[58,16,192,108],'desk.point':[23,15,240,135],
      'ice.lower':[72,40,192,108],'observatory.nebula':[31,6,272,153],'observatory.flood':[49,19,224,126],
      'disc.awkward':[76,10,192,108],'view.jump':[66,51,192,108],
      'eye.pull':[56,0,208,117],'eye.raise':[50,3,224,126],'eye.overflow':[31,3,256,144],
      'eye.blink':[8,2,256,144],'eye.last':[43,18,224,126],
      'box.second':[65,26,240,135],'box.crack':[82,54,208,117],
      'frost.path':[83,40,224,126],'root.nut':[23,12,272,153]
    }[key];
    const [x,y,w,h]=crop?crop.map(n=>round(n*TILE/W)):[0,0,TILE,TALL];
    c.drawImage(img,sx+x,sy+y,w,h,0,0,W,H);
  }
  function line(x,y,u,v,color,w=1,dotted=false){
    const count=max(1,abs(round(u-x)),abs(round(v-y)));
    for(let i=0;i<=count;i++)if(!dotted||i%6<3)rect(x+(u-x)*i/count,y+(v-y)*i/count,w,w,color);
  }
  function aperture(x,y,rx,ry,color){
    const h=quiet?2:1-(step(0,.13)-step(.2,.22));
    oval(x,y,rx,quiet?2:ry*h,color);
  }
  function atlas(key,d){
    const stars=[[75,55],[139,40],[219,80],[100,126],[215,117],[164,86],[131,103]];
    const count=Number(key.slice(-1));
    const colors=['#316340','#194772','#6198b0','#7d5b60','#b44231','#c06d1b','#462358'];
    if(count){
      for(let i=0;i<count;i++){
        const [x,y]=stars[i],col=colors[i];
        if(i){const [u,v]=stars[i-1];line(u,v,x,y,'#78452c',2,true);}
        oval(x,y,5,5,'#643626');oval(x,y,4,4,col);spark(x,y,3);
        if(i===count-1)ring(x,y,10,10,.6,5.75,'#994338');
      }
      if(count===7){
        for(let i=0;i<5;i++)rect(153+i*2,89+i*4,10,3,'#44283a');
      }
      return;
    }
    if(key==='desk.flip')return;
    const path=d.id==='atlas'?[[55,73],[104,122],[171,92],[210,115],[255,70]]:d.id==='sand'?[[65,43],[37,82],[74,129],[154,88]]:[[59,52],[98,75],[202,53],[202,104]];
    for(let i=1;i<path.length;i++){
      const [x,y]=path[i-1],[u,v]=path[i];
      line(x,y,u,v,'#70372c',2,true);
      if(d.id==='atlas')line(x,y+4,u,v+4,'#334a62');
    }
    for(const [x,y] of path){oval(x,y,4,4,'#a13c2c');oval(x,y,2,2,'#ffd386');}
    const [x,y]=path.at(-1);
    ring(x,y,key==='desk.altar'?13:9,9,-.5,5.4,'#863730');
    if(key==='desk.altar')spark(x,y,6);
  }
  function fault(key){
    const pts=[[106,80],[167,97],[142,61]];
    if(key==='fault.three'||key==='fault.one'){
      const p=key==='fault.one'?step(.02,.66):0;
      for(const [x,y] of pts)shine(x+(146-x)*p,y+(85-y)*p,3,white);
      if(p===1)spark(146,85,5);return;
    }
    const x=key==='fault.right'?146+38*step(0,.5):key==='fault.left'?184-80*step(0,.65):104;
    if(key==='fault.blink'){aperture(x,85,6,5,white);return;}
    shine(x,85,5,white);spark(x,85,5);
  }
  function water(key){
    const p=step(0,.48);
    if(key==='pond.moons'||key==='pond.cloud'){
      blend(key==='pond.moons'?1:1-p,()=>{
        oval(106,80,16,16,'#edcf95');
        for(const [i,v] of [2,10,19,29,35].entries())rect(90+i%2*9,61+v,27,2,'#313562');
        rect(100,102,9,1,'#bd997a');
      });
    }
    const skip=key==='pond.dodge',under=key==='pond.under',deep=key==='pond.deep',hit=key==='pond.ripples';
    const x=skip?198+47*p:hit?245:under?245-86*step(0,.8):deep?159:198;
    const y=skip?80+p*9:hit?89:under?89+40*step(0,.8):deep?129:80;
    const radius=deep?16-13*step(.04,.94):16;
    if(under)aperture(x,y,radius,radius,'#ffd589');
    else blend(deep?1-.74*step(.04,.95):1,()=>oval(x,y,radius,radius,'#ffd589'));
    const pebble=key==='pond.throw'||skip;
    if(pebble){
      const y=skip?57+p*21:9+48*p;
      oval(198,y,6,5,'#0e1026');oval(197,y-1,4,3,'#625372');rect(195,y-3,4,2,'#b29cb1');
    }
    if(hit||under){
      for(let i=0;i<3;i++){
        const r=(quiet?46:10+49*step(0,1.2))+i*11+(under?18:0);
        blend(under?.43:.95,()=>ring(198,80,r,r*.4,i*.63,5.8+i*.63,'#797caa'));
      }
      if(hit)oval(198,80,4,2,'#b0acbf');
    }
    if(key==='pond.peek')ring(x,y,28,9,.5,2.7,'#516191');
  }
  function shutter(count){
    // Three strips of smoked glass, cut to the circular brass aperture.
    for(let i=0;i<count;i++){
      const amount=i+1===count?step(0,.41):1;
      const edge=round(17+136*amount);
      for(let y=16;y<min(edge,154);y++){
        const len=round(sqrt(max(0,69*69-(y-85)*(y-85))));
        const a=max(160-len,91+i*46),b=min(160+len,137+i*46);
        if(a>=b)continue;
        const inside=y===edge-1?'#84959c':i===1?'#292544':'#21223d';
        rect(a,y,b-a,1,inside);
        if(i&&a===91+i*46)rect(a,y,1,1,'#56556c');
        if(y%17===0&&i<2)rect(a,y,1,1,'#bf9161');
      }
      const x=123+37*i,y=max(45,edge-15-(i===1?0:10));
      rect(x-3,5,5,y-5,'#493246');rect(x-1,6,2,y-7,'#997052');
      oval(x,y,5,7,'#311f2d');oval(x,y,3,5,'#c48d47');rect(x-2,y-3,2,5,'#e7bf7b');
    }
    if(count>=2){
      const lights=[[100,14],[120,5],[141,15],[160,6],[177,5],[191,17],[214,5]];
      for(const [i,[x,w]] of lights.entries())if(x+w<=91+count*46&&step(.14+i*.08,.05)>.3)rect(x,94,w,3,'#90b6ad');
    }
  }
  function shellChimes(key){
    const all=key==='shell.five',high=key==='shell.above';
    const bells=[[80,139],[119,139],[158,139],[197,139],[235,139]];
    for(let i=0;i<(all?5:4);i++){
      const [x,y]=bells[i];
      if(!high&&!quiet&&t<.21*i)continue;
      const p=(high||quiet)?1:step(.21*i,.09);
      blend(high?.56:.94,()=>{
        ring(x,y-8,11,14,0,Math.PI,'#b8724a');
        ring(x,y-8,11,14,0,Math.PI,white);
        oval(x,y,2+3*p,2+2*p,all?'#fdd080':'#9ae6de');
      });
    }
    if(high){shine(158,54,8);send(158,54,{},[[0,.46]]);}
  }
  function lamps(){
    // Lay the seven lamps in reading order. A still has the sockets and the
    // last light, then lights.dark shows every socket extinguished.
    for(let i=0;i<7;i++){
      const x=49+i*37,y=86+round(14*sin(i*.98));
      oval(x,y,8,7,'#131528');oval(x,y,6,5,'#31263c');oval(x,y,4,4,night);
      const a=quiet?i===6?1:0:1-step(.27+i*.21,.13);
      if(a>0)blend(a,()=>shine(x,y,7));
    }
  }
  // In both bookends the same old road is seen from exactly the same spot.
  // The novice is only fourteen pixels across here, but still has the feather
  // and ochre scarf visible in the preceding close shot.
  const rookie=[
    '           qq ', '          qn  ', '    kkkkkq    ', '   kgghhgkk   ',
    '  kggggggghk  ',' khhhhhhggghk ',' kbbkbbkkbbk  ','  kbnfkkfnbk  ',
    '  knfkffkfk   ','   kffssffk   ','  kyyoooykkk  ',' kqkgyyghkqqk ',
    ' kfkhggghkkfkk','  kkbbobbbkk  ','   khgggghk   ','    knkkbk    ',
    '   kbk  kbk   ','   kk   kkk   '
  ];
  const fibers={k:'#241c34',b:'#653235',q:'#ffe3a7',g:'#658553',h:'#355b4e',o:'#b36337',f:'#ffc47f',s:'#ac5343',n:'#a45d3a',y:'#e9a244'};
  function road(key,d){
    const running=key==='road.rescue',together=key!=='road.alone';
    const a=step(.07,1.14),y=running?164:174-a*10,scale=running?2.55:2.78-a*.23;
    const frame=quiet||running||a===1?0:1+floor(t*6)%2;
    if(running){
      const x=148-a*11,feet=92+a*8;
      animal({species:5},179-6*a,92+3*a,24,true);
      oval(x,feet,8,2,'#21162c8f');
      for(const [j,row] of rookie.entries()){
        const swing=!quiet&&a<1&&j>14?round(sin(17*t)):0;
        for(const [i,ch] of [...row].entries())if(fibers[ch])rect(x+i-7+(i<7?-swing:swing),feet+j-rookie.length,1,1,fibers[ch]);
      }
    }
    if(together){
      const b=running?step(.02,.88):0;
      const slots=[[],[93],[92,228],[42,230,103],[39,281,102,218]];
      const members=d.party||[];
      for(const [i,m] of members.entries()){
        const x=slots[members.length][i],px=x+(158-x)*b*.47;
        const stride=quiet?0:abs(sin((running?b:a)*Math.PI*5+i*.83))*(1-step(.84,.26))*(running?7:3);
        const dy=(i>1?5:1)-b*(i>1?24:38)-stride;
        animal(m,px,y+dy,(members.length>2?60:72)*(1-.32*b),x>160);
      }
    }
    oval(159,y-1,21,4,'#160e2888');
    c.save();c.translate(159,round(y));c.scale(scale,scale);
    window.HeroArt?.drawWalk(c,d.gender==='female'?'female':'male','up',frame,0,0);
    c.restore();
  }
  function nineFlames(){
    for(let i=0;i<9;i++){
      const theta=Math.PI+Math.PI*i/8;
      const x=160+102*cos(theta),y=115+91*sin(theta);
      oval(x,y+8,8,3,'#272031');
      rect(x-5,y+5,11,4,'#5f4443');rect(x-7,y+3,14,3,'#b9814f');
      const fire=i===0?1-step(.33,.5):1;
      if(fire<.05){
        const h=step(.74,.53);
        rect(x+1,y-5-h*4,1,4,'#8e8180');rect(x-1,y-8-h*4,2,3,'#8e8180');
        continue;
      }
      const flicker=quiet?0:sin(t*7+i*17)*1.7;
      oval(x,y-2,5*fire,6*fire,'#ba4033');
      for(let j=0;j<7;j++){
        const w=round(max(1,8-j)*fire),v=x+flicker*j*.42;
        rect(v-w/2,y-1-j*1.9*fire,w,2,j<4?'#f48639':'#de5e32');
      }
      oval(x-1,y-1,2*fire,3*fire,'#ffe69d');
    }
  }
  // The same broken bars are first read on the smoked glass at the tower.
  function brokenCode(key){
    const x=160,y=86;
    if(key==='beast.eye')send(x,y,{},[[0,.11],[.21,.1],[.77,.19],[1.45,.1],[1.71,.22]]);
    if(key==='beast.eye'&&!quiet&&t<.76)return;
    const bars=[[0,12],[18,5],[30,5],[46,6],[57,17],[84,7],[99,14],[118,6]];
    for(const [i,[off,w]] of bars.entries())if(key!=='beast.eye'||quiet||t>.76+i*.14){
      rect(98+off,138,w,5,'#322441');
      rect(98+off,137,w,3,'#b7d7bd');
    }
  }
  function effects(key,d,spec){
    // The same cue can cut from a close-up of the chart to Toa's portrait.
    if(/^desk\.(mark|altar|line)/.test(key)&&spec?.[0]==='library'&&spec[1]===1)return atlas(key,d);
    if(/^fault\.(three|one|right|left|blink|hold)/.test(key))return fault(key);
    if(key.startsWith('pond.')&&key!=='pond.sky')return water(key);
    switch(key){
      case 'tune.pair':
        if(d.cue&&!quiet){
          for(const [x,at] of [[101,0],[219,.42]]){
            const a=step(at,.54);
            if(a>0&&a<1)blend(1-a,()=>ring(x,80,43+8*a,36+8*a,0,Math.PI*2,'#fff2af'));
          }
        }break;
      case 'tune.home':
        if(!d.role&&!d.cue&&!quiet){
          // A souvenir or three, in the same colours as the leaf on the altar.
          for(const [start,x,drift] of [[.05,184,-1],[.54,244,1],[1.1,209,-1]]){
            const a=step(start,1.62);
            if(a===0||a===1)continue;
            const px=round(x+drift*(a*30+8*sin(12*a))),py=round(-5+194*a);
            const side=cos(a*13)>0?1:-1;
            for(let k=-3;k<=3;k++){
              const w=3-floor(abs(k)*.8);
              rect(px+k-w,py+side*k,2*w+1,1,'#34354a');
              if(abs(k)<3)rect(px+k-w+1,py+side*k,2*w-1,1,k<0?'#c2cc50':'#83983d');
            }
          }
        }break;
      case 'road.call':sweep(142,89,Math.PI);break;
      case 'road.shadow':blend(.25,()=>rect(0,0,W,H,night));break;
      case 'road.embers':sparkle(9,'#ee8a55',17);break;
      case 'road.after':sparkle(3,'#ee8a55',8);break;
      case 'box.peek':blend(.43,()=>rect(0,0,W,H,night));break;
      case 'mine.pair':if(spec[0]==='cavern')
        animal({species:d.friend,mode:d.mode},153,154,100);break;
      case 'work.touch':shine(91,90,4,'#c9ef99');break;
      case 'work.ring':shine(235,90,4,blue);break;
      case 'work.greet':if(d.party?.length)party(d,175,98);break;
      case 'work.chime':send(159,62,d,[[0,.2]]);break;
      case 'mine.crack':flare(143,107,23,'#f62756',.9-step(.16,.36)*.79);break;
      case 'port.darken':
        for(const [i,[x,y]] of [[68,51],[156,73],[204,81]].entries()){
          if(!quiet&&t<.16+i*.21){oval(x,y,5-i,5-i,'#d4884e');rect(x-1,y-3,3,6,white);}
        }break;
      case 'port.moon':{
        // Keep the entire moving disc in the water, clear of the bow and rope.
        const x=202-42*step(.02,1.48);oval(x,112,13,13,'#ebcf94');rect(x-3,97,7,2,'#eccb96');break;
      }
      case 'box.signal':send(199,43,d,[[0,.27]]);break;
      case 'box.answer':send(208,86,d,[[0,.27]]);break;
      case 'ice.far':shine(168,110,4,white);break;
      case 'ice.send':send(215,129,d);break;
      case 'ice.still':case 'ice.lower':oval(148,107,2,2,'#7d90a1');break;
      case 'ice.reply':shine(148,107,3,white);send(148,107,d);break;
      case 'ice.code':
        if(d.role!=='トア')send(148,107,d,[[0,.21],[.38,.71],[1.38,.21],[1.76,.71]]);
        break;
      case 'port.right':case 'court.right':{
        if(d.id==='reverse-home')break;
        const x=key==='port.right'?89:88;
        ring(x,69,41,35,2.82,4.18,'#edc58c');ring(x,69,50,42,2.99,4.02,'#edc58c');break;
      }
      case 'tower.first':shutter(1);break;
      case 'tower.second':shutter(2);break;
      case 'tower.third':shutter(3);break;
      case 'observatory.reply':if(d.cue)send(124,138,d);break;
      case 'observatory.sleep':blend(.27,()=>rect(0,0,W,H,night));break;
      case 'court.party':party(d,173,112);break;
      case 'duel.call':sweep(133,77,Math.PI);break;
      case 'duel.front':party(d,177,76,.26*step(0,.54),[4,230]);break;
      case 'view.lamp':send(197,40,d);break;
      case 'view.jump':ring(173,70,30,16,.5,5.2,'#8cb3d4');break;
      case 'view.flash':blend(.19+.27*(1-step(.1,.33)),()=>rect(0,0,W,H,'#f2cb92'));break;
      case 'eye.reflection':{
        const n=d.party?.length||0;
        for(const [i,m] of (d.party||[]).entries())animal(m,160+(i-(n-1)/2)*16,116,19,i>1);
        break;
      }
      case 'eye.heal':party(d,171,70);if(d.cue)send(159,141,d);break;
      case 'eye.answer':send(159,141,d,[[0,.27]]);break;
      case 'eye.raise':spark(160,77,5);break;
      // The half-closed eye is off-centre in its close-up.
      case 'eye.blink':if(d.cue)send(204,108,d,[[0,.11]]);break;
      case 'eye.last':if(d.cue)send(160,76,d,[[0,.11]]);break;
      case 'lights.out':lamps();break;
      case 'lights.dark':case 'card.more':blend(.68,()=>rect(0,0,W,H,night));break;
      case 'card.home':blend(.58,()=>rect(0,0,W,H,night));break;
      case 'thread.one':shine(169,112,4,white);break;
      case 'root.sleep':{
        party(d,170,62);
        const xs=positions[d.party?.length||0];
        for(const x of xs){
          for(let i=0;i<2;i++){
            const y=106-i*8-(quiet?0:round(1.7*sin(t*3)));
            line(x+i*5,y,x+4+i*5,y,'#f3dfb7');line(x+i*5,y+4,x+4+i*5,y,'#f3dfb7');line(x+i*5,y+4,x+4+i*5,y+4,'#f3dfb7');
          }
        }
        break;
      }
      case 'shell.five':case 'shell.four':case 'shell.above':shellChimes(key);break;
      case 'tablet.open':case 'tablet.fifth':{
        const tap=key==='tablet.fifth';
        const y=tap?120:147,start=tap?27:46,wide=tap?38:39;
        if(tap){
          const q=step(.02,.56);
          line(179,y,179+(270-179)*q,y,'#c34643',3);
          line(179,y,179-(179-40)*q,y,'#c34643',3);
        }
        for(let i=0;i<7;i++){
          const x=start+i*wide,col=tap&&i===4?'#ef8063':'#8389a2';
          oval(x,y,8,8,'#252942');oval(x,y,7,7,tap&&i===4?'#ae3e40':'#464a65');
          spark(x,y,5,col);
        }
        break;
      }
      case 'forge.needle':if(!d.role){
        const u=quiet?0:sin(32*t)*.11*max(0,1-t/2.1);
        for(let i=-1;i<=1;i++){
          line(171+i,97,171+i+38*sin(u),97+38*cos(u),'#c4685b',2);
          line(171+i,97,171+i-18*sin(u),97-18*cos(u),'#9cb8b7',2);
        }
        oval(171,97,5,5,'#ae6e4b');oval(171,97,3,3,'#f1c689');
        break;
      }break;
      case 'road.alone':case 'road.company':case 'road.rescue':road(key,d);break;
      case 'road.whistle':sweep(133,93,Math.PI);break;
      case 'gates.ebb':nineFlames();break;
      case 'beast.wait':case 'beast.word':case 'beast.eye':brokenCode(key);break;
      case 'beast.reply':send(78,116,d);party(d,173,72,.38*step(.13,.63),[122,318]);break;
      case 'thread.gold':blend(.08+.31*(1-step(.15,.57)),()=>rect(0,0,W,H,'#ffeeae'));break;
      case 'card.end':blend(.22,()=>rect(0,0,W,H,night));break;
      // EFFECTS
    }
  }
  function paint(canvas,key,data={},seconds=2,still=false){
    c=canvas.getContext('2d');t=max(0,seconds);quiet=still;
    sx=canvas.width/W;sy=canvas.height/H;
    c.save();c.scale(sx,sy);c.imageSmoothingEnabled=false;
    const spec=select(key,data);
    const img=spec&&getImage(spec[0]);
    if(img?.naturalWidth)stillFrame(img,spec[1],key);
    else rect(0,0,W,H,night);
    if(!spec||img?.naturalWidth)effects(key,data,spec);
    c.restore();c=null;
    return !spec||!!img?.naturalWidth;
  }
  // The notebook is only an index. Load the first witnessed cut lazily, in
  // its own clipping frame, without re-running a sound, cue or story callback.
  function thumbnail(d){
    const row=WhistleScript.pages(d.id,d.flags)[0];
    if(!row)return null;
    const keys=select(row.art,{...d,line:0,role:row.speaker,cue:row.cue});
    if(!keys)return null;
    const [id,n]=keys,box=document.createElement('span'),img=new Image();
    box.className='ws-thumb';img.alt='';img.loading='lazy';img.decoding='async';img.draggable=false;
    img.style.left=(n&1?'-100%':'0');img.style.top=(n>1?'-100%':'0');
    img.onload=()=>{
      img.style.width=img.naturalWidth===TILE?'100%':'200%';
      img.style.visibility='visible';
    };
    img.src=window.WhistleSheets?.[id]||'assets/story/'+id+'.webp';
    box.append(img);return box;
  }
  const ready=()=>Promise.allSettled([...pending]);
  return Object.freeze({paint,ready,preload,select,thumbnail,describe});
})();
