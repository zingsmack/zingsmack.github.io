import { config } from "./config.js";

export const configured = Object.values(config).every(Boolean);
export const id = () => crypto.randomUUID();
export const $ = key => document.getElementById(key);

export async function connect() {
  const base = "https://www.gstatic.com/firebasejs/10.14.1/";
  for (const name of ["app", "auth", "database"]) {
    await import(base + "firebase-" + name + "-compat.js");
  }
  const app = firebase.initializeApp(config, $("login") ? "controller" : "overlay");
  const auth = app.auth(), db = app.database();
  let offset = 0;
  db.ref(".info/serverTimeOffset").on("value", s => offset = s.val() || 0);
  return {auth, db, now: () => Date.now() + offset};
}

let motion;
export function reset() {
  motion?.cancel();
  motion = null;
}
export function animate() {
  if (motion) return;
  motion = $("card").animate([
    [0, 1, 0], [.23, 1.32, 0], [.55, 1.32, 180],
    [.82, 1.32, 360], [1, 1, 360]
  ].map(([offset, scale, degrees]) => ({
    offset, transform: `perspective(1800px) scale(${scale}) rotateY(${degrees}deg)`,
    easing: "ease-in-out"
  })), {duration: 2200});
  const current = motion;
  return current.finished.then(() => {
    if (motion === current) motion = null;
    return true;
  }, () => false);
}
