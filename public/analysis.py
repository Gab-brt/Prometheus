"""Static index only. Project files are always passed as data."""
import ast
import json

def short(node):
    return ast.unparse(node)[:120]

def numeric_assignment(n):
    """Describe a single operation. No calls, attribute access or evaluation."""
    if not isinstance(n, ast.Assign) or len(n.targets) != 1 or not isinstance(n.targets[0], ast.Name):
        return
    expr = n.value
    if not isinstance(expr, ast.BinOp):
        return
    op = {ast.Add: "+", ast.Sub: "-", ast.Mult: "*", ast.Div: "/"}.get(type(expr.op))
    if not op:
        return
    args = []
    for arg in (expr.left, expr.right):
        if isinstance(arg, ast.Name):
            args.append(arg.id)
        elif isinstance(arg, ast.Constant) and type(arg.value) is int and abs(arg.value) <= 1000000:
            args.append(arg.value)
        else:
            return
    return dict(target=n.targets[0].id, op=op, args=args, line=n.lineno)

def inspect_module(source):
    try:
        tree = ast.parse(source)
    except SyntaxError as e:
        return json.dumps(dict(error=f"Ligne {e.lineno} · {e.msg}"))
    symbols, imports, calls, facts = [], [], [], []
    entry = None
    math = []
    def fact(n, kind, value="", detail=""):
        if len(facts) < 1500:
            facts.append([n.lineno, kind, value[:120], detail[:120]])

    for n in ast.walk(tree):
        if len(facts)>=1500: raise ValueError("Trop d’instructions dans ce fichier")
        if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            cls = isinstance(n, ast.ClassDef)
            symbols.append(dict(name=n.name, start=n.lineno, end=n.end_lineno,
                kind="classe" if cls else "fonction", args="" if cls else short(n.args),
                doc=(ast.get_docstring(n) or "")[:280]))
            fact(n, "class" if cls else "def", n.name)
        elif isinstance(n, ast.Import):
            for a in n.names:
                imports.append(dict(module=a.name, line=n.lineno, bindings=[[a.asname or a.name,"*"]]))
            fact(n, "import", n.names[0].name)
        elif isinstance(n, ast.ImportFrom):
            module = "." * n.level + (n.module or "")
            imports.append(dict(module=module,line=n.lineno,bindings=[[a.asname or a.name,a.name] for a in n.names]))
            fact(n, "import", module)
        elif isinstance(n, ast.Call):
            name = short(n.func)
            calls.append(dict(name=name,line=n.lineno))
            fact(n, "print" if name=="print" else "call", name)
        elif isinstance(n, ast.Return):
            fact(n, "return", short(n.value) if n.value else "None")
        elif isinstance(n, (ast.For, ast.AsyncFor)):
            fact(n, "for", short(n.target), short(n.iter))
        elif isinstance(n, (ast.If, ast.While)):
            condition = short(n.test)
            if isinstance(n, ast.If) and condition in ("__name__ == '__main__'", "'__main__' == __name__"):
                entry = n.lineno
                fact(n, "entry")
            else:
                fact(n, "if" if isinstance(n, ast.If) else "while", condition)
        elif isinstance(n, ast.AugAssign):
            fact(n, "update", short(n.target), short(n.value))
        elif isinstance(n, (ast.Assign, ast.AnnAssign)):
            expression = numeric_assignment(n)
            if expression:
                math.append(expression)
            if n.value:
                fact(n, "assign", short(n.targets[0] if isinstance(n,ast.Assign) else n.target), short(n.value))
        elif isinstance(n, (ast.List, ast.Dict, ast.ListComp, ast.Set, ast.DictComp)):
            fact(n, "collection")
        elif isinstance(n, ast.Subscript):
            fact(n, "index", short(n.value), short(n.slice))
        elif isinstance(n, ast.Try):
            fact(n, "try")
        elif isinstance(n, ast.Await):
            fact(n, "await")
        if len(symbols)+len(calls)+len(imports)>2000:
            return json.dumps(dict(error="Module trop complexe pour cette version."))
    return json.dumps(dict(symbols=symbols, imports=imports, calls=calls, facts=facts,
        entry=entry, arithmetic=math, doc=(ast.get_docstring(tree) or "")[:300]))
