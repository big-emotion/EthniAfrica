# Brief 22 — One page per subject

Read [`README.md`](README.md), [`15-result-page-shorter.md`](15-result-page-shorter.md)
and [`../../mockup-first-workflow.md`](../../mockup-first-workflow.md) first.
Written 2026-12-01. Status: **boards approved by the operator in chat on
2026-12-01 and recorded (see « Approved boards »).** The proposal canvas is
<https://claude.ai/artifact/CSLb2s36NWBZEjJRvaYjbJ>. The public site canvas is
not synchronized yet.

## Decisions the operator took on 2026-12-01

1. **One page per subject.** A people (and later name, country) subject has a
   single reading page. It keeps the fiche URL (`/fr/atlas/peuples/PPL_*`),
   and it takes the result page's structure.
2. **The search engine stays.** A search for « peul » opens the same page,
   with the searched form first, leading to the self-name (doctrine §1.1). A
   name shared by several subjects, a misspelling and an unknown name keep
   `/fr/atlas/recherche/<nom>` and its current states. For a name with a
   single subject, `/fr/atlas/recherche/<nom>` hands over to the subject's
   page.
3. **The search field stays visible** under the header on the single page,
   so a reader who arrived from Google can search another name at once.
4. **The rest of the corpus is folded, not deleted.** Where the people live,
   history, culture and society, related peoples and every recorded name sit
   under « Plus sur ce peuple », closed by default.

## Why

Page value audit, 90 days ([`../../../audience/pages-value-audit-2026-12-01.md`](../../../audience/pages-value-audit-2026-12-01.md)):

- 80% of Google arrivals and 76% of ChatGPT arrivals land on a people or
  name fiche; the result page and the name addresses take 5–14%.
- Each name has two indexable pages, each with a self canonical. Search
  engines chose the fiche, while the doctrine is told on the result page.
- 88% of fiche readers see the top quarter of the page, 28% reach the end,
  and 6.7% follow a related link.

## Approved boards

`one-page-fulbe-430`, `-768` and `-1440` (group « Une page par sujet »):
the page of `PPL_FULA` as a reader arriving from Google sees it.

From top to bottom:

1. The header, with the axis « Parcourir » only. « Articles », « Jouer » and
   « Découvertes » are removed, as in the deletion ticket
   ([`../../../plans/ticket-draft-remove-side-sections-2026-12-01.md`](../../../plans/ticket-draft-remove-side-sections-2026-12-01.md)).
2. The search field, empty, with the usual placeholder.
3. The breadcrumb Accueil › Peuples › Fulɓe.
4. The name block of the result page: label, title (the self-name),
   pronunciation, summary, name chips (self-name pressed), the timeline from
   the most recent account to the oldest written trace, then the video.
5. « En bref »: three lines (where, language, family names), each linking to
   another page.
6. « Les sources du nom Fulɓe »: the sources list of brief 15.
7. « Plus sur ce peuple »: one sentence, then the folded chapters. « Histoire »
   is drawn open to show the open state.
8. « Ce que nous ne savons pas encore » and the correction band.
9. « Poursuivre avec un autre nom ».
10. « Toutes les sources de la page », folded.

What the current fiche loses: the hero band of figures and chips, the
« Voir aussi : Shorts · Récits · Jeux · Fiches » row, and the link « Voir la
fiche complète ».

## Not drawn yet

- The same page reached by a search for « peul » (searched form first). The
  name block follows `search-peul`; only the page around it changes.
- The name fiche (`PAT_*`) and the country fiche on the same model.
- The board-local classes (`op-*`) for « En bref » and the folded chapters
  use only tokens. Their shared component is decided at implementation.
