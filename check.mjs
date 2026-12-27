import { build } from "esbuild";
import fs from "node:fs";
const { outputFiles } = await build({
  stdin: {
    contents: ["src/room.js", "src/check.js"]
      .map((f) => fs.readFileSync(f, "utf8"))
      .join("\n"),
    resolveDir: process.cwd() + "/src",
  },
  bundle: true,
  loader: { ".mp3": "dataurl" },
  write: false,
  minify: true,
  charset: "utf8",
  format: "iife",
  target: "es2020",
});
fs.writeFileSync(
  "check.html",
  fs
    .readFileSync("src/page.html", "utf8")
    .replace("/*BUNDLE*/", () => outputFiles[0].text),
);
