/* Restoration Foley. Three struck registers, damped overtones and short room
   reflections build the restoration sound at the size of a small PCM sample. */
window.HealingSound = (() => {
  'use strict';

  const sampleRate = 22050;
  // time / pitch (MIDI) / strength / pan / damping. Pan skews the partials
  // and reflections so the essential chord remains present in a mono fold-down.
  const recipes = {
    hp: {
      length:.39, peak:.43, notes:[
        [0,74,.84,-.06,.090], [.055,78,.90,.03,.106], [.121,81,1,.08,.155],
        [.135,86,.22,.03,.118]
      ], warmth:[0,50,.31,0,.150]
    },
    group: {
      length:.44, peak:.49, notes:[
        [0,69,.65,-.48,.119], [.031,74,.83,-.30,.115], [.083,78,.78,.31,.129],
        [.141,81,1,.04,.165], [.161,86,.40,.39,.150], [.178,78,.35,-.44,.143]
      ], warmth:[0,50,.42,0,.190]
    },
    revive: {
      length:.65, peak:.48, notes:[
        [0,62,.50,0,.160], [.068,69,.59,-.15,.145], [.143,74,.79,.18,.160],
        [.203,78,.92,-.32,.185], [.261,81,1,.22,.221], [.286,86,.68,.03,.254],
        [.325,90,.21,.26,.183]
      ], warmth:[.045,50,.57,0,.258]
    },
    regen: {
      length:.20, peak:.22, notes:[
        [0,74,.60,-.04,.071], [.053,81,.46,.07,.091]
      ], warmth:[.011,62,.45,0,.090]
    },
    cleanse: {
      length:.36, peak:.36, notes:[
        [.018,83,.57,-.21,.081], [.063,81,.33,.21,.063], [.114,86,.73,.08,.127],
        [.128,90,.32,-.20,.113]
      ], warmth:[.060,69,.20,0,.133], rinse:true
    }
  };

  const labels = Object.freeze({hp:'HP回復',group:'全体回復',revive:'蘇生',regen:'継続回復',cleanse:'状態異常回復'});
  const oldSamples = {hp:'healPlus',group:'healAll',revive:'nx_root_return',cleanse:'fin_signature839'};
  const samples = new WeakMap();
  const noop = () => {};
  let currentStop;

  function partial(data, offset, frequency, volume, decay, attack, pan, phase) {
    const [l,r] = data;
    const n = Math.min(l.length-offset, Math.ceil(sampleRate*decay*7));
    if(n<=0) return;
    const step = 2*Math.PI*frequency/sampleRate;
    const sineStep = Math.sin(step), cosineStep = Math.cos(step);
    const loss = Math.exp(-1/(sampleRate*decay));
    const rise = Math.exp(-1/(sampleRate*attack));
    const left = volume*Math.sqrt(.5-pan*.35), right = volume*Math.sqrt(.5+pan*.35);
    let sine = Math.sin(phase), cosine = Math.cos(phase), envelope = 1, ramp = 1;
    for(let i=0; i<n; i++){
      const p = sine*envelope*(1-ramp);
      l[offset+i] += p*left;
      r[offset+i] += p*right;
      const nextSine = sine*cosineStep + cosine*sineStep;
      cosine = cosine*cosineStep - sine*sineStep;
      sine = nextSine;
      envelope *= loss;
      ramp *= rise;
    }
  }

  function note(data, score, soft = false) {
    const [time,key,amplitude,pan,decay] = score;
    const pitch = 440*2**((key-69)/12), offset = Math.round(time*sampleRate);
    partial(data,offset,pitch,amplitude,decay,soft ? .018 : .007,pan,.28);
    partial(data,offset,pitch*(soft?2:2.003),amplitude*.31,decay*.55,.008,pan*.7,.9);
    if(soft) return;
    // The strike begins with a small clustered rim and one wooden lower mode.
    partial(data,offset+21,pitch*1.49,amplitude*.17,decay*.38,.004,pan-.04,1.6);
    partial(data,offset,pitch*3.02,amplitude*.13,decay*.39,.004,pan+.08,.5);
    partial(data,offset+39,pitch*4.216,amplitude*.085,decay*.23,.002,pan-.1,1.1);
    partial(data,offset,pitch*6.11,amplitude*.039,decay*.12,.0015,pan+.08,1.34);
    partial(data,offset+52,pitch*.998,amplitude*.22,decay*1.12,.013,pan*.38,-.52);
  }

  function rinse([left,right]){
    let seed = 48172, low = 0, slow = 0;
    for(let i=0; i<Math.round(sampleRate*.16); i++){
      seed = (Math.imul(1664525,seed)+1013904223)>>>0;
      const p = seed/4294967296*2-1,t=i/sampleRate;
      low += (p-low)*(.22+.34*t/.16);
      slow += (p-slow)*.09;
      const breath=(low-slow)*.25*(1-Math.exp(-t*106))*Math.exp(-t*18);
      left[i] += breath*.9;
      right[i+5] += breath*.76;
    }
  }

  function sample(context,kind){
    let bank = samples.get(context);
    if(!bank){bank=new Map();samples.set(context,bank);}
    if(bank.has(kind)) return bank.get(kind);
    const score = recipes[kind], length = Math.round(sampleRate*score.length);
    const data = [new Float32Array(length), new Float32Array(length)];
    for(const voice of score.notes) note(data,voice);
    note(data,score.warmth,true);
    if(score.rinse) rinse(data);
    const [l,r] = data, spaced=kind==='group'||kind==='revive';
    const room = spaced ? .21 : .12;
    const leftDelay = Math.round(sampleRate*(spaced ? .033 : .023));
    const rightDelay = Math.round(sampleRate*(spaced ? .045 : .031));
    // Walk backward so reflections are based on the dry notes, without feedback.
    for(let i=length-1; i>=rightDelay; i--){
      l[i] += room*(r[i-leftDelay]-.25*r[i-rightDelay]);
      r[i] += room*(l[i-rightDelay]-.18*l[i-leftDelay]);
    }
    const tail=Math.round(sampleRate*.073);
    let peak=0;
    for(let i=0;i<length;i++){
      const fade=Math.min(1, i/(sampleRate*.006), (length-1-i)/tail);
      const window=fade*fade*(3-2*fade);
      l[i]*=window;r[i]*=window;peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]));
    }
    const buffer=context.createBuffer(2,length,sampleRate);
    for(let channel=0; channel<data.length; channel++){
      const out=buffer.getChannelData(channel),input=data[channel],gain=score.peak/Math.max(.001,peak);
      for(let i=0;i<length;i++)out[i]=input[i]*gain;
    }
    bank.set(kind,buffer);
    return buffer;
  }

  function stop() {
    const previous=currentStop;
    currentStop=undefined;
    previous?.();
  }

  function play(kind){
    if(!Object.hasOwn(recipes,kind)||document.hidden||!window.GameSound?.enabled) return noop;
    const channel = window.GameSound.channel();
    if(!channel) return noop;
    const {context,output} = channel;
    stop();
    try{
      const voice=context.createBufferSource();
      const gain=context.createGain();
      voice.buffer=sample(context,kind);
      voice.connect(gain);gain.connect(output);
      let stopping=false;
      const start=context.currentTime+.004;
      gain.gain.setValueAtTime(1,start);
      const cut=()=>{
        if(stopping) return;
        stopping=true;
        const now=context.currentTime;
        if(now<start){
          try{voice.stop(now);}catch{}
          return;
        }
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(1,now);
        gain.gain.linearRampToValueAtTime(0,now+.024);
        try{voice.stop(now+.025);}catch{}
      };
      function silence(){
        if(document.hidden||!window.GameSound?.enabled) cut();
      }
      voice.onended=()=>{
        voice.disconnect();gain.disconnect();
        document.removeEventListener('visibilitychange',silence);
        window.removeEventListener('seimyaku-sound-change',silence);
        if(currentStop===cut) currentStop=undefined;
      };
      voice.start(start);
      document.addEventListener('visibilitychange',silence);
      window.addEventListener('seimyaku-sound-change',silence);
      currentStop=cut;
      return cut;
    }catch{return noop;}
  }

  function kind(desc={},outcomes=[],options={}){
    const move=desc.action||desc;
    if(typeof desc.kind==='string' && desc.kind==='regen')return outcomes.some(o=>o.amount>0 && o.type==='heal')?'regen':null;
    if(desc.type==='item'||outcomes.some(o=>o.type==='item')){
      const successful=outcomes.filter(o=>o.type==='item');
      if(successful.some(o=>o.kind==='revive'&&o.amount>0))return 'revive';
      if(successful.some(o=>o.kind==='cure'&&o.cleared?.length))return 'cleanse';
      const affected=successful.filter(o=>(o.kind==='heal'||o.kind==='mix')&&o.amount>0);
      if(affected.length)return move.all||desc.all||affected.length>1?'group':'hp';
      return successful.some(o=>(o.kind==='mp'||o.kind==='mix')&&o.mpDelta>0)?'regen':null;
    }
    const heals=outcomes.filter(o=>o.type==='heal'&&o.amount>0);
    if(move.kind==='revive'&&heals.some(o=>o.revived))return 'revive';
    if(move.cleanse && (desc.legacyCleanse||options.legacyCleanse||outcomes.some(o=>o.type==='state'&&o.cleared&&!o.blocked)))return 'cleanse';
    if(move.kind==='heal'&&heals.length)return move.all||desc.all||heals.length>1?'group':'hp';
    if(heals.some(o=>o.skill==='vigor'||o.skill==='star830'))return 'regen';
    return null;
  }

  function preview(version='r6',key='hp'){
    if(version==='r6')return play(key);
    if(version!=='r5')return noop;
    stop();
    const id=oldSamples[key];
    if(!id||!window.BattleFX||!window.MaterialFoley) return noop;
    const desc=window.BattleFX.describe(id);
    const results=[{type:'heal',amount:48,target:'a1'}];
    if(key==='group')results.push({type:'heal',amount:36,target:'a2'});
    if(key==='revive')results[0].revived=true;
    if(key==='cleanse')results.push({type:'state',cleared:true,target:'a1'});
    const close=window.MaterialFoley.start(desc,desc.duration,results);
    currentStop=close;
    return close;
  }

  return Object.freeze({labels,kind,play,preview,stop});
})();
