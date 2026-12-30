// Rank and recipe lookup depends on species. Eligibility and inheritance always use individual UIDs.
window.Recommendations = (() => {
  'use strict';
  const {SPECIES,RANKS,SIZES,RECIPES}=BattleData;
  const textIndex=s=>s.normalize('NFKC').toLocaleLowerCase('ja').trim()
    .replace(/[ぁ-ゖ]/g,k=>String.fromCharCode(k.charCodeAt(0)+96));
  const names=new Map(Object.values(SPECIES).map(s=>[s.id,textIndex(s.name)]));
  const pairKey=(a,b)=>a<b?a+':'+b:b+':'+a;
  const specials=new Map(RECIPES.map(([a,b,c])=>[pairKey(a,b),c]));
  const sum=arr=>arr.reduce((a,b)=>a+b,0);
  const pause=()=>new Promise(done=>setTimeout(done,0));
  const eligible=mon=>mon.lv>=10 && !mon.breedProtected;
  function signature(story) {
    return JSON.stringify([story.observationClaims,story.nextUid,story.party,story.roster.map(m=>[m.uid,m.species,m.lv,m.plus,
      m.breedProtected,m.nickname,m.birth,m.seedStats,m.plusGrowthFrom]),story.owned,story.observed,
      story.breedingHistory?.length,story.recipeClues,story.discoveredSpecialRecipes]);
  }

  // An unknown outcome never contributes to a named filter, rank, image, or sort key.
  // All unrevealed special results share one unnamed entry; its pairs keep their own targets.
  async function scan(story,state,active=()=>true) {
    const status=MonsterStatus.read(story),party=new Set(story.party);
    const query=textIndex(state.query),bySpecies=new Map(),entries=new Map(),pool=[];
    const selected=state.target,comparing=selected!==null,blocks=[];
    for(const mon of story.roster){
      if(!eligible(mon) || (!state.party && party.has(mon.uid)))continue;
      const id=mon.species;
      let group=bySpecies.get(id);
      if(!group)bySpecies.set(id,group={id,all:[],miss:0,fixed:null,body:state.bodies?Breeding.bodyOf(mon):null});
      const match=!query || names.get(id).includes(query) || textIndex(mon.nickname||'').includes(query)
        || ('#'+mon.uid)===query;
      const index=pool.push({mon,match})-1;
      group.all.push(index);
      if(!match)group.miss++;
      if(mon.uid===state.fixed)group.fixed=index;
    }
    const groups=[...bySpecies.values()];
    const matchesChild=id=>!comparing && names.get(id).includes(query);
    const hits=query?new Set([...names.keys()].filter(matchesChild)):null;
    const childAllowed=id=>!state.rank || (id && RANKS[SPECIES[id].rank]===state.rank);
    let ticks=0,clock=performance.now();
    const yieldDue=()=>!(++ticks%512) && performance.now()-clock>=8;
    let x,y,total,miss;
    function count(id,special=false){
      if(comparing && id!==selected)return;
      if(!childAllowed(id) || (state.rare && !special && SPECIES[id].scout))return;
      const all=!hits || hits.has(id);
      const n=total-(all?0:miss);
      if(!n)return;
      if(comparing){
        blocks.push({x,y,all});
      }else{
        let row=entries.get(id);
        if(!row)entries.set(id,row={id,count:0,unowned:!id || !status(id).joined,special:false});
        row.count+=n;
        row.special||=special;
      }
    }
    for(let i=0;i<groups.length;i++){
      x=groups[i];
      for(let j=i;j<groups.length;j++){
        y=groups[j];
        if(yieldDue()){
          await pause();if(!active())return null;
          clock=performance.now();
        }
        if(state.fixed){
          if(x.fixed===null && y.fixed===null)continue;
          const pinned=x.fixed===null?y:x,other=pinned===x?y:x;
          total=other.all.length-(x===y?1:0);
          miss=pool[pinned.fixed].match?0:other.miss-(x===y?1:0);
        }else if(x===y){
          total=x.all.length*(x.all.length-1)/2;
          miss=x.miss*(x.miss-1)/2;
        }else{
          total=x.all.length*y.all.length;
          miss=x.miss*y.miss;
        }
        if(!total || (hits && !hits.size && total===miss))continue;
        const a=pool[x.all[0]].mon,b=pool[y.all[x===y?1:0]].mon;
        const {first,second}=BreedingRanks.resolve(a,b);
        const child=specials.get(pairKey(x.id,y.id));
        const known=child!=null && BattleData.recipeAllowed(story,child) && status(child).joined && !BreedingGuide.concealed(story,child)
          && BreedingGuide.knowsSpecial(story,x.id,y.id,child);
        count(first,known && first===child);
        if(second!==first)count(second,known && second===child);
        const ordinary=id=>id===first || id===second;
        if(x.body!=null && !ordinary(x.body))count(x.body,known && x.body===child);
        if(y.body!=null && y.body!==x.body && !ordinary(y.body))count(y.body,known && y.body===child);
        if(child!=null && BattleData.recipeAllowed(story,child) && !ordinary(child) && child!==x.body && child!==y.body)count(known?child:0,true);
      }
    }
    if(!comparing){
      const rows=[...entries.values()].sort((a,b)=>
        (state.rare && Number(b.unowned)-Number(a.unowned)) ||
        (state.rare?1:-1)*(Number(!b.id)-Number(!a.id)) ||
        (SPECIES[b.id]?.rank??0)-(SPECIES[a.id]?.rank??0) || a.id-b.id);
      return {count:rows.length,at:i=>rows[i]};
    }
    // Expand only the chosen child. Store two local indices per pair in a single number.
    // Buckets avoid a large synchronous comparison sort on near-identical rosters.
    const buckets=new Map(),n=pool.length;
    const stats=i=>pool[i].stats??=Companions.inheritedStats(pool[i].mon);
    const predict=(i,j)=>Breeding.offspringStats(pool[i].mon,pool[j].mon,stats(i),stats(j));
    let length=0;
    for(const {x,y,all} of blocks){
      const left=state.fixed && x.fixed!==null?[x.fixed]:x.all;
      const right=state.fixed && y!==x && y.fixed!==null?[y.fixed]:y.all;
      for(const i of left)for(const j of right){
        if(yieldDue()){
          await pause();if(!active())return null;
          clock=performance.now();
        }
        if(i===j || (!state.fixed && x===y && i>j) || (!all && !pool[i].match && !pool[j].match))continue;
        const a=pool[i].mon,b=pool[j].mon;
        const value=state.sort==='level'?a.lv+b.lv:state.sort==='child'?-predict(i,j).plus:
          state.sort==='birth'?-sum(predict(i,j).birth):a.plus+b.plus;
        let bucket=buckets.get(value);
        if(!bucket)buckets.set(value,bucket=[]);
        bucket.push(b.uid===state.fixed?j*n+i:i*n+j);
        length++;
      }
    }
    const ordered=new Uint32Array(length);
    let offset=0;
    for(const key of [...buckets.keys()].sort((a,b)=>a-b)){
      const items=buckets.get(key);
      ordered.set(items,offset);offset+=items.length;
    }
    return {count:length,at:k=>{
      const i=Math.floor(ordered[k]/n),j=ordered[k]%n;
      const a=pool[i].mon,b=pool[j].mon;
      const id=selected || specials.get(pairKey(a.species,b.species));
      const card=Breeding.pairOptions(a,b,story).cards.find(c=>c.id===id);
      return {a,b,id,card,...predict(i,j)};
    }};
  }

  function el(tag,css,text){
    const node=document.createElement(tag);
    if(css)node.className=css;
    if(text!=null)node.textContent=text;
    return node;
  }
  function button(css,text,fn){
    const b=el('button',css,text);b.type='button';b.onclick=fn;return b;
  }
  function restoreList(state,listState,direct=false){
    // Direct return uses the original child filters. Pair order is set on the parent screen.
    const keep=direct?{sort:state.sort}:{sort:state.sort,fixed:state.fixed,party:state.party,bodies:state.bodies};
    Object.assign(state,listState,keep,{target:null});
  }
  function open(story,{show,image,parents,back,apply,memo={}}){
    const state=memo.state??={query:'',rank:'',fixed:0,party:false,bodies:false,rare:false,target:null,sort:'plus'};
    let childPage=memo.childPage||0,generation=0,listState=memo.listState;
    const name=m=>m.nickname||SPECIES[m.species].name;
    const focus=node=>node?.focus({preventScroll:true});
    function chooseFixed(){
      const picker=memo.picker??={uid:state.fixed||parents.find(Boolean)};
      const stamp=signature(story);
      const cancel=()=>view('rc-fixed');
      function draw(){
        const panel=el('section','ep-sheet rc-picker');
        const select=m=>{
          if(!panel.isConnected)return;
          picker.uid=m.uid;draw();
        };
        const details=m=>WhistleRoster.details(story,m,draw,show,picker);
        const board=WhistleRoster.board(story,picker,{parents:[picker.uid||0,0],show,redraw:draw,onPick:select,
          onDetail:m=>{picker.uid=m.uid;details(m)}});
        const m=story.roster.find(row=>row.uid===picker.uid);
        const issue=!m?'一覧から親を選んでください。':m.breedProtected?'配合保護中です。預かり所で解除できます。':
          m.lv<10?'Lv.10以上で選べます。':!state.party&&story.party.includes(m.uid)?
            '出撃中です。戻って「出撃中も含める」を選んでください。':'この仲間を親Aに固定して、組み合わせを探します。';
        const allowed=m&&eligible(m)&&(state.party||!story.party.includes(m.uid));
        const person=el('div','ep-plate rc-person');
        if(m)person.append(Individual.card(m,story,image));
        else person.append(el('strong','','親A　未選択'));
        const note=el('div','ep-plate rc-advice');
        note.id='rc-advice';note.setAttribute('role','status');
        note.append(el('strong','',issue),el('span','','対象　'+(state.party?'出撃中と控え':'控えのみ')+' ・ Lv.10以上 ・ 配合保護なし'));
        panel.append(board,person,note);
        show('breed-parent-picker','片親を固定',panel,[
          {id:'rc-cancel',label:'戻る',stay:true,run:cancel},
          {id:'rc-detail',label:'詳細',stay:true,run:()=>details(m)},
          {id:'rc-accept',label:'片親に固定',stay:true,primary:true,run:()=>{
            if(!allowed||!panel.isConnected)return;
            if(stamp!==signature(story)||!story.roster.includes(m))return cancel();
            state.fixed=m.uid;memo.pairPage=childPage=0;view('rc-fixed');
          }}
        ],cancel);
        const accept=document.getElementById('rc-accept');
        accept.disabled=!allowed;accept.setAttribute('aria-describedby','rc-advice');
        document.getElementById('rc-detail').disabled=!m;
        focus(panel.querySelector('.ep-card[aria-pressed=true]')||panel.querySelector('.ep-card')||panel.querySelector('.ep-filter'));
      }
      draw();
    }

    function view(focusId){
      const body=el('div','ep-view rc-page'),pairs=state.target!==null;
      const leave=()=>{
        generation++;
        if(!pairs){memo.childPage=page;back();return;}
        restoreList(state,listState);view('rc-return');
      };
      const stamp=signature(story);
      const fresh=()=>{
        if(!body.isConnected)return false;
        if(stamp===signature(story))return true;
        state.fixed=0;state.target=null;childPage=0;view();return false;
      };
      function identity(id){
        const def=SPECIES[id],label=el('span','rc-who');
        if(!id)label.append(el('span','rc-mystery','？'));
        else {
          const img=image(id);img.alt='';img.draggable=false;label.append(img);
        }
        const copy=el('span','rc-copy');
        copy.append(el('strong','',def?.name??'？？？？'),el('small','',def?
          RANKS[def.rank]+'ランク　'+SIZES[def.size]+' '+def.size+'枠':'特殊配合が成立'));
        label.append(copy);
        return label;
      }
      const heading=el('div','ep-tabs rc-heading'),tabs=[];
      if(pairs)heading.append(identity(state.target));
      else for(const [rare,title] of [[false,'ランク順'],[true,'珍しい配合']]){
        const tab=button('rc-tab',title,()=>{
          if(rare===state.rare)return;
          state.rare=rare;refresh();
        });
        tabs.push(tab);heading.append(tab);
      }
      const tools=el('div','rc-tools');
      function select(label,id,options,field){
        const node=el('select','ep-select');node.id=id;node.dataset.r42='1';node.setAttribute('aria-label',label);
        for(const [value,text] of options)node.add(new Option(text,value));
        node.value=String(state[field]);
        node.onchange=()=>{state[field]=node.value;refresh();};
        return node;
      }
      const query=el('input','ep-input');query.type='search';query.id='breed-recommend-query';
      query.placeholder=pairs?'親名、#番号':'親・子の名前、#番号';
      query.setAttribute('aria-label',query.placeholder);query.value=state.query;
      let composing=false;
      query.addEventListener('compositionstart',()=>{composing=true});
      query.oninput=e=>{if(!e.isComposing&&!composing)search()};
      query.addEventListener('compositionend',()=>{composing=false;search()});
      query.onkeydown=e=>{
        if(composing||e.isComposing||e.keyCode===229){e.stopPropagation();return}
        if(e.key==='Enter'){e.preventDefault();query.blur();search()}
      };
      function search(){
        if(state.query===query.value)return;
        state.query=query.value;refresh(110);
      }
      const order=select('親の並べ替え','rc-order',[
        ['plus','親の＋合計が低い'],['level','親のLv合計が低い'],['child','子の＋が高い'],['birth','初期能力計が高い']
      ],'sort');
      const rank=select('子のランク','breed-recommend-rank',[['','全ランク'],...RANKS.slice().reverse().map(r=>[r,r+'ランク'])],'rank');
      tools.append(query,pairs?order:rank);
      const options=el('div','rc-options');
      for(const [key,name] of [['party','出撃中も含める'],['bodies','素体も含める']]){
        const check=el('input');check.type='checkbox';check.id='rc-'+key;check.checked=state[key];
        const label=el('label');label.append(check,name);options.append(label);
        check.onchange=()=>{state[key]=check.checked;refresh();};
      }
      const available=story.roster.filter(eligible);
      const pin=el('div','rc-pin'),fixed=button('','片親を固定',()=>{
        if(!fresh())return;
        remember();generation++;chooseFixed();
      });
      fixed.id='rc-fixed';
      const unpin=button('','固定解除',()=>{state.fixed=0;refresh()});
      function reset(){
        Object.assign(state,{query:'',rank:'',party:false,bodies:false,rare:false,target:null,fixed:0,sort:'plus'});
        delete memo.picker;memo.pairPage=childPage=0;view();
      }
      function fillParents(){
        const m=available.find(m=>m.uid===state.fixed&&(state.party||!story.party.includes(m.uid)));
        if(!m&&state.fixed){state.fixed=0;hint.textContent='対象が条件外のため固定を解除しました。'}
        fixed.textContent=m?'固定 '+name(m)+' #'+m.uid:'片親を固定';
        unpin.disabled=!m;
      }
      pin.append(fixed,unpin);
      function remember(){
        if(pairs)memo.pairPage=page;
        else childPage=page;
        Object.assign(memo,{childPage,listState});
      }
      const hint=el('p','rc-hint');
      const notice=el('p','rc-notice');notice.setAttribute('role','status');
      const list=el('div',pairs?'rc-pairs':'rc-results');
      let page=pairs?(memo.pairPage||0):childPage,rows,timer;
      const limit=pairs?2:4;
      const nav=el('nav','rc-pages');
      const move=(symbol,title,dest)=>{
        const b=button('',symbol,()=>go(dest()));
        b.setAttribute('aria-label',title);return b;
      };
      const first=move('«','先頭のページ',()=>0),prev=move('‹','前のページ',()=>page-1);
      const next=move('›','次のページ',()=>page+1),last=move('»','最後のページ',()=>pages()-1);
      const pages=()=>Math.max(1,Math.ceil(rows.count/limit));
      const count=el('input');count.inputMode='numeric';count.setAttribute('aria-label','ページ番号');
      const end=el('span');
      function jump(){
        if(!rows)return;
        const n=Number(count.value.normalize('NFKC'));
        if(Number.isInteger(n)&&n>0&&n<=pages())go(n-1);
        else count.value=page+1;
      }
      count.onfocus=()=>count.select();
      count.onchange=jump;
      count.onkeydown=e=>{
        if(e.isComposing||e.keyCode===229){e.stopPropagation();return}
        if(e.key==='Enter'){e.preventDefault();jump();count.blur()}
      };
      nav.append(first,prev,count,end,next,last);
      body.append(tools,heading,options,pin,hint,notice,list,nav);
      show('breed-recommendations',pairs?'親の組み合わせ':'おすすめ配合',body,[
        {id:'breed-recommend-back',label:pairs?'子の一覧へ戻る':'工房へ戻る',stay:true,run:leave},
        {id:'rc-reset',label:'条件を全解除',stay:true,run:reset}
      ],leave);
      if(focusId==='rc-fixed')focus(fixed);
      function childRow(row){
        const card=button('rc-child',null,()=>{
          if(!fresh())return;
          childPage=page;memo.childId=row.id;
          memo.pairPage=0;listState={...state};
          if(names.get(row.id)?.includes(textIndex(state.query)))state.query='';
          state.target=row.id;view();
        });
        if(memo.childId===row.id)card.classList.add('rc-recent');
        const num=el('span','rc-number');
        num.append(el('strong','',row.count+'組'),el('small','',row.unowned?'未入手':'入手済み'));
        card.append(identity(row.id),num);
        return card;
      }
      function pairRow({a,b,id,card,plus,birth}){
        const box=button('rc-pair',null,()=>{
          if(!fresh())return;
          const current=Breeding.allCandidates(story,a.uid,b.uid)?.cards.find(c=>c.id===id);
          if(!current)return;
          generation++;
          remember();apply(a.uid,b.uid,id,current.body);
        });
        const routes=[];
        if(card.tags.includes('rank1'))routes.push('位階①');
        if(card.tags.includes('rank2'))routes.push('位階②');
        for(const side of card.bodySides)routes.push('親'+side+'素体');
        if(card.tags.includes('special')&&(!state.target||BreedingGuide.knowsSpecial(story,a.species,b.species,id)))routes.push('特殊配合');
        const pair=el('span','rc-parents');
        for(const m of [a,b]){
          const def=SPECIES[m.species],parent=el('span','rc-parent');
          const img=image(m.species,m.uid);img.alt='';img.draggable=false;
          parent.append(img,el('strong','',name(m)),el('span','','#'+m.uid+'　Lv.'+m.lv+' ＋'+m.plus),
            el('small','',RANKS[def.rank]+'・'+SIZES[def.size]+'　'+(story.party.includes(m.uid)?'出撃':'控え')+(m.favorite?' ♥':'')));
          pair.append(parent);
        }
        const footer=el('span','rc-foot');
        footer.append(el('span','',routes.join('・')),el('strong','','子 ＋'+plus),el('span','','初期能力計 '+sum(birth)));
        box.append(pair,footer,el('span','rc-birth',birth.map((x,i)=>['HP','MP','攻','守','速','賢'][i]+x).join('　')));
        return box;
      }
      function draw(){
        const total=pages();
        page=Math.min(total-1,Math.max(0,page));
        nav.hidden=false;count.value=page+1;end.textContent='/ '+total;
        first.disabled=prev.disabled=page===0;last.disabled=next.disabled=page+1===total;
        count.disabled=total===1;
        const cards=[];
        for(let i=page*limit;i<Math.min((page+1)*limit,rows.count);i++)cards.push((pairs?pairRow:childRow)(rows.at(i)));
        list.replaceChildren(...cards);
        notice.textContent=(state.party?'出撃中・控え':'控え同士')+'　'+(rows.count?
          (pairs?'親 '+rows.count+'組':'候補 '+rows.count+'件'):'条件に合う組み合わせなし');
        if(focusId==='rc-return')focus(list.querySelector('.rc-recent')||list.firstElementChild);
        focusId=null;
      }
      function go(index){
        if(!rows||!fresh()||index===page)return;
        page=index;draw();
        if(!body.contains(document.activeElement))focus(count);
      }
      // Capture on the card so a tap still activates it. A swipe never
      // follows through as a choice on either side of a page turn.
      let start=null,moved=false;
      list.onpointerdown=e=>{
        if(!e.isPrimary||e.button!==0)return;
        const card=e.target.closest('button');
        if(!card)return;
        card.setPointerCapture(e.pointerId);
        start={x:e.clientX,y:e.clientY,id:e.pointerId};moved=false;
      };
      list.onpointercancel=()=>{start=null};
      list.onpointerup=e=>{
        if(!start||start.id!==e.pointerId)return;
        const dx=e.clientX-start.x,dy=e.clientY-start.y;
        moved=Math.hypot(dx,dy)>12;start=null;
        if(Math.abs(dx)>30&&Math.abs(dx)>1.25*Math.abs(dy))go(page+(dx<0?1:-1));
      };
      list.addEventListener('click',e=>{
        if(moved&&e.detail){e.preventDefault();e.stopImmediatePropagation();moved=false}
      },true);
      body.onkeydown=e=>{
        if(!rows||e.isComposing||e.target.matches('input,select')||!['ArrowLeft','ArrowRight'].includes(e.key))return;
        e.preventDefault();go(page+(e.key==='ArrowLeft'?-1:1));
      };
      function refresh(delay=0,initial=false){
        if(!initial){page=0;if(!pairs)childPage=0;}
        tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(Number(state.rare)===i)));
        hint.textContent=pairs?'初期能力計は継承した6能力の合計（補正前）。':
          state.rare?'特殊・勧誘不可種を未入手優先で表示。':'親はLv.10以上で配合保護のない仲間です。';
        fillParents();
        const run=++generation,active=()=>run===generation && body.isConnected;
        clearTimeout(timer);rows=null;list.replaceChildren();nav.hidden=true;notice.textContent='組み合わせを確認中…';
        timer=setTimeout(async()=>{
          if(!active())return;
          const result=await scan(story,{...state},active);
          if(!result || !active() || !fresh())return;
          rows=result;draw();
        },delay);
      }
      refresh(0,true);
    }
    view();
  }
  return Object.freeze({open,restoreList});
})();
