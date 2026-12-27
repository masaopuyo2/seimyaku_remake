/* One individual, not one species. Consumers own the button and selection. */
window.Individual = (() => {
  'use strict';
  const {SPECIES, RANKS, SIZES, ELEMENTS} = BattleData;
  const text = value => String(value || '').normalize('NFKC').toLocaleLowerCase('ja')
    .replace(/[ァ-ヶ]/g,char=>String.fromCharCode(char.charCodeAt(0)-0x60));
  function matches(mon,story,state={}) {
    const def=SPECIES[mon.species];
    if ((state.rank && state.rank!==RANKS[def.rank]) || (state.size && state.size!==SIZES[def.size]) ||
        (state.level && mon.lv<Number(state.level)) || (state.family && state.family!==def.family) ||
        (state.element && state.element!==def.element) || (state.favorite && !mon.favorite) ||
        (state.protected && (state.protected==='yes')!==!!mon.breedProtected) ||
        (state.party && (state.party==='active')!==story.party.includes(mon.uid))) return false;
    if (!state.query) return true;
    const haystack=text([mon.nickname,def.name,RANKS[def.rank]+'ランク',SIZES[def.size]+'サイズ',
      def.family,ELEMENTS[def.element]?.name,mon.uid].join(' '));
    return text(state.query).trim().split(/\s+/u).every(term=>/^#\d+$/.test(term) ? Number(term.slice(1))===mon.uid : haystack.includes(term));
  }
  function node(style,value) {
    const span=document.createElement('span');
    span.className='ind-'+style;
    if(value!=null)span.textContent=value;
    return span;
  }
  function card(mon,story,image) {
    const def=SPECIES[mon.species],size=SIZES[def.size];
    const card=document.createElement('span');
    card.className='individual-card';
    card.dataset.size=size;
    const layout=node('layout'),portrait=image(mon.species,mon.uid);
    portrait.classList.add('ind-art');
    portrait.alt='';
    portrait.draggable=false;
    const name=node('name',mon.nickname || def.name);
    if(mon.awakened)StarOrb.mark(name);
    if(mon.favorite){
      const mark=node('favorite','♥');
      mark.setAttribute('aria-label','お気に入り');
      mark.setAttribute('role','img');
      name.prepend(mark);
    }
    const traits=node('traits');
    traits.append(node('size',size+' '+Companions.speciesSlots(mon.species)+'枠'),node('rank',RANKS[def.rank]+'ランク'));
    const level=node('level','Lv.'+mon.lv+'　＋'+(mon.plus||0));
    const state=node('state');
    state.append(node('uid','#'+mon.uid),node('duty',story.party.includes(mon.uid)?'出撃中':'控え'),
      node(mon.breedProtected?'locked':'free',mon.breedProtected?'保護中':'未保護'));
    if(mon.hp===0) state.append(node('fallen','戦闘不能'));
    layout.append(portrait,name,level,traits,state);
    card.append(layout);
    return card;
  }
  return Object.freeze({card,matches,text});
})();
