import { $, configured, connect, id, animate, reset } from "./common.js";
import { setupMidi } from "./midi.js";

let room, key, lease, online = false, state = {}, pending, now = Date.now;
const feedback = text => $("feedback").textContent = text;
const info = text => $("info").textContent = text;
function ready() {
  return online && lease && room && state.pulse && now()-state.pulse.at < 12000;
}
function locked() {
  const c = state.command;
  return pending || (c && c.id !== state.ack?.id && c.epoch === state.pulse?.epoch && now()-c.at < 9000);
}
function render() {
  $("status").textContent = !room ? "Preview only" : !online ? "Disconnected" :
    !ready() ? "Waiting for overlay" : locked() ? "In progress" : "Overlay connected";
  $("go").disabled = !!locked() || (!!room && !ready());
  $("reset").disabled = !!room && !ready();
  $("copy").disabled = !key;
  $("rotate").disabled = !online;
}
function clear() {
  pending = null;
  reset();
  render();
}
async function send(type) {
  if ((type === "go" && locked()) || (room && !ready())) return;
  const token = id();
  pending = token;
  render();
  if (type === "reset") reset();
  if (!room) {
    if (type === "go") await animate();
    if (pending === token) { clear(); feedback("Preview ready."); }
    return;
  }
  feedback("Waiting for acknowledgement…");
  setTimeout(() => {
    if (pending === token) { clear(); feedback("No acknowledgement. Check the overlay."); }
  }, 9000);
  try {
    await room.child("command").set({type, id:token, at:now(), epoch:state.pulse.epoch, lease});
    if (type === "go" && pending === token) animate();
  } catch {
    if (pending === token) { clear(); feedback("Command refused. Check connection and rules."); }
  }
}
$("go").onclick = () => send("go");
$("reset").onclick = () => send("reset");
setupMidi(() => send("go"));
setInterval(render, 500);

async function init() {
  info("Connecting to Firebase…");
  const {auth, db, now:clock} = await connect();
  now = clock;
  await auth.setPersistence(firebase.auth.Auth.Persistence.SESSION);
  let signedIn = false, generation = 0;
  async function renew() {
    const current = ++generation;
    lease = null;
    if (!online || !signedIn) return;
    const token = id(), ref = db.ref("connections/" + token);
    try {
      await ref.onDisconnect().remove();
      if (current !== generation) return;
      await ref.set(true);
      if (current === generation) lease = token;
      else await ref.remove();
    } catch { info("Connection refused. Check your controller UID and rules."); }
    render();
  }
  db.ref(".info/connected").on("value", snap => {
    online = snap.val();
    renew();
    if (!online && room) { clear(); feedback("Disconnected. No automatic retries."); }
    render();
  });
  const pair = db.ref("pair");
  function watch(snapshot) {
    room?.off();
    key = snapshot.val();
    state = {};
    room = key ? db.ref("live/" + key) : null;
    clear();
    $("mode").textContent = room ? "CONTROLLER PREVIEW" : "LOCAL PREVIEW";
    info(key ? "Paste the private overlay URL into one LIVE Studio browser source." : "Choose New pairing to create your private URL.");
    if (!room) return;
    room.on("value", snap => {
      state = snap.val() || {};
      if (pending && state.ack?.id === pending) {
        clear();
        feedback("Overlay acknowledged the command.");
      }
      render();
    }, () => { online = false; clear(); info("Access denied. Check your Firebase rules."); });
  }
  $("rotate").onclick = async () => {
    if (key && !confirm("Disconnect the current overlay and create a new URL?")) return;
    try { await pair.set(id()); } catch { info("Pairing refused. Check your controller UID."); }
  };
  $("copy").onclick = async () => {
    const url = new URL("index.html", location.href);
    url.hash = key;
    try { await navigator.clipboard.writeText(url.href); info("Private overlay URL copied."); }
    catch { prompt("Copy the private overlay URL",url.href); }
  };
  $("logout").onclick = async () => {
    const old = lease;
    lease = null;
    if (old && online) db.ref("connections/" + old).remove().catch(() => {});
    await auth.signOut();
    location.reload();
  };
  $("login").onsubmit = async e => {
    e.preventDefault();
    try { await auth.signInWithEmailAndPassword($("email").value, $("password").value); }
    catch { info("Sign-in failed. Check your account and Firebase settings."); }
    $("password").value = "";
  };
  auth.onAuthStateChanged(user => {
    signedIn = !!user;
    renew();
    $("login").hidden = !!user;
    $("session").hidden = !user;
    pair.off();
    if (!user) { info("Sign in to control the live overlay."); return; }
    pair.on("value", watch, () => info("Access denied. Check the controller UID in the database rules."));
  });
}
if (configured) init().catch(() => info("Firebase unavailable. Check config.js and reload."));
