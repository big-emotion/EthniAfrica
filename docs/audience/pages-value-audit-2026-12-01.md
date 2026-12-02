# Page value audit — 2026-12-01

Question asked by the operator: which pages earn their keep? Detail pages
(people, name, country, language, family) against the search result page, and
whether the games, discoveries and dossiers should go. YAGNI and KISS: what
does not serve a reader is removed.

Companion to [`audit-2026-12-01.md`](audit-2026-12-01.md) (30-day audience
audit, same day). This report uses a longer window to judge whole sections.

**Period:** 2026-09-02 → 2026-12-01 (Plausible `period=custom`, 90 days),
with a per-month split (Sept, Oct, Nov). **Consented sessions only**: every
figure is a floor, not the audience. At these volumes, read ranks and ratios,
not exact counts. `time_on_page` is unreliable for single-page visits; scroll
depth is the better signal.

Totals: 1,205 visitors, 1,349 visits, 3,699 pageviews, 22% bounce.

## 1. Where readers arrive

Entry pages, 90 days (1,349 visits):

| Section                         | Entries | Share |
| ------------------------------- | ------: | ----: |
| People fiche `/atlas/peuples/*` |     487 |   36% |
| Home `/fr`                      |     350 |   26% |
| Name fiche `/atlas/noms/*`      |     201 |   15% |
| Search page `/atlas/recherche`  |      81 |    6% |
| Name address `/recherche/<nom>` |      77 |    6% |
| Country fiche                   |      39 |    3% |
| Games                           |      17 |    1% |
| Family fiche                    |      13 |    1% |
| Discoveries                     |      13 |    1% |
| Language fiche                  |       8 |    1% |
| Dossiers                        |       6 |  0.4% |

Search engines and AI answers, by landing section:

| Landing         | Google (469 visits) | ChatGPT (228 visits) |
| --------------- | ------------------: | -------------------: |
| People fiche    |             **60%** |              **51%** |
| Name fiche      |             **20%** |              **25%** |
| Name address    |                  5% |                  14% |
| Home            |                  7% |                   3% |
| Country fiche   |                  1% |                   4% |
| Everything else |                 <2% |                  <1% |

**People and name fiches are how the site is found.** 80% of Google arrivals
and 76% of ChatGPT arrivals land on one. The result page and the name
addresses take 5–14%.

## 2. Trend by section (visitors per month)

| Section                         | Sept | Oct |   Nov | Reading                                     |
| ------------------------------- | ---: | --: | ----: | ------------------------------------------- |
| People fiche                    |  234 | 237 |   187 | Stable; carried by search                   |
| Name fiche                      |   83 |  94 |   130 | **Growing**; the only section that grows    |
| Name address `/recherche/<nom>` |    — |  40 |    74 | Growing (launched 2026-10-17)               |
| Home                            |  192 | 106 |    27 | Fell with the publishing pause              |
| Search page                     |  135 | 111 |    27 | Fell with home: reached from home           |
| Country fiche                   |   71 |  45 |    18 | Falling                                     |
| Discoveries                     |  109 | 112 | **8** | Collapsed when social and home traffic fell |
| Dossiers                        |   24 |  26 | **6** |                                             |
| Games                           |   36 |   9 | **5** |                                             |
| Family fiche                    |   20 |   8 |     5 |                                             |
| Language fiche                  |   13 |  13 |     7 |                                             |

## 3. Detail pages against the result page

### What each page shows (live HTML, 2026-12-01)

| Page                     | Sections (h2)                                                                                                                                                                                                                                    | Text size    |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------ |
| Result `/recherche/bété` | Bété · Les sources du nom · Ce que nous ne savons pas encore · Poursuivre avec un autre nom                                                                                                                                                      | ~3.6k words  |
| People `PPL_BETE`        | D'où vient le nom ? · Les autres noms · Les sources des noms · Où vit ce peuple · Peuples liés · Langue · Histoire · Noms de personnes associés · Culture et société · Ce que nous ne savons pas encore · Poursuivre avec un autre nom · Sources | ~11.9k words |
| Name `PAT_DIAKITE`       | Le nom · Les sources du nom · Origine · Peuples et pays concernés · Alliances · Porteurs et porteuses · Ce que nous ne savons pas encore · Poursuivre avec un autre nom · Sources                                                                | ~9.6k words  |
| Country `CIV`            | En bref · Les sources des noms · Peuples du pays · Langues · Histoire · Noms de personnes · Culture et société · Ce que nous ne savons pas encore · Poursuivre · Sources                                                                         | ~13.4k words |
| Language `bci`           | Identifiants · Autres noms attestés · Famille linguistique · Personnes qui parlent cette langue · Dialectes · Rôle véhiculaire · Vitalité · Poursuivre · Sources                                                                                 | ~6.9k words  |

