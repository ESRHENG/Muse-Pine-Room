// Run on the user's private copy. No network requests or package installation.
import { readFileSync, writeFileSync, statSync } from "node:fs";
import { extname } from "node:path";
const [, , input, mode, nickname = ""] = process.argv;
const types = {
  ".glb": "model/gltf-binary",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};
const mime = types[extname(input || "").toLowerCase()];
const model = mime === "model/gltf-binary";
const kind = mode || (model ? "glb" : "portrait");
if (!mime || !(model ? kind === "glb" : ["portrait", "cutout"].includes(kind)))
  throw Error(
    "用法 node personalize.mjs 形象文件 [glb|portrait|cutout] [昵称]",
  );
if (statSync(input).size > 12 * 1024 ** 2) throw Error("形象文件上限为 12 MB");
const bytes = readFileSync(input);
if (!bytes.length || (model && bytes.toString("ascii", 0, 4) !== "glTF"))
  throw Error("请检查形象文件");
const spec = JSON.stringify({
  kind,
  name: nickname.slice(0, 12),
  data: "data:" + mime + ";base64," + bytes.toString("base64"),
}).replaceAll("<", "\\u003c");
const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
const marker =
  '<script type="application/json" id="muse-appearance">null</script>';
if (!html.includes(marker)) throw Error("请使用原版 index.html 模板");
const output = html.replace(marker, () =>
  marker.replace(">null<", () => ">" + spec + "<"),
);
writeFileSync("Muse.private.html", output, { flag: "wx", mode: 0o600 });
console.log("已打包 Muse.private.html。请在浏览器验证形象，仅导入私人空间。");
