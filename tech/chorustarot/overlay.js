import { configured, connect, id, animate, reset, $ } from "./common.js";

async function start(key) {
  await $("card").decode();
  const { auth, db, now } = await connect();
  await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
  const user = (await auth.signInAnonymously()).user;
  const room = db.ref("live/" + key);
  await room.child("member").set(user.uid);
  let epoch, timer, last, busy = false;
  function stop() {
    clearInterval(timer);
    epoch = null;
    last = null;
    busy = false;
    reset();
  }
  room.on("value", async snapshot => {
    const { command: c, ack, pulse } = snapshot.val() || {};
    if (!epoch || pulse?.epoch !== epoch || c?.epoch !== epoch ||
        c.id === last || ack?.id === c.id || now()-c.at > 5000 || c.at-now() > 1000) return;
    last = c.id;
    if (c.type === "reset") {
      reset();
      busy = false;
    } else {
      if (busy) return;
      busy = true;
      if (!await animate() || last !== c.id) return;
      busy = false;
    }
    if (epoch === c.epoch) room.child("ack").set({id:c.id, at:now()}).catch(stop);
  }, stop);
  db.ref(".info/connected").on("value", snap => {
    stop();
    if (!snap.val()) return;
    epoch = id();
    const beat = () => {
      const current = epoch;
      room.child("pulse").set({epoch, at:now()}).catch(() => {
        if (epoch === current) stop();
      });
    };
    beat();
    timer = setInterval(beat, 4000);
  });
}
const key = location.hash.slice(1);
if (configured && /^[a-f0-9-]{36}$/.test(key)) start(key).catch(() => console.warn("Check Chorus Tarot pairing and Firebase configuration."));
