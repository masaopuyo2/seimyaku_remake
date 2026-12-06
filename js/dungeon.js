// Floor generation contains no drawing, input handling or persistent state.
(() => {
  'use strict';
  const WIDTH = 19;
  const HEIGHT = 13;
  const CX = 9;
  const CY = 6;
  const DIR = {
    up:    {dx: 0,  dy: -1, back: 'down'},
    right: {dx: 1,  dy: 0,  back: 'left'},
    down:  {dx: 0,  dy: 1,  back: 'up'},
    left:  {dx: -1, dy: 0,  back: 'right'}
  };
  const DIRECTIONS = Object.keys(DIR);

  function hash(value) {
    let result = 2166136261;
    for (const ch of String(value)) result = Math.imul(result ^ ch.charCodeAt(0), 16777619);
    return result >>> 0;
  }

  function randomFrom(seed) {
    let value = seed >>> 0;
    return () => {
      value = (value + 0x6D2B79F5) >>> 0;
      let mixed = Math.imul(value ^ (value >>> 15), value | 1);
      mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
      return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pick(items, random) {
    return items[Math.floor(random() * items.length)];
  }

  function graphDistances(nodes, first) {
    const distances = Array(nodes.length).fill(-1);
    const order = [first];
    distances[first] = 0;
    for (let i = 0; i < order.length; i++) {
      const here = order[i];
      for (const next of Object.values(nodes[here].exits)) {
        if (distances[next] !== -1) continue;
        distances[next] = distances[here] + 1;
        order.push(next);
      }
    }
    return {distances, order};
  }

  function makeGraph(random) {
    const nodes = [{gx: 1, gy: 1, exits: {}}];
    const occupied = new Map([['1,1', 0]]);
    const count = 7 + Math.floor(random() * 4);
    const link = (a, b, direction) => {
      nodes[a].exits[direction] = b;
      nodes[b].exits[DIR[direction].back] = a;
    };
    while (nodes.length < count) {
      const frontier = [];
      nodes.forEach(({gx, gy}, from) => {
        for (const direction of DIRECTIONS) {
          const x = gx + DIR[direction].dx;
          const y = gy + DIR[direction].dy;
          if (x >= 0 && y >= 0 && x < 4 && y < 4 && !occupied.has(x + ',' + y)) {
            frontier.push({x, y, from, direction});
          }
        }
      });
      const {x, y, from, direction} = pick(frontier, random);
      const id = nodes.length;
      nodes.push({gx: x, gy: y, exits: {}});
      occupied.set(x + ',' + y, id);
      link(from, id, direction);
    }
    // Some adjacent chambers gain a second route through the floor.
    let loops = 0;
    nodes.forEach((node, id) => {
      for (const direction of ['right', 'down']) {
        const offset = DIR[direction];
        const next = occupied.get((node.gx + offset.dx) + ',' + (node.gy + offset.dy));
        if (next !== undefined && node.exits[direction] === undefined && loops < 2 && random() < 0.38) {
          link(id, next, direction);
          loops++;
        }
      }
    });

    // Place the descent and the arrival at opposite ends, even when loops exist.
    let longest = 0;
    let ends = [];
    nodes.forEach((node, id) => {
      const {distances} = graphDistances(nodes, id);
      for (let other = id + 1; other < nodes.length; other++) {
        const steps = distances[other];
        if (steps > longest) { longest = steps; ends = []; }
        if (steps === longest) ends.push([id, other]);
      }
    });
    const chosen = pick(ends, random);
    const [start, goal] = random() < 0.5 ? chosen : [chosen[1], chosen[0]];
    const {order} = graphDistances(nodes, start);
    const rooms = order.map((oldId, id) => {
      const old = nodes[oldId];
      const exits = Object.fromEntries(Object.entries(old.exits).map(([dir, neighbor]) => [dir, order.indexOf(neighbor)]));
      return {id, gx: old.gx, gy: old.gy, w: WIDTH, h: HEIGHT, exits};
    });
    return {rooms, stairRoomId: order.indexOf(goal)};
  }

  // Coordinates describe landmarks, independent of the terrain tileset.
  const FEATURES = {
    court: {
      O: [[4,3],[14,3],[4,9],[14,9]], F: [[6,4],[12,4]],
      T: [[2,2],[3,2],[15,9],[16,10]], C: [[13,7]]
    },
    grove: {
      T: [[2,2],[3,2],[2,3],[5,3],[4,8],[5,9],[15,8],[16,8],[16,9],[12,3]],
      C: [[7,9],[13,2]], O: [[3,7]]
    },
    spring: {
      '~': [[3,3],[4,3],[5,3],[2,4],[3,4],[4,4],[5,4],[6,4],[3,5],[4,5],[5,5],[13,8],[14,8],[14,9]],
      T: [[2,2],[7,3],[12,9],[15,10]], O: [[5,8],[15,3]], C: [[6,6],[13,7]]
    },
    gallery: {
      '#': [[3,3],[4,3],[5,3],[13,9],[14,9],[15,9]],
      O: [[6,3],[12,3],[6,7],[12,7],[6,9]], F: [[3,4],[15,8]],
      C: [[14,4]], T: [[2,9],[3,10]]
    },
    cloister: {
      '#': [[4,2],[4,3],[4,4],[5,4],[13,8],[14,8],[14,9],[14,10]],
      O: [[6,4],[12,8],[13,3],[5,9]], T: [[3,3],[3,4],[15,9]],
      C: [[7,3],[11,9]], F: [[12,4]]
    },
    hollow: {
      C: [[5,3],[6,3],[4,4],[12,8],[13,8],[14,9]], O: [[13,3],[6,8],[3,5]],
      T: [[2,8],[3,9],[15,2],[16,3]], F: [[14,5]]
    },
    shrine: {
      '#': [[5,2],[6,2],[12,2],[13,2]], O: [[6,3],[12,3],[5,8],[13,8]],
      F: [[7,4],[11,4]], C: [[4,8],[14,8]], T: [[2,3],[15,10],[16,10]]
    }
  };
  const MIDDLE_THEMES = ['spring','gallery','grove','hollow','cloister','court'];

  function grassPatches(random, theme, width=WIDTH, height=HEIGHT) {
    const count = theme === 'grove' || theme === 'spring' ? 8 : 5;
    return Array.from({length: count}, () => ({
      x: random() * width, y: random() * height,
      rx: 2 + random() * 4, ry: 2 + random() * 3
    }));
  }

  function isWalkable(room, x, y) {
    const tile = room.tiles[y]?.[x];
    return tile === '.' || tile === ',' || tile === '+' || tile === '>';
  }

  function doorPosition(room, side, inset) {
    const dx = DIR[side].dx;
    const dy = DIR[side].dy;
    const midX = Math.floor(room.w / 2);
    const midY = Math.floor(room.h / 2);
    return {
      x: dx < 0 ? inset : dx > 0 ? room.w - 1 - inset : midX,
      y: dy < 0 ? inset : dy > 0 ? room.h - 1 - inset : midY
    };
  }

  function arrival(room, directionOfTravel) {
    return doorPosition(room, DIR[directionOfTravel].back, 1);
  }

  function tilePaths(room, start, directions, measureDistance=false) {
    const first = start.y * room.w + start.x;
    const reached = new Int16Array(room.w * room.h).fill(-1);
    const queue = [first];
    reached[first] = measureDistance ? 0 : first;
    for (let i = 0; i < queue.length; i++) {
      const at = queue[i];
      const x = at % room.w;
      const y = Math.floor(at / room.w);
      for (const dir of directions) {
        const nx = x + DIR[dir].dx;
        const ny = y + DIR[dir].dy;
        const next = ny * room.w + nx;
        if (isWalkable(room, nx, ny) && reached[next] === -1) {
          reached[next] = measureDistance ? reached[at] + 1 : at;
          queue.push(next);
        }
      }
    }
    return reached;
  }

  function paveRoom(room, anchors, random) {
    const hub = {x: CX, y: CY};
    room.tiles[CY][CX] = '.';
    const turn = Math.floor(random() * 4);
    const priority = DIRECTIONS.slice(turn).concat(DIRECTIONS.slice(0, turn));
    let previous = tilePaths(room, hub, priority);
    for (const anchor of anchors) {
      const last = anchor.y * WIDTH + anchor.x;
      if (previous[last] === -1) {
        // A tileset edit can close a whole aisle. Restore its inner approach.
        let {x, y} = anchor;
        while (x !== CX) {room.tiles[y][x] = '.'; x += Math.sign(CX - x);}
        while (y !== CY) {room.tiles[y][x] = '.'; y += Math.sign(CY - y);}
        previous = tilePaths(room, hub, priority);
      }
      let cursor = last;
      while (previous[cursor] !== cursor) {
        room.tiles[Math.floor(cursor / WIDTH)][cursor % WIDTH] = '.';
        cursor = previous[cursor];
      }
    }
    // Every walkable cell is part of the same area as the room's exits.
    for (let y = 1; y < HEIGHT - 1; y++) {
      for (let x = 1; x < WIDTH - 1; x++) {
        if (isWalkable(room, x, y) && previous[y * WIDTH + x] === -1) room.tiles[y][x] = '#';
      }
    }
  }

  function furnish(room, theme, isGoal) {
    const random = randomFrom(room.seed);
    const flipX = random() < 0.5;
    const flipY = theme !== 'shrine' && random() < 0.5;
    const patches = grassPatches(random, theme);
    room.theme = theme;
    room.tiles = Array.from({length: HEIGHT}, (_, y) => Array.from({length: WIDTH}, (_, x) => {
      if (x === 0 || y === 0 || x === WIDTH - 1 || y === HEIGHT - 1) return '#';
      const grassy = patches.some(p => ((x - p.x) / p.rx) ** 2 + ((y - p.y) / p.ry) ** 2 < 1);
      return grassy ? ',' : '.';
    }));
    // Round the corners in stepped, tile-size increments.
    for (const [right, bottom] of [[0,0], [1,0], [0,1], [1,1]]) {
      const span = 1 + Math.floor(random() * 3);
      for (let y = 1; y <= 2; y++) {
        for (let x = 1; x <= span - (y - 1) * 2; x++) {
          room.tiles[bottom ? HEIGHT - 1 - y : y][right ? WIDTH - 1 - x : x] = '#';
        }
      }
    }
    for (const [type, points] of Object.entries(FEATURES[theme])) {
      for (const [x, y] of points) {
        room.tiles[flipY ? HEIGHT - 1 - y : y][flipX ? WIDTH - 1 - x : x] = type;
      }
    }
    const anchors = [];
    for (const side of Object.keys(room.exits)) {
      const edge = doorPosition(room, side, 0);
      const inside = doorPosition(room, side, 1);
      const approach = doorPosition(room, side, 2);
      room.tiles[edge.y][edge.x] = '+';
      room.tiles[inside.y][inside.x] = '.';
      room.tiles[approach.y][approach.x] = '.';
      anchors.push(inside);
    }
    if (isGoal) {
      room.stairs = {x: CX, y: 4};
      room.tiles[room.stairs.y][room.stairs.x] = '.';
      anchors.push(room.stairs);
    }
    paveRoom(room, anchors, random);
    if (isGoal) room.tiles[room.stairs.y][room.stairs.x] = '>';
  }

  // Every template includes its central meeting area. These are the actual
  // floor bounds, so the renderer and collision both read the same tile.
  const shapes = {
    rectangle:()=>true,
    wide:()=>true,
    tall:()=>true,
    ell:(x,y)=>x<.48 || y>.47,
    tee:(x,y)=>y<.42 || Math.abs(x-.5)<.24,
    pinched:(x,y)=>Math.abs(x-.5)>.20 || Math.abs(y-.5)<.25,
    notched:(x,y)=>!(x<.30 && y<.26 || x>.73 && y>.67 || x>.78 && .29<y && y<.55),
    compound:(x,y)=>x<.34 && y<.73 || x>.60 && y>.22 || .31<x && x<.64 && .32<y && y<.72
  };
  const shapeWeights={rectangle:22,wide:10,tall:10,ell:12,tee:11,pinched:11,notched:12,compound:12};
  const environmentShapes={
    moss:{ell:17,notched:22,compound:20},
    water:{wide:15,pinched:20,compound:19},
    ember:{ell:18,pinched:17,notched:20},
    quartz:{rectangle:24,tee:19,notched:16},
    sky:{wide:17,tall:15,tee:17},
    night:{tall:15,ell:17,compound:21}
  };
  const sizes={small:[15,11],standard:[19,13],wide:[23,11],tall:[15,17],large:[23,17]};
  const sizeWeights={small:34,standard:39,wide:9,tall:9,large:9};

  function chooseWeighted(weights, random, excluded) {
    const choices=Object.entries(weights).filter(([name])=>name!==excluded);
    let remaining=random()*choices.reduce((sum,[,weight])=>sum+weight,0);
    for (const [name,weight] of choices) {
      remaining-=weight;
      if (remaining<0) return name;
    }
    return choices.at(-1)[0];
  }

  function shapeRoom(room, previousShape, env, random) {
    // The second room always has a clear square available for spring, nest,
    // master or giant placement without cutting into room walls.
    const eventRoom=room.id===1;
    const weights=eventRoom?{rectangle:62,wide:19,tall:19}:{...shapeWeights,...environmentShapes[env]};
    room.shape=chooseWeighted(weights,random,previousShape);
    room.size=['wide','tall'].includes(room.shape) ? room.shape : chooseWeighted(sizeWeights,random);
    const square=room.size==='small' && room.shape==='rectangle' && room.seed%2===0;
    [room.w,room.h]=square?[13,13]:sizes[room.size];
    const test=shapes[room.shape], flipX=random()<.5, flipY=random()<.5;
    const patches=grassPatches(random,room.theme,room.w,room.h);
    room.tiles=Array.from({length:room.h},(_,y)=>Array.from({length:room.w},(_,x)=>{
      if (x===0 || y===0 || x===room.w-1 || y===room.h-1) return '#';
      const posX=(flipX?room.w-1-x:x)/(room.w-1), posY=(flipY?room.h-1-y:y)/(room.h-1);
      if (!test(posX,posY)) return '#';
      if (room.shape==='rectangle' && (env==='moss'||env==='ember') &&
          Math.min(x,room.w-1-x)+Math.min(y,room.h-1-y)<4) return '#';
      return patches.some(p=>((x-p.x)/p.rx)**2+((y-p.y)/p.ry)**2<1) ? ',' : '.';
    }));
    const center={x:Math.floor(room.w/2),y:Math.floor(room.h/2)};
    const doors=Object.keys(room.exits);
    const protectedTiles=new Set();
    const protect=(x,y)=>protectedTiles.add(y*room.w+x);
    const spare=eventRoom?2:1;
    for (let dy=-spare;dy<=spare;dy++) for (let dx=-spare;dx<=spare;dx++) {
      const x=center.x+dx,y=center.y+dy;
      room.tiles[y][x]='.';
      protect(x,y);
    }
    for (const side of doors) {
      const delta=DIR[side];
      const depth=delta.dx?center.x:center.y;
      // Fan the chamber out immediately behind each one-tile doorway. If a
      // cutout reaches the door, the passage stays three tiles wide to the hub.
      for (let inset=1;inset<=depth;inset++) {
        const {x,y}=doorPosition(room,side,inset);
        const filled=[-1,0,1].every(offset=>isWalkable(room,x+delta.dy*offset,y+delta.dx*offset));
        for (let offset=-1;offset<=1;offset++) {
          const col=x+delta.dy*offset,row=y+delta.dx*offset;
          if (!isWalkable(room,col,row)) room.tiles[row][col]='.';
          protect(col,row);
        }
        if (filled && inset>=3) break;
      }
      const edge=doorPosition(room,side,0);
      room.tiles[edge.y][edge.x]='+';
    }

    // Add the existing scenery props only where their immediate walking
    // ring survives; this cannot sever a doorway or split a chamber.
    const flipCol=random()<.5,flipRow=random()<.5;
    for (const [type,points] of Object.entries(FEATURES[room.theme])) {
      if (type==='#') continue;
      for (const [col,row] of points) {
        const x=Math.round((flipCol?WIDTH-1-col:col)*(room.w-1)/(WIDTH-1));
        const y=Math.round((flipRow?HEIGHT-1-row:row)*(room.h-1)/(HEIGHT-1));
        if (protectedTiles.has(y*room.w+x) || !isWalkable(room,x,y)) continue;
        let ring=true;
        for (let dy=-1;dy<=1;dy++) for (let dx=-1;dx<=1;dx++){
          const tile=room.tiles[y+dy]?.[x+dx];
          if (tile!=='.' && tile!==',') ring=false;
        }
        if (ring) room.tiles[y][x]=type;
      }
    }
    const connected=tilePaths(room,center,DIRECTIONS);
    for (let y=1;y<room.h-1;y++) for (let x=1;x<room.w-1;x++) {
      if (isWalkable(room,x,y) && connected[y*room.w+x]===-1) room.tiles[y][x]='#';
    }
    return center;
  }

  function spreadStairs(room,random) {
    const distances=Object.keys(room.exits).map(side=>tilePaths(room,doorPosition(room,side,1),DIRECTIONS,true));
    const preferred=[], reached=[];
    for (let y=2;y<room.h-2;y++) for (let x=2;x<room.w-2;x++) {
      const cell=y*room.w+x;
      const path=distances.map(distance=>distance[cell]);
      if (!path.length || path.some(steps=>steps<0)) continue;
      const near=Math.min(...path);
      reached.push({x,y,near});
      if (near>=4 && near<=18) preferred.push({x,y});
    }
    // The room hub and its three-wide approaches guarantee reachable
    // interior cells. Prefer the longest reachable option only as fallback.
    const stair=preferred.length?pick(preferred,random):reached.sort((a,b)=>b.near-a.near)[0];
    const {x,y}=stair;
    room.stairs={x,y};
    room.tiles[y][x]='>';
  }

  function stairSites(room,start,min,max) {
    const distances=tilePaths(room,start,DIRECTIONS,true);
    const arrivals=Object.keys(room.exits).map(side=>doorPosition(room,side,1));
    const sites=[];
    for (let y=1;y<room.h-1;y++) for (let x=1;x<room.w-1;x++) {
      const steps=distances[y*room.w+x];
      const tile=room.tiles[y][x];
      if (steps>=min && steps<=max && (tile==='.' || tile===',') &&
          !arrivals.some(point=>point.x===x && point.y===y)) sites.push({room,x,y});
    }
    return sites;
  }

  function placeNearbyStairs(floor) {
    const previous=floor.rooms[floor.stairRoomId], stair=previous.stairs;
    if (!stair || previous.tiles[stair.y][stair.x]!=='>') return;
    const random=randomFrom(hash(JSON.stringify(['nearby-stairs',floor.seed,floor.floorNumber])));
    const roll=random();
    if (roll>=.20) return;
    const approach=roll<.05 ? 'ultra' : roll<.125 ? 'near-start' : 'near-neighbor';
    const start=floor.rooms[floor.startId];
    const candidates=approach==='near-neighbor' ? Object.entries(start.exits).flatMap(([dir,id])=>{
      const room=floor.rooms[id];
      return stairSites(room,arrival(room,dir),2,4);
    }) : stairSites(start,floor.spawn,approach==='ultra'?1:3,approach==='ultra'?2:5);
    if (!candidates.length) return;

    // The graph, terrain and room RNG have already been generated as in R20.
    // Mark the new stair before field loot chooses its sites.
    const {room,x,y}=pick(candidates,random);
    previous.tiles[stair.y][stair.x]='.';
    delete previous.stairs;
    room.stairs={x,y};
    room.tiles[y][x]='>';
    floor.stairRoomId=room.id;
    floor.stairApproach=approach;
  }

  function sanctum(seed,floorNumber,random) {
    const w=19,h=13,x=9;
    const tiles=Array.from({length:h},(_,row)=>Array.from({length:w},(_,col)=>{
      const border=row===0 || row===h-1 || col===0 || col===w-1;
      return border || row<=3 && (col<=3 || col>=w-4) ? '#' : '.';
    }));
    for (const row of [4,8]) for (const col of [4,w-5]) tiles[row][col]='F';
    const stairs={x,y:4};
    tiles[stairs.y][stairs.x]='>';
    const room={id:0,gx:1,gy:1,w,h,exits:{},theme:'shrine',shape:'sanctum',size:'standard',
      seed:Math.floor(random()*4294967296),stairs,tiles};
    return {seed,floorNumber,rooms:[room],startId:0,stairRoomId:0,spawn:{x,y:10,dir:'up'}};
  }

  function variableFloor(seed,floorNumber,{environment,finalFloor}) {
    const random=randomFrom(hash(String(seed)+'/'+floorNumber+'/room-layout-5'));
    if (finalFloor) return sanctum(seed,floorNumber,random);
    const {rooms,stairRoomId}=makeGraph(random);
    let themes=[], previousShape, spawn;
    for (const room of rooms) {
      room.seed=Math.floor(random()*4294967296);
      if (room.id===stairRoomId) room.theme='shrine';
      else if (room.id===0 && floorNumber===1) room.theme='court';
      else {
        if (!themes.length) themes=MIDDLE_THEMES.slice();
        room.theme=themes.splice(Math.floor(random()*themes.length),1)[0];
      }
      const layoutRandom=randomFrom(room.seed);
      const center=shapeRoom(room,previousShape,environment,layoutRandom);
      previousShape=room.shape;
      if (room.id===0) spawn=center;
      if (room.id===stairRoomId) spreadStairs(room,layoutRandom);
    }
    return {seed,floorNumber,rooms,startId:0,stairRoomId,spawn};
  }

  function generate(seed, floorNumber = 1, options) {
    if (seed == null) seed = Math.floor(Math.random() * 4294967296);
    floorNumber = Math.max(1, Math.trunc(Number(floorNumber)) || 1);
    if (options?.variable) return variableFloor(seed,floorNumber,options);
    const random = randomFrom(hash(String(seed) + '/' + floorNumber));
    const {rooms, stairRoomId} = makeGraph(random);
    let themeBag = [];
    for (const room of rooms) {
      room.seed = Math.floor(random() * 4294967296);
      let theme;
      if (room.id === stairRoomId) theme = 'shrine';
      else if (room.id === 0 && floorNumber === 1) theme = 'court';
      else {
        if (!themeBag.length) themeBag = MIDDLE_THEMES.slice();
        theme = themeBag.splice(Math.floor(random() * themeBag.length), 1)[0];
      }
      furnish(room, theme, room.id === stairRoomId);
    }
    return {seed, floorNumber, rooms, startId: 0, stairRoomId, spawn: {x: CX, y: CY}};
  }

  window.Dungeon = Object.freeze({generate, isWalkable, arrival, placeNearbyStairs});
})();