Word counts are rough (all body text, navigation included). They compare
pages with one another; they do not measure what a reader sees.

The result page answers the doctrine's question (origin, names, who named
whom). The fiches answer it in their first two or three sections, then
continue with geography, language, history, culture and related entities.
The people fiche is about three times longer than the result page.

### How far readers go on a fiche (`fiche:depth`, 719 readers, 90 days)

| Depth reached | Readers | Share |
| ------------- | ------: | ----: |
| 25%           |     630 |   88% |
| 50%           |     559 |   78% |
| 75%           |     418 |   58% |
| 100%          |     203 |   28% |

By surface: people 446 readers, name 229, country 69, language 21, family 17.

- The name block sits at the top of the people fiche, so nearly every reader
  sees it.
- **Section-level reading is not measured.** The depth event says how far
  people scroll, not which section they read. Which sections to cut is a
  judgement based on the doctrine, not on a section-by-section measurement.
- 28% reach the end, where « Poursuivre avec un autre nom » and the sources
  sit. Only **48 visitors (6.7% of fiche readers) followed a related link**
  in 90 days.

### Two URLs for one name

`/fr/atlas/recherche/diakité` and `/fr/atlas/noms/PAT_DIAKITE` are both
indexable, each with a self-referencing canonical. Same for
`/recherche/bété` and `/peuples/PPL_BETE`. Google and ChatGPT already chose:
they send readers to the fiche (Section 1). This is the **cannibalisation**
pattern, built into the current design: two templates answer one intent, and
the template that holds the doctrine is not the one readers arrive on.

Observed: `/fr/atlas/familles/FLG_NIGER_CONGO` serves `noindex`. Check whether
that is intended for all family fiches.

## 4. Secondary sections

| Section                                       |         Visitors 90 d | Entries | Nov | Engagement                                                                    | Code footprint (tracked files, rough)   |
| --------------------------------------------- | --------------------: | ------: | --: | ----------------------------------------------------------------------------- | --------------------------------------- |
| Discoveries `/decouvertes`                    |                   229 |      13 |   8 | 2–10 s per card, 100% scroll: a swipe feed, flicked through from home         | route + `content/articles` (60 JSON)    |
| Dossiers `/dossiers`                          |                    56 |       6 |   6 | Hub 50% bounce; articles 1–3 visitors each                                    | ~100 files, ~12k lines                  |
| Games `/jeux`                                 |                    50 |      17 |   5 | Mercator 76% bounce; `game:start` **9 visitors in 90 days**; quiz 15 visitors | quiz ~84 files, ~17k lines; Mercator ~6 |
| Compare `/comparer`                           |                     1 |       1 |   0 | —                                                                             | ~12 files                               |
| Appellations `/atlas/appellations`            |                     1 |       0 |   0 | —                                                                             | ~7 files                                |
| Places `/atlas/lieux/*`                       |                     0 |       0 |   0 | Not in the 90-day page list                                                   | ~9 files                                |
| Wallpapers `/fonds-decran`                    |                     0 |       0 |   0 | Not in the 90-day page list                                                   | 1 file                                  |
| Hubs (pays, peuples, noms, langues, familles) | 41 / 35 / 12 / 10 / 9 | ≤6 each |   — | Directory pages; Google sends almost nothing to them                          | —                                       |

File and line counts come from `git ls-files` name matches. They overstate
some sections (shared names) and miss shared components. They show the
order of size, not an exact cost.

None of these sections brings readers from outside: together they account
for 36 of 1,349 entries (2.7%). Discoveries had visitors only while home and
the networks sent traffic.

## 5. Verdicts

| Page / section                            | Verdict                             | Why (numbers above)                                                                           |
| ----------------------------------------- | ----------------------------------- | --------------------------------------------------------------------------------------------- |
| People fiche                              | **Keep the URL, simplify the page** | 36% of all entries, 60% of Google. Deleting it would remove most of the site's search traffic |
| Name fiche                                | **Keep the URL, simplify the page** | Only growing section; 20–25% of search and AI arrivals                                        |
| Name address `/recherche/<nom>`           | **Merge**                           | Duplicates the fiche for single-subject names (two canonicals, one intent)                    |
| Search page `/recherche` (the tool)       | Keep                                | 258 visitors submitted a search; 130 clicked a result                                         |
| Country fiche                             | **Simplify**                        | 134 visitors / 90 d, falling, 1% of Google. The value is the history of the country's name    |
| Language fiche + hub                      | **Delete page, keep data**          | 25 + 10 visitors in 90 days. The result page already reads language names (`naming.ts`)       |
| Family fiche + hub                        | **Delete page, keep data**          | 33 + 9 visitors in 90 days; one family fiche checked is `noindex`                             |
| Hubs pays / peuples / noms                | Simplify or delete                  | 41 / 35 / 12 visitors; a list the search tool replaces                                        |
| Discoveries                               | **Delete**                          | 13 entries in 90 days, 8 visitors in November, seconds per card                               |
| Dossiers                                  | **Delete**                          | 6 entries in 90 days, 6 visitors in November                                                  |
| Games (quiz, Mercator)                    | **Delete**                          | 9 people started a game in 90 days; Mercator was a dead end since September                   |
| Compare, appellations, places, wallpapers | **Delete**                          | 0–1 visitor in 90 days                                                                        |

