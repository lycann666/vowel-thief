// Wires keyboard, mouse and the thief's one-second clock to the game.
// One clear job: listen, call the rules, and re-render. No rules live here.
import { guessLetter, guessWord, nextRound, playAgain, startRound, tick } from './game.js';
import { render } from './render.js';

let clock = null;

/** Start the thief's clock: one tick a second while a round is in play. */
export function startClock(game) {
  stopClock();
  clock = setInterval(() => {
    if (game.screen !== 'play') return;
    tick(game);
    render(game);
  }, 1000);
}

export function stopClock() {
  if (clock !== null) {
    clearInterval(clock);
    clock = null;
  }
}

/** Attach all input handlers once; `game` is mutated in place. */
export function attachInput(game) {
  const app = document.getElementById('app');

  // Mouse: every button in the game is one delegated click handler.
  app.addEventListener('click', (event) => {
    const target = event.target.closest('button');
    if (!target) return;
    if (target.id === 'start-btn') {
      startRound(game);
      startClock(game);
    } else if (target.id === 'next-btn') {
      nextRound(game);
    } else if (target.id === 'again-btn') {
      const fresh = playAgain(game);
      Object.keys(game).forEach((key) => delete game[key]);
      Object.assign(game, fresh);
    } else if (target.dataset.letter) {
      guessLetter(game, target.dataset.letter);
    }
    render(game);
  });

  // Mouse: the word-guess form.
  app.addEventListener('submit', (event) => {
    event.preventDefault();
    const input = document.getElementById('word-input');
    if (!input) return;
    guessWord(game, input.value);
    render(game);
  });

  // Keep the typed word in state so a re-render never eats it.
  app.addEventListener('input', (event) => {
    if (event.target.id === 'word-input' && game.round) {
      game.round.wordGuess = event.target.value.toUpperCase();
    }
  });

  // Keyboard: letters guess, Enter guesses the word or advances a screen.
  document.addEventListener('keydown', (event) => {
    if (game.screen === 'play') {
      const input = document.getElementById('word-input');
      const typingWord = document.activeElement === input;
      if (/^[a-zA-Z]$/.test(event.key) && !typingWord) {
        guessLetter(game, event.key);
        render(game);
      } else if (event.key === 'Enter' && !typingWord) {
        guessWord(game, game.round ? game.round.wordGuess : '');
        render(game);
      }
      return;
    }
    if (event.key === 'Enter') {
      if (game.screen === 'title') {
        startRound(game);
        startClock(game);
      } else if (game.screen === 'roundEnd') {
        nextRound(game);
      } else if (game.screen === 'gameOver') {
        const fresh = playAgain(game);
        Object.keys(game).forEach((key) => delete game[key]);
        Object.assign(game, fresh);
      }
      render(game);
    }
  });
}
