// Reception uses the same modal, keyboard navigation and saved campaign as the arena.
window.StreakUI=(()=>{
  'use strict';
  const num=n=>n.toLocaleString('ja-JP');
  const node=(tag,cls='',text)=>{
    const out=document.createElement(tag);
    if(cls)out.className=cls;
    if(text!=null)out.textContent=text;
    return out;
  };
  const line=(text,cls='sk-note')=>node('p',cls,text);
  const span=text=>node('span','',text);
  const strong=text=>node('strong','',text);
  const medal=()=>{
    const coin=node('i','sk-medal');
    coin.setAttribute('aria-hidden','true');
    return coin;
  };
  const wallet=n=>{
    const box=node('b','sk-wallet');
    box.append(medal(),num(n)+'枚');
    return box;
  };
  const row=(...elements)=>{
    const root=node('div','sk-row');
    root.append(...elements);
    return root;
  };
  const mark=(text,bright=false)=>node('small','sk-mark'+(bright?' sk-available':''),text);
  const tag=item=>(item.name==='？？？？'?'限定の仲間　？？？？':item.name)+(item.count>1?' ×'+item.count:'');
  const metric=(label,amount,unit)=>{
    const part=node('div','sk-figure');
    part.append(span(label),strong(num(amount)),unit);
    return part;
  };
  function banner(status,summary){
    const strip=node('div','sk-banner');
    strip.append(summary?metric('今回の記録',summary.wins,'連勝'):metric('最高記録',status.best,'連勝'),
      summary?metric('通常メダル',summary.medals,'枚'):metric('所持メダル',status.medals,'枚'));
    return strip;
  }
  function open(story,{show,back,start,commit},summary=null){
    const api=StreakRewards;
    if(!api.unlocked(story))return;
    const status=()=>api.status(story);
    const iron=story.difficultyId==='iron';
    let busy=false,filter='all',pendingOnly=false;
    const page=()=>node('div','jr-page jr-confirm sk-panel');
    function button(id,label,act,cls='sk-button'){
      const b=node('button',cls,label);
      if(id)b.id=id;
      b.type='button';
      b.onclick=()=>{if(!busy && b.isConnected)act();};
      return b;
    }
    function go(key,title,body,previous,primary,backLabel='戻る'){
      if(busy)return;
      const away=()=>{if(!busy)previous();};
      const buttons=[{id:'streakBack',label:backLabel,stay:true,run:away}];
      if(primary)buttons.push({...primary,primary:true});
      show('streak-'+key,title,body,buttons,away);
    }
    function link(id,label,desc,act,featured=false){
      const b=button(id,null,act,'sk-button sk-link'+(featured?' sk-main':''));
      const copy=node('span','sk-copy');
      copy.append(strong(label));
      if(desc)copy.append(node('small','',desc));
      b.append(copy,node('i','jr-arrow'));
      return b;
    }
    function menu(body,data){
      body.append(
        link('streakRecords','初回報酬・記録','受取待ち '+data.pending+'件',()=>records()),
        link('streakShop','メダル交換所','所持 '+num(data.medals)+'枚',()=>shop())
      );
    }
    function home(){
      const body=page(),data=status();
      const next=api.records(story).find(r=>r.wins===data.next);
      body.append(banner(data));
      if(next){
        const target=node('section','sk-target');
        target.append(row(strong('次の初回報酬　'+next.wins+'連勝'),wallet(next.medals)));
        if(next.items.length)target.append(line(next.items.map(tag).join('、')));
        const track=node('div','sk-track'),bar=node('i');
        bar.style.width=Math.min(100,100*data.best/next.wins)+'%';
        track.append(bar);
        target.append(track);
        body.append(target);
      }else body.append(line('すべての初回報酬に到達。さらに連勝記録を伸ばそう。','sk-tip'));
      body.append(link('streakChallenge','勝ち抜きに挑戦','参加無料　全快して第1戦から開始',entry,true));
      menu(body,data);
      body.append(link('streakRules','ルール','連戦と精算のしくみ',rules));
      go('home','勝ち抜き受付',body,back,null,'格闘場に戻る');
    }
    function penalty(){
      const mode=Story.getDifficulty(story.difficultyId).name;
      const box=node('div',iron?'sk-warning':'sk-tip');
      box.append(strong(mode+'の注意点'),line(iron?
        '保護中でも、倒れた仲間は永久に失われます。全滅すると所持金が半分になり、重要品以外の道具を失います。':
        '全滅しても仲間・所持金・道具は失いません。'));
      return box;
    }
    function entry(){
      const body=page(),team=Companions.activeParty(story);
      body.append(row(strong('出撃メンバー'),span(Companions.partySlots(story)+' / '+Companions.CAPACITY+'枠')));
      const roster=node('div','sk-party');
      for(const mon of team){
        const info=MenuCards.companion(mon),portrait=node('img');
        portrait.alt='';portrait.src=BattleData.sprite(info.speciesId,info.uid);
        const text=node('span','sk-copy');
        text.append(strong(info.name),node('small','',info.size+'　Lv.'+info.level+'　'+BattleData.TACTICS[mon.tactic].name));
        roster.append(row(portrait,text));
      }
      if(!team.length)body.append(line('出撃できる仲間を編成してください。','sk-warning'));
      else body.append(roster);
      body.append(line('参加無料。獲得ゴールドは0 Gです。第1戦は全快で開始し、作戦に従って戦います。個別命令・道具・肉・勧誘・編成変更はできません。'),
        line('HP・MPと戦闘不能は次戦に持ち越し。10戦ごとの強化戦を勝ち抜くと、'+(iron?'生き残った仲間が全快します。':'倒れた仲間も復活し全快します。')),penalty());
      go('entry','出場の確認',body,home,team.length?{id:'streakStart',label:'第1戦へ',run:start}:null);
    }
    function rules(){
      const body=page();
      body.append(strong('連戦の流れ'),
        line('参加費は無料。現在の出撃メンバーで全快して第1戦から始めます。100連勝の先も挑戦できます。'),
        line('仲間は作戦に従って自動で戦います。個別命令・道具・肉・勧誘・編成変更はできません。'),
        line('勝つたびに経験値を獲得。控えにも経験値が入ります。HP・MPと戦闘不能を引き継ぎ、状態異常や一時的な強化は解除されます。'),
        line('10戦目ごとの強化戦に勝利すると'+(iron?'生存者が全快します。失った仲間は戻りません。':'倒れた仲間も復活し、全員が全快します。')),penalty(),
        strong('勝ち抜きメダル'),
        line('勝利後は次戦に進むか、ここで精算するかを選べます。全滅・棄権のときも直前までの勝数で精算します。獲得ゴールドは0 Gです。'));
      const table=node('div','sk-chart');
      for(const [key,title] of [[10,'10〜50勝の10勝ごと'],[60,'60勝'],[70,'70勝'],[80,'80勝'],[90,'90勝'],[100,'100勝以降の10勝ごと']]){
        table.append(row(span(title),wallet(Streak.medals(key)-Streak.medals(key-1))));
      }
      body.append(table,line('上記の通常メダルとは別に、各節目の初回報酬があります。種の選択や受取待ちの品は、精算後に「初回報酬・記録」で受け取れます。'));
      go('rules','勝ち抜きのルール',body,home);
    }
    function settlement(){
      const data=status(),body=page();
      const title=summary.reason==='lose'?'敗退':summary.reason==='retire'?'棄権':'勝ち抜き終了';
      body.append(banner(data,summary),row(strong('最高記録'),span(num(data.best)+'連勝')),
        row(strong('精算後のメダル'),wallet(data.medals)),
        line('通常メダルを精算しました。初回分は達成時に加算済みです。獲得ゴールドは0 Gです。','sk-tip'));
      menu(body,data);
      body.append(link('streakHome','勝ち抜き受付へ',null,home,true));
      go('summary',title+'・精算',body,back,null,'格闘場に戻る');
    }
    function tabs(options,value,onChange){
      const el=node('div','sk-tabs');
      for(const [key,label] of options){
        const b=button(null,label,()=>onChange(key));
        b.setAttribute('aria-pressed',String(key===value));
        el.append(b);
      }
      return el;
    }
    function records(anchor){
      const body=page(),data=status();
      if(!data.pending)pendingOnly=false;
      body.append(row(strong('最高 '+num(data.best)+'連勝'),wallet(data.medals)));
      if(data.pending)body.append(tabs([[false,'すべて'],[true,'受取待ち '+data.pending+'件']],pendingOnly,key=>{pendingOnly=key;records();}));
      body.append(line('初回のみ。メダルは達成時に加算されます。'));
      const list=node('div','sk-ledger');
      let focus;
      for(const record of api.records(story)){
        const pending=record.items.some(item=>item.pending);
        if(pendingOnly && !pending)continue;
        const section=node('section','sk-target'+(pending?' sk-due':''));
        section.append(row(strong(record.wins+'連勝'),wallet(record.medals),
          mark(pending?'受取待ち':record.achieved?'達成済み':'未達成',pending)));
        for(const item of record.items){
          if(item.pending){
            const b=link(null,tag(item),item.reason || (item.seed?'種類を選んで受け取る':'受け取る'),()=>choose(item,record.wins));
            b.dataset.streakClaim=item.id;b.dataset.wins=record.wins;b.disabled=!!item.reason;
            section.append(b);
          }else section.append(row(span(tag(item)),item.claimed?mark('受取済み'):''));
        }
        list.append(section);
        if(record.wins===anchor)focus=section;
      }
      body.append(list);
      go('records','初回報酬・記録',body,home);
      focus?.scrollIntoView({block:'nearest'});
    }
    function shop(anchor){
      const body=page(),data=status();
      const header=node('div','sk-header');
      header.append(row(strong('所持メダル'),wallet(data.medals)),tabs([['all','すべて'],['ready','交換可能'],['once','1回限定']],filter,key=>{filter=key;shop();}));
      body.append(header);
      const grid=node('div','sk-offers');
      let focus;
      for(const item of api.shop(story)){
        if(filter==='once'&&!item.once || filter==='ready'&&item.reason)continue;
        const b=button(null,null,()=>choose(item),'sk-button sk-offer');
        b.dataset.streakOffer=item.id;
        const copy=node('span','sk-copy');
        copy.append(strong(tag(item)));
        if(item.id==='weapon'||item.id==='fragment')copy.append(mark('ランダム'));
        if(item.once)copy.append(mark(item.sold?'交換済み':'1回限定',!item.sold));
        if(item.reason && !item.sold && data.medals>=item.cost)copy.append(node('small','',item.reason));
        if(item.reason)b.classList.add('sk-short');
        b.append(copy,wallet(item.cost));
        grid.append(b);
        if(anchor===item.id)focus=b;
      }
      if(grid.childElementCount)body.append(grid);
      else body.append(line('今交換できる景品はありません。','sk-tip'));
      go('shop','メダル交換所',body,home);
      focus?.scrollIntoView({block:'nearest'});
    }
    function choose(item,wins){
      const goBack=wins?()=>records(wins):()=>shop(item.id);
      if(!item.seed || item.reason)return confirm(item,wins,null,goBack,goBack);
      const body=page();
      body.append(row(strong(item.count===1?'好きな能力の種を1個':'同じ種類を'+item.count+'個'),wins?span(wins+'連勝の報酬'):wallet(item.cost)));
      for(const seed of api.seeds(story,item.count)){
        const b=link(null,seed.name,seed.reason||seed.desc,()=>confirm(item,wins,seed,()=>choose(item,wins),goBack));
        b.dataset.streakSeed=seed.id;b.disabled=!!seed.reason;
        body.append(b);
      }
      go('seeds','種を選ぶ',body,goBack);
    }
    function confirm(item,wins,seed,previous,goBack){
      const body=page(),data=status(),cost=wins?0:item.cost;
      body.append(strong(tag(seed?{name:seed.name,count:item.count}:item)),line(seed?.desc||item.desc));
      if(wins)body.append(line(wins+'連勝の初回報酬です。','sk-tip'));
      else {
        const bill=node('div','sk-chart');
        bill.append(row(span('受取個数'),strong(num(item.count))),
          row(span('所持メダル'),wallet(data.medals)),row(span('必要メダル'),wallet(cost)));
        if(cost<=data.medals)bill.append(row(strong('交換後の残高'),wallet(data.medals-cost)));
        body.append(bill);
        if(item.once)body.append(line('この景品は1回だけ交換できます。','sk-tip'));
      }
      const reason=item.reason||seed?.reason;
      const warning=line(reason||'','sk-warning');warning.hidden=!reason;warning.setAttribute('role','alert');
      body.append(warning);
      const receive=async()=>{
        if(busy || !body.isConnected)return;
        busy=true;
        const report=message=>{warning.hidden=false;warning.textContent=message;};
        try{
          await commit(()=>{
            if(!body.isConnected || !body.closest('dialog[open]'))return false;
            const result=wins ? api.claim(story,wins,item.id,seed?.id) : api.exchange(story,item.id,seed?.id,data.transactions);
            if(!result.ok){report(result.message);return false;}
            return result;
          },result=>{
            if(!body.isConnected || !body.closest('dialog[open]'))return;
            busy=false;
            const done=page();
            const note=line(result.message,'sk-tip');note.setAttribute('role','status');
            done.append(note,row(strong('所持メダル'),wallet(status().medals)));
            go('receipt',wins?'受け取りました':'交換しました',done,goBack,null,wins?'記録へ戻る':'交換所へ戻る');
          });
        }finally{busy=false;}
      };
      go('confirm',wins?'受取の確認':'交換の確認',body,previous,reason?null:{
        id:'streakConfirm',label:wins?'受け取る':'交換する',stay:true,run:receive
      });
    }
    if(summary)settlement();
    else home();
  }
  return Object.freeze({open});
})();
