export interface ScannedFile {
  path: string;
  content: string;
}

/**
 * Recursively reads all .ts and .tsx files from a user-picked directory,
 * skipping node_modules, dist, .git, and build folders.
 */
export async function scanDirectory(
  dirHandle: FileSystemDirectoryHandle,
  basePath = "",
): Promise<ScannedFile[]> {
  const SKIP_DIRS = new Set([
    "node_modules",
    "dist",
    ".git",
    "build",
    "coverage",
    ".next",
    "out",
  ]);
  const results: ScannedFile[] = [];

  for await (const [name, handle] of dirHandle) {
    const fullPath = basePath ? `${basePath}/${name}` : name;

    if (handle.kind === "directory") {
      if (!SKIP_DIRS.has(name)) {
        const nested = await scanDirectory(
          handle as FileSystemDirectoryHandle,
          fullPath,
        );
        results.push(...nested);
      }
    } else if (handle.kind === "file") {
      if (name.endsWith(".ts") || name.endsWith(".tsx")) {
        const file = await (handle as FileSystemFileHandle).getFile();
        const content = await file.text();
        results.push({ path: fullPath, content });
      }
    }
  }

  return results;
}
