// Drawing profiles for the nine early and middle routes. Each sprite is
// authored at native resolution. A period is transparent.
(() => {
  'use strict';

  function sprite(colors, pattern) {
    const rows = pattern.trim().split(/\s+/);
    const width = Math.max(...rows.map(row => row.length));
    return {colors,rows:rows.map(row => row.padEnd(width,'.'))};
  }

  function profile(style, tiles, props) {
    return {...style,tiles:Object.fromEntries(Object.entries(tiles).map(([id,draw]) => [id,p => draw(p,style)])),props};
  }

  const lakeStone = {o:'#152a3b',d:'#234354',m:'#33586a',h:'#527e8a',a:'#73a8af',s:'#afd3cc',b:'#345c60'};
  const lakeLight = {o:'#142b39',d:'#294758',m:'#537681',h:'#9aabb2',a:'#b7b87d',s:'#f4dc99'};
  const mirror = profile({
    family:'地下湖',motif:'水鏡の石棚と青い反射',floor:['#203b50','#315066','#3b6175','#5e8794'],
    wall:['#142c3c','#234252','#365a68','#537884'],wet:['#162d46','#233e59','#315372','#638ca0'],
    accent:'#a0bdc5',light:'#7bb7c8'
  },{
    floor({n,box,line}, {floor:[d,,m,h]}) {
      const y = 2+(n%4);
      box(m,0,y,13,3);box(d,2,y+3,13);
      box(h,2,y,6);line(m,0,y+8,15,y+8);
      box(d,8,y+9,8);box(h,10,y+8,3);
      if(n%5===0){line(h,5,y+1,10,y+1);box(m,6,15,6);}
    },
    grass({n,box,line}, {floor:[d,b,m,h]}) {
      const y=4+(n%6);
      box(d,2,y+2,11,4);box(b,1,y,13,4);box(m,3,y,9,3);
      line(h,4,y+1,9,y+1);box(h,11,y+6,3);
    },
    wall({tx,ty,n,box,line,poly,edge}, {wall:[d,b,m,h]}) {
      const cut = (tx*5 + ty*3)%9+3;
      poly(m,[[0,1],[8,0],[15,2],[15,5],[cut,7],[0,6]]);
      poly(b,[[0,6],[cut,7],[15,5],[15,12],[6,14],[0,13]]);
      line(h,0,1,8,0);line(h,8,0,15,2);
      line(d,0,6,cut,7);line(d,cut,7,15,5);
      box(m,n%6+2,10,8);box(h,n%6+3,11,4);
      if(edge.s){box(d,0,13,16,3);line(m,1,13,14,13);}
    },
    water({n,tx,box,line}, {wet:[d,b,m,h]}) {
      const y=3+(n%5);
      box(d,0,1+(tx%3),16,2);box(m,1,y,14,2);
      line(h,3,y,9+(n%6),y);box(b,5,y+1,3);
      box(m,4,y+6,11);box(h,8,y+6,4);box(d,2,y+8,14);
    }
  },{
    T:sprite(lakeStone,`
      ....o...o.... ...obo.obo... ...oboaobo... .o.oboaoboo.. .oboboaabobo. .obbbbaabbbo.
      ..obbbaabbbo. ..obbbbbaboo. ...obbdabdo.. ....obbbdo... ..obbbbddo... .obddbbddoo..
      ..oddddddo... ....oooo.....`),
    O:sprite(lakeStone,`
      .......ooooo... ....ooommmhooo. ..oommhahhmmdo. .ommhhmmhhmddo. .ommmmddmmmddo.
      .odmmhhhhmdddo. .odmhdmmddmddo. ..ommddmmdddo.. ..oomdddddoo... ....oooooo.....`),
    C:sprite(lakeStone,`
      .........o.... ........oha... .......ohaso.. .....oohaaho.. ....ohhaahdo.. ..ooahshaddo..
      .omhaahmddo... .ohhahmdodoo.. ..ohhddohamo.. ..omodohaddo.. ...omdohaodo.. ...oododdoo...
      ....oodooo....`),
    F:sprite(lakeLight,`
      ......oo...... .....oaao..... ....oaasso.... ...oahsaaao... ...ommhaaao... ..ooommmmmoo..
      ..ohhhhmdddo.. ...oohhmddo... .....ohddo.... .....ohddo.... .....ohddo.... ....ohmddo....
      ...ohmmdddo... ...oddddddo... ....oooooo....`)
  });

  const cinderStone = {o:'#211e2a',d:'#3e2c2c',m:'#614035',h:'#89604a',a:'#cf6741',s:'#ffbc72',b:'#4d3b47'};
  const cinderFlame = {o:'#2d2329',d:'#533331',m:'#7d4b3a',h:'#ad764d',a:'#ef7b48',s:'#ffdc86',b:'#bb4537'};
  const ember = profile({
    family:'火山の裂け目',motif:'焦げた熔岩殻と赤熱する筋',floor:['#2b242c','#46333a','#58413e','#815342'],
    wall:['#221e29','#362a32','#50373a','#785047'],wet:['#522937','#8c3939','#b65038','#dc8248'],
    accent:'#e69c57',light:'#e67140'
  },{
    floor({n,box,px,line,poly}, {floor:[d,b,m,h],accent}) {
      const k = n%4;
      poly(m,[[0,0],[10,0],[15,5],[9,9],[2,7],[0,4]]);
      line(d,0,7,4,10);line(d,4,10,9,9);line(d,9,9,15,14-k);
      line(h,3,1,9,1);line(h,10,1,14,5);
      poly(b,[[0,10],[5,12],[12,11],[15,15],[0,15]]);
      box(h,2+k,13,2);
      if(n%6===0){box(h,9,10,3);px(accent,11,10);}
    },
    grass({n,box,line}, {floor:[d,b,m,h]}) {
      for(let i=0;i<5;i++){
        const x=(n+i*7)%15,y=2+(Math.floor(n/(7+i))+i*3)%12;
        line(d,x,y,x+2,y+1);box(i%2?h:m,x,y,2);
      }
    },
    wall({n,edge,box,line,poly}, {wall:[d,b,m,h],floor,accent}) {
      const k=5+n%6;
      poly(m,[[0,1],[k,0],[15,4],[11,10],[0,7]]);line(h,1,1,k,0);line(h,k+1,1,14,4);
      poly(b,[[0,8],[11,11],[15,8],[15,15],[0,15]]);
      line(d,0,8,11,11);line(d,11,11,15,8);line(d,11,11,10,15);
      if(n%3===0){line(floor[3],1,9,8,11);if(n%8===0)box(accent,4,10,2);}
      if(edge.s){box(d,0,14,16,2);box(m,2,13,7);}
    },
    water({n,box,line,poly}, {wet:[d,,m,h],accent}) {
      const k=n%6+3;
      poly(m,[[0,2],[k,1],[15,5],[15,11],[k,14],[0,10]]);
      line(h,0,8,k,5);line(h,k,5,15,8);line(accent,k-2,5,k+3,6);
      line(d,0,1,k,0);line(d,11,13,15,12);box(h,2,11,5);
    }
  },{
    T:sprite(cinderStone,`
      ....o.......... ....oo.....o... ...oboo....oo.. ...obdo...ohdo. ...obdo..ohddo.
      .ooobdo.ohddo.. odhbdooohddo... .oddhhmdddo.... ..oohmdddoo.... ....omddo...... 
      ....omddo...... ...omddbo...... .ooddmdbboo.... .oddddddddo.... ..oooooooo.....`),
    O:sprite(cinderStone,`
      ...oooooo.... ..omhmmdooo.. .omhhmddmbdo. .ommmodmmbdo. .ommoaoddddo. .odoadmmdddo.
      .oddoddmdddo. ..ommmddddo.. ...ooooooo...`),
    C:sprite(cinderFlame,`
      .o......o..... .obo...oao.... .obao..oaso... .obaso.oaaso.. .oaaao.oaaho.. .oaaahoaahdo..
      ..oaaaoahmdo.. ...oahhaddoo.. .oodahdamdooo. odmahhmaadddo. ..oddddddooo.. ....ooooo.....`),
    F:sprite(cinderFlame,`
      ....a....b.... ...a.a........ ......s..a.... .....asa...... ....assab..... ...baasabb....
      .oooohhaoooo.. .omhhmmhhmdo.. .odmmddmmddo.. ..odmmdddbo... ..oamddmdbo... ..obmmdddbo...
      .ommmmmdddo... .oddddddddo... ..oooooooo....`)
  });

  const dewStone = {o:'#153638',d:'#29514f',m:'#3d7270',h:'#669a85',a:'#8bbaa6',s:'#c3e2c0',b:'#496d61'};
  const dewGlass = {o:'#143c43',d:'#205a63',m:'#347680',h:'#52a49e',a:'#8fd1b7',s:'#d0f0cf',b:'#698c70'};
  const dew = profile({
    family:'露の洞窟',motif:'石灰棚と翡翠色のしずく',floor:['#294445','#365b56','#48706a','#649086'],
    wall:['#203d42','#325657','#46706c','#648c82'],wet:['#21444b','#2d6265','#3f7777','#6d9d93'],
    accent:'#9bc2ab',light:'#73bba7'
  },{
    floor({n,box,px,line,poly}, {floor:[d,b,m,h]}) {
      const u = 3+(n%6),v=4+((n>>>7)%6);
      poly(m,[[0,v],[u,v-2],[u+4,v-2],[15,v+1],[12,v+4],[u-1,v+4]]);
      line(d,0,v+1,u-1,v+4);line(d,u-1,v+4,12,v+4);
      box(h,u,v-1,4);px(h,u+2,v+1);box(b,u+6,v+1,3);
      box(m,11,2,3);px(h,13,1);box(d,3,12,4);box(m,4,12,2);
    },
    grass({n,box,px,line}, {floor:[d,,m,h],accent}) {
      const x=5+n%7;
      box(d,x-3,11,7,2);
      line(m,x,11,x,4);line(h,x,9,x-3,5);line(m,x,9,x+3,7);
      box(h,x-4,5,2);px(accent,x-3,6);box(h,x+1,6,3);
    },
    wall({n,edge,box,line,poly}, {wall:[d,b,m,h],floor}) {
      poly(m,[[0,0],[15,0],[15,5],[11,5],[9,9],[7,6],[4,5],[0,7]]);
      line(h,0,1,15,1);box(h,2,4,5);box(d,3,6,1,5);
      box(m,6,8,1,5);line(h,9,5,9,9);
      box(h,13,4,1,4+(n%3));box(m,13,10,1,3);
      if(n%3===0)box(floor[3],5,10,1,2);
      if(edge.s){box(d,0,15,16);box(m,2,14,6);}
    },
    water({n,box,line,px}, {wet:[d,,m,h]}) {
      const x=5+n%6,y=5+((n>>>11)%5);
      box(m,x-4,y,9,4);line(h,x-2,y,x+2,y);line(h,x-4,y+1,x-4,y+2);
      line(d,x-2,y+3,x+2,y+3);line(d,x+4,y+1,x+4,y+3);
      px(h,x,y+1);box(m,1,y+6,9);px(h,11,y+6);
    }
  },{
    T:sprite(dewGlass,`
      .......oo...... .......oao..... ....oo.oaao.... ...ohaooaho.... ..ohaahohado...
      .ohhahhohdodo.. .odhdoodhdodo.. ..oddoohdodo... ...o.doohd.do.. .....a.ohd.a...
      .......omdo.... .......omdo.... ....odomddoo... ...ommmdddo.... ....oooooo.....`),
    O:sprite(dewStone,`
      ......ooo...... .....ohhdo..... .....ohmdo..... ....ohhmddoo... ...ohhmddmdo...
      ..omhmddmddo... .ommdddmmdddo.. .omhmmddddddo.. ..oddddddddo... ....oooooo.....`),
    C:sprite(dewGlass,`
      ........o..... .......oho.... .......ohdo... ......ohado... ......ohaado..
      .....ohhasdo.. ....ohahsddo.. ....oaahhddo.. ....ohhdddoo.. .....omdddo...
      ..o..odddo.o.. .ohdo.ooo.ohdo .odddooooomdoo ..oodddddddoo. ....ooooooo...`),
    F:sprite(dewGlass,`
      ......oo..... .....ohdo.... ....ohddo.... ...ohdddo.... ...ohhddo.... ....omdoo....
      ....oaado.... ...oaasado... ...oaahado... ....ohddo.... ....ohddo.... ....omddo....
      ...ommdddo... ...odddddo... ....ooooo....`)
  });

  const ironBark = {o:'#202b31',d:'#3c4c4b',m:'#5b6860',h:'#7f7968',a:'#ac8b6e',s:'#ceae7d',b:'#725949'};
  const ironOre = {o:'#222c36',d:'#37464d',m:'#526067',h:'#737f79',a:'#8d755f',s:'#beb096',b:'#9a6d54'};
  const iron = profile({
    family:'鉄根の岩窟',motif:'灰鉄色の地層と張り巡る根',floor:['#313f44','#47575a','#556662','#738079'],
    wall:['#28353f','#3b4c50','#526162','#69746e'],wet:['#2b3d40','#455b58','#536b60','#77857a'],
    accent:'#9f7f65',light:'#b39370'
  },{
    floor({n,box,line,poly}, {floor:[d,b,m,h],accent}) {
      const r=n%5;
      poly(m,[[0,2],[5,0],[12,2],[15,6],[11,11],[4,10],[0,8]]);
      poly(b,[[0,10],[4,11],[10,11],[15,8],[15,15],[0,15]]);
      line(d,0,9-r,6,8);line(d,6,8,12,5);line(d,12,5,15,5);
      line(h,1,8-r,5,7);line(h,12,4,15,4);box(h,4,13,4);
      if(n%5===0)line(accent,5,8,8,6);
    },
    grass({n,box,px,line}, {floor:[d,,m,h],accent}) {
      const x=6+n%4;
      line(d,0,14,x,9);line(d,x,9,13,10);line(d,x,9,x+1,3);line(d,x+1,3,x+5,1);
      line(h,1,13,x,8);line(m,x,8,13,9);line(h,x+1,7,x+1,3);
      if(n%3===0)px(accent,x+5,1);
    },
    wall({n,edge,box,line,poly}, {wall:[d,b,m,h],accent}) {
      poly(m,[[0,0],[5,0],[10,5],[15,2],[15,11],[10,12],[5,11],[0,14]]);
      line(h,0,0,5,0);line(h,5,0,10,4);line(h,10,4,15,1);
      line(d,0,6,7,10);line(d,7,10,6,15);line(d,7,10,14,5);
      line(h,0,5,6,9);line(accent,8,9,12,6);line(b,1,11,5,10);
      if(n%3===0)line(accent,9,9,13,13);
      if(edge.s)box(d,0,15,16);
    },
    water({n,box,line}, {wet:[d,,m,h],accent}) {
      box(d,1,5,12,3);box(m,2,8,12,3);
      line(h,2,8,9,8);line(h,11,11,15,11);
      if(n%4===0)line(accent,1,4,6,6);
    }
  },{
    T:sprite(ironBark,`
      .......o......... ......oao........ ..o...obo.....o.. .obo..oomo...obo. .obmo.ohmdo.obmo.
      ..ommoohmdoohmo.. ...ommmmmmmhmo... ...odmmmhmddo.... ....obmmddbo..... ...obdomdodo.....
      ..obdoohddodo.... .obdo.omhdo.odo.. .oodoomhdddoo.... ..oddddddddddo... ....oooooooo.....`),
    O:sprite(ironOre,`
      ......oo....... ....oommdoo.... ..oohhaahhdoo.. .omhaaabbmmddo. .ommddbaabbddo.
      .odmmdddaaaddo. ..oddmmdmdmdo.. ...oddddddoo... ....oooooo.....`),
    C:sprite(ironOre,`
      ..........o.. ..oo.....oho. .omdo...ohhdo .omddo..ohmdo .omddo.ohamdo ..omdoodamdo.
      oooododamdo.. ommmddddddo.. ohaamdddbdo.. .oddmamdddo.. ..oddddddo... ...oooooo....`),
    F:sprite(ironBark,`
      .......o...... ......omo..... .....omddo.... ...ooooooo.... ...ohahado.... ...ohaasdo....
      ...ohahado.... ...ommmddo.... ...ooooodo.... ......oddo.... ......oddo.... ......ommdo...
      .....ommmdo... ....oddmdddo.. .....oooooo...`)
  });

  const sailCloth = {o:'#25383f',d:'#395359',m:'#607578',h:'#8c9892',a:'#c0c6b0',s:'#e2dec4',b:'#8a815e'};
  const sailStone = {o:'#263940',d:'#3f585d',m:'#5a7374',h:'#798d87',a:'#a1a592',s:'#cecbaf',b:'#526769'};
  const sail = profile({
    family:'灰帆の風穴',motif:'風蝕岩と縁を裂かれた灰色の帆',floor:['#334b53','#4d666a','#5a7577','#809390'],
    wall:['#293b45','#41565f','#576d75','#758789'],wet:['#2d4a55','#3a616c','#55747b','#8c9e98'],
    accent:'#b7ba9e',light:'#c1c5ac'
  },{
    floor({n,box,line,poly}, {floor:[d,,m,h]}) {
      const y=3+(n%4);
      poly(m,[[0,y],[10,y-2],[15,y],[11,y+2],[3,y+3],[0,y+2]]);
      line(h,1,y,9,y-1);line(d,4,y+3,14,y+1);line(d,0,y+4,4,y+3);
      line(h,3,y+7,14,y+5);box(m,10,y+6,5);box(d,1,14,9);
    },
    grass({n,box,line}, {floor:[d,,m,h],accent}) {
      const j=n%6;
      line(m,0,11,12,7);line(h,3,10,9,8);line(d,6,12,15,9);
      box(m,j,4,8);box(h,j+2,3,5);if(n%7===0)box(accent,j+3,3,2);
    },
    wall({n,box,line,poly,edge}, {wall:[d,b,m,h]}) {
      const x=5+n%4;
      poly(m,[[0,1],[15,0],[15,5],[x,7],[0,7]]);
      poly(b,[[0,7],[x,7],[15,5],[15,14],[6,12],[0,15]]);
      line(h,0,1,15,0);line(h,1,4,13,3);line(d,0,8,x,8);
      line(d,x,8,15,6);line(h,2,12,6,10);line(m,6,10,13,10);
      if(edge.s)line(d,0,15,15,15);
    },
    water({n,box,line}, {wet:[d,,m,h]}) {
      const y=4+n%4;
      line(m,1,y+3,15,y);line(h,3,y+2,10,y+1);
      line(d,0,y+6,14,y+4);line(m,2,y+8,13,y+6);box(h,4,y+7,3);
    }
  },{
    T:sprite(sailCloth,`
      ..oo............. ..osooooo........ ..oshsaasoo...... ..oaaaaahhaoooo.. ..oahhhhhmahhhho.
      ..oahhahmmahho... ..omhahmmdmo..... ..ommmddoo....... ..odoo...........
      ..odo............ ..odo............ ..odo............ ..odo............ .ohmdo...........
      .odddddooo....... ..oooooooo.......`),
    O:sprite(sailStone,`
      .......ooo..... ...oooomhhoo... .oommhhhhhddoo. omhhhmmddmdddo. .oohhmmmmddoo..
      ..oomhhmmddo... .oohmmdmdddo... ommdddddddo.... .ooooooooo.....`),
    C:sprite(sailStone,`
      ............oo. ..........ooao. .......oooahdo. .....ooohahdo.. ...ooohhahdo... .oohhahmddo....
      omhhmdddoo..... .odddoo........ ..omod......... ...oomdoo...... .....omdo...... ..ooooddo......
      ..oddddo....... ...oooo........`),
    F:sprite(sailCloth,`
      .......ooo..... ...oooomao..... ...ohaaaao..... ....oomado..... ......odo...... ...ooohdoo.....
      ...ohaadoo..... ...ohaadoo..... ...ohmddoo..... ....oomdo...... ......odo...... ......odo......
      .....ohmdo..... ....oddmddo.... .....ooooo.....`)
  });

  const blackGlass = {o:'#201e37',d:'#302b49',m:'#484461',h:'#666386',a:'#8588a9',s:'#b5bad9',b:'#534c74'};
  const violetLight = {o:'#221f37',d:'#39354e',m:'#554971',h:'#766488',a:'#a38fbd',s:'#ddc4e1',b:'#534866'};
  const glass = profile({
    family:'黒硝子の洞窟',motif:'暗いガラス面と紫の薄明',floor:['#283046','#343b50','#42485e','#555e76'],
    wall:['#27243e','#373451','#4d4966','#666487'],wet:['#26263e','#343452','#4f4c69','#767594'],
    accent:'#9696b6',light:'#9486b6'
  },{
    floor({n,box,line,poly}, {floor:[d,b,m,h]}) {
      const p=4+n%5;
      poly(m,[[p,0],[15,4],[p+5,9],[0,6],[0,3]]);
      poly(b,[[p+5,9],[15,4],[15,15],[p+5,14],[0,15],[0,6]]);
      line(h,0,3,p,0);line(h,p+1,1,14,4);line(d,15,5,p+5,9);
      line(d,p+5,9,0,6);line(d,p+5,9,p+5,14);
      box(h,3,13,2);
    },
    grass({n,box,line,poly}, {floor:[d,,m,h]}) {
      const k=n%5;
      poly(d,[[0,15],[4+k,6],[10,8],[14,15]]);
      poly(m,[[3,14],[4+k,6],[9,9],[8,14]]);
      line(h,3,14,4+k,7);box(h,10,5,3);
    },
    wall({n,edge,box,line,poly}, {wall:[d,b,m,h],accent}) {
      const r=5+n%5;
      poly(m,[[1,4],[r,0],[15,3],[15,12],[r,15],[1,13]]);
      poly(b,[[r,1],[15,3],[15,12],[r,15]]);
      line(h,1,4,r,0);line(h,r,0,15,3);line(h,2,5,2,12);line(d,r,1,r,14);
      if(n%4===0)line(accent,2,4,5,2);
      if(edge.s)line(d,0,15,15,15);
    },
    water({n,px,line,poly}, {wet:[d,,m,h]}) {
      const k=n%6;
      poly(m,[[1,5],[9,3],[14,5],[8,8],[3,7]]);line(d,1,6,8,8);
      line(h,k+2,5,k+6,5);line(m,1,11,11,11);line(h,4,12,9,12);
      px(h,13,9);
    }
  },{
    T:sprite(blackGlass,`
      ........oo..... .......ohdo.... ......oahdo.... ....ooahhdo.... ...ohaaahdo....
      ...oahmmado.... .o.oahmmddo.oo. ohoohmmbddoohdo ahmohmmbddohmdo .adohmmbddommdo 
      .adohmadoodmdo. .odohmdoddmdo.. .odddddddddd... ..ooooooooo....`),
    O:sprite(blackGlass,`
      ......ooooo... ...oooaahhdo.. ..ohaahbbmdo.. .ohaahhddmdo.. .ohamddmdddo..
      .ohamddmddoo.. .odmdddmodoo.. ..oddddoooo... ....oooooo....`),
    C:sprite(blackGlass,`
      ......o....... .....oao...... ....ohsao..... ....ohaado.... ...ohaamdo..o.
      ...ohaamdo.oho .o.ohaamdo.oao ohoohamddo.odo oadohamddo.odo .odohmddooddo.
      .odddddddddo.. ..ooooooo.....`),
    F:sprite(violetLight,`
      .......o....... ......oao...... .....oasho..... ....oashado.... ...oashhaddo...
      ...oahhhmddo... ...ohhmddmdo... ....ohmdddo.... .....omddo..... .....omddo.....
      ....ohmdddo.... ...ohmmddddo... ...odddddddo... ....ooooooo....`)
  });
  // The last three routes use sand, snow and built shrine architecture.
  const sandClay = {o:'#45383b',d:'#635044',m:'#85705a',h:'#a8916c',a:'#c2aa79',s:'#dbc48e',b:'#7c5d4c'};
  const sandTallow = {o:'#423539',d:'#654d42',m:'#7f6150',h:'#a08163',a:'#d09b60',s:'#f1d095',b:'#895545'};
  const sand = profile({
    family:'鳴砂の回廊',motif:'風紋の黄砂と砂岩の層',floor:['#645545','#7d6c53','#8c7a5e','#a99670'],
    wall:['#504339','#695844','#856c52','#aa8c66'],wet:['#5c4d43','#76634d','#9a7e5c','#b19870'],
    accent:'#c2ab80',light:'#d4ad73'
  },{
    floor({n,box,line}, {floor:[d,,m,h]}) {
      const shift=n%3;
      for(let y=-3+shift;y<16;y+=6){
        line(m,0,y+2,4,y);line(m,4,y,10,y-1);line(m,10,y-1,15,y+1);
        line(h,2,y+2,8,y);line(d,10,y+1,14,y+2);
      }
      box(m,2,13,2);box(h,3,12,2);
    },
    grass({n,box,line}, {floor:[d,,m,h],accent}) {
      const u=4+n%6;
      box(d,u-2,9,6,2);box(m,u-3,8,7,2);line(h,u-2,8,u+2,7);
      if(n%4===0)box(accent,u+2,11,2);
    },
    wall({n,box,line,poly,edge}, {wall:[d,b,m,h]}) {
      const x=3+n%8;
      poly(m,[[0,0],[15,0],[15,11],[10,12],[0,9]]);
      line(h,0,1,15,1);line(d,0,4,15,4);line(h,0,5,15,5);
      line(d,0,8,15,8);line(b,1,9,14,9);line(d,x,1,x,4);line(d,x+2,5,x+2,8);
      box(h,2,11,8);if(edge.s)box(d,0,14,16,2);
    },
    water({n,box,line}, {wet:[d,,m,h]}) {
      const y=n%5+4;
      box(m,0,y,16,3);line(h,2,y,13,y);line(d,0,y+3,15,y+3);
      box(m,3,y+5,13);line(h,5,y+6,12,y+6);
    }
  },{
    T:sprite(sandClay,`
      ......oooo...... ....oomhahooo... ..oohaaahhhmdo.. .omaaaoohmaaoo.. .omooohdohmdoo..
      .....ohdmddoo... ....ohddmo...... ...ohmddo....... ..ohmddo........ ..ohmddo........
      ..ohmdo......... ...omdo......... ...omdo......... ..omddo......... .odddddooo......
      ..ooooooo.......`),
    O:sprite(sandClay,`
      ....oooooo.... ..oohhaahdoo.. .ommmhhhmmddo. .ohhhhmmmmddo. .odmmmmmmdddo.
      .omhhhhmmddo.. .oddmddddddo.. ..oddddddoo... ....ooooo.....`),
    C:sprite(sandClay,`
      .......o....... ......oho...... .....ohado..... ....ohaamdo.... ....ohamddo....
      ...ohamdddo.... ...ohhmmddo.... ...ohhmmddo.... ...omamddo..... ..ohamdddo.....
      .ohmddmddo..... .ododddddddoo.. ..odddddddoo... ....oooooo.....`),
    F:sprite(sandTallow,`
      ......o...a... .....oa...s... .....oaaoaa... ....oasaao.... ...oohhhoo.... ...ohmhhddo...
      ..omhhmhhddo.. ..ohmmhhmddo.. ..ohmddddddo.. ...ohmmdddo... ....omddo..... ....omddo.....
      ...ommmddo.... ..odddddddo... ...ooooooo....`)
  });

  const snowFur = {o:'#284453',d:'#3e6372',m:'#658991',h:'#92b4bd',a:'#bad1d1',s:'#e6ece0',b:'#53767d'};
  const snowIce = {o:'#263e51',d:'#395b74',m:'#517d97',h:'#789eb1',a:'#a8cad4',s:'#d7e7e3',b:'#4c7284'};
  const frost = profile({
    family:'風雪の谷',motif:'羽根形の雪堆と露出した青い氷',floor:['#426170','#5c7e8b','#7297a6','#9ab5bc'],
    wall:['#334e60','#4d7082','#6f95a6','#a0bcc5'],wet:['#345971','#47788f','#608ea2','#9ebfcb'],
    accent:'#c9d9d4',light:'#b7d4d8'
  },{
    floor({n,box,line,poly}, {floor:[d,b,m,h]}) {
      const i=3+n%5;
      poly(m,[[0,3],[i,0],[13,1],[15,3],[9,7],[3,6],[0,7]]);
      line(h,0,3,i,0);line(h,i,1,13,1);line(b,4,6,10,7);
      line(d,15,6,9,9);line(d,9,9,11,15);line(d,9,9,4,11);
      line(h,11,9,13,8);box(m,2,13,4);box(h,1,14,3);
    },
    grass({n,box,line,poly}, {floor:[d,b,m,h],accent}) {
      const i=6+n%6;
      poly(m,[[0,4],[i,3],[15,6],[15,14],[6,14],[0,12]]);
      line(h,0,5,i,3);line(h,i,3,14,6);line(d,3,12,12,12);
      box(h,3,9,6);line(accent,4,8,8,7);
    },
    wall({n,box,line,poly,edge}, {wall:[d,b,m,h],accent}) {
      const i=4+n%7;
      poly(m,[[0,0],[15,0],[15,8],[i,11],[2,8],[0,10]]);
      poly(h,[[0,0],[15,0],[15,3],[i,5],[i-3,4],[0,6]]);
      line(accent,1,1,14,1);line(b,i,6,i-3,11);line(h,i+1,5,i+3,11);
      if(edge.s){box(d,0,15,16);line(m,2,14,13,13);}
    },
    water({n,box,line,poly}, {wet:[d,,m,h]}) {
      const i=4+n%7;
      poly(m,[[0,3],[i,0],[15,4],[12,10],[5,15],[0,11]]);
      line(h,2,3,i,1);line(h,i,1,13,4);line(d,13,4,9,7);line(d,9,7,5,13);
      line(d,9,7,14,9);box(h,4,9,3);
    }
  },{
    T:sprite(snowFur,`
      ........o........ .......oao....... ......oaso....... .....oassao...... ....oashhaddo....
      ....oommmdo...... .....ohaso....... ....oasssaho..... ...oasahhaddo.... ..ohhaddmmhddo...
      .ohmhsasaaahddo.. .oohsaaahhddoo... .ohhaamdddddoo... ..ommmmmddooo.... ....oohdo........
      ......ohdo....... .....omddo....... ...odddddddoo.... ....ooooooo......`),
    O:sprite(snowFur,`
      ......oooo.... ...oooaaasoo.. ..oahsassahdo. .ohssahhammddo .ohhhhmmmmdddo 
      ommmmmddmdddo. .odddddddddo.. ..ooooooooo...`),
    C:sprite(snowIce,`
      ............o.. ...........oao. ..........oaso. ........ooashdo .......oashddo. .....ooahaddo..
      ...ooaahaddo... .oohhahmddo.... ohsahamddo..... ohhamdddo...... .odddddo.......
      ..ooooooo......`),
    F:sprite(snowIce,`
      .....oo.oo..... ....ohhooho.... ..oohhmmmddoo.. ..ohmmmmmmhdo.. ..ohsasashhdo..
      ..ohhahmahhdo.. ..oohmmmmddoo.. ...ooddodoo.... .....oddoo..... ......oddo.....
      ......omdo..... .....ohmdo..... ....ohmmddo.... ..oodddddddo... ...oooooooo....`)
  });

  const goldLoom = {o:'#3e394a',d:'#67584f',m:'#8a6e53',h:'#ae8b5e',a:'#d0a971',s:'#eed49a',b:'#966d58'};
  const fleece = {o:'#463c4c',d:'#6d5964',m:'#947f79',h:'#b8aa98',a:'#d2c3a5',s:'#e9dbc0',b:'#967c61'};
  const shrine = profile({
    family:'金綿の礼拝所',motif:'組石に織り込んだ金糸と淡い綿花',floor:['#423e50','#5a505e','#6c5e68','#887479'],
    wall:['#3b3548','#514352','#6a545a','#876d6c'],wet:['#4b4053','#685563','#8b6c75','#ae8c82'],
    accent:'#c4a271',light:'#e2b777'
  },{
    floor({tx,ty,n,box,line,px}, {floor:[d,,m,h],accent}) {
      box(m,1,1,14,12);box(d,1,13,14,2);line(h,1,1,14,1);
      box(h,2,3,1,7);box(m,13,5,1,7);
      if((tx+ty)%2===0){
        line(h,4,7,7,4);line(h,7,4,11,7);line(h,11,7,7,10);line(h,7,10,4,7);
        if(n%3===0)px(accent,7,7);
      } else {
        box(d,3,7,9);box(h,6,6,3);
      }
    },
    grass({n,box,px,line}, {floor:[d,,m,h],accent}) {
      const x=5+n%6;
      box(d,x-3,11,7,2);line(m,x,10,x-3,5);line(m,x,10,x+3,7);
      box(h,x-4,3,3,2);box(h,x+2,5,3,2);box(h,x-1,5,3,2);
      if(n%4===0)px(accent,x-2,4);
    },
    wall({tx,n,box,line,poly,edge}, {wall:[d,b,m,h],accent}) {
      box(m,0,1,16,12);line(h,0,1,15,1);box(d,0,4,16,2);box(h,1,6,14);
      poly(b,[[0,7],[15,7],[15,13],[0,13]]);
      if(tx%2===0){box(m,5,6,6,8);line(h,5,6,5,13);box(d,10,7,1,7);}
      else {line(h,2,9,13,9);box(m,3,11,9);if(n%3!==0)box(accent,7,10,2);}
      if(edge.s){box(d,0,14,16,2);box(h,0,13,16);}
    },
    water({n,box,line}, {wet:[d,,m,h],accent}) {
      const y=4+n%4;
      box(d,0,0,2,16);box(m,14,0,2,16);
      line(m,3,y,13,y);line(h,3,y+1,9,y+1);line(m,6,y+6,13,y+6);
      if(n%4===0)box(accent,8,y,3);
    }
  },{
    T:sprite(fleece,`
      ......ooo........ ...oooasaoo...... ..oahassahdoo.... .oasassaasahdoo.. .oaaahhaaashddo..
      ..ohhdddmmddoo... ..odddoohddo..... ....oomodooo..... ...oommodoo...... ......ohdo.......
      ......ohdo....... .....ommdo....... ....ommddoo...... ...oodddddoo..... .....ooooo.......`),
    O:sprite(goldLoom,`
      ......ooooo.... ....oaaasadoo.. ..ooasaaaammo.. .ommmmmmmmddo.. .ohhhaaahhddo..
      .odhhaaahddo... ..ommmddmddo... ..ohaahmdddo... ...odddddoo.... ....oooooo.....`),
    C:sprite(goldLoom,`
      .......o....... ......oao...... ......oso...... .....oahao..... ..oooahasaooo..
      .ohhhasashhddo. .odmhaaaamdddo. ...oaaassaddo.. ...ohahhmmddo.. ....ohhmddo....
      ....ohhmddo.... .....omddo..... ....ommdddo.... ...odddddddo... ....ooooooo....`),
    F:sprite(goldLoom,`
      ......a......... .....asa........ .....asao....... .....omdo....a.. .....ohdo...asa.
      .....ohdo...oao. .....ohdo...oho. .....omdo...oho. ...oohmddoo.oho.
      ...ohmmdddo.odo. ..ommmmmddooddo. ..odddmdddddddo. ...ooooooooooo..`)
  });

  window.DungeonArtProfiles = Object.assign(window.DungeonArtProfiles || {},{
    1:mirror,2:ember,3:dew,4:iron,5:sail,6:glass,7:sand,8:frost,9:shrine
  });
})();
