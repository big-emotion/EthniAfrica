import { describe, expect, it } from "vitest";

import { ACCOUNT_ID_PATTERN } from "@/lib/afrik/parsers/nameHistoryParser";
import { assignAccountIds } from "../backfillAccountIds";

// Written the way the corpus is: prettier-formatted, two-space indent,
// collapsed short arrays, an inline object and non-ASCII prose. The backfill
// must leave every byte of it where it was.
const FICHE = `{
  "id": "FLG_TEST",
  "tags": ["a", "b"],
  "nameHistory": {
    "summary": "Le nom Mandé a une histoire.",
    "names": [
      {
        "nameText": "Mandé",
        "accounts": [
          {
            "period": { "from": 1867, "to": 1867, "label": "1867" },
            "statement": "Le nom Mandé est noté en 1867 « ainsi ».",
            "sources": [{ "title": "T", "url": null }]
          },
          {
            "period": { "from": 1900, "to": 1900, "label": "1900" },
            "statement": "Le nom Mandé est repris en 1900.",
            "sources": []
          }
        ]
      },
      {
        "nameText": "Manding",
        "accounts": [{ "statement": "Le nom Manding \\"court\\".", "sources": [] }]
      }
    ]
  },
  "content": { "accounts": [{ "statement": "not a nameHistory account" }] }
}
`;

function accountsOf(text: string) {
  return JSON.parse(text).nameHistory.names.flatMap(
    (name: { accounts: unknown[] }) => name.accounts
  );
}

describe("assignAccountIds", () => {
  // @req REQ-220
  it("gives every nameHistory account a well-formed id, unique in the fiche", () => {
    const { text, assigned } = assignAccountIds(FICHE, "famille/FLG_TEST");
    const ids = accountsOf(text).map((a: { accountId: string }) => a.accountId);

    expect(assigned).toBe(3);
    expect(ids).toHaveLength(3);
    for (const id of ids) expect(id).toMatch(ACCOUNT_ID_PATTERN);
    expect(new Set(ids).size).toBe(3);
  });

  // @req REQ-220
  it("adds nothing but the accountId entries: removing them restores the original bytes", () => {
    const { text } = assignAccountIds(FICHE, "famille/FLG_TEST");

    const stripped = text
      .split("\n")
      .filter((line) => !/^\s*"accountId": "a[0-9a-z]{6}",$/.test(line))
      .join("\n")
      .replace(/ "accountId": "a[0-9a-z]{6}",/g, "");

    expect(stripped).toBe(FICHE);
    expect(JSON.parse(text).content).toEqual(JSON.parse(FICHE).content);
  });

  // @req REQ-220
  it("puts the id first in the account, on its own line when the account spans lines", () => {
    const { text } = assignAccountIds(FICHE, "famille/FLG_TEST");

    expect(text).toMatch(
      /\n {10}\{\n {12}"accountId": "a[0-9a-z]{6}",\n {12}"period"/
    );
    expect(text).toMatch(
      /"accounts": \[\{ "accountId": "a[0-9a-z]{6}", "statement": "Le nom Manding/
    );
  });

  // @req REQ-220
  it("is deterministic, and keeps an id already assigned", () => {
    const first = assignAccountIds(FICHE, "famille/FLG_TEST");
    const again = assignAccountIds(FICHE, "famille/FLG_TEST");
    const rerun = assignAccountIds(first.text, "famille/FLG_TEST");

    expect(again.text).toBe(first.text);
    expect(rerun).toEqual({ text: first.text, assigned: 0 });
  });

  // @req REQ-220
  it("fills only the missing ids, never reusing one the fiche holds", () => {
    const { text } = assignAccountIds(FICHE, "famille/FLG_TEST");
    const [kept] = accountsOf(text).map(
      (a: { accountId: string }) => a.accountId
    );
    // The operator adds an account by copying an existing one without its id.
    const withNew = text.replace(
      `"accounts": [{ "accountId"`,
      `"accounts": [{ "statement": "Le nom Mandé est employé en 1867.", "sources": [] }, { "accountId"`
    );

    const result = assignAccountIds(withNew, "famille/FLG_TEST");
    const ids = accountsOf(result.text).map(
      (a: { accountId: string }) => a.accountId
    );

    expect(result.assigned).toBe(1);
    expect(ids[0]).toBe(kept);
    expect(new Set(ids).size).toBe(4);
  });

  // @req REQ-220
  it("leaves a fiche without a nameHistory block untouched", () => {
    const plain = `{\n  "id": "TST",\n  "accounts": [{ "x": 1 }]\n}\n`;

    expect(assignAccountIds(plain, "pays/TST")).toEqual({
      text: plain,
      assigned: 0,
    });
  });
});
