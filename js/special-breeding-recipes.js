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

  function rows(story, earnedHint=()=>null) {
    if(!story)return [];
    const completed=completedRecipes(story),discovered=new Set(story.discoveredSpecialRecipes || []);
    const records=Observation.entries(story);
    const owned=new Set(records.filter(record=>record.owned).map(record=>record.id));
    const named=new Set(records.filter(record=>record.owned || SPECIES[record.id].rank!==star).map(record=>record.id));
    const breeding=window.Breeding;
    const minLevel=breeding?.unlocked?.(story) ? breeding.SP_RULES.byLevel.at(-1)[0] : Infinity;
    const roster=new Map(), availableCount=new Map(), eligible=new Map(), counted=new Set();
    for(const member of asArray(story.roster)) {
      const species=member?.species;
      if(!Number.isSafeInteger(species))continue;
      if(Number.isSafeInteger(member.uid) && member.uid>0){
        if(counted.has(member.uid))continue;
        counted.add(member.uid);
        if(!member.breedProtected && Number.isSafeInteger(member.lv) && member.lv>=minLevel && member.lv<=99){
          if(!eligible.has(species))eligible.set(species,[]);
          eligible.get(species).push(member.uid);
        }
      }
      roster.set(species,(roster.get(species) ?? 0)+1);
      if(!member.breedProtected)availableCount.set(species,(availableCount.get(species) ?? 0)+1);
    }
    function canCraft(a,b,child) {
      const first=eligible.get(a), second=eligible.get(b);
      return Boolean(first && second && first.some(uidA=>second.some(uidB=>
        uidA!==uidB && breeding.canMakeSpecial(story,uidA,uidB,child))));
    }
    function material(species,required) {
      if(species===null)return {species:null,count:null,required:null};
      const count=roster.get(species) ?? 0;
      const locked=count-(availableCount.get(species) ?? 0);
      return {species,count,required,...(locked ? {locked} : {})};
    }
    function view(state,rank,child,a,b,ready=false) {
      const required=a!==null && a===b ? 2 : 1;
      return {state,rank,ready,child,materials:[material(a,required),material(b,required)]};
    }

    const available=new Map();
    const statePriority={hint:0,paired:1,discovered:2,completed:3};
    function addAvailable(state,rank,child,a,b,ready=false) {
      // Route identity, sorting and deduplication use the projected record.
      if(a===null || (b!==null && a>b))[a,b]=[b,a];
      if(a===null && child===null)return;
      const visibleKey=key(a ?? 0,b ?? 0,child ?? 0)+':'+(rank ?? '');
      const previous=available.get(visibleKey);
      if(!previous || statePriority[state]>statePriority[previous.state]){
        available.set(visibleKey,view(state,rank,child,a,b,ready || previous?.ready===true));
      }else if(ready)previous.ready=true;
    }

    for(const [recipe,[a,b,child]] of canonical) {
      if(completed.has(recipe)||discovered.has(recipe)) {
        addAvailable(completed.has(recipe)?'completed':'discovered',SPECIES[child].rank,child,a,b,canCraft(a,b,child));
        continue;
      }
      // Ownership still grants the usual clues, but protected individuals
      // cannot fill a material slot or make this recipe craftable.
      const heldPair=a===b ? availableCount.get(a)>=2 : availableCount.has(a) && availableCount.has(b);
      const fromA=earnedHint(story,a,b,child);
      const fromB=a===b ? null : earnedHint(story,b,a,child);
      // Like v152, a parent registered through acquisition opens a lead. A
      // mere sighting is enough for a name, but not to open the recipe itself.
      if(!owned.has(a) && !owned.has(b) && !fromA && !fromB)continue;
      // Hide the result before grouping, sorting, filtering or painting.
      // A clue item identifies the unowned side using a sighting already in
      // the journal. Otherwise a material must have joined before it fills in.
      const visibleA=owned.has(a) || (fromB?.partner===true && named.has(a));
      const visibleB=owned.has(b) || (fromA?.partner===true && named.has(b));
      addAvailable(heldPair ? 'paired' : 'hint',null,null,
        visibleA ? a : null,visibleB ? b : null,heldPair && canCraft(a,b,child));
    }
    return [...available.values()];
  }

  return Object.freeze({rows,completedRecipes});
})();
