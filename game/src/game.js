// The rules of Vowel Thief: rounds, the thief's timer, guesses and scoring.
// One clear job: hold the state and decide what each move does. It knows
// nothing about the DOM; render.js draws whatever this returns.
import { isVowel, pickRoundWords, makeRandom } from './words.js';

export const ROUNDS_PER_GAME = 5;
export const STEAL_EVERY_SECONDS = 10;
export const START_LIVES = 3;
export const ROUND_WIN_BASE = 100;
export const SAFE_VOWEL_BONUS = 25;
export const TIME_BONUS_PER_SECOND = 2;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_ROUND_END = 'roundEnd';
export const SCREEN_GAME_OVER = 'gameOver';

/** A fresh game: five rounds drawn from the word list. */
export function newGame(seed) {
  const random = makeRandom(seed ?? Math.floor(Math.random() * 2147483647));
  const rounds = pickRoundWords(ROUNDS_PER_GAME, random);
  return {
    screen: SCREEN_TITLE,
    rounds,
    roundIndex: 0,
    score: 0,
    lives: START_LIVES,
    roundsWon: 0,
    round: null,
    lastRound: null,
  };
}

/** Start (or restart) the round at `game.roundIndex`. */
export function startRound(game) {
  const entry = game.rounds[game.roundIndex];
  const letters = entry.word.split('');
  game.round = {
    word: entry.word,
    clue: entry.clue,
    // Every letter starts hidden; a guessed letter is revealed, a stolen
    // vowel is locked away and can never be revealed again.
    revealed: letters.map(() => false),
    stolen: letters.map(() => false),
    guessedLetters: new Set(),
    wrongLetters: new Set(),
    secondsToSteal: STEAL_EVERY_SECONDS,
    secondsPlayed: 0,
    message: 'Guess a letter, or type the whole word!',
    messageTone: 'info',
    wordGuess: '',
  };
  game.screen = SCREEN_PLAY;
  return game.round;
}

/** The vowel slots of the current round that the thief has not taken yet. */
function stealableVowelIndexes(round) {
  const found = [];
  for (let i = 0; i < round.word.length; i += 1) {
    if (isVowel(round.word[i]) && !round.revealed[i] && !round.stolen[i]) found.push(i);
  }
  return found;
}

/** One second of the thief's clock. Returns 'stolen' | 'roundLost' | null. */
export function tick(game) {
  const round = game.round;
  if (!round || game.screen !== SCREEN_PLAY) return null;
  round.secondsPlayed += 1;
  round.secondsToSteal -= 1;
  if (round.secondsToSteal > 0) return null;
  const stealable = stealableVowelIndexes(round);
  if (stealable.length === 0) return null;
  const index = stealable[0];
  round.stolen[index] = true;
  round.message = `The thief stole the ${round.word[index]}!`;
  round.messageTone = 'bad';
  if (stealableVowelIndexes(round).length === 0) {
    endRound(game, false, 'The thief stole every vowel — the word escaped!');
    return 'roundLost';
  }
  round.secondsToSteal = STEAL_EVERY_SECONDS;
  return 'stolen';
}

/**
 * Guess one letter. Returns 'correct' | 'wrong' | 'already' | 'roundWon' | null
 * (null when the game is not in a round that takes guesses).
 */
export function guessLetter(game, rawLetter) {
  const round = game.round;
  if (!round || game.screen !== SCREEN_PLAY) return null;
  const letter = String(rawLetter).toUpperCase();
  if (!/^[A-Z]$/.test(letter)) return null;
  if (round.guessedLetters.has(letter)) {
    round.message = `${letter} was already tried.`;
    round.messageTone = 'info';
    return 'already';
  }
  round.guessedLetters.add(letter);
  let hit = false;
  for (let i = 0; i < round.word.length; i += 1) {
    if (round.word[i] === letter && !round.stolen[i]) {
      round.revealed[i] = true;
      hit = true;
    }
  }
  if (hit) {
    round.message = `Nice! ${letter} is in the word.`;
    round.messageTone = 'good';
    if (round.word.split('').every((ch, i) => round.revealed[i] || round.stolen[i])) {
      endRound(game, true, 'Every letter uncovered — word saved!');
      return 'roundWon';
    }
    return 'correct';
  }
  round.wrongLetters.add(letter);
  round.message = `Nope — no ${letter} in this word.`;
  round.messageTone = 'bad';
  return 'wrong';
}

/**
 * Guess the whole word. Returns 'correct' | 'wrong' | 'gameOver' | null.
 * A wrong word costs one life; the last life ends the game at once.
 */
export function guessWord(game, rawWord) {
  const round = game.round;
  if (!round || game.screen !== SCREEN_PLAY) return null;
  const guess = String(rawWord).toUpperCase().replace(/[^A-Z]/g, '');
  if (guess.length === 0) return null;
  if (guess === round.word) {
    endRound(game, true, `That's it — ${round.word}!`);
    return 'correct';
  }
  game.lives -= 1;
  round.wordGuess = '';
  if (game.lives <= 0) {
    game.lastRound = {
      word: round.word,
      clue: round.clue,
      won: false,
      reason: `Wrong guess — "${guess}" is not the word. Out of lives!`,
      points: 0,
      breakdown: [],
    };
    game.round = null;
    game.screen = SCREEN_GAME_OVER;
    return 'gameOver';
  }
  round.message = `"${guess}" is not the word — one life lost!`;
  round.messageTone = 'bad';
  return 'wrong';
}

/** Score a won round: base + bonus per vowel still safe + time bonus. */
function scoreRound(round) {
  const safeVowels = round.word.split('').filter(
    (ch, i) => isVowel(ch) && !round.stolen[i],
  ).length;
  const timeBonus = round.secondsToSteal * TIME_BONUS_PER_SECOND;
  const points = ROUND_WIN_BASE + safeVowels * SAFE_VOWEL_BONUS + timeBonus;
  return {
    points,
    breakdown: [
      { label: 'Word saved', value: ROUND_WIN_BASE },
      { label: `${safeVowels} vowel${safeVowels === 1 ? '' : 's'} kept safe`, value: safeVowels * SAFE_VOWEL_BONUS },
      { label: `Speed bonus (${round.secondsToSteal}s left on the clock)`, value: timeBonus },
    ],
  };
}

/** Close the current round and move the game to the round-end screen. */
function endRound(game, won, reason) {
  const round = game.round;
  const scored = won ? scoreRound(round) : { points: 0, breakdown: [] };
  game.score += scored.points;
  if (won) game.roundsWon += 1;
  game.lastRound = {
    word: round.word,
    clue: round.clue,
    won,
    reason,
    points: scored.points,
    breakdown: scored.breakdown,
  };
  game.round = null;
  game.screen = SCREEN_ROUND_END;
}

/** Move on: next round, or the game-over screen after the last one. */
export function nextRound(game) {
  if (game.screen !== SCREEN_ROUND_END) return;
  game.roundIndex += 1;
  if (game.roundIndex >= ROUNDS_PER_GAME) {
    game.screen = SCREEN_GAME_OVER;
    return;
  }
  startRound(game);
}

/** Start a brand-new game, keeping the same round words. */
export function playAgain(game) {
  const fresh = newGame(1);
  fresh.rounds = game.rounds;
  fresh.screen = SCREEN_TITLE;
  return fresh;
}
