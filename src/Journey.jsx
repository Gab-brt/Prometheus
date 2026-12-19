import React, { useState } from "react";
import {
  BookOpen,
  SquareTerminal,
  GraduationCap,
  Layers,
  ChartNoAxesColumn,
  Check,
  ArrowRight,
  CodeXml,
  Braces,
  LockKeyhole,
  Landmark,
  Repeat,
  Settings,
  Wrench,
  RefreshCw,
} from "lucide-react";
import { lessons } from "./lessons.mjs";
import { itinerary, points, number, extra, sequence } from "./journey.mjs";
const nav = [
  ["Apprendre", GraduationCap, 0],
  ["Archipels", Layers, 5],
  ["Mes projets", SquareTerminal, 1],
  ["Atelier", Wrench, 2],
  ["Révisions", RefreshCw, 3],
  ["Compétences", ChartNoAxesColumn, 4],
  ["Paramètres", Settings, 6],
];
const icons = {
  see: BookOpen,
  range: Braces,
  quiz: SquareTerminal,
  write: CodeXml,
  while: Repeat,
  final: Landmark,
};
const phoenix = <img src="/phenix.svg" alt="" />;
function Mountains() {
  return (
    <svg
      className="mountains"
      viewBox="0 0 640 215"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        fill="#19233c"
        d="M0 215L107 175 186 166 293 119 390 99 476 53 547 41 640 0V215Z"
      />
      <path
        fill="#253454"
        d="M107 175L186 166 226 184 293 119 316 179 390 99 412 142 476 53 515 119 547 41 568 136 640 0V215H72Z"
      />
      <path
        fill="#131d34"
        d="M0 215L162 183 275 198 390 99 369 189 477 146 515 119 640 82V215Z"
      />
      <path fill="#101726" d="M179 215L392 182 464 155 533 166 640 82V215Z" />
      <path
        fill="#1c2a48"
        d="M369 189L477 146 410 215ZM515 119L568 136 640 82ZM547 41L640 0 568 136Z"
      />
    </svg>
  );
}
export function Frame({ db, page, navigate, err, children }) {
  const xp = points(db.done);
  const name = db.name?.trim() || "G";
  return (
    <div className={"shell " + (db.still ? "still" : "")}>
      <aside>
        <div className="brand">
          <svg viewBox="0 0 36 44" aria-hidden="true">
            <path
              fill="#ff8b07"
              d="M4 35 1 24 10 10 12 16 19 0 27 16 32 12 35 27 29 40 14 43Z"
            />
            <path fill="#ffb400" d="M4 35 10 10 15 26 26 16 29 40 14 43Z" />
            <path
              fill="#ffe12c"
              d="M11 36 13 27 17 30 23 19 28 34 22 42 14 43Z"
            />
          </svg>
          Prometheus
        </div>
        <nav>
          {nav.map(([title, I, k]) => (
            <button
              key={k}
              aria-current={page === k ? "page" : undefined}
              title={title}
              aria-label={title}
              className={page === k ? "on" : ""}
              onClick={() => navigate(k)}
            >
              <I />
              <span>{title}</span>
            </button>
          ))}
        </nav>
      </aside>
      <div className="workspace">
        <header>
          <div className="row">
            {page === 0 ? (
              <>
                <button className="crumb" onClick={() => navigate(5)}>
                  Python
                </button>
                <span className="slash">/</span>Île {number(db.id)}
              </>
            ) : (
              nav.find((item) => item[2] === page)[0]
            )}
          </div>
          <div className="row">
            <button
              className="level"
              onClick={() => navigate(4)}
              title={xp + " XP au total"}
            >
              Niv. {1 + Math.floor(xp / 150)}
              <span className="track">
                <i style={{ width: (xp % 150) / 1.5 + "%" }} />
              </span>
            </button>
            <button
              aria-label="Profil"
              title={name}
              onClick={() => navigate(6)}
              className="avatar"
            >
              {name[0].toUpperCase()}
            </button>
          </div>
        </header>
        {err && (
          <p role="alert" className="note bad">
            Sauvegarde interrompue. Copie tes réponses avant de relancer
            l’application.
          </p>
        )}
        {children}
        <Mountains />
      </div>
    </div>
  );
}
function label(text) {
  return text
    .split(/(range\(\)|\bfor\b|\bwhile\b)/)
    .map((w, i) => (i % 2 ? <code key={i}>{w}</code> : w));
}
export function Journey({ db, step, select, navigate }) {
  const id = db.id,
    L = lessons[id],
    done = db.done[id] || {};
  const { path, count, current, complete } = itinerary(id, done);
  const [picked, pick] = useState(null);
  const active = picked ?? (complete ? path.length - 1 : current);
  const [key, title, minutes, xp] = path[active];
  const locked = !done[key] && active > current;
  const full = complete && picked === null;
  const next = () => (id === lessons.length - 1 ? navigate(5) : select(id + 1));
  return (
    <main className="journey">
      <section className="trail">
        <div className="eyebrow">
          ÎLE {number(id)}
          <span>•</span>PYTHON
        </div>
        <h1>{L.name}</h1>
        <p className="subtitle">
          {id === 2
            ? "Répéter des instructions et parcourir des données."
            : L.why}
        </p>
        <div className="nodes">
          {path.map(([k, t], i) => {
            const finished = !!done[k],
              isLocked = !finished && i > current,
              focus = i === current;
            const Icon = isLocked && k !== "final" ? LockKeyhole : icons[k];
            const state = finished ? "finished" : focus ? "current" : "locked";
            return (
              <div
                className={"station " + state + (picked === i ? " picked" : "")}
                key={k}
              >
                {i < path.length - 1 && (
                  <svg
                    className="link"
                    viewBox="0 0 160 100"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d={
                        i % 2
                          ? "M0 0 C0 66 160 28 160 100"
                          : "M0 0 C0 72 160 34 160 100"
                      }
                    />
                  </svg>
                )}
                <button
                  aria-label={t}
                  aria-current={focus ? "step" : undefined}
                  title={isLocked ? "Voir le prérequis" : t}
                  onClick={() => (isLocked ? pick(i) : step(k))}
                >
                  <span className="tile">
                    <Icon />
                    {finished && (
                      <b>
                        <Check />
                      </b>
                    )}
                    {focus && phoenix}
                  </span>
                  <span className="caption">{label(t)}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>
      <div className="context">
        <div className="panel">
          <div className="row">
            <h2>Progression</h2>
            <span className="right">
              {count} sur {path.length}
            </span>
          </div>
          <div
            className="track"
            role="progressbar"
            aria-label="Progression"
            aria-valuenow={count}
            aria-valuemax={path.length}
          >
            <i style={{ width: (100 * count) / path.length + "%" }} />
          </div>
        </div>
        <div className="panel activity" aria-live="polite">
          <span className="badge">
            {full
              ? "Île terminée"
              : locked
                ? "À débloquer"
                : "Activité actuelle"}
          </span>
          <h2>{full ? "Bravo !" : title}</h2>
          <p>
            {full
              ? "Toutes les étapes sont validées."
              : locked
                ? "Termine d’abord « " + path[current][1] + " »."
                : minutes + " min   •   +" + xp + " XP"}
          </p>
          <button
            className="primary"
            onClick={() => (full ? next() : locked ? pick(null) : step(key))}
          >
            {full
              ? id === 5
                ? "Archipels"
                : "Île suivante"
              : locked
                ? "Retour à l’activité"
                : "Commencer"}
            <ArrowRight />
          </button>
        </div>
      </div>
    </main>
  );
}
export function Archipelago({ db, select }) {
  return (
    <>
      <div className="eyebrow">ARCHIPELS</div>
      <h1>Python</h1>
      <p className="sub">Choisis une île pour explorer une notion.</p>
      <div className="islands">
        {lessons.map((l, i) => {
          const { count, path, complete } = itinerary(i, db.done[i]);
          return (
            <button
              key={i}
              className={db.id === i ? "here" : ""}
              onClick={() => select(i)}
            >
              <svg viewBox="0 0 200 130" aria-hidden="true">
                <path fill="#305046" d="M8 75 100 38 192 75V90L100 128 8 90Z" />
                <path fill="#447665" d="M8 75 100 38 192 75 100 113Z" />
                <path fill="#559875" d="M8 75 100 38 192 75 100 113Z" />
                <path fill="#8ad08e" d="M8 75 100 38 100 113Z" />
                <path
                  fill="#17664d"
                  d="M31 70 40 24 49 67 41 82ZM148 69 157 19 166 61 158 77Z"
                />
                <path
                  fill="#38b374"
                  d="M31 70 40 24 41 82ZM148 69 157 19 158 77Z"
                />
                <path fill="#b5bdcc" d="M54 76 85 60 140 70 110 94Z" />
                <path
                  fill="#faf2dd"
                  d="M54 76 109 88 109 94 54 82ZM60 75V39L108 51V86Z"
                />
                <path fill="#8999ae" d="M108 51 137 35V70L108 86Z" />
                <path
                  fill="#465474"
                  d="M67 76V51L78 54V79ZM86 80V55L99 58V83Z"
                />
                <path
                  fill={
                    [
                      "#f58855",
                      "#af92e7",
                      "#3385ff",
                      "#37b9b2",
                      "#ebae49",
                      "#db6883",
                    ][i]
                  }
                  d="M50 41 81 15 112 21 146 36 110 55Z"
                />
                <path fill="#fff5da" d="M50 41 81 15 110 55Z" />
                <path fill="#e1a339" d="M76 34 81 27 87 36 81 42Z" />
              </svg>
              <span>
                Île {number(i)} · {l.name}
              </span>
              <small>
                {complete
                  ? "Terminée"
                  : count + " / " + path.length + " activités"}
              </small>
            </button>
          );
        })}
      </div>
    </>
  );
}
export function RangeTask({ record, advance }) {
  const [args, set] = useState([0, 5, 1]),
    [feedback, tell] = useState(null);
  const values = sequence(...args);
  const pass = values.join(",") === "2,5,8";
  return (
    <>
      <h1>{extra.range.title}</h1>
      <p className="sub">{extra.range.intro}</p>
      <div className="trace">
        <div className="rangeFields">
          {["Départ", "Fin exclue", "Pas"].map((s, i) => (
            <label key={s}>
              {s}
              <select
                value={args[i]}
                onChange={(e) => {
                  set(
                    args.map((a, j) => (j === i ? Number(e.target.value) : a)),
                  );
                  tell(null);
                }}
              >
                {Array.from({ length: 16 }, (_, k) => k - 3).map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <div className="terminal">
          <pre>range({args.join(", ")})</pre>
        </div>
        <p>Valeurs produites</p>
        <div className="values">
          {!args[2]
            ? "Le pas ne peut pas être nul."
            : values.length
              ? values.map((n) => <b key={n}>{n}</b>)
              : "Séquence vide"}
        </div>
      </div>
      {feedback !== null && (
        <div className="note">
          {phoenix}
          {feedback
            ? "Exact. La borne finale ne fait pas partie de la suite."
            : args[0] !== 2
              ? extra.range.hints[0]
              : extra.range.hints[1]}
        </div>
      )}
      <div className="row actions">
        <button
          className="primary right"
          onClick={() => {
            if (feedback) return advance();
            tell(pass);
            record("range", pass, "range(" + args.join(", ") + ")");
          }}
        >
          {feedback ? "Suite" : "Vérifier"}
          <ArrowRight />
        </button>
      </div>
    </>
  );
}
export function SettingsView({ db, patch }) {
  return (
    <>
      <h1>Paramètres</h1>
      <div className="trace preferences">
        <label>
          Prénom
          <input
            maxLength={24}
            placeholder="Ton prénom"
            value={db.name ?? ""}
            onChange={(e) => patch({ name: e.target.value })}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={!!db.still}
            onChange={(e) => patch({ still: e.target.checked })}
          />{" "}
          Réduire les animations
        </label>
        <p>
          Ton parcours et tes brouillons sont enregistrés sur cet ordinateur.
        </p>
      </div>
    </>
  );
}
