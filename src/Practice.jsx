import React, { useState, useMemo } from "react";
import { passages } from "./practice.mjs";
import { ArrowRight } from "lucide-react";
export default function Practice({ doc, store }) {
  const questions = useMemo(() => passages(doc.text), [doc.text]);
  const { pos = 0, missed = [] } = doc.practice || {};
  const [choice, choose] = useState(null);
  if (!questions.length)
    return <p>Pour créer un texte à trous, importe des phrases complètes.</p>;
  const item = questions[pos];
  if (!item)
    return (
      <div className="trace">
        <h3>
          Rappel terminé · {questions.length - missed.length}/{questions.length}
        </h3>
        {missed.map((i) => (
          <p key={i}>{questions[i].line}</p>
        ))}
        <button onClick={() => store({})}>Recommencer</button>
      </div>
    );
  const correct = item.word === choice;
  return (
    <div className="trace">
      <div className="row">
        <strong>Retrouve le mot du cours</strong>
        <span className="pill right">
          {pos + 1} / {questions.length}
        </span>
      </div>
      <h3>{item.gap}</h3>
      {!choice ? (
        <div className="row actions">
          {item.choices.length > 1 ? (
            item.choices.map((w) => (
              <button key={w} onClick={() => choose(w)}>
                {w}
              </button>
            ))
          ) : (
            <button onClick={() => choose("?")}>Voir le mot</button>
          )}
        </div>
      ) : (
        <>
          <div className={correct ? "note good" : "note bad"}>
            <div>
              <strong>
                {correct
                  ? "Exact !"
                  : "Le mot attendu était « " + item.word + " »."}
              </strong>
              <div>{item.line}</div>
              {item.page && <small>Page {item.page}</small>}
            </div>
          </div>
          <button
            className="primary actions"
            onClick={() => {
              store({
                pos: pos + 1,
                missed: correct ? missed : [...missed, pos],
              });
              choose(null);
            }}
          >
            Continuer
            <ArrowRight />
          </button>
        </>
      )}
    </div>
  );
}
