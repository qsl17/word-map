/**
 * Extracts identifier names from TypeScript source text using regex patterns.
 * Captures: variable/const/let declarations, function names, class names,
 * interface names, type aliases, enum names, and arrow function variable names.
 */
export function extractIdentifiers(source: string): string[] {
  const identifiers: string[] = [];

  const patterns: RegExp[] = [
    // const/let/var declarations
    /(?:const|let|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)/g,
    // function declarations
    /function\s+([A-Za-z_$][A-Za-z0-9_$]*)/g,
    // class declarations
    /class\s+([A-Za-z_$][A-Za-z0-9_$]*)/g,
    // interface declarations
    /interface\s+([A-Za-z_$][A-Za-z0-9_$]*)/g,
    // type aliases
    /type\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=/g,
    // enum declarations
    /enum\s+([A-Za-z_$][A-Za-z0-9_$]*)/g,
    // method definitions (inside classes/objects): methodName(
    /^\s{2,}([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/gm,
    // object property keys (short-hand or assigned)
    /^\s+([A-Za-z_$][A-Za-z0-9_$]*):/gm,
    // named exports: export { foo, bar }
    /export\s+\{\s*([A-Za-z_$][A-Za-z0-9_$,\s]*)\}/g,
  ];

  // Strip string literals and comments to avoid false matches
  const stripped = stripStringsAndComments(source);

  for (const pattern of patterns) {
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(stripped)) !== null) {
      const name = match[1]?.trim();
      if (name) {
        // Handle comma-separated export lists
        for (const part of name.split(",")) {
          const trimmed = part.trim();
          if (trimmed && /^[A-Za-z_$]/.test(trimmed)) {
            identifiers.push(trimmed);
          }
        }
      }
    }
  }

  return identifiers;
}

function stripStringsAndComments(source: string): string {
  // Remove line comments
  let result = source.replace(/\/\/[^\n]*/g, "");
  // Remove block comments
  result = result.replace(/\/\*[\s\S]*?\*\//g, "");
  // Remove template literals (replace content between backticks)
  result = result.replace(/`[^`]*`/g, "``");
  // Remove string literals
  result = result.replace(/"(?:[^"\\]|\\.)*"/g, '""');
  result = result.replace(/'(?:[^'\\]|\\.)*'/g, "''");
  return result;
}
