import { describe, expect, it } from "vitest";

import {
  textToHtml,
  markdownToHtml,
  sanitizeImportedHtml,
  importFileContent,
} from "@/lib/document-import";

describe("textToHtml", () => {
  it("converts plain text into paragraphs", () => {
    const result = textToHtml("First paragraph\n\nSecond paragraph");

    expect(result).toContain("<p>First paragraph</p>");
    expect(result).toContain("<p>Second paragraph</p>");
  });

  it("escapes HTML in plain text", () => {
    const result = textToHtml("<script>alert('test')</script>");

    expect(result).not.toContain("<script>");
    expect(result).toContain("&lt;script&gt;");
  });

  it("preserves line breaks inside paragraphs", () => {
    const result = textToHtml("First line\nSecond line");

    expect(result).toContain("<br>");
  });
});

describe("markdownToHtml", () => {
  it("converts headings", () => {
    const result = markdownToHtml("# Introduction");

    expect(result).toContain("<h1>");
    expect(result).toContain("Introduction");
  });

  it("converts bold and italic formatting", () => {
    const result = markdownToHtml("**Bold** and *italic*");

    expect(result).toContain("<strong>Bold</strong>");
    expect(result).toContain("<em>italic</em>");
  });

  it("converts unordered lists", () => {
    const result = markdownToHtml("- First\n- Second");

    expect(result).toContain("<ul>");
    expect(result).toContain("<li>First</li>");
    expect(result).toContain("<li>Second</li>");
  });

  it("converts blockquotes", () => {
    const result = markdownToHtml("> A quoted paragraph");

    expect(result).toContain("<blockquote>");
  });
});

describe("sanitizeImportedHtml", () => {
  it("removes script elements", () => {
    const result = sanitizeImportedHtml(
      "<p>Safe text</p><script>alert('x')</script>",
    );

    expect(result).toContain("Safe text");
    expect(result).not.toContain("<script>");
  });

  it("removes inline event handlers", () => {
    const result = sanitizeImportedHtml('<p onclick="alert(1)">Safe text</p>');

    expect(result).not.toContain("onclick");
    expect(result).toContain("Safe text");
  });

  it("removes javascript links", () => {
    const result = sanitizeImportedHtml(
      '<a href="javascript:alert(1)">Click</a>',
    );

    expect(result).not.toContain("javascript:");
  });

  it("preserves valid HTTPS links", () => {
    const result = sanitizeImportedHtml(
      '<a href="https://example.com">Example</a>',
    );

    expect(result).toContain("https://example.com");
  });
});

describe("importFileContent", () => {
  it("imports text files", () => {
    const result = importFileContent("notes.txt", "My notes");

    expect(result).toContain("<p>My notes</p>");
  });

  it("imports Markdown files", () => {
    const result = importFileContent("notes.md", "# My notes");

    expect(result).toContain("<h1>");
    expect(result).toContain("My notes");
  });

  it("rejects unsupported file extensions", () => {
    expect(() => importFileContent("notes.pdf", "Some content")).toThrow(
      "Unsupported file format",
    );
  });
});
