function normalize(value) {
  return value.trim().toLowerCase();
}

function scoreEntry(entry, query) {
  const terms = [entry.name, ...(entry.aliases ?? []), ...(entry.searchTerms ?? []), entry.system, entry.kind]
    .filter(Boolean)
    .map(normalize);

  let bestScore = -Infinity;

  for (const term of terms) {
    if (term === query) {
      bestScore = Math.max(bestScore, 120);
      continue;
    }

    if (term.startsWith(query)) {
      bestScore = Math.max(bestScore, 95 - (term.length - query.length) * 0.2);
      continue;
    }

    const wordIndex = term.indexOf(` ${query}`);
    if (wordIndex >= 0) {
      bestScore = Math.max(bestScore, 78 - wordIndex * 0.05);
      continue;
    }

    const containsIndex = term.indexOf(query);
    if (containsIndex >= 0) {
      bestScore = Math.max(bestScore, 58 - containsIndex * 0.04);
    }
  }

  return bestScore;
}

export function searchCatalog(entries, input, limit = 8) {
  const query = normalize(input);

  if (!query) {
    return entries.slice(0, limit);
  }

  return entries
    .map((entry) => ({
      entry,
      score: scoreEntry(entry, query),
    }))
    .filter((item) => item.score > 0)
    .sort((left, right) => right.score - left.score || left.entry.name.localeCompare(right.entry.name))
    .slice(0, limit)
    .map((item) => item.entry);
}
