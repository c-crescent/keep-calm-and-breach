/* Starts the game: the briefing first, and everything that listens for clicks and keys. */
import './style.css';
import { briefing } from './briefing.ts';
import { TITLE } from './dom.ts';
import './input.ts';
import './rain.ts';

document.title = TITLE;
void briefing();
