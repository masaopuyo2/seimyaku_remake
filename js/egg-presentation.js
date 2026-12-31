window.EggPresentation = (() => {
  'use strict';
  const art=Object.freeze({
    monster:{shell:['#263827','#4d643c','#849557','#b9b776','#eee1a4','#fff1c1'],mark:['#42644b','#668457','#a9b766']},
    giant:{shell:['#492f24','#744a32','#b67a44','#dca35b','#f1c278','#ffdfa0'],mark:['#824e32','#b26739','#f4bc70']},
    calamity:{shell:['#23182d','#392139','#613947','#95564f','#c17765','#e8ab80'],mark:['#451f35','#c35152','#f8a275']},
    chaos:{shell:['#180f30','#321352','#662d80','#a34294','#ff815c','#ffe4a8'],mark:['#351734','#ffd657','#ffffc2']},
    mystery:{shell:['#14142b','#28254b','#3e3a71','#63568c','#8c86bf','#cdc7ee'],mark:['#744c16','#efb639','#ffed9b']},
    mystic:{shell:['#243551','#4c5980','#7b88a7','#b5b4ce','#e9e1da','#fff3de'],mark:['#576b9b','#88c4cb','#fff5ce']},
  });
  const outline=[0,4,6,8,10,10,12,12,14,14,14,16,16,16,16,16,14,14,12,8];
  const W=20,H=24;

  function pixels(type) {
    const ink=art[type];
    if(!ink)return [];
    const frame=Array.from({length:H},()=>Array(W).fill(null));
    function dot(x,y,color) {
      if(frame[y] && x>=0 && x<W)frame[y][x]=color;
    }
    for(let y=20;y<23;y++){
      const width=[14,16,10][y-20];
      for(let x=(W-width)/2;x<(W+width)/2;x++)dot(x,y,y===21?'#252d39':'#323748');
    }
    function row(y) {
      const width=outline[y] ?? 0;
      return type==='giant' && width>8 ? width+2 : width;
    }
    for(let y=1;y<outline.length;y++){
      const width=row(y), left=(W-width)/2,right=W-left-1;
      for(let x=left;x<=right;x++){
        const edge=x===left || x===right || (y===1 || y===19) ||
          Math.abs(x-9.5)>(row(y-1)-1)/2+1 || Math.abs(x-9.5)>(row(y+1)-1)/2+1;
        const lit=x-left<3 || (y<7 && x-left<5);
        const dark=right-x<3 || y>15;
        const shade=edge?0:dark?(y>17||right-x===1?1:2):lit?(y<8?5:4):3;
        dot(x,y+1,ink.shell[shade]);
      }
    }
    const mark=(x,y,shade=0)=>{
      if(ink.shell.slice(1).includes(frame[y]?.[x]))dot(x,y,ink.mark[shade]);
    };
    function marks(points,shade=0) {
      for(const [x,y] of points)mark(x,y,shade);
    }
    if(type==='monster'){
      marks([[7,7],[9,10],[8,11],[9,11],[10,11],[8,12],[9,12],[13,14],[14,14],[13,15],[6,15],[7,16]],1);
      marks([[9,10],[8,11],[13,14],[7,7]],2);
    }else if(type==='giant'){
      marks([[7,8],[8,7],[9,7],[10,7],[11,8],[12,9],[12,10],[11,11],[10,11],[9,10],[9,9],
        [6,10],[6,11],[7,12],[7,13],[8,14],[9,14],[10,15],[11,15],[12,14],[13,14],[14,13],[15,12]],0);
      marks([[7,9],[8,8],[10,8],[11,9],[10,10],[7,11],[8,12],[8,13],[9,13],[12,13],[14,12]],2);
    }else if(type==='chaos'){
      ['0111110','1100011','1100011','0000110','0001100','0011000','0011000','0000000','0011000','0011000']
        .forEach((row,y)=>[...row].forEach((v,x)=>{if(v==='1')mark(7+x,7+y,y<3?2:1)}));
    }else if(type==='mystery'){
      marks([[10,6],[9,7],[11,7],[8,8],[12,8],[7,9],[13,9],[6,10],[14,10],[7,11],[13,11],
        [8,12],[12,12],[9,13],[11,13],[10,14],[6,15],[14,15],[10,16]],1);
      marks([[10,6],[9,7],[8,8],[10,9],[9,10],[10,10],[11,10],[10,11],[13,11],[12,12],[11,13],[10,14]],2);
    }else if(type==='calamity'){
      marks([[11,6],[11,7],[10,8],[10,9],[11,10],[11,11],[10,12],[10,13],[9,14],[8,15],[8,16],
        [12,10],[13,10],[14,11],[9,10],[8,10],[7,11]],0);
      marks([[11,7],[10,8],[10,9],[11,10],[11,11],[10,12],[10,13],[9,14],[8,15],[13,10],[7,11]],1);
      marks([[10,9],[11,10],[10,12],[7,6],[15,15]],2);
    }else{
      marks([[9,7],[9,8],[9,9],[9,10],[9,11],[9,12],[9,13],[8,10],[7,10],[6,10],[10,10],[11,10],[12,10],
        [8,9],[10,9],[8,11],[10,11],[7,15],[13,14],[14,15],[13,16]],1);
      marks([[9,8],[9,9],[9,10],[9,11],[9,12],[8,10],[7,10],[10,10],[11,10],[7,15],[13,15]],2);
    }
    for(const [x,y] of [[7,4],[7,5],[6,5],[6,6]])mark(x,y,2);
    return frame;
  }

  function icon(type) {
    const canvas=element('canvas','ep-egg');
    canvas.width=W;canvas.height=H;
    canvas.dataset.eggType=type;
    canvas.setAttribute('aria-hidden','true');
    const context=canvas.getContext('2d');
    if(context)pixels(type).forEach((row,y)=>row.forEach((ink,x)=>{
      if(!ink)return;
      context.fillStyle=ink;context.fillRect(x,y,1,1);
    }));
    return canvas;
  }
  function element(tag,className,value) {
    const node=document.createElement(tag);
    if(className)node.className=className;
    if(value!=null)node.textContent=value;
    return node;
  }
  function portrait(species,image,showcase=false) {
    const frame=element('span','ep-portrait');
    const art=image?.(species);
    if(art){
      art.alt='';art.draggable=false;frame.append(art);
      if(showcase)window.MonsterCeremonyArt.watch(frame,art,species);
    }
    return frame;
  }
  const speciesName=id=>BattleData.SPECIES[id].name;
  const skillName=id=>BattleData.SKILLS[id].name;
  const steps=value=>value.toLocaleString('ja-JP')+'歩';
  const group=(list,key)=>{
    const rows=new Map();
    for(const row of list){
      const id=key(row),item=rows.get(id);
      if(item)item.count++;
      else rows.set(id,{...row,count:1});
    }
    return [...rows.values()];
  };
  const hatchKey=({type,species,skill,phase,denPlus,elitePlus})=>[type,species,skill,phase,denPlus,elitePlus].join(':');
  function resultRow(result,image,showcase=false) {
    const {type,species,skill,phase,count}=result;
    const row=element('li','ep-result');
    row.dataset.eggResult=type;
    const caption=phase==='waiting'?'受け取り待ち':'控えに加入';
    const text=element('div','ep-result-text');
    const plus=result.elitePlus??result.denPlus;
    text.append(element('strong','',speciesName(species)+(plus?' ＋'+plus:'')+(count>1?' ×'+count:'')));
    if(skill)text.append(element('span','',skillName(skill)));
    if(showcase){
      // Egg admission uses Companions.newMonster without a level argument (Lv.1).
      const {SPECIES,RANKS,SIZES}=BattleData,def=SPECIES[species];
      text.append(element('small','ep-specs',RANKS[def.rank]+'ランク · '+SIZES[def.size]+'サイズ · Lv.1'));
    }
    text.append(element('small','',caption));
    row.append(portrait(species,image),text);
    return row;
  }
  function hatch(story,{show,back,image,save,sound,canCommit=()=>true}={}) {
    const notices=Eggs.notifications(story);
    if(!notices.length || typeof show!=='function' || !canCommit())return false;
    const fresh=notices.some(row=>row.phase!=='claimed');
    const body=element('div','jr-page ep-hatch');
    if(fresh){
      const stage=element('div','ep-stage');
      stage.dataset.hatchAnimation='';
      stage.setAttribute('aria-hidden','true');
      const flight=element('div','ep-flight');
      const each=group(notices.filter(row=>row.phase!=='claimed'),row=>row.type);
      each.slice(0,4).forEach(row=>{
        const nest=element('span','ep-nest');
        const shell=element('span','ep-shell');
        shell.append(icon(row.type));
        nest.append(shell);
        for(const side of ['left','right']){
          const half=element('span','ep-fragment ep-fragment-'+side);
          half.append(icon(row.type));
          nest.append(half);
        }
        flight.append(nest);
      });
      const flare=element('span','ep-flare');
      stage.append(flight,flare,portrait(notices[0].species,image,true));
      body.append(stage);
    }
    const list=element('ul','ep-result-list');
    for(const row of group(notices,hatchKey))list.append(resultRow(row,image,true));
    body.append(list);
    if(notices.some(row=>row.phase==='waiting')){
      body.append(element('p','ep-note','預かり所に空きができたら、卵の記録から受け取れる。'));
    }
    const amount=notices.length;
    if(!Eggs.acknowledge(story,amount))return false;
    save?.();
    if(fresh)sound?.('hatch');
    const footer=back?{id:'egg-hatch-done',label:'卵の記録へ',stay:true,run:back}:
      {id:'egg-hatch-done',label:'冒険を続ける',primary:true};
    show('egg-hatch',fresh?'卵が孵った！':'孵った仲間を迎えた',body,[footer],back);
    return true;
  }
  function open(story,{show,back,image,save,sound,canCommit=()=>true}={}) {
    if(!story || typeof show!=='function')return false;
    const body=element('div','jr-page ep-record');
    const data=story.eggs ?? {};
    const waiting=data.waiting ?? [], walking=data.walking ?? [];
    const ret=()=>open(story,{show,back,image,save,sound,canCommit});
    const actions=[];
    if(walking.length){
      body.append(element('p','ep-note','ダンジョンを歩くと、すべての卵がいっしょに育つ。'));
      const list=element('ul','ep-record-list');
      RUI.filterList(list,body,'.ep-egg-record','卵の名前で検索');
      // Eggs at the same stage look alike until hatching. Grouping must not give away a bonus.
      for(const row of group(walking,egg=>egg.type+':'+egg.steps).sort((a,b)=>Eggs.types[a.type].steps-a.steps-Eggs.types[b.type].steps+b.steps)){
        const def=Eggs.types[row.type], card=element('li','ep-egg-record'), text=element('div','ep-result-text');
        const progress=element('progress','ep-progress');
        progress.max=def.steps;progress.value=row.steps;
        progress.setAttribute('aria-label',def.name+'の孵化までの進み具合');
        text.append(element('strong','',def.name+(row.count>1?' ×'+row.count:'')),
          progress,element('small','','あと '+steps(def.steps-row.steps)));
        card.append(icon(row.type),text);list.append(card);
      }
      body.append(list);
    }else{
      body.append(element('p','ep-note','育てている卵はない。'));
    }
    if(waiting.length){
      body.append(element('h3','ep-section','受け取り待ち '+waiting.length+'体'));
      const list=element('ul','ep-result-list');
      for(const row of group(waiting.map(egg=>({...egg,phase:'waiting'})),hatchKey)){
        list.append(resultRow(row,image));
      }
      body.append(list);
      const full=story.roster.length>=TownEconomy.capacity(story);
      if(full)body.append(element('p','ep-note','預かり所が満員。空きができたらここで受け取れる。'));
      else actions.push({id:'egg-pick-up',label:'仲間を受け取る',stay:true,run:()=>{
        if(!canCommit())return;
        if(Eggs.collect(story).length)hatch(story,{show,back:ret,image,save,sound,canCommit});
        else ret();
      }});
    }
    actions.push(back?{id:'egg-record-back',label:'戻る',stay:true,run:back}:
      {id:'egg-record-back',label:'閉じる'});
    show('egg-record','卵の記録',body,actions,back);
    return true;
  }
  return Object.freeze({pixels,icon,open,hatch});
})();
