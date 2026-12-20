import React, { useEffect, useRef, useState } from "react";
import {
  FolderOpen,
  Files,
  ArrowLeft,
  ArrowRight,
  FileCode2,
  Route,
  Braces,
  ScanLine,
  Sparkles,
  Play,
  X,
} from "lucide-react";
import { analyze } from "./projectLoader.mjs";
import {
  simulate,
  routes,
  collect,
  demo,
  challenge,
  context,
  info,
} from "./reverse.mjs";
import { api } from "./service.mjs";
import "./reverse.css";

export default function Projects({
  children,
  project,
  setProject,
  select,
  lab,
}) {
  const [docs, showDocs] = useState(false);
  const [status, report] = useState("");
  const [busy, working] = useState(false);
  const folder = useRef(),
    files = useRef(),
    job = useRef();
  useEffect(() => () => job.current?.abort(), []);
  async function open(input) {
    const ctrl = new AbortController();
    job.current = ctrl;
    working(true);
    report("Lecture des fichiers…");
    try {
      const { files, skipped } = input
        ? await collect(input)
        : { files: demo, skipped: [] };
      if (!files.length)
        throw Error(
          "Aucun fichier compatible. Choisis du code Python, JavaScript ou TypeScript en UTF-8 de moins de 300 ko par fichier.",
        );
      report("Analyse locale…");
      const result = await analyze(
        files,
        (n) => report("Analyse · " + n + " / " + files.length),
        ctrl.signal,
      );
      const first = result[0];
      setProject({
        files: result,
        name: input
          ? input[0].webkitRelativePath?.split("/")[0] || input[0].name
          : "Tempo · Démo",
        skipped,
        path: first.path,
        line: first.entry || first.facts[0]?.[0] || 1,
        history: [],
      });
      report("");
    } catch (e) {
      report(e.message);
    } finally {
      working(false);
    }
  }
  function pick(e) {
    const input = [...e.target.files];
    e.target.value = "";
    if (input.length) open(input);
  }
  return (
    <>
      <div className="rlTabs">
        <button aria-pressed={!docs} onClick={() => showDocs(false)}>
          <Route />
          Reverse Learning
        </button>
        <button aria-pressed={docs} onClick={() => showDocs(true)}>
          <Files />
          Mes documents
        </button>
      </div>
      {docs ? (
        children
      ) : (
        <div className="rl">
          {project ? (
            <Reader {...{ project, setProject, select, lab }} />
          ) : (
            <div className="rlCard rlIntro">
              <div className="rlTag">
                <ScanLine /> Reverse Learning · Bêta
              </div>
              <h1>Comprendre ton code</h1>
              <p>
                Pars du point d’entrée, suis les appels de fonctions et retrouve
                les instructions qui font tourner ton projet.
              </p>
              <div className="rlActions">
                <input
                  hidden
                  ref={folder}
                  type="file"
                  multiple
                  webkitdirectory=""
                  onChange={pick}
                />
                <input
                  hidden
                  ref={files}
                  type="file"
                  multiple
                  accept=".py,.js,.ts,.jsx,.tsx,.mjs,.cjs,.mts,.cts"
                  onChange={pick}
                />
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => folder.current.click()}
                >
                  <FolderOpen />
                  Choisir un dossier
                </button>
                <button disabled={busy} onClick={() => files.current.click()}>
                  <FileCode2 />
                  Fichiers
                </button>
                <button disabled={busy} onClick={() => open()}>
                  <Play />
                  Explorer la démo
                </button>
              </div>
              <p role="status">{status}</p>
              {busy && (
                <button onClick={() => job.current.abort()}>Annuler</button>
              )}
              <small>
                Python · JavaScript · TypeScript · 200 fichiers maximum · 5 Mo
                au total
                <br />
                Lecture locale en mémoire. Aucun fichier du projet n’est exécuté
                ni modifié.
              </small>
            </div>
          )}
        </div>
      )}
    </>
  );
}

