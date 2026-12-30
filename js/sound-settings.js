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
  const birthKey='seimyaku2.workshop-effects.v1';
  const birthModes={all:'通常',short:'簡易',off:'演出OFF'};
  let birthMode;
  try{
    const saved=localStorage.getItem(birthKey);
    if(Object.hasOwn(birthModes,saved))birthMode=saved;
  }catch{}
  function birthEffect(){return birthMode??(mode==='off'?'off':'all')}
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
    const birth=document.createElement('fieldset');birth.id='workshopFxMode';birth.className='jr-fx-options';
    const caption=document.createElement('legend');caption.textContent='工房の誕生演出';birth.append(caption);
    function mark(){for(const b of birth.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.mode===birthEffect()))}
    for(const [id,label] of Object.entries(birthModes)){
      const b=document.createElement('button');b.type='button';b.className='jr-fx-option';b.dataset.mode=id;b.textContent=label;
      b.onclick=()=>{birthMode=id;try{localStorage.setItem(birthKey,id)}catch{}mark()};
      birth.append(b);
    }
    mark();field.addEventListener('click',mark);
    const group=document.createDocumentFragment();group.append(field,rate,birth);return group;
  }
  window.BattleSettings=Object.freeze({get mode(){return mode;},get birth(){return birthEffect();},get speed(){return speed;},setSpeed,selector});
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
    const fx=element('section','','r6-sound-mix');
    const fxTitle=element('h3','効果音モード','r6-sound-section');
    fxTitle.id='soundEffectsTitle'+unique;fx.setAttribute('aria-labelledby',fxTitle.id);
    const switches=element('div','','r6-sound-actions');
    let quiet;
    const effectButtons=[['classic','クラシック'],['remaster','リマスター']].map(([key,label])=>{
      const choice=button(label,()=>{quiet?.();GameSound.set({effectsMode:key});});
      choice.dataset.soundEffectsMode=key;switches.append(choice);
      return {key,choice};
    });
    fx.append(fxTitle,switches);
    const samples=element('details','','r47-listen');
    const list=element('div','','r6-sound-actions');
    const note=element('p','','r47-listen-hint');
    note.setAttribute('role','status');
    for(const [key,label,gameCue] of [
      ['gold','お金を拾う','gold'],['pickup','道具を拾う','select'],
      ['floor','階段を降りる','floor'],['chest','宝箱を開ける','chest'],
      ['victory','討伐','victory'],['hatch','卵の孵化','hatch'],
      ['hp','HP回復'],['mp','MP回復'],
      ['select','選択音','select'],['start','冒険の書','start'],
      ['whistle','二度の口笛'],['roar','赤い竜'],['belly','ミラの腹の音'],['wave','波止場'],
      ['pop','結晶・左'],['ring','結晶・右'],['chime','結晶・中央'],['reply','灯の返事'],
      ['earth','地鳴り'],['metal','角と石板'],['drop','水面'],['day','夜明け']]){
      const hear=button(label,()=>{
        quiet?.();
        GameSound.unlock(true);
        if(gameCue)quiet=GameSound.play(gameCue);
        else if(key==='hp'||key==='mp')quiet=window.HealingSound?.play(key);
        else quiet=window.WhistlePlayer?.audition(key);
      });
      hear.dataset.audition=key;list.append(hear);
    }
    samples.append(element('summary','効果音を試す'),note,list);
    samples.addEventListener('toggle',()=>{if(!samples.open)quiet?.();});
    fx.append(samples);page.append(fx);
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
      for (const {key,choice} of effectButtons)choice.setAttribute('aria-pressed',String(settings.effectsMode===key));
      note.textContent=settings.muted?'下のボタンでミュートを解除できます。':
        !settings.master||!settings.se?'マスター音量とSE音量を上げてください。':'';
      note.hidden=!note.textContent;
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
    dispose = () => {quiet?.();window.removeEventListener('seimyaku-audio-settings',sync);};
    sync();
    return page;
  }

  return Object.freeze({create, close});
})();
