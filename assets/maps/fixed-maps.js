// The story hub is authored separately from procedural floors. Each scene shares
// an edge with its geographic neighbor and uses the same 16-pixel world grid.
(() => {
  'use strict';
  const W = 19, H = 13;
  const scenes = [
    ['square',   '灯台広場',             '灯台街ルノ', 1, 3],
    ['harbor',   '波止場',               '灯台街ルノ', 0, 3],
    ['shops',    '職人通り',             '灯台街ルノ', 2, 3],
    ['gate',     '星灯城・城門',         '星灯城',     1, 2],
    ['hall',     '星灯城・正面広間',     '星灯城',     1, 1],
    ['corridor', '星灯城・東回廊',       '星灯城',     2, 1],
    ['throne',   '星灯城・謁見の間',     '星灯城',     2, 0],
    ['trail',    '星路の入口',          '近郊の星路', 2, 2],
    ['arenaExterior', '格闘場・前庭',    '格闘場',     3, 3],
    ['arenaInterior', '格闘場・受付',    '格闘場',     3, 2],
    ['arenaFloor',    '格闘場・試合場',  '格闘場',     3, 1],
    ['trainingCourt', '修練場・前庭',    '灯台街ルノ', 2, 4]
  ];
  const OPPOSITE = {up:'down',down:'up',left:'right',right:'left'};
  const MOVABLE = new Set(['.', ',', 'j', 'p', 'r', 't', '+']);
  function edge(side, inset = 0) {
    switch (side) {
      case 'up': return {x:9, y:inset};
      case 'down': return {x:9, y:H-1-inset};
      case 'left': return {x:inset, y:6};
      case 'right': return {x:W-1-inset, y:6};
    }
  }
  function isWalkable(room, x, y) {
    return MOVABLE.has(room.tiles[y]?.[x]);
  }
  function arrival(room, directionOfTravel) {
    return edge(OPPOSITE[directionOfTravel], 1);
  }
  function createRoom([key, name, region, gx, gy], id) {
    const tiles = Array.from({length:H}, (_,y) => Array.from({length:W}, (_,x) =>
      x === 0 || y === 0 || x === W-1 || y === H-1 ? '#' : '.'));
    return {id, key, name, region, gx, gy, w:W, h:H, fixed:true, theme:key,
      seed:183823 + id * 7907, exits:{}, tiles, props:[], npcs:[], interactions:[]};
  }

  // x/y is the center tile of the bottom row, biased left on even widths.
  function prop(room, kind, x, y, w=1, h=1, variant='') {
    const item = {kind, x, y, w, h, variant};
    room.props.push(item);
    return item;
  }
  function rect(room, tile, x, y, w, h) {
    for (let row=y; row<y+h; row++)
      for (let col=x; col<x+w; col++) room.tiles[row][col] = tile;
  }
  function interact(room, id, x, y, mode='face', kind) {
    room.interactions.push({id, eventId:id, x, y, mode, kind});
  }
  function actor(room, id, role, x, y, dir='down') {
    room.npcs.push({id, eventId:id, role, x, y, dir});
    interact(room, id, x, y);
  }
  function sign(room, id, x, y, variant='wood') {
    prop(room,'sign',x,y,1,1,variant);
    interact(room,id,x,y,'face','sign');
  }

  function square(r) {
    // The lighthouse lawn and sea border the western edge of the town plaza.
    rect(r,',',1,1,8,4); rect(r,',',12,1,6,4);
    rect(r,',',1,7,6,4); rect(r,',',12,8,6,4);
    rect(r,'~',0,10,3,3); rect(r,'~',3,11,2,2); rect(r,'~',5,12,2,1);
    rect(r,'t',8,1,3,11); rect(r,'t',1,5,17,3);
    rect(r,'t',6,4,7,5);
    prop(r,'lighthouse',6,5,5,5);
    prop(r,'house',14,4,5,4,'blue');
    interact(r,'bookshop',14,4);
    prop(r,'well',5,9,3,2);
    prop(r,'lamp',3,3,1,2); prop(r,'lamp',11,3,1,2);
    prop(r,'tree',15,10,3,3);
    prop(r,'flowers',2,8,2,1,'white'); prop(r,'flowers',13,11,2,1,'pink');
    sign(r,'townSign',11,7);
    actor(r,'resident','resident',13,6,'left');
    actor(r,'child','child',6,7,'right');
  }
  function harbor(r) {
    rect(r,'~',0,0,5,13); rect(r,'~',5,7,2,6); rect(r,'~',7,9,4,4);
    rect(r,'~',11,10,4,3); rect(r,'~',15,11,4,2);
    rect(r,',',6,1,12,4); rect(r,'t',5,5,13,2);
    rect(r,'j',3,6,12,1); rect(r,'j',5,7,2,4);
    rect(r,'j',8,8,7,1); rect(r,'j',13,8,2,3);
    prop(r,'house',8,4,5,4,'ochre'); prop(r,'house',15,4,5,4,'blue');
    interact(r,'bank',8,4);
    prop(r,'sign',16,4,1,1,'inn'); interact(r,'inn',15,4);
    prop(r,'boat',2,9,4,2); prop(r,'boat',9,11,4,2,'cargo');
    prop(r,'crates',16,8,2,2); prop(r,'barrel',16,9);
    prop(r,'bollard',3,6); prop(r,'bollard',6,10); prop(r,'bollard',14,10);
    prop(r,'fishrack',8,8,2,2);
    sign(r,'harborSign',11,5);
    actor(r,'sailor','sailor',5,8,'left'); actor(r,'harborKeeper','keeper',12,6,'left');
  }
  function shops(r) {
    rect(r,',',1,1,6,4); rect(r,',',12,1,6,4);
    rect(r,',',1,8,6,3); rect(r,',',12,8,6,3);
    rect(r,'t',8,1,3,11); rect(r,'t',1,5,17,3);
    const stalls = [
      ['shop','item',4,4], ['armory','weapon',14,4],
      ['ranch','ranch',4,10], ['synthesis','breed',14,10]
    ];
    for (const [id,style,x,y] of stalls) {
      prop(r,'shop',x,y,5,3,style);
      interact(r,id,x,y);
      rect(r,'t',x-1,y+1,3,1);
    }
    prop(r,'lamp',7,3,1,2); prop(r,'lamp',11,3,1,2);
    prop(r,'crates',1,9,1,1); prop(r,'barrel',17,10);
    prop(r,'flowers',2,1,2,1,'pink'); prop(r,'flowers',15,1,2,1,'white');
    sign(r,'arenaSign',10,8,'arena');
  }
  function gate(r) {
    rect(r,',',1,1,17,11);
    rect(r,'t',7,1,5,11);
    rect(r,'#',1,1,5,3); rect(r,'#',13,1,5,3);
    prop(r,'gateArch',9,5,9,5);
    prop(r,'tree',3,8,3,3); prop(r,'tree',15,8,3,3);
    prop(r,'banner',5,8,1,2,'teal'); prop(r,'banner',13,8,1,2,'teal');
    prop(r,'lamp',6,5,1,2); prop(r,'lamp',12,5,1,2);
    prop(r,'flowers',2,10,3,1,'white'); prop(r,'flowers',15,10,3,1,'pink');
    actor(r,'gateGuard','mira',8,6);
    sign(r,'castleSign',11,8,'stone');
    r.gate = {direction:'up', eventId:'gateGuard'};
  }

  function hall(r) {
    rect(r,'r',8,4,3,8); rect(r,'r',1,5,17,3);
    prop(r,'statue',9,4,2,3);
    prop(r,'banner',3,3,1,2,'gold'); prop(r,'banner',15,3,1,2,'gold');
    for (const x of [5,13]) {
      prop(r,'pillar',x,4,1,2); prop(r,'pillar',x,9,1,2);
    }
    prop(r,'bench',3,4,3,1); prop(r,'bench',15,9,3,1);
    prop(r,'brazier',7,10,1,2); prop(r,'brazier',11,10,1,2);
    prop(r,'table',3,10,3,2,'register'); interact(r,'record',3,10);
    actor(r,'guard','guard',11,4,'left');
  }
  function corridor(r) {
    rect(r,'#',1,1,5,3); rect(r,'#',13,1,5,3);
    rect(r,'#',6,1,1,1); rect(r,'#',12,1,1,1);
    rect(r,'#',1,9,5,3); rect(r,'#',14,9,4,3);
    rect(r,'r',1,5,10,3); rect(r,'r',8,1,3,6);
    prop(r,'arch',9,3,5,3);
    prop(r,'banner',6,3,1,2,'teal'); prop(r,'banner',12,3,1,2,'teal');
    prop(r,'bookcase',15,5,3,2); prop(r,'table',15,8,3,2,'desk');
    prop(r,'pillar',5,8,1,2); prop(r,'pillar',12,10,1,2);
    prop(r,'brazier',7,10,1,2); prop(r,'plant',17,8,1,2);
    actor(r,'scribe','toa',12,6,'left');
  }
  function throne(r) {
    rect(r,'#',1,1,4,2); rect(r,'#',14,1,4,2);
    rect(r,'t',5,2,9,4); rect(r,'r',8,3,3,9);
    prop(r,'throne',9,4,3,3);
    prop(r,'banner',6,3,1,2,'gold'); prop(r,'banner',12,3,1,2,'gold');
    for (const x of [4,14]) { prop(r,'pillar',x,5,1,2); prop(r,'pillar',x,9,1,2); }
    prop(r,'brazier',7,4,1,2); prop(r,'brazier',11,4,1,2);
    prop(r,'brazier',7,9,1,2); prop(r,'brazier',11,9,1,2);
    prop(r,'plant',2,7,1,2); prop(r,'plant',16,7,1,2);
    actor(r,'lord','lieve',9,4); actor(r,'nagi','nagi',12,6,'left');
    actor(r,'throneMira','mira',6,6,'right');
    interact(r,'audience',9,6,'step');
  }
  function trail(r) {
    rect(r,',',1,1,17,11); rect(r,'p',8,2,3,10);
    rect(r,'p',2,5,15,2); rect(r,'p',7,6,5,3);
    rect(r,'p',2,8,7,1); rect(r,'p',6,6,2,2);
    rect(r,'t',7,3,5,3);
    rect(r,'~',0,7,2,6); rect(r,'~',2,9,3,4); rect(r,'~',5,11,2,2);
    prop(r,'waystone',9,4,1,2); interact(r,'dungeonGate',9,4);
    prop(r,'observationStone',7,7,1,2); interact(r,'observationGate',7,7);
    prop(r,'tuningAltar',11,8); interact(r,'fragmentAltar',11,8);
    prop(r,'crystal',6,5,2,2); prop(r,'crystal',12,4,2,2);
    prop(r,'tree',3,4,3,3); prop(r,'tree',15,4,3,3);
    prop(r,'tree',15,8,3,3); prop(r,'tree',13,11,3,3); prop(r,'tree',4,7,3,3);
    prop(r,'flowers',7,9,2,1,'white'); prop(r,'flowers',12,6,2,1,'pink');
  }
  function arenaExterior(r) {
    rect(r,',',1,1,17,11);
    rect(r,'t',1,5,10,3); rect(r,'t',6,1,7,10); rect(r,'p',7,11,5,1);
    prop(r,'arenaFacade',9,3,13,4);
    for(const x of [5,13]) {
      prop(r,'lamp',x,4,1,2);
      prop(r,'crystal',x,9,2,2);
    }
    for(const x of [3,15]) {
      prop(r,'tree',x,10,3,3);
      prop(r,'flowers',x,11,2,1,x===3?'white':'pink');
    }
    prop(r,'bench',16,7,3,1);
    prop(r,'flowers',16,4,2,1,'white');
  }
  function arenaInterior(r) {
    rect(r,'#',1,1,4,2); rect(r,'#',14,1,4,2);
    rect(r,'t',2,6,15,5);
    rect(r,'r',8,1,3,11);
    prop(r,'arch',9,3,5,3);
    prop(r,'arenaDesk',5,8,5,2);
    actor(r,'arena','guard',5,8);
    for(const x of [4,14]) {
      prop(r,'banner',x,4,1,2,'gold');
      prop(r,'pillar',x,5,1,2);
    }
    prop(r,'bench',15,7,3,1);
    prop(r,'bench',15,10,3,1);
    prop(r,'plant',2,9,1,2); prop(r,'plant',17,9,1,2);
    prop(r,'brazier',7,11,1,2); prop(r,'brazier',11,11,1,2);
  }
  function arenaFloor(r) {
    rect(r,'p',6,3,7,4); rect(r,'p',7,2,5,1); rect(r,'p',7,7,5,1);
    rect(r,'t',7,8,5,4);
    prop(r,'arenaStands',3,7,5,6);
    prop(r,'arenaStands',15,7,5,6,'east');
    prop(r,'brazier',5,9,1,2); prop(r,'brazier',13,9,1,2);
    prop(r,'banner',2,10,1,2,'gold'); prop(r,'banner',16,10,1,2,'gold');
  }

  function trainingCourt(r) {
    rect(r,',',1,1,17,11);
    rect(r,'t',8,1,3,1);
    rect(r,'t',12,2,2,7);
    rect(r,'t',5,8,9,2);
    prop(r,'trainingHall',7,7,9,5);
    prop(r,'lamp',4,8,1,2); prop(r,'lamp',10,8,1,2);
    prop(r,'flowers',2,5,2,1,'white'); prop(r,'flowers',15,5,2,1,'pink');
    interact(r,'trainingHall',7,7,'face');
  }
  function applyFootprints(r) {
    for (const p of r.props) {
      const left = p.x - Math.floor((p.w-1)/2);
      for (let y=p.y-p.h+1; y<=p.y; y++) {
        for (let x=left; x<left+p.w; x++) {
          if (p.kind === 'flowers') continue;
          if (p.kind === 'arch' && x===p.x) continue;
          if (p.kind === 'arenaFacade' && x===p.x) continue;
          if (p.kind === 'gateArch' && Math.abs(x-p.x) <= (y >= p.y-1 ? 1 : 0)) continue;
          r.tiles[y][x] = 'B';
        }
      }
    }
  }
  const furnish = {square,harbor,shops,gate,hall,corridor,throne,trail,arenaExterior,arenaInterior,arenaFloor,trainingCourt};
  function create() {
    const rooms = scenes.map(createRoom);
    const byKey = Object.fromEntries(rooms.map(r => [r.key,r.id]));
    for (const [from, side, to] of [
      ['square','left','harbor'], ['square','right','shops'], ['square','up','gate'],
      ['gate','up','hall'], ['hall','right','corridor'], ['corridor','up','throne'],
      ['shops','up','trail'], ['shops','right','arenaExterior'],
      ['arenaExterior','up','arenaInterior'], ['arenaInterior','up','arenaFloor'],
      ['shops','down','trainingCourt']
    ]) {
      rooms[byKey[from]].exits[side] = byKey[to];
      rooms[byKey[to]].exits[OPPOSITE[side]] = byKey[from];
    }
    for (const room of rooms) {
      furnish[room.key](room);
      for (const side of Object.keys(room.exits)) {
        const door = edge(side), inner = edge(side,1);
        room.tiles[door.y][door.x] = '+';
        // Give every threshold a clear, one-tile landing.
        if (!isWalkable(room,inner.x,inner.y)) room.tiles[inner.y][inner.x] = '.';
      }
      room.ground = room.tiles.map(row => row.slice());
      applyFootprints(room);
    }
    const floor={fixed:true, kind:'town',rooms,byKey,startId:0,spawn:{x:9,y:9,dir:'up'},floorNumber:1,seed:183823};
    TavernFacility.attach(floor);RoyalLibrary.attach(floor);return floor;
  }
  function nextExit(floor, current, destination) {
    const target=floor.byKey[destination];
    if (target===undefined || current===target) return null;
    const seen=new Set([current]);
    const search=[[current,null]];
    for (const [id,first] of search) {
      for (const [direction,next] of Object.entries(floor.rooms[id].exits)) {
        if (seen.has(next)) continue;
        const exit=first ?? direction;
        if (next===target) return {direction:exit,room:floor.rooms[floor.rooms[current].exits[exit]]};
        seen.add(next);
        search.push([next,exit]);
      }
    }
    return null;
  }
  function restorePosition(room,position,actors=room?.npcs) {
    // R44-2's bench and reading furniture occupied other squares.
    if(room?.key==='hall'&&position?.y===4&&position.x>=2&&position.x<=4)
      return {...position,y:5};
    if(room?.key==='library'&&position){
      const {x,y}=position;
      if(y===8&&x===18)return {x:17,y:6,dir:'left'};
      if((x===7||x===11)&&(y===2||y===3))return {x,y:4,dir:'up'};
      if(y>=3&&y<=4&&(x>=1&&x<=3||x>=15&&x<=17))return {x,y:5,dir:'up'};
      if(y===7&&x>=1&&x<=3)return {x,y:8,dir:'up'};
    }
    if(RoyalLibrary.inside(room) && (!isWalkable(room,position?.x,position?.y)||position.y===12||actors.some(n=>n.x===position.x&&n.y===position.y)))return {x:9,y:11,dir:'up'};
    if(room?.key==='trail' && position?.x===7 && (position.y===6 || position.y===7)){
      for(const [x,y,dir] of [[7,8,'up'],[8,7,'left'],[6,7,'right']]){
        if(isWalkable(room,x,y) && !actors.some(p=>p.x===x && p.y===y) &&
           !room.interactions.some(p=>p.x===x && p.y===y))return {x,y,dir};
      }
    }
    // R35 and earlier could save on the tile now occupied by the tuning altar.
    if (room?.key==='trail' && position?.x===11 && position.y===8) return {x:10,y:8,dir:'right'};
    return position;
  }
  window.FixedMaps = Object.freeze({create,isWalkable,arrival,nextExit,restorePosition});
})();
