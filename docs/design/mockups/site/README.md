# Site mockups — the reference for every visible change

One hundred and seventy-eight boards: a design-system board, the pages recorded at 430, 768 and
1440 px from release v5.2.0 (production, captured on 2026-10-14), and the
approved changes listed under "Changes since the record". They are the reference every change a reader can see
answers to, whoever makes it: the team, an agency, a contractor or an agent.

Source canvas (public, read-only for anyone with the link):
<https://claude.ai/artifact/TFD4syHT5UygK4WnxGA5Rd>

The order of work is fixed: **the boards change first, the code follows.**
The procedure is in [`../../mockup-first-workflow.md`](../../mockup-first-workflow.md).
An agent implementing a page cannot always open a `claude.ai` link, which is
why the boards also live here, in the repository, next to the code they govern.

## What the boards settle

| Authority                                         | Governs                                                           |
| ------------------------------------------------- | ----------------------------------------------------------------- |
| These boards                                      | Pixels: type, colour, spacing, density, layout at 430, 768, 1440  |
| The charters in `docs/design/`                    | Rules: accent scope, empty states, radii, what a click looks like |
| `docs/editorial/doctrine.md` and the corpus       | Words and data: board copy is real copy, never a data contract    |

When the rendered page and a board disagree at one of the three widths, the
board is the reference and the page is the bug, unless the board is being
changed in the same piece of work. When a board contradicts a charter, the
disagreement is raised with the operator before anything is built: one of the
two is wrong, and the fix is decided, not improvised.

## The boards

`<page>-<width>.dc.html`, one file per page and width, in the canvas order.

| Group             | Page                                         | File stem            |
| ----------------- | -------------------------------------------- | -------------------- |
| Design system     | Tokens and components seen on the pages      | `Main`               |
| 0 · Atlas         | Page Atlas : Les noms d'Afrique              | `atlas-names`        |
| 1 · Search        | Résultat « peul » (timeline)                 | `search-peul`        |
|                   | Résultat « bassa » (several subjects)        | `search-bassa`       |
|                   | Résultat « congo » (two countries)           | `search-congo`       |
|                   | Résultat d'un nom inconnu                    | `search-unknown`     |
|                   | État : onglet Fiches (« peul »)              | `search-state-fiches` |
|                   | État mince (« wolof »)                       | `search-state-thin`  |
|                   | État : origines concurrentes (« yamoussoukro ») | `search-state-competing` |
|                   | État : origine non datée (exemple à remplacer) | `search-state-nodate` |
|                   | État : « peul », le nom propre Fulɓe ouvert   | `search-state-peul-fulbe-open` |
|                   | État : nom à onze récits (« traore ») | `search-state-long-traore` |
|                   | Page de recherche (sans requête)             | `search-entry`       |
|                   | État : « tchikaya », un nom qui s’écrit presque de la même façon | `search-state-typo` |
|                   | État : fiches trouvées via un nom lié (« bukasa ») | `search-state-related` |
|                   | Résultat « mandé », l'essentiel (brief 24)   | `search-mande-essentials` |
| 2 · Peoples       | `PPL_FULA`                                   | `people-fula`        |
|                   | `PPL_BASSA`                                  | `people-bassa`       |
|                   | `PPL_ALABA`                                  | `people-thin-alaba`  |
|                   | État : chapitre déplié, « Culture et société » de `PPL_FULA` | `people-state-fula-culture-open` |
| 3 · Fiches        | Langue `lin`                                 | `language-lingala`   |
|                   | État mince : langue `hav` (kihavu)           | `language-thin-havu` |
|                   | `FLG_BANTU`                                  | `family-bantu`       |
|                   | `FLG_MANDE`                                  | `family-mande`       |
|                   | Pays `CIV`                                   | `country-civ`        |
|                   | État : explications de Côte de Quaqua        | `country-state-civ-quaqua` |
|                   | État : liste dépliée, les 47 noms attestés en Côte d'Ivoire | `country-state-civ-names-open` |
|                   | État mince : pays `GAB`                      | `country-state-thin-gab` |
|                   | État : nom partagé, pays `COG`               | `country-state-shared-congo` |
| 4 · Other pages   | Nom `PAT_TRAORE`                             | `name-traore`        |
|                   | État mince : nom `PAT_KOLLO`                 | `name-state-thin-kollo` |
|                   | État : sources faibles, nom `PAT_SARR`       | `name-state-weak-sarr` |
|                   | Lieu `LOC_YAMOUSSOUKRO`                      | `place-yamoussoukro` |
|                   | Glossaire                                    | `glossary`           |
|                   | À propos                                     | `about`              |
|                   | Notre démarche                               | `approach`           |
|                   | Accueil                                      | `home`               |
| 5 · Mots          | Mot `WRD_RACE`                               | `word-race`          |
| 6 · Agent         | Answer card in Claude and ChatGPT: six content types, wide column, dark theme, five states (390 and 720 px) | `agent-card-*` |
|                   | Install page « EthniAfrica dans Claude et ChatGPT » | `agent-install`      |
| 7 · Commentaires  | État proposé : « peul » et nom inconnu, un pied de commentaires par passage | `search-state-comments-peul`, `search-state-comments-unknown` |
|                   | État : fil ouvert en volet à droite (1440 seulement) | `search-state-comments-panel` |
|                   | États du fil à 430 : ouvert, vide, après l'envoi, passage corrigé ; page Mon compte | `comments-sheet`, `comments-empty`, `comments-sent`, `comments-corrected`, `account` |
| 8 · Réactions     | État : « mandé », trois boutons dans chaque bloc (brief 22) | `search-state-reactions-mande` |
|                   | Le fil d’un bloc, le formulaire sans compte, juste après la publication | `reactions-thread`, `reactions-form`, `reactions-published` |
|                   | La fiche `FLG_MANDE` avec les mêmes boutons | `family-state-mande-reactions` |
| 9 · Une page par sujet | Page unique `PPL_FULA` (Fulɓe) (brief 23) | `one-page-fulbe`     |

