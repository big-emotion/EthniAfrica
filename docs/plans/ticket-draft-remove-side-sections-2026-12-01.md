---
type: Story
project: ETNI
parent_epic: ""
assignee: ""
labels: [yagni, cleanup, audience-audit]
---

# Remove the discoveries, dossiers, games, compare, appellations and wallpaper pages, with redirects

Draft written 2026-12-01. Not filed yet: the Atlassian connection used for this
session does not reach the ETNI project. Paste it into Jira as is.

## User story

As a reader who arrives from a search engine on a name,
I want the site to offer only pages that answer « where does this name come from »,
so that every link I follow leads to a name's story and never to a side section that is no longer maintained.

## Business value

Measured on Plausible over 90 days (2026-09-02 → 2026-12-01, consented sessions only, a floor): these sections brought **36 of 1,349 entries (2.7%)** and **19 visitors in November 2026**. Each one still costs code, tests, CI gates and editorial upkeep. People and name fiches bring 80% of Google arrivals and 76% of ChatGPT arrivals. The product effort goes there (companion decision « one page per subject »).

| Section                     | Visitors 90 d | Entries 90 d | Visitors Nov | Engagement                                              |
| --------------------------- | ------------: | -----------: | -----------: | ------------------------------------------------------- |
| `/fr/decouvertes`           |           229 |           13 |            8 | 2–10 s per card (swipe feed reached from home)          |
| `/fr/dossiers`              |            56 |            6 |            6 | Hub 50% bounce                                          |
| `/fr/jeux` (quiz, Mercator) |            50 |           17 |            5 | `game:start` 9 visitors in 90 days; Mercator 76% bounce |
| `/fr/comparer`              |             1 |            1 |            0 | —                                                       |
| `/fr/atlas/appellations`    |             1 |            0 |            0 | —                                                       |
| `/fr/fonds-decran`          |             0 |            0 |            0 | —                                                       |

Full evidence: [`../audience/pages-value-audit-2026-12-01.md`](../audience/pages-value-audit-2026-12-01.md), sections 4, 5 and 7.

## Scope

### In

- Delete the page routes and everything only they use:
  - `src/app/[lang]/decouvertes/`, `src/app/[lang]/dossiers/`, `src/app/[lang]/jeux/`, `src/app/[lang]/comparer/`, `src/app/[lang]/atlas/appellations/`, `src/app/[lang]/fonds-decran/`
  - `src/components/{discoveries,articles,dossiers,play,quiz,mercator,compare}/` and `src/lib/{discoveries,articles,dossiers,games,quiz}/`, **only the parts that nothing outside the deleted pages imports**. Let `npm run check:dead` (knip) and `npm run typecheck` decide, not the folder name.
  - `content/articles/*.json` (60 files), once the salvage step below is done.
- **308 redirects** for every deleted public URL. Follow the pattern of `src/lib/legacyEnglishPaths.ts`, wired in `src/proxy.ts`:
  - `/fr/decouvertes/<slug>` and `/fr/dossiers/<slug>` → the result page of the name the piece is about (`/fr/atlas/recherche/<nom>`) when there is one, otherwise `/fr`. Build the map from each article's subject.
  - `/fr/decouvertes`, `/fr/dossiers`, `/fr/jeux/**`, `/fr/comparer/**`, `/fr/atlas/appellations` and `/fr/fonds-decran` → `/fr`.
- Remove the entry points:
  - the header axes « Articles », « Jouer » and « Découvertes »
  - the footer links « Articles » and « Jouer »
  - the result page's « Voir aussi » lenses « Récits » and « Jeux » (copy in `src/lib/i18n/copy/searchFeed.ts`)
  - the route helpers in `src/lib/routing.ts`
  - the sitemap entries in `src/app/sitemap.ts`
- **Salvage before deletion.** For each article in `content/articles/`, check whether it carries a sourced name history that the matching fiche lacks, and list those in the PR description. Moving them into the fiches is a separate editorial ticket. Git keeps the rest.
- Test-first: write one redirect test per family of URLs (old URL → expected 308 target) before removing the routes.

### Out

