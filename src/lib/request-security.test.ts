import { describe, expect, it } from "vitest";
import { isSameOriginRequest } from "@/lib/request-security";

describe("isSameOriginRequest", () => {
  it("allows requests without an Origin header", () => {
    const request = new Request("http://localhost:3000/api/documents", {
      method: "POST",
    });

    expect(isSameOriginRequest(request)).toBe(true);
  });

  it("allows requests from the same origin", () => {
    const request = new Request("http://localhost:3000/api/documents", {
      method: "POST",
      headers: {
        Origin: "http://localhost:3000",
      },
    });

    expect(isSameOriginRequest(request)).toBe(true);
  });

  it("rejects cross-origin requests", () => {
    const request = new Request("http://localhost:3000/api/documents", {
      method: "POST",
      headers: {
        Origin: "https://malicious.example",
      },
    });

    expect(isSameOriginRequest(request)).toBe(false);
  });
});
