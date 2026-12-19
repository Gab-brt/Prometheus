// Separate worker. Only the explicit Run action sends a snippet here.
importScripts("/python/pyodide.js");
const runtime = loadPyodide({ indexURL: location.origin + "/python/" });
runtime
  .then(() => postMessage({ ready: true }))
  .catch((e) => {
    throw e;
  });
onmessage = async ({ data }) => {
  try {
    const py = await runtime;
    py.globals.set("snippet", typeof data === "string" ? data : data.code);
    py.globals.set("exercise", data.exercise ?? -1);
    const result = py.runPython(String.raw`
import ast, io, contextlib, traceback, json, sys
def simulate(source):
    allowed = set("range print enumerate len int float str bool sum min max list tuple sorted abs round reversed zip".split())
    class LimitedOutput(io.StringIO):
        def write(self, text):
            if self.tell()+len(text)>6000: raise ValueError("Sortie trop longue")
            return super().write(text)
    frames, output = [], LimitedOutput()
    def trace(f,event,arg):
        if f.f_code.co_filename == '<atelier>' and event in ('line','return') and len(frames)<100:
            variables = {k:repr(v)[:70] for k,v in list(f.f_locals.items())[:12] if not k.startswith('_') and not callable(v)}
            frames.append(dict(line=f.f_lineno, values=variables, out=output.getvalue()[-200:], end=event=='return'))
        return trace
    try:
        tree=ast.parse(source,filename='<atelier>')
        for n in ast.walk(tree):
            if isinstance(n,(ast.Import,ast.ImportFrom,ast.Attribute,ast.ClassDef,ast.With,ast.AsyncWith,ast.Pow,ast.LShift)) or isinstance(n,ast.Name) and n.id.startswith('__'):
                raise ValueError("Ligne %s : cette opération dépasse le Python de base de l’atelier." % n.lineno)
        env={'__builtins__':{k:getattr(__import__('builtins'),k) for k in allowed}}
        with contextlib.redirect_stdout(output):
            sys.settrace(trace)
            try: exec(compile(tree,'<atelier>','exec'),env)
            finally: sys.settrace(None)
        valid=True
        if exercise==0:
            valid=env.get('points')==17
        elif exercise==1:
            valid=env.get('note')==10
            for value, expected in [(7,'0'),(15,'1')]:
                other=ast.parse(source)
                for node in ast.walk(other):
                    if isinstance(node,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='note' for t in node.targets):
                        node.value=ast.Constant(value)
                probe=LimitedOutput()
                with contextlib.redirect_stdout(probe):
                    exec(compile(ast.fix_missing_locations(other),'<atelier>','exec'),{'__builtins__':env['__builtins__']})
                valid=valid and probe.getvalue().strip()==expected
        elif exercise in (2,5):
            valid=any(isinstance(t,ast.For) for t in ast.walk(tree))
            if exercise==5: valid=valid and env.get('total')==15
        elif exercise==3:
            valid=env.get('notes')==[9,14,17]
        elif exercise=='final':
            valid=any(isinstance(t,ast.While) and any(isinstance(c,ast.Call) and isinstance(c.func,ast.Name) and c.func.id=='print' for c in ast.walk(t)) for t in ast.walk(tree))
        elif exercise==4:
            with contextlib.redirect_stdout(LimitedOutput()):
                valid=all(env['triple'](x)==3*x for x in (-1,0,4,7))
        return dict(out=output.getvalue().strip(),frames=frames,valid=valid)
    except Exception as e:
        lines=[f.lineno for f in traceback.extract_tb(e.__traceback__) if f.filename=='<atelier>']
        line=getattr(e,'lineno',None) or (lines[-1] if lines else None)
        return dict(error=('Ligne %s · '%line if line else '')+type(e).__name__+' · '+str(e))
json.dumps(simulate(snippet))
`);
    postMessage(JSON.parse(result));
  } catch (e) {
    postMessage({ error: String(e) });
  }
};
