(() => {
  'use strict';

  const TILE = 16;
  const WALK_MS = 155;
  const SLIDE_MS = 388;
  const DIRECTIONS = Object.freeze({
    up:    { x: 0, y: -1, back: 'down' },
    down:  { x: 0, y: 1, back: 'up' },
    left:  { x: -1, y: 0, back: 'right' },
    right: { x: 1, y: 0, back: 'left' }
  });

  const validDirection = value => Object.hasOwn(DIRECTIONS, value);
  const interpolate = (a, b, t) => a + (b - a) * t;
  const validSeed = seed => typeof seed === 'string' || Number.isFinite(seed);
  const validFloor = floor => Number.isSafeInteger(floor) && floor >= 1;
  const floorLimit = (engine,layout) => engine.floorLimit?.(layout) ?? engine.FLOORS;

  function atRoomEdge(room, x, y, direction) {
    switch (direction) {
      case 'left': return x === 0;
      case 'right': return x === room.w - 1;
      case 'up': return y === 0;
      case 'down': return y === room.h - 1;
      default: return false;
    }
  }

  function cameraAxis(focus, worldSize, viewSize) {
    if (worldSize < viewSize) return (worldSize - viewSize) / 2;
    return Math.min(worldSize - viewSize, Math.max(0, focus - viewSize / 2));
  }

  function cameraAt(room, tileX, tileY, canvas) {
    return {
      x: cameraAxis((tileX + 0.5) * TILE, room.w * TILE, canvas.width),
      y: cameraAxis((tileY + 0.5) * TILE, room.h * TILE, canvas.height)
    };
  }

  class Exploration {
    constructor(canvas, handlers = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.handlers = handlers;
      this.floor = null;
      this.paused = false;
      this.roomImages = new Map();
      this.stride = 0;
      this.motion = null;
      this.script = null;
      this.clearInput();
    }

    get room() { return this.floor?.rooms[this.roomId]; }

    start(seed = 1, floorNumber = 1, gender = 'male') {
      this.seed = validSeed(seed) ? seed : 1;
      this.gender = gender === 'female' ? 'female' : 'male';
      this.paused = false;
      this.loadFloor(validFloor(floorNumber) ? floorNumber : 1);
      this.emit('onChange');
      return this;
    }

    startTown(gender = 'male') {
      this.seed = 0;
      this.gender = gender === 'female' ? 'female' : 'male';
      this.paused = false;
      this.loadTown();
      this.emit('onChange');
      return this;
    }

    enterDungeon(seed, floorNumber = 1) {
      return this.start(seed, floorNumber, this.gender);
    }

    loadFloor(number) {
      this.campaignContext = null;
      this.area = 'dungeon';
      this.mapSystem = window.Dungeon;
      this.art = window.WorldArt;
      this.floorNumber = number;
      this.loadMap(this.mapSystem.generate(this.seed, number));
    }

    startMine(seed, context) {
      return this.startCampaignDungeon(seed,window.Mine,context);
    }

    startCampaignDungeon(seed, engine, context=null) {
      this.seed = seed;
      this.paused = false;
      this.campaignContext = context;
      this.loadCampaignDungeon(context?.run?.starCaveStart ?? 1,engine);
      this.emit('onChange');
      return this;
    }

    loadCampaignDungeon(number, engine=this.mapSystem, lootLayout=engine.LOOT_LAYOUT, resume=false) {
      this.area = 'mine';
      this.mapSystem = engine;
      this.art = engine;
      this.floorNumber = number;
      this.lootLayout = lootLayout;
      this.eventTick = 0;
      this.eventElapsed = 0;
      const context=this.campaignContext && {...this.campaignContext,resume};
      const floor = this.mapSystem.generate(this.seed,number,lootLayout,context);
      this.loadMap(floor);
      this.mapSystem.prepareArt(()=>{
        if (this.floor===floor && (this.roomImages.size||this.room?.starHall)) {
          this.roomImages.clear();
          if(this.handlers.onArtReady)this.emit('onArtReady');
          else this.draw();
        }
      });
    }

    loadTown() {
      this.campaignContext = null;
      this.area = 'town';
      this.mapSystem = window.FixedMaps;
      this.art = window.MoonInn;
      this.floorNumber = 1;
      this.loadMap(this.mapSystem.create());
    }

    loadMap(map) {
      this.finishScript(false);
      this.floor = map;
      this.roomId = this.floor.startId;
      this.player = { dir:'down', ...this.floor.spawn };
      this.visited = new Set([this.roomId]);
      this.motion = null;
      this.stride = 0;
      FieldSprites.reset(this.canvas);
      this.roomImages.clear();
      this.clearInput();
    }

    snapshot() {
      if (!this.floor) return null;
      // Only fully entered rooms and settled tiles are recorded during a move.
      return {
        version: 1, area: this.area, seed: this.seed, floorNumber: this.floorNumber,
        gender: this.gender, roomId: this.roomId,
        player: { ...this.player }, visited: [...this.visited],
        ...(this.area==='mine' && this.lootLayout>1 ? {lootLayout:this.lootLayout} : {})
      };
    }

    restore(data, dungeonEngine=window.Mine, context=null) {
      if (!data || data.version !== 1 || (data.area != null && !['town','dungeon','mine'].includes(data.area)) || !validSeed(data.seed) ||
          !validFloor(data.floorNumber) || !['male', 'female'].includes(data.gender)) return false;
      this.seed = data.seed;
      this.gender = data.gender;
      this.paused = false;
      if (data.area === 'town') this.loadTown();
      else if (data.area === 'mine') {
        const layout=data.lootLayout ?? 1;
        if(!dungeonEngine || data.floorNumber>floorLimit(dungeonEngine,layout))return false;
        // Read the saved layout and keep its floor numbering until the next expedition.
        this.campaignContext = context;
        this.loadCampaignDungeon(data.floorNumber,dungeonEngine,layout,true);
      } else this.loadFloor(data.floorNumber);
      const room = Number.isInteger(data.roomId) && this.floor.rooms[data.roomId];
      const position = this.area==='town' ? FixedMaps.restorePosition(room,data.player,room?.key==='trail'?this.npcs(room):undefined) : data.player;
      if (room && Number.isInteger(position?.x) && Number.isInteger(position?.y) &&
          (this.area==='mine' ? this.mapSystem.isWalkable(room,position.x,position.y) :
            this.isWalkable(room,position.x,position.y))) {
        this.roomId = room.id;
        this.player = {
          x: position.x, y: position.y,
          dir: validDirection(position.dir) ? position.dir : 'down'
        };
      }
      if (Array.isArray(data.visited)) {
        for (const id of data.visited) {
          if (Number.isInteger(id) && this.floor.rooms[id]) this.visited.add(id);
        }
      }
      this.visited.add(this.roomId);
      this.emit('onChange');
      return true;
    }

    emit(name, ...args) { return this.handlers[name]?.(this, ...args); }

    npcs(room) {
      if (this.area === 'mine') {
        const actor=this.emit('dungeonNpc',room);
        return actor ? [actor] : [];
      }
      if (this.area !== 'town') return [];
      return this.handlers.npcList?.(this, room) ?? room.npcs ?? [];
    }

    isWalkable(room, x, y) {
      return this.mapSystem.isWalkable(room, x, y) &&
        !this.npcs(room).some(person => person.solid !== false && person.x === x && person.y === y);
    }

    gate(direction) {
      return this.room.gates?.[direction] ||
        (this.room.gate?.direction === direction ? this.room.gate : null);
    }

    interaction() {
      if (this.motion || this.script) return null;
      if (this.area === 'mine') {
        const {x,y}=this.player;
        // Older saves can resume directly on a nearby stair without a new step.
        if (this.floor.stairApproach && this.room.tiles[y]?.[x]==='>') return {id:'dungeonStairs',mode:'step',x,y};
        return this.emit('dungeonInteraction') ?? this.mapSystem.fieldAction(this);
      }
      if (this.area !== 'town') return null;
      const {x, y, dir} = this.player;
      const d = DIRECTIONS[dir];
      const tx = x + d.x, ty = y + d.y;
      const npc = this.npcs(this.room).find(n => n.x === tx && n.y === ty);
      if (npc) return { ...npc, id: npc.eventId ?? npc.id, mode: 'face' };
      const points = this.room.interactions || [];
      const facing = points.find(p => p.mode === 'face' && (!p.north||dir==='up') && p.x === tx && p.y === ty &&
        !this.room.npcs?.some(n => n.id === p.id && n.x === tx && n.y === ty));
      if (facing) return facing;
      // The register spans several blocked tiles. Only extend its original
      // interaction while a reward is available, and only to the tile ahead.
      if (this.room.key==='hall') {
        const desk=this.room.props?.find(p=>p.kind==='table' && p.variant==='register');
        if (desk && Math.abs(tx-desk.x)<=Math.floor(desk.w/2) &&
            ty<=desk.y && ty>desk.y-desk.h && this.emit('deskRewardReady',this.room)) {
          const book=points.find(p=>p.id==='record' && p.mode==='face' && p.x===desk.x && p.y===desk.y);
          if (book) return book;
        }
      }
      const gate = this.gate(dir);
      if (gate && this.room.tiles[ty]?.[tx] === '+' && this.handlers.canExit?.(this,dir,gate) === false) {
        return { id:gate.eventId, mode:'gate', x:tx, y:ty, direction:dir };
      }
      return points.find(p => p.mode === 'step' && p.x === x && p.y === y) ?? null;
    }

    interact() {
      if (this.paused) return false;
      const event = this.interaction();
      if (!event) return false;
      if (event.id === 'dungeonStairs') return this.useStairs();
      if (this.area === 'mine' && event.id === 'mineBoss') {
        if (!this.handlers.onMineBoss) return false;
        this.clearInput();
        this.emit('onMineBoss');
        return true;
      }
      if (!this.handlers.onInteract) return false;
      this.clearInput();
      return this.emit('onInteract', event) !== false;
    }

    walkTo(x, y, finalFacing) {
      if (!this.floor || this.paused || this.script || this.motion ||
          !Number.isInteger(x) || !Number.isInteger(y) || !this.isWalkable(this.room,x,y)) {
        return Promise.resolve(false);
      }
      const room = this.room;
      const start = this.player.y * room.w + this.player.x;
      const goal = y * room.w + x;
      const queue = [start];
      const route = new Map([[start,null]]);
      for (let i = 0; i < queue.length && !route.has(goal); i++) {
        const previous = queue[i];
        const col = previous % room.w, row = Math.floor(previous / room.w);
        for (const [direction, delta] of Object.entries(DIRECTIONS)) {
          const nx = col + delta.x, ny = row + delta.y, next = ny * room.w + nx;
          if (room.tiles[ny]?.[nx] === '+' || route.has(next) || !this.isWalkable(room,nx,ny)) continue;
          route.set(next, {previous,direction});
          queue.push(next);
        }
      }
      if (!route.has(goal)) return Promise.resolve(false);
      const directions = [];
      for (let at = goal; at !== start;) {
        const step = route.get(at);
        directions.push(step.direction);
        at = step.previous;
      }
      return this.walkScript(directions.reverse(), finalFacing);
    }

    walkScript(directions, finalFacing) {
      if (!this.floor || this.paused || this.script || this.motion || !Array.isArray(directions) ||
          !directions.every(validDirection)) return Promise.resolve(false);
      this.clearInput();
      return new Promise(resolve => {
        this.script = { directions:[...directions], index:0, finalFacing, resolve };
        this.advanceScript();
      });
    }

    advanceScript() {
      const script = this.script;
      if (script.index === script.directions.length) {
        this.finishScript(true);
      } else if (!this.beginStep(script.directions[script.index++])) {
        this.finishScript(false);
      }
    }

    finishScript(completed) {
      const script = this.script;
      if (!script) return;
      this.script = null;
      if (completed && validDirection(script.finalFacing) && this.player.dir !== script.finalFacing) {
        this.player.dir = script.finalFacing;
        this.emit('onChange');
      }
      script.resolve(completed);
    }

    clearInput() {
      this.held = null;
      this.pending = null;
    }

    setPaused(value) {
      this.paused = Boolean(value);
      if (this.paused) this.clearInput();
    }

    setDirection(direction) {
      if (!validDirection(direction)) direction = null;
      if (this.paused || this.script || !this.floor || this.held === direction) return;
      this.held = direction;
      if (direction) this.requestStep(direction);
    }

    tapDirection(direction) {
      if (!this.paused && !this.script && this.floor && validDirection(direction)) this.requestStep(direction);
    }

    requestStep(direction) {
      // A short press between two animation frames survives keyup. One buffered
      // turn is enough; rapid tapping must never build up a long queue.
      if (!this.motion) this.beginStep(direction);
      else if (this.motion.kind === 'walk') this.pending = direction;
    }

    beginStep(direction) {
      const delta = DIRECTIONS[direction];
      const { x, y, dir: previous } = this.player;
      const nx = x + delta.x;
      const ny = y + delta.y;
      this.player.dir = direction;
      const room = this.room;
      const neighbor = room.exits[direction];
      const nextIsExit = room.tiles[ny]?.[nx] === '+' && atRoomEdge(room, nx, ny, direction);
      const onExit = room.tiles[y]?.[x] === '+' && atRoomEdge(room, x, y, direction);
      if (Number.isInteger(neighbor) && (nextIsExit || onExit)) {
        const gate = this.gate(direction);
        if (gate && this.handlers.canExit?.(this, direction, gate) === false) {
          this.clearInput();
          if (!this.script) this.emit('onInteract', {id:gate.eventId, mode:'gate', x:nx, y:ny, direction});
          this.emit('onChange');
          return false;
        }
        const target = this.floor.rooms[neighbor];
        const passage=this.area==='town' && (room.key==='library'||target.key==='library');
        const arrival = this.mapSystem.arrival(target, direction);
        if(passage)arrival.y=y;
        if (!this.isWalkable(target, arrival.x, arrival.y)) return false;
        
        const still=passage && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        this.motion = { kind: 'slide', direction, target, arrival, passage, elapsed: 0,
          duration: still?1:passage?3*WALK_MS:SLIDE_MS };
        this.pending = null;
        return true;
      }

      // Only block new steps. Old snapshots on a closed chest remain valid.
      const run=this.campaignContext?.run;
      if (!this.isWalkable(room, nx, ny) || (this.area==='mine' && run &&
          FieldLoot.contents(room).chests.some(c=>c.x===nx && c.y===ny && !FieldLoot.opened(run,c)))) {
        if (direction !== previous) this.emit('onChange');
        return false;
      }
      this.motion = { kind: 'walk', x: nx, y: ny, elapsed: 0, duration: WALK_MS };
      return true;
    }

    finishMove(move) {
      const originalMap = this.floor, walkingScript = this.script;
      this.motion = null;
      this.stride ^= 1;
      if (move.kind === 'slide') {
        FieldSprites.reset(this.canvas);
        this.roomId = move.target.id;
        this.player = { ...move.arrival, dir: move.direction };
        this.visited.add(this.roomId);
        // A reverse pressed during the pan may not immediately reopen its door.
        if (this.held === DIRECTIONS[move.direction].back) this.held = null;
        this.pending = null;
        this.emit('onRoom');
      } else {
        this.player.x = move.x;
        this.player.y = move.y;
      }
      this.emit('onStep');
      // An arrival hook can open a dialogue, start an actor walk, or replace
      // the map. Only the motion that just completed may advance its script.
      if (this.floor !== originalMap) return;
      if (walkingScript && walkingScript === this.script && !this.motion && !this.paused) {
        this.advanceScript();
      } else if (!walkingScript && !this.motion && !this.paused && !this.script) {
        if (this.useStairs()) return;
        const event = this.room.interactions?.find(p => p.mode === 'step' && p.x === this.player.x && p.y === this.player.y);
        if (event && this.handlers.onInteract && this.emit('onInteract', event) !== false) this.clearInput();
      }
      this.emit('onChange');
    }

    useStairs() {
      if (this.paused || this.motion) return false;
      if (this.area === 'mine' && this.mapSystem.atGuardian(this)) {
        if (!this.handlers.onMineBoss) return false;
        this.clearInput();
        this.emit('onMineBoss');
        return true;
      }
      if (!['mine','dungeon'].includes(this.area) || this.room.tiles[this.player.y][this.player.x] !== '>') return false;
      if (this.area === 'mine') {
        if (this.floorNumber>=floorLimit(this.mapSystem,this.lootLayout)) return false;
        // Older releases already upgraded their loot rules at a floor change;
        // keep that behavior without switching an active run to compact floors.
        this.loadCampaignDungeon(this.floorNumber+1,this.mapSystem,Math.max(4,this.lootLayout));
      } else this.loadFloor(this.floorNumber+1);
      this.emit('onStairs');
      this.emit('onChange');
      return true;
    }

    update(deltaMs) {
      if (this.paused || !this.floor || !Number.isFinite(deltaMs)) return;
      // Animation time while a browser tab is suspended must never move the
      // player an entire corridor on return.
      let remaining = Math.min(250, Math.max(0, deltaMs));
      if (!this.motion && !this.held && ['master','elite'].includes(this.floor.event?.kind)) {
        this.eventElapsed += remaining;
        if (this.eventElapsed >= 700) {
          this.eventElapsed %= 700;
          this.eventTick++;
          this.emit('onDungeonPatrol');
        }
      }
      while (remaining > 0 && !this.paused) {
        if (!this.motion) {
          if (this.script) {
            this.advanceScript();
            if (!this.motion) break;
          } else {
            const direction = this.pending || this.held;
            this.pending = null;
            if (!direction || !this.beginStep(direction)) break;
          }
        }
        const move = this.motion;
        const time = Math.min(remaining, move.duration - move.elapsed);
        move.elapsed += time;
        remaining -= time;
        if (move.elapsed >= move.duration) this.finishMove(move);
      }
    }

    // Invalidate only render surfaces. Never regenerate the map, loot or actors.
    invalidatePaint() {
      this.roomImages.clear();
      window.HeroArt.invalidateWalk(this.canvas);
      FieldSprites.reset(this.canvas);
    }

    imageFor(room) {
      let image = this.roomImages.get(room.id);
      const width = room.w * TILE, height = room.h * TILE;
      const previous = image?.getContext('2d');
      // A reset 2D context returns to smoothing=true, even when its dimensions
      // are unchanged. This check requires no synchronous pixel readback.
      if (!previous || image.width !== width || image.height !== height ||
          previous.imageSmoothingEnabled || previous.isContextLost?.()) {
        image = document.createElement('canvas');
        image.width = width;
        image.height = height;
        const ctx = image.getContext('2d');
        if (!ctx || ctx.isContextLost?.()) throw new Error('Room canvas unavailable');
        ctx.imageSmoothingEnabled = false;
        if (!this.emit('drawDungeonRoom',ctx,room)) this.art.drawRoom(ctx, room, this.floorNumber);
        if (ctx.isContextLost?.()) throw new Error('Room canvas lost');
        const discard = () => {
          if (this.roomImages.get(room.id) !== image) return;
          this.roomImages.delete(room.id);
          this.canvas.dispatchEvent(new Event('seimyaku-redraw'));
        };
        image.addEventListener('contextlost',discard,{once:true});
        image.addEventListener('contextrestored',discard,{once:true});
        this.roomImages.set(room.id, image);
      }
      return image;
    }

    draw() {
      if (!this.floor) return;
      const ctx = this.ctx;
      const canvas = this.canvas;
      const room = this.room;
      const move = this.motion;
      let { x, y, dir } = this.player;
      let frame = 0;
      let camera;
      let neighborOrigin;
      if (move) {
        const t = move.elapsed / move.duration;
        let footPhase = t;
        let foot = this.stride;
        if (move.kind === 'slide') {
          const delta = DIRECTIONS[move.direction];
          // Position the neighbor on the same world grid. Moving the camera
          // across both rooms keeps the two doors and the walking sprite aligned.
          if (room.shape || move.target.shape) {
            // Smaller chambers may have a different center line or arrive
            // against the far side of a wider chamber. Join the two doors.
            neighborOrigin = {
              x: delta.x>0 ? room.w : delta.x<0 ? -move.target.w : x-move.arrival.x,
              y: delta.y>0 ? room.h : delta.y<0 ? -move.target.h : y-move.arrival.y
            };
          } else {
            neighborOrigin = { x: delta.x * room.w, y: delta.y * room.h };
          }
          const oldCamera = cameraAt(room, x, y, canvas);
          const newCamera = cameraAt(move.target, move.arrival.x, move.arrival.y, canvas);
          const eased = t * t * (3 - 2 * t);
          camera = {
            x: interpolate(oldCamera.x, neighborOrigin.x * TILE + newCamera.x, eased),
            y: interpolate(oldCamera.y, neighborOrigin.y * TILE + newCamera.y, eased)
          };
          // Give camera and hero the same ease to avoid a small counter-step at each end.
          x = interpolate(x, neighborOrigin.x + move.arrival.x, move.passage?eased:t);
          y = interpolate(y, neighborOrigin.y + move.arrival.y, t);
          const gait = t * 3;
          footPhase = gait % 1;
          foot = (this.stride + Math.floor(gait)) % 2;
        } else {
          x = interpolate(x, move.x, t);
          y = interpolate(y, move.y, t);
        }
        if (footPhase > 0.15 && footPhase < 0.82) frame = foot + 1;
      }
      camera ??= cameraAt(room, x, y, canvas);
      const left = Math.round(camera.x);
      const top = Math.round(camera.y);
      const layers = [{ room, x:-left, y:-top }];
      if (neighborOrigin) {
        layers.push({ room:move.target, x:neighborOrigin.x*TILE-left, y:neighborOrigin.y*TILE-top });
      }
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#10292b';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const actors = [{x:Math.round((x+0.5)*TILE)-left, y:Math.round((y+1)*TILE)-top-1}];
      const talk = this.paused ? null : this.interaction();
      let talkActor;
      for (const layer of layers) {
        if(layer.room.starHall)ObservationRoutes.paintHall(ctx,layer,actors[0]);
        else ctx.drawImage(this.imageFor(layer.room), layer.x, layer.y);
        this.emit('drawLoot',ctx,layer);
        for (const npc of this.npcs(layer.room)) {
          const sx = layer.x + (npc.x + 0.5)*TILE, sy = layer.y + (npc.y + 1)*TILE - 1;
          if (sx > -16 && sx < canvas.width+16 && sy >= 0 && sy < canvas.height+32) actors.push({x:sx,y:sy,npc,room:layer.room});
        }
      }
      actors.sort((a,b) => a.y-b.y);
      for (const actor of actors) {
        ctx.fillStyle = 'rgba(12,27,32,0.45)';
        ctx.fillRect(actor.x - 4, actor.y - 1, 8, 2);
        ctx.fillRect(actor.x - 6, actor.y - 1, 12, 1);
        if (actor.npc?.role==='eventMaster') window.DungeonEventArt.drawMaster(ctx,actor.npc,actor.x,actor.y,actor.npc.frame);
        else if (actor.npc) window.PeopleArt.drawNPC(ctx, actor.npc, Math.round(actor.x), Math.round(actor.y),actor.npc.leadFrame||0);
        else window.HeroArt.drawWalk(ctx, this.gender, dir, frame, actor.x, actor.y);
        if (actor.npc && talk?.mode === 'face' && talk.x === actor.npc.x && talk.y === actor.npc.y) talkActor = actor;
        for (const layer of layers) {
          this.art.drawForeground?.(ctx, layer.room, actor.x, actor.y, layer.x, layer.y);
        }
      }
      for (const layer of layers) this.emit('drawLootFX',ctx,layer);
      const markers=window.NpcMarkers;
      if (this.area==='town' && markers) {
        for (const actor of actors) {
          if (!actor.npc) continue;
          const kind=this.emit('npcMarker',actor.npc,actor.room);
          const anchorHeight=actor.npc.role==='child'?21:27;
          if (markers.draw(ctx,actor.x,actor.y,kind,{anchorHeight}) && talkActor===actor) talkActor=null;
        }
        for (const layer of layers) {
          for (const point of layer.room.interactions ?? []) {
            const kind=this.emit('pointMarker',point,layer.room);
            if (!kind) continue;
            const prop=layer.room.props?.find(item=>item.x===point.x && item.y===point.y);
            const anchorRadius=prop ? prop.w*TILE/2 : 0;
            const anchorHeight=prop?.kind==='sign' ? 14 : prop?.variant==='register' ? TILE : 30;
            markers.draw(ctx,layer.x+(point.x+.5)*TILE,layer.y+(point.y+1)*TILE-1,kind,{anchorHeight,anchorRadius});
          }
        }
      }
      if (talkActor) {
        const bx = talkActor.x - 4, by = talkActor.y - 28;
        ctx.fillStyle = '#3b3227'; ctx.fillRect(bx,by,8,5); ctx.fillRect(bx+2,by+5,3,2);
        ctx.fillStyle = '#f6d99c'; ctx.fillRect(bx+1,by+1,6,3); ctx.fillRect(bx+3,by+4,1,2);
        ctx.fillStyle = '#715034'; ctx.fillRect(bx+2,by+2,1,1); ctx.fillRect(bx+5,by+2,1,1);
      }
    }
  }

  window.Exploration = Exploration;
})();