## 6. Recommendation: one page per subject

**Recommended:** the fiche URL stays (Google has ranked it), and the fiche
page takes the result page's structure. It opens with the name block
(origin, names, who named whom, sources of the names, what we do not know),
then gives one short block of context and the onward links. The result page
template becomes the only reading template. `/recherche/<nom>` keeps two
uses: a name shared by several subjects (it lists them, as `nameSubject.ts`
already does) and a name with no fiche. For a name with a single subject, it
points to the fiche with a canonical or a 308.

**Alternative:** the reverse, with fiche URLs redirected (308) to
`/recherche/<nom>`. This is simpler in principle, but it moves 80% of search
landings to new URLs. Rankings usually carry over a 308 with a temporary dip.
At this volume, the dip would cost a large share of a month's traffic.

On the simplified fiche, the sections that do not answer « where does this
name come from » are candidates for removal or for one collapsed block: Où vit
ce peuple, Peuples liés, Langue, Histoire, Culture et société, Alliances.
Keep « Noms de personnes associés » and « Peuples et pays concernés » only as
links to other names. This is a doctrine-based proposal: section reading is
not measured (Section 3).

The block-comment boards on the open canvas (« Mandé : réagir bloc par
bloc », including board 5 « les mêmes boutons sur un bloc de la fiche ») already
draw the same feature twice, once per template. One template removes that
duplication.

## 7. Before deleting anything

- **Redirects.** Every deleted public URL gets a 308 to the closest result
  page (a discovery about Mandé → `/fr/atlas/recherche/mandé`), else to `/fr`.
  The precedent is `src/lib/legacyEnglishPaths.ts`.
- **Content worth keeping.** The 60 `content/articles/*.json` hold sourced
  writing (Bouët-Willaumez, Flora Shaw, Mandé, Bantou…). Before deleting,
  check which ones carry a name history the matching fiche lacks. Move only
  those passages into the fiche. Git keeps the rest.
- **Links in.** References to `/decouvertes`, `/jeux` and `/dossiers` exist
  in navigation, glossary, hubs, country and people components, the search
  feed and two CI scripts. Older social posts and packages that link to
  discoveries also need their redirect.
- **Visible change rule.** Fiche simplification changes what readers see, so
  it goes through the site boards first (`docs/design/mockup-first-workflow.md`).
  Pure deletions with redirects do not need a board.
- **Gates.** `check:dead` (knip) will list the code that the deletions leave
  unused. `lint:req` and `docs/confluence-spec/req-catalog.json` will need the
  REQs of deleted features marked retired, not the catalog removed.

## Findings

1. 80% of Google arrivals and 76% of ChatGPT arrivals land on a people or
   name fiche; the result page and name addresses take 5–14%.
2. The name fiche is the only growing section (83 → 94 → 130 visitors per
   month).
3. Each name has two indexable pages with self canonicals; search engines
   chose the fiche, while the doctrine lives in the result page.
4. 88% of fiche readers see the top quarter of the page, 28% reach the end,
   and 6.7% follow a related link.
5. Discoveries, dossiers and games together brought 36 of 1,349 entries in
   90 days, and 19 visitors in November.
6. Language and family pages drew 77 visitors in 90 days, hubs included.
7. Section-level reading on fiches is not measured, so cuts inside a fiche
   rest on the doctrine, not on data.

## Handoffs

### For /ethniafrica-experience-optimizer

- Decide one reading template (Section 6). Draw the simplified people and
  name fiche on the site boards at 430 px first: name block at the top, one
  context block, onward links before the sources.
- Then decide the canonical rule for `/recherche/<nom>` against the fiche.
- Delete discoveries, dossiers, games, compare, appellations, places and
  wallpapers with 308 redirects (Section 7). This is a single deletion ticket
  with no board needed.

### For /ethniafrica-content-strategist

- Social posts about a name should keep linking to the name. Once the single
  template exists, that is the fiche URL (or the name address when the name
  has several subjects). Discoveries are no longer a destination.
