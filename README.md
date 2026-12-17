# SOCS 005 — Rizal Course Reviewer

A scalable Next.js (App Router + TypeScript + Tailwind CSS) study reviewer for SOCS 005, covering **212 items** and **39 historical figures** across Modules 1–3 (`M1` Rizal Law, `M2` Theory of Nationalism, `M3` Roots of Fervor).

All counts, module selectors, matching sets, coverage metrics, and figure tallies are computed dynamically from the central module registry (`src/data/modules/index.ts`), so adding new modules or questions requires zero changes to components or quiz logic.

## Features
- **Identification (`/identification`):** Typed recall with diacritic and punctuation normalization, honorific-insensitive name matching, alternate name aliases, minor spelling-slip tolerance (`almost`), strict digit matching (e.g. `1871` vs `1872`), and 1 retry per question.
- **Matching (`/matching`):** Balanced sets of 8–10 pairs with pointer drag-and-drop (mouse & touch with edge auto-scroll), tap-to-select / tap-to-place fallback, full keyboard navigation, and both **Instant check** and **Batch check** modes.
- **Weak spots (`/weak-spots`):** Collects missed items across both modes and removes them once answered cleanly on the first attempt.
- **Coverage ledger (`/coverage`):** Tracks practice coverage across all items and dual-way (Identification + Matching) completion for historical figures, persisted in `localStorage` with backward-compatible `v1`/`v2` migration and per-module indexing.
- **Multi-module scope:** Practice a single module, any combination of modules, or all modules.
- **Light & dark themes:** Warm archival rag-paper light mode and espresso-charcoal dark mode, respecting `prefers-color-scheme` by default without flash of unstyled/wrong theme.

## Tech Stack
- **Framework:** Next.js 15 (App Router)
- **Language:** TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitAny: true`)
- **Styling:** Tailwind CSS + CSS custom property theme tokens (zero external UI libraries)
- **Deployment:** Zero-config Vercel deployment

## Local Setup

```bash
npm install
npm run validate   # Validate module data schema, IDs, and counts
npm test           # Run unit tests for grading, sets, migration, and validation
npm run typecheck  # Strict TypeScript check
npm run dev        # Start local dev server at http://localhost:3000
npm run build      # Runs validation + Next.js production build
```

> **Windows PowerShell note:** If PowerShell execution policy blocks `npm`, run `npm.cmd` (e.g., `npm.cmd run dev`).

## Deploying on Vercel (Zero Configuration)
1. Push this repository to GitHub, GitLab, or Bitbucket.
2. In the [Vercel Dashboard](https://vercel.com/new), click **Add New… → Project** and import the repository.
3. Keep all default settings (Framework Preset: **Next.js**, Build Command: `npm run build`, Output Directory: `.next`). No environment variables or `vercel.json` are required.
4. Click **Deploy**.

Alternatively, deploy from your terminal with the Vercel CLI:
```bash
npx vercel
```

---

## How to Add a New Module and Questions

Adding a new module takes **two edits** and zero component/logic changes:

### Step 1: Review the Data Schema (`src/types/quiz.ts`)

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | `number` | Yes | Unique positive integer module ID (e.g., `4`) |
| `code` | `string` | Yes | Short code shown in badges and ledger (e.g., `'M4'`) |
| `slug` | `string` | Yes | Kebab-case identifier matching filename (e.g., `'m4-rizal-in-europe'`) |
| `shortTitle` | `string` | Yes | Concise label for selector pills (e.g., `'Rizal in Europe'`) |
| `title` | `string` | Yes | Full module title (e.g., `'Rizal in Europe'`) |
| `description` | `string` | Yes | Short module summary |
| `items` | `QuizItem[]` | Yes | Non-empty array of study items |

Each item inside `items` follows `QuizItem`:

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | `string` | Yes | Globally unique item ID (e.g., `'M4-01'`) |
| `moduleId` | `number` | Yes | Must match the parent module's `id` |
| `category` | `'term' \| 'person' \| 'law_event'` | Yes | Item type for filtering and matching pairing |
| `isFigure` | `boolean` | Yes | Must be `true` when `category === 'person'`, `false` otherwise |
| `label` | `string` | Yes | Display name in Coverage ledger and Weak spots |
| `clue` | `string` | Yes | Prompt shown in Identification mode |
| `answer` | `string` | Yes | Canonical answer shown in feedback |
| `aliases` | `string[]` | Yes | Accepted alternate forms (must contain at least 1 string) |
| `explain` | `string` | Yes | Explanation displayed after answering |
| `matchLeft` | `string` | Yes | Draggable card text in Matching mode |
| `matchRight` | `string` | Yes | Target slot description in Matching mode |

### Step 2: Create the New Module Data File

Create `src/data/modules/m4-rizal-in-europe.ts`:

```ts
// Module 4 (Rizal in Europe) study dataset.
import type { QuizModule } from '@/types/quiz';

export const m4RizalInEurope: QuizModule = {
  id: 4,
  code: 'M4',
  slug: 'm4-rizal-in-europe',
  shortTitle: 'Rizal in Europe',
  title: 'Rizal in Europe',
  description: 'Rizal’s travels, Propaganda Movement contributions, and European writings.',
  items: [
    {
      id: 'M4-01',
      moduleId: 4,
      category: 'law_event',
      isFigure: false,
      label: 'La Solidaridad',
      clue: 'The fortnightly reformist newspaper of the Propaganda Movement founded in Barcelona in 1889.',
      answer: 'La Solidaridad',
      aliases: ['La Solidaridad', 'Solidaridad'],
      explain: 'Founded on February 15, 1889 and edited first by Graciano Lopez Jaena, then Marcelo H. del Pilar.',
      matchLeft: 'La Solidaridad',
      matchRight: 'The fortnightly reformist newspaper of the Propaganda Movement founded in Barcelona in 1889.',
    },
    {
      id: 'M4-02',
      moduleId: 4,
      category: 'person',
      isFigure: true,
      label: 'Graciano Lopez Jaena',
      clue: 'First editor of La Solidaridad and author of Fray Botod.',
      answer: 'Graciano Lopez Jaena',
      aliases: ['Graciano Lopez Jaena', 'Lopez Jaena', 'Jaena'],
      explain: 'Orator and reformist writer who co-founded La Solidaridad in 1889.',
      matchLeft: 'Graciano Lopez Jaena',
      matchRight: 'First editor of La Solidaridad and author of Fray Botod.',
    },
  ],
};
```

### Step 3: Register the Module in `src/data/modules/index.ts`

Import your module and append it to `MODULES`:

```ts
import { m1RizalLaw } from './m1-rizal-law';
import { m2TheoryOfNationalism } from './m2-theory-of-nationalism';
import { m3RootsOfFervor } from './m3-roots-of-fervor';
import { m4RizalInEurope } from './m4-rizal-in-europe';

export const MODULES: readonly QuizModule[] = [
  m1RizalLaw,
  m2TheoryOfNationalism,
  m3RootsOfFervor,
  m4RizalInEurope,
];
```

### Step 4: Validate & Verify

Run the automated data validator and type checker:

```bash
npm run validate
npm run typecheck
npm run build
```

The Overview page, Module Selector, Matching sets, Coverage Ledger, and Historical Figure counts will automatically update with your new module and items—while all existing `localStorage` progress stays intact.
