// The introduction never owns the expedition. Missing art and skipped displays
// both return control to the same already-committed run.
(() => {
  'use strict';
  const card=document.getElementById('dungeonIntro');
  const landscape=card?.querySelector('.dungeon-landscape');
  const moss=landscape?.querySelector('img[data-dungeon-art="moss-mine"]');
  const catalog=document.getElementById('routeIntroImages')?.content;
  const duration=1000;

  function illustration(key) {
    if (key==='event-ancient' || key==='event-giant') {
      const source=window.DungeonEventArt?.cueImage(key.slice(6));
      if (!source) return null;
      const picture=new Image();
      picture.alt='';
      picture.src=source;
      return picture;
    }
    const template=key==='moss-mine' ? moss : catalog?.querySelector('img[data-dungeon-art="'+CSS.escape(key)+'"]');
    if(!template)return null;
    const picture=template.cloneNode(false);
    picture.hidden=false;
    return picture;
  }

  function show(key,name) {
    if(!card || !landscape || card.open)return Promise.resolve();
    const picture=key==='moss-mine' ? moss : illustration(key);
    if(moss)moss.hidden=true;
    if(picture){
      if(picture!==moss)landscape.prepend(picture);
      picture.hidden=picture.complete && !picture.naturalWidth;
      picture.onerror=()=>{picture.hidden=true;};
    }
    const retire=()=>{if(picture && picture!==moss)picture.remove();};
    card.dataset.dungeon=key;
    document.getElementById('dungeonIntroName').textContent=name;
    try {card.showModal();} catch {retire();return Promise.resolve();}
    return new Promise(resolve=>{
      const timer=setTimeout(()=>card.close(),duration);
      // Opacity alone does not dismiss a modal. Only retire this instance
      // when its fade has ended and the normal close is overdue.
      let guard=null;
      const faded=event=>{
        if(event.target!==card || event.pseudoElement || event.animationName!=='dungeon-reveal' || guard!==null)return;
        guard=setTimeout(()=>{
          if(!card.open || getComputedStyle(card).opacity!=='0')return;
          window.SeimyakuDiagnostics?.note('intro-overdue');
          card.close();
        },250);
      };
      card.addEventListener('animationend',faded);
      card.addEventListener('close',()=>{
        card.removeEventListener('animationend',faded);
        clearTimeout(timer);clearTimeout(guard);retire();resolve();
      },{once:true});
    });
  }

  card?.style.setProperty('--intro-duration',duration+'ms');
  card?.addEventListener('cancel',event=>{event.preventDefault();card.close();});
  card?.addEventListener('click',event=>{if(landscape.contains(event.target))card.close();});
  card?.addEventListener('keydown',event=>{
    if(!['Enter',' ','Spacebar'].includes(event.key))return;
    event.preventDefault();event.stopPropagation();
    if(!event.repeat)card.close();
  });
  window.DungeonIntro=Object.freeze({show,illustration});
})();
