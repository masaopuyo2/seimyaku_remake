// Combat presentation preferences are independent of a particular adventure.
(() => {
  'use strict';
  const key='seimyaku2.battle-effects.v1';
  const modes={all:'通常演出',boss:'ボス戦のみ',off:'演出OFF'};
  const speedKey='seimyaku2.auto-speed.v1';
  const speeds=[1,2,3];
  let mode='all',speed=1;
  try{const saved=localStorage.getItem(speedKey);if(/^[123]$/.test(saved))speed=Number(saved);}catch{}
  function setSpeed(value){
    speed=speeds.includes(value)?value:1;
    try{localStorage.setItem(speedKey,String(speed));}catch{}
    return speed;
  }
  try{const saved=localStorage.getItem(key);if(Object.hasOwn(modes,saved))mode=saved;}catch{}
  function selector(){
    const field=document.createElement('fieldset');field.className='jr-fx-options';field.id='battleFxMode';
    const legend=document.createElement('legend');legend.textContent='戦闘演出';field.append(legend);
    const buttons=Object.entries(modes).map(([id,name])=>{
      const button=document.createElement('button');button.type='button';button.className='jr-fx-option';
      button.textContent=name;button.setAttribute('aria-pressed',String(id===mode));
      button.onclick=()=>{
        mode=id;try{localStorage.setItem(key,mode);}catch{}
        for(const choice of buttons)choice.setAttribute('aria-pressed',String(choice===button));
      };
      field.append(button);
      return button;
    });
    const rate=document.createElement('fieldset');rate.id='battleAutoSpeed';rate.className='jr-fx-options';
    const title=document.createElement('legend');title.textContent='オート速度';rate.append(title);
    const choices=speeds.map(n=>{
      const b=document.createElement('button');b.type='button';b.className='jr-fx-option';
      b.textContent='×'+n;b.setAttribute('aria-label',n+'倍');b.setAttribute('aria-pressed',String(speed===n));
      b.onclick=()=>{
        setSpeed(n);
        for(const choice of choices)choice.setAttribute('aria-pressed',String(choice===b));
      };
      rate.append(b);return b;
    });
    const group=document.createDocumentFragment();group.append(field,rate);return group;
  }
  window.BattleSettings=Object.freeze({get mode(){return mode;},get speed(){return speed;},setSpeed,selector});
})();

/* Audio controls shared by the title and exploration menus. */
window.SoundSettings = (() => {
  'use strict';

  const levels = [
    ['master', 'マスター音量'],
    ['bgm', 'BGM音量'],
    ['se', 'SE音量']
  ];
  let dispose = null;
  let serial = 0;

  function element(tag, label, className) {
    const node = document.createElement(tag);
    if (label) node.textContent = label;
    if (className) node.className = className;
    return node;
  }

  function button(label, handler) {
    const node = element('button', label, 'r6-sound-button');
    node.type = 'button';
    node.addEventListener('click', handler);
    return node;
  }

  function close() {
    dispose?.();
    dispose = null;
  }

  function create() {
    close();
    const unique = ++serial;
    const page = element('div', '', 'jr-page r6-sound-page');
    const edition = element('section', '', 'r6-sound-mix');
    const editionTitle = element('h3','BGMモード','r6-sound-section');
    editionTitle.id = 'soundEditionTitle' + unique;
    edition.setAttribute('aria-labelledby',editionTitle.id);
    const editions = element('div', '', 'r6-sound-actions');
    const modeButtons = [['classic','クラシック'],['remaster','リマスター']].map(([key,label])=>{
      const choice = button(label,()=>GameSound.set({musicMode:key}));
      choice.dataset.soundMusicMode=key;
      editions.append(choice);
      return {key,choice};
    });
    edition.append(editionTitle,editions);
    page.append(edition);
    const part = element('section', '', 'r6-sound-mix');
    const heading = element('h3', '再生音量', 'r6-sound-section');
    heading.id = 'soundMixerTitle' + unique;
    part.setAttribute('aria-labelledby', heading.id);
    part.append(heading);

    const meters = levels.map(([key, label]) => {
      const row = element('div', '', 'r6-sound-meter');
      const name = element('label', label);
      const display = element('output');
      const range = element('input');
      range.id = 'soundLevel-' + key + '-' + unique;
      range.dataset.soundVolume = key;
      range.type = 'range';
      range.min = '0';
      range.max = '100';
      range.step = '1';
      name.htmlFor = range.id;
      display.htmlFor.add(range.id);
      // The range announces its own value. Keep the visual number from speaking twice.
      display.setAttribute('aria-hidden','true');
      range.addEventListener('input', () => GameSound.set({[key]:Number(range.value)}));
      row.append(name, display, range);
      part.append(row);
      return {key, range, display};
    });

    const mixActions = element('div', '', 'r6-sound-actions');
    const mute = button('全体をミュート', () => {
      const wasMuted = GameSound.settings.muted;
      GameSound.set({muted:!wasMuted});
      if (wasMuted) GameSound.channel();
    });
    mute.dataset.soundMute = '';
    const reset = button('初期値に戻す', () => {
      GameSound.reset();
      sync();
    });
    reset.dataset.soundReset = '';
    mixActions.append(mute,reset);
    part.append(mixActions);
    page.append(part);

    function sync() {
      const settings = GameSound.settings;
      for (const {key,choice} of modeButtons)choice.setAttribute('aria-pressed',String(settings.musicMode===key));
      for (const {key, range, display} of meters) {
        const amount = String(settings[key]);
        const formatted = amount + '%';
        range.value = amount;
        range.setAttribute('aria-valuetext',formatted);
        display.value = formatted;
        range.style.setProperty('--level',formatted);
      }
      mute.setAttribute('aria-pressed',String(settings.muted));
      mute.textContent = settings.muted ? 'ミュートを解除' : '全体をミュート';
    }

    // Keep settings synchronized with the header shortcut and other open tabs.
    window.addEventListener('seimyaku-audio-settings',sync);
    dispose = () => window.removeEventListener('seimyaku-audio-settings',sync);
    sync();
    return page;
  }

  return Object.freeze({create, close});
})();
