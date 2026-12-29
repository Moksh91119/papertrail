import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  getDocumentById: vi.fn(),
  updateDocument: vi.fn(),
  deleteDocument: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  getCurrentUser: mocks.getCurrentUser,
}));

vi.mock("@/services/document.service", () => ({
  getDocumentById: mocks.getDocumentById,
  updateDocument: mocks.updateDocument,
  deleteDocument: mocks.deleteDocument,
}));

import { GET, PATCH, DELETE } from "@/app/api/documents/[id]/route";

const context = {
  params: Promise.resolve({ id: "document-123" }),
};

describe("Document API", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.getCurrentUser.mockResolvedValue({
      id: "user-123",
      name: "Moksh",
      email: "moksh@example.com",
    });
  });

  it("returns 401 when unauthenticated", async () => {
    mocks.getCurrentUser.mockResolvedValue(null);

    const request = new NextRequest(
      "http://localhost:3000/api/documents/document-123",
    );

    const response = await GET(request, context);

    expect(response.status).toBe(401);
  });

  it("returns a document to an authorized user", async () => {
    mocks.getDocumentById.mockResolvedValue({
      id: "document-123",
      title: "Test document",
      version: 0,
      isOwner: true,
      permission: "EDITOR",
    });

    const request = new NextRequest(
      "http://localhost:3000/api/documents/document-123",
    );

    const response = await GET(request, context);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.document.id).toBe("document-123");
    expect(body.document.isOwner).toBe(true);
  });

  it("returns 404 when the document is inaccessible", async () => {
    mocks.getDocumentById.mockResolvedValue(null);

    const request = new NextRequest(
      "http://localhost:3000/api/documents/document-123",
    );

    const response = await GET(request, context);

    expect(response.status).toBe(404);
  });

  it("updates a document with the expected version", async () => {
    mocks.updateDocument.mockResolvedValue({
      success: true,
      document: {
        id: "document-123",
        title: "Updated document",
        version: 1,
      },
    });

    const request = new NextRequest(
      "http://localhost:3000/api/documents/document-123",
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Updated document",
          expectedVersion: 0,
        }),
      },
    );

    const response = await PATCH(request, context);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.document.version).toBe(1);

    expect(mocks.updateDocument).toHaveBeenCalledWith(
      "document-123",
      "user-123",
      {
        title: "Updated document",
        expectedVersion: 0,
      },
    );
  });

  it("returns 409 when the document version is stale", async () => {
    mocks.updateDocument.mockResolvedValue({
      success: false,
      reason: "CONFLICT",
      currentVersion: 3,
    });

    const request = new NextRequest(
      "http://localhost:3000/api/documents/document-123",
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "My stale update",
          expectedVersion: 1,
        }),
      },
    );

    const response = await PATCH(request, context);
    const body = await response.json();

    expect(response.status).toBe(409);
    expect(body.code).toBe("DOCUMENT_VERSION_CONFLICT");
    expect(body.currentVersion).toBe(3);
  });

  it("rejects updates without an expected version", async () => {
    const request = new NextRequest(
      "http://localhost:3000/api/documents/document-123",
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Missing version",
        }),
      },
    );

    const response = await PATCH(request, context);

    expect(response.status).toBe(400);
    expect(mocks.updateDocument).not.toHaveBeenCalled();
  });

  it("rejects a shared viewer's update", async () => {
    mocks.updateDocument.mockResolvedValue({
      success: false,
      reason: "FORBIDDEN",
    });

    const request = new NextRequest(
      "http://localhost:3000/api/documents/document-123",
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: {
            type: "doc",
            content: [],
          },
          expectedVersion: 0,
        }),
      },
    );

    const response = await PATCH(request, context);

    expect(response.status).toBe(403);
  });

  it("deletes an owned document", async () => {
    mocks.deleteDocument.mockResolvedValue(true);

    const request = new NextRequest(
      "http://localhost:3000/api/documents/document-123",
      { method: "DELETE" },
    );

    const response = await DELETE(request, context);

    expect(response.status).toBe(200);
    expect(mocks.deleteDocument).toHaveBeenCalledWith(
      "document-123",
      "user-123",
    );
  });
});
