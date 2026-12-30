import { expect, test } from "vitest";

import { replaceKeepingDetails } from "@/lib/details";

const DOC = (text: string) =>
  `<details><summary>one</summary>${text}</details><details open><summary>two</summary></details>`;

test("renaming a reserved ID preserves distinct fragment targets across renders", () => {
  const body = document.createElement("section");
  const ids = ["constructor", "mkdp-constructor", "mkdp-constructor-1"];
  const links = ids.map((id) => `<a href="#${id}">${id}</a>`).join("");
  const headings = ids.map((id) => `<h2 id="${id}">${id}</h2>`).join("");
  for (const html of [links + headings, headings + links]) {
    replaceKeepingDetails(body, html);
    const anchors = body.querySelectorAll<HTMLAnchorElement>("a[href]");
    expect(anchors).toHaveLength(ids.length);
    for (const link of anchors) {
      expect(body.querySelector(link.hash)?.textContent).toBe(link.textContent);
    }
    expect(body.querySelector("#mkdp-constructor")?.textContent).toBe(
      "mkdp-constructor",
    );
  }

  replaceKeepingDetails(body, '<h2 id="constructor">alone</h2>');
  expect(body.querySelector("h2")?.id).toBe("mkdp-constructor");
});

test("labels and ARIA references follow renamed IDs, including forward references", () => {
  const body = document.createElement("section");
  replaceKeepingDetails(
    body,
    `
    <label for="title">Name</label><input id="title" type="checkbox">
    <span id="images">Photo</span><span id="mkdp-images">Other</span>
    <button aria-labelledby="images caption" aria-describedby="title">fallback</button>
    <span id="caption">caption</span>
  `,
  );
  const input = body.querySelector("input")!;
  const label = body.querySelector("label")!;
  expect(label.control).toBe(input);
  label.click();
  expect(input.checked).toBe(true);
  const button = body.querySelector("button")!;
  expect(button.getAttribute("aria-labelledby")).toBe("mkdp-images-1 caption");
  expect(button.getAttribute("aria-describedby")).toBe(input.id);
});

test("fragment lookup prefers literal IDs and tolerates malformed escapes", () => {
  const body = document.createElement("section");
  const html = `<a href="#%63onstructor">jump</a><a href="#%GG">bad</a>
    <a href="other.md#constructor">external</a><h2 id="constructor">Target</h2>`;
  for (const suffix of ["", '<h2 id="%63onstructor">Literal</h2>']) {
    replaceKeepingDetails(body, html + suffix);
    expect(
      [...body.querySelectorAll("a")].map((a) => a.getAttribute("href")),
    ).toEqual([
      suffix ? "#%63onstructor" : "#mkdp-constructor",
      "#%GG",
      "other.md#constructor",
    ]);
  }
});

test("SVG paint servers and local references follow renamed IDs", () => {
  const body = document.createElement("section");
  replaceKeepingDetails(
    body,
    `<svg>
    <rect fill="url(#forms)" style="stroke: url('#forms')" />
    <defs><linearGradient id="forms"></linearGradient></defs>
    <a xlink:href="#forms">gradient</a>
  </svg>`,
  );
  const rect = body.querySelector("rect")!;
  expect(body.querySelector("linearGradient")?.id).toBe("mkdp-forms");
  expect(rect.getAttribute("fill")).toBe("url(#mkdp-forms)");
  expect(rect.getAttribute("style")).toContain("#mkdp-forms");
  expect(body.querySelector("a")?.getAttribute("xlink:href")).toBe(
    "#mkdp-forms",
  );
});

test("a re-render keeps the <details> the reader opened and closed", () => {
  const body = document.createElement("section");
  replaceKeepingDetails(body, DOC("first"));
  const [one, two] = body.querySelectorAll("details");
  expect([one.open, two.open]).toEqual([false, true]);
  one.open = true;
  two.open = false;

  replaceKeepingDetails(body, DOC("edited"));
  const [newOne, newTwo] = body.querySelectorAll("details");
  expect(newOne).not.toBe(one);
  expect(newOne.textContent).toContain("edited");
  expect([newOne.open, newTwo.open]).toEqual([true, false]);
});

test("new <details> keep the state they are written with", () => {
  const body = document.createElement("section");
  replaceKeepingDetails(body, "<p>none yet</p>");
  replaceKeepingDetails(body, DOC("x"));
  const [one, two] = body.querySelectorAll("details");
  expect([one.open, two.open]).toEqual([false, true]);
});
