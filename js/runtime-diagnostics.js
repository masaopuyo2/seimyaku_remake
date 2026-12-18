// In-memory events only. Keep one numeric fault summary across a same-tab reload.
// No player data, identifiers, key contents, message text, stack strings or URLs.
(() => {
  'use strict';
  const events=[], limit=48, storageKey='seimyaku2.runtime.395';
  const screens=['startScreen','difficultyScreen','heroScreen','gameScreen','battleScreen'];
  const faultTypes=['unknown','Error','TypeError','RangeError','ReferenceError','SyntaxError','InvalidStateError','NotAllowedError','QuotaExceededError','AbortError','NetworkError','SecurityError'];
  const labels=new Set(('arena-image-error arena-image-retry battle-image-error arena-music-preload-error arena-music-wait arena-music-error '+
    'transition input-key input-touch input-pointer input-click input-release hidden visible pageshow pagehide '+
    'canvas-lost canvas-restored cache-lost canvas-size frame-gap paint-fault update-fault safe-stop error rejection '+
    'save-start save-end save-error save-rejected manual-start manual-end manual-error restore-start restore-end restore-error '+
    'long-task intro-overdue resource-error').split(' '));
  const fields=['time','frames','lastGood','screenIndex','stage','errorType','line','column','busy','moving','framesPending','canvasLost','width','height'];
  const previous=(()=>{
    try {
      const raw=sessionStorage.getItem(storageKey);
      if(raw && raw.length<=256){
        const values=JSON.parse(raw);
        if(Array.isArray(values) && values.length===fields.length && values.every(Number.isSafeInteger))
          return Object.fromEntries(fields.map((name,i)=>[name,values[i]]));
      }
    } catch { /* Optional crash summary. */ }
    return null;
  })();
  let readState, frames=0, lastGood=0, lastDraw=0, lastInput=null, lastTransition=null, lastStored=0;
  const now=()=>Date.now();
  function note(kind,value=0){
    try {
      if(!labels.has(kind))return;
      const item={time:now(),kind,value:Number.isFinite(value)?Math.round(value):0};
      if(kind.startsWith('input-'))lastInput=item;
      if(kind==='transition')lastTransition=item;
      events.push(item);
      if(events.length>limit)events.shift();
    } catch { /* Diagnostics cannot interfere with the game. */ }
  }
  function fault(kind,err,stage=0,line=0,column=0){
    try {
      const errorType=Math.max(0,faultTypes.indexOf(err?.name));
      note(kind,errorType);
      const state=readState?.()||{}, time=now();
      const values=[time,frames,lastGood,screens.indexOf(state.screen),stage,errorType,line,column,
        +!!state.saving,+!!state.motion,+!!state.framePending,+!!state.lost,state.width||0,state.height||0];
      if(!values.every(Number.isSafeInteger))return;
      Object.assign(events.at(-1),{stage,line,column,frames,screen:state.screen});
      if(time-lastStored<3000 && kind!=='safe-stop')return;
      lastStored=time;
      sessionStorage.setItem(storageKey,JSON.stringify(values));
    } catch { /* Disabled storage or untrusted error object. */ }
  }
  function snapshot(){
    try {
      const m=window.AdventureMusic?.status;
      return {version:'R43-17',time:now(),frames,lastGood,lastDraw,lastInput,lastTransition,
        previous,screens,faultTypes,intro:!!document.getElementById('dungeonIntro')?.open,
        state:readState?.(),music:m&&{playing:!!m.playing,loading:!!m.loading,failed:!!m.failed},
        events:events.map(e=>({...e}))};
    } catch { return null; }
  }
  window.SeimyakuDiagnostics=Object.freeze({note,snapshot});
  window.startFieldDiagnostics=read=>{
    readState=read;
    return Object.freeze({note,fault,snapshot,
      frame(){frames++;lastGood=now();},
      painted(){lastDraw=now();}
    });
  };
  window.addEventListener('error',e=>{
    if(e.target!==window){if(e.target?.tagName==='IMG'||e.target?.tagName==='SCRIPT')note('resource-error');return;}
    fault('error',e.error,0,e.lineno,e.colno);
  },true);
  window.addEventListener('unhandledrejection',e=>fault('rejection',e.reason));
  document.addEventListener('pointerdown',e=>note(e.pointerType==='touch'?'input-touch':'input-pointer'),{capture:true,passive:true});
  document.addEventListener('pointerup',()=>note('input-release'),{capture:true,passive:true});
  document.addEventListener('keydown',e=>{if(!e.repeat)note('input-key');},true);
  document.addEventListener('click',()=>note('input-click'),true);
  try {
    if(window.PerformanceObserver?.supportedEntryTypes?.includes('longtask')){
      new PerformanceObserver(list=>{
        for(const task of list.getEntries())if(task.duration>=250)note('long-task',task.duration);
      }).observe({type:'longtask'});
    }
  } catch { /* Optional in browsers without long tasks. */ }
})();
