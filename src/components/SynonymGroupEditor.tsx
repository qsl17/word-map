import { useState } from "react";
import type { ConflictGroup } from "../utils/conflictDetector";

const STORAGE_KEY = "word-map:manual-groups";

export function loadManualGroups(): ConflictGroup[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ConflictGroup[]) : [];
  } catch {
    return [];
  }
}

function saveManualGroups(groups: ConflictGroup[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(groups));
}

interface Props {
  groups: ConflictGroup[];
  onChange: (groups: ConflictGroup[]) => void;
}

export function SynonymGroupEditor({ groups, onChange }: Props) {
  const [newLabel, setNewLabel] = useState("");
  const [newWords, setNewWords] = useState("");
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editWords, setEditWords] = useState("");

  function addGroup() {
    const label = newLabel.trim();
    const words = newWords
      .split(/[,\s]+/)
      .map((w) => w.trim().toLowerCase())
      .filter(Boolean);
    if (!label || words.length < 2) return;

    const updated = [...groups, { label, words, isManual: true }];
    saveManualGroups(updated);
    onChange(updated);
    setNewLabel("");
    setNewWords("");
  }

  function startEdit(i: number) {
    setEditingIndex(i);
    setEditLabel(groups[i].label);
    setEditWords(groups[i].words.join(", "));
  }

  function saveEdit() {
    if (editingIndex === null) return;
    const label = editLabel.trim();
    const words = editWords
      .split(/[,\s]+/)
      .map((w) => w.trim().toLowerCase())
      .filter(Boolean);
    if (!label || words.length < 1) return;

    const updated = groups.map((g, i) =>
      i === editingIndex ? { label, words, isManual: true } : g,
    );
    saveManualGroups(updated);
    onChange(updated);
    setEditingIndex(null);
  }

  function removeGroup(i: number) {
    const updated = groups.filter((_, idx) => idx !== i);
    saveManualGroups(updated);
    onChange(updated);
  }

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">
        Manual Synonym Groups
      </h3>

      {/* Existing groups */}
      <div className="space-y-2">
        {groups.map((g, i) => (
          <div key={i} className="rounded bg-gray-800 p-2">
            {editingIndex === i ? (
              <div className="space-y-1">
                <input
                  className="w-full rounded bg-gray-700 px-2 py-1 text-sm text-white"
                  placeholder="Group label"
                  value={editLabel}
                  onChange={(e) => setEditLabel(e.target.value)}
                />
                <input
                  className="w-full rounded bg-gray-700 px-2 py-1 text-sm text-white"
                  placeholder="Words (comma or space separated)"
                  value={editWords}
                  onChange={(e) => setEditWords(e.target.value)}
                />
                <div className="flex gap-2">
                  <button
                    onClick={saveEdit}
                    className="text-xs bg-blue-600 hover:bg-blue-500 px-2 py-1 rounded"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setEditingIndex(null)}
                    className="text-xs text-gray-400 hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-gray-300">
                    {g.label}
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    {g.words.join(", ")}
                  </div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button
                    onClick={() => startEdit(i)}
                    className="text-xs text-gray-400 hover:text-white"
                    title="Edit"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => removeGroup(i)}
                    className="text-xs text-gray-400 hover:text-red-400"
                    title="Remove"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
        {!groups.length && (
          <p className="text-xs text-gray-500">No manual groups yet.</p>
        )}
      </div>

      {/* Add new group */}
      <div className="space-y-1 border-t border-gray-700 pt-3">
        <p className="text-xs text-gray-400">Add synonym group</p>
        <input
          className="w-full rounded bg-gray-800 border border-gray-600 px-2 py-1 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
          placeholder="Group label (e.g. scheduling concept)"
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
        />
        <input
          className="w-full rounded bg-gray-800 border border-gray-600 px-2 py-1 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
          placeholder="Words: shift, event, slot, appointment"
          value={newWords}
          onChange={(e) => setNewWords(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addGroup()}
        />
        <button
          onClick={addGroup}
          className="w-full text-sm bg-blue-700 hover:bg-blue-600 rounded py-1 mt-1 transition-colors"
        >
          + Add group
        </button>
      </div>
    </div>
  );
}
