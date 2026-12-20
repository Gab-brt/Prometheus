// File selection, module linking and learning activities. No model is needed.
export const demo = [
  {
    path: "main.py",
    code: 'from rythme import durees\nfrom affichage import afficher\n\n\ndef main():\n    tempos = [60, 120, 150]\n    resultats = durees(tempos)\n    afficher(resultats)\n\n\nif __name__ == "__main__":\n    main()',
  },
  {
    path: "rythme.py",
    code: '"""Conversion d’un tempo en secondes par battement."""\n\ndef durees(tempos):\n    resultats = []\n    for bpm in tempos:\n        if bpm > 0:\n            secondes = 60 / bpm\n            resultats.append(secondes)\n    return resultats',
  },
  {
    path: "affichage.py",
    code: 'def afficher(valeurs):\n    for valeur in valeurs:\n        print(valeur, "s par battement")',
  },
];
export const supported = (p) =>
  !p
    .split("/")
    .some(
      (s) =>
        s.startsWith(".") ||
        /^(node_modules|venv|env|__pycache__|dist|build|target|vendor|coverage|site-packages|out|secrets?)$/i.test(
          s,
        ),
    ) &&
  !/(?:\.min|\.bundle|\.generated|\.d)\.[^.]+$|(?:^|\/)(?:secrets?|credentials?|tokens?|passwords?|private_keys?)(?:\.|$)/i.test(
    p,
  ) &&
  /\.(py|[cm]?[jt]s|[jt]sx)$/.test(p);

export async function collect(input) {
  const files = [],
    skipped = [];
  let size = 0;
  for (const file of input) {
    const path =
      file.webkitRelativePath?.split("/").slice(1).join("/") || file.name;
    if (!supported(path)) continue;
    if (
      file.size > 300000 ||
      size + file.size > 5000000 ||
      files.length >= 200 ||
      files.some((f) => f.path === path)
    ) {
      skipped.push(path);
      continue;
    }
    try {
      const code = new TextDecoder("utf-8", { fatal: true })
        .decode(await file.arrayBuffer())
        .replace(/\r\n?/g, "\n");
      if (code.includes("\0")) throw Error();
      files.push({ path, code });
      size += file.size;
    } catch {
      skipped.push(path);
    }
  }
  return { files, skipped };
}

