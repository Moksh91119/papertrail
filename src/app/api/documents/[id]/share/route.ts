import { NextRequest, NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";

import { shareDocumentSchema, revokeShareSchema } from "@/lib/validations";
import { isSameOriginRequest } from "@/lib/request-security";

import {
  shareDocument,
  getDocumentShares,
  revokeDocumentShare,
} from "@/services/sharing.service";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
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
    const body: unknown = await request.json();

    const result = shareDocumentSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          message: "Invalid sharing data",
          errors: result.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const outcome = await shareDocument(
      id,
      user.id,
      result.data.email,
      result.data.permission,
    );

    if (outcome.error) {
      const errorResponses = {
        DOCUMENT_NOT_FOUND: {
          message: "Document not found or you are not the owner",
          status: 404,
        },
        USER_NOT_FOUND: {
          message: "Recipient account not found",
          status: 404,
        },
        CANNOT_SHARE_WITH_SELF: {
          message: "You cannot share a document with yourself",
          status: 400,
        },
      } as const;

      const response = errorResponses[outcome.error];

      return NextResponse.json(
        { message: response.message },
        { status: response.status },
      );
    }

    return NextResponse.json(
      {
        message: "Document shared successfully",
        share: outcome.share,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Share document error:", error);

    return NextResponse.json(
      { message: "Failed to share document" },
      { status: 500 },
    );
  }
}

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;

    const shares = await getDocumentShares(id, user.id);

    if (!shares) {
      return NextResponse.json(
        { message: "Document not found or you are not the owner" },
        { status: 404 },
      );
    }

    return NextResponse.json({ shares });
  } catch (error) {
    console.error("Get document shares error:", error);

    return NextResponse.json(
      { message: "Failed to fetch collaborators" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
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
    const body: unknown = await request.json();

    const result = revokeShareSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          message: "Invalid email address",
          errors: result.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const outcome = await revokeDocumentShare(id, user.id, result.data.email);

    if ("error" in outcome) {
      return NextResponse.json(
        {
          message:
            outcome.error === "DOCUMENT_NOT_FOUND"
              ? "Document not found or you are not the owner"
              : "Sharing record not found",
        },
        { status: 404 },
      );
    }

    return NextResponse.json({
      message: "Access revoked successfully",
    });
  } catch (error) {
    console.error("Revoke sharing error:", error);

    return NextResponse.json(
      { message: "Failed to revoke access" },
      { status: 500 },
    );
  }
}
