import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdirSync, writeFileSync, rmSync, existsSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";

import { checkAccountIds } from "../validateAfrikData";
import { parseNameHistory } from "../../src/lib/afrik/parsers/nameHistoryParser";

const DATASET_ROOT = join(__dirname, "..", "..", "dataset", "source", "afrik");

function writeJson(root: string, relative: string, value: unknown) {
  const full = join(root, relative);
  mkdirSync(join(full, ".."), { recursive: true });
  writeFileSync(full, JSON.stringify(value));
}

function account(accountId?: string) {
  return {
    ...(accountId === undefined ? {} : { accountId }),
    period: { from: 1867, to: 1867, label: "1867" },
    statement: "Le nom Mandé est employé par un voyageur en 1867.",
    sources: [
      {
        title: "Récit",
        author: "Auteur",
        year: null,
        url: null,
        tier: "unverified",
        source_kind: "oral_tradition",
      },
    ],
  };
}

function fiche(...accountsByName: unknown[][]) {
  return {
    id: "FLG_TEST",
    nameHistory: {
      summary: "Le nom Testa est porté depuis longtemps.",
      names: accountsByName.map((accounts, index) => ({
        nameText: `Testa${index}`,
        nameStatus: "current",
        selfGiven: index === 0,
        languageOfOrigin: null,
        namedBy: null,
        accounts,
      })),
    },
  };
}

describe("checkAccountIds", () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = join(
      tmpdir(),
      `tmp_test_account_ids_${Date.now()}_${Math.random().toString(36).slice(2)}`
    );
    mkdirSync(tmpDir, { recursive: true });
  });

  afterEach(() => {
    if (existsSync(tmpDir)) rmSync(tmpDir, { recursive: true, force: true });
  });

  // @req REQ-220

  it("passes a fiche whose accounts each carry their own id, across names", () => {
    writeJson(
      tmpDir,
      "famille_linguistique/FLG_TEST.json",
      fiche([account("a000001"), account("a000002")], [account("a000003")])
    );

    expect(checkAccountIds(tmpDir)).toEqual({
      ok: true,
      errors: [],
      warnings: [],
    });
  });

  // @req REQ-220

  it("fails on an account without an id, naming the fiche and the account", () => {
    writeJson(
      tmpDir,
      "peuples/FLG_TEST/PPL_TEST.json",
      fiche([account("a000001"), account()])
    );

    const result = checkAccountIds(tmpDir);

    expect(result.ok).toBe(false);
    expect(result.errors).toEqual([
      expect.stringMatching(
        /REQ-220: peuples\/FLG_TEST\/PPL_TEST\.json: "Testa0" account #1 \(1867\) has no accountId/
      ),
    ]);
  });

  // @req REQ-220

  it("fails when two accounts of one fiche share an id, even under different names", () => {
    writeJson(
      tmpDir,
      "pays/TST.json",
      fiche([account("a000001")], [account("a000001")])
    );

    const result = checkAccountIds(tmpDir);

    expect(result.ok).toBe(false);
    expect(result.errors).toEqual([
      expect.stringMatching(
        /REQ-220: pays\/TST\.json: "Testa1" account #0 \(1867\) reuses accountId "a000001", already held by "Testa0" account #0/
      ),
    ]);
  });

  // @req REQ-220

  it("lets two fiches use the same id: uniqueness is per fiche", () => {
    writeJson(tmpDir, "pays/TST.json", fiche([account("a000001")]));
    writeJson(tmpDir, "pays/TSU.json", fiche([account("a000001")]));

    expect(checkAccountIds(tmpDir).ok).toBe(true);
  });

  // @req REQ-220

  it("ignores fiches without a nameHistory block", () => {
    writeJson(tmpDir, "pays/TST.json", { id: "TST" });

    expect(checkAccountIds(tmpDir).ok).toBe(true);
  });

  // @req REQ-220

  it("holds over the whole corpus", () => {
    expect(checkAccountIds(DATASET_ROOT).errors).toEqual([]);
  });
});

describe("the shared schema reads accountId", () => {
  // @req REQ-220
  it("keeps a well-formed id on the parsed account", () => {
    const parsed = parseNameHistory(fiche([account("a3k9x2b")]).nameHistory);

    expect(parsed.success).toBe(true);
    expect(parsed.data.names[0].accounts[0].accountId).toBe("a3k9x2b");
  });

  // @req REQ-220

  it.each(["A3K9X2B", "a3k9x2", "b3k9x2b", "a3k9x2b1", "a3k-x2b", ""])(
    "refuses the malformed id %j, naming the account",
    (accountId) => {
      const parsed = parseNameHistory(fiche([account(accountId)]).nameHistory);

      expect(parsed.success).toBe(false);
      expect(parsed.errors).toEqual([
        expect.stringMatching(
          /^nameHistory\.names\.0\.accounts\.0\.accountId: /
        ),
      ]);
    }
  );
});
