/* The screen. It turns clicks and keys into orders, asks Engine for the result and plays it back. */
/** Elements of index.html that are more than a plain HTMLElement. */
interface Special {
  go: HTMLButtonElement;
  replay: HTMLButtonElement;
  scrub: HTMLInputElement;
  rain: HTMLCanvasElement;
  light: HTMLCanvasElement;
  impact: HTMLCanvasElement;
}
/** An element of index.html, by its id. */
export const $ = <I extends string>(id: I) =>
  document.getElementById(id) as unknown as I extends keyof Special ? Special[I] : HTMLElement;
/** A phone held sideways, which gets a layout of its own. The same words stand at the top of phone.css. */
export const phone = matchMedia('(pointer: coarse) and (orientation: landscape) and (max-height: 540px)');
/** Whether the player uses their fingers: by the kind of screen at first, then by what they last touched it with. */
export const hand = { touch: matchMedia('(pointer: coarse)').matches };
/** The button that was clicked, if it was one. */
export const button = (ev: Event) => (ev.target as Element).closest('button');
export const TITLE = 'Keep Calm and Breach';
export const calmMotion = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const esc = (s: unknown) =>
  String(s).replace(
    /[&<>"]/g,
    (c) => (({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }) as Record<string, string>)[c]!,
  );
export const store = {
  get(k: string) {
    try {
      return JSON.parse(localStorage.getItem('kcb-' + k)!);
    } catch (e) {
      return null;
    }
  },
  set(k: string, v: unknown) {
    try {
      localStorage.setItem('kcb-' + k, JSON.stringify(v));
      return true;
    } catch (e) {
      return false;
    }
  },
};
/** Flashing, flickering and shaking, which the player can turn off. Off at first for whoever asked their system for less motion. */
export const effects = {
  on: (store.get('effects') ?? !calmMotion) as boolean,
  set(on: boolean) {
    effects.on = on;
    store.set('effects', on);
    document.documentElement.classList.toggle('calm', !on);
  },
};
document.documentElement.classList.toggle('calm', !effects.on);
/** The switch for it, as it stands in the briefing and beside the volume. */
export const effectsSwitch = () =>
  `<button class="tg ${effects.on ? 'yes' : ''}" data-effects="1" aria-pressed="${effects.on}">Flashing lights and shaking</button>`;
