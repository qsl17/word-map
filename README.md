# 🗺️ Word Map

A browser-based domain language analyser for TypeScript/React projects. Scan a project folder, visualise the vocabulary developers use in their identifiers, and detect when different terms are being used for the same business concept.

---

## Why this exists

In long-lived codebases, different developers (or the same developer at different times) often reach for different words to describe the same domain concept:

- `shift` vs `event` vs `slot` — all meaning the same schedulable unit
- `user` vs `employee` vs `staff` — the same person, named differently
- `create` vs `add` vs `new` vs `register` — the same operation, expressed inconsistently

This drift makes code harder to read, search, and reason about. **Word Map** makes the problem visible so your team can agree on a shared language — ideally aligned with the backend/API model.

---

## How it works

### 1. File scanning

Uses the browser [File System Access API](https://developer.mozilla.org/en-US/docs/Web/API/File_System_Access_API) (`showDirectoryPicker`) to read `.ts` and `.tsx` files directly from your local disk. **No files are uploaded anywhere.** Works entirely offline once loaded.

### 2. Identifier extraction

Parses each file with regex to extract:

- Variable declarations (`const`, `let`, `var`)
- Function and method names
- Type and interface names
- Enum names and members
- Class names
- React component props and JSX attribute names
- Import names

### 3. Word splitting

Each identifier is split from camelCase or PascalCase into individual words:

- `getUserShiftList` → `get`, `user`, `shift`, `list`
- `EmployeeEventModal` → `employee`, `event`, `modal`

### 4. Stop word filtering

~350 common React/TypeScript words are filtered out so the word cloud shows only **business-domain vocabulary**. Filtered categories include:

- JavaScript/TypeScript keywords (`const`, `return`, `export`, …)
- React primitives (`useEffect`, `useState`, `props`, `children`, …)
- Generic programming terms (`handler`, `wrapper`, `utils`, `index`, …)
- Common data-structure words (`list`, `item`, `data`, `value`, …)
- UI/styling terms (`modal`, `button`, `style`, `color`, …)

Minimum word length is 4 characters.

### 5. Word cloud

Renders a [D3-cloud](https://github.com/jasondavies/d3-cloud) word cloud where font size is proportional to frequency. Words involved in a conflict are coloured by their conflict group. API canonical terms are rendered in **amber/gold**.

---

## Conflict detection

Word Map detects four kinds of terminology conflicts:

### 🌿 Shared root word

Two words share the same stem after stripping common suffixes (`-ing`, `-tion`, `-sion`, `-ed`, `-er`, `-ers`, `-es`). Example: `schedule` and `scheduling`.

Inflections of the same word are **not** flagged — `shift` (singular) and `shifts` (array) are treated as the same word, not a conflict.

### 🔤 Possible typo / shortform

Levenshtein distance of exactly 1, with a length ratio ≥ 0.6. Catches abbreviations and near-misses like `auth` vs `oauth`, not false positives like `person` vs `version`.

### ⚡ API model conflict

When the scanned project contains a `src/api/*/models/` folder (output from [openapi-typescript-codegen](https://github.com/ferdikoomen/openapi-typescript-codegen)), those model file names are treated as the **canonical business vocabulary**. Any project word that conflicts (via stem or typo) with a canonical term is flagged as an API model conflict.

This supports a **backend-driven design** philosophy: the server's domain model defines the language, and frontend deviations are surfaced as conflicts.

### 🔁 Dictionary synonyms

Uses the offline [synonyms](https://www.npmjs.com/package/synonyms) package (WordNet-derived dictionary) to check whether any two domain words in the project are synonyms of each other. No network requests required.

### ✏️ Manual groups

Use the **Synonyms** tab to manually define synonym groups. These persist in `localStorage` across sessions and are merged with auto-detected conflicts.

---

## API model canonical terms

If the scanned project has the structure:

```
src/
  api/
    ShiftService/
      models/
        ShiftResponse.ts
        CreateShiftRequest.ts
    EmployeeService/
      models/
        EmployeeDto.ts
```

Word Map will:

1. Detect the `models/` folders and extract words from each model file name
2. Strip codegen suffixes (`Request`, `Response`, `Dto`, `Vo`, `Payload`, `Body`, `Input`, `Output`, `Base`, `Abstract`)
3. Mark the remaining words (`shift`, `create`, `employee`) as **canonical**
4. Render them in amber in the word cloud
5. Flag any non-canonical word that conflicts with a canonical word as an `⚡ API model conflict`

---

## Setup

```bash
npm install
npm run dev
```

Open in Chrome or Edge (File System Access API required). Firefox is not supported.

---

## Stack

| Library                | Purpose                         |
| ---------------------- | ------------------------------- |
| React 18 + Vite        | App framework                   |
| TypeScript             | Type safety                     |
| Tailwind CSS v3        | Styling                         |
| D3 + d3-cloud          | Word cloud layout and rendering |
| fastest-levenshtein    | Typo detection                  |
| synonyms (WordNet)     | Offline synonym dictionary      |
| File System Access API | Local folder access (no upload) |