function Reader({ project: p, setProject, select, lab }) {
  const [filter, search] = useState("");
  const [practice, train] = useState(false);
  const [offset, scroll] = useState(null);
  const { files, name, path, line, skipped, history } = p;
  const f = files.find((x) => x.path === path);
  const facts = f.facts.filter(([n]) => n === line).map(info);
  const actions = f.calls.filter((c) => c.line === line && c.path);
  const ex = challenge(f, line);
  const expression = f.arithmetic?.find((x) => x.line === line);
  const questions = React.useMemo(() => routes(files), [files]);
  const links = files.reduce((n, x) => n + x.links.length, 0);
  const defs = files.reduce((n, x) => n + x.symbols.length, 0);
  const count = (n, label) => n + " " + label + (n > 1 ? "s" : "");
  const start = offset ?? Math.max(0, Math.min(f.lines.length - 13, line - 6));
  const end = Math.min(start + 13, f.lines.length);
  const matches = files.filter((x) =>
    x.path.toLowerCase().includes(filter.toLowerCase()),
  );
  const errors = files.filter((x) => x.error);
  function go(path, n, back = false) {
    const target = files.find((x) => x.path === path);
    const next = n || target.entry || target.facts[0]?.[0] || 1;
    if (path === p.path && next === line) {
      scroll(null);
      train(false);
      return;
    }
    setProject({
      ...p,
      path,
      line: next,
      history: back
        ? history.slice(0, -1)
        : [...history.slice(-39), [p.path, line]],
    });
    if (p.path !== path || next <= start || next > end) scroll(null);
    train(false);
  }
  if (practice === "quiz")
    return <Quiz questions={questions} go={go} close={() => train(false)} />;
  if (practice && ex)
    return <Exercise {...{ ex, f, line }} close={() => train(false)} />;
  return (
    <>
      <div className="rlActions">
        <h2>{name}</h2>
        {questions.length > 0 && (
          <button onClick={() => train("quiz")}>
            <Route />
            Quiz sur les appels
          </button>
        )}
        <button className="rlEnd" onClick={() => setProject(null)}>
          <X />
          Fermer le projet
        </button>
      </div>
      <p className="rlSummary">
        {count(files.length, "fichier")} · {count(links, "lien")} interne
        {links > 1 ? "s" : ""} · {count(defs, "définition")}
      </p>
      {(skipped.length > 0 || errors.length > 0) && (
        <details className="rlWarn">
          <summary>
            Analyse partielle · {errors.length} en erreur · {skipped.length}{" "}
            ignoré(s)
          </summary>
          {errors.map((x) => (
            <p key={x.path}>
              {x.path} · {x.error}
            </p>
          ))}
          {skipped.length > 0 && (
            <p>Limites, doublons ou encodage · {skipped.join(", ")}</p>
          )}
        </details>
      )}
      <div className="rlGrid">
        <div className="rlCard rlSide">
          <div className="rlTag">
            <Route />
            Ordre de lecture
          </div>
          <input
            aria-label="Filtrer les fichiers"
            placeholder="Filtrer les fichiers"
            value={filter}
            onChange={(e) => search(e.target.value)}
          />
          <div className="rlList">
            {matches.map((x) => (
              <button
                key={x.path}
                aria-pressed={x.path === path}
                onClick={() => go(x.path)}
              >
                <FileCode2 />
                <span>
                  {x.path}
                  {x.error ? (
                    <small>Erreur</small>
                  ) : x === files[0] ? (
                    <small>Départ suggéré</small>
                  ) : null}
                </span>
              </button>
            ))}
            {!matches.length && <small>Aucun résultat</small>}
          </div>
          <h4>Importe</h4>
          {f.links.map((x) => (
            <button key={x} onClick={() => go(x)}>
              <ArrowRight />
              {x}
            </button>
          ))}
          {!f.links.length && <small>Aucun lien interne détecté</small>}
          {f.incoming.length > 0 && (
            <>
              <h4>Importé par</h4>
              {f.incoming.map((x) => (
                <button key={x} onClick={() => go(x)}>
                  <ArrowLeft />
                  {x}
                </button>
              ))}
            </>
          )}
          {f.imports.some((i) => !i.targets.length) && (
            <details>
              <summary>Externes ou non résolus</summary>
              <p>
                {f.imports
                  .filter((i) => !i.targets.length)
                  .map((i) => i.module)
                  .join(", ")}
              </p>
            </details>
          )}
          <h4>Définitions</h4>
          <div className="rlList">
            {f.symbols.map((s, i) => (
              <button key={i} title={s.doc} onClick={() => go(path, s.start)}>
                <Braces />
                {s.name} · L{s.start}
              </button>
            ))}
            {!f.symbols.length && <small>Aucune définition repérée</small>}
          </div>
        </div>
        <div className="rlMain">
          <div className="rlCard">
            <div className="rlActions">
              <button
                aria-label="Retour à la sélection précédente"
                disabled={!history.length}
                onClick={() => go(...history.at(-1), true)}
              >
                <ArrowLeft />
              </button>
              <strong>{path}</strong>
              <form
                className="rlEnd"
                key={path + ":" + line}
                onSubmit={(e) => {
                  e.preventDefault();
                  scroll(null);
                  go(path, Number(e.target.elements.num.value));
                }}
              >
                <label>
                  Ligne{" "}
                  <input
                    name="num"
                    type="number"
                    defaultValue={line}
                    required
                    min={1}
                    max={f.lines.length}
                  />
                </label>
              </form>
            </div>
            {f.error ? (
              <p className="rlWarn">{f.error}</p>
            ) : (
              f.doc && <p>{f.doc}</p>
            )}
            <div className="rlCode">
              {f.lines.slice(start, end).map((text, i) => (
                <button
                  key={start + i}
                  aria-pressed={start + i + 1 === line}
                  onClick={() => go(path, start + i + 1)}
                >
                  <span>{start + i + 1}</span>
                  {text || " "}
                </button>
              ))}
            </div>
            {f.lines.length > 13 && (
              <div className="rlActions">
                <button
                  disabled={!start}
                  onClick={() => {
                    const n = Math.max(0, start - 13);
                    go(path, n + 1);
                    scroll(n);
                  }}
                >
                  Précédent
                </button>
                <small>
                  {start + 1} – {end} / {f.lines.length}
                </small>
                <button
                  disabled={end === f.lines.length}
                  onClick={() => {
                    go(path, end + 1);
                    scroll(end);
                  }}
                >
                  Suivant
                </button>
              </div>
            )}
          </div>
          <div className="rlCard">
            <div className="rlActions">
              <div className="rlTag">
                Ligne {line} · {facts[0]?.label || "Lecture"}
              </div>
              {ex && (
                <button className="primary rlEnd" onClick={() => train(true)}>
                  À toi de jouer <ArrowRight />
                </button>
              )}
            </div>
            {facts.length ? (
              facts.slice(0, 4).map((a, i) => <p key={i}>{a.why}</p>)
            ) : (
              <p>
                Sélectionne une instruction dans le code pour voir son rôle.
              </p>
            )}
            <div className="rlActions">
              {actions.map((c, i) => (
                <button key={i} onClick={() => go(c.path, c.start)}>
                  {c.name} <ArrowRight /> {c.path} · L{c.start}
                </button>
              ))}
              {f.py && facts[0]?.lesson != null && (
                <button onClick={() => select(facts[0].lesson)}>
                  Revoir la notion
                </button>
              )}
              {f.py && (
                <button
                  onClick={() => {
                    if (
                      confirm(
                        "Remplacer le brouillon de l’atelier par une copie locale de ce fichier (5 000 premiers caractères) ? Les autres modules ne seront pas importés.",
                      )
                    )
                      lab(f.code.slice(0, 5000));
                  }}
                >
                  Copier dans l’atelier
                </button>
              )}
            </div>
            {expression && (
              <Simulation key={path + ":" + line} expression={expression} />
            )}
            <Tutor key={path + ":" + line} {...{ f, line }} />
          </div>
        </div>
      </div>
    </>
  );
}

