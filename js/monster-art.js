// The two banks hold the actual finished PNGs. A UID is passed only by an
// owned-individual view. Species previews and enemies deliberately omit it.
window.MonsterArt=(()=>{
  'use strict';
  const banks={classic:[],remaster:[]};
  let active=null, current='remaster';
  const guardians=new Map();
  function register(first,rows){
    rows.forEach(([classic,remaster],i)=>{
      banks.classic[first+i]='data:image/png;base64,'+classic;
      banks.remaster[first+i]='data:image/png;base64,'+remaster;
    });
  }
  function mode(uid,story=active){
    const pin=Number.isSafeInteger(uid)&&uid>0?story?.artPins?.[uid]:null;
    if(pin==='classic'||pin==='remaster')return pin;
    return story?.monsterArt==='classic'?'classic':'remaster';
  }
  function sprite(id,uid,story){
    return banks[mode(uid,story)][Number(id)]??null;
  }
  function image(id,uid,story){
    const src=sprite(id,uid,story);
    if(!src)return null;
    const img=new Image();
    img.alt='';img.draggable=false;img.dataset.species=String(id);
    img.dataset.art=mode(uid,story);
    img.src=src;
    return img;
  }
  // Map engines keep references to their guardian. Update these same nodes
  // on global changes, without holding on to any adventure or callback.
  function guardian(id){
    if(!guardians.has(id))guardians.set(id,image(id));
    return guardians.get(id);
  }
  function use(story){
    active=story;
    const global=mode();
    if(current===global)return;
    current=global;
    for(const [id,img] of guardians){
      img.dataset.art=global;
      img.src=sprite(id);
    }
  }
  return Object.freeze({register,mode,sprite,image,guardian,use});
})();
