/* Native-resolution, replaceable traveler sprites. The center-bottom anchor is shared by all 24 movement frames. */
window.HeroArt = (() => {
  const walkPalette = {
    k:'#25202a', h:'#252943', b:'#383f70', l:'#6672a6',
    r:'#6d2d2c', a:'#aa4334', c:'#df7951',
    s:'#d18d67', f:'#f7bc88', w:'#ffdbab', q:'#fff1cb', e:'#372326', i:'#734533',
    D:'#0e3b43', d:'#1b5260', t:'#2b8185', m:'#55a5a1',
    o:'#79502f', g:'#ca8639', y:'#f1c272', v:'#ede0bd',
    J:'#9ef8fb', B:'#1463a3', V:'#fff9b7', Y:'#ffcf43',
    j:'#3c3e4f', u:'#6a5549', p:'#ab6461', n:'#a86f54'
  };

  // The boy's windswept indigo fringe has a high cowlick. The girl's high
  // red ponytail is bound in gold and falls behind the ear nearest the viewer.
  // Side eyes are two pixels tall. Leave the cheek below them open and shape the
  // nose, lips and jaw with short steps along the outside of the profile.
  const heads={
    male:{
      down:[
        '        kkk','     kkkhbhk','   kkhbbhblbkk','  khbllbbhhbbhk',
        ' kbbbhblbbbhbbhk','khbhbblbhbhbbhhk',' khhbhkhbfwhfhk',
        '  khhswfkhfwwfhk','  khseewwweeffsk','   ksqewwfqewfk',
        '    kfwwffwwfk','     ksfspfsk','      kkssk'
      ],
      up:[
        '        kkk','     kkkhbhk','   kkhbbhblbkk','  khbllbbhhbbhk',
        ' kbbblbbbblbbhhk','khbbhblbbbhbbhhk',' khbhbbbhbbhbbhk',
        '  khhhbbbhbbhhhk','  kfhbhhhbbhhsk','   khhhhbbhhhkk',
        '    khhhbhhhk','     kkhhhkk','      kkssk'
      ],
      right:[
        '        kk',
        '     kkkhbk',
        '   kkhbbhblhkk',
        '  khbllbbbhbbhk',
        ' kbbbhhblbbhhbbk',
        'khbhbblbhbbhbbhk',
        ' khhhbhhbhhfwwf',
        '  khbhfsbhwfeff',
        '  khhksffwwwewfn',
        '   kbhhsfwfffwp',
        '    khhkswwwfn',
        '      khkssfk'
      ]
    },
    female:{
      down:[
        '           kkkk','       kkkkracak','    kkkraayyarak','   kraccaaayyrrk',
        '  kracaacaarkrak','  krarrcaara krak',' kraarrwcrffkrark',
        ' krarfwsrfwsfrark','  krfeewwweefkrak','  krfqewwwqewkrk',
        '  krkfwwffwwk krk','   k ksfspffk  kk','      kkssk'
      ],
      up:[
        '           kkkk','       kkkkracak','    kkkraayyarak','   kraccaaayyrrk',
        '  kraccaacaakrak','  kracaracaararak','  krarcaaraaarrak',
        '  krraaraaarrraak','  kfrraaraaarkrak','   krraaraarrkrk',
        '    krrraarrk krk','     kkkrrkk   kk','      kkssk'
      ],
      right:[
        '    kkk',
        '   krack kkkk',
        '  kracryyraccak',
        '  krcaryaccaaak',
        ' kracrryacccaark',
        ' kracrrracaaraak',
        ' kraararrarfwwf',
        ' kraarrfrafweff',
        ' krrarkfswwwewfn',
        '  krarknswfffwp',
        '  krrk  sfwwfn',
        '   kk   kssfk'
      ]
    }
  };
  const torsos={
    male:{
      down:[' koooook','kymmtdyk','kgtttmgk','kgmtttgk','kgdttvgk','kggovggk','koookyok',' kggggk '],
      up:[' kdddDk ','kdmmmtmk','kgttttgk','kgodtdgk','kogggggk','kgoggggk','koogggok',' kggggk '],
      right:['   kdddDk',' kmmttmtdk','kgtttmmtdk','kggtttdygk','kogggtvygk','kggvgvggk','kooggogok',' kgggggk']
    },
    female:{
      down:['  kdddk ','kymttmyk','kyttdtyk','kytdtdyk','kymyttyk','kygtttyk','kyoogyyk',' kdttdk '],
      up:[' kddddk ','kymmtmyk','kyttttyk','kytddtyk','kygtttyk','kyygttyk','kooyggok','kmttttmk'],
      right:['   kdddDk',' kmmttmtdk','kytttmmtdk','kytdttgydk','kdytttgydk','kttmgvtyk','kogogyggk',' kmttttdk']
    }
  };

  // The idle, near and far feet have separate silhouettes, rather than
  // playing the neutral pose translated to either side.
  const foot = {
    rest: ['kju','kjjk','kouk','kogk','kkkk'],
    near: ['kju','kjjk',' kouk',' kggk',' kkkk'],
    far:  [' kjk',' kjuk',' kook',' kkk'],
    sideStillBack:['kjk','kjk','kok','kouk','kkkk'],
    sideStillFront:['kjjk',' kjk',' kok',' kogk',' kkkk'],
    sideAhead:['kju',' kjjk','  kok','  kggk','  kkkk'],
    sideBehind:['  kjk',' kjjk','koook','kkk']
  };
  function bitmap(ctx, rows, x, y, flip = false) {
    rows.forEach((row, iy) => {
      for(let ix=0; ix<row.length; ix++){
        const c=walkPalette[row[ix]];
        if (!c) continue;
        ctx.fillStyle=c;
        ctx.fillRect(flip ? x-ix : x+ix,y+iy,1,1);
      }
    });
  }
  function makeWalk(gender,direction,frame) {
    const cv=document.createElement('canvas');
    cv.width=18; cv.height=23;
    const p=cv.getContext('2d');
    if(!p || p.isContextLost?.()) throw new Error('Walker canvas unavailable');
    p.imageSmoothingEnabled=false;
    const face=direction==='left'?'right':direction;
    if(direction==='left') { p.translate(18,0); p.scale(-1,1); }
    const side=face==='right';
    const up=face==='up';
    const isGirl=gender==='female';
    // Keep head movement to one native pixel. Both planted feet stay on the
    // same baseline across poses.
    const bob=frame===0?0:1;
    if(!side) bitmap(p,['kjjjjjjk',' kjjjjk'],5,17+bob);
    if(side){
      if(frame===0){
        bitmap(p,foot.sideStillBack,6,18);
        bitmap(p,foot.sideStillFront,9,18);
      } else if(frame===1){
        bitmap(p,foot.sideBehind,4,18);
        bitmap(p,foot.sideAhead,8,18);
      } else {
        bitmap(p,foot.sideAhead,8,17);
        bitmap(p,foot.sideBehind,5,19);
      }
    } else {
      bitmap(p,frame===1?foot.near:frame===2?foot.far:foot.rest,5,frame===2?17:18);
      bitmap(p,frame===2?foot.near:frame===1?foot.far:foot.rest,13,frame===1?17:18,true);
    }
    const sleeve=isGirl?[' ktk','kymk','kdtk',' kwk',' ksk','  k']:[' kgk','kygk','kogk',' kwk',' ksk','  k'];
    if(side) {
      bitmap(p,sleeve,frame===1?11:10,11+bob);
      bitmap(p,torsos[gender][face],5,10+bob);
      bitmap(p,['kkk','kgok','kygk','kogk','kook',' kk'],3,12+bob);
      const arm=isGirl?[' dt','dymt','dtmd',' dsf','  fn']:[' og','ogyg','oggo',' osf','  fn'];
      bitmap(p,arm,frame===1?5:frame===2?8:7,12+bob);
      if(frame!==2) bitmap(p,['kd','km','kt',' k'],3,11+bob);
    } else {
      bitmap(p,sleeve,2,11+bob+(frame===2?1:0));
      bitmap(p,sleeve,15,11+bob+(frame===1?1:0),true);
      bitmap(p,torsos[gender][face],5,10+bob);
      if(up){
        bitmap(p,[' kk','kygk','kggk','koook','kgygk',' ko k'],isGirl?6:7,12+bob);
      } else {
        bitmap(p,[' kt','kmt','ktt',' kd'],isGirl?4:12,11+bob);
      }
    }
    const reversedPony=isGirl && face==='up';
    bitmap(p,heads[gender][face],reversedPony?17:0,bob,reversedPony);
    if(p.isContextLost?.()) throw new Error('Walker canvas lost');
    return cv;
  }

  // The crown occupies the three pixels above the hair and its top fringe.
  // It is independent of the original walker cache so changing it is instant.
  let crown=false;
  function setCrown(enabled){ crown=enabled===true; }
  const crowns={
    down:[
      '     k     ',
      ' k  kVk  k ',
      'kVk kYk kYk',
      'kYgkYVYkgYk',
      ' kYVJBJYYk ',
      ' kgyYBYggk ',
      '  koogook  '
    ],
    up:[
      '     k     ',
      ' k  kYk  k ',
      'kYk kYk kYk',
      'kYgkYYYkgYk',
      ' kYVYVYYYk ',
      ' kgygogygk ',
      '  koooook  '
    ],
    right:[
      '    k    ',
      ' k kVk k ',
      'kYkkYkkVk',
      'kgYYYYgYk',
      ' kYVYYJYk',
      ' kogygBk ',
      '  koook  '
    ]
  };
  function drawCrown(ctx,gender,direction,phase,x,y) {
    const side=direction==='left'||direction==='right';
    const rows=crowns[side?'right':direction];
    const shift=side ? (gender==='female'?2:1)*(direction==='left'?-1:1) :
      direction==='up' && gender==='female' ? 0 : -1;
    ctx.save();
    bitmap(ctx,rows,Math.round(x)+shift+(direction==='left'?4:side?-4:-5),
      Math.round(y)-27+(phase===0?0:1),direction==='left');
    ctx.restore();
  }

  // Don't keep a discarded exploration canvas alive through a sprite listener.
  const walkers=new WeakMap();
  function invalidateWalk(canvas) { walkers.delete(canvas); }
  function drawWalk(ctx,gender,direction,frame,x,y) {
    const phase=((Math.floor(frame)%3)+3)%3;
    const key=gender+'/'+direction+'/'+phase;
    const owner=ctx.canvas;
    let cache=walkers.get(owner);
    if(!cache) walkers.set(owner,cache=new Map());
    let image=cache.get(key);
    const previous=image?.getContext('2d');
    // As for the room surface, reset restores smoothing=true.
    if(!previous || image.width!==18 || image.height!==23 ||
       previous.imageSmoothingEnabled || previous.isContextLost?.()) {
      image=makeWalk(gender,direction,phase);
      const discard=()=>{
        if(walkers.get(owner)!==cache || cache.get(key)!==image)return;
        cache.delete(key);
        owner.dispatchEvent(new Event('seimyaku-redraw'));
      };
      image.addEventListener('contextlost',discard,{once:true});
      image.addEventListener('contextrestored',discard,{once:true});
      cache.set(key,image);
    }
    ctx.drawImage(image,Math.round(x)-9,Math.round(y)-23);
    if(crown)drawCrown(ctx,gender,direction,phase,x,y);
  }
  return Object.freeze({setCrown,drawWalk,invalidateWalk,walkWidth:18,walkHeight:23});
})();
