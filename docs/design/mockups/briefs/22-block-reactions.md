# Brief 22 — Reactions per block, the reader's versions

Status: **approved by the operator on 2026-12-01**. The boards below supersede
part of [brief 21](21-block-comments.md); the table at the end says which part.
They were drawn and reviewed on a separate proposal canvas
(<https://claude.ai/artifact/7hrLMCHU7G4S9MJ9zvnxNR>) and recorded here exactly
as approved; the site canvas linked from [`../site/README.md`](../site/README.md)
is not yet synchronised with them.

## Why the comments changed

The audience audit of 2026-12-01 (`docs/audience/audit-2026-12-01.md`) found
readers contesting origins on the social networks — Mandé, Mali, Guinée —
and bringing oral and local accounts the written sources do not hold. The
operator decided the same day that:

1. **The site is a place to research and discuss origins, not an authority.**
   The operator updates the fiches from the discussions.
2. **Writing needs no account and no e-mail, and is published at once.** An
   e-mail is optional, only to be told about replies. This reverses the
   « confirm your e-mail to publish » rule of brief 21.
3. **Oral tradition is shown next to the written sources, attributed.** When
   they contradict each other, the page says so; neither erases the other.

The detailed reasoning, the legal check and the data model are specification
work (Confluence, then Jira); this brief records only what a reader sees.

## Decisions, in the order the operator took them

1. **Reactions live inside the block they are about.** The operator found the
   brief-21 footer unclear: a reader could not tell whether « Commenter » was
   about the page, a passage, or where the exchange happened. Each block now
   ends, inside its own tile, with three buttons: **Je confirme · Je conteste ·
   Discuter**. The page-level question band and the long participation
   sentence were dropped; one line remains under « Voir aussi ».
2. **Contesting means writing.** « Je confirme » is one tap and a count.
   « Je conteste » opens the form: a disagreement must say what the reader was
   told or read, so it adds information instead of a down-vote. « Discuter »
   opens the block's thread.
3. **« Débattu » is shown on the block, not the page.** The 1867 block of
   « mandé » carries it; it is computed, never set by hand.
4. **The thread puts the reader's words first.** Each version shows one small
   line (the source-type mark, the author in bold, the kind of knowledge, the
   date) **above** its text, then three quiet actions. Country, source and link
   sit behind « Détails ». The operator compared the author above and below the
   text and kept it above, the convention readers know from other sites.
5. **The source-type marks of the result page are reused** in the thread:
   tradition orale ou communauté, livre ou étude, presse, encyclopédie, and the
   neutral mark for a question. No new colour was added.
6. **Two replies show under a version, then « Voir les N autres réponses ».**
   Pagination applies to versions only, ten per page; replies never paginate.
7. **The form asks « Comment le savez-vous ? »** with five plain choices: on me
   l'a raconté, c'est ce qu'on dit chez nous, je l'ai lu, je l'ai vu ou entendu
   sur place, je pose une question. These choices carry **no** colour mark: the
   operator found that the marks suggested a difference of meaning that does
   not exist at that level. « Je l'ai lu » opens « Où l'avez-vous lu ? »
   (livre ou étude, presse, encyclopédie ou site, archive), which keeps its
   marks because it decides the version's source type.
8. **The country asked is where the saying circulates**, « Dans quel pays
   dit-on cela ? », not the reader's nationality: it is what the discussion
   needs, and it avoids collecting a datum that could reveal a reader's origin
   (GDPR art. 9).
9. **A link is shown as text until it is checked**, then becomes clickable:
   anonymous writing is the spam vector, and the operator checks links in the
   admin.
10. **After publishing**, the reader's version comes first on a tinted ground,
    with « Modifier » and « Supprimer » that work from the same browser, and
    the optional e-mail is offered then, not before.

## Charter exceptions, approved

The operator approved these boards as drawn, knowing they depart from the
[actions charter](../../actions-charter.md) and from brief 21's « no new
glyph » arbitration. The exceptions are recorded in the charter (§4, « The
block reaction bar ») rather than left as silent differences:

- **Five glyphs**: ✓ (Je confirme), ≠ (Je conteste), a speech bubble
  (Discuter), + (Je connais aussi) and a flag standing alone for « Signaler »
  (with an accessible name).
- **The three block buttons are pills (`--afh-radius-full`) from 768 px**,
  where the charter gives buttons the 14 px radius. Under 768 px they are
  three equal columns with the 14 px radius.

## Boards

Group 8 of the repository index, « Réagir bloc par bloc (brief 22) », right of
group 7. Every board exists at 430, 768 and 1440 px.

| Board | What it shows |
| --- | --- |
| `search-state-reactions-mande-*` | The « mandé » result page as live on 2026-12-01, every block kept, with the three-button bar in the summary, the names, each timeline station (1980, 1901, 1900, 1867) and the sources; « Débattu » on 1867 |
| `reactions-thread-*` | The thread of the 1867 block: five versions in five source types, two replies, pagination, « Ajouter ma version » |
| `reactions-form-*` | The form, opened from « Je conteste », with « Je l'ai lu » chosen and « Où l'avez-vous lu ? » revealed |
| `reactions-published-*` | The thread right after publishing, the reader's version first, the optional e-mail |
| `family-state-mande-reactions-*` | The `FLG_MANDE` fiche, « L'histoire des noms » with the same bar; its thread is shared with the result page |

At 768 px the thread, form and published states open as a sheet from the
bottom over the page; at 1440 px as a right panel, as brief 21 set. The page
behind them outlines the 1867 block, so the reader sees which block the
discussion is about.

The page and fiche texts are the live site's of 2026-12-01. Readers' names,
versions, counts and dates are invented examples, marked as such on the boards.

## What this supersedes in brief 21

| Brief 21 | Now |
| --- | --- |
| « N commentaires · Commenter » footer per passage | The three-button bar inside each block |
| Publication after e-mail confirmation; `comments-sent-430` | Published at once, no account; `reactions-published-*` |
| `account-430`, the reader account as a step | Optional e-mail after publishing; the account page is not redrawn here |
| « No new glyph » (arbitration 4) | The exceptions above |
| Comment basis « Connaît ce sujet par… » | « Comment le savez-vous ? » and the source-type marks |

Unchanged: the sheet from the bottom and the right panel from 1024 px, the
text-only « Fermer » and « Répondre », the « Intégrée à la fiche » mention in
place of « Pris en compte ».

## Out of scope

Implementation, the moderation queue, the stable identifier each block needs
in `dataset/` so its discussion survives an edit, the « Débattu » threshold,
the one-year retention of connection data, and the legal notice. They belong
to the specification and its tickets.
