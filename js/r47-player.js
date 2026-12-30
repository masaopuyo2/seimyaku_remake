/* Story player shared by the adventure and the self-contained reading copy. */
window.WhistlePlayer=(()=>{
  'use strict';
  const signals={
    one:{title:'一度だけ光らせる',send:'ひとつ、短く。',reply:'氷の向こうで、ひとつ、短く。',match:'ひとつ、短く。',pulses:[[0,.27]]},
    two:{title:'二度光らせる',send:'ひとつ。少し置いて、もうひとつ。',reply:'ひとつ。同じだけ間を置いて、もうひとつ。',match:'間を置いて、ふたつ。',pulses:[[0,.25],[.62,.25]]},
    long:{title:'長く光らせる',send:'細く、長く、灯をともした。',reply:'同じ長さだけ、向こうの灯がともった。',match:'ひとつ、長く。',pulses:[[0,1.15]]}
  };
  const sole={meat:'香草肉をあげる',nut:'木の実を受け取る',down1:'一枚目を下ろす',down2:'二枚目を下ろす',down3:'三枚目を下ろす',answer:'返事をする',wave:'手を振り返す'};
  const names=['','燈狐コハク','若葉球ポポロ','羽雫リュネ'];
  const fallback={5:'熾角トルガ',9:'宵茸メメノ',14:'潮跳ねナナク'};
  const element=(tag,cls,txt='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=txt;return el;};
  function button(label,fn,cls=''){
    const b=element('button','ws-btn '+cls,label);
    b.type='button';b.onclick=fn;return b;
  }
  let current=null,revealing=false;
  // The return can open another dialog (e.g. a TOPIC) immediately. Put the
  // curtain in the top layer after the destination is ready, then restore focus.
  function reveal(){
    if(current||document.hidden)return;
    const veil=element('dialog','ws-return');
    veil.setAttribute('aria-label','場面転換');
    veil.addEventListener('cancel',e=>e.preventDefault());
    veil.addEventListener('keydown',e=>{e.preventDefault();e.stopPropagation();});
    document.body.append(veil);
    try{veil.showModal();}catch{veil.remove();return;}
    revealing=true;
    const finish=()=>{
      clearTimeout(timer);
      document.removeEventListener('visibilitychange',finish);
      revealing=false;
      veil.close();veil.remove();
    };
    const timer=setTimeout(finish,580);
    document.addEventListener('visibilitychange',finish,{once:true});
  }
  const sound=()=>window.GameSound;
  let effects=[];
  function halt(){
    for(const o of effects){try{o.stop()}catch{/* completed */}}
    effects=[];
  }
  function cue(key,signal,art){
    halt();
    if(!key)return;
    const bus=sound()?.channel?.();if(!bus)return;
    const stop=window.R47Foley?.play(bus,key,signal,art);
    if(stop){effects.push({stop});return;}
    const {context:c,output}=bus;
    function note(start,hz,end,duration,gain=.07,type='sine',bend=.4){
      const voice=c.createOscillator(), env=c.createGain(),t=c.currentTime+start+.012;
      voice.type=type;voice.frequency.setValueAtTime(hz,t);
      voice.frequency.exponentialRampToValueAtTime(end,t+duration*bend);
      env.gain.setValueAtTime(.0001,t);
      env.gain.exponentialRampToValueAtTime(gain,t+.019);
      env.gain.exponentialRampToValueAtTime(gain*.62,t+duration*.7);
      env.gain.exponentialRampToValueAtTime(.0001,t+duration);
      voice.connect(env);env.connect(output);
      voice.onended=()=>{voice.disconnect();env.disconnect();};
      effects.push(voice);voice.start(t);voice.stop(t+duration+.02);
    }
    const arpeggio=(notes,interval=.09,duration=.4)=>notes.forEach((n,i)=>note(i*interval,n,n,duration,.035));
    try{
      switch(key){
        case 'whistle':
          for(const [t,hz,end,len] of [[0,1020,1397,.21],[.31,1270,1864,.36]]){
            note(t,hz,end,len,.066);note(t,hz*2,end*2,len,.006);
          }break;
        case 'blink':note(0,1046,440,.15,.045);note(.11,523,1568,.29,.043);note(.24,1568,1568,.36,.017);break;
        case 'once':case 'reply':case 'send':
          for(const [at,len] of signals[key==='once'?'one':signal].pulses){
            const pitch=key==='reply'?784:523;
            note(at,pitch,pitch,len,.052);note(at,pitch*2,pitch*2,len,.011);
          }break;
        case 'tap':note(0,410,144,.11,.055,'triangle');break;
        case 'pop':note(0,261,520,.137);break;
        case 'pair':arpeggio([587,880],.42,.82);break;
        case 'ring':note(0,880,880,.3,.04);break;
        case 'chime':arpeggio([784,1046,1568],.085,.52);break;
        case 'day':arpeggio([392,523,659,784,1046],.09,.45);break;
        case 'code':arpeggio([880,880,660,880,1046,660],.19,.12);break;
        case 'dim':arpeggio([587,440,392],.21,.22);break;
        case 'wave':case 'wind':for(let i=0;i<7;i++)note(i*.09,240+i*7,65,1.2,.009,'triangle',.95);break;
        case 'roar':case 'earth':for(let i=0;i<5;i++)note(i*.07,(key==='roar'?258:95)+i*7,40+i*3,.62,.03,'triangle',.65);break;
        case 'belly':for(let i=0;i<4;i++)note(i*.14,94+i*7,61,.24,.065,'triangle');break;
        case 'metal':arpeggio([312,936,2217],.018,.15);break;
        case 'drop':note(0,390,1244,.15,.045);break;
        case 'four':case 'five':arpeggio([293,349,392,523,587].slice(0,key==='four'?4:5),.21,.34);break;
        case 'ending':arpeggio([392,523,659,784,1046,988,784,659,784,1046],.27,.64);break;
      }
    }catch{/* muted and audio-less browsers have the same visual cues */}
  }
  // One continuous gust across the opening cuts, mixed on the BGM bus.
  // Keep the wind well below the whistle, even on a quick page turn.
  function dawnWind(){
    const levels={'road.call':.055,'road.shadow':.055,'road.back':.12,'road.morning':.12,'road.city':.035};
    let layer=null,art='';
    function stop(){
      if(!layer)return;
      const {c,level,sources}=layer;
      layer=null;
      const t=c.currentTime;
      level.gain.setTargetAtTime(0,t,.055);
      for(const source of sources)source.stop(t+.32);
    }
    function start({context:c,output}){
      if(window.R47Foley?.enabled()){
        const gust=c.createBufferSource(),level=c.createGain();
        gust.buffer=R47Foley.sample(c,'wind');gust.loop=true;
        level.gain.value=0;
        gust.connect(level).connect(output);
        gust.onended=()=>{gust.disconnect();level.disconnect();};
        gust.start();layer={c,level,sources:[gust]};return;
      }
      const noise=c.createBufferSource(),buffer=c.createBuffer(1,6*c.sampleRate,c.sampleRate);
      const samples=buffer.getChannelData(0);
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
      noise.buffer=buffer;noise.loop=true;
      const air=c.createBiquadFilter(),leaves=c.createBiquadFilter(),breath=c.createGain(),level=c.createGain();
      air.type='highpass';air.frequency.value=135;
      leaves.type='lowpass';leaves.frequency.value=585;
      breath.gain.value=.78;level.gain.value=0;
      noise.connect(air).connect(leaves).connect(breath).connect(level).connect(output);
      const sources=[noise];
      function swell(rate,depth,param){
        const lfo=c.createOscillator(),scale=c.createGain();
        lfo.frequency.value=rate;scale.gain.value=depth;
        lfo.connect(scale).connect(param);sources.push(lfo);
        lfo.onended=()=>{lfo.disconnect();scale.disconnect();};
      }
      swell(.094,190,leaves.frequency);
      swell(.14,.23,breath.gain);
      swell(.253,.09,breath.gain);
      noise.onended=()=>{for(const node of [noise,air,leaves,breath,level])node.disconnect();};
      for(const source of sources)source.start();
      layer={c,level,sources};
    }
    function mix(){
      const bus=sound()?.musicChannel?.(),settings=sound()?.settings;
      if(!bus||!sound()?.enabled||!settings?.master||!settings?.bgm||!art){stop();return;}
      if(!layer){
        try{start(bus);}catch{return;}
      }
      const target=levels[art]??.22;
      layer.level.gain.setTargetAtTime(target,layer.c.currentTime,target<.1 ? .045 : .32);
    }
    const off=sound()?.onUnlock?.(()=>{if(!layer)mix();});
    document.addEventListener('visibilitychange',mix);
    window.addEventListener('seimyaku-audio-settings',mix);
    return {
      page(key){art=key;mix();},
      close(){
        off?.();document.removeEventListener('visibilitychange',mix);
        window.removeEventListener('seimyaku-audio-settings',mix);stop();
      }
    };
  }
  // Choose music by episode. Several flashbacks reuse art from another
  // location, and the surface route shares the deep routes' visual motifs.
  const depths=new Set(['root','fruit','shell','echo','frost','path','tablet','shapes','fall','shadow','furnace','needle','garden','twin']);
  const field=new Set(['join','mineguard','sail','cave','fault','pond','shore','stone','sea','reeva','tower','decode',
    'nebula','memory','below','disc1','upstream','disc2','disc3','drain','guardians','astoria','rest']);
  function music(id,art){
    if(id==='tune-return'&&art==='tune.forest')return 'fragment';
    if(window.AdventureMusic?.hasHomecoming){
      if(id==='reunion'&&art==='thread.face')return 'homecoming';
      if(id==='weave'||id==='reverse-home')return 'homecoming';
    }
    if(id==='dawn'||id==='royal'||id==='reunion'||id==='answer'||id==='gate5'||
        id==='fault'&&/blink|hold|rocks/.test(art)||id==='surface'&&/^(card.dark|eye|root|lights|card.more)/.test(art)||
        art==='card.end'||art==='card.dark')return null;
    if(id==='weave'||id==='reverse-home')return 'sevenLights';
    if(/^(gate|pass)[1-5]$/.test(id))return 'fiveGates';
    if(depths.has(id))return 'deepDungeon';
    if(field.has(id)||id==='yurane'&&art.startsWith('mine.'))return 'dungeon';
    return 'town';
  }
  // Absolute points in the two recordings of 「ただいま、ルノ」. The last
  // four cuts share one rhythm, counted from the decay of the final chord.
  const finaleCuts={
    remaster:[160.60,165.34,170.12,174.68,179.18,183.72,188.1,195.03,202.02,207.48,215.36,222.78,224,228.04,228.85],
    classic:[64.67,68.98,71.63,73.92,76.24,78.53,80.83,87.76,94.67,100.84,105.26,112.60925,113.82925,117.86925,118.67925]
  };
  function playFinale(data,rows,hooks){
    const music=window.AdventureMusic;
    const score=()=>sound()?.settings?.musicMode==='classic'?finaleCuts.classic:finaleCuts.remaster;
    const still=window.BattleSettings?.mode==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches;
    const last=rows.length-1,whistle=rows.findIndex(row=>row.cue==='whistle');
    const d=element('dialog','ws-screen ws-finale');
    d.id='whistle';d.dataset.scene='reverse';d.setAttribute('aria-label',WhistleScript.get('reverse').title);
    const frame=element('div','ws-frame'),picture=element('button','ws-picture');
    const canvas=element('canvas','ws-pixels'),memory=element('canvas','ws-memory');
    for(const c of [canvas,memory]){
      c.width=256;c.height=144;c.setAttribute('aria-hidden','true');
    }
    picture.type='button';picture.onclick=toggle;picture.append(canvas);
    const caption=element('div','ws-caption'),title=element('div','ws-text');
    const lantern=element('span','ws-lantern');lantern.setAttribute('aria-hidden','true');
    const description=element('span','ws-description');
    caption.setAttribute('aria-live','polite');caption.setAttribute('aria-atomic','true');
    caption.append(element('span','ws-name'),title,description);
    const retry=button('挿絵を読み直す',()=>load(true),'ws-retry-art');
    const question=element('p','ws-confirm','最後まで早送りしますか？');
    frame.append(picture,caption,lantern,memory,retry,question);
    const header=element('header','ws-film-head'),counter=element('span','ws-count');
    const volume=button('',()=>sound()?.toggle?.(),'ws-sound');
    const exit=button(hooks.exit||(data.reader?'目次':data.serial?'手帖へ':'戻る'),()=>finish('exit'),'ws-exit');
    header.append(element('b','',WhistleScript.get('reverse').title),counter,volume,exit);
    const tools=element('footer','ws-tools');
    const prev=button('‹　前へ',()=>move(-1),'ws-prev');
    const pause=button('',toggle,'ws-pause');
    const next=button('',()=>move(1),'ws-next');next.id='ws-next';
    const skip=button('早送り',skipTo,'ws-skip');
    const meter=element('div','ws-progress'),fill=element('i','');meter.append(fill);
    tools.append(meter,prev,pause,skip,next);
    d.append(frame,header,tools);

    let cuts=score(),pos=-1,age=0,anchor=0,raf=0,lastPaint=0,view=0,fade=0,hide;
    let paused=false,waiting=false,confirm=false,alive=true,called=false;
    const running=()=>alive&&!paused&&!waiting&&!confirm&&!document.hidden&&pos!==last;
    const duration=()=>cuts[pos+1]-cuts[pos];
    function controls(){
      clearTimeout(hide);
      d.classList.remove('ws-clean');
      if(running())hide=setTimeout(()=>{
        if(d.matches(':focus-visible')||tools.querySelector(':focus-visible')||header.querySelector(':focus-visible'))return;
        d.classList.add('ws-clean');
      },2800);
    }
    function ui(){
      const end=pos===last;
      d.classList.toggle('ws-done',end);
      d.classList.toggle('ws-confirming',confirm);
      d.classList.toggle('ws-offstage',document.hidden);
      counter.textContent=String(pos+1).padStart(2,'0')+' / '+rows.length;
      fill.style.width=(pos+1)/rows.length*100+'%';
      question.hidden=!confirm;
      picture.disabled=confirm;
      prev.disabled=pos===0;
      prev.hidden=pause.hidden=confirm;
      pause.textContent=end?'もう一度':paused?'再生':'一時停止';
      picture.setAttribute('aria-label',pause.textContent);
      skip.hidden=!!data.firstRead||end;
      skip.textContent=confirm?'早送りする':'早送り';
      next.textContent=confirm?'戻る':!end?'次へ　›':data.replay&&!data.serial?'回想を閉じる':hooks.last||'進む　▸';
      exit.hidden=end||confirm||!(data.replay||data.reader);
      volume.hidden=!sound()||end||confirm;
      volume.textContent=sound()?.enabled?'音 入':'音 切';
      volume.setAttribute('aria-pressed',String(!!sound()?.enabled));
      volume.setAttribute('aria-label',sound()?.enabled?'すべての音を消す':'音を入れる');
    }
    // The picture clock also runs with sound disabled. Only seek the audio
    // when the clock is interrupted, never between neighbouring music cuts.
    function sync(){
      const recording=music?.hasHomecoming;
      const track=pos>=whistle?null:recording?'homecoming':'sevenLights';
      music?.setMontage({track,position:cuts[pos]+age-(recording?0:cuts[0]),paused:!running()});
      if(!running())halt();
      else if(pos===whistle&&!called){
        called=true;cue('whistle',data.signal,rows[pos].art);
      }
    }
    function paint(){
      if(fade){
        memory.style.opacity=String(Math.max(0,1-age/fade));
        if(age>=fade)fade=0;
      }
      return WhistleArt.paint(canvas,rows[pos].art,data,still?4:age,still);
    }
    function frameAt(now){
      if(!running())return;
      age=Math.max(0,(now-anchor)/1000);
      if(age>=duration()){
        enter(pos+1,true,Math.min(.1,age-duration()));
        return;
      }
      if(now-lastPaint>=40&&(fade||(!still&&age<5.5))){
        paint();lastPaint=now;
      }
      raf=requestAnimationFrame(frameAt);
    }
    function run(seek){
      cancelAnimationFrame(raf);
      if(seek)sync();
      if(running()){
        anchor=performance.now()-age*1000;
        raf=requestAnimationFrame(frameAt);
      }
    }
    function load(seek){
      const id=++view;
      retry.hidden=true;
      WhistleArt.preload(rows,data,pos);
      waiting=!paint();
      if(waiting){memory.style.opacity=fade?'1':'0';controls();}
      run(seek||waiting);
      WhistleArt.ready().then(()=>{
        if(!alive||view!==id)return;
        const ok=paint();
        retry.hidden=ok;
        if(waiting&&ok){
          waiting=false;run(true);controls();
        }
      });
    }
    function enter(index,auto=false,over=0){
      halt();
      // Dissolve the scenes in town. Cut directly to the whistle and the
      // running party, then let the road go dark before the title comes up.
      const cut=index===whistle||index===whistle+1;
      fade=auto&&!still&&!cut ? (index===last-1 ? .7 : .62) : 0;
      d.classList.toggle('ws-curtain',index===last&&auto&&!still);
      if(fade)memory.getContext('2d').drawImage(canvas,0,0);
      memory.style.opacity=fade?'1':'0';
      pos=index;age=over;called=false;lastPaint=0;
      const row=rows[pos];
      d.dataset.page=String(pos);d.dataset.art=row.art;
      data.line=pos;data.role=row.speaker;data.cue=row.cue;
      description.textContent=row.text?'':WhistleArt.describe(row.art);
      title.replaceChildren();lantern.replaceChildren();
      if(pos===last){
        const [name,end]=row.text.split('　');
        title.append(element('span','',name),element('b','',end));
        // A single, silent answer in the lighthouse window. Use the player's
        // exact interval from the sea, independently of the two-note whistle.
        const signal=signals[data.signal]||signals.one;
        if(!still)for(const [at,len] of signal.pulses){
          const light=element('i','');
          light.style.animationDelay=(1.15+at)+'s';
          light.style.animationDuration=(len+.12)+'s';
          lantern.append(light);
        }
        title.setAttribute('aria-label','灯台の灯が応えた。'+signal.match+row.text);
      }
      hooks.page?.(pos,data);
      ui();load(!auto||pos===whistle);
      if(!auto||pos===last)controls();
      if(pos===last){
        // There is no deadline on 「完」. A manual step shows it immediately.
        fade=0;memory.style.opacity='0';
        if(document.activeElement===picture||document.activeElement===pause)next.focus({preventScroll:true});
      }
    }
    function change(){
      if(paused&&!confirm){fade=0;memory.style.opacity='0';}
      ui();run(true);controls();
    }
    function toggle(){
      if(confirm)return;
      if(pos===last){paused=false;enter(0);return;}
      paused=!paused;change();
    }
    function move(by){
      if(confirm){confirm=false;change();return;}
      if(by<0&&pos===0)return;
      if(pos+by>last){finish('done');return;}
      enter(pos+by);
    }
    function skipTo(){
      if(data.firstRead||pos===last)return;
      if(confirm){finish('done',true);return;}
      confirm=true;change();next.focus({preventScroll:true});
    }
    function settings(){
      const newCuts=score();
      if(cuts!==newCuts&&pos!==last){
        const progress=age/duration();
        cuts=newCuts;age=progress*duration();run(true);
      }else cuts=newCuts;
      ui();
    }
    function finish(action,fast=false){
      if(!alive)return;
      alive=false;clearTimeout(hide);cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange',change);
      window.removeEventListener('seimyaku-audio-settings',settings);
      halt();music?.clearMontage();
      const linger=!fast&&action!=='exit'&&!still&&!document.hidden&&hooks.linger?.(action);
      current=null;d.close();d.remove();hooks.finish?.(action,data);
      if(linger)reveal();
    }
    d.addEventListener('cancel',e=>{
      e.preventDefault();
      if(confirm)move(-1);
      else if(data.replay||data.reader)finish('exit');
      else if(pos!==last)toggle();
    });
    d.addEventListener('keydown',e=>{
      e.stopPropagation();controls();
      if(e.repeat&&['Enter',' ','ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();return;}
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1);}
      if(e.key===' '&&!confirm&&pos<last){e.preventDefault();toggle();}
    });
    d.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')controls();});
    d.addEventListener('pointerdown',controls);
    d.addEventListener('click',e=>{if(e.target===d)toggle();});
    document.addEventListener('visibilitychange',change);
    window.addEventListener('seimyaku-audio-settings',settings);
    current=d;document.body.append(d);d.showModal();
    enter(Math.max(0,Math.min(data.page||0,last)));
    return true;
  }
  function play(params,hooks={}){
    if(current)return false;
    const data={...params};
    const scene=WhistleScript.get(data.id),rows=WhistleScript.pages(data.id,data.flags);
    if(!rows.length)return false;
    if(scene.id==='reverse')return playFinale(data,rows,hooks);
    if(data.reader&&hooks.bridge)rows.unshift({art:rows[0].art,cue:'',speaker:'旅の記録',choice:'',text:hooks.bridge,bridge:true});
    const wind=scene.id==='dawn'?dawnWind():null;
    const d=element('dialog','ws-screen');
    d.id='whistle';d.dataset.scene=scene.id;d.setAttribute('aria-labelledby','ws-title');
    const stage=element('article','ws-stage'),head=element('header','ws-head');
    const part=element('span','ws-part',scene.part);
    const title=element('h2','ws-title',scene.title);title.id='ws-title';
    const counter=element('span','ws-count');
    const progress=element('div','ws-progress'),fill=element('i','');progress.append(fill);
    const picture=element('button','ws-picture'),canvas=element('canvas','ws-pixels');
    picture.type='button';picture.setAttribute('aria-label','絵を送る');
    canvas.width=256;canvas.height=144;canvas.setAttribute('aria-hidden','true');
    const retryArt=button('挿絵を読み直す',showArt,'ws-retry-art');
    retryArt.hidden=true;
    const frame=element('div','ws-frame');frame.append(picture,retryArt);
    const caption=element('section','ws-caption');caption.setAttribute('aria-live','polite');caption.setAttribute('aria-atomic','true');
    const name=element('b','ws-name'),text=element('p','ws-text'),choices=element('div','ws-choices');
    const tools=element('footer','ws-tools');
    const skip=button('早送り',skipTo,'ws-skip'),prev=button('‹　前へ',back,'ws-prev');
    const next=button('次へ　▸',advance,'ws-next');
    next.id='ws-next';
    const soundBtn=button('',()=>{sound()?.toggle?.();volume()},'ws-sound');
    function volume(){
      soundBtn.textContent=sound()?.enabled?'音 入':'音 切';
      soundBtn.setAttribute('aria-label',sound()?.enabled?'すべての音を消す':'音を入れる');
      soundBtn.setAttribute('aria-pressed',String(!!sound()?.enabled));
    }
    volume();soundBtn.hidden=!sound();
    const zoom=button('',()=>inspect(!inspecting),'ws-zoom');
    zoom.title='挿絵だけを見る';
    zoom.setAttribute('aria-label',zoom.title);
    zoom.setAttribute('aria-pressed','false');
    head.append(part,title,counter,zoom);
    if(data.replay||data.reader){
      const exit=button(data.reader?'目次':data.serial?'手帖へ':'戻る',()=>finish('exit'),'ws-exit');
      head.append(exit);
    }
    const description=element('span','ws-description');
    picture.append(canvas);caption.append(name,text,description);
    tools.append(prev,soundBtn,skip,next);
    stage.append(head,progress,frame,caption,choices,tools);d.append(stage);
    let pos=Math.min(data.page||0,rows.length-1),floor=0,tick,last=0,time=0,view=0,peeking=false,alive=true,skipConfirm=false,inspecting=false;
    if(pos>0)for(let i=0;i<pos;i++)if(rows[i].choice)floor=i+1;
    let still=window.BattleSettings?.mode==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches;
    function stopFrame(){if(tick)cancelAnimationFrame(tick);tick=0;}
    function finish(action='done',fast=false){
      if(!alive)return;
      alive=false;stopFrame();
      const linger=!fast&&action!=='exit'&&!still&&!document.hidden&&hooks.linger?.(action);
      let timer;
      function close(){
        if(current!==d)return;
        clearTimeout(timer);
        document.removeEventListener('visibilitychange',close);
        window.removeEventListener('seimyaku-audio-settings',volume);
        halt();wind?.close();
        current=null;d.close();d.remove();
        hooks.finish?.(action,data);
        if(linger)reveal();
      }
      if(!linger){close();return;}
      // Two quiet lights, one after the other. Let the last cue ring out.
      stage.inert=true;
      d.classList.add('ws-leaving');
      const stars=element('div','ws-twins');
      stars.setAttribute('aria-hidden','true');
      stars.append(element('i',''),element('i',''));
      frame.append(stars);
      timer=setTimeout(close,1080);
      document.addEventListener('visibilitychange',close,{once:true});
    }
    function paint(now){
      if(!alive)return;
      let drawn=false;
      if(!last||now-last>=1000/24-1){
        last=now;
        const art=peeking?'pond.peek':rows[pos].art;
        drawn=WhistleArt.paint(canvas,art,data,still?4:(now-time)/1000,still);
      }
      if(!still&&alive&&now-time<5500)tick=requestAnimationFrame(paint);
      return drawn;
    }
    function showArt(){
      if(!alive)return;
      retryArt.hidden=true;
      stopFrame();time=performance.now();last=0;
      const frameId=++view;
      WhistleArt.preload(rows,data,pos);
      paint(time);
      WhistleArt.ready().then(()=>{
        if(!alive||view!==frameId)return;
        stopFrame();last=0;
        retryArt.hidden=paint(performance.now());
      });
    }
    function inspect(on){
      if(zoom.hidden||!alive)return;
      inspecting=!!on;
      d.classList.toggle('is-inspecting',inspecting);
      picture.disabled=!inspecting&&(!choices.hidden||skipConfirm);
      picture.setAttribute('aria-label',inspecting?'台詞に戻る':'絵を送る');
      zoom.title=inspecting?'台詞に戻る':'挿絵だけを見る';
      zoom.setAttribute('aria-label',zoom.title);
      zoom.setAttribute('aria-pressed',String(inspecting));
      (inspecting?picture:zoom).focus({preventScroll:true});
    }
    function pick(key,value){
      if(!alive||rows[pos].choice!==key)return;
      if(key==='pond'){
        if(value==='look'){peeking=true;render();return;}
        finish(value);return;
      }
      if(key==='signal')data.signal=value;
      hooks.choose?.(key,value);
      if(pos===rows.length-1){finish(value);return;}
      floor=++pos;render();
    }
    function advance(){
      if(!alive)return;
      if(inspecting){inspect(false);return;}
      if(skipConfirm){skipConfirm=false;render();return;}
      if(peeking){peeking=false;render();return;}
      if(rows[pos].choice)return;
      if(pos===rows.length-1){finish();return;}
      pos++;render();
    }
    function back(){
      if(!alive)return;
      if(peeking||skipConfirm){peeking=false;skipConfirm=false;render();return;}
      if(pos<=floor)return;
      pos--;render();
    }
    function skipTo(){
      if(!alive||data.firstRead||rows[pos].choice||peeking)return;
      if(!skipConfirm){skipConfirm=true;render();return;}
      skipConfirm=false;
      const at=rows.findIndex((r,i)=>i>=pos&&r.choice);
      if(at===-1){finish('done',true);return;}
      pos=at;render();
    }
    function render(){
      if(!alive)return;
      const row=rows[pos],key=row.choice;
      data.role=row.speaker;data.cue=row.cue;data.line=pos-(rows[0].bridge?1:0);
      d.classList.toggle('ws-bridge',!!row.bridge);
      d.dataset.art=peeking?'pond.peek':row.art;
      d.dataset.page=String(pos);
      zoom.hidden=skipConfirm||row.art==='card.dark';
      counter.textContent=String(pos+1).padStart(2,'0')+' / '+String(rows.length).padStart(2,'0');
      fill.style.width=(pos+1)/rows.length*100+'%';
      const vars={starter:names[data.starter],friend:window.BattleData?.SPECIES?.[data.friend]?.name||fallback[data.friend]||'新しい仲間',...(signals[data.signal]||signals.one)};
      name.textContent=row.speaker;
      name.hidden=!row.speaker||skipConfirm||peeking;
      text.textContent=skipConfirm?'選択肢があれば、その手前で止まります。この場面を早送りしますか？':
        peeking?(data.flags.book?'消えない光は、水面よりずっと深いところにある。':'消えない光は、水の底にある。王立図書館に、ここを訪れた人の手記があるらしい。'):
        row.text.replace(/\{(\w+)\}/g,(_,k)=>vars[k]??'');
      description.textContent=text.textContent?'':WhistleArt.describe(row.art);
      caption.classList.toggle('is-quiet',!text.textContent);
      const special=!row.bridge&&['tower.read','beast.word','beast.wait','card.home','card.more','card.end','road.city','eye.full','beast.full'].includes(row.art);
      caption.classList.toggle('is-caption',special&&!skipConfirm);
      choices.replaceChildren();
      const add=(value,label)=>{
        const b=button(label,()=>pick(key,value),'ws-option');b.dataset.pick=value;choices.append(b);
      };
      if(key&&!peeking){
        if(key==='signal'){
          for(const [k,v] of Object.entries(signals))if(!data.locked||data.signal===k)add(k,v.title);
        }else if(key==='pond'){
          add('look','水面を覗き込む');
          if(data.flags.book)add('stone','小石を投げてみる');
          add('leave','その場を離れる');
        }else add(key,sole[key]);
      }
      choices.hidden=!choices.childElementCount;
      d.classList.toggle('is-choice',!choices.hidden);
      skip.hidden=!!data.firstRead||!!key||peeking||!!data.serial&&pos===rows.length-1;
      skip.textContent=skipConfirm?'早送りする':'早送り';
      next.hidden=!choices.hidden;
      next.textContent=skipConfirm?'戻る':peeking?'選び直す':pos!==rows.length-1?'次へ　▸':(data.replay&&!data.serial?'回想を閉じる':hooks.last||'進む　▸');
      prev.disabled=pos<=floor&&!peeking&&!skipConfirm;
      picture.disabled=!choices.hidden||skipConfirm;
      if(d.open){
        const focus=skipConfirm?next:choices.firstChild||next;
        focus?.focus({preventScroll:true});
      }
      if(!skipConfirm){
        hooks.page?.(pos,data);
        const track=music(scene.id,row.art);
        window.AdventureMusic?.setScene(track,{linger:row.art==='road.glance',quiet:row.art==='road.whistle'});
        wind?.page(row.art);
        cue(track==='homecoming'&&row.cue==='ending'?'':row.cue,data.signal||'one',row.art);
        showArt();
      }
    }
    picture.onclick=advance;caption.onclick=advance;
    d.addEventListener('cancel',e=>{
      e.preventDefault();
      if(inspecting)inspect(false);
      else if(data.replay||data.reader)finish('exit');
      else if(skipConfirm)back();
    });
    d.addEventListener('keydown',e=>{
      e.stopPropagation();
      if(!alive){e.preventDefault();return;}
      if(e.repeat&&['Enter',' ','ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();return;}
      if(e.key.toLowerCase()==='z'&&!e.ctrlKey&&!e.altKey&&!e.metaKey){e.preventDefault();if(!e.repeat)inspect(!inspecting);return;}
      if(inspecting){if(e.key.startsWith('Arrow'))e.preventDefault();return;}
      if(e.key==='Escape'&&skipConfirm){e.preventDefault();back();return;}
      if(!e.key.startsWith('Arrow'))return;
      e.preventDefault();
      const fwd=['ArrowDown','ArrowRight'].includes(e.key);
      if(!choices.hidden){
        const bs=[...choices.children];bs[(bs.indexOf(document.activeElement)+(fwd?1:-1)+bs.length)%bs.length]?.focus();
      }else if(fwd)advance();else back();
    });
    window.addEventListener('seimyaku-audio-settings',volume);
    current=d;document.body.append(d);d.showModal();render();
    return true;
  }
  // Settings audition uses the same clock and stop routine as the story.
  function audition(key){
    if(!current){cue(key,'two');return halt;}
    return ()=>{};
  }
  return Object.freeze({play,audition,get active(){return !!current},get revealing(){return revealing;},signals});
})();
