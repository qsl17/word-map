import { distance } from "fastest-levenshtein";
import type { WordFrequency } from "./wordFrequency";

export interface ConflictGroup {
  label: string;
  words: string[];
  isManual: boolean;
  conflictKind?: "stem" | "typo" | "canonical" | "synonym";
  canonicalTerm?: string;
}

function stem(word: string): string {
  return word.replace(/ies$/, "y").replace(/(ing|tion|sion|ed|er|ers|es|s)$/, "");
}

function isInflectionOf(a: string, b: string): boolean {
  const [shorter, longer] = a.length <= b.length ? [a, b] : [b, a];
  if (longer === shorter + "s") return true;
  if (longer === shorter + "es") return true;
  if (shorter.endsWith("y") && longer === shorter.slice(0, -1) + "ies") return true;
  if (longer === shorter + "ed") return true;
  if (longer === shorter + "ing") return true;
  if (longer === shorter + "er") return true;
  if (longer === shorter + "ers") return true;
  if (longer === shorter + shorter.slice(-1) + "ed") return true;
  if (longer === shorter + shorter.slice(-1) + "ing") return true;
  if (shorter.endsWith("e") && longer === shorter.slice(0, -1) + "ing") return true;
  if (shorter.endsWith("e") && longer === shorter.slice(0, -1) + "ed") return true;
  return false;
}

function isSameStem(a: string, b: string): boolean {
  if (isInflectionOf(a, b)) return false;
  return stem(a) === stem(b) && a !== b;
}

function isPossibleTypoOrShortform(a: string, b: string): boolean {
  if (isInflectionOf(a, b)) return false;
  const lenRatio = Math.min(a.length, b.length) / Math.max(a.length, b.length);
  if (lenRatio < 0.6) return false;
  return distance(a, b) === 1;
}

export function detectConflictsAgainstCanonical(
  frequencies: WordFrequency[],
  canonicalWords: Set<string>,
): ConflictGroup[] {
  const allWords = frequencies.map((f) => f.word);
  const groups: ConflictGroup[] = [];
  for (const canonical of canonicalWords) {
    const offenders = allWords.filter(
      (w) => w !== canonical && (isSameStem(canonical, w) || isPossibleTypoOrShortform(canonical, w)),
    );
    if (offenders.length > 0) {
      groups.push({
        label: canonical,
        words: [canonical, ...offenders],
        isManual: false,
        conflictKind: "canonical",
        canonicalTerm: canonical,
      });
    }
  }
  return groups;
}

export function detectConflicts(frequencies: WordFrequency[]): ConflictGroup[] {
  const words = frequencies.map((f) => f.word);
  const visitedStem = new Set<string>();
  const visitedTypo = new Set<string>();
  const groups: ConflictGroup[] = [];

  for (let i = 0; i < words.length; i++) {
    if (visitedStem.has(words[i])) continue;
    const group: string[] = [words[i]];
    visitedStem.add(words[i]);
    for (let j = i + 1; j < words.length; j++) {
      if (visitedStem.has(words[j])) continue;
      if (isSameStem(words[i], words[j])) {
        group.push(words[j]);
        visitedStem.add(words[j]);
      }
    }
    if (group.length > 1) {
      groups.push({ label: group[0], words: group, isManual: false, conflictKind: "stem" });
    }
  }

  for (let i = 0; i < words.length; i++) {
    if (visitedTypo.has(words[i])) continue;
    const group: string[] = [words[i]];
    visitedTypo.add(words[i]);
    for (let j = i + 1; j < words.length; j++) {
      if (visitedTypo.has(words[j])) continue;
      if (isPossibleTypoOrShortform(words[i], words[j])) {
        group.push(words[j]);
        visitedTypo.add(words[j]);
      }
    }
    if (group.length > 1) {
      groups.push({ label: group[0], words: group, isManual: false, conflictKind: "typo" });
    }
  }

  return groups;
}

export function mergeConflictGroups(
  autoGroups: ConflictGroup[],
  manualGroups: ConflictGroup[],
): ConflictGroup[] {
  const manualWords = new Set(manualGroups.flatMap((g) => g.words));
  const filteredAuto = autoGroups
    .map((g) => ({
      ...g,
      words: g.words.filter((w) => !manualWords.has(w) || w === g.canonicalTerm),
    }))
    .filter((g) => g.words.length > 1);
  return [...manualGroups, ...filteredAuto];
}
