/* Guardian presentation reads route and room data without owning expedition state. */
window.DungeonFinale = (() => {
  'use strict';

  const text = [
    ['苔の灯だまり','苔角のユラネが角を低く構えた。足もとから、小さな灯がいくつもこぼれる。','散った苔が、帰り道を照らした。','moss'],
    ['鏡の岸辺','水面が静まるまで動かなかった泉守るナナクが、岸と波のあいだに立ちはだかった。','波は壁際でようやくほどけた。','water'],
    ['熾火の岩棚','朱冠竜アグリアが翼をひらく。岩の裂け目に、吐息より先に赤い火が走った。','赤い火が岩の奥へ引いた。','fire'],
    ['雫が返る窟','青環のルーシェが一声鳴くと、洞の奥から同じ声が半拍遅れて返ってきた。','雫の音だけが残った。','water'],
    ['鉄根の広間','燈甲冑イグノが剣先を上げる。鉄の根に絡まった古い測り杭が、かすかに震えた。','根を伝う震えが収まった。','stone'],
    ['灰帆の見張り場','暁翼ビビトラが翼を広げた。崖の帆が光るたび、風が一拍だけ止まる。','帆が風にまっすぐ張った。','wind'],
    ['黒硝子の鏡座','夜玻璃シェリオが爪で硝子を弾いた。返った音に合わせて、岩の内側が光る。','硝子の奥に光が沈んだ。','shadow'],
    ['砂鳴りの列柱','鳴砂グランネが柱の前に踏みとどまる。足もとの古い刻みを、鳴る砂がなぞった。','古い水位の刻みが覗いた。','stone'],
    ['羽雪の稜線','雪羽のヴェトラが雪を巻き上げる。風が止んでも、谷底から同じ間隔で音がした。','羽根が音もなく雪に降りた。','ice'],
    ['星糸の拝殿','金羊オルロンが首を振る。角からたれた金糸が、祠の水位の印に触れた。','金糸が印のそばでほどけた。','light'],
    ['朽葉の根座','腐葉王メルトラが根を踏みしめた。足もとで、落ち葉の下の地響きがひとつ響いた。','根元から葉ずれが戻った。','moss'],
    ['地層が出会う裂け目','断層王グラネスの足が岩を踏む。地響きは地上へ抜けず、地層の奥の折れ目へ消えた。','岩の鳴った向きが残った。','stone'],
    ['逆さ月の浅瀬','月鏡のユラネが前脚で水を打った。波紋の輪を横切り、光だけが逆向きに走る。','水面に月が戻った。','shadow'],
    ['赤熱の線路跡','燼熱グランネが岩盤から身を起こした。辺りの熱が引いても、線路の先だけは赤い。','線路の赤は一拍遅れて消えた。','fire'],
    ['爪跡が集う巣穴','黒爪ゼクラムが爪を鳴らす。何重にも重なった足跡が、穴の外へ同じ向きに続いていた。','闇に続く足音が止んだ。','shadow'],
    ['凍った潮の底','氷海獣オルナクが氷柱を揺らした。止まった潮の奥を、港で見たような色の光が走った。','氷の向こうで潮が鳴った。','ice'],
    ['紫電が落ちる岩棚','紫脈グランネルが岩の継ぎ目を踏む。紫電が下から突き上がり、奥の観測灯だけが先に消えた。','岩の継ぎ目が暗くなった。','storm'],
    ['雲上の観測灯','「灯は絶やさぬ。あの合図が聞こえた日から、それがこの塔の役目だ」','雲の縁に灯がともった。','storm'],
    ['月を見送る翼廊','月翳ビビラスが翼を広げると、消えていた観測灯が裂孔、高塔、翼廊の順にかすかに明滅した。','最後の明滅が石床に落ちた。','shadow'],
    ['星図の観測盤','「ここに残る線を、灯台までたどってみるがいい。最初の光は、この台のさらに向こうから来た」','観測盤の奥に光の筋が残った。','light']
  ];
  const palettes = {
    moss:['#99b57e','#e2f0a9','#435848'], water:['#6ab6b5','#d0e7f1','#314f68'],
    fire:['#d78252','#ffe2b0','#71433c'], stone:['#b09b73','#efe2a8','#514a50'],
    wind:['#9fb4c4','#f1ebca','#49546d'], shadow:['#a294c6','#e4c9ee','#493f64'],
    ice:['#95c7db','#ecf0f1','#455980'], light:['#cfaa66','#ffe2a7','#5e514c'],
    storm:['#b39ed7','#efe4ff','#4b4760']
  };
  const arrivalDelay=1250, intermediateDelay=1500;
  const tile=16;
  const fragmentPlaces={
    moss:['根と光の奥座','葉がひと斉に震えた。','葉のあいだから光がこぼれた。','moss'],
    water:['水脈の奥座','さざ波が足もとに届いた。','静まった水面に星の光が返った。','water'],
    ember:['熾火の奥座','岩の継ぎ目に細い火が走った。','岩の間から赤い光が遠ざかった。','fire'],
    quartz:['石脈の奥座','石の下から深い音が返った。','岩の響きがやみ、結晶が静かに灯った。','stone'],
    sky:['星明かりの奥座','天井を伝う光が鋭く揺れた。','光が降りて足もとの道を照らした。','light'],
    night:['薄闇の奥座','影がひとつ、壁から離れた。','影が薄れ、帰り道に灯りが戻った。','shadow']
  };
  const fragmentGestures={
    bird:'が翼を広げた。', bat:'が翼をたたみ、低く身をかがめた。',
    dragon:'がうなり、身を起こした。', fish:'が尾をしならせて向き直った。',
    golem:'が石の拳をゆっくり固めた。', ghost:'が音もなく浮かび上がった。',
    seed:'が蔓をぴんと張った。', mush:'が傘を広げてふわりと身を揺らした。',
    fox:'が尾を揺らして身を低くした。', ram:'が角をかたむけて足を踏ん張った。'
  };

  function describe(route) {
    const species=route?.definition?.boss ?? (route?.id==='moss-mine' ? BattleData.mine.boss : null);
    const boss=BattleData.SPECIES[species];
    if(route?.campaign && route.campaignPresentation && boss){
      const phase=route.campaignPresentation;
      if(route.starCave && phase.floor===100)return {
        place:'百階・白光の社',species,portraitSpecies:phase.enemies.map(unit=>unit.species),
        name:'神狐アマテラスと神巫女ノミコト',theme:'light',starCaveFinal:true,
        arrival:'石段を降りきると、灯台守が見た白光が奥の社を照らしていた。金の尾を持つ神狐と、その傍らの巫女がこちらを見つめる。',
        challenge:'神巫女ノミコト「百の階を越えて、ここまで来たのですね。どうぞ、神狐さまにあなたたちの力をお示しください。」',
        victory:'神狐は静かに尾を伏せた。ノミコトは一礼し、白光を道の入口にともす。「見事です。帰り道は、私どもが照らしましょう。」'
      };
      const scene=CampaignStory.fieldScene(route.id,phase.floor,'approach');
      const defeated=CampaignStory.fieldScene(route.id,phase.floor,'victory');
      const theme=({night:'shadow',water:'water',ember:'fire',moss:'moss',quartz:'stone',sky:'light'})[route.definition.theme] ?? 'light';
      const asLine=value=>Array.isArray(value) ? value.join('　') : value;
      return {place:phase.title || route.name, species,name:boss.name,theme,
        challenge:asLine(phase.approach) || scene?.lines?.join('　') || '守り手が道を塞いだ。',
        victory:asLine(phase.victory) || defeated?.lines?.join('　') || '光が静かに満ちていく。'};
    }
    if((route?.fragment || route?.observation) && boss){
      const [place,trail,victory,theme]=fragmentPlaces[route.definition.theme] ?? fragmentPlaces.sky;
      const challenge=boss.name+(fragmentGestures[boss.form] ?? 'が息をひそめ、こちらに目を向けた。')+trail;
      return {place,challenge,victory,theme,species,name:boss.name};
    }
    const lines=text[route?.sourceId];
    if(!lines||!boss)return null;
    const [place,challenge,victory,theme]=lines;
    return {place,challenge,victory,theme,species,name:boss.name};
  }

  function node(tag,className,value) {
    const result=document.createElement(tag);
    if(className)result.className=className;
    if(value)result.textContent=value;
    return result;
  }

  function illustration(route,entry,showPortrait) {
    const stage=node('div','df-stage');
    stage.setAttribute('aria-hidden','true');
    const view=DungeonIntro.illustration(route.introArt);
    if(view){
      view.className='df-view';
      view.addEventListener('error',()=>view.remove(),{once:true});
      stage.append(view);
    }
    stage.append(node('i','df-shade'));
    if(showPortrait){
      const paired=entry.portraitSpecies?.length>1;
      const parent=paired?node('div','r28-finale-pair'):stage;
      for(const id of entry.portraitSpecies ?? [entry.species]){
        const source=BattleData.sprite(id);
        if(!source)continue;
        const portrait=node('img','df-guardian');
        portrait.alt='';
        if(paired)portrait.dataset.finaleSpecies=String(id);
        portrait.addEventListener('error',()=>portrait.remove(),{once:true});
        portrait.addEventListener('load',()=>{
          const scale=Math.max(4,Math.ceil(200/portrait.naturalWidth));
          portrait.style.setProperty('--guardian-display-width',(portrait.naturalWidth*scale)+'px');
        },{once:true});
        portrait.src=source;
        parent.append(portrait);
      }
      if(paired)stage.append(parent);
    }
    return stage;
  }

  let active=null;
  function show(route,phase,{completion='',detail='',intermediate=false}={}) {
    const entry=describe(route);
    // A route without a guardian illustration still has a completion message.
    const compact=phase==='clear'||(!entry&&!!completion);
    if(!compact&&(!entry||!['arrival','challenge','victory'].includes(phase)))return Promise.resolve();
    const manual=compact||phase==='victory'&&!intermediate;
    const starCaveFinal=!compact&&entry.starCaveFinal;
    if(active)return active.done;
    const dialog=node('dialog','df-card');
    dialog.id='dungeonFinale';
    dialog.dataset.phase=compact?'clear':phase;
    dialog.dataset.theme=compact?'light':entry.theme;
    if(manual)dialog.dataset.acknowledge='';
    dialog.setAttribute('aria-labelledby','dungeonFinaleTitle');
    const [light,bright]=palettes[dialog.dataset.theme];
    dialog.style.setProperty('--df-accent',light);
    dialog.style.setProperty('--df-highlight',bright);
    if(!compact)dialog.append(illustration(route,entry,phase==='challenge'||starCaveFinal));
    const content=node('div','df-content');
    const label=node('p','df-label',compact?'探索の記録':phase==='arrival'?route.name:entry.place);
    const title=node('h2','df-title',compact?completion:phase==='arrival'?entry.place:entry.name);
    title.id='dungeonFinaleTitle';
    title.dataset.finaleTitle='';
    content.append(label,title);
    if(compact){
      if(detail)content.append(node('p','df-line',detail));
    }else if(phase==='arrival'){
      const goal=node('p','df-line',entry.arrival ??
        (route.fragment?'最奥　星路のヌシに近づこう':'最奥　守護獣に近づこう'));
      goal.dataset.finaleLine='';
      content.append(goal);
    } else {
      const line=node('p','df-line',entry[phase]);
      line.id='dungeonFinaleLine';
      line.dataset.finaleLine='';
      dialog.setAttribute('aria-describedby',line.id);
      content.append(line);
      if(completion)content.append(node('p','df-completion',completion));
    }
    const actions=node('div','df-actions');
    const skip=node('button','df-skip',starCaveFinal && phase!=='challenge' ?
      (phase==='arrival'?'進む':'灯台街へ戻る') : manual?'閉じる':'スキップ');
    skip.type='button';
    skip.dataset.finaleSkip='';
    actions.append(skip);
    let focus=skip;
    if(phase==='challenge'){
      const next=node('button','df-next','戦う');
      next.type='button';
      next.dataset.finaleNext='';
      actions.append(next);
      focus=next;
    }
    dialog.append(content,actions);
    document.body.append(dialog);

    let resolve;
    const done=new Promise(next=>{resolve=next;});
    let open=true, timer;
    function finish() {
      if(!open)return;
      open=false;
      clearTimeout(timer);
      if(dialog.open)dialog.close();
      dialog.remove();
      active=null;
      resolve();
    }
    active={done,finish};
    dialog.addEventListener('click',event=>{
      if(manual||event.target.closest('button'))finish();
    });
    dialog.addEventListener('close',finish,{once:true});
    dialog.addEventListener('cancel',event=>{
      event.preventDefault();
      finish();
    });
    dialog.addEventListener('keydown',event=>{
      if(!['Escape','Enter',' ','Spacebar'].includes(event.key))return;
      event.stopPropagation();
      if(event.repeat){event.preventDefault();return;}
      if(event.key==='Escape'){event.preventDefault();finish();}
    });
    try{
      dialog.showModal();
      focus.focus({preventScroll:true});
    }catch{
      finish();
      return done;
    }
    // Only a floor transition can advance on its own. Town messages wait for input.
    if(!starCaveFinal&&phase==='arrival')timer=setTimeout(finish,arrivalDelay);
    if(!starCaveFinal&&phase==='victory'&&intermediate)timer=setTimeout(finish,intermediateDelay);
    return done;
  }

  function chamber(ctx,room,route) {
    const entry=describe(route), mark=room?.mineMark;
    if(!entry || mark?.id!=='mineBoss')return;
    const [light,bright,dusk]=palettes[entry.theme];
    const cx=mark.x*tile+8,cy=mark.y*tile+14;
    const floorAt=(x,y)=>['.', '>'].includes(room.tiles[Math.floor(y/tile)]?.[Math.floor(x/tile)]);
    function markFloor(color,x,y,w=1,h=1) {
      if(!floorAt(x,y)||!floorAt(x+w-1,y+h-1))return;
      ctx.fillStyle=color;
      ctx.fillRect(x,y,w,h);
    }
    ctx.save();
    // Leave the original guardian and its feet visible against the lit floor.
    for(let y=0;y<room.h;y++)for(let x=0;x<room.w;x++){
      const tileX=x*tile,tileY=y*tile;
      const left=tileX-cx,top=tileY-cy;
      const distance=Math.hypot(left+8,(top+8)*1.32);
      if((distance<30 && Math.abs(left)<48) || (top<0 && top>-32 && Math.abs(left)<28))continue;
      ctx.fillStyle=distance<58?dusk+'24':'#0c102031';
      if(room.tiles[y][x]!=='+')ctx.fillRect(tileX,tileY,tile,tile);
    }
    for(let dy=-20;dy<=20;dy++){
      const dx=Math.floor(38*Math.sqrt(Math.max(0,1-(dy/21)**2)));
      for(const side of [-1,1]){
        const px=cx+dx*side, py=cy+dy;
        // The upper half of the circle passes behind the sprite.
        if(dy<0 && dx<19)continue;
        markFloor(dusk,px,py+1,2);
        markFloor(light+'ba',px,py,2);
        if((dy&3)===0)markFloor(bright+'91',px,py);
      }
    }
    for(const side of [-1,1]){
      const x=cx+side*27,y=cy+13;
      markFloor(dusk+'a0',x-5,y+4,11,2);
      markFloor(light+'90',x-6,y+2,13,2);
      markFloor(light+'a8',x-4,y+1,9,2);
      markFloor(bright,x-2,y,5,2);
      markFloor(light,x,y-3,1,7);
      for(const [dx,dy] of [[5,-8],[-3,-7],[-5,7],[7,6],[8,-13],[-10,-4]]){
        markFloor(light+'98',x+dx*side,y+dy,dy%2===0?2:1);
      }
    }
    ctx.restore();
  }

  return Object.freeze({
    show,chamber,dismiss:()=>active?.finish(),
    name:route=>describe(route)?.name ?? ''
  });
})();
