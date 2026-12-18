import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const ROOT = path.resolve(__dirname, "..");
export const OUT_DIR = path.join(ROOT, "out");
// The wiki itself: one Markdown file per page (see src/lib/content.js).
export const CONTENT_DIR = path.join(ROOT, "content");

export const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
