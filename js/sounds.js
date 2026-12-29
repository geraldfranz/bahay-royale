// Recordings that take over from the sounds made in js/sound.js. Empty: nothing is requested. Put the files in sounds/, mono mp3, and only list files that are there.
// name: { f: ['a.mp3', 'b.mp3'], v: loudness (1), p: random pitch, + or - (.05), at: seconds to wait (0), mix: how much of the made sound to keep under it (0) }
// f holds takes of one sound: one is picked each time, never the same twice in a row. A list of such entries plays them together, for a sound with several parts:
//   step: { f: ['step1.mp3', 'step2.mp3', 'step3.mp3', 'step4.mp3'], p: .06 },
//   reload: [{ f: ['magout.mp3'], at: .1 }, { f: ['magin.mp3'], at: .75 }],
export const SOUNDS = {
  // Muning: real cats, see sounds/CREDITS.md
  purr: { f: ['purr1.mp3', 'purr2.mp3', 'purr3.mp3', 'purr4.mp3'], v: .24, p: .03 },
  catwake: { f: ['mrr.mp3'], v: .42, p: .05 },
  mrrow: { f: ['meow1.mp3', 'meow2.mp3'], v: .5, p: .05 },
  catleave: { f: ['meow1.mp3', 'meow3.mp3'], v: .55, p: .05 },
  catyowl: { f: ['yowl.mp3'], v: .8, p: .05 },
  catyelp: { f: ['yelp.mp3'], v: .7, p: .08 },
  // Lola's lines stay silent until there are recordings: 'lola-kalat': { f: ['lola-kalat.mp3'], p: .02 }, and so on for the names in js/sound.js
};
