// Draws the game into the page's DOM: title, round in progress, round end
// and game over. One clear job: turn state into HTML, never decide rules.
import { ROUNDS_PER_GAME, STEAL_EVERY_SECONDS } from './game.js';
import { isVowel } from './words.js';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

/** Escape text before it goes into the page. */
function esc(text) {
  return String(text).replace(/[&<>"']/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function livesHearts(lives) {
  return '♥'.repeat(lives) + '<span class="lost">♥</span>'.repeat(3 - lives);
}

function header(game) {
  return `<header class="topbar">
    <div class="brand">🕵️ VOWEL THIEF</div>
    <div class="stats">
      <span>Round <b>${Math.min(game.roundIndex + 1, ROUNDS_PER_GAME)} / ${ROUNDS_PER_GAME}</b></span>
      <span>Score <b>${game.score}</b></span>
      <span>Lives <b class="hearts">${livesHearts(game.lives)}</b></span>
    </div>
  </header>`;
}

function wordSlots(round) {
  return `<div class="slots" aria-label="word pattern">${round.word.split('').map((ch, i) => {
    if (round.stolen[i]) return '<span class="slot stolen" title="stolen vowel">✕</span>';
    if (round.revealed[i]) return `<span class="slot shown">${ch}</span>`;
    return '<span class="slot hidden">·</span>';
  }).join('')}</div>`;
}

function thiefMeter(round) {
  const stolenCount = round.word.split('').filter((ch, i) => round.stolen[i]).length;
  const vowelCount = round.word.split('').filter(isVowel).length;
  const stolenMarks = '◆'.repeat(stolenCount) + '◇'.repeat(Math.max(0, vowelCount - stolenCount));
  const pct = Math.round((round.secondsToSteal / STEAL_EVERY_SECONDS) * 100);
  return `<div class="thief">
    <div class="thief-line"><span class="thief-label">THE THIEF STEALS A VOWEL IN</span><span class="thief-clock">${round.secondsToSteal}s</span></div>
    <div class="thief-bar"><div class="thief-fill" style="width:${pct}%"></div></div>
    <div class="thief-stolen">Vowels stolen: <span class="stolen-marks">${stolenMarks}</span> (${stolenCount}/${vowelCount})</div>
  </div>`;
}

function letterBoard(round) {
  return `<div class="letters">${LETTERS.map((letter) => {
    let cls = 'key';
    if (round.guessedLetters.has(letter)) cls += round.wrongLetters.has(letter) ? ' wrong' : ' right';
    if (isVowel(letter)) cls += ' vowel-key';
    return `<button type="button" class="${cls}" data-letter="${letter}">${letter}</button>`;
  }).join('')}</div>
  <p class="hint">Vowel keys are gold — the thief wants them too.</p>`;
}

function titleScreen(game) {
  return `${header(game)}
  <main class="panel title-panel">
    <p class="kicker">A WORD GAME IN 5 ROUNDS</p>
    <h1>VOWEL<br>THIEF</h1>
    <p class="tagline">A masked thief is stealing the vowels out of every word. Guess the word from its consonants and clue — before all its vowels are gone.</p>
    <div class="howto">
      <h2>HOW TO PLAY</h2>
      <ol>
        <li><b>Read the clue</b> and look at the word's consonants. Hidden letters are dots; stolen vowels are ✕.</li>
        <li><b>Guess letters</b> — click a letter or type on your keyboard. A right letter is revealed; a wrong one is marked.</li>
        <li><b>Beat the thief:</b> every ${STEAL_EVERY_SECONDS} seconds he steals one unrevealed vowel, forever. When the last vowel is gone, the round is lost.</li>
        <li><b>Type the whole word</b> and press Enter (or Guess Word) to save it. A wrong word costs 1 life — you have ${game.lives}.</li>
        <li><b>Score:</b> 100 points per saved word, +25 for every vowel still safe, +2 for each second left on the thief's clock.</li>
      </ol>
      <h2>CONTROLS</h2>
      <p><b>Keyboard:</b> A–Z guess a letter · type the word in the box · Enter guesses the word · Enter again for the next round.<br>
      <b>Mouse:</b> click letter buttons, the Guess Word button, and Next Round.</p>
      <h2>THE TWIST</h2>
      <p>Most word games hide letters and wait. Here the word <i>rots</i>: every vowel you leave unguessed is one the thief will take. Speed is the game — dawdle and you are left guessing from consonants alone.</p>
    </div>
    <button type="button" class="big-btn" id="start-btn">START ROUND 1 — CATCH THE THIEF</button>
    <p class="best">Best score this visit: <b>${game.score}</b> · 5 rounds · 3 lives</p>
  </main>`;
}

function playScreen(game) {
  const round = game.round;
  return `${header(game)}
  <main class="panel">
    <p class="clue"><span class="clue-label">CLUE</span> ${esc(round.clue)}</p>
    ${wordSlots(round)}
    ${thiefMeter(round)}
    <p class="message ${round.messageTone}" role="status">${esc(round.message)}</p>
    ${letterBoard(round)}
    <form class="word-guess" id="word-form">
      <label for="word-input">Guess the whole word:</label>
      <input id="word-input" type="text" autocomplete="off" autocapitalize="characters"
        spellcheck="false" maxlength="12" placeholder="TYPE THE WORD" value="${esc(round.wordGuess)}">
      <button type="submit" class="big-btn small">GUESS WORD</button>
    </form>
    <p class="hint">Wrong word guess costs 1 life. Letters are free — guess boldly.</p>
  </main>`;
}

function roundEndScreen(game) {
  const last = game.lastRound;
  const isLast = game.roundIndex + 1 >= ROUNDS_PER_GAME;
  const rows = last.breakdown.map((row) => (
    `<div class="score-row"><span>${esc(row.label)}</span><b>+${row.value}</b></div>`)).join('');
  return `${header(game)}
  <main class="panel end-panel">
    <h1 class="${last.won ? 'good' : 'bad'}">${last.won ? 'WORD SAVED!' : 'THE THIEF ESCAPED!'}</h1>
    <p class="big-word">${esc(last.word)}</p>
    <p class="clue">${esc(last.clue)}</p>
    <p class="message info">${esc(last.reason)}</p>
    ${last.won ? `<div class="score-box">${rows}<div class="score-row total"><span>Round points</span><b>+${last.points}</b></div></div>` : ''}
    <p class="total-score">Total score: <b>${game.score}</b> · Words saved: <b>${game.roundsWon} / ${ROUNDS_PER_GAME}</b></p>
    <button type="button" class="big-btn" id="next-btn">${isLast ? 'SEE FINAL SCORE' : `NEXT ROUND — ROUND ${game.roundIndex + 2}`}</button>
  </main>`;
}

function gameOverScreen(game) {
  const verdict = game.roundsWon >= 4 ? 'Master Word-Saver!'
    : game.roundsWon >= 2 ? 'A fine catch — the thief got away a few times.'
    : 'The thief got the better of you this time.';
  return `${header(game)}
  <main class="panel end-panel">
    <p class="kicker">GAME OVER</p>
    <h1>${game.roundsWon >= 4 ? '🏆' : '🕵️'} ${esc(verdict)}</h1>
    <p class="final-score">${game.score}</p>
    <p class="total-score">Words saved: <b>${game.roundsWon} / ${ROUNDS_PER_GAME}</b> · Lives left: <b>${game.lives}</b></p>
    <p class="hint">The thief steals a vowel every ${STEAL_EVERY_SECONDS} seconds. Save the vowels early — guess the word fast — and the points follow.</p>
    <button type="button" class="big-btn" id="again-btn">PLAY AGAIN</button>
  </main>`;
}

/** Render the whole game state into #app. */
export function render(game) {
  const app = document.getElementById('app');
  if (game.screen === 'title') app.innerHTML = titleScreen(game);
  else if (game.screen === 'play') app.innerHTML = playScreen(game);
  else if (game.screen === 'roundEnd') app.innerHTML = roundEndScreen(game);
  else app.innerHTML = gameOverScreen(game);
  const status = document.getElementById('status');
  if (status) {
    status.textContent = game.screen === 'play' && game.round
      ? `${game.round.clue} ${game.round.message}`
      : `Vowel Thief, score ${game.score}`;
  }
}
