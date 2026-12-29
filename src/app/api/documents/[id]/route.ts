import { NextRequest, NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { updateDocumentSchema } from "@/lib/validations";
import { isSameOriginRequest } from "@/lib/request-security";

import {
  getDocumentById,
  updateDocument,
  deleteDocument,
} from "@/services/document.service";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const document = await getDocumentById(id, user.id);

    if (!document) {
      return NextResponse.json(
        { message: "Document not found or access denied" },
        { status: 404 },
      );
    }

    return NextResponse.json({ document });
  } catch (error) {
    console.error("GET document error:", error);

    return NextResponse.json(
      { message: "Unable to fetch document" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json(
        { message: "Cross-origin request rejected" },
        { status: 403 },
      );
    }
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { message: "Request body must be valid JSON" },
        { status: 400 },
      );
    }

    const parsed = updateDocumentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          message: "Invalid update data",
          errors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const outcome = await updateDocument(id, user.id, parsed.data);

    if (!outcome.success) {
      if (outcome.reason === "CONFLICT") {
        return NextResponse.json(
          {
            message:
              "This document was changed by another editor. Reload it before saving again.",
            code: "DOCUMENT_VERSION_CONFLICT",
            currentVersion: outcome.currentVersion,
          },
          { status: 409 },
        );
      }

      if (outcome.reason === "FORBIDDEN") {
        return NextResponse.json(
          { message: "You do not have permission to edit this document" },
          { status: 403 },
        );
      }

      return NextResponse.json(
        { message: "Document not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      document: outcome.document,
    });
  } catch (error) {
    console.error("Update document error:", error);

    return NextResponse.json(
      { message: "Failed to update document" },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    if (!isSameOriginRequest(_request)) {
      return NextResponse.json(
        { message: "Cross-origin request rejected" },
        { status: 403 },
      );
    }
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const deleted = await deleteDocument(id, user.id);

    if (!deleted) {
      return NextResponse.json(
        { message: "Document not found or you are not the owner" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      message: "Document deleted successfully",
    });
  } catch (error) {
    console.error("Delete document error:", error);

    return NextResponse.json(
      { message: "Failed to delete document" },
      { status: 500 },
    );
  }
}
