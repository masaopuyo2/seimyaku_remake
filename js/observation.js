// A sighting records an encounter. Only acquisition identifies the species.
window.Observation = (() => {
  'use strict';
  const {SPECIES,RANKS,SIZES,ELEMENTS,TRAITS,SKILLS}=BattleData;
  const star=RANKS.indexOf('★');
  const streakPrizes=new Set([1102,1103]);
  const stats=['hp','mp','atk','def','spd','wis'];
  const statNames=['HP','MP','攻撃力','守備力','素早さ','賢さ'];
  const validIds=ids=>Array.isArray(ids)?ids.filter(id=>Number.isSafeInteger(id) && Object.hasOwn(SPECIES,id)):[];

  function evidence(story) {
    const owned=new Set(validIds(story?.owned));
    const held=new Set(validIds(story?.roster?.map(mon=>mon.species)));
    for(const id of held)owned.add(id);
    const observed=new Set([...validIds(story?.observed),...owned]);
    // No preview or imported sighting may identify an unclaimed trophy.
    for(const id of observed)if((streakPrizes.has(id)||SPECIES[id].finalBook)&&!owned.has(id))observed.delete(id);
    const ranks=new Set([...owned].map(id=>SPECIES[id].rank));
    return {owned,held,observed,ranks};
  }

  function restoreSightings(raw,party) {
    if(!Array.isArray(raw.observationSightings))return {};
    const recorded=new Set(party.observed);
    return {observationSightings:[...new Set(validIds(raw.observationSightings).filter(id=>recorded.has(id)))]};
  }

  function isOrdinaryBattle(battle) {
    return battle?.kind==='wild' && battle.name==='野生の魔物' && battle.observationHidden!==true;
  }

  function restoreHabitats(raw,party,fragmentState) {
    const source=raw.observationHabitats;
    if(!source || typeof source!=='object' || Array.isArray(source))return {};
    const habitats={};
    for(const id of party.observed){
      if(!Array.isArray(source[id]))continue;
      const routes=[...new Set(source[id].filter(key=>typeof key==='string' && (window.DungeonRoutes?.get(key,fragmentState)||fragmentState?.fragments?.routes?.some(r=>r.id===key))))];
      if(routes.length)habitats[id]=routes;
    }
    return Object.keys(habitats).length?{observationHabitats:habitats}:{};
  }

  function recordHabitat(story,battle,routeId) {
    if(!story || !window.DungeonRoutes?.get(routeId,story) || !(isOrdinaryBattle(battle) || battle.kind==='boss'))return;
    const habitats=story.observationHabitats ??= {};
    for(const {species:id} of battle.enemies){
      const places=habitats[id] ??= [];
      if(!places.includes(routeId))places.push(routeId);
    }
  }

  function habitatNames(story,id) {
    return (story?.observationHabitats?.[id] ?? []).flatMap(key=>{
      const route=window.DungeonRoutes?.get(key,story);
      const chart=story?.fragments?.routes.find(r=>r.id===key);
      if(chart)return [Fragments.chartNumber(chart)+' '+Fragments.displayName(chart)+(Retune.gone(story,key)?'（分解済み）':'')];
      if(route?.observation && route.unlocked(story)){
        const gate=route.pools.findIndex(p=>p.wild.includes(id));
        if(gate>=0)return [route.badge+'・'+route.gateList[gate].name];
      }
      return route && (route.unlocked(story) || route.cleared(story))?[route.name]:[];
    });
  }

  function encounter(story,battle) {
    if(!story)return;
    const ordinary=isOrdinaryBattle(battle);
    if(!ordinary && !Array.isArray(story.observationSightings)){
      const old=evidence(story).observed;
      if(battle.enemies.some(unit=>!old.has(unit.species)))story.observationSightings=[...old];
    }
    for(const {species:id} of battle.enemies){
      Companions.observe(story,id);
      if(ordinary && Array.isArray(story.observationSightings) && !story.observationSightings.includes(id)){
        story.observationSightings.push(id);
      }
    }
  }

  function row(def,data) {
    const owned=data.owned.has(def.id);
    const record={id:def.id,name:def.name,rank:null,rankIndex:null,owned,held:data.held.has(def.id)};
    if(!owned)return record;
    return {...record,family:def.family,size:SIZES[def.size],sizeIndex:def.size,
      element:ELEMENTS[def.element].name,elementId:def.element,rank:RANKS[def.rank],rankIndex:def.rank};
  }

  function entries(story) {
    const data=evidence(story);
    return [...data.observed].map(id=>row(SPECIES[id],data));
  }

  function detail(story,id) {
    const data=evidence(story);
    if(!data.observed.has(id))return null;
    const def=SPECIES[id],result={...row(def,data),habitats:habitatNames(story,id)};
    if(!result.owned)return result;
    return {...result,description:def.desc,
      stats:Object.fromEntries(stats.map((key,index)=>[key,def.base[index]])),
      actionName:Companions.allyActions(id).name,
      traits:Companions.traitsOf({species:id}).filter(key=>TRAITS[key]).map(key=>({name:TRAITS[key].name,description:Companions.traitText(id,key)})),
      aptitude:def.specialties.map(index=>statNames[index]),
      resistance:def.resistance?ELEMENTS[def.resistance]?.name:null,
      initialSkills:BattleData.Signatures.startingSchools(id).map(id=>SKILLS[id]?.name).filter(Boolean),
      acquisition:streakPrizes.has(def.id)?'勝ち抜き初回報酬':def.id===1101?'専用卵':def.rewardOnly?'観測帖報酬':
        (def.specialOnly || def.rank===star) ? (def.id>1103 && !BattleData.RECIPES.some(row=>row[2]===def.id)?'入手方法未設定':'特殊配合'):
        def.scout?'勧誘可能':'配合で獲得'};
  }

  function progress(story) {
    const data=evidence(story);
    return {seen:data.observed.size,owned:data.owned.size};
  }

  const isRankVisible=(story,rank)=>evidence(story).ranks.has(rank);
  const visibleRanks=story=>{
    const {ranks}=evidence(story);
    return RANKS.filter((_,rank)=>ranks.has(rank));
  };
  const skillCategory=(story,category)=>category?.startsWith('★') && !isRankVisible(story,star)
    ? '固有スキル' : category;
  return Object.freeze({entries,detail,progress,restoreSightings,restoreHabitats,recordHabitat,encounter,isOrdinaryBattle,
    isRankVisible,rankIsVisible:isRankVisible,visibleRanks,skillCategory,
    ownedIds:story=>evidence(story).owned,hasOwned:(story,id)=>evidence(story).owned.has(id)});
})();

