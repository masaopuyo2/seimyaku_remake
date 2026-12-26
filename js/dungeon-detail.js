/* Shared detail views for the fixed routes and the tuning desk. */
window.DungeonDetail = (() => {
  'use strict';

  const pageSize = 8;
  const unknown = '？？？？';
  const tabs = [['overview','概要'],['encounters','出現モンスター'],['rewards','報酬・探索記録']];
  const node = (tag,text,className) => {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (className) el.className = className;
    return el;
  };
  const note = text => node('p',text,'dd-note');
  const button = (text,className) => {
    const el = node('button',text,className);
    el.type = 'button';
    return el;
  };

  function facts(items) {
    const list = node('dl',null,'dd-facts');
    for (const [label,value] of items) {
      if (value == null || value === '') continue;
      const item = node('div');
      if(label==='使用した断片')item.style.gridColumn='1 / -1';
      item.append(node('dt',label),node('dd',value));
      list.append(item);
    }
    return list;
  }

  function overview(data,objective,section,reason) {
    const body = node('div',null,'dd-overview');
    if (!data.unlocked) {
      body.append(facts([['解放状況','未解放']]));
      if (data.conditions || reason) body.append(note(data.conditions || reason));
      return body;
    }
    const picture = data.art && window.DungeonIntro?.illustration(data.art);
    if (picture) {
      const art = node('figure',null,'dd-art');
      picture.alt = data.name+'の背景';
      picture.draggable = false;
      picture.addEventListener('error',()=>art.remove(),{once:true});
      art.append(picture);
      body.append(art);
    }
    if (objective) body.append(node('p',objective,'dd-objective'));
    const rank = Number.isInteger(data.rank) ? BattleData.RANKS[data.rank] : data.rank;
    body.append(facts([
      ['識別番号',data.identifier],
      ['ランク',rank],
      ['実効ポイント',data.points===undefined ? null : data.points+' pt'],
      ['階数',data.floors && '全'+data.floors+'階'],
      ['解放状況','解放済み'],
      ['踏破状況',data.cleared?'踏破済み':'未踏破'],
      ['初回報酬',rewardStatus(data.reward)],
      ['再踏破報酬',data.reward?.repeat?'毎回、抽選で1枠':null],
      ['使用した断片',data.materials?.join(' ＋ ')]
    ]));
    const phase=data.chartStar;
    if(phase?.level>=0){
      const dd=[...body.querySelectorAll('dt')].find(x=>x.textContent===(rank==='★'?'ランク':'実効ポイント'))?.nextElementSibling;
      if(dd){
        const icon=ChartStar.mark(phase.level,rank==='★'?32:16);
        if(rank==='★'){icon.onerror=()=>dd.textContent=rank;dd.replaceChildren(icon)}
        else dd.prepend(icon);
      }
      if(phase.level>0)body.prepend(node('p',phase.level===5?'黄金の呪い　稼ぐほど敵が強くなる。呪いの間は逃走不可。全滅で今回の稼ぎを失う。縛りによる喪失にも注意。':'星の異変　'+phase.name+'が見える。星はまだ震えている。','r-warn'));
    }
    const summary = (data.identifier && section) || data.description || data.hint;
    if (summary) body.append(note(summary));
    if (reason) body.append(note(reason));
    return body;
  }

  function portrait(id) {
    const picture = MonsterArt.image(id);
    if (!picture) return null;
    picture.alt = '';
    picture.draggable = false;
    picture.loading = 'lazy';
    return picture;
  }

  function monster(record) {
    const card = node('li',null,'dd-monster');
    const frame = node('span',null,'dd-monster-image');
    const copy = node('span',null,'dd-monster-copy');
    if (!record) {
      frame.append(node('span','？','dd-monster-question'));
      frame.setAttribute('aria-hidden','true');
      copy.append(node('strong',unknown),node('small','図鑑未登録・未発見の候補'));
      card.append(frame,copy);
      return card;
    }
    const picture = portrait(record.id);
    if (picture) frame.append(picture);
    copy.append(node('strong',record.name));
    if (record.rank && record.size) copy.append(node('small',record.rank+'ランク ／ '+record.size+'サイズ'));
    copy.append(node('small',record.owned?'図鑑登録済み・加入済み':'図鑑登録済み・遭遇済み'));
    card.dataset.detailSpecies = String(record.id);
    card.append(frame,copy);
    return card;
  }

  function encounterViewer(story, data) {
    const body = node('div',null,'dd-encounters');
    if (!data.unlocked) {
      body.append(note('解放後に出現モンスターを確認できます。'));
      return body;
    }
    const groups = (data.encounters ?? []).filter(group=>group.sealed || group.ids?.length);
    if (!groups.length) {
      body.append(note('このダンジョンの出現記録はありません。'));
      return body;
    }
    const evidence = new Map(Observation.entries(story).map(row=>[row.id,row]));
    const list = node('ul',null,'dd-monsters');
    list.setAttribute('aria-label','出現モンスター');
    const controls = node('div',null,'dd-page-controls');
    const prev = button('前へ','dd-page-turn');
    const next = button('次へ','dd-page-turn');
    const pageSummary = node('small');
    pageSummary.setAttribute('aria-live','polite');
    prev.setAttribute('aria-label','前のモンスターページ');
    next.setAttribute('aria-label','次のモンスターページ');
    controls.append(prev,pageSummary,next);
    let page = 0, group = 0;

    const foldName = value=>RUI.norm(value).replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)).replace(/\s+/g,'');
    const search = node('div',null,'dd-search');
    const input = RUI.search('発見済みの名前で検索','',()=>{page=0;render();});
    input.autocomplete='off';
    input.enterKeyHint='search';
    const clear = button('クリア','dd-clear');
    clear.onclick=()=>{input.value='';page=0;render();input.focus({preventScroll:true});};
    input.onkeydown=e=>{
      if(e.key==='Escape'&&!input.value&&!e.isComposing)return;
      e.stopPropagation();
      if(e.isComposing||e.keyCode===229)return;
      if(e.key==='Enter'){e.preventDefault();input.blur();}
      if(e.key==='Escape'&&input.value){e.preventDefault();clear.click();}
    };
    search.append(input,clear);
    const result = node('small',null,'dd-search-result');
    result.setAttribute('role','status');

    const sealedNote = note('この先の記録はまだない。');
    const detailNodes = [search,result,controls,list];
    if (data.encounterNote) detailNodes.push(note(data.encounterNote));
    function render() {
      if (groups[group].sealed) {
        for (const part of detailNodes) part.remove();
        input.value='';
        result.textContent=pageSummary.textContent='';
        list.replaceChildren();
        body.append(sealedNote);
        return;
      }
      sealedNote.remove();
      if (!search.parentNode) body.append(...detailNodes);
      const ids = [...new Set(groups[group].ids)];
      const known = ids.flatMap(id=>evidence.has(id)?[evidence.get(id)]:[]);
      const query=foldName(input.value);
      const visible=query?known.filter(row=>foldName(row.name).includes(query)):known;
      clear.disabled=!input.value;
      result.hidden=!query;
      result.textContent=!query?'':visible.length?'発見済みから '+visible.length+' 種が一致':'発見済みの中に該当する魔物はいません。';
      if (!query && known.length < ids.length) visible.push(null);
      const pages = Math.max(1,Math.ceil(visible.length/pageSize));
      page = Math.min(Math.max(0,page),pages-1);
      prev.disabled = page === 0;
      next.disabled = page === pages-1;
      controls.hidden = pages === 1;
      pageSummary.textContent = (page+1)+' / '+pages;
      list.replaceChildren(...visible.slice(page*pageSize,(page+1)*pageSize).map(record=>{
        const card=monster(record);
        if(record&&data.rates){
          const tag=EnemyFormation.label(data.rates.get(record.id));
          if(tag)card.querySelector('.dd-monster-copy').append(node('b',tag,'dd-frequency'));
        }
        return card;
      }));
    }
    const turn = delta => {
      page += delta;
      render();
      if (delta>0 && next.disabled) prev.focus({preventScroll:true});
      if (delta<0 && prev.disabled) next.focus({preventScroll:true});
    };
    prev.onclick = ()=>turn(-1);
    next.onclick = ()=>turn(1);
    if (groups.length > 1) {
      const label = node('label',null,'dd-encounter-filter');
      label.append(node('span','階・出現区分'));
      const select = node('select');
      select.setAttribute('aria-label','階・出現区分');
      groups.forEach((entry,index)=>select.add(new Option(entry.label,String(index))));
      select.onchange = ()=>{
        group = Number(select.value);
        page = 0;
        render();
      };
      label.append(select);
      body.append(label);
    } else if (groups[0].label) {
      body.append(node('p',groups[0].label,'dd-encounter-zone'));
    }
    render();
    return body;
  }

  function rewardStatus(reward) {
    if (!reward) return null;
    return reward.status ?? (typeof reward.claimed==='boolean' ?
      (reward.claimed?'受取済み':'未受取') : null);
  }

  function rewards(data) {
    const body = node('div',null,'dd-rewards');
    if (!data.unlocked) {
      body.append(note('解放後に報酬・探索記録を確認できます。'));
      return body;
    }
    const reward = data.reward ?? {};
    body.append(facts([
      ['踏破状況',data.cleared?'踏破済み':'未踏破'],
      ['初回報酬',rewardStatus(reward)],
      ['探索回数（R36以降）',Number.isSafeInteger(reward.visits) ? reward.visits+'回' :
        data.identifier?'記録なし':null]
    ]));
    if(data.identifier)body.append(note('初回も再挑戦も、ヌシに勝つと断片が手に入ることがあります。'));
    if (reward.repeat) {
      body.append(node('h3','再踏破報酬'),note('2回目以降も、踏破するたびに抽選報酬を1枠獲得できます。'));
    }
    if (reward.items?.length) {
      const list = node('ul',null,'dd-reward-list');
      for (const item of reward.items) list.append(node('li',item));
      body.append(node('h3',data.identifier?'初回限定報酬':'初回踏破の固定報酬'),list);
    }
    if (reward.note) body.append(note(reward.note));
    if (data.identifier) body.append(note('通常の宝箱・落とし物は探索ごとに抽選されます。'));
    return body;
  }

  function open(story,{route,record=null,show,back,enter,canEnter=true,reason='',objective='',section=''}) {
    if (!story || typeof show!=='function') return;
    const data = DungeonDetailData.describe(story,{route,record});
    if (!data) return;
    const body = node('div',null,'jr-page dd-page');
    const tablist = node('div',null,'dd-tabs');
    const panels = [];
    tablist.setAttribute('role','tablist');
    tablist.setAttribute('aria-label','ダンジョンの詳細');
    let current = 0;
    const content = [
      ()=>overview(data,objective,section,reason),
      ()=>encounterViewer(story,data),
      ()=>rewards(data)
    ];
    const options = tabs.map(([key,label],index)=>{
      const tab = button(label,'dd-tab');
      const panel = node('div',null,'dd-tab-panel');
      tab.id = 'dd-tab-'+key;
      tab.dataset.dungeonDetailTab = key;
      tab.setAttribute('role','tab');
      panel.id = 'dd-panel-'+key;
      panel.setAttribute('role','tabpanel');
      panel.setAttribute('aria-labelledby',tab.id);
      tab.setAttribute('aria-controls',panel.id);
      tab.onclick = ()=>select(index);
      tablist.append(tab);
      panels.push(panel);
      return tab;
    });
    function select(index) {
      current = index;
      options.forEach((tab,i)=>{
        tab.setAttribute('aria-selected',String(i===index));
        tab.tabIndex = i===index ? 0 : -1;
        panels[i].hidden = i!==index;
      });
      if (!panels[index].childElementCount){
        panels[index].append(content[index]());RUI.upgrade(panels[index]);
      }
      body.parentElement?.scrollTo(0,0);
    }
    tablist.onkeydown = event => {
      if (!options.includes(event.target)) return;
      const delta = {ArrowLeft:-1,ArrowRight:1}[event.key];
      const index = event.key==='Home'?0:event.key==='End'?options.length-1:
        delta?(current+delta+options.length)%options.length:null;
      if (index===null) return;
      event.preventDefault();
      event.stopPropagation();
      select(index);
      options[index].focus({preventScroll:true});
    };
    body.append(tablist,...panels);
    select(0);
    const isFragment = Boolean(record);
    const enterId = isFragment?'fragmentDetailEnter':'dungeonDetailEnter';
    const inspectId = isFragment?'fragment-route':'dungeon-detail';
    const launch = data.unlocked && typeof enter==='function';
    const actions = launch?[{id:enterId,label:canEnter?'出発':'出発不可',primary:true,stay:true,
      run:()=>{if(canEnter && body.isConnected) enter();}}]:[];
    actions.push(back?{id:isFragment?'fragmentBack':'dungeonDetailBack',label:'戻る',stay:true,run:back}:
      {label:'閉じる'});
    show(inspectId,data.name,body,actions,back);
    if (launch) {
      const control = document.getElementById(enterId);
      if(route?.id==='moss-mine')Mira.depart(story,control);
      if (control) {
        control.disabled = !canEnter;
        control.setAttribute('aria-label',data.name+'へ'+(canEnter?'出発':'出発不可'));
        control.dataset[isFragment?'fragmentEnter':'dungeonEnter'] = record?.id ?? route.id;
      }
    }
    options[0].focus({preventScroll:true});
  }

  function floorViewer(story,rates){
    const body=node('div',null,'jr-page dd-page dd-floor');
    body.append(note(rates.size?'この階の通常戦闘での出会いやすさです。':'この階では通常の魔物は出現しません。'));
    if(rates.size)body.append(encounterViewer(story,{unlocked:true,encounters:[{ids:[...rates.keys()]}],rates}));
    return body;
  }
  return Object.freeze({open,floorViewer});
})();
