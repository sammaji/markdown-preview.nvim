import { describe, expect, test } from "vitest";

import { pageTitle } from "@/lib/title";

describe("pageTitle", () => {
  test("puts the file's name in place of ${name}", () => {
    expect(pageTitle("「${name}」", "notes")).toBe("「notes」");
    expect(pageTitle("Preview", "notes")).toBe("Preview");
  });

  test("keeps replacement patterns in the name as they are", () => {
    for (const name of ["draft$&", "a$1b", "$$", "x$`y", "x$'y"]) {
      expect(pageTitle("${name} | preview", name)).toBe(`${name} | preview`);
    }
  });
});
