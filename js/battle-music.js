// One music voice follows the game scene.
window.AdventureMusic = (() => {
  'use strict';

  const ids = new Set(['town','dungeon','deepDungeon','fragment','battle','boss','arena','royal','finalBoss','fiveGates','sevenLights','amaterasu']);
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
  let scene = null, pageHidden = false;
  let recorded, retiring, classic, classicContext, classicId, ticket, cacheContext;
  let assets;

  function target() { return scene; }
  function visible() { return !pageHidden && !document.hidden; }
  function catalog(id,edition) {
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
        const loopEnd=Math.min(specification.loopEnd,buffer.duration);
        if (!(loopStart>=0 && loopEnd>loopStart && buffer.duration+.025>=specification.loopEnd)) {
          throw new Error('Music loop is out of bounds');
        }
        return {buffer, loopStart, loopEnd, level:specification.gain};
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

  function position(clip) {
    const elapsed=clip.startAt+Math.max(0,clip.context.currentTime-clip.started);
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

  function halt({immediate=false,remember=false}={}) {
    if (remember && ticket && !recorded && !classicId && ticket.startAt>0) saved.set(ticket.id,ticket.startAt);
    if (ticket?.fallback) clearTimeout(ticket.fallback);
    ticket=null;
    stopRetiring();
    if (classicId) {
      classic?.stop(immediate);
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
    envelope.linearRampToValueAtTime(0,now+fadeOut);
    clip.source.stop(now+fadeOut);
  }

  function playRecording(channel,request,track) {
    stopRetiring();
    // Clear a faded classic voice before connecting the next source.
    classic?.stop(true);
    classicId=null;
    const {context,output}=channel;
    const source=context.createBufferSource(),gain=context.createGain();
    source.buffer=track.buffer;
    source.loop=true;
    source.loopStart=track.loopStart;
    source.loopEnd=track.loopEnd;
    const started=context.currentTime;
    const {id,edition,startAt}=request;
    const clip={...track,id,edition,context,source,gain,started,startAt};
    gain.gain.setValueAtTime(0,started);
    gain.gain.linearRampToValueAtTime(track.level,started+fadeIn);
    source.connect(gain).connect(output);
    source.onended=()=>{
      if (recorded===clip) recorded=null;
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
    if (classic.play(scoreId,channel,{restart})) classicId=id;
  }

  let failedId=null;
  let selectedMode=mode();
  let restartNext=false;

  function sync() {
    if (!visible()) return;
    const id=target();
    const channel=GameSound.musicChannel();
    if (!id || !channel) return;
    const {context}=channel;
    const specification=catalog(id,selectedMode);
    if (specification && failedId!==id) {
      if ((recorded?.id===id && recorded.context===context) || (ticket?.id===id && ticket.context===context)) return;
      if (recorded || classicId) halt({immediate:true});
      const request={id,edition:selectedMode,context,startAt:saved.get(id) ?? 0};
      ticket=request;
      // A pending download or decode is not a rejection. Use the existing
      // classic score while waiting, only for the current audible scene.
      if(id==='arena')request.fallback=setTimeout(()=>{
        if(ticket!==request || !visible() || context.state!=='running' ||
           target()!==id || selectedMode!==request.edition)return;
        window.SeimyakuDiagnostics?.note('arena-music-wait');
        try { playClassic(channel,id,true); }
        catch { window.SeimyakuDiagnostics?.note('arena-music-error'); }
      },800);
      score(context,specification).then(track=>{
        if(request.fallback)clearTimeout(request.fallback);
        if (ticket!==request) return;
        if (!visible() || context.state!=='running' || target()!==id || selectedMode!==request.edition) {
          ticket=null;
          return;
        }
        playRecording(channel,request,track);
        if (ticket===request) ticket=null;
        saved.delete(id);
      }).catch(()=>{
        if(request.fallback)clearTimeout(request.fallback);
        if (ticket!==request) return;
        if(id==='arena')window.SeimyakuDiagnostics?.note('arena-music-error');
        ticket=null;
        failedId=id;
        sync();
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

  function update(before,{edition=false}={}) {
    const after=target();
    if (!edition && before===after) return;
    restartNext=edition || Boolean(after && !ambience.has(after));
    const remember=!edition && ambience.has(before);
    halt({remember});
    if (!remember && before) saved.delete(before);
    if (edition) saved.clear();
    failedId=null;
    sync();
  }

  function setScene(id) {
    const before=target();
    scene=ids.has(id) ? id : null;
    update(before);
  }

  window.addEventListener('seimyaku-audio-settings',()=>{
    const next=mode();
    if (selectedMode===next) return;
    selectedMode=next;
    update(target(),{edition:true});
  });
  GameSound.onUnlock(sync);

  function suspend() {
    halt({immediate:true,remember:true});
  }
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) suspend(); else sync(); });
  window.addEventListener('pagehide',()=>{ pageHidden=true; suspend(); });
  window.addEventListener('pageshow',()=>{ pageHidden=false; sync(); });

  return Object.freeze({
    setScene,prepareArena,
    get status() {
      const current=recorded?.id ?? classicId ?? ticket?.id ?? null;
      const specification=catalog(target(),selectedMode) ?? catalog(target(),'remaster');
      return {
        mode:selectedMode, scene, track:current, edition:recorded?.edition ?? (classicId?'classic':null),
        battle:scene==='battle', playing:Boolean(recorded || classicId),loading:Boolean(ticket),
        failed:Boolean(failedId), position:recorded?position(recorded):classicId?classic.status.position:saved.get(target()) ?? 0,
        loopStart:recorded?.loopStart ?? specification?.loopStart,
        loopEnd:recorded?.loopEnd ?? specification?.loopEnd
      };
    }
  });
})();
