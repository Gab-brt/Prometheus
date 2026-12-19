// Retrieval practice anchored in verbatim passages. No inferred facts.
export function passages(text) {
  const parts = text.split(/— Page (\d+) —/g);
  const lines = [];
  for (let i = 0; i < parts.length; i += 2) {
    const page = Number(parts[i - 1]) || null;
    for (const s of parts[i].split(/\n+|(?<=[.!?])\s+/)) {
      const line = s.trim();
      if (line.length < 14 || line.length > 300) continue;
      const words = Array.from(
        line.matchAll(/[\p{L}_][\p{L}\d_-]{3,}/gu),
        (m) => m[0],
      );
      const terms = words.filter(
        (w) =>
          !/^(avec|pour|dans|plus|moins|comme|cette|sont|entre|elle|être|avant|doit|puis|lorsque|après|deux|chaque|sans|alors|nous|vous|mais|peut|aussi|dont|leur|from|that|this|into|with)$/i.test(
            w,
          ),
      );
      if (terms.length && words.length >= 2) lines.push({ page, line, terms });
    }
  }
  const pool = [...new Set(lines.flatMap((l) => l.terms))];
  const seen = new Set(),
    result = [];
  for (const { page, line, terms } of lines) {
    const word = terms
      .sort((a, b) => b.length - a.length)
      .find((w) => !seen.has(w.toLowerCase()));
    if (!word) continue;
    seen.add(word.toLowerCase());
    const choices = [];
    for (let i = 0; i < pool.length && choices.length < 2; i++) {
      const other = pool[(i + result.length * 3) % pool.length];
      if (
        !line.toLowerCase().includes(other.toLowerCase()) &&
        !choices.some((c) => c.toLowerCase() === other.toLowerCase())
      )
        choices.push(other);
    }
    choices.splice((line.length + result.length) % 3, 0, word);
    result.push({
      word,
      choices,
      line,
      page,
      gap: line.replace(
        new RegExp("(?<![\\p{L}\\d_-])" + word + "(?![\\p{L}\\d_-])", "giu"),
        "______",
      ),
    });
    if (result.length >= 30) break;
  }
  return result;
}