window.ObservationRewards = (() => {
  'use strict';
  const {SPECIES,ITEMS,WEAPONS}=BattleData;
  const seeds=count=>Object.fromEntries(Array.from({length:6},(_,i)=>['statSeed'+i,count]));
  // Seimyaku v152: the two rewards involving the retired kin orb retain their
  // other contents. The species are already in II's unchanged catalogue.
  const table={
    10:{items:{meat:5}}, 30:{species:778}, 50:{items:{steak:5}}, 70:{species:779},
    100:{items:{prime:5,mirror:1}}, 150:{species:780}, 200:{species:808},
    250:{items:seeds(3)}, 300:{species:809}, 350:{species:845},
    400:{items:seeds(10),weapons:{guardianBlade:1}}, 500:{species:846},
    550:{items:{transcendentElixir:1}}, 600:{species:847},
    650:{items:{transcendentElixir:3},weapons:{stardustGreatsword:1}}
  };
  for(const [count,book] of Object.entries({"700":{"name":"生命の巻","icon":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAABHNCSVQICAgIfAhkiAAAAAFzUkdCAK7OHOkAAASiSURBVFiFxZdtSFtnFMd/7Sa1Jab1hSYy5drI5mpBO7uMrVvNGGgHpYhxfgiudIx1Y2ugiFAKhQ0mjjLWiuDshmWbY8VKbToRQawfGlu1w1ar0A5FrRdblgxTOyN2IZO7Dzd5vElu4ksHO1/C8+Q853/O/zkvz4X/WTZt5JDJaFG0a+/C9IbsADy/EeB2uQSA6xNDNJY82Sg2rIcBk9GiOK/tAODGSACA0ZNPnyl61svAesHXclXrMpBUuZXg5adxjWnPeR45wTsIQGBcRnLM6Z7RZSAM7Hk8BIA5zbqqc9FybP8Zqh3byS1MjTgT7UTcK/DILgDG3QPqOhRRwC7T/sMjqi50JcJXnSgu5XZjEhedQeTWDCTHXIxOjAMmo0VxX22IUQz0XWJqdJ761r9o7usBwCzZI5zV7qn7PRwrLqW+FRo1TCR0IEL8s+TZ9gPgPDVDc18PzZ9GqhyWFgVou1xC4ddbOfDKFm6MBDBLdjxyj2ADDDEQMUkh7j9MeSiBtFFGR3u2JMCpHTvIt8L9Ici3qlWix07CHBDgw/sE5UJSslUjaVaRnJ7HQ5jTrFyfCJJ/fAV09DIx4PEk5grk1gzMRXfE+rC0qFLnn8Us2XH5pjCn5QpwgE7ZwNlrT6hhS4StAUMh9nRVF//s2hwIZ6pHdkFKNuPuATrLTwgGOtz+FSaiav29D1dsuHxTkboh1qJls3YRvp/p/rq4lJXZUjjququC9l0C0xuQ8x1b8iShk2lIpsPtZ1fBc2owccB1GYgn5jSriKrFvhe5NUMF9Q4CarICobxJAqAgdduqdjevqqGRDrdfMCA55gSoFryqMYnSn29RZksRVxDv/onHgOXN07rK3U1XgArKbCmU+aaQ0nORWxHg75xZxuWbEM622PeKXFqTmIwWxWS0KIr/nKJMVip/d72m3PvqRSW8bzJalAL7j8rJ3gWlP6go/UFFMRktyi8VLygmo0XsnexdUO3M31WUf3ziV29+6JZhTA/Q1Ly3t5ZuACoYvjOJyzfFcWkPLt89vjg3AsCfv42uHAzRHy7Z6IEU44Dz1AydcmzLxD/LYWmRTtkgnHj3swrG5pf4Vr7H2PySAPf21sY0oUxDMiN9eyJ6DHpJ2CkbcF9twCO78DweIjyYAgMfc9uXQaYhGUB1oukKD8aWGZtf4sHYclzwsISTVSsRDHgXpjclmvOvps+JSUiot3cD59s+4HzTTwnBbzXrsLreJ1m1YzvHikt5+6Ukqi504ZFdmCU79vRaXf2LHx3im8HtXHQGIx4mcR0IR59XFCqbqPrNLUwVc90s2XFfbSD67TA+rJ6xlZ/A86iGKk2rjk5sosdx+DGSV5TN0sPfxX68vrBRSVgFM/dnyN65GAE62ubk7mQSB98/oGtQ66yeaG2t+iY8erqelrpqCPUEyTFHSlYmB1/fzffVX7Lr5Z0AvHXIFnHO//APfm27CcCRmkoAbna5xf9rehOGqyAnPwc0o3lb1m4APqn/PG6U27J2cyQrMybi1UT3bW8yWpSWumpy8nOwlZ9YszGteIb3QVTt630bJPy40K7X8wmWqJc866fcfy7/AsoBURkASZKTAAAAAElFTkSuQmCC","n":1},"800":{"name":"大地の巻","icon":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAABHNCSVQICAgIfAhkiAAAAAFzUkdCAK7OHOkAAAQnSURBVFiF5ZdbaBxlFMd/MQ0RXWMlCzvtajdsJKGhJZcNxKqUsGB9MdCEkBgEaYulCmshiCgVLPoga0ECNljz4AVRNwkSAvFBKxSThoRAdpolNbqlWzNizKyMxJStZAlhfdjMl7l8k9QWX/Q87c6cc/7/c75z+Qb+71Li9SJQES7Inmdv3vC0uRN7qbNARbiQGopR392PrkYgcAiy0wAoTUn2+O7dFnw5twaAvhQTdvm0RqjHcBHZJQP/7MwRRocmhWGsfZz+eBWZ1AoA754+vFMCeP6di5CdZmF4DoC6rga0BDYSLgJm2n7+6XebUmtNGeWHn6WudhriSdv7syNz6EsxlGA/b3U02OzyaY26l1/ii2PvUV2vSYm6MnC0qQqAK4t/ApBJrdB5IsjC+QtcSf4FlPPl1K8ApHUDXY2w/kMvujqN0pSkVvELX5nUCtUM0hi5j68+XqLzRNBFwFYDgYpw4WhTFaPqok3J6tQUE1z/epiFqSXqHg+iPNMlSOzf63P5sYpnDYyqi8XCkxROWjeoVfykdQMt4WfdKIJ/Mvk+xzkNDKMlWmw2VvJp3cApIgOBinBBS9gjzaRWiMY3BKiuRlCakiLyoYERZldnhH7zgy10n+oQmTD1TRI15YuMaT5bK+6SAXqle90YRle7uHSmj/n5Inj61nVq73+U9K3rReUBODjVh672Cn1nbXhmgM0ibKzaDcBscpIxzed51vtKtqr+l8KcK0NO/bZQzjsD2Zs3SpzTa0zzAdjOunm+hW62IttX0iDACRwCkqwbW8fj1HeKqwhl8sHxrbOeXZ2BAWxOTXAl2M/c2xmp/sGpPsA9wHYk8JSvU5y1VWbPzfDdm0nRMUqwH4BXz70G4NafnEEmrjkgUzKHkylmf2+lfVOy0yLNThurnbUG7nGC60sxdDWC2ZLOxTOqLqIl/MVFswmanxgkPzHoSRjgx99y0k7Ydg6EegxBoKVG8ZxsuhoRQ8sLHMcgkk5C2RxYzq1Rq/hFBPv3+lwZMclawU1Qq5gBWieljUA0viGcNFbtFpvOehewEjDHdj4t33Rp3XDdCZwiasBaGOYgAshPDHKyfZyT7eOi4p3gsujN6Wm1N+8TVpG24dmROdv/1poynvv0FRbOXwAeEYXode7OpdNaU8b319bpS6zS68CStqF1G2ZSK1TXPyTYR+MbXHq9VPyWFR2WbpFFHY1viIzf1jb8N0RKoC2UoznypO0IdrqA/lNZzq15r+PSygMCXEv4CfUYfPPRC3cN+sDDewg/8Yb0nY3AzDVdrEzz7AKPRV1GFwc+lDo7curFbYmYQQUqwgXXICo+CBeohLZQjmi82O/ffn7Z5ejpHYAAlFDHjjrIPkzMWiitPMDGH1fFneBOxDqkrF2ErAidJKz/b/dzbDsfd+vvvyt/A9iGcevBshYZAAAAAElFTkSuQmCC","n":1},"900":{"name":"日蝕の巻","icon":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAABHNCSVQICAgIfAhkiAAAAAFzUkdCAK7OHOkAAAO4SURBVFiF7ZdBaBtXEIY/R44crEV1QXQVx+Ai0YIFtVADpTW0GB0KOfSSmyCHNtBDQRddhPGhhILA+BICCW0JCFICSlPQxYdCD6IEbEMhUeSCSg8S3YOVVRDEEVqIrJjtQXnP+7S7slxoLu1/0e5q5s0/M29m3oP/Oqb8/tDDMXv0W7vb9JU/SddP33NBsYC5sgw/fQLtXQCi7z+cxD4A5n5W6vX/NFjMdDxJuAjo4ZhtrixTb3SoHfTI7L6jLFDR5ycikG63hvJrAeLJNwFYzHRcBKa9PAdIxCPUHvYU49dnwtQOegBsnj0EoJqxFMOpUkjKAqQ3ukAHoxTxJDo9+qGiz1NvdEjEVQWxoDD8pPcCgOjtADhCXv0K+PY3UiXID4JcnQpRtK1RMxJKOPRwzK7o8zJ8Jxn3gsz9rzVSX09zyQpQtC0+W+yxZWiuFJwZXSDdbmHuZzEfXcR8dNFlYJxxgOiFm8OH1STVb17yc+gIgC1D85SXKdDDMVvkqf/gHgCN2jMpuHn28ETjEvpHsgKqGYtUKcST3gvPMlT2QKP2jPTG0WRGxiB64eYwFasAtbGySgrSG0csT52hos9jrizLkjuV9x6oZizOa+fGExDh+SLonat/C65N+LrxWgl4zQhXI8r1u9DugqMX5AdBNrWTS9APqVKI/CBIDre+jIAcQI4eUFkL/CODgGxG/NEfK6akwChF6D+4R/3+Y+r3HyuC+UHQdyePwtzPyudUKcQl69iR0TQoKciu/eXbsQTOa+dO1YoFknMaFTRXm1cIbBkaV6dCXHnrDTmMojt78v/8IDh8mBn+5vrdodEvXzWvpRm4dmOodzsAvBzOkaC/Q57DSCARjxDd2eP6TJjknCZHsRd+PxySeC+o7pvk3HFEhffOluyqAmEYYH23IT01429DA0nCuTBAEhSCo4aFY74nIuF9Ih6h3ugoyqZRpv5BVnog0iTexbhOzmlS/+7T5xRtSxr28t4VAeG5c6M0twtEFy/Ld0HSuTec3q7vNijaFs3tAlcu31JkvaahUob1RkcKix4wu7CEaZSp/ZiVJKM7e5hGGdMo09wukG63uPv0OYl4hKJtYRplZheWSLdbSjS9oE7DdkuGcxT6h2nuFHKK54LgD+ufuo5dv3z/nVxzHFxVIAiIErtTyPHx6vH5cHZhyXMhZ5qa2wVFvvTu5+T63cnuBU4STiICfsfy2kHPVRnyaP7qnHnqi4mAUPS78XgdZJ1Ghd6kN6tTQQ/H7FFiXt/+hx/+BtIDvc80ubaAAAAAAElFTkSuQmCC","n":1},"1000":{"name":"創滅の巻","icon":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAABHNCSVQICAgIfAhkiAAAAAFzUkdCAK7OHOkAAANlSURBVFiF5ZdPaBNBGMV/VSFUomJJaMA/K+ZQPBUaS9WDYkBvHuxFQg+eqh6CUj1Y8FzoRUQUVESxB4mK2ENuCkI9tJbStL0oOVQdtbKhoQX/VPZQ4iE7k53s7GbVmz4IbGZnvvdm5vve7MD/jrawl51b99bkc+Xru9C+YWO9aI5jDCoH2yszAKQ6en+HW8FeykNlCgCnLLByVZ+ITYHk4hkA5YlJLdibJ/NkR9fV+zAMHjoOwFBuG+nu7YhCQomQ2GBUbgj+5sYtBk9OGMlTVr9RQFHEKYo42dF1FhdWjX2MAkyYm12jKOL1bdmyS/1SVj92KWMUIQoJAE5Y30l3bzeK8OVAUPLIfGhGqqMXeylPasdNbWWcyTMcGPzOl/buOtHytHrnzQFtBdT+L+WxSxnsUkbNIojcO0u5Cs3kALVkn48cUxKKQgLn1aPAPWsFE3kYfALywx8oinjLgc2leXf8iFZqtEcT7EvCoogzMX4dWzzDXplhYvy6j1iSi0KCWJdVf9F5ULXZpQxty9PavgdBW4HK13dtQUko91uRuoT12Z6Gn2MNMYBdygDglBcBiHVZpHpaCAiDvTLjWfYqL4fnwS3PgQfgvHpErMvCKQsAFhdWyY6uq/GiYI4b2QdwDUqWmje4F0/vL2Hlqhy9t98lThgdUMK4AkdOXvA3fvukCXEmz7hBYwy47ameWSBGLdlH2/K0RizbQgV4fcB0iEjIUlOoTGllK8l3n09DMm2ceeAKtPIBrc7b62ROWagtCZppZAFhPhDVZGrJPqzcNB8LYOWqygVNiOwDQeR1sipXjzlau7Ro6QlBiOwDYTOvJfu4OA8kG20yb+ySpfXt3Lq3FngYheH13db23AxRSCjDkonZDGMZdvW4570Hu8+nicf3RCL+8f4xdinDw8uTDByGl8MbyY6uu06pV5SvDIPO/ajkEtIRqUwxN7sGxBptHmhns1fAn36ISshZ26WMa1ANeHPAKMB72lm5KguP85FIu0/d1P6LQoLFhVXmZte49CLmI8eUA6mOXsZGhjh95Zras84DWa3P8zu31fPxs+fUsy2yWh8r95yrxxxFboLxm1AKaAT2fyWvfX4bGHTzzn36pKx+tZqRLyZjI0MAmpDfRZSLSeB162+uZc3jvfiTWP82fgGDkMb8dTEd5gAAAABJRU5ErkJggg==","n":1},"1100":{"name":"天地の巻","icon":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAABHNCSVQICAgIfAhkiAAAAAFzUkdCAK7OHOkAAAPaSURBVFiF7VdNSBtBFP4shYKKHpRGUCsxQtVSTEUaKeIhqGgPRVJBai8KpYWiXtSCFFuaUkSMQlVEK1Q8qAgheDISJQe16oqVhICt4BrURKvYg3/toYf0EGcyuzu7aqGn9rvszuzMfN+8ee/NW+BfR5TWR11ceoi87x1taI7VmstCvg53UTLZ7RcBAGa94TLcFNsuEd8XI23jK4NCxFUt8pWvB7Tf5hSQm5nIJTLrDSiOrUBevEnSn1oSET5SOoPm5Ha0BpskYxQCwOzc9/MahixG2s8K4mH5UJC0i2Mr6Hv2vWT4fMo5V9R2ZNYbsPJ5HbqiFk3SxjKT6repEzs+OtrQ/qKNml8OrgXOI2XJWT8hO546sZ+dfxtmO4OomizESOkMfD5BsQZXwN7027PnxcjZo4mQA6vzYfLi2AoMznVh6sSuLUDu/WRxYmbydPtFuP0iunomAAAFRXe55INzXXSdvHgTpk7sijBUWMDmFCQ7mpteUuwYALp6Jigxi9QSA7ZdIrKRjBrUowb1qJosVESIqgCc41jyXcvHF8dWUBGYBz13eYRwBewdbUQ1lplCxAmvm3KwL3ipTxDIyVlfYMWwoUfOXxeXHtJMRAAwOlBNF0RBKnIHqrnZkCVjybddYUEJ+cDzfAsqFy10nDwcuQKID3xo7Ubf0JtzExAhJw442xkEAEnYVT6z4MHrh4q53ETEgpy5FnIzE2FzCjT1+nyChHx4ZxgJ+cDNmAzFXEUYsnfA0+Y6gIkEOWxOgZqdiDCWhUV4rCJW58OWeAygt8aBtdN1bQEEWlGw4N0HsEQd0eYUuP6hlnrlUByBWW+ArqgFuqIW3H5pp2mZEI0OVGPBu4+56SVqGZszbG6SirddIjxWESOlM7SvObkd4NQDEgHsx0g6joQgK4IFuabZTDjW76Dpl70Vz7UAIXX7Rbx/cofuTi6ivva+hBxMATLW78DyoSAhbw02wWMVFZWSZj2gBiKCdxnxyAmIU6oKIFGAC5RhrIjGMhM8VhG9NQ4M7wxjK+TBjSgj1k7XsRXyaK7DtYBZb0B5Qzdtj3fUccsxt1+kQlfng1g+FLAV8lCHaw02SepCngUkHknOhyUnAv4UI6UzknbVZKF6Ubp3tBFFRCx49yURsPHpHaJTsrgkPwJfJO3jwC50+eazVtg/ktIslIMdyz0Cgs3RRKQ9OoB3rBbHgV0cB3bptwgBFMKiU7Lg6u9DKOYWjBm/kFPZo8qh+l9Q3tBNTf9t06EYI9+1XACLpDQLLckvbIHxjjrqC8R8l4XHKmKs30GdkgfV3y15wvhbv2b/8RvPcQayYe3HygAAAABJRU5ErkJggg==","n":2},"1200":{"name":"万星の巻","icon":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAABHNCSVQICAgIfAhkiAAAAAFzUkdCAK7OHOkAAAOWSURBVFiF7Vc/aBNRGP+lCkGRBpuDHlQ4qENJoSoJGUSqUAipiINFioGKIAgOXUSHikinQhcnM9mpULwq4uKSEClYkQZCUqPYkCHBGxoukD9cQeSGUofce3nv3buLLi76my537/u+3/f3fQH+dQRkL0eHx4/Y382DuvScH0QdXvpciomgub8INHegRot/aptDLpsBAEzFwwAAdSTOkeAIiMYJ1GgRkckIp7iyV/ktw4nkLPduKh6GOhKnBI6LgoauQB1Lc78BoNFs0HdW2+qRBChRu2rQ71qqhXx+F0+XHwMAzE4BXwttLgIE0ggQb4mXoXCIE7Lalq/3zxI2HuaC1Pja8/eUDIQacEVADLVonMAsxaBGi/R79cttGrmbd8dw7tEG8vldzmNDV6ClWpweFwG/3BLPDV3hitNqWzQVxIihLyCx3KJOeEWNhkJWgHbVcDFmc09IsDJqtIhcNsMVH5zIEuekbTg6PH5ECq5W7lLBmdVDzgg1WooBoxcpGbtqIDihUeJwipElQCLsWQO1cpcaFL22tzepQmqcGL58C3CMsgQNvU+i0WxI0zBEHpoH9cDM6iFC4RAikxG+GJs7Tl4VmJ1Cz4hjvFbuQh1L90g4NSDWiB+GBh0gymjuv9+HoSu4d+MDtFSLRoydHQTBCQ1bS8cAn9YdSIB4RlKgRovQUi28M071STkQvVajRUzOX/DV7yJgtS1U9iqudhS7AQBw4o6ctFOMECakOGM4AmwbmqVYr9AA7k4gMPcXYXYKvedOwRUJFmxHycB1gaErsLc3OSHWA4JevtO9gmQmnVmKwa4anMzZ86cBSKInIyBrQ5aMoSsITmj9XP9c577JQOS9RrprEobCIbx5+YpOMrNTgJ29SmvARYJ5Jw4gdvaL45gMoyHxhdW2kEjOIpfNYP76HNSROGrlLvWQVW7oCq0VmXEWVtvia8uB6zKCsziQCOSyGcwkZ7G11KUeqdEi7W9IxjZLloSeeL/3+rOcgGyHy2UzWEu/oMoJCS8Yev9ZNC56TsDVAFmZCNhFQlxSwFQ9fC4ecg5CmjxXMnFlIpDtCTLjsrN+9wJHIJ/fdR2of1rxFD6kZzyPcBi/9ATw2wfALA5sC62vPEByYZpTlt34ONAgK6Nqc/RZug80D+oBloSWcvJnvOUMBn58AwBMX7uCk2fcs501aAqkZTuh9I8Je2kM2v/9IK53EApQSgB/+a/Zf/wCthkmtn1fUlgAAAAASUVORK5CYII=","n":1}}))table[count]={book};
  const steps=Object.keys(table).map(Number);
  const blocked=Object.freeze({claimed:'受け取り済みです。',locked:'まだ条件を満たしていません。',
    rosterFull:'預かり所の収容枠に空きがありません。',bagFull:'道具か武器が所持上限に達します。',
    notInTown:'街で受け取れます。'});

  function restoreClaims(raw) {
    const valid=Array.isArray(raw.observationClaims)?steps.filter(step=>raw.observationClaims.includes(step)):[];
    return valid.length?{observationClaims:valid}:{};
  }

  function status(story,count,canClaim,owned) {
    if(!Number.isSafeInteger(count) || !Object.hasOwn(table,count) || !story)return 'locked';
    if(story.observationClaims?.includes(count))return 'claimed';
    if(owned<count)return 'locked';
    if(!canClaim || !story.flags?.audienceComplete)return 'notInTown';
    const prize=table[count];
    if(prize.species && (story.roster.length>=TownEconomy.capacity(story) ||
      !Number.isSafeInteger(story.nextUid+1)))return 'rosterFull';
    for(const [id,amount] of Object.entries(prize.items ?? {}))if((story.bag[id] ?? 0)+amount>9999)return 'bagFull';
    for(const [id,amount] of Object.entries(prize.weapons ?? {}))if((story.weapons[id] ?? 0)+amount>9999)return 'bagFull';
    return 'ready';
  }

  function list(story,canClaim=false) {
    const owned=Observation.progress(story).owned,next=steps.find(step=>step>owned);
    return steps.filter(step=>step<=owned || step===next || story?.observationClaims?.includes(step)).map(count=>{
      const state=status(story,count,canClaim,owned),prize=table[count];
      const concealed=state!=='claimed' && count>owned || (prize.species &&
        (state!=='claimed' || !Observation.hasOwned(story,prize.species)));
      const contents=concealed?[]:[
        ...(prize.book?[prize.book.name+(state==='claimed'?'　'+prize.book.n+'式解禁':'')]:[]),
        ...(prize.species?[SPECIES[prize.species].name]:[]),
        ...Object.entries(prize.items ?? {}).map(([id,amount])=>ITEMS[id].name+' ×'+amount),
        ...Object.entries(prize.weapons ?? {}).map(([id,amount])=>WEAPONS[id].name+' ×'+amount)
      ];
      return {count,state,book:concealed?null:prize.book,name:contents.join(' ／ ') || '報酬未公開',description:blocked[state] ?? ''};
    });
  }

  function claim(story,count,canClaim=false) {
    const state=status(story,count,canClaim,Observation.progress(story).owned);
    if(state!=='ready')return {ok:false,message:blocked[state]};
    const prize=table[count];
    const mon=prize.species?Companions.newMonster(story.nextUid,prize.species):null;
    if(prize.species && !mon)return {ok:false,message:'報酬の仲間を追加できませんでした。'};
    for(const [id,amount] of Object.entries(prize.items ?? {}))story.bag[id]=(story.bag[id] ?? 0)+amount;
    for(const [id,amount] of Object.entries(prize.weapons ?? {}))story.weapons[id]=(story.weapons[id] ?? 0)+amount;
    if(mon){
      mon.origin='observation';
      story.nextUid++;
      story.roster.push(mon);
      Companions.observe(story,mon.species,true);
    }
    (story.observationClaims ??= []).push(count);
    return {ok:true,message:prize.book?prize.book.name+'を手に入れた！　新たに'+prize.book.n+'つの特殊配合が解禁された。':mon?SPECIES[mon.species].name+'が預かり所に加わった！':count+'種の観測報酬を受け取った！'};
  }

  return Object.freeze({list,claim,restoreClaims,status:(s,n,t)=>status(s,n,t,Observation.progress(s).owned)});
})();
