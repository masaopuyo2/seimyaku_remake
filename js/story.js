// Campaign-specific formations. Species, moves and artwork remain in the R26 catalogues.
window.EndgameData = (() => {
  'use strict';
  const enemy=(species,lv,hp,scale,moves,tactic='balanced',options={})=>
    ({species,lv,hp,scale,moves,tactic,...options});
  const encounter=(phaseId,title,approach,victory,enemies,extra={})=>
    ({phaseId,title,approach,victory,enemies,...extra});
  const zone=(from,theme,element,artId)=>({from,theme,element,artId});

  const surfaceWardens=encounter('surface-wardens','星盤を守る三体',
    '祭壇の三枚の星盤が淡く明滅する。星書魔ルゼフィナ、星盤眼ネブラリス、白環天ルキエルがそれぞれ一枚の前に立った。',
    '守り手たちが退くと、三枚の盤の光が祭壇へ流れる。奥の影に、一つだけ巨大な目が開いた。',
    [enemy(820,53,2300,1.04,['shade','nx_break_pattern','shield'],'trick'),
     enemy(796,53,3200,1.04,['dawn','signature796'],'assault',{actions:[1,2]}),
     enemy(821,53,1800,1.04,['dawn','shieldAll','nx_ward_thread'],'support')],
    {music:'finalBoss',next:'surface-astria',leadIndex:1});
  const surfaceAstria=encounter('surface-astria','極星眼アストリア',
    '極星眼アストリアが星盤の光を一つに集める。いちばん深い流路が閉じ、上へ返る光が祭壇を白く満たした。',
    '極星眼が閉じ、押し返されていた光が祭壇の溝を下った。遠くで天測台の灯が一つ、静かにともる。',
    [enemy(782,58,9800,1.10,['dawn','signature782','fin_signature782','nx_lens_sweep'],'trick',
      {actions:[2,3],statusRateScale:.67,statMultipliers:{mp:.73},
       scripted:{cycle:3,move:'signature782',name:'極星再光',
         warning:'極星眼アストリアの瞳に、眩い星光が集まっていく……！'}})],
    {music:'finalBoss'});
  const surface={
    id:'star-vein-finale',sourceId:20,name:'星脈の果て',
    description:'星脈の逆流をさかのぼり、三つの星盤を祭壇に戻す。',
    floors:34,theme:'sky',element:'dawn',artId:19,rankMin:5,rankMax:7,level:43,levelSpan:12,
    forms:['eye','angel','devil','golem','ghost','dragon','bird','fish','crab'],
    zones:[zone(12,'quartz','stone',11),zone(23,'night','shade',18),zone(31,'night','dawn',6)],
    encounters:{
      10:encounter('surface-10','星盤の見張り',
        '書記官の写図と同じ刻みが、岩の上で震えている。冥冠魔ゼルフィアが一枚目の盤を守る。',
        '一枚目の盤は、逆流が見えた時刻を刻んでいた。いちばん早い記録は、波止場の倉が光るより前だ。',
        [enemy(797,46,4300,1.05,['shade','nx_break_pattern','shield'],'trick'),
         enemy(807,42,450,.86,['dawn','nx_lens_sweep'])]),
      21:encounter('surface-21','星盤の照準',
        '盤の下の針が地上ではなく、石床の向こうを指す。天耀眼ネブラルクの正面に、測針の光が集まった。',
        '二枚目の盤を外すと、三本の観測線が重なった。光を下へ送り返す仕掛けが、この下にある。',
        [enemy(846,49,5100,1.07,['dawn','nx_dawn_focus','shield'],'assault',{actions:[1,2]}),
         enemy(853,46,580,.88,['stone','nx_stone_wedge'])]),
      30:encounter('surface-30','星盤の封灯',
        '閉じた盤の溝から、天測台の帰りに聞いたのと同じ拍が響く。光翼天アウレリアが翼を開き、最後の光を囲った。',
        '三枚目の盤が、最深の祭壇への線を描く。星の形にそろえると、暗かった通路の足元に灯が戻った。',
        [enemy(798,53,5900,1.08,['dawn','signature798','shieldAll'],'balanced',{actions:[1,2]}),
         enemy(787,50,930,.86,['dawn','nx_ward_thread'],'support')]),
      34:surfaceWardens
    }
  };

  const deepData=[
    ['古葉の地下樹','根を伝う脈動を調べ、地上へ抜けた魔物の足跡を追う。',
      14,'moss','leaf',10,49,6,['seed','mush','fox','golem','ram'],
      '根に残った足跡','樹洞の根の間から潮騒がする。ユグポロが枝を伏せ、足跡の続く穴を覆った。',
      '折れた根に新しい足跡が残る。すべて潮の音がする同じ方角から来ていた。',
      [enemy(824,57,6800,1.05,['leafAll','nx_root_latch','nx_soft_ward'],'support',
        {actions:[1,2],statMultipliers:{mp:.62}}),
       enemy(790,52,3400,.82,['leaf','poison'],'trick'),enemy(835,53,3400,.84,['leaf','nx_stone_wedge'])]],
    ['鳴海の空殻','地下に聞こえる潮騒の出口で、異変が通る順番を調べる。',
      15,'water','volt',15,51,7,['snail','fish','crab','bird','bat'],
      '潮が運ぶ五つの音','空の殻を潮が叩く。五つの音がそろったとき、白潮宮シェルアークが口を閉ざした。',
      '潮が殻の溝を渡り、時刻の印が五つ浮く。最後の音だけ、洞窟の天井から返ってきた。',
      [enemy(839,60,7700,1.06,['tide','shield','fin_signature839'],'support',
        {actions:[1,2],statMultipliers:{mp:.61}}),
       enemy(819,55,3850,.88,['volt','nx_spark_stitch','tide'],'trick')]],
    ['暮翼の天井','第五の響きが返った天井で、消えた観測路を探す。',
      16,'night','shade',18,54,7,['bird','bat','dragon','ghost','cat'],
      '天井を照らす合図','天井から降った霜が星印を描く。天嵐鳥シエラネが羽ばたくたび、足元の印が滑っていく。',
      '霜の星印をつなぐと、古い巡回路が現れる。突き当たりの印は黒い祭壇を示している。',
      [enemy(825,63,8500,1.07,['tide','nx_ice_flight','fin_signature825'],'assault',
        {actions:[2,2],statMultipliers:{mp:.79}}),
       enemy(836,58,4250,.86,['shade','stun'],'trick'),enemy(812,57,4250,.83,['volt','rush'])]],
    ['黒壇の座','古い巡回路の終点で、七つの観測地点の関係を確かめる。',
      17,'quartz','stone',11,56,8,['beetle','golem','crab','ram','eye'],
      '黒壇の石板','黒壇の石板を抱えた星鋏帝カチヴァルが、爪先で足場へ溝を刻む。',
      '石板には七つの星印と閉じた門。五番目の赤い飛沫の印へ、潮の道が続いている。',
      [enemy(826,66,9400,1.08,['stone','sap','signature826','fin_signature826'],'trick',
        {actions:[1,2],statusRateScale:.66,statMultipliers:{mp:.72,def:1.09}}),
       enemy(814,60,4700,.88,['stone','nx_bastion_cut','shield'],'balanced')]],
    ['赫潮の滝壺','赤い潮の流れを調べ、地上へ押し出される魔物の道筋を切り分ける。',
      18,'ember','tide',13,58,8,['fish','snail','crab','ifrit','golem'],
      '滝の下の逆流','滝壺の流れが逆向きになる。渦海皇ナナシェルが拍を合わせ、赤い潮を引き寄せた。',
      '渦が消えても、水面は上へ流れた。潮に映る影が、次々と地上へ向かう魔物の形を取る。',
      [enemy(833,69,10500,1.09,['tide','nx_rill_fang','fin_signature833'],'assault',
        {actions:[2,2],statusRateScale:.58,statMultipliers:{mp:.76}}),
       enemy(816,63,5250,.91,['tide','shield'],'support')]],
    ['熔陽の空炉','潮を熱する炉を静め、逆流の熱と流れの向きを測る。',
      19,'ember','ember',2,60,9,['ifrit','dragon','golem','beetle','cat'],
      '炉心の観測針','炉心の火がいちど冷え、劫炉岩帝オルガロスが熱を押し返す。観測針が炉の下を指した。',
      '炉心は止まった。なお振れ続ける観測針は、この土地とは別の、はるか下の星庭を指している。',
      [enemy(829,72,11800,1.10,['ember','nx_furnace_arc','fin_signature829'],'assault',
        {actions:[2,2],statusRateScale:.54,statMultipliers:{mp:.81,atk:1.06}}),
       enemy(799,66,5900,.93,['ember','sap','signature799'],'trick')]],
    ['巡晶眼の星庭','七地点の記録が集まる星庭で、逆流の源への道を測る。',
      20,'sky','dawn',19,62,10,['eye','angel','devil','bird','ram','ghost'],
      '終焉への星図','七つの観測線が交わる。極光天セラフィネの翼が、まだ記録にない方向からの光を遮った。',
      '翼が静かに下がると、星図に地下五層の道が浮かぶ。最後の星印から、地上へ向かう黒い線が伸びる。',
      [enemy(801,75,12900,1.10,['dawn','nx_prism_pin','signature801'],'support',
        {actions:[1,2],statusRateScale:.52,statMultipliers:{mp:.54}}),
       enemy(838,69,6450,.93,['shade','signature838','nx_night_screen'],'trick')]]
  ];
  const deep=deepData.map(([
    name,description,floors,theme,element,artId,level,levelSpan,forms,title,approach,victory,enemies
  ],index)=>{
    const id='deep-0'+(index+1);
    return {
      id,sourceId:21+index,name,description,floors,theme,element,artId,rankMin:6,rankMax:8,level,levelSpan,forms,
      encounters:{[floors]:encounter(id,title,approach,victory,enemies)}
    };
  });

  const endAstnok=encounter('end-astnok','終星魔王アストノク',
    '逆流の底で、ノクタルの額に魔眼が開いた。「地上の灯も、我が眼に沈め」',
    '魔眼が閉じる。暗がりの中で七つの星灯が一つずつともり、港へ押し寄せていた逆流は静かに地下へ退いていった。',
    [enemy(844,94,40000,1.31,['shade','shadeAll','signature844','dawn','dawnAll'],'assault',
      {actions:[2,2],finalMP:5000,burst:{cycle:5,count:4,extraMoves:['fin_signature844','nx_moon_chase'],
        warning:'終星魔王アストノクの魔眼が、大きく見開かれた……！'}})],
    {theme:'night',element:'shade',artId:18,music:'finalBoss'});
  const final={
    id:'star-vein-end',sourceId:28,name:'終焉の星脈',
    description:'七つの観測記録が示した逆流の源。五つの門を一つずつ越える。',
    floors:5,theme:'night',element:'shade',artId:18,rankMin:7,rankMax:8,level:72,levelSpan:15,forms:[],
    encounters:{
      1:encounter('end-1','灯火の門',
        '一つ目の門に、地下樹の根から渡った灯が並ぶ。天狐カガリハが返り火の道を断つ。',
        '地上へ向かう灯が一本消えた。次の門の下から、鳴海で聞いた潮が漏れてくる。',
        [enemy(823,75,14000,1.10,['ember','nx_ember_seed','fin_signature823'],'assault',
          {actions:[2,2],statusRateScale:.64,statMultipliers:{mp:.76}}),
         enemy(840,70,7000,.87,['ember','nx_forge_split'])],
        {theme:'ember',element:'ember',artId:2,music:'fiveGates'}),
      2:encounter('end-2','氷晶の門',
        '二つ目の門で、流れの途中に氷の堰が立つ。氷晶走王イグラシアが、堰を砕く音に爪を鳴らした。',
        '氷の溝が崩れ、冷たい流れが本来の崖下へ落ちた。足元から影の光が上がる。',
        [enemy(832,79,15700,1.12,['tide','nx_ice_seam','fin_signature832'],'trick',
          {actions:[2,2],statusRateScale:.57,statMultipliers:{mp:.76}}),
         enemy(811,74,7850,.90,['tide','freeze'])],
        {theme:'water',element:'tide',artId:15,music:'fiveGates'}),
      3:encounter('end-3','月燈の門',
        '三つ目の門で月燈霊ノクレーヌの灯が映る。観測路の合図が、ありもしない方角へ曲がる。',
        '灯が消え、七地点の星印がすべて元の方角を向いた。残った二つの門は、返る流れをまだ堰き止めている。',
        [enemy(831,83,17400,1.13,['shade','nx_night_screen','fin_signature831'],'trick',
          {actions:[2,2],statusRateScale:.52,statMultipliers:{mp:.79}}),
         enemy(857,77,8700,.92,['shade','signature857'])],
        {theme:'night',element:'shade',artId:12,music:'fiveGates'}),
      4:encounter('end-4','日蝕の門',
        '四つ目の門が炉のように赤くなる。日蝕竜ソルヴァンの翼が、抜け道ごと灯を覆った。',
        '赤い灯が薄れ、逆巻いていた熱だけが消える。最後の門では、三つの気配がまだ重なっている。',
        [enemy(800,86,19100,1.14,['ember','signature800','fin_signature800'],'assault',
          {actions:[2,2],statusRateScale:.49,statMultipliers:{mp:.80}}),
         enemy(828,80,9550,.93,['volt','paralyze','fin_signature828'],'trick')],
        {theme:'ember',element:'ember',artId:13,music:'fiveGates'}),
      5:encounter('end-5','逆流の核',
        'セラフィネの光の奥で、ノクタルの影が流れを押し上げる。最後に現れた宵月魔后イリュゼが、欠けた月を逆流の核へ差し入れた。',
        'イリュゼの杖から月影が離れた。倒れたノクタルの足もとで、黒い流れがもう一度うねる。',
        [enemy(801,87,13000,1.03,['dawn','nx_ward_thread','signature801'],'support',
          {actions:[1,1],statusRateScale:.52,statMultipliers:{mp:.43}}),
         enemy(802,88,13000,1.07,['shade','nx_black_pounce','fin_signature802'],'assault',
          {actions:[1,2],statusRateScale:.47,statMultipliers:{mp:.67}}),
         enemy(834,91,26000,1.17,['shade','fin_signature834','nx_night_screen','nx_break_pattern'],'trick',
          {actions:[2,3],statusRateScale:.36,statMultipliers:{mp:.81},
           scripted:{cycle:3,move:'signature834',name:'逆流の残月'}})],
        {theme:'night',element:'shade',artId:18,music:'fiveGates',leadIndex:2,next:'end-astnok'})
    }
  };

  const routes=[surface,...deep,final];
  const encounters=Object.fromEntries(routes.flatMap(route=>Object.entries(route.encounters)
    .map(([floor,phase])=>[phase.phaseId,Object.assign(phase,{routeId:route.id,sourceId:route.sourceId,floor:Number(floor)})])));
  Object.assign(surfaceAstria,{routeId:surface.id,sourceId:surface.sourceId,floor:34});
  encounters[surfaceAstria.phaseId]=surfaceAstria;
  encounters[endAstnok.phaseId]=Object.assign(endAstnok,{routeId:final.id,sourceId:final.sourceId,floor:5});
  function freeze(value) {
    if(value && typeof value==='object')Object.values(value).forEach(freeze);
    return value && typeof value==='object' ? Object.freeze(value) : value;
  }
  return freeze({routes,encounters});
})();


