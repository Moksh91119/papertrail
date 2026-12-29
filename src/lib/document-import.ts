import { marked } from "marked";

const ALLOWED_PROTOCOLS = ["http:", "https:", "mailto:"];

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function textToHtml(text: string): string {
  const normalized = text.replace(/\r\n/g, "\n").trim();

  if (!normalized) {
    return "<p></p>";
  }

  return normalized
    .split(/\n\s*\n/)
    .map((paragraph) => {
      const escaped = escapeHtml(paragraph).replace(/\n/g, "<br>");
      return `<p>${escaped}</p>`;
    })
    .join("");
}

export function markdownToHtml(markdown: string): string {
  const result = marked.parse(markdown, {
    async: false,
    gfm: true,
    breaks: false,
  });

  return result;
}

export function sanitizeImportedHtml(html: string): string {
  const parser = new DOMParser();
  const document = parser.parseFromString(html, "text/html");

  const dangerousElements = document.querySelectorAll(
    "script, style, iframe, object, embed, form, input, button, textarea, svg, math, link, meta",
  );

  dangerousElements.forEach((element) => element.remove());

  const allElements = document.body.querySelectorAll("*");

  allElements.forEach((element) => {
    for (const attribute of Array.from(element.attributes)) {
      const name = attribute.name.toLowerCase();
      const value = attribute.value.trim();

      if (name.startsWith("on")) {
        element.removeAttribute(attribute.name);
        continue;
      }

      if (
        name === "style" ||
        name === "class" ||
        name === "id" ||
        name === "src" ||
        name === "srcdoc"
      ) {
        element.removeAttribute(attribute.name);
        continue;
      }

      if (name === "href") {
        try {
          const url = new URL(value, window.location.origin);

          if (!ALLOWED_PROTOCOLS.includes(url.protocol)) {
            element.removeAttribute(attribute.name);
          }
        } catch {
          element.removeAttribute(attribute.name);
        }
      }
    }
  });

  return document.body.innerHTML;
}

export function importFileContent(filename: string, content: string): string {
  const extension = filename.split(".").pop()?.toLowerCase();

  let html: string;

  if (extension === "txt") {
    html = textToHtml(content);
  } else if (extension === "md" || extension === "markdown") {
    html = markdownToHtml(content);
  } else {
    throw new Error("Unsupported file format. Use .txt or .md files.");
  }

  return sanitizeImportedHtml(html);
}
