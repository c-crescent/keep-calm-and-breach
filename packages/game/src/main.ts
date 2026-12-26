/* Starts the game: the main menu first, and everything that listens for clicks and keys. */
import './style.css';
import './phone.css';
import { TITLE } from './dom.ts';
import './input.ts';
import './settings.ts';
import './touch.ts';
import './rain.ts';
import { homeScreen } from './home.ts';

document.title = TITLE;
void homeScreen();
