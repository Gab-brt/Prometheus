import { link } from "./reverse.mjs";
export function analyze(files, notify, signal) {
  return new Promise((resolve, reject) => {
    const w = new Worker("/analyze.js");
    let timer;
    function stop() {
      clearTimeout(timer);
      signal.removeEventListener("abort", cancel);
      w.terminate();
    }
    function fail(message) {
      stop();
      reject(Error(message));
    }
    function cancel() {
      fail("Analyse annulée.");
    }
    function watchdog() {
      clearTimeout(timer);
      timer = setTimeout(
        () => fail("Analyse trop longue. Sélectionne un sous-dossier."),
        45000,
      );
    }
    const data = [];
    signal.addEventListener("abort", cancel);
    if (signal.aborted) return cancel();
    watchdog();
    w.onerror = () => fail("Analyseur indisponible. Relance Prometheus.");
    w.onmessage = ({ data: { index, result } }) => {
      data.push({ ...files[index], ...result });
      notify(index + 1);
      watchdog();
      if (data.length === files.length) {
        stop();
        try {
          resolve(link(data));
        } catch {
          reject(Error("Impossible de relier les modules."));
        }
      }
    };
    w.postMessage(files);
  });
}
