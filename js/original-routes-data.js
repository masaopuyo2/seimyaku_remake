// Built from the original game with r10qa/data/extract.cjs.
window.OriginalRoutesData = (() => {
  'use strict';
  const data = {
    dungeons:[
      {"id":0,"name":"苔灯りの坑道","desc":"苔の奥を灯す、町はずれの星脈。","theme":"moss","element":"leaf","floors":5,"level":1,"unlock":-1,"boss":42,"guardianHp":0,"rareEncounters":[],"levelSpan":2,"deep":false},
      {"id":1,"name":"水鏡の空洞","desc":"水面に空を映す青い地下湖。","theme":"water","element":"tide","floors":6,"level":2,"unlock":-1,"boss":29,"guardianHp":0,"rareEncounters":[],"levelSpan":2,"deep":false},
      {"id":2,"name":"熾火の裂け目","desc":"暗闇の割れ目を熱がゆらす。","theme":"ember","element":"ember","floors":8,"level":3,"unlock":0,"boss":65,"guardianHp":0,"rareEncounters":[],"levelSpan":2,"deep":false},
      {"id":3,"name":"ささやきの露洞","desc":"水滴の合間に誰かの声が混じる。","theme":"water","element":"tide","floors":8,"level":4,"unlock":0,"boss":78,"guardianHp":0,"rareEncounters":[],"levelSpan":2,"deep":false},
      {"id":4,"name":"鉄根の迷路","desc":"石を割る鉄の根が張り巡る。","theme":"quartz","element":"stone","floors":9,"level":5,"unlock":0,"boss":133,"guardianHp":0,"rareEncounters":[],"levelSpan":2,"deep":false},
      {"id":5,"name":"灰帆の隠れ道","desc":"薄灰の風に光る帆がひらめく。","theme":"sky","element":"volt","floors":10,"level":7,"unlock":1,"boss":97,"guardianHp":145,"rareEncounters":[],"levelSpan":2,"deep":false},
      {"id":6,"name":"夜玻璃洞","desc":"黒い硝子が足音を返す。","theme":"night","element":"shade","floors":11,"level":8,"unlock":1,"boss":85,"guardianHp":175,"rareEncounters":[],"levelSpan":2,"deep":false},
      {"id":7,"name":"鳴砂の回廊","desc":"黄金の砂が風で音を奏でる。","theme":"quartz","element":"stone","floors":12,"level":10,"unlock":2,"boss":112,"guardianHp":320,"rareEncounters":[],"levelSpan":3,"deep":false},
      {"id":8,"name":"雪羽の谷","desc":"雪と羽根が同じように舞う。","theme":"water","element":"tide","floors":13,"level":11,"unlock":2,"boss":153,"guardianHp":380,"rareEncounters":[],"levelSpan":3,"deep":false},
      {"id":9,"name":"金綿の祠","desc":"星の糸を巻く羊が行き交う。","theme":"sky","element":"dawn","floors":14,"level":12,"unlock":2,"boss":171,"guardianHp":450,"rareEncounters":[],"levelSpan":3,"deep":false},
      {"id":10,"name":"腐葉の庭","desc":"何層もの落ち葉の底で何かが息づく。","theme":"moss","element":"leaf","floors":15,"level":14,"unlock":3,"boss":189,"guardianHp":620,"rareEncounters":[],"levelSpan":3,"deep":false},
      {"id":11,"name":"星を割る断層","desc":"深い地響きが地層のひだを走る。","theme":"quartz","element":"stone","floors":16,"level":15,"unlock":3,"boss":203,"guardianHp":780,"rareEncounters":[],"levelSpan":3,"deep":false},
      {"id":12,"name":"月映しの沼","desc":"夜の水を渡るものだけが月を見上げる。","theme":"night","element":"shade","floors":18,"level":18,"unlock":4,"boss":222,"guardianHp":1000,"rareEncounters":[],"levelSpan":3,"deep":false},
      {"id":13,"name":"赤熱の鉱床","desc":"赤く光る岩肌が呼吸する。","theme":"ember","element":"ember","floors":20,"level":20,"unlock":4,"boss":248,"guardianHp":1250,"rareEncounters":[],"levelSpan":4,"deep":false},
      {"id":14,"name":"影爪の穴","desc":"光を避ける足跡が何重にも重なる。","theme":"night","element":"shade","floors":22,"level":22,"unlock":5,"boss":266,"guardianHp":1800,"rareEncounters":[],"levelSpan":4,"deep":false},
      {"id":15,"name":"凍れる海底","desc":"凍結した潮流が柱を組む。","theme":"water","element":"tide","floors":24,"level":24,"unlock":5,"boss":284,"guardianHp":2000,"rareEncounters":[],"levelSpan":4,"deep":false},
      {"id":16,"name":"紫電の裂孔","desc":"紫の雷が深層の岩を貫く。","theme":"night","element":"volt","floors":26,"level":27,"unlock":6,"boss":308,"guardianHp":2450,"rareEncounters":[],"levelSpan":4,"deep":false},
      {"id":17,"name":"雷綿の高塔","desc":"雷雲の中で綿の明かりがともる。","theme":"sky","element":"volt","floors":28,"level":29,"unlock":6,"boss":321,"guardianHp":2700,"rareEncounters":[],"levelSpan":4,"deep":false},
      {"id":18,"name":"月蝕の翼廊","desc":"翼の影が月明かりの下を横切る。","theme":"night","element":"shade","floors":30,"level":31,"unlock":6,"boss":352,"guardianHp":3000,"rareEncounters":[],"levelSpan":5,"deep":false},
      {"id":19,"name":"星脈の天測台","desc":"すべての星脈が収束する観測台。","theme":"sky","element":"dawn","floors":32,"level":34,"unlock":7,"boss":375,"guardianHp":3600,"rareEncounters":[],"levelSpan":5,"deep":false}
    ],
    arena:[
      {"title":"灯りの試練","fee":0,"level":4,"waves":[[5,9],[7,8],[6,11,13]]},
      {"title":"渡り手の試練","fee":100,"level":7,"waves":[[30,41],[65,37],[42,55]]},
      {"title":"晶術の試練","fee":500,"level":10,"waves":[[78,80],[85,99],[97,71]]},
      {"title":"地響きの試練","fee":1000,"level":14,"waves":[[112,117],[133,143],[170,152]]},
      {"title":"星脈の試練","fee":2500,"level":18,"waves":[[171,185],[189,192],[203]]},
      {"title":"深明の試練","fee":5000,"level":23,"waves":[[222,237],[248],[266,271]]},
      {"title":"天蓋の試練","fee":10000,"level":29,"waves":[[284],[308],[321,337]]},
      {"title":"星継ぎの試練","fee":20000,"level":36,"waves":[[473],[415,441],[548]],"firstAttemptStats":[{"hp":1.1},{"hp":1.2,"atk":1.1,"wis":1.1},{"hp":1.2,"atk":1.1,"wis":1.1}]}
    ],
    arenaPermits:["permit","permitF","permitE","permitD","permitC","permitB","permitA","permitS"],
    ranks:["G","F","E","D","C","B","A","S","SS","★"],
    trainingUnlock:5,
    trainingName:"星脈の修練場",
    forgeUnlock:7,
    seedIds:["statSeed0","statSeed1","statSeed2","statSeed3","statSeed4","statSeed5"],
    localScouts:{"323":{"dungeon":13,"fromFloor":4},"357":{"dungeon":12,"fromFloor":10}},
    frontHabitats:[
      [3,["fox","seed","mush"],["seed","beetle","mush"]],
      [4,["bird","snail","fish"],["snail","crab","fish"]],
      [5,["fox","dragon","golem"],["dragon","ifrit","bat"]],
      [5,["bird","ghost","snail"],["ghost","fish","eye"]],
      [5,["beetle","seed","mush"],["beetle","golem","crab"]],
      [6,["bird","bat","ram"],["bat","angel","eye"]],
      [6,["cat","bat","ghost"],["cat","devil","ghost"]],
      [7,["ram","fox","golem"],["golem","dragon","ifrit"]],
      [8,["bird","fish","snail"],["bird","crab","angel"]],
      [8,["ram","seed","fox"],["ram","eye","angel"]],
      [9,["seed","mush","beetle"],["mush","cat","ghost"]],
      [9,["golem","dragon","bat"],["golem","ifrit","devil"]],
      [10,["snail","mush","seed"],["snail","ghost","eye"]],
      [11,["golem","beetle","ifrit"],["dragon","crab","ifrit"]],
      [12,["fox","cat","bat"],["cat","ghost","devil"]],
      [13,["bird","fish","crab"],["fish","ram","angel"]],
      [14,["bat","crab","golem"],["beetle","eye","ifrit"]],
      [15,["ram","bird","seed"],["ram","angel","fox"]],
      [16,["bat","cat","ghost"],["cat","devil","dragon"]],
      [17,["eye","ram","snail"],["eye","fish","mush"]]
    ],
    firstWildPool:[4,5,6,7,8,9,10,11,12,13,14,15,16,18,19,20,21,22,23,24,25,26,27,28,30,31,32,33,35,36,37,38,39,40,41,43,44,45,46,47,48,49,50,52,53,54,55,56,57,58,59,63,64,66,67,69,70,71,72,73,74,75,76,77,79,80,557,558,559,560,561,562,563,565,566,567,568,569,667,668,669,670,671,673,723,724,725,726,727,729],
    normalPools:[
      [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,30,31,32,33,34,35,36,37,38,39,40,41,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,63,64,66,67,68,69,70,71,72,73,74,75,76,77,79,80,84,91,98,556,557,558,559,560,561,562,563,564,565,566,567,568,569,667,668,669,670,671,672,673,723,724,725,726,727,728,729],
      [60,61,62,81,82,83,86,87,88,89,90,92,93,94,95,96,99,100,101,102,103,104,105,106,107,108,109,110,111,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,154,155,156,157,158,159,160,247,260,570,571,572,573,574,575,576,577,578,579,580,581,582,583,674,675,676,677,678,679,680,730,731,732,733,734,735,736],
      [161,162,163,164,165,166,167,168,169,170,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,190,191,192,193,194,195,196,197,198,199,200,201,202,204,205,206,207,208,209,210,211,212,213,214,215,216,217,218,219,220,221,223,224,225,226,227,228,229,231,232,233,234,235,236,237,238,239,240,273,584,585,586,587,588,589,590,591,592,593,594,595,596,597,681,682,683,684,685,686,687,737,738,739,740,741,742,743],
      [134,135,230,241,242,243,244,245,246,249,250,251,252,253,254,255,256,257,258,259,261,262,263,264,265,267,268,269,270,271,272,274,275,276,277,278,279,280,281,282,283,285,286,287,288,289,290,291,292,293,294,295,296,297,298,299,300,301,302,303,304,305,306,307,309,310,311,312,313,314,315,598,599,600,601,602,603,604,605,606,607,608,609,610,611,688,689,690,691,692,693,694,744,745,746,747,748,749,750],
      [316,317,318,319,320,322,323,324,325,326,327,328,329,330,331,332,333,334,335,336,337,338,339,340,341,342,343,344,345,346,347,348,349,350,351,353,354,355,356,357,358,359,360,361,362,363,364,365,366,367,368,369,370,371,372,373,374,376,377,378,379,380,381,382,383,384,385,612,613,614,615,616,617,618,619,620,621,622,623,624,625,695,696,697,698,699,700,701,751,752,753,754,755,756,757],
      [386,387,388,389,390,391,392,393,394,395,396,397,398,399,400,401,402,403,404,405,406,408,409,410,411,412,413,414,415,416,417,418,419,420,421,422,423,424,425,426,427,428,429,430,431,432,434,435,436,437,438,439,440,441,442,443,444,445,446,447,448,449,450,626,627,628,629,630,631,632,633,634,635,636,637,638,639,702,703,704,705,706,707,708,758,759,760,761,762,763,764],
      [451,452,453,454,455,456,458,459,460,461,462,463,464,465,466,467,468,469,470,471,472,474,475,476,477,478,479,480,481,482,483,484,485,486,487,488,489,490,491,492,493,495,496,497,498,499,500,501,502,503,504,505,640,641,642,643,644,645,646,647,648,649,650,651,652,653,709,710,711,712,713,714,715,765,766,767,768,769,770,771],
      [506,507,508,509,510,511,512,513,514,516,517,518,519,520,521,522,523,524,525,526,527,528,529,530,531,532,533,534,535,536,537,538,539,540,541,542,543,544,545,546,547,549,550,551,654,655,656,657,658,659,660,661,662,663,664,665,666,716,717,718,719,720,721,722,772,773,774,775,776,777,803,804,805,806,807],
      [781,783,784,785,786,787,788,789,790,791,792,793,794,795,796,797,798,799,810,811,812,813,814,815,816,817,818,819,820,821,822,835,836,837,838],
      [782,800,801,802,823,824,825,826,827,828,829,830,831,832,833,834,839,840]
    ],
    arenaPools:[
      [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,84,91,98,556,557,558,559,560,561,562,563,564,565,566,567,568,569,667,668,669,670,671,672,673,723,724,725,726,727,728,729],
      [60,61,62,81,82,83,85,86,87,88,89,90,92,93,94,95,96,97,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,247,260,570,571,572,573,574,575,576,577,578,579,580,581,582,583,674,675,676,677,678,679,680,730,731,732,733,734,735,736],
      [161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,210,211,212,213,214,215,216,217,218,219,220,221,222,223,224,225,226,227,228,229,231,232,233,234,235,236,237,238,239,240,273,584,585,586,587,588,589,590,591,592,593,594,595,596,597,681,682,683,684,685,686,687,737,738,739,740,741,742,743],
      [134,135,230,241,242,243,244,245,246,248,249,250,251,252,253,254,255,256,257,258,259,261,262,263,264,265,266,267,268,269,270,271,272,274,275,276,277,278,279,280,281,282,283,284,285,286,287,288,289,290,291,292,293,294,295,296,297,298,299,300,301,302,303,304,305,306,307,308,309,310,311,312,313,314,315,598,599,600,601,602,603,604,605,606,607,608,609,610,611,688,689,690,691,692,693,694,744,745,746,747,748,749,750],
      [316,317,318,319,320,321,322,323,324,325,326,327,328,329,330,331,332,333,334,335,336,337,338,339,340,341,342,343,344,345,346,347,348,349,350,351,352,353,354,355,356,357,358,359,360,361,362,363,364,365,366,367,368,369,370,371,372,373,374,375,376,377,378,379,380,381,382,383,384,385,612,613,614,615,616,617,618,619,620,621,622,623,624,625,695,696,697,698,699,700,701,751,752,753,754,755,756,757],
      [386,387,388,389,390,391,392,393,394,395,396,397,398,399,400,401,402,403,404,405,406,407,408,409,410,411,412,413,414,415,416,417,418,419,420,421,422,423,424,425,426,427,428,429,430,431,432,433,434,435,436,437,438,439,440,441,442,443,444,445,446,447,448,449,450,626,627,628,629,630,631,632,633,634,635,636,637,638,639,702,703,704,705,706,707,708,758,759,760,761,762,763,764],
      [451,452,453,454,455,456,457,458,459,460,461,462,463,464,465,466,467,468,469,470,471,472,473,474,475,476,477,478,479,480,481,482,483,484,485,486,487,488,489,490,491,492,493,494,495,496,497,498,499,500,501,502,503,504,505,640,641,642,643,644,645,646,647,648,649,650,651,652,653,709,710,711,712,713,714,715,765,766,767,768,769,770,771],
      [506,507,508,509,510,511,512,513,514,515,516,517,518,519,520,521,522,523,524,525,526,527,528,529,530,531,532,533,534,535,536,537,538,539,540,541,542,543,544,545,546,547,548,549,550,551,552,553,554,555,654,655,656,657,658,659,660,661,662,663,664,665,666,716,717,718,719,720,721,722,772,773,774,775,776,777,803,804,805,806,807],
      [781,783,784,785,786,787,788,789,790,791,792,793,794,795,796,797,798,799,810,811,812,813,814,815,816,817,818,819,820,821,822,835,836,837,838,848,849,850],
      [782,800,801,802,823,824,825,826,827,828,829,830,831,832,833,834,839,840,851,854,855,856,857]
    ],
    enemyHpScale:[1,1,1.15,1.25,1.4,1.55,1.7,1.85],
    guardians:[
      {"species":42,"name":"苔角のユラネ","rank":0,"size":2,"firstItems":{"return":1,"salve":2},"rematchItems":{"return":1},"mirrorChance":0},
      {"species":29,"name":"泉守るナナク","rank":0,"size":2,"firstItems":{"return":1,"salve":2},"rematchItems":{"return":1},"mirrorChance":0},
      {"species":65,"name":"朱冠竜アグリア","rank":0,"size":2,"firstItems":{"return":1,"salve":2},"rematchItems":{"return":1},"mirrorChance":0},
      {"species":78,"name":"青環のルーシェ","rank":0,"size":2,"firstItems":{"return":1,"salve":2},"rematchItems":{"return":1},"mirrorChance":0},
      {"species":133,"name":"燈甲冑イグノ","rank":1,"size":2,"firstItems":{"return":1,"elixir":2},"rematchItems":{"return":1},"mirrorChance":0},
      {"species":97,"name":"暁翼ビビトラ","rank":1,"size":2,"firstItems":{"return":1,"elixir":2},"rematchItems":{"return":1},"mirrorChance":0},
      {"species":85,"name":"夜玻璃シェリオ","rank":1,"size":2,"firstItems":{"return":1,"elixir":2},"rematchItems":{"return":1},"mirrorChance":0},
      {"species":112,"name":"鳴砂グランネ","rank":1,"size":2,"firstItems":{"return":1,"elixir":2},"rematchItems":{"return":1},"mirrorChance":0},
      {"species":153,"name":"雪羽のヴェトラ","rank":1,"size":2,"firstItems":{"return":1,"elixir":2},"rematchItems":{"return":1},"mirrorChance":0.015},
      {"species":171,"name":"金羊オルロン","rank":2,"size":2,"firstItems":{"return":1,"elixir":2},"rematchItems":{"return":1},"mirrorChance":0.015},
      {"species":189,"name":"腐葉王メルトラ","rank":2,"size":2,"firstItems":{"return":1,"elixir":2},"rematchItems":{"return":1},"mirrorChance":0.015},
      {"species":203,"name":"断層王グラネス","rank":2,"size":3,"firstItems":{"return":1,"elixir":2},"rematchItems":{"return":1},"mirrorChance":0.015},
      {"species":222,"name":"月鏡のユラネ","rank":2,"size":2,"firstItems":{"return":1,"elixir":2},"rematchItems":{"return":1},"mirrorChance":0.015},
      {"species":248,"name":"燼熱グランネ","rank":3,"size":3,"firstItems":{"return":1,"elixir":2},"rematchItems":{"return":1},"mirrorChance":0.015},
      {"species":266,"name":"黒爪ゼクラム","rank":3,"size":2,"firstItems":{"return":1,"elixir":2,"mirror":1},"rematchItems":{"return":1},"mirrorChance":0.015},
      {"species":284,"name":"氷海獣オルナク","rank":3,"size":3,"firstItems":{"return":1,"elixir":2},"rematchItems":{"return":1},"mirrorChance":0.015},
      {"species":308,"name":"紫脈グランネル","rank":3,"size":3,"firstItems":{"return":1,"elixir":2},"rematchItems":{"return":1},"mirrorChance":0.015},
      {"species":321,"name":"雷綿卿リーヴァ","rank":4,"size":2,"firstItems":{"return":1,"elixir":2},"rematchItems":{"return":1},"mirrorChance":0.015},
      {"species":352,"name":"月翳ビビラス","rank":4,"size":2,"firstItems":{"return":1,"elixir":2},"rematchItems":{"return":1},"mirrorChance":0.015},
      {"species":375,"name":"天測者ネブラ","rank":4,"size":2,"firstItems":{"return":1,"elixir":2},"rematchItems":{"return":1},"mirrorChance":0.015}
    ],
    arenaRewards:[
      {"firstItems":{"permit":1},"rematchItems":{},"firstMessages":["初優勝","配合の工房が解禁"],"seedChance":[0.05,0.08,0.11]},
      {"firstItems":{"permitF":1},"rematchItems":{"steak":1,"salve":2},"firstMessages":["初優勝"],"seedChance":[0.07,0.1,0.13]},
      {"firstItems":{"permitE":1},"rematchItems":{"steak":2,"salve":2},"firstMessages":["初優勝"],"seedChance":[0.09,0.12,0.15]},
      {"firstItems":{"permitD":1},"rematchItems":{"steak":2,"elixir":2},"firstMessages":["初優勝"],"seedChance":[0.11,0.14,0.16999999999999998]},
      {"firstItems":{"permitC":1},"rematchItems":{"prime":3,"elixir":2},"firstMessages":["初優勝"],"seedChance":[0.13,0.16,0.19]},
      {"firstItems":{"permitB":1},"rematchItems":{"prime":3,"elixir":3},"firstMessages":["初優勝","星脈の修練場が解禁"],"seedChance":[0.15000000000000002,0.18000000000000002,0.21000000000000002]},
      {"firstItems":{"permitA":1},"rematchItems":{"prime":4,"elixir":3},"firstMessages":["初優勝"],"seedChance":[0.16999999999999998,0.19999999999999998,0.22999999999999998]},
      {"firstItems":{"permitS":1},"rematchItems":{"prime":4,"elixir":3},"firstMessages":["初優勝","星明の鍛冶場が解禁"],"seedChance":[0.19,0.22,0.25]}
    ]
  };
  const { SPECIES, FIRST_R23_SPECIES } = window.BattleData;
  const { arena, ranks, dungeons, normalPools, arenaPools, frontHabitats, firstWildPool, localScouts } = data;
  const ordinaryRankCap = ranks.indexOf('A');
  const additionalScouts=ranks.map((_,rank)=>Object.values(SPECIES).filter(def=>
    def.id>=FIRST_R23_SPECIES && def.rank===rank && def.rank<=ordinaryRankCap && def.size<=3 &&
    def.scout && !def.boss && !def.rewardOnly && !def.trainingOnly && !def.specialOnly
  ));
  const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
  const pick = (rows,random) => rows[Math.floor(random()*rows.length)];

  function freeze(value) {
    Object.values(value).filter(child => child && typeof child==='object').forEach(freeze);
    return Object.freeze(value);
  }

  function floorLevel(dungeon, number) {
    return dungeon.level + Math.floor(dungeon.levelSpan*Math.max(0,number-1)/Math.max(1,dungeon.floors-1));
  }

  function scoutHabitatMatches(species, dungeon, floor) {
    const location=localScouts[species];
    return !location || (location.dungeon===dungeon.id && floor>=location.fromFloor);
  }

  function wildProfile(dungeon, number, nest=false, expanded=true) {
    const rank=clamp(Math.floor(dungeon.id/4)+Number(nest),0,arena.length-1);
    const level=floorLevel(dungeon,number);
    const weights=ranks.map((_,i) => i===rank ? 9 : i===rank-1 ? 3 : i<arena.length && i===rank+1 && level>14 ? .9 : 0);
    const [deep,shallowForms,deepForms]=frontHabitats[dungeon.id];
    const forms=number<deep ? shallowForms : deepForms;
    const maxSize=dungeon.id<2&&!nest ? 1 : 3;
    const allows=id => {
      const def=SPECIES[id];
      return (nest || def.rank<=ordinaryRankCap) && weights[def.rank]>0 &&
        def.size<=maxSize && forms.includes(def.form);
    };
    const species=normalPools.map(pool=>pool.filter(allows));
    if(expanded && dungeon.unlock>=1)additionalScouts.forEach((rows,index)=>{
      if(weights[index]<=0)return;
      for(const def of rows) {
        if(def.size<=maxSize && (forms.includes(def.form) || def.element===dungeon.element))species[index].push(def.id);
      }
    });
    const firstWild=firstWildPool.filter(allows);
    const localLead=Number(Object.keys(localScouts).find(id=>scoutHabitatMatches(id,dungeon,number)&&allows(id)))||null;
    return {weights,species,firstWild,localLead,level};
  }

  function weighted(rows, measure, random) {
    const weights=rows.map(measure);
    const sum=weights.reduce((total,weight)=>total+weight,0);
    if(!sum)return undefined;
    let roll=random()*sum;
    return rows.find((_,i)=>(roll-=weights[i])<0) ?? rows.at(-1);
  }

  function pack(weights, pools, level, count, scale, random, element, lead) {
    const found=[];
    let open=3;
    for(let i=0;i<count && open>0;i++){
      const options=pools.map(pool=>pool.filter(id=>SPECIES[id].size<=open));
      const forced=i===0 ? lead : null;
      const rank=forced ? SPECIES[forced].rank : weighted(ranks.map((_,n)=>n),n=>options[n].length?weights[n]:0,random);
      if(rank===undefined)break;
      const id=forced ?? weighted(options[rank],choice=>(element===SPECIES[choice].element?2.25:1)*
        (found.some(enemy=>enemy.species===choice)?.24:1),random);
      open-=SPECIES[id].size;
      found.push({species:id,lv:clamp(level+Math.floor(random()*3)-1,1,99),scale});
    }
    return found;
  }

  function wildEnemies(dungeon, floor, nest, fights, livingCount, random) {
    const {weights,species,firstWild,localLead,level}=wildProfile(dungeon,floor,nest);
    const id=dungeon.id, early=id<2;
    const count=early ? 1+Number(livingCount>1&&fights>0&&random()<.26+floor*.07) :
      1+Number(random()<.54+id*.014)+Number(id>7&&random()<.30);
    const starter=early&&!nest&&fights===0 ? pick(firstWild,random) : null;
    const lead=localLead&&random()<.16 ? localLead : null;
    return starter ? [{species:starter,lv:level,scale:.58}] :
      pack(weights,species,level+Number(nest)*2,count,early?.68:.94+id*.003,random,dungeon.element,lead);
  }

  function guardian(dungeon) {
    const {id,boss,guardianHp,floors}=dungeon;
    return {species:boss,lv:Math.min(99,floorLevel(dungeon,floors)+(id<2?1:3)),
      scale:id===0?.78:id===1?.90:id<4?1.02:1.12+id*.009,hpFloor:guardianHp,mpMultiplier:2};
  }

  function fillArenaTeam(team, weights, level, scale, random) {
    const anchors=team.map(enemy=>enemy.species);
    const element=SPECIES[anchors[0]]?.element;
    const additions=EnemyFormation.build(arenaPools.flat(),random,{anchors,rankWeights:weights,element})
      .slice(anchors.length)
      .map(species=>({species,lv:clamp(level+Math.floor(random()*3)-1,1,99),scale}));
    return [...team,...additions];
  }

  function arenaEnemies(rank, wave, attempt, random) {
    const trial=arena[rank];
    const lv=trial.level+(wave-1)*(rank<=2?1:2);
    const scale=(rank===0?.75:.86+rank*.020)+wave*.012+(attempt>1?.065:0);
    const center=Math.max(0,rank-1);
    const weights=ranks.map((_,i)=> i===center?9:i===center-1?3:i===center+1?2:0);
    if(attempt===1){
      const statMultipliers=trial.firstAttemptStats?.[wave-1];
      const team=trial.waves[wave-1].map(species=>({species,lv,scale,statMultipliers}));
      return rank===0 ? team : fillArenaTeam(team,weights,lv-1,scale,random);
    }
    return rank===0 ? pack(weights,arenaPools,lv+1,wave===3?3:2,scale,random) :
      fillArenaTeam([],weights,lv+1,scale,random);
  }

  freeze(data);
  return Object.freeze({...data,routes:dungeons,floorLevel,wildProfile,wildEnemies,scoutHabitatMatches,guardian,arenaEnemies});
})();
