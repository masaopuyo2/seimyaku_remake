// Positions in seconds in the encoded editions. Each song plays its lead-in
// once, then loops over the matching musical phrase in its body.
window.RemasterMusicCatalog = Object.freeze({
  town:      Object.freeze({asset:'01',loopStart:23.730,loopEnd:178.636, gain:.964}),
  deepDungeon: Object.freeze({asset:'08',loopStart:25,loopEnd:173.1823125,gain:1.06}),
  dungeon:   Object.freeze({asset:'02',loopStart: 8.910,loopEnd:189.2555,gain:.982}),
  boss:      Object.freeze({asset:'04',loopStart:33.110,loopEnd:138.5925,gain:1.151}),
  arena:     Object.freeze({asset:'05',loopStart:13.830,loopEnd:104.709, gain:.898}),
  royal:     Object.freeze({asset:'royal-remaster',loopStart:23.941125,loopEnd:146.0316875,gain:1.04}),
  fiveGates: Object.freeze({asset:'five-gates',loopStart:322293/48000,loopEnd:7043200/48000,gain:1.229}),
  sevenLights: Object.freeze({asset:'seven-lights',loopStart:733819/48000,loopEnd:6865509/48000,gain:1.0362}),
  finalBoss: Object.freeze({asset:'06',loopStart:15.490,loopEnd:154.414, gain:1.017}),
  amaterasu: Object.freeze({asset:'07',loopStart:11.970,loopEnd:117.9135,gain:.989})
});
