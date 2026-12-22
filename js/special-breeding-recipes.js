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

  // Translate knowledge only. Actual parent snapshots and the live recipe table stay separate.
  const legacy=new Map(), directions=new Map(), archived=new Map(), oldHints=new Set();
  const hint=(a,b)=>'h'+(a*10000+b);
  for(const [old,b,c,next] of [[1032,528,1072,1066],[804,1049,1075,1206],[805,1038,1079,544],[805,1046,1081,1206],[807,1034,1085,1068],[804,1051,1089,1205],[848,1221,1107,1083]]){
    legacy.set(key(old,b,c),{id:key(next,b,c),old,next});
    directions.set(hint(old,b),hint(next,b));directions.set(hint(b,old),hint(b,next));
  }
  for(const [a,b,c] of [[545,540,848],[810,1032,849],[781,533,850]]){
    archived.set(key(a,b,c),Object.freeze([a,b,c]));
    oldHints.add(hint(a,b));oldHints.add(hint(b,a));
  }
  const archive=id=>archived.get(id);
  const oldHint=k=>oldHints.has(k);
  function migrate(raw,party){
    const data={...raw},known=new Set();
    if(Array.isArray(raw.discoveredSpecialRecipes))for(const id of raw.discoveredSpecialRecipes){
      if(typeof id!=='string'||!/^([1-9]\d{0,3}:){2}[1-9]\d{0,3}$/.test(id))continue;
      const k=key(...id.split(':').map(Number));
      known.add(legacy.get(k)?.id??k);
    }
    // A previously crafted pair grants knowledge, never a fabricated completion.
    for(const id of completedRecipes(party,true))if(legacy.has(id))known.add(legacy.get(id).id);
    data.discoveredSpecialRecipes=[...known];
    if(Array.isArray(raw.recipeClues))data.recipeClues=raw.recipeClues.map(k=>directions.get(k)??k);
    if(Array.isArray(raw.masterNotes))data.masterNotes=raw.masterNotes.map(note=>{
      const change=legacy.get(note?.id);
      return change?{...note,id:change.id,anchor:note.anchor===change.old?change.next:note.anchor}:note;
    });
    return data;
  }
  function completedRecipes(story,includeLegacy=false) {
    const completed = new Set();
    for(const record of asArray(story?.breedingHistory)) {
      if(record?.special!==true || !Array.isArray(record.parents) || record.parents.length!==2)continue;
      const [first,second]=record.parents;
      const child=record.child;
      if(![first,second,child].every(validMember) || child.lv!==1 ||
         first.uid===second.uid || first.uid>=child.uid || second.uid>=child.uid ||
         (Number.isSafeInteger(story.nextUid) && child.uid>=story.nextUid))continue;
      const recipe=key(first.species,second.species,child.species);
      if(canonical.has(recipe)||(includeLegacy&&legacy.has(recipe)))completed.add(recipe);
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
      if(!BattleData.recipeAllowed(story,child))continue;
      if(SPECIES[child].finalBook){
        const made=owned.has(child),ready=canCraft(a,b,child);
        const row=view(made?'completed':ready?'paired':'hint',made?SPECIES[child].rank:null,made?child:null,
          owned.has(a)?a:null,owned.has(b)?b:null,ready);
        row.volume=ObservationRewards.list(story).find(r=>r.count===SPECIES[child].finalBook)?.book?.name;
        available.set('book'+child,row);continue;
      }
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

  return Object.freeze({rows,completedRecipes,migrate,archive,oldHint});
})();
