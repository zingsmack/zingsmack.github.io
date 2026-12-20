import { sliders } from "./settings.js";

// The deployed rules permit 36 hex characters, go/reset and no extra fields.
// Versioned IDs keep the existing schema. Each stable stage has a fresh epoch.
// No artwork identifiers are sent. 80 random bits per command, 128 per epoch.
const randomHex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)),
  b => b.toString(16).padStart(2,"0")).join("");
export const epochFor = stage => "ca7" + stage.toString(16) + randomHex(16);
export const stageOf = epoch => /^ca7[0-9a][0-9a-f]{32}$/.test(epoch) ? parseInt(epoch[3],16) : null;

export function commandId(action, timings) {
  const prefix = {go:"c1",reset:"c2",hide:"c3",deal:"c4"}[action];
  return prefix + Object.keys(sliders).map(k => Math.round(timings[k]/25).toString(16).padStart(2,"0")).join("") + randomHex(10);
}
export function unpack(c) {
  if (!/^c[1234][0-9a-f]{34}$/.test(c.id)) return;
  const action = [null,"go","reset","hide","deal"][c.id[1]];
  if (c.type !== (action === "go" ? "go" : "reset")) return;
  const timings = {};
  let pos = 2;
  for (const [k,[,,min,max]] of Object.entries(sliders)) {
    const value = parseInt(c.id.slice(pos,pos+2),16)*25;
    if (value < min || value > max) return;
    timings[k] = value;
    pos += 2;
  }
  return {action,timings};
}
