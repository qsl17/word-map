import type { ConflictGroup } from "../utils/conflictDetector";
import type { WordFrequency } from "../utils/wordFrequency";

interface Props {
  groups: ConflictGroup[];
  frequencies: WordFrequency[];
  onWordClick?: (word: string) => void;
}

const GROUP_COLOURS = [
  "border-red-500 bg-red-950/30",
  "border-orange-500 bg-orange-950/30",
  "border-yellow-500 bg-yellow-950/30",
  "border-green-500 bg-green-950/30",
  "border-sky-500 bg-sky-950/30",
  "border-violet-500 bg-violet-950/30",
  "border-pink-500 bg-pink-950/30",
  "border-teal-500 bg-teal-950/30",
];

const BADGE_COLOURS = [
  "bg-red-500/20 text-red-300",
  "bg-orange-500/20 text-orange-300",
  "bg-yellow-500/20 text-yellow-300",
  "bg-green-500/20 text-green-300",
  "bg-sky-500/20 text-sky-300",
  "bg-violet-500/20 text-violet-300",
  "bg-pink-500/20 text-pink-300",
  "bg-teal-500/20 text-teal-300",
];

function conflictLabel(group: ConflictGroup): string {
  if (group.isManual) return "✏️ Manual group";
  switch (group.conflictKind) {
    case "canonical":
      return "⚡ API model conflict";
    case "typo":
      return "🔤 Possible typo / shortform";
    case "stem":
      return "🌿 Shared root word";
    case "synonym":
      return "🔁 Dictionary synonyms";
    default:
      return "⚠️ Auto-detected";
  }
}

function conflictDescription(group: ConflictGroup): string {
  if (group.isManual) return "Manually defined synonym group.";
  switch (group.conflictKind) {
    case "canonical":
      return `Consider replacing these terms with the canonical API model name "${group.canonicalTerm}".`;
    case "typo":
      return "These look like a typo or abbreviation of each other. Confirm they refer to the same thing.";
    case "stem":
      return "These share a root word and may refer to the same concept. Consider standardising to one term.";
    case "synonym":
      return "A thesaurus confirms these are synonyms. If they refer to the same concept in your domain, standardise to one term.";
    default:
      return "These terms may refer to the same concept. Consider standardising to one.";
  }
}

export function ConflictsPanel({ groups, frequencies, onWordClick }: Props) {
  const freqMap = new Map(frequencies.map((f) => [f.word, f]));

  if (!groups.length) {
    return (
      <div className="text-gray-500 text-sm text-center py-8">
        No terminology conflicts detected.
      </div>
    );
  }

  return (
    <div className="space-y-3 overflow-y-auto max-h-full">
      {groups.map((group, i) => {
        const colourClass = GROUP_COLOURS[i % GROUP_COLOURS.length];
        const badgeColour = BADGE_COLOURS[i % BADGE_COLOURS.length];
        const isApiConflict = group.conflictKind === "canonical";

        return (
          <div
            key={group.label + i}
            className={`rounded-lg border p-3 ${isApiConflict ? "border-amber-500/60 bg-amber-950/20" : colourClass}`}
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                {conflictLabel(group)}
              </span>
            </div>

            {isApiConflict && (
              <p className="text-xs text-amber-300 mb-2">
                Canonical term:{" "}
                <button
                  onClick={() => onWordClick?.(group.canonicalTerm!)}
                  className="font-bold underline underline-offset-2 hover:text-amber-200"
                >
                  {group.canonicalTerm}
                </button>
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              {group.words.map((word) => {
                const freq = freqMap.get(word);
                const isCanonical = word === group.canonicalTerm;
                return (
                  <button
                    key={word}
                    onClick={() => onWordClick?.(word)}
                    className={`rounded px-2 py-0.5 text-sm font-medium hover:opacity-80 transition-opacity ${
                      isCanonical
                        ? "bg-amber-500/30 text-amber-200 ring-1 ring-amber-400"
                        : badgeColour
                    }`}
                    title={
                      isCanonical
                        ? "⚡ Canonical API model term"
                        : freq
                          ? `${freq.count} uses in ${freq.files.length} file(s)`
                          : word
                    }
                  >
                    {isCanonical && <span className="mr-1">⚡</span>}
                    {word}
                    {freq && !isCanonical && (
                      <span className="ml-1 opacity-60 text-xs">
                        ×{freq.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <p className="mt-2 text-xs text-gray-400">
              {conflictDescription(group)}
            </p>
          </div>
        );
      })}
    </div>
  );
}