The three files of a page hold the same markup; the width alone changes the
layout, through the same media and container queries the site uses. Long pages
are recorded whole, folded as the site folds them.

## Changes since the record

| Date       | Brief                                                                 | Boards                                                                 |
| ---------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 2026-10-14 | [Brief 1, the search result page](../briefs/01-result-page-timeline.md) | `search-peul`, `search-bassa`, `search-congo`, `search-unknown`, the three `search-state-*`, `Main` |
| 2026-10-15 | [Brief 2, the people fiche](../briefs/02-people.md) | `people-fula`, `people-bassa`, `people-thin-alaba`, `Main` |
| 2026-10-15 | [Brief 3, the language fiche](../briefs/03-language.md) | `language-lingala`, `language-thin-havu` (new) |
| 2026-10-15 | [Brief 4, the language-family fiche](../briefs/04-language-family.md) | `family-bantu`, `family-mande` |
| 2026-10-15 | [Brief 5, the country fiche](../briefs/05-country.md) | `country-civ`, `country-state-civ-quaqua`, `country-state-thin-gab`, `country-state-shared-congo` (new) |
| 2026-10-16 | [Brief 9, « Notre démarche »](../briefs/09-our-approach.md) | `approach` (new), `about`, `Main`; the footer (state B) on every board except `name-traore` |
| 2026-10-17 | [Brief 10, the story link and folded chapters](../briefs/10-fiche-story-link-and-folds.md), approved 2026-10-17 by delegation (the operator asked Claude to approve on their behalf, after an art-direction review); with it the fiche heads of ETNI-2047 (REQ-151) and the filed name « Peul » | `people-fula`, `people-bassa`, `people-thin-alaba`, `language-lingala`, `language-thin-havu`, `family-bantu`, `family-mande` (with the « L'empreinte » words of PR #1813), `country-civ` and its three state boards, `people-state-fula-culture-open` and `country-state-civ-names-open` (new), `search-peul` (the fiche button only), `Main` |
| 2026-10-17 | [Brief 11, from the searched name to the self-name, one video, labelled sources](../briefs/11-result-page-self-name-handoff.md), approved 2026-10-17 by delegation | `search-peul`, `search-bassa` and `search-state-peul-fulbe-open` (new) for the hand-off, the video row and the period rule (also on `search-congo`); the labelled sources button on those and on `search-state-competing`, `search-state-thin`, `language-lingala`, `country-civ`, `country-state-civ-quaqua`; `Main` |
| 2026-10-17 | [Brief 12, the unknown name, the « Fiches » lens and the consent strip](../briefs/12-unknown-name-fiches-lens-consent.md), approved 2026-10-17 by delegation | `search-unknown` (the invitation in the verdict, no empty shelf, no owed cards); `search-state-fiches` (new); `Main` (the fiche cards and the lens states, the consent strip at 430, 768 and 1440, closed and open, and over the first screen of `search-peul-430`) |
| 2026-10-17 | Fixes from the art-direction review of briefs 10 to 12, approved with them by delegation | `search-unknown` (the Siwi and Tchad reasons restored as brief 1 approved them); the fold boards of brief 10 and their two state boards (each closed fold opens with « + »; on `country-civ` the naming-systems line folds with the 47 names); `country-state-civ-quaqua` (the readings stack below 1200 px); `search-state-fiches` (the lens bar drawn scrolled to « Fiches » at 430); `Main` (the locked consent switch in full ink, scale captions, the legend and lens-bar notes) |
| 2026-10-18 | Brief 12 consent-strip order update, approved by the operator in chat on 2026-10-18; Claude canvas not synchronized | `Main` consent frames at 430, 768 and 1440 px, closed and open; quiet links before the answers in source order, above them on mobile and to their left from 768 px |
| 2026-10-17 | [Brief 12](../briefs/12-unknown-name-fiches-lens-consent.md), approval record item 5: the consent strip reads and tabs in one order (WCAG 2.4.3), with the ETNI-2060 implementation; original order superseded by the 2026-10-18 update above | `Main` (originally, from 768 px the quiet pair followed « Refuser » and « Accepter » on the right; the reversed row was removed from the board layer of `ea-live.css`) |
| 2026-10-18 | [Brief 6, the family-name fiche](../briefs/06-family-name.md) | `name-traore`, `name-state-thin-kollo` and `name-state-weak-sarr` (new); footer B now on `name-traore` too |
| 2026-10-17 | The sources block renamed, approved by the operator in chat on 2026-10-17 (a wording change, no brief: the layout does not move). The eyebrow « Les sources parlent » goes; the question « Qui raconte le nom X ? » becomes « Les sources du nom X » (« Les sources des noms de ce peuple » on a fiche); the sentence under it counts sources, not accounts (« Plusieurs sources expliquent l'origine de ce nom. Voici leurs 4 récits, rangés par type de source. »). The rule behind it, no figure of style in a title, is in [`reader-facing-register.md`](../../../editorial/reader-facing-register.md) | every `search-*`, `people-*`, `language-*`, `family-*` and `country-*` board that draws the block; `Main` |
| 2026-10-18 | The same rule on the timeline labels, under the operator's rule of 2026-10-17 (no figure of style on any page): « On remonte le temps » becomes « Du plus récent au plus ancien », « Pendant ce temps, ailleurs » becomes « Ailleurs à la même époque », « Naissance du nom X · origine la plus ancienne connue du projet » becomes « Origine la plus ancienne connue du nom X ». Off the boards, the header panel « Trois chemins » becomes « Menu » and « Le saviez-vous ? » becomes « À savoir » | every board that draws the timeline |
| 2026-10-18 | [Brief 13, one search component and the search page](../briefs/13-search-entry.md) | `Main` (the search component in four states, the full-screen header search at 430, the dialog at 768); `search-entry` (new) |
| 2026-10-18 | [Brief 14, the Atlas page « Les noms d'Afrique »](../briefs/14-atlas-names-page.md) | `atlas-names` (new, group « 0 · Atlas ») |
| 2026-10-18 | [Brief 15, the result page tells each account once](../briefs/15-result-page-shorter.md) | `search-peul`, `search-bassa`, `search-congo`, `search-state-thin`, `search-state-competing`, `search-state-nodate`, `search-state-peul-fulbe-open` (« Voir aussi » under the verdict, one row of timeline controls, the accounts after the three most recent folded, the sources block as one list of sources); `search-state-long-traore` (new); `Main` |
| 2026-10-18 | [Brief 7, the place fiche](../briefs/07-place.md) | `place-yamoussoukro` (the two accounts of the name change as « Hypothèse 1 » and « Hypothèse 2 » under the names, the family account apart, the story link, the fiche sources block, the closing band, « Poursuivre avec un autre nom ») |
| 2026-10-20 | Night-mode timeline inks approved by the operator: precolonial gold `#e8b96a`, contemporary green `#91d5ac`; the day palette, content, order and layout stay unchanged | `Main`, `search-peul-night` (new at 430, 768 and 1440 px) |
| 2026-10-19 | [Brief 8, the free-word page](../briefs/08-free-word.md) | `word-race` (new, group « 5 · Mots »): « Le mot race » at the proposed route /fr/atlas/mots/[slug], the twelve accounts with the brief 15 fold, the five origin hypotheses side by side, the related families, the sources listed once, the closing band and « Parcourir les mots » |
| 2026-10-18 | [Brief 16, a misspelling that also finds related fiches](../briefs/16-typo-with-related-fiches.md), **approved 2026-10-18 by the operator** | `search-state-typo` (new): « tchikaya », the plain verdict of `search-unknown`, the accented choice Tchicaya as the page's one action, bordered in the accent ink, under it a note and the quiet link « Proposer une source », which wraps and which the note describes, « Aller plus loin »; the fiche Tchicaya is not listed again, so no fiches block and no filters; no video shelf, no sound-alike fiche; `Main` (the choice chip by day and by night, the invitation, the group heading in both numbers, the chip that names a form other than its fiche's filed name and its line, « jarra », which says only which fiche records the form; « tchikaya » with one choice, « konana » with two choices and a fiche found under a caution that says only that the search found it, and its « Fiches » filter, which keeps that caution and never says « lié »); a word a fiche writes in its text (« sanoh », a Kuranko clan) keeps the related-only page until the operator rules (DEC-075) |
| 2026-10-18 | [Brief 17, the search chrome accessibility states](../briefs/17-search-chrome-accessibility.md), approved by the operator on 2026-10-18 | `search-unknown` and `search-state-typo` at 430/768/1440 (focus rings, « Aller plus loin » as a heading and list); new `search-unknown-320` and `search-unknown-215` (compact header, 200% zoom); `Main` (shared focus examples, the 320 px header, 14 px pills) |
| 2026-10-18 | [Brief 18, related-only search results](../briefs/18-related-only-search-results.md), approved by the operator on 2026-10-18 | new `search-state-related` at 430/768/1440 (`bukasa`, the Mukasa fiche, factual singular title, no subtitle); `search-unknown` and `search-state-typo` (no origin eyebrow); `Main` (no-answer examples and both fiche title numbers) |
| 2026-10-18 | [Brief 19, a recorded spelling answers the search](../briefs/19-recorded-search-term.md), approved by the operator for ETNI-2110 | `search-state-recorded` (new): « sanoh » with two equal fiches (Sanou and Kuranko), the spelling highlighted where each fiche records it, no source note, no « Cherchiez-vous… ? » lead |
| 2026-10-19 | ETNI-2135, approved by the operator in chat: Fula and Alaba fiche titles and breadcrumbs now show the single recorded self-name; no layout change | `people-fula`, `people-state-fula-culture-open`, `people-thin-alaba`, `Main` |
| 2026-10-18 | The name story of a fiche is titled once, « L'histoire des noms », approved by the operator in chat on 2026-10-18 (a wording change, no brief: the layout does not move). The eyebrow over the question « D'où viennent ces noms ? » goes, and the question with it; on the family boards, where the chapter already carries the title, only the question goes. The place boards drew it first (brief 7); this aligns the country and family boards and the code | `country-civ`, `country-state-civ-quaqua`, `country-state-shared-congo`, `country-state-thin-gab`, `family-bantu`, `family-mande` |
| 2026-10-23 | [Brief 20, the answer card in Claude and ChatGPT and the install page](../briefs/20-agent-answer-card.md), approved by the operator in chat on 2026-10-23. The card reuses the result page components; the group 6 boards use `agent-card.css` and `agent-install.css` beside `ea-live.css` | `agent-card-*` (new, 390 px; `agent-card-traore-720`), `agent-install` (new at 430, 768 and 1440 px) |
| 2026-11-18 | [Brief 21, comments per passage, the block footer](../briefs/21-block-comments.md), proposal B **approved by the operator on 2026-11-18** (ETNI-2203, REQ-212): « N commentaires · Commenter » closes each passage, the thread opens from the bottom and as a right panel from 1024 px; the page-end « Signaler une erreur » and « Proposer une source » open the same form; the participation sentence after the first answer; text-only buttons added to the [actions charter](../../actions-charter.md) §4 | group 7 (new): `search-state-comments-peul` and `search-state-comments-unknown` at 430, 768 and 1440 px; `search-state-comments-panel-1440`; `comments-sheet-430`, `comments-empty-430`, `comments-sent-430`, `comments-corrected-430`, `account-430` |
| 2026-12-01 | [Brief 22, reactions per block](../briefs/22-block-reactions.md), **approved by the operator on 2026-12-01**: « Je confirme · Je conteste · Discuter » inside each block; the thread puts the reader's words first, with the source-type marks of the result page; writing needs no account and is published at once; supersedes part of brief 21; glyph and radius exceptions added to the [actions charter](../../actions-charter.md) §4. Drawn on a separate proposal canvas; the site canvas is not synchronised | group 8 (new): `search-state-reactions-mande`, `reactions-thread`, `reactions-form`, `reactions-published` and `family-state-mande-reactions` at 430, 768 and 1440 px |
| 2026-12-01 | [Brief 23, one page per subject](../briefs/23-one-page-per-subject.md), approved by the operator in chat on 2026-12-01; Claude site canvas not synchronized (proposal canvas <https://claude.ai/artifact/CSLb2s36NWBZEjJRvaYjbJ>) | `one-page-fulbe` (new, group « Une page par sujet ») |
| 2026-12-01 | [Brief 24, the result page keeps only what readers use](../briefs/24-result-page-essentials.md), approved by the operator on 2026-12-01 after the [result page audit](../../../audience/result-page-audit-2026-12-01.md) | new `search-mande-essentials` at 430/768/1440 (drawn on a separate canvas, recorded without the reaction buttons of brief 21); `search-bassa` and `search-congo` (the first subject's story, the silences on the end line, the sources folded, « Le nom X désigne aussi » as links, one fiche button and « Proposer une source »; no video card, closing band or « Poursuivre »); `ea-live.css` record layer |

The boards of a changed page no longer record v5.2.0: they are the approved
target, and the code is behind them until the implementation lands.

## How a board is built

- `ea-live.css` is the one stylesheet every board links. Its first part is a
  verbatim copy of thirteen stylesheets from `src/styles/` (the tokens, the
  shell, the site chrome, the search feed, the timeline, the parchment, the
  chapter bar). Its second part, after the `EthniAfrica record layer` banner,
  rebuilds what the site writes in styled-jsx and Tailwind utilities, from the
  computed styles of the captured pages.
- `src/styles/__tests__/siteMockupCharter.test.ts` holds the first part to the
  code: a stylesheet changed in `src/styles/` without the same change here
  fails `make check`. Update the boards first, then the code.
- `assets/` holds the two images the chrome uses: the EthniAfrica mark
  (`public/africa.png`) and the BIG EMOTION credit (`public/brand/big-emotion.svg`).
  It also holds one poster, `short-fulbe.jpg`, copied from
  `public/images/discoveries/videos/fulbe-sept-noms-un-sens-ouvert.jpg`, for the
  video row of brief 11, and `search-peul-430-first-screen.jpg`, a capture of the
  first 430 × 812 px of `search-peul-430`, the page behind the consent strip on
  `Main` (brief 12). Capture it again when that board changes.
- `canvas.json` is the canvas index as the editor saved it: board positions,
  sizes and the four group titles.

## Opening a board

A browser ignores `<x-dc>` and the `text/x-dc` script and renders the board.
Serve the repository root over HTTP and open, for example,
`/docs/design/mockups/site/people-fula-430.dc.html`. Give the window the
board's width (430, 768 or 1440 px): the layout follows the viewport, exactly
as on the site. Fonts load from Google Fonts. The `support.js` request fails
outside the canvas and changes nothing.

## Choices made while recording

Where a capture could not settle a value, the board records a choice. Each
was reported when the boards were drawn, and each is a place to look first if
a board and the live page seem to disagree.

- Section and family rules use the computed accent colour; some captures show
  them grey mid-animation.
- The chapter bar is drawn in the state it was captured in.
- Text the extraction cut short was read from the screenshots: family 03 of the
  glossary, the end of « Émique / étique », the Traore origins and sources.
  Letters such as ɔ and ɛ in the Traore sources follow the capture as closely
  as it could be read.
- The header shows its four entry pills from 1200 px, as the site does; the
  sticky header that captures stitch mid-page is drawn at the top.
- Home: the hero copy widths (576 and 593 px), the seed pills' padding and the
  submit button's weight are measured values, not tokens.
- 2026-10-18 — ETNI-2105, approved by the operator in chat: `name-traore` at 430, 768 and 1440 px (origin claim statuses shown in name-history periods; « Origine » points to the sourced name history in one sentence). See [Brief 6](../briefs/06-family-name.md).


## Approved long-list relief — 2026-10-20

The operator approved the [simplified local draft](../drafts/fiche-height-relief.html) and then specified the personal-name
headings in chat. The source boards `country-nam-names`, `country-bdi-names`,
`people-minyanka-names` and `people-fula-names` record the affected sections at
430, 768 and 1440 px. Each native disclosure can be opened on the board to review
all names and their attached explanations. The full Fulɓe boards carry the same
state. The current corpus supplies the names and counts; the exploratory draft's
sample list is not a data source.

Personal-name groups fold from 12 entries; their alphabetical index still starts
above 24 entries. The long list in « Les autres noms » folds from seven entries.
This explicitly supersedes brief 10's no-fold rule for this list only. Its chapter
heading stays visible, and every name, explanation, badge and written trace remains
inside the disclosure. The name's answer and source accounts keep their existing state.
The existing Main disclosure is reused, with « + Afficher les N noms ». Personal-name
groups lose their extra card border and background to reduce nesting.

The approved titles are « Noms de personnes rattachés à ce pays », « Noms de
personnes associés à ce peuple » and « Noms de personnes associés à cette langue ».
The language label is reserved for a personal-name section; it does not rename
alternate appellations or create a new association that the data does not hold.

The operator also approved the [source-group state](../drafts/fiche-source-groups.html)
on 2026-10-20: on a fiche that lists several names, each name and its count of
accounts stay visible while its source accounts start closed. This lets a reader
choose which name's accounts to open. The `ea-voice-person` groups in the site
boards now show that initial state.