export function link(files) {
  const paths = new Map(files.map((f) => [f.path, f]));
  const modules = new Map();
  for (const f of files) {
    f.py = f.path.endsWith(".py");
    f.lines = f.code.split("\n");
    for (const key of ["imports", "facts", "symbols", "calls"]) f[key] ??= [];
    f.incoming = [];
    f.links = [];
    f.facts.sort((a, b) => a[0] - b[0]);
    f.symbols.sort((a, b) => a.start - b.start);
    if (f.py) {
      const key = f.path
        .replace(/\.py$/, "")
        .replace(/\/__init__$/, "")
        .replaceAll("/", ".");
      modules.set(key, f);
    }
  }
  function resolve(from, spec) {
    if (from.py) {
      const depth = spec.match(/^\.+/)?.[0].length || 0;
      let root = spec;
      if (depth) {
        const base = from.path.split("/").slice(0, -depth);
        root = [...base, spec.slice(depth)].filter(Boolean).join(".");
      }
      return modules.get(root) || (!depth && modules.get("src." + root));
    }
    if (!spec.startsWith(".")) return;
    const parts = from.path.split("/").slice(0, -1);
    for (const s of spec.split("/")) {
      if (s === "..") {
        if (!parts.length) return;
        parts.pop();
      } else if (s && s !== ".") parts.push(s);
    }
    const base = parts.join("/");
    if (paths.has(base)) return paths.get(base);
    for (const stem of [base, base + "/index", base.replace(/\.js$/, "")]) {
      for (const ext of ["js", "jsx", "ts", "tsx", "mjs", "cjs", "mts", "cts"])
        if (paths.has(stem + "." + ext)) return paths.get(stem + "." + ext);
    }
  }
  for (const f of files) {
    const bindings = new Map();
    for (const imp of f.imports) {
      const base = resolve(f, imp.module);
      const targets = new Set();
      for (const [local, remote] of imp.bindings) {
        const sub =
          f.py && remote !== "*"
            ? resolve(f, imp.module.replace(/([^.])$/, "$1.") + remote)
            : null;
        const target = sub || base;
        if (target && target !== f) {
          targets.add(target);
          bindings.set(local, [target, sub ? "*" : remote]);
        }
      }
      if (!targets.size && base && base !== f) targets.add(base);
      imp.targets = [...targets].map((t) => t.path);
      for (const t of targets) {
        if (!f.links.includes(t.path)) f.links.push(t.path);
        if (!t.incoming.includes(f.path)) t.incoming.push(f.path);
      }
    }
    for (const call of f.calls) {
      const root = bindings.has(call.name)
        ? call.name
        : call.name.split(".").slice(0, -1).join(".") || call.name;
      if (
        bindings.has(root) &&
        root !== call.name &&
        bindings.get(root)[1] !== "*"
      )
        continue;
      const [target, remote] = bindings.get(root) || [f, call.name];
      const name = remote === "*" ? call.name.slice(root.length + 1) : remote;
      const candidates = target.symbols.filter((s) =>
        name === "default" ? s.isDefault : s.name === name,
      );
      if (candidates.length === 1) {
        call.path = target.path;
        call.start = candidates[0].start;
      }
    }
  }
  const rank = (f) =>
    f.error
      ? -100
      : f.entry
        ? 100
        : /(^|\/)(main|index|app|__main__)\.\w+$/i.test(f.path)
          ? f.incoming.length
            ? 35
            : 80
          : (!f.incoming.length ? 30 : 0) + Math.min(f.links.length, 25);
  const sorted = [...files].sort(
    (a, b) => rank(b) - rank(a) || a.path.localeCompare(b.path),
  );
  const order = [],
    seen = new Set();
  function visit(f) {
    if (seen.has(f.path)) return;
    seen.add(f.path);
    order.push(f);
    for (const p of f.links) visit(paths.get(p));
  }
  sorted.forEach(visit);
  return order;
}
export function info([line, k, a, b]) {
  const entries = {
    assign: [0, "Affectation", "Associe " + a + " au résultat de " + b + "."],
    update: [
      5,
      "Mise à jour",
      "Modifie " + a + " à partir de sa valeur et de " + b + ".",
    ],
    if: [
      1,
      "Condition",
      "Évalue " + a + " pour décider si le bloc doit être exécuté.",
    ],
    for: [
      2,
      "Parcours",
      "Pour chaque élément de " +
        b +
        ", donne une nouvelle valeur à " +
        a +
        ".",
    ],
    while: [2, "Boucle", "Répète le bloc tant que " + a + " est vrai."],
    loop: [2, "Boucle", "Répète le bloc avec une mise à jour à chaque tour."],
    collection: [3, "Collection", "Construit une collection de données."],
    index: [3, "Accès", "Utilise " + b + " comme indice ou clé de " + a + "."],
    def: [
      4,
      "Fonction",
      "Définit " + a + ". Son corps sera exécuté lors d’un appel.",
    ],
    class: [
      null,
      "Classe",
      "Déclare la classe " + a + " pour regrouper état et comportements.",
    ],
    return: [
      4,
      "Retour",
      "Termine cet appel de fonction et renvoie " + a + ".",
    ],
    call: [4, "Appel", "Appelle " + a + " avec les arguments indiqués."],
    print: [0, "Affichage", "Affiche les valeurs dans la console."],
    entry: [
      null,
      "Point d’entrée",
      "Ce bloc se lance quand Python exécute ce module comme programme principal.",
    ],
    import: [null, "Dépendance", "Déclare un lien avec le module " + a + "."],
    try: [
      null,
      "Exceptions",
      "Délimite le bloc dont les erreurs peuvent être traitées.",
    ],
    await: [
      null,
      "Asynchrone",
      "Attend la résolution de l’opération asynchrone.",
    ],
  };
  const [lesson, label, why] = entries[k];
  return { line, lesson, label, why };
}