window.CampaignStory = (() => {
  'use strict';

  const prefix='campaign:';
  const names=Object.freeze({
    lord:'城主リーヴェ',scribe:'書記官トア',nagi:'飼育係ナギ',
    harborKeeper:'灯台守',throneMira:'門衛ミラ',child:'広場の子ども',
  });
  const places=Object.freeze({lord:'謁見の間',scribe:'東回廊',nagi:'謁見の間',harborKeeper:'波止場'});
  const deepNames=Object.freeze(['古葉の地下樹','鳴海の空殻','暮翼の天井','黒壇の座','赫潮の滝壺','熔陽の空炉','巡晶眼の星庭']);
  const present=(story,id)=>Boolean(story?.dungeonClears?.includes(id));
  const read=(story,event)=>Boolean(story?.campaignRead?.includes(event));
  const viewed=(story,id)=>(story?.endingViews?.[id] ?? 0)>0;
  const atObservatoryEnd=story=>Boolean(story?.flags?.audienceComplete && story.arenaWins===8 && present(story,19));
  const hasReport=story=>Boolean(atObservatoryEnd(story) && story.frontStoryRead?.includes('observatory-report'));
  const surfaceOpen=story=>hasReport(story) && read(story,'charted-finale');
  const reverseReady=story=>present(story,20) && viewed(story,'surface');
  const reverseStarted=story=>reverseReady(story) && read(story,'reverse-brief');
  const deepCount=story=>deepNames.filter((_,i)=>present(story,21+i)).length;
  const deepOpen=(story,index)=>Number.isInteger(index) && index>=0 && index<deepNames.length &&
    reverseStarted(story) && (index===0 || (present(story,20+index) && read(story,'deep-report-'+index)));
  const allDeep=story=>reverseStarted(story) && deepCount(story)===deepNames.length;
  const royalOpen=story=>allDeep(story) && (story.legacyFinalOpen===true || read(story,'royal-audience'));
  const finalOpen=story=>royalOpen(story) && (story.legacyFinalOpen===true || story.royalWon===true);

  const line=(actor,text)=>Object.freeze({actor,speaker:names[actor] ?? '',text});
  const rows=pages=>Object.freeze(pages.map(([actor,text])=>line(actor,text)));
  const scenes=new Map();
  function add(id,person,title,available,pages) {
    scenes.set(id,Object.freeze({id,person,title,available,lines:rows(pages)}));
  }

  add('charted-finale','scribe','古図に残った戻り道',hasReport,[
    ['scribe','お待ちしていました。リーヴェ様から頼まれて、天測台の観測記録を古図に重ねていたのです。'],
    ['scribe','以前は港へ向かう光ばかり追っていました。その下に、同じ時刻に逆へ流れる細い線があったんです。'],
    ['scribe','天測者ネブラが残した観測の間隔をあてはめると、線の先は三つの星盤と、その下の祭壇に重なりました。'],
    ['scribe','これが「星脈の果て」の位置です。星路の分岐点の道標に、道を刻んでおきます。'],
    ['scribe','深い階では光の向きが当てになりません。帰り道を確かめながら進んでください。'],
  ]);
  add('surface-farewell','nagi','出発の荷造り',story=>surfaceOpen(story) && !present(story,20),[
    ['nagi','トアが見つけた道はずいぶん深いんだってね。荷物を詰める前に、仲間にいつもの食事を食べさせておいで。'],
    ['nagi','魔物が倉で怯えていたときも、食べられるものを置いたら少しずつ近寄ってきた。あの子たちと、向こうにいる子たちも、同じところを通ってきたのかもしれない。'],
    ['nagi','帰ったら名前を呼ぶから、ひとりずつここへおいで。みんなの顔を見せてね。'],
  ]);
  add('surface-return','lord','灯台の火が戻る',story=>present(story,20),[
    ['lord','星盤の守り手と極星眼アストリアを退けて戻ったか。よく最奥の祭壇までたどり着いてくれた。'],
    ['scribe','祭壇の流れが静まると、天測台の光も落ち着きました。波止場で灯が消えるほどの大きな揺れは、今のところ収まっています。'],
    ['nagi','最初の仲間を選んだときと同じ場所で、また顔を見られた。今日は食事が冷める前に、みんなでいただこうね。'],
    ['lord','初めは一つの倉の話であった。今夜、灯台へ続く道には、そなたたちの話を聞こうと人が集まっておる。'],
  ]);
  add('reverse-brief','scribe','静まらない星脈',reverseReady,[
    ['scribe','アストリアを倒して祭壇は静まりました。それでも、港や街道の裂け目から魔物が現れています。今朝は森の根元で、魔物が湧き出すところが目撃されました。'],
    ['lord','地の裏へ通じる道を開こう。祭壇よりも深い所に、まだ流れを返す場所があるのだろう。'],
    ['scribe','古図の裏に七つの観測地点がありました。一つ目は森の根が地の裏を貫く「古葉の地下樹」です。道標に登録しました。'],
    ['nagi','根にいた子が街へ逃げてくるなら、向こうにも帰るところがあるはずだ。見届けたことを、一つずつ教えておくれ。'],
  ]);

  const reports=[
    ['濡れた根の印',[
      ['scribe','根元に残っていた印は、港の倉で見つけた足跡と同じです。そして地上とは逆向きに、根の奥へ潮の跡が続いています。'],
      ['scribe','根が潮に触れる先が「鳴海の空殻」です。奥で何が潮を押し返しているのか、確かめましょう。'],
    ]],
    ['潮が鳴らす五つの音',[
      ['scribe','殻の溝が奏でる五つの音を、灯台守にも聞いてもらいました。港で潮が引く順と、最後の音まで合っています。'],
      ['scribe','五つ目の音が通る方角は海の上です。「暮翼の天井」なら、流れの次の行き先を見下ろせるでしょう。'],
    ]],
    ['天井からの合図',[
      ['scribe','天井に浮かんだ星印をつなぎました。今の観測塔より古い合図です。地上へ知らせるものと、地下へ向けて返すものが一組になっています。'],
      ['scribe','古い観測路の終点は「黒壇の座」です。そこなら、地下へ返した合図が何を動かしたのか分かるかもしれません。'],
    ]],
    ['七つの星印',[
      ['scribe','黒い石板には、閉じた門の前に七つの星印があります。光っている一つは、古図の「赫潮の滝壺」に重なりました。'],
      ['lord','門が閉じてからも潮だけは流れ続けている。滝の下へ何が吸い込まれるのか見てきてほしい。'],
    ]],
    ['潮の中に映るもの',[
      ['scribe','潮が逆に巻くと、影が魔物の姿を取った……。異変の一部は、もとからいた魔物が街まで流されたことだけでは説明できなさそうです。'],
      ['nagi','川が戻れば、根のそばに帰れる子もいるね。熱で潮の流れが変わるそうだ。次の「熔陽の空炉」まで気をつけて。'],
    ]],
    ['冷めた炉の針',[
      ['scribe','空炉の熱が引いても、観測針は下を指したままだったのですね。逆流は炉よりも深いところから届いています。'],
      ['scribe','七つ目は「巡晶眼の星庭」です。そこで流れを見渡せば、これまで別々に見えた記録を一枚に重ねられるでしょう。'],
    ]],
    ['終焉を指す星図',[
      ['scribe','七つの観測地点がそろって、星図に地下五層の道が浮かびました。「終焉の星脈」です。五つの門を通る道を星図に写しておきます。'],
      ['lord','港の灯をいつもの時刻にともせるよう、根から祭壇まで確かめてくれたことを忘れまい。どうか無事に戻ってこい。'],
      ['nagi','出発する前に、いつもの仲間の顔を見ておいで。地下でも、帰ってきてからも、君の声を覚えている子たちだよ。'],
    ]],
  ];
  reports.forEach(([title,pages],i)=>add('deep-report-'+(i+1),'scribe',title,story=>present(story,21+i),pages));

  add('royal-audience','lord','王の試練',story=>allDeep(story) && !story.legacyFinalOpen,[
    ['lord','七つの灯をつなぎ、星庭までたどり着いたか。だが、あの五つの門をくぐれば、仲間を休ませる暇もあるまい。'],
    ['lord','わしも、かつては仲間と星脈を歩いた身だ。そなたの手で、わしと相棒たちを越えてみせよ。勝てば終焉の星脈への道を開こう。'],
    ['lord','職人通りの南、道場には真・修練場を開いておいた。支度を整えるがよい。格闘場で待っておるぞ。'],
  ]);

  add('reverse-watch','nagi','灯を消さずに待つ',story=>reverseStarted(story) && !present(story,28),[
    ['nagi','港へ迷い込む子が減ってきたから、倉を元の仕事に返したよ。入口の水だけは、まだ置いたままだけどね。'],
    ['nagi','トアから次の行き先を聞いたら、戻る時刻は決めずに行っておいで。留守のあいだ、灯は消さずにおくよ。'],
  ]);
  add('reverse-return','lord','七つの明かりを継ぐ',story=>present(story,28),[
    ['scribe','七つの印は順に光り、最後の印から最初へ、穏やかに灯が戻っていきます。裂け目から新しく魔物があふれたという報告は途絶えました。'],
    ['lord','星路はそこにある。わしたちはこれからも灯を守り、流れを見張ろう。そなたが歩いた道を次に歩く者にも、帰る場所が要る。'],
    ['nagi','今日は仲間を一列に並べなくていいよ。港へ歩こう。みんなの歩く速さで。'],
    ['lord',s=>'ルノに帰る足音がする。あの夜から待っていた足音だ。おかえり。'+(s.orbState?.king?'　そなたに星昇の宝珠を一つ贈ろう。'+(s.bag.starOrb>=StarOrb.settings.limit?'荷物が空いたら、街のメニューから受け取るとよい。':'継晶の工房で、大切な仲間に使っておくれ。'):'')],
  ]);
  add('distant-dawn','harborKeeper','夜明け前の遠い白光',story=>viewed(story,'reverse') && present(story,28),[
    ['harborKeeper','七つの灯が静かになってから、遠い谷で、日の出前にひと筋だけ白く光る日がある。港の魔物たちは、その時だけみな山の方を見るんだ。'],
    ['harborKeeper','古い船乗りは、あの谷の夜明けを特別な名で呼んでいたそうだよ。今のところ見届けた者も、通れる道を知る者もいない。'],
    ['harborKeeper','トアの帳面に、方角と時刻だけ書いてもらおう。どうしてあの光が見えるのか、いまはそれだけで十分さ。'],
  ]);

  add('star-cave-map','harborKeeper','白光をたどる道',story=>story.amaterasuLead===true && !story.starCaveCleared,[
    ['harborKeeper','トアが、遠い白光の方角を古い測り図に重ねてくれた。谷に「星明の洞穴」と書いてあったよ。'],
    ['harborKeeper','谷へ続く道は、もう星路の分岐点の道標に刻んである。出かけるなら、戻るときにも灯台を目印におし。'],
  ]);
  add('star-cave-afterglow','harborKeeper','谷から戻った朝',story=>story.starCaveCleared===true,[
    ['harborKeeper','今朝も、あの谷に白い光が見えたよ。前に見たときより、すっと長く空に残った。'],
    ['harborKeeper','ずいぶん遠くまで行ってきたんだね。道は残しておくよ。話したくなったら、灯のそばで聞かせておくれ。'],
  ]);

  const endings=Object.freeze({
    surface:Object.freeze({title:'表エンディング　帰りの灯',theme:'dawn',pages:rows([
      [null,'灯台街ルノ。日が傾くころ、倉の戸が開き、港へ向かう道に一つずつ明かりがともった。'],
      ['child','あの日は倉の窓が先に光ったんだ。今日はぼくが灯したよ。これなら、誰が戻ってきても見えるでしょう。'],
      ['harborKeeper','船も、地下から戻る旅人も、同じ灯を見て帰ってくる。今夜は早くならないうちに、話を聞かせておくれ。'],
      [null,'冒険者は、星脈の流れを取り戻した仲間とともに波止場を歩いた。海から戻る船の数を、子どもが一つずつ数えていた。'],
      [null,'星脈の継ぎ手 Ⅱ　表の物語　了'],
    ])}),
    reverse:Object.freeze({title:'裏エンディング　灯を継ぐ朝',theme:'night',pages:rows([
      [null,'港に朝が来る。潮は岸を離れ、いつもの刻に船の腹を持ち上げた。灯台の下を、荷物とパンの匂いが通っていく。'],
      ['scribe','帳面の最初の行は、倉から聞こえた足音でした。最後の行は、こちらにします。星脈は今朝、七つの地点を巡り、静かに戻った。'],
      ['nagi','次に誰かが広場に来たら、まず食事を出そうか。この街に来たときのことを、君ならその人に話せるね。'],
      [null,'灯台守が芯を替え、子どもが鐘の綱を結び直す。冒険者は、仲間と並んで職人通りを歩き出した。'],
      [null,'星脈の継ぎ手 Ⅱ　裏の物語　了'],
    ])}),
  });
  const endingScene=Object.freeze({surface:'surface-return',reverse:'reverse-return'});
  const availableEndings=story=>Object.keys(endings).filter(id=>read(story,endingScene[id]));
  const pendingEnding=story=>availableEndings(story).find(id=>!viewed(story,id)) ?? null;

  function record(story,id) {
    if(!read(story,id))(story.campaignRead ??= []).push(id);
  }

  function sync(story) {
    if(present(story,20))story.surfaceCleared=true;
    if(reverseStarted(story))story.reverseStarted=true;
    if(present(story,28))story.reverseCleared=true;
    if(read(story,'distant-dawn'))story.amaterasuLead=true;
  }

  function pending(story,person) {
    if(!atObservatoryEnd(story))return null;
    for(const scene of scenes.values()) {
      if(scene.person===person && !read(story,scene.id) && scene.available(story))return scene;
    }
    return null;
  }

  function get(id) {
    return scenes.get(id) ?? null;
  }

  function complete(story,id) {
    const scene=get(id);
    if(!scene || read(story,id) || !scene.available(story))return false;
    record(story,id);
    if(id==='reverse-return'&&story.orbState?.king)StarOrb.report(story);
    if(id==='royal-audience')window.TrainingGround?.complete(story,'trainingAdvanced');
    sync(story);
    return true;
  }

  function beginReturn(story,sourceId) {
    const id=sourceId===20 ? 'surface-return' : sourceId===28 ? 'reverse-return' : null;
    const scene=get(id);
    if(!scene || !scene.available(story) || read(story,id) || story.dialogue)return false;
    story.dialogue={scene:prefix+id,page:0};
    return true;
  }

  function finishEnding(story,id) {
    if(!availableEndings(story).includes(id))return false;
    const views=story.endingViews ??= {};
    views[id]=Math.min(Number.MAX_SAFE_INTEGER,(views[id] ?? 0)+1);
    sync(story);
    return true;
  }

  function win(story,sourceId) {
    if(present(story,sourceId))return false;
    const allowed=sourceId===20 ? surfaceOpen(story) : sourceId===28 ? finalOpen(story) : deepOpen(story,sourceId-21);
    if(!allowed)return false;
    (story.dungeonClears ??= []).push(sourceId);
    sync(story);
    return true;
  }

  function objectiveStep(story) {
    if(!atObservatoryEnd(story))return null;
    const goal=(text,room,point)=>({text,room,point});
    const dungeon=(route,progress='')=>({...goal(route.name+'へ向かう'+progress,'trail','dungeonGate'),routeId:route.id});
    if(!hasReport(story))return goal('謁見の間でリーヴェに天測台の踏破を報告する','throne','lord');
    if(!surfaceOpen(story))return goal('東回廊のトアに古図の調査について聞く','corridor','scribe');
    if(!present(story,20))return dungeon(EndgameData.routes[0]);
    if(!read(story,'surface-return'))return goal('謁見の間でリーヴェに祭壇の決戦を報告する','throne','lord');
    if(!viewed(story,'surface'))return goal('灯台街の帰還を見届ける');
    if(!reverseStarted(story))return goal('東回廊のトアから新しい潮の異変を聞く','corridor','scribe');
    if(present(story,28)) {
      if(!read(story,'reverse-return'))return goal('謁見の間で最終決戦を報告する','throne','lord');
      if(!viewed(story,'reverse'))return goal('七つの観測灯が戻った朝を見届ける');
      if(!read(story,'distant-dawn'))return goal('裏の物語を踏破した。波止場の灯台守が遠い光を見たようだ','harbor','harborKeeper');
      if(story.starCaveCleared)return read(story,'star-cave-afterglow') ?
        goal('星明の洞穴を踏破した。星路の探索を続けられる') : goal('波止場の灯台守に星明の洞穴からの帰還を伝える','harbor','harborKeeper');
      return dungeon({name:'星明の洞穴',id:'star-cave'});
    }
    const n=deepCount(story);
    if(n===deepNames.length){
      if(!royalOpen(story))return goal('謁見の間でリーヴェに七つの灯のことを報告する','throne','lord');
      if(!finalOpen(story))return goal('格闘場で国王リーヴェの試練に挑もう','arenaInterior','arena');
      return dungeon(EndgameData.routes[n+1],'（7/7）');
    }
    if(n>0 && !read(story,'deep-report-'+n))return goal('東回廊でトアに'+deepNames[n-1]+'の手掛かりを報告する（'+n+'/7）','corridor','scribe');
    return dungeon(EndgameData.routes[n+1],'（'+n+'/7）');
  }
  const objective=story=>objectiveStep(story)?.text ?? null;

  // Restore progression in dependency order while leaving pre-R27 records as they arrived.
  function restore(raw,story) {
    const declared=new Set(story.dungeonClears ?? []);
    const declaredRead=new Set(Array.isArray(raw.campaignRead) ? raw.campaignRead : []);
    if(!Array.from(declared).some(id=>id>=20) && !declaredRead.size && !raw.endingViews)return;
    if(story.dungeonClears)story.dungeonClears=story.dungeonClears.filter(id=>id<20);
    const restoreScene=id=>{if(declaredRead.has(id))complete(story,id);};
    const restoreWin=id=>{if(declared.has(id))win(story,id);};
    const restoreEnding=id=>{
      const count=raw.endingViews?.[id];
      if(Number.isSafeInteger(count) && count>0 && availableEndings(story).includes(id))
        (story.endingViews ??= {})[id]=count;
    };
    restoreScene('charted-finale');
    if(declaredRead.has('surface-farewell') && surfaceOpen(story))record(story,'surface-farewell');
    restoreWin(20);
    restoreScene('surface-return');
    restoreEnding('surface');
    restoreScene('reverse-brief');
    if(declaredRead.has('reverse-watch') && reverseStarted(story))record(story,'reverse-watch');
    deepNames.forEach((_,index)=>{
      restoreWin(index+21);
      restoreScene('deep-report-'+(index+1));
    });
    // Only the first read of a pre-trial story may carry access over.
    // A legacy pass never counts as victory and never fabricates a dialogue.
    if(allDeep(story)){
      if((raw.royalRevision===undefined && !declaredRead.has('royal-audience')) || raw.legacyFinalOpen===true)
        story.legacyFinalOpen=true;
      restoreScene('royal-audience');
      if(royalOpen(story) && raw.royalWon===true)story.royalWon=true;
    }
    restoreWin(28);
    restoreScene('reverse-return');
    restoreEnding('reverse');
    restoreScene('distant-dawn');
    sync(story);
    Object.assign(story,window.CampaignDungeons?.restoreStarCave(raw,story));
    if(declaredRead.has('star-cave-map') && story.amaterasuLead)record(story,'star-cave-map');
    restoreScene('star-cave-afterglow');
    window.StarCaveStory.restore(raw,story);
  }

  const view=(title,...lines)=>Object.freeze({title,lines:Object.freeze(lines)});
  const surfaceLevels=Object.freeze({
    18:view('戻り水の刻み','岩盤の溝を淡い光が上ってくる。天測台で読んだ明滅と同じ間隔だ。しかし、光の下を走る細い筋は、地上とは逆を指している。'),
    32:view('祭壇への送水路','裂け目の向こうから、星盤を照らす光が漏れている。床に刻まれた矢印は祭壇へ向き、街へ伸びる溝だけが塞がれている。'),
  });
  const surfaceGates=Object.freeze({
    10:view('第一の星盤','時を刻む星盤から、港へ細い光が伸びている。守り手の影の向こうで、一目盛りごとに光の間隔が変わった。'),
    21:view('第二の星盤','盤を照らす光が、地上ではなく下の階へ跳ね返っている。守り手は光が返るたび、次の拍を測るように身を構えた。'),
    30:view('第三の星盤','光の筋が星形に交差し、暗い廊下の奥に祭壇までの線を描く。守り手が線の上に立ちふさがった。'),
  });
  const surfaceField=Object.freeze({
    arrival:view('星脈の果て','道標で指し示された割れ目を下ると、あの夜、波止場へ走った明かりが頭上に見えた。星盤を回す鈍い音が深くから続いている。'),
    approach:view('閉ざされた祭壇','星盤を照らす三つの光が、祭壇の手前に集まった。星書魔ルゼフィナ、星盤眼ネブラリス、白環天ルキエルが一体ずつ盤の前に立つ。'),
    phase:view('星眼が開くとき','守り手を退けると、三つの星盤が向きを変えた。祭壇の中央で戻ってきた光が重なり、眩しさの奥から巨大な瞳が開く。','極星眼アストリアが祭壇に現れた。'),
    victory:view('地上へ戻る灯','極星眼の光が閉じると、祭壇の床を伝っていた波も静まった。星盤から港へ伸びる光は、天測台で見た間隔に戻っている。','仲間を確かめ、天測台の向こうに見える灯を目印に、星灯城へ戻った。'),
  });

  const deepField=Object.freeze([
    ['根元の潮騒','絡み合う根のすき間に倉の床と同じ足跡が残る。さらに奥から潮騒が聞こえる。','根を抱え込む守り手が枝を広げる。潮の音の方へ行くには、その根元を越えなければならない。','濡れた根の印','根が静まり、泥に点々と残っていた足跡が浮き出る。根の先から塩の匂いが届いた。'],
    ['潮の中の空殻','水位が下がり、巨大な殻の内側に古い溝が見える。波が溝へ入るたびに殻が鳴る。','守り手の殻を潮が削るように流れていく。広間に響く一音に合わせ、足元まで水が押し寄せる。','潮が鳴らす五つの音','音は五つあった。最後の一音が上へ抜け、天井の方へ長い影が走った。'],
    ['頭上を走る影','足元の空洞には海の反射が揺れている。殻の最後の音を追うと、羽の落ちる高みに着いた。','翼が広がるたび、天井の刻み目が一つずつ隠れる。守り手の前を古い合図だけが走り抜けた。','天井からの合図','翼が静まると、刻み目に霜が降りて星印が浮かんだ。印は古い黒壇へ向かって並んでいる。'],
    ['黒壇の刻み目','祭壇へ向かう古い道には、七つの溝がある。六つは乾き、一つから潮の赤い飛沫が上がる。','黒壇の石板を抱えた守り手の甲が、観測灯のように点滅している。','七つの星印','石板には七つの星印と閉じた門が彫られていた。赤い飛沫の場所だけは、いまも淡く光っている。'],
    ['流れをさかのぼる飛沫','赤い潮が底に吸われ、また滝口まで溢れ返る。足場を濡らす潮に、かすかな羽音が混じった。','逆流の渦をまとった守り手が、底に影を落としたままこちらへ向き直る。','潮の中に映るもの','渦が消えたあとも、黒い網目が逆さに走り、潮の中でいくつかの影が魔物の姿を取った。'],
    ['炉心から離れる流れ','炉の上では空気まで赤く歪む。火の揺らぎと、床を伝う波の拍は揃っていない。','熱で膨らんだ器が炉心を守っている。火より低いところで、金属の観測針が跳ねた。','冷めた炉の針','炉の熱が引く。それでも観測針は振れ続け、冷えた台座よりも深い場所を指していた。'],
    ['七つ目の観測灯','星庭の光に照らすと、これまでの記録が順番に浮き出る。六つの印の向きが、同じ場所に収束していく。','星図の前で翼が静かに開く。外へ伸びる光を受け止めるように、守り手が地に足をつけた。','終焉を指す星図','最後の灯が落ち着くと、星図に五つの門が浮かんだ。最奥から地上へ伸びる黒い線が、ずっと逆向きに走っている。'],
  ]);
  const reverseField=Object.freeze([
    ['灯火の門','炎の壁の向こうで、根を濡らした潮の跡が蒸気になる。門の先は地下へ開いている。','炎が細まり、階段が見えた。頂きに戻っても流れの根はほどけない。先へ進む。'],
    ['氷晶の門','ひと息置くたびに霜が結晶になる。港で潮が止まったのと同じ間で、守り手が動いた。','氷が割れる音のあと、足元を流れる水が一度だけ深い方へ向いた。'],
    ['月燈の門','月明かりに似た灯の下面を、影が潮に逆らって流れる。灯のそばで守り手が影を束ねる。','月燈の影が減り、これまで隠れていた下り道が床に映った。'],
    ['日蝕の門','光を覆う影が門の軌道を一周する。五つの門のうち、残る奥の一つへ黒い筋が全て集まる。','影が軌道から逸れた。黒い筋は、最下層でせき止められる音を立てている。'],
    ['逆流の核','セラフィネの光、ノクタルの影、イリュゼの翳りが、ひとつの狭い場所でぶつかる。翳りが先にこちらへ向き、周りの二体が立ち上がった。','三つの力が離れた瞬間、星盤の刻みと七つの印が重なった。黒い波は地上へ跳ね返らず、開いた道に沿って地下へ静かに退いていく。'],
  ]);

  function fieldScene(routeId,floor,kind) {
    if(routeId==='star-vein-finale'){
      if(kind==='level')return surfaceLevels[floor] ?? null;
      if(kind==='approach' && floor!==34)return surfaceGates[floor] ?? null;
      if((kind==='victory' || kind==='phase') && floor!==34)return null;
      return surfaceField[kind] ?? null;
    }
    if(routeId==='star-vein-end'){
      const beat=reverseField[floor-1];
      if(!beat)return null;
      if(kind==='phase' && floor===5)return view('逆流の底で、魔眼が開く',
        'ノクタルが伏すと、黒い流れの中に極星眼アストリアの残光が浮かんだ。ノクタルがその光を呑み込む。額の一つ眼が開き、広間の星灯が一斉に消えた。',
        '「地上の灯も、我が眼に沈め」',
        '残りのHP・MPで最終戦へ。逃げ切ると街へ戻り、再挑戦はB1からです。');
      if(kind==='arrival')return floor===1 ? view('終焉の星脈','七つの灯を抜けて、五つの門へ下る。先へ進んでも、守り手と戦った傷や魔力は自動では戻らない。') : null;
      if(kind==='approach')return view(beat[0],beat[1]);
      if(kind==='victory')return view(beat[0]+'を越えて',beat[2]);
      return null;
    }
    const match=/^deep-0([1-7])$/.exec(routeId);
    if(!match)return null;
    const i=Number(match[1])-1,x=deepField[i];
    if(kind==='arrival')return view(deepNames[i]+'への道',x[1]);
    if(kind==='approach')return view(x[0],x[2]);
    if(kind==='victory')return view(x[3],x[4]);
    return null;
  }

  return Object.freeze({prefix,places,deepNames,pending,get,complete,surfaceOpen,surfaceComplete:reverseReady,deepOpen,royalOpen,finalOpen,win,objective,objectiveStep,restore,
    endings,availableEndings,pendingEnding,finishEnding,beginReturn,fieldScene});
})();


