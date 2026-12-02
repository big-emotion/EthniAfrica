import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const workflow = readFileSync(
  resolve(process.cwd(), ".github/workflows/ci.yml"),
  "utf8"
);

describe("dependency audit workflow", () => {
  // @req REQ-091
  it("blocks newly introduced high-severity vulnerable dependencies", () => {
    expect(workflow).toContain(
      "actions/dependency-review-action@bbc44d14a204704ccc493733616cd1e93a0321ec"
    );
    expect(workflow).toContain("fail-on-severity: high");
    expect(workflow).not.toContain("npm audit");
  });
});
