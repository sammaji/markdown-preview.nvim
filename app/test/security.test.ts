// @vitest-environment jsdom
import { expect, test } from "vitest";
import { replaceKeepingDetails } from "../src/lib/details";
import { createRenderer } from "../src/lib/markdown";

test("preview removes active HTML and SVG but keeps diagrams and formatting", () => {
  const body = document.createElement("div");
  const md = createRenderer({});
  replaceKeepingDetails(body, md.render([
    "**safe**", "", '<img src="x" onerror="alert(1)">',
    '<svg onload="alert(1)"><script>alert(1)</script><a href="javascript:void(0)">x</a></svg>',
    '<iframe srcdoc="bad"></iframe>', "", "```mermaid", "graph TD", 'A["</div><script>bad</script>"]', "```",
  ].join("\n")));
  expect(body.querySelector("strong")?.textContent).toBe("safe");
  expect(body.querySelector(".mermaid")?.textContent).toContain("<script>bad</script>");
  expect(body.querySelector('script, iframe, [onload], [onerror], [href^="javascript:"]')).toBeNull();
});

test("large malformed link definitions finish rendering", () => {
  const source = "[ref]: " + "a\n ".repeat(30000) + "\n\n**end**";
  expect(createRenderer({}).render(source)).toContain("<strong>end</strong>");
}, 5000);
