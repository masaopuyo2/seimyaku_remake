(() => {
  'use strict';

  // Cel art is drawn on the same low-resolution pixel grid as the battle figures.
  // 1..7 are the material ramp. 8..c are a second ink family (smoke, veins, foam).
  const swatches = {
    fire:    '281f31 553043 933b40 b34b35 ea702f f6af46 ffe698 40313e 6a4649 97614b bf8263 f9c995',
    ice:     '223144 314b68 416989 5b8da1 79b6c0 a4dad8 e8f7df 2e3c5d 53537c 7c76a0 a5a7c5 c9ced8',
    storm:   '29253b 453552 725278 967da0 dba265 f8d179 fff1b4 2e2d4e 484569 626182 8886a7 b8b3c2',
    earth:   '292534 3e3540 5c4948 825c4a a77654 c6976b e0c899 38434b 52616a 73828a a5a69b ccc7ab',
    water:   '1f3045 28465b 315d76 3d7692 4e9bb1 80cacd d9efda 293b57 3c5374 607997 8d9cab c2c8c1',
    wind:    '293644 354956 446771 648786 90ae98 c4c8a0 f0e9be 3b3f54 56566b 747184 9c989d c6c3b8',
    leaf:    '25343a 314e4e 446653 6b824e 91a158 bac472 e1de9a 413b43 654c45 966748 bb8c5b e3b779',
    light:   '353044 53435b 825c69 a6796a c39a64 e8c88a fff2b5 37425c 555f80 817ca1 b1a0b5 d4c2c5',
    dark:    '201f32 30283f 493650 654766 8d618c ba88aa e0b8c2 343347 46485e 61647b 898b9f c2bdc4',
    neutral: '2e293a 4c4054 68576e 8c7589 ab96a4 cac2b2 f7eac9 314455 465d6b 697e86 93a29c c1c9b9'
  };
  const digit = '123456789abc';
  const palettes = Object.fromEntries(Object.entries(swatches).map(([k,v]) =>
    [k, v.split(' ').map(color => '#' + color)]));

  // Each image has its own silhouettes, light planes and intentionally broken edges.
  // Repeated digits are scanned into horizontal ink runs once at load.
  function cel(source) {
    const lines = source.trim().split(/\s+/), w = Math.max(...lines.map(line => line.length));
    const runs = [];
    lines.forEach((line, y) => {
      for (let x = 0; x < line.length;) {
        const start = x++, color = digit.indexOf(line[start]);
        while (x < line.length && line[x] === line[start]) x++;
        if (color >= 0) runs.push([start, y, x - start, color]);
      }
    });
    return {w, h: lines.length, runs, cache: new Map()};
  }

  const art = {
    lick: cel(`
        .........2
        ........23
        .......234
        .......344....3
        ......2345...23
        ..3...23454.234
        ..34..345542343
        ..345.345655432
        ..2344345665542
        ...234545676543...3
        ...234555677654..23
        ..23455566776654234
        .23455566776555434
        .34566566765566543
        234565566765676543
        234556567766765432
        .23456677767765432
        .2344567777765432
        ..12345567655432
        ...812344565432
        .....811233321
    `),
    curl: cel(`
        ......233
        ....234332....3
        ...3455432...23
        ..3456543...234
        .2345543....345
        .345543....3454
        .3455432..345543
        ..34554423456543
        ...3455556666543
        ....3455556776542...3
        ....23455667766543234
        ...23455677655655434
        ..345556776543566543
        .2345566776556565543
        .3456656776556676542
        .345665667766667543
        ..34565566777765432
        ...234555667665432
        ....1234555554321
        ......812333321
    `),
    coal: cel(`
        .....12221
        ...125663321
        ..12465299531
        .125532998a321
        .245389a998431
        13568998883262
        23563288832541
        23456334345421
        .234556565431
        ..12345434321
        ....1222221
    `),
    soot: cel(`
        .....8998
        ...89aaa98
        ..89aba998..89
        .899aa999889aa8
        89aa9998999a998
        89ba9988899988
        .899988.8888
        ...88
    `),
    icicle: cel(`
        .....7
        .....66
        ....675
        ....6754
        ...65754
        ...657543
        ..6557653
        ..65576543
        .655476543
        .6554765443
        66554765443
        75654765443
        56554765443
        .6554765432
        .5664764432
        ..56575432
        ...5655432
        ....54532
        .....432
        ......2
    `),
    chip: cel(`
        ....7
        ..6654
        .65453
        765453
        .65542
        ..543
        ...2
    `),
    frost: cel(`
        ....6...5
        ..5..6.6..5
        ...5.6.6.5
        ....56565
        .66...5..55
        ...665665
        .65..566565.5
        .....6..6..65
        ...56....6
        ..5.......5
    `),
    rock: cel(`
        .......1122221
        .....12455654321
        ...12567665555431
        ..1256655544554431
        .124556655443444431
        .145655554433455432
        12455544432234444321
        12454443332324543332
        12444332255422343332
        .233225566432234332
        .122554554332234322
        ..24444334332234321
        ...123343332234321
        .....122332233321
        .......1222221
    `),
    grit: cel(`
        ..1451
        .156543
        1454432
        2443322
        .23221
    `),
    thunderhead: cel(`
        ...........89aa98
        .......8899aabbba98
        ......89aabcccbba998
        .889989aabbccbaaa99988
        89abb9abbbaaabbaa99aaa8
        .9abbaa99999aabbaa9aba98
        ..9aa9998999aaa999aa998
        .8999988899aaa99889998
        ..88888.899999888888
        ........888888
    `),
    spike: cel(`
        ....7
        ....76
        ...765
        ...7654
        ..76554
        .765543
        .765432
        765432
        .4322
    `),
    wave: cel(`
        ...........66667776
        .........667777777776
        ........67775556677667
        ......667755444456..67
        .....6775554433445...6
        ....67755543334445....6
        ...677555433345543
        ..675555443345654
        ..65565443345654
        .655655443456542
        .556765444556542
        45555655445676543
        345655655455676554
        23455665555555665566
        .234456665444556677766
        ..223445566655455666776
        ....223344555666654556
        ......222333445555544
    `),
    splash: cel(`
        ...6.....76......6
        ...67....67....66
        ....67...56...676
        .6..667..56..676
        .66..657.565676
        ..675.65566565..66
        ...6765656656..665
        ....5655665556654
        ....445665556654
        ..55556677766555
        .66677665555666776
    `),
    drop: cel(`
        ..6
        .676
        .765
        67554
        65543
        .5432
    `),
    wing: cel(`
        ...........6....5
        .........667...65
        .......66765..654
        .....566765..654..5
        ....5667654.654..65
        ...56676546543..65
        ..456676555543.654
        .34566666555446543
        .3456554565555543
        2345545566655432
        234545665554332
        .345565554432
        ..456555432
        ...544332
        ..4432
        .32
    `),
    bladeLeaf: cel(`
        ...........55
        ........45554
        .....34565554
        ...3456666543
        ..34556556543
        .34556565543
        .34556555432
        23456755432
        2346654432
        .4654432
        .54432
        4432
        32
    `),
    thorn: cel(`
        .......aa
        .....aaba
        ....abba9
        ...aabba9
        ..aabba99
        .aaba9998
        aaba99989
        aba99a998
        ba9aa9988
        9aa99988
        aa99888
        99888
    `),
    ray: cel(`
        .....7
        .....76
        ....675
        ....765
        ...67554
        ...76554
        ..676554
        ..765543
        .6755543
        .765543
        675443
        .65543
        .4543
        ..43
    `),
    lens: cel(`
        ......233432
        ....2456666542
        ..24567677665432
        .345655665aa55432
        24565a9aabcbb55432
        2457a98bc7cbaa6542
        2356a989cbbcaa5432
        .2345a99888aa5432
        ..23455655654432
        ....2234444332
        ......222222
    `),
    nightWing: cel(`
        ...............a
        .............ab9
        .........99abb9
        ........9abcb9
        .....99ababba9..9
        ....9abcbba99..a9
        ...9abcba999..a9
        ..9abbaa955a9ab9
        .9ab99955665aa9
        .99a9956765549
        899a956765543
        89a956765432
        89a9565432
        .99554321
        ..54321
        .4321
        321
    `),
    iris: cel(`
        .........233332
        .....2344566554332
        ...23456555665555432
        .23455554455544455432
        3456555554323455665432
        .4556542a682345665543
        ..345543b7a325554432
        ....3455cb93554332
        ......234554432
        ........22332
    `),
    prism: cel(`
        ......6
        ....6566
        ...657656
        ..65576554
        .6554765554
        65544765454
        .5544765432
        .4544765432
        ..44465432
        ...446543
        ....4543
        .....43
    `),
    sprout: cel(`
        ...9...45
        ...a..465....4
        ..a94.565..455
        ..ab4454.45654
        ..9aa543445543
        ...9a43455432
        ..3999a55432
        .34549a432
        345565a98
        .345439a98....
        ...3299a998..3
        ....8999a99445
        ...889a99a9543
        ..899a899a943
        .89a98..9a998
        8998.....89998
    `)
  };

  // A cel is cached once per material in its native resolution. Flip via canvas
  // transforms; nearest-neighbour scaling never introduces extra palette colors.
  function stamp(g, name, material, x, y, scale = 1, flip = false, tilt = 0) {
    if (scale < .18) return;
    const sprite = art[name], pal = palettes[material], ctx = g.ctx;
    let bitmap = sprite.cache.get(material);
    if (!bitmap && ctx?.drawImage && typeof document !== 'undefined') {
      bitmap = document.createElement('canvas'); bitmap.width = sprite.w; bitmap.height = sprite.h;
      const pen = bitmap.getContext('2d');
      if (pen) {
        for (const [cx,cy,len,idx] of sprite.runs) { pen.fillStyle=pal[idx]; pen.fillRect(cx,cy,len,1); }
        sprite.cache.set(material,bitmap);
      } else bitmap=null;
    }
    if (bitmap && ctx && Number.isFinite(g.x)) {
      const w = Math.max(1,Math.round(sprite.w * scale * g.s)), h = Math.max(1,Math.round(sprite.h * scale * g.s));
      ctx.save();ctx.imageSmoothingEnabled=false;
      ctx.translate(Math.round(g.x+x*g.s),Math.round(g.y+y*g.s));
      if (tilt) ctx.rotate(tilt*Math.PI/2);
      ctx.scale(flip?-1:1,1);
      ctx.drawImage(bitmap,-Math.floor(w/2),-Math.floor(h/2),w,h);
      ctx.restore();
    } else {
      const local=g.child(x,y,scale);
      for (const [cx,cy,len,idx] of sprite.runs) {
        const a=flip?sprite.w/2-cx-len:cx-sprite.w/2, b=cy-sprite.h/2;
        if (!tilt) local.box(pal[idx],a,b,len,1);
        else if (tilt===1) local.box(pal[idx],-b-1,a,1,len);
        else if (tilt===2) local.box(pal[idx],-a-len,-b-1,len,1);
        else local.box(pal[idx],b,-a-len,1,len);
      }
    }
  }

  const clamp = n => Math.min(1,Math.max(0,n));
  const span = (a,b,t) => clamp((t-a)/(b-a));
  const fade = (a,b,t) => 1-span(a,b,t);
  const hump = u => Math.sin(Math.PI*clamp(u));
  const lerp = (a,b,u) => a+(b-a)*u;
  const names = {
    fire: ['projectile','eruption','fan','meteor'], ice:['lance','spire','tempest'],
    storm:['projectile','cage','tempest'], earth:['projectile','eruption','spire'],
    water:['projectile','field','undertow'], wind:['lance','tempest','fan'],
    leaf:['projectile','root','field'], light:['projectile','lens','fan'],
    dark:['lance','eclipse','field'], neutral:['projectile','lens','field']
  };

  const idMotif = {
    magma:'meteor', monsoon:'tempest', nova:'fan', eclipse:'eclipse', shadeAll:'field', leafAll:'tempest',
    emberAll:'eruption', voltAll:'cage', tideAll:'undertow', stoneAll:'eruption', dawnAll:'fan',
    nx_fire_ring:'eruption', nx_lens_sweep:'lens', nx_dawn_focus:'lens', nx_stone_wedge:'spire', nx_rubble_ring:'projectile',
    nx_fault_line:'eruption', nx_ice_seam:'spire', nx_ice_flight:'lance', nx_thunder_cage:'cage',
    nx_tidal_draw:'undertow', nx_underflow:'undertow', nx_thorn_bed:'root', nx_root_latch:'root',
    fin_signature825:'tempest', fin_signature832:'spire', fin_signature833:'undertow',
    fin_signature782:'lens', fin_signature851:'fan', fin_signature855:'tempest',
    fin_signature823:'fan', signature783:'fan', signature823:'fan', signature851:'meteor',
    signature515:'eruption', signature825:'tempest', signature832:'spire', signature835:'root',
    signature794:'cage', signature849:'lens', signature796:'lens', signature797:'eclipse',
    signature844:'eclipse', fin_signature840:'eruption', fin_signature826:'eruption'
  };
  function profile(d) {
    const m = names[d.material]; if (!m) return null;
    const explicit=idMotif[d.id]; if (m.includes(explicit)) return explicit;
    const n=d.name || d.action?.name || '', many=d.all || !!d.action?.all;
    const named=(pattern,kind)=>pattern.test(n) && m.includes(kind) ? kind : null;
    return named(/岩盤|断層|炉床|隆起|噴火|灼拳|爆砕/,'eruption')
      || named(/潮返|引き潮|潮渦|螺宮|引き込|海溝/,'undertow')
      || named(/縫い|檻|格子|双晶|雷糸/,'cage')
      || named(/氷柱|氷堰|凍土|氷晶|鉱槌|小槌/,'spire')
      || named(/嵐|羽急降下|連雷|放電|雷鳴/,'tempest')
      || named(/焦熱|溶けた星|落陽/,'meteor')
      || named(/根|いばら|毒霞|胞子/,'root')
      || named(/祭|扇|戴冠|九耀|九連|群星|羽衣/,'fan')
      || named(/天測|照準|天頂|光線|照破|白暈|巡光/,'lens')
      || named(/冥冠|黒月|蝕|宙喰|月鏡|封燈/,'eclipse')
      || named(/刃|穿|槍|牙|針|一閃/,'lance')
      || (m.includes(d.motif)?d.motif:null)
      || (many?m[m.length-1]:m[0]);
  }

  function fleck(g,p,x,y,w=1) { g.box(p,x,y,w,1); }
  function splinter(g,p,x,y,flip,size=1) {
    const s=flip?-1:1;
    g.poly(p[2],[[x-s*size,y],[x+s*size,y-size*2],[x+s*size*2,y-size],[x,y+size]]);
    g.box(p[5],x,y-size,Math.max(1,size),1);
  }
  function cross(g,p,x,y,r) {
    if (r<1) return;
    g.box(p[3],x-r,y,2*r+1,1);g.box(p[4],x,y-r,1,2*r+1);
    if (r>2){g.box(p[5],x-1,y-1,3,3);g.box(p[6],x,y-1,1,2);}
  }
  function debris(g,mat,sprite,u,reach,count,seed) {
    if (u<0 || u>=.99) return;
    const p=palettes[mat], tail=fade(.55,1,u);
    for (let i=0;i<count;i++) {
      const sign=i%2?1:-1, band=Math.floor(i/2), salt=(seed&3);
      const x=sign*(3+Math.min(27,reach*(.51+((band*7+salt*3)%13)/23))*u);
      const y=3-hump(u)*(7+(i*7+salt)%16)+u*u*(6+(i%4));
      if ((i+salt)%3===0 && u<.79) stamp(g,sprite,mat,x,y,tail*(.48+(i%2)*.17),i%2===1,(band+Math.floor(u*3))%4);
      else {splinter(g,p,x,y,i%2===0,tail*(i%4===0?2.1:1.4));}
    }
  }
  function haze(g,material,u,amount,dust=false) {
    if (u<=0 || u>=.93)return;
    const f=hump(u/.95);
    for(let i=0;i<amount;i++) {
      const sign=i%2?1:-1;
      const x=sign*(3+(i%3)*3+u*(dust?16:8)), y=dust?9-u*(3+i%3):3-u*(18+3*(i%3));
      stamp(g,'soot',material,x,y,(.32+.39*f)*fade(.59,.96,u),sign<0);
    }
  }

  function fire(g,s) {
    const {m,p,mode,q,u,pre,tier,flip,seed}=s, wide=tier>1, sign=flip?-1:1;
    if(pre) {
      const f=span(.08,1,q), rush=f*f;
      if(mode==='meteor') {
        const x=sign*lerp(-19,0,rush), y=lerp(-22,1,rush);
        stamp(g,'curl',m,x-sign*3,y-4,.55+.49*f,flip,3);
        stamp(g,'coal',m,x,y,.55+.72*f,flip);
        if(q>.25)stamp(g,'lick',m,x-sign*8,y-7,.33+.2*f,flip,3);
      } else if (mode==='fan') {
        for(let j=-2;j<=2;j++) {
          const a=span(.04+Math.abs(j)*.11,.78,q);
          const converging=span(.67,1,q);
          stamp(g,j%2?'curl':'lick',m,j*(6-3*converging),-4-Math.abs(j)*2-4*a+10*converging,a*(.43+.10*(2-Math.abs(j))),j<0);
        }
      } else if(mode==='eruption') {
        const bed=span(0,.65,q);
        fissure(g,p,0,5+14*bed,8);
        for(const [i,delay] of [[-1,.05],[1,.15],[0,.35]]) {
          const a=span(delay,.93,q);
          if(a<=0)continue;
          const k=(.52+.21*tier)*(i===0?1:.75)*(.20+.80*a);
          const x=i*(8+3*bed);
          stamp(g,'coal',m,x,8,.39+.15*bed,i>0);
          stamp(g,(Math.floor(q*6)+i)%2?'curl':'lick',m,x,8-9*k,k,i<0);
          if(a>.36)fleck(g,p[5],x+i,5-17*k,2);
        }
      } else {
        const x=sign*lerp(-21,0,rush), y=lerp(-6,1,rush)-hump(f)*5;
        stamp(g,'curl',m,x-sign*3,y,.29+.38*f,flip,flip?3:1);
        stamp(g,'coal',m,x,y,.30+.36*f,flip); 
        if(q>.16)fleck(g,p[5],x-sign*8,y+2,2);
      }
      return;
    }
    const rise=span(0,.21,u), life=fade(.36,.91,u), hot=fade(.26,.65,u);
    haze(g,m,span(.12,1,u),wide?4:2);
    if(life>0){
      const count=mode==='fan'?5:wide||mode==='eruption'||mode==='meteor'?3:1;
      for(let i=0;i<count;i++) {
        const j=i-(count-1)/2, h=(1-.19*Math.abs(j))*life;
        const spread=mode==='eruption'?10+6*rise:mode==='fan'?5+5*rise:6+6*rise;
        const x=j*spread+sign*(u>.35?2:0),y=4-8*h-5*rise;
        stamp(g,(Math.floor(u*8)+i)%2?'curl':'lick',m,x,y,(.66+.19*tier+(mode==='eruption'?.26:0))*h*(.9+.1*rise),j<0);
      }
      if(hot>.38) {
        const f=hot*.72;
        stamp(g,'splash',m,0,6,.51+.24*f,flip);
      }
    }
    if(mode==='meteor' || mode==='eruption')debris(g,'earth','grit',u,24,wide?7:4,seed);
    for(let i=0;i<4+tier*2;i++){
      const phase=span((i%3)*.047,1,u); if(phase<=0||phase>=.97)continue;
      const x=(i%2?1:-1)*((i%5)*3+phase*(5+i%7))+Math.sin(phase*4+i)*2;
      const y=2-phase*(13+(i*7)%20)+phase*phase*4;
      fleck(g,p[i%3===0?6:4],x,y,phase<.65?2:1);if(phase<.46)fleck(g,p[2],x+1,y+1);
    }
  }

  function shard(g,x,y,k,f=false,side=false) {stamp(g,'icicle','ice',x,y,k,f,side?(f?3:1):0);}
  function ice(g,s) {
    const {m,p,mode,q,u,pre,tier,flip,seed}=s, sign=flip?-1:1;
    if(pre) {
      if(mode==='spire') {
        const f=span(.03,.9,q); 
        for(let j=-1;j<=1;j++){
          const a=span(.08+.17*Math.abs(j),.96,q), k=(.43+.18*tier-.11*Math.abs(j))*a;
          stamp(g,'frost',m,j*8,7,.44*f,j<0);
          shard(g,j*7,6-8*k,k,j<0);
        }
      }else if(mode==='tempest'){
        for(let i=0;i<4;i++){const a=span(.10*i,.92,q), y=-24+(i%3)*4+q*q*(15+(i%2)*6);shard(g,(i-1.5)*(10-3*q),y,a*(.61+.12*(i%2)),i%2===0);}
      }else {
        const f=span(.02,.62,q), rush=span(.58,1,q);
        const x=sign*lerp(-17,0,rush*rush), y=-3-hump(rush)*3;
        shard(g,x,y,(.40+tier*.19)*f,sign>0,true);
        if(q<.75)stamp(g,'frost',m,x-sign*3,y,.35*f,flip);
        if(rush>.1)g.line(p[3],x-sign*8,y+3,x-sign*14,y+2);
      } return;
    }
    const life=fade(.03,.39,u);
    if(life>0) {
      if(mode==='spire') for(let j=-1;j<=1;j++)shard(g,j*7,4-6*life,life*(.62+.21*tier-.16*Math.abs(j)),j<0);
      else if(mode==='tempest')for(let i=0;i<3;i++)shard(g,(i-1)*8,-3+u*10,life*(.73+.16*tier),i===2);
      else shard(g,1,0,life*(.7+.16*tier),sign>0,true);
    }
    debris(g,m,'chip',span(.035,.92,u),23+tier,4+tier*2,seed);
    const frostSize=hump(span(.08,1,u));
    for(let j=0;j<(tier>1?3:2);j++) {
      stamp(g,'frost',m,(j-1)*7,8+(j%2)*3,frostSize*(.49+.1*tier),j===0, j%2);
    }
    if(u<.52)cross(g,p,-4,0,4*fade(.04,.49,u));
  }

  function fissure(g,p,x,l,y) {
    const pts=[[x-l,y+2],[x-l*.44,y-1],[x-l*.22,y+2],[x+l*.16,y-2],[x+l*.44,y],[x+l,y-2]];
    g.path(p[0],pts,3);g.path(p[3],pts.map(([px,py])=>[px,py+1]),1); 
  }
  // The slab is drawn from below: broken teal-grey capstone above burnt amber bedding.
  // Cracks cut across the bedding, not around it. The toe stays pinned to the floor
  // while the far edge rises; this makes the plate feel hinged rather than floating.
  function faultSlab(g,p,x,foot,w,h,dir,vein) {
    if(h<1||w<2)return;
    const px=(a,b)=>[x+dir*a*w,foot+b*h];
    const face=(color,...coords)=>g.poly(color,coords.map(([a,b])=>px(a,b)));
    const stroke=(color,width,...coords)=>g.path(color,coords.map(([a,b])=>px(a,b)),width);
    face(p[0],[-.63,.03],[-.7,-.32],[-.44,-.68],[-.43,-.82],[.24,-1],
      [.53,-.95],[.64,-.79],[.45,-.55],[.5,-.46],[.12,-.14],[-.22,.11]);
    face(p[8],[-.58,-.32],[-.40,-.64],[-.40,-.8],[.22,-.95],[.54,-.82],
      [.35,-.58],[.39,-.50],[.05,-.23],[-.26,-.04]);
    face(p[9],[-.62,-.35],[-.4,-.68],[-.37,-.79],[.25,-.94],[.51,-.83],[.15,-.70],[-.07,-.44]);
    face(p[10],[-.40,-.79],[.24,-.99],[.51,-.89],[.28,-.81],[-.16,-.69],[-.31,-.66]);
    stroke(p[11],1,[-.35,-.79],[-.06,-.87],[.08,-.87],[.28,-.95]);
    face(p[3],[-.62,-.25],[-.21,-.35],[.06,-.48],[.20,-.47],[.40,-.58],
      [.36,-.45],[.09,-.32],[-.15,-.26],[-.4,-.13],[-.61,-.13]);
    stroke(p[5],1,[-.56,-.24],[-.30,-.28],[-.12,-.32],[.08,-.42]);
    face(p[2],[-.54,-.10],[-.21,-.18],[.01,-.27],[.15,-.28],[-.08,-.09],[-.23,.03],[-.46,.03]);
    stroke(p[1],2,[.22,-.91],[.13,-.75],[.16,-.66],[.02,-.59],[.08,-.52],[-.08,-.39],[-.10,-.30]);
    if(vein)stroke(p[11],1,[.22,-.91],[.16,-.79],[.20,-.71],[.08,-.62]);
  }
  function stratum(g,s,level,shake) {
    const {p,tier,flip,mode}=s,sign=flip?-1:1;
    const height=(mode==='spire'?24:22)+2*tier;
    const wave0=span(.02,.80,level), wave1=span(.14,.91,level),wave2=span(.32,1,level);
    const kick=shake?1:0;
    if(wave0>.01)faultSlab(g,p,sign*(-9-kick),9,11+3*wave0,(height*.62)*wave0,sign,false);
    if(wave2>.01)faultSlab(g,p,sign*(11+kick),10,11+3*wave2,(height*.78)*wave2,-sign,false);
    if(wave1>.01)faultSlab(g,p,sign,10+kick,14+4*wave1,height*wave1,sign,true);
  }
  function earth(g,s) {
    const {m,p,mode,q,u,pre,tier,flip,seed}=s,sign=flip?-1:1;
    if(pre) {
      if(mode==='projectile') {
        const r=span(.48,1,q);const x=sign*lerp(-17,0,r*r), y=-2-hump(q)*13+r*4;
        stamp(g,'rock',m,x,y,(.37+.17*tier)*span(.0,.32,q),flip, r>.43?1:0);
        if(tier>1)stamp(g,'grit',m,x-sign*8,y+7,.41+q*.23);
      }else {
        fissure(g,p,0,3+q*20,10);
        const heave=.10+.86*span(.06,.98,q);
        stratum(g,s,heave,false);
        for(let i=-1;i<=1;i+=2) {
          const a=span(.19,.80,q); 
          if(a>0) stamp(g,'grit',m,i*(11+q*4),7-Math.sin(a*Math.PI)*5,.33+.22*a,i<0);
        }
      }return;
    }
    const sustain=fade(.25,.87,u);
    fissure(g,p,0,Math.max(1,(18+tier*2)*fade(.70,.97,u)),10);
    if(sustain>0){
      if(mode==='projectile')stamp(g,'rock',m,1,1,(.47+.11*tier)*sustain,flip,1);
      else stratum(g,s,sustain,u<.16);
    }
    debris(g,m,'grit',u,24+tier,4+tier*2,seed);
    haze(g,m,span(.04,1,u),tier>1?4:2,true);
  }
  const forks = [
    [[-8,-30],[-4,-24],[-6,-18],[1,-19],[-1,-12],[4,-12],[1,-5],[3,-6],[0,2]],
    [[7,-31],[8,-25],[4,-19],[7,-20],[2,-13],[5,-13],[-2,-7],[1,-8],[0,2]],
    [[-2,-30],[2,-22],[-2,-18],[-1,-15],[3,-17],[1,-11],[5,-12],[1,-6],[0,2]]
  ];
  function fork(g,p,which,x,y,k,amount,after) {
    const src=forks[which%3], path=src.map(([px,py])=>[x+px*k,y+py*k]);
    const count=1+Math.ceil((path.length-1)*clamp(amount)); if(count<2)return;
    const points=path.slice(0,count);
    g.path(p[1],points,after?2:4);g.path(p[after?2:4],points,after?1:2);
    if(!after)g.path(p[6],points,1);
    if(count>4) {
      const at=points[3], dir=which%2===0?1:-1;
      g.path(p[after?2:4],[at,[at[0]+dir*6*k,at[1]+k],[at[0]+dir*4*k,at[1]+4*k],[at[0]+dir*12*k,at[1]+6*k]],1);
      if(count>6)g.path(p[after?1:5],[points[5],[points[5][0]-dir*3*k,points[5][1]+3*k],[points[5][0]-dir*7*k,points[5][1]+3*k]],1);
    }
  }
  // Electricity follows two separate downward leaders. Horizontal arcs attach at
  // fixed junctions, then break from the top when the charge drains to ground.
  function lightningCage(g,p,f,tail,cold) {
    if(f<=0 || tail>.92)return;
    const outer=tail>.29?p[1]:p[2], edge=tail>.33?p[2]:p[4], core=cold||tail>.19?p[3]:p[6];
    const stitch=(pts,delay)=>{
      const k=span(delay,1,f),end=Math.ceil((pts.length-1)*k);
      if(end<1)return;
      const from=tail>.48?Math.floor(pts.length*span(.48,1,tail)):0;
      const part=pts.slice(from,end+1);if(part.length<2)return;
      g.path(outer,part,3);g.path(edge,part,2);
      if(f>.67&&tail<.53)g.path(core,part,1);
    };
    stitch([[-13,-20],[-10,-17],[-13,-12],[-11,-12],[-14,-5],[-11,-6],[-13,1],[-11,3],[-12,8]],0);
    stitch([[12,-20],[14,-16],[11,-11],[13,-12],[10,-6],[14,-4],[12,1],[14,3],[11,8]],.15);
    stitch([[-13,-12],[-8,-14],[-5,-12],[-1,-14],[2,-12],[6,-13],[11,-11]],.20);
    stitch([[-14,-5],[-8,-6],[-9,-4],[-3,-3],[0,-5],[2,-4],[6,-7],[10,-6]],.35);
    stitch([[-13,1],[-9,3],[-5,2],[-2,4],[3,2],[5,4],[12,1]],.52);
    if(f>.66&&tail<.45){
      g.path(edge,[[-5,-12],[-6,-8],[-3,-9],[-3,-6]],1);
      g.path(edge,[[6,-7],[4,-4],[6,-4],[4,0]],1);
    }
  }
  function storm(g,s) {
    const {m,p,mode,q,u,pre,tier,flip,seed}=s,sign=flip?-1:1, which=(seed>>>3)%3;
    if(pre){
      if(mode==='tempest'){
        const f=span(.01,.49,q);
        stamp(g,'thunderhead',m,-4,-23,f*(.65+.16*tier),flip);
        stamp(g,'thunderhead',m,7,-21,.54*f,!flip);
        if(q>.36){for(let j=0;j<5;j++){const xx=-12+j*6,yy=-15+((j*3+Math.floor(q*14))%8);g.line(p[9],xx,yy,xx-2,yy+4);}}
        if(q>.60)fork(g,p,which,-2,0,.76,span(.60,1,q),true);
      } else if(mode==='cage') {
        for(let i=-1;i<=1;i+=2) {
          stamp(g,'spike',m,i*(14-2*q),6,span(0,.55,q)*(.72+.10*tier),i<0);
          if(q>.25)stamp(g,'spike',m,i*13,-18,span(.25,.75,q)*.42,i<0,2);
        }
        lightningCage(g,p,span(.16,.98,q),0,true);
      } else{
        const f=span(.12,1,q);const x=sign*lerp(-19,-2,f*f), y=lerp(-11,-2,f);
        stamp(g,'spike',m,x,y,(.46+.11*tier)*span(.01,.65,q),flip,flip?3:1);
        if(q>.25)g.path(p[4],[[x-sign*9,y-3],[x-sign*5,y+1],[x-sign*4,y-1],[x-sign,y]],1);
      }
      return;
    }
    if(mode==='tempest'&&u<.63)stamp(g,'thunderhead',m,-3,-21,(.7+.11*tier)*fade(.28,.63,u),flip);
    if(mode==='cage'){
      lightningCage(g,p,1,u,s.reduced);
      if(u<.17&&!s.reduced)cross(g,p,-2,-4,4);
    } else if(u<.55){
      const k=mode==='projectile'?.65:mode==='cage'?.82:1;
      fork(g,p,which,0,1,k,1,s.reduced||u>.19);
      if(mode==='cage'||(mode==='tempest'&&tier>1))fork(g,p,which+1,sign*(mode==='cage'?10:9),1,.62,1,true);
      if(!s.reduced && u<.19){stamp(g,'splash',m,0,3,.68+.08*tier,flip);cross(g,p,-2,-1,3);}
    }
    if(u>.15&&u<.85) {
      const k=fade(.35,.85,u),j=4+6*k;
      g.path(p[3],[[-j,-8],[-j-3,-4],[-j+1,-5],[-j,-1],[-j+3,2]],1);
      g.path(p[4],[[j,-3],[j+2,1],[j,0],[j+1,5],[j-2,6]],1);
      if(mode==='cage')for(let i=-1;i<=1;i+=2)stamp(g,'spike',m,i*11,1,k*.64,i<0);
    }
    for(let j=0;j<3+tier;j++){
      const v=span(.09*(j%3),1,u);if(v>0&&v<.91)cross(g,p,(j%2?-1:1)*(6+(j%4)*2+9*v),5-v*(8+(j%3)*5),Math.max(1,2.3*(1-v)));
    }
  }

  function foam(g,p,x,y,r,side) {
    if(r<2)return;
    const a=side<0?3.27:.12, b=side<0?5.91:2.72;
    g.arc(p[3],x,y+1,r,Math.max(2,r*.26),a,b,2);
    g.arc(p[5],x,y,r,Math.max(2,r*.26),a,b,1);
    g.arc(p[6],x,y,r,Math.max(2,r*.26),a+.47,b-.84,1);
  }
  function water(g,s) {
    const {m,p,mode,q,u,pre,tier,flip,seed}=s,sign=flip?-1:1;
    if(pre){
      if(mode==='undertow'){
        const f=span(.02,.93,q);
        foam(g,p,0,6,(6+q*14)*f,-1);foam(g,p,0,7,(4+q*9)*f,1);
        for(let i=-1;i<=1;i+=2){
          const x=i*(13-q*4), y=3-i*3;stamp(g,'wave',m,x,y,(.31+.27*q)*f,i===1);
        }
      }else if(mode==='field'){
        stamp(g,'wave',m,sign*lerp(-15,-4,q),2-4*q,span(.02,.70,q)*(.57+.2*tier),flip);
      }else{
        const f=span(.03,.96,q), x=lerp(-19,0,f*f)*sign, y=-4-6*hump(f);
        for(let i=2;i>=0;i--)stamp(g,'drop',m,x-sign*i*3,y-i*2,f*(.65+.13*tier-i*.15),flip,1);
        if(q>.50)g.path(p[4],[[x-sign*12,y-5],[x-sign*8,y-3],[x-sign*5,y-3]],1);
      }
      return;
    }
    const rise=span(0,.23,u), life=fade(.26,.73,u), tail=span(.12,.99,u);
    if(mode==='undertow') {
      for(let j=-1;j<=1;j+=2){
        stamp(g,'wave',m,j*(7-2*rise),-2-j*3-rise*2,(.65+.14*tier)*life,j===1);
        foam(g,p,0,6,Math.max(1,(18-8*rise)*life),j);
      }
    } else if(mode==='field')stamp(g,'wave',m,sign*(1+rise*3),-2-rise*3,(.69+.17*tier)*life,flip);
    if(life>0)stamp(g,'splash',m,1,3-rise*4,(.74+.13*tier)*life,flip);
    for(let i=0;i<5+tier;i++){
      const f=span((i%3)*.045,.91+(i%3)*.03,u);if(f>=1)continue;
      const x=(i%2?1:-1)*(3+f*(10+(i*5+seed%5)%12));
      const y=4-hump(f)*(10+(i*4)%12)+4*f;
      stamp(g,'drop',m,x,y,(.3+.12*(i%3))*fade(.6,1,f),i%2===1,f>.53?2:0);
    }
    if(tail>0&&tail<.98){
      foam(g,p,-3,8,(4+13*tail)*fade(.72,1,tail),1);
      if(tier>1)foam(g,p,6,11,(3+9*tail)*fade(.68,.98,tail),-1);
    }
  }

  function gust(g,p,x,y,r,shift,k=1) {
    if(r<2)return;
    const pts=Array.from({length:11},(_,i)=>{
      const a=shift+i*.23;return [x+Math.cos(a)*r,y+Math.sin(a)*r*.43-i*.25];
    });
    g.path(p[2],pts,k*3);
    g.path(p[4],pts.slice(2,10),k*2);
    g.path(p[6],pts.slice(4,9),1);
  }
  function wind(g,s) {
    const {m,p,mode,q,u,pre,tier,flip}=s,sign=flip?-1:1;
    if(pre){
      const f=span(.04,.75,q),spin=q*4, sweep=span(.62,1,q);
      if(mode==='lance'){
        const x=sign*(-17+17*sweep),y=4-9*sweep;
        stamp(g,'wing',m,x,y,f*(.50+.19*tier),flip);
        if(f>.63)gust(g,p,x-sign*5,y+3,7,2.5+spin*.22);
      }else{
        for(let j=0;j<(tier>1?3:2);j++){
          const y=5-j*5-q*2,r=(6+3*j)*f;
          gust(g,p,0,y,r,spin+j,1);
          stamp(g,'wing',m,Math.cos(spin+j)*r,y+Math.sin(spin+j)*r*.43,f*(.28+.06*j),j%2===0);
        }
      }return;
    }
    const rise=span(0,.4,u), life=fade(.29,.94,u), a=u*4.7+1;
    for(let j=0;j<(mode==='lance'?2:3);j++){
      const r=(8+3*j+3*rise)*life,y=5-j*5-u*7;
      gust(g,p,0,y,r,a+j,life);
      if(u<.64)stamp(g,'wing',m,Math.cos(a+j)*r,y+Math.sin(a+j)*r*.43,.45*life,j%2===0);
    }
    if(u<.39)stamp(g,'wing',m,0,-3,(.80+.16*tier)*fade(.06,.39,u),flip,mode==='lance'?0:1);
  }
  function leaf(g,s) {
    const {m,p,mode,q,u,pre,tier,flip}=s,sign=flip?-1:1;
    if(pre){
      if(mode==='root'){
        for(let j=0;j<3;j++){
          const f=span(j*.17,.95,q),x=(j-1)*7;
          stamp(g,j===1?'sprout':'thorn',m,x+sign*2,7-f*5,f*(.5+.1*tier),j===2);
          if(f>.56)stamp(g,'bladeLeaf',m,x+(j===2?-4:4),6-f*4,f*.45,j===2);
        }
      }else{
        for(let j=0;j<(mode==='field'?3:1);j++){
          const f=span(j*.11,.97,q),x=sign*(lerp(-17,j*3,f*f)),y=3-9*hump(f)-j*4;
          stamp(g,'bladeLeaf',m,x,y,(.52+.13*tier)*span(.02,.5,f),flip, f>.78?1:0);
          if(f>.42)g.line(p[3],x-sign*8,y+2,x-sign*12,y+3);
        }
      }return;
    }
    const life=fade(.29,.81,u);
    if(mode==='root'){
      for(let i=-1;i<=1;i++){
        const x=i*8;stamp(g,i===0?'sprout':'thorn',m,x,4-6*life,life*(.75+.15*tier),i>0);
        stamp(g,'bladeLeaf',m,x+(i>0?-4:4),5,life*.53,i>0);
      }
    }else if(mode==='field'){
      gust(g,p,0,2,16*life,1+u*4);
      stamp(g,'bladeLeaf',m,-2,-1,life*(.71+.14*tier),flip);
    }else stamp(g,'bladeLeaf',m,2,-1,life*(.66+.13*tier),flip,1);
    for(let j=0;j<3+tier;j++){
      const f=span(j%2*.06,1,u); if(f<=0||f>=.97)continue;
      const a=j*1.6+f*2.2;
      stamp(g,'bladeLeaf',m,Math.cos(a)*(4+16*f),2+Math.sin(a)*(3+8*f)-hump(f)*7,(.31+.05*(j%3))*fade(.55,.98,f),j%2===0,Math.floor(3*f+j)%4);
    }
  }

  function bladeOfLight(g,p,x,y,dx,dy,w) {
    const length=Math.hypot(dx,dy);if(length<2)return;
    const px=-dy/length*w, py=dx/length*w;
    const tip=[x+dx,y+dy],a=[x+dx*.24+px,y+dy*.24+py], b=[x+dx*.36-px,y+dy*.36-py];
    g.poly(p[2],[[x,y],a,tip,b]);g.poly(p[4],[[x,y],a,tip]);g.line(p[6],x+dx*.27,y+dy*.27,...tip);
  }
  function light(g,s){
    const {m,p,mode,q,u,pre,tier,flip}=s, sign=flip?-1:1;
    if(pre){
      if(mode==='lens'){
        const opening=span(.03,.64,q);
        stamp(g,'lens',m,0,-13,opening*(.54+.12*tier),flip);
        if(q>.32){for(let i=-1;i<=1;i+=2) {const x=i*(13-5*q);g.path(p[3],[[x-i,-15],[x+i*2,-13],[x,-10]],2);}}
        if(q>.62)bladeOfLight(g,p,0,-10,0,9*span(.62,1,q),1);
      }else if(mode==='fan'){
        for(let i=-2;i<=2;i++){const v=span(.09*Math.abs(i),.9,q);
          stamp(g,'ray',m,i*(7-3*q),-19+8*q, v*(.45+.1*tier),i<0,2);}
      }else {
        const r=span(.40,1,q);
        stamp(g,'ray',m,sign*lerp(-20,0,r*r),-11+11*r,(.50+.10*tier)*span(.01,.56,q),flip,flip?3:1);
        if(r>.18)cross(g,p,sign*lerp(-20,0,r*r)-sign*4,-13+11*r,2);
      }return;
    }
    const glow=fade(.17,.63,u), outward=span(0,.54,u), life=fade(.48,.96,u);
    if(mode==='lens' && glow>.05) {
      stamp(g,'lens',m,0,-15,(.57+.12*tier)*glow,flip);
      bladeOfLight(g,p,0,-15,1,19*glow,2.5*glow);
    }else if(mode==='fan'){
      for(let i=-2;i<=2;i++){
        const k=(.61+.08*tier)*glow;stamp(g,'ray',m,i*(5+outward),-4+Math.abs(i)*2+outward*5,k,i<0,2);
      }
    }else if(glow>0)stamp(g,'ray',m,0,0,(.67+.11*tier)*glow,flip,flip?3:1);
    if(glow>0){
      for(let i=0;i<4;i++){const angle=-2.65+i*1.55,r=8*glow+4;
        bladeOfLight(g,p,0,1,Math.cos(angle)*r,Math.sin(angle)*r,1.4*glow);}
    }
    for(let j=0;j<3+tier;j++) {
      const a=j*1.58+.48;cross(g,p,Math.cos(a)*(6+10*outward),1+Math.sin(a)*9-u*5,Math.min(4,1.5+tier*.63)*life);
    }
  }

  function dark(g,s){
    const {m,p,mode,q,u,pre,tier,flip}=s,sign=flip?-1:1;
    if(pre){
      if(mode==='eclipse'){
        const f=span(.04,.78,q), close=span(.59,1,q);
        stamp(g,'iris',m,0,-8,(.6+.15*tier)*f,flip);
        for(let i=-1;i<=1;i+=2){stamp(g,'nightWing',m,i*(12-5*close),-6+2*close,f*(.43+.12*tier),i===1);}
      }else if(mode==='field'){
        for(let j=-1;j<=1;j++){const f=span(.12*Math.abs(j),.90,q);
          stamp(g,'nightWing',m,j*8,-12-3*Math.abs(j)+5*f,f*(.57+.14*tier),j<0,2);}
      }else{
        const f=span(.02,.63,q),rush=span(.50,1,q);
        stamp(g,'nightWing',m,sign*(-17+17*rush*rush),-8+rush*9,f*(.54+.14*tier),flip,flip?0:2);
        if(q>.3&&q<.85)stamp(g,'nightWing',m,sign*(-21+12*rush),-10+rush*7,f*.38,flip,flip?0:2);
      }return;
    }
    const life=fade(.26,.74,u), tail=span(.15,.98,u);
    if(mode==='eclipse'){
      stamp(g,'iris',m,0,-5,(.77+.14*tier)*life,flip);
      for(let i=-1;i<=1;i+=2){stamp(g,'nightWing',m,i*9*(1-u),-2+2*u,life*.64,i<0,2);}
    }else if(mode==='field'){
      for(let i=-1;i<=1;i++){stamp(g,'nightWing',m,i*8,-4+u*9,life*(.69+.12*tier),i<0,2);}
    }else stamp(g,'nightWing',m,0,0,life*(.69+.16*tier),flip,flip?0:2);
    if(u<.43){
      const f=fade(.12,.43,u);g.path(p[0],[[-10*f,-7*f],[-4*f,-3*f],[-2*f,-5*f],[1,1],[5*f,1],[10*f,8*f]],3);
      g.path(p[5],[[-8*f,-6*f],[-2*f,-2*f],[-2*f,-4*f],[0,0]],1);
    }
    for(let i=0;i<3+tier;i++){
      const a=i*1.74+tail, sz=(.25+.09*(i%3))*fade(.60,1,tail);
      stamp(g,'nightWing',m,Math.cos(a)*(6+13*tail),2+Math.sin(a)*(3+6*tail)-tail*8,sz,i%2===0,Math.floor(tail*3+i)%4);
    }
  }

  function neutral(g,s){
    const {m,p,mode,q,u,pre,tier,flip}=s,sgn=flip?-1:1;
    if(pre){
      const x=mode==='projectile'?sgn*lerp(-17,0,span(.4,1,q)**2):0;
      const y=mode==='projectile'?-8+8*q:-10+5*q;
      stamp(g,'prism',m,x,y,span(.03,.65,q)*(.58+.16*tier),flip);
      if(mode!=='projectile')for(let i=-1;i<=1;i+=2)stamp(g,'ray',m,i*(11-5*q),y,.43*span(.1,.8,q),i<0,i<0?1:3);
    }else{
      const life=fade(.15,.67,u);stamp(g,'prism',m,0,-2,life*(.7+.15*tier),flip);
      debris(g,m,'chip',u,20,4+tier,4);
      if(u<.46)for(let i=-1;i<=1;i++)cross(g,p,i*7,-7+i*3,3*life);
    }
  }

  const drawers={fire,ice,earth,storm,water,wind,leaf,light,dark,neutral};
  function draw(g,d,t,seed=0) {
    const material=d.material,renderer=drawers[material];
    if(!renderer||t<=0||t>=1)return false;
    const at=Math.max(.12,Math.min(.88,d.impact||.52)), pre=t<at;
    const q=clamp(t/at), u=clamp((t-at)/(1-at));
    const variant=Number.isFinite(d.variant)?d.variant:0;
    const state={m:material,p:palettes[material],mode:profile(d),q,u,pre,
      tier:Math.max(1,Math.min(3,d.tier||1)),flip:Boolean(variant&1),seed:seed>>>0,reduced:!!d.reduced};
    renderer(g,state);
    return true;
  }
  window.PixelElements=Object.freeze({draw,profile});
})();
