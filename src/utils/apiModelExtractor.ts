import { splitIdentifier } from "./wordSplitter";
import type { ScannedFile } from "./fileScanner";

export interface ApiModelInfo {
  /** The canonical business words extracted from model file names */
  canonicalWords: Set<string>;
  /** Raw model names found (e.g. "Shift", "EmployeeAvailability") */
  modelNames: string[];
  /** Whether an openapi-codegen api folder was detected at all */
  detected: boolean;
}

/**
 * Detects whether the scanned project contains an openapi-typescript-codegen
 * generated api folder (src/api/.../models/*.ts) and extracts the model names
 * as canonical business domain words.
 *
 * These become the "ground truth" vocabulary the backend has defined.
 */
export function extractApiModels(files: ScannedFile[]): ApiModelInfo {
  // Match any path like: api/<anything>/models/SomeName.ts
  // or simply: api/models/SomeName.ts
  const MODEL_PATH =
    /(?:^|\/|\\)api(?:[/\\][^/\\]+)?[/\\]models[/\\]([A-Za-z][A-Za-z0-9]*)\.ts$/;

  const modelNames: string[] = [];

  for (const file of files) {
    const match = MODEL_PATH.exec(file.path);
    if (match) {
      const name = match[1];
      // Skip barrel/index files
      if (name && name !== "index" && name !== "Index") {
        modelNames.push(name);
      }
    }
  }

  if (!modelNames.length) {
    return { canonicalWords: new Set(), modelNames: [], detected: false };
  }

  // Split each model name into words (PascalCase split) and collect unique words.
  // We keep all words here without stop-word filtering — the model name IS the domain language.
  // We only strip very generic suffixes that openapi-codegen appends automatically.
  const CODEGEN_SUFFIXES =
    /^(request|response|dto|vo|payload|body|input|output|base|abstract)$/;

  const canonicalWords = new Set<string>();
  for (const modelName of modelNames) {
    const words = splitIdentifier(modelName).filter(
      (w) => w.length >= 3 && !CODEGEN_SUFFIXES.test(w),
    );
    words.forEach((w) => canonicalWords.add(w));
  }

  return { canonicalWords, modelNames, detected: true };
}
