/**
 * Gives every `nameHistory.names[].accounts[]` entry an `accountId` (REQ-220).
 *
 *   npx tsx scripts/afrik/backfillAccountIds.ts           # report only
 *   npx tsx scripts/afrik/backfillAccountIds.ts --apply   # write the fiches
 *
 * Written for the one-time backfill, and safe to rerun: an account that holds
 * an id keeps it, so a later run only fills accounts added without one.
 *
 * The fiche text is edited, never re-serialised: one `"accountId"` entry is
 * inserted at the head of each account, so the diff is the added lines and
 * nothing else (prettier's collapsed arrays and inline objects survive).
 *
 * An id is derived from the fiche path, the name, the account's position and
 * its statement at the time it is assigned. That keeps the backfill
 * deterministic and reviewable; once written, the id is data and is never
 * recomputed — moving or rewriting the account later does not change it. The
 * statement in the seed is what keeps a new account at a deleted account's
 * position from inheriting its id.
 */

import { createHash } from "crypto";
import fs from "fs";
import path from "path";

// @req REQ-220
export interface AccountIdAssignment {
  text: string;
  assigned: number;
}

interface AccountSite {
  /** Offset of the account object's opening brace in the fiche text. */
  brace: number;
  nameIndex: number;
  accountIndex: number;
}

type JsonPath = Array<string | number>;

const ACCOUNT_PATH = /^nameHistory\/names\/\d+\/accounts\/\d+$/;

// A positioned walk over the JSON text: JSON.parse gives the values but not
// where they sit, and the insertion must land in the original bytes.
function findAccountSites(text: string): AccountSite[] {
  const sites: AccountSite[] = [];
  let at = 0;

  const skipBlank = () => {
    while (/\s/.test(text[at])) at++;
  };
  const skipString = () => {
    at++;
    while (text[at] !== '"') at += text[at] === "\\" ? 2 : 1;
    at++;
  };
  const readKey = (): string => {
    const start = at;
    skipString();
    return JSON.parse(text.slice(start, at));
  };

  const walk = (jsonPath: JsonPath): void => {
    skipBlank();
    const opening = text[at];
    if (opening === "{") {
      if (ACCOUNT_PATH.test(jsonPath.join("/"))) {
        sites.push({
          brace: at,
          nameIndex: jsonPath[2] as number,
          accountIndex: jsonPath[4] as number,
        });
      }
      at++;
      skipBlank();
      while (text[at] !== "}") {
        const key = readKey();
        skipBlank();
        at++; // ':'
        walk([...jsonPath, key]);
        skipBlank();
        if (text[at] === ",") at++;
        skipBlank();
      }
      at++;
    } else if (opening === "[") {
      at++;
      skipBlank();
      let index = 0;
      while (text[at] !== "]") {
        walk([...jsonPath, index++]);
        skipBlank();
        if (text[at] === ",") at++;
        skipBlank();
      }
      at++;
    } else if (opening === '"') {
      skipString();
    } else {
      while (at < text.length && !/[\s,\]}]/.test(text[at])) at++;
    }
  };

  walk([]);
  return sites;
}

function candidateId(seed: string, salt: number): string {
  const digest = createHash("sha256").update(`${seed}\u0000${salt}`).digest();
  const base36 = BigInt(`0x${digest.toString("hex")}`).toString(36);
  return `a${base36.slice(-6).padStart(6, "0")}`;
}

/**
 * Inserts an `accountId` into every account of the fiche's nameHistory that
 * lacks one. `ficheKey` seeds the ids (the fiche's path in the dataset).
 */
// @req REQ-220
export function assignAccountIds(
  text: string,
  ficheKey: string
): AccountIdAssignment {
  const names: Array<{
    nameText: string;
    accounts: Array<{ accountId?: string; statement?: string }>;
  }> = JSON.parse(text).nameHistory?.names ?? [];

  const held = new Set(
    names.flatMap((name) =>
      name.accounts.flatMap((account) =>
        account.accountId ? [account.accountId] : []
      )
    )
  );

  const insertions: Array<{ at: number; entry: string }> = [];
  for (const site of findAccountSites(text)) {
    const name = names[site.nameIndex];
    const account = name.accounts[site.accountIndex];
    if (account.accountId) continue;

    const seed = [
      ficheKey,
      name.nameText,
      site.accountIndex,
      account.statement ?? "",
    ].join("\u0000");
    let salt = 0;
    let id = candidateId(seed, salt);
    while (held.has(id)) id = candidateId(seed, ++salt);
    held.add(id);

    const afterBrace = site.brace + 1;
    const multiline = text[afterBrace] === "\n";
    const indent = multiline
      ? /^[ \t]*/.exec(text.slice(afterBrace + 1))[0]
      : "";
    insertions.push({
      at: afterBrace,
      entry: multiline
        ? `\n${indent}"accountId": "${id}",`
        : ` "accountId": "${id}",`,
    });
  }

  let result = text;
  for (const { at, entry } of [...insertions].reverse()) {
    result = result.slice(0, at) + entry + result.slice(at);
  }
  return { text: result, assigned: insertions.length };
}

function collectFiches(root: string): string[] {
  return fs.readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) return collectFiches(full);
    return entry.name.endsWith(".json") ? [full] : [];
  });
}

function main(): void {
  const apply = process.argv.includes("--apply");
  const datasetRoot = path.join(process.cwd(), "dataset", "source", "afrik");
  let fiches = 0;
  let accounts = 0;

  for (const file of collectFiches(datasetRoot).sort()) {
    const text = fs.readFileSync(file, "utf-8");
    const ficheKey = path.relative(datasetRoot, file).split(path.sep).join("/");
    const { text: updated, assigned } = assignAccountIds(text, ficheKey);
    if (assigned === 0) continue;
    fiches++;
    accounts += assigned;
    if (apply) fs.writeFileSync(file, updated);
  }

  console.log(
    `${apply ? "Assigned" : "Would assign"} ${accounts} accountId(s) in ${fiches} fiche(s).${apply ? "" : " Rerun with --apply to write."}`
  );
}

if (
  process.argv[1] &&
  import.meta.url.endsWith(path.basename(process.argv[1]))
) {
  main();
}
