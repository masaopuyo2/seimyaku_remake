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


  // 五つの門、ひとつの灯 / 七つの灯、逆流を越えて
  // 1 unit = one eighth.  The five attacks at the start return in E minor.
  const GATE_SCORES = (() => {
    const chords={
      Dm:"D2 A2 D3 F3 A3 D4", Bb:"Bb1 F2 D3 F3 Bb3 D4", C:"C2 G2 C3 E3 G3 C4",
      A:"A1 E2 C#3 E3 A3 C#4", Am:"A1 E2 C3 E3 A3 C4",
      Gm:"G1 D2 D3 G3 Bb3 D4", F:"F2 C3 F3 A3 C4 F4",
      DmF:"F2 A2 D3 F3 A3 D4", DmA:"A1 D2 D3 F3 A3 D4",
      CsE:"E2 G2 C3 E3 G3 C4", GmB:"Bb1 D2 D3 G3 Bb3 D4",
      Em:"E2 B2 E3 G3 B3 E4", G:"G1 D2 D3 G3 B3 D4",
      B:"B1 F#2 D#3 F#3 B3 D#4", Bm:"B1 F#2 D3 F#3 B3 D4",
      D:"D2 A2 D3 F#3 A3 D4", DsF:"F#2 A2 D3 F#3 A3 D4",
      CsG:"G1 C2 E3 G3 C4 E4", EmG:"G2 B2 E3 G3 B3 E4",
      EmB:"B1 E2 E3 G3 B3 E4", AmC:"C2 E2 C3 E3 A3 C4"
    };
    for(const id of Object.keys(chords))chords[id]=chords[id].split(' ').map(midi);
    const gate=[],light=[];
    // Each line describes an eight-bar phrase, its scoring and its breath points.
    function eight(rows,style,voice,level,harmony,part,reply={}){
      const line=phrase(part,8),names=harmony.split(' ');
      if(line.length!==8 || names.length!==8)throw Error('Eight bars expected');
      const voices=voice.split(' ');
      line.forEach((notes,i)=>{
        if(!chords[names[i]])throw Error(names[i]);
        const ans=reply[i],echo=ans?phrase(ans.slice(ans.indexOf(' ')+1),8)[0]:[];
        rows.push({style,voice:voices[Math.floor(i*voices.length/8)],chord:names[i],notes,
          reply:ans?.split(' ')[0],echo,level:level[i],i});
      });
    }
    // I. Five-note signal. The rests leave space for the low string response.
    eight(gate,'call','gateHorn gateBow',[1,.91,.94,.94,.98,.93,.93,1],
      'Dm Bb Gm A Dm C Bb A',
      'D4 A4 D5:3 C5 A4:2 | Bb4:3 A4 F4:2 D4 F4 | G4:2 Bb4 D5 C5:2 Bb4 G4 | A4:3 - E4 A4 C#5 A4 | '+
      'D5:2 A4 D5 F5:2 E5 D5 | E5:3 D5 C5:2 G4 A4 | Bb4:2 D5 C5 Bb4:2 F4 D4 | E4 A4 C#5:2 A4:2 - A4',
      {0:'gateCello -:4 D3 A3 F3:2',1:'gateCello -:4 Bb3:2 F3 D3',3:'gateBow -:2 A3 C#4 E4:2 -:2',
       5:'gateHorn -:3 G3 C4:2 E4:2',7:'gateHorn -:4 E4:2 C#4 E4'});
    eight(gate,'ride','gateBow gateReed',[1,.96,.95,.91,.98,.98,1,1.03],
      'Dm Bb F C Gm DmF Gm A',
      'D4 A4 D5:3 C5 A4:2 | Bb4:2 F4 Bb4 D5:3 - | C5 A4 F4 A4 C5:2 D5 C5 | G4:3 E4 C4:2 - E4 | '+
      'G4 Bb4 D5:2 G5:2 F5 D5 | F5:3 E5 D5:2 A4 F4 | G4:2 D5 C5 Bb4 A4 G4 F4 | E4:2 C#4 E4 A4:3 -',
      {0:'gateReed -:4 F4:2 D4:2',1:'gateReed F4:2 -:2 F4 G4 A4 Bb4',2:'gateHorn A3:4 F3:2 A3:2',
       3:'gateHorn -:4 G3 C4 E4 G4',4:'gateBow -:2 Bb3 D4 G4:2 -:2',6:'gateCello Bb3:3 D4 G3:4',7:'gateHorn -:4 A3 C#4 E4 C#4'});
    // II. The guard plays in a lower register. The wind answers from above.
    eight(gate,'duel','gateCello gateHorn gateCello gateHorn',[.94,.91,.94,.95,.92,.93,.94,1],
      'Dm Dm C A Bb F Gm A',
      'D3:1.5 A3:0.5 D4:2 - A3 F3 A3 | D4:3 C4 A3:2 -:2 | C4:1.5 G4:0.5 C5:2 - G4 E4 G4 | A4:3 G4 E4:2 C#4 A3 | '+
      'Bb3 D4 F4:2 D4:2 F3 Bb3 | C4 F4:2 C4 D4 C4 A3:2 | Bb3 D4 G4:2 A4 Bb4 A4 G4 | E4:3 C#4 A3:2 -:2',
      {0:'gateReed -:4 A4:2 D5:2',1:'gateReed -:4 F5 E5 D5 A4',2:'gateBow -:4 G3:2 C4:2',
       3:'gateBow -:5 A4 C#5 E5',4:'flute -:4 F5:2 D5:2',5:'flute -:4 A4:2 C5 A4',
       6:'gateCello G3:3 D4 Bb3:2 D4:2',7:'gateReed -:4 E5 D5 C#5 A4'});
    eight(gate,'lift','gateReed gateBow',[.95,.93,.94,.96,1,.97,.99,.91],
      'F C Dm Am Bb C Dm A',
      'A4:2 C5 F5 E5:2 D5 C5 | E5:2 D5 C5 G4:3 C5 | F5:2 E5 D5 A4:2 C5 D5 | E5:3 C5 A4:3 - | '+
      'F4 Bb4 D5:2 F5:2 - D5 | E5:2 G4 C5 E5:2 G5 E5 | F5:2 E5 D5 A4:2 D5 F5 | E5:2 C#5 A4 E4:2 -:2',
      {0:'gateHorn F4:4 A3:2 C4:2',1:'gateHorn G3:4 C4:2 E4:2',2:'gateHorn D4:3 A3 F3:2 A3:2',
       3:'gateHorn -:4 E4:2 C4 E4',4:'gateReed -:4 D5:3 Bb4',5:'gateReed -:4 C5:2 E5 C5',
       6:'gateReed D5:2 C5 A4 F4:4',7:'harp -:5 A3 C#4 E4'});
    // III. 星路に残る風 — the dungeon's 6/8 theme walks in four here.
    eight(gate,'wind','flute',[.77,.72,.78,.75,.79,.8,.84,.87],
      'Dm Bb C Am Dm Bb Gm A',
      'A4:3 D5 E5 F5 E5:2 | D5:4 -:2 A4 Bb4 | C5:2 E5 G5:2 F5 E5:2 | E5:3 D5 C5:2 - A4 | '+
      'A4:2 D5 E5 F5:2 E5 C5 | D5:3 F5 D5:2 Bb4 F4 | G4:2 Bb4 D5 C5 Bb4 A4 G4 | A4:3 E4 C#4:2 E4 A4',
      {0:'harp -:4 A3:2 D4:2',1:'gateCello -:2 F3 Bb3 D4:2 F4:2',2:'gateCello E3:4 G3:3 -',
       3:'gateCello A3:2 C4:2 E4:2 C4 A3',4:'gateBow F4:2 -:2 A4:4',5:'gateBow Bb3 D4 F4:2 Bb4:3 -',
       6:'gateBow D4:3 F4 G4:2 D4:2',7:'gateBow E4:2 A3:2 A3:2 -:2'});
    eight(gate,'climb','gateBow gateHorn',[.82,.86,.89,.91,.94,.99,1,1.04],
      'Gm DmF CsE Dm Bb Gm A A',
      'D4:2 G4 A4 Bb4:3 A4 | F4:2 A4 D5 C5:2 A4 F4 | G4:2 C5 E5 G5:2 E5 C5 | D5:3 F5 A4:2 -:2 | '+
      'D4:2 F4 Bb4 D5:2 C5 Bb4 | G4:2 Bb4 D5 G5:2 F5 D5 | E5:2 C#5 A4 E5:2 C#5 A4 | E4 A4 C#5 E5 A4:2 -:2',
      {0:'harp -:4 D4 G4 D4 Bb3',1:'harp -:4 A3 D4 F4 D4',2:'flute E4:2 -:2 C5:2 G4:2',
       3:'flute -:4 F4 A4 D5 A4',4:'gateBow -:4 F4:2 D4:2',5:'gateBow -:4 Bb4:2 G4:2',
       6:'gateBow A4:2 E4:2 A4:2 E4:2',7:'gateBow A3 C#4 E4 A4 C#5:2 -:2'});
    // IV. Horn and fiddle share the signal, then turn to the falling prayer.
    eight(gate,'crown','gateHorn gateBow',[1.06,1,1,1,1.07,1,1,1],
      'Dm Bb Gm A Dm F Gm A',
      'D4 A4 D5:3 C5 A4:2 | Bb4:3 A4 F4:2 D4 F4 | G4:2 Bb4 D5 G5:2 F5 D5 | E5:3 C#5 A4:2 - A4 | '+
      'D5 A4 D5:2 F5:2 E5 D5 | C5 A4 C5:2 F5:2 E5 C5 | D5:2 G5 F5 D5 C5 Bb4 G4 | A4 E5 C#5:2 A4:2 C#5 E5',
      {0:'gateReed -:2 F5:3 E5 D5:2',1:'gateReed D5:2 -:2 Bb4 A4 F4 D4',2:'gateReed -:2 G4 Bb4 D5:2 Bb4 G4',
       3:'gateReed C#5:3 A4 E4:2 A4 E4',4:'gateHorn F4:2 A4:2 D5:2 C5 A4',5:'gateHorn A4:2 F4:2 C5:2 A4 F4',
       6:'gateHorn Bb4:2 D5 D5 Bb4 A4 G4 D4',7:'gateHorn E4:2 A4:2 E4:2 A4 C#5'});
    eight(gate,'turn','gateReed gateHorn',[.99,.94,.92,.91,.95,.98,1,1.02],
      'Dm Bb C F Gm DmA A A',
      'A4:4 G4:2 F4:2 | D4:3 F4 G4:2 Bb4:2 | C5:2 Bb4 A4 G4:2 E4:2 | F4:3 A4 C5:2 - A4 | '+
      'Bb4:2 G4 Bb4 D5:2 C5 Bb4 | A4 F4 A4 D5 F5:2 E5 D5 | E5:2 C#5 A4 E4:2 C#4 E4 | A4:3 - E4 C#4 A3:2',
      {0:'gateBow -:2 D4:2 A3:2 D4:2',1:'gateBow Bb3:4 F4:2 D4:2',2:'gateBow E4:2 -:2 C4:2 G3:2',
       3:'gateBow A3:4 - C4 F4 C4',4:'gateCello G3 D4 Bb3:2 G3:2 D4:2',5:'gateCello F3:2 A3:2 D4:2 A3:2',
       6:'gateBow A4:2 E4 C#4 A3:4',7:'gateBow -:4 A4:2 G4 E4'});
    // V. The last light: keep the old descending prayer, now below the treble ceiling.
    eight(light,'oath','gateHorn gateBow',[.96,.89,.91,.91,.93,.95,.98,1],
      'Em C D Em EmG Am D B',
      'B4:4 A4:2 G4:2 | E4:3 G4 A4:2 C5:2 | D5:2 C5 B4 A4:2 F#4:2 | G4:4 E4:2 D4:2 | '+
      'E4:3 G4 B4:2 D5:2 | C5:2 B4 A4 E4:2 G4:2 | F#4:2 G4 A4 C5:2 B4 A4 | F#4:3 A4 D#4:3 B3',
      {0:'gateCello E3 B3 E4:2 -:2 B3 G3',1:'gateCello C3 G3 C4:2 -:2 G3 E3',2:'gateCello D3 A3 D4:2 - A3 F#3 A3',
       3:'gateCello -:2 B3 G3 E3:3 -',4:'gateReed -:2 B4:2 G4:2 B4:2',5:'gateReed -:4 A4:2 C5:2',
       6:'gateReed A4:2 B4 C5 D5:2 G5 F#5',7:'gateHorn B3:2 D#4 F#4 B3:2 -:2'});
    eight(light,'forge','gateHorn',[1,.97,.94,.98,1,.97,.97,1],
      'Em C D B Em Am D B',
      'E4:2 G4 A4 B4:2 D5 B4 | C5:3 B4 G4:2 E4 D4 | F#4 A4 C5:2 E5 D5 C5 A4 | B4:2 D#5 F#5:2 E5 D#5 B4 | '+
      'E5:2 G5 F#5 E5:2 B4 G4 | A4 C5 E5:2 G5 E5 D5 C5 | A4 D5 F#5:2 E5 D5 C5 A4 | B4:3 A4 F#4:2 D#4 B3',
      {0:'gateBow -:4 G4:2 F#4 G4',1:'gateBow -:4 E4:2 C4 G3',2:'gateBow -:4 A4:2 F#4 D4',3:'gateCello B3:2 F#3:2 D#3:2 F#3:2',
       4:'gateCello G3:2 B3 E4 B3:2 G3 E3',5:'gateCello C4:2 A3:2 E3:2 -:2',6:'gateCello D4:2 A3:2 F#3:2 A3:2',7:'gateBow -:4 B4 A4 F#4 D#4'});
    // VI. Falling bass, an upward canon, then the violin takes the old coda.
    eight(light,'torrent','gateBow gateReed',[1,.99,.94,.92,.99,.97,1,.98],
      'Em D C B EmG DsF Em B',
      'E4 B4 G4 B4 E5:2 B4 E5 | D5 A4 F#4 A4 D5:2 A4 D5 | C5 G4 E4 G4 C5:2 B4 G4 | F#4:2 B3 D#4 F#4 A4 B4:2 | '+
      'G4:3 B4 E5 B4 G4 E4 | F#4:3 A4 D5 A4 F#4 D4 | E4 G4 B4:2 E5:2 D5 B4 | D#5:3 B4 F#4:2 -:2',
      {0:'gateHorn E3:2 B3:2 E4:3 -',1:'gateHorn D3:2 A3:2 D4:3 -',2:'gateHorn C3:2 G3:2 C4:3 -',3:'gateHorn B3:4 -:2 D#4 F#4',
       4:'gateBow -:3 E4 G4:2 B4:2',5:'gateBow -:3 D4 F#4:2 A4:2',6:'gateHorn G3:2 B3:2 G4:2 E4:2',7:'gateHorn B3:3 - B3 D#4 F#4 B4'});
    eight(light,'crest','gateBow gateHorn',[1.02,.97,.98,.98,1,.99,.97,.91],
      'Em C D B Em Am D B',
      'E4 G4 B4:2 E5:2 D5 B4 | C5:2 G4 E4 G4:2 A4 C5 | D5:2 F#5 E5 D5:2 C5 A4 | B4:3 A4 F#4 D#4 B3:2 | '+
      'E4:2 F#4 G4 B4 E5:3 | D5 C5 A4 C5 D5 E5:2 G5 | F#5:2 E5 D5 C5:2 B4 A4 | B4:2 A4 F#4 D#4:2 -:2',
      {0:'gateHorn -:2 G4:2 B4:2 -:2',1:'gateHorn E4:2 -:2 C4:2 E4 G4',2:'gateHorn A4:2 D5 C5 A4:2 F#4 D4',
       3:'gateReed -:4 D#5 B4 A4 F#4',4:'gateBow G3:2 B3:2 G4:2 B4:2',5:'gateBow A4:2 E4:2 A4:2 C5:2',
       6:'gateBow D5:2 C5 A4 F#4:2 D4:2',7:'harp -:4 F#3 B3 D#4 F#4'});
    // VII. Quiet prayer. A line of seven bell strikes over the first seven bars.
    eight(light,'prayer','flute',[.75,.72,.71,.72,.73,.77,.82,.88],
      'Em Am D Em G Am D B',
      'B4:4 A4:2 G4:2 | E4:3 G4 A4:2 C5:2 | D5:2 C5 B4 A4:2 F#4:2 | G4:4 E4:2 -:2 | '+
      'E4:3 G4 B4:2 D5:2 | C5:2 B4 A4 E4:2 G4:2 | F#4:2 G4 A4 C5:2 B4 A4 | F#4:3 D#4 B3:2 - B3',
      {1:'gateCello -:4 C4:2 A3:2',3:'gateCello -:4 B3 G3 E3 B3',
       5:'gateCello A3:2 -:2 C4:2 A3:2',6:'gateCello D3 A3 D4:2 A3:2 F#3 A3',7:'gateBow -:4 D#4 F#4 A4 B4'});
    eight(light,'climb','gateHorn gateBow',[.91,.9,.91,.96,.97,1,1,1.04],
      'Em C Am B Em D C B',
      'E4 B4 E5:3 D5 B4:2 | C5:3 B4 G4:2 E4 G4 | A4:2 C5 E5 D5:2 C5 A4 | B4:3 - F#4 B4 D#5 B4 | '+
      'E5:2 B4 E5 G5:2 F#5 E5 | F#5:3 E5 D5:2 A4 B4 | C5:2 E5 D5 C5:2 G4 E4 | F#4 B4 D#5:2 B4:2 -:2',
      {0:'gateCello E3:2 B3:2 G3:2 E3:2',1:'gateCello G3:2 -:2 C4:2 G3 E3',2:'gateReed -:4 E4:2 A4:2',
       3:'gateReed -:4 D#4 F#4 B4 F#4',4:'gateHorn G4:2 -:2 B4:2 A4 G4',5:'gateHorn A4:2 F#4 D4 F#4:2 D4:2',
       6:'gateHorn G4:2 C5 B4 G4:2 E4 C4',7:'gateHorn D#4 F#4 B4:2 F#4:2 -:2'});
    // VIII. Return. Low subject and high answer exchange places.
    eight(light,'crown','gateBow gateHorn',[1.06,1,1,1.02,1.05,1,1.02,1],
      'Em C D B Em Am D B',
      'E4:2 G4 A4 B4:2 D5 B4 | C5:3 B4 G4:2 E4 D4 | F#4 A4 D5:2 F#5 E5 D5 A4 | B4:2 D#5 F#5:2 E5 D#5 B4 | '+
      'E5:2 G5 F#5 E5:2 B4 G4 | A4 C5 E5:2 G5 E5 D5 C5 | D5:2 A4 D5 F#5:2 E5 D5 | B4:2 A4 F#4 D#4:3 B3',
      {0:'gateHorn B3:4 G4:2 F#4 G4',1:'gateHorn E4:3 D4 C4:2 -:2',2:'gateHorn D4:2 F#4:2 A4:2 F#4 D4',
       3:'gateHorn F#4:2 B4 D#5:2 B4 F#4 D#4',4:'gateBow B4:2 E5 D5 B4:2 G4 E4',5:'gateBow E4 A4 C5:2 E5 C5 B4 A4',
       6:'gateBow A4:2 F#4 A4 D5:2 C5 A4',7:'gateBow -:4 F#4 A4 B4 D#5'});
    eight(light,'turn','gateReed gateHorn',[1,.96,.99,.94,1,1,.97,.98],
      'C D Bm Em Am EmB B B',
      'E5:4 D5:2 C5:2 | D5:3 E5 F#5:2 A4:2 | B4:2 F#4 B4 D5:2 A4 B4 | G4:3 B4 E5:2 D5 B4 | '+
      'C5:2 B4 A4 E4:2 A4 C5 | B4 G4 E4 G4 B4:2 E5:2 | D#5:2 F#5 E5 D#5:2 B4 A4 | F#4:3 D#4 B3:2 -:2',
      {0:'gateBow G4:2 E4 G4 B4:2 G4:2',1:'gateBow A4:3 G4 A4:2 F#4:2',2:'gateCello D4:4 F#3:2 B3:2',
       3:'gateCello -:4 E3 G3 B3 E4',4:'gateBow A4:2 G4 E4 C4:2 E4 A4',5:'gateBow G4 E4 B3 E4 G4:2 B4:2',
       6:'gateBow F#4:2 B4 A4 F#4:2 D#4 B3',7:'gateReed -:4 F#4 A4 B4 D#5'});

    // Hand-played accents. Durations below will always stop within the bar.
    function orchestrate(row,n,rows,isLast){
      const {style,voice,level,chord,notes,reply,echo,i}=row;
      const [r,f,a,b,c,d]=chords[chord];
      const other=rows[(n+1)%rows.length];
      const out=[];
      const fz=style==='crown'||style==='crest', thin=style==='wind'||style==='prayer',
            climb=style==='climb',playoff=style==='duel',dramatic=style==='oath',
            rim=style==='torrent'||style==='forge',turn=style==='turn',
            cut=(n===47||n===31);
      const note=(v,p,s,t,g)=>{
        if(s>=8||t<=0||g<=0)return;
        const stop=cut?6.28:7.99;
        if(s>=stop)return;
        out.push({voice:v,pitch:p,step:s,duration:Math.min(t,stop-s),gain:g*level*.814});
      };
      const hit=(instrument,s,v)=>note(instrument,0,s,.34,v);
      const active=(at,len)=>notes.filter(q=>q.pitch&&q.position<at+len-.02&&q.position+q.duration>at+.02);
      // Avoid a held top voice sitting a semitone away from a melodic arrival.
      function cushion(v,p,s,t,g){
        for(const q of active(s,t)){
          const dt=Math.abs(p-q.pitch),pc=dt%12;
          if((pc===1||pc===11)&&q.duration>=1.49) {
            if(q.position-s>.84)t=Math.min(t,q.position-s-.15);else return;
          } else if(dt<2){g*=.57}
        }
        note(v,p,s,t,g);
      }
      // Woodwind highs ease back. Bows are lightly articulated at eighth-note speed.
      const levelMap={gateBow:.145,gateHorn:.162,gateReed:.156,flute:.173,gateCello:.166,harp:.124};
      for(const q of notes){
        const {pitch:p,position:s,duration:t}=q;
        if(!p)continue;
        const att=(s===0?1.08:s===4?1.035:s%2===1?.936:.98)*(p>=78?.87:p>=74?.95:1);
        const l=(t>=2?.947:.815)*t;
        note(voice,p,s,l,levelMap[voice]*att);
        if((fz||dramatic||style==='call') && t>=2 && p>=67)
          note('strings',p-12,s+.035,t*.84,.033);
        if(((i<2&&style==='call')||fz||climb&&i>5)&&s%2===0)
          note('harp',p,s+.008,.84,.037);
      }
      for(const q of echo){
        if(!q.pitch)continue;
        const vol=reply==='harp'?.073:reply==='gateReed'||reply==='flute'?.066:reply==='gateCello'?.092:.077;
        const dt=q.position+.026,t=q.duration*.86;
        const clash=active(dt,t).some(k=>[1,11].includes(Math.abs(k.pitch-q.pitch)%12));
        if(!clash)note(reply,q.pitch,dt,t,vol*(q.pitch>74?.87:1));
      }
      const strong=(i===7||i===3),dark=dramatic||isLast&&style==='prayer';
      const bed=thin?.052:playoff?.024:fz?.045:.037;
      cushion(dark?'choir':'strings',b,.04,7.47,bed);
      if(!playoff||!(i%2))cushion('strings',c,.065,7.3,bed*.92);
      if(dramatic||thin||fz||n===0||n===63)cushion(dark?'strings':'choir',a,.02,7.57,bed*.84);
      if(dark||thin||n===63)note('drone',r+(r<33?12:0),0,7.46,.04);
      // The low basset line moves in contrary motion under the long melodies.
      const oct=r+12;
      const pick=other.chord!==chord&&Math.abs(chords[other.chord][0]-r)<=5?oct:f;
      const bass=thin&&i<6?[[0,r,3.6,1],[4,f,1.8,.74],[6,oct,1.5,.61]]:
        dramatic||climb&&i<3?[[0,r,2.5,1],[3,oct,.75,.62],[4,f,1.54,.8],[6,r,1.52,.91]]:
        playoff?[[0,r,1.29,1],[1.5,f,.39,.71],[2,oct,1.37,.8],[4,r,1.46,.91],[6,f,1.4,.79]]:
        rim?[[0,r,1.55,1],[2,oct,.75,.74],[3,r,.82,.67],[4,f,1.33,.85],[5.5,oct,.4,.55],[6,r,.81,.88],[7,f,.74,.64]]:
        turn&&i===7?[[0,r,2.56,1],[3,f,.68,.71],[4,oct,1.4,.94],[6,f,1.47,.75]]:
        (i%2===0&& !fz)?[[0,r,1.72,1],[2,f,.8,.66],[3,oct,1.69,.88],[5,f,.76,.68],[6,r,1.62,.85]]:
        [[0,r,1.32,1],[1.5,oct,.41,.59],[2,f,.86,.72],[3,r,.73,.68],[4,oct,1.4,.87],[6,f,.76,.78],[7,pick,.76,.71]];
      for(const [s,p,t,g] of bass){
        const strength=thin?.93:1;
        note('bass',p,s,t,.165*g*strength);
        if((s===0||s===4||s===6||fz)&&voice!=='gateCello')
          note('gateLow',p<39?p+12:p,s+.01,t*.86,.047*g*strength);
      }
      // Two interlocking accompaniment gestures. The melody owns the upper register.
      const vol=thin?.099:playoff?.057:.067;
      if(thin){
        const roll=i%2===0?[a,c,d,b+12,c,d,b+12,d]:[a,b,c,d,c,b,d,c];
        const rests=(style==='prayer'? [2,6] :[3,7]);
        roll.forEach((p,k)=>{if(!rests.includes(k))cushion('harp',p,k+(k%2?.024:0),1.65,vol*(k%2?.74:.89))});
        if(style==='prayer'&&i!==7)
          note('bell',['E5','E5','D5','B4','G5','E5','A5'].map(midi)[i],.017,2.38,.044);
      }else if(dramatic){
        for(const [s,p] of [[0,a],[.5,c],[1,d],[3,b],[4,c],[6,a],[7,c]])
          cushion('harp',p,s+.03,1.23,vol*(s%2===1?.84:1));
        if(i===0||i===4)note('bell',i?midi('E5'):midi('B4'),.01,2.23,.049);
      }else if(playoff){
        for(const s of [1,3,5,7])cushion('guitar',s===3||s===7?d:c,s+.026,.75,.068);
        for(const s of [2,6])cushion('gatePluck',b,s+.022,.69,.081);
      }else{
        const line=i%2 ?[a,c,b,d,c,b,d,c]:[a,b,c,a,d,c,b,c];
        for(let k=0;k<8;k++){
          if((!fz&&!rim&&k%4===0)||(climb&&i<3&&k%2===0))continue;
          const p=line[k];
          cushion(k%2?'gatePluck':'guitar',p,k+(k%2?.019:.006),k%2?.73:1.02,
            vol*(k%2?.97:.78));
        }
        if(rim||fz||climb&&i>=4||turn&&i<4){
          for(const s of fz?[0,3,4.5,6]:[0,3,6])
            cushion('gateLow',s===3?b:a,s+.015,.59,.056);
        }
        if(i%4===1||i%4===3)for(const [s,p] of [[5,a],[5.5,b],[6,c],[7,d]])
          cushion('harp',p,s+.015,1.08,.051);
      }
      // Pulse and fills. Only a single beat is allowed to fall away at the two turns.
      if((n===0||n===48||n===24||n===8||n===40)&&!thin)hit('cymbal',0,n===48?.082:.056);
      if(n===0||n===48)hit('taiko',0,.143);
      if(thin&&i<6){
        if(i%2===0)hit('bodhran',0,.103);
        if(i>=2)hit('bodhranTap',6,.047);
        if(i>=4)hit('bodhran',3,.079);
        return out;
      }
      const w=thin?.64:climb&&i<3?.77:fz?1.04:dramatic?.89:1;
      const down=dramatic?[0,3,6]:playoff?[0,1.5,4]:rim&&i%2===0?[0,3,4,6.5]:
        fz?[0,1.5,3,4,5.5]:turn&&i===7?[0,3,4]:i%2?[0,3.5,4,7]:[0,3,6];
      for(const s of down){
        const g=(s===0?1:s===4?.92:s%1?.53:.73)*w;
        hit('bodhran',s,.14*g);
        if(s===0||s===4)hit('kick',s,.076*g);
      }
      if(dramatic||isLast&&rim||climb&&i>=4){
        hit('taiko',3,.107*w);if(!strong)hit('taiko',6,.112*w);
      }
      for(const s of dramatic||turn&&i===7?[4]:[2,6]){
        hit('bodhranTap',s,.084*w);
        if(!playoff||i%2)hit('snare',s,(isLast?.061:.053)*w);
      }
      const shift=dramatic||climb&&i<3||playoff;
      for(let s=shift?1:0;s<8;s+=shift?2:1)
        hit('shaker',s+.015,(s%2?.022:.013)*w);
      if(i%4===1)hit('bodhranTap',5.5,.042*w);
      if(strong){
        if(cut){
          for(const s of [4,4.5,5,5.5,6])hit('bodhranTap',s,(s%1?.063:.088)*w);
          hit('taiko',6,.143*w);
        }else if(i===7){
          for(const s of [5.5,6.5,7,7.5])hit('bodhranTap',s,(s%1?.057:.083)*w);
          hit('snare',7,.054*w);hit('bodhran',7.5,.073*w);
        }else{
          hit('bodhranTap',6.5,.049*w);hit('bodhran',7,.085*w);
        }
      }
      return out;
    }
    function make(rows,title,bpm,wet,isLast){
      if(rows.length!==64)throw Error('Missing phrase');
      const sections=[];
      rows.forEach((row,num)=>{
        if(num%8===0)sections.push({bars:8,arrangement:row.style,energy:1});
        row.events=orchestrate(row,num,rows,isLast);
      });
      return {title,bpm,beats:8,echo:45/bpm,wet,sections,scoreBar(n){
        n=((n%rows.length)+rows.length)%rows.length;
        const row=rows[n];
        return {events:row.events,energy:row.level,section:Math.floor(n/8),index:n%8};
      }};
    }
    return {fiveGates:make(gate,'五つの門、ひとつの灯',150,.181,false),
      sevenLights:make(light,'七つの灯、逆流を越えて',160,.207,true)};
  })();

  const MUSIC = {
    fiveGates: GATE_SCORES.fiveGates,
    sevenLights: GATE_SCORES.sevenLights,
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
    if (id === 'sevenLights' || id === 'fiveGates') return track.scoreBar(bar);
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
    // New colours used only by the two final dungeon themes.
    gateHorn:{harmonics:[1,.49,.285,.155,.08,.076,.04,.025,.012],attack:.025,release:.124,cutoff:3020,pan:-.052,vibrato:2.25,chorus:3},
    gateBow:{harmonics:[1,.5,.365,.22,.17,.115,.064,.055,.035,.02],attack:.034,release:.115,cutoff:3040,pan:.096,vibrato:5,chorus:5},
    gateReed:{harmonics:[1,.206,.365,.12,.095,.04,.036,.028],attack:.024,release:.146,cutoff:3190,pan:-.133,vibrato:5,breath:.015},
    gateCello:{harmonics:[1,.524,.36,.29,.135,.104,.07,.058,.043,.03,.02],attack:.026,release:.126,cutoff:2280,pan:.087,vibrato:4,chorus:4},
    gateLow:{harmonics:[1,.56,.34,.24,.16,.093,.08,.06,.037],attack:.016,release:.09,cutoff:1530,pan:-.113},
    gatePluck:{harmonics:[1,.45,.24,.23,.123,.08,.052,.034,.019],attack:.006,release:.112,cutoff:3050,pan:.31,pluck:true},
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

    function tick(offset = 0) {
      timer = null;
      const clip = active;
      if (!clip || clip.context.state !== 'running') return;
      const track = MUSIC[clip.id];
      const stepTime = 30 / track.bpm;
      const now = clip.context.currentTime;
      if (clip.next < now - .12) clip.next = now + .035;
      while (clip.next < now + .23) {
        const {events} = scoreBar(clip.id, clip.bar);
        // On a montage seek, skip notes already past in this first bar.
        for (const event of events) {
          const delay = event.step * stepTime - offset;
          if (!offset || delay >= -.005) clip.synth.play(event, clip.next + delay, stepTime);
        }
        clip.precedingBar = clip.lastBar;
        clip.lastBar = clip.bar;
        clip.lastStarted = clip.next - offset;
        clip.bar = (clip.bar + 1) % track.bars;
        clip.next = clip.lastStarted + track.beats * stepTime;
        offset = 0;
      }
      timer = setTimeout(tick, 85);
    }

    function play(id, channel, {restart = false, startAt} = {}) {
      if (!Object.hasOwn(MUSIC, id) || !channel?.output || channel.context?.state !== 'running') return false;
      const {context, output} = channel;
      if (!restart && startAt == null && active?.id === id && active.context === context && active.output === output) {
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
        const duration = tracks[id].seconds / tracks[id].bars;
        const bar = startAt == null ? (restart ? 0 : positions.get(id) ?? 0) : Math.floor(startAt / duration) % tracks[id].bars;
        const synth = new MusicSynth(context, gain, MUSIC[id]);
        active = {id, context, output, gain, compressor, synth, started, bar, lastBar: bar,
          precedingBar: bar, lastStarted: started, next: started + .055};
        tick(startAt == null ? 0 : startAt % duration);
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
