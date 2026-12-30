(() => {
  'use strict';
  const preference = 'seimyaku2.audio-mix.v1';
  const defaults = Object.freeze({master:100, bgm:60, se:85, muted:false, effectsMode:'remaster', musicMode:'remaster'});
  const referenceLevel = Object.freeze({bgm:.80, se:1.10});
  const levels = ['master','bgm','se'];
  const startCue = { notes: [392, 494, 659], interval: .075, decay: .23, gain: .047 };
  const floorCue = { notes: [392, 494, 587, 784], interval: .075, decay: .23, gain: .044 };
  const cues = {
    enter: startCue, start: startCue,
    hatch:  { notes: [293, 349, 392, 523], interval: .21, decay: .34, gain: .047 },
    floor: floorCue, victory: floorCue,
    chest:  { notes: [220, 330], ends:[115,150], interval: .085, decay: .10, gain: .061, wave:'triangle' },
    select: { notes: [494], interval: 0, decay: .12, gain: .050 },
    toggle: { notes: [659], interval: 0, decay: .19, gain: .04 },
    gold:   { notes: [1174.66, 1567.98], interval: .066, decay: .23, gain: .044 },
    talk:   { notes: [392], interval: 0, decay: .085, gain: .025, wave: 'triangle' },
    hit:    { notes:[560,1120], ends:[220,500], interval:.008, decay:.11, gain:.035, wave:'triangle' },
    heavy:  { notes:[390,780], ends:[125,280], interval:.009, decay:.17, gain:.046, wave:'triangle' },
    magic:  { notes:[784,1047], ends:[392,659], interval:.036, decay:.20, gain:.032 },
    heal:   { notes:[523,784], interval:.10, decay:.20, gain:.039 },
    defeat: { notes:[349.23,293.66,220], interval:.078, decay:.30, gain:.053, wave:'triangle' },
    reward: { notes: [523.25, 659.25, 783.99, 1046.5], interval: .09, decay: .31, gain: .054 },
    'level-up': { notes: [587.33, 739.99, 880, 1174.66], interval: .052, decay: .19, gain: .039 },
  };
  function settingsFrom(value, fallback) {
    const next = {...fallback};
    for (const key of levels) {
      if (Number.isFinite(value?.[key])) next[key] = Math.min(100,Math.max(0,Math.round(value[key])));
    }
    if (typeof value?.muted === 'boolean') next.muted = value.muted;
    if (value?.musicMode === 'classic' || value?.musicMode === 'remaster') next.musicMode = value.musicMode;
    if (value?.effectsMode === 'classic' || value?.effectsMode === 'remaster') next.effectsMode = value.effectsMode;
    return Object.freeze(next);
  }

  let settings = defaults, context, master, effects, music, resuming;
  const unlocked = new Set();
  try {
    const raw = localStorage.getItem(preference);
    const old = localStorage.getItem('seimyaku2.sound.v1');
    settings = raw ? settingsFrom(JSON.parse(raw),defaults) : settingsFrom({muted:old==='off'},defaults);
  } catch { /* Session-local settings. */ }

  function applyMix(immediate=false) {
    if (!context || context.state==='closed') return;
    const now=context.currentTime;
    function level(node,value) {
      node.gain.cancelScheduledValues(now);
      if (immediate) node.gain.setValueAtTime(value,now);
      else node.gain.setTargetAtTime(value,now,.008);
    }
    level(master,settings.muted ? 0 : settings.master/100);
    level(effects,settings.se/100*referenceLevel.se);
    level(music,settings.bgm/100*referenceLevel.bgm);
  }

  function createGraph() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return false;
    context = new Audio();
    context.addEventListener('statechange',notifyUnlock);
    effects=context.createGain();music=context.createGain();master=context.createGain();
    const ceiling=context.createWaveShaper();
    const curve=Float32Array.from({length:2049},(_,i)=>{
      const x=(i-1024)/1024, excess=Math.max(0,Math.abs(x)-.86);
      return Math.sign(x)*(Math.min(Math.abs(x),.86)+.14*Math.tanh(excess/.14));
    });
    ceiling.curve=curve;
    effects.connect(master);music.connect(master);
    master.connect(ceiling);ceiling.connect(context.destination);
    applyMix(true);
    return true;
  }

  function notifyUnlock() {
    if(context?.state==='running'&&!document.hidden){
      for(const listener of unlocked) {
        try { listener(); } catch { /* Audio callbacks cannot interrupt the game. */ }
      }
    }
  }
  function unlock(fromInput=false) {
    if(document.hidden)return;
    const activated=fromInput && (navigator.userActivation?.isActive ?? true);
    // Touch pointerdown can arrive before the browser grants user activation.
    if(fromInput&&!activated && context?.state!=='running')return;
    try {
      if((!context||context.state==='closed')&&!createGraph())return;
      if(context.state==='running'){notifyUnlock();return;}
      if(!resuming || activated){
        const request=context.resume();
        if(!request?.then)return;
        resuming=request;
        request.then(notifyUnlock,()=>{}).finally(()=>{if(resuming===request)resuming=null;});
      }
    } catch { /* No audio device or playback permission. */ }
  }
  function onUnlock(listener){
    unlocked.add(listener);
    return ()=>unlocked.delete(listener);
  }
  for(const name of ['pointerdown','pointerup','touchend','keydown','click']){
    document.addEventListener(name,event=>{if(event.isTrusted)unlock(true);},{capture:true,passive:true});
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&context)unlock();});

  function channel() {
    if(settings.muted || settings.se===0 || settings.master===0 || document.hidden)return null;
    // Avoid scheduling cues into a suspended context where they would stack up.
    if(context?.state!=='running'){
      if(!navigator.userActivation?.isActive && !context)return null;
      unlock();
      if(context?.state!=='running'&&!navigator.userActivation?.isActive)return null;
    }
    return effects&&context?.state!=='closed'?{context,output:effects}:null;
  }
  function musicChannel() {
    return context?.state==='running' && !document.hidden ? {context,output:music} : null;
  }
  function set(patch) {
    const muted=settings.muted;
    settings=settingsFrom(patch,settings);
    applyMix();
    try { localStorage.setItem(preference,JSON.stringify(settings)); } catch { /* Session-local settings. */ }
    window.dispatchEvent(new CustomEvent('seimyaku-audio-settings',{detail:settings}));
    if (muted!==settings.muted) window.dispatchEvent(new CustomEvent('seimyaku-sound-change',{detail:!settings.muted}));
    return settings;
  }
  function reset(){ return set(defaults); }

  function play(kind,delay=0) {
    // Delay the contents of a chest on the audio clock, even if drawing stalls.
    if(!Number.isFinite(delay)||delay<0)delay=0;
    const cue = cues[kind];
    const bus=cue&&channel();
    if (!bus) return;
    const stop=window.R47Foley?.play({...bus,delay},kind);
    if (stop) return stop;
    const {context,output}=bus;
    try {
      const start = context.currentTime + .008 + delay, voices=[];
      cue.notes.forEach((frequency, index) => {
        const at = start + index * cue.interval;
        const voice = context.createOscillator();
        const envelope = context.createGain();
        voice.type = cue.wave || 'sine';
        voice.frequency.setValueAtTime(frequency,at);
        if(cue.ends)voice.frequency.exponentialRampToValueAtTime(cue.ends[index],at+cue.decay);
        envelope.gain.setValueAtTime(.0001, at);
        envelope.gain.exponentialRampToValueAtTime(cue.gain, at + .008);
        envelope.gain.exponentialRampToValueAtTime(.0001, at + cue.decay);
        voice.connect(envelope);
        envelope.connect(output);
        voice.onended = () => { voice.disconnect(); envelope.disconnect(); };
        voice.start(at);
        voice.stop(at + cue.decay + .006);
        voices.push(voice);
      });
      return ()=>{for(const voice of voices)voice.stop();};
    } catch { /* The adventure also runs when audio output is unavailable. */ }
  }

  function toggle() {
    const {muted}=set({muted:!settings.muted});
    if(!muted)play('toggle');
    return !muted;
  }
  window.GameSound=Object.freeze({
    get enabled(){return !settings.muted;},get settings(){return settings;},
    set,reset,toggle,play,channel,musicChannel,onUnlock,unlock,referenceLevel
  });
})();
