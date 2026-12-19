import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { lessons, targets } from "../src/lessons.mjs";
import assert from "node:assert/strict";
const child = spawn(process.execPath, [
  "--no-warnings",
  "server.mjs",
  "--test",
]);
child.stderr.pipe(process.stderr);
let b;
try {
  const url = String((await once(child.stdout, "data"))[0]).trim();
  b = await chromium.launch({ channel: "msedge", headless: true });
  const p = await b.newPage({ viewport: { width: 1366, height: 850 } });
  p.setDefaultTimeout(7500);
  p.on("pageerror", console.log);
  p.on("console", (e) => {
    if (e.type() === "error") console.log(e.text());
  });
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await p.goto(url);
  if (process.env.PREVIEW)
    await p.screenshot({ path: process.env.PREVIEW + "initial.png" });
  await click("Défi final");
  await click("Retour à l’activité");
  await click("Commencer");
  for (let i = 0; i < 4; i++) await click("Tour suivant");
  await p.waitForTimeout(500);
  await click("Suite");
  await click("Vérifier");
  await p.getByText("Le premier nombre fixe le départ.").waitFor();
  for (const [i, v] of ["2", "9", "3"].entries())
    await p.locator("select").nth(i).selectOption(v);
  await click("Vérifier");
  await click("Suite");
  await click("A 2, 4, 6, 8");
  await click("Valider");
  await p.getByText("Essaie encore").waitFor();
  await click("B 2, 4, 6");
  await click("Valider");
  await click("Parcours");
  await p.getByText("3 sur 6").waitFor();
  if (process.env.PREVIEW) {
    for (const width of [1366, 1000, 390]) {
      await p.setViewportSize({ width, height: width === 1366 ? 800 : 760 });
      await p.screenshot({
        path: process.env.PREVIEW + width + ".png",
        fullPage: true,
      });
    }
    await p.setViewportSize({ width: 1366, height: 800 });
  }
  await click("Écrire une boucle");
  await p.locator("textarea").fill(lessons[2].answer);
  await click("Vérifier");
  await p.getByText("Sortie et structure validées").waitFor({ timeout: 18000 });
  await click("Suite");
  await click("B 1");
  await click("Valider");
  await click("Suite");
  await p
    .locator("textarea")
    .fill("n = 6\nwhile n > 0:\n    print(n)\n    n -= 2");
  await click("Vérifier");
  await p.getByText("Sortie et structure validées").waitFor({ timeout: 18000 });
  await click("Suite");
  await p.getByText("6 sur 6").waitFor();
  await click("Archipels");
  if (process.env.PREVIEW)
    await p.screenshot({ path: process.env.PREVIEW + "islands.png" });
  await p.getByText("Île 03 · Les boucles").click();
  await p.waitForTimeout(300);
  await p.reload();
  await p.getByText("6 sur 6").waitFor();
  await click("Compétences");
  await p.getByText("Les boucles").last().waitFor();
  assert.equal(await p.locator(".stats svg").count(), 3);
  await click("Mes projets");
  await p.locator("input").setInputFiles({
    name: "intro.py",
    mimeType: "text/plain",
    buffer: Buffer.from(lessons[2].src),
  });
  await p.getByText("Leçons associées par mots-clés").waitFor();
  await p.getByText("Atelier ·").click();
  await click("Exécuter");
  await p.locator(".trace").waitFor({ timeout: 15000 });
  console.log("trace", await p.locator(".trace").innerText());
  for (const [i, l] of lessons.entries()) {
    const r = await p.evaluate(
      (src) =>
        new Promise((resolve) => {
          let w = new Worker("/runner.js");
          w.onmessage = (e) => {
            if (e.data.ready) w.postMessage(src);
            else {
              resolve(e.data);
              w.terminate();
            }
          };
        }),
      { code: l.answer, exercise: i },
    );
    assert.equal(r.out, targets[i]);
    assert.equal(r.valid, true);
    assert(l.need.test(l.answer));
  }
  console.log("6 exercices validés");
  await click("Mes projets");
  const pdf = await b.newPage();
  await pdf.setContent(
    "<p>Une boucle repete un traitement plusieurs fois.</p><p>Une fonction renvoie une valeur.</p>",
  );
  await p.locator("input").setInputFiles({
    name: "cours.pdf",
    mimeType: "application/pdf",
    buffer: await pdf.pdf(),
  });
  await p.getByText("Retrouve le mot du cours").waitFor();
  await p.locator(".trace .actions button").first().click();
  await click("Continuer");
  await p.getByText("2 / 2", { exact: true }).waitFor();
  console.log("PDF et rappel validés");
  await click("Révisions");
  await click("Voir la réponse");
  await click("Je savais");
  await p.getByText("5 à revoir", { exact: false }).waitFor();
  console.log("flashcards validées");
  if (process.argv.includes("--ia")) {
    await click("Atelier");
    await click("Expliquer par IA");
    await p
      .getByText("À vérifier ·", { exact: false })
      .waitFor({ timeout: 125000 });
    console.log("Ollama a répondu");
  }
} finally {
  await b?.close();
  child.kill();
}
