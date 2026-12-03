# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

This file starts at `2.0.0`. History before that release lives in `git log` only —
the `1.x` tags predate the changelog and were never accompanied by release notes.

## [Unreleased]

## [5.13.0] - 2026-12-03

### Added

- Block comments on the search result page: a reader can comment on a block,
  reply and report a comment through the API; comments, replies and reports
  are stored on `flags` (migration 117, #2107, #2108, #2111).
- Reader account, opened by the link that confirms a first comment, with
  account erasure (migration 118, #2110).
- Moderation inbox grouped by fiche and block (#2109).
- Public agent: read-only MCP server at `/api/v2/mcp`, a proposal tool that
  opens one GitHub issue per name, its install page, and the scripts and prompt
  of the daily proposals routine (#2009, #2056, #2079, #2060).
- Family name Bagayoko: the status of its origin is documented (#2091).

### Changed

- Premium editorial pass on the AFRIK corpus: 372 fiches revised across
  peoples (174), family names (90), countries (48), languages (35) and
  language families (25), with their sources, name histories and
  classification statuses (#2007, #2013, #2014, #2015, #2017, #2021, #2027,
  #2030, #2084, #2138, #2141).
- `PPL_LUBA` is classified `colonial-legacy` (the Belgian Luba-Katanga /
  Luba-Kasaï split); the « Nommer » dossier figures follow the corpus (#2141).

### Security

- Dependency updates, including `next` 16.5.0, `dompurify` 3.5.1,
  `cross-spawn` 7.1.2, `follow-redirects` 1.16.3 and `fast-uri` 3.1.9 (#1991,
  #1992, #2036, #2102, #2122, #2140).

## [5.12.1] - 2026-11-23

### Security

- Reports (`flags`): the public key now reads only the public columns, so a
  contributor's e-mail address and private report fields are no longer
  readable outside the site. A self-registered session can no longer insert or
  withdraw reports directly, raise its own moderator role, publish revisions,
  read the audit log, or reach the API-key and reference-library routes
  without being on the moderator allowlist (migration 116, #2105, #2116).

## [5.12.0] - 2026-10-28

### Added

- Social video: external clips and montage phases (Cartes 1.15.0), symbols
  instead of words on the series maps (Cartes 1.16.0), the Congo river and the
  DR Congo area, and the Zaïre v4 scenes: sea voyages, Kongo provinces,
  parchment scenes and the enriched chapter card (#1970, #1987, #1981, #1990).
- Social: every ending closes with the subscribe invitation, then the project
  line; one video per network in a single video package (#1989, #1977).
- Editorial: public copy may no longer avow ignorance about why a name was
  chosen, nor call an interpretation a « lecture » (#1985).
- Reel clip: context boxes for operator-approved narrative prose (#1969).
- Social voice: the « tribu » voice and neutral rhythm are the default (#1956).

### Changed

- Fiches `PPL_KONGO` (`FLG_BANTU`), `PPL_KONGO_CABINDA` and `PPL_SOLONGO`
  (`FLG_NIGERCONGO`) corrected against their sources (#1986).
- The Zaïre name history in `COD`, `PPL_BAKIGA`, `PPL_NGBANDE` and `PPL_ZANDE`,
  and the Togo name history in `TGO`, corrected against their sources (#1978,
  #1974).
- National languages of `COD`, `TZA` and `CAF` (#1971).
- `PPL_ASANTE` (`FLG_KWA`): the Adae and Akwasidae frequency is corrected; the
  Boaten 1970 source in `REL_COMMERCIAL_ASANTE_FANTE` points to its Internet
  Archive copy (#1959, #1952).
- Search and API internals: name index paging, the feed handler and dead
  exports from the architecture audit (#1953).
- Reel clips no longer end on a closing card (#1963).

### Fixed

- Search: a recognised name, such as « amazigh » for « Amazigh (Berbères) »,
  outranks fiches that only mention the word in their text (#1944).
- Social voice: one sentence per request, so full stops end low; guillemets are
  never sent to the voice (#1988, #1947).
- Social: a series video credits every clip source and packages its clip
  footage by its source video record; the hook reminder may repeat a clip
  opener; « plus de » stays clear of the figure head's number (#1975, #1972,
  #1976, #1946).

## [5.11.0] - 2026-10-21

### Added

- Social video: EthniAfrica Cartes 1.13.0 (motion and sound of the series video)
  and 1.14.0 (figures drawn on the map) (#1935, #1939).
- Social: series sound palette, regional African bed library and an episode's
  own bed (#1936).

### Changed

- Fiche `PPL_TUAREG` (`FLG_BERBERE`): the Abrous 1993 quotation is now located
  in the fiche (#1932).

### Fixed

- Social video: the era coast is no longer drawn behind the globe, and only the
  coast that can reach the frame is drawn (#1937, #1938).
- Social: the « tribu » end-card layer is copied from the live page (#1933).

## [5.10.0] - 2026-10-20

### Added

- Social: maps and closing answer layers for “Tribu” (series 4, episode 1) and
  “Kouassi et Yao” (series 3, episode 1), plus the Touareg answer layer (#1917,
  #1918, #1924).
- Social: animated chapter cards, EthniAfrica Cartes 1.12.0 teaching cards,
  and a composed thumbnail and Instagram story for publication (#1913, #1921,
  #1922).

### Changed

- Fiches: personal-name sections use plain-language headings, and long name lists
  start collapsed so readers can open them when needed (#1931).
- Social video: series rendering can use GPU acceleration and lossless PNG
  frame captures (#1915, #1920).

### Fixed

- Search: an exact recorded-word answer now takes priority over prose matches,
  restoring the fiche result for “tribu”, “race” and “ethnie” (ETNI-2110, #1916).
- Social video: globe imagery stays consistent across SwiftShader frames, and
  chapter cards use the dark ground in every series (#1923, #1925).
- Accessibility: night chronology inks meet contrast requirements, and the
  chapter toggle's accessible name includes its visible text (#1926–1928).
- Accessibility: the country picker has a descriptive accessible name, and
  search controls meet contrast and keyboard-access requirements (#1930).

## [5.9.0] - 2026-10-19

### Changed

- Corpus: the fiches answer every fact of the Burkina Faso long video — the country
  fiche `BFA` and the people fiches `PPL_MOSSI`, `PPL_DIOULA` and `PPL_FULA` gain the
  missing items (#1900).
- Corpus: Burkina Faso's societies without a king are filed, with their sources (#1901).
- Social: the series intro bumper and end card are wired into the series video engine,
  the satellite video and the reel clips end with the 1.10.0 closing, the end card gains
  its Burkina Faso answer layer, and EthniAfrica Cartes 1.11.0 (the animated satellite
  map) is integrated; the series video now stacks from the frame number and renders its
  final pass in parallel (#1891, #1898, #1899, #1902, #1903, #1904). None of this changes
  the site.

## [5.8.0] - 2026-10-19

### Added

- Search: a people's spelling aliases are scored as people-name forms next to its filed
  name, self-appellation and exonyms, when each alias is one name under the shared
  four-word rule; the people appellations are split into searchable names. Two
  migrations ship with this release, applied in order by the production deploy: `114`
  re-issues `afrik_search_leads` with the aliases, and `115` adds the recorded-word
  index below (REQ-125, DEC-075, ETNI-2135) (#1886).
- Search: the name forms of the closing band are italicized (#1880).
- Discoveries: related production subjects are resolved (ETNI-1982) (#1882).
- Social: the EthniAfrica Cartes 1.10.0 design system is integrated, with the new
  ending and small text on the image (#1894).
- Docs: fixed opening, closing and long-first scripts for series videos, and the new
  closing for carousels, captions and bios (#1887, #1888).

### Changed

- Search: the check « is this word written in a fiche? » reads an index instead of
  walking every fiche. Migration `115` builds `afrik_recorded_words`, which keeps for
  each fiche the folded words it records and the fields that record them, up to date
  through triggers on the eight fiche tables and backfilled at migration time. On the
  real corpus the check goes from 29 s to 188 ms in the worst case (« de », 1561
  fiches) and 12 ms for « peul », with the same answers as before on the 15 queries
  compared. A blank or punctuation-only query now answers no row. This replaces the
  v5.7.1 stopgap as the way the check stays within the statement timeout; the stopgap
  stays as a safety net (ETNI-2110) (#1893).

### Fixed

- Layout: the compact masthead is restored at 320 px (ETNI-2004) (#1878).
- Family names: the patronyme fiche data is serialized (ETNI-1813) (#1881).

## [5.7.1] - 2026-10-19

### Fixed

- Search: every search answered 500 on production after v5.7.0. The recorded-term
  check (`afrik_search_recorded_term`, migration `112`) walks every fiche and ran past
  the statement timeout on each query. After one timeout the check is now skipped for a
  minute, so the search answers without recorded terms and the check comes back by
  itself; any other error still fails. The check itself is still slow and gets its own
  fix (ETNI-2110) (#1889).

## [5.7.0] - 2026-10-19

### Added

- Search: five migrations ship with this release, applied in order by the production
  deploy. `109` answers exactly from a fiche's name history, typed with or without its
  letters (ETNI-2093); `110` offers a family name under « Cherchiez-vous… ? » when it is a
  spelling of the searched name (ETNI-2092); `111` scores people leads on one-name
  pieces only; `112` treats a word recorded in a fiche as an exact answer (ETNI-2110);
  `113` widens the class prefix to eight letters (`abakwaManala`, `abakwaNdzundza`).
- Search: related-only results are improved (ETNI-2111), long name result pages are
  compacted (ETNI-2117), the entry points are unified (ETNI-2115), the self-name
  explanations are counted and same-period runs found (ETNI-2068), the reader is handed
  on to the self-name with one video (ETNI-2071–2073), an unknown name is asked for once
  in the verdict (ETNI-2064), and the « Fiches » lens is grouped by the searched name
  (ETNI-2088–2090).
- Atlas: the « Les noms d'Afrique » hub (ETNI-2116) and the « Notre démarche » page with
  footer links (ETNI-2112).
- API: names are suggested by prefix (ETNI-2114).
- Fiches: every fiche links to the story of its own name (ETNI-2061); a long chapter
  folds after its first tile (ETNI-2045); family-name fiches follow the approved boards
  (ETNI-2113); place fiches are rebuilt from brief 7 (ETNI-2167); family name-history
  accounts are distinguished (ETNI-2168); patronym origin accounts move to the name
  history (ETNI-2105).
- Consent: a strip where refusing is as easy as accepting (ETNI-2060), with link and
  keyboard order aligned (ETNI-2108).
- Corpus: name histories written for waves 24 and 25 (the last peoples and family
  names), with the Maka and Njem fiches and the sourced follow-ups of both waves
  (ETNI-2011).
- Copy: the name story of a fiche is titled once, « L'histoire des noms »; the sources
  button reads « Source » / « Sources »; no figure of style in reader labels.

### Changed

- Corpus: waves 24 and 25 receive their structural and factual corrections, duplicates
  and unattested fiches are arbitrated, the 2026-10-17 triage follow-ups are applied
  (self-names, Zarma origin, namer reason, period labels, accents), and the Peul
  self-name is written Fulɓe (ETNI-2011).
- Result page: the brief 11 rules ship, and the story link leads to the name's own
  address when it has one.
- Fiche code: the grid and list builders are named for what they draw (ETNI-2045).

### Fixed

- Search: people leads score only on one-name pieces (migration `111`), and the class
  prefix cap is renumbered to `113` after a numbering clash (ETNI-2092). Known
  limitation, left to an editorial decision: eight family-name spellings with a particle
  (da Costa, da Silva, al-Hawari…) are no longer scored by the one-name rule.
- Search: accessible result chrome (ETNI-2107), a readable unknown-name action at night
  (ETNI-2064), the open name kept through a lens round trip, and Shorts traced and
  counted (ETNI-2062).
- Typography: French punctuation stays attached to its word (ETNI-2109).
- Data: transcribed oral traditions are surfaced (ETNI-2104).

## [5.6.0] - 2026-10-17

### Added

- Search: each name the corpus answers has a permanent address,
  `/fr/atlas/recherche/<form>` (for example `/fr/atlas/recherche/lingala`). The server
  renders the approved result page there, with its own title, description and
  canonical, and an h1 in the corpus spelling (« Traoré »). A form gets an address when
  the search answers it exactly and one account of it in the subject's name history
  cites a source above `unverified`; published ledger words get one under their French
  label. An accent or case variant answers a 308 to the corpus spelling (`traore` →
  `traor%C3%A9`), a form with no address answers 404, and an address writes nothing to
  the search query log. A table that cannot be read is not cached as an empty list:
  the next request reads it again (REQ-200, DEC-074, ETNI-2044) (#1820).
- Sitemap: each name address is listed once (#1820).
- Design: the boards of briefs 10 to 12 are recorded as the approved reference for the
  next implementation wave (the fiche's link to its name's story and chapter folds; the
  result page's hand-off to the self-name, its Short and the « Source » label; the
  unknown-name page, the « Fiches » lens and the consent strip). The operator delegated
  the approval to Claude on 17 October 2026; the boards were approved after an
  art-direction review, the operator did not review them, and each brief lists the
  decisions taken on their behalf. The search-result charter carries the amendments of
  briefs 11 and 12. Docs only (#1821).

### Changed

- Search pages: a next-step card, a spelling suggestion or a word result that names an
  answered form links to its address, and to `?q=<form>` when the form has none. Fiches
  and the search modal keep `?q=` links, and a `?q=` reading keeps the bare search page
  as its canonical (#1820).
- Fiche heads: a country fiche's eyebrow reads « Pays » instead of « CIV · page du pays
  · réf. 2025 », and « Peuples du pays » carries « Année de référence : 2025 » as its
  chapter note when it has shares to date. A people fiche's population chip reads
  « 40 000 000 personnes en 2025 » instead of « … personnes · réf. 2025 »; a fiche with
  no declared population still prints no chip and no year (REQ-151, ETNI-2047) (#1822).

### Fixed

- An unknown place fiche (`/fr/atlas/lieux/LOC_INEXISTANT`) answers 404 instead of a
  `noindex` page with status 200. The atlas-wide loading screen fixed the status before
  a layout could change it; the wait now sits in the atlas hub's and the search page's
  own route groups, with the same screen (#1820).

## [5.5.0] - 2026-10-17

### Added

- Analytics: opening a passage's source sheet records `fiche:source_click`, with the
  surface (`timeline` on the result page, `fiche` on a fiche's competing readings) and
  the `source_kind` of the passage's first source. No query, anchor or tier is sent, and
  nothing visible changes (#1809).
- Corpus check: `validateAfrikData.ts` refuses a people fiche that records a French form
  but is filed under a form recorded for English and not for French (REQ-178) (#1812).
- Design: briefs 10 to 12 and their Claude Design prompts for the three site board
  passes (the fiche's link to its name's story and chapter folds; the result page's
  hand-off to the self-name, its Short and the « Source » label; the unknown-name page,
  the Fiches lens and the consent strip). They await the operator's review; no board,
  charter or code changes (#1811).

### Changed

- `PPL_FULA` is filed under « Peul », the form its own name history records for French,
  instead of « Fula (Fulbe / Peul) ». Fula, Fulani, Fulbe and Pullo stay among its
  recorded forms, and the proverb chip follows the fiche. Seven undated accounts in its
  timeline are now dated by the work they cite (« Usage décrit en 1990 ») (#1812).
- Result page: the next step follows the approved boards again. On `?q=peul` it offers
  « Peuple · Wolof », the people who gave the name, before « Famille de langues ·
  Atlantique »; the unknown-name page offers Siwi then Tchad, each with the first
  sentence of its own fiche. Next-step cards search a form the target's history tells
  (`?q=Songhay`, not the filed label), the next names load after the feed, and with one
  subject « Voir la fiche complète » sits under the timeline. A lone answer is titled
  with the form the reader searched (« Fiches sur Fulani ») (#1814).
- Search: a family name that the search reaches only through its sound is offered only
  when nothing in the corpus matches the query exactly. « peul » no longer lists Bailly,
  Baloyi, Bell or Bwalya beside the Peul fiche, and « Keyta » still reaches « Keïta ».
  `afrik_search_patronymes` takes a `p_exact_elsewhere` flag (migration `108`), and the
  names it leaves out count in no total (REQ-201, ETNI-2046) (#1817).
- Analytics: next-step clicks are counted again, as `fiche:related_click` on fiches and
  `search:result_click` with `surface: "next"` on the result page, and the arrival's
  `utm_*` parameters survive a second search (#1814).
- Fiche copy in plain words: the provenance banner (« 6 informations, chacune avec sa
  source », « Nous n'avons encore enregistré aucune relecture de cette fiche. »), both
  variants of « L'empreinte » on family fiches, and patronyme spellings that name their
  countries (« attestée dans ces pays : Mali, Burkina Faso, … ») instead of codes (#1813).
- Social production: the publication package requires a `campaign` slug and accepts a
  site link only when it carries the `utm_source`, `utm_medium=social`, `utm_campaign`
  and `utm_content` tags for its network, campaign and format (`bio` for a profile
  link). A verified destination that already carries tags or a fragment is refused, and
  revisions written before campaigns still verify (#1810).

### Fixed

- Fiche tiles: a closed tile's lead no longer stops on an initial (« selon l'historien
  N. ») or inside a parenthesis (« Le sultanat de Dosso (fonde ca. »); 62 previews
  change (#1813).
- `PPL_ZARMA`: French accents restored on 47 of the fiche's strings, with the typos the
  fiche's own text settles (« l'État nigérien », Tillabéri, « dynastie », « fondé vers
  1750 »), and the self-name line no longer explains Zarma through Zarmaganda.
  `PAT_TRAORE`'s social-function paragraph opens on the variation instead of a rebuttal
  (#1812).
- Côte d'Ivoire: the Godié « surnom » line cites Kokora's study, which carries it,
  instead of SIL Ethnologue, and the unsourced « cote-ivoire » discovery, which the
  fiche's own sources contradicted, is removed (#1813).
- Country fiches: « En bref » counts the peoples the way « Peuples du pays » does, so
  Côte d'Ivoire reads 5 in both (#1814).

## [5.4.0] - 2026-10-17

### Added

- Social: EthniAfrica Cartes 1.9.0 in the series video renderer. Text on the image takes
  a double outline instead of the 1.4.0 text shadow, and the lit word takes a dark edge;
  on a white picture, subtitles read at 7.9:1. Still cards are unchanged (#1805).
- Social production: a series video can be packaged for approval 3. The package checks
  the manifest against the video, sequence, cards, voice and frame count, asks for a
  research and rights record for every image a card shows, and checks every string the
  video prints. The encoder records the sequence's hash, so a sequence edited after
  encoding can no longer be packaged with the old file (#1800).

### Changed

- Family names (ETNI-2011, follow-ups to waves 21 to 23): `PAT_KOROMA` folded into
  `PAT_KOUROUMA` and `PAT_BANGURA` into `PAT_BANGOURA`, the old addresses redirecting to
  the kept fiche; 13 Portuguese names (Monteiro, Ferreira, Costa and the rest) filed as
  `hereditary_family_name`, and 5 personal names (Amadhila, Hamutenya, Iipumbu, Kgosi,
  Mothibi) as `non_hereditary_patronymic` (#1808).
- Dependencies: 18 production updates (the Radix UI primitives, `@sentry/nextjs` 11.7.0,
  `@tanstack/react-query`, `lucide-react`, `swagger-ui-react`, `zod`), `@types/node`,
  `postcss`, `prettier`, `happy-dom` 21 and `actions/create-github-app-token` 3.3.0
  (#1796, #1797, #1798, #1799).
- Dead-code check: knip 6. Re-exports that nothing imports through their re-exporting
  module are removed, `ffmpeg` and `ffprobe` are declared as system binaries, and the
  config entries knip 6 calls redundant are dropped; `check:dead` passes with every
  ceiling unchanged (#1799).

### Fixed

- Family names: the sources and links the wave 21 to 23 reports flagged.
  `PAT_AL_MIRGHANI`'s source is identified as al-Shahi (1988); page numbers are corrected
  in `PAT_TARHOUNI`, `PAT_TRABELSI` and `PAT_SHAYO`; South Africa is added to `PAT_NCUBE`
  (Bryant); spellings are fixed in `PAT_AMADHILA` and `PAT_MENEZES`; the people links of
  `PAT_MKAPA` and `PAT_NYERERE` are corrected, and a story sourced only to Wikipedia is
  dropped from `PAT_NYERERE`; `PPL_NDEBELE_SA` types Bryant 1929 as an academic source
  (#1808).

## [5.3.0] - 2026-10-16

### Added

- Fiche pages: the name, people, language, language-family and country fiches each
  close with their readings, sources, silences and next names (briefs 1 to 5).
- Place fiche `LOC_AFRIQUE` (« Afrique ») and word fiche `WRD_TRIBU` (« tribu »).
- Family names: name histories for waves 20 to 23 (127 names), personal names filed as
  clan names reclassified, and the `hereditary_family_name` naming system (migration
  `107`) (ETNI-2011).
- Social: EthniAfrica Cartes 1.3.0 to 1.8.0 in the renderers — series band, full-screen
  series video, map cards on satellite imagery, spoken map sequence, the signature line
  « Connaître nos noms, décoloniser leur emploi, nous nommer nous-mêmes. » on every
  ending, long videos with chapters, document and teaching cards.
- Social video: length becomes a 35-75 s recommendation; subtitles read at 17 characters
  a second recommended, 21 at most.

### Changed

- `BFA`: Burkina Faso's name history rewritten from primary sources — ordinance
  n° 84-043/CNR/PRES, a participant's account of how the name was chosen, the meaning of
  burkina, faso and -bè, and the Portuguese origin of « Volta »; `FLG_GUR` dates
  « voltaïque » to 1914 (#1766).
- Akan day names (Kouassi, Yao and the rest of the week) sourced on both sides of the
  border and walked through Baoulé, Agni, Ashanti, Fante and Nzema; `PPL_TUAREG` name
  history from the series 2 research; `TUN`, `LBY` and Ifrīqiya corrected.

### Fixed

- Peoples fiches from waves 14 to 20: ISO codes, families and scopes corrected, sources
  harmonised, duplicates and unattested fiches arbitrated, era rulings settled
  (ETNI-2011).
- The Kollo testimony is recorded as an oral source, not a plain source.
- Social video: a chapter card shows its own image's credit; a document passage scales
  to fit its frame.

## [5.2.0] - 2026-10-13

### Added

- Name history (ETNI-2011, wave 18): 45 more peoples carry a `nameHistory` block;
  people coverage goes from 566 to 611 of 687.
- Search: the timeline view of a result ends with a link to the full fiche, and its
  clicks are counted as their own surface (`search:result_click`, `surface=timeline`).
- `/fr/about` links each of its three ways in (Parcourir, Articles, Jouer) to its hub.
- Sitemap: list every published Découvertes page.

### Changed

- API notice, carried over from 5.1.0, whose notes omitted it: in the place API,
  `PlaceSummaryV2.countryId` and `PlaceSearchHitV2.countryId` are `string | null`, and
  `PlaceV2.country` is `object | null`. They are null only for a region spanning
  several countries, which lists them in `countries` / `countryIds` instead (#1668).

### Fixed

- Corpus sync: `--prune` also removes languages, family names and people↔country and
  people↔language links that git no longer declares, under the same 5% cap; the
  post-sync check names each extra row; the validator checks retired family-name
  identifiers.

## [5.1.0] - 2026-10-13

### Added

- Name history (ETNI-2011, waves 4 to 17): every language and about 430 more peoples
  and about 340 family names now carry a `nameHistory` block, each source opened and
  typed.
- Corpus: trace Musa from the Qur'an to Mansa Musa, and Soumah and Abaza from their
  sources, with the reader demand that prompted each logged in the audience journal.
- Places: a place fiche can span several countries; add the Sahara place fiche
  (`LOC_SAHARA`).
- Social production: verified carousel production with an agent handoff; card system
  1.2.0 (historical atlas map); the satellite map video (design 0.2.0 to « Vidéo
  carte » 0.4.0) with relief, areas, borders, water names, the Mega-Chad 325 m
  shoreline on ETOPO 2022, chained chapters, subtitle chunks and a voiced track whose
  spoken word is highlighted; packaging of the final vertical video for approval 3;
  reconciliation of publications made before approval 3.
- Skill `ethniafrica-reel-clip`: a video file and a one-line instruction become a
  finished, subtitled reel.

### Changed

- Corpus: apply the operator's rulings on waves 4 to 13 and fold the duplicate people
  fiches those waves created into their keepers, redirecting retired identifiers.
- Corpus: order the long tail of name history and report its coverage.
- **Breaking (place API):** `PlaceSummaryV2.countryId` and `PlaceSearchHitV2.countryId`
  become `string | null`, and `PlaceV2.country` becomes `object | null`, for a region
  spanning several countries (#1668). Added to this entry after release.
- Toolchain: migrate to Tailwind CSS 4 (`@tailwindcss/postcss`), ESLint 10, Vitest 5,
  Storybook 10, knip 6 and dotenv 18.
- Dependencies: production and development minor/patch groups; GitHub Actions
  (`upload-artifact`, `download-artifact`, `setup-node`, `claude-code-action`).

### Fixed

- Corpus: apply the Sahara research corrections; complete the kingdoms of 18 country
  fiches for the time-slice carousel.
- Social: keep the hamza mark against its letter in video subtitles; keep a proof
  approved after its corrections are integrated.

## [5.0.1] - 2026-10-11

### Changed

- Corpus: consolidate fifteen duplicate people fiches into their retained entries,
  including `PPL_KONGO`, `PPL_LOMWE`, `PPL_LANGI`, `PPL_FULA`, `PPL_NDEBELE`
  and `PPL_YAO`. Preserve distinct sources, name-history accounts and population
  estimates; redirect retired identifiers and update country and patronyme links.
- Corpus: apply reviewed historical-period rulings and remove unsupported origin
  claims. Present `PPL_KIRDI`, `PPL_MANDE_DU_SUD` and `PPL_GA_DANGME` as groupings;
  searches for Kirdi also reach the Mafa and Sara name histories.

### Fixed

- `PPL_KONGO`: locate Mbanza Kongo in present-day Angola; date Bentley's Bakongo
  account to his 1886 preface; distinguish his lexical comparisons from an established
  etymology and retain the separately attributed leopard account. The name's date
  of creation and creator remain unknown.

## [5.0.0] - 2026-10-10

### Added

- Name history: every fiche model carries a shared `nameHistory` block (who named whom,
  when and why: names, the birth of each name, dated accounts, competing origins as
  unranked hypotheses, what existed before the name, an era per account). Every country
  (54), every linguistic family (25), the places, the word « race » and 140 peoples
  now have one, each source opened and typed.
- Search: the result page opens on an « Histoire du nom » timeline when the searched
  subject has a name history — one name at a time, the searched name first and leading to
  the self-name, the birth of the name marked, hypotheses grouped, « Pendant ce temps,
  ailleurs » anchors mixing African and French/Belgian school history.
- Sources: readers see a source's type, never its tier or a confidence score; a coloured
  diamond after each passage opens its sources, with a colour key (oral or community, book
  or study, encyclopedia, press, public report, archive, other).
- Sources: new kinds `press`, `encyclopedia`, `ngo` and `missionary_database`; about 4,700
  fiche sources typed by explicit rules, with a coverage ratchet.
- Places: a place fiche class, a page at `/fr/atlas/lieux/{id}` and `/api/v2/places`.
- Words: word fiches (`WRD_*`), `/api/v2/words`, and a searched word as a subject of the
  result page.
- AI-written sources: a guard (CI ratchet and local pre-push hook) and a reviewed ledger;
  100 AI sources decided and replaced or kept as « Synthèse à vérifier ».

### Changed

- API (breaking): `lang` on `GET /api/v2/search`, `GET /api/v2/search/companions`,
  `GET /api/v2/quiz/scopes` and `GET /api/v2/quiz/session` accepts only `fr`; `lang=en`
  is refused with 400. `language` in the `POST /api/v2/flags` body is documented as `fr`
  only (other values still fall back to French). Search no longer matches English names.
- Corpus: name histories replace the old `noms/` name records; the name index is projected
  from each fiche (migrations 098–105).
- Corpus: oral tradition weighs like writing, and several narratives from one carrier count
  once in the confidence score.
- Corpus: 273 etymologies stating an origin as fact are rewritten as attributed hypotheses,
  with a ratchet.
- Corpus: duplicate people fiches are folded into their keepers (`PPL_JOLA` into
  `PPL_DIOLA`, and fourteen more such as `PPL_ASHANTI` into `PPL_ASANTE`); retired ids
  redirect, in pages and in `/api/v2/peoples/{id}`.
- API (breaking): `/api/v2/search/companions` no longer returns `images`.

### Fixed

- Accessibility: the charter focus ring is visible again on every control that uses it.
- Search: a name shared by several subjects stays the page title on the name-history lens,
  and every subject sharing it is shown.

### Removed

- The English site. EthniAfrica publishes in French only: `SITE_LOCALE_MODE`, the
  language switcher, the `ethni-locale` cookie, hreflang alternates and every English
  copy bank are gone. Retired `/en/...` addresses answer with a permanent 308 to their
  French page, and `robots.txt` lets crawlers follow them.

## [4.23.0] - 2026-10-06

### Added

- People fiches open on the name: « D'où vient le nom ? » with the self-name,
  its sourced pronunciation and status badges, then each other form once with
  one short line; written traces and explanations in closed disclosures
  (#1476, #1486, REQ-155, REQ-189, REQ-190, DEC-068).
- Names: per-form attestations cited at a printed page, answer-card fields
  (`shortLine`, `namedBy`, `originDebated`, `usedIn`) and a sourced
  pronunciation that requires consent for any recording; migrations `096` and
  `097` add them to `name_records` (#1474, #1485, REQ-191).
- Corpus: the Fula name record (`PPL_FULA`) with eight forms, 24 attestations
  and a sourced pronunciation, reread by a contradictor agent (#1479, #1488).
- Corpus: name-centred surname fiches — `PAT_CAMARA` and the 14 most-searched
  clan names (Dembele, Dao, Dabo, Keita, Konaté, Traoré, Diawara…), every
  account of the name's origin attributed and cited at a page, none crowned
  (#1484).
- Admin: a moderators' search report at `/fr/admin/recherches` — searches with
  no result first, the most frequent next, by period and language (#1507).
- Social production: the « Le Swipe » format and its skill, a brand kit and a
  headless render CLI, clip-reel framing and banner improvements (#1461, #1464,
  #1468, #1496–#1500, #1506).

### Changed

- Corpus: 90 fiche fields written as serialised JSON are now prose, and a gate
  refuses the shape (#1475); the three Bissa fiches are merged into
  `PPL_BISSA` (#1481); « fétiche » is kept only as the gloss of a local term
  (#1487); specialist terms are explained at first use and Nganguela and
  Frafra names corrected (#1483); UNESCO dating limits carried on the Kongo,
  Luba and Lunda records (`COD`) (#1477); the Comoros name origin follows
  Allibert 2000 (`COM`) (#1463, #1465).

### Fixed

- Search: `n`/`m` and `i`/`y` respellings reach their subject (« diawanbe »,
  « pigmee »), and multi-word country names stay whole when a query is
  widened (#1482).
- Corpus: a published edition of an oral epic is cited as an academic source,
  and the validator now refuses an oral-tradition source tiered above
  unverified, which the database already refused (`PAT_CAMARA`,
  `PAT_KONATE`) (#1510).

## [4.22.0] - 2026-10-01

### Added

- Articles: the dossiers address now lists published articles, served from a
  host directory mounted read-only, with the first 22 articles published
  (#1439, #1442, #1443).
- Search: an answer-first result page with reviewed name answers, tolerant of
  how readers type (articles, plurals, question frames, near forms), and the
  committed query reported to Plausible (#1412, #1414, #1409).
- Corpus: surname fiches readers searched for, deeper entries for the
  most-searched names with reachable variants, and the Diawambé people
  (`PPL_DIAWAMBE`) (#1415, #1416, #1417, #1408).
- Sources: carrier and collection, references rather than probability, and
  `sources.derived_from_source_id` (#1438, #1447).
- Social production: research-led narrative design for reels and carousels,
  six narrative families with claim-scoped reviews, a catalogue of editions
  and occurrences, per-destination delivery, composition library and reading
  profiles, a clip-reel skill, kinetic text and word-by-word captions,
  full-frame overlays, a keyed camera and a higher-resolution globe relief
  (#1397, #1404, #1405, #1406, #1407, #1410, #1411, #1419, #1421, #1423,
  #1425).
- Skills: stale local skill copies are reconciled safely (#1437).

### Changed

- Social carousels no longer offer dark, plain or solid-colour backgrounds:
  a photograph fills every card (#1454).

### Fixed

- Corpus: claims now come before their sources, identifiers are removed from
  reader text, missionary judgments are attributed and outside descriptions
  bounded, and the Kassambara and Sakiliba wording is corrected (#1418,
  #1440, #1444, #1445).
- Editorial: the word Bantu's coining is no longer dated to 1862 alone
  (#1450).
- Social: the night scrim on light carousel images and the Pexels licence,
  baseline alignment of kinetic lines, caption guillemets and question-cover
  ceilings (#1427, #1452, #1459).
- Skills: a mirror that the canonical skill links back to is never replaced
  (#1441).

## [4.21.0] - 2026-09-27

### Added

- Fiches on the map are opt-in, search suggestions start from the search, and
  a contribute button sits on the fiche (#1373).
- Corpus: peoples, countries, names, languages, places and word entries are
  enriched from the productions published or validated so far (#1364, #1365,
  #1366, #1367, #1368).
- Social production: a relief globe map for the scene engine, full-frame
  scene layouts with rivers, flags, proportional circles and legends grouped
  by status, scene videos that open on their thumbnail and close on the
  approved outro, the Mémoires sonores and lectures-afrique carousel profiles
  on the standard gabarit, and a call-for-sources video template (#1377,
  #1380, #1381, #1382).
- The griot, Bangala, pygmée and Caribbean carnival productions, and the
  network publications of the Mali and Mandé videos, are recorded in the
  production ledger.

### Changed

- Corpus: « pygmée » is findable as a bare exonym on the three fiches that
  carry it (#1372); the competing readings of the Bangala and Lingala names
  are attributed (#1375); six fiches are aligned with what published
  productions assert (#1379).

### Fixed

- Scene images render with sub-pixel motion so slow zooms stop shaking, and
  the globe legend and pack latitude limit are corrected (#1383).

## [4.20.0] - 2026-09-25

### Added

- Search finds a production by the word the reader typed, and the shorts block
  on the result page reads the production ledger (#1328, #1334).
- Every proverb sits on a free-licence photograph (#1341).
- The ethnie, zombie, vodun and Afrique reels are filed with their sources,
  and sixteen published videos carry their poster, duration and source
  (#1332, #1338, #1339).
- Social production: a source-timed scene-video engine with geographic
  presence, animated chronology, bold regions and held journey paths; a shared
  video production coordinator that routes stages across models with
  evidence-bound progress; the Mémoires sonores carousel profile with its
  approved layouts; and delivery that requires cover and publication copy
  (#1335, #1337, #1340, #1342, #1344, #1345, #1347, #1348).

### Changed

- Corpus: `SEN` gains the national-identification survey and the OAU border
  pledge as sourced entries (#1353); the Lingala language fiche (`lin`) gains
  sourced names, varieties and status (#1350).

### Fixed

- A word piece is kept on a result page that shows only related entries
  (#1336).
- The site's words fade out while an embedded video plays in Discoveries
  (#1331).

## [4.19.0] - 2026-09-23

### Added

- The home opens on the name the reader brings, then the stories and the
  project; the landing is simplified with varied name examples, and the
  contribution invitation now closes the page instead of sitting between the
  search and the project blocks (#1299, #1305, #1322).
- The About page is rewritten as seven short chapters, and the refusals move
  to the method page (#1300).
- The name a people gives itself is listed first on every surface that shows a
  people's names, ahead of the filed name and the others.
- The Contribute page says what a contribution receives and names the form
  host (#1297).
- Discoveries: Shorts thumbnails are larger, video plays full-bleed, and the
  feed opens on a publication drawn per request (#1303, #1301).
- The social render engine gains a patronyme-transmission reel narration
  sub-case, a production catalog projection, TikTok carousel measurement and a
  carousel audio contract (#1307).

### Changed

- Reader-facing text no longer calls the project an "atlas": the site is
  described by its promise rather than by its six classes, and the search feed
  boards are rebuilt on that copy (#1298).

### Fixed

- Mande corpus: the pre-Soundiata chieftaincy data is corrected and
  re-sourced, Mali's etymologies are qualified and its modern name dated, Mande
  names are told apart from lived identities, and the Nommer dossier's
  counts follow (#1319, #1306).
- `PPL_DYULA` is merged into `PPL_DIOULA` and the duplicate fiche retired,
  after resolving the Wangara/Jula contradiction in the surviving one
  (#1317).
- The Chara fiche no longer prints a raw linguistic-family identifier to the
  reader (#1325).
- The search result feed's desktop boards are regenerated at full width.
- Social renders weld French spaced punctuation so no caption goes wordless and
  draw Khmer and Hebrew credits with Noto fallbacks.
- The ephemeral Supabase used by the three PR gates falls back to the ECR image
  mirror when `ghcr.io` throttles the runners (#1325).

## [4.18.0] - 2026-09-22

### Added

- The Contribute page gains a « Documenter une entrée en détail » section:
  one card per category (peoples, countries, place, patronymes, languages),
  each opening its Google Forms pilot in a new tab. The place card carries a
  work-in-progress badge, since that category has no strict model yet
  (#1282, #1273).
- The home can carry a schedulable featured-campaign tile — a naming story
  or a dated historical event — activated only by merging an
  `activeFrom`/`activeTo` window, with no flag and no admin toggle. The first
  entry, the Peul/Fulbe naming story, ships inactive (#1278).
- The social render engine accepts a project introduction registered
  without an episode number (#1280).

### Changed

- The search result page's closing conviction and the home's
  « peul-dix-noms » fact drop the true/false framing (« Aucun de ces noms
  n'est faux »), as the About page already did in #1269: several names can
  coexist, and the page states their usages, contexts and disputes (#1272).
- The About page's purpose chapter is redesigned sober and minimal: the
  three chapter plates, tinted cards and coloured accent bars are retired and
  the surrounding prose condensed; every doctrine sentence is kept verbatim
  (#1277).

### Fixed

- The nightly confidence-recompute job queries `assertions.source_ids` as
  the array it has been since migration 015, instead of a `source_id` column
  that no longer exists, and files an assertion under every source it cites
  (#1276).

## [4.17.0] - 2026-09-22

### Added

- The product's tagline becomes « L'Afrique à travers ses noms », replacing
  « L'histoire des noms, avec leurs sources ». Every consumer of the single
  source of truth follows automatically: footer, share cards, the render
  engine's watermark and the email signature (#1266).
- `/[lang]/doctrine` now opens on eleven method sections (self-designation,
  provenance, oral transmission, archive imbalance, disagreement, first
  attestation, sensitive naming, titles/images, corrections, scope) ahead of
  the existing classification reference (#1260).
- The home hero's search placeholder cycles three corpus-checked seed
  examples — Keïta, Lingala, Peul/Fula — instead of a generic prompt (#1261).
- The home hero's purpose disclosure links through to the public method page
  (#1271).

### Changed

- Four sentences in the About page's purpose declaration that overclaimed
  what the atlas can establish were rewritten: dropped the true/false framing
  over coexisting names, the "closest to the self-designation" source
  ranking the Source Tier Policy refuses elsewhere, the claim that knowing a
  name's origin is enough to dissolve a misunderstanding, and clarified "we
  name no culprit" to name actors the sources establish without collective
  attribution (#1269).

### Fixed

- `scripts/recomputeConfidence.ts` now chunks and paginates its assertions
  fetch instead of sending a single `.in(...)` filter past PostgREST's URL
  and row-cap limits, fixing the nightly confidence-recompute job's failure
  on production's roughly 1,000 checked sources (#1263).

## [4.16.0] - 2026-09-22

### Added

- Report and contact rate limits, the report form's minimum dwell time, and the
  verification-link lifetime are now environment-tunable
  (`FLAG_RATE_LIMIT_HOURLY_WINDOW`, `FLAG_RATE_LIMIT_DAILY_WINDOW`,
  `CONTACT_RATE_LIMIT_MESSAGES`, `CONTACT_RATE_LIMIT_WINDOW`,
  `FLAG_MIN_DWELL_MS`, `FLAG_VERIFICATION_TTL_HOURS`), each defaulting to its
  previous hard-coded value (#1251).

### Changed

- 64 `PAT_*` patronyme fiches no longer name the internal research pass or
  protocol in their gap reasons — they state only what the consulted sources
  do not document (#1248).
- The corpus CDN cache lifetime is now derived from
  `CORPUS_AGGREGATE_REVALIDATE_SECONDS` instead of restating it as a separate
  literal (#1251).

### Fixed

- **Security:** `clientIp()` now counts `X-Forwarded-For` from the right,
  skipping `TRUSTED_PROXY_HOPS` proxies (default 1), instead of trusting the
  client-writable left-most entry — closing a bypass of the per-IP quota and
  the one-key-per-IP rule. `POST /api/v2/keys/issue` is now route → handler →
  service with a per-address attempt limiter that fails closed; a missing
  address is refused instead of issuing an unbound key (#1250).
- A printed page's scrim is solved to the lightest alpha that still carries
  caption ink over the brightest pixels, fixing captions that showed
  print-through on scanned-page social cards (#1255).
- The discoveries video catalogue's source link now follows
  `NEXT_PUBLIC_CANONICAL_DOMAIN` instead of leaking the build's own origin on
  a recette build (#1251).
- The reader-facing register gate now catches the workshop's own "research
  pass" and "protocol" phrasing in name fiches (#1248).

### Removed

- **Breaking:** `GET /api/v2/keys/issue`. Key issuance is now POST-only; the
  GET alias could be triggered by a prefetch or a cross-site request (#1250).

## [4.15.0] - 2026-09-21

### Added

- **The results page uses the full width of the screen.** The 1240px cap is
  lifted, the short that used to fill a missing answer is gone, and previews
  are drawn as tiles (#1214).
- **Three more names have their origin told, reading by reading**: the
  `PAT_MBAPPE` patronyme fiche (#1215), the origin of the name Swahili sourced
  on `swh` and `PPL_SWAHILI` (#1218), and where the names of `PPL_FULA` come
  from (#1222). The domains cited by the Ghana name-origin fiche are ranked by
  tier (#1238).
- **The brand line asks « L'histoire des noms, avec leurs sources »** in place of
  the previous qualifier (#1217).
- **Reel and carousel production is held to one grammar**: a title law and a
  single closing for every reel (#1223), a silent closing card after the
  sign-off card (#1235), one narration template per kind of subject (#1240),
  the plain-language rule enforced on narrations (#1221), and a `mot`
  typologie for a word no fiche carries (#1219). Both formats now go to every
  network, X excepted for the carousel.
- The production-history ledger gains the Swahili, Fulbe, Mbappé, Goma and
  Ghana entries, each stamped with the networks that received it. The
  2026-09-20 audience audit and the essays on why the project starts from the
  name are filed.

### Changed

- **`PPL_FULANI` and `PPL_FULA_SAHEL` are merged into `PPL_FULA`** (#1220).
- The Sosso/Soussou link is attributed and the Mali chronology is dated from
  UNESCO's General History of Africa, volume IV (#1216).
- The choice of the name Ghana is attributed to its three accounts instead of
  being asserted (#1237).
- The carousel has one template, closing on the reel's closing, and no doctrine
  phrase is required of a production (#1241). The closing line for a language
  mistaken for another is softened (#1236).
- Dependency updates: the production and development minor-and-patch groups
  and `anthropics/claude-code-action` (#1230, #1231, #1232).

### Fixed

- Glyphs the caption face lacks are drawn with a fallback face (#1242).
- UTM tags are joined with `&` when the path already carries a query (#1228).

## [4.14.0] - 2026-09-20

### Added

- **The search result page is rebuilt as the reviewed feed.** Frame tokens,
  presentation blocks, server-side naming evidence, companion catalogs and a
  `search companions` endpoint feed one page that shows every form a name is
  known by. A name shared by several kinds of entry is disambiguated without
  promoting either, relation-scoped searches use the same feed, and each
  appellation chip carries its own qualifier. Forty reference boards pass pixel
  parity and the responsive geometry keeps 44px hit areas.
- **A production can be played on the site.** A click-to-load YouTube facade
  (nothing is fetched before the click), an `embeds` consent category, a
  `frame-src` derived from the enabled providers, self-hosted carousels in
  Découvertes, and a nightly watch that reports embedded pieces that stopped
  playing.
- **The brand line asks the question of every kind of name**, not of peoples
  alone.
- A versioned production-history ledger with its own gate, and the publishing
  skills wired to it. `ethniafrica-idee` now produces an external research
  prompt while the name stays the centre.
- A read-only Meta Graph reader for Facebook and Instagram audience metrics.

### Changed

- **The legal pages state the real host, every processor and a cookies
  section.** They name where Microsoft keeps the mail the site sends and where
  the rate-limit counter is hosted, stop declaring Sentry (no environment runs
  it), and name the two cookies the YouTube player tries to write.
- The consent banner drops the functional switch, which only ever controlled
  Sentry.
- `NameAnswer`, superseded by the reviewed feed, is deleted.

### Fixed

- Search feed: the missing source link is mounted, raw `sup` markup is
  rendered, and invented shorts labels, lead sentences and a repeated proverb
  are dropped.
- The consent settings are reachable from the embed facade's notice.
- A production's myth is posed as a question, never asserted.
- The Lighthouse gate keeps its required check name.
- End-to-end specs: the fixture harness stays out of the app run, search is
  submitted with Enter, and the unknown-name spec expects the searched form as
  the heading.

## [4.13.0] - 2026-09-19

### Added

- **Search now answers the name itself across peoples, languages, linguistic
  families, countries and patronymes.** One projection gathers every known
  form, distinguishes an exonym from the entry it names, keeps the unknown-name
  answer reachable, and asks the reader which subject they mean when a bounded
  prefix such as Bassa names several unrelated peoples (#1168).
- **Competing appellations are an editorial gate rather than an unmeasured
  convention.** A fiche must qualify the names it publishes, and the initial
  debt was repaired down to zero.
- Database-reading pull-request gates now use an ephemeral Supabase instance,
  while recette workflows target the self-hosted recette database instead of a
  hosted project constrained by egress quotas.

### Changed

- **The product opens on the question it answers: where a name comes from.**
  The home, About page, atlas hubs, result-page grammar and agent brief now
  share that onomastic orientation.
- Language names now reach the result page from the API shape that production
  actually serves. Alternate names and the `whyProblematic` field were aligned
  across `alz`, `arb`, `bam`, `bmi`, `cop`, `din`, `dje`, `dyu`, `egy`, `emk`,
  `ewe`, `grb`, `hau`, `hav`, `hke`, `hts`, `kab`, `kea`, `ktu`, `ktz`, `lin`,
  `lua`, `lub`, `mnk`, `mos`, `naq`, `ngh`, `nnb`, `plt`, `snk`, `som`, `swc`,
  `swh`, `tll`, `tuq`, `wal`, `wol`, `wti` and `yor` (#1166).
- Historical appellations were normalised and qualified across
  `FLG_AFROASIATIQUE`, `FLG_ATLANTIQUE`, `FLG_AUSTRONESIENNE`, `FLG_BANTU`,
  `FLG_BENOUECONGO`, `FLG_BERBERE`, `FLG_COUCHITIQUE`, `FLG_CREOLE`, `FLG_GUR`,
  `FLG_KHOE`, `FLG_KHOISAN`, `FLG_KROU`, `FLG_KWA`, `FLG_KXA`, `FLG_MANDE`,
  `FLG_NIGERCONGO`, `FLG_NILOSAHARIENNE`, `FLG_NILOTIQUE`, `FLG_OMOTIQUE`,
  `FLG_SAHARIEN`, `FLG_SEMITIQUE`, `FLG_SONGHAY`,
  `FLG_SOUDANIQUECENTRAL`, `FLG_TCHADIQUE` and `FLG_TUU`. Khoe's missing
  history was restored, and the Khoe and Berber historical names now carry
  their cited origins and qualifications (#1162–#1165).
- Invalid collective self-appellations were removed or rewritten for
  `PPL_AUSTRO_MACRO`, `PPL_AUTRES_PEUPLES_BANTOUS`, `PPL_CREOLE_MACRO`,
  `PPL_KHOE_MACRO`, `PPL_KXA_MACRO`, `PPL_MANDE_MACRO`,
  `PPL_NILOTIQUE_MACRO`, `PPL_OMOTIQUE_MACRO` and `PPL_SCT_MACRO`; related
  corpus repairs cover `PPL_HOBA`, `PPL_KABYLE`, `PPL_GBODJIBO`,
  `PPL_LUNDA_CHOKWE` and `PPL_LUO_BANTU`.
- Atlas routes stream their headers before secondary data, collapse redundant
  database round trips and defer non-critical fiche, globe and global-chrome
  clients until reader interaction. The resulting mobile Lighthouse evidence
  is recorded with the production-readiness audit (#1178, #1180, #1181).

### Fixed

- Search no longer counts absent material, hides the unknown-name answer or
  answers an exonym with the wrong entry. Bassa disambiguation entries are now
  actionable links rather than an unclickable list (#1168).
- Lazy fiche globes activate under the real end-to-end interaction path, and
  keyboard selection waits for its observable state (#1176, #1179).
- Release browser checks, dependency review, Storybook publication and
  Lighthouse audits were stabilised after the production-readiness pass
  (#1172, #1182, #1183).
- English appellations copy no longer repeats the French label, and four
  transactional emails no longer greet readers with a retired qualifier.

## [4.12.0] - 2026-09-17

### Added

- **The About page opens on what the project does with names.** The purpose
  chapter now leads with a commitment — « Nous ne jugeons personne. Nous
  racontons les noms. » — labelled as a commitment rather than a result of
  research, and followed by the five parts it rests on: a name is never fixed,
  the source closest to the autonym counts most, those gaps still weigh, nobody
  is being singled out, and understanding is what the atlas is after (#1137).
- **A provenance census on countries, families and languages.** Each surface
  states where its sources stand instead of leaving a reader to infer it
  (#1124).
- **A report's disposition is separated from its remediation**, so accepting a
  report no longer announces a correction that has not been made. Migration
  `092` carries the remediation state (#1122).
- **A moderation queue row opens into a case file** carrying its own audit
  trail (#1123).
- The Gur column is sourced, and what is not established is said rather than
  asserted (#1131).
- Named bearers of a patronyme are read from their own relation instead of the
  `content` blob. Migration `093` closes the gap (#1126).

### Changed

- **Assertion tracks certainty.** The more a claim is disputed, the less
  assertive the sentence that carries it; where several explanations compete, a
  piece names more than one or names none. Where the corpus holds only outside
  scholarship, the European account is no longer the default and the imbalance
  may be stated (#1129).
- The closing doctrine for a country's name leads with who named it rather than
  with the border that followed (#1121).
- A fiche's tile grid is linearised on a phone and its summary figures are
  dropped (#1120).

### Fixed

- **Western Sahara is no longer drawn inside Morocco.** Natural Earth encodes de
  facto control; the geometry is cut at 27°40′N (#1118).
- `FLG_SENOUFO`'s classification is declared, and the _Nommer_ dossier figures
  are recounted against it (#1135).
- Guinea's name is given its three unsettled readings instead of one asserted
  origin (#1130).
- A contested attribution for Liberia's name is no longer stated flat (#1125).
- The Fouta Djallon toponym is sourced and the duplicate Susu fiche is merged
  (#1127).
- The Mandé record is corrected, its continuum is shown, and the bearer status
  hole is closed (#1126).
- Côte d'Ivoire's links are repaired and claims no source pays are unwritten
  (#1132).
- The home no longer claims three languages the source never carries, and four
  corpus commits are re-landed (#1128).
- The Burkina Faso name and the 1932–1947 partition are sourced, and an
  unsourced inference is dropped (#1119).
- The message grid could not see a hierarchy of belonging (#1133).
- The render engine settles a production's verdict before writing, so a proof
  never reaches a network folder, and layout B is the bascule's alone (#1112).
- The About page's suite asserts the purpose chapter the page actually
  publishes (#1139).

## [4.11.0] - 2026-09-16

### Added

- **Every render is filed by the network it is made for.** A production no
  longer lands in one flat `images/` folder: each destination network gets the
  format that works there, and a one-time migration moves the back catalogue
  into the per-network folders (#1095, #1108, #1109).
- **X is a network of the publishing chain, not an account beside it.** The
  content strategist now collects per-post figures from all five networks on
  every run (#1092, #1105).
- **A video scene may carry several images, and none is held past four
  seconds.** The first image of a production is a thumbnail and is set like
  one (#1090, #1096).
- **The myth check every production step calls.** `ethniafrica-mythe` asks
  whether a subject undoes a belief its audience actually holds and whether
  the correction is sourced in a fiche; `idee`, `structure` and `produire`
  each invoke it (#1088).
- `ethniafrica-onomastique`, which challenges a production against the
  project's own subject — who named this people or place, since when, why it
  sits here, and what the namers left behind (#1106).
- `ethniafrica-infra`, a platform engineering skill that names no host
  (#1064).
- **A source-tier ruling ledger and an admin review queue** for `needs_review`
  citations, resolved one citation at a time and pulled back into git
  (#1063). Migration `090` carries the ruling drafts.
- **Oral narratives are shown before review, and a name record is accepted at
  any tier** (ETNI-1953, ETNI-1954, #1076). Migration `091` admits them.
- The quiz plays an attributed oral tradition and says whose it is
  (ETNI-1956, #1077).
- The source sheet lists confirmed sources first and introduces the others
  (REQ-174, #1074).
- The sign-in mail is sent through Microsoft Graph via Auth's send-email hook
  (#1094).
- Translation parity is reported without blocking a commit or a merge
  (ETNI-1952, #1075).
- A local Supabase bootstrap and a CI migrations replay (#1054).
- Gates for strict-model drift, country family references and the
  research-wave register (#1056).
- The home's typography is harmonised and tabled in the charter (#1050).
- Dates are written as digits — doctrine, engine gate, and `/essai` (#1081).

### Changed

- **`FLG_KWA` is created and its 54 peoples are relocated to it** (#1084).
- **The Amhara titulature and the Rastafari name origin are sourced** (#1104).
- **Endonym before exonym for every named people**, and the unity-vision
  doctrine is published as a position separate from the ligne de vision
  (#1072, #1086).
- The closing doctrine gains sub-cases for a shared reclaimed name, a people
  born of a departure, a people known by several exonyms, a family name
  mistaken for a people, a language wrongly credited to colonizers, a place
  claimed as discovered, a king-exception subject, a myth carried by a
  country's own nickname, an acephalous political system, and a word derived
  from a person's name and title (#1069, #1070, #1071, #1079, #1083, #1085,
  #1099, #1100, #1101, #1102, #1103).
- Country-naming episodes lead with actors, not peoples, and a validated text
  is required before any render — with Wikipedia used to verify claims.
- A source's standing and a partial breakdown are labelled rather than failing
  the build (#1078).
- Chain posts are registered in the library ledger so they land in Brouillon
  (#1082).
- Recette egress is cut from the sitemap, the home and the CI renders (#1068).
- Production code only its own tests reached is removed (#1061).
- The superseded per-agent Ferry workflows are removed and the Jira setup is
  aligned with the router (#1053).

### Fixed

- `PPL_YOMBE`'s sourcing is corrected and its duplicate `PPL_KONGO_MAYOMBE` is
  merged (#1107).
- A fabricated Kelly/2018 citation is removed from `PPL_VAI` (#1098).
- The Odjoukrou autonym is recorded and the Adioukrou sources are tiered
  (#1065).
- The Twitter card is attributed to the atlas, not the studio (#1097).
- The sign-in callback redirects to the public site origin (#1093).
- Session-authenticated routes are let past the API-key check (#1066).
- Reference-library writes are reserved to moderators and the API edge is
  hardened (#1058).
- The site URL, page sizes and cache lifetimes are resolved from named values
  (#1057).
- Node 22 everywhere, consent-gated Web Vitals, and the nightly E2E root
  causes (#1059).

## [4.10.0] - 2026-09-14

### Added

- **Découvertes reads as a full-screen reel.** A photo-led reader opens over
  the site chrome and walks through the images, anecdotes and proverbs one
  card at a time (#1017, #1041).
- **Generated images are published as declared fiction.** They carry their
  own provenance, never a documentary one, and readers see that an image is
  generated. The share sheet offers per-format downloads, each held to its
  declared size and IPTC disclosure and published with its licence URI.
  Eligible images are shelved by collection and browsable as a gallery
  dossier. The first twelve are published and the gallery is open
  (ETNI-1932, ETNI-1933, ETNI-1942–ETNI-1947, #1039).
- A sourced proverbs dossier, with proverb cards in Découvertes (#1028).
- Every anecdote is illustrated with a real, freely licensed picture (#1029).
- The home hero draws a globe, an image or an anecdote, and the purpose
  doctrine is published (#1013).
- Migration `089` admits oral tradition as provenance for people names, with
  the fixed source-quality weights of DEC-052 (ETNI-1924, #1026). The
  deploy's `migrate` job applies it.
- The CIA World Factbook's retirement on 2026-02-04 is recorded, and its
  remaining live citations are held by a ratchet that fails in both
  directions (#1038).

### Changed

- Self-names corrected and sourced, with the origin of their exonyms:
  `PPL_SONGHAI` (the unsourced Ayneha autonym replaced, #1024), `PPL_TEKE`
  (Tio, #1023), `PPL_TUAREG` (#1022), `PPL_SARA` (a contradiction between two
  self-appellations resolved, #1025), `PPL_FANG` (and its three colonial
  exonyms, #1020), `PPL_KABYLE` (#1021).
- 43 people fiches that the name gate refused now carry a qualifying source
  (#1019).
- Reused appellation assertions point at the fiche's current sources (#1016).
- The subjects of the generated images cite verified sources (#1037).

### Fixed

- Home: the borders sentence is qualified, the hero visual is pinned, and
  search stays on the left (#1040).

## [4.9.0] - 2026-09-13

### Added

- **Every sync now checks that the database serves what git holds.**
  `scripts/afrik/verifyCorpusInDatabase.ts` compares, read-only, the entity
  backbone (families, languages, peoples, people-languages, countries,
  people-countries, patronymes) with what the JSON loaders produce: row counts
  in both directions, plus a deterministic sample hashed over exactly the
  columns each loader writes. It is the last step of both the recette and the
  production data-sync jobs.
- Migration `088` admits `needs_review` in `sources.tier`, the fourth standing
  the corpus, the types, the glossary and the API already carried.
  `recompute_confidence()` now weighs `needs_review` and an absent tier at 0.4.
  Before, an untiered source produced `NULL` and `AVG()` skipped it, so an
  unexamined source could never pull a score down. The deploy's `migrate` job
  applies it.
- A people record's names chapter prints each name once. The autonym tile folds
  in its endonym records, and every exonym (from the appellations rubric or
  from the names dossier) becomes one card carrying its imposition context.

### Changed

- **The people and country records now share their chapters instead of
  duplicating them.** One summary panel draws both records with the shared stat
  card, at the chapter's width. One history timeline places every political
  entry by regime (precolonial, colonial, contemporary), and on a country each
  colonial or modern station carries the name the territory bore. One culture
  chapter, one names chapter and one sources chapter complete the set. The
  retired per-record components go with their tests and stories. Corpus sweeps
  hold every station and source across all 54 countries and 776 peoples.
- The sources chapter draws its census: one bar segment per standing, as wide
  as its share, with sources awaiting review hatched rather than filled.
- **5,142 generated source notes were removed from the corpus** and 21
  rewritten across 846 source records. The enrichment pipeline had written its
  own bookkeeping ("Tier resolved from…", "the tier awaits editorial review")
  into notes that reach the reader verbatim. Hand-written tier reasoning in six
  people fiches was rewritten, and `checkEditorialRules.ts` now refuses tier
  provenance in reader-facing notes.
- **Node 22** is now the runtime everywhere: `engines`, `.nvmrc`, and every
  workflow including `deploy-production.yml`.

### Fixed

- Range walks under `src/lib/supabase/queries` stopped on the first page
  shorter than the size they asked for. With PostgREST's `max-rows` below that
  size every page is short, so the first read as the last and the rest of the
  table was dropped with no error. Walks now stop on an empty page.
- Every country record printed a people's family by its identifier
  ("Plateaux · FLG_BANTU") under each people in its peoples list, on all 54
  records. It now prints the family's name.
- The peoples hub states its unavailability when its read fails, as the
  languages and names hubs already did, instead of reaching the error boundary.
- Person assertions are anchored to a fiche revision, which the loader created
  or resolved before inserting, so the required revision key is set and repeat
  loads stay idempotent (ETNI-1914, #1008).
- The name indexes and name lists get a 44px hit area.

### Security

- **`/api/v2` is public.** A request without a key falls into the documented
  anonymous tier, a per-IP rate-limit bucket. `Origin` and `Referer` no longer
  authorise anything. An invalid Bearer key is still a 401.
- The edge was hardened at the same time: an open redirect in the auth callback
  (backslash and dot-segment hosts) is closed, and `Permissions-Policy` is set.
  Security headers now also go out on the redirects, 401s and 429s the
  middleware answers itself. API keys are compared in constant time, rate-limit
  identifiers are SHA-256 hashed, and Sentry scrubs more PII with
  `sendDefaultPii: false` set explicitly.
- CI fails a pull request on a high-severity npm advisory, and every pinned
  GitHub Action commit is checked to actually exist.

## [4.8.0] - 2026-09-12

### Changed

- **The two most consulted record classes were brought to their reviewed
  renderings, and they now agree with each other.** A country record and a
  people record both open on their population in the display face with
  tabular figures, where the figures previously rendered as body text at two
  different weights on the same page. A country row in a distribution went
  from five stacked lines to a three-column grid, so five countries fit one
  screen on a phone instead of a screen and a half (ETNI-1890, ETNI-1891,
  #991, #992).
- The country record's five counts moved onto a stat card **extracted from
  the family record** and shared between the two, which closes a governance
  failure rather than a local bug: one set of class names had two React
  implementations and no test held them together. The people record keeps a
  definition list, because two of its five slots are a language and a family
  name rather than counts, and the shared card carries a number.
- A people record's geographic distribution stopped repeating its provenance
  once per row, five times over. The sentence is hoisted to the chapter when
  every row agrees on where its share came from, and kept per row when they
  differ, because a share can be declared on one row and derived on the next.
- The history chapter stopped showing the structure it replaced. Requirement
  REQ-155 merged the origins and the historical role into one chapter, but
  both retired titles had survived inside it as sub-headings.
- The people surface gained an accent of its own. It had none, so its
  distribution bars, country codes, language link and neighbour chips all
  wore the country surface's terracotta, read straight from a component. Its
  neutrals deliberately stay shared: an ink, a border and a radius carry no
  surface identity.
- The culture chapter became the two-column grid its component name already
  claimed; it had been rendering a stacked list.

### Fixed

- **A people record opens on the name the people give themselves.** The
  heading rendered the corpus main name, which on a record such as the
  Abahutu is the imposed colonial-era form, and never threaded the exonym
  through — although both fields were already transformed and simply not
  read.
- Ten headings for nine chapters. The colonial-fragmentation view rendered a
  heading whose inline variant landed at the same level as a chapter title,
  and only for a people straddling two or more countries, which is why it
  went unnoticed.
- **Populations are formatted against a locale.** French readers were shown
  `12.2M` and `500K` beside a correctly spaced `10 500 000`. This took two
  passes: localising the digits alone still left the unit glued on with no
  space and a capital K that French does not use for a thousand.
- A research note stopped reaching the reader. The demography source field
  was printed verbatim at the foot of a distribution chapter; on the Abahutu
  record it runs several lines and names Wikipedia twice, which the source
  policy does not accept as a source at all.
- The social render engine solves its scrim against the image beneath it
  rather than cropping the image to a band (#989).

### Notes

- **No Supabase migration.** `v4.7.0` and this release carry the same
  migration set, so the deploy's schema job has nothing to apply.
- **This release does not switch the site to English.** `SITE_LOCALE_MODE` is
  untouched and publication still fails closed to French.
- Three surfaces change appearance without having been reworked: the family
  record, whose stat card was extracted; the names surface; and everything
  consuming the shared fiche primitives. Their suites are green. None was
  reviewed rendered.

## [4.7.0] - 2026-09-12

### Added

- **The fiche template is reworked end to end, and the two most consulted record
  classes now lead with what the reader came for.** A country record opens with
  its peoples after a counted summary (ETNI-1890, #984), and a people record
  opens with a scoped summary and its geographic distribution, which moves from
  the thirteenth screen to the second (ETNI-1891, #987). The distribution chart
  stops rendering nothing: a share is derived from the declared populations when
  a row states no percentage and is marked as derived, while a row that declares
  its own share keeps it untouched. Where a declared total and the sum of its
  rows disagree, the record states the disagreement in the reader's terms rather
  than silently preferring either figure. Underneath both sit two new
  primitives, a disclosure tile that states a fact before it is opened
  (ETNI-1887, #979) and a counted summary panel (ETNI-1888, #983), with chapters
  separated by a single spacing token and no other value (ETNI-1886, #982).
- A wallpaper library publishing the scale ladder, served through the image
  optimizer and offered as a direct download (#973).
- The about page now opens with what the atlas sets out to change (#972).
- Search analytics reporting what a query returned and where it led (#958).
- The social render engine, its tooling and the publication chain are versioned
  in this repository rather than living only in the private workspace (#976).
- A CI gate refusing absolute local filesystem paths in a public repository, and
  mirroring the social gabarit specification (#969).

### Changed

- **Reader-facing copy no longer says "fiche" or "corpus".** The workshop's own
  vocabulary was reaching visitors; the site now speaks the register the social
  cards use (#974).
- Corpus editorial work across forty records. The Senegal etymology gains its
  endogenous half, and the country etymologies and the sanankuya pact are
  sourced (`SEN`, `BEN`, `BWA`, `LSO`, `MWI`, `NER`, `TCD`; #960, #962, #963).
  The word "zombie" and the Mami Wata etymology are anchored on the records that
  can carry them (`FLG_CREOLE`, `PPL_AYISYEN`, `PPL_DUALA`, `PPL_SAWA`,
  `PPL_BAKWERI`; #966, #967, #968). Twelve patronymic records gain sourced
  content (`PAT_BAGAYOKO`, `PAT_CAMARA`, `PAT_COULIBALY`, `PAT_DIABATE`,
  `PAT_DIARRA`, `PAT_DOUMBIA`, `PAT_FOFANA`, `PAT_KEITA`, `PAT_SANGARE`,
  `PAT_SIDIBE`, `PAT_SOW`, `PAT_TRAORE`). Nineteen English translation records
  accompany them; publication still fails closed to French, so they stay silent.
- The two production skills moved out of the public repository (#970).
- The Plausible collector is routed under a BIG EMOTION hostname as well (#959).

### Fixed

- **Campaign tagging survives a deep-link redirect.** A legacy address that
  resolved to a record was dropping the reader's whole query string; only the
  identifier the target now states in its path is spent, and everything else
  rides along (#961).
- The two Bassa ethnonyms are sourced rather than attributed to an invented
  missionary (`PPL_BASSA`, `PPL_BASSA_CAM`; #964).
- The social render engine inspects every printed field at its third gate rather
  than only the last, and stamps video proofs with the narration plate flushed
  left (#977, #980).

### Notes

- **This release does not switch the site to English.** `SITE_LOCALE_MODE` is
  untouched and still fails closed to French. The English translation records
  shipped here are content readiness, not publication.
- No Supabase migration is introduced. Both `v4.6.0` and this release carry the
  same 87 migration files, so the deploy's `migrate` job has nothing to apply.

## [4.6.0] - 2026-09-07

### Added

- **The whole product is now bilingual English/French — and publication still
  fails closed to French.** This is the release's centre of gravity: forty-odd
  changes moved every reader-facing surface off hardcoded French and onto a
  locale-keyed spine. `Language = "en" | "fr"` derives from `LOCALES`, English
  URLs carry English slugs that the middleware rewrites onto the French route
  folders (DEC-049), so a route rename is two slug entries and never a second
  folder tree, and the resolved locale reaches the root layout as the `x-locale`
  request header so `<html lang>` tells the truth. Four translation classes are
  declared and enforced (ETNI-1827, #878); the bilingual foundation landed with
  English by default behind the mode switch (ETNI-1832, ETNI-1824, ETNI-1833,
  #883); the shared reader chrome (#912), fiche surfaces, atlas directories,
  public editorial pages, interactive surfaces and editorial content banks were
  localized in waves, then the remaining surfaces closed out (ETNI-1855).
  **Shipping this version does not switch the site to English.**
  `SITE_LOCALE_MODE` is absent by default and missing or invalid configuration
  means `fr-only`, so unfinished English stays silent until the mode is set
  deliberately (#893).
- **Translation parity is a CI-blocking gate, symmetric in both directions.**
  Content added or changed in either language must carry its counterpart or an
  explicit deferral with a reason; French without English fails exactly as
  English without French does, and a source field edited after its translation
  was produced is reported as drifted rather than accepted (ETNI-1829, REQ-145).
  Corpus translations never edit the French fiche — they are records under
  `dataset/translations/<lang>/` with their own provenance, produced by one
  command (ETNI-1826, ETNI-1830, #908). One bilingual glossary carries its own
  gate (ETNI-1828, #879), and the English content banks — Saviez-vous (#887),
  games, doctrine and email (#890), glossary and legal pages (#889), the Nommer
  chapters (#888) — all record machine provenance rather than passing
  themselves off as authored (ETNI-1856).
- **Dossiers become a navigable surface instead of a flat list.** One dossier
  template and the Réalités vertical (#891), thematic navigation with shared
  fiche links, the shared Congo history dossiers (#896), and a filing under six
  domain rubrics built to scale (#943) — now on one row, one reading each
  (#946). Every reading but the anecdotes is frozen (#919).
- **A fiche no longer ends in a dead end.** The « Poursuivre » chapter closes
  each fiche with somewhere to go (#934), associated peoples are navigable from
  the people fiche (ETNI-1879, #942), and the name fiche names the allied names
  and bearers it already held but never surfaced (#877).
- **Search gains a name pivot panel** — labelled naming system, clickable
  countries and peoples, scrollable sources (ETNI-1859, #881) — and per-locale
  English search is complete (ETNI-1857, #886).
- **Every fiche is named in its own head.** Fiche metadata, structured data
  declarations and interaction recording landed together (#930), alongside
  locale alternates and an indexing policy (ETNI-1825, #909) and source
  standing plus indexability on names (ETNI-1863, #882).
- **Mercator stops serving one fixed session.** The round bank widened to the
  latitudes where the projection actually lies (#948), the Africa/elsewhere
  parallel became the rule of every round (#949), the bank widened again
  (#945), and the home's globe mounts unpinned at the size it hides (#895).
- **The atlas menu is curated to six decodable entry points** (#927), and the
  three axes have an address again, with the footer carrying their names
  (#947).
- **Quiz generation is locale-aware** and produces English rounds (#940).

### Changed

- **AFRIK corpus — the DRC pass.** National language dossiers landed in three
  waves (#935, #937, #938), followed by the first history wave (#931), scoped
  culture fields (#933), a conservative reading of name origins (#926) and a
  source cleanup (#925). The country's name is now Democratic Republic of the
  Congo throughout (#944).
- **The corpus got its historical depth back** (REQ-148, REQ-149, #920).
  `content.kingdoms[]` entries carry `entryType` and machine time bounds where
  the corpus can state them, while `period` stays the reader-facing label and is
  never derived from those bounds. Two gates hold the shape and refuse the
  asymmetry where a country dates its colonial administrations but leaves its
  precolonial polities undated.
- **Near-duplicate people identifiers were adjudicated** rather than left to
  collide (ETNI-1834, #880).
- **The site dictionary is split into per-surface copy modules** (ETNI-1855) —
  a refactor that made the bilingual work reviewable one surface at a time.
- **Tooling**: the curator skill is unified and gains a country-enrichment mode
  (#897), and an audience-driven content pipeline joins the skill set (#929).

### Fixed

- **Madagascar's missing ethnic split — and the gate that never saw it** (#894).
  The per-country `percentageInCountry` check was passing on a fiche that had no
  split to check.
- **The Tetela language code was wrong** and is corrected (#928).
- **The quiz bank is swept on every data sync, production included** (#884) —
  it previously drifted from the corpus it is generated against.
- **Unfinished English is kept behind a publication gate** (#893), and recette's
  copy is preserved through the dictionary split (ETNI-1855).
- **Compare terminology is aligned with the glossary** rather than inventing its
  own words.

## [4.5.0] - 2026-09-05

### Added

- **The footer's follow row is fully live.** Instagram, TikTok and YouTube now
  open the site's real accounts, linked the same way LinkedIn already was —
  off-site, so a reader doesn't lose their place in the corpus. Hand-drawn
  TikTok and YouTube marks match the existing glyph set, since `lucide-react`
  ships no brand icons (#868). Facebook followed once its own page went live;
  with five networks now live the row wraps a fifth mark past three, so it is
  capped to three marks' width per row, each centred on its own axis (#874).

### Changed

- **"Doctrine éditoriale" moves onto À propos.** It duplicated a
  project-description page one column over under "Le projet"; it now sits
  inline on the À propos overview, next to the project description it
  actually qualifies (#874).
- **AFRIK corpus — 17 patronym fiches added or re-sourced.** Diaby, Doucouré,
  Kollo, Lohourignon and Nkala are new sourced dossiers; Sangaré's unsourced
  placeholder is replaced with Mandé/Wassoulou onomastics research and its
  sanankuya alliances made bidirectional with Sidibé, Bagayoko and Sow. Eleven
  more join them: Bailly, Gnahoré, Bikadal, Koum, Motassi, Guédé, Demba,
  Katende, Lumbala, Lutula and Nono. Every claim carries a tiered source; no
  living individual is listed as a bearer (DEC-040) (#871).
- **AFRIK corpus — sourced enrichment for ten low-scroll-depth fiches.**
  PAT_ADEBAYO, PAT_BALOGUN, PAT_AGBO, GHA, PPL_BASSA, PPL_BASSA_CAM, PPL_NGALA,
  PPL_NZEBI, PPL_NZEMA and PPL_YORUBA were flagged by Plausible analytics for
  sub-100% scroll depth; each was run through the afrik-curator workflow.
  Real defects surfaced beyond the original premise: an invalid
  `needs_review` source tier on several fiches (not a valid
  official/referenced/unverified value), PPL_NGALA's ISO 639-3 code corrected
  from `lol` (Mongo) to `bxg` (Bangala), PPL_BASSA's population figure updated
  against the 2022 LISGIS census, and GHA's corrupted `ethnicities` array
  repaired and re-sourced from Ghana Statistical Service 2021, SIL Ethnologue
  and UN DESA (#870).

## [4.4.0] - 2026-09-05

### Added

- **The contact form reaches a mailbox that exists.** `contact@ethniafrica.com` could
  not receive anything: the domain carried no MX record, and the implicit-MX fallback
  landed on the apex A record where port 25 was closed. The form could not send either
  — it went through Resend, which refuses to send from a domain it has not verified,
  and nothing had been verified. Both ends are now real: the domain belongs to the
  Microsoft 365 tenant that already serves big-emotion.com, its MX answers, and
  `contact@ethniafrica.com` exists as a shared mailbox.

### Changed

- **Transactional mail goes through Microsoft Graph rather than Resend.** Keeping
  Resend for outbound beside a Microsoft mailbox for inbound would have meant two
  providers, two sets of DNS authentication records — a `send.` subdomain carrying
  Resend's SPF and DKIM beside Microsoft's `selector1`/`selector2` — and two
  independent ways for deliverability to break quietly. Graph reuses the tenant app
  that already sends for the agency site and the B2B portal, so one set of server
  secrets covers three sites and the domain authenticates once. A reader's address now
  travels as `replyTo`, so an answer reaches the person who wrote rather than the
  atlas (#861).

## [4.3.1] - 2026-09-04

### Fixed

- **The Plausible tracker was blocked outright by the Content-Security-Policy.**
  `script-src` carried no exception for any Plausible origin — not even
  `plausible.io` — so the tracker script never loaded on either hosting option.
  Confirmed live after the v4.3.0 deploy: the script loaded fine same-origin and
  via curl, but was blocked specifically when `ethniafrica.com` tried to load it
  cross-origin from `stats.ethniafrica.com`. `connect-src` also hardcoded
  `plausible.io`, which the self-hosted collector never uses. Both directives now
  derive the actual configured origin from `NEXT_PUBLIC_PLAUSIBLE_CUSTOM_DOMAIN`,
  the same way the script tag itself already did.

## [4.3.0] - 2026-09-04

### Added

- **Self-hosted Plausible Analytics.** New `infra/plausible/` compose stack (Community
  Edition v3.2.1, vendored from `plausible/hosting`) running on the production VPS at
  `stats.ethniafrica.com`, alongside the app's existing consent banner and
  `PlausibleScript` integration — cookie-less, GDPR-compliant visitor and pageview
  analytics for the production site. See `docs/runbooks/plausible-self-hosted.md`.

### Fixed

- **The Plausible tracking script was being injected twice.** `ConsentEnforcer`
  (providers.tsx) and `PlausibleScript` both rendered the script whenever analytics
  consent was granted, which would have double-counted every pageview once analytics
  went live in production. `PlausibleScript` now owns the responsibility exclusively.

## [4.2.3] - 2026-09-03

### Fixed

- **The migration gate counts the migrations the CLI actually lists.** The 4.2.2
  deploy reached production, planned exactly the right twenty migrations — `062`
  through `081`, matching the measured ledger — and was refused because the gate
  counted none of them: it grepped for a line beginning with three digits, and
  `supabase db push` prefixes each entry with a bullet. That pattern had never
  matched this output, so the count was zero on every release and the accompanying
  refusal of a plan wider than the measurement could never have fired either. The
  parse moves into a script with the real production output kept verbatim as a
  fixture, because a gate whose parser can be silently wrong is not a gate (#846).

## [4.2.2] - 2026-09-03

### Fixed

- **Migrations run against the database container rather than the pooler, and the
  deploy holds no connection string at all.** Five production deploys failed in one
  afternoon, and each time a stored URL and the machine disagreed about something
  different: the retired hosted project, then a port that is not published, then TLS
  the server does not offer, then a missing Supavisor tenant, then a password the
  pooler no longer held. Host port 5432 on the VPS is Supavisor, not Postgres — a
  pooler a migration does not need, since `db push` opens one connection, runs DDL and
  leaves. It wants a tenant identifier in the username, and authenticates with a copy
  of the password seeded at its first boot that `--force-recreate` does not refresh.
  The tunnel now forwards to the `supabase-db` container, whose address is resolved at
  tunnel time because Docker assigns it, and the job reads `POSTGRES_PASSWORD` from the
  stack's own `.env` — which cannot be wrong about the stack it configures — instead of
  a secret that can drift from it (#842).

## [4.2.1] - 2026-09-03

### Fixed

- **The migrate job connects to a database that offers no TLS.** 4.2.0 proved the
  SSH tunnel — the URL guard passed, the forward came up, `db push` reached
  `host=localhost` — and then died on `tls error (The server does not support SSL
connections)`: the Supabase CLI asks for TLS and the self-hosted Postgres does not
  offer it. `sslmode=disable` is appended by the job rather than asked for in the
  secret, so there is no manual step to forget, and a URL stating an `sslmode` of its
  own is left alone. Disabling it is right rather than expedient — the bytes are
  already inside SSH and the far end is the VPS loopback (#838).
- **The plan gate no longer passes having reached no database.** The 4.2.0 dry run hit
  that same TLS error and the step still went green, reporting `planned=0 measured=20`:
  the pipe into `tee` loses the exit code of `db push`, `grep -c … || true` turns no
  match into `0`, and `0` is never greater than the measurement. Three things wrong
  together, each reasonable alone. The step now sets `pipefail` and refuses a plan of
  zero — it only runs when migrations are pending, so planning none of them is not a
  quiet success. A gate that can only catch a plan that is too wide cannot catch one
  that never happened (#838).

## [4.2.0] - 2026-09-03

Editorial work the corpus had already done and the reader never saw, and the two
reasons the 4.1.1 release reached its Release page without reaching production.

### Added

- **The classification the corpus declares is now published.** `classification_status`
  was NULL on 795 of 800 peoples and on all 24 language families, while the fiches
  declared a status for 479 of them — 265 `contested`, 195 `colonial-legacy`, 18
  `reconstructive`, 1 `consensual`. The loader was not at fault: `enforce_assertion_required`
  (AR3) refuses an `UPDATE` to that column unless a row in `assertions` already covers
  the field path, and the loader answered by never writing the column at all, which
  after the first load means always — honouring the rule and losing the claim. It now
  writes the assertion first, the way the trigger's own `HINT` asks. Nothing is
  fabricated: every fiche declaring `contested` or `colonial-legacy` already carries at
  least two sources, which `checkEditorialRules` gates (#834).

### Fixed

- **The deploy can reach the production database.** 4.1.1 measured production's ledger
  and then failed to apply to it: the two production secrets described different
  machines — the PostgREST URL the self-hosted stack, the database URL the retired
  hosted project — and the self-hosted Postgres port is not published anyway (measured:
  443 open, 5432 and 6543 filtered). The `migrate` job now forwards the port over SSH
  and `db push` runs on the runner against the loopback, so the database stays off the
  internet. The job refuses a URL that does not name `localhost`, since the tunnel is
  the only path and a URL naming the host would silently reproduce the failure (#835).
- **A 0.6% editorial tail no longer fails the corpus load like a total outage.** The
  recette sync had failed 17 runs out of 17, which reads as "the sync does not work" —
  it worked: 52 defective records out of ~9 200, because `hasErrors()` ORed every
  stage's errors together. A red that never changes stops being read, which is how the
  real signal was lost. Structural stages still fail the load outright; editorial
  defects are counted against a **descending** ratchet measured at today's 52, so the
  tail may shrink freely and can never grow back unnoticed. The 52 are two causes, not
  52 problems: 51 appellation assertions citing no explicitly tiered source, and one
  statement timeout on `PPL_KEREWE ↔ TZA` (#833).

### Changed

- The corpus load reads fiches and relations concurrently instead of one at a time,
  which is what made it take 76 minutes (#833).

## [4.1.1] - 2026-09-03

The accessibility and routing defects the newly armed end-to-end suite found, and
the release mechanics that let a deploy measure production's schema instead of
trusting a hand-kept ledger. No change to the corpus.

### Fixed

- **A canonical deep link answers `308` instead of redirecting from the client.**
  `/fr/atlas/pays?country=COM` answered `200` and then redirected in the browser:
  only the page component handled the current address, behind a `loading.tsx`, so
  the shell streamed a `200` before `permanentRedirect` ran. The reader still
  landed on the fiche, but a crawler spent its visit on the directory and the
  rendered document carried a nonce the first response never authorised. Answered
  in the middleware now (#823).
- **The fiche globe marks the country it flew to.** Since the list picker replaced
  the pinned markers, choosing a country moved the camera and left nothing on the
  stage — the panel named Tanzanie while the globe pointed at nothing, which is the
  opposite of what the atlas charter §5 asks (#823).
- **A `<Link>` no longer renders inside a `<button>`.** Every migration row is a
  button and `ClassificationBadge` always rendered a link: nested interactive
  controls, serious impact in axe (#823).
- **113 interactive elements below the 44px floor** are resized — the globe toolbar
  pills, the zoom pair, the footprint picker, the chapter rail's « Signaler », and
  the footer, breadcrumb, source list, ISO-code column and family link (WCAG 2.5.8)
  (#823).
- **Two rows reflow at 200% text zoom.** The footer's columns and social marks are
  sized in rem, so an 800px viewport still matched `md` and the row ran 253px past
  the document edge; the migrations event rows spent the same excess on overflow at
  430px (#823).

### Changed

- **Production's schema is measured and applied by the deploy itself, no longer by
  hand.** `check:migration-state` takes `--target=production` and reads production's
  own ledger through `applied_migrations()` (migration `042`) instead of a hand-kept
  runbook. `deploy-production.yml` runs it as a `migrate` job the deploy `needs:`: it
  measures, refuses a `db push` plan wider than that measurement, applies, and
  measures again — so a Release published against a behind schema fails before
  anything reaches the VPS. Credentials resolve through a module that refuses to fall
  back from one environment to the other, because reporting recette's ledger under
  production's name is the failure the gate exists to prevent (#826).
- Both corpus syncs upload the loader's per-fiche error report as an artifact when
  they fail. The loader logs only a path, and a path on a runner is unreadable — that
  is how an apply-phase failure stayed undiagnosed behind a clean preview (#826).
- The docs record that production migrations stopped being manual, and separate
  the two credentials the schema work needs: the PostgREST endpoint reads the ledger,
  only DDL needs the direct Postgres connection (#828).
- **The end-to-end suite now describes the page a reader actually gets.** Consent is
  seeded at config level, so the banner is no longer a `role="dialog"` on the first
  paint of every spec, padding the tap-target sweep with its own controls and
  intercepting pointer events aimed at the page underneath; webkit is installed, so
  the `tablet-720` project stops failing on a browser nobody downloaded. The
  tap-target sweep also stops counting sentences: WCAG 2.5.8's inline exception now
  requires the control to be inline-level _and_ its containing block to hold text the
  control does not, which is why the footer, breadcrumb and source list were fixed at
  source rather than excused (#823).
- **Every worktree is provisioned, and branches off `recette`.** A fresh
  `git worktree add` carries no `node_modules`, no `.env.local` and no
  `core.hooksPath`, and none of the three fails loudly: `vitest`, `tsc` and `eslint`
  resolve upward into the main checkout and pass, including against a dependency the
  worktree never installed, which is how a local green ships a CI red.
  `scripts/setup-worktree.sh` clones `node_modules` with `cp -Rc` — a clonefile on
  APFS — copies the env files and restores husky, wired through a `PostToolUse` hook,
  `.worktreeinclude` and `npm run worktree:setup` so no creation path is missed. It
  also warns when the clone still resolves `origin/HEAD` to `main`, which is what had
  every agent worktree starting behind the integration branch (#830).
- **The pre-merge path stops waiting on audits that gate nothing.** Lighthouse and
  Playwright are in neither branch's protection, yet over the 300 workflow runs of
  2026-09-03 they concluded 32/32 and 27/33 red while adding a p90 of 20.2 min to a
  blocking path of 13.6. Both move to a nightly run against `recette`, the promotion
  into `main`, and `workflow_dispatch`. Nothing that gates a merge is removed or
  weakened. The path gets faster instead: `concurrency` with `cancel-in-progress` on
  the six workflows that lacked it — `recette-data-sync.yml` keeps it `false`, a
  partial corpus load must never be cancelled — the a11y gate sweeping its 367
  stories and 19 live routes four at a time, and the Next.js and Chromium caches
  `ci.yml` already restored (#831).

## [4.1.0] - 2026-09-03

172 commits since `4.0.0`. The corpus grew a whole dimension — names — and the
release also repairs four quality gates that had been reporting success without
measuring anything.

### Added

- **The name dimension.** Patronyme fiches are authored, researched and served:
  the `PAT_*` corpus reaches 780 fiches across every linguistic family, with a
  dedicated route, a public `/api/v2` payload, and the anthroponym queue closed
  at quota for all 54 countries (ETNI-1461, ETNI-1464, REQ-133).
- **The language dimension.** A language fiche per family, a facet service, the
  language axis on the atlas shell, and language as its own search-result kind
  (ETNI-1507, ETNI-1508, REQ-136).
- **One search surface.** Three competing search surfaces consolidate into a
  single canonical SERP with named lens chips, typo tolerance through `pg_trgm`,
  near-miss leads on a zero-result query, and person, name and language as
  first-class result kinds (ETNI-1796, ETNI-1415, REQ-124 → REQ-126, REQ-135).
- **« Nommer »** opens with _Qui a donné ce nom ?_, its founding dossier and a
  glossary; the anecdotes page carries 43 notices drawn from the corpus.
- Reporting without an account, with admin access on an allowlist.
- A contact page, media credits on the people fiche (REQ-128), the corpus
  bibliography as a searchable surface, and historical affiliation on the fiche
  (REQ-127).

### Changed

- **Every source title now names the resource it points at.** `sources.title` is
  globally UNIQUE and every loader upserts on it, so 54 country fiches sharing
  one _UNFPA – World Population Dashboard_ title with 54 different URLs
  collapsed onto a single row — a reader following Angola's citation reached
  another country's dashboard. The same held for 17 fiches sharing
  _Glottolog 5.3_.
- The home opens on what a reader can do and states the corpus census, rather
  than turning a headline reel.
- 37 sources still carrying the retired numeric Tier 1/2 scale move onto the
  three-standing vocabulary, and four validator checks that still asserted that
  scale were translated with them.

### Fixed

- **The AFRIK corpus loads again.** The recette sync had failed repeatedly with
  777 patronymes and 0 inserted while `validateAfrikData` reported no errors on
  the same corpus. `checkSourceIdentity` and `check:afrik-loader` now model what
  the loader enforces, so CI fails on this class instead of the sync discovering
  it.
- **Lighthouse measures again.** It died on a `networkidle0` wait a page
  streaming RSC payloads never satisfies, and `lhci` aborts collection on the
  first URL whose setup throws — so no route after the first was ever evaluated.
  It now checks 19 URLs.
- **The E2E suite can no longer report a success it has not earned.** It skipped
  every step when its Supabase secrets were absent and concluded success; it now
  runs against recette.
- **The Saviez-vous band draws its illustrations.** Half the bank is a drawn
  onomastic plate rather than a photograph and the home rendered nothing for
  those — 33 of 67 facts showed prose beside an empty half.
- The CSP no longer hard-codes production's Supabase host, which silently
  blocked every other deployment's database calls in the browser.

### Removed

- The superseded axis-graph home: 2 600 lines across eighteen modules that
  nothing had imported since the page became `HomeHero` + `DidYouKnow`, with
  twelve of the thirteen `--home-text-*` tokens that had lost their reader.

### Security

- Flag-report quotas and the Supabase request deadline move into configuration
  rather than living as literals a redeploy is needed to change.

## [4.0.0] - 2026-09-01

A major because the public API changed shape, and an infrastructure release
because production left Vercel. 97 commits since `3.0.0`.

### Changed

- **BREAKING — `/api/v2/*` response envelopes are standardised.** Corpus endpoints
  now return the Module #0 envelope: licence, attribution, pagination and typed
  errors, consistently. Every consumer parsing a v2 payload must be updated
  (ETNI-1377).
- **Production is self-hosted on a VPS and deploys only when a
  GitHub Release is published.** Not a push, not a tag. Vercel's automatic
  deployments are off — per-push preview builds from parallel agent sessions
  exhausted the Hobby plan's quota until the rate limit landed on `main` itself.
  The recette preview is now built on demand from the Actions tab.
- The AFRIK corpus sync is chained to the new deploy rather than to a Vercel
  deployment event that will never be emitted again.
- Access-mode labels moved to a nominal register — _L'atlas_, _Les dossiers_,
  _Les jeux_ — and the URL slugs follow (ETNI-1614, ETNI-1615).
- The three axis landing pages were removed; the hubs are reached directly
  (ETNI-1555).

### Added

- Language as a first-class entity: strict model, corpus directory, read service,
  schema, serializer, handler, public detail route and OpenAPI documentation
  (ETNI-1589 → ETNI-1594).
- Names Atlas wave 2 — 10 new sourced dossiers, a name-granularity alliance table,
  declared name variants, clan names harvested from fiche prose, and one strict
  model per naming subtype (ETNI-1454 → ETNI-1460).
- `spellingAliases` on peoples and languages, surfaced through search (DEC-034).
- A search-first home page (ETNI-1404), an About page (ETNI-1407), prefix and
  accent-insensitive search matching (ETNI-1397), and country-fiche and
  language-family prose in the search index (DEC-028).
- Atomic revision publication for moderation (ETNI-70), contributor notification
  on flag resolution (ETNI-73), and self-service API key management (ETNI-81).
- A person entity with a source-or-nothing trigger (ETNI-1382).

### Fixed

- The corpus sync's AFRIK loader never satisfied `assertions.fiche_revision_id`.
- `next-mdx-remote` is bundled through react-server aliasing, which was making the
  doctrine detail route 500 in a built server (ETNI-1622).
- Language speaker relations were not populated (ETNI-1646).
- Stale eleven-game references corrected across source, tests and the charter
  (ETNI-1620).

### Security

- The one-time secret audit of the public git history that `ci.yml`'s `--no-git`
  comment had promised was finally run. Production credentials are clean; the
  recette service-role key and Postgres password are in the history and are being
  rotated. See `docs/runbooks/secret-exposure-audit-2026-09.md`.

## [3.0.0] - 2026-08-31

The release that turns the atlas from a set of directories into a place you can
read. 510 commits since `2.1.0`: three navigation axes replace the flat module
grid, every fiche is rebuilt on a globe and a parchment, the games hub is cut to
what it can actually defend, and the source-tier vocabulary is unified across
code, database, API and interface.

### Breaking

- **One source-tier vocabulary.** `primary` / `secondary` / `tertiary` are gone
  from the database, the API payloads and the interface. The scale is now
  `official` / `referenced` / `unverified`, with authority (`tier`) and
  provenance (`source_kind`) kept as separate axes — AI-generated text is
  `unverified` + `ai_generated`, not a tier of its own. The doctrine flipped
  with it: nothing is forbidden, everything is labelled. Excluding oral,
  community and amateur knowledge would itself have been a colonial filter, so a
  weak source is published with its provenance visible rather than suppressed.
  Migration `041` rewrites existing rows. Consumers reading `tier` must update.
- **The production corpus sync now targets the production database.** It
  previously fired on a successful production deploy and wrote into the recette
  project, then POSTed cache revalidation to a site it had never written to. The
  production project is now configuration with no default, and a sync that would
  land on recette is refused outright.

### Added

- **Three entry points instead of a module grid.** _Explorer_, _Comprendre_ and
  _Jouer_ replace the flat navigation; every module is nested under the hub that
  leads to it, and the breadcrumb is derived from the route and mounted once in
  the shell.
- **Faceted hubs** for countries, peoples and families — one shared map across
  the three facets, database-side filtering, numbered pagination with a page-size
  choice, and a loop closed between the map and the list.
- **The fiches, rebuilt.** One globe and one parchment per fiche: a night band
  carrying the globe, a server-rendered parchment dossier below it, a sticky
  reading rail with a chapter summary, a title band, and a facts panel posed on
  the globe rather than glued to its edge. The globe turns, flattens to Mercator,
  flies to a subject and opens all 54 countries without leaving the page.
- **A closed markup grammar for fiche prose**, wired into all three fiches — never
  heuristic, so a reconstructed form or an em-dash aside cannot corrupt a clean
  fiche.
- **A ranked search.** Relevance is computed in Postgres over weighted AFRIK
  tsvectors through a dedicated RPC: exact matches first, confidence modulating
  without ordering, and a relation usable as a search of its own.
- **An entity comparator** — orchestrator, header with an explicit no-verdict
  rule, sticky bar, entity picker, share bar, and a generated Open Graph card.
- **The names atlas** (`/fr/noms`): name records with their own strict model and
  parser, a surname connection rule, a section on the people fiche, and
  `GET /v2/names`.
- **Colonisation and resistance** (`/fr/regards/colonisation-et-resistances`):
  imposed names, border crossings, an event chronology, a gaze-event narrative,
  and the colonial event types behind them.
- **Migrations as an interactive atlas** — path layer, time scrubber and detail
  sheet, with failure, empty and filtered states told apart.
- **Relations**: an ego-network graph, derived linguistic proximity, a per-people
  links page and `/v2/relations`.
- **A quiz built on what the corpus records** — seven templates that ask what the
  atlas is actually about, sessions scoped to a country or a language family and
  ordered from familiar ground outwards, a round that names its subject before
  asking, a shareable score card, and a bank-integrity gate in CI.
- **A Mercator game** measured off the committed outlines, asking by estimate
  rather than by coin flip.
- **Reader reporting without an account** — a one-question form, a general
  report that names no entity, the control on the reading rail, and an HMAC
  proof-of-work anti-bot challenge replacing Turnstile.
- **Anecdotes** — 24 sourced facts under _Comprendre_, read one at a time, with a
  picture and a way to answer back.
- **A type scale and an actions charter**: one fluid scale with nine roles, four
  shapes for a single action, the shadcn primitives moved onto the scale, and the
  header, footer and legal template brought onto it.
- **`sitemap.xml`, a generated `robots.txt` and `/fr/plan-du-site`.**
- **API versioning headers and a deprecation policy** (ETNI-77).
- Every wait now spends itself on a _Saviez-vous_ fact rather than a spinner.

### Changed

- The home opens on the reader's question in one sentence, over a textured globe,
  with three corpus-reading slices below and seed chips drawn from the corpus.
- The _Jouer_ hub is cut from eleven games to two it can defend, each filed onto
  the corpus entity it questions.
- Editorial readiness is separated from data availability — a module is
  advertised only when its data is live.
- Language-family counts, family branches and country distribution are computed
  from stored rows instead of embedded legacy values.
- A headcount is dated by its own census rather than by the atlas's reference
  year.
- 492 fiches can now state their own name; every country fiche carries a summary
  chapeau.
- Rate limiting is aligned with the canonical `api_keys` tiers.
- An unapplied Supabase migration is now impossible to miss.

### Fixed

- Structurally-expected empty fields are marked as missing rather than silently
  omitted.
- Canonical publication and audit dates render in UTC instead of slipping to the
  previous day west of Greenwich.
- The atlas ships a single globe engine; the point cloud is deleted.
- Accessibility gates for axe, keyboard, zoom and colour-blindness now cover the
  atlas, the comparator and the quiz.

## [2.1.0] - 2026-08-04

### Added

- Public flag reporting and moderation surfaces, including API endpoints, a
  unified submission form, the public moderation queue and Turnstile anti-spam
  protection (ETNI-58, ETNI-61, ETNI-62, ETNI-63).
- Contributor profile management with atomic account erasure and anonymized
  attribution for retained moderation records (ETNI-57).
- Pinned fiche version banners, frozen-doctrine links and pinned doctrine
  resolution for stable historical citations (ETNI-50, ETNI-53).
- Accessible citation components and formatting contracts for transparent
  source attribution (ETNI-48).
- OpenAPI 3.1 documentation with complete endpoint schemas and reusable error
  responses.
- A compact branded footer, legal pages and the territorial mosaic treatment
  for the Big Emotion identity.
- An AFRIK source-tier audit gate for validating people profiles before Prismic
  migration (ETNI-403).

### Changed

- Production deployments now synchronize AFRIK data after a successful deploy
  using the supported Node.js 22 runtime.
- Country and people indexes now paginate their Supabase reads, while country
  sorting and search use canonical French common names (ETNI-395, ETNI-397).
- Language-family people lists are derived from canonical relations instead of
  legacy embedded values (ETNI-394).
- Supabase migration numbering was normalized to preserve a single ordered
  sequence.

### Fixed

- Restored and hardened direct navigation hydration across public routes.
- Canonical publication and audit dates now render in UTC instead of shifting
  to the previous day in negative-offset time zones.
- External diaspora relations are skipped during AFRIK synchronization, and
  staging synchronization now includes target guards and drift verification
  (ETNI-396).
- Citation previews meet contrast requirements and accept relative fiche URLs
  (ETNI-48).
- Responsive titles retain a safe gradient fallback, and the Big Emotion logo
  renders its complete letterforms.

## [2.0.0] - 2026-07-21

First release since `v1.2.0` (2025-11-14). It covers the full V1 → V2 rewrite:
the public API, the data model, and the frontend were all replaced.

### Removed

- **BREAKING — public REST API v1 is gone.** `src/app/api/v1/**` was deleted;
  `/api/v2/*` is the only supported surface. Clients on v1 must migrate.
- **BREAKING — V1 data model removed.** The `regions`, `countries` (v1),
  `ethnic_groups`, `ethnic_group_*`, `languages` (v1) and `sources` tables were
  dropped in favour of the AFRIK schema (`afrik_language_families`,
  `afrik_languages`, `afrik_peoples`, `afrik_countries`,
  `afrik_people_countries`). Migration `007_remove_v1_add_v2_contribution_types.sql`.
- **BREAKING — legacy admin authentication removed.** The
  `ADMIN_USERNAME`/`ADMIN_PASSWORD` cookie gate and `src/proxy.ts` are gone,
  replaced by Supabase Auth with role-based access control.
- **BREAKING — locales `en`, `es` and `pt` dropped.** The interface is
  French-only; non-`fr` locale segments now 308-redirect to `/fr`.
- All client and HTTP cache layers removed in favour of ISR plus `pg_notify`
  invalidation.

### Added

- **AFRIK data pipeline** — source of truth moved from CSV/TXT to strict-model
  JSON under `dataset/source/afrik/`, loaded into Supabase. The corpus now holds
  789 peoples fiches, 24 linguistic families and 54 country fiches.
- **API v2** — layered route/handler/service architecture for
  `language-families`, `peoples`, `countries` and `search`, with an OpenAPI spec,
  Swagger docs at `/docs/api`, API-key authentication (PBKDF2-SHA256 with
  IP binding), Upstash Redis rate limiting, and a spec-diff gate for breaking
  changes.
- **Module #0 transparency fabric** — `sources`, `assertions`,
  `confidence_scores`, `flags`, `revisions`, `editorial_doctrine`, `user_roles`
  and `audit_log` tables, all RLS-enabled.
- **Per-assertion revision history** — `fiche_revisions` with typed FKs,
  append-only triggers, pinned-version URLs and ISR semantics, a paginated
  `/v2/feed/revisions` endpoint, and the `RevisionDrawer` UI (ETNI-45, ETNI-46,
  ETNI-51, ETNI-207).
- **Public flag system** — full DDL, state machine and public slugs, surfaced at
  `/fr/signalements/[slug]` (ETNI-54).
- **Full-text search** — Postgres FTS `search_vector` columns with GIN indexes,
  a `/v2/search` endpoint with confidence boosting, and a dedicated
  `/fr/recherche` page with filters and auto-suggest (ETNI-38).
- **Contributor accounts** — registration, login, COPPA/GDPR-K age gate, email
  gate and profile upsert (ETNI-55, ETNI-56).
- **Redesigned country and people pages** — the "Carte vivante" variant, plus
  `PeopleDetailViewV2` and its eight section components, related-entity
  navigation, breadcrumbs and keyboard shortcuts (ETNI-34, ETNI-36, ETNI-42).
- **Privacy and observability** — cookie-less Plausible analytics and Sentry,
  both gated on a WCAG 2.1 AA consent banner; PII scrubbing; EU data residency
  enforced at runtime; French privacy policy at `/fr/confidentialite`.
- **Data-integrity tooling** — FR26–FR31 validation checks, FR32 drift
  detection, a source-URL health job feeding confidence recomputation
  (ETNI-177), and the `afrik-curator` editorial skill.
- **Quality gates** — Storybook 8.x design system, axe-core accessibility CI,
  Playwright e2e scaffolding, and Lighthouse mobile CI.

### Changed

- Security headers hardened: CSP now uses a per-request nonce instead of
  `unsafe-inline` for `script-src`, and `style-src unsafe-inline` was removed.
- Server-side `console.*` calls replaced by the structured logger across API
  routes, lib files and the AFRIK loader; enforced by an ESLint `no-console` rule.
- Branding extracted into a `brand.ts` module to make the product name
  configurable.
- Demographic data realigned to authoritative sources across 30 countries; ZAF
  split into four StatsSA Census 2022 buckets. FR28 tolerance documented in
  `docs/adr/0001-fr28-demographic-tolerance.md`.
- Wikipedia citations swept from AFRIK fiches per the Tier policy — Wikipedia is
  a discovery meta-source, never a citable one.

### Fixed

- 24 WCAG violations caught by the axe-core gate, plus AA contrast on
  `ClassificationBadge`, `SourceChainSheet`, `DoctrineLinkCard` and the
  contested/reconstructive badges.
- Corrected `languageFamilyId` mismatches and relocated the affected fiches:
  `PPL_HADZA` and `PPL_SANDAWE` → `FLG_KHOISAN`, `PPL_YUNGUR` → `FLG_NIGERCONGO`,
  `PPL_ATTIE` → `FLG_BENOUECONGO`, `PPL_DORZE` and `PPL_GAMO` → `FLG_OMOTIQUE`,
  `PPL_BIDYOGO` → `FLG_ATLANTIQUE`, `PPL_AMERICO_LIBERIANS` → `FLG_CREOLE`.
- Removed 114 duplicate `PPL_*` files (101 in `FLG_NIGERCONGO`, 13 merged macro
  fiches) and the cross-family duplicates for Gedeo, Koorete, Wolayta, Sheko and
  Lobi.
- Deleted the `PPL_KHOZA_FAUXEX` and `PPL_TOKELAU_FAUXEX` sentinel test fiches
  and the extinct-peoples fiches with zero population.
- `audit_log` now records `actor_id` from `auth.uid()`; RLS restricts
  `audit_log` to admins and `api_keys` to their owners.
- Duplicate migration prefixes (`008_`, `015_`) resolved.
- Endonym now takes primacy over exonym in the country page names row.

[Unreleased]: https://github.com/big-emotion/ethniafrica/compare/v5.13.0...HEAD
[5.13.0]: https://github.com/big-emotion/ethniafrica/compare/v5.12.1...v5.13.0
[5.12.1]: https://github.com/big-emotion/ethniafrica/compare/v5.12.0...v5.12.1
[5.12.0]: https://github.com/big-emotion/ethniafrica/compare/v5.11.0...v5.12.0
[5.11.0]: https://github.com/big-emotion/ethniafrica/compare/v5.10.0...v5.11.0
[5.10.0]: https://github.com/big-emotion/ethniafrica/compare/v5.9.0...v5.10.0
[5.9.0]: https://github.com/big-emotion/ethniafrica/compare/v5.8.0...v5.9.0
[5.8.0]: https://github.com/big-emotion/ethniafrica/compare/v5.7.1...v5.8.0
[5.7.1]: https://github.com/big-emotion/ethniafrica/compare/v5.7.0...v5.7.1
[5.7.0]: https://github.com/big-emotion/ethniafrica/compare/v5.6.0...v5.7.0
[5.6.0]: https://github.com/big-emotion/ethniafrica/compare/v5.5.0...v5.6.0
[5.5.0]: https://github.com/big-emotion/ethniafrica/compare/v5.4.0...v5.5.0
[5.4.0]: https://github.com/big-emotion/ethniafrica/compare/v5.3.0...v5.4.0
[5.3.0]: https://github.com/big-emotion/ethniafrica/compare/v5.2.0...v5.3.0
[5.2.0]: https://github.com/big-emotion/ethniafrica/compare/v5.1.0...v5.2.0
[5.1.0]: https://github.com/big-emotion/ethniafrica/compare/v5.0.1...v5.1.0
[5.0.1]: https://github.com/big-emotion/ethniafrica/compare/v5.0.0...v5.0.1
[5.0.0]: https://github.com/big-emotion/ethniafrica/compare/v4.23.0...v5.0.0
[4.23.0]: https://github.com/big-emotion/ethniafrica/compare/v4.22.0...v4.23.0
[4.22.0]: https://github.com/big-emotion/ethniafrica/compare/v4.21.0...v4.22.0
[4.21.0]: https://github.com/big-emotion/ethniafrica/compare/v4.20.0...v4.21.0
[4.20.0]: https://github.com/big-emotion/ethniafrica/compare/v4.19.0...v4.20.0
[4.19.0]: https://github.com/big-emotion/ethniafrica/compare/v4.18.0...v4.19.0
[4.18.0]: https://github.com/big-emotion/ethniafrica/compare/v4.17.0...v4.18.0
[4.17.0]: https://github.com/big-emotion/ethniafrica/compare/v4.16.0...v4.17.0
[4.16.0]: https://github.com/big-emotion/ethniafrica/compare/v4.15.0...v4.16.0
[4.15.0]: https://github.com/big-emotion/ethniafrica/compare/v4.14.0...v4.15.0
[4.14.0]: https://github.com/big-emotion/ethniafrica/compare/v4.13.0...v4.14.0
[4.13.0]: https://github.com/big-emotion/ethniafrica/compare/v4.12.0...v4.13.0
[4.12.0]: https://github.com/big-emotion/ethniafrica/compare/v4.11.0...v4.12.0
[4.11.0]: https://github.com/big-emotion/ethniafrica/compare/v4.10.0...v4.11.0
[4.10.0]: https://github.com/big-emotion/ethniafrica/compare/v4.9.0...v4.10.0
[4.9.0]: https://github.com/big-emotion/ethniafrica/compare/v4.8.0...v4.9.0
[4.8.0]: https://github.com/big-emotion/ethniafrica/compare/v4.7.0...v4.8.0
[4.7.0]: https://github.com/big-emotion/ethniafrica/compare/v4.6.0...v4.7.0
[4.6.0]: https://github.com/big-emotion/ethniafrica/compare/v4.5.0...v4.6.0
[4.5.0]: https://github.com/big-emotion/ethniafrica/compare/v4.4.0...v4.5.0
[4.4.0]: https://github.com/big-emotion/ethniafrica/compare/v4.3.1...v4.4.0
[4.3.1]: https://github.com/big-emotion/ethniafrica/compare/v4.3.0...v4.3.1
[4.3.0]: https://github.com/big-emotion/ethniafrica/compare/v4.2.3...v4.3.0
[4.2.3]: https://github.com/big-emotion/ethniafrica/compare/v4.2.2...v4.2.3
[4.2.2]: https://github.com/big-emotion/ethniafrica/compare/v4.2.1...v4.2.2
[4.2.1]: https://github.com/big-emotion/ethniafrica/compare/v4.2.0...v4.2.1
[4.2.0]: https://github.com/big-emotion/ethniafrica/compare/v4.1.1...v4.2.0
[4.1.1]: https://github.com/big-emotion/ethniafrica/compare/v4.1.0...v4.1.1
[4.1.0]: https://github.com/big-emotion/ethniafrica/compare/v4.0.0...v4.1.0
[4.0.0]: https://github.com/big-emotion/ethniafrica/compare/v3.0.0...v4.0.0
[3.0.0]: https://github.com/big-emotion/ethniafrica/compare/v2.1.0...v3.0.0
[2.1.0]: https://github.com/big-emotion/ethniafrica/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/big-emotion/ethniafrica/compare/v1.2.0...v2.0.0