function Exercise({ f, line, ex, close }) {
  const [value, set] = useState(""),
    [tries, retry] = useState(0),
    [right, pass] = useState(false),
    [hint, help] = useState(false);
  const done = right || tries >= 3;
  return (
    <div className="rlCard rlIntro">
      <div className="rlTag">
        {f.path} · Ligne {line}
      </div>
      <h2>Retrouve le fragment manquant</h2>
      <p>Reconstitue la ligne exacte du projet. Tu as trois essais.</p>
      <pre>
        {f.lines.slice(Math.max(0, line - 4), line - 1).map((s) => s + "\n")}
        {ex.before}
        <mark>{done ? ex.answer : "…"}</mark>
        {ex.after}
        {"\n"}
        {f.lines.slice(line, line + 2).join("\n")}
      </pre>
      {!done && (
        <form
          className="rlActions"
          onSubmit={(e) => {
            e.preventDefault();
            if (value.trim() === ex.answer.trim()) pass(true);
            else retry(tries + 1);
          }}
        >
          <input
            aria-label="Fragment manquant"
            autoComplete="off"
            autoFocus
            required
            value={value}
            onChange={(e) => set(e.target.value)}
          />
          <button className="primary" disabled={!value.trim()}>
            Vérifier
          </button>
          <button type="button" onClick={() => help(true)}>
            Indice
          </button>
        </form>
      )}
      <div role="status">
        {done ? (
          <>
            <h3>
              {right ? "Fragment retrouvé !" : "Voici la ligne d’origine"}
            </h3>
            <p>{ex.why}</p>
          </>
        ) : (
          <>
            {tries > 0 && (
              <p>Le texte diffère du code d’origine. Essai {tries} sur 3.</p>
            )}
            {(tries > 0 || hint) && (
              <p>
                Le fragment contient {ex.answer.length} caractère(s).{" "}
                {tries >= 2 ? "Il commence par « " + ex.answer[0] + " »." : ""}
              </p>
            )}
          </>
        )}
      </div>
      <button onClick={close}>
        <ArrowLeft />
        Retour au code
      </button>
    </div>
  );
}

