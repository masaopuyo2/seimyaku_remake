/* Conversation and reward markers use the exploration canvas's native pixels. */
window.NpcMarkers = (() => {
  'use strict';

  const palette = {
    k:'#472e22', s:'#a37230', g:'#f6c456', h:'#ffe8a0',
    w:'#7c4630', m:'#a9633a', a:'#e4ac54'
  };
  const event = [
    '   kkk   ',
    '  khhhk  ',
    '  khggk  ',
    '  kgggk  ',
    '  kggsk  ',
    '   kgk   ',
    '   kgk   ',
    '   ksk   ',
    '   kkk   ',
    '         ',
    '   kkk   ',
    '  khgsk  ',
    '  kggsk  ',
    '   kkk   '
  ];
  const reward = [
    '   kkkkkkk   ',
    '  kahhhhaak  ',
    ' kammamamwak ',
    'kammamammwwak',
    'khhhhhhaaaaak',
    'kwwwwaaawwwwk',
    'kammmahammmak',
    'kammwkakwmmak',
    'kawwwkkkwwmak',
    ' kaaaaaaaaaak',
    '  kkkkkkkkkk '
  ];
  const journal = [
    '      g      ',
    '     ghg     ',
    '      g      ',
    '             ',
    ' kkk     kkk ',
    'khhhkk kkccck',
    'khehhkkkhhhck',
    'khhhhkkkhhehk',
    'khehhkkkhhhhk',
    'khhhhkkkhhehk',
    ' kkkhkkkhkkk ',
    '    kkkk     '
  ];
  const sign = [
    ' kkkkkkk ',
    'ktttttttk',
    'kthhhettk',
    'ktttttttk',
    'kthhetttk',
    ' kkkkkkk ',
    '    k    ',
    '    k    '
  ];
  const guide = [
    '    k    ',
    '   khk   ',
    '  khthk  ',
    ' khtcthk ',
    'khtcccthk',
    ' khtcthk ',
    '  khthk  ',
    '   khk   ',
    '    k    '
  ];
  Object.assign(palette,{t:'#416f6d',c:'#a4d4bf',e:'#8e865e'});
  Object.assign(palette,{N:'#091629',R:'#b42e28',W:'#fffbe1'});
  const bubble=[' NNNNNNNNNNN ','NWWWWWWWWWWWN','NWWWWWWWWWWWN','NWWNWWNWWNWWN','NWWNWWNWWNWWN','NWWWWWWWWWWWN',' NNNNWWWNNNN ','    NWWN     ','    NWN      ','    NN       '];
  const unlock=['   NNNNN   ',' NNWWWWWNN ',' NWRRRRRWN ','NWRRWWWRRWN','NWRRWWWRRWN','NWRRWWWRRWN','NWRRWWWRRWN','NWRRRWRRRWN','NWRRRRRRRWN',' NWRWWWRWN ',' NWRWWWRWN ',' NNWWWWWNN ','   NNWNN   ','    NWN    ','     N     '];
  const shapes = {event,reward,journal,sign,guide,bubble,unlock,descend:['    NN    ','   NWWN   ','   NWWN   ','NNNNWWNNNN','NWWWWWWWWN',' NWWWWWWN ','  NWWWWN  ','   NWWN   ','    NN    ']};
  const clamp = (value, low, high) => Math.max(low,Math.min(value,high));

  // A wide furnishing can remain visible with its center outside the camera.
  // NPC centers stay on-screen, and a head near the top edge gets a side badge.
  function draw(ctx,x,feet,kind,{anchorHeight=27,anchorRadius=0}={}) {
    if (!Object.hasOwn(shapes,kind)) return false;
    const rows=shapes[kind], width=rows[0].length, height=rows.length;
    const {width:canvasWidth,height:canvasHeight}=ctx.canvas;
    const head=feet-anchorHeight;
    const outsideX=anchorRadius ? x+anchorRadius<=0 || x-anchorRadius>=canvasWidth : x<0 || x>=canvasWidth;
    if (outsideX || head>=canvasHeight || feet<12 ||
        width+4>canvasWidth || height+4>canvasHeight) return false;
    let left=Math.round(x-width/2), top=Math.round(head-height-3);
    // Keep the observation book attached to its desk, including during a room slide.
    if (kind==='journal' && anchorRadius &&
        (left<2 || left+width>canvasWidth-2 || top<2 || top+height>canvasHeight-2)) return false;
    if (top<2) {
      left=x+12+width<=canvasWidth-2 ? Math.round(x+12) : Math.round(x-width-12);
      top=Math.round(head+1);
    }
    left=clamp(left,2,canvasWidth-width-2);
    top=clamp(top,2,canvasHeight-height-2);
    const fill=ctx.fillStyle;
    for (let y=0;y<height;y++) {
      const row=rows[y];
      for (let start=0;start<row.length;) {
        const pixel=row[start];
        let end=start+1;
        while (end<row.length && row[end]===pixel) end++;
        if (palette[pixel]) {
          ctx.fillStyle=palette[pixel];
          ctx.fillRect(left+start,top+y,end-start,1);
        }
        start=end;
      }
    }
    ctx.fillStyle=fill;
    return true;
  }

  return Object.freeze({draw});
})();