(() => {
  'use strict';

  // These identifiers, descriptions, and reward modifiers are from the first game.
  // The exploration chapter only consumes the selected mode and opening supplies.
  const difficulties = [
    {
      id: 'normal', name: 'ノーマル', label: '所持金が半分に',
      desc: '探索で全滅すると所持金が半分になる。',
      loseNonKeyItems: false, permanentKnockout: false, rewardTier: 0,
    },
    {
      id: 'hard', name: 'ハード', label: '所持金半減 ＋ 道具喪失',
      desc: '探索で全滅すると所持金が半分になり、重要品以外の道具を失う。',
      loseNonKeyItems: true, permanentKnockout: false, rewardTier: 1,
    },
    {
      id: 'iron', name: '人生縛り', label: '倒れた仲間は永久ロスト',
      desc: 'HPが0になった仲間は即座に消滅。全滅時はハードと同じペナルティ。',
      loseNonKeyItems: true, permanentKnockout: true, rewardTier: 2,
    },
  ].map(({ loseNonKeyItems, permanentKnockout, rewardTier, ...mode }) => Object.freeze({
    ...mode, summary: mode.desc,
    modifiers: Object.freeze({
      goldKeptOnWipe: 0.5, goldRounding: 'floor',
      loseNonKeyItemsInDungeon: loseNonKeyItems, loseItemsInArena: permanentKnockout,
      permanentKnockout, canRevive: !permanentKnockout, checkpointIronBattles: permanentKnockout,
      arenaRematchSeedBonus: 0.03 * rewardTier,
      streakSeedBonus: 0.04 * rewardTier, streakElixirBonus: 0.003 * rewardTier,
    }),
  }));

  const { starters, starterBag } = window.Companions;
  const arrivalText = '夜明け前。街道を歩いてきた一人の冒険者が、海辺の灯台街ルノにたどり着いた。';
  const actors = {
    gateGuard: '門衛ミラ', throneMira: '門衛ミラ', lord: '城主リーヴェ', nagi: '飼育係ナギ',
    harborKeeper: '灯台守', resident: '広場の住人', sailor: '船乗り', child: '広場の子ども',
    shop: '道具屋', armory: '武器屋', ranch: '預かり所の係員', synthesis: '工房の職人',
    scribe: '書記官トア', guard: '城の衛兵', librarian: '王立図書館の司書',
  };
  const line = (actor, text, speaker = actors[actor]) => ({ actor, speaker, text });
  const note = (speaker, text) => ({ actor: null, speaker, text });
  const scenes = {
    librarian: [line('librarian', state => state.library?.vaultOpened
      ? 'あら……あの天球儀が動いたのですか？　先代の司書から話には聞いていましたが、まさか本当に……'
      : state.library?.readIds.length
        ? '気になる本は何度でもお読みください。旅を続けるうちに、今は難しい本も読めるようになりますよ。'
        : '初めてでしたら、南側の灯りのついた棚からどうぞ。')],
    opening: [
      note('灯台街ルノ', arrivalText),
      line('gateGuard', state=>state.mira?.stage==='intro'?'星灯城は初めてかい？　ちょうど私も戻るところだよ。城主のところまで一緒に行こう！':'冒険者なら、丘の星灯城へ。城主が星脈を調べる者を探しているよ。私は城門で待ってるからね。'),
    ],
    gateLocked: [note('星灯城・城門', '門はまだ開いていない。門前にいる門衛ミラに声をかけよう。')],
    gateFirst: [
      line('gateGuard', '街道からよく来たね。今朝は波止場の倉まで魔物が迷い込んだ。'),
      line('gateGuard', 'さあ、ここをお通り。正面広間に入ったら東回廊へ。城主の話を聞いていっておくれ。'),
    ],
    gateReturn: [line('gateGuard', '城主は謁見の間だよ。正面広間から東回廊を通っておいで。')],
    gateAfter: [line('gateGuard', 'いい相棒を連れてるね。坑道へ行くなら広場に戻って、職人通りのほうだよ。')],
    audience: [
      line('throneMira', 'リーヴェ様。波止場の件でお呼びした、街道の冒険者です。'),
      line('lord', 'この街の地下には、星脈という光の流れがある。ここ数夜、その裂け目から魔物があふれ出している。'),
      line('lord', '何が流れを乱したのか、確かめてまいれ。まずは近郊で仲間を鍛え、格闘場のGランクで力を示すのだ。'),
      { ...line('nagi', '城で預かっている魔物が三体いる。君の声に耳を傾けている子を、一体連れていっておくれ。'), choice: true },
      line('nagi', state => 'さあ、' + starterFor(state).name + '。今日からこの人が君の旅の仲間だよ。'),
      note('旅支度', '香草肉を4つ、野草薬を4つ、星灯露を2つ、帰灯石を2つ受け取った。'),
      line('nagi', '最初は苔灯りの坑道へ。職人通りから北の道をお行き。星路の分岐点にある結晶の道標で行き先を選べるよ。'),
      line('lord', '準備ができたら格闘場のGランクに挑め。優勝した者には、配合の工房と次の星路を開こう。'),
    ],
    lordAfter: [line('lord', 'そなたの最初の任は、近郊で仲間を鍛えること。苔灯りの坑道へ向かうがよい。')],
    trainingStandard: [
      line('lord','よくぞB級を制した。これより先の星路では、仲間の力がいっそう試されよう。'),
      line('lord','職人通りの南に、修練のための道場を設けた。星の紋章を掲げた建物だ。これからはそこで仲間を鍛えるがよい。')
    ],
    trainingAdvanced: [
      line('lord','七つの観測記録がそろい、終焉の星脈への道が開いたな。決戦に備え、道場に真・修練場を開いた。'),
      line('lord','職人通りの南、いつもの道場だ。わしと手合わせがしたくなったら、格闘場で待っておるぞ。')
    ],
    nagi: [line('nagi', '城の子たち、さっきから君の足音を聞いていたよ。まずはリーヴェ様のお話を。')],
    nagiAfter: [line('nagi', state => {
      const partner=Companions.members(state)[0];
      return partner ? partner.name + 'も歩きたくてうずうずしてるね。坑道では足元をよく見ておくんだよ。' :
        'ひとりで回廊を歩いてきたのかい。波止場の灯台守に相談してごらん。';
    })],
    throneMira: [line('throneMira', 'さあ、顔を上げて。リーヴェ様がお待ちだよ。')],
    throneMiraAfter: [line('throneMira', '波止場のこと、頼んだよ。旅の支度なら、城を出て職人通りへ。')],
    resident: [line('resident', '城門へ行くなら、広場の北だよ。鐘が鳴ると、あっちの屋根にいた鳥がいっせいに飛ぶんだ。')],
    child: [line('child', 'ぼく、灯台から帰ってくる船を数えてるんだ。広場の西が波止場だよ！')],
    harborKeeper: [line('harborKeeper', '夜が明けるまでが、灯台守の仕事さ。波止場の灯が消えても、この灯だけは船に見えるようにね。')],
    sailor: [line('sailor', '今朝、船の綱を取りに倉へ行ったら、中から足音がしてな。波止場まで魔物が出るなんて。')],
    townSign: [note('灯台広場の道標', state => state.flags.audienceComplete ?
      '北に星灯城、西に波止場、東に職人通り。星路へ行くには、職人通りに入って北へ。' :
      '北に星灯城、西に波止場、東に職人通り。まずは北の出口から城門へ進み、門衛ミラに話しかけよう。')],
    harborSign: [note('波止場の立札', '金貨の看板はルノ銀行。右隣は三日月亭。灯台守は桟橋の町側にいる。灯台広場へは東の出口から。')],
    castleSign: [note('星灯城の石標', state => state.flags.guardCleared ?
      '北の門から正面広間へ。広間の東出口を抜け、東回廊の北に進むと謁見の間。' :
      'まずは城門前の門衛ミラへ。話を最後まで聞くと、北の門から城に入れる。')],
    shop: [line('shop', '旅支度かい？　野草薬は仲間の傷に、星灯露は尽きた魔力に。袋を開けたとき、すぐ取り出せる所にな。')],
    armory: [line('armory', '同じ武器でも、持ち手が変わると働きが変わる。仲間が決まったら、そいつの得意なことを見てやりな。')],
    ranch: [line('ranch', 'ここは仲間の預かり所。旅に連れていく子も、ここで休む子も、大事な仲間だよ。')],
    synthesis: [line('synthesis', '配合の工房だ。城主の許しが下りるのは、格闘場のGランクで優勝してからさ。')],
    arena: [note('格闘場の案内板', '初めての挑戦はGランクから。近郊の星路で仲間を鍛えてお越しください。')],
    arenaSign: [note('職人通りの道標', '北は星路の入口。中央の星は通常の星路、右の調律台は断片の星脈へ。東は格闘場の前庭。前庭の北から受付へ。')],
    record: [note('観測帖', '星路で出会った魔物を記す帳面。机の端に、書記官の名で「トア」とある。')],
    guard: [line('guard', '広間の東出口から東回廊へ。回廊の北に進むと謁見の間だ。')],
    scribe: [line('scribe', '書記官のトアです。今朝、波止場の倉から届いた報告を書き写していました。城主は謁見の間でお待ちです。')],
    scribeAfter: [line('scribe', 'リーヴェ様からの任を記録しました。まずは苔灯りの坑道で仲間を鍛えるのですね。')],
    harborRescue: [
      line('harborKeeper','ひとりで戻ったのかい。なら、うちの鉄殻カチリを連れておいき。足場の悪い坑道でも、この子は踏ん張ってくれるよ。'),
      line('harborKeeper','帰灯石をひとつ、野草薬をふたつ持っておいき。いつでも灯台の明かりを目印に戻っておいで。')
    ],
    trailEarly: [note('星路の分岐点', '結晶の道標に旅先の名前が刻まれている。先に星灯城へ向かい、城主の話を聞こう。')],
    trailAfter: [note('星路の分岐点', state => {
      const partner=Companions.members(state)[0];
      return partner ? '結晶の道標の前で、' + partner.name + 'があなたの隣に並んだ。' :
        '星路へ出る前に、波止場の灯台守を訪ねよう。';
    })],
  };

  const getDifficulty = id => difficulties.find(mode => mode.id === id) || null;
  const starterFor = state => starters.find(starter => starter.id === state.starterId);
  const pickIndex = scenes.audience.findIndex(page => page.choice);

  function initialState(difficultyId) {
    if (!getDifficulty(difficultyId)) return null;
    return { version: 2, royalRevision:1, skillBooks:SkillBooks.empty(), library:RoyalLibrary.state(), townArt:'remaster', tavernTrip:0, dungeonArt:'remaster', ...Companions.emptyParty(), mineCleared:false, difficultyId, arenaWins:0, arenaAttempts:Array(8).fill(0),
      flags: { guardCleared: false, audienceComplete: false },
      starterId: null, gold: 115, bag: {}, dialogue: { scene: 'opening', page: 0 } };
  }

  const frontPrefix = 'front:';
  const ambientPrefix = 'front-ambient:';
  const isFrontScene = scene => typeof scene === 'string' &&
    (scene.startsWith(frontPrefix) || scene.startsWith(ambientPrefix));

  const isCampaignScene = scene => typeof scene==='string' && scene.startsWith(CampaignStory.prefix);
  const campaignEvent = scene => CampaignStory.get(scene.slice(CampaignStory.prefix.length));

  function frontEvent(state,person) {
    if(person==='lord' && !state.frontStoryRead?.includes('observatory-report')) {
      const report=FrontStory.get('observatory-report');
      if(FrontStory.available(state,report))return report;
    }
    return FrontStory.pending(state,person);
  }

  function sceneLines(state, scene) {
    if (isCampaignScene(scene))return campaignEvent(scene)?.lines;
    if (scene.startsWith(frontPrefix)) {
      return window.FrontStory?.get(scene.slice(frontPrefix.length))?.lines;
    }
    if (scene.startsWith(ambientPrefix)) {
      const person = scene.slice(ambientPrefix.length);
      const text = window.FrontStory?.ambient(state, person);
      if (text && Object.hasOwn(actors, person)) return [line(person, text)];
    }
    return scenes[scene];
  }

  function harborRescueReady(state) {
    return Boolean(state?.flags.audienceComplete && state.starterId && !state.roster.length);
  }

  function marker(state, person) {
    if (!state) return null;
    if (person === 'harborKeeper' && harborRescueReady(state)) return 'reward';
    if (state.r47 && WhistleStory.extra(state,person).length)return 'event';
    if ((person === 'gateGuard' && !state.flags.guardCleared) ||
        (person === 'lord' && state.flags.guardCleared && !state.flags.audienceComplete) ||
        (person==='arena' && CampaignStory.royalOpen(state) && !CampaignStory.finalOpen(state)) ||
        CampaignStory.pending(state,person) || frontEvent(state,person) ||
        (person==='lord' && window.TrainingGround?.pending(state))) return 'event';
    return null;
  }

  function current(state) {
    if (!state?.dialogue) return null;
    const { scene, page } = state.dialogue;
    const list = sceneLines(state, scene);
    const row = list?.[page];
    if (!row) return null;
    if(state.r47 && scene==='audience' && row.choice)
      return {scene,page,count:list.length,speaker:'飼育係ナギ',actor:'nagi',text:'倉で出会った三匹だよ。誰と一緒に行こうか？',choices:starters};
    return { scene, page, count: list.length, speaker: row.speaker, actor: row.actor,
      ...(isCampaignScene(scene) ? {title:campaignEvent(scene).title} : {}),
      text: typeof row.text === 'function' ? row.text(state) : row.text,
      choices: row.choice ? starters : null };
  }

  function begin(state, scene) {
    state.dialogue = { scene, page: 0 };
    return current(state);
  }

  function interact(state, interaction) {
    if (!state || state.dialogue) return current(state);
    const id = typeof interaction === 'object' ? interaction?.id : interaction;
    const done = state.flags.audienceComplete;
    if (id === 'gateLocked' || (id === 'gateGuard' && interaction?.mode === 'gate')) return begin(state, 'gateLocked');
    if (id === 'harborKeeper' && harborRescueReady(state)) return begin(state, 'harborRescue');
    if (done) {
      const campaign=CampaignStory.pending(state,id);
      if(campaign)return begin(state,CampaignStory.prefix+campaign.id);
      const event = frontEvent(state,id);
      if (event) return begin(state, frontPrefix + event.id);
      const training=id==='lord' && window.TrainingGround?.pending(state);
      if(training)return begin(state,training);
      if (window.FrontStory?.ambient(state, id)) return begin(state, ambientPrefix + id);
    }
    switch (id) {
      case 'gateGuard': return begin(state, done ? 'gateAfter' : state.flags.guardCleared ? 'gateReturn' : 'gateFirst');
      case 'audience':
        if (done || !state.flags.guardCleared) return null;
        return begin(state, 'audience');
      case 'lord':
        if (!state.flags.guardCleared) return null;
        return begin(state, done ? 'lordAfter' : 'audience');
      case 'nagi': case 'throneMira': case 'scribe':
        return begin(state, id + (done ? 'After' : ''));
      case 'dungeonGate': return begin(state, done ? 'trailAfter' : 'trailEarly');
      case 'harborKeeper': return begin(state, 'harborKeeper');
      case 'resident': case 'child': case 'sailor': case 'townSign': case 'harborSign':
      case 'castleSign': case 'shop': case 'armory': case 'ranch': case 'synthesis': case 'arena': case 'arenaSign':
      case 'librarian': case 'record': case 'guard': return begin(state, id);
      default: return null;
    }
  }

  function enter(state) {
    // Both story gates are tied to walkable map locations and facing interactions.
    return current(state);
  }

  function advance(state) {
    const row = current(state);
    if (!row || row.choices) return row;
    if (row.page + 1 < row.count) {
      state.dialogue.page += 1;
      return current(state);
    }
    if (row.scene === 'harborRescue') Companions.rescue(state);
    if (row.scene === 'gateFirst') state.flags.guardCleared = true;
    if (row.scene === 'audience') state.flags.audienceComplete = true;
    if (isCampaignScene(row.scene))CampaignStory.complete(state,campaignEvent(row.scene).id);
    window.TrainingGround?.complete(state,row.scene);
    if (row.scene.startsWith(frontPrefix)) {
      const id = row.scene.slice(frontPrefix.length);
      const read = state.frontStoryRead ??= [];
      if (!read.includes(id)){
        if(id==='c-dragon' && (!FrontStory.available(state,FrontStory.get(id)) ||
          !Fragments.gain(state,'dragon',3,1,{gift:true,band:[18,18]})))return row;
        read.push(id);
      }
    }
    state.dialogue = null;
    return null;
  }

  function choose(state, id) {
    const page = current(state);
    const starter = starters.find(option => option.id === Number(id));
    if (!page?.choices || !starter || state.starterId !== null) return page;
    // The receipt, the supplies and the following dialogue page form one save point.
    if (!Companions.grant(state, starter.id)) return page;
    state.dialogue.page += 1;
    return current(state);
  }

  function objectiveStep(state) {
    const goal=(text,room,point)=>({text,room,point});
    if (state.flags.audienceComplete && !state.roster.length) return goal('波止場の灯台守に会いに行く','harbor','harborKeeper');
    const extra=WhistleStory.goal(state);
    if(extra)return extra;
    const campaignGoal=CampaignStory.objectiveStep(state);
    if(campaignGoal)return campaignGoal;
    if (state.mineCleared && !state.arenaWins) return goal('格闘場でGランクに挑もう','arenaInterior','arena');
    if (state.arenaWins>0 && state.arenaWins<=7) return goal('格闘場で'+BattleData.RANKS[state.arenaWins]+'ランクに挑もう','arenaInterior','arena');
    if (state.arenaWins===8) return {...goal('星脈の天測台へ向かう','trail','dungeonGate'),routeId:'route-19'};
    if (state.flags.audienceComplete) return {...goal('苔灯りの坑道へ向かう','trail','dungeonGate'),routeId:'moss-mine'};
    if (!state.flags.guardCleared) return goal('星灯城の城門で門衛ミラと話す','gate','gateGuard');
    if (state.dialogue?.scene === 'audience' && state.dialogue.page === pickIndex) return goal('ナギから最初の仲間を迎える','throne','nagi');
    return goal('星灯城の謁見の間で城主リーヴェに会う','throne','lord');
  }

  const objective=state=>objectiveStep(state).text;
  const compass={up:'北',right:'東',down:'南',left:'西'};
  function guidance(state, floor, room, step=objectiveStep(state)) {
    if(room.key==='library')return '本棚の正面で「読む」・東口は正面広間';
    if(room.key==='vault')return '南口から王立図書館へ';
    if(room.key==='tavern')return '南の扉から波止場へ';
    if (!step.room || state.dialogue) return '';
    if (room.key!==step.room) {
      const exit=FixedMaps.nextExit(floor,room.id,step.room);
      return exit ? compass[exit.direction]+'の出口 → '+exit.room.name : '';
    }
    if (step.point==='dungeonGate') return '中央の金色の星を向いて「星路」を開く';
    if (step.point==='synthesis') return '南東の継晶の工房を向いて「調べる」';
    if (step.point==='arena') return '受付の係員を向いて「話す」';
    return '';
  }

  function canExit(state, gate) {
    const id = typeof gate === 'string' ? gate : gate?.eventId;
    return id !== 'gateGuard' || Boolean(state?.flags.guardCleared);
  }

  // Art belongs to this adventure. Never trust the UID keys of an imported
  // preference map, and never carry pins for consumed or lost companions.
  const validArt=value=>value==='remaster' || value==='classic';
  function savedArt(raw,roster){
    const result={};
    if(validArt(raw.monsterArt))result.monsterArt=raw.monsterArt;
    // D07 had one choice for both. Copy it only while restoring a legacy record.
    result.townArt=validArt(raw.townArt)?raw.townArt:'classic';
    result.tavernTrip=Number.isSafeInteger(raw.tavernTrip)&&raw.tavernTrip>=0?raw.tavernTrip:0;
    result.dungeonArt=validArt(raw.dungeonArt) ? raw.dungeonArt : (result.monsterArt ?? 'remaster');
    const pins=raw.artPins;
    if(pins && typeof pins==='object' && !Array.isArray(pins)){
      for(const {uid} of roster){
        if(Object.hasOwn(pins,uid) && validArt(pins[uid]))(result.artPins??={})[uid]=pins[uid];
      }
    }
    return result;
  }
  function pruneArt(state){
    if(!state.artPins)return;
    const owned=new Set(state.roster.map(mon=>String(mon.uid)));
    for(const uid of Object.keys(state.artPins))if(!owned.has(uid))delete state.artPins[uid];
    if(!Object.keys(state.artPins).length)delete state.artPins;
  }
  function setDungeonArt(state,mode){
    if(!validArt(mode))return false;
    state.dungeonArt=mode;
    return true;
  }
  function setArt(state,uid,mode){
    if(uid==null){
      if(!validArt(mode))return false;
      state.monsterArt=mode;
    }else{
      if(!state.roster.some(mon=>mon.uid===uid))return false;
      if(validArt(mode))(state.artPins??={})[uid]=mode;
      else if(mode==='default'){
        if(state.artPins)delete state.artPins[uid];
        pruneArt(state);
      }else return false;
    }
    return true;
  }

  function restore(raw) {
    if (!raw || ![1, 2].includes(raw.version) || !getDifficulty(raw.difficultyId)) return null;
    const flags = raw.flags;
    if (typeof flags?.guardCleared !== 'boolean' || typeof flags.audienceComplete !== 'boolean') return null;
    if (raw.starterId !== null && !starterFor(raw)) return null;
    if (!Number.isSafeInteger(raw.gold) || raw.gold < 0 || !raw.bag || Array.isArray(raw.bag) || typeof raw.bag !== 'object') return null;
    // Before the first deposit the field is absent. Never silently discard a damaged balance.
    if (Object.hasOwn(raw,'bankGold') && (!Number.isSafeInteger(raw.bankGold) || raw.bankGold < 0)) return null;
    const bag = {};
    for (const [id, count] of Object.entries(raw.bag)) {
      if (!Object.hasOwn(window.BattleData?.ITEMS || starterBag, id) || !Number.isSafeInteger(count) || count < 0) return null;
      bag[id] = count;
    }
    const dlg = raw.dialogue;
    if (dlg !== null && !isFrontScene(dlg?.scene) && !isCampaignScene(dlg?.scene) && (!dlg || !Object.hasOwn(scenes, dlg.scene) || !Number.isInteger(dlg.page) ||
        dlg.page < 0 || dlg.page >= scenes[dlg.scene].length)) return null;
    const inAudience = dlg?.scene === 'audience';
    if (inAudience && (!flags.guardCleared || flags.audienceComplete)) return null;
    if (flags.audienceComplete && (!flags.guardCleared || !raw.starterId)) return null;
    if (inAudience && (dlg.page > pickIndex) !== Boolean(raw.starterId)) return null;
    if (raw.starterId && !flags.audienceComplete && !inAudience) return null;
    if (dlg && !raw.starterId && ['nagiAfter','trailAfter'].includes(dlg.scene)) return null;
    if (raw.mineCleared != null && (typeof raw.mineCleared !== 'boolean' || (raw.mineCleared && !flags.audienceComplete))) return null;
    if (raw.arenaWins !== undefined && (!Number.isSafeInteger(raw.arenaWins) || raw.arenaWins < 0 || raw.arenaWins > 8)) return null;
    const dungeonClears=raw.dungeonClears;
    if(dungeonClears!==undefined && (!Array.isArray(dungeonClears) || dungeonClears.length>28 ||
      new Set(dungeonClears).size!==dungeonClears.length || dungeonClears.some(id=>!Number.isInteger(id) || id<1 || id>28) ||
      (dungeonClears.length && !flags.audienceComplete)))return null;
    const arenaAttempts = raw.arenaAttempts ?? Array(8).fill(0);
    if (!Array.isArray(arenaAttempts) || arenaAttempts.length !== 8 ||
        !arenaAttempts.every(value => Number.isSafeInteger(value) && value >= 0)) return null;
    const cap=raw.cap;
    if(cap!==undefined && (!Number.isSafeInteger(cap) || cap<50 || cap>999 || (cap!==999 && cap%5!==0)))return null;
    const owned = Companions.restoreParty(raw);
    if (!owned) return null;
    if(window.SpecialBreedingRecipes)raw=SpecialBreedingRecipes.migrate(raw,owned);
    const fragments = window.Fragments ? Fragments.restore(raw) : {};
    const eggs = window.Eggs ? Eggs.restore(raw,owned) : {};
    if (!fragments || !eggs) return null;
    const restored = { version: 2, royalRevision:1, ...owned, ...window.Observation?.restoreSightings(raw,owned),
      ...window.Observation?.restoreHabitats(raw,owned,fragments),
      ...window.ObservationRewards?.restoreClaims(raw), ...window.BreedingGuide?.restoreHints?.(raw),
      ...window.RecipeDiscovery?.restore(raw),
      ...window.FrontStory?.restore(raw), ...fragments, ...eggs,
      ...window.ObservationRoutes?.restore(raw,owned),
      mineCleared:raw.mineCleared === true, difficultyId: raw.difficultyId,
      flags: { guardCleared: flags.guardCleared, audienceComplete: flags.audienceComplete },
      starterId: raw.starterId, gold: raw.gold, bag,
      ...(Object.hasOwn(raw,'bankGold') ? {bankGold:raw.bankGold} : {}),
      arenaWins: raw.arenaWins ?? 0, arenaAttempts: [...arenaAttempts],
      ...(dungeonClears?.length ? {dungeonClears:[...dungeonClears]} : {}),
      ...(cap>50 ? {cap} : {}),
      dialogue: dlg && !isFrontScene(dlg.scene) && !isCampaignScene(dlg.scene) ? { scene: dlg.scene, page: dlg.page } : null };
    if(raw.merchantLantern!==undefined&&typeof raw.merchantLantern!=='boolean')return null;
    if(raw.merchantLantern)restored.merchantLantern=true;
    restored.skillBooks=SkillBooks.restore(raw.skillBooks,owned.roster);
    if(!restored.skillBooks)return null;
    restored.library=RoyalLibrary.state(raw.library);
    Object.assign(restored,savedArt(raw,owned.roster));
    CampaignStory.restore(raw,restored);
    if(!StarOrb.restore(raw,restored))return null;
    if(raw.streak!==undefined){
      const rewards=window.StreakRewards?.restore(raw);
      if(!rewards?.streak || !StreakRewards.unlocked(restored))return null;
      Object.assign(restored,rewards);
    }
    window.TrainingGround?.restore(raw,restored);
    if(restored.campaignRead?.includes('royal-audience'))window.TrainingGround?.complete(restored,'trainingAdvanced');
    if(['trainingStandard','trainingAdvanced'].includes(dlg?.scene) &&
        dlg.scene!==window.TrainingGround?.pending(restored))restored.dialogue=null;
    if(isCampaignScene(dlg?.scene) && flags.audienceComplete &&
        Number.isInteger(dlg.page) && dlg.page>=0) {
      const event=campaignEvent(dlg.scene);
      if(event && dlg.page<event.lines.length && CampaignStory.pending(restored,event.person)?.id===event.id)
        restored.dialogue={scene:dlg.scene,page:dlg.page};
    }
    if (isFrontScene(dlg?.scene) && flags.audienceComplete &&
        Number.isInteger(dlg.page) && dlg.page >= 0 && dlg.page < (sceneLines(restored, dlg.scene)?.length ?? 0)) {
      const event = dlg.scene.startsWith(frontPrefix)
        ? window.FrontStory?.get(dlg.scene.slice(frontPrefix.length))
        : null;
      const interruptedMilestone=event?.id==='observatory-report' &&
        frontEvent(restored,'lord')?.id===event.id;
      if (!event || interruptedMilestone ||
          (['water-return','g-departure'].includes(event.id)&&FrontStory.available(restored,event)&&!restored.frontStoryRead?.includes(event.id)) ||
          FrontStory.pending(restored,event.person)?.id===event.id) {
        restored.dialogue = { scene: dlg.scene, page: dlg.page };
      }
    }
    if(typeof raw.lastTrip==='string' && raw.lastTrip.length<=64)restored.lastTrip=raw.lastTrip;
    if(raw.masterNotes)restored.masterNotes=MasterNotes.restore(raw.masterNotes);
    if(raw.mira){const route=Mira.read(raw.mira,restored);if(route)restored.mira=route}
    if(!WhistleStory.restore(raw,restored))return null;
    return restored;
  }

  window.Story = Object.freeze({ setArt,setDungeonArt,pruneArt,difficulties: Object.freeze(difficulties), starters: Object.freeze(starters),
    arrivalText, starterBag, initialState, restore, current, advance, choose, objective, objectiveStep, guidance, enter, interact, marker, canExit, getDifficulty });
})();


window.StarCaveStory = (() => {
  'use strict';
  const canMark=(story,event)=>Boolean(story?.amaterasuLead) &&
    (event==='arrival' || event==='phase' ? story.starCaveWins?.includes(90) :
      event==='defeat' && story.starCaveCleared===true);
  const viewed=(story,event)=>story?.starCaveScenes?.includes(event)===true;

  function mark(story,event) {
    if(!canMark(story,event))return false;
    const viewed=story.starCaveScenes ??= [];
    if(!viewed.includes(event))viewed.push(event);
    return true;
  }

  function restore(raw,story) {
    if(!Array.isArray(raw?.starCaveScenes))return;
    for(const event of ['arrival','phase','defeat']){
      if(raw.starCaveScenes.includes(event))mark(story,event);
    }
  }

  return Object.freeze({mark,viewed,restore,beginReturn:story=>story?.starCaveCleared===true});
})();
