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
  await click("Tour suivant");
  await p.waitForTimeout(500);
  await p.screenshot({ path: "../../work/lesson.png" });
  await click("2 Prédire");
  await click("B 2, 4, 6");
  await click("Valider");
  await click("À toi de coder");
  await p.locator("textarea").fill(lessons[2].answer);
  await click("Vérifier");
  await p.getByText("Sortie et structure validées").waitFor({ timeout: 18000 });
  await p.reload();
  await click("Progression");
  await p.getByText("Les boucles").last().waitFor();
  assert.equal(await p.locator(".stats svg").count(), 2);
  await click("Mes cours");
  await p
    .locator("input")
    .setInputFiles({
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
      {code:l.answer,exercise:i},
    );
    assert.equal(r.out, targets[i]);
    assert.equal(r.valid,true);
    assert(l.need.test(l.answer));
  }
  console.log("6 exercices validés");
  await click("Mes cours");
  const pdf = await b.newPage();
  await pdf.setContent(
    "<p>Une boucle repete un traitement plusieurs fois.</p><p>Une fonction renvoie une valeur.</p>",
  );
  await p
    .locator("input")
    .setInputFiles({
      name: "cours.pdf",
      mimeType: "application/pdf",
      buffer: await pdf.pdf(),
    });
  await p.getByText("Retrouve le mot du cours").waitFor();
  await p.locator(".trace .actions button").first().click();
  await click("Continuer");
  await p.getByText("2 / 2", { exact: true }).waitFor();
  console.log("PDF et rappel validés");
  await p.getByText("Flashcards", { exact: false }).first().click();
  await click("Voir la réponse");
  await click("Je savais");
  await p.getByText("5 à revoir", { exact: false }).waitFor();
  console.log("flashcards validées");
  if(process.argv.includes('--ia')){
    await click("Atelier Python")
    await click("Expliquer par IA")
    await p.getByText("À vérifier ·",{exact:false}).waitFor({timeout:125000})
    console.log("Ollama a répondu")
  }
} finally {
  await b?.close();
  child.kill();
}
