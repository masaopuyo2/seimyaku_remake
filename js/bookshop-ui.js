// The bookseller and the player's collection use the same zero-SP preview.
// The game owns the save transaction. No action here changes the live roster.
window.BookshopUI=(()=>{
  'use strict';
  const el=(...args)=>RUI.el(...args);
  const button=(...args)=>RUI.button(...args);
  const fmt=n=>n.toLocaleString('ja-JP');
  const coins=n=>fmt(n)+' G';
  const name=id=>BattleData.SKILLS[id].name+'の書';
  const note=id=>SkillBooks.catalog.notes[id]||'「'+BattleData.SKILLS[id].name+'」を0 SPで覚える。';
  const member=m=>m.nickname||BattleData.SPECIES[m.species].name;
  const star=id=>id===SkillBooks.shop.id||id===SkillBooks.shop.upper;
  const warning=()=>el('p',SkillBooks.shop.warning,'bk-warning');
  const page=()=>el('section',null,'jr-page bk-page');
  const held=(s,id)=>SkillBooks.count(s,id);
  const pending=(s,id)=>s.skillBooks.pending[id]||0;
  const action=(id,label,run,primary=false)=>({id,label,primary,stay:true,run});
  const backTo=fn=>fn?action('bookBack','戻る',fn):{label:'閉じる'};
  const msg=(text,error=false)=>{
    const node=el('p',text,error?'bk-error':'bk-receipt');
    node.setAttribute('role','status');
    return node;
  };
  const fail='保存できませんでした。変更は反映されていません。';
  const lessons=[
    ['スキルの書','いらっしゃい。お前さん、相棒に新しいスキルを教えてみんか？',
      '書は一冊で一体に使えるぞ。買ってすぐに使ってもいいし、あとで「道具」の「スキルの書」から選んでもいい。'],
    ['スキルの育て方','覚えたてのスキルは0 SPじゃ。「スキル育成」でSPを振ると、技が身につくぞ。',
      'どんな技を覚えるか、買う前に書の中をのぞいてみるといい。'],
    ['枠がいっぱいなら','空きがなくても、書で覚えたスキルは「保留系統」に入るから安心しな。',
      'ただし、保留中は効果がなく、配合でも継げん。「スキル育成」で使いたい系統を入れ替えるんじゃ。']
  ];
  const marker=()=>{
    const mark=el('span',null,'bk-icon');
    mark.setAttribute('aria-hidden','true');
    return mark;
  };
  // A small hanging shop sign above the original door. Neither art mode
  // adds a footprint, a new NPC, or a collision to an existing save.
  function sign(c,classic){
    c.save();
    c.translate(232,classic?43:44);
    const fill=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    const ink='#261d2c',gold=classic?'#e8ac5c':'#ffc067',wood='#804937';
    fill(ink,-13,-8,27,16);fill(ink,-11,-10,23,20);
    fill(wood,-12,-7,25,14);fill(wood,-10,-9,21,18);
    fill(gold,-11,-7,23,14);fill(gold,-10,-8,21,16);
    fill('#163446',-10,-6,21,12);fill('#163446',-9,-7,19,14);
    for(const d of [-1,1]){
      for(let x=1;x<=7;x++){
        const y=x<=2?-3:-4;
        fill('#994132',d*x,y+1,1,8);
        fill(x===1?'#e6b669':'#fff2be',d*x,y,1,7);
        if(x>2&&x<7){fill('#a98253',d*x,y+2,1,1);fill('#a98253',d*x,y+4,1,1);}
      }
      fill('#fff0ab',d*10,0,1,1);
    }
    fill('#fed77c',0,-2,1,7);
    fill('#ff7f52',3,1,2,5);
    c.restore();
  }
  function detail(id,{warn=true}={}){
    const skill=Companions.skillView({id,points:0});
    const box=el('section',null,'bk-detail'),title=el('h3',null,'bk-name');
    title.append(marker(),el('strong',name(id)),el('small','最大 '+skill.max+' SP'));
    box.append(title,el('p',note(id),'bk-note'));
    if(warn&&star(id))box.append(warning());
    const list=el('div',null,'bk-tiers');
    for(const t of skill.tiers){
      const expandable=!!t.description&&t.description!==t.name;
      const row=el(expandable?'details':'div',null,'bk-tier');
      const line=el(expandable?'summary':'div',null,'bk-stage');
      line.append(el('span',t.points+' SP','bk-sp'),el('span',t.name,'bk-skill'));
      if(t.mp!=null)line.append(el('small','MP '+t.mp));
      row.append(line);
      if(expandable)row.append(el('p',t.description,'bk-desc'));
      list.append(row);
    }
    box.append(list);
    return box;
  }
  function inventoryButton(owner,run){
    const ids=[...SkillBooks.acquired(owner)];
    const total=ids.reduce((sum,id)=>sum+held(owner,id),0);
    const waiting=ids.reduce((sum,id)=>sum+pending(owner,id),0);
    const b=button('',run,'jr-row-button bk-inventory');
    b.id='inventoryBooks';
    const copy=el('span',null,'jr-row-copy');
    copy.append(el('strong','スキルの書'),el('small','所持 '+fmt(total)+'冊　発見 '+ids.length+'種'+(waiting?'　受取待ち '+fmt(waiting)+'冊':'')));
    b.append(marker(),copy,el('span',null,'jr-arrow'));
    return b;
  }
  function open(owner,ui){
    const {shop,back,here,show,commit,field}=ui;
    const stock=()=>SkillBooks.shop.items(owner,s=>CampaignStory.surfaceComplete(s));
    const discovered=()=>[...SkillBooks.acquired(owner)];
    const funds=()=>coins(owner.gold);
    let query='',scroll=0,chosen=null,busy=false;
    let records=!shop&&!discovered().some(id=>held(owner,id));
    const scrollBox=()=>document.getElementById('dialogBody');
    const active=body=>body.isConnected&&!!body.closest('dialog')?.open&&here();
    async function perform(body,fn,finish){
      if(busy||!active(body))return;
      busy=true;
      let ok=false;
      try{ok=await commit(fn);}
      catch{ok=false;}
      finally{busy=false;}
      if(active(body))finish(ok);
    }
    function frame(body,right){
      const top=el('header',null,'bk-fixed');
      const bar=el('div',null,'bk-wallet');
      if(shop)bar.append(el('span','所持金'),el('strong',funds()));
      else bar.append(el('span','発見 '+discovered().length+'種'));
      if(right)bar.append(el('span',right,'bk-owned'));
      top.append(bar);
      if(shop)top.append(warning());
      body.append(top);
      return top;
    }
    function list(){
      const body=page();
      const ids=shop?stock().map(item=>item.id):discovered().reverse();
      const prices=shop?new Map(stock().map(item=>[item.id,item.gold])):null;
      const inventory=ids.filter(id=>held(owner,id)>0);
      const top=frame(body,shop?'全 '+ids.length+'種':'所持 '+inventory.length+'種');
      const tools=el('div',null,'bk-tools'),shelf=el('div',null,'bk-shelf');
      let last=null;
      function draw(){
        const q=RUI.norm(query);
        shelf.replaceChildren();
        last=null;
        for(const id of (!shop&&!records?inventory:ids)){
          const skill=BattleData.SKILLS[id];
          if(q&&!RUI.norm(name(id)+' '+skill.tiers.map(t=>t.label||BattleData.ACTIONS[t.id]?.name||'').join(' ')).includes(q))continue;
          const n=held(owner,id),waiting=pending(owner,id);
          const row=button('',()=>{
            if(!active(body))return;
            chosen=id;scroll=scrollBox().scrollTop;
            view(id);
          },'bk-row');
          row.dataset.book=id;
          const copy=el('span',null,'bk-copy');
          copy.append(el('strong',name(id)));
          const meta=el('span',null,'bk-meta');
          meta.append(el('small',(shop?'所持 ':'')+fmt(n)+'冊'+(waiting?' ＋待ち '+fmt(waiting)+'冊':'')));
          if(shop)meta.append(el('b',coins(prices.get(id)),owner.gold<prices.get(id)?'bk-low':''));
          copy.append(meta);
          row.append(marker(),copy);
          if(!shop&&!n)row.classList.add('bk-used');
          if(id===chosen)last=row;
          shelf.append(row);
        }
        if(!shelf.childElementCount)shelf.append(el('p',q?'該当する書がありません。':'未使用の書はありません。「発見済み」で内容を読めます。','bk-empty'));
      }
      if(!shop){
        const filters=RUI.choice([['held','所持中'],['found','発見済み']],records?'found':'held',v=>{
          records=v==='found';draw();scrollBox().scrollTop=0;
        });
        tools.append(filters);
      }
      if(ids.length>8)tools.append(RUI.search('書名・技名で検索',query,value=>{
        query=value;draw();scrollBox().scrollTop=0;
      }));
      if(tools.childElementCount)top.append(tools);
      body.append(shelf);draw();
      show('list',shop?'継技の書房':'スキルの書',body,[backTo(back)],back);
      scrollBox().scrollTop=scroll;
      (last||shelf.querySelector('button'))?.focus({preventScroll:true});
    }
    function view(id,feedback='',error=false){
      if(!shop&&!SkillBooks.acquired(owner).has(id))return list();
      const body=page(),count=held(owner,id),waiting=pending(owner,id);
      const top=frame(body,'所持 '+fmt(count)+'冊');
      const buttons=[backTo(list)];
      if(feedback)top.append(msg(feedback,error));
      if(waiting)body.append(el('p','受取待ち '+fmt(waiting)+'冊。使うと自動で補充されます。','bk-note'));
      if(shop&&(!feedback||error)){
        const row=stock().find(item=>item.id===id);
        if(!row)return list();
        const gold=owner.gold,price=row.gold;
        const reason=count>=SkillBooks.limit?'所持上限です。':price>gold?'あと '+coins(price-gold)+' 必要です。':'';
        const receipt=el('div',null,'bk-quote');
        receipt.append(el('span','1冊 '+coins(price)),el('strong',gold>=price?'購入後 '+coins(gold-price):'所持金不足'));
        top.append(receipt);
        if(reason)top.append(el('p',reason,'bk-error'));
        else buttons.push(action('bookBuy','1冊買う',()=>{
          perform(body,draft=>draft.gold===gold&&held(draft,id)===count&&SkillBooks.buy(draft,id),
            ok=>view(id,ok?'1冊購入しました。支払い '+coins(price):fail,!ok));
        },true));
      }
      body.append(detail(id,{warn:!shop}));
      if(count&&(!shop||feedback&&!error)){
        buttons.push(action('bookUse','使う仲間を選ぶ',()=>targets(id),true));
      }
      show('detail',shop?(feedback&&!error?'購入完了':'書の購入'):'書の内容',body,buttons,list);
      document.getElementById('bookBack')?.focus({preventScroll:true});
    }
    function targets(id,state={}){
      const returnToBook=()=>view(id);
      function pick(){
        const party=Companions.activeParty(owner);
        const roster=field?party:[...party,...owner.roster.filter(m=>!party.includes(m))];
        const why=m=>SkillBooks.plan(m,id)?'':'すでにこのスキルを覚えています。';
        const grid=RUI.grid(owner,roster,state,m=>{
          if(active(grid)&&held(owner,id)>0&&!why(m))confirm(id,m,pick,state);
        },'使用前に確認',why,[],{parentNames:true});
        if(field)grid.prepend(el('small','探索中は出撃中の仲間に使えます。','bk-note'));
        show('target',name(id)+' ×'+fmt(held(owner,id)),grid,[backTo(returnToBook)],returnToBook);
      }
      pick();
    }
    function confirm(id,m,pick,state){
      const plan=SkillBooks.plan(m,id);
      if(!plan)return pick();
      const count=held(owner,id),wait=pending(owner,id);
      const reserve=plan.field==='reserveSkills',capacity=Companions.skillCapacity(BattleData.SPECIES[m.species].size);
      const body=page(),face=MonsterArt.image(m.species,m.uid),who=el('div',null,'bk-target');
      face.alt='';
      const about=el('div');
      about.append(el('strong',member(m)+' #'+m.uid),el('small','Lv.'+m.lv+'　＋'+m.plus+'　未使用 '+m.sp+' SP'));
      who.append(face,about);
      body.append(who,el('h3',name(id)+'を1冊使いますか？'));
      body.append(el('p','活動中 '+m.skills.length+' / '+capacity+'系統　→　'+(reserve?'保留系統':'活動中の系統')+'に0 SPで追加','bk-note'));
      if(reserve)body.append(el('p','枠がいっぱいです。保留中は効果がなく、配合で継承できません。スキル育成の「保留系統」で入れ替えられます。','bk-warning'));
      if(star(id))body.append(warning());
      body.append(el('p',wait?'受取待ちから1冊補充します。残り '+fmt(wait-1)+'冊待ち。':'所持数　'+fmt(count)+'冊 → '+fmt(count-1)+'冊','bk-quote'));
      const accept=action('bookLearn',reserve?'保留に追加':'覚える',()=>{
        perform(body,(draft,run)=>{
          const eligible=!field||Companions.activeParty(draft).some(mon=>mon.uid===m.uid);
          return eligible&&held(draft,id)===count&&SkillBooks.learn(draft,m.uid,id,plan.field);
        },ok=>{
          if(!ok){
            body.querySelector('.bk-error')?.remove();
            body.prepend(msg(fail,true));scrollBox().scrollTop=0;
            return;
          }
          const receipt=page();
          receipt.append(who,msg(member(m)+'は「'+BattleData.SKILLS[id].name+'」を'+(reserve?'保留系統として':'')+'覚えました。'),
            el('p','残り '+fmt(held(owner,id))+'冊'+(pending(owner,id)?'　受取待ち '+fmt(pending(owner,id))+'冊':''),'bk-note'));
          const actions=[action('bookReturn',shop?'書房に戻る':'一覧に戻る',list,true)];
          if(held(owner,id))actions.push(action('bookAgain','他の仲間に使う',()=>{
            const {uid,more,scroll,...filters}=state;targets(id,filters);
          }));
          if(!shop&&!held(owner,id)&&!discovered().some(k=>held(owner,k)))records=true;
          show('learned','スキル習得',receipt,actions,list);
        });
      },true);
      show('confirm','習得の確認',body,[backTo(pick),accept],pick);
      document.getElementById('bookBack')?.focus({preventScroll:true});
    }
    function lesson(index,failed=false){
      const [title,first,second]=lessons[index],body=page(),heading=el('h3',null,'bk-name');
      heading.append(marker(),el('strong',title),el('small',(index+1)+' / '+lessons.length));
      body.append(heading,el('p',first),el('p',second));
      if(failed)body.append(msg('案内を記録できませんでした。保存せずに進むと、次回も説明が表示されます。',true));
      const finish=()=>perform(body,draft=>{
        draft.skillBooks.introSeen=true;
        return true;
      },ok=>ok?enter():lesson(index,true));
      const previous=index?()=>lesson(index-1):null;
      const last=index===lessons.length-1;
      show('intro','書房の主',body,failed?[
        action('bookIntroContinue','保存せずに進む',enter),
        action('bookIntroNext','もう一度保存',finish,true)
      ]:[
        previous?action('bookIntroBack','前へ',previous):action('bookIntroSkip','説明を省く',finish),
        action('bookIntroNext',last?'わかった':'次へ',last?finish:()=>lesson(index+1),true)
      ],previous);
      document.getElementById('bookIntroNext')?.focus({preventScroll:true});
    }
    function enter(){
      const arrival=shop&&!owner.skillBooks.seen&&stock().find(row=>row.surface);
      if(!arrival)return list();
      const body=page();
      body.append(el('p','ついに星脈の果てを越えたか……'),
        el('p','今のお前さんになら、この禁断の書を託してもいいだろう。'),
        el('p','その力、決して使い方を誤るでないぞ……！'));
      show('greeting','書房の主',body,[action('bookReveal','書を見せてもらう',()=>{
        perform(body,draft=>{
          if(!CampaignStory.surfaceComplete(draft))return false;
          draft.skillBooks.seen=true;return true;
        },ok=>{
          chosen=arrival.id;
          view(chosen,ok?'':'記録できなかったため、次回も店主の話が表示されます。',!ok);
        });
      },true)]);
    }
    if(shop&&!owner.skillBooks.introSeen)lesson(0);
    else enter();
  }
  return Object.freeze({sign,name,note,detail,open,inventoryButton});
})();
