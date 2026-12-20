// Separate from runner.js: never import or evaluate a project as a program.
let py;
async function python(code) {
  if (!py) {
    importScripts("/python/pyodide.js");
    py = await loadPyodide({ indexURL: location.origin + "/python/" });
    const response = await fetch("/analysis.py");
    if (!response.ok) throw Error("Analyseur Python indisponible");
    py.runPython(await response.text());
  }
  py.globals.set("project_source", code);
  return JSON.parse(py.runPython("inspect_module(project_source)"));
}
function javascript(path, code) {
  if (!self.ts) importScripts("/typescript.js");
  const t = self.ts;
  const file = t.createSourceFile(path, code, t.ScriptTarget.Latest, true);
  const at = (pos) => file.getLineAndCharacterOfPosition(pos).line + 1;
  const err = file.parseDiagnostics[0];
  if (err)
    return {
      error:
        "Ligne " +
        at(err.start || 0) +
        " · " +
        t.flattenDiagnosticMessageText(err.messageText, " "),
    };
  const facts = [],
    symbols = [],
    imports = [],
    calls = [];
  const text = (n) => n?.getText(file).slice(0, 120) || "";
  const fail = () => {
    throw Error("Module trop complexe.");
  };
  function visit(n) {
    if (symbols.length + imports.length + calls.length > 2000) fail();
    const line = at(n.getStart(file));
    const fact = (kind, a = "", b = "") => {
      if (facts.length < 1500) facts.push([line, kind, a, b]);
    };
    const cls = t.isClassDeclaration(n);
    const fn =
      t.isFunctionDeclaration(n) ||
      t.isMethodDeclaration(n) ||
      t.isArrowFunction(n) ||
      t.isFunctionExpression(n);
    const name = text(n.name) || (fn ? text(n.parent.name) : "");
    if ((fn || cls) && name) {
      symbols.push({
        kind: cls ? "classe" : "fonction",
        isDefault: n.modifiers?.some(
          (m) => m.kind === t.SyntaxKind.DefaultKeyword,
        ),
        name,
        start: line,
        end: at(n.end),
        args: n.parameters?.map(text).join(", ").slice(0, 120) || "",
      });
      fact(cls ? "class" : "def", name);
    } else if (
      t.isImportDeclaration(n) ||
      (t.isExportDeclaration(n) && n.moduleSpecifier)
    ) {
      const bindings = [],
        c = n.importClause,
        named = c?.namedBindings;
      if (c?.name) bindings.push([text(c.name), "default"]);
      if (named?.name) bindings.push([text(named.name), "*"]);
      for (const e of named?.elements || [])
        bindings.push([text(e.name), text(e.propertyName || e.name)]);
      imports.push({ line, module: n.moduleSpecifier.text, bindings });
      fact("import", n.moduleSpecifier.text);
    } else if (t.isCallExpression(n)) {
      const fn = text(n.expression);
      if (
        ["require", "import"].includes(fn) &&
        n.arguments[0] &&
        t.isStringLiteral(n.arguments[0])
      ) {
        imports.push({ module: n.arguments[0].text, line, bindings: [] });
        fact("import", n.arguments[0].text);
      } else {
        calls.push({ name: fn, line });
        fact(fn === "console.log" ? "print" : "call", fn);
      }
    } else if (
      t.isVariableDeclaration(n) &&
      n.initializer &&
      !t.isArrowFunction(n.initializer)
    )
      fact("assign", name, text(n.initializer));
    else if (t.isReturnStatement(n))
      fact("return", text(n.expression) || "undefined");
    else if (t.isIfStatement(n)) fact("if", text(n.expression));
    else if (t.isWhileStatement(n)) fact("while", text(n.expression));
    else if (t.isForOfStatement(n))
      fact("for", text(n.initializer), text(n.expression));
    else if (t.isForStatement(n)) fact("loop", text(n.condition));
    else if (t.isAwaitExpression(n)) fact("await");
    else if (t.isArrayLiteralExpression(n) || t.isObjectLiteralExpression(n))
      fact("collection");
    else if (t.isElementAccessExpression(n))
      fact("index", text(n.expression), text(n.argumentExpression));
    else if (t.isTryStatement(n)) fact("try");
    t.forEachChild(n, visit);
  }
  visit(file);
  return { facts, symbols, imports, calls };
}
onmessage = async ({ data: files }) => {
  for (const [index, { path, code }] of files.entries()) {
    try {
      const result = path.endsWith(".py")
        ? await python(code)
        : javascript(path, code);
      postMessage({ index, result });
    } catch (e) {
      postMessage({
        index,
        result: {
          error: "Lecture impossible · " + String(e.message).slice(0, 120),
        },
      });
    }
  }
};
