// Next 16.4 static export writes segment prefetch files nested (handbook/__next.handbook/__PAGE__.txt) but the client
// asks for them dotted (handbook/__next.handbook.__PAGE__.txt), so every client navigation logged a 404 and fell back
// to a full page load. Copy each nested file to its dotted name. Runs after `next build`; no-op without out/.
// ponytail: remove once Next writes the dotted names itself (check out/handbook after an upgrade).
import { cpSync, existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (!statSync(p).isDirectory()) continue;
    if (name.startsWith("__next.")) flatten(p, dir, name);
    else if (name !== "_next" && name !== "app") walk(p);
  }
};
const flatten = (p, parent, prefix) => {
  for (const name of readdirSync(p)) {
    const q = join(p, name);
    if (statSync(q).isDirectory()) flatten(q, parent, `${prefix}.${name}`);
    else cpSync(q, join(parent, `${prefix}.${name}`));
  }
};

if (existsSync("out")) walk("out");
