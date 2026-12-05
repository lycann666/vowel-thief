// Boots Vowel Thief: a fresh game, or one staged scene when the page is
// opened with ?shot=howto|play|end (the screenshots the maker takes).
import { newGame } from './game.js';
import { attachInput } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const game = shot ? stageShot(shot) : newGame();

attachInput(game);
render(game);
