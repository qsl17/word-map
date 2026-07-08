// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore — no type declarations for 'synonyms' package
import synonymsLookup from "synonyms";
import type { WordFrequency } from "./wordFrequency";
import type { ConflictGroup } from "./conflictDetector";

type SynonymEntry = Record<string, string[]>;

/** Returns all synonyms for a word across all parts of speech, lowercased. */
function getSynonyms(word: string): string[] {
  const entry: SynonymEntry | undefined = synonymsLookup(
    word.toLowerCase(),
  ) as SynonymEntry | undefined;
  if (!entry) return [];
  return Object.values(entry)
    .flat()
    .map((w) => w.toLowerCase().trim())
    .filter((w) => w.length >= 3);
}

/**
 * Detects synonym-based conflicts among the project's domain words using
 * the offline 'synonyms' dictionary package (no network required).
 *
 * For each word in the project, looks up its synonyms and checks whether any
 * OTHER project word appears in that synonym list. If so, the two words are
 * semantically related and may be used inconsistently in the codebase.
 *
 * Only inspects the top `maxWords` words by frequency.
 */
export function detectSynonymConflicts(
  frequencies: WordFrequency[],
  maxWords = 80,
  onProgress?: (msg: string) => void,
): ConflictGroup[] {
  const topWords = frequencies.slice(0, maxWords).map((f) => f.word);
  const wordSet = new Set(topWords);

  const synonymMap = new Map<string, string[]>();

  for (let i = 0; i < topWords.length; i++) {
    const word = topWords[i];
    onProgress?.(`Checking synonyms… ${i + 1}/${topWords.length} (${word})`);
    const syns = getSynonyms(word);
    const projectSynonyms = syns.filter((s) => wordSet.has(s) && s !== word);
    if (projectSynonyms.length > 0) {
      synonymMap.set(word, projectSynonyms);
    }
  }

  // Build conflict groups — merge bidirectional links to avoid duplicates
  const visited = new Set<string>();
  const groups: ConflictGroup[] = [];

  for (const [word, syns] of synonymMap) {
    if (visited.has(word)) continue;

    const group = new Set<string>([word]);
    visited.add(word);

    for (const syn of syns) {
      group.add(syn);
      visited.add(syn);
    }

    // Pull in synonyms-of-synonyms also present in the project
    for (const syn of [...group]) {
      const transitives = synonymMap.get(syn) ?? [];
      for (const t of transitives) {
        if (wordSet.has(t) && !group.has(t)) {
          group.add(t);
          visited.add(t);
        }
      }
    }

    if (group.size > 1) {
      const words = Array.from(group);
      groups.push({
        label: words[0],
        words,
        isManual: false,
        conflictKind: "synonym",
      });
    }
  }

  return groups;
}
