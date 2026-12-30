// Adventure menu only. Inspecting a weapon never mutates a member.
// The keeper's confirmation and the existing economy transaction own all writes.
window.WhistleEquipment=(()=>{
  'use strict';
  const {el,button}=RUI;
  const {SPECIES,WEAPONS}=BattleData;
  const attrs={hp:'HP',mp:'MP',atk:'攻撃',def:'守備',spd:'素早さ',wis:'賢さ'};
  const name=m=>m.nickname||SPECIES[m.species].name;
  const weapon=m=>WEAPONS[m.weapon]?.name||'装備なし';
  const who=m=>name(m)+' #'+m.uid;
  const byId=id=>document.getElementById(id);
  const step=(id,label,run,primary=false)=>({id,label,run,stay:true,primary});
  const focus=node=>node?.focus({preventScroll:true});
  function icon(id){
    const src=TownEconomy.weaponImage(id);
    if(!src)return el('span','⚔','eq-icon');
    const img=el('img',null,'eq-icon');
    img.src=src;img.alt='';img.draggable=false;
    return img;
  }
  function numbers(mon,row){
    const base=Companions.battleStats(mon);
    const grid=el('div',null,'eq-values');
    for(const [key,label] of Object.entries(attrs)){
      const cell=el('div'),delta=row?.equipped?null:row?.deltas.find(d=>d.key===key);
      const bonus=row?.equipped?row.stats[key]:delta?.delta;
      cell.append(el('span',label),el('b',delta?.after??base[key]));
      if(bonus){
        const sign=bonus>0?'＋':'−';
        cell.append(el('strong',sign+Math.abs(bonus),bonus>0?'ep-up':'ep-down'));
        if(delta)cell.setAttribute('aria-label',label+' '+delta.before+' → '+delta.after);
      }
      grid.append(cell);
    }
    return grid;
  }
  function open(story,{show,back,image,readOnly,confirmGear,live}){
    const picker={};
    const face=uid=>'[data-gear-member="'+uid+'"]';
    const state={query:'',free:false,page:0,id:null,owner:null};
    let uid;
    const countPerPage=()=>innerHeight<340?4:innerHeight<=525&&innerWidth>=550?6:
      innerHeight<=650?4:innerHeight>=865?8:6;
    function roster(){
      const body=el('div',null,'ep-view rk-home eq-roster');
      const close=()=>draw('#gearRoster');
      function choose(m){
        if(!live(body)||!m||!story.roster.includes(m)||!picker.rows.includes(m))return;
        uid=picker.uid=m.uid;
        draw(story.party.includes(uid)?face(uid):'#gearRoster');
      }
      const board=WhistleRoster.board(story,picker,{show,equipment:true,redraw:roster,
        onPick:m=>{
          if(!live(body))return;
          picker.uid=m.uid;
          roster();
          focus(document.querySelector('.eq-roster [data-member="'+m.uid+'"]'));
        },onDetail:choose,onPage:refresh});
      const card=el('section',null,'ep-plate eq-selected');
      card.setAttribute('aria-live','polite');
      function current(){return picker.rows.find(m=>m.uid===picker.uid)}
      function refresh(){
        const m=current();
        byId('gearPick').disabled=byId('gearDetail').disabled=!m;
        card.hidden=!m;
        if(!m)return;
        const head=el('div',null,'eq-row');
        head.append(el('strong',who(m)),el('span','Lv.'+m.lv+'　'+(story.party.includes(m.uid)?'出撃中':'控え')));
        const held=el('div',null,'eq-row');
        const def=SPECIES[m.species];
        held.append(el('span',def.family+'　'+BattleData.ELEMENTS[def.element].name+'属性'),el('b',weapon(m)));
        card.replaceChildren(head,held,numbers(m));
      }
      function details(){
        const m=current();
        if(!live(body)||!m)return;
        const panel=el('div',null,'ep-view rk-details eq-detail');
        const identity=el('div',null,'ep-plate ep-identity');
        identity.append(image(m.species,m.uid),el('strong',who(m)+'　Lv.'+m.lv));
        const history=story.breedingHistory?.find(h=>h.child?.uid===m.uid);
        const parents=history?.parents.map(x=>SPECIES[x.species]?.name)||m.parents?.map(n=>'#'+n);
        const def=SPECIES[m.species];
        const resistance=BattleData.ELEMENTS[def.resistance]?.name||'標準';
        const note=el('div','耐性　'+resistance+'　　両親　'+(parents?.join(' × ')||'記録なし'),'eq-lineage');
        panel.append(identity,WhistleRoster.stats(story,m,picker),note);
        show('equipment-profile','仲間の詳細',panel,[step('townBack','戻る',roster),
          step('gearPick','武器を選ぶ',()=>{if(live(panel)){uid=m.uid;draw('#gearRoster')}},true)],roster);
      }
      body.append(board,card);
      show('equipment-roster','装備する仲間',body,[step('townBack','戻る',close),step('gearDetail','詳細',details),
        step('gearPick','武器を選ぶ',()=>choose(current()),true)],close);
      refresh();
      focus(board.querySelector('[aria-pressed=true][data-member]')||board.querySelector('.ep-filter'));
    }

    function draw(target,notice='',success=false){
      const party=Companions.activeParty(story),pool=readOnly?party:story.roster;
      const m=pool.find(x=>x.uid===uid)||party[0]||pool[0];
      const body=el('div',null,'ep-view eq-view');
      const goBack=()=>{if(live(body))back()};
      const actions=back?[step('townBack','戻る',goBack)]:[{id:'townBack',label:'閉じる'}];
      if(!m){
        body.append(el('p',readOnly?'出撃中の仲間がいません。':'装備する仲間がいません。','ep-plate eq-message'));
        show('town-equipment','装備',body,actions,back);
        return;
      }
      uid=m.uid;
      body.dataset.townGearOwner=uid;
      const active=party.includes(m),reserve=pool.length-party.length;
      const {rows}=TownEconomy.gear(story,uid);
      const current=rows.find(row=>row.equipped);
      const info=el('section',null,'eq-top');
      const canAct=()=>live(body)&&!body.querySelector('dialog[open]');
      if(party.length>1||reserve){
        const nav=el('nav',null,'eq-team');
        nav.setAttribute('aria-label','装備を見る仲間を選ぶ');
        for(const ally of party){
          const b=button('',()=>{
            if(!canAct()||ally===m)return;
            uid=ally.uid;state.owner=null;
            draw(face(uid));
          },'eq-face');
          b.dataset.gearMember=ally.uid;
          b.setAttribute('aria-pressed',String(ally===m));
          b.title=who(ally)+'　Lv.'+ally.lv+'　'+weapon(ally);
          b.setAttribute('aria-label',b.title);
          const duplicate=party.some(other=>other!==ally&&name(other)===name(ally));
          b.append(image(ally.species,ally.uid),el('span',duplicate?'#'+ally.uid:name(ally)));
          if(ally.weapon)b.append(icon(ally.weapon));
          nav.append(b);
        }
        if(reserve){
          const pick=button('',()=>{if(canAct())roster()},'eq-all');
          pick.id='gearRoster';pick.setAttribute('aria-pressed',String(!active));
          pick.append(el('b','控え'),el('small',reserve+'体 ›'));
          nav.append(pick);
        }
        info.append(nav);
      }
      const held=el('section',null,'ep-plate eq-held');
      const copy=el('div',null,'eq-owner');
      const line=el('div',null,'eq-row');
      line.append(el('strong',who(m)),el('span',(active?'':'控え　')+'Lv.'+m.lv+(m.hp?'':'　戦闘不能')));
      const equipped=el('div',null,'eq-weapon');
      if(current)equipped.append(icon(current.id));
      equipped.append(el('b',weapon(m)));
      if(current)equipped.append(el('small','評価 '+current.score));
      copy.append(line,equipped);
      held.append(copy);
      function confirm(trigger,id,from){
        if(!canAct()||readOnly||trigger.disabled)return;
        const plan=TownEconomy.gearPlan(story,m.uid,id,from);
        if(!plan.ok)return draw('#gearSearch',plan.message);
        confirmGear(trigger,plan,trigger.textContent,(msg,ok)=>{
          if(ok){state.id=null;state.owner=null}
          draw(ok?face(uid):'#gearSearch',msg,ok);
        });
      }
      if(current&&!readOnly){
        const remove=button('外す',()=>confirm(remove,null,null),'eq-remove');
        remove.id='gearRemove';remove.disabled=!current.enabled;
        remove.setAttribute('aria-haspopup','dialog');
        remove.setAttribute('aria-label',current.name+'を外す');
        held.append(remove);
      }
      info.append(held);body.append(info);
      const message=el('div',notice||rows[0]?.reason||'','eq-message');
      message.setAttribute('role','status');
      if(!readOnly&&!success&&message.textContent)info.append(message);
      const total=rows.reduce((n,r)=>n+r.count,0);
      if(readOnly||!rows.length){
        const sheet=el('div',null,'ep-plate eq-read');
        sheet.append(el('strong','現在の能力'),numbers(m));
        if(current)sheet.append(el('span',current.description));
        const detail=readOnly?'所持武器 '+total+'本　変更は街でできます。':'武器を持っていません。';
        sheet.append(el('span',detail,'eq-muted'));
        body.append(sheet);
        show('town-equipment',readOnly?'装備を確認':'装備',body,actions,back);
        focus(body.querySelector(target||face(uid))||byId('townBack'));
        return;
      }

      const rack=el('section',null,'eq-rack');
      const search=el('div',null,'eq-search');
      const input=RUI.search('武器・効果・装備者・#番号',state.query,value=>{
        state.query=value;reset();
      });
      input.id='gearSearch';input.enterKeyHint='search';input.autocomplete='off';
      input.addEventListener('keydown',e=>{
        e.stopPropagation();
        if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();input.blur()}
      });
      const only=button('未装備のみ',()=>{state.free=!state.free;reset()},'eq-only');
      only.id='gearFree';
      search.append(input,only);
      const list=el('div',null,'eq-list'),nav=el('div',null,'eq-pages'),preview=el('section',null,'ep-plate eq-preview');
      preview.setAttribute('aria-live','polite');
      const prev=button('‹ 前へ',()=>turn(-1)),count=el('span'),next=button('次へ ›',()=>turn(1));
      prev.id='gearPrev';next.id='gearNext';
      nav.append(prev,count,next);
      let items=[],owner=null,row,per=countPerPage();
      const index=rows.map(item=>({item,text:Individual.text([item.name,item.description,
        ...item.owners.map(x=>[who(x),SPECIES[x.species].name,'Lv.'+x.lv,story.party.includes(x.uid)?'出撃中':'控え'].join(' '))].join(' '))}));
      function reset(){
        state.id=null;state.owner=null;state.page=0;filter();
      }
      function filter(){
        only.setAttribute('aria-pressed',String(state.free));
        const query=Individual.text(state.query).trim();
        const words=query.split(/\s+/u);
        items=index.filter(({item,text})=>(!state.free||item.stock>0)&&
          words.every(w=>/^#\d+$/.test(w)?item.owners.some(x=>x.uid===Number(w.slice(1))):text.includes(w))).map(x=>x.item);
        const at=items.findIndex(x=>x.id===state.id);
        if(at>=0)state.page=Math.floor(at/per);
        paint();
      }
      function turn(delta){
        if(!canAct()||state.page+delta<0||(state.page+delta)*per>=items.length)return;
        state.page+=delta;
        state.id=null;state.owner=null;paint();
        const source=delta<0?prev:next;
        focus(source.disabled?(delta<0?next:prev):source);
      }
      function paint(){
        const pages=Math.max(1,Math.ceil(items.length/per));
        state.page=Math.max(0,Math.min(state.page,pages-1));
        const slice=items.slice(state.page*per,(state.page+1)*per);
        prev.disabled=state.page===0;next.disabled=state.page===pages-1;
        count.textContent=(state.page+1)+' / '+pages+'　'+items.length+'種';
        nav.hidden=pages===1;
        list.replaceChildren();
        for(const item of slice){
          const b=button('',()=>{
            if(!canAct()||!b.isConnected)return;
            state.id=item.id;state.owner=null;inspect();
          },'eq-item');
          b.dataset.townGear=item.id;
          const stock=item.equipped?'装備中':item.stock?'空き '+item.stock+' / '+item.count:'空きなし';
          const meta=el('small');
          meta.append(el('span',stock),el('span','評価 '+item.score));
          b.append(icon(item.id),el('strong',item.name),meta);list.append(b);
        }
        if(!slice.length){
          const undo=button('条件解除',()=>{state.query=input.value='';state.free=false;reset();focus(input)});
          list.append(el('span','該当する武器がありません。'),undo);
          list.classList.add('eq-empty');
        }else list.classList.remove('eq-empty');
        state.id=(slice.find(x=>x.id===state.id)||slice.find(x=>!x.equipped)||slice[0])?.id;
        inspect();
      }
      function inspect(){
        row=items.find(x=>x.id===state.id);
        for(const b of list.querySelectorAll('[data-town-gear]'))b.setAttribute('aria-pressed',String(b.dataset.townGear===state.id));
        const apply=byId('gearReview');
        apply.disabled=!row?.enabled||row.equipped;
        apply.textContent=!row?'装備する':row.equipped?'装備中':row.stock?'装備する':'付け替える';
        preview.replaceChildren();preview.hidden=!row;
        owner=null;
        if(!row)return;
        const header=el('div',null,'eq-row');
        header.append(el('strong',row.name),el('span',row.equipped?'現在の能力と装備補正':'装備後の能力'));
        preview.append(header,numbers(m,row));
        if(row.effect)preview.append(el('span',row.effect,'eq-effect'));
        if(row.owners.length){
          const donors=el('div',null,'eq-donors');
          const text=el('span');
          const owners=row.owners;
          const match=Individual.text(state.query).trim().split(/\s+/u).find(w=>/^#\d+$/.test(w));
          const want=state.owner??(match?Number(match.slice(1)):row.equipped?uid:null);
          let k=Math.max(0,owners.findIndex(a=>a.uid===want));
          function cycle(step){
            k=(k+step+owners.length)%owners.length;
            const x=owners[k];
            owner=x.uid;
            const caption=!row.stock&&!row.equipped?'外す相手':'装備者';
            text.replaceChildren(el('small',caption),el('b',who(x)),el('small',story.party.includes(x.uid)?'出撃':'控え'));
            text.title=SPECIES[x.species].name+'　Lv.'+x.lv;
            if(owners.length>1)text.append(el('small',(k+1)+'/'+owners.length));
          }
          donors.append(text);cycle(0);
          if(owners.length>1){
            for(const dir of [-1,1]){
              const change=button(dir<0?'‹':'›',()=>{cycle(dir);state.owner=owner});
              change.setAttribute('aria-label',dir<0?'前の装備者':'次の装備者');
              if(dir<0)donors.prepend(change);else donors.append(change);
            }
          }
          preview.append(donors);
        }
      }
      let touch;
      list.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true});
      list.addEventListener('touchend',e=>{
        if(!touch||!e.changedTouches.length)return;
        const x=e.changedTouches[0].clientX-touch.clientX,y=e.changedTouches[0].clientY-touch.clientY;
        touch=null;
        if(Math.abs(x)>38&&Math.abs(x)>1.5*Math.abs(y)){
          if(e.cancelable)e.preventDefault();
          turn(x<0?1:-1);
        }
      },{passive:false});
      rack.append(search,list,nav);
      body.append(rack,preview);
      actions.push(step('gearReview','装備する',()=>{
        if(row&&!row.equipped&&row.enabled)confirm(byId('gearReview'),row.id,row.stock?null:owner);
      },true));
      show('town-equipment','装備',body,actions,back);
      if(success)byId('dialogTitle').append(message);
      byId('gearReview').setAttribute('aria-haspopup','dialog');
      filter();
      focus(body.querySelector(target||face(uid))||body.querySelector('.eq-item[aria-pressed=true]')||input);
      const resize=new ResizeObserver(()=>{
        if(!body.isConnected){resize.disconnect();return}
        const size=countPerPage();
        if(per!==size){per=size;filter()}
      });
      resize.observe(body);
    }
    draw();
  }
  return Object.freeze({open});
})();
