import {connect} from "./common.js";
import {Reading} from "./reading.js?v=clear2";
import {epochFor,unpack} from "./protocol.js";
import {Stage as S} from "./settings.js";

async function start(key) {
  const reading=new Reading(key || "preview");
  if(!key) {
    if(window.parent!==window) window.rehearsal=reading;
    return reading.load();
  }
  const {auth,db,now}=await connect();
  await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
  const user=(await auth.signInAnonymously()).user;
  const room=db.ref("live/"+key);
  await room.child("member").set(user.uid);
  let epoch,timer,last,connected=false;
  function beat() {
    const current=epoch;
    if(!current) return;
    room.child("pulse").set({epoch:current,at:now()}).catch(()=>{
      if(epoch===current) stop();
    });
  }
  function publish() {
    if(!connected) return;
    epoch=epochFor(reading.stage);
    beat();
  }
  function stop() {
    connected=false;
    clearInterval(timer);
    epoch=null;
  }
  room.on("value",async snapshot=>{
    const {command:c,ack,pulse}=snapshot.val() || {};
    if(!epoch || pulse?.epoch!==epoch || c?.epoch!==epoch || last===c.id ||
      ack?.id===c.id || now()-c.at>5000 || c.at-now()>1000) return;
    const cue=unpack(c);
    if(!cue || (cue.action==="go" && reading.stage>S.OUTRO)) return;
    last=c.id;
    await reading.run(cue.action,cue.timings);
    if(last!==c.id) return;
    // Acknowledge against the original epoch before advertising the next
    // stage. On reconnect the new epoch alone invalidates the old command.
    if(epoch===c.epoch) {
      try { await room.child("ack").set({id:c.id,at:now()}); }
      catch { /* A reset or reconnect may already have replaced this command. */ }
    }
    if(last===c.id) publish();
  },stop);
  db.ref(".info/connected").on("value",snapshot=>{
    stop();
    if(!snapshot.val()) return;
    connected=true;
    publish();
    timer=setInterval(beat,4000);
  });
  await reading.load(true);
  if(!last) publish();
}
const key=location.hash.slice(1);
if(!key || /^[a-f0-9-]{36}$/.test(key))
  start(key).catch(()=>console.warn("Check Chorus Tarot pairing and Firebase configuration."));
