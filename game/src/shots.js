// The screenshot scenes behind ?shot=howto|play|end. Each one stages a real
// game state with the true rules (no fake pixels): the same seed always
// gives the same frame, so the screenshots are reproducible.
import { guessLetter, guessWord, newGame, startRound, tick } from './game.js';

/**
 * Stage the named scene on a fresh game and return it.
 * - howto: the title screen, rules + controls + twist on show.
 * - play:  round 3 in progress — some letters revealed, one vowel stolen,
 *   a letter just guessed right, the thief's clock running.
 * - end:   a round just won, with its score breakdown.
 * Any other name stages the title screen.
 */
export function stageShot(name) {
  const game = newGame(7);
  if (name === 'play') {
    // Force a juicy round: DRAGON, clue and all.
    game.rounds[2] = { word: 'DRAGON', clue: 'A fire-breathing beast with wings.' };
    game.roundIndex = 2;
    game.score = 245;
    game.lives = 3;
    startRound(game);
    guessLetter(game, 'D');
    guessLetter(game, 'R');
    guessLetter(game, 'G');
    guessLetter(game, 'X');
    // Let the thief steal the first vowel (A) and run the clock down a bit.
    for (let i = 0; i < 10; i += 1) tick(game);
    guessLetter(game, 'O');
    return game;
  }
  if (name === 'end') {
    game.rounds[0] = { word: 'TIGER', clue: 'A striped big cat that hunts at night.' };
    game.roundIndex = 0;
    game.score = 145;
    startRound(game);
    guessLetter(game, 'T');
    guessLetter(game, 'G');
    guessLetter(game, 'R');
    // Three ticks pass, then the player types the whole word.
    for (let i = 0; i < 3; i += 1) tick(game);
    guessWord(game, 'TIGER');
    return game;
  }
  return game;
}
