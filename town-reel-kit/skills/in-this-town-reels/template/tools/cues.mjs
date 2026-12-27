// Shot start times and sound cues, read straight from the shot list: node tools/cues.mjs <id>
import * as esbuild from "esbuild";
import fs from "fs";
const id = process.argv[2];
const out = `out/${id}/.cues-bundle.mjs`;
fs.mkdirSync(`out/${id}`, { recursive: true });
await esbuild.build({
  stdin: { contents: `import v from "./src/videos/${id}"; import { Times } from "./src/engine/director";
    const shots = v.shots(new Times(v.data)).slice().sort((a, b) => a.at - b.at);
    export default { dur: v.data.dur, shots: shots.map((s) => +s.at.toFixed(3)), sfx: shots.flatMap((s) => (s.sfx ?? []).map(([n, off = 0, g = 1]) => [n, +(s.at + off).toFixed(3), g])) };`, resolveDir: process.cwd(), loader: "ts" },
  bundle: true, format: "esm", platform: "node", outfile: out, logLevel: "error",
});
const cues = (await import(`${process.cwd()}/${out}?${Date.now()}`)).default;
fs.writeFileSync(`out/${id}/cues.json`, JSON.stringify(cues));
fs.unlinkSync(out);
console.log(id, cues.shots.length, "shots, mean", (cues.dur / cues.shots.length).toFixed(2), "s,", cues.sfx.length, "sound cues");
