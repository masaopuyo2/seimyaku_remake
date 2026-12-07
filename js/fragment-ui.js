window.FragmentUI = (() => {
  'use strict';

  const title='星脈の調律台';
  const node=(tag,text,style)=>{
    const element=document.createElement(tag);
    if(text!=null)element.textContent=text;
    if(style)element.className=style;
    return element;
  };
  const page=()=>node('div',null,'jr-page fr-page');
  const rankName=rank=>BattleData.RANKS[rank] ?? '―';
  const footer=(goBack,label='戻る')=>({id:'fragmentBack',label,stay:true,run:goBack});
  const typeName=type=>Fragments.TYPES.find(row=>row.id===type)?.name ?? type;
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

  function mix(record) {
    const box=node('div',null,'fr-mix');
    for(const [index,type] of record.types.entries()){
      if(index)box.append(node('span','＋','fr-plus'));
      const mark=node('span',null,'fr-mix-piece');
      mark.append(stone(type),node('span',typeName(type)));
      box.append(mark);
    }
    return box;
  }

  function rewards(names) {
    const list=node('ul',null,'fr-rewards');
    for(const name of names)list.append(node('li',name));
    return list;
  }

  function open(story,{show,back,save,launch,eggs,normalRoutes,routeStatus,canCommit=()=>true}) {
    if(!story || typeof show!=='function')return;
    const picked=[null,null];
    let tuning=null;
    let notice='';
    let busy=false;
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

    function status(route) {
      return route.claimed ? '踏破済み' : '初回クリア報酬 2枠';
    }

    function enterButton(route,label,style) {
      const button=action(label,()=>launchRoute(route),style);
      const availability=routeStatus?.(route);
      button.dataset.fragmentEnter=route.id;
      button.setAttribute('aria-label',route.name+'へ'+label);
      button.disabled=availability?.canEnter===false;
      return button;
    }

    function routeDetails(route,previous,intro=false) {
      const body=page();
      const summary=node('section',null,'fr-card fr-route-summary');
      const head=node('div',null,'fr-card-head');
      head.append(node('strong',rankName(route.rank)+'級','fr-rank'),node('span','全'+route.floors+'階'));
      summary.append(head,mix(route),hint(status(route)));
      if(intro){
        summary.append(hint('煌めく断片と森の断片で開く固定の星脈。調律は使わず、最奥のヌシを討伐すると自分の断片で探索先を作れるようになる。'));
      }
      if(route.claimed && route.rewards?.length){
        summary.append(node('h3','初回クリア報酬'),rewards(route.rewards.map(Fragments.rewardName)));
      }
      body.append(summary);
      body.append(enterButton(route,route.claimed?'もう一度探索する':'探索に出る','primary fr-button'));
      const availability=routeStatus?.(route);
      if(availability?.reason)body.append(hint(availability.reason));
      go('fragment-route',route.name,body,previous);
    }

    function saved() {
      if(!Fragments.unlocked(story)){home();return;}
      const body=page();
      const routes=Fragments.state(story).routes;
      if(!routes.length)body.append(hint('探索先はまだない。調律台で断片を組み合わせよう。'));
      for(const route of [...routes].reverse()){
        const openRoute=action(null,()=>routeDetails(route,saved,route.tutorial),'fr-button fr-route');
        openRoute.dataset.fragmentRoute=route.id;
        const copy=node('span',null,'fr-route-copy');
        copy.append(node('strong',route.name),node('small','全'+route.floors+'階・'+status(route)));
        openRoute.setAttribute('aria-label',route.name+'の詳細');
        openRoute.append(node('span',rankName(route.rank),'fr-rank'),copy,node('span','詳細','fr-chevron'));
        const row=node('div',null,'fr-saved-row');
        row.append(openRoute,enterButton(route,'出発','primary fr-button fr-depart'));
        body.append(row);
      }
      const availability=routes.length ? routeStatus?.(routes[0]) : null;
      if(availability?.reason)body.prepend(hint(availability.reason));
      go('fragment-saved','生成済みの星脈',body,home);
    }

    function fragmentOptions(index){
      const stock=Fragments.stock(story);
      const body=page();
      const list=node('div',null,'fr-option-list');
      for(const row of stock){
        const reserved=Number(picked[1-index]===row.key);
        const button=action(null,()=>{
          picked[index]=row.key;
          createPage();
        },'fr-button fr-option');
        button.dataset.fragmentPick=row.key;
        button.disabled=row.count<=reserved;
        button.setAttribute('aria-pressed',String(row.key===picked[index]));
        const copy=node('span',null,'fr-route-copy');
        copy.append(node('strong',row.name),node('small','入手地 '+rankName(row.rank)+'級'));
        button.append(stone(row.type),copy,node('span','×'+row.count,'fr-count'));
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
        const odds=Fragments.odds(option?.id);
        const button=action(null,()=>{
          tuning=option?.id ?? null;
          createPage();
        },'fr-button fr-option');
        button.dataset.fragmentTuning=option?.id ?? 'none';
        button.disabled=count===0;
        button.setAttribute('aria-pressed',String(tuning===(option?.id ?? null)));
        const copy=node('span',null,'fr-route-copy');
        copy.append(node('strong',option?.name ?? '調律なし'),node('small','通常 '+odds[0]+'% ／ ＋1 '+odds[1]+'% ／ ＋2 '+odds[2]+'%'));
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
      const stock=new Map(Fragments.stock(story).map(row=>[row.key,row]));
      const available=[...stock.values()].reduce((count,row)=>count+row.count,0);
      if(available<2)body.append(hint('断片が'+available+'個あります。通常のダンジョンや断片ダンジョンで宝箱・落とし物を探し、2個そろえましょう。'));
      const slots=node('div',null,'fr-slots');
      for(const [index,key] of picked.entries()){
        const stockRow=stock.get(key);
        const button=action(null,()=>fragmentOptions(index),'fr-button fr-slot');
        button.dataset.fragmentSlot=String(index);
        button.append(node('span','断片 '+(index+1),'fr-slot-label'));
        if(stockRow)button.append(stone(stockRow.type),node('strong',stockRow.name),node('small','入手地 '+rankName(stockRow.rank)+'級'));
        else button.append(node('span','＋','fr-add'),node('strong','断片を選ぶ'));
        slots.append(button);
      }
      const tuner=Fragments.TUNING.find(row=>row.id===tuning);
      const tune=action(null,tuningOptions,'fr-button fr-tune');
      const tuneName=node('span',null,'fr-route-copy');
      tuneName.append(node('strong',tuner?.name ?? '調律なし'));
      tuneName.append(node('small',tuner ? '所持 '+(story.bag?.[tuning] ?? 0)+'個・生成時に1個消費' :
        '調律アイテムは任意。使うと難易度の抽選率が変わります。'));
      tune.append(tuneName,node('span','変更 ›','fr-chevron'));
      tune.dataset.fragmentTuner='';
      const oddsBox=node('dl',null,'fr-odds');
      const odds=Fragments.odds(tuning);
      for(const [index,text] of ['通常難易度','＋1ランク','＋2ランク'].entries()){
        const rate=node('div');
        rate.append(node('dt',text),node('dd',odds[index]+'%'));
        oddsBox.append(rate);
      }
      const selected=picked.map(key=>stock.get(key));
      const enough=selected.every(Boolean) && (picked[0]!==picked[1] || selected[0].count>=2) &&
        (!tuning || (story.bag?.[tuning] ?? 0)>0);
      const create=action('断片を組み合わせる',()=>{
        if(!mayChange())return;
        busy=true;
        try {
          const record=Fragments.create(story,picked[0],picked[1],tuning ?? undefined);
          if(!record){
            notice='断片または調律アイテムが足りない。所持数を確認しよう。';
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
        const base=Fragments.baseRank(selected[0].rank,selected[1].rank);
        const estimate=node('p','基準 '+rankName(base)+'級','fr-estimate');
        estimate.dataset.fragmentBaseRank=rankName(base);
        if(base>=BattleData.RANKS.indexOf('S'))estimate.append(node('small','上限 SS級'));
        body.append(estimate);
      }
      body.append(oddsBox,create);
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
        const count=Fragments.stock(story).reduce((sum,row)=>sum+row.count,0);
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
      const routesButton=deskButton('生成済みの星脈を見る',routes.length+'か所',saved);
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
      if(normalRoutes && !back)buttons.push({id:'fragmentNormalRoutes',label:'通常のダンジョンへ',stay:true,run:()=>normalRoutes(home)});
      if(!back)buttons.push({id:'fragmentClose',label:'閉じる'});
      show('fragment-study',title,body,buttons,back);
    }

    home();
  }

  return Object.freeze({open});
})();
