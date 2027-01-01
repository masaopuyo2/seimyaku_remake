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
    let mode=kind==='equipment'?'gear':'buy',selected=null,memberUid=ui.uid ?? null;
    const screens=new Map();
    const memo=key=>{if(!screens.has(key))screens.set(key,{query:'',top:0,category:'all',selected:null,quantity:1});return screens.get(key)};
    let shopCategory='all',gearReturn=ui.direct?back:null;
    const weaponName=id=>BattleData.WEAPONS[id]?.name||'装備なし';
    function restorePosition(node,state){
      const child=node.firstElementChild;
      node.scrollTop=state.top;
      node.onscroll=()=>{if(node.isConnected&&child?.parentNode===node)state.top=node.scrollTop};
    }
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

    function confirm(actionTitle,lines,action,render,focusSelector,itemId) {
      const body=page();
      body.classList.add('jr-confirm');
      let submitted=false;
      for(const line of lines)body.append(element('p',line,'town-confirm-line'));
      if(itemId)body.firstElementChild.prepend(ItemArt.inline(itemId));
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
      const heading=element('h3'),caption=element('span',row.name);
      if(group==='item')caption.prepend(ItemArt.inline(row.id));
      heading.append(caption);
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
          if(selling && completed && result.total>0)window.GameSound?.play('gold');
          return result;
        },(text,focus)=>{state.quantity=completed?1:chosen;store(text,focus)},focusSelector,group==='item'?row.id:null);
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
        name.append(group==='item'?ItemArt.icon(product.id,glyph,'town-product-icon'):glyph,element('strong',product.name));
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

    function ranchPlan(uid,move,removed=[],source=story) {
      const unavailable=message=>({ok:false,message});
      if(source.flags?.audienceComplete!==true)return unavailable('星灯城で謁見したあとに利用できます。');
      if(!Companions.canArrangeParty(source))return unavailable('出撃する仲間は街の預かり所で変更できます。');
      const active=Companions.activeParty(source);
      const isActive=active.some(mon=>mon.uid===uid);
      const target=source.roster.find(mon=>mon.uid===uid);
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
      const uids=team.map(mon=>mon.uid);
      if(slots>Companions.CAPACITY)return {...unavailable('出撃枠が足りません。'),slots,uids};
      if(!team.some(mon=>mon.hp>0))return {...unavailable('戦える仲間を1体以上、出撃に残してください。'),slots,uids};
      return {ok:true,slots,uids};
    }

    function ranchCommit(uid,move,removed,prior,source=story) {
      const current=Companions.activeParty(source).map(mon=>mon.uid);
      if(prior.length!==current.length || current.some((id,i)=>id!==prior[i]))
        return {ok:false,message:'出撃メンバーが変わりました。選び直してください。'};
      const plan=ranchPlan(uid,move,removed,source);
      if(!plan.ok)return plan;
      if(!Companions.setParty(source,plan.uids))return {ok:false,message:'出撃メンバーを変更できませんでした。'};
      const name=memberName(source.roster.find(mon=>mon.uid===uid));
      return {ok:true,message:name+({deposit:'を預かり所に預けた。',withdraw:'を出撃に加えた。',exchange:'を出撃メンバーと交換した。'}[move])};
    }

    function liveRanchPanel(body) {
      return body.isConnected && body.closest('dialog')?.open!==false && isHere?.()!==false;
    }

    function ranchIdentity(mon) {
      const def=BattleData.SPECIES[mon.species];
      return memberName(mon)+'　Lv. '+mon.lv+' ＋'+mon.plus+'　'+BattleData.RANKS[def.rank]+'ランク　'+
        BattleData.SIZES[def.size]+' '+Companions.speciesSlots(mon.species)+'枠　No. '+mon.uid;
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

    // One visit keeps its search and selection, but never retains live member
    // references across a save. The town transaction replaces the roster.
    function memberPanels(){
      // The menu can outfit reserves in town. A shortcut from a party
      // profile is restricted to the deployed member that opened it.
      const gearMenu=kind==='equipment';
      const directGear=gearMenu&&ui.direct;
      const state=ui.uid==null?{}:{uid:ui.uid,reveal:true};
      const panel=style=>element('section',null,'ep-plate '+style);
      const view=style=>element('div',null,'ep-view '+style);
      const label=(text,style)=>element('span',text,style);
      const who=m=>memberName(m)+' #'+m.uid;
      const member=(uid,s=story)=>s.roster.find(m=>m.uid===uid);
      const cost=m=>Companions.speciesSlots(m.species);
      const total=rows=>rows.reduce((n,m)=>n+cost(m),0);
      const rowRef=uid=>'.ep-card[data-member="'+uid+'"]';
      const teamRef=uid=>'[data-ranch-detail="'+uid+'"]';
      const reject=message=>({ok:false,message});
      const stale='仲間の情報が変わりました。選び直してください。';
      const blocked='別の画面に新しい記録があります。読み込み直してください。';
      const focus=node=>node?.focus({preventScroll:true});
      let busy=false;
      const step=(id,label,run,primary=false)=>({id,label,run,primary,stay:true});
      const goBack=cancel=>step('townBack','戻る',()=>{if(!busy)cancel()});
      const canEdit=()=>!readOnly&&story.flags?.audienceComplete===true&&
        (gearMenu?(!directGear||Companions.activeParty(story).some(m=>m.uid===memberUid)):Companions.canArrangeParty(story));
      async function edit(body,apply,done){
        if(busy||!liveRanchPanel(body)||readOnly)return;
        if(!canEdit()||canCommit?.()===false)return done(blocked,false);
        busy=true;
        let result,ok=false;
        try{
          const commit=gearMenu?ui.commitGear:ui.commit;
          ok=await commit(draft=>{
            if(!liveRanchPanel(body)||!canEdit()||!draft.flags?.audienceComplete)return false;
            if(directGear&&!Companions.activeParty(draft).some(m=>m.uid===memberUid))return false;
            result=apply(draft);
            return result.ok;
          });
        }catch{ok=false}
        busy=false;
        if(body.isConnected&&body.closest('dialog')?.open!==false){
          const message=ok||result?.ok===false?result.message:'保存できませんでした。変更していません。';
          done(message,ok);
        }
      }

      // Keep the live selection and the quote together until the transaction
      // finishes. Cancelling only dismisses the quote, without rebuilding the board.
      function review(trigger,heading,body,verb,submit,disabled=false){
        if(!trigger?.isConnected||busy)return;
        const popup=element('dialog',null,'ep-hint rk-review');
        popup.id='ranchReview';
        popup.setAttribute('aria-labelledby','ranchReviewTitle');
        const head=element('div',null,'rk-line'),title=element('h3',heading);
        title.id='ranchReviewTitle';
        const close=button('×','rk-x',()=>dismiss());
        close.id='ranchReviewClose';close.setAttribute('aria-label','閉じる');
        head.append(title,close);
        const actions=element('div',null,'ep-hint-nav');
        const cancel=button('戻る',null,()=>dismiss());
        cancel.id='townCancel';cancel.autofocus=true;
        const yes=button(verb,'primary',async()=>{
          if(busy||yes.disabled||!popup.open||!popup.isConnected)return;
          yes.disabled=true;
          try{await submit()}finally{dismiss()}
        });
        yes.id='townConfirm';yes.disabled=disabled;
        actions.append(cancel,yes);
        popup.append(head,body,actions);
        const dismiss=WhistleRoster.workshopDialog(trigger,popup,null,null,()=>!busy);
      }

      function portrait(m){
        const img=image(m.species,m.uid);
        img.alt='';img.draggable=false;
        return img;
      }
      function profile(m,notice='',extra=false){
        const box=panel('rk-profile');
        box.setAttribute('aria-live','polite');
        if(!m){
          box.append(label(notice||'仲間の顔を選んでください。'));
          return box;
        }
        const def=BattleData.SPECIES[m.species],active=story.party.includes(m.uid);
        const name=element('strong',memberName(m));
        const line=element('div',null,'rk-line');
        line.append(name,label('#'+m.uid));
        const traits=def.family+'　'+BattleData.ELEMENTS[def.element].name+'属性';
        const flags=[active?'出撃中':'控え',m.hp<=0?'戦闘不能':'HP '+m.hp,
          m.favorite?'♥':'',m.breedProtected?'保護中':'',m.awakened?'✦覚醒':''];
        const info=element('div',null,'rk-copy');
        info.append(line,label('Lv.'+m.lv+' ＋'+m.plus+'　'+BattleData.RANKS[def.rank]+'ランク　'+
          BattleData.SIZES[def.size]+'・'+cost(m)+'枠','rk-tags'),
          label(flags.filter(Boolean).join('　'),'rk-flags'));
        if(extra)info.append(label(def.name+' ・ '+traits));
        box.append(portrait(m),info);
        if(notice){
          const note=label(notice,'rk-note');
          note.id='ranchActionStatus';
          box.append(note);
        }
        return box;
      }

      // A single card spans its true number of slots, including during swaps.
      function strip(rows,caption,count,choose,swapping=false){
        const root=panel('rk-team'),head=element('div',null,'rk-line');
        head.append(element('b',caption),typeof count==='string'?label(count):count);
        const slots=element('div',null,'rk-slots');
        slots.setAttribute('role','group');
        slots.setAttribute('aria-label',caption);
        const used=total(rows);
        slots.style.setProperty('--rk-count',Math.max(used,Companions.CAPACITY));
        for(const m of rows){
          const control=choose?button(null,'rk-member',()=>{
            if(liveRanchPanel(root)&&!busy)choose(m,control);
          }):element('div',null,'rk-member');
          control.style.gridColumn='span '+cost(m);
          control.title=ranchIdentity(m);
          control.setAttribute('aria-label',control.title+(m.hp<=0?'　戦闘不能':''));
          if(choose){
            control.dataset[swapping?'ranchSwap':'ranchDetail']=m.uid;
            control.setAttribute('aria-pressed',String(!swapping&&m.uid===state.uid));
          }
          if(choose&&!swapping){
            let timer;
            control.onpointerdown=e=>{
              if(e.button!==0||!e.isPrimary)return;
              control.onpointermove=event=>{
                if(Math.hypot(event.clientX-e.clientX,event.clientY-e.clientY)>10)clearTimeout(timer);
              };
              timer=setTimeout(()=>{
                if(!liveRanchPanel(root)||busy)return;
                state.uid=m.uid;
                details(m.uid,teamRef(m.uid));
              },530);
            };
            for(const ev of ['pointercancel','pointerup','pointerleave'])control.addEventListener(ev,()=>clearTimeout(timer));
            control.oncontextmenu=e=>e.preventDefault();
          }
          // A shared nickname cannot identify two different outgoing members.
          const duplicate=rows.some(other=>other!==m&&memberName(other)===memberName(m));
          const caption=label(duplicate?'#'+m.uid:memberName(m),'rk-caption');
          control.append(portrait(m),caption);
          if(swapping)control.append(label('✓ 控えへ','rk-out'));
          if(m.hp<=0)control.append(label('戦闘不能','rk-fallen'));
          if(cost(m)>1)control.append(label(cost(m)+'枠','rk-size'));
          slots.append(control);
        }
        for(let i=used;i<Companions.CAPACITY;i++)slots.append(label('空き','rk-vacant'));
        root.append(head,slots);
        return root;
      }

      function home(notice='',ref){
        const body=element('div',null,'ep-sheet rk-home');
        const pick=(m,fromTeam=false)=>{
          if(!liveRanchPanel(body)||busy)return;
          state.uid=m.uid;
          home('',fromTeam?teamRef(m.uid):rowRef(m.uid));
        };
        const board=WhistleRoster.board(story,state,{show,
          onPick:m=>pick(m),onDetail:m=>{
            if(!liveRanchPanel(body)||busy)return;
            state.uid=m.uid;
            details(m.uid,rowRef(m.uid));
          },redraw:()=>home()
        });
        const team=Companions.activeParty(story);
        const m=member(state.uid),active=team.includes(m);
        const used=total(team),capacity=TownEconomy.capacity(story);
        const offer=TownEconomy.expansion(story);
        const expand=button('所持 '+story.roster.length+' / '+capacity+(offer?'　拡張':'　上限'),'rk-expand',()=>{
          if(liveRanchPanel(body)&&!busy)expandCapacity();
        });
        expand.id='townExpand';expand.setAttribute('aria-haspopup','dialog');
        expand.disabled=!canEdit()||!offer;
        const squad=strip(team,'出撃中　'+used+' / 4枠',expand,m=>pick(m,true));
        const actions=[back?goBack(back):{id:'townBack',label:'戻る'}];
        const disabled=[];
        let hint='';
        if(m){
          const uid=m.uid;
          actions.push(step('ranchDetails','詳細',()=>details(uid,'#ranchDetails')));
          const move=active?'deposit':'withdraw',plan=ranchPlan(uid,move);
          const swap=!active&&team.length&&canEdit()&&!ranchExchangeReason(m,team);
          if(swap)actions.push(step('ranchExchange','交換へ',()=>transfer(m,'exchange'),!plan.ok));
          const id=active?'ranchDetailDeposit':'ranchWithdraw';
          actions.push(step(id,active?'預ける':'引き出す',()=>transfer(m,move),plan.ok));
          if(!canEdit()||!plan.ok)disabled.push(id);
          if(readOnly)hint='閲覧のみ。編成は街の預かり所で変更できます。';
          else if(!plan.ok){
            hint=plan.slots>4?'あと'+(plan.slots-4)+'枠必要です。'+(swap?'出撃中の仲間と交換できます。':ranchExchangeReason(m,team)):plan.message;
          }else hint='出撃枠　'+used+' → '+plan.slots+' / 4枠';
        }
        const status=notice&&disabled.length&&notice!==hint?notice+'\n'+hint:notice||hint;
        body.append(board,squad,profile(m,status));
        show('r47Ranch',title,body,actions,back);
        for(const id of disabled){
          const button=document.getElementById(id);
          button.disabled=true;
          button.setAttribute('aria-describedby','ranchActionStatus');
        }
        focus((ref&&document.querySelector(ref+':not(:disabled)'))||body.querySelector(rowRef(state.uid))||
          body.querySelector(teamRef(state.uid))||body.querySelector('button:enabled'));
      }

      function expandCapacity(){
        const offer=TownEconomy.expansion(story),gold=story.gold,cap=TownEconomy.capacity(story);
        if(!offer||!canEdit())return;
        const body=element('div',null,'rk-check rk-capacity');
        const enough=gold>=offer.fee;
        const line=(key,value,after)=>{
          const row=element('div',null,'rk-price');
          row.append(label(key),label(value));
          if(after)row.append(label('→'),element('b',after));
          return row;
        };
        body.append(label('出撃中を含む仲間　'+story.roster.length+'体','rk-held'),
          line('所持上限',cap+'体',offer.next+'体'),
          line('拡張費用',coins(offer.fee)),
          line('所持金',coins(gold),enough?coins(gold-offer.fee):null),
          label(enough?'仲間は最大999体まで預かれます。':'あと'+coins(offer.fee-gold)+'必要です。','rk-note'));
        const leave=msg=>home(msg,'#townExpand');
        review(document.getElementById('townExpand'),'預かり所の拡張',body,'拡張する',()=>edit(body,draft=>{
          const current=TownEconomy.expansion(draft);
          if(current?.fee!==offer.fee||current.next!==offer.next||TownEconomy.capacity(draft)!==cap||draft.gold!==gold)
            return reject('拡張費用か残金が変わりました。');
          return TownEconomy.expand(draft);
        },leave),!enough);
      }

      function transfer(m,move){
        if(!canEdit()||busy||member(m.uid)!==m)return;
        const swap=move==='exchange',uid=m.uid;
        const team=Companions.activeParty(story),prior=team.map(row=>row.uid);
        const snapshot=s=>JSON.stringify([s.party,...[...prior,uid].map(id=>{
          const r=member(id,s);
          return r&&[r.species,r.nickname,r.lv,r.plus,r.hp];
        })]);
        const before=snapshot(story);
        const oldIndex=state.rows.findIndex(row=>row.uid===uid);
        const verb=move==='deposit'?'預ける':'引き出す';
        const backTo=swap?'#ranchExchange':move==='deposit'?'#ranchDetailDeposit':'#ranchWithdraw';
        const cancel=()=>home('',backTo);
        const apply=(body,removed=[])=>edit(body,draft=>{
          if(before!==snapshot(draft))return reject('出撃メンバーが変わりました。選び直してください。');
          return ranchCommit(uid,move,removed,prior,draft);
        },(message,ok)=>{
          if(ok&&oldIndex>=0)state.nearest=oldIndex;
          home(message,ok?null:backTo);
        });
        const used=total(team);
        if(!swap){
          const plan=ranchPlan(uid,move);
          if(!plan.ok)return home(plan.message);
          const body=element('div',null,'rk-check');
          body.append(profile(m,'',true),
            strip(team,'現在の出撃',used+' / 4枠'),
            strip(plan.uids.map(id=>member(id)),'変更後の並び',used+' → '+plan.slots+' / 4枠'));
          review(document.querySelector(backTo),'編成の確認',body,verb,()=>apply(body));
          return;
        }
        const body=view('rk-swap');
        const editor=panel('rk-editor'),removed=new Set();
        const count=label(''),sum=element('div',null,'rk-sum');
        const preview=element('div',null,'rk-preview');
        const check=panel('rk-result');
        check.id='ranchExchangeStatus';check.setAttribute('role','status');
        function update(){
          const plan=ranchPlan(uid,move,[...removed]);
          const outgoing=team.filter(row=>removed.has(row.uid));
          const next=used-total(outgoing)+cost(m);
          const rows=plan.uids?.map(id=>member(id))||[...team,m];
          count.textContent=removed.size+'匹選択　−'+total(outgoing)+'枠';
          sum.replaceChildren(label('現在 '+used+'枠'),label('−'+total(outgoing)+' ＋'+cost(m)),label('交換後 '+next+' / 4枠'));
          preview.replaceChildren(strip(rows,'交換後の並び',!removed.size?'未選択':next>4?'枠不足':next+' / 4枠'));
          check.replaceChildren(element('b',plan.ok?memberName(m)+'を'+(plan.uids.indexOf(uid)+1)+'番目に配置。':
            next>4?'あと'+(next-4)+'枠必要です。控えに移す仲間を選んでください。':plan.message));
          if(outgoing.length)check.append(label('控えへ　'+outgoing.map(who).join(' ・ ')));
          else check.append(label('出撃中の仲間を複数選べます。もう一度押すと選択を解除します。'));
          document.getElementById('ranchExchangeConfirm').disabled=!plan.ok;
        }
        const choose=strip(team,'控えへ移す仲間',count,(row,control)=>{
          if(removed.has(row.uid))removed.delete(row.uid);else removed.add(row.uid);
          control.setAttribute('aria-pressed',String(removed.has(row.uid)));
          update();
        },true);
        editor.append(profile(m),sum,choose,preview);
        body.append(editor,check);
        show('town-ranch-exchange','出撃メンバーと交換',body,[
          goBack(cancel),step('ranchExchangeConfirm','この組み合わせで交換',()=>{
            if(!document.getElementById('ranchExchangeConfirm')?.disabled)apply(body,[...removed]);
          },true)
        ],()=>{if(!busy)cancel()});
        document.getElementById('ranchExchangeConfirm').setAttribute('aria-describedby',check.id);
        update();
        focus(document.getElementById('townBack'));
      }

      function details(uid,ref,manage=false,notice='',target){
        const m=member(uid);
        if(!m)return home(stale);
        const body=WhistleRoster.memberView(story,m,state,{portrait:portrait(m),notice,manage,management});
        const oldIndex=state.rows.findIndex(row=>row.uid===uid);
        const leave=()=>{
          if(busy)return;
          if(oldIndex>=0&&state.changed)state.nearest=oldIndex;
          delete state.changed;
          home('',ref);
        };
        function management(root){
          const refresh=(selector,message='')=>{
            state.changed=true;
            details(uid,ref,true,message,selector);
          };
          const actions=element('div',null,'rk-management');
          const gear=button('装備　'+(m.weapon?weaponName(m.weapon):'なし'),null,()=>equipment(uid,()=>refresh('#ranchGear')));
          gear.id='ranchGear';gear.disabled=!canEdit();
          actions.append(gear);
          const identity=element('div',null,'ln-actions');
          if(ui.rename){
            const rename=button(m.nickname?'名前を変える':'名前をつける',null,()=>{
              if(liveRanchPanel(body)&&!busy&&canEdit())ui.rename(m,()=>refresh('#ranchRename'));
            });
            rename.id='ranchRename';rename.disabled=!canEdit();
            identity.append(rename);
          }
          identity.append(Lineage.button(story,m));
          actions.append(identity);
          for(const [key,text,id] of [['favorite','♥ お気に入り','ranchFavorite'],['breedProtected','配合保護','ranchProtect']]){
            const on=!!m[key];
            const again=(notice='')=>refresh('#'+id,notice);
            const commit=box=>edit(box,draft=>{
              const row=member(uid,draft);
              if(!row||row.species!==m.species||!!row[key]!==on)return reject(stale);
              row[key]=!on;
              return {ok:true,message:text+(on?'を解除しました。':'を設定しました。')};
            },again);
            const control=button(text+(on?'解除':''),null,()=>{
              if(busy||!liveRanchPanel(body))return;
              if(!on)return commit(body);
              const box=element('div',null,'rk-check');
              box.append(profile(m,'',true),element('p',key==='breedProtected'?
                'この仲間を配合の親に使えるようになります。配合すると手元を離れます。':'お気に入りの印を外します。','ep-plate rk-receipt'));
              review(control,text+'を解除',box,'解除する',()=>commit(box));
            });
            control.id=id;control.disabled=!canEdit();
            control.setAttribute('aria-pressed',String(on));
            actions.append(control);
          }
          actions.append(label('♥は整理用です。配合保護は親としての消費を防ぎます。人生縛りの戦闘ロストは防げません。','rk-help'));
          const art=panel('rk-art'),options=element('div',null,'ep-tabs');
          art.dataset.artScope='member';art.dataset.artUid=uid;
          const pin=story.artPins?.[uid]||'default';
          art.append(element('b','この仲間の絵柄　'+(MonsterArt.mode(uid,story)==='classic'?'クラシック':'リマスター')+
            (pin==='default'?'・全体設定':'・固定')));
          for(const [mode,text] of [['default','全体設定'],['remaster','リマスター'],['classic','クラシック']]){
            const option=button(text,null,()=>{
              if(pin===mode)return;
              edit(body,draft=>{
                if(member(uid,draft)?.species!==m.species||(draft.artPins?.[uid]||'default')!==pin||
                  !Story.setArt(draft,uid,mode))return reject(stale);
                return {ok:true,message:'絵柄を変更しました。'};
              },notice=>refresh('[data-art-mode="'+mode+'"]',notice));
            });
            option.dataset.artMode=mode;option.disabled=!canEdit();
            option.setAttribute('aria-pressed',String(pin===mode));
            options.append(option);
          }
          art.append(options);
          root.append(actions,art);
        }
        show('town-ranch-detail','仲間の詳細',body,[goBack(leave)],leave);
        focus((target&&body.querySelector(target))||body.querySelector('.ep-tabs [aria-pressed="true"]'));
      }

      function confirmGear(action,quote,verb,done){
        const m=member(quote.uid);
        if(!m||!quote.ok)return;
        const confirm=element('div',null,'rk-check rk-gear-check');
        for(const change of quote.members){
          const box=panel('rk-receipt');
          box.append(element('strong',change.name+' #'+change.uid),
            element('b',weaponName(change.old)+' → '+weaponName(change.next)));
          const deltas=Object.entries(statLabels).filter(([k])=>change.before[k]!==change.after[k]);
          const values=element('div',null,'rk-gear-values');
          for(const [k,name] of deltas)values.append(label(name+' '+change.before[k]+' → '+change.after[k]));
          box.append(deltas.length?values:label('能力値は変わりません。'));
          const loss=element('div',null,'rk-gear-loss');
          for(const [k,key] of [['hp','newHp'],['mp','newMp']])if(change[k]>change[key])
            loss.append(label('現在'+k.toUpperCase()+' '+change[k]+' → '+change[key],'rk-note'));
          if(loss.childElementCount)box.append(loss);
          for(const [weapon,note] of [[change.old,'外れる効果'],[change.next,'付く効果']]){
            const effect=BattleData.WEAPONS[weapon]?.effect;
            if(effect)box.append(label(note+'　'+effect));
          }
          confirm.append(box);
        }
        if(m.weapon)confirm.append(label(weaponName(m.weapon)+'は未装備に戻ります。'));
        review(action,'装備の確認',confirm,verb,()=>
          edit(confirm,draft=>TownEconomy.applyGear(draft,quote),done));
      }

      // The journal and the keeper use the same compact equipment picker.
      function equipment(uid,leave){
        const body=view('rk-gear');
        const m=member(uid);
        if(!m||!canEdit())return leave();
        const rows=TownEconomy.gear(story,uid).rows.sort((a,b)=>Number(b.equipped)-Number(a.equipped));
        const found=element('div',null,'rk-found'),buttons=element('div',null,'ep-tabs');
        const info=panel('rk-weapon');
        let pageIndex=0,choice=0,donor=null,reviewSelection;
        const input=RUI.search('武器・効果・装備者・#番号','',()=>{pageIndex=choice=0;donor=null;render()});
        input.onkeydown=e=>{
          e.stopPropagation();
          if(!e.isComposing&&e.keyCode!==229&&e.key==='Enter'){e.preventDefault();input.blur()}
        };
        const clear=button('解除',null,()=>{input.value='';input.oninput({})});
        const search=element('div',null,'rk-search');search.append(input,clear);
        const back=()=>{if(!busy)leave()};
        if(rows.length)body.append(search);
        body.append(found,buttons,info);
        function render(){
          const words=Individual.text(input.value).trim().split(/\s+/u);
          const list=rows.filter(row=>{
            const text=Individual.text([row.name,row.description,...row.owners.map(identity)].join(' '));
            return words.every(word=>/^#\d+$/.test(word)?row.owners.some(m=>m.uid===Number(word.slice(1))):text.includes(word));
          });
          const pages=Math.max(1,Math.ceil(list.length/4));
          found.replaceChildren();
          for(const [i,row] of list.slice(pageIndex*4,pageIndex*4+4).entries()){
            const control=button(null,null,()=>{choice=i;donor=null;render();focus(found.children[i])});
            control.append(gearName(row),label(row.equipped?'装備中':'未装備 '+row.stock+' / '+row.count));
            control.dataset.townGear=row.id;
            control.setAttribute('aria-pressed',String(choice===i));
            found.append(control);
          }
          const turn=direction=>{
            pageIndex+=direction;choice=0;donor=null;render();focus(found.firstElementChild);
          };
          const previous=button('‹ 前へ',null,()=>turn(-1)),next=button('次へ ›',null,()=>turn(1));
          previous.disabled=!pageIndex;next.disabled=pageIndex>=pages-1;
          buttons.replaceChildren(previous,label((pageIndex+1)+' / '+pages),next);
          buttons.hidden=pages===1;found.hidden=!found.childElementCount;
          const row=list[pageIndex*4+choice];
          const action=document.getElementById('ranchGearReview');
          reviewSelection=null;action.disabled=!row?.enabled;
          action.textContent=row?.equipped?'武器を外す':row&&!row.stock?'付け替える':'装備する';
          info.replaceChildren(element('strong',who(m)+'　'+weaponName(m.weapon)));
          if(!row){
            info.append(label(!rows.length?'所持している武器はありません。':'該当なし。検索を解除してください。'));
            return;
          }
          info.append(element('b',row.name+'　評価 '+format(row.score)),label(row.description),label(changes(row)));
          if(row.reason)info.append(label(row.reason,'rk-note'));
          if(row.owners.length){
            if(donor===null){
              const exact=words.find(word=>/^#\d+$/.test(word));
              const preferred=row.equipped?uid:Number(exact?.slice(1));
              donor=Math.max(0,row.owners.findIndex(owner=>owner.uid===preferred));
            }
            const cycle=element('div',null,'rk-donor');
            const jump=direction=>{
              donor=(donor+direction+row.owners.length)%row.owners.length;
              render();
              focus(info.querySelector(direction<0?'button:first-child':'button:last-child'));
            };
            const held=row.owners[donor];
            if(row.owners.length>1)cycle.append(button('‹',null,()=>jump(-1)));
            cycle.append(label((row.stock||row.equipped?'装備中　':'外す相手　')+who(held)+'　'+(donor+1)+' / '+row.owners.length));
            if(row.owners.length>1)cycle.append(button('›',null,()=>jump(1)));
            info.append(cycle);
          }
          reviewSelection=()=>{
            if(!liveRanchPanel(body)||busy||action.disabled)return;
            if(member(uid)!==m)return leave();
            const from=row.equipped||row.stock?null:row.owners[donor].uid;
            const quote=TownEconomy.gearPlan(story,uid,row.equipped?null:row.id,from);
            if(!quote.ok){info.replaceChildren(label(quote.message));return}
            confirmGear(action,quote,action.textContent,(msg,ok)=>{
              if(ok)leave();
              else{render();info.prepend(label(msg,'rk-note'))}
            });
          };
        }
        function openList(){
          show('town-gear-detail','武器を選ぶ',body,[
            goBack(back),step('ranchGearReview','装備する',()=>reviewSelection?.(),true)
          ],back);
          render();
          focus(found.children[choice]||document.getElementById('townBack'));
        }
        openList();
      }
      if(directGear)return equipment(memberUid,back);
      if(gearMenu)return WhistleEquipment.open(story,{show,back,image,readOnly,confirmGear,
        live:body=>!busy&&liveRanchPanel(body)});
      home();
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

    if(kind==='ranch'||(kind==='equipment'&&(!ui.direct||(memberUid&&back&&!readOnly&&story.flags?.audienceComplete))))memberPanels();
    else if(kind==='inn')inn();
    else if(kind==='equipment')ui.direct&&memberUid?gearDetail():gearRoster();
    else store();
  }

  return Object.freeze({open});
})();
