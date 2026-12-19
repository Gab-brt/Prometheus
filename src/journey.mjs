import { lessons } from "./lessons.mjs";
const basic = [
  ["see", "Observer le code", 2, 30],
  ["quiz", "Prédire la sortie", 3, 40],
  ["write", "À toi de coder", 5, 80],
];
const loops = [
  ["see", "Découvrir for", 2, 30],
  ["range", "Utiliser range()", 3, 40],
  ["quiz", "Prédire la sortie", 2, 40],
  ["write", "Écrire une boucle", 5, 80],
  ["while", "La boucle while", 4, 60],
  ["final", "Défi final", 6, 100],
];
export const paths = lessons.map((_, i) => (i === 2 ? loops : basic));
export const number = (i) => String(i + 1).padStart(2, "0");
export function itinerary(id, done = {}) {
  const path = paths[id],
    count = path.filter(([key]) => done[key]).length;
  const current = path.findIndex(([key]) => !done[key]);
  return { path, count, current, complete: current === -1 };
}
export function points(done) {
  return paths.reduce(
    (total, path, id) =>
      total +
      path.reduce((sum, [k, , , xp]) => sum + (done[id]?.[k] ? xp : 0), 0),
    0,
  );
}
export const extra = {
  range: {
    title: "Utiliser range()",
    intro:
      "Construis la suite 2, 5, 8 en ajustant les trois arguments de range.",
    hints: [
      "Le premier nombre fixe le départ.",
      "Le pas vaut 3 et la borne de fin est exclue.",
    ],
    solution: "range(2, 9, 3)",
  },
  while: {
    title: "La boucle while",
    intro:
      "La condition est testée avant chaque tour. Quel sera le dernier nombre affiché ?",
    q: "n = 5\nwhile n > 0:\n    print(n)\n    n -= 2",
    choices: ["0", "1", "−1"],
    ok: 1,
    ex: "La boucle affiche 5, 3, puis 1. Quand n passe à −1, la condition devient fausse avant le prochain affichage.",
    hint: "Note les valeurs de n en retirant 2 à chaque tour.",
    back: "Le test n > 0 se fait avant print. Aucun nombre négatif ne sera affiché.",
  },
  final: {
    title: "Défi final",
    task: "Écris un compte à rebours avec while. Affiche 6, 4 et 2, chacun sur sa ligne, puis arrête la boucle.",
    target: "6\n4\n2",
    need: /\bwhile\b.*:/,
    hints: [
      "Commence à 6 et répète tant que la valeur est positive.",
      "Affiche le nombre puis retire 2 dans la boucle.",
    ],
    answer: "n = 6\nwhile n > 0:\n    print(n)\n    n -= 2",
  },
};
export function sequence(start, stop, step) {
  const result = [];
  if (!step) return result;
  for (let x = start; step > 0 ? x < stop : x > stop; x += step) result.push(x);
  return result;
}
