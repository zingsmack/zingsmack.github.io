// Optional offline snapshot. Run with Node from any directory.
import { readdirSync, writeFileSync } from "node:fs";
const files = readdirSync(new URL("frontfaces/",import.meta.url), {withFileTypes:true})
  .filter(f => f.isFile() && /\.(png|webp|jpe?g)$/i.test(f.name)).map(f => f.name).sort();
writeFileSync(new URL("deck.json",import.meta.url), JSON.stringify(files,null,2)+"\n");
