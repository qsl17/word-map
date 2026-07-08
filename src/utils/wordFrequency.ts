import { extractIdentifiers } from "./identifierExtractor";
import { processIdentifier } from "./wordSplitter";
import type { ScannedFile } from "./fileScanner";

export interface WordFrequency {
  word: string;
  count: number;
  /** Files that contain at least one identifier with this word */
  files: string[];
}

export function buildWordFrequency(files: ScannedFile[]): WordFrequency[] {
  const wordMap = new Map<string, { count: number; files: Set<string> }>();

  for (const file of files) {
    const identifiers = extractIdentifiers(file.content);
    for (const identifier of identifiers) {
      const words = processIdentifier(identifier);
      for (const word of words) {
        const existing = wordMap.get(word);
        if (existing) {
          existing.count++;
          existing.files.add(file.path);
        } else {
          wordMap.set(word, { count: 1, files: new Set([file.path]) });
        }
      }
    }
  }

  return Array.from(wordMap.entries())
    .map(([word, { count, files }]) => ({
      word,
      count,
      files: Array.from(files),
    }))
    .sort((a, b) => b.count - a.count);
}
