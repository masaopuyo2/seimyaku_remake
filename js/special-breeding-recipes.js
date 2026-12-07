// Project only the parts of each special recipe that the player has unlocked.
window.SpecialBreedingRecipes = (() => {
  'use strict';

  const {RECIPES, SPECIES, RANKS} = BattleData;
  const star = RANKS.indexOf('★');
  const key = (a,b,child) => a<=b ? a+':'+b+':'+child : b+':'+a+':'+child;
  const canonical = new Map(RECIPES.map(recipe=>[key(...recipe),recipe]));
  const asArray = value => Array.isArray(value) ? value : [];
  const validMember = member => Number.isSafeInteger(member?.uid) && member.uid>0 &&
    Number.isSafeInteger(member.lv) && member.lv>=1 && member.lv<=99 &&
    Number.isSafeInteger(member.species);

  function completedRecipes(story) {
    const completed = new Set();
    for(const record of asArray(story?.breedingHistory)) {
      if(record?.special!==true || !Array.isArray(record.parents) || record.parents.length!==2)continue;
      const [first,second]=record.parents;
      const child=record.child;
      if(![first,second,child].every(validMember) || child.lv!==1 ||
         first.uid===second.uid || first.uid>=child.uid || second.uid>=child.uid ||
         (Number.isSafeInteger(story.nextUid) && child.uid>=story.nextUid))continue;
      const recipe=key(first.species,second.species,child.species);
      if(canonical.has(recipe))completed.add(recipe);
    }
    return completed;
  }

  function hasMaterialLead(story,species,earnedHint=()=>null) {
    if(!asArray(story?.roster).some(member=>member?.species===species))return false;
    const completed=completedRecipes(story);
    for(const [recipe,[a,b,child]] of canonical){
      if((a!==species && b!==species) || completed.has(recipe))continue;
      if(!earnedHint(story,a,b,child) && (a===b || !earnedHint(story,b,a,child)))return true;
    }
    return false;
  }

  function rows(story, earnedHint=()=>null) {
    if(!story)return [];
    const completed=completedRecipes(story);
    const known=new Set(Observation.entries(story).filter(record=>
      record.owned || SPECIES[record.id].rank!==star).map(record=>record.id));
    const breeding=window.Breeding;
    const minLevel=breeding?.unlocked?.(story) ? breeding.SP_RULES.byLevel.at(-1)[0] : Infinity;
    const roster=new Map(), eligible=new Map(), counted=new Set();
    for(const member of asArray(story.roster)) {
      const species=member?.species;
      if(!Number.isSafeInteger(species))continue;
      if(Number.isSafeInteger(member.uid) && member.uid>0){
        if(counted.has(member.uid))continue;
        counted.add(member.uid);
        if(Number.isSafeInteger(member.lv) && member.lv>=minLevel && member.lv<=99){
          if(!eligible.has(species))eligible.set(species,[]);
          eligible.get(species).push(member.uid);
        }
      }
      roster.set(species,(roster.get(species) ?? 0)+1);
    }
    function canCraft(a,b,child) {
      const first=eligible.get(a), second=eligible.get(b);
      return Boolean(first && second && first.some(uidA=>second.some(uidB=>
        uidA!==uidB && breeding.canMakeSpecial(story,uidA,uidB,child))));
    }
    function material(species,required) {
      return species===null ? {species:null,count:null,required:null} :
        {species,count:roster.get(species) ?? 0,required};
    }
    function view(state,rank,child,a,b,ready=false) {
      const required=a!==null && a===b ? 2 : 1;
      return {state,rank,ready,child,materials:[material(a,required),material(b,required)]};
    }

    const learned=[], available=new Map();
    function addAvailable(state,child,a,b,ready=false) {
      if(child===null) {
        // Project and deduplicate hidden routes using their visible materials only.
        if(a===null || (b!==null && a>b))[a,b]=[b,a];
        if(a===null)return;
      }
      const visibleKey=key(a ?? 0,b ?? 0,child ?? 0);
      const previous=available.get(visibleKey);
      const rank=child===null ? null : SPECIES[child].rank;
      if(state==='hint' || !previous)available.set(visibleKey,view(state,rank,child,a,b,ready || previous?.ready===true));
      else if(ready)previous.ready=true;
    }

    for(const [recipe,[a,b,child]] of canonical) {
      if(completed.has(recipe)) {
        learned.push(view('completed',SPECIES[child].rank,child,a,b));
        continue;
      }
      const heldA=roster.has(a),heldB=roster.has(b);
      const heldPair=a===b ? roster.get(a)>=2 : heldA && heldB;
      const fromA=earnedHint(story,a,b,child);
      const fromB=a===b ? null : earnedHint(story,b,a,child);
      const showA=fromB?.partner===true;
      const showB=fromA?.partner===true;
      const showChild=fromA?.child===true || fromB?.child===true;
      if(!showA && !showB && !showChild)continue;

      const visibleA=heldA || (known.has(a) && (showA || fromA?.partner===true));
      const visibleB=heldPair || (b!==a && heldB) || (known.has(b) && (showB || fromB?.partner===true));
      const result=showChild && known.has(child) ? child : null;
      addAvailable(heldPair && result===null ? 'paired' : 'hint',
        result,visibleA ? a : null,visibleB ? b : null,heldPair && canCraft(a,b,child));
    }
    return [...learned,...available.values()];
  }

  return Object.freeze({rows,completedRecipes,hasMaterialLead});
})();
