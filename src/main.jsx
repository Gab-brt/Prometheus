import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  ChevronRight,
  ChevronLeft,
  Check,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  Play,
  CheckCircle2,
  CodeXml,
  Eye,
  Lightbulb,
  ArrowUpFromLine,
  Trash2,
  SquareTerminal,
} from "lucide-react";
import { lessons, targets, review } from "./lessons.mjs";
import { api, run, readDoc } from "./service.mjs";
import "@fontsource/nunito/latin-600.css";
import "@fontsource/nunito/latin-700.css";
import "@fontsource/nunito/latin-800.css";
import "@fontsource/nunito/latin-900.css";
import "./style.css";
import Projects from "./Projects.jsx";
import Practice from "./Practice.jsx";

import {
  Frame,
  Journey,
  Archipelago,
  RangeTask,
  SettingsView,
} from "./Journey.jsx";
import { paths, points, extra } from "./journey.mjs";
import "./night.css";
const root = createRoot(document.querySelector("#root"));
const bird = <img src="/phenix.svg" alt="" className="bird" />;
const map = (v, k, x) => ({ ...v, [k]: x });
let saves = Promise.resolve();
function App({ init }) {
  const [db, set] = useState({
    done: {},
    miss: [],
    cards: {},
    drafts: {},
    docs: [],
    id: 2,
    ...init,
  });
  const [project, setProject] = useState(null);
  const [page, go] = useState(0),
    [phase, step] = useState(null),
    [err, fail] = useState(false);
  const { id, done, miss } = db,
    L = lessons[id];
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id, page, phase]);
  useEffect(() => {
    saves = saves
      .catch(() => {})
      .then(() => api("state", db))
      .then(() => fail(false))
      .catch(() => fail(true));
  }, [db]);
  function patch(p) {
    set((d) => ({ ...d, ...(typeof p === "function" ? p(d) : p) }));
  }
  function record(kind, pass, details) {
    patch((d) =>
      pass
        ? { done: map(d.done, id, { ...d.done[id], [kind]: true }) }
        : {
            miss: [{ id, kind, details, time: Date.now() }, ...d.miss].slice(
              0,
              100,
            ),
          },
    );
  }
  function select(i, phase = null) {
    patch({ id: i });
    go(0);
    step(phase);
  }
  function lab(code) {
    patch({ lab: code });
    step(null);
    go(2);
  }
  function navigate(k) {
    go(k);
    step(null);
  }
  const path = paths[id],
    index = path.findIndex(([k]) => k === phase);
  const advance = () => step(path.find(([k]) => !done[id]?.[k])?.[0] ?? null);
  const current = phase === "final" ? extra.final : L;
  return (
    <Frame {...{ db, page, navigate, err }}>
      {page === 0 && !phase ? (
        <Journey key={id} {...{ db, select, step, navigate }} />
      ) : (
        <main>
          {page === 0 ? (
            <section key={id + phase}>
              <div className="row lessonHead">
                <button onClick={() => step(null)}>
                  <ArrowLeft />
                  Parcours
                </button>
                <span>
                  {path[index][1]} · {index + 1} / {path.length}
                </span>
              </div>
              {phase === "see" ? (
                <Observe {...{ L, id, record, advance }} />
              ) : phase === "range" ? (
                <RangeTask {...{ record, advance }} />
              ) : phase === "quiz" || phase === "while" ? (
                <Quiz
                  {...{ record, advance, phase }}
                  L={phase === "while" ? extra.while : L}
                />
              ) : (
                <Editor
                  L={current}
                  {...{ db, patch, record, advance, phase }}
                />
              )}
            </section>
          ) : page === 1 ? (
            <Projects {...{ db, patch, project, setProject, select, lab }}>
              <Docs {...{ db, patch, lab, select }} />
            </Projects>
          ) : page === 2 ? (
            <Editor db={db} patch={patch} />
          ) : page === 3 ? (
            <Cards {...{ db, patch, select }} />
          ) : page === 4 ? (
            <Stats {...{ done, miss, select, patch }} />
          ) : page === 5 ? (
            <Archipelago {...{ db, select }} />
          ) : (
            <SettingsView {...{ db, patch }} />
          )}
        </main>
      )}
    </Frame>
  );
}
function Intro({ title, children }) {
  return (
    <>
      <h1>{title}</h1>
      <p className="sub">{children}</p>
    </>
  );
}
function Code({ src, line }) {
  return (
    <div className="code">
      {src.split("\n").map((s, i) => (
        <div className={i + 1 === line ? "lit" : ""} key={i}>
          <em>{i + 1}</em>
          <code>
            {s
              .split(
                /(\b(?:if|while|for|in|else|def|return|print|range|\d+)\b)/g,
              )
              .map((w, j) => (
                <span
                  key={j}
                  className={
                    j % 2
                      ? /^\d/.test(w)
                        ? "num"
                        : ["print", "range"].includes(w)
                          ? "fun"
                          : "kw"
                      : ""
                  }
                >
                  {w}
                </span>
              ))}
          </code>
        </div>
      ))}
    </div>
  );
}
function Observe({ L, id, advance, record }) {
  const [i, jump] = useState(0),
    [play, toggle] = useState(false);
  const n = L.values.length,
    last = i === n - 1;
  function move(j) {
    jump(j);
    if (j === n - 1) {
      toggle(false);
      record("see", true);
    }
  }
  useEffect(() => {
    if (play) {
      const t = setTimeout(() => move(i + 1), 1450);
      return () => clearTimeout(t);
    }
  }, [i, play]);
  const out =
    id === 2 || id === 3
      ? L.values.slice(0, i + 1).join("  ")
      : last
        ? L.values[i]
        : "…";
  return (
    <>
      <Intro title={L.title}>{L.why}</Intro>
      <article className="demo">
        <div className="terminal">
          <div className="row cap">
            <CodeXml /> Code Python <span className="right dots">•••</span>
          </div>
          <Code src={L.src} line={L.lines[i]} />
          <div className="out">
            <div className="row cap">
              <SquareTerminal /> Sortie
            </div>
            <code>{out}</code>
          </div>
        </div>
        <div className="scene">
          <div className="row cap">
            <Eye />
            Visualisation
            <span className="right pill">
              {id === 2 ? "Tour" : "Étape"} {i + 1} / {n}
            </span>
          </div>
          <div className="stage">
            <div className="blocks">
              <img
                src="/phenix.svg"
                alt="Phénix"
                style={{ left: ((i + 0.5) * 100) / n + "%" }}
              />
              {L.values.map((v, k) => (
                <button
                  key={k}
                  className={"block " + (i === k ? "now" : k < i ? "past" : "")}
                  onClick={() => {
                    toggle(false);
                    move(k);
                  }}
                  aria-label={"Étape " + (k + 1)}
                >
                  <b>{v}</b>
                </button>
              ))}
            </div>
          </div>
          <strong className="val">
            {L.label ? L.label + " = " + L.values[i] : "Étape " + (i + 1)}
          </strong>
        </div>
      </article>
      <div className="note">
        {bird}
        <div>
          <strong>À retenir</strong>
          <div aria-live="polite">{L.notes[i]}</div>
        </div>
      </div>
      <div className="row actions">
        <button
          onClick={() => {
            toggle(false);
            move(0);
          }}
        >
          <RotateCcw />
          Rejouer
        </button>
        <button
          disabled={i === 0}
          onClick={() => {
            toggle(false);
            move(i - 1);
          }}
          aria-label="Retour"
        >
          <ChevronLeft />
        </button>
        {!last && (
          <button onClick={() => toggle(!play)}>
            <Play />
            {play ? "Pause" : "Lecture auto"}
          </button>
        )}
        <button
          className="primary right"
          onClick={() => {
            toggle(false);
            last ? advance() : move(i + 1);
          }}
        >
          {last ? "Suite" : id === 2 ? "Tour suivant" : "Étape suivante"}
          <ArrowRight />
        </button>
      </div>
    </>
  );
}
function Quiz({ L, record, advance, phase }) {
  const [choice, pick] = useState(null),
    [wrong, setWrong] = useState([]),
    [ok, pass] = useState(false),
    [hint, help] = useState(false);
  const done = ok || wrong.length === 3;
  function check() {
    const good = choice === L.ok;
    record(phase, good, L.choices[choice]);
    if (good) pass(true);
    else setWrong([...wrong, choice]);
    pick(null);
  }
  return (
    <>
      <Intro title={L.hint ? L.intro : "Que va afficher ce programme ?"}>
        Tentative {Math.min(wrong.length + 1, 3)} sur 3 · Lis le programme avant
        de choisir une réponse.
      </Intro>
      <div className="terminal">
        <Code src={L.q} />
      </div>
      <div className="choices">
        {L.choices.map((s, k) => (
          <button
            key={k}
            className={
              done && k === L.ok
                ? "good"
                : wrong.includes(k)
                  ? "bad"
                  : choice === k
                    ? "selected"
                    : ""
            }
            disabled={done}
            onClick={() => pick(k)}
          >
            <b>{"ABC"[k]}</b>
            {s}
          </button>
        ))}
      </div>
      {(hint || wrong.length > 0 || done) && (
        <div className="note">
          {bird}
          <div>
            <strong>
              {ok
                ? "Exact !"
                : done
                  ? "Correction"
                  : wrong.length
                    ? "Essaie encore"
                    : "Indice"}
            </strong>
            <div>
              {done
                ? L.ex
                : wrong.length >= 2
                  ? L.back
                  : (L.hint ??
                    [
                      "Repère la valeur de x juste avant la multiplication.",
                      "Le signe > accepte-t-il l’égalité ?",
                      "Identifie le départ, la borne exclue et le pas.",
                      "À quel indice commence la liste ?",
                      "Calcule d’abord f(2).",
                      "Note chaque valeur de n avant de les additionner.",
                    ][lessons.indexOf(L)])}
            </div>
          </div>
        </div>
      )}
      <div className="row actions">
        {!done && (
          <button onClick={() => help(true)}>
            <Lightbulb />
            Un indice
          </button>
        )}
        <button
          className="primary right"
          disabled={!done && choice === null}
          onClick={() =>
            done ? (ok ? advance() : (setWrong([]), help(false))) : check()
          }
        >
          {done ? (ok ? "Suite" : "Réessayer") : "Valider"}
          <ArrowRight />
        </button>
      </div>
    </>
  );
}
function Editor({ L, db, patch, record, advance, phase }) {
  const id = db.id;
  const [result, show] = useState(),
    [busy, wait] = useState(false),
    [frame, seek] = useState(0),
    [n, attempt] = useState(0),
    [exam, mode] = useState(false),
    [hint, help] = useState(0),
    [ai, explain] = useState("");
  const exercise = phase === "final" ? "final" : id;
  const draftKey = exam ? "examen-" + exercise : exercise;
  const target = L?.target ?? targets[id];
  const code = L ? db.drafts[draftKey] || "" : (db.lab ?? lessons[2].src);
  const ref = useRef(),
    f = result?.frames?.[frame];
  function change(value) {
    show(null);
    explain("");
    patch(L ? { drafts: map(db.drafts, draftKey, value) } : { lab: value });
  }
  async function execute(check) {
    wait(true);
    seek(0);
    const r = await run(check ? { code, exercise } : code);
    if (L && check) {
      const structure = L.need.test(code.replace(/#.*/g, ""));
      r.success = !r.error && r.out === target && structure && r.valid;
      r.checked = true;
      if (!r.success) {
        attempt(n + 1);
        r.reason =
          !r.error && r.out === target
            ? "La sortie est correcte. Vérifie aussi les noms et la structure demandés."
            : "Compare ta sortie avec la consigne.";
      }
      record(phase, r.success, code.slice(0, 800));
      if (r.success && exam && phase === "write") record("solo", true);
    }
    show(r);
    wait(false);
  }
  return (
    <>
      <Intro
        title={
          phase === "final"
            ? "Défi final"
            : L
              ? "À toi de coder"
              : "Atelier Python"
        }
      >
        {L
          ? L.task
          : "Colle un extrait de Python et observe les variables ligne par ligne. Imports et accès aux fichiers indisponibles."}
      </Intro>
      <div className="row tools">
        <strong>Python 3</strong>
        {L && (
          <label className="right">
            <input
              type="checkbox"
              checked={exam}
              disabled={busy}
              onChange={() => {
                mode(!exam);
                show(null);
                help(0);
                attempt(0);
              }}
            />{" "}
            Mode examen
          </label>
        )}
      </div>
      <div className="edit">
        <textarea
          spellCheck={false}
          aria-label="Code Python"
          placeholder="# Écris ton programme ici"
          maxLength={5000}
          disabled={busy}
          ref={ref}
          value={code}
          onChange={(e) => change(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Tab" && !e.shiftKey) {
              e.preventDefault();
              ref.current.setRangeText(
                "    ",
                ref.current.selectionStart,
                ref.current.selectionEnd,
                "end",
              );
              change(ref.current.value);
            }
          }}
        />
        <div className="result">
          {L && (!exam || result) && (
            <>
              <strong>Résultat attendu</strong>
              <pre>{target}</pre>
            </>
          )}
          <strong>{exam && !result ? "Sans aide" : "Ta sortie"}</strong>
          <pre>
            {busy
              ? "Exécution…"
              : (result?.error ??
                result?.out ??
                (exam ? "Remets ta copie pour voir le résultat." : "—"))}
          </pre>
        </div>
      </div>
      <div className="row actions">
        {!exam &&
          (L ? (
            <button onClick={() => help(Math.min(2, hint + 1))}>
              {bird}Un indice
            </button>
          ) : (
            <button
              disabled={busy || !code.trim()}
              onClick={() => ask(code, explain)}
            >
              {bird}Expliquer par IA
            </button>
          ))}
        {L && !exam && (
          <button
            disabled={!code.trim() || busy}
            onClick={() => execute(false)}
          >
            Exécuter
          </button>
        )}
        <button
          className="primary right"
          disabled={busy || !code.trim()}
          onClick={() => execute(!!L)}
        >
          <Play />
          {!L ? "Exécuter" : exam ? "Rendre ma copie" : "Vérifier"}
        </button>
      </div>
      {result?.checked && (
        <div className={result.success ? "note good" : "note bad"}>
          {result.success ? (
            <>
              <CheckCircle2 />
              Sortie et structure validées
              <button className="right" onClick={advance}>
                Suite
                <ArrowRight />
              </button>
            </>
          ) : (
            result.reason
          )}
        </div>
      )}
      {L && !exam && !result?.success && (hint > 0 || n > 0) && (
        <div className="note">
          {bird}
          <div>
            {L.hints[Math.min(2, Math.max(hint, n)) - 1]}
            {n >= 3 && (
              <details>
                <summary>Voir une solution</summary>
                <pre>{L.answer}</pre>
              </details>
            )}
          </div>
        </div>
      )}
      {!L && f && (
        <div className="trace">
          <div className="row">
            <strong>
              {f.end ? "Retour de fonction ou fin" : "Avant la ligne " + f.line}
            </strong>
            <button
              className="right"
              disabled={!frame}
              onClick={() => seek(frame - 1)}
            >
              <ChevronLeft />
            </button>
            {frame + 1} / {result.frames.length}
            <button
              disabled={frame + 1 === result.frames.length}
              onClick={() => seek(frame + 1)}
            >
              <ChevronRight />
            </button>
          </div>
          <div className="terminal">
            <Code src={code} line={f.line} />
          </div>
          <pre>
            {Object.entries(f.values)
              .map(([k, v]) => k + " = " + v)
              .join("   ") || "Aucune variable"}
            {"\nSortie : " + f.out}
          </pre>
          {result.frames.length === 100 && "Trace limitée à 100 étapes."}
        </div>
      )}
      {ai && <div className="note pre">{ai}</div>}
    </>
  );
}
async function ask(source, display) {
  display("Analyse locale en cours…");
  try {
    const r = await api("explain", { source });
    display("À vérifier · " + r.model + "\n" + r.text);
  } catch {
    display(
      "IA locale indisponible. Vérifie qu’Ollama fonctionne avec un modèle local compatible. Les leçons et l’exécution Python restent disponibles.",
    );
  }
}
function Docs({ db, patch, lab, select }) {
  const [idx, choose] = useState(0),
    [message, status] = useState(""),
    [ai, display] = useState(""),
    [excerpt, focus] = useState("");
  const doc = db.docs[idx],
    ref = useRef(),
    generation = useRef(0);
  function open(i) {
    generation.current++;
    choose(i);
    display("");
    focus("");
    status("");
  }
  async function add(file) {
    if (!file) return;
    try {
      status("Lecture en cours…");
      const text = await readDoc(file);
      if (!text.trim()) throw Error("Document vide.");
      if (db.docs.length >= 10)
        throw Error("Limite de 10 documents. Retire un ancien cours.");
      patch((d) => ({
        docs: [{ name: file.name, text: text.slice(0, 200000) }, ...d.docs],
      }));
      open(0);
    } catch (e) {
      status(e.message);
    }
  }
  const sample = excerpt || doc?.text || "";
  const match = [
    /\b(variable|affectation|int|float)\b/i,
    /\b(if|condition|else)\b/i,
    /\b(range|boucles?|for)\b/i,
    /\b(listes?|list)\b|\[.+\]/i,
    /\b(def|fonction|return)\b/i,
    /\b(somme|total|accumulateur)\b|\+=/i,
  ];
  return (
    <>
      <Intro title="Mes documents">
        PDF texte, TXT, Markdown ou Python · 20 Mo par fichier · 100 premières
        pages, 200 000 caractères maximum.
      </Intro>
      <input
        hidden
        ref={ref}
        type="file"
        accept=".txt,.py,.md,.pdf"
        onChange={(e) => {
          add(e.target.files[0]);
          e.target.value = "";
        }}
      />
      <button
        className="upload"
        onClick={() => ref.current.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          add(e.dataTransfer.files[0]);
        }}
      >
        <ArrowUpFromLine />
        Importer ou déposer un fichier
      </button>
      <p>{message}</p>
      {doc && (
        <>
          <div className="row">
            <select
              aria-label="Document"
              value={idx}
              onChange={(e) => open(+e.target.value)}
            >
              {db.docs.map((d, i) => (
                <option value={i} key={i}>
                  {d.name}
                </option>
              ))}
            </select>
            <button
              aria-label="Retirer ce cours"
              onClick={() => {
                if (confirm("Retirer cette copie du cours ?")) {
                  patch({ docs: db.docs.filter((_, k) => idx !== k) });
                  open(0);
                }
              }}
            >
              <Trash2 />
            </button>
          </div>
          <p>
            Sélectionne un extrait pour cibler l’explication ou l’ouvrir dans
            l’atelier.
          </p>
          <textarea
            className="document"
            readOnly
            value={doc.text}
            onSelect={(e) => {
              const x = e.target;
              focus(x.value.slice(x.selectionStart, x.selectionEnd));
            }}
          />
          <div className="row actions">
            <button onClick={() => lab(sample.slice(0, 5000))}>
              <SquareTerminal />
              Atelier · 5 000 car. max.
            </button>
            <button
              className="primary"
              onClick={() => {
                const g = ++generation.current;
                ask(sample, (x) => g === generation.current && display(x));
              }}
            >
              {bird}Expliquer par IA · 3 200 car. max.
            </button>
          </div>
          {ai && <div className="note pre">{ai}</div>}
          <Practice
            key={doc.name + idx + doc.text.length}
            doc={doc}
            store={(practice) =>
              patch((d) => ({
                docs: d.docs.map((x, i) =>
                  i === idx ? { ...x, practice } : x,
                ),
              }))
            }
          />
          <h3>Leçons associées par mots-clés</h3>
          <div className="row actions">
            {match.some((r) => r.test(sample))
              ? lessons.map(
                  (l, i) =>
                    match[i].test(sample) && (
                      <button key={i} onClick={() => select(i)}>
                        {l.name}
                        <ChevronRight />
                      </button>
                    ),
                )
              : "Aucune correspondance dans le parcours Python."}
          </div>
        </>
      )}
    </>
  );
}
function Cards({ db, patch, select }) {
  const [flip, turn] = useState(false),
    [all, force] = useState(false),
    [index, indexTo] = useState(0);
  const now = Date.now(),
    due = lessons.map((_, i) => i).filter((i) => !(db.cards[i]?.due > now));
  const id = all ? index : due[0],
    L = lessons[id];
  function answer(pass) {
    patch({ cards: map(db.cards, id, review(db.cards[id], pass)) });
    turn(false);
    if (all) indexTo((index + 1) % lessons.length);
  }
  return (
    <>
      <Intro title="Flashcards">
        {due.length} à revoir · Intervalles de 1, 3, 7, 14 et 30 jours. Une
        carte oubliée revient dans 10 minutes.
      </Intro>
      {L ? (
        <div className="flash">
          {bird}
          <strong>{L.name}</strong>
          <h2>{L.card}</h2>
          {flip ? (
            <>
              <p>{L.back}</p>
              <div className="row">
                <button onClick={() => answer(false)}>À revoir</button>
                <button className="primary" onClick={() => answer(true)}>
                  Je savais
                  <Check />
                </button>
              </div>
            </>
          ) : (
            <button className="primary" onClick={() => turn(true)}>
              Voir la réponse
            </button>
          )}
          <button onClick={() => select(id, "see")}>Revoir la leçon</button>
        </div>
      ) : (
        <div className="flash">
          Tout est à jour ! Prochaine révision le{" "}
          {new Date(
            Math.min(...Object.values(db.cards).map((x) => x.due)),
          ).toLocaleString("fr-FR")}
          <button onClick={() => force(true)}>Reprendre les six cartes</button>
        </div>
      )}
    </>
  );
}
function Stats({ done, miss, select, patch }) {
  return (
    <>
      <Intro title="Compétences">
        {points(done)} XP cumulés · 150 XP par niveau. Les trois activités
        principales de chaque île sont suivies ici. Chaque coche indique une
        réussite enregistrée. Le mode examen signale une remise sans indices
        affichés.
      </Intro>
      <div className="stats">
        <div>
          <b>Leçon</b>
          <b>Exemple vu</b>
          <b>Quiz</b>
          <b>Écriture</b>
          <b>Examen</b>
        </div>
        {lessons.map((l, i) => (
          <button key={i} onClick={() => select(i)}>
            <span className="statsName">
              <b>{l.name}</b>
              <small>
                {paths[i].filter(([k]) => done[i]?.[k]).length} /{" "}
                {paths[i].length} activités
              </small>
            </span>
            {["see", "quiz", "write", "solo"].map((k) => (
              <span key={k}>
                {done[i]?.[k] ? <CheckCircle2 className="green" /> : "—"}
              </span>
            ))}
          </button>
        ))}
      </div>
      <h2>Mes erreurs</h2>
      {!miss.length
        ? "Aucune erreur enregistrée."
        : miss.map(({ id, time, kind, details }, i) => (
            <details key={i}>
              <summary>
                {lessons[id].name} · {paths[id].find(([k]) => k === kind)?.[1]}{" "}
                · {new Date(time).toLocaleString("fr-FR")}
              </summary>
              <p>
                {kind === "quiz"
                  ? "Que va afficher ce programme ?"
                  : (extra[kind]?.intro ??
                    extra[kind]?.task ??
                    lessons[id].task)}
              </p>
              <pre>
                {kind === "quiz" ? lessons[id].q + "\n\n" : ""}Ton essai :{" "}
                {details}
              </pre>
              <button onClick={() => select(id, kind)}>Réessayer</button>
            </details>
          ))}
    </>
  );
}
api("state")
  .then((init) => root.render(<App init={init} />))
  .catch(() =>
    root.render(<p>Relance Prometheus depuis son lanceur Windows.</p>),
  );
setInterval(() => api("alive").catch(() => {}), 45000);
