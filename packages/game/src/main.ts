/* Starts the game: the mission select first, and everything that listens for clicks and keys. */
import './style.css';
import './phone.css';
import { TITLE } from './dom.ts';
import './input.ts';
import './settings.ts';
import './touch.ts';
import './rain.ts';
import { missionSelect } from './select.ts';

document.title = TITLE;
void missionSelect();
