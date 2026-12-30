/* Town dialogs use the same host, focus handling, and save action as the workshop. */
window.TownFacilities = (() => {
  'use strict';

  const titles = {shop:'道具屋',armory:'武器屋',ranch:'預かり所',inn:'三日月亭・店主',equipment:'装備'};
  const tabs = {buy:'買う',sell:'売る',gear:'装備'};
  const statLabels = {hp:'HP',mp:'MP',atk:'攻撃',def:'守備',spd:'素早さ',wis:'賢さ'};
  const format = value => Number(value).toLocaleString('ja-JP');
  const coins = value => format(value)+' G';

  function element(tag,text,style) {
    const node=document.createElement(tag);
    if(text!=null)node.textContent=text;
    if(style)node.className=style;
    return node;
  }

  function button(text,style,action) {
    const control=element('button',text,style);
    control.type='button';
    control.onclick=action;
    return control;
  }

  const page = () => element('section',null,'jr-page town-facility');
  const memberName = mon => mon.nickname || BattleData.SPECIES[mon.species].name;
  const signed = number => number>0 ? '+'+number : String(number);
  const rosterStatus = (mon,active) => (active?'出撃中':'控え')+(mon.hp<=0?' ・ 戦闘不能':'');
  const describeStats = (stats,onlyChanges=false) => Object.entries(statLabels).flatMap(([key,label])=>{
    const count=stats?.[key];
    return Number.isFinite(count)&&(!onlyChanges||count) ? [label+' '+signed(count)] : [];
  }).join('　');
  const ranchPageSize = 12;
  const ranchOrder = {acquired:'入手順',new:'新しい順',favorite:'♥ 優先',name:'名前順',rank:'ランク順',level:'Lv順',plus:'＋値順',size:'サイズ順'};

  function summary(label,value) {
    const bar=element('div',null,'town-facility-banner');
    bar.append(element('span',label),element('strong',value));
    return bar;
  }

  function details(row,body) {
    const stats=describeStats(row.stats,true);
    if(stats)body.append(element('p',stats,'town-stats'));
    if(row.effect && row.effect!==row.description)body.append(element('p',row.effect,'town-muted'));
    if(row.description && row.description!==row.effect && !row.stats)body.append(element('p',row.description,'town-muted'));
  }

  function open(kind,story,ui) {
    if(!story || !Object.hasOwn(titles,kind) || !ui?.show)return;
    const {show,image,save,canCommit,isHere,back,readOnly=false}=ui;
    const id='town-'+kind, title=titles[kind];
    const group=kind==='armory'?'weapon':'item';
    let mode=kind==='equipment'?'gear':'buy',selected=null,memberUid=ui.uid ?? null,ranchPage=0,gearPage=null;
    const screens=new Map();
    const memo=key=>{if(!screens.has(key))screens.set(key,{query:'',top:0,category:'all',selected:null,quantity:1});return screens.get(key)};
    let shopCategory='all',gearReturn=ui.direct?back:null;
    const weaponName=id=>BattleData.WEAPONS[id]?.name||'装備なし';
    function restorePosition(node,state){
      const child=node.firstElementChild;
      node.scrollTop=state.top;
      node.onscroll=()=>{if(node.isConnected&&child?.parentNode===node)state.top=node.scrollTop};
    }
    const ranchDefaults = {query:'',rank:'',size:'',party:'reserve',family:'',element:'',mark:'',weapon:'',sort:'acquired'};
    const ranchFilter = {...ranchDefaults};
    let ranchSelected=null,ranchScroll=0,moreFilters=false;
    const pageSize = 18;
    const memberSelector = uid => '[data-town-member="'+uid+'"]';

    function footer() {
      return back ? [{id:'townBack',label:'戻る',stay:true,run:back}] : [{label:'閉じる'}];
    }

    function message(body,text) {
      if(!text)return;
      const status=element('p',text,'town-feedback');
      status.setAttribute('role','status');
      body.prepend(status);
    }

    function confirm(actionTitle,lines,action,render,focusSelector) {
      const body=page();
      body.classList.add('jr-confirm');
      let submitted=false;
      for(const line of lines)body.append(element('p',line,'town-confirm-line'));
      const cancel=()=>render('',focusSelector);
      show('town-confirm',actionTitle,body,[
        {id:'townConfirm',label:'決定',primary:true,stay:true,run:()=>{
          if(submitted || !body.isConnected || body.closest('dialog')?.open===false || isHere?.()===false)return;
          submitted=true;
          if(canCommit?.()===false){
            render('別の画面に新しい記録があります。タイトルから読み込み直してください。',focusSelector);
            return;
          }
          const result=action();
          if(result?.ok)save?.();
          render(result?.message || '処理できませんでした。',focusSelector);
        }},
        {id:'townCancel',label:'戻る',stay:true,run:cancel}
      ],cancel);
      // Give every transaction an explicit second keypress without taking focus from a touch target.
      document.getElementById('townConfirm')?.focus({preventScroll:true});
    }

    function showMode(body) {
      if(kind==='equipment')return;
      const navigation=element('div',null,'town-facility-tabs');
      navigation.setAttribute('role','group');
      navigation.setAttribute('aria-label',title+'のメニュー');
      for(const next of kind==='armory'?['buy','sell','gear']:['buy','sell']){
        const tab=button(tabs[next],null,()=>{
          if(next===mode)return;
          const pane=body.closest('.town-store-scroll');
          if(pane)memo(mode).top=pane.scrollTop;
          selected=null;
          gearPage=null;
          mode=next;
          const focus='[data-town-tab="'+next+'"]';
          if(mode==='gear')gearRoster(focus);
          else store('',focus);
        });
        tab.dataset.townTab=next;
        tab.setAttribute('aria-pressed',String(mode===next));
        navigation.append(tab);
      }
      body.append(navigation);
    }

    function listing() {
      return group==='weapon' ? TownEconomy.weapons(story,mode) : TownEconomy.items(story,mode);
    }

    function showTrade(cart,row,initial=1) {
      const state=memo(mode);
      const {maximum,price}=row,tradeMode=mode,selling=mode==='sell';
      const unit=group==='weapon'?'本':'個',verb=selling?'売る':'買う';
      const quote={price,stock:row.stock,count:row.count,gold:story.gold};
      const box=element('section',null,'town-order');
      const heading=element('h3',row.name);
      heading.append(element('small','上限 '+format(maximum)+unit));
      const info=element('div',null,'town-order-details');
      const quantity=element('input');
      quantity.id='townQuantity';
      quantity.type='number';
      quantity.inputMode='numeric';
      quantity.min='1';
      quantity.max=String(maximum);
      quantity.step='1';
      quantity.value=maximum?String(initial):'0';
      quantity.disabled=!maximum;
      quantity.setAttribute('aria-label','数量');
      const count=element('output',null,'town-order-total');
      count.setAttribute('for','townQuantity');
      count.setAttribute('aria-live','polite');
      const balance=n=>coins(quote.gold+(selling?1:-1)*n*price);
      const valid=n=>Number.isSafeInteger(n)&&n>=1&&n<=maximum&&quantity.validity.valid;
      const focusSelector='[data-town-product="'+row.id+'"]';
      const review=button(selling?'売却を確認':'購入を確認','primary',()=>{
        const chosen=quantity.valueAsNumber;
        if(!box.isConnected || !valid(chosen) || mode!==tradeMode||state.selected!==row.id)return;
        state.quantity=chosen;state.top=box.closest('.town-store-scroll').scrollTop;
        let completed=false;
        confirm(row.name+'を'+verb,[
          row.name+'を'+format(chosen)+unit+verb+'。','合計 '+coins(price*chosen),
          '所持金 '+coins(quote.gold)+' → '+balance(chosen)
        ],()=>{
          if(mode!==tradeMode||state.selected!==row.id)return {ok:false,message:'商品を選び直してください。'};
          const result=TownEconomy.trade(story,{group,mode:tradeMode,id:row.id,quantity:chosen,quote});
          completed=result.ok;
          return result;
        },(text,focus)=>{state.quantity=completed?1:chosen;store(text,focus)},focusSelector);
      });
      review.id='townReviewTrade';
      const controls=[];
      function step(delta,key) {
        const value=Math.abs(delta);
        const control=button((delta<0?'−':'+')+value,null,()=>{
          const current=quantity.valueAsNumber;
          const start=Number.isSafeInteger(current)?current:1;
          quantity.value=String(Math.min(maximum,Math.max(1,start+delta)));
          update();
        });
        control.dataset.townQty=key;
        control.setAttribute('aria-label','数量を'+value+(delta<0?'減らす':'増やす'));
        controls.push({control,delta});
        return control;
      }
      const max=button('最大',null,()=>{quantity.value=String(maximum);update();});
      max.dataset.townQty='max';
      max.disabled=!maximum;
      function update() {
        const n=quantity.valueAsNumber,ok=valid(n);
        if(ok)state.quantity=n;
        review.disabled=!ok;
        for(const {control,delta} of controls)control.disabled=!maximum || (ok && (delta<0?n===1:n===maximum));
        if(!ok){
          count.textContent=row.reason||'1〜'+format(maximum)+unit+'の整数を入力してください。';
          return;
        }
        count.replaceChildren(element('span','合計 '+coins(n*price)),element('span','取引後 '+balance(n)));
      }
      quantity.oninput=update;
      quantity.onfocus=()=>quantity.select();
      info.append(step(-1,'minus'),quantity,step(1,'plus'),max,
        step(-100,'minus100'),step(-10,'minus10'),step(10,'plus10'),step(100,'plus100'));
      const cancel=button('取消',null,()=>{
        selected=state.selected=null;state.quantity=1;
        cart.replaceChildren();
        const product=cart.parentElement.querySelector(focusSelector);
        product?.setAttribute('aria-pressed','false');
        product?.focus();
      });
      const actions=element('div',null,'town-order-actions');
      actions.append(cancel,review);
      box.append(heading,info,count,actions);
      cart.append(box);
      update();
    }

    function store(notice='',focusSelector) {
      const state=memo(mode);
      selected=state.selected;shopCategory=state.category;
      const view=page(),body=element('div',null,'town-store-scroll');
      view.classList.add('town-store');
      view.append(summary('所持金',coins(story.gold)),body);
      message(body,notice);
      showMode(body);
      const rows=listing();
      const categories=kind==='shop'?MenuCards.itemCategories(rows):[];
      if(!categories.some(category=>category.id===shopCategory))shopCategory='all';
      if(categories.length>1)body.append(MenuCards.itemTabs(categories,shopCategory,id=>{
        state.category=id;state.top=0;state.quantity=1;
        selected=state.selected=null;
        store('','[data-item-category="'+id+'"]');
      }));
      const visible=kind==='shop'?categories.flatMap(category=>
        shopCategory==='all' || shopCategory===category.id?category.items:[]):rows;
      state.category=shopCategory;
      const order=visible.find(row=>row.id===selected&&row.enabled);
      if(!order){selected=state.selected=null;state.quantity=1}
      const cart=element('div');
      if(order)showTrade(cart,order,Math.min(order.maximum,state.quantity));
      const list=element('ul',null,'town-products');
      const search=RUI.filterList(list,body,'.town-product','商品名・効果を検索',state,()=>{
        const picked=controls.find(c=>c.dataset.townProduct===state.selected);
        if(picked?.closest('li')?.hidden){
          picked.setAttribute('aria-pressed','false');selected=state.selected=null;
          state.quantity=1;cart.replaceChildren();
        }
      });
      body.append(search,cart,list);
      if(!rows.length)list.append(element('li',mode==='sell'?'売却できる品はありません。':'入荷した商品はありません。','town-muted'));
      const controls=[];
      let tier,previousCategory;
      for(const product of visible){
        if(kind==='shop'){
          const category=MenuCards.itemCategory(product.kind);
          if(category!==previousCategory){
            previousCategory=category;
            const division=element('li',null,'town-shop-grade');
            division.append(element('h3',categories.find(row=>row.id===category).label,'town-subheading'));
            list.append(division);
          }
        }
        if(group==='weapon'&&mode==='buy'&&tier!==product.tier){
          tier=product.tier;
          const division=element('li',null,'town-shop-grade');
          division.append(element('h3',(product.grade || BattleData.RANKS[tier])+'ランク帯','town-subheading'));
          list.append(division);
        }
        const item=element('li',null,'town-product');
        const name=element('span',null,'town-product-name');
        const glyph=element(product.image?'img':'span',product.image?null:product.icon || (group==='weapon'?'◇':'◆'),'town-product-icon');
        glyph.setAttribute('aria-hidden','true');
        if(product.image){glyph.src=product.image;glyph.alt='';}
        name.append(glyph,element('strong',product.name));
        const available=group==='weapon' && product.count!==product.stock ? '（装備中 '+format(product.count-product.stock)+'）' : '';
        const desc=element('div',null,'town-product-copy');
        desc.append(name,element('p','所持 '+format(product.count)+available,'town-muted'));
        details(product,desc);
        if(product.score!=null)desc.append(element('p','武器評価 '+format(product.score),'town-stats'));
        if(product.reason)desc.append(element('p',product.reason,'town-muted'));
        const choose=button(coins(product.price),'town-product-price',()=>{
          if(!item.isConnected||item.hidden||choose.disabled)return;
          selected=state.selected=product.id;state.quantity=1;
          for(const control of controls)control.setAttribute('aria-pressed',String(control===choose));
          cart.replaceChildren();
          showTrade(cart,product);
          cart.querySelector('section').scrollIntoView({block:'nearest'});
          const target=window.matchMedia('(pointer:coarse)').matches?'h3':'#townQuantity';
          const field=cart.querySelector(target);
          if(target==='h3')field.tabIndex=-1;
          field.focus({preventScroll:true});
        });
        choose.setAttribute('aria-label',product.name+'を選択 '+coins(product.price));
        choose.setAttribute('aria-pressed',String(product.id===selected));
        choose.dataset.townProduct=product.id;
        choose.disabled=!product.enabled;
        controls.push(choose);
        item.append(desc,choose);
        list.append(item);
      }
      search.applyFilter();
      show(id,title,view,footer(),back);
      body.querySelector(focusSelector || '[data-town-tab="'+mode+'"]')?.focus({preventScroll:true});
      restorePosition(body,state);
    }

    const gearState={uid:memberUid};
    function gearRoster(focusSelector) {
      const body=page();
      body.classList.add('town-gear-roster');
      showMode(body);
      const party=Companions.activeParty(story);
      const onDuty=new Set(party.map(mon=>mon.uid));
      const roster=readOnly ? party : [...party,...story.roster.filter(mon=>!onDuty.has(mon.uid))];
      if(!roster.length){
        body.append(element('p','装備する仲間がいません。','town-muted'));
        show(id,title,body,footer(),back);
        return;
      }
      gearReturn=null;
      const grid=RUI.grid(story,roster,gearState,mon=>{memberUid=mon.uid;gearDetail()},readOnly?'装備を確認':'武器を選ぶ',undefined,[],{parentNames:true});
      body.append(grid);
      show(id,kind==='armory'?title:'装備する仲間',body,footer(),back);
    }

    function gearProperties(row,body) {
      const stats=describeStats(row.stats,true);
      if(stats)body.append(element('p',stats,'town-stats'));
      if(row.effect)body.append(element('p',row.effect,'town-muted'));
    }

    function gearName(row) {
      const name=element('div',null,'town-product-name');
      const glyph=element(row.image?'img':'span',row.image?null:'⚔','town-product-icon');
      if(row.image){glyph.src=row.image;glyph.alt='';}
      else glyph.setAttribute('aria-hidden','true');
      name.append(glyph,element('strong',row.name));
      return name;
    }

    function changes(row) {
      if(!row.deltas.length)return '能力値は変わらない。';
      return row.deltas.map(({label,before,after,delta})=>label+' '+format(before)+' → '+format(after)+'（'+signed(delta)+'）').join(' ／ ');
    }

    function gearDetail(notice='',focusSelector) {
      const party=Companions.activeParty(story);
      const member=(readOnly ? party : story.roster).find(mon=>mon.uid===memberUid);
      if(!member)return gearReturn?gearReturn():gearRoster();
      const state=memo('gear:'+memberUid);
      const body=page();
      body.classList.add('town-gear-detail');
      body.dataset.townGearOwner=String(member.uid);
      message(body,notice);
      const view=TownEconomy.gear(story,member.uid);
      const current=view.rows.find(row=>row.equipped);
      const header=element('section',null,'town-gear-head');
      const identity=element('div',null,'town-member-panel');
      const portrait=image?.(member.species,member.uid);
      if(portrait){portrait.alt='';identity.append(portrait);}
      const person=element('div',null,'town-gear-person');
      const name=element('strong',memberName(member)+' #'+member.uid);
      name.id='townGearOwner';
      name.tabIndex=-1;
      person.append(name,element('span','Lv. '+member.lv+' ・ '+rosterStatus(member,party.includes(member)),'town-muted'));
      identity.append(person);
      header.append(identity);

      const held=element('div',null,'town-product town-gear-held');
      const heldCopy=element('div',null,'town-product-copy');
      heldCopy.append(element('h3','装備中の武器','town-subheading'));
      if(current){
        heldCopy.append(gearName(current));
        gearProperties(current,heldCopy);
      }else heldCopy.append(element('p','装備なし','town-muted'));
      held.append(heldCopy);
      if(current && !readOnly){
        const remove=button('武器を外す','town-inline',()=>{
          if(remove.isConnected)reviewGear(member,null,null,body,remove);
        });
        remove.dataset.townGear='none';
        remove.disabled=!current.enabled;
        held.append(remove);
        if(current.reason)heldCopy.append(element('p',current.reason,'town-gear-reason'));
      }
      header.append(held);
      body.append(header);
      if(notice&&state.top>0){
        const status=body.querySelector('.town-feedback');
        if(status){status.classList.add('gear-toast');setTimeout(()=>status.classList.remove('gear-toast'),3800)}
      }
      const goBack=gearReturn||(()=>gearRoster(memberSelector(member.uid)));
      if(readOnly){
        const count=view.rows.reduce((total,row)=>total+row.count,0);
        body.append(summary('所持武器',format(count)+'本'),element('p','武器の持ち替えは街でできる。','town-muted'));
      }else weaponList(view,member,body);
      show('town-gear-detail',readOnly?'装備を確認':'武器を選ぶ',body,[{id:'townGearBack',label:gearReturn?'仲間の詳細へ':'仲間選択へ',stay:true,run:goBack}],goBack);
      const focus=body.querySelector(focusSelector||'#townGearOwner');
      (focus&&!focus.disabled&&!focus.closest('[hidden]')?focus:name).focus({preventScroll:true});
      if(body.parentElement)restorePosition(body.parentElement,state);
    }

    function weaponList(view,member,body) {
      body.append(element('h3','所持している武器','town-subheading'));
      const list=element('ul',null,'town-products');
      const state=memo('gear:'+member.uid);
      const search=RUI.filterList(list,body,'.town-product','武器・効果・装備者・#番号',state);
      body.append(search);
      if(!view.rows.length)list.append(element('li','所持している武器がありません。','town-muted'));
      const rows=[...view.rows].sort((a,b)=>Number(b.equipped)-Number(a.equipped)||Number(b.enabled)-Number(a.enabled));
      for(const row of rows){
        const item=element('li',null,'town-product town-gear-row');
        const copy=element('div',null,'town-product-copy');
        copy.append(gearName(row));
        gearProperties(row,copy);
        if(!row.equipped){
          if(row.score!=null)copy.append(element('p','武器評価 '+format(row.score),'town-muted'));
          copy.append(element('p',changes(row),'town-gear-change'));
        }
        copy.append(element('p','所持 '+row.count+'本／未装備 '+row.stock+'本','town-stock'));
        item.dataset.owners=row.owners.map(m=>m.uid).join(' ');
        if(row.owners.length){
          const owners=element('details',null,'town-holders');
          owners.append(element('summary',identity(row.owners[0])+(row.owners.length>1?' ほか'+(row.owners.length-1)+'体':'')));
          for(const m of row.owners)owners.append(holder(m));
          owners.open=state.open===row.id;
          owners.ontoggle=()=>{if(!owners.isConnected)return;if(owners.open)state.open=row.id;else if(state.open===row.id)state.open=null};
          copy.append(owners);
        }
        if(row.reason)copy.append(element('p',row.reason,'town-gear-reason'));
        const equip=button(row.equipped?'装備中':row.stock?'装備する':'付け替える','town-product-price',()=>{
          if(!equip.isConnected||item.hidden||readOnly||!row.enabled||row.equipped)return;
          state.selected=row.id;
          if(!row.stock&&row.owners.length>1)pickHolder(row,member,body);
          else reviewGear(member,row.id,row.stock?null:row.owners[0].uid,body,equip);
        });
        equip.dataset.townGear=row.id;
        equip.setAttribute('aria-pressed',String(state.selected===row.id));
        equip.disabled=row.equipped||!row.enabled;
        item.append(copy,equip);
        list.append(item);
      }
      body.append(list);search.applyFilter();
    }
    function identity(m){
      return memberName(m)+' #'+m.uid+'　Lv.'+m.lv+'・'+rosterStatus(m,story.party.includes(m.uid));
    }
    function holder(m,choose){
      const node=choose?button(null,'town-holder',choose):element('div',null,'town-holder');
      const face=image?.(m.species,m.uid);
      if(face){face.alt='';node.append(face)}
      const copy=element('span');copy.append(element('strong',identity(m)),element('small',BattleData.SPECIES[m.species].name));
      node.append(copy);return node;
    }
    function pickHolder(row,member,body){
      memo('gear:'+member.uid).top=body.parentElement.scrollTop;
      const pane=page(),backTo=()=>gearDetail('','[data-town-gear="'+row.id+'"]');
      pane.append(element('p',row.name+'を誰から外しますか？'),element('p','渡す相手　'+identity(member),'town-muted'));
      for(const m of row.owners){
        const pick=holder(m,()=>{if(pane.isConnected)reviewGear(member,row.id,m.uid,pane,pick,true)});
        pick.dataset.donor=m.uid;pane.append(pick);
      }
      show('town-gear-holder','装備者を選ぶ',pane,[{id:'holderBack',label:'戻る',stay:true,run:backTo}],backTo);
    }
    function reviewGear(member,id,from,body,control,picked=false){
      if(readOnly||!body.isConnected||!isHere())return;
      const state=memo('gear:'+member.uid),selector='[data-town-gear="'+(id||'none')+'"]';
      if(!picked)state.top=body.parentElement.scrollTop;
      const plan=TownEconomy.gearPlan(story,member.uid,id,from);
      if(!plan.ok)return gearDetail(plan.message,selector);
      const pane=page();pane.classList.add('jr-confirm','gear-review');
      const verb=from?'付け替える':id?'装備する':'外す';
      for(const v of plan.members){
        const m=story.roster.find(x=>x.uid===v.uid),card=element('section',null,'gear-review-card');
        card.append(holder(m),element('strong',weaponName(v.old)+' → '+weaponName(v.next)));
        const deltas=Object.entries(statLabels).filter(([k])=>v.before[k]!==v.after[k]);
        card.append(element('p',deltas.map(([k,label])=>label+' '+format(v.before[k])+' → '+format(v.after[k])).join('　')||'能力値は変わりません。','town-stats'));
        for(const [k,key] of [['hp','newHp'],['mp','newMp']])if(v[k]>v[key])
          card.append(element('p','現在'+k.toUpperCase()+' '+v[k]+' → '+v[key],'town-gear-reason'));
        for(const [weapon,label] of [[v.old,'外れる効果'],[v.next,'付く効果']]){
          const effect=BattleData.WEAPONS[weapon]?.effect;
          if(effect)card.append(element('p',label+'　'+effect,'town-muted'));
        }
        pane.append(card);
      }
      const old=plan.members.at(-1).old;
      if(old)pane.append(element('p',weaponName(old)+'は未装備に戻ります。'));
      let busy=false;
      const cancel=()=>{if(!busy&&pane.isConnected)gearDetail('',selector)};
      const execute=async()=>{
        if(busy||!pane.isConnected||pane.closest('dialog')?.open===false)return;
        if(!isHere()||canCommit?.()===false)return gearDetail('記録や場所が変わりました。読み込み直してください。',selector);
        busy=true;const btn=document.getElementById('gearApply');btn.disabled=true;btn.textContent='保存中…';
        let result,ok=false;
        try{
          ok=await ui.commitGear(draft=>{
            if(!pane.isConnected||!isHere()||readOnly||memberUid!==plan.uid)return false;
            result=TownEconomy.applyGear(draft,plan);return result.ok;
          });
        }catch{ok=false}
        if(pane.isConnected)gearDetail(ok?result.message:result&&!result.ok?result.message:'保存できませんでした。装備は変更していません。',selector);
      };
      show('town-gear-review',weaponName(id||old)+'を'+verb+'？',pane,[
        {id:'gearCancel',label:'戻る',stay:true,run:cancel},
        {id:'gearApply',label:verb,stay:true,primary:true,run:execute}],cancel);
      document.getElementById('gearCancel')?.focus({preventScroll:true});
    }

    function pager(id,index,total,change) {
      const bar=element('div',null,'town-facility-tabs');
      const prev=button('前へ',null,()=>change(index-1,'#'+id+'Next'));
      const next=button('次へ',null,()=>change(index+1,'#'+id+'Prev'));
      prev.id=id+'Prev';
      next.id=id+'Next';
      prev.disabled=index===0;
      next.disabled=index===total-1;
      bar.append(prev,element('span',(index+1)+' / '+total),next);
      return bar;
    }

    function ranchPlan(uid,move,removed=[]) {
      const unavailable=message=>({ok:false,message});
      if(story.flags?.audienceComplete!==true)return unavailable('星灯城で謁見したあとに利用できます。');
      if(!Companions.canArrangeParty(story))return unavailable('出撃する仲間は街の預かり所で変更できます。');
      const active=Companions.activeParty(story);
      const isActive=active.some(mon=>mon.uid===uid);
      const target=story.roster.find(mon=>mon.uid===uid);
      if(!target || isActive!==(move==='deposit'))return unavailable('出撃メンバーが変わりました。選び直してください。');
      let team;
      if(move==='exchange'){
        if(!removed.length)return unavailable('交換する出撃メンバーを選んでください。');
        const outgoing=new Set(removed);
        if(outgoing.size!==removed.length || removed.some(id=>!active.some(mon=>mon.uid===id)))
          return unavailable('出撃メンバーが変わりました。選び直してください。');
        const first=active.findIndex(mon=>outgoing.has(mon.uid));
        team=active.filter(mon=>!outgoing.has(mon.uid));
        team.splice(first,0,target);
      }else if(move==='deposit')team=active.filter(mon=>mon.uid!==uid);
      else if(move==='withdraw')team=[...active,target];
      else return unavailable('操作を選び直してください。');
      const slots=team.reduce((total,mon)=>total+Companions.speciesSlots(mon.species),0);
      if(slots>Companions.CAPACITY)return unavailable('出撃枠が足りません。');
      if(!team.some(mon=>mon.hp>0))return unavailable('戦える仲間を1体以上、出撃に残してください。');
      return {ok:true,slots,uids:team.map(mon=>mon.uid)};
    }

    function ranchCommit(uid,move,removed,prior) {
      const current=Companions.activeParty(story).map(mon=>mon.uid);
      if(prior.length!==current.length || current.some((id,i)=>id!==prior[i]))
        return {ok:false,message:'出撃メンバーが変わりました。選び直してください。'};
      const plan=ranchPlan(uid,move,removed);
      if(!plan.ok)return plan;
      if(!Companions.setParty(story,plan.uids))return {ok:false,message:'出撃メンバーを変更できませんでした。'};
      const name=memberName(story.roster.find(mon=>mon.uid===uid));
      return {ok:true,message:name+({deposit:'を預かり所に預けた。',withdraw:'を出撃に加えた。',exchange:'を出撃メンバーと交換した。'}[move])};
    }

    function retainRanchScroll(body) {
      ranchScroll=body.parentElement?.scrollTop ?? 0;
    }

    function liveRanchPanel(body) {
      return body.isConnected && body.closest('dialog')?.open!==false && isHere?.()!==false;
    }

    function ranchIdentity(mon) {
      const def=BattleData.SPECIES[mon.species];
      return memberName(mon)+'　Lv. '+mon.lv+' ＋'+mon.plus+'　'+BattleData.RANKS[def.rank]+'ランク　'+
        BattleData.SIZES[def.size]+' '+Companions.speciesSlots(mon.species)+'枠　No. '+mon.uid;
    }

    function ranchPortrait(mon) {
      const portrait=image(mon.species,mon.uid);
      portrait.classList.add('ranch-icon');
      portrait.alt='';
      portrait.draggable=false;
      return portrait;
    }

    function ranchMember(mon,select) {
      const control=button(null,'ranch-member-summary',select);
      control.append(Individual.card(mon,story,image));
      control.title=ranchIdentity(mon);
      return control;
    }

    function ranchTransfer(mon,move,returnFocus,returnToDetails) {
      const team=Companions.activeParty(story).map(member=>member.uid);
      const deposit=move==='deposit',label=deposit?'預ける':'引き出す',name=memberName(mon);
      const plan=ranchPlan(mon.uid,move);
      if(!plan.ok)return;
      confirm(name+'を'+label,[ranchIdentity(mon),'出撃枠　'+Companions.partySlots(story)+' → '+plan.slots+' / '+Companions.CAPACITY],
        ()=>ranchCommit(mon.uid,move,[],team),notice=>{
          const active=Companions.activeParty(story).some(row=>row.uid===mon.uid);
          if(active===deposit && returnToDetails){returnToDetails(notice,deposit?'#ranchDetailDeposit':'#ranchWithdraw');return;}
          const focus=active&&!deposit?'[data-ranch-detail="'+mon.uid+'"]':returnFocus;
          ranch(notice,focus);
        });
    }

    function ranchDetailIdentity(mon,member,active) {
      const identity=element('div',null,'ranch-detail-identity');
      const portrait=element('span',null,'jr-portrait ranch-detail-portrait');
      portrait.dataset.element=member.elementId;
      portrait.append(ranchPortrait(mon));
      const copy=element('div',null,'ranch-detail-copy');
      const tags=element('p',null,'ranch-detail-tags');
      const sizeLabel=member.size+' '+member.slots+'枠';
      tags.append(element('b',member.rank+'ランク','jr-rank'),element('span',sizeLabel),element('strong','Lv.'+member.level+' ＋'+member.plus));
      const status=[rosterStatus(mon,active),member.name!==member.speciesName?'種族 '+member.speciesName:'',member.family,member.element+'属性','No. '+mon.uid];
      const vitals=element('dl',null,'ranch-detail-vitals');
      for(const [label,current,maximum] of [['HP',member.hp,member.maxHp],['MP',member.mp,member.maxMp]]){
        const vital=element('div');
        vital.append(element('dt',label),element('dd',current+' / '+maximum));
        vitals.append(vital);
      }
      copy.append(tags,element('p',status.filter(Boolean).join(' ・ '),'ranch-detail-status'),vitals,
        element('p','装備　'+(member.weapon?.name||'なし'),'ranch-detail-equipment'));
      identity.append(portrait,copy);
      return identity;
    }

    function ranchDetailOverview(member) {
      const overview=element('div',null,'ranch-detail-overview');
      const stats=element('dl',null,'jr-stats ranch-detail-stats');
      for(const [stat,label] of [['atk','攻撃力'],['def','守備力'],['spd','素早さ'],['wis','賢さ']]){
        const cell=element('div',null,'jr-stat');
        cell.append(element('dt',label),element('dd',String(member.stats[stat])));
        stats.append(cell);
      }
      overview.append(stats);
      if(member.awakened)overview.append(element('strong','✦ 星昇覚醒済','orb-frame'));
      if(member.traits.length){
        const traits=element('details',null,'jr-fold ranch-detail-traits');
        const list=element('ul',null,'jr-notes');
        for(const trait of member.traits){
          const row=element('li',null,'jr-note');
          const head=element('div',null,'jr-note-head');
          head.append(element('strong',trait.name),element('small',trait.kind));
          if(trait.kind==='継承')row.classList.add('orb-frame');
          row.append(head,element('p',trait.description));
          list.append(row);
        }
        traits.append(element('summary','特性 '+member.traits.length+'件　'+member.actionName),list);
        overview.append(traits);
      }else overview.append(element('p','特性なし','town-muted'));
      return overview;
    }

    function ranchDetailSkills(member) {
      // Reuse the read-only journal's SP and tier presentation. The facility owns the identity and actions above it.
      const skills=Journal.skillDetail(member,image,undefined,undefined,story);
      skills.querySelector('.jr-member-head')?.remove();
      skills.classList.add('ranch-skill-scroll');
      skills.setAttribute('role','region');
      skills.setAttribute('aria-label','スキル詳細');
      skills.tabIndex=0;
      return skills;
    }

    function ranchDetail(mon,returnFocus,tab='overview',notice='',actionFocus=null) {
      const member=Companions.details(mon),body=page();
      body.classList.add('ranch-detail');
      const team=Companions.activeParty(story),active=team.some(row=>row.uid===mon.uid);
      message(body,notice);
      body.append(ranchDetailIdentity(mon,member,active));
      if(!readOnly){
        const gear=button('装備を変更','town-inline',()=>{
          if(!liveRanchPanel(body)||!story.roster.includes(mon))return;
          const top=body.parentElement.scrollTop;
          memberUid=mon.uid;
          gearReturn=()=>{
            const fresh=story.roster.find(x=>x.uid===mon.uid);
            if(!fresh)return ranch();
            ranchDetail(fresh,returnFocus,tab,'','#ranchGear');
            const parent=document.getElementById('ranchGear')?.closest('#dialogBody');
            if(parent)parent.scrollTop=top;
          };
          gearDetail();
        });
        gear.id='ranchGear';body.querySelector('.ranch-detail-equipment').after(gear);
      }
      if(!readOnly&&ui.rename){
        const rename=button(mon.nickname?'名前を変える':'名前をつける',null,()=>{
          if(liveRanchPanel(body)&&isHere())ui.rename(mon,()=>ranchDetail(mon,returnFocus,tab,'','#ranchRename'));
        });
        rename.id='ranchRename';rename.classList.add('jr-rename');body.append(rename);
      }
      if(tab==='overview')body.append(Journal.artOptions(story,{
        uid:mon.uid,readOnly,save,
        canCommit:()=>liveRanchPanel(body) && story.roster.includes(mon) && canCommit?.()!==false,
        refresh:()=>body.querySelector('.ranch-detail-portrait').replaceChildren(ranchPortrait(mon))
      }));
      const returnToDetails=(feedback='',focus=null)=>ranchDetail(mon,returnFocus,tab,feedback,focus);
      const marks=element('div',null,'ranch-actions ranch-marks');
      for(const [key,label,id] of [['favorite','お気に入り','ranchFavorite'],['breedProtected','配合保護','ranchProtect']]){
        const before=mon[key]===true;
        const action=()=>{
          if(!story.roster.includes(mon) || (mon[key]===true)!==before)
            return {ok:false,message:'仲間の情報が変わりました。選び直してください。'};
          mon[key]=!before;
          return {ok:true,message:label+'を'+(before?'解除しました。':'設定しました。')};
        };
        const control=button(before?'✓ '+label+'を解除':label+(key==='favorite'?'に登録':'する'),null,()=>{
          if(!liveRanchPanel(body) || readOnly)return;
          if(before){
            const lines=[ranchIdentity(mon)];
            if(key==='breedProtected')lines.push('この仲間を配合の親として使えるようになります。');
            confirm(label+'を解除しますか？',lines,action,returnToDetails,'#'+id);
            return;
          }
          if(canCommit?.()===false){
            returnToDetails('別の画面に新しい記録があります。タイトルから読み込み直してください。','#'+id);
            return;
          }
          const result=action();
          if(result.ok)save?.();
          returnToDetails(result.message,'#'+id);
        });
        control.id=id;control.disabled=readOnly;
        control.setAttribute('aria-pressed',String(before));
        marks.append(control);
      }
      body.append(marks,element('p','配合保護は親としての消費を防ぎます。人生縛りの戦闘ロストは防げません。','town-muted ranch-mark-help'));
      const move=active?'deposit':'withdraw';
      const transfer={id:active?'ranchDetailDeposit':'ranchWithdraw',label:active?'預ける':'引き出す',stay:true,run:()=>{
        if(liveRanchPanel(body))ranchTransfer(mon,move,returnFocus,returnToDetails);
      }};
      const plan=ranchPlan(mon.uid,move);
      const actions=[transfer],unavailable=new Map();
      if(!plan.ok)unavailable.set(transfer.id,transfer.label+'：'+plan.message);
      if(!active){
        const reason=ranchExchangeReason(mon,team);
        const swap={id:'ranchExchange',label:'出撃メンバーと交換',stay:true,run:()=>{
          if(liveRanchPanel(body))ranchExchange(mon,returnToDetails);
        }};
        if(reason)unavailable.set(swap.id,'交換：'+reason);
        actions.push(swap);
      }
      if(unavailable.size){
        const availability=element('div',null,'ranch-action-status');
        for(const [control,reason] of unavailable)availability.append(element('p',reason,control+'-reason'));
        availability.dataset.ranchActionStatus='';
        availability.id='ranchActionStatus';
        body.append(availability);
      }
      const tabs=element('div',null,'town-facility-tabs ranch-detail-tabs');
      tabs.setAttribute('role','group');
      tabs.setAttribute('aria-label','仲間の詳細');
      for(const [mode,name,id] of [['overview','能力・特性','ranchDetailsOverview'],['skills','スキル','ranchDetailsSkills']]){
        const option=button(name,null,()=>{if(mode!==tab && liveRanchPanel(body))ranchDetail(mon,returnFocus,mode);});
        option.id=id;
        option.setAttribute('aria-pressed',String(mode===tab));
        tabs.append(option);
      }
      body.append(tabs,tab==='overview'?ranchDetailOverview(member):ranchDetailSkills(member));
      const cancel=()=>ranch('',returnFocus);
      actions.push({id:'townBack',label:'預かり所へ戻る',stay:true,run:cancel});
      show('town-ranch-detail',member.name,body,actions,cancel);
      if(member.awakened)StarOrb.mark(document.getElementById('dialogTitle'));
      for(const [control] of unavailable){
        const disabled=document.getElementById(control);
        disabled.disabled=true;
        disabled.setAttribute('aria-describedby','ranchActionStatus');
      }
      const focus=actionFocus && document.querySelector(actionFocus+':not(:disabled)');
      (focus || tabs.querySelector('[aria-pressed="true"]'))?.focus({preventScroll:true});
    }

    function ranchExchangeReason(mon,active) {
      if(!Companions.canArrangeParty(story))return '出撃する仲間は街の預かり所で変更できます。';
      if(!active.length)return '出撃メンバーがいません。';
      const cost=Companions.speciesSlots(mon.species);
      // A living entrant may replace the whole team. A fallen entrant needs a living member to stay.
      if(mon.hp>0 || (active.length>1 && active.some(kept=>kept.hp>0 &&
        cost+Companions.speciesSlots(kept.species)<=Companions.CAPACITY)))return '';
      return '戦える仲間を残せる組み合わせがありません。';
    }

    function ranchExchange(mon,returnToDetails) {
      const body=page(),active=Companions.activeParty(story),removed=new Set();
      body.classList.add('ranch-exchange');
      body.append(element('p','迎える仲間　'+ranchIdentity(mon),'ranch-selected-name'));
      const grid=element('div',null,'ranch-party-grid');
      grid.setAttribute('role','group');
      grid.setAttribute('aria-label','控えに移す出撃メンバー');
      const status=element('p',null,'ranch-exchange-status');
      status.id='ranchExchangeStatus';
      status.setAttribute('role','status');
      body.append(element('h3','控えに移す仲間を選ぶ','ranch-section-heading'),grid,status);
      const cancel=()=>returnToDetails('','#ranchExchange');
      const apply={id:'ranchExchangeConfirm',label:'この組み合わせで交換',primary:true,stay:true,run:()=>{
        if(!liveRanchPanel(body) || applyButton()?.disabled)return;
        if(canCommit?.()===false){returnToDetails('別の画面に新しい記録があります。タイトルから読み込み直してください。','#ranchExchange');return;}
        const result=ranchCommit(mon.uid,'exchange',[...removed],active.map(row=>row.uid));
        if(!result.ok){returnToDetails(result.message,'#ranchExchange');return;}
        save?.();
        ranch(result.message,'[data-ranch-detail="'+mon.uid+'"]');
      }};
      const applyButton=()=>document.getElementById(apply.id);
      function refresh(){
        const plan=ranchPlan(mon.uid,'exchange',[...removed]);
        const used=Companions.partySlots(story);
        const next=used+Companions.speciesSlots(mon.species)-active.reduce((n,row)=>
          n+(removed.has(row.uid)?Companions.speciesSlots(row.species):0),0);
        status.textContent='出撃枠　'+used+' / '+Companions.CAPACITY+
          (removed.size?' → 交換後 '+next+' / '+Companions.CAPACITY:'')+(plan.ok?'':'　'+plan.message);
        applyButton().disabled=!plan.ok;
      }
      for(const row of active){
        const card=element('div',null,'ranch-active-card');
        const control=ranchMember(row,()=>{
          if(!liveRanchPanel(body))return;
          if(removed.has(row.uid))removed.delete(row.uid);else removed.add(row.uid);
          control.setAttribute('aria-pressed',String(removed.has(row.uid)));
          refresh();
        });
        control.dataset.ranchSwap=row.uid;
        control.setAttribute('aria-pressed','false');
        card.append(control);
        grid.append(card);
      }
      show('town-ranch-exchange','出撃メンバーと交換',body,[apply,{id:'townBack',label:'戻る',stay:true,run:cancel}],cancel);
      refresh();
      grid.querySelector('button')?.focus({preventScroll:true});
    }

    function ranch(notice='',focusSelector) {
      const body=page();
      body.classList.add('town-ranch');
      const active=Companions.activeParty(story);
      const used=Companions.partySlots(story);
      const count=story.roster.length-active.length;
      message(body,notice);
      const team=element('section',null,'ranch-active');
      const teamHead=element('h3',null,'ranch-section-heading');
      teamHead.append(element('span','探索隊'),element('span','出撃 '+used+' / '+Companions.CAPACITY+'枠','ranch-party-count'));
      const teamGrid=element('div',null,'ranch-party-grid');
      team.append(teamHead,teamGrid);
      if(!active.length)teamGrid.append(element('p','出撃メンバーはいません。','town-muted'));
      let teamReason='';
      for(const mon of active){
        const card=element('div',null,'ranch-active-card');
        const selector='[data-ranch-detail="'+mon.uid+'"]';
        const info=ranchMember(mon,()=>{
          if(!liveRanchPanel(body))return;
          retainRanchScroll(body);ranchDetail(mon,selector);
        });
        info.dataset.ranchDetail=mon.uid;
        if(mon.awakened)info.classList.add('orb-tile');
        const depositSelector='[data-ranch-deposit="'+mon.uid+'"]';
        const deposit=button('預ける','ranch-deposit',()=>{
          if(!liveRanchPanel(body))return;
          retainRanchScroll(body);ranchTransfer(mon,'deposit',depositSelector);
        });
        deposit.dataset.ranchDeposit=mon.uid;
        const plan=ranchPlan(mon.uid,'deposit');
        deposit.disabled=!plan.ok;
        deposit.setAttribute('aria-label',memberName(mon)+'を預ける'+(plan.ok?'':'。'+plan.message));
        if(!plan.ok){
          teamReason=plan.message;
          deposit.setAttribute('aria-describedby','ranchDepositStatus');
          deposit.title=plan.message;
        }
        card.append(info,deposit);
        teamGrid.append(card);
      }
      if(teamReason){
        const reason=element('p',teamReason,'town-muted ranch-team-status');
        reason.id='ranchDepositStatus';
        team.append(reason);
      }
      body.append(team);

      const storage=element('section',null,'ranch-reserve');
      const storageHead=element('h3',null,'ranch-section-heading');
      const tally=element('span','','ranch-party-count');
      tally.setAttribute('aria-live','polite');
      storageHead.append(element('span','仲間を探す'),tally);
      const tools=element('div',null,'ranch-tools'),advanced=element('div',null,'ranch-tools ranch-advanced');
      advanced.id='ranchAdvanced';
      const query=element('input');
      query.id='ranchSearch';query.type='search';query.placeholder='名前・#番号';query.value=ranchFilter.query;
      query.setAttribute('aria-label','名前・ランク・個体番号で検索');
      const fields=new Map();
      function field(key,id,label,choices) {
        const input=element('select');input.id=id;input.setAttribute('aria-label',label);
        for(const [value,title] of choices)input.add(new Option(title,value));
        input.value=ranchFilter[key];
        input.onchange=()=>{ranchFilter[key]=input.value;filterRoster(true);};
        fields.set(key,input);
        return input;
      }
      const ranks=Observation.visibleRanks(story);
      // A sighting can reveal the size filter before the journal shows full stats.
      const {SPECIES,SIZES}=BattleData;
      const seenX=Observation.entries(story).some(row=>SIZES[SPECIES[row.id].size]==='X');
      const sizes=SIZES.slice(1).map((v,i)=>[v,v+' '+(i+1)+'枠']).filter(([v])=>v!=='X'||seenX);
      if(!seenX && ranchFilter.size==='X')ranchFilter.size=ranchDefaults.size;
      const families=[...new Set(story.roster.map(m=>BattleData.SPECIES[m.species].family))].sort((a,b)=>a.localeCompare(b,'ja'));
      const more=button('詳細条件','ranch-more',()=>{
        moreFilters=!moreFilters;showFilters();
      });
      const reset=button('条件解除','ranch-reset',()=>{
        Object.assign(ranchFilter,ranchDefaults);
        query.value='';
        fields.forEach((input,key)=>{input.value=ranchFilter[key];input.dispatchEvent(new Event('r-sync'))});
        ranchSelected=null;ranchScroll=0;
        moreFilters=false;
        filterRoster(true);
      });
      more.setAttribute('aria-controls',advanced.id);
      function showFilters(){
        advanced.hidden=!moreFilters;
        const n=['family','element','mark','weapon'].filter(key=>ranchFilter[key]).length;
        more.textContent=(moreFilters?'閉じる':'詳細条件')+(n?' ('+n+')':'');
        more.setAttribute('aria-expanded',String(moreFilters));
      }
      tools.append(query,field('party','ranchParty','出撃状態',[['reserve','控え'],['active','出撃中'],['','全員']]),
        field('sort','ranchSort','並べ替え',Object.entries(ranchOrder)),
        field('rank','ranchRank','ランク',[['','全ランク'],...ranks.map(v=>[v,v+'ランク'])]),
        field('size','ranchSize','サイズ',[['','全サイズ'],...sizes]),
        more,reset);
      advanced.append(field('family','ranchFamily','系統',[['','全系統'],...families.map(v=>[v,v])]),
        field('element','ranchElement','属性',[['','全属性'],...Object.entries(BattleData.ELEMENTS).map(([k,v])=>[k,v.name+'属性'])]),
        field('weapon','ranchWeapon','武器',[['','すべて'],['on','武器あり'],['off','武器なし']]),
        field('mark','ranchMark','お気に入り・配合保護',[['','全状態'],['favorite','♥ お気に入り'],['yes','配合保護中'],['no','未保護']]));
      const grid=element('div',null,'ranch-grid');
      grid.setAttribute('role','group');grid.setAttribute('aria-label','控えの仲間');
      const empty=element('p',null,'town-muted ranch-empty');
      const pagination=element('div',null,'town-facility-tabs ranch-pagination');
      const previous=button('前へ',null,()=>turnPage(-1));previous.id='townPagePrev';
      const next=button('次へ',null,()=>turnPage(1));next.id='townPageNext';
      const counter=element('span');counter.setAttribute('aria-live','polite');
      const jump=element('input');jump.type='number';jump.min='1';jump.inputMode='numeric';
      jump.id='ranchJump';jump.setAttribute('aria-label','ページ番号');
      jump.onchange=()=>{if(Number.isSafeInteger(jump.valueAsNumber))ranchPage=jump.valueAsNumber-1;renderReserve()};
      jump.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();jump.onchange()}};
      pagination.append(previous,jump,counter,next);
      storage.append(storageHead,tools,advanced,pagination,grid,empty);
      body.append(storage);

      let matches=[];
      const selectedSlot=uid=>'[data-ranch-reserve="'+uid+'"]';
      function filterRoster(reset=false){
        showFilters();
        const state={...ranchFilter,favorite:ranchFilter.mark==='favorite',
          protected:ranchFilter.mark==='favorite'?'':ranchFilter.mark};
        matches=story.roster.filter(mon=>Individual.matches(mon,story,state)&&
          (!state.weapon||Boolean(mon.weapon)===(state.weapon==='on')));
        if(!matches.some(m=>m.uid===ranchSelected))ranchSelected=null;
        const sorters={acquired:()=>0,new:(a,b)=>b.uid-a.uid,name:(a,b)=>memberName(a).localeCompare(memberName(b),'ja'),
          favorite:(a,b)=>Number(!!b.favorite)-Number(!!a.favorite),plus:(a,b)=>b.plus-a.plus,
          rank:(a,b)=>BattleData.SPECIES[b.species].rank-BattleData.SPECIES[a.species].rank,
          level:(a,b)=>b.lv-a.lv,size:(a,b)=>Companions.speciesSlots(b.species)-Companions.speciesSlots(a.species)};
        matches.sort((a,b)=>sorters[ranchFilter.sort](a,b) || a.uid-b.uid);
        tally.textContent='該当 '+format(matches.length)+'体　控え '+format(count)+'体';
        if(reset)ranchPage=0;
        renderReserve();
      }
      function turnPage(move){
        ranchPage+=move;
        renderReserve();
        const control=move<0?previous:next;
        if(control.disabled)(move<0?next:previous).focus({preventScroll:true});
      }
      function renderReserve(){
        const pages=Math.max(1,Math.ceil(matches.length/ranchPageSize));
        ranchPage=Math.max(0,Math.min(ranchPage,pages-1));
        const visible=matches.slice(ranchPage*ranchPageSize,(ranchPage+1)*ranchPageSize);
        grid.replaceChildren(...visible.map(mon=>{
          const slot=button(null,'ranch-slot',()=>{
            if(!liveRanchPanel(body))return;
            ranchSelected=mon.uid;
            retainRanchScroll(body);
            ranchDetail(mon,selectedSlot(mon.uid));
          });
          slot.dataset.ranchReserve=mon.uid; 
          if(mon.awakened)slot.classList.add('orb-tile');
          slot.dataset.selected=String(mon.uid===ranchSelected);
          slot.setAttribute('aria-pressed',slot.dataset.selected);
          slot.title=ranchIdentity(mon);
          slot.append(Individual.card(mon,story,image));
          return slot;
        }));
        grid.hidden=!visible.length;
        empty.hidden=Boolean(visible.length);
        empty.textContent=count || ranchFilter.party!=='reserve'?'該当する仲間がいません。':'控えの仲間はいません。';
        pagination.hidden=pages===1;
        previous.disabled=ranchPage===0;
        next.disabled=ranchPage===pages-1;
        jump.max=String(pages);jump.value=String(ranchPage+1);
        counter.textContent=(ranchPage+1)+' / '+pages+' ページ';
      }
      query.onfocus=()=>{
        if(matchMedia('(max-width:590px), (max-height:560px)').matches)storage.scrollIntoView({block:'start'});
      };
      let composing=false;
      query.addEventListener('compositionstart',()=>composing=true);
      query.oninput=e=>{if(!composing&&!e.isComposing){ranchFilter.query=query.value;filterRoster(true)}};
      query.addEventListener('compositionend',()=>{composing=false;query.oninput({})});
      filterRoster();

      body.append(element('p','仲間 '+format(story.roster.length)+' / '+format(TownEconomy.capacity(story))+'体','town-muted ranch-capacity'));
      const expansion=TownEconomy.expansion(story);
      if(expansion){
        const utility=element('div',null,'ranch-actions ranch-utilities');
        const expand=button('枠を拡張　'+coins(expansion.fee),'town-inline',()=>{
          retainRanchScroll(body);
          confirm('預かり所を拡張する',[coins(expansion.fee)+'を払い、最大 '+format(expansion.next)+'体まで預かれるようにする。'],
            ()=>{
              const current=TownEconomy.expansion(story);
              if(current?.fee!==expansion.fee||current.next!==expansion.next){
                return {ok:false,message:'拡張の条件が変わりました。'};
              }
              return TownEconomy.expand(story);
            },ranch,'#townExpand');
        });
        expand.id='townExpand';
        expand.disabled=story.gold<expansion.fee;
        utility.append(expand);
        body.append(utility);
      }
      show(id,title,body,footer(),back);
      if(body.parentElement)body.parentElement.scrollTop=ranchScroll;
      const focus=focusSelector && body.querySelector(focusSelector+':not(:disabled)');
      const choice=body.querySelector(selectedSlot(ranchSelected));
      (focus || choice || teamGrid.querySelector('[data-ranch-detail]') || query).focus({preventScroll:true});
    }

    function inn(notice='',focusSelector) {
      const body=page();
      message(body,notice);
      const offer=TownEconomy.restStatus(story);
      const welcome=document.createElement('p');welcome.textContent='おかえり。旅から戻ると、あの三つの卓で新しい話が聞けるよ。ここでひと休みしていくかい？';body.append(welcome);
      body.append(summary('休息の料金',offer.fee===0?'無料':coins(offer.fee)));
      const benefit=story.difficultyId==='iron'
        ? '生存している仲間のHPとMPを回復します。'
        : '仲間のHPとMPを回復し、戦闘不能の仲間を起こします。';
      body.append(element('p',benefit,'town-muted'));
      if(offer.reason)body.append(element('p',offer.reason,'town-muted'));
      const rest=button('休息する','primary town-inline',()=>{
        confirm('休息する',[offer.fee===0?'無料で休息します。':coins(offer.fee)+'で休息します。'],
          ()=>TownEconomy.rest(story),inn,'#townRest');
      });
      rest.id='townRest';
      rest.disabled=!offer.enabled;
      body.append(rest);
      show(id,title,body,footer(),back);
      body.querySelector(focusSelector || '#townRest:not(:disabled)')?.focus({preventScroll:true});
    }

    if(kind==='ranch')ranch();
    else if(kind==='inn')inn();
    else if(kind==='equipment')ui.direct&&memberUid?gearDetail():gearRoster();
    else store();
  }

  return Object.freeze({open});
})();
