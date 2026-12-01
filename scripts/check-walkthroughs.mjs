// Every walkthrough parses, belongs to a real lesson, and keeps its nodes far
// enough apart to read on a phone. Run: node scripts/check-walkthroughs.mjs
import { Flow } from "../src/lib/flowEngine.ts";
import { walkthroughs } from "../src/data/walkthroughs.ts";
import { readFileSync } from "node:fs";

const slugs = new Set([...readFileSync(new URL("../src/data/topics.ts", import.meta.url), "utf8").matchAll(/slug: "([a-z0-9-]+)"/g)].map((m) => m[1]));
let problems = 0;
for (const [id, def] of Object.entries(walkthroughs)) {
  if (!slugs.has(id)) { console.log(`  ${id}: no lesson with this slug`); problems++; }
  try {
    const nodes = Object.values(Flow.parse(def).nodes);
    nodes.forEach((a, i) => nodes.slice(i + 1).forEach((b) => {
      if (Math.abs(a.x - b.x) < 30 && Math.abs(a.y - b.y) < 40) { console.log(`  ${id}: ${a.id} and ${b.id} overlap on a phone`); problems++; }
    }));
  } catch (e) { console.log(`  ${id}: ${e.message}`); problems++; }
}
console.log(`${Object.keys(walkthroughs).length} walkthroughs, ${problems ? problems + " problem(s)" : "all OK"}`);
process.exit(problems ? 1 : 0);
