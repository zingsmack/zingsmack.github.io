import { $,configured,connect,id } from "./common.js";
import { setupMidi } from "./midi.js";
import { Stage as S,titles,next,sliders,defaults } from "./settings.js";
import { commandId,stageOf,unpack } from "./protocol.js";

let room,key,lease,online=false,state={},pending,now=Date.now;
let practice,localBusy=false;
const feedback=text=>$("feedback").textContent=text;
const info=text=>$("info").textContent=text;
const timings={...defaults};
const saved=JSON.parse(localStorage.getItem("chorus.timings") || "{}");
for(const [k,[name,initial,min,max]] of Object.entries(sliders)) {
  const label=document.createElement("label"), out=document.createElement("output");
  const input=Object.assign(document.createElement("input"),{type:"range",min,max,step:25,id:k,value:saved[k]??initial});
  label.append(name,out,input);
  $("timings").append(label);
  input.oninput=()=>{
    timings[k]=Number(input.value);
    out.textContent=timings[k]+" ms";
    localStorage.setItem("chorus.timings",JSON.stringify(timings));
  };
  input.oninput();
}
$("defaults").onclick=()=>{for(const k in defaults){$(k).value=defaults[k];$(k).oninput();}};
function ready() {
  return online && lease && room && state.pulse && now()-state.pulse.at<12000 && stageOf(state.pulse.epoch)!==null;
}
function current() {
  return practice ? practice.stage : ready() ? stageOf(state.pulse.epoch) : null;
}
function locked() {
  const c=state.command;
  return localBusy || pending || (c && c.epoch===state.pulse?.epoch && now()-c.at<45000);
}
function render() {
  const stage=current(), busy=!!locked() || stage===S.RUNNING;
  const active=!!practice || !!ready();
  $("firebase").textContent=online ? "Firebase connected" : "Firebase offline";
  $("firebase").classList.toggle("on",online);
  $("status").textContent=ready() ? "Overlay connected" : "Overlay offline";
  $("status").classList.toggle("on",!!ready());
  $("mode").textContent=practice ? "REHEARSAL" : "LIVE READING";
  const action=localBusy?.action || pending?.action || (state.command && unpack(state.command)?.action);
  const running=action==="deal" ? "Dealing cards" : action==="hide" || action==="reset" ? "Hiding overlay" :
    ["Revealing first card","Revealing second card","Revealing third card","Playing outro","Ending reading"][stage];
  const label=stage===null ? "Waiting for overlay" :
    busy && stage!==S.LOADING ? running || "In progress" : titles[stage];
  if($("stageName").textContent!==label) $("stageName").textContent=label;
  $("go").disabled=!active || busy || !next[stage];
  $("go").textContent=busy ? "Please wait…" : next[stage] ? "Next · "+next[stage] : "Next";
  $("reset").disabled=$("hide").disabled=!active;
  $("new").disabled=!active || busy || stage===S.LOADING;
  $("copy").disabled=!key;
  $("rotate").disabled=!online || !lease;
  $("practice").hidden=!!room;
  $("table").classList.toggle("empty",stage===null || stage>=S.OUTRO);
  document.querySelectorAll("#table i").forEach((el,i)=>{
    el.classList.toggle("shown",stage!==null && i<stage && stage<=S.THREE);
    el.classList.toggle("active",busy && i===stage);
  });
  document.querySelectorAll(".track b").forEach((el,i)=>el.classList.toggle("done",stage<=5 && i<stage));
  if(stage===S.INVALID) feedback("Fewer than three usable cards or a saved card is missing. Check frontfaces and start a new reading.");
  if(stage===S.ERROR) feedback("Check artwork, browser storage and network, then reset.");
  if(!busy && (stage===S.ENDED || stage===S.HIDDEN)) feedback("The overlay is clear. Choose New Reading to begin.");
}
function clear(){pending=null;render();}
function closePractice(){
  practice=null;
  localBusy=false;
  $("rehearsal").replaceChildren();
  $("rehearsal").hidden=true;
  $("table").hidden=false;
  $("practice").textContent="Open local rehearsal";
  feedback("");
  render();
}
$("practice").onclick=()=>{
  if(practice) return closePractice();
  const frame=document.createElement("iframe");
  frame.title="Local rehearsal";
  frame.src="index.html?v=clear2";
  frame.onload=()=>{
    if(room || !frame.isConnected) return;
    practice=frame.contentWindow.rehearsal;
    $("practice").textContent="Close local rehearsal";
    render();
  };
  $("rehearsal").replaceChildren(frame);
  $("rehearsal").hidden=false;
  $("table").hidden=true;
};
async function send(action) {
  const stage=current();
  if(stage===null || (action==="go" && (locked() || !next[stage]))) return;
  feedback("");
  const token=commandId(action,timings);
  if(practice) {
    localBusy={token,action};
    const task=practice.run(action,{...timings});
    render();
    await task;
    if(localBusy?.token===token) localBusy=false;
    render();
    return;
  }
  const epoch=state.pulse.epoch;
  pending={id:token,epoch,action};
  render();
  feedback("Waiting for overlay…");
  setTimeout(()=>{
    if(pending?.id===token){clear();feedback("No acknowledgement. Check the source before resetting.");}
  },45000);
  try {
    await room.child("command").set({type:action==="go"?"go":"reset",id:token,at:now(),epoch,lease});
  } catch {
    if(pending?.id===token){clear();feedback("Command refused. Check the connection.");}
  }
}
$("go").onclick=()=>send("go");
// Older sources redeal on "reset", but all versions support "hide".
$("reset").onclick=()=>{if(confirm("End this reading and clear the overlay until you press New Reading?")) send("hide");};
$("new").onclick=()=>send("deal");
$("hide").onclick=()=>send("hide");
setupMidi(()=>send("go"));
setInterval(render,300);
render();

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
    if(room) closePractice();
    info(key ? "Paste the private overlay URL into one LIVE Studio browser source." : "Choose New pairing to create your private URL.");
    if (!room) return;
    room.on("value", snap => {
      state = snap.val() || {};
      if (pending && state.ack?.id === pending.id) {
        clear();
        feedback("Overlay acknowledged the command.");
      }
      if(pending && pending.epoch !== state.pulse?.epoch) clear();
      render();
    }, () => { online = false; clear(); info("Access denied. Check your Firebase rules."); });
  }
  $("rotate").onclick = async () => {
    if (key && !confirm("Disconnect the current overlay and create a new URL?")) return;
    try { await pair.set(id()); } catch { info("Pairing refused. Check your controller UID."); }
  };
  $("copy").onclick = async () => {
    const url = new URL("index.html?v=clear2", location.href);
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
    if (!user) { room?.off(); room=null; key=null; state={}; clear(); info("Sign in to control the live overlay."); return; }
    pair.on("value", watch, () => info("Access denied. Check the controller UID in the database rules."));
  });
}
if (configured) init().catch(() => info("Firebase unavailable. Check config.js and reload."));
