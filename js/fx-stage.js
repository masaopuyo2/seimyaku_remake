// Scenic effects occupy the space around the targets. The small shapes are authored masks,
// scanned once and enlarged with hard pixel edges, just like the monster portraits.
window.BattleStageArt = (() => {
  'use strict';
  const art={
    basalt: [
      '..112222211..........','..126656532211.......','.126987665533211.....',
      '12667897665433221....','155667777665433321...','133445554444333321...',
      '.123887544332223221..','..12455548873322221..','...122433335554321...',
      '....11223342222321...','......11112222221....','..........111111.....'
    ],
    spall: ['....112211.','...178651.','..1788541.','.1476531..','1134431...','.12231....','..111.....'],
    vent:[
      '.........1.....','.....1..141....','....141.1451...','....14511451...',
      '...1456514561..','..14587656761..','.1258976765451.','12367876654321.',
      '.1245655543321.','..12333332221..','....12221111...'
    ],
    vane:['......1.....','.....191....','....18761...','...187651...','..1856561...',
      '.18565641...','156565431...','.16565431...','..1554331...','...13431....','....121.....'],
    breaker:['.........1111.....','......111788811...','....11788776691...','...1788755446771..',
      '..17887654433111..','.178766544321.....','178766554321......','178766655433111...',
      '178886665554332111','.11788877766554331','...111117888655431','........111111111.'],
    prong:['.....11...','....1891..','....1781..','...17681..','...16751..','..176751..',
      '..165541..','.1765431..','16554331..','.112221...'],
    foliage:['.11..............','14711....11......','1765711.1871.....','.16567517871.....',
      '..1267667561.....','....125775511....','.....126533571...','.......15587651..',
      '.......11456751..','.........112321..','...........1111..'],
    disc:['........111111........','......1155667611......','....11578999877611....',
      '...1578987665578751...','..157886533333457851..','.15787653343322368751.',
      '.15776534454322356851.','1578753345543223348751','1577653344432222237851',
      '1577653322332222237851','1577654332232222237851','1577655433332222337851',
      '1578765554332223348751','.15787655443322356851.','.15788765554334568751.',
      '..157888765555678751..','...1578988777788751...','....11578999988711....',
      '......1157887511......','........111111........'],
    prism:['........1......','.......191.....','......18981....','.....178981....',
      '....1756971....','...175569761...','..1455568761...','.14454556661...',
      '..13444455651..','...1333344651..','....112233441..','......112231...','........111....']
  };
  const inks={
    fire:['#3b293c','#633042','#883d45','#ad4a3e','#d7613b','#ef8648','#faab5b','#ffd18c','#fff0b0'],
    ice:['#28334c','#374f66','#426985','#54859b','#6ea2b0','#89bfc4','#acd7d1','#d0e8df','#f2f6e6'],
    storm:['#2b2b4b','#4c3b65','#6a4c78','#885d7d','#b78774','#d5a565','#eabe77','#f5d996','#fff0b6'],
    earth:['#272b38','#3e3740','#605044','#7a5b48','#976f53','#b38c61','#c8ac79','#dcc99c','#f3d99a'],
    water:['#24334c','#284662','#395c7a','#3c7590','#458ba1','#56a3af','#78bdb9','#b1d6c9','#e9f0d6'],
    wind:['#273846','#34545a','#42676b','#568479','#6aa387','#84b997','#afd0a7','#d1e2b8','#edf2ce'],
    leaf:['#29353a','#354d43','#446345','#577846','#709454','#8caa5f','#b5c079','#d2d594','#e9e3ad'],
    light:['#424051','#665163','#86616a','#a4776b','#bd8c71','#d5aa79','#e4c480','#eeda9c','#fff1c1'],
    dark:['#242139','#322a4c','#41335b','#534069','#6a4e7f','#825f91','#a781a7','#c9a2bd','#e9c6ca']
  };
  const cache=new Map();
  function stamp(g,key,material,x,y,scale,flip=false){
    const token=material+'/'+key;
    let canvas=cache.get(token);
    if(!canvas){
      const rows=art[key],pal=inks[material];
      canvas=document.createElement('canvas');canvas.width=Math.max(...rows.map(r=>r.length));canvas.height=rows.length;
      const c=canvas.getContext('2d');
      rows.forEach((row,y)=>Array.from(row).forEach((chr,x)=>{
        if(chr!=='.'){c.fillStyle=pal[Number(chr)-1];c.fillRect(x,y,1,1);}
      }));
      cache.set(token,canvas);
    }
    const c=g.ctx,w=Math.max(1,Math.round(canvas.width*g.s*scale)),h=Math.max(1,Math.round(canvas.height*g.s*scale));
    const left=Math.round(g.x+x*g.s-w/2),top=Math.round(g.y+y*g.s-h/2);
    if(flip){c.save();c.translate(left+w,top);c.scale(-1,1);c.drawImage(canvas,0,0,w,h);c.restore();}
    else c.drawImage(canvas,left,top,w,h);
  }

  const limit=x=>Math.min(1,Math.max(0,x));
  const phase=(a,b,t)=>limit((t-a)/(b-a));
  function paint(g,d,t){
    const material=d.material==='double'?d.elementMaterial:d.material;
    if(!inks[material])return;
    const high=d.tier>=3,all=d.all;
    if(!high && !all)return;
    const impact=d.impact,pre=limit(t/impact),u=phase(impact,1,t);
    const rise=phase(.12,.72,pre),alive=1-phase(.48,.95,u);
    if(rise<.04||alive<.03)return;
    const p=inks[material],loud=d.strength==='ultimate',extent=high?27:21;
    if(material==='dark' && (loud||d.motif==='eclipse')){
      // A pitted stellar body appears to the side. Its illuminated limb breaks into vanes.
      const x=-extent+6*pre,y=-18+2*pre;
      if(u<.46){
        stamp(g,'disc',material,x,y,(loud?.95:.68)*rise*(1-phase(.25,.55,u)));
        const rim=6.2+(loud?2:0);
        for(let j=0;j<3;j++){
          const a=t*4.1+j*2.1;
          stamp(g,'spall',material,x+Math.cos(a)*rim*1.7,y+Math.sin(a)*rim*.5, .32*rise);
        }
      }else for(let j=0;j<4;j++){
        const a=.6+j*1.4;
        stamp(g,'vane',material,x+u*13*Math.cos(a),y+u*9*Math.sin(a),.47*alive,j%2===1);
      }
      return;
    }
    for(const dir of [-1,1]){
      const lane=dir*extent;
      switch(material){
        case 'earth': case 'fire':{
          const flame=material==='fire';
          const shift=phase(dir>0?.14:0,1,pre);
          const foot=12+2*(dir>0);
          const lever=flame?shift*.35+Math.sin(Math.PI*u)*.75:shift*.6+Math.sin(Math.PI*u)*.7;
          stamp(g,'basalt',flame?'earth':material,lane*.74+dir*u*7,foot-3*lever,(.30+.51*lever)*alive,dir<0);
          if(flame)stamp(g,'vent',material,lane*(.85+u*.4),foot-1-8*shift-7*Math.sin(Math.PI*u),
            (.27+shift*.55+Math.sin(Math.PI*u)*.30)*alive,dir<0);
          else{
            stamp(g,'spall',material,lane*(.60+u*.7),foot-3-12*Math.sin(Math.PI*u),(.38+.33*lever)*alive);
            g.path(p[5],[[dir*4,foot+1],[dir*11,foot],[dir*14,foot-2],[lane,foot-1]],1);
          }
          break;
        }
        case 'ice': case 'light':{
          const near=material==='ice',shape=near?'prong':'prism';
          const height=near?9:-10;
          stamp(g,shape,material,lane*(.77+u*.30),height-4*rise-4*Math.sin(Math.PI*u),
            (near?1:.63)*rise*alive,dir<0);
          if(near && high)stamp(g,shape,material,lane*(.95+u*.24),height-3, .67*rise*alive,dir>0);
          break;
        }
        case 'storm':{
          // Two conductors prime opposite shoulders before the central discharge.
          stamp(g,'prong',material,lane*.76,10-4*rise,(high?.8:.54)*rise*alive,dir>0);
          if(pre>.55&&u<.50){
            const cx=lane*.76,off=(Math.floor(t*17)%2)*2;
            g.path(p[2],[[cx,4],[cx-3*dir,-1],[cx+off*dir,-4],[cx-5*dir,-9],[cx-5*dir,-13]],2);
            g.path(p[7],[[cx,4],[cx-3*dir,-1],[cx+off*dir,-4],[cx-5*dir,-9]],1);
          }
          break;
        }
        case 'water':case 'wind':case 'leaf':{
          const leaf=material==='leaf';
          const shape=leaf?'foliage':material==='water'?'breaker':'vane';
          const x=dir*(extent+5-8*pre+8*u),y=(leaf?6:1)-7*Math.sin(pre*Math.PI)+5*u;
          stamp(g,shape,material,x,y,(high?.90:.64)*rise*alive,dir>0);
          break;
        }
      }
    }
  }
  return Object.freeze({paint});
})();
