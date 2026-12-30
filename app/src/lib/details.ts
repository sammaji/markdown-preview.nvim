import DOMPurify from "dompurify";

const ID_REFERENCES = new Set([
  "for",
  "form",
  "list",
  "headers",
  "itemref",
  "popovertarget",
  "commandfor",
  "aria-activedescendant",
  "aria-controls",
  "aria-describedby",
  "aria-details",
  "aria-errormessage",
  "aria-flowto",
  "aria-labelledby",
  "aria-owns",
]);

const SVG_URLS = new Set([
  "fill",
  "stroke",
  "filter",
  "clip-path",
  "mask",
  "marker",
  "marker-start",
  "marker-mid",
  "marker-end",
  "cursor",
  "style",
]);

function previewSanitizer() {
  const purifier = DOMPurify(window);
  const form = document.createElement("form");
  const replacements = new Map<string, string>();

  // DOMPurify drops IDs that shadow browser properties. Use the sanitizer's
  // document to reserve existing IDs, even when a link precedes its target.
  function rename(doc: Document, id: string) {
    const known = replacements.get(id);
    if (known) return known;
    if (!(id in document || id in form) || !doc.getElementById(id)) return id;
    const base = "mkdp-" + id;
    let candidate = base;
    let suffix = 1;
    while (doc.getElementById(candidate)) candidate = base + "-" + suffix++;
    replacements.set(id, candidate);
    return candidate;
  }

  function fragmentId(doc: Document, raw: string) {
    // Browsers try the literal fragment before percent-decoding it.
    if (!raw.includes("%") || doc.getElementById(raw)) return rename(doc, raw);
    let decoded: string;
    try {
      decoded = decodeURIComponent(raw);
    } catch {
      return raw;
    }
    const mapped = rename(doc, decoded);
    return mapped === decoded ? raw : mapped;
  }

  purifier.addHook("uponSanitizeAttribute", (node, attribute) => {
    const { attrName, attrValue } = attribute;
    const doc = node.ownerDocument;
    if (attrName === "id") {
      attribute.attrValue = rename(doc, attrValue);
    } else if (ID_REFERENCES.has(attrName)) {
      attribute.attrValue = attrValue.replace(/\S+/g, (id) => rename(doc, id));
    } else if (
      (attrName === "href" || attrName === "xlink:href") &&
      attrValue.startsWith("#")
    ) {
      attribute.attrValue = "#" + fragmentId(doc, attrValue.slice(1));
    } else if (SVG_URLS.has(attrName)) {
      attribute.attrValue = attrValue.replace(
        /url\(\s*(["']?)#([^\s"'()]+)\1\s*\)/gi,
        (url, _quote, id) =>
          url.replace("#" + id, () => "#" + fragmentId(doc, id)),
      );
    }
  });
  return (html: string) => {
    replacements.clear();
    return purifier.sanitize(html, {
      ADD_TAGS: ["annotation"],
      FORBID_TAGS: ["style"],
      RETURN_DOM_FRAGMENT: true,
    });
  };
}

let sanitizer: ReturnType<typeof previewSanitizer> | undefined;

export function replaceKeepingDetails(body: HTMLElement, html: string) {
  const open = [...body.querySelectorAll("details")].map(
    (details) => details.open,
  );
  sanitizer ??= previewSanitizer();
  const fragment = sanitizer(html);
  body.replaceChildren(fragment ?? "");
  body.querySelectorAll("details").forEach((details, index) => {
    if (index < open.length) details.open = open[index];
  });
}