- **Public API endpoints** `/api/v2/quiz`, `/api/v2/dossiers`, `/api/v2/compare` and the games service. Removing them is a breaking change to `src/lib/api/openapiV2.ts`, which `openapi:diff` flags. This needs its own decision and ticket.
- **Place pages** `/fr/atlas/lieux/*`. The result page does not read place names yet: `src/lib/search/naming.ts` reads people, country, family, patronyme and language only. They belong to the « one page per subject » work.
- Language and family fiches and hubs, which also belong to « one page per subject ».
- Any visible change to the fiches or to the result page, beyond removing the lenses and links above.
- The quiz question generation scripts and data (`scripts/generateQuizQuestions*`). They stay as long as the API stays.

## Acceptance criteria (Given-When-Then)

```
Given a reader opens /fr/decouvertes/origine-du-nom-mande
When the request reaches the site
Then the response is a 308 to /fr/atlas/recherche/mand%C3%A9
```

```
Given a reader opens /fr/jeux/mercator, /fr/jeux/quiz, /fr/comparer/peoples/A/B, /fr/atlas/appellations or /fr/fonds-decran
When the request reaches the site
Then the response is a 308 to /fr
```

```
Given any page of the site at 430, 768 and 1440 px
When the header, the menu and the footer render
Then no link points to /fr/decouvertes, /fr/dossiers, /fr/jeux, /fr/comparer, /fr/atlas/appellations or /fr/fonds-decran
```

```
Given the search result page for « peul »
When the « Voir aussi » row renders
Then it offers no « Récits » and no « Jeux » lens
```

```
Given the generated sitemap
When it is read
Then it lists none of the deleted URLs
```

```
Given the change is complete
When make check, check:dead, lint:req and check:orphan-docs run
Then they pass, and no REQ annotation points to a deleted feature
```

## Confluence impact (load-bearing)

Check each REQ title on Confluence before closing. Retire a REQ only when its whole statement is about a deleted feature. The annotation counts come from `git grep "@req REQ-NNN"` on 2026-12-01.

<!-- prettier-ignore -->
• REQ-156 — RETIRE (discoveries feed route: 9 of its 12 annotations are in deleted code; re-annotate the 3 header and embed tests)
• REQ-157 — RETIRE (discoveries catalog; check whether `src/lib/proverbs/proverbImages.ts` still needs it)
• REQ-158 — RETIRE (discoveries metadata; drop the sitemap assertion)
• REQ-159 — RETIRE (only in deleted code)
• REQ-160 — RETIRE (check `src/components/layout/SocialGlyphs.tsx`)
• REQ-164 — RETIRE (only in deleted code)
• REQ-185 — RETIRE (only in deleted code)
• REQ-103 — EDIT statement: the pages go, but the quiz API and generation code keep 18 annotations until the API ticket
• REQ-120 — EDIT statement: the pages go, `src/api/v2/handlers/games.ts` and its service stay
• REQ-113, REQ-114, REQ-121, REQ-175 — EDIT statement: the page parts go, the other annotations stay
• DEC — NEW
  Context: page value audit of 2026-12-01 (90 days of Plausible).
  Decision: EthniAfrica keeps only pages that answer the name question; it removes discoveries, dossiers, games, compare, appellations and wallpapers.
  Alternatives: keep them frozen, with no upkeep.
  Tradeoffs: older social posts that linked to discoveries now land on the name's result page.

The REQs shared with other code (REQ-022, 054, 056, 080, 091, 092, 097, 099, 101, 104, 106, 107, 108, 132, 140, 141, 145, 161, 180, 181, 184, 194) do not change. Only their annotations in the deleted files go. **Never delete `docs/confluence-spec/req-catalog.json`.**

## Dependencies

- The evidence file `docs/audience/pages-value-audit-2026-12-01.md`: commit it with this work or before, and link it so that `check:orphan-docs` passes.
- Companion decision, not a blocker: « one page per subject ». Its proposal mockup awaits approval at https://claude.ai/artifact/CSLb2s36NWBZEjJRvaYjbJ.
- Social production skill (`.claude/skills/ethniafrica-social-production/`): make sure no package destination still points to `/fr/decouvertes`.

## Assumptions / open questions

- Assumed: deletions with redirects need no new board (`docs/design/mockup-first-workflow.md`). The header loses three axes and the footer two links, though, so the same PR must update the `Main` board and the page boards on the site canvas.
- Open: should older discovery URLs shared on the networks point to the name's result page, as they do today, or to the subject's page once « one page per subject » ships? Update the redirect map when the single page lands.
