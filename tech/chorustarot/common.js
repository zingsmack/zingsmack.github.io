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
