window.FragmentUI = (() => {
  'use strict';

  const title='星脈の調律台';
  const pageSize=6;
  const orderNames={newest:'新しい順',created:'生成順',rank:'ランク順',name:'名前順',favorite:'お気に入り優先'};
  const collator=new Intl.Collator('ja',{numeric:true});
  const searchText=text=>text.normalize('NFKC').toLocaleLowerCase('ja')
    .replace(/[ぁ-ゖ]/g,letter=>String.fromCharCode(letter.charCodeAt(0)+0x60));
  const node=(tag,text,style)=>{
    const element=document.createElement(tag);
    if(text!=null)element.textContent=text;
    if(style)element.className=style;
    return element;
  };
  const page=()=>node('div',null,'jr-page fr-page');
  const rankName=rank=>BattleData.RANKS[rank] ?? '―';
  const pieceName=piece=>Fragments.TYPES.find(type=>type.id===piece.type).name+'の断片';
  const pointLabel=amount=>FragmentPoints.display(amount)+' pt';
  const rangeName=(min,max)=>min===max ? String(min) : min+'〜'+max;
  const tuningLabel=id=>'+ '+rangeName(...FragmentPoints.adjustment(id))+' pt';
  const footer=(goBack,label='戻る')=>({id:'fragmentBack',label,stay:true,run:goBack});
  const hint=text=>node('p',text,'fr-hint');
  const action=(text,run,style='fr-button')=>{
    const button=node('button',text,style);
    button.type='button';
    button.addEventListener('click',run);
    return button;
  };

  function stone(type) {
    const glyph=node('span',null,'fr-stone');
    glyph.dataset.fragmentType=type;
    glyph.setAttribute('aria-hidden','true');
    glyph.append(node('i'),node('b'));
    return glyph;
  }

  function open(story,{show,back,save,launch,eggs,image,routeStatus,canCommit=()=>true}) {
    if(!story || typeof show!=='function')return;
    const picked=[null,null];
    let tuning=null;
    let notice='';
    let busy=false;
    const picker={type:'',order:'points',page:0};
    const collection={query:'',rank:'',clear:'',favorite:false,sort:'newest',page:0,offset:0,focus:null,filters:false};
    const mayChange=()=>!busy&&canCommit()&&Fragments.unlocked(story);

    function go(id,title,body,previous){
      show(id,title,body,previous?[footer(previous)]:[],previous);
    }

    function setNotice(body) {
      if(!notice)return;
      const text=node('p',notice,'fr-notice');
      text.setAttribute('role','status');
      body.prepend(text);
      notice='';
    }

    function launchRoute(route) {
      if(!mayChange() || typeof launch!=='function' || !Fragments.find(story,route.id))return;
      busy=true;
      try {launch(route);}
      finally {busy=false;}
    }

    function enterButton(route,label,style) {
      const button=action(label,()=>launchRoute(route),style);
      const availability=routeStatus?.(route);
      button.dataset.fragmentEnter=route.id;
      button.setAttribute('aria-label',Fragments.chartNumber(route)+' '+Fragments.displayName(route)+'へ'+label);
      button.disabled=availability?.canEnter===false;
      return button;
    }

    function routeDetails(route,previous,intro=false) {
      const availability=routeStatus?.(route);
      DungeonDetail.open(story,{record:route,show,image,back:previous,enter:()=>launchRoute(route),
        canEnter:availability?.canEnter!==false,reason:availability?.reason,
        section:intro?'煌めく断片と森の断片で開く練習用の星脈。最奥のヌシを討伐すると自分の断片で探索先を作れるようになる。':''});
    }

    function collectionRoutes(routes){
      const terms=searchText(collection.query).trim().split(/\s+/).filter(Boolean);
      const matches=routes.filter(route=>{
        const materials=route.types.map(type=>Fragments.TYPES.find(row=>row.id===type).name);
        const title=searchText([Fragments.displayName(route),route.name,Fragments.chartNumber(route),...materials].join(' '));
        return terms.every(term=>title.includes(term)) &&
          (!collection.rank || String(route.rank)===collection.rank) &&
          (!collection.clear || route.claimed===(collection.clear==='cleared')) &&
          (!collection.favorite || Fragments.isFavorite(story,route.id));
      });
      const newest=(a,b)=>Fragments.chartIndex(b)-Fragments.chartIndex(a);
      const sorter={
        newest,created:(a,b)=>-newest(a,b),
        rank:(a,b)=>b.rank-a.rank,
        name:(a,b)=>collator.compare(Fragments.displayName(a),Fragments.displayName(b)),
        favorite:(a,b)=>Number(Fragments.isFavorite(story,b.id))-Number(Fragments.isFavorite(story,a.id)),
      }[collection.sort];
      return matches.sort((a,b)=>sorter(a,b) || newest(a,b));
    }

    function selectField(label,key,options,change){
      const field=node('label',null,'fr-filter-field');
      const input=node('select');
      input.dataset.fragmentFilter=key;
      for(const [value,text] of options){
        const option=node('option',text);
        option.value=value;
        input.append(option);
      }
      input.value=collection[key];
      input.onchange=()=>change(key,input.value);
      field.append(node('span',label),input);
      return field;
    }

    function saved(restore=false) {
      if(!Fragments.unlocked(story))return home();
      const body=page();
      body.classList.add('fr-collection');
      const routes=story.fragments?.routes ?? [];
      const toolbar=node('div',null,'fr-collection-tools');
      const search=node('input',null,'fr-collection-search');
      search.type='search';search.placeholder='名前・番号で探す';
      search.setAttribute('aria-label','星脈の名前・番号');
      search.dataset.fragmentSearch='';
      search.value=collection.query;
      search.addEventListener('input',event=>{if(!event.isComposing)change('query',search.value);});
      search.addEventListener('compositionend',()=>change('query',search.value));
      const filters=node('details',null,'fr-collection-filters');
      filters.open=collection.filters;
      filters.ontoggle=()=>{collection.filters=filters.open;};
      const filterStatus=node('summary',null);
      const controls=node('div',null,'fr-collection-fields');
      const names=BattleData.RANKS;
      controls.append(
        selectField('ランク','rank',[['','すべて'],...names.map((rank,i)=>[String(i),rank])],change),
        selectField('踏破','clear',[['','すべて'],['open','未踏破'],['cleared','踏破済み']],change),
        selectField('並び順','sort',Object.entries(orderNames),change)
      );
      filters.append(filterStatus,controls);
      const favorites=action('★のみ',()=>change('favorite',!collection.favorite),'fr-button fr-filter-favorite');
      favorites.dataset.fragmentFavoritesOnly='';
      favorites.setAttribute('aria-label','お気に入りのみ表示');
      toolbar.append(search,favorites,filters);
      const controlsRow=node('div',null,'fr-collection-navigation');
      const previous=action('‹ 前へ',()=>turn(collection.page-1));
      const next=action('次へ ›',()=>turn(collection.page+1));
      previous.dataset.fragmentPrevious='';next.dataset.fragmentNext='';
      const summary=node('span',null,'fr-page-status');
      summary.setAttribute('role','status');
      const jump=node('select',null,'fr-page-number');
      jump.dataset.fragmentPage='';
      jump.setAttribute('aria-label','一覧ページ');
      jump.onchange=()=>turn(Number(jump.value));
      const middle=node('div',null,'fr-collection-page');
      middle.append(jump,summary);
      controlsRow.append(previous,middle,next);
      const list=node('div',null,'fr-collection-list');
      body.append(toolbar,controlsRow,list);

      function change(key,value){
        collection[key]=value;
        turn(0);
      }
      function turn(index){
        collection.page=index;
        collection.offset=0;
        render();
        body.parentElement?.scrollTo(0,0);
      }
      function render(){
        const matches=collectionRoutes(routes);
        const pages=Math.max(1,Math.ceil(matches.length/pageSize));
        collection.page=Math.min(pages-1,Math.max(0,collection.page));
        previous.disabled=collection.page===0;
        next.disabled=collection.page===pages-1;
        controlsRow.hidden=!matches.length;
        favorites.setAttribute('aria-pressed',String(collection.favorite));
        filterStatus.textContent=['絞り込み・並び替え',collection.rank?rankName(Number(collection.rank))+'級':'',
          collection.clear==='cleared'?'踏破済み':collection.clear==='open'?'未踏破':'',
          collection.sort==='newest'?'':orderNames[collection.sort]].filter(Boolean).join(' ・ ');
        jump.replaceChildren(...Array.from({length:pages},(_,index)=>{
          const option=node('option',index+1+' / '+pages);
          option.value=String(index);
          return option;
        }));
        jump.value=String(collection.page);
        jump.disabled=pages===1;
        summary.textContent=matches.length+'件';
        const cards=matches.slice(collection.page*pageSize,(collection.page+1)*pageSize).map(routeCard);
        list.replaceChildren(...(cards.length ? cards:[hint(routes.length ?
          '条件に合う星脈がありません。':'探索先はまだない。調律台で断片を組み合わせよう。')]));
      }
      function routeCard(route){
        const number=Fragments.chartNumber(route);
        const name=Fragments.displayName(route);
        const openRoute=action(null,()=>{
          collection.offset=body.parentElement?.scrollTop ?? 0;
          collection.focus=route.id;
          routeDetails(route,()=>saved(true),route.tutorial);
        },'fr-button fr-route');
        openRoute.dataset.fragmentRoute=route.id;
        const copy=node('span',null,'fr-route-copy');
        const caption=node('span',null,'fr-collection-caption');
        const completion=node('span',route.claimed?'踏破済み':'未踏破','fr-completion');
        completion.dataset.cleared=String(route.claimed);
        caption.append(node('span',number,'fr-chart-number'),node('span',route.floors+'階'),completion,
          node('span','初回 '+Fragments.rewardStatus(story,route)));
        copy.append(node('strong',name),caption);
        openRoute.setAttribute('aria-label',number+' '+name+'の詳細');
        openRoute.append(node('span',rankName(route.rank),'fr-rank'),copy);
        const favored=Fragments.isFavorite(story,route.id);
        const star=action(favored?'★':'☆',()=>{
          if(!mayChange() || !Fragments.toggleFavorite(story,route.id))return;
          save?.();
          render();
          list.querySelector('[data-fragment-favorite="'+route.id+'"]')?.focus({preventScroll:true});
          if(!list.contains(document.activeElement))favorites.focus({preventScroll:true});
        },'fr-button fr-toggle-favorite');
        star.dataset.fragmentFavorite=route.id;
        star.setAttribute('aria-label',number+' '+name+'をお気に入りにする');
        star.setAttribute('aria-pressed',String(favored));
        const row=node('div',null,'fr-saved-row');
        row.append(openRoute,star,enterButton(route,'出発','primary fr-button fr-depart'));
        return row;
      }
      const availability=routes.length ? routeStatus?.(routes[0]) : null;
      if(availability?.reason)body.prepend(hint(availability.reason));
      render();
      go('fragment-saved','生成済みの星脈',body,home);
      if(restore){
        body.querySelector('[data-fragment-route="'+collection.focus+'"]')?.focus({preventScroll:true});
        body.parentElement?.scrollTo(0,collection.offset);
      }
    }

    function fragmentOptions(index){
      const stock=Fragments.stock(story);
      const body=page();
      const list=node('div',null,'fr-option-list');
      const counts=new Map();
      for(const piece of stock)counts.set(piece.type,(counts.get(piece.type) ?? 0)+1);
      if(picker.type && !counts.has(picker.type))picker.type='';
      const controls=node('div',null,'fr-collection-fields');
      const filter=(text,key,options)=>{
        const label=node('label',null,'fr-filter-field'),select=node('select');
        for(const [id,name] of options)select.add(new Option(name,id));
        select.value=picker[key];
        select.onchange=()=>{picker[key]=select.value;picker.page=0;fragmentOptions(index);};
        label.append(node('span',text),select);
        return label;
      };
      controls.append(filter('属性','type',[['','すべて'],...Fragments.TYPES.filter(type=>counts.has(type.id))
        .map(type=>[type.id,type.name+' ×'+counts.get(type.id)])]),
        filter('並び順','order',[['points','ポイント順'],['type','種類順']]));
      const rows=stock.filter(row=>!picker.type || row.type===picker.type);
      rows.sort((a,b)=>(picker.order==='type'?collator.compare(pieceName(a),pieceName(b)):0) ||
        b.points-a.points || a.id-b.id);
      const pages=Math.max(1,Math.ceil(rows.length/pageSize));
      picker.page=Math.min(picker.page,pages-1);
      const turn=delta=>{picker.page+=delta;fragmentOptions(index);};
      const previous=action('‹ 前へ',()=>turn(-1)), next=action('次へ ›',()=>turn(1));
      previous.disabled=picker.page===0;next.disabled=picker.page===pages-1;
      const navigation=node('div',null,'fr-collection-navigation');
      navigation.append(previous,node('span',(picker.page+1)+' / '+pages,'fr-page-status'),next);
      body.append(controls,navigation);
      for(const row of rows.slice(picker.page*pageSize,(picker.page+1)*pageSize)){
        const button=action(null,()=>{
          picked[index]=row.id;
          createPage();
        },'fr-button fr-option');
        button.dataset.fragmentPick=String(row.id);
        button.disabled=row.id===picked[1-index];
        button.setAttribute('aria-pressed',String(row.id===picked[index]));
        const copy=node('span',null,'fr-route-copy');
        copy.append(node('strong',pieceName(row)),node('small','#'+row.id+'・同種 '+counts.get(row.type)+'個'));
        button.append(stone(row.type),copy,node('span',pointLabel(row.points),'fr-count'));
        list.append(button);
      }
      if(!stock.length)list.append(hint('通常ダンジョンや断片ダンジョンの宝箱・落とし物から、星脈の断片を入手できる。'));
      if(picked[index]){
        const clear=action('この枠を空ける',()=>{picked[index]=null;createPage();});
        clear.dataset.fragmentClear=String(index);
        list.append(clear);
      }
      body.append(list);
      go('fragment-pick',(index+1)+'個目の断片を選ぶ',body,createPage);
    }

    function tuningOptions(){
      const body=page();
      const list=node('div',null,'fr-option-list');
      for(const option of [null,...Fragments.TUNING]){
        const count=option ? story.bag?.[option.id] ?? 0 : null;
        const button=action(null,()=>{
          tuning=option?.id ?? null;
          createPage();
        },'fr-button fr-option');
        button.dataset.fragmentTuning=option?.id ?? 'none';
        button.disabled=count===0;
        button.setAttribute('aria-pressed',String(tuning===(option?.id ?? null)));
        const copy=node('span',null,'fr-route-copy');
        copy.append(node('strong',option?.name ?? '調律なし'),node('small',tuningLabel(option?.id)));
        button.append(copy);
        if(count!==null)button.append(node('span','×'+count,'fr-count'));
        list.append(button);
      }
      body.append(list);
      go('fragment-tune','調律アイテムを選ぶ',body,createPage);
    }

    function createPage(){
      if(!Fragments.tutorialDone(story)){home();return;}
      const body=page();
      const stock=new Map(Fragments.stock(story).map(row=>[row.id,row]));
      const available=stock.size;
      if(available<2)body.append(hint('断片が'+available+'個あります。通常のダンジョンや断片ダンジョンで宝箱・落とし物を探し、2個そろえましょう。'));
      const slots=node('div',null,'fr-slots');
      for(const [index,key] of picked.entries()){
        const stockRow=stock.get(key);
        const button=action(null,()=>fragmentOptions(index),'fr-button fr-slot');
        button.dataset.fragmentSlot=String(index);
        button.append(node('span','断片 '+(index+1),'fr-slot-label'));
        if(stockRow)button.append(stone(stockRow.type),node('strong',pieceName(stockRow)),node('small',pointLabel(stockRow.points)+'・#'+stockRow.id));
        else button.append(node('span','＋','fr-add'),node('strong','断片を選ぶ'));
        slots.append(button);
      }
      const tuner=Fragments.TUNING.find(row=>row.id===tuning);
      const tune=action(null,tuningOptions,'fr-button fr-tune');
      const tuneName=node('span',null,'fr-route-copy');
      tuneName.append(node('strong',tuner?.name ?? '調律なし'));
      tuneName.append(node('small',tuningLabel(tuning)+(tuner ? '・所持 '+(story.bag?.[tuning] ?? 0)+'個' : '')));
      tune.append(tuneName,node('span','変更 ›','fr-chevron'));
      tune.dataset.fragmentTuner='';
      const selected=picked.map(key=>stock.get(key));
      const enough=selected.every(Boolean) && picked[0]!==picked[1] &&
        (!tuning || (story.bag?.[tuning] ?? 0)>0);
      const create=action('断片を組み合わせる',()=>{
        if(!mayChange())return;
        busy=true;
        try {
          const record=Fragments.create(story,picked[0],picked[1],tuning ?? undefined);
          if(!record){
            notice='組み合わせを確認できませんでした。断片と調律アイテムは消費していません。';
            createPage();
            return;
          }
          picked.fill(null);
          tuning=null;
          save?.();
          routeDetails(record,createPage);
        }finally{busy=false;}
      },'primary fr-button');
      create.dataset.fragmentCreate='';
      create.disabled=!enough;
      setNotice(body);
      body.append(slots,tune);
      if(selected.every(Boolean)){
        const {base,min,max}=FragmentPoints.estimate(...selected,tuning);
        const estimate=node('div',null,'fr-estimate');
        const [lo,hi]=FragmentPoints.adjustment(tuning);
        const after=rangeName(...[lo,hi].map(n=>FragmentPoints.display(base+n*FragmentPoints.unit)));
        const cell=(key,value,style='')=>{
          const box=node('span',null,style);
          box.append(node('small',key),node('strong',value+' pt'));
          estimate.append(box);
        };
        cell('断片合計',FragmentPoints.display(base));
        cell('調律','＋'+rangeName(lo,hi));
        cell('調律後',after);
        const from=rankName(FragmentPoints.rank(min)), to=rankName(FragmentPoints.rank(max));
        estimate.dataset.fragmentEstimate='';
        cell('生成見込み　'+rangeName(from,to)+'級',rangeName(FragmentPoints.display(min),FragmentPoints.display(max)),'fr-forecast');
        body.append(estimate);
      }
      body.append(hint('小数分も合計し、調律後に±3 ptの範囲で変動します。同じ断片2個と同じ調律なら、左右を替えてもロードしても結果は同じです。'),create);
      go('fragment-create','断片ダンジョンを生成',body,home);
    }

    function deskButton(label,description,run,style='fr-button fr-desk-button'){
      const button=action(null,run,style);
      const text=node('span',null,'fr-desk-copy');
      text.append(node('strong',label));
      if(description)text.append(node('small',description));
      const arrow=node('span','›','fr-desk-arrow');
      arrow.setAttribute('aria-hidden','true');
      button.append(text,arrow);
      return button;
    }

    function home(){
      const body=page();
      if(!Fragments.unlocked(story)){
        body.append(hint('格闘場のE級をクリアすると、星脈の断片を調律できるようになる。'));
        go('fragment-study',title,body,back);
        return;
      }
      body.classList.add('fr-desk');
      const routes=story.fragments?.routes ?? [];
      const tasks=node('div',null,'fr-desk-actions');
      if(Fragments.tutorialDone(story)){
        const count=Fragments.stock(story).length;
        const create=deskButton('断片を組み合わせる','所持 '+count+'個・生成に2個必要',createPage,'primary fr-button fr-desk-button');
        create.dataset.fragmentNew='';
        tasks.append(create);
      }else{
        const trial=routes.find(route=>route.tutorial);
        const first=deskButton(trial ? 'はじめての調律を続ける' : 'はじめての調律',
          trial ? trial.name+'の最奥でヌシを倒す' : '用意された断片で星脈を開いて探索する',()=>{
          if(!mayChange())return;
          const route=Fragments.tutorial(story);
          if(!route)return;
          save?.();
          routeDetails(route,home,true);
        },'primary fr-button fr-desk-button');
        first.dataset.fragmentTutorial='';
        tasks.append(first);
      }
      const routesButton=deskButton('生成済みの星脈を見る',routes.length+'か所',()=>saved());
      routesButton.dataset.fragmentSaved='';
      tasks.append(routesButton);
      if(typeof eggs==='function'){
        const walking=story.eggs?.walking?.length ?? 0;
        const waiting=story.eggs?.waiting?.length ?? 0;
        const eggBag=deskButton('卵のかごを見る',waiting ? '受け取り待ち '+waiting+'体' : walking ? '育てている卵 '+walking+'個' : '',()=>eggs(home));
        eggBag.dataset.fragmentEggs='';
        tasks.append(eggBag);
      }
      body.append(tasks);
      if(story.fragments?.pending?.length){
        body.append(action('受取待ちの報酬 '+story.fragments.pending.length+'枠',()=>{
          if(!mayChange())return;
          const received=Fragments.collect(story);
          notice=received.length?'受け取った！　'+received.join('、'):'所持枠に空きができたら報酬を受け取れる。';
          if(received.length)save?.();
          home();
        }));
      }
      setNotice(body);
      const buttons=back?[footer(back)]:[];
      if(!back)buttons.push({id:'fragmentClose',label:'閉じる'});
      show('fragment-study',title,body,buttons,back);
    }

    home();
  }

  return Object.freeze({open});
})();
