import {design} from "./settings.js";
const source = "https://api.github.com/repos/zingsmack/zingsmack.github.io/contents/tech/chorustarot/frontfaces?ref=main";
const valid = name => typeof name === "string" && /^[^/\\]+\.(png|webp|jpe?g)$/i.test(name);
async function manifest() {
  // GitHub Pages has no directory listing. Generate from the public contents
  // endpoint, falling back to the deployed snapshot if GitHub is unreachable.
  const timeout = AbortSignal.timeout(4000);
  try {
    const response = await fetch(source,{signal:timeout,credentials:"omit",cache:"no-cache"});
    if (!response.ok) throw Error();
    const entries = await response.json();
    return entries.filter(e=>e.type==="file").map(e=>e.name);
  } catch {
    const response = await fetch("deck.json",{cache:"no-cache",signal:AbortSignal.timeout(5000)});
    return response.json();
  }
}
export async function decode(path,signal) {
  const img = new Image();
  img.src = path;
  const limit = AbortSignal.timeout(design.loadTimeout);
  const cancel = () => img.removeAttribute("src");
  signal.throwIfAborted();
  signal.addEventListener("abort",cancel,{once:true});
  limit.addEventListener("abort",cancel,{once:true});
  try {
    await img.decode();
    if (!img.naturalWidth || !img.naturalHeight) throw Error();
    return img;
  } finally {
    signal.removeEventListener("abort",cancel);
    limit.removeEventListener("abort",cancel);
  }
}
export async function CheckLoadout(names,signal) {
  if (new Set(names).size !== 3 || names.length !== 3 || !names.every(valid)) throw Error("deck");
  return Promise.all(names.map(name=>decode("frontfaces/"+encodeURIComponent(name),signal).catch(()=>null)));
}
export async function BeginLoadout(saved,signal) {
  const names = saved ? [...saved] : [];
  let pool;
  for (;;) {
    signal.throwIfAborted();
    if (names.length < 3) {
      pool ??= [...new Set((await manifest()).filter(valid))];
      while (names.length < 3 && pool.length) {
        const [candidate] = pool.splice(Math.floor(Math.random()*pool.length),1);
        if (!names.includes(candidate)) names.push(candidate);
      }
    }
    const images = await CheckLoadout(names,signal);
    if (images.every(Boolean)) return {names,images};
    if (saved) throw Error("deck");
    for (let i=2;i>=0;i--) if (!images[i]) names.splice(i,1);
  }
}
