// Only disclosed, registered items have art. Keep saved inventory and receipts unchanged.
window.ItemArt=(()=>{
  'use strict';
  const files={
    salve:'assets/items/salve.png',
    greatSalve:'assets/items/greatSalve.png',
    tonic:'assets/items/tonic.png',
    elixir:'assets/items/elixir.png',
    groupSalve:'assets/items/groupSalve.png',
    groupElixir:'assets/items/groupElixir.png',
    revivalStone:'assets/items/revivalStone.png',
    grandRevivalStone:'assets/items/grandRevivalStone.png',
    antidote:'assets/items/antidote.png',
    nerveTonic:'assets/items/nerveTonic.png',
    thawSalts:'assets/items/thawSalts.png',
    panacea:'assets/items/panacea.png',
    mightPotion:'assets/items/mightPotion.png',
    shieldPotion:'assets/items/shieldPotion.png',
    hastePotion:'assets/items/hastePotion.png',
    mightElixir:'assets/items/mightElixir.png',
    shieldElixir:'assets/items/shieldElixir.png',
    statSeed0:'assets/items/statSeed0.png',
    statSeed1:'assets/items/statSeed1.png',
    statSeed2:'assets/items/statSeed2.png',
    statSeed3:'assets/items/statSeed3.png',
    statSeed4:'assets/items/statSeed4.png',
    statSeed5:'assets/items/statSeed5.png',
    transcendentElixir:'assets/items/transcendentElixir.png',
    return:'assets/items/return.png',
    guideBranch:'assets/items/guideBranch.png',
    purifyPowder:'assets/items/purifyPowder.png',
    bomb:'assets/items/bomb.png',
    meat:'assets/items/meat.png',
    steak:'assets/items/steak.png',
    prime:'assets/items/prime.png',
    royalMeat:'assets/items/royalMeat.png',
    divineMeat:'assets/items/divineMeat.png',
    mirror:'assets/items/mirror.png',
    recipeClueLow:'assets/items/recipeClueLow.png',
    recipeClueMid:'assets/items/recipeClueMid.png',
    recipeClueHigh:'assets/items/recipeClueHigh.png',
    recipeAncient:'assets/items/recipeAncient.png',
    recipeSecret:'assets/items/recipeSecret.png',
    recipeManual7:'assets/items/recipeManual7.png',
    recipeManual8:'assets/items/recipeManual8.png',
    recipeManual9:'assets/items/recipeManual9.png',
    fragmentTuning1:'assets/items/fragmentTuning1.png',
    fragmentTuning2:'assets/items/fragmentTuning2.png',
    fragmentTuning3:'assets/items/fragmentTuning3.png',
    fragmentTuning4:'assets/items/fragmentTuning4.png',
    fragmentTuning5:'assets/items/fragmentTuning5.png',
    lantern:'assets/items/lantern.png',
    sextant:'assets/items/sextant.png',
    starOrb:'assets/items/starOrb.png',
    permit:'assets/items/permit.png',
    permitF:'assets/items/permitF.png',
    permitE:'assets/items/permitE.png',
    permitD:'assets/items/permitD.png',
    permitC:'assets/items/permitC.png',
    permitB:'assets/items/permitB.png',
    permitA:'assets/items/permitA.png',
    permitS:'assets/items/permitS.png'
  };
  const failed=new Set();
  function icon(id,fallback,style=''){
    if(!Object.hasOwn(files,id)||!Object.hasOwn(BattleData.ITEMS,id)||failed.has(id))return fallback;
    const img=new Image(24,24);
    img.className=('item-pixel '+style).trim();
    img.alt='';
    img.addEventListener('error',()=>{
      failed.add(id);
      img.replaceWith(fallback);
    },{once:true});
    img.src=files[id];
    return img;
  }
  function inline(id){
    const mark=document.createElement('span');
    mark.className='item-inline';
    mark.setAttribute('aria-hidden','true');
    mark.textContent=BattleData.ITEMS[id]?.icon||'◆';
    return icon(id,mark,'item-inline');
  }
  return Object.freeze({icon,inline});
})();
