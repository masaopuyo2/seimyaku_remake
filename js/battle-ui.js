/* Presentation and command entry only. BattleCore owns the turn and its
   durable state; an animation consumes a transient event exactly once. */
window.BattleUI = (() => {
  'use strict';
  const ranks=window.BattleData.RANKS;
  const sizes=['','S','L','G','X'];
  const statusNames={damp:'与ダメージ低下',poison:'毒',freeze:'凍結',paralysis:'麻痺',stun:'怯み',weak:'守備低下',might:'攻撃上昇',shield:'守護',haste:'素早さ上昇',guard:'防御',veil:'異常無効'};
  const actionKinds={physical:'物理',magic:'魔法',status:'妨害',heal:'回復',revive:'蘇生',shield:'守護',might:'強化',guard:'防御'};
  const resultNames={win:'勝利！',lose:'全滅した…',escape:'逃げきった！',scout:'仲間になった！','enemy-fled':'敵は逃げ出した'};
  const enemyStatusLabels={joined:'捕獲済み',held:'現在所持中'};
  const icons={
    attack:'<path d="m5 18 4-4m-4-2 6 6m-3-5 9-10h4l-1 5-10 8M3 21l3-3"/>',
    command:'<path d="M4 5h14v11H9l-5 4Zm4 4h6m-6 3h4"/>',
    auto:'<path d="M4 11a8 8 0 0 1 14-5l2 3m0-5v5h-5M20 13a8 8 0 0 1-14 5l-2-3m0 5v-5h5"/>',
    items:'<path d="M8 3h8l-2 5c3 2 5 5 5 9 0 2-2 4-4 4H9c-2 0-4-2-4-4 0-4 2-7 5-9Zm1 5h6m-3 5v5m-2.5-2.5h5"/>',
    escape:'<path d="M10 4H5v16h5m1-8h10m-4-4 4 4-4 4"/>',
    log:'<path d="M5 4h14v17H5ZM8 8h8m-8 4h8m-8 4h5"/>',
    speed:'<path d="m3 5 8 7-8 7Zm9 0 8 7-8 7Z"/>',
    skip:'<path d="m4 6 7 6-7 6Zm8 0 7 6-7 6Zm9 0v12"/>',
    back:'<path d="m13 5-7 7 7 7m-7-7h14"/>',
    check:'<path d="m4 13 5 5L20 6"/>',
    close:'<path d="m6 6 12 12m0-12L6 18"/>',
    pause:'<path d="M7 4v16M17 4v16"/>',
    location:'<path d="M19 10c0 5-7 11-7 11s-7-6-7-11a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2"/>'
  };
  const node=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=String(txt);return n;};
  function icon(id){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.classList.add('bf-icon');s.innerHTML=icons[id]||'';return s;}
  function button(id,label,sign,style=''){
    const b=node('button','bf-btn '+style);b.type='button';b.dataset.bf=id;
    if(sign)b.append(icon(sign));b.append(node('span','',label));return b;
  }
  function actionButton(kind,key,label,note,enabled=true){
    const b=node('button','bf-option');b.type='button';b.dataset[kind]=key;
    b.append(node('strong','',label));if(note)b.append(node('small','',note));b.disabled=!enabled;return b;
  }
  function describeTarget(a){
    if(a.kind==='guard')return '自分';
    if(a.kind==='revive')return '戦闘不能の味方1体';
    return (a.targetSide==='ally'?'味方':'敵')+(a.all?'全体':'1体');
  }
  const effectList=unit=>Object.entries(unit.effects||{}).filter(([,n])=>Number(n)>0).map(([k])=>statusNames[k]||k).concat(unit.fruit?['金の実 '+unit.fruit.hp]:[]);
  const getDefinition=u=>window.BattleData?.SPECIES?.[u.species]||{};
  function formationName(battle,unit){
    const matches=battle.enemies.filter(enemy=>enemy.name===unit.name);
    const index=matches.findIndex(enemy=>enemy.key===unit.key);
    return matches.length>1&&index>=0?unit.name+' '+String.fromCharCode(65+index):unit.name;
  }
  function paintSource(u,resolver,owned=false){
    const from=resolver?.(u);
    if(from?.nodeType)return from;
    const img=from?node('img'):MonsterArt.image(u.species,owned?u.uid:undefined);
    if(typeof from==='string')img.src=from;
    img.alt='';img.draggable=false;
    return img;
  }
  // Roster cost is a battle rule. Body extent is a staging property, expressed
  // relative to the height available between the two painted ground lines.
  const bodyScale={S:.52,L:.65,G:.84,X:1};
  const scanCache=new Map();
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function silhouette(image,species){
    const w=image.naturalWidth,h=image.naturalHeight;
    if(!w||!h)return null;
    const key=image.currentSrc||image.src;
    if(scanCache.has(key))return scanCache.get(key);
    let left=w,right=-1,top=h,bottom=-1,soleX=w/2,soleWidth=w*.5;
    try{
      const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
      const context=canvas.getContext('2d',{willReadFrequently:true});
      context.imageSmoothingEnabled=false;context.drawImage(image,0,0);
      const data=context.getImageData(0,0,w,h).data;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        if(data[(y*w+x)*4+3]<42)continue;
        left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
      }
      if(right>=left){
        let min=w,max=-1,sum=0,count=0;
        const high=Math.max(top,bottom-Math.ceil((bottom-top+1)*.15));
        for(let y=high;y<=bottom;y++)for(let x=left;x<=right;x++){
          if(data[(y*w+x)*4+3]<75)continue;
          min=Math.min(min,x);max=Math.max(max,x);sum+=x+.5;count++;
        }
        if(count){soleX=sum/count;soleWidth=clamp((max-min+1)*.85,(right-left+1)*.30,(right-left+1)*.76);}
      }
    }catch{
      // A locally opened public ZIP may forbid reading PNG pixels from canvas.
      // Its canonical portrait has the same original pixel bounds as standalone.
      const canonical=window.BattleData?.sprite?.(species);
      const native=canonical&&key===new URL(canonical,document.baseURI).href?
        window.MonsterCeremonyArt?.bounds(image,species):null;
      if(native){
        left=native.left;top=native.top;right=left+native.width-1;bottom=top+native.height-1;
        soleX=native.soleX??left+native.width*.5;
        soleWidth=native.soleWidth??native.width*.5;
      }
    }
    if(right<left){left=0;top=0;right=w-1;bottom=h-1;}
    const bounds={w,h,left,top,width:right-left+1,height:bottom-top+1,soleX,soleWidth};
    scanCache.set(key,bounds);return bounds;
  }
  function deviceStep(scale){
    const integer=Math.floor(scale);
    return integer>0&&integer>=scale*.90 ? integer : scale;
  }
  // Read R45 receipts, including resumed wins. Never roll or grant rewards here.
  function victoryPanel(receipts,awards,prize){
    const result=node('section','bf-victory'),totals=node('div','bf-totals');
    result.setAttribute('aria-label','戦闘結果');
    result.append(node('h2','',resultNames.win));
    if(prize)result.append(BookVoyage.receipt(prize));
    const loot=[],messages=[],entries=Object.entries(BattleData.ITEMS);
    const gear=Object.values(BattleData.WEAPONS),eggs=Object.entries(window.Eggs?.types||{});
    const digits=value=>value.replace(/\B(?=(\d{3})+(?!\d))/g,',');
    for(const row of receipts.children){
      const text=row.textContent;
      if(prize && text===BookVoyage.summary(prize))continue;
      const exp=/^(?:計)?([\d,]+) EXP(?:・(各|配分)([\d,]+)(?:〜([\d,]+))? EXP)?$/.exec(text);
      const gold=/^([\d,]+) G(（所持上限）)?$/.exec(text);
      if(exp){
        totals.append(node('span','','獲得EXP '+digits(String(awards?.total??exp[1]))));
        if(exp[2])totals.append(node('span','',exp[2]+digits(exp[3])+(exp[4]?'〜'+digits(exp[4]):'')+' EXP'));
        continue;
      }
      if(gold){
        totals.append(node('span','bf-coins',digits(gold[1])+' G'+(gold[2]||'')));
        continue;
      }
      const match=/^(.+?)\s*×([\d,]+)(（.*）)?(?:を手に入れた！)?$/.exec(text);
      const label=match?match[1]:text.replace(/（受取待ち）$/,'');
      const matches=entries.filter(([,def])=>def.name===label);
      const [itemId,item]=matches.length===1?matches[0]:[];
      const piece=window.Fragments?.TYPES.find(t=>label===Fragments.pieceName(t.id)||label.startsWith(Fragments.pieceName(t.id)+'（'));
      const weapon=gear.find(t=>t.name===label);
      const egg=eggs.find(([,t])=>t.name===label.replace(/^巣窟産・/,''));
      if(!match&&!piece&&!item&&!weapon&&!egg){
        messages.push(row.cloneNode(true));continue;
      }
      const rare=piece?.special||item?.kind==='rare'||item?.desc?.includes('激レア')||weapon?.rewardOnly;
      const line=node('div','bf-loot'+(rare?' bf-special':''));
      const name=node('span','bf-loot-name',label);
      if(piece){
        const title=Fragments.pieceName(piece.id);
        if(label.length>title.length){
          name.textContent=title;
          name.append(node('small','bf-piece-quality',label.slice(title.length)));
        }
      }
      const gem=row.querySelector('.fr-gem');
      if(gem)line.append(gem.cloneNode());
      else if(egg && window.EggPresentation)line.append(EggPresentation.icon(egg[0]));
      else {
        const mark=node('span','bf-loot-mark',rare?'✦':weapon?'⚔':item?.icon||'◆');
        line.append(itemId&&!piece&&!weapon&&!egg?ItemArt.icon(itemId,mark):mark);
      }
      const note=match?match[3]:text.slice(label.length);
      if(note)name.append(node('small','',note));
      line.append(name,node('b','','×'+(match?.[2]||1)));
      loot.push(line);
    }
    if(totals.childElementCount)result.append(totals);
    if(awards){
      const shares=node('div','bf-shares');
      for(const {name,amount} of awards.rows){
        const line=node('div');
        line.append(node('span','',name),node('b','',digits(String(amount))+' EXP'));
        shares.append(line);
      }
      result.append(shares);
    }
    if(loot.length){
      const heading=node('div','bf-loot-label');
      heading.append(node('span','','獲得アイテム'),node('span','','数量'));
      result.append(heading,...loot);
    }
    if(messages.length){
      const notes=node('div','bf-result-notes');
      notes.append(...messages);result.append(notes);
    }
    return result;
  }
  function mountField(host,{battle,story,portrait,onUnit,background}){
    const arena=node('div','bf-arena'),field=node('div','bf-field');
    field.dataset.battleField='';field.dataset.formation='ranked';
    if(battle.kind==='arena')field.dataset.scene='arena';
    window.BattleBackgrounds?.apply(field,battle,background);
    const rows={},rosters={},views=new Map(),groups={enemy:battle.enemies,ally:battle.allies};
    const wild=story && window.Observation?.isOrdinaryBattle(battle);
    for(const [side,label] of [['enemy','敵'],['ally','味方']]){
      const row=node('div','bf-side bf-'+side);row.dataset.bfSide=side;row.setAttribute('aria-label',label+'の隊列');
      const roster=node('section','bf-roster bf-roster-'+side);
      roster.setAttribute('aria-label',label+'の状態');
      const title=node('span','bf-roster-title',label);
      const cards=node('div','bf-roster-cards');
      cards.style.setProperty('--bf-count',Math.max(1,groups[side].length));
      roster.append(title,cards);field.append(row);rows[side]=row;rosters[side]=roster;
      for(const u of groups[side]){
        const card=node('button','bf-unit');card.type='button';card.dataset.battleUnit=u.key;card.dataset.bfSide=side;
        const hud=node('button','bf-hud');hud.type='button';hud.dataset.bfUnitKey=u.key;
        const def=getDefinition(u),rank=u.rank??def.rank,size=Companions.formerS(u)?1:(u.size??def.size);
        const rankIndex=typeof rank==='string'?ranks.indexOf(rank):rank;
        const showRank=side==='ally'||(wild&&window.Observation.hasOwned(story,u.species));
        const rs={rank:showRank?ranks[rankIndex]||'':'',size:(typeof size==='string'?size:sizes[size])||''};
        card.dataset.bodySize=rs.size||'S';hud.dataset.bodySize=card.dataset.bodySize;
        const fig=node('span','bf-figure'),shadow=node('i','bf-shadow'),art=paintSource(u,portrait,side==='ally');
        art.classList.add('bf-creature');art.setAttribute('aria-hidden','true');fig.dataset.bfSide=side;
        const fx=node('span','bf-values');fig.append(shadow,art,fx);card.append(fig);row.append(card);
        const title=node('span','bf-unit-title'),name=node('strong','bf-name',formationName(battle,u));
        if(u.golden){
          art.style.filter='sepia(1) saturate(3.4) drop-shadow(0 0 4px #ffce46)';
          const seal=node('b','','◆ 呪');seal.style.color='#ffda64';seal.style.whiteSpace='nowrap';title.append(seal)
        }
        if(u.nestPlus){
          const plus=node('strong','nest-plus','＋'+u.nestPlus);
          plus.style.cssText='color:#ffe789;flex:none;font-size:11px;white-space:nowrap';
          title.append(plus);
        }
        title.append(name);if(u.orbTrait){
          StarOrb.mark(title);
          const dust=node('i','orb-dust','✧ · ✦ · ✧');dust.setAttribute('aria-hidden','true');
          if(window.BattleSettings?.mode==='off')dust.classList.add('still');fig.append(dust);
        }const tags=node('span','bf-tags');
        if(rs.rank)tags.append(node('span','bf-rank',rs.rank+'級'));
        if(rs.size){const size=node('span','bf-size',rs.size);size.setAttribute('aria-label',rs.size+'サイズ');tags.append(size);}
        const level=node('small','bf-level','Lv.'+u.lv);
        tags.append(level);
        const vitals=node('span','bf-vitals');
        function meter(label){
          const wrap=node('span','bf-meter bf-'+label.toLowerCase()),cap=node('span','bf-cap',label);
          const track=node('span','bf-track'),fill=node('i'),value=node('span','bf-meter-val');
          track.append(fill);wrap.append(cap,track,value);vitals.append(wrap);return {wrap,fill,value};
        }
        const hp=meter('HP'),mp=meter('MP'),status=node('span','bf-state');
        hud.append(title,tags,vitals,status);cards.append(hud);
        views.set(u.key,{card,hud,title,hp,mp,status,fx,fig,art,shadow,level,labels:rs});
      }
    }
    arena.append(rosters.enemy,field,rosters.ally);host.append(arena);
    function refreshEnemyStatus(){
      if(!story || !window.MonsterStatus)return;
      const statusOf=MonsterStatus.read(story);
      for(const enemy of battle.enemies){
        if(enemy.name!==getDefinition(enemy).name)continue;
        const view=views.get(enemy.key),status=statusOf(enemy.species);
        if(view.ownership?.joined===status.joined && view.ownership?.held===status.held)continue;
        view.ownership=status;
        view.statusBadges?.remove();
        view.statusBadges=MonsterStatus.append(view.title,status,enemyStatusLabels);
      }
    }
    refreshEnemyStatus();
    function paint(u){
      const v=views.get(u.key);if(!v)return;
      const level='Lv.'+u.lv;
      if(v.level.textContent!==level)v.level.textContent=level;
      for(const [meter,value,max] of [[v.hp,u.hp,u.stats?.hp],[v.mp,u.mp,u.stats?.mp]]){
        const ratio=max>0?clamp(value/max,0,1):0;
        meter.fill.style.width=100*ratio+'%';meter.value.textContent=(value??0)+'/'+(max??0);
        meter.wrap.classList.toggle('bf-low',meter===v.hp&&ratio<=.28);
      }
      const effects=effectList(u),state=u.hp<=0?'戦闘不能':effects.join('・'),rs=v.labels;
      const desc=[formationName(battle,u),v.statusBadges?.getAttribute('aria-label'),rs.rank&&rs.rank+'級',rs.size+'サイズ',
        'レベル'+u.lv,'HP '+u.hp+' / '+(u.stats?.hp??0),'MP '+u.mp+' / '+(u.stats?.mp??0),state].filter(Boolean).join('、');
      v.status.textContent=state;v.status.hidden=!state;v.hud.title=desc;
      for(const el of [v.card,v.hud]){el.classList.toggle('bf-fallen',u.hp<=0);el.setAttribute('aria-label',desc);}
    }
    for(const u of [...battle.enemies,...battle.allies])paint(u);
    function select(keys=[]){
      const picked=new Set(keys.map(String));
      for(const [k,v] of views){const active=picked.has(String(k));v.card.classList.toggle('bf-selectable',active);v.hud.classList.toggle('bf-selectable',active);}
    }
    const fallbackBox={w:44,h:42,left:0,top:0,width:44,height:42,soleX:22,soleWidth:26};
    function positionMeatChance() {
      const badge=field.querySelector('[data-bf-meat-target]');
      if(!badge)return;
      const card=views.get(badge.dataset.bfMeatTarget)?.card;
      if(!card)return;
      const headX=card.offsetLeft+card.offsetWidth/2;
      const w=badge.offsetWidth,h=badge.offsetHeight,fieldWidth=field.clientWidth;
      const idealLeft=Math.round(headX-w/2),idealTop=Math.max(2,card.offsetTop-h-6);
      const neighbors=Array.from(rows.enemy.children).filter(other=>other!==card)
        .map(other=>({left:other.offsetLeft,right:other.offsetLeft+other.offsetWidth,top:other.offsetTop}));
      // All enemies share a ground line. A long label for a small creature can
      // sit beside a taller neighbor, or above it if there is no horizontal room.
      const levels=[idealTop,...neighbors.map(n=>Math.max(2,n.top-h-7)).filter(y=>y<idealTop).sort((a,b)=>b-a)];
      let top=idealTop,left=clamp(idealLeft,2,fieldWidth-w-2);
      for(const y of levels){
        let l=2,r=fieldWidth-2;
        for(const n of neighbors){
          if(n.top>=y+h+6)continue;
          if(n.right<=headX)l=Math.max(l,n.right+3);
          else r=Math.min(r,n.left-3);
        }
        if(r-l>=w){top=y;left=clamp(idealLeft,l,r-w);break;}
      }
      badge.style.left=left+'px';badge.style.top=top+'px';
      badge.style.setProperty('--bf-tip-x',clamp(headX-left,5,w-5)+'px');
      badge.style.setProperty('--bf-guide',Math.max(0,idealTop-top)+'px');
    }
    function layout(){
      const width=field.clientWidth,height=field.clientHeight;
      if(!width||!height)return;
      field.classList.toggle('bf-portrait-scene',width/height<=1.15);
      const ratio=window.devicePixelRatio||1;
      const fieldRect=field.getBoundingClientRect();
      const originX=fieldRect.left*ratio,originY=fieldRect.top*ratio;
      const phaseX=originX-Math.round(originX),phaseY=originY-Math.round(originY);
      const fieldW=Math.round(width*ratio),fieldH=Math.round(height*ratio);
      const limit=Math.min(fieldH*.36,fieldW*.77,330*ratio);
      // Enemy feet are anchored at 54%. Leave clearance for the idle shadow.
      if(host.classList.contains('bf-container'))host.style.setProperty('--bf-lift',Math.max(0,Math.floor(height*.46)-6)+'px');
      const margin=Math.round(Math.max(6,width*.038)*ratio),available=fieldW-2*margin;
      const gapMin=Math.round(clamp(width*.022,4,12)*ratio);
      const idealGap=Math.round(clamp(width*.11,12,83)*ratio);
      const css=value=>value/ratio+'px';
      for(const side of ['enemy','ally']){
        const list=groups[side],n=list.length;if(!n)continue;
        const maxBody=limit*(side==='enemy'?.96:1);
        const feet=Math.round(fieldH*(side==='enemy'?.54:.92));
        const placement=list.map(u=>{
          const v=views.get(u.key),b=silhouette(v.art,u.species)||fallbackBox;
          const size=v.labels.size||'S';
          const scale=maxBody*bodyScale[size]/Math.max(b.height,b.width*.90);
          return {v,b,size,scale};
        });
        const desired=placement.reduce((sum,a)=>sum+a.b.width*a.scale,0);
        const fit=Math.min(1,Math.max(n,available-gapMin*(n-1)-n)/desired);
        const actors=placement.map(({v,b,size,scale})=>{
          // Large X bodies already use their own 4-slot lane and can keep the full fit.
          const pitch=size==='X'?scale*fit:deviceStep(scale*fit);
          const frameW=Math.max(1,Math.round(b.w*pitch)),frameH=Math.max(1,Math.round(b.h*pitch));
          const scaleX=frameW/b.w,scaleY=frameH/b.h;
          const insetX=Math.round(b.left*scaleX),insetY=Math.round(b.top*scaleY);
          const width=Math.max(1,Math.round((b.left+b.width)*scaleX)-insetX);
          const height=Math.max(1,Math.round((b.top+b.height)*scaleY)-insetY);
          return {v,b,pitch,frameW,frameH,insetX,insetY,width,height};
        });
        const packed=actors.reduce((sum,a)=>sum+a.width,0);
        const gap=n>1?clamp(Math.floor((available-packed)/(n-1)),gapMin,idealGap):0;
        let x=Math.round((fieldW-packed-gap*(n-1))/2);
        const smallScale=actors.find(a=>a.v.labels.size==='S')?.pitch??deviceStep(maxBody*bodyScale.S/41*fit);
        field.dataset[side+'SmallPitch']=String(smallScale/ratio);
        for(const {v,b,width:w,height:h,insetX,insetY,frameW,frameH} of actors){
          Object.assign(v.card.style,{left:css(x-phaseX),top:css(feet-h-phaseY),width:css(w),height:css(h)});
          // The original frame also supplies the same geometry to the battle VFX mask.
          Object.assign(v.art.style,{left:css(-insetX),top:css(-insetY),width:css(frameW),height:css(frameH)});
          const scaleX=frameW/b.w;
          const shadowX=clamp((b.soleX-b.left)*scaleX,w*.20,w*.80);
          Object.assign(v.shadow.style,{left:css(shadowX),width:css(Math.max(5*ratio,b.soleWidth*scaleX)),height:css(clamp(h*.08,3*ratio,13*ratio))});
          x+=w+gap;
        }
      }
      positionMeatChance();
      for(const overlay of field.querySelectorAll('canvas[data-nova],.bf-nova-numbers')){
        overlay.dispatchEvent(new Event('bf-layout'));
      }
    }
    let pending=0,dead=false;
    function requestLayout(){if(!dead&&!pending)pending=requestAnimationFrame(()=>{pending=0;if(!dead)layout();});}
    function click(e){
      const button=e.target.closest('button[data-battle-unit],button[data-bf-unit-key]');
      if(!button||!onUnit)return;
      const key=button.dataset.battleUnit??button.dataset.bfUnitKey;
      const u=[...battle.allies,...battle.enemies].find(u=>String(u.key)===key);
      if(u)onUnit(u);
    }
    arena.addEventListener('click',click);
    for(const v of views.values())v.art.addEventListener('load',requestLayout);
    const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(requestLayout):null;
    observer?.observe(field);window.addEventListener('resize',requestLayout);
    layout();requestLayout();
    function destroy(){
      dead=true;cancelAnimationFrame(pending);observer?.disconnect();window.removeEventListener('resize',requestLayout);arena.removeEventListener('click',click);
      for(const v of views.values())v.art.removeEventListener('load',requestLayout);arena.remove();
    }
    return Object.freeze({arena,field,views,paint,select,layout,destroy,refreshEnemyStatus});
  }
  // Display preference for this page only. Never part of a save or order.
  let showMoveText=true;
  // Keep only the selected command for ordinary encounters in this session.
  // It never initiates movement, a first turn, or a battle loaded from disk.
  const wildAuto=new WeakSet();
  const lastPress=new WeakMap();
  const autoSpeed=()=>window.BattleSettings?.speed||1;
  const chainTime=(normal,double,triple)=>[normal,double,triple][autoSpeed()-1];
  function speedLabel(b){
    const n=autoSpeed();
    b.querySelector('span').textContent='×'+n;
    b.setAttribute('aria-label','オート速度 現在'+n+'倍、押すと'+(n%3+1)+'倍');
  }
  const royalCalls=new WeakSet();
  function mount(host,options){
    const {story,battle}=options,core=window.BattleCore;
    if(!host||!battle||!core)throw new Error('戦闘画面を開くためのデータがありません。');
    const root=node('section','bf-screen');root.setAttribute('aria-label','戦闘');root.tabIndex=-1;
    const box=node('div','bf-container'),head=node('header','bf-head');
    const title=node('h1','bf-title',Retune.special(battle.dungeonEvent?.kind)?DungeonEvents.label(battle.dungeonEvent.kind):options.label||battle.name||'戦闘');
    const turn=node('span','bf-turn'),logBtn=button('log','履歴','log','bf-top-btn');
    logBtn.setAttribute('aria-expanded','false');
    head.append(icon('location'),title,turn,logBtn);
    if(battle.streak)box.classList.add('bf-endurance');
    if(options.guide)box.classList.add('bf-mira');
    const formation=mountField(box,{battle,story,portrait:options.portrait,background:options.background});
    const {field,views}=formation;
    if(battle.royal){
      const partner=battle.enemies.find(e=>e.species===1107);
      // On a restored battle reuse the turn log. Don't add presentation fields to saves.
      if(battle.turn>1&&partner&&(!battle.log?.some(e=>e.turn===1)||
         battle.log.some(e=>e.actor===partner.key&&e.tone===''&&e.text?.startsWith(partner.name+'の')))){
        royalCalls.add(battle);
      }
      if(!royalCalls.has(battle))window.NovaFX?.prepareRoyal();
    }
    const banner=node('div','bf-banner');banner.setAttribute('aria-live','off');banner.hidden=true;
    const panel=node('section','bf-deck');panel.setAttribute('aria-label','戦闘コマンド');
    // Keep the unit card scrollable, but intercept even taps above disabled commands.
    const shield=node('div','bf-unit-shield');shield.hidden=true;shield.setAttribute('aria-hidden','true');
    const tray=node('aside','bf-drawer');tray.hidden=true;tray.setAttribute('aria-label','戦闘の詳細');
    const trayHead=node('header','bf-drawer-head'),trayTitle=node('h2'),trayBody=node('div','bf-drawer-body');
    const close=button('close','閉じる','close','bf-top-btn');
    trayHead.append(trayTitle,close);tray.append(trayHead,trayBody);
    box.prepend(head);box.append(panel,shield,tray);root.append(box);host.replaceChildren(root);document.body.classList.add('bf-active');

    let lastMeat=null;
    let view='home',notice='',drawer='',busy=false,auto=false,dead=false,finished=false;
    let orders={},source=null,choice=null,groupIndex=0,roundSkip=false,plan='party';
    const wild=battle.kind==='wild' && !battle.dungeonEvent && !battle.shadowChart && !battle.campaignPhase;
    if(wild && !Eldora.locked(battle) && !options.resumed && !battle.outcome && wildAuto.has(story))plan='auto';
    let nextStartAt=0,recruitPanel=null,growthPanel=null,cue=null;
    let timer=null,anim=null,bannerTimer=null,finishTimer=null,finishReady=true,displayLog=battle.log?.slice()||[];
    const growthView=window.BattleGrowth;
    let growth=battle.outcome==='win' && options.growthScope
      ? growthView?.recalled(battle,story,options.growthScope) : null;
    const units=()=>[...battle.allies,...battle.enemies];
    // A reserved stone or tonic can make an ally or a technique available.
    // Only the command picker sees these projected values. HUD and save use actual values.
    function commandBattle(preview=battle.pendingItem&&core.previewItem(story,battle,battle.pendingItem)){
      if(!preview?.ok||!preview.events.length)return battle;
      const project=team=>team.map(unit=>{
        const result=preview.events.find(e=>e.target===unit.key);
        return result?{...unit,hp:result.hp,mp:result.mp,effects:result.effects||unit.effects}:unit;
      });
      return preview.kind==='blast' ? {...battle,enemies:project(battle.enemies)} : {...battle,allies:project(battle.allies)};
    }
    const liveAllies=preview=>commandBattle(preview).allies.filter(ally=>ally.hp>0);
    const sourceActions=ally=>core.actions(ally,commandBattle(),story);
    const moveScroll=new Map();
    const unit=key=>units().find(u=>String(u.key)===String(key));
    const visible=new Map();
    const copyUnit=u=>({...u,effects:{...u.effects}});
    const isAlly=u=>battle.allies.some(v=>v.key===u.key);
    const sound=kind=>window.GameSound?.play(kind);
    const paintUnit=formation.paint;
    function sync(){
      formation.refreshEnemyStatus();
      for(const u of units()){const v=copyUnit(u);visible.set(u.key,v);paintUnit(v);}
      turn.textContent='第 '+battle.turn+' ターン';
    }
    let generation=0,restartAt=0;
    function cancelAutoTimer(){generation++;clearTimeout(timer);timer=null;}
    function autoStop(){
      chained=auto=false;
      if(plan==='auto')plan='party';
      cancelAutoTimer();
    }
    function stopAuto(){
      if(dead)return;
      if(wild)wildAuto.delete(story);
      autoStop();renderDeck();
    }
    async function autoReady(){
      try{return !document.hidden && (!options.autoReady || await options.autoReady()) && !document.hidden;}
      catch{return false;}
    }
    function queueAuto(){
      if(!auto||dead||busy||battle.outcome||drawer||cue||phaseDialog)return;
      cancelAutoTimer();
      const token=generation;
      timer=setTimeout(async()=>{
        const ready=await autoReady();
        if(dead||token!==generation||!auto||busy||drawer||battle.outcome)return;
        if(ready)commit({type:'round'});else stopAuto();
      },540/autoSpeed());
    }
    function note(text){
      clearTimeout(bannerTimer);banner.textContent=text||'';banner.hidden=!text;
    }
    // An illustrated attack can span the whole field. Each unit gets its own lane.
    // Hit rolls (including pursuit, absorbed HP and rebates) are never recomputed.
    function novaNumber(key,v,n,text,tone){
      let lane=Array.from(field.querySelectorAll('.bf-nova-numbers')).find(row=>row.dataset.actor===key);
      if(!lane){
        lane=node('span','bf-nova-numbers');
        lane.dataset.actor=key;lane.setAttribute('aria-hidden','true');
        lane.dataset.side=v.card.dataset.bfSide;
        lane.addEventListener('bf-layout',()=>{place();fit()});
        place();
        field.append(lane);
      }
      function place(){
        const side=lane.dataset.side;
        // Layout comes from the unit itself. Its child can recoil at this exact frame.
        const r=field.getBoundingClientRect(),target=v.card.getBoundingClientRect();
        const group=Array.from(views.values()).filter(o=>o.card.dataset.bfSide===side).map(o=>o.card.getBoundingClientRect()).sort((a,b)=>a.left-b.left);
        const i=group.findIndex(o=>Math.abs(o.left-target.left)<.02);
        const center=o=>o.left+o.width*.5-r.left, mid=center(target);
        const left=i>0?(center(group[i-1])+mid)*.5:2;
        const right=i>=0&&i+1<group.length?(center(group[i+1])+mid)*.5:r.width-2;
        const width=Math.min(Math.max(32,2*Math.min(right-mid,mid-left)-3),158);
        const x=clamp(mid,left+width*.5,right-width*.5);
        const size=clamp(Math.min(width/4.1,r.width*.052,r.height*.106),13,23);
        const enemy=side==='enemy';
        // Reserve the upper half for opposing numbers, the lower half for the party.
        const base=enemy?clamp(target.top-r.top-4,size*1.35,r.height*.42):
          clamp(target.bottom-r.top+size*.66,r.height*.64,r.height-4);
        Object.assign(lane.style,{left:x+'px',width:width+'px',fontSize:size+'px',
          bottom:r.height-base+'px',maxHeight:Math.max(18,base-(enemy?2:r.height*.48))+'px'});
      }
      n.classList.add('bf-signature-float','bf-nova-number');
      const m=text.match(/^(.*?)[ 　]+([+−]?\d+)$/);
      if(m){
        const meta=node('small','',m[1]);n.replaceChildren(meta,document.createTextNode(m[2]));
      }
      lane.append(n);
      // Stack on the field, never in a clipped character card. Fit each individual
      // value (including 5+ digit criticals) to the available space between bodies.
      function fit(){
        const space=parseFloat(lane.style.maxHeight),em=parseFloat(lane.style.fontSize);
        // Very short landscape fields show a rolling trail. On a phone in
        // portrait all four blows and any extra hit remain individually visible.
        const cap=Math.max(1,Math.floor(space/(Math.min(13,em)*1.18)));
        while(lane.children.length>cap)lane.firstElementChild.remove();
        const dim=Math.min(1,space/(lane.children.length*em*1.18));
        lane.style.setProperty('--stack',String(dim));
        for(const item of lane.children){
          item.style.setProperty('--fit','1');
          if(item.offsetWidth>lane.clientWidth)item.style.setProperty('--fit',String(lane.clientWidth/item.offsetWidth));
        }
      };
      fit();
      const remove=()=>{if(!n.isConnected)return;n.remove();if(!lane.children.length)lane.remove();else fit()};
      setTimeout(remove,970);
    }

    function floatText(key,text,tone,skill,hitIndex){
      const v=views.get(key);if(!v||!text||roundSkip)return;
      const n=node('b','bf-float bf-float-'+tone,text);
      if(hitIndex)n.dataset.hitIndex=hitIndex;
      if(hitIndex===3&&window.BattleData.ACTIONS[skill]?.thirdHitChance)n.classList.add('bf-third');
      if(field.querySelector('canvas[data-nova]'))return novaNumber(key,v,n,text,tone);
      const signature=!!field.querySelector('canvas[data-fx06]');
      if(skill==='item'||signature){
        // The illustrated foreground can cover a whole portrait. Keep its one
        // original damage readout on the field, just above the painted layer.
        const bounds=field.getBoundingClientRect();
        const target=v.fig.getBoundingClientRect();
        n.classList.add(skill==='item'?'bf-item-float':'bf-signature-float');field.append(n);
        const half=n.offsetWidth/2+3;
        const step=Number(hitIndex)||1;
        const dx=hitIndex?(step%2?-1:1)*Math.min(16,target.width*.21):0;
        const dy=tone==='mp'||tone==='shield'||tone==='extra'?32:(step-1)%4*17;
        n.style.left=Math.max(half,Math.min(bounds.width-half,target.left+target.width/2-bounds.left+dx))+'px';
        n.style.top=Math.max(20,Math.min(bounds.height-24,target.top+target.height*.1-bounds.top+dy))+'px';
      }else v.fx.append(n);
      setTimeout(()=>n.remove(),820);
    }
    function applyEvent(e){
      const key=e.type==='action'?e.actor:(e.target||e.actor);
      const u=visible.get(key);
      if(u){
        if(e.type==='action'){
          if(Number.isFinite(e.actorMp))u.mp=e.actorMp;
        }else{
          if(Number.isFinite(e.hp))u.hp=e.hp;if(Number.isFinite(e.mp))u.mp=e.mp;
        }
        if(e.type==='state'&&e.status){
          const flag=e.status==='buff'?'might':e.status;
          if(e.cleared)delete u.effects[flag];
          else if(!e.blocked&&e.success!==false&&statusNames[flag])u.effects[flag]=Math.max(1,u.effects[flag]||0);
        }
        if(e.effects&&typeof e.effects==='object')u.effects={...e.effects};
        if(e.type==='fruit')u.fruit={hp:e.amount};
        if(e.type==='absorb'||e.type==='expire'||e.type==='faint')delete u.fruit;
        if(e.type==='faint')u.hp=0;
        paintUnit(u);
      }
      if(e.type==='damage'&&!e.pursuit)floatText(key,(e.critical?'会心 ':e.affinity==='weak'?'弱点 ':e.affinity==='resist'?'耐性 ':'')+'−'+Math.abs(e.amount??0),'damage',e.skill,e.hitIndex);
      if(e.type==='fruit')floatText(key,'金の実 '+e.amount,'shield',e.skill);
      if(e.type==='absorb')floatText(key,'吸収 '+e.amount,'shield',e.skill);
      if(e.type==='damage'&&e.pursuit&&(window.LiveSkillFX?.has(e.skill)||window.NovaFX?.has(e.skill)))floatText(key,(e.echo||'余震')+' −'+e.amount,'extra',e.skill);
      if(e.type==='heal')floatText(key,(e.revived?'復活　+':'+')+Math.abs(e.amount??0),e.revived?'revive':e.fxType==='extra'?'extra':'heal',e.skill);
      if(e.type==='mp'&&e.amount)floatText(key,'MP '+(e.amount>0?'+':'−')+Math.abs(e.amount),'mp',e.skill);
      if(e.type==='miss')floatText(key,'回避','miss',e.skill,e.hitIndex);
      if(e.type==='item'&&e.kind==='blast'&&fxAllowed())floatText(key,'−'+Math.abs(e.amount),'damage','item');
      if(e.type==='item'&&e.kind!=='meat'&&e.kind!=='blast'&&fxAllowed()){
        if(e.kind==='buff')return floatText(key,statusNames[BattleData.ITEMS[e.skill].effect],'buff','item');
        let label=[e.amount>0?'HP +'+e.amount:'',e.mpDelta>0?'MP +'+e.mpDelta:''].filter(Boolean).join('\n');
        if(e.kind==='revive')label='復活　'+label;
        if(e.kind==='cure')label=e.cleared?.length===1?(statusNames[e.cleared[0]]||e.cleared[0])+' 回復':'状態異常回復';
        floatText(key,label,e.kind==='mp'?'mp':e.kind==='revive'?'revive':'heal','item');
      }
    }

    let phaseDialog=null, closeAccord=null;
    function applyAccord(event) {
      for(const state of [event.priestess,event.fox]){
        if(!state)continue;
        const previous=visible.get(state.key);
        if(!previous)continue;
        const next={...previous,...state};
        visible.set(state.key,next);
        paintUnit(next);
      }
      if(event.priestess)floatText(event.priestess.key,event.revived?'復活':'HP 全回復',event.revived?'revive':'heal');
      if(event.fox)floatText(event.fox.key,'MP 全回復','mp');
      if(!roundSkip)window.HealingSound?.play(event.revived?'revive':event.fox?'mp':'regen');
    }
    function presentAccord(event) {
      if(!battle.amaterasuSpeechPending || dead)return Promise.resolve();
      autoStop();
      const text=event?.text ?? 'あなたたちの実力を見誤っておりました。ここからは本気で行きましょう。';
      const speaker=event?.speaker ?? '神巫女ノミコト';
      phaseDialog=node('dialog','accord-dialog');
      phaseDialog.setAttribute('aria-label',speaker);
      const next=node('button','bf-btn','第二段階へ');
      next.type='button';
      next.dataset.accordContinue='true';
      phaseDialog.append(node('h2','',speaker),node('p','',text),next);
      root.append(phaseDialog);
      return new Promise(resolve=>{
        const dialog=phaseDialog;
        closeAccord=(confirmed=false)=>{
          if(phaseDialog!==dialog)return;
          phaseDialog=null;closeAccord=null;
          dialog.close();dialog.remove();
          if(confirmed && core.acknowledgePhase(battle))options.onPhaseAcknowledged?.();
          resolve();
        };
        dialog.addEventListener('cancel',e=>e.preventDefault());
        next.onclick=()=>closeAccord?.(true);
        dialog.showModal();next.focus({preventScroll:true});
      });
    }

    const setTargets=formation.select;
    function drawerClose(){drawer='';shield.hidden=tray.hidden=true;logBtn.setAttribute('aria-expanded','false');if(auto)queueAuto();}
    function dismissDrawer(){
      drawerClose();
      if(selectionOpen())logBtn.focus({preventScroll:true});
      else renderDeck();
    }
    function drawerOpen(mode,u){
      const wasAuto=!!auto;
      drawer=mode;autoStop();shield.hidden=mode!=='unit';tray.hidden=false;trayBody.replaceChildren();
      if(wasAuto)trayBody.append(node('p','bf-log-line','オート停止中。閉じたあとに再開できます。'));
      logBtn.setAttribute('aria-expanded',String(mode==='log'));
      if(mode==='found-book'){
        trayTitle.textContent='スキルの書';
        trayBody.append(BookshopUI.detail(battle.bookPrize.id));trayBody.scrollTop=0;
      }else if(mode==='log'){
        trayTitle.textContent='戦闘履歴';
        if(!displayLog.length)trayBody.append(node('p','','まだ記録はありません。'));
        let previousMove='';
        for(const l of displayLog){
          const p=node('p','bf-log-line');
          if(l.turn!=null){p.dataset.turn=l.turn;p.append(node('small','','第'+l.turn+'ターン'));}
          const line=node('span'),move=l.actionCount>1?l.opportunity+'/'+l.actionIndex:'';
          if(move&&move!==previousMove)line.append(node('b','bf-log-combo','連続行動　'+l.actionIndex+' / '+l.actionCount));
          // Older battles recorded a single unrounded percent in plain text.
          // Render that value without altering the saved receipt or reapplying meat.
          const text=String(l.text||l).replace(/(を与えた。勧誘率 )(\d+(?:\.\d+)?(?:e[+-]?\d+)?)%。$/,
            (_,prefix,percent)=>prefix+Recruitment.formatRate(Number(percent)/100)+'。');
          line.append(document.createTextNode(text));p.append(line);trayBody.append(p);previousMove=move;
        }
        const jumps=RUI.el('div',null,'r-line');
        jumps.append(RUI.button('先頭へ',()=>trayBody.scrollTop=0),RUI.button('最新へ',()=>trayBody.scrollTop=trayBody.scrollHeight));
        const select=RUI.search('ターン','',()=>{},'number');select.min=1;select.max=battle.turn;
        const jump=()=>{const target=trayBody.querySelector('[data-turn="'+Number(select.value)+'"]');if(target)trayBody.scrollTop+=target.getBoundingClientRect().top-jumps.getBoundingClientRect().bottom-4};
        select.onchange=jump;jumps.append(select,RUI.button('移動',jump));
        trayBody.prepend(jumps);jumps.style.cssText='position:sticky;top:0;background:#162c30';
        trayBody.scrollTop=trayBody.scrollHeight;
      } else {
        const shown=visible.get(u.key)||u,def=getDefinition(u),rs=views.get(u.key).labels;
        trayTitle.textContent=formationName(battle,u);
        const sub=node('p','bf-unit-details',[isAlly(u)?'味方':'敵','Lv.'+u.lv,rs.rank&&rs.rank+'ランク',rs.size&&rs.size+'サイズ',def.family].filter(Boolean).join('　'));
        const grid=node('dl','bf-detail-stats');
        for(const [id,name] of Object.entries({hp:'HP',mp:'MP',atk:'攻撃',def:'守備',spd:'素早さ',wis:'賢さ'})){
          grid.append(node('dt','',name),node('dd','',id==='hp'||id==='mp'?shown[id]+' / '+u.stats[id]:u.stats[id]));
        }
        const state=effectList(shown);trayBody.append(sub,grid,node('p','','状態　'+(u.fled?'逃走':u.hp<=0?'戦闘不能':state.join('・')||'正常')));
        if(u.wildNebula){
          trayBody.append(node('p','bf-shell','星晶の外殻　物理・魔法に強く、状態異常にもかかりにくい。会心の一撃は守備力と外殻を無視する。'));
        }
      }
      close.focus({preventScroll:true});renderDeck();
    }
    function deckHead(label,sub,back=false,stacked=false){
      const h=node('header','bf-deck-head'),copy=stacked?node('div'):h;
      copy.append(node('h2','',label));if(sub)copy.append(node('p','',sub));if(stacked)h.append(copy);
      if(back)h.append(button('back','戻る','back','bf-top-btn'));h.append(banner);panel.append(h);return h;
    }
    function noticeLine(){if(notice){const n=node('p','bf-notice',notice);n.setAttribute('role','status');panel.append(n);}}
    let itemTab=options.guide&&window.WhistleStory?.lesson(story,battle)&&story.bag.meat?'meat':'tools',toolCategory='all';
    const buffSummary={might:'与ダメージ＋30%',shield:'被ダメージ−32%',haste:'素早さ＋50%'};
    function renderItemList(list, groups, category, meat){
      list.replaceChildren();
      list.classList.toggle('bf-buff-list',category==='buff');
      for(const group of groups){
        if(category!=='all' && category!==group.id)continue;
        if(!meat && category==='all' && groups.length>1)list.append(node('h3','bf-item-group',group.label));
        for(const item of group.items){
          const drug=item.kind==='buff' && BattleData.ITEMS[item.id];
          const label=item.name+' ×'+item.count;
          const details=drug?(drug.all?'味方全員':'味方1体')+'・3ターン\n'+buffSummary[drug.effect]:item.description;
          const explanation=meat && item.reason===Recruitment.fullReason ? details : item.reason||details;
          const option=actionButton('bfItem',item.id,label,explanation,item.usable);
          option.firstChild.prepend(ItemArt.inline(item.id));
          if(drug){
            option.classList.add('bf-buff-item');
            option.title=item.description;
          }
          list.append(option);
        }
      }
      if(!list.childElementCount)list.append(node('p','bf-empty',meat?'勧誘用の肉を持っていません。':'戦闘で使える道具を持っていません。'));
      list.scrollTop=0;
    }
    function updateItemTab(category){
      const list=panel.querySelector('.bf-item-list');
      if(view!=='items'||!list)return;
      itemTab=category;
      for(const tab of panel.querySelectorAll('[data-bf-item-tab]')){
        const active=tab.dataset.bfItemTab===category;
        tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;
        if(active)list.setAttribute('aria-labelledby',tab.id);
      }
      const meat=category==='meat';
      const items=core.items(story,battle).filter(item=>(item.kind==='meat')===meat);
      const groups=window.MenuCards.itemCategories(items);
      if(!meat && !groups.some(group=>group.id===toolCategory))toolCategory='all';
      const filters=panel.querySelector('.bf-item-filters');
      filters.replaceChildren();
      filters.hidden=meat || groups.length<2;
      if(!filters.hidden)filters.append(window.MenuCards.itemTabs(groups,toolCategory,id=>{
        toolCategory=id;
        renderItemList(list,groups,id,false);
      }));
      renderItemList(list,groups,meat?'all':toolCategory,meat);
      // Still show the credited rates when no more meat can be selected.
      if(meat && battle.feedRates){
        const summary=node('div','bf-fed-summary');
        let fullCount=0;
        for(const enemy of battle.enemies){
          if(enemy.fled || enemy.hp<=0)continue;
          const full=battle.fullBelly?.[enemy.key], capped=battle.feedRates[enemy.key]>=Recruitment.maxRate(battle,story);
          if(!full && !capped)continue;
          if(full)fullCount++;
          const row=node('div','');
          row.append(node('span','',formationName(battle,enemy)),
            node('b','',(full?'満腹':'上限')+' ・ 勧誘率 '+Recruitment.formatRate(battle.feedRates[enemy.key])));
          summary.append(row);
        }
        if(summary.childElementCount){
          if(fullCount===summary.childElementCount && !items.some(item=>item.usable))summary.append(node('small','',Recruitment.fullReason));
          list.prepend(summary);
        }
      }
    }
    function showItems(){
      deckHead('使用予約',battle.wildNebula?'この魔物は勧誘できません。':'道具・肉あわせて1ターンに1個',true);
      const tabs=node('div','bf-item-tabs'),list=node('div','bf-options bf-item-list');
      const filters=node('div','bf-item-filters');
      tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','持ち物の種類');
      list.id=(host.id||'bf')+'-item-list';list.setAttribute('role','tabpanel');
      const meatLabel=battle.wildNebula ? '肉（使用不可）' : battle.kind==='wild' ? '肉（上限'+Recruitment.formatRate(Recruitment.maxRate(battle,story))+'）' : '肉';
      for(const [value,label] of [['tools','道具'],['meat',meatLabel]]){
        const tab=node('button','bf-btn bf-item-tab',label);
        tab.type='button';tab.disabled=!!battle.wildNebula && value==='meat';tab.dataset.bfItemTab=value;tab.id=list.id+'-'+value;
        tab.setAttribute('role','tab');tab.setAttribute('aria-controls',list.id);tabs.append(tab);
      }
      tabs.onkeydown=e=>{
        if(drawer||busy||battle.wildNebula||!e.target.matches('[role=tab]'))return;
        const other=itemTab==='meat'?'tools':'meat';
        const target={ArrowLeft:other,ArrowRight:other,Home:'tools',End:'meat'}[e.key];
        if(!target)return;
        e.preventDefault();
        const tab=tabs.querySelector('[data-bf-item-tab="'+target+'"]');
        tab.focus({preventScroll:true});if(target!==itemTab)tab.click();
      };
      panel.append(tabs,filters,list);updateItemTab(itemTab);
    }
    function canRepeatMeat(){
      return lastMeat && view==='home' && !busy && !dead && !auto && plan==='party' &&
        !battle.outcome && !battle.pendingItem && core.previewItem(story,battle,lastMeat).ok;
    }
    function reservationLine(){
      if(canRepeatMeat()){
        const row=node('div','bf-reserved');
        const label='もう一度　'+BattleData.ITEMS[lastMeat.id].name+' → '+formationName(battle,unit(lastMeat.target));
        row.append(button('repeat-meat',label,'','bf-repeat-meat'));
        panel.insertBefore(row,panel.querySelector('.bf-basics,.bf-commands,.bf-options'));
        return;
      }
      const item=battle.pendingItem;if(!item)return;
      const def=window.BattleData.ITEMS[item.id];
      const row=node('div','bf-reserved'),label=node('span','bf-reserved-copy');
      const who=unit(item.target);
      const target=def?.kind==='blast'?'敵全体':def?.all?'味方全体':who?formationName(battle,who):'対象不明';
      label.append(node('small','',def?.kind==='meat'?'肉予約':'道具予約'),node('strong','',(def?.name||item.id)+' → '+target));
      label.setAttribute('role','status');row.append(label);
      if(view==='home'||view==='items'){
        if(view==='home')row.append(button('change-item','変更','','bf-top-btn'));
        row.append(button('cancel-item','取消','','bf-top-btn'));
      }
      panel.insertBefore(row,panel.querySelector('.bf-basics,.bf-commands,.bf-options'));
    }
    function targetKeys(){
      if(!choice)return [];
      if(view==='item-target'&&Array.isArray(choice.targets))return choice.targets;
      return core.targets(commandBattle(),source,choice.id,story);
    }
    function addAffinity(btn,action,enemies){
      if(!action.el || !['physical','magic'].includes(action.kind) || !enemies.length)return;
      const el=BattleData.ELEMENTS[action.el],line=node('span','bf-affinity');
      const counts={weak:0,resist:0,neutral:0};
      for(const enemy of enemies)counts[core.affinityLabel(core.elementFactor(action,enemy))]++;
      const element=node('span','bf-element',el.name+'属性');element.style.color=el.color;
      line.append(element);
      for(const [id,label] of [['weak','弱点'],['resist','耐性'],['neutral','通常']]){
        if(!counts[id] || (id==='neutral' && counts[id]!==enemies.length))continue;
        const count=enemies.length>1?counts[id]+'体':'';
        line.append(node('span','bf-aff-'+id,label+count));
      }
      btn.append(line);
    }
    function showTargets(){
      const keys=targetKeys();setTargets(keys);
      if(core.xSpread(source,choice)){
        const effect=Companions.xFocusEffect(choice);
        deckHead(choice.name+'の主対象','敵全体に直撃'+(effect?'・'+effect+'は選んだ1体のみ':''),true,true);
      }else deckHead(choice.name+'の対象','技を使う相手を選ぶ',true);
      const list=node('div','bf-options');
      const projected=commandBattle();
      for(const k of keys){
        const t=projected.allies.find(u=>u.key===k)||projected.enemies.find(u=>u.key===k);if(!t)continue;
        const b=actionButton('bfTarget',t.key,formationName(battle,t),(t.hp===0?'戦闘不能 · ':'')+'HP '+t.hp+' / '+t.stats.hp);
        if(choice.targetSide==='enemy')addAffinity(b,choice,[t]);
        list.append(b);
      }
      panel.append(list);if(!keys.length)panel.append(node('p','bf-empty','選べる対象がいません。'));
    }
    function showItemTargets(){
      const keys=targetKeys();setTargets(keys);
      const heading=choice.name+'の対象';
      deckHead(heading,choice.kind==='meat'?'勧誘上限 '+Recruitment.formatRate(Recruitment.maxRate(battle,story)):'予約する相手を選ぶ',true).querySelector('h2').prepend(ItemArt.inline(choice.id));
      const list=window.MenuCards.group(heading);
      list.classList.add('bf-options','bf-item-targets');
      list.addEventListener('keydown',window.MenuCards.navigate);
      const team=choice.targetSide==='enemy'?battle.enemies:battle.allies;
      const reserved=battle.pendingItem?.id===choice.id?battle.pendingItem:null;
      for(const target of team){
        const reason=keys.includes(target.key)?'':
          core.previewItem(story,battle,{id:choice.id,target:target.key}).reason||'この対象には使えません。';
        const full=choice.kind==='meat' && battle.fullBelly?.[target.key]===true;
        const status=target.fled?'逃走':target.hp<=0?'戦闘不能':
          full?'満腹 ・ 勧誘率 '+Recruitment.formatRate(battle.feedRates[target.key]):effectList(target).join('・')||'正常';
        const card=window.MenuCards.member({
          speciesId:target.species,name:formationName(battle,target),...views.get(target.key).labels,level:target.lv,
          hp:target.hp,maxHp:target.stats.hp,mp:target.mp,maxMp:target.stats.mp,status,
        },{image:()=>paintSource(target,options.portrait,choice.targetSide==='ally'),selected:reserved?reserved.target===target.key:undefined,reason});
        card.dataset.bfTarget=target.key;
        if(full)card.classList.add('bf-fed');
        list.append(card);
      }
      panel.append(list);
      if(!keys.length)panel.append(node('p','bf-empty','選べる対象がいません。'));
    }
    function showTactics(){
      deckHead('作戦を変える','おまかせや追加行動に反映',true);
      const hint='「手を出すな」は回復・補助か防御。'+(battle.kind==='arena'&&!battle.royal?'':'直接命令のほか、')+'反撃や毒のダメージは有効。';
      panel.append(RUI.tactics(battle.allies,null,(m,id)=>options.onTactic?.(m,id),hint));
    }
    function focusCommand(){
      if(dead||drawer||recruitPanel||growthPanel||cue)return;
      const action=panel.querySelector('[data-bf-action]:not(:disabled),[data-bf-target]:not(:disabled),[data-bf-item]:not(:disabled),[data-bf="start"],[data-bf="finish"]:not(:disabled),[data-bf="skip"]:not(:disabled),[data-bf="speed"]');
      (action||root).focus({preventScroll:true});
    }
    // The run lives in the save. Automatic progression is a local preference
    // for this sitting only, never carried across a reload.
    let chained=false,leaving=false;
    const checkpoint=n=>n%10===0 || (n>=55 && n<=95 && n%5===0);
    function chainAllowed(){
      if(battle.royal || battle.shadowOffer || battle.campaignPhase || battle.kind==='boss')return false;
      if(battle.kind==='training')return battle.outcome!=='escape' && TrainingGround.continuing(battle);
      if(battle.outcome!=='win')return false;
      if(battle.streak)return !checkpoint(battle.streak.n);
      if(battle.kind==='arena')return battle.arena?.wave<3;
      return battle.dungeonEvent?.kind==='ancient' && battle.dungeonEvent.wave<3;
    }
    const streakActions=(...actions)=>{
      const group=node('div','bf-commands streak-actions');
      group.append(...actions);panel.append(group);
    };
    function streakHead(){
      const {wins,medals}=story.streak.run;
      const next=wins+1, win=battle.outcome==='win', lost=battle.outcome==='lose';
      const label=lost?'敗退':win?'勝利！':'勝ち抜き';
      deckHead(label+'　'+wins+'連勝','最高 '+story.streak.best+' 勝　通常 '+medals+' 枚');
      if(!lost){
        const detail=node('p','streak-progress');
        const pending=StreakRewards.status(story).pending;
        const hint=win?'次は 第 '+next+' 戦'+(next%10===0?'・強化戦':''):pending?'受取待ち '+pending+' 件':'作戦におまかせ';
        detail.append(node('span','',hint),
          node('span','','全回復まで あと '+(10-wins%10)+' 勝'));
        panel.append(detail);
      }
    }
    // Manual "next" and the countdown use the same decision. A stop, a hidden
    // page or a failed save invalidates even an in-flight continuation.
    async function resultChoice(action){
      if(dead || finished || leaving || drawer || busy || growthPanel || recruitPanel)return;
      const carry=action==='next' && chained && chainAllowed();
      leaving=true;cancelAutoTimer();
      if(carry){
        const token=generation,ready=await autoReady();
        if(dead)return;
        if(!ready || token!==generation || !chained){
          leaving=false;stopAuto();return;
        }
      }
      if(!battle.streak){finish(carry);return;}
      autoStop();panel.inert=true;
      const token=generation;
      const changed=await options.onStreak(action,carry,()=>token===generation && !document.hidden && !dead);
      if(dead || changed)return;
      leaving=false;panel.inert=false;notice='記録を確認してください。';renderDeck();
    }
    function streakResult(){
      const next=button('finish',battle.outcome==='win'?'次へ':'精算へ','check','bf-primary');
      const group=[next];
      if(battle.outcome==='win'){
        group.push(button('cashout','ここで精算','back'));
        if(chained)group.push(button('pause-chain','オート停止','pause'));
      }
      for(const btn of group)btn.disabled=!finishReady;
      streakActions(...group);
    }
    function showStreakCommands(){
      if(view==='tactics'){showTactics();return;}
      if(view==='retire'){
        deckHead('ここで棄権しますか？');
        panel.append(node('p','bf-notice','この試合は数えず、'+story.streak.run.wins+'連勝で精算します。'));
        streakActions(button('back','戦闘に戻る','back','bf-primary'),button('retire-yes','棄権して精算','check'));
        return;
      }
      streakHead();
      const chain=button('auto',auto?'オート停止':'連続オート',auto?'pause':'auto');
      chain.setAttribute('aria-pressed',String(auto));
      const tactics=options.onTactic?[button('tactics','作戦','command')]:[];
      streakActions(button('start','行動開始','check','bf-primary'),chain,...tactics,button('retire','棄権','back'));
      noticeLine();
    }
    function applyTextMode(toggle,list){
      toggle.setAttribute('aria-pressed',String(showMoveText));
      toggle.querySelector('.bf-text-state').textContent=showMoveText?'ON':'OFF';
      list.classList.toggle('bf-explained',showMoveText);
    }
    function toggleMoveText(toggle){
      // Keep the technique in view across different column counts.
      const list=panel.querySelector('.bf-move-list'),top=list.getBoundingClientRect().top;
      const anchor=[...list.children].find(el=>el.getBoundingClientRect().bottom>top+2);
      const atEnd=list.scrollTop>0&&list.scrollHeight-list.scrollTop<=list.clientHeight+1;
      showMoveText=!showMoveText;applyTextMode(toggle,list);
      if(atEnd)list.scrollTop=list.scrollHeight;
      else if(anchor)list.scrollTop+=anchor.getBoundingClientRect().top-top;
      moveScroll.clear();moveScroll.set(source.key,list.scrollTop);
    }
    // Targets and tactics fit their content. Move only the ally status strip.
    function fitSelectionPanel(){
      if(dead||!box.matches('.bf-choosing-target,.bf-choosing-tactics'))return;
      const rise=Math.max(0,field.parentElement.getBoundingClientRect().bottom-panel.getBoundingClientRect().top);
      box.style.setProperty('--bf-target-rise',rise+'px');
      box.classList.toggle('bf-room-for-allies',rise===0||rise+6<=field.clientHeight*.08);
    }
    const selectionObserver=typeof ResizeObserver==='function'?new ResizeObserver(fitSelectionPanel):null;
    selectionObserver?.observe(panel);
    selectionObserver?.observe(field);
    const selectionOpen=()=>!busy&&!battle.outcome&&['actions','target','items','item-target','tactics'].includes(view);
    let playback;
    function showPlayback(){
      deckHead(busy?'行動中':'次のターンへ',auto?'連続オート':'');
      if(!playback || !!playback.querySelector('[data-bf=speed]')!==auto){
        playback=node('div','bf-commands bf-playback');
        const send=button('skip','演出を送る','skip');
        send.setAttribute('aria-label','このターンの演出を送る');playback.append(send);
        if(auto){
          const rate=button('speed','','speed');speedLabel(rate);
          playback.append(rate,button('auto','オート停止','pause','bf-primary'));
        }
      }
      playback.firstElementChild.disabled=!busy;
      panel.append(playback);
    }
    function renderDeck(){
      if(dead)return;
      if(drawer&&selectionOpen())return;
      box.classList.toggle('bf-expanded',selectionOpen());
      box.classList.toggle('bf-choosing-target',selectionOpen()&&view==='target');
      box.classList.toggle('bf-choosing-tactics',selectionOpen()&&view==='tactics');
      box.classList.remove('bf-room-for-allies');
      const focused=document.activeElement;
      if(panel.contains(focused))queueMicrotask(()=>{
        if(document.activeElement!==document.body)return;
        if(panel.contains(focused)&&!focused.disabled)focused.focus({preventScroll:true});
        else focusCommand();
      });
      panel.scrollTop=0;
      field.querySelector('.bf-victory')?.remove();
      panel.replaceChildren();setTargets();
      if(busy||auto){showPlayback();return;}
      if(battle.outcome){
        const outcome=battle.outcome;
        if(battle.streak)streakHead();else deckHead(outcome==='win'?'戦闘終了':resultNames[outcome]||'戦闘終了');
        const reward=node('div','bf-rewards');
        const notice=options.discoveryNotice?.();
        options.guide?.reward(reward);
        if(notice)reward.append(node('p','',notice));
        const shown=new Set(growth?.rows.map(row=>row.name+'がLv.'+row.to+'に上がった。'));
        for(const r of Array.isArray(battle.reward)?battle.reward:[]){
          const text=r.text??r;
          if(!shown.has(text)){const row=node('p','',text);window.FragmentUI?.decorate(row,text);reward.append(row);}
        }
        if(outcome==='win'){
          if(!recruitPanel&&!growthPanel)field.append(victoryPanel(reward,core.experienceReceipt(battle),battle.bookPrize));
          // Keep the deck's original intrinsic height on rotation, including tall gem rows.
          // Only the field presents the full list. The controls retain their old tap targets.
          reward.classList.add('bf-recap');
          const recap=battle.kind==='training'||battle.streak
            ? battle.reward.find(text=>typeof text==='string'&&text.endsWith(' EXP'))||resultNames.win
            : options.shadowLedger ? '帰還後の所持金　'+(story.gold+options.shadowLedger.pending).toLocaleString('ja-JP')+' G'
            : '所持金　'+(story.gold??0).toLocaleString('ja-JP')+' G';
          if(reward.childElementCount)reward.append(node('span','bf-recap-line',recap));
        }
        if(reward.childNodes.length)panel.append(reward);
        if(battle.streak){streakResult();return;}
        const ironArenaDefeat=battle.kind==='arena' && outcome==='lose' && story.difficultyId==='iron';
        const finishLabel=outcome==='win' && battle.dungeonEvent?.kind==='ancient' ?
          (battle.dungeonEvent.wave<3?'次の戦いへ':battle.dungeonEvent.set<3?'続行を選ぶ':'探索へ戻る') :
          outcome==='win' && battle.campaignPhase==='end-5' && !options.legacyFinalClear ? '逆流の核を見届ける' :
          outcome==='win' && battle.dungeonId===28 && /^end-[1-4]$/.test(battle.campaignPhase) ? 'B'+(battle.floorNumber+1)+'へ進む' :
          outcome==='win' && battle.campaignPhase==='surface-wardens' ? '決戦へ進む' :
          battle.shadowOffer?'次へ':battle.kind==='training' ? (TrainingGround.continuing(battle)?'次の修練へ':outcome==='lose'?'街に戻る':'修練を終える') :
          battle.kind==='arena' && !ironArenaDefeat ? (outcome==='win'&&!battle.royal&&battle.arena.wave<3?'次の試合へ':'受付へ戻る') :
          outcome==='lose'||(outcome==='win'&&battle.kind==='boss')?'街に戻る':'探索へ戻る';
        const next=button('finish',finishLabel,'check','bf-primary bf-finish');
        next.disabled=!finishReady;
        if(chained){
          const pause=button('pause-chain','オート停止','pause');
          pause.disabled=!finishReady;streakActions(next,pause);
        }else panel.append(next);
        return;
      }
      if(battle.streak){showStreakCommands();return;}
      switch(view){
        case 'actions':{
          const party=liveAllies();source=party[groupIndex];
          if(!source){view='home';renderDeck();return;}
          const heading=deckHead(source.name+'の命令',party.length>1?(groupIndex+1)+' / '+party.length+'体目':'',true);
          heading.querySelector('h2').title=source.name;
          const actorKey=source.key,actions=sourceActions(source);
          const basics=node('div','bf-basics'),list=node('div','bf-options bf-move-list');
          const toggle=button('move-text','技説明',null,'bf-text-toggle');
          const state=node('span','bf-text-state');
          state.setAttribute('aria-hidden','true');toggle.append(state);
          applyTextMode(toggle,list);
          for(const id of ['hit','guard']){
            const a=actions.find(x=>x.id===id);
            if(!a)continue;
            const spread=core.xSpread(source,a);
            const b=actionButton('bfAction',id,a.name,spread?'敵全体':'',a.usable!==false);
            b.title=Companions.xMoveText(a,spread);b.setAttribute('aria-description',b.title);
            basics.append(b);
          }
          basics.append(toggle);
          const projected=commandBattle();
          for(const a of actions){
            if(a.id==='hit'||a.id==='guard')continue;
            const spread=core.xSpread(source,a),effect=spread&&Companions.xFocusEffect(a);
            const range=spread?'敵全体'+(effect?'・'+effect+'は1体':''):describeTarget(a);
            let hint=(actionKinds[a.kind]||'技')+' · '+range+' · MP '+(a.mp||0);
            if(!a.usable)hint+=' ／ '+(source.mp<a.mp?'MP不足':a.kind==='revive'&&story.difficultyId==='iron'?'人生縛り':'対象なし');
            const b=actionButton('bfAction',a.id,a.name,hint,a.usable!==false);
            if(a.el && a.targetSide==='enemy'){
              const keys=core.targets(projected,source,a.id,story);
              addAffinity(b,a,projected.enemies.filter(t=>keys.includes(t.key)));
            }
            if(a.desc){b.title=Companions.xMoveText(a,spread);b.append(node('span','bf-move-text',b.title));}
            list.append(b);
          }
          if(party.length>1)list.append(button('order-ai','この仲間はおまかせ','auto'));
          panel.append(basics,list);
          list.scrollTop=moveScroll.get(actorKey)||0;
          list.onscroll=()=>{if(list.isConnected)moveScroll.set(actorKey,list.scrollTop);};
          break;
        }
        case 'target':showTargets();break;
        case 'items':showItems();break;
        case 'item-target':showItemTargets();break;
        case 'tactics':showTactics();break;
        default:{
          const manual=Object.keys(orders).length>0;
          const warning=core.turnWarning(battle);
          const omen=battle.campaignPhase==='end-astnok'?'魔眼が見開かれた！':'瞳に星光が集まる……';
          const heading=deckHead(warning?omen:'行動を選ぶ',auto?'連続オート中':plan==='auto'?'連続オート':plan==='escape'?'逃走':manual?'':'おまかせ');
          if(warning){
            const title=heading.querySelector('h2');
            title.setAttribute('aria-label',warning);
            title.style.color='#ffd382';
          }
          if(manual&&plan==='party'){
            const review=node('details','bf-orders');
            review.append(node('summary','','命令の確認'));
            const list=node('div','bf-order-review');
            for(const ally of liveAllies()){
              const order=orders[ally.key],a=order&&sourceActions(ally).find(x=>x.id===order.action);
              const t=order&&unit(order.target);
              const destination=a&&t&&core.xSpread(ally,a)?'敵全体（主対象　'+formationName(battle,t)+'）':
                a?.all?describeTarget(a):t?.name||'自分';
              list.append(node('p','',ally.name+'　'+(a?a.name+' → '+destination:'おまかせ')));
            }
            review.append(list,button('ai','全員おまかせ','auto','bf-top-btn'));heading.append(review);
          }
          const group=node('div','bf-commands');
          const autoButton=button('auto',auto?'オート停止':'連続オート',auto?'pause':'auto');
          const escapeButton=button('escape','逃げる','escape');
          autoButton.setAttribute('aria-pressed',String(plan==='auto'||auto));
          escapeButton.setAttribute('aria-pressed',String(plan==='escape'));
          const itemButton=button('items',battle.wildNebula?'道具':'道具・肉','items');
          const ordersButton=button('orders','命令する','command');
          if(battle.royal){
            escapeButton.disabled=true;
            escapeButton.title='王の試練からは逃げられません。';
          }else if(battle.kind==='arena'){
            ordersButton.disabled=true;
            ordersButton.title='格闘場では仲間の作戦に任せます。';
            itemButton.disabled=true;
            itemButton.title='格闘場では道具と肉を使えません。';
          }
          if(Eldora.locked(battle)){
            escapeButton.disabled=true;escapeButton.title='呪われた魔物を倒すまで逃げられない';
            if(battle.turn===1)panel.append(node('small','bf-notice','黄金の呪いが発動した！　呪われた魔物を倒すまで逃げられない。'))
          }
          group.append(button('start','行動開始','check','bf-primary'),ordersButton,autoButton,itemButton,escapeButton);
          if(options.onTactic)group.append(button('tactics','作戦','command'));
          if(options.onSuspend)group.append(button('suspend','中断','back'));
          panel.append(group);
          if(!auto)options.guide?.deck(panel,group);
        }
      }
      reservationLine();
      noticeLine();
      fitSelectionPanel();
    }
    function ordered(action,target){
      if(action)orders[source.key]={action:action.id,target};
      else delete orders[source.key];
      groupIndex++;
      view=groupIndex<liveAllies().length?'actions':'home';choice=null;renderDeck();
    }
    function chooseAction(a){
      if(!a||a.usable===false)return;
      choice=a;
      if(a.kind==='guard'||a.targetSide==='self'){ordered(a,source.key);return;}
      if(a.all){const first=targetKeys()[0];if(first)ordered(a,first);return;}
      view='target';renderDeck();
    }
    function chooseTarget(key){
      if(view==='item-target'){changeItem({type:'item',id:choice.id,target:key});return;}
      if(targetKeys().includes(key))ordered(choice,key);
    }
    function goBack(){
      notice='';
      const previous=view;
      if(view==='target')view='actions';
      else if(view==='item-target')view='items';
      else if(view==='actions'&&groupIndex>0){groupIndex--;view='actions';}
      else view='home';
      renderDeck();
      if(previous==='item-target')panel.querySelector('[data-bf-item="'+choice.id+'"]:not(:disabled)')?.focus();
      if(previous==='target')panel.querySelector('[data-bf-action="'+choice.id+'"]:not(:disabled)')?.focus({preventScroll:true});
      if(view==='home'&&(previous==='actions'||previous==='tactics'))panel.querySelector(previous==='actions'?'[data-bf="orders"]':'[data-bf="tactics"]')?.focus({preventScroll:true});
      if(previous==='items')panel.querySelector('[data-bf="items"]')?.focus({preventScroll:true});
    }
    const fxAllowed=()=>{
      const mode=typeof options.fxMode==='function'?options.fxMode():options.fxMode;
      return mode!=='off'&&(mode!=='boss'||battle.kind==='boss'||battle.royal===true);
    };
    async function playCue(kind){
      if(!fxAllowed()||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return false;
      let duration;
      if(battle.streak){
        if(kind==='win'&&chained)duration=chainTime(520,300,300);
        if(kind==='encounter'&&options.continueAuto&&auto)duration=chainTime(400,200,150);
      }
      const playback=window.BattleCues?.play(root,kind,duration);
      if(!playback)return false;
      cue=playback;box.inert=true;root.focus({preventScroll:true});
      try{await playback.finished;}
      finally{
        if(cue===playback){cue=null;if(!dead)box.inert=false;}
      }
      return true;
    }
    function finish(continueAuto=false){
      if(dead||finished||!battle.outcome)return;
      finished=true;autoStop();options.onFinish?.(battle.outcome,continueAuto);
    }
    function skip(){
      if(!busy||cue)return;
      roundSkip=true;anim?.abort();window.BattleFX?.skip?.(field);
    }
    function send(command){
      const canGrow=battle.kind!=='arena' && ['round','escape'].includes(command.type);
      const before=canGrow ? growthView?.snapshot(story) : null;
      options.guide?.mode(auto);
      const result=options.onCommit?options.onCommit(command):core.step(story,battle,command);
      if(!before)return result;
      function describeGrowth(response){
        if(!response?.ok || battle.outcome!=='win')return response;
        const rows=growthView.changes(before,story,battle);
        if(rows.length){
          growth={rows,viewed:false};
          if(options.growthScope)growthView.remember(battle,story,rows,options.growthScope);
        }
        return response;
      }
      return typeof result?.then==='function' ? result.then(describeGrowth) : describeGrowth(result);
    }
    function changeItem(command){
      // The game and the theatre both mutate drafts synchronously. Only the
      // field's onCommit adapter writes them to the existing save slot.
      const result=send(command);
      if(result?.ok){
        view='home';choice=null;
        notice=command.type==='cancel-item'?'予約を取り消した。':'';
      }else notice=result?.reason||'この道具は予約できません。';
      renderDeck();
    }
    async function presentItem(preview,onImpact){
      note(window.BattleData.ITEMS[preview.id].name+(preview.kind==='meat'?'を投げた！':'を使う！'));
      if(!fxAllowed()||roundSkip||!window.BattleFX?.playItem)return;
      anim=new AbortController();
      try{
        const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        // Changing the command deck can resize the field before the observer runs.
        formation.layout();
        if(preview.kind==='blast'){
          const outcomes=preview.events.map(event=>({...event,type:'damage',amount:-event.amount}));
          await window.BattleFX.play(field,{type:'action',skill:'magma',targets:preview.targets,outcomes},
            {actor:battle.allies.find(unit=>unit.hp>0),targets:preview.targets.map(unit).filter(Boolean),
              speed:1.8,reduced,signal:anim.signal});
        }else await window.BattleFX.playItem(field,preview,{speed:1,reduced,signal:anim.signal,onImpact});
      }catch(error){if(!anim.signal.aborted)console.warn('道具演出を終了しました。',error);}
      finally{anim=null;}
    }
    function showMeatChance(event){
      const badge=node('div','bf-meat-chance');
      badge.dataset.bfMeatTarget=event.target;
      const prior=event.previousChanceLabel;
      const caption=node('small','','勧誘率　'+prior+' →');
      const value=node('b','bf-meat-rate',event.chanceLabel);
      const gauge=node('i','bf-meat-gauge');gauge.setAttribute('aria-hidden','true');
      gauge.style.setProperty('--bf-before',clamp(event.previousChance/100,0,1));
      gauge.style.setProperty('--bf-after',clamp(event.chance/100,0,1));
      badge.append(caption,value,gauge);
      if(event.fullBelly)badge.append(node('small','','満腹'));
      badge.setAttribute('role','status');
      badge.setAttribute('aria-label',formationName(battle,unit(event.target))+'の勧誘率 '+prior+'から'+event.chanceLabel+(event.fullBelly?'　満腹':''));
      field.append(badge);formation.layout();return badge;
    }
    async function feedMeat(locked,preview){
      let submitted,badge,shownAt;
      // A skipped throw and a natural catch can both reach receive. Commit one
      // turn, and display the rate returned for that enemy by the battle rules.
      const receive=()=>{
        if(dead||submitted)return;
        submitted=(async()=>{
          const response=await send(locked);
          const event=response?.ok&&response.events?.find(e=>e.type==='item'&&e.kind==='meat');
          if(event&&!dead){
            lastMeat={id:preview.id,target:event.target};
            note(event.fullBelly ? formationName(battle,unit(event.target))+'はお腹がいっぱいになった！' :
              formationName(battle,unit(event.target))+'が'+window.BattleData.ITEMS[preview.id].name+'を受け取った。');
            badge=showMeatChance(event);shownAt=performance.now();
          }
          return response;
        })();
      };
      try{
        await presentItem(preview,receive);
        if(dead)return;
        receive(); // Fast play, an interrupted canvas or a missing renderer.
        const response=await submitted;
        if(badge&&!dead){
          const hold=roundSkip||!fxAllowed()?620:1050;
          const remaining=hold-(performance.now()-shownAt);
          if(remaining>0)await new Promise(resolve=>setTimeout(resolve,remaining));
        }
        return response;
      }finally{badge?.remove();}
    }
    function legacyCleansed(action,event,turn){
      // The older cleanse actions record success in the combat log, without a separate state event.
      return action?.cleanse && !action.expanded &&
        battle.log.some(row=>row.turn===turn && row.opportunity===event.opportunity &&
          row.actionIndex===event.actionIndex && row.actor===event.actor &&
          row.text.endsWith('の状態異常が解除された。'));
    }
    async function animate(events,turn){
      const flash=fxAllowed(),reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      let index=0, regenPlayed=false, mpPlayed=false;
      // Publish all recovered HUD values together. Give the player a moment to
      // read them before a move uses MP or the first enemy hit lands.
      const itemEvents=[];
      while(events[index]?.type==='item'){
        const event=events[index++];
        if(event.kind==='meat')continue;
        itemEvents.push(event);
        applyEvent(event);
        if(!roundSkip){
          const drug=event.kind==='buff' && BattleData.ITEMS[event.skill];
          note(drug?drug.name+'　'+(drug.all?'味方全員':'味方1体')+'の'+buffSummary[drug.effect]+'（3ターン）':event.text);
        }
      }
      if(itemEvents.length&&!roundSkip){
        window.HealingSound?.play(window.HealingSound.kind({type:'item',kind:itemEvents[0].kind},itemEvents));
      }
      if(itemEvents.length&&flash&&!roundSkip){
        anim=new AbortController();
        await new Promise(resolve=>{
          const timeout=setTimeout(resolve,260);
          anim.signal.addEventListener('abort',()=>{clearTimeout(timeout);resolve();},{once:true});
        });
        anim=null;
      }
      while(index<events.length&&!dead){
        const e=events[index++];
        if(e.type==='amaterasu-phase'){
          applyAccord(e);await presentAccord(e);
          continue;
        }
        if(e.type!=='action'){
          applyEvent(e);
          // Passive recovery can affect several allies at the end of one turn.
          if(!roundSkip && !mpPlayed && e.type==='mp' && e.amount>0){
            mpPlayed=true;
            window.HealingSound?.play('mp');
          }
          if(!roundSkip && !mpPlayed && !regenPlayed && e.type==='heal' && e.amount>0 && ['vigor','star830'].includes(e.skill)){
            regenPlayed=true;
            window.HealingSound?.play('regen');
          }
          if(!roundSkip&&e.text)note(e.text);
          else if(!roundSkip&&e.blocked)note((unit(e.target)?.name||'仲間')+'は'+(statusNames[e.status]||'状態異常')+'で動けない。');
          continue;
        }
        const enhanced=window.LiveSkillFX?.has(e.skill);
        const illustrated=window.NovaFX?.has(e.skill) && e.opportunity!=null && e.actionIndex!=null;
        const outcomes=[];
        while(index<events.length&&events[index].type!=='action'){
          const next=events[index];
          // MP rebates and drain may occur between two hits of the same illustrated cast.
          // Keep the adjacent outcomes with their action without consuming another actor's turn.
          const sameCast=(illustrated||enhanced) && next.opportunity===e.opportunity && next.actionIndex===e.actionIndex;
          if(next.type==='amaterasu-phase'||(!sameCast&&next.actor!==e.actor)||(next.skill!==e.skill&&!(sameCast&&(illustrated||next.skill==='thorn')))||next.blocked)break;
          outcomes.push(next);index++;
        }
        const actor=unit(e.actor),action=window.BattleData?.ACTIONS?.[e.skill],namedSkill=action?.name;
        const legacyCleanse=legacyCleansed(action,e,turn);
        const count=e.actionCount>1?'　'+e.actionIndex+' / '+e.actionCount+'回行動':'';
        if(!roundSkip)note((namedSkill?(actor?.name?actor.name+'の':'')+namedSkill:e.text||'')+(action?.thirdHitChance&&e.hitCount?'　'+e.hitCount+'連撃':'')+count);
        applyEvent(e);
        const applied=new Set();
        const onResult=i=>{if(!dead&&!applied.has(i)){applied.add(i);applyEvent(outcomes[i]);}};
        const second=outcomes.findIndex(o=>o.hitIndex===2);
        const applyUntil=end=>{for(let i=0;i<end;i++)onResult(i);};
        // Resolve per target, display per swing. Keep incidental effects with their strike.
        let swing=1;
        const beats=action?.thirdHitChance&&e.hitCount ? outcomes.map(o=>swing=o.hitIndex||o.beat||swing) : null;
        const showBeat=n=>beats?.forEach((beat,i)=>{if(beat===n)onResult(i)});
        const impact=()=>beats?showBeat(1):applyUntil(second<0?outcomes.length:second);
        const followup=()=>beats?showBeat(2):applyUntil(outcomes.length);
        if(flash&&!roundSkip&&window.BattleFX?.play){
          const keys=e.targets?.length?e.targets:[...new Set(outcomes.filter(t=>['damage','heal','miss','state','faint'].includes(t.type)).map(t=>t.target).filter(Boolean))];
          const targets=keys.map(unit).filter(Boolean);
          anim=new AbortController();
          try{
            formation.layout();
            // The arena partner has a different move pool. Only dress the first attack.
            // Keep the command name, targets, rolls and move list from the resolved turn.
            const royalCall=battle.royal===true && !!window.NovaFX && !royalCalls.has(battle) &&
              actor?.species===1107 && battle.enemies.some(enemy=>enemy.key===e.actor) &&
              (e.skill==='hit'||['physical','magic'].includes(action?.kind)) && (action?.hits||1)===1;
            if(royalCall)royalCalls.add(battle);
            await window.BattleFX.play(field,{...e,outcomes},{actor,targets,royalCall,speed:auto?autoSpeed():1,reduced,onResult,legacyCleanse,signal:anim.signal,onImpact:impact,onFollowup:followup,onThird:()=>showBeat(3)});
          }catch(error){if(!anim?.signal.aborted)console.warn('戦闘演出を終了しました。',error);}
          finally{anim=null;}
        }
        if(!flash&&!roundSkip&&!enhanced){
          window.HealingSound?.play(window.HealingSound.kind({kind:action?.kind,action,all:action?.all},outcomes,{legacyCleanse}));
        }
        applyUntil(outcomes.length);
        const pursuit=outcomes.find(event=>event.type==='pursuit');
        if(!roundSkip&&pursuit)note(pursuit.text);
      }
      // Renew and equipment can restore points without a separate event.
      // Compare with the last displayed values, which already include MP costs.
      if(!dead && !roundSkip && !mpPlayed && !regenPlayed){
        const restored=units();
        if(restored.some(u=>(u.recovery||u.traits?.includes('renew')) && u.mp>(visible.get(u.key)?.mp ?? u.mp))){
          window.HealingSound?.play('mp');
        }else if(restored.some(u=>u.recovery && u.hp>(visible.get(u.key)?.hp ?? u.hp))){
          window.HealingSound?.play('regen');
        }
      }
    }
    function armFinish(delay=300){
      clearTimeout(finishTimer);finishReady=false;
      // A second tap on the last attack or the recruit card must not exit the battle.
      finishTimer=setTimeout(()=>{
        if(dead||recruitPanel||growthPanel)return;
        box.inert=false;finishReady=true;
        if(battle.streak || chained){
          for(const btn of panel.querySelectorAll('.streak-actions button'))btn.disabled=false;
          if(chained && !drawer){
            cancelAutoTimer();
            const token=generation;
            timer=setTimeout(()=>{
              if(!dead && token===generation && chained)resultChoice('next');
            },battle.streak?chainTime(1600,800,600):1200);
          }
        }
        const next=panel.querySelector('[data-bf="finish"]');
        if(next){
          next.disabled=false;
          if(document.activeElement===root)next.focus({preventScroll:true});
        }
      },delay);
    }
    function presentGrowth(){
      if(battle.outcome!=='win'||!growth?.rows.length||growth.viewed||!window.LevelUpPanel)return false;
      const reward=(Array.isArray(battle.reward)?battle.reward:[]).filter(text=>
        typeof text==='string'&&(/ EXP$|^[\d,]+ G$/.test(text)));
      if(drawer)drawerClose();
      finishReady=false;
      box.inert=true;
      growthPanel=window.LevelUpPanel.mount(root,{
        rows:growth.rows,portrait:member=>paintSource(member,options.portrait,true),reward,
        reduced:!fxAllowed(),onSound:()=>sound('level-up'),
        onClose:()=>{
          if(dead)return;
          growthPanel=null;
          growth.viewed=true;
          if(options.growthScope)growthView.acknowledge(battle,story,options.growthScope);
          armFinish(300);renderDeck();root.focus({preventScroll:true});
        }
      });
      if(growthPanel)return true;
      box.inert=false;finishReady=true;
      return false;
    }
    function presentRecruits(){
      if(battle.outcome!=='win')return false;
      const members=window.Recruitment.pendingJoins(story,battle);
      if(!members.length)return false;
      finishReady=false;
      if(drawer)drawerClose();
      box.inert=true;
      recruitPanel=window.RecruitPanel.open(root,{
        members,silhouette,portrait:member=>paintSource(member,options.portrait),
        reduced:!fxAllowed()||window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        onAcknowledge:uid=>{
          if(dead||!window.Recruitment.acknowledgeJoin(battle,uid))return false;
          options.onRecruitAcknowledged?.();
          return true;
        },
        onComplete:()=>{
          if(dead)return;
          recruitPanel=null;
          if(!presentGrowth()){armFinish(380);root.focus({preventScroll:true});}
          renderDeck();
        }
      });
      return true;
    }
    async function commit(command){
      if(dead||busy||cue||phaseDialog||battle.amaterasuSpeechPending||battle.outcome)return;
      const item=battle.pendingItem?{...battle.pendingItem}:null;
      const locked={...command,turn:battle.turn,item};
      cancelAutoTimer();clearTimeout(bannerTimer);
      busy=true;roundSkip=false;notice='';renderDeck();note('');
      try{
        const preview=item&&core.previewItem(story,battle,item);
        if(item&&!preview.ok){autoStop();notice=preview.reason;return;}
        if(command.orders){
          for(const ally of liveAllies(preview)){
            const id=command.orders[ally.key]?.action;
            const action=id&&sourceActions(ally).find(a=>a.id===id);
            // A stone reserved after a revival order can bring that target back
            // first. The resolver records the spent opportunity at zero MP.
            if(id&&(!action||ally.mp<action.mp||!action.usable&&action.kind!=='revive')){
              autoStop();notice=ally.name+'の命令を選び直してください。';return;
            }
          }
        }
        let response;
        if(item){
          const prepared=core.prepareItem(story,battle,item);
          if(!prepared.ok){autoStop();notice=prepared.reason;return;}
          locked.preparedItem=prepared;
          if(prepared.kind==='meat')response=await feedMeat(locked,prepared);
          else{
            await presentItem(prepared);
            if(!dead)response=await send(locked);
          }
        }else response=await send(locked);
        if(dead)return;
        if(!response?.ok){autoStop();notice=response?.reason||'この行動は今は選べません。';return;}
        await animate(response.events||[],locked.turn);
        if(dead)return;
        if(battle.outcome){
          const carry=auto && !document.hidden && chainAllowed();
          autoStop();chained=Boolean(carry);
          options.onOutcome?.(battle.outcome);
          if(battle.outcome==='win'&&!(options.story?.r47&&['end-astnok','surface-astria'].includes(battle.campaignPhase)))sound('victory');
          else if(battle.outcome==='lose')sound('defeat');
          note('');
          const played=await playCue(battle.outcome);
          if(dead)return;
          if(battle.outcome==='escape'){finish();return;}
          if(!presentRecruits()&&!presentGrowth())armFinish(played?0:300);
        }
        if(battle.campaignPhase==='end-astnok' && core.turnWarning(battle))autoStop();
        if(command.type==='escape'&&!battle.outcome)notice='逃げきれなかった。';
        orders={};groupIndex=0;plan='party';view='home';
      }finally{
        if(!dead&&!finished){
          busy=false;roundSkip=false;sync();displayLog=battle.log?.slice()||[];
          if(drawer==='log')drawerOpen('log');
          note('');renderDeck();queueAuto();
        }
      }
    }
    function start(){
      // In fast play the next turn can finish rendering between two taps.
      // Ignore the second tap even when it lands on the new turn's button.
      const now=performance.now();if(now<nextStartAt)return;
      nextStartAt=now+400;
      auto=plan==='auto' || auto;
      if(wild){if(auto)wildAuto.add(story);else wildAuto.delete(story);}
      commit({type:plan==='escape'?'escape':'round',orders:plan==='party'?{...orders}:{}});
    }
    // Remember rapid taps across deck replacements, cues and subsequent fights.
    // A held pointer must still belong to the exact same button on release.
    function press(e){
      if(!e.isPrimary)return;
      const b=e.target.closest('button'),now=performance.now(),prev=lastPress.get(host);
      const role=b?.dataset.bf==='auto'&&auto?'pause-chain':b?.dataset.bf;
      const repeat=prev && now-prev.time<400 && Math.hypot(e.clientX-prev.x,e.clientY-prev.y)<24;
      const origin=repeat?prev.origin:role;
      const blocked=repeat && origin!==role && role!=='skip' &&
        (['start','auto','skip','speed','pause-chain','finish','cashout','retire'].includes(origin) ||
         ['cashout','retire','retire-yes','pause-chain','speed','finish'].includes(role));
      lastPress.set(host,{x:e.clientX,y:e.clientY,time:now,origin,button:blocked||b?.disabled?null:b});
    }
    function click(e){
      if(drawer==='unit'){
        e.preventDefault();e.stopPropagation();dismissDrawer();return;
      }
      if(recruitPanel||growthPanel||cue||phaseDialog||finished)return;
      const b=e.target.closest('button');if(!b||!root.contains(b)||b.disabled)return;
      if(e.detail>0 && lastPress.get(host)?.button!==b)return;
      if(b.dataset.bf==='speed'){
        if(auto&&!drawer){BattleSettings.setSpeed(autoSpeed()%3+1);speedLabel(b);}
        return;
      }
      if(!busy){clearTimeout(bannerTimer);note('');}
      if(b.dataset.bf==='close'){dismissDrawer();return;}
      if(b.dataset.bf==='found-book' && battle.bookPrize && battle.outcome==='win' && !drawer && !busy){
        drawerOpen('found-book');return;
      }
      if(b.dataset.bf==='log'){if(drawer==='log')dismissDrawer();else drawerOpen('log');return;}
      if(drawer)return;
      if((b.dataset.bf==='auto'&&auto)||b.dataset.bf==='pause-chain'){
        // The stop control is replaced by a start control in the same spot.
        restartAt=performance.now()+400;
        stopAuto();return;
      }
      if(b.dataset.bf==='auto' && performance.now()<restartAt)return;
      if(b.dataset.bf==='skip'){skip();return;}
      if(busy)return;
      if(battle.streak){
        if(leaving)return;
        if(b.dataset.bf==='finish'){if(finishReady)resultChoice(battle.outcome==='win'?'next':'settle');return;}
        if(b.dataset.bf==='cashout'){if(finishReady)resultChoice('settle');return;}
        if(!battle.outcome){
          if(b.dataset.bf==='retire'){autoStop();view='retire';renderDeck();return;}
          if(b.dataset.bf==='retire-yes' && view==='retire'){resultChoice('settle');return;}
          if(b.dataset.bf==='auto'){plan='auto';nextStartAt=0;start();return;}
        }
      }
      if(b.dataset.bf==='finish'){if(finishReady)resultChoice('next');return;}
      if(b.dataset.battleUnit||b.dataset.bfUnitKey){
        const t=unit(b.dataset.battleUnit||b.dataset.bfUnitKey);if(!t)return;
        if(['target','item-target'].includes(view)){chooseTarget(t.key);return;}
        drawerOpen('unit',t);return;
      }
      if(battle.outcome)return;
      notice='';sound('select');
      if(b.dataset.bf==='move-text'){toggleMoveText(b);return;}
      if(b.dataset.bfItemTab){updateItemTab(b.dataset.bfItemTab);return;}
      if(b.dataset.bfAction){chooseAction(sourceActions(source).find(a=>a.id===b.dataset.bfAction));return;}
      if(b.dataset.bfTarget){chooseTarget(b.dataset.bfTarget);return;}
      if(b.dataset.bfItem){
        const item=core.items(story,battle).find(a=>a.id===b.dataset.bfItem);
        if(!item?.usable){notice=item?.reason||'この道具は使えません。';renderDeck();return;}
        if(item.all){changeItem({type:'item',id:item.id,target:null});return;}
        choice=item;view='item-target';renderDeck();return;
      }
      switch(b.dataset.bf){
        case 'start':start();break;
        case 'ai':autoStop();plan='party';orders={};view='home';renderDeck();break;
        case 'auto':plan=plan==='auto'?'party':'auto';renderDeck();break;
        case 'orders':autoStop();plan='party';groupIndex=0;view='actions';renderDeck();break;
        case 'tactics':autoStop();plan='party';view='tactics';renderDeck();break;
        case 'order-ai':ordered(null,null);break;
        case 'repeat-meat':
          if(canRepeatMeat())changeItem({type:'item',...lastMeat});
          else renderDeck();
          break;
        case 'cancel-item':changeItem({type:'cancel-item'});break;
        case 'change-item':
        case 'items':{
          if(b.dataset.bf==='change-item'&&battle.pendingItem){
            const kind=window.BattleData.ITEMS[battle.pendingItem.id]?.kind;
            itemTab=kind==='meat'?'meat':'tools';
            if(itemTab==='tools')toolCategory=window.MenuCards.itemCategory(kind);
          }
          autoStop();view='items';renderDeck();
          panel.querySelector('[role="tab"][aria-selected="true"]')?.focus({preventScroll:true});
          break;
        }
        case 'escape':if(Eldora.locked(battle))return;autoStop();plan=plan==='escape'?'party':'escape';renderDeck();break;
        case 'back':goBack();break;
        case 'suspend':autoStop();options.onSuspend?.();break;
      }
    }
    function keydown(e){
      if(recruitPanel||growthPanel||phaseDialog)return;
      if(cue||finished){e.preventDefault();return;}
      if(e.repeat&&(e.key==='Enter'||e.key===' ')){e.preventDefault();return;}
      if(e.key==='Tab'){
        const scope=drawer?tray:root,items=[...scope.querySelectorAll('button:not(:disabled)')].filter(n=>n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden');
        if(items.length&&document.activeElement===items[e.shiftKey?0:items.length-1]){
          e.preventDefault();items[e.shiftKey?items.length-1:0].focus({preventScroll:true});
        }
        return;
      }
      if(e.key!=='Escape')return;
      if(drawer){e.preventDefault();dismissDrawer();}
      else if(busy){e.preventDefault();skip();}
      else if(view!=='home'&&!battle.outcome){e.preventDefault();goBack();}
    }
    function destroy(){
      if(dead)return;dead=true;autoStop();clearTimeout(bannerTimer);clearTimeout(finishTimer);anim?.abort();window.BattleFX?.skip?.(field);
      cue?.cancel();cue=null;closeAccord?.();
      recruitPanel?.destroy();recruitPanel=null;
      growthPanel?.destroy();growthPanel=null;
      document.removeEventListener('visibilitychange',pauseOnHide);
      root.removeEventListener('pointerdown',press,true);
      root.removeEventListener('click',click);root.removeEventListener('keydown',keydown);
      selectionObserver?.disconnect();formation.destroy();root.remove();if(!document.querySelector('.bf-screen'))document.body.classList.remove('bf-active');
    }
    function pauseOnHide(){
      if(document.hidden && (auto || chained || leaving))stopAuto();
    }
    document.addEventListener('visibilitychange',pauseOnHide);
    root.addEventListener('pointerdown',press,true);
    root.addEventListener('click',click);root.addEventListener('keydown',keydown);
    sync();if(!presentRecruits())presentGrowth();renderDeck();
    if(battle.amaterasuSpeechPending){
      busy=true;
      renderDeck();
      queueMicrotask(()=>presentAccord().then(()=>{
        if(!dead){busy=false;sync();renderDeck();focusCommand();}
      }));
    }else if(battle.outcome==='escape'){
      // A reload may have already persisted the outcome and gold loss.
      // The mounting caller first needs its view handle to run the normal exit.
      queueMicrotask(finish);
    }else if(!options.resumed&&!battle.outcome){
      if(options.continueAuto && !document.hidden && !battle.royal && !battle.campaignPhase &&
         (battle.streak || battle.arena || battle.kind==='training' || battle.dungeonEvent?.kind==='ancient')){
        auto=true;renderDeck();
      }
      playCue(battle.kind==='boss'?'boss':'encounter').then(()=>{
        if(!dead&&!busy){focusCommand();if(auto)queueAuto();}
      });
    }else focusCommand();
    if(!battle.streak&&!battle.outcome&&battle.turn===1&&battle.log?.length===1){note(battle.log[0].text);bannerTimer=setTimeout(()=>note(''),1600);}
    return Object.freeze({destroy,skip,stopAuto,field,formation,refresh:()=>{if(!busy&&!dead){sync();renderDeck();}}});
  }
  return Object.freeze({mount,mountField});
})();
