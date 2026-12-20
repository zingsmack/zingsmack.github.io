import { $ } from "./common.js";

export function setupMidi(trigger) {
  const select = $("input"), learn = $("learn"), label = $("note");
  let access, port, learning = false;
  let mapping = JSON.parse(localStorage.getItem("chorus.midi") || "null");
  function show() {
    learn.textContent = learning ? "Cancel learn" : "MIDI Learn";
    learn.disabled = !port;
    if (learning) label.textContent = "Strike one pad…";
    else if (mapping && mapping.port === port?.id) {
      const n = mapping.note;
      const name = "C C♯ D D♯ E F F♯ G G♯ A A♯ B".split(" ")[n % 12];
      label.textContent = name + (Math.floor(n/12)-1) + " · Note " + n + " · Ch " + mapping.channel;
    } else label.textContent = port ? "No pad assigned" : "Input disconnected";
  }
  function receive(event) {
    const [status, note, velocity] = event.data;
    if (event.target !== port || (status & 240) !== 144 || !(velocity > 0)) return;
    const channel = (status & 15) + 1;
    if (learning) {
      mapping = {port:port.id, channel, note};
      localStorage.setItem("chorus.midi", JSON.stringify(mapping));
      learning = false;
      show();
    } else if (mapping?.port === port.id && mapping.channel === channel && mapping.note === note) trigger();
  }
  function selectPort() {
    if (port) port.onmidimessage = null;
    port = access.inputs.get(select.value);
    learning = false;
    if (port) port.onmidimessage = receive;
    show();
  }
  function refresh() {
    const previous = select.value || mapping?.port;
    const inputs = [...access.inputs.values()].filter(p => p.state === "connected");
    select.replaceChildren(new Option("Choose input", ""), ...inputs.map(p => new Option(p.name, p.id)));
    select.value = inputs.find(p => p.id === previous)?.id || "";
    selectPort();
  }
  select.onchange = selectPort;
  learn.onclick = () => { learning = !learning; show(); };
  $("midi").onclick = async () => {
    try {
      access = await navigator.requestMIDIAccess({sysex:false});
      access.onstatechange = refresh;
      refresh();
      $("midi").textContent = "Refresh";
    } catch {
      label.textContent = "Allow MIDI in Chrome or Edge site settings.";
    }
  };
  show();
}
