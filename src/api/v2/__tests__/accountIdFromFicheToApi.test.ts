import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/server", () => ({ createServerClient: vi.fn() }));
vi.mock("@/lib/supabase/queries/afrik/peoples", () => ({
  getAfrikPeoplesByLanguageFamily: vi.fn().mockResolvedValue([]),
  getPeopleCountsByLanguageFamily: vi.fn().mockResolvedValue(new Map()),
}));

import type { NameHistory } from "@/lib/afrik/parsers/nameHistoryParser";

// The real fiche, edited the way a reader discussion makes the operator edit
// it: the 1867 account's statement is rewritten and the account moved to the
// end of its list. Its id must come out of the loader and the API unchanged.
const MANDE = path.join(
  process.cwd(),
  "dataset/source/afrik/famille_linguistique/FLG_MANDE.json"
);

type Account = NameHistory["names"][number]["accounts"][number];

let workdir: string;

beforeEach(() => {
  workdir = fs.mkdtempSync(path.join(os.tmpdir(), "account-id-to-api-"));
});

afterEach(() => {
  vi.restoreAllMocks();
  fs.rmSync(workdir, { recursive: true, force: true });
});

function editedMande(): { fiche: Record<string, unknown>; id: string } {
  const fiche = JSON.parse(fs.readFileSync(MANDE, "utf-8"));
  const accounts: Account[] = fiche.nameHistory.names[0].accounts;
  const index = accounts.findIndex((account) => account.period.from === 1867);
  const [account] = accounts.splice(index, 1);
  account.statement = `${account.statement} (phrase corrigée après discussion)`;
  accounts.push(account);
  return { fiche, id: account.accountId };
}

describe("an account's id from the fiche to /api/v2", () => {
  // @req REQ-220
  it("keeps the 1867 FLG_MANDE account's id after its statement is rewritten and it is moved", async () => {
    const { fiche, id } = editedMande();
    expect(id).toMatch(/^a[0-9a-z]{6}$/);

    const familyDir = path.join(
      workdir,
      "dataset/source/afrik/famille_linguistique"
    );
    fs.mkdirSync(familyDir, { recursive: true });
    fs.writeFileSync(
      path.join(familyDir, "FLG_MANDE.json"),
      JSON.stringify(fiche)
    );
    vi.spyOn(process, "cwd").mockReturnValue(workdir);
    vi.resetModules();
    const { loadLanguageFamily } =
      await import("@/lib/afrik/loaders/familyJsonLoader");

    const loaded = await loadLanguageFamily("FLG_MANDE");
    expect(loaded.success).toBe(true);
    const loadedAccounts = loaded.data.nameHistory.names[0].accounts;
    expect(loadedAccounts.at(-1).accountId).toBe(id);

    // The projection stores the loaded block as the JSONB `name_history`.
    const row = {
      id: "FLG_MANDE",
      name_fr: "Mandé",
      content: {},
      name_history: JSON.parse(JSON.stringify(loaded.data.nameHistory)),
    };
    const query = {
      from: vi.fn(() => query),
      select: vi.fn(() => query),
      eq: vi.fn(() => query),
      single: vi.fn().mockResolvedValue({ data: row, error: null }),
    };
    // resetModules gave the handler a fresh mock module: configure that one.
    const { createServerClient } = await import("@/lib/supabase/server");
    vi.mocked(createServerClient).mockReturnValue(query as never);
    const { getLanguageFamilyHandler } =
      await import("@/api/v2/handlers/languageFamilies");

    const response = await getLanguageFamilyHandler("FLG_MANDE");

    const served = response.data.nameHistory.names[0].accounts;
    expect(served.at(-1)).toMatchObject({
      accountId: id,
      statement: expect.stringContaining("phrase corrigée après discussion"),
    });
  });
});