function Tutor({ f, line }) {
  const [models, list] = useState(null),
    [model, pick] = useState(""),
    [depth, mode] = useState("simple"),
    [busy, wait] = useState(false),
    [reply, show] = useState(null);
  async function load() {
    const m = await api("models").catch(() => []);
    list(m);
    pick(m[0] || "");
  }
  async function ask() {
    wait(true);
    show(null);
    try {
      show(
        (await api("tutor", { model, context: context(f, line, depth) })).reply,
      );
    } catch {
      show({ error: true });
    } finally {
      wait(false);
    }
  }
  return (
    <details
      onToggle={(e) => {
        if (e.currentTarget.open && !models) load();
      }}
    >
      <summary>
        <Sparkles />
        Tuteur IA local
      </summary>
      {!models ? (
        <p>Recherche des modèles…</p>
      ) : !model ? (
        <>
          <p>
            Aucun modèle local disponible. Ouvre Ollama avec un modèle de
            dialogue installé.
          </p>
          <button onClick={load}>Actualiser</button>
        </>
      ) : (
        <>
          <p>
            Seuls l’extrait (16 lignes maximum), les chemins et les liens utiles
            sont transmis à Ollama sur cet ordinateur. Vérifie les réponses dans
            le code.
          </p>
          <div className="rlActions">
            <select
              aria-label="Modèle local"
              value={model}
              disabled={busy}
              onChange={(e) => {
                pick(e.target.value);
                show(null);
              }}
            >
              {models.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
            <select
              aria-label="Niveau"
              value={depth}
              disabled={busy}
              onChange={(e) => {
                mode(e.target.value);
                show(null);
              }}
            >
              <option value="simple">Simple</option>
              <option value="technique">Technique</option>
            </select>
            <button disabled={busy} onClick={ask}>
              {busy ? "Analyse en cours…" : "Expliquer par IA"}
            </button>
          </div>
          <div aria-live="polite">
            {reply &&
              (reply.error ? (
                <p>
                  Réponse indisponible ou incomplète. Réessaie avec un modèle
                  compatible.
                </p>
              ) : (
                <div className="rlReply">
                  <h4>{reply.role}</h4>
                  <p>{reply.explanation}</p>

                  <strong>{reply.question}</strong>
                </div>
              ))}
          </div>
        </>
      )}
    </details>
  );
}
function Quiz({ questions, go, close }) {
  const [index, next] = useState(0),
    [choice, choose] = useState(null),
    [score, update] = useState(0);
  const q = questions[index];
  return (
    <div className="rlCard rlIntro">
      <div className="rlTag">
        Appels entre fichiers · {q ? index + 1 : questions.length} /{" "}
        {questions.length}
      </div>
      {q ? (
        <>
          <h2>Où le projet définit-il {q.name} ?</h2>
          <p>
            {q.from} · Ligne {q.line}
          </p>
          <pre>{q.code}</pre>
          <div className="rlActions">
            {q.options.map((x) => (
              <button
                key={x}
                disabled={!!choice}
                onClick={() => {
                  choose(x);
                  if (x === q.to) update(score + 1);
                }}
              >
                {x}
              </button>
            ))}
          </div>
          {choice && (
            <>
              <p role="status">
                {choice === q.to ? "Bien vu !" : "Tu as choisi " + choice + "."}{" "}
                L’appel part de {q.from}. La définition repérée se trouve dans{" "}
                {q.to}, ligne {q.start}.
              </p>
              <div className="rlActions">
                <button
                  className="primary"
                  onClick={() => {
                    choose(null);
                    next(index + 1);
                  }}
                >
                  {index + 1 === questions.length
                    ? "Voir mon score"
                    : "Question suivante"}
                </button>
                <button onClick={() => go(q.to, q.start)}>
                  Voir la définition
                </button>
              </div>
            </>
          )}
        </>
      ) : (
        <>
          <h2>
            {score} / {questions.length} réponses correctes
          </h2>
          <p>Relis les imports puis suis les appels jusqu’à leur définition.</p>
        </>
      )}
      <p>
        <button onClick={close}>Retour au code</button>
      </p>
    </div>
  );
}
function Simulation({ expression }) {
  const names = [
    ...new Set(expression.args.filter((x) => typeof x === "string")),
  ];
  const [values, set] = useState(
    () => new Map(names.map((n, i) => [n, i ? 2 : 10])),
  );
  const result = simulate(expression, values);
  return (
    <details>
      <summary>Simuler le calcul</summary>
      <p>
        Teste cette opération avec des entiers fictifs, indépendamment des
        conditions et du reste du programme.
      </p>
      <div className="rlActions">
        {names.map((n) => (
          <label key={n}>
            {n} ={" "}
            <input
              type="number"
              aria-label={n}
              value={values.get(n) ?? ""}
              onChange={(e) =>
                set(
                  new Map(values).set(
                    n,
                    e.target.value === "" ? null : e.target.valueAsNumber,
                  ),
                )
              }
            />
          </label>
        ))}
        <output>
          {expression.target} = {String(result)}
        </output>
      </div>
    </details>
  );
}