export function challenge(file, line) {
  const facts = file.facts.filter(([n]) => n === line);
  const fact = facts.find(([, k]) =>
    [
      "if",
      "while",
      "for",
      "return",
      "def",
      "assign",
      "call",
      "import",
      "print",
    ].includes(k),
  );
  const s = file.lines[line - 1];
  if (!fact || !s || s.length > 200) return null;
  const [, k, a, b] = fact;
  const candidate = {
    if: a,
    while: a,
    for: b,
    return: a,
    def: a,
    assign: b,
    call: a,
    import: a,
    print: a,
  }[k];
  if (!candidate || !s.includes(candidate) || candidate.length > 60)
    return null;
  const idx = ["assign", "return", "if", "while", "for", "import"].includes(k)
    ? s.lastIndexOf(candidate)
    : /^(def|class|async|function)\s/.test(s.trimStart()) && k === "def"
      ? s.indexOf(candidate, s.indexOf(" ", s.search(/\S/)) + 1)
      : s.indexOf(candidate);
  if (
    idx < 0 ||
    (/\w/.test(candidate[0]) && /\w/.test(s[idx - 1] || "")) ||
    (/\w/.test(candidate.at(-1)) && /\w/.test(s[idx + candidate.length] || ""))
  )
    return null;
  return {
    before: s.slice(0, idx),
    after: s.slice(idx + candidate.length),
    answer: candidate,
    why: info(fact).why,
  };
}

export function context(file, line, depth) {
  const scope = file.symbols
    .filter((s) => s.start <= line && s.end >= line)
    .at(-1);
  const start = Math.max(scope?.start ?? 1, line - 7),
    end = Math.min(
      file.lines.length,
      scope?.end ?? file.lines.length,
      line + 8,
    );
  const excerpt = file.lines
    .slice(start - 1, end)
    .map((text, i) => ({ line: start + i, text: text.slice(0, 200) }));
  return {
    path: file.path,
    focus: line,
    depth,
    excerpt,
    scope: scope?.name,
    links: file.calls
      .filter((c) => c.line >= start && c.line <= end && c.path)
      .slice(0, 5)
      .map((c) => [c.name, c.path, c.start]),
  };
}
export function routes(files) {
  const paths = files.filter((f) => !f.error).map((f) => f.path);
  const questions = [],
    seen = new Set();
  for (const file of files)
    for (const call of file.calls) {
      if (!call.path || call.path === file.path || !paths.includes(call.path))
        continue;
      const key = JSON.stringify([file.path, call.name, call.path]);
      if (seen.has(key)) continue;
      seen.add(key);
      const options = [
        ...new Set([call.path, file.path, ...file.links, ...paths]),
      ]
        .slice(0, 4)
        .sort();
      questions.push({
        from: file.path,
        line: call.line,
        code: file.lines[call.line - 1],
        name: call.name,
        to: call.path,
        start: call.start,
        options,
      });
      if (questions.length === 10) return questions;
    }
  return questions;
}
export function simulate(expression, inputs) {
  const [a, b] = expression.args.map((v) =>
    typeof v === "string" ? inputs.get(v) : v,
  );
  if (![a, b].every((v) => Number.isSafeInteger(v) && Math.abs(v) <= 1000000))
    return "Entre des entiers entre −1 000 000 et 1 000 000.";
  switch (expression.op) {
    case "+":
      return a + b;
    case "-":
      return a - b;
    case "*":
      return a * b;
    case "/":
      return b === 0 ? "Division par zéro" : a / b;
    default:
      return "Opération non prise en charge";
  }
}
