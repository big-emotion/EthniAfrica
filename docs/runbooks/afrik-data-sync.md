# Runbook — AFRIK corpus synchronization

Loads the canonical AFRIK JSON fiches from `dataset/source/afrik/` into Supabase. The fiches in
git are the editorial source of truth; the database is a projection of them.

This runbook covers **data**. The schema those tables live in is a separate concern with its
own two-step rule — see [`migration-state.md`](./migration-state.md).

---

## Which environment am I writing to?

`--target` names the **application** environment, and the two shared values are `recette` and
`production` — the same vocabulary as the branches and the deploy environments. A third value,
`local`, names a contributor's own `supabase start` stack; see [Local bootstrap](#local-bootstrap).

| Application environment | Supabase project                             | Where the loader reads its URL                                              |
| ----------------------- | -------------------------------------------- | --------------------------------------------------------------------------- |
| `recette`               | self-hosted, recette's own stack (ETNI-1958) | `AFRIK_RECETTE_SUPABASE_URL`, checked into `scripts/lib/afrikSyncTarget.ts` |
| `production`            | not recorded in this repository              | the `AFRIK_PRODUCTION_SUPABASE_URL` environment variable — no default       |
| `local`                 | your own `supabase start` stack              | `NEXT_PUBLIC_SUPABASE_URL`, which must be `http://127.0.0.1` or `localhost` |

Every Supabase project has exactly one environment and Supabase calls it "production", so that
label never identifies the application environment. Read the environment off the `--target`
value, never off a Supabase dashboard. Recette moved off a hosted project
(`shmrjtnfbqzceovroqjj`, whose dashboard also said "production" while backing recette) onto its
own self-hosted stack after a recurring egress-quota restriction with no reset date (ETNI-1958,
DEC-056). The hosted project is kept only as a rollback path until ETNI-1962 decommissions it.

This distinction used to be wrong in code, and the wrongness was enforced rather than caught:
`AFRIK_PRODUCTION_SUPABASE_URL` was a checked-in constant holding the recette ref, so
`--target=production` threw _unless_ it was pointed at recette (ETNI-1199). The production URL
is now configuration with no default, and configuring it as the recette project is refused.

`--target=staging` is retired: it throws an error naming `recette` as its replacement.
`AFRIK_STAGING_SUPABASE_URL` is read by nothing and can be deleted from any `.env.local` that
still carries it.

---

## Prerequisites

**Node ≥ 22.** `@supabase/supabase-js` needs a native `WebSocket`; on Node 20 the run dies with
`Node.js detected but native WebSocket not found` before any write — and before the target
guard runs, so a wrong `--target` will not even be caught. `package.json` and `.nvmrc` pin the
application to Node `22.x`, so a checkout on its pinned version already satisfies this; only an
older global Node trips it.

**Migration `037_colonization_event_types.sql` must be applied**, or the `migration_event_type`
enum rejects `imposed_name` and `resistance` with `22P02` and the corpus loads 4 of its 6
fiches. Read-only probe — `400` means missing, `200` means applied:

```bash
curl -s -o /dev/null -w '%{http_code}\n' \
  "$NEXT_PUBLIC_SUPABASE_URL/rest/v1/migration_events?select=id&event_type=eq.imposed_name" \
  -H "apikey: $NEXT_PUBLIC_SUPABASE_ANON_KEY"
```

**Migration `038_user_roles_rls_recursion_fix.sql` must be applied**, or every anonymous read of
`migration_events` fails with `42P17` recursion. The rows load fine; you just
cannot verify them through the UI. Probe by reading the table **with the anon key** — the
service role bypasses RLS and proves nothing.

**Migration `039_restore_sources_title_unique.sql` must be applied**, or every `upsertSource`
fails with `no unique or exclusion constraint matching the ON CONFLICT specification`, which
aborts the enclosing fiche and leaves the corpus at zero rows.

