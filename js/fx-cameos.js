// Pixel props painted at their native resolution. One foreground subject is shared by the
// formation, while the material effect lands on each affected unit individually.
window.BattleCameos = (() => {
  'use strict';
  const props = {
    fox: {
      colors:['#372539','#66324b','#a14247','#d25836','#ec8e41','#f6c268','#cb9479','#f1d5ac','#fff1d3'],
      pixels:[
        '.11...................11.', '.131................131.', '.14211............11241.',
        '.1435211........1125341.', '.1427782111111112877211.',
        '..123788875555788873221.', '..12288559989955888221..',
        '...128959959959598821...', '...188343998993438881...',
        '...185229899989225881...', '..18822118858811228881..',
        '.1888831118581113888881.', '18875383188588138537881.',
        '.117855885888858855871..','...178885885885888871...',
        '....1788888778888871....','.....12788711788721.....',
        '.......1277337721.......','.........178871.........','...........11...........']
    },
    hammer:{
      colors:['#202637','#403a49','#70534e','#aa7458','#d29a69','#f0c88a','#587184','#8ea4ac','#dae2cb'],
      pixels:['.........11111111111....','.......117777878889911..','.....11788889999998661..',
        '...1177889999966666541..','..18889999666665555441..','..18896665555544444331..',
        '..17865554443333333231..','..17865433442222222231..','..1177343433111111111...',
        '...111134421............','......134431............','.....113431.............',
        '.....156431.............','....115541..............','....145431..............',
        '...115541...............','...145431...............','..114541................',
        '..134431................','.114431.................','.13331..................','..111...................']
    },
    bell:{
      colors:['#29293b','#454059','#655469','#927161','#b29262','#d1b374','#e5ce89','#a1c6af','#fff2bb'],
      pixels:['........1111........','.......157651.......','.......181181.......','........1551........',
        '......11577511......','.....1369976531.....','.....1546675431.....','....134344434431....',
        '....148754334631....','....157976435631....','....148764435631....','...13454433434531...',
        '...14565555444431...','...18777666776531...','..1145434443444311..',
        '.137755533455577531.','15779777777777977631','11444445555554444411',
        '..1111333333331111..','........1851........','........1551........','.........11.........']
    },
    beacon:{
      colors:['#252d46','#494056','#735861','#99694d','#b48b62','#d8b87b','#76a4a5','#bbdfc4','#fff3be'],
      pixels:['..........11..........','.........1561.........','.......11365311.......','.....113486543311.....',
        '....15555777655551....','.....114999999411.....','......1498998941......','......1498998941......',
        '......1468778641......','.....117766667711.....','....13445555554431....','.....111155551111.....',
        '.......16777631.......','.......15887631.......','.......15566431.......','......1344445431......',
        '......1666555431......','......1887765531......','......1866114631......','.....138651145431.....',
        '.....135665555431.....','....11556666665511....','...1344555444455441...','...1111111111111111...']
    },
    shell:{
      colors:['#26304b','#3a4564','#56577e','#827599','#ae8ea6','#c5afa9','#7ab5be','#b2dcda','#fff1da'],
      pixels:['.......1111.1111.......','....111388717883111....','..1178388686868838711..',
        '.178886358858853688871.','17886383786868738368871','17886535858685853568871',
        '14758863567876536885741','.147586535676535685741.','..1475865357535685741..',
        '...124758556555857421..','....1243554444553421...','.....11223222322211....']
    },
    seal:{
      colors:['#30223c','#503044','#803b52','#ad4251','#c45a58','#e27d65','#ccac82','#f3d6a5','#fff2c9'],
      pixels:['.......11111.......','......1744471......','......1751151......','......1774471......',
        '......1135311......','....11775557711....','..1177775555577711.','..1544443555344451.',
        '..1543665556653451.','..1543656636653451.','..1543635633653451.','..1543666636653451.',
        '..1543553663653451.','..1543666636653451.','..1543333333333451.','..1554444444444551.',
        '..1177555555577711.','....111111111111...']
    },
    sail:{
      colors:['#253048','#3b435f','#58577a','#797296','#a59bb1','#d9c9b6','#a27a56','#cba26b','#f8dfab'],
      pixels:['...........11........','...........197111....','.........111788991...','........13517811.....',
        '.......13551781......','......1356517811.....','.....1356651785711...',
        '....135666517855531..','...1356666517856531..','..135666665178555531.',
        '.13555555551785555531','..111111111178111111.','....1123331178111....',
        '..1111477757777777711','..178998887887888771.','...1377755555557731..',
        '....12333344333321...','......1111111111.....']
    }
  };
  const casts = {
    signature783:'fox',signature823:'fox',fin_signature823:'fox',signature851:'fox',
    signature666:'bell',signature828:'bell',signature855:'bell',fin_signature855:'bell',
    signature805:'hammer',signature822:'hammer',signature829:'hammer',fin_signature829:'hammer',
    signature801:'beacon',fin_signature801:'beacon',signature818:'beacon',fin_signature830:'beacon',
    signature806:'shell',signature833:'shell',signature839:'shell',fin_signature839:'shell',
    signature831:'seal',fin_signature831:'seal',fin_signature834:'seal',signature820:'seal',
    signature788:'sail',signature836:'sail',fin_signature828:'sail',fin_signature833:'sail'
  };
  const cached = new Map();
  function image(prop){
    if(cached.has(prop))return cached.get(prop);
    const {pixels,colors}=props[prop],canvas=document.createElement('canvas');
    canvas.width=Math.max(...pixels.map(row=>row.length));canvas.height=pixels.length;
    const ctx=canvas.getContext('2d');
    for(let y=0;y<pixels.length;y++)for(let x=0;x<pixels[y].length;x++){
      const i=Number(pixels[y][x]);
      if(i){ctx.fillStyle=colors[i-1];ctx.fillRect(x,y,1,1);}
    }
    cached.set(prop,canvas);return canvas;
  }
  function stamp(g,prop,x,y,s,opacity=1,lean=0){
    const src=image(prop),ctx=g.ctx,unit=g.s*s;
    const w=Math.max(1,Math.round(src.width*unit)),h=Math.max(1,Math.round(src.height*unit));
    ctx.save();ctx.globalAlpha*=opacity;ctx.imageSmoothingEnabled=false;
    // A scanline shear gives the bell its swing without antialiasing the pixel edge.
    const top=Math.round(g.y+y*g.s-h/2),left=Math.round(g.x+x*g.s-w/2);
    if(Math.abs(lean)<.1)ctx.drawImage(src,left,top,w,h);
    else for(let row=0;row<src.height;row++){
      const a=Math.round(row*h/src.height),b=Math.round((row+1)*h/src.height);
      if(b>a)ctx.drawImage(src,0,row,src.width,1,left+Math.round(row/src.height*lean*unit),top+a,w,b-a);
    }
    ctx.restore();
  }
  const limit=(x,min,max)=>Math.max(min,Math.min(max,x));
  function play(g,prop,t,impact){
    const u=limit(t/impact,0,1),tail=limit((t-impact)/(1-impact),0,1);
    const alpha=u<.18?.35+u*3.6:1;
    if(prop==='hammer'){
      if(tail>.46)return;
      // A raised hammer descends in three progressively wider-spaced positions.
      const drop=Math.pow(limit((u-.54)/.46,0,1),2);
      stamp(g,prop,-8+drop*9,-17+16*drop-6*tail,1,alpha*(1-tail),-5+drop*6);
    }else if(prop==='fox'){
      if(tail>.48)return;
      const sway=Math.round(Math.sin(u*2.6)*3);
      if(u>.42&&u<.92)stamp(g,prop,-11,-9,.61,.53,-2);
      stamp(g,prop,sway+tail*11,-14+Math.sin(u*Math.PI)*3-tail*8,.70+.26*u,alpha*(1-tail*1.8));
    }else if(prop==='shell'){
      if(tail>.76)return;
      const spread=2+6*Math.sin(u*Math.PI/2);
      stamp(g,prop,0,-9-spread,.9,alpha*(1-tail));
      if(u>.32){
        g.oval('#435674',0,-7,5.5,5.5);g.oval('#8bbfc3',0,-8,4.1,4);
        g.box('#e7eee0',-2,-11,3,2);g.box('#fff9d6',-2,-11,1);
      }
      g.path('#796980',[[-10,-6],[-6,-2],[1,0],[7,-2],[10,-6]],2);
    }else if(prop==='bell'){
      if(tail>.62)return;
      const swing=Math.sin(3*Math.PI*(u+tail*.6))*(1+4*u)*(1-tail);
      stamp(g,prop,0,-15,1,alpha*(1-tail),swing);
    }else if(prop==='seal'){
      if(tail>.38)return;
      const drop=Math.pow(limit((u-.55)/.45,0,1),2);
      stamp(g,prop,5-5*drop,-18+11*drop-9*tail,.96,alpha*(1-tail*1.7));
    }else if(prop==='sail'){
      if(tail>.62)return;
      stamp(g,prop,-8+u*11+tail*9,-12-3*Math.sin(u*Math.PI),.91,alpha*(1-tail*1.5),Math.round(Math.sin(u*4)*3));
    }else if(prop==='beacon'){
      if(tail>.78)return;
      stamp(g,prop,0,-8+3*(1-u),.9,alpha*(1-tail));
      if(u>.4&&tail<.25){
        const sweep=Math.round(Math.sin((u-.4)*4)*11);
        g.path('#c5be83',[[0,-13],[sweep*.5,-14],[sweep,-16]],1);
      }
    }
  }
  return Object.freeze({casts,play});
})();
