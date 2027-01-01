/* A visit owns its birth index and path. Neither is part of the campaign. */
window.Lineage=(()=>{
  'use strict';
  const {SPECIES,RANKS,SIZES}=BattleData;
  const valid=id=>Number.isSafeInteger(id)&&id>0;
  const el=(tag,cls,text)=>{
    const n=document.createElement(tag);
    if(cls)n.className=cls;
    if(text!=null)n.textContent=text;
    return n;
  };
  function control(cls,text,run){
    const b=el('button',cls,text);
    b.type='button';
    b.onclick=()=>{if(b.isConnected&&!b.disabled)run(b)};
    return b;
  }

  function visit(story,origin){
    const births=new Map(),used=new Set(),ambiguous=new Set(),publicIds=new Map();
    for(const row of Array.isArray(story.breedingHistory)?story.breedingHistory:[]){
      const id=row?.child?.uid;
      if(!valid(id))continue;
      if(births.has(id)){births.set(id,null);continue}
      births.set(id,row);
      if(!Array.isArray(row.parents))continue;
      for(const p of row.parents){
        if(!valid(p?.uid)||p.uid>=id)continue;
        // One individual cannot have been consumed by two different births.
        if(used.has(p.uid))ambiguous.add(p.uid);
        used.add(p.uid);
      }
    }
    const trail=[origin];
    function birth(m){
      if(!m?.species)return null;
      const row=births.get(m.uid);
      return row?.child.species===m.species&&Array.isArray(row.parents)?row:null;
    }
    function parents(m){
      const row=birth(m);
      // A living member can have just parent UIDs from a very early record.
      // A conflicting birth never authorizes following those fallback IDs.
      const ids=m===origin&&Array.isArray(m.parents)?m.parents:[];
      return [0,1].map(i=>{
        const p=row?.parents[i],id=p?.uid??ids[i];
        if(!valid(id)||id>=m.uid||ambiguous.has(id))return null;
        if(!row&&births.has(m.uid))return null;
        if(ids.length===2&&ids[0]===ids[1])return null;
        if(p&&ids[i]!=null&&ids[i]!==id)return null;
        if(!p||p.species==null)return {uid:id};
        if(!valid(p.species)||!Object.hasOwn(SPECIES,p.species))return null;
        return p;
      });
    }
    function person(m){
      if(!m?.species||!Object.hasOwn(SPECIES,m.species))return {name:'#'+m.uid};
      if(!publicIds.has(m.species))publicIds.set(m.species,BreedingWorkshop.recordedIdentity(story,m));
      if(!publicIds.get(m.species))return {name:'？？？？'};
      const def=SPECIES[m.species],nickname=typeof m.nickname==='string'&&m.nickname;
      return {def,name:nickname||def.name,alias:!!nickname,
        starter:story.starterUid===m.uid&&story.starterId===m.species};
    }
    return {trail,birth,parents,person};
  }

  function open(trigger,story,origin){
    const owner=trigger.closest('#modal');
    if(!owner?.open||owner.inert||owner.querySelector('dialog[open]')||!story.roster.includes(origin))return;
    const {trail,birth,parents,person}=visit(story,origin);
    const popup=el('dialog','ln-dialog');
    popup.setAttribute('aria-labelledby','ln-title');
    const header=el('header','ln-heading'),title=el('h2','','家系図'),generation=el('span','ln-depth');
    title.id='ln-title';title.tabIndex=-1;title.autofocus=true;
    header.append(title,generation);
    const content=el('div','ln-content'),footer=el('div','ln-controls');
    const previous=control('ln-back','1世代戻る',()=>jump(trail.length-2));
    const reset=control('ln-reset','起点に戻る',()=>jump(0));
    const close=control('ln-close','閉じる',()=>dismiss());
    footer.append(previous,reset,close);
    popup.append(header,content,footer);
    const scroll=[];
    for(let p=trigger.parentElement;p;p=p.parentElement){
      if(p.scrollTop||p.scrollLeft)scroll.push([p,p.scrollTop,p.scrollLeft]);
      if(p===owner)break;
    }

    // Ignore the second pointer click on a freshly replaced card or on the
    // underlying management screen. Keyboard navigation stays immediate.
    let quietUntil=0;
    function ignoreRepeat(e){
      if(e.detail>0&&performance.now()<quietUntil){e.preventDefault();e.stopImmediatePropagation()}
    }
    popup.addEventListener('click',ignoreRepeat,true);
    popup.addEventListener('click',e=>e.stopPropagation());
    function closed(){
      quietUntil=performance.now()+300;
      owner.addEventListener('click',ignoreRepeat,true);
      setTimeout(()=>owner.removeEventListener('click',ignoreRepeat,true),320);
      for(const [node,y,x] of scroll){node.scrollTop=y;node.scrollLeft=x}
    }
    function jump(depth,...up){
      if(!popup.open||depth<0||depth>=trail.length)return;
      trail.length=depth+1;
      trail.push(...up);
      render();
    }
    function announce(message){
      title.setAttribute('aria-label','家系図　'+message);
      content.scrollTop=0;
      if(popup.open){
        quietUntil=performance.now()+210;
        title.focus({preventScroll:true});
      }
    }

    function card(m,kind,relation,go){
      if(!m)return el('div','ln-missing ln-'+kind,'記録なし');
      const {name,def,alias,starter}=person(m),hero=kind==='hero',grand=kind==='grand';
      const box=hero?el('section','ln-card ln-hero'):control('ln-card ln-'+kind,'',go);
      const further=!hero&&parents(m).some(Boolean);
      const lv=def&&valid(m.lv)?'Lv.'+m.lv:'';
      const plus=def&&Number.isSafeInteger(m.plus)&&m.plus>=0?'＋'+m.plus:'';
      const label=el('span','ln-name',name),info=el('span','ln-info');
      if(relation&&!grand)box.append(el('span','ln-role',relation));
      if(further){
        const arrow=el('span','ln-up','▲');arrow.setAttribute('aria-hidden','true');box.append(arrow);
      }
      const art=el('span','ln-art');
      const img=def&&MonsterArt.image(m.species,m.uid,story);
      const unavailable=()=>art.replaceChildren(el('span','ln-placeholder','◇'));
      if(img){img.alt='';img.addEventListener('error',unavailable,{once:true});art.append(img)}
      else unavailable();
      box.append(art);
      if(starter){
        box.classList.add('ln-starter');
        info.append(el('span','ln-first','はじまりの仲間'));
      }
      info.append(label);
      if(hero&&alias)info.append(el('span','ln-species',def.name));
      if(def){
        const line=el('span','ln-stats');
        if(lv&&!grand)line.append(el('span','',lv));
        if(plus)line.append(el('b','',plus));
        info.append(line);
        if(hero)info.append(el('span','ln-meta','#'+m.uid+'　'+RANKS[def.rank]+'ランク　'+SIZES[def.size]+'サイズ'));
      }else if(!m.species)info.append(el('span','ln-species','個体番号のみ'));
      box.append(info);
      if(!hero){
        const desc=[relation,name,def&&'#'+m.uid,lv,plus,starter&&'はじまりの仲間',further&&'親の記録あり'].filter(Boolean).join('　');
        box.title=desc;box.setAttribute('aria-label',desc);
      }
      return box;
    }
    function join(mon,pair){
      const track=el('div','ln-join');
      if(!pair.some(Boolean))return track;
      pair.forEach((p,i)=>{if(p)track.append(el('i',i?'ln-right':'ln-left'))});
      track.append(el('i','ln-stem'));
      const route=BreedingWorkshop.recordedRoute(birth(mon));
      if(route)track.append(el('span','ln-route',route));
      return track;
    }
    let lit=[];
    function light(button,arms){
      if(button.tagName!=='BUTTON')return;
      const lines=arms.flatMap(([track,i])=>[track.querySelector(i?'.ln-right':'.ln-left'),track.querySelector('.ln-stem')]).filter(Boolean);
      function toggle(on){
        if(!on&&lit!==lines)return;
        for(const part of lit)part.classList.remove('ln-lit');
        lit=on?lines:[];
        for(const part of lit)part.classList.add('ln-lit');
      }
      for(const type of ['pointerenter','pointerdown','focus'])button.addEventListener(type,()=>toggle(true));
      for(const type of ['pointerleave','pointercancel','blur'])button.addEventListener(type,()=>toggle(false));
    }
    function tree(m){
      lit=[];
      const pair=parents(m),plot=el('div','ln-chart');
      if(!pair.some(Boolean)){
        plot.append(card(m,'hero'),el('div','ln-end','親の記録なし'));
        return plot;
      }
      const grandparents=pair.map(p=>p?parents(p):[null,null]);
      const lower=join(m,pair);
      if(grandparents.some(side=>side.some(Boolean))){
        const upper=pair.map((p,i)=>join(p,grandparents[i]));
        grandparents.forEach((side,i)=>{
          if(!side.some(Boolean)){
            plot.append(el('div','ln-gap','記録なし'));return;
          }
          const branch=el('div','ln-branch');
          side.forEach((ancestor,j)=>{
            const node=card(ancestor,'grand','親'+(i?'B':'A')+'の親'+(j?'B':'A'),
              ()=>jump(trail.length-1,pair[i],ancestor));
            light(node,[[upper[i],j],[lower,i]]);branch.append(node);
          });
          plot.append(branch);
        });
        plot.append(...upper);
      }
      pair.forEach((p,i)=>{
        const node=card(p,'parent',i?'親B':'親A',()=>jump(trail.length-1,p));
        light(node,[[lower,i]]);plot.append(node);
      });
      plot.append(lower,card(m,'hero'));
      return plot;
    }

    function pathButton(i,cls){
      const m=trail[i],name=person(m).name;
      const step=control(cls,'',()=>jump(i));
      const label=i===0?'起点':i===trail.length-2?'1世代戻る':i+'世代前';
      step.append(el('small','',label),el('span','',name));
      step.setAttribute('aria-label',label+'　'+name+'へ戻る');
      return step;
    }
    function historyPage(start){
      const last=trail.length-1,limit=6;
      const panel=el('nav','ln-history');
      panel.append(control('ln-return','家系図に戻る',render));
      for(let i=start;i<Math.min(last,start+limit);i++)panel.append(pathButton(i,'ln-entry'));
      const pages=el('div','ln-pages');
      if(start>0)pages.append(control('','起点側へ',()=>historyPage(Math.max(0,start-limit))));
      if(start+limit<last)pages.append(control('','祖先側へ',()=>historyPage(start+limit)));
      panel.append(pages);
      content.replaceChildren(panel);announce('たどった道');
    }
    function render(){
      const depth=trail.length-1,m=trail[depth],initial=person(origin).name;
      previous.disabled=reset.disabled=!depth;
      generation.textContent=depth+'世代前';
      const graph=tree(m);
      const path=el('nav','ln-path');
      path.setAttribute('aria-label','たどった道');
      if(depth){
        path.append(pathButton(0,'ln-crumb'));
        if(depth>2){
          const more=control('ln-more','…',()=>historyPage(0));
          more.setAttribute('aria-label','たどった道をすべて見る');path.append(more);
        }
        if(depth>1)path.append(pathButton(depth-1,'ln-crumb'));
      }
      const hint=el('div','ln-caption',depth?initial+' から '+depth+'世代前':
        graph.querySelector('button')?'親や祖父母を選ぶと、その先をたどれます':'ここが起点です');
      content.replaceChildren(graph,hint);
      if(depth)content.append(path);
      announce(person(m).name+'　'+generation.textContent);
    }
    render();
    const dismiss=WhistleRoster.workshopDialog(trigger,popup,null,closed);
  }
  function button(story,m){
    const b=control('ln-open','家系図',trigger=>open(trigger,story,m));
    b.setAttribute('aria-haspopup','dialog');
    return b;
  }
  return Object.freeze({button});
})();
