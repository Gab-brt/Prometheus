import { mkdirSync, copyFileSync } from "node:fs";
import { cpSync, readFileSync, writeFileSync } from "node:fs";
import { build } from "esbuild-wasm";
mkdirSync("public/python", { recursive: true });
for (let file of [
  "pyodide.js",
  "pyodide.asm.wasm",
  "pyodide.asm.js",
  "pyodide-lock.json",
  "python_stdlib.zip",
])
  copyFileSync("node_modules/pyodide/" + file, "public/python/" + file);
cpSync("public", "dist", { recursive: true });
copyFileSync(
  "node_modules/pdfjs-dist/build/pdf.worker.min.mjs",
  "dist/pdf.worker.min.mjs",
);
copyFileSync("node_modules/typescript/lib/typescript.js", "dist/typescript.js");
await build({
  entryPoints: ["src/main.jsx"],
  outdir: "dist",
  bundle: true,
  format: "esm",
  splitting: true,
  minify: true,
  loader: { ".woff2": "file", ".woff": "file" },
  legalComments: "eof",
});
writeFileSync(
  "dist/index.html",
  readFileSync("index.html", "utf8")
    .replace("/src/main.jsx", "/main.js")
    .replace("</head>", '<link rel="stylesheet" href="/main.css"></head>'),
);
