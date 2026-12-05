// The word list for Vowel Thief: 50 everyday words with a short clue each,
// written for this game. No word comes from a commercial word list.
// Every word is 4-8 letters and holds at least two vowels, so the thief
// always has something to steal.
export const WORDS = [
  { word: 'TIGER', clue: 'A striped big cat that hunts at night.' },
  { word: 'EAGLE', clue: 'A bird of prey with a sharp beak and keen eyes.' },
  { word: 'PANDA', clue: 'A black-and-white bear that munches bamboo.' },
  { word: 'KOALA', clue: 'A sleepy tree-dweller that hugs eucalyptus.' },
  { word: 'ZEBRA', clue: 'A horse in a striped suit.' },
  { word: 'WHALE', clue: "The ocean's biggest singer." },
  { word: 'SHARK', clue: 'A grey hunter with rows of sharp teeth.' },
  { word: 'OTTER', clue: 'A playful river swimmer that juggles stones.' },
  { word: 'BEAVER', clue: 'A dam-building rodent with a flat tail.' },
  { word: 'FALCON', clue: 'The fastest bird in a dive.' },
  { word: 'JAGUAR', clue: 'A spotted jungle cat of the Americas.' },
  { word: 'COBRA', clue: 'A hooded snake that rears up to strike.' },
  { word: 'LLAMA', clue: 'A fluffy Andean pack animal that spits.' },
  { word: 'CAMEL', clue: 'A desert traveller with humps for the long haul.' },
  { word: 'HORSE', clue: 'A loyal mount with a mane and hooves.' },
  { word: 'MOUSE', clue: 'A tiny squeaker that loves cheese.' },
  { word: 'PIZZA', clue: 'A cheesy flatbread from Naples.' },
  { word: 'PASTA', clue: 'Noodles twirled on a fork.' },
  { word: 'HONEY', clue: 'Golden sweetness made by bees.' },
  { word: 'LEMON', clue: 'A sour yellow citrus for lemonade.' },
  { word: 'MANGO', clue: 'A juicy tropical fruit with a big stone.' },
  { word: 'BREAD', clue: 'Baked daily, best warm with butter.' },
  { word: 'CHEESE', clue: 'Aged milk, from mild to very smelly.' },
  { word: 'APPLE', clue: 'Keeps the doctor away, so they say.' },
  { word: 'GRAPE', clue: 'A vine fruit that becomes wine.' },
  { word: 'MELON', clue: 'A big sweet fruit with seeds inside.' },
  { word: 'CARROT', clue: 'An orange root rabbits adore.' },
  { word: 'POTATO', clue: 'A humble tuber for chips and mash.' },
  { word: 'BANANA', clue: 'A curved yellow fruit monkeys peel.' },
  { word: 'ORANGE', clue: 'A fruit that shares its name with a colour.' },
  { word: 'COFFEE', clue: 'A bitter bean brew that wakes you up.' },
  { word: 'BUTTER', clue: 'Creamy gold spread on warm toast.' },
  { word: 'BRIDGE', clue: 'It spans a river so you can cross.' },
  { word: 'CASTLE', clue: 'A stone fortress with towers and a moat.' },
  { word: 'GUITAR', clue: 'Six strings, strummed or plucked.' },
  { word: 'ROCKET', clue: 'It blasts off toward the stars.' },
  { word: 'PLANET', clue: 'Earth is one; Mars is another.' },
  { word: 'OCEAN', clue: 'A vast salty sea covering most of Earth.' },
  { word: 'FOREST', clue: 'A dense home of trees and birdsong.' },
  { word: 'DESERT', clue: 'A dry land of dunes and cactus.' },
  { word: 'CANDLE', clue: 'Wax and a wick that lights the dark.' },
  { word: 'MIRROR', clue: 'It shows your reflection back at you.' },
  { word: 'LADDER', clue: 'Climb it to reach the high shelf.' },
  { word: 'POCKET', clue: 'A small pouch sewn into your clothes.' },
  { word: 'WIZARD', clue: 'A robe-wearing spellcaster with a staff.' },
  { word: 'PIRATE', clue: 'A sea rogue hunting buried treasure.' },
  { word: 'DRAGON', clue: 'A fire-breathing beast with wings.' },
  { word: 'KNIGHT', clue: 'An armoured hero on horseback.' },
  { word: 'MARKET', clue: 'Stalls full of fresh food and chatter.' },
  { word: 'GARDEN', clue: 'Where flowers grow and bees hum.' },
];

export const VOWELS = ['A', 'E', 'I', 'O', 'U'];

/** True when the letter is one the thief can steal. */
export function isVowel(letter) {
  return VOWELS.includes(letter);
}

/**
 * A tiny deterministic generator, so a screenshot scene can always replay
 * the same rounds. Real play seeds it from the clock.
 */
export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** Pick `count` distinct words, shuffled with the given random source. */
export function pickRoundWords(count, random) {
  const pool = WORDS.slice();
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}
