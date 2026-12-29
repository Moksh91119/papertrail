import { NextRequest, NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { updateDocumentSchema } from "@/lib/validations";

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
        { message: "Document not found or you do not have access" },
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
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const body: unknown = await request.json();

    const result = updateDocumentSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          message: "Invalid update data",
          errors: result.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const document = await updateDocument(id, user.id, result.data);

    if (!document) {
      return NextResponse.json(
        {
          message: "Document not found or you do not have edit access",
        },
        { status: 404 },
      );
    }

    return NextResponse.json({ document });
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
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;

    const deleted = await deleteDocument(id, user.id);

    if (!deleted) {
      return NextResponse.json(
        {
          message: "Document not found or you are not the owner",
        },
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
