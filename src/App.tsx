import { useState, useCallback, useMemo } from "react";
import { scanDirectory } from "./utils/fileScanner";
import { buildWordFrequency } from "./utils/wordFrequency";
import {
  detectConflicts,
  detectConflictsAgainstCanonical,
  mergeConflictGroups,
} from "./utils/conflictDetector";
import type { ConflictGroup } from "./utils/conflictDetector";
import type { WordFrequency } from "./utils/wordFrequency";
import { extractApiModels } from "./utils/apiModelExtractor";
import type { ApiModelInfo } from "./utils/apiModelExtractor";
import { detectSynonymConflicts } from "./utils/synonymDetector";
import { WordCloud } from "./components/WordCloud";
import { ConflictsPanel } from "./components/ConflictsPanel";
import {
  SynonymGroupEditor,
  loadManualGroups,
} from "./components/SynonymGroupEditor";
import { WordDetailModal } from "./components/WordDetailModal";

type Tab = "conflicts" | "synonyms";

export default function App() {
  const [frequencies, setFrequencies] = useState<WordFrequency[]>([]);
  const [apiModels, setApiModels] = useState<ApiModelInfo>({
    canonicalWords: new Set(),
    modelNames: [],
    detected: false,
  });
  const [synonymGroups, setSynonymGroups] = useState<ConflictGroup[]>([]);
  const [manualGroups, setManualGroups] =
    useState<ConflictGroup[]>(loadManualGroups);
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState("");
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("conflicts");
  const [folderName, setFolderName] = useState<string | null>(null);

  const autoGroups = useMemo(() => {
    const baseGroups = apiModels.detected && apiModels.canonicalWords.size > 0
      ? detectConflictsAgainstCanonical(frequencies, apiModels.canonicalWords)
      : detectConflicts(frequencies);
    // Merge synonym groups in — deduplicate words already in base groups
    const baseWords = new Set(baseGroups.flatMap((g) => g.words));
    const filteredSynonymGroups = synonymGroups
      .map((g) => ({ ...g, words: g.words.filter((w) => !baseWords.has(w)) }))
      .filter((g) => g.words.length > 1);
    return [...baseGroups, ...filteredSynonymGroups];
  }, [frequencies, apiModels, synonymGroups]);

  const allGroups = useMemo(
    () => mergeConflictGroups(autoGroups, manualGroups),
    [autoGroups, manualGroups],
  );

  const pickFolder = useCallback(async () => {
    try {
      const dirHandle = await (
        window as Window & {
          showDirectoryPicker: () => Promise<FileSystemDirectoryHandle>;
        }
      ).showDirectoryPicker();

      setScanning(true);
      setSynonymGroups([]);
      setProgress("Scanning files…");
      setFolderName(dirHandle.name);

      const files = await scanDirectory(dirHandle);
      setProgress(`Analysing ${files.length} TypeScript file(s)…`);

      const models = extractApiModels(files);
      setApiModels(models);

      const freqs = buildWordFrequency(files);
      setFrequencies(freqs);
      setProgress("Checking offline synonym dictionary…");

      const synGroups = detectSynonymConflicts(freqs, 80, (msg) =>
        setProgress(msg),
      );
      setSynonymGroups(synGroups);
      setProgress("");
      setScanning(false);
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        console.error(err);
        setProgress("Error scanning folder.");
      }
      setScanning(false);
    }
  }, []);

  const selectedFreq = useMemo(
    () => frequencies.find((f) => f.word === selectedWord),
    [frequencies, selectedWord],
  );

  const conflictCount = allGroups.length;
  const fileCount = useMemo(() => {
    const all = new Set(frequencies.flatMap((f) => f.files));
    return all.size;
  }, [frequencies]);

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 flex flex-col">
      {/* Header */}
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">🗺️ Word Map</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Domain language analyser for TypeScript projects
          </p>
        </div>
        <div className="flex items-center gap-4">
          {folderName && (
            <div className="text-xs text-gray-400 font-mono bg-gray-800 rounded px-3 py-1 flex items-center gap-2">
              <span>📁 {folderName}</span>
              {fileCount > 0 && (
                <span className="text-gray-500">
                  · {fileCount} files · {frequencies.length} words
                </span>
              )}
              {apiModels.detected && (
                <span
                  className="bg-amber-500/20 text-amber-300 rounded px-1.5 py-0.5 text-xs font-semibold"
                  title={`API models: ${apiModels.modelNames.join(", ")}`}
                >
                  ⚡ {apiModels.canonicalWords.size} API terms
                </span>
              )}
            </div>
          )}
          <button
            onClick={pickFolder}
            disabled={scanning}
            className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            {scanning ? "⏳ Scanning…" : "📂 Open project folder"}
          </button>
        </div>
      </header>

      {/* Progress bar */}
      {progress && (
        <div className="bg-gray-900 border-b border-gray-800 px-6 py-2 text-sm text-gray-400 flex items-center gap-2">
          <span className="inline-block w-3 h-3 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
          {progress}
        </div>
      )}

      {frequencies.length === 0 ? (
        /* Empty state */
        <div className="flex-1 flex flex-col items-center justify-center gap-6 text-center p-8">
          <div className="text-6xl">🗺️</div>
          <div>
            <h2 className="text-2xl font-semibold mb-2">
              Analyse your project's domain language
            </h2>
            <p className="text-gray-400 max-w-md text-sm leading-relaxed">
              Open a TypeScript/React project folder. Word Map will scan all{" "}
              <code className="text-blue-400">.ts</code> and{" "}
              <code className="text-blue-400">.tsx</code> files, split
              identifier names into words, and visualise their frequency —
              helping you spot when developers use different terms for the same
              concept.
            </p>
            <p className="text-gray-500 max-w-md text-xs mt-2 leading-relaxed">
              If the project has a{" "}
              <code className="text-amber-400">src/api/models</code> folder
              (openapi-typescript-codegen), those model names become the
              canonical vocabulary and conflicts are detected against them.
            </p>
          </div>
          <button
            onClick={pickFolder}
            disabled={scanning}
            className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold px-6 py-3 rounded-xl text-base transition-colors"
          >
            📂 Open project folder
          </button>
          <p className="text-xs text-gray-600">
            Uses the browser File System Access API — no files are uploaded
            anywhere.
          </p>
        </div>
      ) : (
        /* Main layout */
        <div className="flex-1 flex overflow-hidden">
          {/* Word cloud — main area */}
          <div className="flex-1 p-4 overflow-hidden">
            <div className="w-full h-full rounded-xl bg-gray-900 border border-gray-800 overflow-hidden">
              <WordCloud
                frequencies={frequencies}
                conflictGroups={allGroups}
                canonicalWords={apiModels.canonicalWords}
                onWordClick={setSelectedWord}
              />
            </div>
          </div>

          {/* Sidebar */}
          <aside className="w-80 border-l border-gray-800 flex flex-col overflow-hidden">
            {/* Tab bar */}
            <div className="flex border-b border-gray-800">
              <button
                onClick={() => setActiveTab("conflicts")}
                className={`flex-1 py-3 text-sm font-medium transition-colors ${
                  activeTab === "conflicts"
                    ? "text-white border-b-2 border-blue-500"
                    : "text-gray-400 hover:text-gray-200"
                }`}
              >
                ⚠️ Conflicts
                {conflictCount > 0 && (
                  <span className="ml-1 bg-yellow-500 text-yellow-900 text-xs font-bold rounded-full px-1.5">
                    {conflictCount}
                  </span>
                )}
              </button>
              <button
                onClick={() => setActiveTab("synonyms")}
                className={`flex-1 py-3 text-sm font-medium transition-colors ${
                  activeTab === "synonyms"
                    ? "text-white border-b-2 border-blue-500"
                    : "text-gray-400 hover:text-gray-200"
                }`}
              >
                ✏️ Synonyms
              </button>
            </div>

            {/* Tab content */}
            <div className="flex-1 overflow-y-auto p-4">
              {activeTab === "conflicts" ? (
                <ConflictsPanel
                  groups={allGroups}
                  frequencies={frequencies}
                  onWordClick={setSelectedWord}
                />
              ) : (
                <SynonymGroupEditor
                  groups={manualGroups}
                  onChange={setManualGroups}
                />
              )}
            </div>

            {/* Legend */}
            <div className="border-t border-gray-800 px-4 py-3 space-y-1">
              <p className="text-xs text-gray-500">
                Click any word to see which files use it.
              </p>
              {apiModels.detected && (
                <p className="text-xs text-amber-600">
                  ⚡ Gold words = canonical API model terms
                </p>
              )}
              {synonymGroups.length > 0 && (
                <p className="text-xs text-blue-500">
                  🔁 {synonymGroups.length} synonym group(s) detected (offline)
                </p>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Word detail modal */}
      {selectedWord && (
        <WordDetailModal
          word={selectedWord}
          frequency={selectedFreq}
          isCanonical={apiModels.canonicalWords.has(selectedWord)}
          onClose={() => setSelectedWord(null)}
        />
      )}
    </div>
  );
}
