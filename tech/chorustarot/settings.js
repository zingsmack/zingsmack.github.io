// Milliseconds. The controller sends one snapshot of these sliders per cue.
export const sliders = {
  delay: ["Visual delay", 0, 0, 2000],
  travel: ["Move & return", 750, 200, 2000],
  pause: ["Anticipation", 1000, 0, 3000],
  flip: ["Flip", 800, 200, 2000],
  hold: ["Reveal hold", 3000, 250, 6000],
  orbit: ["Eye orbit", 4200, 1000, 6000],
  dissolve: ["Gold dissolve", 2400, 750, 5000]
};
export const design = {
  slotWidth: 302, spacing: 338, revealWidth: 972, finaleWidth: 1036,
  maxHeight: 1810, perspective: 3300, stackHold: 1000, crossfade: 320,
  afterOrbit: 450, wink: 400, smileHold: 220, particles: 1350,
  loadTimeout: 15000
};
export const Stage = Object.freeze({
  DEALT:0, ONE:1, TWO:2, THREE:3, OUTRO:4, ENDED:5,
  LOADING:6, INVALID:7, HIDDEN:8, ERROR:9, RUNNING:10
});
export const next = ["Reveal first card","Reveal second card","Reveal third card","Play outro","End reading"];
export const titles = ["Cards dealt","First card revealed","Second card revealed","Three cards revealed",
  "Outro complete","Reading ended","Preparing cards","Deck unavailable","Overlay hidden","Artwork or storage error","Animating"];
export const defaults = Object.fromEntries(Object.entries(sliders).map(([k,v]) => [k,v[1]]));
