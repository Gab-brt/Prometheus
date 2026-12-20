import test from "node:test";
import assert from "node:assert/strict";
import {
  collect,
  link,
  context,
  challenge,
  simulate,
  routes,
  supported,
} from "../src/reverse.mjs";

test("Filtre avant lecture, impose les limites et préserve le chemin relatif", async () => {
  for (const path of [
    ".venv/main.py",
    "node_modules/a.js",
    "credentials.py",
    "x.min.js",
    "x.d.ts",
    ".env",
    "a.txt",
  ])
    assert.equal(supported(path), false);
  const normal = new File(["print(42)"], "app.py");
  Object.defineProperty(normal, "webkitRelativePath", {
    value: "demo/src/app.py",
  });
  const state = await collect([
    normal,
    normal,
    { name: "huge.ts", size: 300001 },
    new File([new Uint8Array([255])], "bad.py"),
  ]);
  assert.deepEqual(state.files, [{ path: "src/app.py", code: "print(42)" }]);
  assert.deepEqual(state.skipped, ["src/app.py", "huge.ts", "bad.py"]);
});

test("Paquets relatifs, alias, cycles, appels et quiz", () => {
  const a = {
    path: "pkg/main.py",
    entry: 2,
    code: "from .util import f as g\ng()",
    imports: [{ module: ".util", bindings: [["g", "f"]] }],
    calls: [{ name: "g", line: 2 }],
  };
  const b = {
    path: "pkg/util.py",
    code: "from . import main\ndef f(): pass",
    imports: [{ module: ".", bindings: [["main", "main"]] }],
    symbols: [{ name: "f", start: 2 }],
  };
  const files = link([b, a]);
  assert.deepEqual(
    files.map((f) => f.path),
    [a.path, b.path],
  );
  assert.deepEqual(a.links, [b.path]);
  assert.deepEqual(b.links, [a.path]);
  assert.equal(a.calls[0].start, 2);
  assert.equal(routes(files)[0].to, b.path);
  assert.deepEqual(routes(files)[0].options, [a.path, b.path]);
});

test("Modules TypeScript avec index et définition ambiguë", () => {
  const [file] = link([
    {
      path: "main.tsx",
      code: "run()",
      imports: [{ module: "./lib", bindings: [["run", "r"]] }],
      calls: [{ name: "run", line: 1 }],
    },
    {
      path: "lib/index.ts",
      code: "",
      symbols: [
        { name: "r", start: 1 },
        { name: "r", start: 2 },
      ],
    },
  ]);
  assert.deepEqual(file.links, ["lib/index.ts"]);
  assert.equal(file.calls[0].path, undefined);
});

test("Contexte limité à la portée, 16 lignes et 200 caractères par ligne", () => {
  const [f] = link([
    {
      path: "a.py",
      code: ("x".repeat(250) + "\n").repeat(100),
      symbols: [{ start: 12, end: 60, name: "x" }],
    },
  ]);
  assert.equal(context(f, 12, "simple").excerpt[0].line, 12);
  assert.equal(context(f, 58, "simple").excerpt.at(-1).line, 60);
  const ctx = context(f, 30, "simple");
  assert.equal(ctx.excerpt.length, 16);
  assert.equal(ctx.excerpt[0].text.length, 200);
  assert.equal(ctx.code, undefined);
});

test("Texte masqué, sans masquer une sous-chaîne du mot return", () => {
  const f = {
    lines: ["return r", "x = x + 1", ""],
    facts: [
      [1, "return", "r"],
      [2, "assign", "x", "x + 1"],
    ],
  };
  assert.equal(challenge(f, 1).before, "return ");
  assert.equal(challenge(f, 2).answer, "x + 1");
  assert.equal(challenge(f, 3), null);
});

test("Calcul indépendant du modèle et du projet", () => {
  const expr = { args: [60, "bpm"], op: "/" };
  assert.equal(simulate(expr, new Map([["bpm", 120]])), 0.5);
  assert.equal(simulate(expr, new Map([["bpm", 0]])), "Division par zéro");
  assert.equal(typeof simulate(expr, new Map([["bpm", null]])), "string");
});
test("L’import par défaut peut renommer une fonction", () => {
  const [file] = link([
    {
      path: "main.js",
      code: "run()",
      imports: [{ module: "./modules", bindings: [["run", "default"]] }],
      calls: [{ name: "run", line: 1 }],
    },
    {
      path: "modules.js",
      code: "export default function fn(){}",
      symbols: [{ name: "fn", isDefault: true, start: 1 }],
    },
  ]);
  assert.equal(file.calls[0].path, "modules.js");
});
