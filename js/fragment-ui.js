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

  function open(story,{show,back,save,commit,launch,eggs,image,routeStatus,canCommit=()=>true}) {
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

    const {saved,departures,pieces:fragmentOptions}=ChartDesk.open(story,{go,home,commit,routeDetails,enterButton,picked,createPage,stone,tuning:()=>tuning});
    function tuningOptions(){
      const body=page();
      const list=node('div',null,'fr-option-list');
      for(const option of ChartDesk.tunings(story)){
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
      const create=action('断片を組み合わせる',async()=>{
        if(!mayChange())return;
        busy=true;
        try {
          let record;
          if(!await commit(d=>Boolean(record=Fragments.create(d,picked[0],picked[1],tuning))))record=null;
          if(!record){
            notice='組み合わせを確認できませんでした。断片と調律アイテムは消費していません。';
            createPage();
            return;
          }
          picked.fill(null);
          tuning=null;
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
        body.append(estimate,ChartDesk.compare(story,...selected));
      }
      body.append(hint('表示は整数です。計算には小数分も含みます。調律後に±3 ptの範囲で変動します。同じ断片2個と同じ調律なら、左右を替えてもロードしても結果は同じです。'),create);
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
      const routes=(story.fragments?.routes ?? []).filter(r=>!Retune.gone(story,r.id));
      const tasks=node('div',null,'fr-desk-actions');
      if(Fragments.tutorialDone(story)){
        const count=Fragments.stock(story).length;
        const create=deskButton('断片を組み合わせる','所持 '+count+'個・生成に2個必要',createPage);
        create.dataset.fragmentNew='';
        const depart=deskButton('出発','生成済みの星脈 '+routes.length+'か所から選ぶ　未踏破 '+routes.filter(r=>!r.claimed).length+'か所',departures,'primary fr-button fr-desk-button');
        depart.dataset.fragmentDepartures='';
        tasks.append(depart);
        const recent=routes.find(r=>Retune.recent(story,r.id)===0);
        if(recent)tasks.append(deskButton('前回　'+Fragments.chartNumber(recent)+' '+Fragments.displayName(recent),'詳細を確認する',()=>routeDetails(recent,home)));
        tasks.append(create,deskButton('未使用の断片を整理','保護・破棄',()=>fragmentOptions(2)));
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
      const routesButton=deskButton('星脈の管理・再調律','強化・分解　結晶 '+Retune.balance(story)+'個',()=>saved());
      routesButton.dataset.fragmentSaved='';
      if(Fragments.tutorialDone(story)&&Retune.canRetune(story))tasks.append(routesButton);
      if(typeof eggs==='function'){
        const walking=story.eggs?.walking?.length ?? 0;
        const waiting=story.eggs?.waiting?.length ?? 0;
        const eggBag=deskButton('卵のかごを見る',waiting ? '受け取り待ち '+waiting+'体' : walking ? '育てている卵 '+walking+'個' : '',()=>eggs(home));
        eggBag.dataset.fragmentEggs='';
        tasks.append(eggBag);
      }
      body.append(tasks);
      if(story.fragments?.pending?.length){
        body.append(action('受取待ちの報酬 '+story.fragments.pending.length+'枠',async()=>{
          if(!mayChange())return;
          let received=[];if(!await commit(d=>!!(received=Fragments.collect(d)).length))received=[];
          notice=received.length?'受け取った！　'+received.join('、'):'所持枠に空きができたら報酬を受け取れる。';
          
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
