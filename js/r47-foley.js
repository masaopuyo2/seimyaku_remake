// 星脈Ⅱ　リマスター効果音。小さな素材は初めて鳴らすときにだけ展開する。
// One timing clock for every layer. No fetches, delayed decoding, or game RNG.
window.R47Foley=(()=>{
  'use strict';
  const bank=window.R47Samples, cache=new WeakMap();
  // Boost only R47 effect voices. The raw wind sample also loops on the music bus.
  const seGain=1.25;
  const enabled=()=>!!bank&&window.GameSound?.settings?.effectsMode==='remaster';
  function sample(c,key){
    let pool=cache.get(c);
    if(!pool){pool=new Map();cache.set(c,pool);}
    if(pool.has(key))return pool.get(key);
    const rate=key==='coinDrop'?48000:24000;
    const raw=atob(bank[key]),buffer=c.createBuffer(1,raw.length/2,rate),data=buffer.getChannelData(0);
    for(let i=0;i<data.length;i++){
      const word=raw.charCodeAt(i*2)|(raw.charCodeAt(i*2+1)<<8);
      data[i]=(word<<16>>16)/32768;
    }
    pool.set(key,buffer);
    return buffer;
  }
  // source, delay (s), level, pitch ratio, maximum length, offset
  const tones=(ratios,step,vol,duration,key='glass')=>ratios.map((r,i)=>[key,i*step,vol,r,duration]);
  const scores={
    // Selections, ordinary finds and the opening arpeggio use the original GameSound cues.
    toggle:[['wood',0,.14,.88],['glass',.01,.044,1.25,.26]],
    talk:[['page',0,.14,1.48,.17],['wood',0,.093,.86]],
    hit:[['punch',0,.205],['cut',0,.092,1.24,.2]],
    heavy:[['punch',0,.255,.84],['quake',0,.14,1.27,.38]],
    magic:[['cure',0,.133,1.22,.52],['wings',0,.098,1.21]],
    heal:[['cure',0,.122,1.06,.86]],
    defeat:[['shadow',0,.12,1.33,.86],...tones([1,.79,.66],.116,.072,.38,'pluck')],
    gold:[['coinDrop',0,.265]],
    chest:[['chest',0,.238]],
    reward:[['harp',0,.13,1.07,1.35]],
    'level-up':[['harp',0,.14,1.32,1.09],['glass',.19,.074,1.42,.62]],
    whistle:[['whistle',0,.103]],
    blink:[['pluck',0,.069,1.5,.25],['glass',.066,.042,.98,.41]],
    tap:[['wood',0,.225,.72],['pluck',0,.047,.82,.14]],
    crate:[['steps',0,.26,.79,.22],['wood',.04,.15,.51],['wood',.25,.18,.43],['steps',.44,.19,.77,.23]],
    pop:[['pluck',0,.088,1.12,.36]],
    pair:[['glass',0,.074,.82,.83],['glass',.42,.072,1.23,.71]],
    ring:[['glass',0,.086,1.02,.76]],
    chime:tones([1,1.25,1.5],.091,.063,.68),
    day:[['harp',0,.124,1.05,1.46],['glass',.245,.046,1.24,.72]],
    code:tones([.89,.89,.89,.89],.38,.069,.19).map((s,i)=>{s[1]=[0,.38,1.38,1.76][i];s[4]=i%2?.71:.21;return s;}),
    dim:tones([1.02,.805,.68],.218,.06,.40),
    wave:[['shore',0,.263,1,2.49]],
    wind:[['wind',0,.099,1.33,1.82,1.4],['wings',.026,.095,.72]],
    wing:[['wings',0,.206,.73],['wind',0,.074,1.4,1.26]],
    roar:[['dragon',0,.237]],
    furnace:[['dragon',0,.178,.84],['fire',0,.206,.94]],
    earth:[['quake',0,.26,.86],['fire',.01,.147,.72]],
    bush:[['leaves',0,.31,.73],['wings',.096,.194,.84],['punch',.20,.096,.79]],
    belly:[['belly',0,.191,.92]],
    metal:[['sword',0,.211,.84],['quake',.013,.153,1.39,.32]],
    shatter:[['ice',0,.39,.89],['sword',0,.112,1.23,.36]],
    drop:[['water',0,.197,.96]],
    splash:[['splash',0,.275,.9]],
    four:tones([.62,.74,.93,1.10],.224,.071,.41),
    five:tones([.62,.74,.93,1.10,1.24],.224,.071,.41),
    ending:[['harp',0,.117],['glass',.68,.055,1.25],['glass',1.01,.046,1.5]],
    fragment:[['ice',0,.25,1.25,.55],['glass',.16,.081,1.34,.59]],
    shard:tones([.93,1.24,1.5],.08,.074,.5),
    hp:[['cure',0,.21,1.19,.58]],
    mp:[['mana',0,.15,1.18]],
    group:[['harp',0,.14,1.3,.67],['cure',.06,.15,1.17,.67]],
    revive:[['harp',0,.18,1.1,1.23],['cure',.15,.153,1.28,.97]],
    regen:[['water',0,.125,1.24,.26],['glass',.02,.05,1.18,.29]],
    cleanse:[['splash',0,.114,1.6,.38],['cure',.027,.17,1.35,.61]]
  };
  // The fourth note lands when the hatchling appears.
  scores.hatch=scores.four;
  const special={'road.attack':'bush','box.push':'crate','box.alone':'crate','frost.wing':'wing',
    'fall.rise':'splash','gates.shatter':'shatter','forge.flare':'furnace'};
  function score(key,signal,art){
    if(['reply','send','once'].includes(key)){
      const pattern=window.WhistlePlayer?.signals?.[key==='once'?'one':signal]?.pulses||[[0,.27]];
      return pattern.map(([t,len])=>['glass',t,.082,key==='reply'?1.21:.81,len]);
    }
    return scores[special[art]||key];
  }
  // The existing material engine owns impact time, hit count and cancellation.
  const materials={
    fire:['fire'],blast:['fire',.73],ice:['ice',1.02,1.45],storm:['bolt',.89],earth:['quake',.96],
    water:['splash',1.17,1.23],leaf:['leaves',.91,1.25],wind:['wings',.83],light:['glass',1.15,.56],
    dark:['shadow',1,.97,.27],arcane:['cure',1.54,.72],slash:['cut',1.14,1,.04],metal:['sword'],
    claw:['leaves',1.44,1.1],bite:['punch',1.29],blunt:['punch',.84],tackle:['punch'],
    thrust:['sword',1.36],wing:['wings'],heal:['cure',1.3,.68],revive:['harp',1.42,.74],
    shield:['sword',.76,.86],buff:['harp',1.24,.72],poison:['water',.68],weak:['shadow',1.38,.8,.18],
    stun:['bolt',1.26],resist:['coins',1.32],miss:['cut',1.28],pre_scrape:['steps',1.36],
    pre_tinder:['fire',1.34],pre_glass:['ice',1.16],pre_static:['bolt',1.2],pre_breath:['wings',1.55],
    pre_sweep:['cut',1.59],pre_chime:['glass',.73,.69],pre_shade:['shadow',1.69,.82,.17],pre_splash:['water',1.15]
  };
  function material(c,name){
    if(!enabled()||!Object.hasOwn(materials,name))return null;
    const [key,rate=1,level=1,offset=0]=materials[name];
    return {buffer:sample(c,key),rate,level,offset,seGain};
  }
  const active=new Set();
  function hush(){for(const stop of active)stop();}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)hush();});
  window.addEventListener('seimyaku-audio-settings',({detail:s})=>{
    if(!enabled()||s.muted||!s.master||!s.se)hush();
  });
  function play(bus,key,signal,art){
    if(!enabled()||!bus)return null;
    const parts=Array.isArray(key)?key:score(key,signal,art);
    if(!Array.isArray(parts))return null;
    const {context:c,output}=bus;
    const nodes=[],start=c.currentTime+.006+(bus.delay||0);
    let stopped=false,remaining=0;
    function stop(){
      if(stopped)return;
      stopped=true;active.delete(stop);
      for(const [s,g,begins] of nodes){
        try{
          const t=c.currentTime;
          if(t<=begins){s.stop(t);continue;}
          if(g.gain.cancelAndHoldAtTime)g.gain.cancelAndHoldAtTime(t);
          else{
            const level=g.gain.value;
            g.gain.cancelScheduledValues(t);
            g.gain.setValueAtTime(level,t);
          }
          g.gain.setTargetAtTime(0,t,.004);
          s.stop(t+.022);
        }catch{}
      }
    }
    try{
      for(const [name,delay,vol,pitch=1,limit=Infinity,offset=0] of parts){
        const s=c.createBufferSource(),g=c.createGain();
        s.buffer=sample(c,name);
        const t=start+delay,length=Math.min(limit,(s.buffer.duration-offset)/pitch);
        if(length<=0)continue;
        s.playbackRate.value=pitch;
        g.gain.setValueAtTime(vol*seGain,t);
        g.gain.setValueAtTime(vol*seGain,t+length-Math.min(.085,length*.24));
        g.gain.linearRampToValueAtTime(0,t+length);
        s.connect(g);g.connect(output);nodes.push([s,g,t]);
        remaining++;
        s.onended=()=>{s.disconnect();g.disconnect();if(!--remaining)active.delete(stop);};
        s.start(t,offset);s.stop(t+length);
      }
      if(remaining)active.add(stop);
      return stop;
    }catch{stop();return null;}
  }
  return Object.freeze({enabled,sample,material,play});
})();
