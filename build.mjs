import { build } from "esbuild";
import fs from "node:fs";
const { outputFiles } = await build({
  entryPoints: ["src/room.js"],
  bundle: true,
  loader: { ".mp3": "dataurl" },
  write: false,
  minify: true,
  charset: "utf8",
  format: "iife",
  target: "es2020",
});
const license = fs.readFileSync("node_modules/three/LICENSE", "utf8");
const text = fs
  .readFileSync("src/page.html", "utf8")
  .replace(
    "/*BUNDLE*/",
    () =>
      "/*" +
      license +
      "*/\n" +
      outputFiles[0].text.replace(/<\/script/gi, "<\\/script"),
  );
fs.writeFileSync("index.html", text);
