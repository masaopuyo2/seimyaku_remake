/* Settings and audition controls shared by the title and exploration menus. */
window.SoundSettings = (() => {
  'use strict';

  const levels = [
    ['master', 'マスター音量'],
    ['bgm', 'BGM音量'],
    ['se', 'SE音量']
  ];
  const healing = [
    ['hp', 'HP回復'],
    ['group', '全体回復'],
    ['revive', '蘇生'],
    ['regen', '継続回復'],
    ['cleanse', '状態異常回復']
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

    const audition = element('section', '', 'r6-sound-preview');
    const previewHeading = element('h3', '戦闘曲と回復SEの試聴', 'r6-sound-section');
    previewHeading.id = 'soundPreviewTitle' + unique;
    audition.setAttribute('aria-labelledby', previewHeading.id);
    const bgm = button('戦闘曲を試聴', () => {
      const newPreview = !bgmOn;
      if (newPreview) GameSound.channel();
      BattleMusic.preview(newPreview);
      bgmOn = newPreview;
      syncPreview();
    });
    bgm.dataset.soundBgmPreview = '';
    bgm.classList.add('r6-sound-bgm-preview');
    const row = element('div', '', 'r6-sound-type');
    const choice = element('select');
    choice.id = 'soundPreviewHealing' + unique;
    choice.dataset.soundHealing = '';
    for (const [value,label] of healing) choice.add(new Option(label,value));
    const label = element('label','回復SEの種類');
    label.htmlFor = choice.id;
    row.append(label,choice);
    const examples = element('div', '', 'r6-sound-actions');
    const notice = element('p', '', 'r6-sound-status');
    notice.setAttribute('role','status');
    let bgmOn = false;
    let stopPreview;
    let sampleMessage = '';

    for (const [version, text] of [['r5','改修前 R5'], ['r6','改修後 R6']]) {
      const sample = button(text, () => {
        stopPreview?.();
        stopPreview = undefined;
        GameSound.channel();
        const oldRegen = version==='r5' && choice.value==='regen';
        if (oldRegen) sampleMessage = 'R5の継続回復には専用SEがありません。';
        else {
          stopPreview = HealingSound.preview(version,choice.value);
          sampleMessage = choice.selectedOptions[0].textContent + '・' + text;
        }
        syncPreview();
      });
      sample.dataset.soundHealingPreview = version;
      examples.append(sample);
    }
    choice.addEventListener('change', () => {
      stopPreview?.();
      stopPreview = undefined;
      sampleMessage = '';
      syncPreview();
    });
    audition.append(previewHeading,bgm,row,examples,notice);
    page.append(audition);

    function syncPreview() {
      const settings = GameSound.settings;
      bgm.setAttribute('aria-pressed',String(bgmOn));
      bgm.textContent = bgmOn ? '戦闘曲の試聴を停止' : '戦闘曲を試聴';
      if (settings.muted || !settings.master) notice.textContent = '消音中。ミュートとマスター音量を確認してください。';
      else if (!settings.se) notice.textContent = 'SE音量が0%です。';
      else if (bgmOn && !settings.bgm) notice.textContent = 'BGM音量が0%です。';
      else notice.textContent = sampleMessage;
    }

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
      syncPreview();
    }

    // Keep settings synchronized with the header shortcut and other open tabs.
    window.addEventListener('seimyaku-audio-settings',sync);
    dispose = () => {
      window.removeEventListener('seimyaku-audio-settings',sync);
      stopPreview?.();
      if (bgmOn) BattleMusic.preview(false);
    };
    sync();
    return page;
  }

  return Object.freeze({create, close});
})();
