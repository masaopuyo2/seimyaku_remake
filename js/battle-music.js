// One music voice follows the game scene.
window.AdventureMusic = (() => {
  'use strict';

  const ids = new Set(['town','dungeon','deepDungeon','fragment','battle','boss','arena','royal','finalBoss','fiveGates','sevenLights','amaterasu','homecoming']);
  const ambience = new Set(['town','dungeon','deepDungeon','fragment']);
  const battleAsset = {asset:'battle', loopStart:6.545, loopEnd:178.180, gain:1};
  // The original is a complete 48-bar cycle. The remaster repeats a
  // 40-bar phrase after its lead-in, returning just before the downbeat.
  const fragmentAssets = {
    classic:{asset:'altered-trails-classic',loopStart:0,loopEnd:108,gain:1.25},
    remaster:{asset:'altered-trails-remaster',loopStart:61.25,loopEnd:151.25,gain:.95}
  };
  const fadeIn = .09, fadeOut = .13;
  const choices = new Map();
  const saved = new Map();
  let scene = null, montage = null, pageHidden = false;
  let recorded, retiring, classic, classicContext, classicId, ticket, cacheContext;
  let assets;

  function target() { return montage?.paused ? null : scene; }

  // The last scene can be scrubbed or paused while a recording is decoding.
  // Use the same foreground clock as the pictures, including after a retry.
  function montageTime() {
    return montage.position + (montage.started==null ? 0 : (performance.now()-montage.started)/1000);
  }
  function visible() { return !pageHidden && !document.hidden; }
  function catalog(id,edition) {
    if(id==='homecoming'&&assetUrl('return-'+edition)){
      return {asset:'return-'+edition,once:true,loopStart:0,gain:.87};
    }
    // Royal Trial (classic) and Heroic Celtic Charge use separate assets and loop points.
    if (id==='royal' && edition==='classic') return {asset:'royal',loopStart:0,loopEnd:148.96551020408162,gain:1};
    if (id==='fragment') return fragmentAssets[edition];
    if (edition==='remaster') return id==='battle' ? battleAsset : window.RemasterMusicCatalog?.[id];
  }
  function mode() { return GameSound.settings.musicMode; }

  function assetUrl(id) {
    if (id==='battle') return document.getElementById('battleMusicAsset')?.getAttribute('src');
    if (!assets) {
      const template = document.getElementById('remasterMusicAssets');
      assets = new Map(Array.from(template?.content.querySelectorAll('audio[data-track]') ?? [],
        element => [element.dataset.track,element.getAttribute('src')]));
    }
    return assets.get(id);
  }

  async function encodedAudio(id) {
    const url = assetUrl(id);
    if (!url) throw new Error('Music asset is unavailable');
    if (url.startsWith('data:')) {
      const encoded = url.slice(url.indexOf(',')+1);
      if (typeof Uint8Array.fromBase64==='function') return Uint8Array.fromBase64(encoded).buffer;
      const binary = atob(encoded);
      const bytes = new Uint8Array(binary.length);
      for (let i=0;i<binary.length;i++) bytes[i]=binary.charCodeAt(i);
      return bytes.buffer;
    }
    if(window.SeimyakuMusicBytes)return window.SeimyakuMusicBytes(url);
    const response = await fetch(url);
    if (!response.ok) throw new Error('Unable to load music');
    return response.arrayBuffer();
  }

  function score(context, specification) {
    const id=specification.asset;
    if (cacheContext!==context) {
      choices.clear();
      cacheContext=context;
    }
    let promise = choices.get(id);
    choices.delete(id);
    if (!promise) {
      promise=encodedAudio(id).then(data=>context.decodeAudioData(data)).then(buffer=>{
        const loopStart=specification.loopStart;
        const loopEnd=specification.once?buffer.duration:Math.min(specification.loopEnd,buffer.duration);
        if (!(loopStart>=0 && loopEnd>loopStart && (specification.once || buffer.duration+.025>=specification.loopEnd))) {
          throw new Error('Music loop is out of bounds');
        }
        return {buffer, loopStart, loopEnd, level:specification.gain, once:!!specification.once};
      }).catch(error=>{
        if(choices.get(id)===promise)choices.delete(id);
        throw error;
      });
    }
    // Hold the newest two decoded songs, enough for a field and its battle.
    choices.set(id,promise);
    if (choices.size>2) choices.delete(choices.keys().next().value);
    return promise;
  }

  function prepareArena() {
    const mix=GameSound.settings;
    if(!visible() || mix.muted || !mix.master || !mix.bgm)return;
    const spec=catalog('arena',selectedMode),channel=GameSound.musicChannel();
    if(!spec || !channel)return;
    // Use the existing two-song cache. No playback or audio unlock at the desk.
    score(channel.context,spec).catch(()=>window.SeimyakuDiagnostics?.note('arena-music-preload-error'));
  }

  function position(clip,elapsed=clip.startAt+Math.max(0,clip.context.currentTime-clip.started)) {
    if (clip.once) return Math.min(clip.loopEnd,elapsed);
    return elapsed<clip.loopEnd ? elapsed : clip.loopStart+(elapsed-clip.loopEnd)%(clip.loopEnd-clip.loopStart);
  }

  function disconnect(clip) {
    clip.source.disconnect();
    clip.gain.disconnect();
    if (retiring===clip) retiring=null;
  }

  function stopRetiring() {
    if (!retiring) return;
    const clip=retiring;
    try { clip.source.stop(); } catch { /* The scheduled stop may have fired. */ }
    disconnect(clip);
  }

  function halt({immediate=false,remember=false,fade=fadeOut}={}) {
    if (remember && ticket && !recorded && !classicId && ticket.startAt>0) saved.set(ticket.id,ticket.startAt);
    clearTimeout(retryTimer);
    ticket=null;
    stopRetiring();
    if (classicId) {
      classic?.stop(immediate || fade<fadeOut);
      classicId=null;
    }
    const clip=recorded;
    if (!clip) return;
    recorded=null;
    if (remember) saved.set(clip.id,position(clip));
    if (immediate || clip.context.state!=='running') {
      try { clip.source.stop(); } catch { /* Audio may already be halted. */ }
      disconnect(clip);
      return;
    }
    retiring=clip;
    const now=clip.context.currentTime;
    const envelope=clip.gain.gain;
    const level=clip.level*Math.min(1,Math.max(0,(now-clip.started)/fadeIn));
    envelope.cancelScheduledValues(now);
    envelope.setValueAtTime(level,now);
    envelope.linearRampToValueAtTime(0,now+fade);
    clip.stopAt=now+fade;
    clip.source.stop(clip.stopAt);
  }

  function playRecording(channel,request,track) {
    const {context,output}=channel;
    // A cached seek may complete before the old voice's short fade ends.
    if (!montage || retiring?.context!==context) stopRetiring();
    const started=Math.max(context.currentTime,retiring?.stopAt ?? 0);
    const startAt=montage ? position(track,montageTime()+started-context.currentTime) : request.startAt;
    if (track.once && startAt>=track.loopEnd) { finished=true; return; }
    // Clear a faded classic voice before connecting the next source.
    classic?.stop(true);
    classicId=null;
    const source=context.createBufferSource(),gain=context.createGain();
    source.buffer=track.buffer;
    source.loop=!track.once;
    source.loopStart=track.loopStart;
    source.loopEnd=track.loopEnd;
    const {id,edition}=request;
    const clip={...track,id,edition,context,source,gain,started,startAt};
    gain.gain.setValueAtTime(0,started);
    gain.gain.linearRampToValueAtTime(track.level,started+fadeIn);
    source.connect(gain).connect(output);
    source.onended=()=>{
      if (recorded===clip) {
        if(clip.once)finished=true;
        recorded=null;
      }
      disconnect(clip);
    };
    try {
      source.start(started,startAt);
      recorded=clip;
    } catch (error) {
      disconnect(clip);
      throw error;
    }
  }

  function playClassic(channel,id,restart) {
    if (classicContext!==channel.context) {
      classic?.stop(true);
      classic=window.ClassicMusic?.createPlayer();
      classicContext=channel.context;
    }
    if (!classic) return;
    stopRetiring();
    const scoreId=id==='fragment' ? 'dungeon' : id==='royal' ? 'arena' : id;
    if (classic.play(scoreId,channel,{restart,startAt:montage ? montageTime() : undefined})) classicId=id;
  }

  let failedId=null, retryTimer, retryAfter=0, attempts=0;
  let selectedMode=mode();
  let restartNext=false, finished=false;

  function sync() {
    if (!visible()) return;
    if (montage && !montage.paused && montage.started==null) montage.started=performance.now();
    const id=target();
    const channel=GameSound.musicChannel();
    if (!id || !channel || finished) return;
    const {context}=channel;
    const specification=catalog(id,selectedMode);
    // Respect the selected edition even during a slow transfer or a decode
    // failure. Changing scenes or modes cancels the outstanding retry.
    if ((selectedMode==='remaster'||id==='homecoming') && (!specification || (failedId===id && performance.now()<retryAfter))) return;
    if (specification && (failedId!==id || selectedMode==='remaster'||id==='homecoming')) {
      if ((recorded?.id===id && recorded.context===context) || (ticket?.id===id && ticket.context===context)) return;
      if (recorded || classicId) halt({immediate:true});
      const request={id,edition:selectedMode,context,startAt:saved.get(id) ?? 0};
      ticket=request;
      score(context,specification).then(track=>{
        if (ticket!==request) return;
        if (!visible() || context.state!=='running' || target()!==id || selectedMode!==request.edition) {
          ticket=null;
          return;
        }
        playRecording(channel,request,track);
        if (ticket===request) ticket=null;
        failedId=null;attempts=0;clearTimeout(retryTimer);
        saved.delete(id);
      }).catch(()=>{
        if (ticket!==request) return;
        if(id==='arena')window.SeimyakuDiagnostics?.note('arena-music-error');
        ticket=null;
        failedId=id;
        if (request.edition==='classic' && id!=='homecoming') { sync(); return; }
        const delay=Math.min(15000,1500*2**Math.min(attempts++,4));
        retryAfter=performance.now()+delay;
        clearTimeout(retryTimer);
        if (attempts<=3 && navigator.onLine)retryTimer=setTimeout(()=>{
          if (failedId===id && selectedMode===request.edition && !ticket) {
            retryAfter=0;
            sync();
          }
        },delay);
      });
      return;
    }
    if (classicId===id && classicContext===context) {
      classic.play(id==='fragment' ? 'dungeon' : id==='royal' ? 'arena' : id,channel);
      return;
    }
    if (recorded || classicId) halt({immediate:true});
    const restart=restartNext;
    restartNext=false;
    playClassic(channel,id,restart);
  }

  function update(before,{edition=false,seek=false,fade=fadeOut}={}) {
    const after=target();
    if (!edition && !seek && before===after) return;
    restartNext=edition || Boolean(after && !ambience.has(after));
    const remember=!edition && ambience.has(before);
    finished=false;
    halt({remember,fade});
    if (!remember && before) saved.delete(before);
    if (edition) saved.clear();
    failedId=null;attempts=0;retryAfter=0;
    sync();
  }

  function setMontage({track,position=0,paused=false}) {
    const before=target();
    scene=track==='homecoming'||track==='sevenLights' ? track : null;
    montage={position:Number.isFinite(position)?Math.max(0,position):0,paused,started:null};
    update(before,{seek:true,fade:.035});
  }

  function clearMontage() {
    if (!montage) return;
    const before=target();
    montage=null;
    scene=null;
    update(before,{seek:true,fade:.035});
  }

  function setScene(id,options) {
    if (montage) return;
    const before=target();
    scene=ids.has(id) ? id : null;
    if (options?.quiet) stopRetiring();
    update(before,{fade:options?.linger && before==='homecoming'?1.15:fadeOut});
  }

  window.addEventListener('seimyaku-audio-settings',()=>{
    const next=mode();
    if (selectedMode===next) return;
    selectedMode=next;
    update(target(),{edition:true});
  });
  GameSound.onUnlock(sync);
  window.addEventListener('online',()=>{
    if (failedId && (selectedMode==='remaster'||failedId==='homecoming')) {
      retryAfter=0;attempts=0;sync();
    }
  });

  function suspend() {
    if (montage) {
      montage.position=montageTime();
      montage.started=null;
      retryAfter=0; // halt cancels the timer; retry on the next foreground sync.
    }
    halt({immediate:true,remember:!montage});
  }
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) suspend(); else sync(); });
  window.addEventListener('pagehide',()=>{ pageHidden=true; suspend(); });
  window.addEventListener('pageshow',()=>{ pageHidden=false; sync(); });

  return Object.freeze({
    setScene,prepareArena,setMontage,clearMontage,
    get hasHomecoming(){return !!catalog('homecoming',mode());},
    get status() {
      const current=recorded?.id ?? classicId ?? ticket?.id ?? null;
      const specification=montage && classicId ?
        {loopStart:0,loopEnd:ClassicMusic.tracks[classicId].seconds} :
        catalog(target(),selectedMode) ?? catalog(target(),'remaster');
      return {
        mode:selectedMode, scene, track:current, edition:recorded?.edition ?? (classicId?'classic':null),
        battle:scene==='battle', playing:Boolean(recorded || classicId),loading:Boolean(ticket),
        failed:Boolean(failedId), position:recorded?position(recorded):classicId?classic.status.position:
          montage&&scene?montageTime():saved.get(target()) ?? 0,
        loopStart:recorded?.loopStart ?? specification?.loopStart,
        loopEnd:recorded?.loopEnd ?? specification?.loopEnd
      };
    }
  });
})();
