import * as pipeline from "./pipeline.js";
import { serve } from "./server.js";
import { OUT_DIR } from "./config.js";

const [cmd, ...rest] = process.argv.slice(2);
const at = rest.indexOf("--port");
const port = at < 0 ? 3000 : Number(rest[at + 1]);

if (!["build", "serve"].includes(cmd)) {
  console.log(`usage:
  node src/cli.js serve [--port 3000]   # preview at http://localhost:3000, rebuilt on every save in content/
  node src/cli.js build                 # render content/ to out/

The wiki is content/ (one Markdown file per page).`);
  process.exit(cmd ? 1 : 0);
}

try {
  await pipeline.build();
  if (cmd === "serve") {
    // Preview: rebuild whenever a page file is saved.
    pipeline.watchContent();
    serve(OUT_DIR, port);
  }
} catch (e) {
  console.error("FATAL:", e.message);
  process.exit(1);
}
