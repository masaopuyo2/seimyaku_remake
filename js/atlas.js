// Dungeon destinations follow the same visited-room record as the room map.
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const colors = {
    paper:'#11262b', grid:'#1b3438', edge:'#486665', trail:'#82a99a',
    gold:'#f2d397', seen:'#96ceac', unknown:'#829c96', text:'#dce8db'
  };
  const shortName = {
    square:'灯台広場',harbor:'波止場',tavern:'三日月亭',trainingCourt:'修練場',shops:'職人通り',gate:'城門',
    library:'王立図書館',vault:'地下禁書庫',hall:'正面広間',corridor:'東回廊',throne:'謁見の間',trail:'星路の入口',
    arenaExterior:'格闘場前庭',arenaInterior:'格闘場受付',arenaFloor:'試合場'
  };
  const townCardWidth = 78;
  const japaneseDirection = {up:'北',right:'東',down:'南',left:'西'};
  const goalMarks = {
    stairs:{label:'下り階段',color:'#b5eee9',
      path:'M-4 -3H4V-1H3V0H2V2H1V3H-1V2H-2V0H-3V-1H-4Z'},
    boss:{label:'守護獣',color:'#efa684',
      path:'M-4 -4H-2V-2H2V-4H4V-1H3V2H2V4H-2V2H-3V-1H-4Z'},
    lantern:{label:'灯りの目印',color:'#e3c376',
      path:'M-1 -3H1V-1H2V2H1V3H-1V2H-2V-1H-1Z'}
  };
  // Keep each silhouette legible beside the room, chest and staircase at once.
  const eventMarks = {
    spring:{color:'#65e3fa',path:'M-1 -6H1V-4H2V-2H3V0H4V4H2V5H-2V4H-4V0H-3V-2H-2V-4H-1Z',ink:'M-2 0H-1V2H1V3H-2Z'},
    nest:{color:'#ffc680',path:'M-2 -5H2V-4H3V-2H4V2H-4V-2H-3V-4H-2ZM-6 1H-4V2H4V1H6V3H4V5H-4V3H-6Z',ink:'M-2 -2H0V0H-2ZM1 0H2V1H1Z'},
    den:{color:'#ff7e75',path:'M-5 -5L-2 -3H2L5 -5V0H4V2H2V4H-2V2H-4V0H-5ZM-6 2L-3 4H3L6 2V4L3 6H-3L-6 4Z',ink:'M-3 -1L-1 0V1H-3ZM3 -1L1 0V1H3Z'},
    master:{color:'#a8cffc',path:'M-5 -5H5V1L3 4L0 6L-3 4L-5 1Z',ink:'M-1 -3H1V-1H3V1H1V3H-1V1H-3V-1H-1Z'},
    elite:{color:'#ffac60',path:'M-6 -4L-3 -1L0 -6L3 -1L6 -4L4 3H-4ZM-4 4H4V5H-4Z',ink:'M0 -2L1.5 0L0 2L-1.5 0Z'},
    giant:{color:'#f6a2cd',path:'M-6 -3H-4V0H-6ZM-3 -5H-1V-1H-3ZM1 -5H3V-1H1ZM4 -3H6V0H4ZM-2 0H2V1H3V2H4V5H-4V2H-3V1H-2Z'},
    ancient:{color:'#ff9e89',path:'M-5 -5L-2 -4L5 4L4 5L-4 -2ZM5 -5L4 -2L-4 5L-5 4L2 -4ZM-5 1L-1 5H-3L-6 2ZM5 1L6 2L3 5H1Z'},
    treasure:{color:'#ffe080',path:'M-5 -3H-3V-5H3V-3H5V5H-5Z',ink:'M-4 -1H4V1H1V3H-1V1H-4Z'},
    merchant:{color:'#95e6a6',path:'M-4 -5H4L6 -1V1H5V5H-5V1H-6V-1Z',ink:'M-3 1H3V3H-3ZM-2 -4H-1V-1H-2ZM1 -4H2V-1H1Z'},
    grandMerchant:{label:'星渡りの大商人',color:'#ffe781',path:'M0 -6L6 -1L4 5H-4L-6 -1Z',ink:'M0 -4L1 -1L4 0L1 1L0 4L-1 1L-4 0L-1 -1Z'},
    memory:{label:'未読の記録',color:'#cfb7ff',path:'M-4 -5H4V3H5V5H-5V3H-4Z',ink:'M-2 -3H2V-2H-2ZM-2 -1H2V0H-2ZM-2 1H1V2H-2Z'}
  };
  const eventLabel=kind=>eventMarks[kind]?.label || DungeonEvents.label(kind) || 'イベント';
  let descriptionNumber = 0;

  function svg(tag, attrs={}, text) {
    const node = document.createElementNS(NS,tag);
    for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function groupState(g, expanded,hints) {
    const town = g.area === 'town' || g.floor.fixed;
    const seen = g.visited instanceof Set ? g.visited : new Set(g.visited);
    const known = new Set([g.roomId, ...seen]);
    if (town && expanded) {
      for (const r of g.floor.rooms) known.add(r.id);
    } else {
      for (const id of seen) for (const neighbor of Object.values(g.floor.rooms[id].exits)) known.add(neighbor);
    }
    if(!town && hints){
      for(const id of hints.guideRooms)known.add(id);
      for(const id of hints.chestRooms)known.add(id);
      if(hints.lantern)for(const id of hints.eventRooms?.keys() ?? [])known.add(id);
      if(hints.goalRoom!==null)known.add(hints.goalRoom);
    }
    let rooms=g.floor.rooms.filter(r=>known.has(r.id));
    if (town) {
      const harbor=g.floor.rooms[g.floor.byKey?.harbor],inn=g.floor.rooms[g.floor.byKey?.tavern];
      if(harbor && inn){
        if(seen.has(harbor.id)||g.roomId===harbor.id)known.add(inn.id);
        if(seen.has(inn.id)||g.roomId===inn.id)known.add(harbor.id);
      }
      if(seen.has(g.floor.byKey.hall))known.add(g.floor.byKey.library);
      if(!seen.has(g.floor.byKey.vault)&&!window.SeimyakuSession?.story?.library?.vaultOpened)known.delete(g.floor.byKey.vault);
      // Keep position data for old or mixed asset sets local to this drawing.
      rooms=g.floor.rooms.filter(r=>known.has(r.id)).map(r=>
        r===inn&&harbor&&!(Number.isFinite(r.gx)&&Number.isFinite(r.gy))
          ? {...r,gx:harbor.gx,gy:harbor.gy-1} : r
      ).filter(r=>Number.isFinite(r.gx)&&Number.isFinite(r.gy));
      if(!rooms.length)rooms=[{...g.floor.rooms[g.roomId],gx:0,gy:0}];
    }
    return {town,seen,rooms};
  }
  function roomLabel(room, town) {
    return town ? room.name : '第' + (room.id+1) + '室';
  }
  function visibleGoal(room, explored, hints) {
    const hinted = hints?.goalRoom === room.id;
    if (room.mineMark?.id==='mineBoss') return explored || hinted ? 'boss' : null;
    if (!room.stairs || room.tiles[room.stairs.y]?.[room.stairs.x]!=='>') return null;
    if (explored) return 'stairs';
    // A lantern still supplies a clue. It does not mark a staircase as found.
    return hinted && hints.lantern ? 'lantern' : null;
  }
  function goalMarker(container,x,y,kind,scale=1) {
    const {path,color,label}=goalMarks[kind];
    const shape=svg('path',{d:path,transform:`translate(${x} ${y}) scale(${scale})`,fill:color,stroke:'#14262b','stroke-width':.8});
    shape.append(svg('title',{},label));
    container.append(shape);
    return shape;
  }
  function eventMarker(container,x,y,kind,scale=1) {
    const mark=eventMarks[kind] ?? {color:colors.gold,path:'M0 -5L5 0L0 5L-5 0Z'};
    const icon=svg('g',{transform:`translate(${x} ${y}) scale(${scale})`,'data-map-event':kind});
    icon.append(svg('title',{},eventLabel(kind)),svg('path',{d:mark.path,fill:mark.color,
      stroke:'#0a1d23','stroke-width':1.6,'stroke-linejoin':'round','paint-order':'stroke'}));
    if(mark.ink)icon.append(svg('path',{d:mark.ink,fill:'#153239'}));
    container.append(icon);
  }
  function marker(container,x,y,status,radius) {
    const tone = status === 'here' ? colors.gold : status === 'seen' ? colors.seen : colors.unknown;
    if (status === 'here') {
      container.append(svg('path',{d:`M ${x} ${y-radius-1} l ${radius+1} ${radius+1} -${radius+1} ${radius+1} -${radius+1} -${radius+1} Z`,fill:tone}));
      container.append(svg('rect',{x:x-1,y:y-1,width:2,height:2,fill:'#544831'}));
    } else {
      const box = {x:x-radius,y:y-radius,width:2*radius,height:2*radius,fill:status==='seen'?tone:colors.paper,stroke:tone,'stroke-width':1.4};
      if (status === 'new') box['stroke-dasharray'] = '3 1.3';
      container.append(svg('rect',box));
    }
  }
  function addGrid(root,width,height,spacing) {
    let d='';
    for(let x=0;x<=width;x+=spacing) d += `M${x+.5} 0v${height}`;
    for(let y=0;y<=height;y+=spacing) d += `M0 ${y+.5}h${width}`;
    root.append(svg('rect',{width,height,fill:colors.paper}), svg('path',{d,fill:'none',stroke:colors.grid,'stroke-width':0.65}));
  }
  function render(g,expanded=false,hints=null,travel=null) {
    const {town,seen,rooms} = groupState(g,expanded,hints);
    const labeled = expanded && town;
    const interactive=labeled&&travel;
    const current = g.floor.rooms[g.roomId];
    const title = town ? '灯台街ルノ・星灯城の案内図' : `地下 ${g.floorNumber} 階の地図`;
    const directions = current.key==='vault'?'南口から王立図書館':current.key==='tavern'?'南の扉から波止場':Object.keys(current.exits).map(d=>japaneseDirection[d]).join('・')+(current.key==='harbor'?'・三日月亭の扉':'');
    const isExplored = room => seen.has(room.id) || room.id===g.roomId;
    const goals = new Map(town ? [] : rooms.map(room=>[room.id,visibleGoal(room,isExplored(room),hints)]));
    const events=!town && hints?.lantern ? hints.eventRooms : null;
    const eventText=rooms.filter(r=>events?.has(r.id)).map(r=>eventLabel(events.get(r.id))+'は'+roomLabel(r,false)+'。').join('');
    const destination = rooms.find(room=>['stairs','boss'].includes(goals.get(room.id)));
    const destinationLabel=destination ? `${goalMarks[goals.get(destination.id)].label}は${roomLabel(destination,town)}。` : '';
    const root = svg('svg',{
      xmlns:NS, role:interactive?'group':'img', 'aria-label':`${title}。現在地は${roomLabel(current,town)}。出口は${directions}。${destinationLabel}${eventText}`,
      'font-family':'system-ui, sans-serif'
    });
    const xs = rooms.map(r=>r.gx), ys=rooms.map(r=>r.gy);
    const minX=Math.min(...xs), maxX=Math.max(...xs), minY=Math.min(...ys), maxY=Math.max(...ys);
    const dx = labeled ? 89 : expanded ? 53 : 25;
    const dy = interactive ? 54 : labeled ? 32 : expanded ? 37 : 21;
    const spanX=(maxX-minX)*dx, spanY=(maxY-minY)*dy;
    const sideSpace=labeled ? townCardWidth + 14 : 60;
    const w = expanded ? Math.max(300,spanX+sideSpace) : Math.max(98,spanX+24);
    const h = interactive ? spanY+78 : expanded ? Math.max(126,spanY+54) : Math.max(48,spanY+18);
    const left=(w-spanX)/2, top=(h-spanY)/2+(interactive?10:expanded?5:0);
    const pt = r => [left+(r.gx-minX)*dx,top+(r.gy-minY)*dy];
    root.setAttribute('viewBox',`0 0 ${w} ${h}`);
    if(expanded){
      root.setAttribute('width',w);
      root.setAttribute('height',h);
    }else root.style.cssText='display:block;width:100%;height:100%';
    root.append(svg('title',{},title));
    if (expanded) {
      const descId = 'seimyaku-map-description-' + (++descriptionNumber);
      const detail = rooms.map(r => {
        const state = r.id === g.roomId ? '現在地' : seen.has(r.id) ? '訪問済み' : '未訪問';
        const goal = goalMarks[goals.get(r.id)]?.label;
        const revealed=[hints?.chestRooms.has(r.id)?'宝箱':null,goal,events?.has(r.id)?eventLabel(events.get(r.id)):null].filter(Boolean);
        const label=[roomLabel(r,town),state,...revealed].join('、')+'。';
        if (!town && !isExplored(r)) return label;
        const exits = Object.entries(r.exits).map(([dir,id]) => japaneseDirection[dir]+'に'+roomLabel(g.floor.rooms[id],town));
        if(r.key==='vault')exits.push('南口から王立図書館');
        if(r.key==='tavern')exits.push('南の扉から波止場');
        if(r.key==='harbor')exits.push('扉から三日月亭');
        return exits.length ? label+exits.join('、')+'。' : label;
      });
      root.append(svg('desc',{id:descId},detail.join(' ')));
      root.setAttribute('aria-describedby',descId);
    }
    addGrid(root,w,h,expanded?13:10);
    if (expanded) {
      const heading = town ? 'ルノ近郊' : '地下 ' + g.floorNumber + ' 階';
      root.append(svg('text',{x:9,y:13,fill:'#b9cbb9','font-size':9,'font-weight':600},heading));
      root.append(svg('path',{d:`M${w-26} 15l3-8 3 8-3-2Z`,fill:colors.gold}),
        svg('text',{x:w-17,y:14,'font-size':8,fill:colors.gold},'北'));
    }
    const ids = new Set(rooms.map(r=>r.id));
    if(town){
      for(const [from,to] of [['library','vault']]){
        const u=rooms.find(r=>r.key===from),v=rooms.find(r=>r.key===to);
        if(u&&v){const [x1,y1]=pt(u),[x2,y2]=pt(v);root.append(svg('line',{x1,y1,x2,y2,stroke:colors.trail,'stroke-width':2,'stroke-dasharray':'3 2'}));}
      }
      const a=rooms.find(r=>r.key==='harbor'),b=rooms.find(r=>r.key==='tavern');
      if(a&&b){
        const [x1,y1]=pt(a),[x2,y2]=pt(b);
        root.append(svg('line',{x1,y1,x2,y2,stroke:seen.has(b.id)?colors.trail:colors.edge,
          'stroke-width':expanded?2.25:1.8,'stroke-dasharray':'3 1.6','data-map-door':'tavern'}));
      }
    }
    for (const a of rooms) {
      for (const bId of Object.values(a.exits)) {
        if (a.id >= bId || !ids.has(bId)) continue;
        const b=g.floor.rooms[bId];
        const guided=hints?.guideRooms.has(a.id) && hints.guideRooms.has(bId);
        if (!town && !guided && !seen.has(a.id) && !seen.has(bId)) continue;
        const [x1,y1]=pt(a),[x2,y2]=pt(b);
        const stroke=guided?'#72c9cf':seen.has(a.id)&&seen.has(bId)?colors.trail:colors.edge;
        root.append(svg('line',{x1,y1,x2,y2,stroke,'stroke-width':expanded?2.25:1.8}));
      }
    }
    for (const room of rooms) {
      const [x,y]=pt(room);
      const status = room.id===g.roomId ? 'here' : seen.has(room.id)?'seen':'new';
      const stateText = status === 'here' ? '現在地' : status==='seen'?'訪問済み':'未訪問';
      const node=svg('g',{'data-room':room.id,'data-status':status});
      node.append(svg('title',{},roomLabel(room,town)+'（'+stateText+'）'));
      if(interactive){
        const target=travel.get(room.key),multi=target?.sites.length>1;
        const label=shortName[room.key]||room.name;
        const ready=target&&target.sites.some(site=>!site.reason);
        const active=status==='here';
        node.classList.add('atlas-stop');
        const bg=svg('rect',{class:'atlas-place',x:x-40,y:y-21,width:80,height:42,rx:2});
        node.append(bg);
        marker(node,x-32,y-(multi?7:0),status,3.1);
        node.append(svg('text',{x:x+4,y:y+(multi?-6:1),'text-anchor':'middle','dominant-baseline':'middle',
          fill:active?colors.gold:colors.text,'font-size':label.length>4?12.4:14,'font-weight':650},label));
        if(multi)node.append(svg('text',{x,y:y+14,fill:active?colors.gold:'#aedfc9','text-anchor':'middle',
          'font-size':11.5,'font-weight':600},target.sites.length+'施設  ›'));
        if(ready){
          // The transparent target extends over the surrounding gap, never another room.
          node.append(svg('rect',{x:x-44,y:y-26,width:88,height:52,fill:'transparent'}));
          node.setAttribute('data-map-room',room.key);
          node.setAttribute('role','button');node.setAttribute('tabindex','0');
          const action=multi?'施設を選ぶ':target.sites[0].name+'へ移動';
          node.setAttribute('aria-label',label+'、'+stateText+'、'+action);
          if(multi)node.setAttribute('aria-haspopup','dialog');
          const choose=()=>target.select(node);
          node.addEventListener('click',choose);
          node.addEventListener('keydown',e=>{
            if(!['Enter',' ','Spacebar'].includes(e.key)||e.altKey||e.metaKey||e.ctrlKey)return;
            e.preventDefault();e.stopPropagation();
            if(!e.repeat)choose();
          });
        }else{
          node.setAttribute('aria-disabled','true');
        }
      }else if (labeled) {
        const color = status==='here'?colors.gold:status==='seen'?colors.seen:colors.unknown;
        const fill = status==='here'?'#403d31':status==='seen'?'#233e3c':'#183033';
        node.append(svg('rect',{x:x-townCardWidth/2,y:y-10.5,width:townCardWidth,height:21,rx:1,fill,stroke:color,'stroke-width':status==='here'?1.6:1}));
        marker(node,x-29,y,status,3);
        node.append(svg('text',{x:x+5,y:y+.6,'text-anchor':'middle','dominant-baseline':'middle',fill:status==='here'?colors.gold:colors.text,'font-size':11,'font-weight':status==='here'?700:500},shortName[room.key] || room.name));
      } else {
        const radius = expanded ? 6 : 4;
        marker(node,x,y,status,radius);
        if (expanded) {
          const label = seen.has(room.id) ? String(room.id+1) : '？';
          node.append(svg('text',{x:x+10,y:y+3.5,fill:status==='here'?colors.gold:colors.text,'font-size':10},label));
        }
      }
      if(hints?.chestRooms.has(room.id)){
        node.append(svg('rect',{x:x-11,y:y-9,width:6,height:5,fill:colors.gold,stroke:'#302f25','stroke-width':.7,'data-map-loot':'chest'}));
      }
      const event=events?.get(room.id);
      if(event)eventMarker(node,x-(expanded?12:7),y+(expanded?10:4.5),event,expanded?1.2:.66);
      const goal=goals.get(room.id);
      if(goal){
        const shape=goalMarker(node,x+(expanded?11:8),y+(expanded?11:5),goal,expanded?1.3:.85);
        shape.setAttribute(goal==='lantern'?'data-map-hint':'data-map-goal',goal);
      }
      root.append(node);
    }
    return root;
  }
  function legend(g,hints=null) {
    const container=document.createElement('div');
    container.className='atlas-legend';
    container.style.cssText='display:flex;align-items:center;flex-wrap:wrap;gap:6px 14px;margin-top:9px;color:#c6d6ca;font-size:12px';
    for (const [status,title] of [['here','現在地'],['seen','訪問済み'],['new','未訪問']]) {
      const row=document.createElement('span');
      row.style.cssText='display:inline-flex;align-items:center;gap:5px';
      const icon=svg('svg',{viewBox:'0 0 14 14',width:14,height:14,'aria-hidden':'true'});
      marker(icon,7,7,status,3.6);
      row.append(icon,document.createTextNode(title)); container.append(row);
    }
    if(g.area==='town' || g.floor.fixed)return container;
    const {seen,rooms}=groupState(g,true,hints);
    const goals=new Set(rooms.map(room=>visibleGoal(room,seen.has(room.id)||room.id===g.roomId,hints)));
    for(const kind of ['stairs','boss','lantern']){
      if(!goals.has(kind))continue;
      const row=document.createElement('span');
      row.dataset.atlasLegend=kind;
      row.style.cssText='display:inline-flex;align-items:center;gap:5px';
      const icon=svg('svg',{viewBox:'0 0 14 14',width:14,height:14,'aria-hidden':'true'});
      goalMarker(icon,7,7,kind,1.2);
      row.append(icon,document.createTextNode(goalMarks[kind].label));
      container.append(row);
    }
    for(const [kind,shown,title,color] of [
      ['chest',hints?.chestRooms.size,'宝箱',colors.gold],
      ['guide',hints?.guideRooms.size,'階段への道','#72c9cf']
    ]){
      if(!shown)continue;
      const entry=document.createElement('span');entry.dataset.atlasLegend=kind;
      entry.textContent='◆ '+title;entry.style.color=color;container.append(entry);
    }
    if(hints?.lantern)for(const kind of new Set(hints.eventRooms?.values())){
      const row=document.createElement('span');
      row.dataset.atlasLegend=kind;
      row.style.cssText='display:inline-flex;align-items:center;gap:5px';
      const icon=svg('svg',{viewBox:'0 0 16 16',width:16,height:16,'aria-hidden':'true'});
      eventMarker(icon,8,8,kind,1.1);
      row.append(icon,document.createTextNode(eventLabel(kind)));
      container.append(row);
    }
    return container;
  }
  window.Atlas = Object.freeze({render,legend});
})();
