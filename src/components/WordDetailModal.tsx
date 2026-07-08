import type { WordFrequency } from "../utils/wordFrequency";

interface Props {
  word: string;
  frequency: WordFrequency | undefined;
  isCanonical?: boolean;
  onClose: () => void;
}

export function WordDetailModal({
  word,
  frequency,
  isCanonical,
  onClose,
}: Props) {
  return (
    <div
      className="fixed inset-0 bg-black/60 flex items-center justify-center z-50"
      onClick={onClose}
    >
      <div
        className="bg-gray-900 border border-gray-700 rounded-xl p-6 max-w-md w-full mx-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold text-white">"{word}"</h2>
            {isCanonical && (
              <span className="text-xs text-amber-300 font-semibold">
                ⚡ Canonical API model term
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white text-xl leading-none"
          >
            ✕
          </button>
        </div>
        {frequency ? (
          <>
            <p className="text-gray-400 text-sm mb-3">
              Used{" "}
              <span className="text-white font-semibold">
                {frequency.count}
              </span>{" "}
              time(s) across{" "}
              <span className="text-white font-semibold">
                {frequency.files.length}
              </span>{" "}
              file(s)
            </p>
            <div className="space-y-1 max-h-60 overflow-y-auto">
              {frequency.files.map((f) => (
                <div
                  key={f}
                  className="text-xs text-gray-400 font-mono bg-gray-800 rounded px-2 py-1"
                >
                  {f}
                </div>
              ))}
            </div>
          </>
        ) : isCanonical ? (
          <p className="text-gray-500 text-sm">
            This term comes from your API models but isn't used in the codebase
            yet.
          </p>
        ) : (
          <p className="text-gray-500">No frequency data available.</p>
        )}
      </div>
    </div>
  );
}
