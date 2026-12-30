// Original Foley for the two full-screen signature attacks. Timings are fractions
// of the visual shot; pitch stays fixed when the animation is played faster.
(() => {
  'use strict';
  const noop = () => {};
  const tables = new WeakMap();
  let currentStop = null;

  // One small, deterministic noise table is shared by every filtered voice.
  // Preparing it does not require decoding, network access, or a running context.
  function grain(ctx) {
    if (tables.has(ctx)) return tables.get(ctx);
    const buffer = ctx.createBuffer(1,16384,22050);
    const channel = buffer.getChannelData(0);
    let seed = 0x5a92df1c;
    for (let i=0;i<channel.length;i++) {
      seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
      channel[i] = (seed>>>0)/2147483648-1;
    }
    tables.set(ctx,buffer);
    return buffer;
  }

  const strike = [[0,0],[.018,1],[.09,.69],[.30,.28],[.56,.095],[.84,.018],[1,0]];
  const grit = [[0,0],[.10,.28],[.23,.82],[.36,.48],[.48,1],[.56,.61],[.70,.43],[.83,.15],[1,0]];
  const breath = [[0,0],[.10,.10],[.28,.39],[.51,.83],[.65,1],[.81,.76],[.92,.28],[1,0]];
  const inhale = [[0,0],[.26,.07],[.50,.26],[.69,.53],[.87,.81],[.97,1],[1,0]];
  const exhale = [[0,0],[.038,.78],[.10,1],[.26,.79],[.44,.61],[.70,.25],[.88,.060],[1,0]];

  function instrument(ctx,output,width,origin,stopAt) {
    const bus=ctx.createGain(), sources=[], branches=[bus];
    bus.gain.value=.78;
    bus.connect(output);
    const pans=[-.40,0,.40].map(pan => {
      if (!pan || !ctx.createStereoPanner) return bus;
      const p=ctx.createStereoPanner(); p.pan.value=pan; p.connect(bus);branches.push(p);return p;
    });
    const noise=grain(ctx);
    let occurrence=0,closed=false;
    function schedule(source,start,end) {
      sources.push(source);
      if (source.buffer) {
        occurrence++;
        // Separate locations in the table keep simultaneous layers decorrelated.
        source.start(start,(occurrence*.17937)%noise.duration);
      } else source.start(start);
      source.stop(end);
    }
    function envelope(start,end,level,shape,side) {
      const env=ctx.createGain();
      env.gain.setValueAtTime(0,start);
      const span=end-start;
      for (let i=1;i<shape.length;i++) {
        const [t,v]=shape[i];env.gain.linearRampToValueAtTime(v*level,start+t*span);
      }
      env.connect(pans[side+1]);branches.push(env);return env;
    }
    function emit(source,from,to,volume,shape,side,filter) {
      const start=origin+width(from),end=Math.min(stopAt,origin+width(to));
      if(end<=start){source.disconnect();if(filter)filter.disconnect();return;}
      const env=envelope(start,end,volume,shape,side);
      if (filter) {source.connect(filter);filter.connect(env);branches.push(filter);}
      else source.connect(env);
      schedule(source,start,end);
    }
    function tone(from,to,f0,f1,volume,shape=strike,side=0,wave='sine') {
      const o=ctx.createOscillator();o.type=wave;
      o.frequency.setValueAtTime(f0,origin+width(from));
      o.frequency.exponentialRampToValueAtTime(f1,origin+width(to));
      emit(o,from,to,volume,shape,side);
    }
    function air(from,to,f0,f1,q,volume,shape=breath,side=0,filterType='bandpass') {
      const source=ctx.createBufferSource();source.buffer=noise; source.loop=true;
      const filter=ctx.createBiquadFilter();filter.type=filterType;
      filter.Q.value=q;
      filter.frequency.setValueAtTime(f0,origin+width(from));
      filter.frequency.exponentialRampToValueAtTime(f1,origin+width(to));
      emit(source,from,to,volume,shape,side,filter);
    }
    // One uninterrupted pass. Each knot places the blade at a frequency,
    // amplitude, and stereo position on the actual visual clock.
    function stroke(knots,level,resonance,wave) {
      const source=wave ? ctx.createOscillator() : ctx.createBufferSource();
      const env=ctx.createGain();
      let pitch;
      if (wave) {
        source.type=wave; pitch=source.frequency;source.connect(env);
      } else {
        source.buffer=noise;source.loop=true;
        const band=ctx.createBiquadFilter();
        band.type='bandpass';band.Q.value=resonance;
        source.connect(band);band.connect(env);branches.push(band);
        pitch=band.frequency;
      }
      const pan=ctx.createStereoPanner?.();
      if (pan) {env.connect(pan);pan.connect(bus);branches.push(pan);}
      else env.connect(bus);
      branches.push(env);
      knots.forEach(([time,hz,gain,position],i)=>{
        const at=origin+width(time);
        if (i===0) {
          pitch.setValueAtTime(hz,at);env.gain.setValueAtTime(gain*level,at);
          pan?.pan.setValueAtTime(position,at);
        } else {
          pitch.exponentialRampToValueAtTime(hz,at);env.gain.linearRampToValueAtTime(gain*level,at);
          pan?.pan.linearRampToValueAtTime(position,at);
        }
      });
      schedule(source,origin+width(knots[0][0]),origin+width(knots[knots.length-1][0]));
    }
    function stop() {
      if(closed)return;
      closed=true;
      // Disconnect the bus first, including transients scheduled in the future.
      bus.disconnect();
      for(const source of sources){try{source.stop();}catch{} source.disconnect();}
      for(const branch of branches)branch.disconnect();
    }
    // Keep the continuous pitch traces and add the physical attack at the same hit frame.
    function contact(name,from,rate,level){
      const clip=window.R47Foley?.material(ctx,name);
      if(!clip)return;
      const at=origin+width(from),until=Math.min(stopAt,at+(clip.buffer.duration-clip.offset)/rate);
      if(until-at<.005)return;
      const s=ctx.createBufferSource(),g=ctx.createGain();
      s.buffer=clip.buffer;s.playbackRate.value=rate;
      level*=clip.seGain;
      g.gain.setValueAtTime(level,at);g.gain.setValueAtTime(level,until-Math.min(.05,(until-at)*.4));
      g.gain.linearRampToValueAtTime(0,until);s.connect(g);g.connect(bus);
      branches.push(g);sources.push(s);s.start(at,clip.offset);s.stop(until);
    }
    return {tone,air,stroke,contact,stop};
  }

  function steelContact({tone,air,stroke,contact},h,short) {
    contact('metal',h,.86,.34);contact('blunt',h,.89,.16);
    if(short) {
      stroke([[h,5300,0,-.35],[h+.002,4620,1,-.10],[h+.019,2500,.76,.28],
        [h+.044,1230,.27,.54],[h+.069,910,0,.64]],.30,.82);
    }
    // The bright nick and gliding metal give way to the fracture a beat later.
    air(h,h+.009,5420,3540,.83,.32,strike);
    tone(h,h+.036,1960,1560,.042,strike,0,'triangle');
    tone(h+.002,h+.050,3330,2810,.028,strike,1);
    tone(h+.004,h+.029,4620,4230,.013,strike,1);
    air(h+.009,h+.078,1380,350,.8,.24,strike);
    tone(h+.009,h+.082,164,75,.042,strike);
    tone(h+.011,h+.060,373,214,.026,strike);
  }

  function silkContact({tone,air,stroke,contact},h,short) {
    contact('ice',h,1.2,.32);contact('wind',h,1.36,.16);
    if(short) {
      stroke([[h,3220,0,.34],[h+.002,2860,1,.16],[h+.019,1390,.67,-.24],
        [h+.046,815,.24,-.48],[h+.069,627,0,-.62]],.088,0,'sine');
      stroke([[h,5520,0,.34],[h+.003,4810,.93,.16],[h+.030,2360,.51,-.42],
        [h+.069,1430,0,-.62]],.21,2.7);
    }
    air(h,h+.0047,6760,4720,1.38,.28,strike,-1);
    air(h+.002,h+.020,3480,1790,2.2,.115,strike,-1);
  }

  function starforge(voice) {
    const {tone,air,stroke}=voice;
    // Dry rock twisting out of the ground. A little upper-band grit survives
    // phone speakers even when the low shelf is inaudible.
    air(.027,.091,1740,870,1.1,.093,grit,-1);
    air(.073,.262,205,625,.83,.28,grit,-1);
    air(.099,.231,525,1260,1.35,.13,grit,1);
    tone(.091,.218,116,70,.032,grit);
    air(.172,.298,150,395,.71,.19,grit,1);

    // Each pincer has its own metallic size. The short noise impulse gives it
    // an edge, then the dissonant modes decay independently like tempered iron.
    function lock(t,pitch,scale,side) {
      air(t,t+.035,3150,1350,.74,.17*scale,strike,side);
      tone(t,t+.050,pitch,pitch*.990,.035*scale,strike,side);
      tone(t,t+.040,pitch*2.84,pitch*2.81,.020*scale,strike,side);
      tone(t,t+.063,pitch*4.19,pitch*4.17,.009*scale,strike);
    }
    lock(.326,617,.95,-1);
    lock(.412,445,1.1,1);

    // The jaws pull tight, then one heavy cutting edge accelerates from left
    // to right. Its upper formant slides through the contact and falls away.
    const h=.541;
    air(.442,.486,1150,1960,1.65,.105,grit,-1);
    stroke([[.482,420,0,-.65],[.500,840,.13,-.59],[.518,1610,.46,-.47],
      [.532,3240,.80,-.24],[h,4950,1,.05],[.552,3050,.77,.33],
      [.571,1480,.41,.58],[.597,710,0,.70]],.275,.77);
    stroke([[.516,1470,0,-.51],[.532,3260,.43,-.25],[h,5510,.93,.02],
      [.548,3970,.84,.28],[.563,2010,.57,.52],[.585,1250,0,.66]],.175,2.1);
    steelContact(voice,h,false);
    air(.600,.741,865,385,.87,.19,grit,-1);
    air(.629,.795,1660,597,1.05,.10,grit,1);

    // The lower fragment lands once. Small irregular taps fall away in stereo.
    tone(.831,.889,117,55,.057,strike,-1);
    air(.833,.890,515,210,.85,.16,strike,-1);
    tone(.833,.871,390,216,.030,strike);
    air(.834,.860,1490,730,1,.088,strike,1);
    [[.861,970,.096,1],[.885,600,.078,-1],[.911,1360,.063,1],[.938,840,.043,0]].forEach(([at,f,g,side])=>{
      air(at,at+.025,f*2,f,.85,g,strike,side);
      tone(at,at+.018,f,f*.92,g*.13,strike,side);
    });
  }

  function moonveil(voice) {
    const {tone,air,stroke}=voice;
    // The pearl catches the light backwards; two related pitches sit inside
    // a breath, not a sequential arpeggio.
    tone(.018,.065,520,523,.011,inhale,1);
    tone(.025,.065,1038,1046,.006,inhale,-1);
    tone(.055,.165,784,780,.013,strike,1);
    air(.037,.140,2830,2120,2.0,.066,breath,1);

    // Sibilant velvet and a quiet open fifth pull inwards. All sustain is cut
    // before the last intake so the visual eclipse has real negative space.
    air(.126,.429,880,2650,1.02,.128,breath,-1);
    air(.180,.522,1380,620,1.28,.145,breath,1);
    air(.314,.550,435,1000,1.05,.17,inhale);
    tone(.242,.545,145.3,146.83,.022,breath,-1);
    tone(.267,.548,218.9,220,.016,breath,1);
    tone(.397,.550,440.9,440,.008,inhale);
    air(.610,.662,410,1490,1.15,.116,inhale,1);

    // A taut filament curves past from the right. The rising whistle folds
    // down through the same stroke, then a narrow whip crack opens into air.
    const h=.671;
    stroke([[.618,910,0,.70],[.639,1520,.07,.58],[.653,2350,.23,.44],
      [.667,4650,.77,.16],[h,5560,1,0],[.677,3660,.67,-.26],
      [.689,2300,.30,-.53],[.710,1620,0,-.72]],.212,2.9);
    stroke([[.630,1047,0,.60],[.650,1420,.09,.45],[.665,2510,.45,.20],
      [h,3050,1,0],[.679,1190,.57,-.33],[.695,734,.24,-.57],[.716,634,0,-.68]],.084,0,'sine');
    silkContact(voice,h,false);
    air(.688,.994,2130,419,1.34,.181,exhale,-1);
    air(.697,.996,1190,354,.96,.139,exhale,1);
    tone(.693,.981,291.9,146.83,.017,exhale,-1);
    tone(.699,.949,437.4,220,.010,exhale,1);
    [[.760,3550,1],[.791,3115,-1],[.840,2820,1],[.879,2400,-1],[.922,1980,1],[.954,1840,-1]].forEach(([at,f,side],i)=>{
      air(at,at+.022,f,f*.73,2.2,.053-i*.005,breath,side);
    });
  }

  const scores={
    signature826:{impact:.541,duration:3140,compose:starforge,contact:steelContact,shortSeconds:.078,shortEnd:.082},
    signature834:{impact:.671,duration:3280,compose:moonveil,contact:silkContact,shortSeconds:.059,shortEnd:.069}
  };
  function play(seconds,width,compose) {
    if(currentStop)currentStop();
    if(document.hidden || !window.GameSound?.enabled)return noop;
    const channel=window.GameSound.channel();
    if(!channel)return noop;
    let voice,timeout,ended=false;
    function changed(){if(document.hidden || !window.GameSound.enabled)stop();}
    function stop(){
      if(ended)return;
      ended=true;
      if(voice)voice.stop();
      clearTimeout(timeout);
      document.removeEventListener('visibilitychange',changed);
      window.removeEventListener('seimyaku-sound-change',changed);
      if(currentStop===stop)currentStop=null;
    }
    try{
      const {context,output}=channel,now=context.currentTime;
      voice=instrument(context,output,width,now,now+seconds);
      compose(voice);
      currentStop=stop;
      document.addEventListener('visibilitychange',changed);
      window.addEventListener('seimyaku-sound-change',changed);
      timeout=setTimeout(stop,seconds*1000+50);
    }catch{stop();}
    return stop;
  }
  function start(id,durationMs,impactFraction) {
    const score=scores[id];
    if(!score)return noop;
    const seconds=(Number.isFinite(durationMs)&&durationMs>0?durationMs:score.duration)/1000;
    const anchor=Number.isFinite(impactFraction)?Math.max(.03,Math.min(.97,impactFraction)):score.impact;
    const width=t=>seconds*(t<=score.impact?t*anchor/score.impact:anchor+(t-score.impact)*(1-anchor)/(1-score.impact));
    return play(seconds,width,score.compose);
  }
  function contact(id) {
    const score=scores[id];
    if(!score)return noop;
    return play(score.shortSeconds,t=>t*score.shortSeconds/score.shortEnd,
      voice=>score.contact(voice,0,true));
  }
  window.SignatureFoley=Object.freeze({start,contact});
})();