All three are applied by a human, never auto-applied. Their current state per project is in
[`migration-state.md`](./migration-state.md).

---

## Safety properties

- The target is mandatory and must be exactly `recette`, `production` or `local`; anything else
  is rejected, and `staging` is rejected with a message naming its replacement.
- For `--target=local`, `NEXT_PUBLIC_SUPABASE_URL` must be plain HTTP on `127.0.0.1` or
  `localhost` (any port). A hosted project, HTTPS, or a hostname that merely starts with
  `localhost` is refused.
- Every check below runs before the admin client is constructed, so a wrong target fails
  without opening a connection.
- For `--target=recette`, `NEXT_PUBLIC_SUPABASE_URL` must be the recette project.
- For `--target=production`, `AFRIK_PRODUCTION_SUPABASE_URL` must be set, must not be the
  recette project, and `NEXT_PUBLIC_SUPABASE_URL` must equal it. Pointing at recette while
  declaring production fails with an error that says so.
- Preview is the default. Writes require the additional `--apply` flag.
- Upsert-only by default: it upserts source records and relations. Rows the corpus no longer
  declares are reported on every run and deleted only with `--prune --apply`, and never above
  5 % of a table (`ORPHAN_SHARE_CAP`) — see [Retiring a people identifier](#retiring-a-people-identifier).
  The scan covers the entity tables (`afrik_language_families`, `afrik_peoples`,
  `afrik_countries`), `afrik_languages`, `afrik_patronymes`, and the two link tables
  `afrik_people_countries` and `afrik_people_languages`, whose rows are reported as
  `PPL_X|CODE`. Patronymes are never pruned while a dossier on disk fails to load: its row would
  look retired.
- Existing `created_at` values are preserved; successful upserts update `updated_at`.
- Processed in AFRIK hierarchy order: language families, languages, peoples, countries, then
  people/country relations.
- Apply mode re-compares every source `content` object against the target after the upserts.
  Residual drift makes the command fail.

---

## Account identifiers: never change or reuse one

Every `nameHistory.names[].accounts[]` entry carries an `accountId` (`a` + 6 lowercase base36
characters, REQ-220). Readers' discussions are keyed on it, so it is what keeps a thread attached
to its account. **Never change an `accountId`, and never give a deleted account's id to another
account**: rewrite the statement, fix the period or move the account freely — the id stays. A new
account gets its id from `npx tsx scripts/afrik/backfillAccountIds.ts --apply`, which fills only
the accounts without one and leaves every other byte of the fiche as it was. Copying an existing
account to start a new one means deleting the copied `accountId` first: `validateAfrikData.ts`
refuses a fiche where two accounts share an id, or where one has none.

---

## Before running

1. Get explicit approval for a write to the chosen environment.
2. Take a snapshot that can restore the AFRIK tables: `afrik_language_families`,
   `afrik_languages`, `afrik_peoples`, `afrik_countries`, `afrik_people_countries` — plus
   `migration_events`, `migration_event_peoples` and `afrik_people_relations`
   when loading those corpora.
3. Configure credentials for that one environment:

   For `--target=recette`:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://supabase-recette.ethniafrica.com
   SUPABASE_SERVICE_ROLE_KEY=<recette's self-hosted service-role key>
   ```

   For `--target=production` — both URLs must name the production project, and be identical:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://<production-project-ref>.supabase.co
   AFRIK_PRODUCTION_SUPABASE_URL=https://<production-project-ref>.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=<the production project's service-role key>
   ```

4. Validate the canonical corpus:

   ```bash
   npx tsx scripts/validateAfrikData.ts
   ```

   > `validateAfrikData.ts`'s printed `RÉSUMÉ` block undercounts — it reports only the legacy
   > checks while running many more, and persists only those to
   > `dataset/source/afrik/logs/validation_report.json`. Read the full output, and do not treat
   > `Avertissements: 0` as a clean corpus.

---

## Preview

Preview reads the target and reports missing or stale records without writing anything:

```bash
npx tsx --conditions=react-server scripts/migrateAfrikToDatabase.ts --target=<recette|production>
```

Review the reported drift before approving apply mode.

The preview summary also reports how many fiches parsed per corpus. **Compare those against the
files on disk before applying** — a parser rejection shows up here as a count shortfall plus a
`Failed to parse` line, and means the load would silently under-fill:

```bash
ls dataset/source/afrik/migrations/*.json | wc -l   # expect 6
ls dataset/source/afrik/relations/*.json | wc -l    # expect 12
```

---

## Apply

Only after the preview and the snapshot have been reviewed:

```bash
npx tsx --conditions=react-server scripts/migrateAfrikToDatabase.ts --target=<recette|production> --apply
```

A successful run has no insertion errors and reports `hasDrift: false` in the post-sync
verification. On failure, keep `dataset/source/afrik/logs/migration_errors_<date>.json` for
diagnosis, then restore the pre-sync snapshot if the target is not internally consistent.

`.github/workflows/production-data-sync.yml` runs this same validate → preview → apply sequence
automatically after a successful production deploy of `main`. If you are loading by
hand shortly after a deploy, check whether that workflow has already done it — see
[the automated production sync](#the-automated-production-sync) for the secrets it needs.

---

## Local bootstrap

A contributor can build the whole schema and load the corpus on their own machine, without
credentials for either shared project. This is the path to take before touching a migration,
a loader or anything that reads the corpus from the database.

**Prerequisites:** Docker running, the [Supabase CLI](https://supabase.com/docs/guides/local-development),
and Node ≥ 22 (the loader's requirement, above).

### 1. Start the stack and build the schema

```bash
supabase start      # pulls the images, creates the database, applies every migration
supabase db reset   # optional: drops it and replays every migration from nothing
```

These are the two commands `.github/workflows/migrations-replay.yml` runs on every pull request
that changes `supabase/migrations/**`, so a sequence that builds locally builds there too.

`supabase/config.toml` binds the database to host port **5432**, not the CLI's usual 54322. If
another Postgres already listens on 5432, `supabase start` fails on the port; stop that server
first. The API stays on 54321 and the mail catcher on 54324.

### 2. Point `.env.local` at the local stack

`supabase status -o env` prints the values. Copy three of them into `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<ANON_KEY from supabase status>
SUPABASE_SERVICE_ROLE_KEY=<SERVICE_ROLE_KEY from supabase status>
```

Leave `AFRIK_PRODUCTION_SUPABASE_URL` unset. Keep a copy of the hosted values you replaced if you
will need them again; nothing else in `.env.local` has to change to run the loader.

### 3. Load the corpus

Validate first, exactly as for a shared target, then preview and apply:

```bash
npx tsx scripts/validateAfrikData.ts
npx tsx --conditions=react-server scripts/migrateAfrikToDatabase.ts --target=local
npx tsx --conditions=react-server scripts/migrateAfrikToDatabase.ts --target=local --apply
npx tsx --conditions=react-server scripts/afrik/verifyCorpusInDatabase.ts --target=local
```

`--target=local` accepts only a plain-HTTP loopback URL (`http://127.0.0.1` or `http://localhost`,
any port). If `.env.local` still names recette or production, the loader refuses before it opens
a connection — so a forgotten edit in step 2 cannot load a shared project by mistake.

### 4. Seed the first moderator

The moderation console opens only to addresses on `admin_allowlist`, and there is no screen for
adding the first one. Write it with the service-role key:

```bash
npx tsx --env-file=.env.local scripts/seedAdminAllowlist.ts you@example.org "Local moderator"
```

Unlike the loader, this script does not read `.env.local` on its own, hence `--env-file`. Then
request a sign-in link at `http://localhost:3000/fr/admin/connexion` (`npm run dev`); the local
stack does not send mail, it captures it at `http://127.0.0.1:54324`.

`supabase stop` keeps the data for next time; `supabase stop --no-backup` discards it.

---

## Ephemeral database for the three CI gates

The axe live-route audit (`a11y.yml`'s `axe` job), the Lighthouse gate (`lighthouse.yml`'s `gate`
job) and the Playwright smoke set (`e2e.yml`'s `smoke` job) each start their own throwaway
database inside the job, seed it with only the entities their own routes render, and discard it
with the runner (ETNI-1948/REQ-176). None of the three reads the self-hosted recette database, and
none needs a repository secret — a fork or Dependabot pull request gets the real audit too, not a
skip.

The composite action `.github/actions/ephemeral-supabase` does the same three things this local
bootstrap does by hand, unattended: `supabase start` (excluding Studio, storage, realtime, edge
functions, imgproxy and the analytics/logs stack — nothing a rendered route needs), applies every
migration the same way `supabase start` always does, then runs `scripts/ci/seedEphemeralDatabase.ts`
and exports `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` /
`SUPABASE_SERVICE_ROLE_KEY` to `$GITHUB_ENV` for the job's later steps.

**What gets seeded, and how that list is kept honest.** `scripts/ci/ephemeralSeedManifest.ts`
derives the entity IDs (language families, peoples, countries) by reading `scripts/a11yRoutes.ts`,
`.lighthouserc.gate.js` and the `@smoke` e2e specs as text and pattern-matching the route-builder
calls and raw URLs — never by importing them, the same reason `a11yRoutes.ts` itself does not
import `a11y-test.ts`. `scripts/ci/__tests__/ephemeralSeedManifest.test.ts` is the gate on that
list: it re-scans the same three sources with a broader, independent pattern and fails if it finds
an entity ID the manifest's own extraction missed. Add a gated route naming a **new** entity and
this test fails until the manifest builder's patterns are widened to catch it — the seed can never
silently go stale under a route that changed.

`scripts/ci/seedEphemeralDatabase.ts` reuses `migrateAfrikToDatabase.ts`'s own exported
`upsertLanguageFamilies` / `upsertPeoples` / `upsertCountries`, so a fiche seeded here carries the
same classification-protection and assertion-writing logic a real sync does — the source review chip
on `PPL_WOLOF`'s ephemeral fiche is not a stub. It does **not** reuse that script's orchestration:
the drift comparison and orphan scan there assume they are reading the whole corpus, and would
misread a deliberately partial one as thousands of missing rows. Out of scope, on purpose:
`afrik_languages` and `afrik_people_languages` — none of the three gates' routes render a
language-specific page or a section that depends on that join; widen the seeder and the manifest
together if a future gated route does.

**Running it by hand**, to test a manifest or seeder change before opening a pull request:

```bash
supabase start -x realtime,imgproxy,mailpit,postgres-meta,studio,edge-runtime,logflare,vector,supavisor
# supabase status -o env prints NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY;
# export them the same way .env.local would for the full local bootstrap above.
npx tsx --conditions=react-server scripts/ci/seedEphemeralDatabase.ts
```

If port `5432` is already bound by another local Postgres on your machine, `[db] port` in
`supabase/config.toml` is the fix — but revert it before committing; the checked-in value is what
every contributor's local dev and CI itself expect.

---

## The automated recette sync

`recette-data-sync.yml` loads the corpus into recette on every push to `recette` that touches
`dataset/source/afrik/**`, the loaders, or the sync script — and on manual dispatch. It reads
`NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from the **`recette` GitHub
Environment** (the job pins `environment: recette`), not from plain repository secrets — the
`recette` environment must provide both.

Until it existed, **nothing loaded the corpus into recette**: the only two loader calls in the
repository were `--target=production`. A merge applied its migrations here and left the corpus
at whatever someone had last loaded by hand, which is the mechanism behind "I contributed and I
see nothing".

Three properties worth knowing:

- It validates the corpus against the strict models **before** loading, so a fiche that
  violates its model never reaches the database.
- It runs `check:migration-state` first and **refuses to load ahead of a pending migration**.
  `migrate-recette.yml` fires on the same push, so on a merge carrying both a migration and a
  fiche the two workflows are concurrent; this is what makes the ordering explicit rather than
  a race.
- It cannot reach production. `AFRIK_PRODUCTION_SUPABASE_URL` is left unset, and the loader
  resolves `--target=recette` against a checked-in project ref.

Without the credentials it **fails**, deliberately, rather than skipping: this workflow only
ever runs on a push to `recette` or a manual dispatch, never from a fork, so the credentials are
always readable, and an absent value means the environment is misconfigured. A skipped load is
indistinguishable from a successful one on the board — that indistinguishability is the defect
this workflow exists to close, so it is not reintroduced by treating a missing credential as
"skip".

### Cache invalidation: deliberately absent

`production-data-sync.yml` ends with a step that POSTs to `/api/admin/revalidate` for the tags
`afrik-language-families`, `afrik-peoples` and `afrik-countries`. `recette-data-sync.yml` has no
equivalent step, and that is a decision, not an oversight:

- Vercel no longer auto-deploys recette (`vercel.json`: `git.deploymentEnabled: false`); the
  recette preview is only rebuilt on demand, via the deploy hook in
  `deploy-preview-recette.yml`. A corpus load and a rebuild are two independent, manually
  triggered events, so there is no deploy step this sync could chain a revalidation off the way
  production does.
- Even granting a running recette instance, the AFRIK read services
  (`src/api/v2/services/{countryFacet,languagesFacet,languageFamilyAtlas,continentPeopleCounts}.ts`)
  cache with `unstable_cache(..., { revalidate: 3600 })` — time-based, with no `tags` option.
  Nothing in the codebase attaches the `afrik-language-families` / `afrik-peoples` /
  `afrik-countries` tags to a cache entry; only the revalidate routes reference those
  strings. Mirroring production's step onto
  recette would call `revalidateTag()` against tags no cache entry carries — it would not bust
  the caches that actually matter, so it would add a false sense of freshness rather than real
  invalidation.

The bound on staleness for recette is therefore the same one-hour `revalidate` window the
service layer already has everywhere, which is acceptable for a review environment that is not
serving continuous public traffic. Revisit this if the AFRIK service caches ever gain real
`tags`, or if recette starts auto-deploying again.

---

## The automated production sync

The workflow chains off the **production deploy** (`workflow_run` on "Deploy Production"),
runs `--target=production`, then POSTs a cache revalidation to
`https://ethniafrica.com`. It used to key on a Vercel _Production_ deployment of `main`;
production left Vercel, so `vercel[bot]` will never create such a deployment again and the
workflow would simply have stopped running, silently. Note that `workflow_run` only fires for a
workflow file that lives on the **default branch** — on `recette` alone it is inert.

It reads two repository secrets, **both belonging to the Supabase project that backs
production**:

| Secret                                 | Used as                                                        |
| -------------------------------------- | -------------------------------------------------------------- |
| `PRODUCTION_SUPABASE_URL`              | `NEXT_PUBLIC_SUPABASE_URL` and `AFRIK_PRODUCTION_SUPABASE_URL` |
| `PRODUCTION_SUPABASE_SERVICE_ROLE_KEY` | `SUPABASE_SERVICE_ROLE_KEY`                                    |

They exist only in GitHub Actions; nothing local reads them under these names. They are
deliberately distinct from the `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`
repository secrets, which are **recette's** and are what the rest of CI uses.

With either secret missing the job **fails** and names the one that is absent. It does not skip:
a skipped sync leaves the production corpus stale while the deploy reports success, which is
exactly the failure mode this workflow used to have.

---

## Does the database serve what git holds?

`scripts/afrik/verifyCorpusInDatabase.ts` answers that question on its own, read-only, and is
the last step of the sync job in both `recette-data-sync.yml` and `production-data-sync.yml`:

```bash
npx tsx --conditions=react-server scripts/afrik/verifyCorpusInDatabase.ts --target=<local|recette|production>
```

It needs Node ≥ 22 for the same reason the loader does, and resolves `--target` through the same
guard, with the same credentials.

The loader's own post-sync check compares the `content` of three tables, and only when the apply
step runs to completion. A load that stops short, or never starts, reports nothing — recette once
served a frozen corpus for days while git advanced, with no red run anywhere. The verifier does
not depend on the load having run. For each table of the entity backbone — `afrik_language_families`,
`afrik_languages`, `afrik_peoples`, `afrik_people_languages`, `afrik_countries`,
`afrik_people_countries`, `afrik_patronymes`, and the place and word tables (`afrik_places`,
`afrik_place_countries`, `afrik_place_peoples`, `afrik_words`) — it:

- compares the row count with what the JSON loaders produce. **Both directions fail.** The sync
  only upserts, so a row git dropped is still served, and an extra row is as much a divergence
  as a missing one. When the database is over, it reads every key of that table and names each
  extra one (`KEY: in the database, not in git`), so a prune preview can be checked against it;
- takes a deterministic sample — keys sorted, every Nth, about 50 per table (per people for the
  two relation tables) — and compares a hash of exactly the columns the loader writes. A
  mismatch names the key and, for a single row, the columns that differ.

The column lists restate the loader's upserts; `verifyCorpusInDatabase.test.ts` reads those
upserts back and fails when the loader starts writing a column the verifier does not compare.

### Reading a red verification

| Line                                                         | Meaning                                                                                                                                                               |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `row count: git holds N, the database has M` with `M > N`    | Rows the corpus no longer declares; the lines after it name them. Preview then `--prune --apply` (see [Retiring a people identifier](#retiring-a-people-identifier)). |
| `row count: … M < N`, or `KEY: absent from the database`     | The load did not deliver: read the loader's error report artifact, fix, re-run the sync.                                                                              |
| `KEY: differs in content, …`                                 | The database serves an older version of that fiche: the load did not reach it or failed on it.                                                                        |
| `PPL_X: git holds 2 row(s), the database 3, and they differ` | A country or language link git no longer declares for a people that still exists. `--prune` removes it (`PPL_X\|CODE` in its report), recette first.                  |

Never make the check pass by loosening it. A red verification means readers are served something
git does not hold.

Measured on recette on 2026-09-12, before the step existed: every sampled row of every table
hashed identically, and four counts were over — `afrik_peoples` 804 against 776,
`afrik_languages` 763 against 762, `afrik_people_languages` 1 224 against 1 189 and
`afrik_people_countries` 1 607 against 1 485. The first recette sync after this step lands is red
until those rows are pruned.

---

## Verify the load

Read the row counts back and compare them against the files on disk. Any shortfall means fiches
were rejected during parsing or insertion — do not treat the run as successful.

| Table                     | Expected rows |
| ------------------------- | ------------- |
| `migration_events`        | 6             |
| `migration_event_peoples` | 22            |
| `afrik_people_relations`  | 12            |
| `fiche_revisions`         | 18            |
| `assertions`              | 18            |
| `afrik_people_names`      | ~3 700        |

`afrik_people_names` is a view over `afrik_peoples.name_index`, which the people upsert writes
from each fiche (migration 101, ETNI-2023): its `nameHistory` names first, then the names the
appellation grammar derives from `content.appellations`, citing the fiche's sources. A count
near zero is a failure rather than the expected state. It replaced the `name_records` table,
whose three feeders (`nameRecordJsonLoader`, `peopleAppellationLoader`, and the patronyme
spellings) are retired; a family name's spellings live in their `spellings.*` assertions only.

A `HEAD` request with `Prefer: count=exact` reads a count without fetching rows:

```bash
curl -sI "$NEXT_PUBLIC_SUPABASE_URL/rest/v1/migration_events?select=*" \
  -H "apikey: $SUPABASE_SERVICE_ROLE_KEY" \
  -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
  -H "Prefer: count=exact" | grep -i content-range
```

Then confirm idempotency: run the same `--apply` command a second time and read the counts
again. They must be unchanged — the loaders upsert on the source id, and without `--prune`
nothing is deleted.

Finally, load the published migrations atlas (`/fr/dossiers/migrations`) as an anonymous visitor. If it renders an empty state while the
counts above are non-zero, the rows are present and RLS is blocking the read — check migration
`038`.

---

## Retiring a people identifier

A merge or rename of a `PPL_*` id is decided in git, in
`dataset/source/afrik/_retired-identifiers.json`: the retired fiche is deleted, its successor
absorbs it, every inbound reference is repointed, and the fiche page redirects the old URL to
the successor's. `next.config.ts` builds the API's redirects from the same ledger:
`/api/v2/peoples/{retired}` and its sub-routes answer 308 to the successor's. `validateAfrikData.ts` (FR27 Retired identifiers) refuses a ledger whose retired
ids still have a fiche or whose successors do not. Family names follow the same rule with
their own ledger, `dataset/source/afrik/patronymes/_retired-identifiers.json` (FR27 Retired
patronymes). Languages have no ledger: a derived language exists while a people declares its
ISO code, and its row becomes an orphan the day the last one stops. None of that touches a
database, and the
automated syncs never pass `--prune`, so after the merge lands each target still serves the
retired rows until a human removes them — in two steps, recette first, then production.

### 1. Recette, after the merge to `recette`

`recette-data-sync.yml` has already upserted the keepers and any renamed ids as new rows.
Preview the orphans first, and read the whole list: the share is measured against the rows in
the database, and recette has carried orphans of its own before (14 for seven months), so the
preview shows those too. Every row named must be one you expected to lose.

```bash
npx tsx --conditions=react-server scripts/migrateAfrikToDatabase.ts --target=recette --prune
npx tsx --conditions=react-server scripts/migrateAfrikToDatabase.ts --target=recette --prune --apply
```

A refusal (`Corpus orphan prune refused`) is a red run on purpose: the orphan share exceeds
`ORPHAN_SHARE_CAP` and the corpus load is likelier broken than the deletions real. Do not raise
the cap; find out why the corpus came back short.

The refusal also fires when the corpus is whole but the backlog is old: the automated syncs
never prune, so retirements pile up release after release until one sync refuses. Check that
every refused id is in the ledger, and that the ledger is the reason it has no fiche:

```bash
jq -r '.[] | select(.decision != "kept-distinct") | .retiredId' \
  dataset/source/afrik/_retired-identifiers.json | sort > retired.txt
# Paste the refused ids, one per line and sorted, into orphans.txt, then:
comm -23 orphans.txt retired.txt   # must print nothing
```

If it prints nothing, the backlog is real and the cap is stopping it, not a broken load. Delete
those rows by id in `afrik_peoples`, after the relation and migration rows that still name them
(both restrict), and re-run the sync. That is what unblocked the v5.1.0 sync on 2026-10-13:
71 merged peoples from waves 4 to 13 were 9.4 % of production's `afrik_peoples`. Run
`--prune --apply` on every target after each merge wave so the backlog never builds again.

The prune deletes from `afrik_peoples`, and the foreign keys cascade to
`afrik_people_countries`, `afrik_people_languages`, `afrik_patronyme_peoples` and the
person↔people link. `afrik_people_relations` and `migration_event_peoples` restrict instead:
a retired id still named there fails the delete, which is the signal that a relation or a
migration was not repointed in git.

### 2. The rows no foreign key reaches

Several tables key a `TEXT entity_id` to a people with no constraint, so their rows outlive the
prune. The public readers join `afrik_peoples`, so nothing stale is served. Three of them are
cleaned here — `quiz_questions` (revoked), `flags` and `afrik_media` — together with
`oral_narrative_links`, the table that ties an oral narrative to a people (`oral_narratives`
itself carries no `entity_id`: it hangs off an assertion through `assertion_id`, and that link
is set to null when the assertion goes).

`assertions` and `fiche_revisions` are kept. An assertion is still referenced without
`ON DELETE` by the revoked quiz question (`quiz_questions.assertion_id`, migration 036), by
`name_records` (029) and by `persons` (057), so deleting it fails until those are deleted
first — and a revoked quiz question is kept on purpose. They are the audit trail of what the
retired fiche said, and no reader reaches them. `revisions`, `revision_drafts`, `audit_log` and
`afrik_translations` also key on `entity_id` and are kept for the same reason.

Build the id list from the ledger and run this against the same target, in the SQL editor for
recette and through the SSH tunnel `deploy-production.yml` uses for production (see
`docs/runbooks/production-deploy.md`):

A `withdrawn` entry (a retirement with no successor) belongs in this list too: it has no
redirect, but its rows are just as dead.

```bash
jq -r '[.[] | select(.decision != "kept-distinct") | .retiredId] | map("('" + . + "')") | join(", ")' \
  dataset/source/afrik/_retired-identifiers.json
```

```sql
-- Paste the list the jq command printed in place of the VALUES rows.
WITH retired(entity_id) AS (VALUES ('PPL_EXAMPLE_A'), ('PPL_EXAMPLE_B'))
, revoked AS (
  UPDATE quiz_questions q SET revoked_at = now(), revoked_reason = 'people id retired'
  FROM retired r WHERE q.entity_type = 'people' AND q.entity_id = r.entity_id AND q.revoked_at IS NULL
  RETURNING q.id
)
, d1 AS (DELETE FROM flags fl                USING retired r WHERE fl.entity_type = 'people' AND fl.entity_id = r.entity_id RETURNING 1)
, d2 AS (DELETE FROM afrik_media m           USING retired r WHERE m.entity_type = 'people' AND m.entity_id = r.entity_id RETURNING 1)
, d3 AS (DELETE FROM oral_narrative_links o  USING retired r WHERE o.entity_type = 'people' AND o.entity_id = r.entity_id RETURNING 1)
SELECT (SELECT count(*) FROM revoked) AS quiz_revoked,
       (SELECT count(*) FROM d1) AS flags,
       (SELECT count(*) FROM d2) AS afrik_media,
       (SELECT count(*) FROM d3) AS oral_narrative_links;
```

Quiz questions are revoked rather than deleted because the table is revocable by design and
`quiz_stats` counts revocations; a flag raised against a retired fiche is closed with its fiche.

### 3. Production, after the Release

`production-data-sync.yml` chains off the deploy and upserts, never prunes. Once it has run,
repeat both steps with `--target=production`. The loader reads the target from
`AFRIK_PRODUCTION_SUPABASE_URL`, which has no default; export it and the matching service-role
key from the self-hosted stack before running, and check the preview names the same ids you
pruned from recette:

```bash
export AFRIK_PRODUCTION_SUPABASE_URL=https://supabase.ethniafrica.com
export NEXT_PUBLIC_SUPABASE_URL="$AFRIK_PRODUCTION_SUPABASE_URL"
export SUPABASE_SERVICE_ROLE_KEY=<production service-role key>
npx tsx --conditions=react-server scripts/migrateAfrikToDatabase.ts --target=production --prune
npx tsx --conditions=react-server scripts/migrateAfrikToDatabase.ts --target=production --prune --apply
```

Then the SQL above, through the tunnel. Forgetting this step leaves the retired rows listed in
the sitemap and the list endpoints while the pages and `/api/v2/peoples/{id}` redirect elsewhere.

---

## Known limitation

A people's names reach the database as `afrik_peoples.name_history` and `name_index`, not
through the sources → assertions fabric, so they carry no assertion row. The readers build each
name's evidence from the sources the fiche cites.
