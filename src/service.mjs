const token = location.hash.slice(1);
export async function api(endpoint, value) {
  const response = await fetch("/api/" + endpoint, {
    headers: { "X-Prometheus": token },
    ...(value ? { method: "POST", body: JSON.stringify(value) } : {}),
  });
  if (!response.ok) throw Error("Service indisponible");
  return response.json();
}
export function run(code) {
  return new Promise((resolve) => {
    const worker = new Worker("/runner.js");
    let timer;
    function finish(data) {
      clearTimeout(timer);
      worker.terminate();
      resolve(data);
    }
    timer = setTimeout(
      () => finish({ error: "Python ne démarre pas. Rouvre Prometheus." }),
      24000,
    );
    worker.onerror = (e) =>
      finish({ error: "Python indisponible. " + e.message });
    worker.onmessage = ({ data }) => {
      if (!data.ready) return finish(data);
      clearTimeout(timer);
      timer = setTimeout(
        () =>
          finish({
            error: "Arrêt après 3 secondes. Vérifie la condition de ta boucle.",
          }),
        3000,
      );
      worker.postMessage(code);
    };
  });
}
export async function readDoc(file) {
  if (file.size > 20e6) throw Error("Choisis un fichier de moins de 20 Mo.");
  if (!/\.pdf$/i.test(file.name)) return file.text();
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  const doc = await pdf.getDocument({
    data: await file.arrayBuffer(),
    isEvalSupported: false,
  }).promise;
  let parts = [];
  try {
    for (let i = 1; i <= Math.min(doc.numPages, 100); i++) {
      const page = await doc.getPage(i);
      const { items } = await page.getTextContent();
      const t = items
        .map((x) => x.str + (x.hasEOL ? "\n" : " "))
        .join("")
        .trim();
      if (t) parts.push("— Page " + i + " —\n" + t);
    }
  } finally {
    await doc.destroy();
  }
  if (!parts.length)
    throw Error("Aucun texte détecté. Pour un scan, colle le texte transcrit.");
  return parts.join("\n\n");
}
