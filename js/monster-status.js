// These marks only describe a species the calling screen may already disclose.
window.MonsterStatus = (() => {
  'use strict';
  const labels = {
    registered:'図鑑登録済み',
    joined:'仲間加入済み',
    held:'現在所持中'
  };
  const keys = Object.keys(labels);
  const unknown = Object.freeze({registered:false,joined:false,held:false});

  const fromRecord = row => row?{registered:true,joined:row.owned,held:row.held}:unknown;

  function read(story) {
    const statuses = new Map(Observation.entries(story).map(row=>[row.id,fromRecord(row)]));
    return id=>statuses.get(id) ?? unknown;
  }

  function mark(key) {
    const dot = document.createElement('span');
    dot.className = 'monster-status-dot';
    dot.dataset.monsterStatus = key;
    dot.setAttribute('aria-hidden','true');
    return dot;
  }

  function append(target,status,captions=labels) {
    const active = Object.keys(captions).filter(key=>status[key]);
    if(!active.length)return null;
    const badges = document.createElement('span');
    badges.className = 'monster-status';
    const description = active.map(key=>captions[key]).join('・');
    badges.setAttribute('role','img');
    badges.setAttribute('aria-label',description);
    badges.title = description;
    badges.append(...active.map(mark));
    target.append(badges);
    return badges;
  }

  function legend() {
    const group = document.createElement('p');
    group.className = 'monster-status-legend';
    for(const key of keys) {
      const item = document.createElement('span');
      item.append(mark(key),labels[key]);
      group.append(item);
    }
    return group;
  }

  return Object.freeze({read,fromRecord,append,legend});
})();
