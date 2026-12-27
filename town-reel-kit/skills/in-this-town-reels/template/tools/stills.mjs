// Render chosen frames of one video: node tools/stills.mjs <id> <frames|auto> [scale]
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import path from "path";
import fs from "fs";
const [id, list, scale = "0.3"] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const chromiumOptions = { gl: "swangle" };
const browser = await openBrowser("chrome", { chromiumOptions });
const composition = await selectComposition({ serveUrl, id, puppeteerInstance: browser, chromiumOptions });
let frames;
if (list === "auto") {
  // middle of every shot, from the cue file
  const cues = JSON.parse(fs.readFileSync(`out/${id}/cues.json`));
  frames = cues.shots.map((s, i) => Math.round((s + (cues.shots[i + 1] ?? cues.dur)) / 2 * 30));
} else frames = list.split(",").map(Number);
fs.mkdirSync(`out/${id}/stills`, { recursive: true });
const t0 = Date.now();
for (let i = 0; i < frames.length; i += 4)
  await Promise.all(frames.slice(i, i + 4).map((frame) => renderStill({
    serveUrl, composition, frame, puppeteerInstance: browser, chromiumOptions, imageFormat: "jpeg", jpegQuality: Number(process.env.Q || 85),
    scale: Number(scale), timeoutInMilliseconds: 180000, output: `out/${id}/stills/${String(frame).padStart(4, "0")}.jpg`,
    onBrowserLog: (l) => { if (l.type === "error" || l.type === "warning") console.log("[browser]", l.text.slice(0, 300)); },
  })));
await browser.close({ silent: true });
console.log("done", frames.length, "stills in", (Date.now() - t0) / 1000, "s:", frames.join(","));
