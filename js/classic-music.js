// Phrase data and synthesis ported from Seimyaku_Remaster_777.html v152.
// The host supplies the shared BGM bus and manages scene and visibility.
window.ClassicMusic = (() => {
  'use strict';

  // All melodic phrases, harmonies and arrangements in this file are original.
  // Durations are eighth-note units. A phrase is validated when the game loads.
  const PITCHES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function midi(note) {
    const match = /^([A-G])([#b]?)([0-8])$/.exec(note);
    if (!match) throw new Error('Unknown pitch ' + note);
    const accidental = match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0;
    return (+match[3] + 1) * 12 + PITCHES[match[1]] + accidental;
  }

  function phrase(text, beats) {
    return text.split('|').map(line => {
      let position = 0;
      const notes = line.trim().split(/\s+/).map(token => {
        const [pitch, length = '1'] = token.split(':');
        const duration = Number(length);
        if (!(duration > 0)) throw new Error('Invalid note duration');
        const note = { position, duration, pitch: pitch === '-' ? null : midi(pitch) };
        position += duration;
        return note;
      });
      if (position !== beats) throw new Error('Phrase has ' + position + ' beats, expected ' + beats);
      return notes;
    });
  }

  const LINES = {
    townA: phrase(
      'F#5:2 A5 B5 A5 F#5 | E5:2 D5 E5 F#5:2 | G5 A5 B5:2 A5 G5 | F#5:3 E5 D5:2 | ' +
      'F#5 A5 D6:2 C#6 B5 | A5:2 F#5 E5 D5 E5 | F#5:2 E5 D5 C#5 E5 | D5:4 -:2', 6),
    townB: phrase(
      'B5:2 D6 C#6 B5 A5 | G5:2 F#5 E5 F#5 G5 | A5 B5 C#6:2 B5 A5 | F#5:3 E5 F#5 G5 | ' +
      'E5 G5 B5:2 A5 G5 | F#5 A5 D6:2 B5 A5 | G5:2 F#5 E5 F#5 E5 | D5:4 A4:2', 6),
    townC: phrase(
      'A4:3 D5 F#5 A5 | B5:2 A5 F#5 E5 D5 | G5:3 B5 A5 G5 | F#5:4 -:2 | ' +
      'E5:2 F#5 G5 A5 B5 | A5:2 D6 C#6 B5 A5 | G5 F#5 E5:2 C#5 E5 | D5:5 -', 6),
    caveA: phrase(
      'A4:2 D5 E5 F5 A5 | G5:2 E5 D5 C5:2 | D5 F5 A5:2 G5 E5 | D5:3 - A4 C5 | ' +
      'D5:2 F5 G5 A5 C6 | B5 A5 G5:2 E5 D5 | C5 E5 G5:2 E5 C5 | D5:4 -:2', 6),
    caveB: phrase(
      'A5:2 C6 D6 C6 A5 | G5:2 B5 A5 G5 E5 | F5 A5 C6:2 A5 G5 | E5:3 D5 C5 D5 | ' +
      'B5:2 A5 G5 A5 B5 | C6 A5 G5:2 E5 C5 | D5 E5 F5 G5 A5 C6 | D6:4 A5:2', 6),
    caveQuiet: phrase(
      'D5:3 -:3 | A4:2 C5 D5:3 | E5:3 G5:3 | D5:4 -:2 | ' +
      'F5:3 A5:3 | G5:2 E5 D5 C5:2 | E5:3 D5 C5 E5 | D5:5 -', 6),
    fightA: phrase(
      'E5 B5 A5 G5 F#5 G5 B5:2 | A5 G5 E5:2 D5 E5 F#5 A5 | G5 B5 D6:2 B5 A5 G5 E5 | F#5:2 D#5 F#5 B5:2 A5 F#5 | ' +
      'E5 G5 B5 E6 D6 B5 A5 G5 | C6:2 B5 A5 G5 A5 B5 D6 | C6 B5 A5 G5 F#5 E5 D#5 F#5 | E5:3 B4 E5:2 -:2', 8),
    fightB: phrase(
      'B5:2 E6 D6 B5:2 G5 A5 | C6 B5 A5 G5 A5:2 E5 G5 | D6:2 C6 B5 A5 G5 A5 B5 | F#5:2 A5 G5 F#5 D#5 B4 D#5 | ' +
      'G5 A5 B5 D6 E6:2 D6 B5 | C6:2 A5 G5 E5 G5 A5 C6 | B5 A5 G5 F#5 D#5 F#5 A5 B5 | E6:4 -:2 B5 A5', 8),
    fightBridge: phrase(
      'G5:3 E5 G5 B5:3 | A5:3 E5 D5 E5 G5 A5 | B5:2 A5 G5 E5:2 D5 E5 | F#5:4 B4:2 -:2 | ' +
      'E5:2 G5 A5 B5:2 E6 D6 | C6:2 B5 A5 G5:2 E5 G5 | F#5 A5 C6 B5 A5 F#5 D#5 B4 | B5:4 -:4', 8),
    bossIntro: phrase(
      'E5:2 - B5:2 A5 G5 F#5 | E5 G5 B5:2 D6 B5 A5 F#5 | G5:2 B5 D6:2 C6 B5 A5 | F#5:2 D#5 F#5:2 A5 B5 D#6 | ' +
      'E6:2 B5 G5 E5 G5 B5 D6 | C6:2 E6 D6 B5 A5 G5 E5 | A5:2 C6 B5 A5 G5 F#5 E5 | D#5 F#5 B5:2 -:2 B5 A5', 8),
    bossTheme: phrase(
      'G5:2 E5 B5:2 D6 B5 A5 | E6:2 D6 B5 G5:2 E5 G5 | A5 B5 D6:2 C6 B5 A5 G5 | F#5:2 D#5 B4 F#5 A5 B5 D#6 | ' +
      'E6:3 D6 B5 G5:2 B5 | C6 E6 D6 B5 A5:2 G5 E5 | A5:2 G5 F#5 E5 F#5 A5 B5 | G5:3 E5 - B5:2 D6', 8),
    bossCounter: phrase(
      'C6:2 B5 G5 A5:2 E5 G5 | A5:3 C6 E6 D6 C6 B5 | B5:2 G5 E5 F#5 G5 B5 D6 | D#6:3 B5 F#5:2 A5 B5 | ' +
      'C6:2 E6 G6 F#6 E6 D6 B5 | A5:2 C6 E6:2 D6 C6 B5 | F#5 A5 B5 D#6:2 F#6 D#6 B5 | F#5:4 -:2 B5 D#6', 8),
    bossClimax: phrase(
      'E6:3 B5 D6 E6 G6 F#6 | E6 B5 G5:2 A5 B5 D6 E6 | G6:2 F#6 E6 D6 C6 B5 A5 | D#6:2 B5 F#5 A5 B5 D#6 F#6 | ' +
      'E6 G6 F#6 E6 B5 D6 E6 G6 | A6:2 G6 E6 D6 B5 A5 G5 | F#6 E6 D#6 B5 A5 F#5 D#5 F#5 | E6:4 - B5:2 D6', 8),
    bossQuiet: phrase(
      'E5:4 - B4:2 G4 | G5:3 E5:2 - D5:2 | A5:4 G5:2 E5:2 | F#5:3 D#5 B4:2 -:2 | ' +
      'G5:4 B5:2 A5 G5 | E5:3 G5 A5:2 B5:2 | F#5:2 A5 B5:2 D#6 B5 A5 | B5:5 -:3', 8),
    bossBuild: phrase(
      'E5:2 G5 B5:2 G5 A5 B5 | C6:2 B5 G5 E5 G5 B5 D6 | A5 C6 E6:2 D6 C6 B5 A5 | B5 D#6 F#6:2 E6 D#6 B5 A5 | ' +
      'G5 B5 D6 E6:2 G6 E6 D6 | A5 C6 E6 F#6:2 E6 D6 C6 | B5 D#6 F#6 A6:2 G6 F#6 D#6 | B5:2 D#6 F#6:2 A6 B6 D#7', 8),
    bossReturn: phrase(
      'E6:2 D6 B5 G5 E5 G5 B5 | C6:2 B5 A5 G5:2 E5 G5 | D6:2 B5 G5 A5 B5 D6 E6 | F#6:2 D#6 B5 A5 F#5 D#5 F#5 | ' +
      'G5:2 B5 D6 E6 G6 F#6 E6 | C6 E6 D6 B5 A5 G5 E5 G5 | F#5 A5 B5 D#6 F#6:2 D#6 B5 | E6:3 B5 G5 E5:2 -', 8),
    boss3Intro: phrase(
      'A4:2 E5 G5 A5:2 B5 C6 | C6:2 B5 A5 G5 E5:2 D5 | F5:2 A5 C6 B5 A5 G5 E5 | G5:2 E5 D5 B4:2 D5 E5 | ' +
      'A4:2 C5 E5 A5 B5 C6 E6 | D6:2 C6 A5 G5 F5 E5 D5 | E5 G5 B5 D6 C6 B5 A5 G5 | A5:3 E5 C5 A4:2 -', 8),
    boss3Theme: phrase(
      'C6:2 A5 E5 G5 A5:2 B5 | C6 E6 D6 C6 B5 A5 G5 E5 | F5:2 A5 C6 E6 D6 C6 A5 | G5 B5 D6 G6 E6 D6 B5 G5 | ' +
      'A5:2 C6 E6 G6 E6 D6 C6 | D6 F6 E6 D6 C6 A5 G5 E5 | G5 B5 D6 E6 D6 B5 G5 E5 | A5:4 -:2 E5 G5', 8),
    boss3Bridge: phrase(
      'E5:3 G5 B5 A5 G5 E5 | F5:2 A5 C6 A5 G5 F5 E5 | D5:3 F5 A5 G5 F5 D5 | E5:2 G5 B5 D6 B5 A5 G5 | ' +
      'A5:2 C6 E6 C6 B5 A5 G5 | F5 A5 C6 D6 E6:2 D6 C6 | B5 G5 E5 D5 E5 G5 B5 D6 | E6:3 D6 B5 G5 E5 -', 8),
    boss3Rise: phrase(
      'A4 C5 E5 A5 E5 C5 B4 A4 | F5 A5 C6 F6 C6 A5 G5 F5 | C5 E5 G5 C6 G5 E5 D5 C5 | G5 B5 D6 G6 D6 B5 A5 G5 | ' +
      'A5 C6 E6 G6 A6 G6 E6 D6 | F5 A5 C6 E6 F6 E6 C6 A5 | G5 B5 D6 F6 G6 F6 D6 B5 | E5 G5 B5 D6 E6 G6 B6 D7', 8),
    boss3Climax: phrase(
      'A5:2 C6 E6 G6 E6 D6 C6 | A5 C6 E6 A6 G6 E6 D6 C6 | F5 A5 C6 F6 E6 D6 C6 A5 | G5 B5 D6 G6 F6 E6 D6 B5 | ' +
      'A5 C6 E6 A6 B6 A6 G6 E6 | F6 E6 D6 C6 A5 C6 E6 F6 | G6 F6 E6 D6 B5 G5 E5 G5 | A5:3 E6 C6 A5:2 -', 8),
    boss3Return: phrase(
      'E5 G5 A5 C6 E6:2 D6 C6 | A5 C6 E6 D6 C6 A5 G5 E5 | F5 A5 C6 E6 D6 C6 A5 F5 | G5 B5 D6 G6 E6 D6 B5 G5 | ' +
      'A5 C6 E6 A6 G6 E6 D6 C6 | D6 C6 A5 G5 F5 E5 D5 F5 | E5 G5 B5 D6 E6 D6 B5 G5 | A5:3 E5 A5:2 -:2', 8),
  };

  const CHORDS = {
    D: [50, 54, 57], G: [43, 47, 50], A: [45, 49, 52], A7: [45, 49, 52, 55],
    Bm: [47, 50, 54], Em: [40, 43, 47], Fm: [41, 44, 48], C: [48, 52, 55],
    Dm: [50, 53, 57], F: [41, 45, 48], Bb: [46, 50, 53], Am: [45, 48, 52],
    B7: [47, 51, 54, 57], E: [40, 44, 47], Gm: [43, 46, 50], Eb: [51, 55, 58],
  };
  const PROGRESSIONS = {
    townA: ['D', 'A', 'G', 'D', 'Bm', 'G', 'A7', 'D'],
    townB: ['Bm', 'Em', 'A', 'D', 'Em', 'Bm', 'A7', 'D'],
    townC: ['D', 'Bm', 'G', 'D', 'Em', 'D', 'A7', 'D'],
    caveA: ['Dm', 'C', 'G', 'Dm', 'F', 'G', 'C', 'Dm'],
    caveQuiet: ['Dm', 'C', 'G', 'Dm', 'F', 'G', 'C', 'Dm'],
    caveB: ['Dm', 'G', 'F', 'Am', 'G', 'C', 'Am', 'Dm'],
    fightA: ['Em', 'C', 'G', 'B7', 'Em', 'C', 'Am', 'B7'],
    fightB: ['Em', 'Am', 'G', 'B7', 'C', 'Am', 'B7', 'Em'],
    fightBridge: ['C', 'Am', 'Em', 'B7', 'Em', 'C', 'Am', 'B7'],
    bossIntro: ['Em', 'Em', 'C', 'B7', 'Em', 'C', 'Am', 'B7'],
    bossTheme: ['Em', 'Em', 'C', 'B7', 'Em', 'C', 'Am', 'Em'],
    bossCounter: ['C', 'Am', 'Em', 'B7', 'C', 'Am', 'B7', 'B7'],
    bossClimax: ['Em', 'Em', 'C', 'B7', 'Em', 'C', 'B7', 'Em'],
    bossQuiet: ['Em', 'C', 'Am', 'B7', 'C', 'Am', 'B7', 'B7'],
    bossBuild: ['Em', 'C', 'Am', 'B7', 'Em', 'Am', 'B7', 'B7'],
    bossReturn: ['Em', 'C', 'G', 'B7', 'Em', 'C', 'B7', 'Em'],
    boss3Intro: ['Am', 'G', 'F', 'Em', 'Am', 'F', 'G', 'Am'],
    boss3Theme: ['Am', 'C', 'F', 'G', 'Am', 'F', 'Em', 'Am'],
    boss3Bridge: ['Em', 'F', 'Dm', 'Em', 'Am', 'F', 'G', 'Em'],
    boss3Rise: ['Am', 'F', 'C', 'G', 'Am', 'F', 'G', 'Em'],
    boss3Climax: ['Am', 'C', 'F', 'G', 'Am', 'F', 'G', 'Am'],
    boss3Return: ['Am', 'C', 'F', 'G', 'Am', 'F', 'Em', 'Am'],
  };

  function section(melody, bars, energy, lead, extras = {}) {
    return { melody: LINES[melody], chords: PROGRESSIONS[melody], bars, energy, lead, transpose: 0, ...extras };
  }

  const AMATERASU_DEDICATION = phrase(
    'D5:3 Eb5 G5:2 A5:2 | Bb5:3 A5 G5:2 Eb5:2 | ' +
    'D5:2 G5:2 A5 Bb5 A5 G5 | Eb5:3 C#5 D5:3 - | ' +
    'A4:2 D5 Eb5 G5:3 A5 | Bb5:2 D6:3 C6 Bb5 A5 | ' +
    'G5:2 F5:2 Eb5 G5 A5:2 | C#5:2 Eb5:2 D5:3 -', 8);
  const AMATERASU_ASCENT = phrase(
    'D6:2 C6 Bb5 A5:2 G5:2 | A5:3 G5 F5:2 D5:2 | ' +
    'F5:2 A5 C6:2 D6:2 C6 | Bb5:3 A5 G5:3 - | ' +
    'G5:2 A5 Bb5 D6:2 F6:2 | E6:2 D6 C6 Bb5:3 A5 | ' +
    'G5:2 Bb5 A5 G5:2 Eb5:2 | A5:2 G5 Eb5 C#5:3 -', 8);
  const AMATERASU_SUNRISE = phrase(
    'A5:2 D6:3 C6 Bb5 A5 | F5:2 A5 Bb5:2 D6 C6 Bb5 | ' +
    'G5:2 A5 Bb5 F6:2 E6 D6 | C6:2 A5 G5 E5:3 - | ' +
    'D6:3 F6 E6 D6:2 A5 | Bb5:2 C6 D6 G6:2 F6 E6 | ' +
    'D6:2 C6 Bb5 A5:2 G5 Eb5 | A5:2 Bb5 G5 C#6:2 D6:2', 8);
  const AMATERASU_SHRINE = phrase(
    'D5:4 -:2 Eb5 G5 | A5:3 Bb5 A5:2 G5:2 | ' +
    'Eb5:4 D5:2 A4:2 | G4:2 Bb4:2 C#5:3 -', 8);
  const AMATERASU_FAREWELL = phrase(
    'D6:2 A5 G5 F5:2 G5:2 | Bb5:2 A5 G5 A5:2 D6:2 | ' +
    'F6:3 E6 D6 C6 Bb5 A5 | G5:3 F5 Eb5:2 G5:2 | ' +
    'A5:3 Bb5 D6:2 C6:2 | Bb5:3 A5 G5:2 Eb5:2 | ' +
    'G5:2 A5 G5 Eb5 C#5:2 A4 | D5:3 A4 D5:2 -:2', 8);

  const AMATERASU_CHAPEL = ['Dm', 'Bb', 'Gm', 'A7', 'Dm', 'Bb', 'Gm', 'A7'];
  const AMATERASU_RISE = ['Bb', 'Dm', 'F', 'Gm', 'Bb', 'C', 'Gm', 'A7'];
  const AMATERASU_LIGHT = ['Dm', 'Bb', 'Gm', 'C', 'F', 'Gm', 'Bb', 'A7'];
  const ritual = (melody, chords, energy, texture, bars = melody.length) => ({ melody, chords, energy, texture, bars });

  function amaterasuBar(section, index, energy) {
    const events = [];
    const [root, third, fifth] = CHORDS[section.chords[index % section.chords.length]];
    const melody = section.melody[index % section.melody.length];
    const quiet = section.texture === 'shrine' || section.texture === 'opening';
    const bright = section.texture === 'sunrise' || section.texture === 'finale';
    const note = (voice, pitch, step, duration, gain) => events.push({
      voice, pitch, step, duration, gain: gain * energy,
    });
    for (const { pitch, position, duration } of melody) {
      if (pitch === null) continue;
      note('shakuhachi', pitch, position, duration * .93, .20);
      if (position > .3 && duration > 1 && (position + index) % 3 === 0) {
        note('shakuhachi', pitch - (pitch % 12 === 2 ? 1 : 2), position - .18, .16, .071);
      }
      if (duration >= 2 && (bright || section.texture === 'build')) {
        note('choir', pitch - 12, position + .12, duration * .92, bright ? .076 : .052);
      }
    }

    const arpeggio = [root + 12, fifth + 12, third + 24, root + 24, fifth + 24, third + 12, root + 24, fifth + 12];
    const plucks = quiet ? [0, 3, 6] : [0, 1.5, 2, 3.5, 4, 5, 6.5, 7];
    for (const [i, step] of plucks.entries()) {
      note('koto', arpeggio[(i + index % 2 * 2) % arpeggio.length], step, 1.8,
        step % 2 === 0 ? .106 : .068);
    }
    for (const pitch of [root + 12, third + 12, fifth + 12]) {
      note('choir', pitch, .04, 7.76, quiet ? .032 : .052);
    }
    note('drone', root, 0, 7.8, .045);
    if (!quiet) {
      note('bass', root - 12, 0, 2.7, .089);
      note('bass', (index % 2 ? fifth : root) - 12, 4, 1.7, .072);
    }
    if (bright) {
      note('strings', root + 24, 0, 3.8, .045);
      note('strings', fifth + 24, 4, 3.5, .047);
      note('bell', index % 2 ? fifth + 36 : root + 36, .08, 3, .033);
    }

    if (index === 0 || (index % 8 === 4 && bright)) note('ritualGong', 0, 0, 7, .23);
    const lowHits = quiet ? [[0, .28], [5, .13]] : [[0, .33], [3, .17], [4, .26], [6.5, .19]];
    for (const [step, gain] of lowHits) note('taiko', 0, step, 1.4, gain);
    const rimHits = quiet ? [7.5] : index % 4 === 3 ? [1.5, 5, 7, 7.5] : [2, 5.5, 7.5];
    for (const step of rimHits) note('taikoRim', 0, step, .7, quiet ? .10 : .15);
    if (bright && index % 2 === 1) {
      note('taiko', 0, 7.5, 1.2, .21);
      note('taikoRim', 0, 3.5, .6, .11);
    }
    return events;
  }

  const FINAL_BOSS_THEME = phrase(
    'F#4:3 G#4 A4 C#5:2 E5 | D5:2 C#5 A4:2 E4 F#4:2 | ' +
    'B4:2 D5:2 G5:2 F#5 D5 | C#5:3 G#4 B4:2 G#4 C#5 | ' +
    'F#4:2 A4 C#5 E5:2 F#5:2 | D5:3 F#5 E5 D5 A4:2 | ' +
    'G4 B4 D5 E5 D5:2 B4 G4 | C#5:3 B4 G#4:2 C#5:2', 8);
  const FINAL_BOSS_SHADOW = phrase(
    'A4:2 C#5 E5 F#5:3 E5 | D5:2 F#5 A5:2 G#5 E5 C#5 | ' +
    'G5:2 E5 D5 B4:2 A4 G4 | G#4:2 C#5:2 E#5:3 - | ' +
    'F#5:3 E5 C#5:2 A4 B4 | C#5:2 F#5:2 A5:2 B5 A5 | ' +
    'G5:3 F#5 E5 G5:2 B5 | A5:2 G#5 F#5 E#5:3 C#5', 8);
  const FINAL_BOSS_INTRO = phrase(
    '-:2 C#5:2 A4:2 G#4 F#4 | A4:4 F#4:2 E4 F#4 | ' +
    'B4:2 D5:2 G5:2 D5 B4 | G#4:3 C#5:2 G#4 E#4:2', 8);
  const FINAL_BOSS_VEIL = phrase(
    '-:2 C#5:2 G4:3 F#4 | A4:4 C#5:2 B4 A4 | ' +
    'B4:2 D5:2 C5:2 B4 G4 | G#4:3 B4:2 C#5:3', 8);
  const FINAL_BOSS_CLIMAX = phrase(
    'F#5:2 G5 A5 C#6:3 E6 | D6:2 C#6:2 B5 A5:2 F#5 | ' +
    'G5 B5 D6:2 E6:2 D6 B5 | C#6:3 B5 G#5:2 E#5 C#5 | ' +
    'F#5:2 A5 C#6 E6:2 F#6:2 | D6:3 E6 F#6 A6:2 F#6 | ' +
    'G6:2 F#6 E6 D6:2 B5 G5 | A5:2 G#5:2 E#5:2 C#5:2', 8);
  const FINAL_BOSS_RESOLVE = phrase(
    'F#5:3 E5 C#5:2 A4 C#5 | D5:3 F#5 E5:2 D5 A4 | ' +
    'G4:2 B4 D5 F#5:2 E5 D5 | C#5:4 B4:2 G#4:2 | ' +
    'F#4:2 G4 A4:2 C#5 E5:2 | D5:3 A4 B4:2 G4 F#4 | ' +
    'G4:3 B4 A4:2 G4 B4 | C#5:2 F#4:4 -:2', 8);

  const FINAL_BOSS_VOICINGS = {
    eye: ['F#2', 'C#3', 'F#3', 'A3', 'E4'].map(midi),
    dusk: ['D2', 'A2', 'F#3', 'A3', 'C#4'].map(midi),
    eclipse: ['G2', 'D3', 'G3', 'B3', 'C#4'].map(midi),
    gate: ['C#2', 'G#2', 'C#3', 'E#3', 'B3'].map(midi),
    rift: ['B1', 'F#2', 'B2', 'D3', 'A3'].map(midi),
    dawn: ['A1', 'E2', 'A2', 'C#3', 'B3'].map(midi),
  };
  const FINAL_BOSS_BODY = ['eye', 'dusk', 'eclipse', 'gate', 'eye', 'dusk', 'eclipse', 'gate'];
  const FINAL_BOSS_TURN = ['eye', 'dawn', 'eclipse', 'gate', 'rift', 'dusk', 'eclipse', 'gate'];
  const FINAL_BOSS_LIGHT = ['eye', 'dusk', 'eclipse', 'gate', 'eye', 'dawn', 'eclipse', 'gate'];
  const finalBossSection = (melody, chords, energy, lead, arrangement) => ({
    melody, chords, energy, lead, arrangement, bars: melody.length,
  });

  const FINAL_BOSS_TRACK = {
    title: '星脈の審判', bpm: 152, beats: 8, echo: .28, wet: .31,
    sections: [
      finalBossSection(FINAL_BOSS_INTRO, FINAL_BOSS_BODY.slice(0, 4), .72, 'flute', 'opening'),
      finalBossSection(FINAL_BOSS_THEME, FINAL_BOSS_BODY, .94, 'fiddle', 'advance'),
      finalBossSection(FINAL_BOSS_SHADOW, FINAL_BOSS_TURN, 1.04, 'brass', 'surge'),
      finalBossSection(FINAL_BOSS_VEIL, ['rift', 'dusk', 'eclipse', 'gate'], .67, 'choir', 'suspension'),
      finalBossSection(FINAL_BOSS_THEME, FINAL_BOSS_TURN, .91, 'fiddle', 'build'),
      finalBossSection(FINAL_BOSS_CLIMAX, FINAL_BOSS_LIGHT, 1.11, 'fiddle', 'climax'),
      finalBossSection(FINAL_BOSS_SHADOW, FINAL_BOSS_TURN, 1.10, 'fiddle', 'climax'),
      finalBossSection(FINAL_BOSS_RESOLVE, ['eye', 'dusk', 'eclipse', 'gate', 'eye', 'rift', 'gate', 'eye'],
        .95, 'flute', 'return'),
    ],
  };

  function finalBossBar(section, index, energy) {
    const events = [];
    const [root, fifth, tonic, third, color] = FINAL_BOSS_VOICINGS[section.chords[index]];
    const { arrangement, lead } = section;
    const opening = arrangement === 'opening';
    const brassLead = arrangement === 'surge';
    const early = opening || arrangement === 'advance' || brassLead;
    const quiet = opening || arrangement === 'suspension';
    const climax = arrangement === 'climax';
    const taper = arrangement === 'return' && index >= 5 ? 1 - (index - 4) * .13 : 1;
    const note = (voice, pitch, step, duration, gain) =>
      events.push({ voice, pitch, step, duration, gain: gain * energy * taper });

    for (const { pitch, position, duration } of section.melody[index]) {
      if (pitch === null) continue;
      const tune = pitch + (climax && pitch < 77 ? 12 : 0);
      const level = lead === 'brass' ? .155 : lead === 'choir' ? .135 : .185;
      note(lead, tune, position, duration * .96, level);
      if (climax && duration >= 2) {
        note('brass', tune - 12, position + .09, duration * .79, .074);
      }
    }

    // An open fifth anchors the introductory choir, brass and chimes to the same chord.
    note('choir', tonic, .05, 7.65, quiet ? .071 : .042);
    note('choir', early ? fifth + 12 : color, .08, 7.58, quiet ? .053 : .043);
    note('strings', third, .04, 7.6, quiet ? .034 : .048);
    note('drone', root, .03, 7.63, quiet ? .056 : .028);
    if (early) {
      note('brass', root + 12, 0, opening ? 6.8 : 2.76, opening ? .114 : brassLead ? .079 : .107);
      note('brass', fifth + 12, .04, opening ? 6.45 : 2.42, opening ? .067 : brassLead ? .049 : .061);
      if (!opening && !brassLead) note('brass', third + 12, 4.02, 1.54, .068);
    }
    if (index % 4 === 0) {
      if (early) note('bell', root + 24, .05, 3.08, opening ? .096 : .066);
      else note('ritualGong', 0, 0, 3.8, quiet ? .25 : .18);
    }

    const arpeggio = [fifth + 36, early ? third + 12 : color + 12, third + 24, tonic + 24];
    for (const [i, step] of (quiet ? [0, 2.5, 5, 7] : [1, 2.5, 4.5, 7]).entries()) {
      const pitch = arpeggio[(i + index) % arpeggio.length];
      const length = quiet ? 2.1 : 1.3;
      const clashes = early && section.melody[index].some(note => note.pitch !== null &&
        Math.abs(note.pitch - pitch) === 1 && note.position < step + length && note.position + note.duration > step);
      note(i === 0 || quiet ? 'bell' : 'harp', clashes ? fifth + 12 : pitch, step, length, quiet ? .11 : .061);
    }
    if (quiet) {
      if (index === 0 || index === 3) note('taiko', 0, 0, .8, .19);
      if (index === 3) {
        note('taikoRim', 0, 5.5, .4, .10);
        note('taiko', 0, 7, .7, .19);
      }
      return events;
    }

    // The bass and drums emphasize a 3+3+2 pulse under an eight-step bar.
    const rhythm = index % 2 === 0 ? [0, 1.5, 3, 4.5, 6, 7] : [0, 2, 3, 5, 6, 7.5];
    for (const [i, step] of rhythm.entries()) {
      const downbeat = step === 0 || step === 3 || step === 6;
      const pitch = i % 3 === 1 ? fifth + 12 : root + (i === 4 ? 12 : 0);
      note('bass', pitch, step, downbeat ? 1.12 : .55, downbeat ? .116 : .072);
      if (downbeat) note('taiko', 0, step, 1.02, step === 0 ? .30 : .21);
      else if (climax || step >= 4) note('taikoRim', 0, step, .46, .12);
    }
    note('strings', tonic + 12, 1.5, 1.20, .073);
    note('strings', fifth + 24, 4.5, 1.28, .068);

    if (climax || arrangement === 'build') {
      note('strings', third + 24, 0, 2.72, .081);
      note('choir', fifth + 24, 3.2, 4.4, .079);
      note('brass', root + 24, 3, 1.25, .095);
      note('brass', fifth + 12, 6, 1.32, .089);
    }
    if (index % 4 === 3) {
      note('cymbal', 0, 6, 3, .06);
      note('taikoRim', 0, 7.25, .25, .11);
    }
    return events;
  }


  const DEEP_FINAL_PASSAGE=phrase(
    'E4:2 G4 Bb4 B4:2 D5 B4 | C5:3 B4 G4:2 E4 D4 | ' +
    'F#4 A4 C5:2 E5 D5 C5 A4 | B4:2 D#5 F#5:2 E5 D#5 B4 | ' +
    'E5:2 G5 F#5 E5:2 B4 G4 | A4 C5 E5:2 G5 E5 D5 C5 | ' +
    'Bb4 D5 F5:2 E5 D5 C#5 A4 | B4:3 A4 F#4:2 D#4 B3',8);
  const DEEP_FINAL_PRAYER=phrase(
    'B5:4 A5:2 G5:2 | E5:3 G5 A5:2 C6:2 | ' +
    'D6:2 C6 B5 A5:2 F#5:2 | G5:4 E5:2 D5:2 | ' +
    'E5:3 G5 B5:2 D6:2 | C6:2 B5 A5 E5:2 G5:2 | ' +
    'F#5:2 G5 A5 C6:2 B5 A5 | G5:3 F#5 D#5:3 B4',8);
  const DEEP_FINAL_CODA=phrase(
    'E5 G5 B5:2 E6:2 D6 B5 | C6:2 G5 E5 G5:2 A5 C6 | ' +
    'D6:2 F6 E6 D6:2 C#6 A5 | B5:3 A5 F#5 D#5 B4:2 | ' +
    'E5:2 F#5 G5 B5 E6:3 | D6 C6 A5 C6 D6 E6:2 G6 | ' +
    'F#6:2 E6 D6 C6:2 B5 A5 | B5:2 A5 F#5 D#5:3 B4',8);
  const DEEP_FINAL_VOICINGS={
    Em:['E2','B2','E3','G3','D4'],
    C:['C2','G2','C3','E3','B3'],
    D:['D2','A2','D3','F#3','C4'],
    Am:['A1','E2','A2','C3','G3'],
    F:['F2','C3','F3','A3','Eb4'],
    B:['B1','F#2','B2','D#3','A3']
  };
  const deepSection=(melody,chords,energy,lead,arrangement)=>({
    melody,chords,energy,lead,arrangement,bars:melody.length
  });
  const DEEP_FINAL_TRACK={
    title:'七つの灯、逆流を越えて',bpm:160,beats:8,echo:.23,wet:.31,
    sections:[
      deepSection(DEEP_FINAL_PRAYER.slice(0,4),['Em','C','D','Em'],.68,'choir','opening'),
      deepSection(DEEP_FINAL_PASSAGE,['Em','C','D','B','Em','Am','F','B'],.98,'brass','drive'),
      deepSection(DEEP_FINAL_PRAYER,['Em','Am','D','Em','C','Am','F','B'],.74,'flute','quiet'),
      deepSection(DEEP_FINAL_CODA,['Em','C','F','B','Em','Am','D','B'],1.12,'fiddle','climax'),
      deepSection(DEEP_FINAL_PASSAGE.slice(4),['Em','Am','F','B'],.91,'brass','drive')
    ]
  };

  function deepFinalBar(section,index) {
    const [root,fifth,tonic,third,color]=DEEP_FINAL_VOICINGS[section.chords[index]].map(midi);
    const opening=section.arrangement==='opening';
    const quiet=section.arrangement==='quiet';
    const climax=section.arrangement==='climax';
    const events=[];
    const note=(voice,pitch,step,duration,gain)=>
      events.push({voice,pitch,step,duration,gain:gain*section.energy});
    for(const {pitch,position,duration} of section.melody[index]){
      if(pitch===null)continue;
      note(section.lead,pitch,position,duration*.94,.16);
      if(climax && duration>=2)note('brass',pitch-12,position+.04,duration*.84,.08);
    }
    note('choir',third+12,.12,7.35,.08);
    note('strings',color+12,.35,7.2,.065);
    note('drone',root,0,7.65,.08);
    if(opening || quiet){
      note('harp',tonic+24,0,2.4,.075);
      note('harp',fifth+24,3,1.9,.064);
      note('harp',color+24,6,1.4,.06);
      if(index%4===0)note('ritualGong',0,0,6,.19);
    }else{
      for(const [step,pitch,span] of [
        [0,root,1.84],[2,fifth,.78],[3,tonic,1.7],[5,root,.62],
        [6,fifth,1.15],[7,root,.62]
      ])note('guitar',pitch+12,step,span,.12);
      for(const [step,level] of [[0,.34],[3,.21],[6,.27]])note('taiko',0,step,1.05,level);
      for(const step of climax?[1.5,4.5,5.5,7.5]:[2.5,5.5,7.5])
        note('taikoRim',0,step,.39,.12);
      if(climax)note('harp',fifth+36,6.35,1.12,.075);
      if(index%4===3)note('cymbal',0,6.4,1.95,.10);
    }
    return events;
  }

  const MUSIC = {
    deepFinal: DEEP_FINAL_TRACK,
    finalBoss: FINAL_BOSS_TRACK,
    town: {
      title: '灯台街のワルツ', bpm: 90, beats: 6, echo: .32, wet: .20,
      sections: [
        section('townA', 16, .58, 'flute'),
        section('townB', 16, .76, 'fiddle'),
        section('townA', 16, .82, 'flute', { harmony: true }),
        section('townC', 8, .46, 'harp'),
        section('townA', 8, .63, 'flute'),
      ],
    },
    dungeon: {
      title: '星路を渡る風', bpm: 80, beats: 6, echo: .38, wet: .29,
      sections: [
        section('caveQuiet', 8, .33, 'flute'),
        section('caveA', 16, .56, 'flute'),
        section('caveB', 16, .84, 'fiddle', { harmony: true }),
        section('caveQuiet', 8, .37, 'flute'),
        section('caveA', 16, .67, 'flute', { harmony: true }),
      ],
    },
    battle: {
      title: '駆ける星の鼓動', bpm: 132, beats: 8, echo: .21, wet: .14,
      sections: [
        section('fightA', 8, .77, 'fiddle'),
        section('fightA', 16, .86, 'fiddle'),
        section('fightB', 16, 1, 'pipe', { harmony: true }),
        section('fightBridge', 8, .58, 'flute'),
        section('fightA', 16, .95, 'fiddle', { harmony: true }),
      ],
    },
    boss: {
      title: 'A 星脈の反撃', bpm: 176, beats: 8, echo: .20, wet: .22,
      sections: [
        section('bossIntro', 4, .88, 'pipe', { bossStyle: 'opening' }),
        section('bossTheme', 8, .84, 'fiddle', { harmony: true, bossStyle: 'drive' }),
        section('bossCounter', 8, .77, 'flute', { bossStyle: 'tension' }),
        section('bossClimax', 8, .97, 'pipe', { harmony: true, bossStyle: 'climax' }),
        section('bossQuiet', 4, .54, 'fiddle', { still: true, bossStyle: 'quiet' }),
        section('bossBuild', 8, .58, 'fiddle', { rising: true, bossStyle: 'build' }),
        section('bossClimax', 16, 1.18, 'pipe', { harmony: true, bossStyle: 'climax', final: true }),
        section('bossReturn', 8, 1.05, 'fiddle', { harmony: true, bossStyle: 'drive', final: true }),
      ],
    },
    amaterasu: {
      title: '暁天の神楽', bpm: 136, beats: 8, echo: .31, wet: .34,
      sections: [
        ritual(AMATERASU_DEDICATION, AMATERASU_CHAPEL, .77, 'opening', 4),
        ritual(AMATERASU_DEDICATION, AMATERASU_CHAPEL, .92, 'drive'),
        ritual(AMATERASU_ASCENT, AMATERASU_RISE, 1.00, 'drive'),
        ritual(AMATERASU_SHRINE, ['Dm', 'Bb', 'Eb', 'A7'], .63, 'shrine'),
        ritual(AMATERASU_ASCENT, AMATERASU_RISE, .89, 'build'),
        ritual(AMATERASU_SUNRISE, AMATERASU_LIGHT, 1.12, 'sunrise'),
        ritual(AMATERASU_SUNRISE, ['Dm', 'Bb', 'Gm', 'C', 'Dm', 'Gm', 'Bb', 'A7'], 1.13, 'finale'),
        ritual(AMATERASU_FAREWELL, ['Dm', 'Bb', 'F', 'Gm', 'Dm', 'Bb', 'A7', 'Dm'], 1.04, 'finale'),
      ],
    },
    arena: {
      title: 'C 黎明の誓い', bpm: 156, beats: 8, echo: .26, wet: .26,
      sections: [
        section('boss3Intro', 8, .56, 'flute', { bossStyle: 'tension' }),
        section('boss3Theme', 8, .75, 'fiddle', { bossStyle: 'drive' }),
        section('boss3Bridge', 8, .69, 'flute', { bossStyle: 'tension' }),
        section('boss3Bridge', 4, .51, 'harp', { still: true, bossStyle: 'quiet' }),
        section('boss3Rise', 8, .60, 'fiddle', { rising: true, bossStyle: 'build' }),
        section('boss3Climax', 16, 1.17, 'fiddle', { harmony: true, bossStyle: 'climax', final: true }),
        section('boss3Return', 8, 1.04, 'flute', { harmony: true, bossStyle: 'drive', final: true }),
        section('boss3Intro', 4, .72, 'flute', { bossStyle: 'tension' }),
      ],
    },
  };
  for (const track of Object.values(MUSIC)) {
    track.bars = track.sections.reduce((total, row) => total + row.bars, 0);
    track.seconds = track.bars * track.beats * 30 / track.bpm;
  }

  MUSIC.deepDungeon = (() => {
  'use strict';
  const bpm = 80, beats = 6;
  const note = str => {
    const [,n,a,o]=/^([A-G])([b#]?)([0-7])$/.exec(str);
    return 12*(1+Number(o))+({C:0,D:2,E:4,F:5,G:7,A:9,B:11})[n]+(a==='b'?-1:a==='#'?1:0);
  };
  const harmony={
    Dm:['D3','F3','A3'], C:['C3','E3','G3'], Bb:['Bb2','D3','F3'],
    F:['F2','A2','C3'], Gm:['G2','Bb2','D3'], Am:['A2','C3','E3'],
    G:['G2','B2','D3'], A7:['A2','C#3','E3']
  };
  const phrases=[
   // 風の通り道
   ['Dm C Bb F Gm Dm Am Dm','flute',[.41,.39,.42,.41,.45,.43,.41,.39],
    'D5:3 - A4 C5 | E5:2 D5 C5:2 - | D5:2 F5 A5:2 G5 | F5:3 -:2 C5 | '+
    'Bb4 D5 G5:2 F5 E5 | F5:2 E5 D5:2 A4 | C5:2 E5 D5 C5 A4 | D5:4 -:2'],
   // 表の呼び声を一音変えて折り返す
   ['Dm Bb C Am Bb F Gm A7','flute',[.58,.55,.57,.53,.60,.55,.59,.55],
    'A4:2 D5 E5 F5 E5 | D5:3 - A4 Bb4 | C5:2 E5 G5:2 F5 | E5:2 D5 C5:2 - | '+
    'D5 F5 A5:2 G5 F5 | A5:2 G5 F5:2 C5 | D5:2 Bb4 G4 Bb4 D5 | E5:3 C#5:2 -'],
   ['Dm Bb C F Gm Dm Am Dm','flute',[.61,.58,.60,.59,.64,.61,.58,.54],
    'A4:2 D5 E5 F5 E5 | D5:2 F5 A5:2 - | G5:2 E5 D5 E5 G5 | A5:3 - G5 F5 | '+
    'Bb5:2 A5 G5 F5 D5 | F5:2 A5 D6:2 A5 | G5 E5 C5:2 D5 E5 | D5:4 - A4'],
   // 遠くに表の灯が見える
   ['F C G Dm Bb F Gm A7','fiddle',[.68,.67,.72,.69,.72,.71,.68,.65],
    'A5:2 C6 D6 C6 A5 | G5:3 E5:2 D5 | B4 D5 G5:2 A5 B5 | A5:3 - A5 G5 | '+
    'F5:2 Bb5 A5:2 F5 | C5 F5 A5:2 G5 F5 | G5:2 F5 D5 Bb4 D5 | E5:3 C#5 E5 G5'],
   ['Dm C Bb F Gm Dm A7 Dm','fiddle',[.73,.71,.74,.70,.68,.63,.57,.47],
    'A5:2 D6 C6:2 A5 | G5:2 E5 G5:2 A5 | Bb5:3 A5 G5 F5 | A5:2 G5 F5:2 - | '+
    'D5 G5 Bb5:2 A5 G5 | F5:2 E5 D5:2 A4 | E5:2 D5 C#5:2 A4 | D5:4 -:2'],
   // 足音が止む。ハープが笛に返事をする。
   ['Bb C Dm Am Bb F Gm A7','flute',[.37,.35,.37,.35,.39,.40,.42,.41],
    'F5:3 -:3 | E5:2 D5 C5:2 - | D5:3 -:3 | A4:3 - E4 A4 | '+
    'Bb4:2 D5 F5:3 | C5:2 A4 C5:2 - | D5:3 G4 Bb4 D5 | E5:2 C#5 A4:2 -'],
   // 帰り道
   ['Dm Bb C Am Bb F Gm A7','flute',[.58,.55,.60,.57,.62,.59,.60,.58],
    'A4:2 D5 E5 F5 E5 | D5:3 - A4 Bb4 | C5:2 E5 G5:2 F5 | E5:2 D5 C5:2 - | '+
    'D5 F5 A5:2 C6 Bb5 | A5:2 G5 F5:2 C5 | D5:2 G5 Bb5 A5 G5 | E5:2 D5 C#5:2 A4'],
   ['Dm C Gm Dm Bb Am Gm A7','flute',[.64,.61,.60,.58,.55,.51,.45,.39],
    'A4:2 D5 E5 F5 A5 | G5:2 E5 D5 C5:2 | D5 F5 Bb5:2 A5 G5 | F5:3 - E5 D5 | '+
    'Bb4:2 D5 F5:2 E5 | C5:2 A4 E5:2 C5 | D5:2 Bb4 G4:2 D5 | C#5:2 E5 A4:2 -']
  ];
  const responses={
    0:'-:3 A4 D5 E5', 3:'-:3 A4 C5 -', 7:'-:3 F4 A4 C5',
    9:'-:3 F5 E5 D5', 11:'-:3 A4 C5 E5', 15:'-:3 G4 A4 -',
    17:'-:3 F4 A4 D5', 19:'-:3 C5 A4 F4', 23:'-:3 F5 E5 D5',
    25:'-:3 C5 D5 E5',27:'-:3 D5 E5 F5',31:'-:3 A4 C#5 E5',
    35:'-:3 C5 D5 F5',39:'-:3 F5 E5 D5',
    40:'-:3 A4 D5 F5',41:'-:4 G4 C5',42:'-:3 A4 D5 E5',43:'-:3 C5:2 -',
    45:'-:3 F5 E5 C5',47:'-:3 E5 C#5 -',49:'-:3 F5 E5 D5',51:'-:3 A4 C5 E5',
    59:'-:3 A4 C5 D5',63:'-:3 G4 A4 C#5'
  };
  function line(str) {
    let p=0;
    const list=str.trim().split(/\s+/).map(token=>{
      const [n,d='1']=token.split(':'),e=[n==='-'?null:note(n),p,+d];p+=+d;return e;
    });
    if(p!==beats)throw Error('小節の長さ '+str);
    return list.filter(e=>e[0]!==null);
  }
  const music=phrases.flatMap(([chords,lead,dynamics,melody],s)=>{
    const names=chords.split(' '),lines=melody.split('|');
    if(names.length!==8||lines.length!==8||dynamics.length!==8)throw Error(s);
    return lines.map((str,j)=>{
      const b=8*s+j, events=[],energy=dynamics[j],ch=names[j],quiet=s===0||s===5||b>=62;
      const [r,m,f]=harmony[ch].map(note);
      const put=(voice,pitch,step,duration,gain)=>events.push({voice,pitch,step,duration,gain:gain*energy});
      for(const [p,k,d] of line(str)){
        put(lead,p,k,d*(d>1?.935:.877),.146*(k===0?1.035:k===3?1:.946));
        if(k>0&&d>=2&&[2,6,10,14,17,21,24,26,29,32,36,42,44,50,54,58].includes(b))
          put(lead,p+([64,69,73,76,81].includes(p)?1:2),k-.14,.115,.032);
        if(s===3||s===4||s===6)put('strings',p-12,k+.034,d*.91,.026);
        if(d>1&&!quiet&&p<=81)put('harp',p+12,k+.07,1.85,.018);
      }
      if(responses[b])for(const [p,k,d] of line(responses[b])){
        const reply=s===5||s===0||b===63?'harp':lead==='fiddle'?'flute':'fiddle';
        put(reply,p,k+.043,d*.79,reply==='harp'?.093:.047);
      }
      const pat=j%2===0?[r+12,f+12,m+12,r+24,f+12,m+24]:[m+12,r+24,f+12,m+24,f+24,m+12];
      if(ch==='A7')pat[4]=67;
      for(let k=0;k<6;k++){
        if(s===5&&k===4||b===63&&k>2)continue;
        put('harp',pat[k],k+(k%2?.025:0),1.78,(k%3?.032:.046)*(s===5?.78:1));
      }
      put('drone',r+12,.03,5.61,.012);
      for(const p of [r,m,f])put('strings',p+12,.02,5.66,.016+.016/energy);
      if(ch==='A7')put('strings',67,.025,5.45,.028);
      put('bass',r-12,0,2.48,quiet?.080:.106);
      if(b!==40&&b!==42)put('bass',f-12,3,2.18,quiet?.049:.074);
      if(!quiet&&b!==39){
        put('bodhran',0,0,.69,.073);put('bodhranTap',0,3,.57,.046);
        if(s===3||s===4&&j<=4){
          put('shaker',0,2,.35,.032);put('shaker',0,5,.35,.038);
          if(j===3)put('bodhranTap',0,5.5,.40,.033);
        }
      }
      return {events,energy,section:s,index:j};
    });
  });
  const bars=music.length;
  const scoreBar=b=>music[((b%bars)+bars)%bars];
  return Object.freeze({title:'星路に残る風',bpm,beats,bars,seconds:bars*beats*30/bpm,echo:.38,wet:.31,scoreBar});
  })();

  function scoreBar(id, bar) {
    if (id === "deepDungeon") return MUSIC.deepDungeon.scoreBar(bar);
    const track = MUSIC[id];
    let index = bar % track.bars;
    const section = track.sections.find(row => {
      if (index < row.bars) return true;
      index -= row.bars;
      return false;
    });
    if (id === 'deepFinal') {
      return {events:deepFinalBar(section,index),energy:section.energy,
        section:track.sections.indexOf(section),index};
    }
    if (id === 'finalBoss') {
      const { energy } = section;
      return { events: finalBossBar(section, index, energy), energy, section: track.sections.indexOf(section), index };
    }
    if (id === 'amaterasu') {
      const energy = section.energy + (section.texture === 'build' ? index * .027 : 0);
      return { events: amaterasuBar(section, index, energy), energy, section: track.sections.indexOf(section), index };
    }
    const position = index % section.melody.length;
    const energy = section.energy + (section.rising ? index / Math.max(1, section.bars - 1) * .48 : 0);
    const harmony = CHORDS[section.chords[position]].map(note => note + section.transpose);
    const [root, third, fifth] = harmony;
    const events = [];
    const note = (voice, pitch, step, duration, gain) =>
      events.push({ voice, pitch, step, duration, gain });
    const melody = section.melody[position];
    for (const entry of melody) {
      if (entry.pitch === null) continue;
      const pitch = entry.pitch + section.transpose;
      note(section.lead, pitch, entry.position, entry.duration * .89, .142 * energy);
      // A brief upper grace note gives wind and bowed leads a folk-like lift.
      if (['flute', 'fiddle', 'pipe'].includes(section.lead) && entry.position >= .3 &&
          entry.duration <= 2 && (index + entry.position) % 4 === 2) {
        note(section.lead, pitch + 2, entry.position - .14, .11, .026 * energy);
      }
      if (section.harmony) note('strings', pitch - 12, entry.position + .035, entry.duration * .93, .025 * energy);
      if (id === 'dungeon' && entry.duration >= 2 && energy > .5) {
        note('harp', pitch + 12, entry.position + .08, Math.min(2, entry.duration), .021 * energy);
      }
    }

    const boss = id === 'boss' || id === 'arena';
    const compound = track.beats === 6;
    const arpeggio = [root + 12, fifth + 12, third + 12, root + 24, fifth + 12, third + 24, fifth + 24, third + 12];
    for (let step = 0; step < track.beats; step++) {
      const broken = compound || !section.still;
      if (broken && (!section.still || step % 2 === 0)) {
        note(compound || step % 4 !== 2 ? 'harp' : 'guitar', arpeggio[(step + (index % 2) * 2) % arpeggio.length],
          step + (step % 2 ? .025 : 0), compound ? 1.8 : .85, (step % 3 ? .032 : .044) * energy);
      }
    }
    // A very quiet sustained pipe underpins the harmony without masking the tune.
    note('drone', root + 12, .03, track.beats * .94, .012 * energy);
    if (boss && !section.still) {
      // Short off-beat calls leave space for the lead, then answer it at climaxes.
      if (section.bossStyle === 'opening' || section.bossStyle === 'climax') {
        for (const step of [0, 3, 6]) {
          note('pipe', (step === 3 ? fifth : root) + 24, step + .08, .42, .038 * energy);
        }
      } else if (section.bossStyle === 'drive' && index % 2 === 1) {
        note('fiddle', fifth + 24, 5.5, 1.15, .034 * energy);
      }
      if (section.bossStyle === 'build') {
        note('strings', fifth + 24, 4, 3.4, .025 + index * .003);
      }
      if (section.final) {
        // More counterpoint and folk percussion in the second half.
        note('fiddle', third + 24, 0, 1.5, .035 * energy);
        note('fiddle', fifth + 24, 3.5, 1.3, .035 * energy);
        note('flute', root + 36, 6, 1.5, .026 * energy);
        note('bodhran', 0, 1.5, .6, .075 * energy);
        note('bodhranTap', 0, 5.5, .4, .057 * energy);
      }
      if (section.bossStyle === 'drive' || section.bossStyle === 'climax') {
        // An independent, original off-beat response gives the main line motion.
        const reply = [third + 24, fifth + 24, root + 24, fifth + 24];
        for (let i = 0; i < 4; i++) {
          note('fiddle', reply[(i + index) % reply.length], 1.5 + 2 * i, .42, .024 * energy);
        }
      }
    }
    note('bass', root - 12, 0, compound ? 2.4 : 1.1, .106 * energy);
    note('bass', fifth - 12, compound ? 3 : 4, compound ? 2.2 : .95, .075 * energy);
    if (!compound && !section.still) {
      note('bass', root - 12, 2, .82, .077 * energy);
      note('bass', root - 12, 6, .9, .085 * energy);
      if (energy > .86) {
        note('bass', fifth - 12, 7, .75, .063 * energy);
        note('bass', root - 12, 3, .75, .055 * energy);
      }
    }
    for (const pitch of [root + 12, third + 12, fifth + 12]) {
      note('strings', pitch, .02, track.beats * .94, (.019 + .016 * energy) * (section.still ? .8 : 1));
    }

    if (id === 'town') {
      if (index % 4 === 0) note('bell', root + 36, 0, 3, .039 * energy);
      if (energy > .55) {
        note('bodhran', 0, 0, .7, .048 * energy);
        note('bodhranTap', 0, 3, .5, .032 * energy);
      }
    } else if (compound) {
      if (energy > .45) {
        note('bodhran', 0, 0, .7, .085 * energy);
        note('bodhranTap', 0, 3, .6, .052 * energy);
      }
      if (energy > .7) {
        note('shaker', 0, 2, .36, .026);
        note('shaker', 0, 5, .36, .033);
        if (index % 4 === 3) note('bodhranTap', 0, 5.5, .4, .05 * energy);
      }
    } else if (!section.still) {
      for (const step of [0, 4]) {
        note('bodhran', 0, step, .7, .15 * energy);
        note('kick', 0, step, .8, .035 * energy);
      }
      for (const step of [2, 6]) note('bodhranTap', 0, step, .48, .09 * energy);
      for (let step = 0; step < 8; step++) note('shaker', 0, step, .30, (step % 2 ? .018 : .031) * energy);
      if (index % 8 === 0) note('cymbal', 0, 0, 3.3, .038 * energy);
      if (index % 8 === 7 && energy > .7) {
        for (const step of [6.5, 7, 7.5]) note('bodhranTap', 0, step, .3, .05 * energy);
      }
      if (id === 'battle') {
        if (index % 2) note('bodhranTap', 0, 5.5, .35, .045 * energy);
      }
      if (boss) {
        if (index % 2) note('bodhranTap', 0, 4.5, .35, .04 * energy);
        if (energy > .70) note('bodhran', 0, 3, .55, .075 * energy);
        if (energy > .83) note('bodhran', 0, 5.5, .6, .09 * energy);
        if (energy > .95) for (const step of [1.5, 3.5, 5.5, 7.5]) note('shaker', 0, step, .25, .025 * energy);
        if (index % 4 === 3 && energy > .65) {
          for (const step of [7, 7.5]) note('bodhranTap', 0, step, .24, .065 * energy);
        }
      }
    } else {
      if (index === 0) note('cymbal', 0, 0, 5, .045);
      if (boss) {
        note('bodhran', 0, 0, .7, .065 * energy);
        note('bodhran', 0, 4, .7, .065 * energy);
        note('shaker', 0, 6, .3, .028 * energy);
      } else if (index >= 6) note('bodhran', 0, 0, 1, .05);
    }
    return { events, energy, section: track.sections.indexOf(section), index };
  }

  const INSTRUMENTS = {
    flute: { harmonics: [1, .24, .13, .06, .025], attack: .050, release: .15, cutoff: 3700, pan: -.16, vibrato: 6, breath: true },
    pipe: { harmonics: [1, .48, .30, .17, .11, .065, .035], attack: .045, release: .16, cutoff: 2850, pan: -.12, vibrato: 5, chorus: 3 },
    drone: { harmonics: [1, .25, .12, .06], attack: .18, release: .28, cutoff: 1100, pan: .03, vibrato: 2, chorus: 2 },
    harp: { harmonics: [1, .34, .21, .13, .08, .045, .02], attack: .006, release: .25, cutoff: 5000, pan: -.28, pluck: true },
    guitar: { harmonics: [1, .38, .22, .12, .07, .035], attack: .008, release: .15, cutoff: 2700, pan: .28, pluck: true },
    fiddle: { harmonics: [1, .52, .31, .21, .14, .09, .06, .04], attack: .055, release: .16, cutoff: 3000, pan: .10, vibrato: 7, chorus: 5 },
    strings: { harmonics: [1, .33, .22, .15, .09, .06, .04], attack: .20, release: .36, cutoff: 2000, pan: .24, vibrato: 4, chorus: 4 },
    brass: { harmonics: [1, .36, .22, .12, .06, .03], attack: .035, release: .14, cutoff: 3000, pan: -.08 },
    bass: { harmonics: [1, .22, .08], attack: .008, release: .07, cutoff: 730, pan: 0, pluck: true },
    shakuhachi: { harmonics: [1, .07, .28, .055, .11, .038, .035], attack: .061, release: .24,
      cutoff: 3850, pan: -.19, vibrato: 9, breath: .072, echo: true },
    koto: { harmonics: [1, .62, .30, .25, .13, .12, .09, .04], attack: .003, release: .34,
      cutoff: 4500, pan: .24, pluck: true, echo: true },
    choir: { harmonics: [1, .22, .47, .22, .18, .085, .052], attack: .34, release: .48,
      cutoff: 2090, pan: .07, vibrato: 3, chorus: 7 },
    bell: { harmonics: [1, .05, .18, .015, .035, .11], attack: .005, release: .24, cutoff: 6500, pan: .16, pluck: true },
  };
  const RITUAL_DRUMS = new Set(['taiko', 'taikoRim', 'ritualGong']);
  const DRUMS = new Set(['kick', 'snare', 'shaker', 'cymbal', 'bodhran', 'bodhranTap', ...RITUAL_DRUMS]);

  function seededNoise(length, seed = 74191) {
    const samples = new Float32Array(length);
    for (let i = 0; i < length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      samples[i] = seed / 2147483648 - 1;
    }
    return samples;
  }

  class MusicSynth {
    constructor(context, output, track) {
      this.context = context;
      this.input = context.createGain();
      this.input.connect(output);
      this.buses = new Map();
      this.waves = new Map();
      this.drums = new Map();
      this.vibrato = context.createOscillator();
      this.vibrato.frequency.value = 5.1;
      this.vibrato.start();

      this.reverb = context.createConvolver();
      const impulse = context.createBuffer(2, Math.floor(context.sampleRate * 1.32), context.sampleRate);
      for (let channel = 0; channel < 2; channel++) {
        const data = impulse.getChannelData(channel);
        const noise = seededNoise(data.length, 10073 + channel * 313);
        for (let i = 0; i < data.length; i++) data[i] = noise[i] * (1 - i / data.length) ** 3.3 * .23;
      }
      this.reverb.buffer = impulse;
      const reverbGain = context.createGain();
      reverbGain.gain.value = track.wet;
      this.reverb.connect(reverbGain).connect(this.input);

      this.delay = context.createDelay(1);
      this.delay.delayTime.value = track.echo;
      const feedback = context.createGain();
      feedback.gain.value = .19;
      const echoGain = context.createGain();
      echoGain.gain.value = .10;
      this.delay.connect(feedback).connect(this.delay);
      this.delay.connect(echoGain).connect(this.input);
    }

    bus(voice) {
      if (this.buses.has(voice)) return this.buses.get(voice);
      const context = this.context;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = INSTRUMENTS[voice]?.cutoff ?? 9000;
      filter.Q.value = .44;
      const panner = context.createStereoPanner();
      panner.pan.value = INSTRUMENTS[voice]?.pan ?? 0;
      filter.connect(panner).connect(this.input);
      panner.connect(this.reverb);
      if (voice === 'flute' || voice === 'harp' || voice === 'bell' || INSTRUMENTS[voice]?.echo) panner.connect(this.delay);
      this.buses.set(voice, filter);
      return filter;
    }

    play(event, at, stepTime) {
      const { voice, gain, pitch } = event;
      if (DRUMS.has(voice)) {
        const source = this.context.createBufferSource();
        source.buffer = this.drum(voice);
        const envelope = this.context.createGain();
        envelope.gain.value = gain;
        source.connect(envelope).connect(this.input);
        if (RITUAL_DRUMS.has(voice)) envelope.connect(this.reverb);
        source.start(at);
        source.onended = () => { source.disconnect(); envelope.disconnect(); };
        return;
      }
      const context = this.context;
      const instrument = INSTRUMENTS[voice];
      const duration = Math.max(.05, event.duration * stepTime);
      const attack = Math.min(instrument.attack, duration * .22);
      const oscillator = context.createOscillator();
      if (!this.waves.has(voice)) {
        const real = new Float32Array(instrument.harmonics.length + 1);
        const imaginary = new Float32Array(instrument.harmonics.length + 1);
        imaginary.set(instrument.harmonics, 1);
        this.waves.set(voice, context.createPeriodicWave(real, imaginary));
      }
      oscillator.setPeriodicWave(this.waves.get(voice));
      oscillator.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
      const envelope = context.createGain();
      const peak = gain * (voice === 'bass' ? .83 : .62);
      envelope.gain.setValueAtTime(0, at);
      envelope.gain.linearRampToValueAtTime(peak, at + attack);
      if (instrument.pluck) envelope.gain.exponentialRampToValueAtTime(Math.max(.0001, peak * .15), at + duration);
      else envelope.gain.linearRampToValueAtTime(peak * .78, at + duration);
      envelope.gain.exponentialRampToValueAtTime(.00001, at + duration + instrument.release);
      let vibrato;
      if (instrument.vibrato) {
        vibrato = context.createGain();
        vibrato.gain.value = instrument.vibrato;
        this.vibrato.connect(vibrato).connect(oscillator.detune);
      }
      oscillator.connect(envelope).connect(this.bus(voice));
      // A soft, detuned companion adds the movement of a small acoustic ensemble.
      let shadow, shadowLevel;
      if (instrument.chorus) {
        shadow = context.createOscillator();
        shadow.setPeriodicWave(this.waves.get(voice));
        shadow.frequency.value = oscillator.frequency.value * 2 ** (instrument.chorus / 1200);
        shadowLevel = context.createGain();
        shadowLevel.gain.value = .27;
        shadow.connect(shadowLevel).connect(envelope);
        if (vibrato) vibrato.connect(shadow.detune);
        shadow.start(at);
        shadow.stop(at + duration + instrument.release + .02);
      }
      // A quiet breath layer makes sustained flute notes less electronic.
      let breath, breathLevel;
      if (instrument.breath) {
        if (!this.breathBuffer) {
          this.breathBuffer = context.createBuffer(1, Math.floor(context.sampleRate * .7), context.sampleRate);
          this.breathBuffer.getChannelData(0).set(seededNoise(this.breathBuffer.length, 21731));
        }
        breath = context.createBufferSource();
        breath.buffer = this.breathBuffer;
        breath.loop = true;
        breathLevel = context.createGain();
        breathLevel.gain.value = typeof instrument.breath === 'number' ? instrument.breath : .024;
        breath.connect(breathLevel).connect(envelope);
        breath.start(at);
        breath.stop(at + duration + instrument.release + .02);
      }
      oscillator.start(at);
      oscillator.stop(at + duration + instrument.release + .02);
      oscillator.onended = () => {
        oscillator.disconnect();
        if (shadow) { shadow.disconnect(); shadowLevel.disconnect(); }
        if (breath) { breath.disconnect(); breathLevel.disconnect(); }
        envelope.disconnect();
        if (vibrato) {
          if (!this.disposed) this.vibrato.disconnect(vibrato);
          vibrato.disconnect();
        }
      };
    }

    drum(voice) {
      if (this.drums.has(voice)) return this.drums.get(voice);
      const sampleRate = this.context.sampleRate;
      const duration = { kick: .23, snare: .18, shaker: .085, cymbal: 1.08, bodhran: .25, bodhranTap: .15,
        taiko: .59, taikoRim: .19, ritualGong: 1.83 }[voice];
      const buffer = this.context.createBuffer(1, Math.ceil(sampleRate * duration), sampleRate);
      const data = buffer.getChannelData(0);
      const noise = seededNoise(data.length);
      let phase = 0, low = 0, previous = 0;
      for (let i = 0; i < data.length; i++) {
        const t = i / sampleRate;
        const high = noise[i] - previous * .87;
        previous = noise[i];
        low += (noise[i] - low) * .12;
        const envelope = (1 - t / duration) ** (voice === 'cymbal' ? 3 : 2);
        switch (voice) {
          case 'kick':
            phase += 2 * Math.PI * (48 + 100 * Math.exp(-t * 32)) / sampleRate;
            data[i] = (Math.sin(phase) * .88 + high * Math.exp(-t * 130) * .15) * envelope;
            break;
          case 'snare':
            data[i] = (high * .57 + Math.sin(t * 2 * Math.PI * 176) * .19 * Math.exp(-t * 23)) * envelope;
            break;
          case 'bodhran':
            phase += 2 * Math.PI * (89 + 60 * Math.exp(-t * 28)) / sampleRate;
            data[i] = (Math.sin(phase) * .70 + low * .30) * envelope;
            break;
          case 'taiko':
            phase += 2 * Math.PI * (60 + 56 * Math.exp(-t * 26)) / sampleRate;
            data[i] = (Math.sin(phase) * .62 * Math.exp(-t * 3.6) +
              Math.sin(phase * 1.57) * .26 * Math.exp(-t * 7) +
              Math.sin(t * 2 * Math.PI * 224) * .13 * Math.exp(-t * 16) +
              (high * .14 + low * .20) * Math.exp(-t * 19)) * envelope;
            break;
          case 'taikoRim':
            data[i] = (high * .27 * Math.exp(-t * 26) +
              Math.sin(t * 2 * Math.PI * 762) * .22 * Math.exp(-t * 30) +
              Math.sin(t * 2 * Math.PI * 279) * .29 * Math.exp(-t * 13)) * envelope;
            break;
          case 'ritualGong':
            data[i] = (Math.sin(t * 2 * Math.PI * 146.8) * .18 +
              Math.sin(t * 2 * Math.PI * 247.8) * .19 * Math.exp(-t * 1.8) +
              Math.sin(t * 2 * Math.PI * 379.1) * .09 * Math.exp(-t * 2.8) +
              Math.sin(t * 2 * Math.PI * 672.2) * .07 * Math.exp(-t * 4.0) +
              high * .20 * Math.exp(-t * 18)) * envelope;
            break;
          case 'bodhranTap':
            data[i] = (Math.sin(t * 2 * Math.PI * 217) * .29 + high * .27) * envelope;
            break;
          default:
            data[i] = high * (voice === 'cymbal' ? .39 : .34) * envelope;
        }
        data[i] *= Math.min(1, i / (sampleRate * .0014));
      }
      this.drums.set(voice, buffer);
      return buffer;
    }

    dispose() {
      this.disposed = true;
      this.vibrato.stop();
      this.vibrato.disconnect();
      this.delay.disconnect();
      this.reverb.disconnect();
      for (const bus of this.buses.values()) bus.disconnect();
      this.input.disconnect();
    }
  }

  const tracks = Object.freeze(Object.fromEntries(Object.entries(MUSIC).map(([id, track]) => [
    id, Object.freeze({title: track.title, bpm: track.bpm, beats: track.beats, bars: track.bars, seconds: track.seconds}),
  ])));

  function createPlayer({level = 2.6} = {}) {
    let active = null;
    let timer = null;
    let retiring = null;
    const positions = new Map();

    function dispose(clip) {
      clearTimeout(clip.disposeTimer);
      clip.synth.dispose();
      clip.gain.disconnect();
      clip.compressor.disconnect();
      if (retiring === clip) retiring = null;
    }

    function currentBar(clip) {
      return clip.context.currentTime < clip.lastStarted ? clip.precedingBar : clip.lastBar;
    }

    function stop(immediate = false) {
      clearTimeout(timer);
      timer = null;
      if (retiring) dispose(retiring);
      const clip = active;
      if (!clip) return;
      active = null;
      positions.set(clip.id, currentBar(clip));
      const {context, gain, started} = clip;
      if (immediate || context.state !== 'running') {
        dispose(clip);
        return;
      }
      const now = context.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(level * Math.min(1, Math.max(0, (now - started) / .34)), now);
      gain.gain.linearRampToValueAtTime(0, now + .23);
      retiring = clip;
      clip.disposeTimer = setTimeout(() => dispose(clip), 270);
    }

    function tick() {
      timer = null;
      const clip = active;
      if (!clip || clip.context.state !== 'running') return;
      const track = MUSIC[clip.id];
      const stepTime = 30 / track.bpm;
      const now = clip.context.currentTime;
      if (clip.next < now - .12) clip.next = now + .035;
      while (clip.next < now + .23) {
        const {events} = scoreBar(clip.id, clip.bar);
        for (const event of events) clip.synth.play(event, clip.next + event.step * stepTime, stepTime);
        clip.precedingBar = clip.lastBar;
        clip.lastBar = clip.bar;
        clip.lastStarted = clip.next;
        clip.bar = (clip.bar + 1) % track.bars;
        clip.next += track.beats * stepTime;
      }
      timer = setTimeout(tick, 85);
    }

    function play(id, channel, {restart = false} = {}) {
      if (!Object.hasOwn(MUSIC, id) || !channel?.output || channel.context?.state !== 'running') return false;
      const {context, output} = channel;
      if (!restart && active?.id === id && active.context === context && active.output === output) {
        if (!timer) tick();
        return true;
      }
      stop();
      const gain = context.createGain();
      const compressor = context.createDynamicsCompressor();
      compressor.threshold.value = -15;
      compressor.knee.value = 12;
      compressor.ratio.value = 3;
      compressor.attack.value = .008;
      compressor.release.value = .15;
      const started = context.currentTime;
      gain.gain.setValueAtTime(0, started);
      gain.gain.linearRampToValueAtTime(level, started + .34);
      gain.connect(compressor).connect(output);
      try {
        const bar = restart ? 0 : positions.get(id) ?? 0;
        const synth = new MusicSynth(context, gain, MUSIC[id]);
        active = {id, context, output, gain, compressor, synth, started, bar, lastBar: bar,
          precedingBar: bar, lastStarted: started, next: started + .055};
        tick();
        return true;
      } catch {
        if (active?.gain === gain) stop(true);
        else {
          gain.disconnect();
          compressor.disconnect();
        }
        return false;
      }
    }

    return Object.freeze({play, stop, get status() {
      const clip = active;
      if (!clip) return {id: null, playing: false, position: 0};
      const duration = tracks[clip.id].seconds / tracks[clip.id].bars;
      const bar = currentBar(clip);
      const position = bar * duration +
        (bar === clip.lastBar ? Math.max(0, Math.min(duration, clip.context.currentTime - clip.lastStarted)) : duration);
      return {id: clip.id, playing: clip.context.state === 'running', position, bar};
    }});
  }

  return Object.freeze({tracks, scoreBar, createPlayer});
})();
